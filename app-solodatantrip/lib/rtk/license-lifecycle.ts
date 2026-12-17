import "server-only";

import { randomUUID } from "crypto";
import { getRtkConfig } from "./config";
import { logRtkError } from "./logger";
import { rtkRequest } from "./rtkdata-client";

export type RtkLicenseAction = "cancel" | "suspend" | "reactivate";

export function isRemoteRtkLicense(licenseId: string): boolean {
  const id = licenseId.trim();
  return id.length > 0 && !id.startsWith("local-");
}

export async function callRtkLicenseAction(
  licenseId: string,
  action: RtkLicenseAction,
  reason?: string,
  idempotencyKey?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isRemoteRtkLicense(licenseId)) {
    return { ok: true };
  }

  if (!getRtkConfig().apiKey) {
    return { ok: false, error: "API RTK não configurada." };
  }

  // A v1 exige Idempotency-Key em toda chamada que altera estado.
  const result = await rtkRequest(
    "POST",
    `/licenses/${encodeURIComponent(licenseId)}/${action}`,
    {
      body: reason ? { reason } : {},
      idempotencyKey: idempotencyKey ?? `${action}:${licenseId}:${randomUUID()}`,
    },
  );

  if (result.ok) return { ok: true };

  logRtkError({
    event: `license.${action}_failed`,
    message: `Falha ao ${action} licença RTK.`,
    httpStatus: result.status,
    detail: `${licenseId}: ${result.error} (RTK-Request-Id: ${result.requestId ?? "—"})`,
  });

  return {
    ok: false,
    error: result.network
      ? "Falha de rede ao contactar API RTK."
      : result.error || `Não foi possível ${action} a licença RTK (HTTP ${result.status}).`,
  };
}

export async function cancelRemoteRtkLicense(
  licenseId: string,
  reason?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return callRtkLicenseAction(licenseId, "cancel", reason);
}

export async function suspendRemoteRtkLicense(
  licenseId: string,
  reason?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return callRtkLicenseAction(licenseId, "suspend", reason);
}

export async function reactivateRemoteRtkLicense(
  licenseId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return callRtkLicenseAction(licenseId, "reactivate");
}
