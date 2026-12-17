import "server-only";

import { getRtkConfig } from "../config";
import { isRemoteRtkLicense } from "../license-lifecycle";
import { logRtkError, logRtkRequest, logRtkResponse } from "../logger";
import { resolveRtkPlanSpec } from "../plan-map";
import {
  fetchRtkLicense,
  normalizeRtkLicense,
  rtkRequest,
  toLicenseRecord,
  waitForRtkCredentials,
  type RtkHttpResult,
} from "../rtkdata-client";
import type { CreateRtkLicenseResult, RtkErrorCode } from "../types";
import type { RtkProvider, RtkProvisionParams, RtkRenewParams } from "./types";

/** Respostas do /renew que indicam licença que não dá mais para renovar. */
const RENEW_FALLBACK_STATUSES = new Set([400, 404, 410, 422]);

function failure(
  result: Extract<RtkHttpResult, { ok: false }>,
  action: string,
): CreateRtkLicenseResult {
  let code: RtkErrorCode;
  let message: string;

  if (result.network) {
    code = "NETWORK_ERROR";
    message = "Não foi possível contactar o servidor RTK. Tente novamente em instantes.";
  } else if (result.status === 401) {
    code = "UNAUTHORIZED";
    message = "Chave da API RTK inválida ou expirada.";
  } else if (result.status === 403) {
    code = "FORBIDDEN";
    message = result.error.includes("ip_not_allowed")
      ? "IP do servidor não está na lista permitida da chave RTK."
      : "A chave RTK não tem permissão para esta operação.";
  } else if (result.status === 409) {
    code = "VALIDATION_ERROR";
    message = "Operação RTK já em andamento ou repetida. Aguarde e tente novamente.";
  } else if (result.status === 429) {
    code = "RATE_LIMITED";
    message = "Limite de requisições da API RTK atingido. Tente em instantes.";
  } else if ((result.status ?? 0) >= 500) {
    code = "EXTERNAL_ERROR";
    message = "Erro no serviço RTK externo. Tente novamente em instantes.";
  } else {
    code = "VALIDATION_ERROR";
    message = result.error || "Não foi possível concluir a operação RTK.";
  }

  logRtkError({
    event: `${action}.failed`,
    message,
    httpStatus: result.status,
    code,
    detail: `${result.error} (RTK-Request-Id: ${result.requestId ?? "—"})`,
  });

  return { ok: false, error: message, code, httpStatus: result.status };
}

async function finalizeLicense(
  body: Record<string, unknown>,
  planLabel: string,
  fallbackLicenseId?: string,
): Promise<CreateRtkLicenseResult> {
  let normalized = normalizeRtkLicense(body);
  if (!normalized && fallbackLicenseId) {
    normalized = await fetchRtkLicense(fallbackLicenseId);
  }

  if (!normalized) {
    logRtkError({
      event: "license.invalid_response",
      message: "Resposta da API RTK sem id de licença.",
      detail: JSON.stringify(body).slice(0, 500),
    });
    return {
      ok: false,
      error: "Resposta inesperada da API RTK.",
      code: "INVALID_RESPONSE",
    };
  }

  // As credenciais podem vir null se o caster não respondeu naquele instante.
  if (!normalized.credentials) {
    const refreshed = await waitForRtkCredentials(normalized.licenseId);
    if (refreshed?.credentials) normalized = refreshed;
  }

  if (!normalized.credentials) {
    logRtkError({
      event: "license.credentials_pending",
      message: "Licença criada, mas credenciais ainda indisponíveis.",
      detail: normalized.licenseId,
    });
    return {
      ok: false,
      error:
        "Licença criada na RTKdata, mas as credenciais ainda não ficaram prontas. Tente novamente em alguns instantes.",
      code: "EXTERNAL_ERROR",
    };
  }

  const status = normalized.status === "pending" ? "active" : normalized.status;
  return {
    ok: true,
    data: toLicenseRecord({ ...normalized, status, credentials: normalized.credentials }, planLabel),
  };
}

export class RtkDataResellerProvider implements RtkProvider {
  readonly name = "rtkdata-reseller";

  async provision(params: RtkProvisionParams): Promise<CreateRtkLicenseResult> {
    const spec = resolveRtkPlanSpec(params.plan);
    if (!spec) {
      return {
        ok: false,
        error: `Plano "${params.plan}" não é suportado pela API RTKdata.`,
        code: "VALIDATION_ERROR",
      };
    }

    const config = getRtkConfig();
    const body: Record<string, unknown> = {
      customerName: params.customerName,
      customerEmail: params.customerEmail,
      product: spec.product,
    };
    if (params.customerReference) body.customerReference = params.customerReference;

    if (spec.product === "ntrip_demo") {
      body.trialDurationDays = spec.trialDurationDays ?? 30;
    } else {
      body.seats = params.maxConnections ?? config.defaultMaxConnections;
      body.term = spec.term;
      body.termAmount = spec.termAmount ?? 1;
    }

    logRtkRequest({
      url: `${config.apiBaseUrl}/provision`,
      plan: `${params.plan} → ${spec.product}${spec.term ? ` ${spec.term}×${spec.termAmount}` : ""}`,
      customerEmail: params.customerEmail,
      customerName: params.customerName,
      idempotencyKey: params.idempotencyKey,
      environment: config.environment,
    });

    const startedAt = Date.now();
    const result = await rtkRequest("POST", "/provision", {
      body,
      idempotencyKey: params.idempotencyKey,
      timeoutMs: 60_000,
    });

    logRtkResponse({
      httpStatus: result.status ?? 0,
      ok: result.ok,
      licenseId: result.ok ? (normalizeRtkLicense(result.body)?.licenseId ?? undefined) : undefined,
      durationMs: Date.now() - startedAt,
    });

    if (!result.ok) return failure(result, "provision");
    return finalizeLicense(result.body, spec.label);
  }

  async renew(params: RtkRenewParams): Promise<CreateRtkLicenseResult> {
    const spec = resolveRtkPlanSpec(params.plan);
    const previous = params.previousLicenseId?.trim() || null;

    if (spec && spec.label !== "trial" && previous && isRemoteRtkLicense(previous)) {
      // POST /licenses/{id}/renew não tem corpo; renova pelo prazo atual da licença.
      const result = await rtkRequest(
        "POST",
        `/licenses/${encodeURIComponent(previous)}/renew`,
        { idempotencyKey: params.idempotencyKey },
      );

      if (result.ok) return finalizeLicense(result.body, spec.label, previous);

      if (!result.status || !RENEW_FALLBACK_STATUSES.has(result.status)) {
        return failure(result, "renew");
      }

      logRtkError({
        event: "renew.fallback_provision",
        message: "Licença anterior não pode ser renovada; criando uma nova.",
        httpStatus: result.status,
        detail: `${previous}: ${result.error}`,
      });
      return this.provision({ ...params, idempotencyKey: `${params.idempotencyKey}:new` });
    }

    return this.provision(params);
  }
}
