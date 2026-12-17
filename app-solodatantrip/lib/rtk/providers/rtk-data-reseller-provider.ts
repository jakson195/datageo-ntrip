import "server-only";

import { getRtkConfig } from "../config";
import { isRemoteRtkLicense } from "../license-lifecycle";
import { logRtkError, logRtkRequest, logRtkResponse } from "../logger";
import { resolveRtkPlanSpec, v2TermBody, type RtkPlanSpec } from "../plan-map";
import {
  fetchRtkLicense,
  isV2LicenseId,
  normalizeRtkLicense,
  rtkRequest,
  toLicenseRecord,
  waitForRtkCredentials,
  type RtkHttpResult,
} from "../rtkdata-client";
import { deriveRtkPassword, deriveRtkUsername } from "@/lib/ntrip/credential-generator";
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

function errorCode(result: RtkHttpResult): string {
  if (result.ok || !result.body) return "";
  const code = result.body.code;
  return typeof code === "string" ? code : "";
}

const MAX_USERNAME_ATTEMPTS = 3;

export class RtkDataResellerProvider implements RtkProvider {
  readonly name = "rtkdata-reseller";

  /**
   * Cria a licença pela API v2 (POST /v2/licenses), já com usuário e senha
   * escolhidos por nós (dgntrip_<nome>_<código>). Licenças v2 têm id "lic_…".
   */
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
    const customer: Record<string, string> = {
      reference: params.customerReference || `${config.shopName}:${params.customerEmail}`,
    };
    if (params.customerEmail) customer.email = params.customerEmail;
    if (params.customerName) customer.name = params.customerName;

    const term: Record<string, unknown> =
      spec.product === "ntrip_demo"
        ? { kind: "trial", trialDays: spec.trialDurationDays ?? 30 }
        : {
            kind: "paid",
            ...v2TermBody(spec),
            seats: Math.min(params.maxConnections ?? config.defaultMaxConnections, 100),
          };

    logRtkRequest({
      url: `${config.apiBaseUrl.replace(/\/v\d+$/, "")}/v2/licenses`,
      plan: `${params.plan} → ${String(term.kind)}`,
      customerEmail: params.customerEmail,
      customerName: params.customerName,
      idempotencyKey: params.idempotencyKey,
      environment: config.environment,
    });

    // Usuário e senha saem da Idempotency-Key: repetir a mesma operação manda
    // exatamente o mesmo corpo, e a RTKdata devolve a licença já criada.
    const nameSource = params.customerEmail || params.customerName || "user";
    let result: RtkHttpResult | null = null;
    let key = params.idempotencyKey;
    let username = deriveRtkUsername(nameSource, key);
    let password = deriveRtkPassword(key);
    let withEmail = true;
    const startedAt = Date.now();

    for (let attempt = 1; attempt <= MAX_USERNAME_ATTEMPTS + 1; attempt += 1) {
      const body = {
        ...term,
        customer: withEmail ? customer : { reference: customer.reference, name: customer.name },
        credentials: { username, password },
      };
      result = await rtkRequest("POST", "/licenses", {
        body,
        idempotencyKey: key,
        timeoutMs: 60_000,
        version: "v2",
      });

      if (result.ok) break;
      const code = errorCode(result);

      if (code === "username_taken" && attempt <= MAX_USERNAME_ATTEMPTS) {
        // Nome já usado em algum lugar da RTKdata: gera outro (e outra chave,
        // porque o corpo mudou).
        key = `${params.idempotencyKey}:u${attempt}`;
        username = deriveRtkUsername(nameSource, key);
        password = deriveRtkPassword(key);
        continue;
      }

      if (
        result.status === 409 &&
        withEmail &&
        /email/i.test(result.error)
      ) {
        // E-mail já ligado a outro cliente na RTKdata (ex.: conta recriada):
        // cria sem e-mail, usando só a referência da loja.
        withEmail = false;
        key = `${params.idempotencyKey}:noemail`;
        continue;
      }
      break;
    }

    logRtkResponse({
      httpStatus: result?.status ?? 0,
      ok: Boolean(result?.ok),
      licenseId: result?.ok ? (normalizeRtkLicense(result.body)?.licenseId ?? undefined) : undefined,
      durationMs: Date.now() - startedAt,
    });

    if (!result || !result.ok) {
      return failure(
        (result as Extract<RtkHttpResult, { ok: false }>) ?? {
          ok: false,
          requestId: null,
          error: "Falha desconhecida.",
        },
        "provision",
      );
    }

    const created = normalizeRtkLicense(result.body);
    if (!created) {
      return { ok: false, error: "Resposta inesperada da API RTK.", code: "INVALID_RESPONSE" };
    }

    // As credenciais vêm de GET /v2/licenses/{id}/credentials.
    const full = (await fetchRtkLicense(created.licenseId)) ?? created;
    const credentials = full.credentials ?? {
      username,
      password,
      server: "caster.rtkdata.com",
      port: "2101",
      mountpoint: "SMART",
    };

    return {
      ok: true,
      data: toLicenseRecord(
        { ...full, status: full.status === "pending" ? "active" : full.status, credentials },
        spec.label,
      ),
    };
  }

  async renew(params: RtkRenewParams): Promise<CreateRtkLicenseResult> {
    const spec = resolveRtkPlanSpec(params.plan);
    const previous = params.previousLicenseId?.trim() || null;

    if (spec && spec.label !== "trial" && previous && isV2LicenseId(previous)) {
      return this.renewV2(previous, spec, params);
    }

    if (spec && spec.label !== "trial" && previous && isRemoteRtkLicense(previous)) {
      return this.renewV1(previous, spec, params);
    }

    return this.provision(params);
  }

  /** v2: trial vira pago (convert, mantém o usuário); pago ganha mais prazo (extend). */
  private async renewV2(
    licenseId: string,
    spec: RtkPlanSpec,
    params: RtkRenewParams,
  ): Promise<CreateRtkLicenseResult> {
    const path = `/licenses/${encodeURIComponent(licenseId)}`;
    const current = await rtkRequest("GET", path, { version: "v2" });
    const kind = current.ok ? String(current.body.kind ?? "") : "";
    const status = current.ok ? String(current.body.status ?? "") : "";

    if (current.ok && status !== "ended" && status !== "removed") {
      const action = kind === "trial" ? "convert" : "extend";
      const body =
        action === "convert" ? { startsAt: "now", ...v2TermBody(spec) } : v2TermBody(spec);
      const result = await rtkRequest("POST", `${path}/${action}`, {
        body,
        idempotencyKey: params.idempotencyKey,
        version: "v2",
      });
      if (result.ok) {
        const full = await fetchRtkLicense(licenseId);
        if (full?.credentials) {
          return {
            ok: true,
            data: toLicenseRecord({ ...full, credentials: full.credentials }, spec.label),
          };
        }
        return finalizeLicense(result.body, spec.label, licenseId);
      }
      if (!result.status || !RENEW_FALLBACK_STATUSES.has(result.status)) {
        return failure(result, action);
      }
      logRtkError({
        event: `${action}.fallback_provision`,
        message: "Licença v2 não pôde ser estendida; criando uma nova.",
        httpStatus: result.status,
        detail: `${licenseId}: ${result.error}`,
      });
    }

    return this.provision({ ...params, idempotencyKey: `${params.idempotencyKey}:new` });
  }

  /** Licenças antigas (criadas pela v1, id UUID): POST /v1/licenses/{id}/renew. */
  private async renewV1(
    previous: string,
    spec: RtkPlanSpec,
    params: RtkRenewParams,
  ): Promise<CreateRtkLicenseResult> {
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
}
