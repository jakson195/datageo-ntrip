import "server-only";

import type { UserDto } from "@/lib/db/dtos";
import { findStoredUserById, saveRtkLicenseForUser } from "@/lib/users-store";
import { isRtkApiConfigured } from "./config";
import { isRemoteRtkLicense } from "./license-lifecycle";
import { logRtkError } from "./logger";
import { fetchRtkLicense, toLicenseRecord } from "./rtkdata-client";

/**
 * A RTKdata é a fonte oficial de usuário/senha NTRIP. Quando o cliente abre o
 * Painel ou a página de Credenciais, conferimos se o que está no banco bate com
 * a RTKdata; se não bater (ex.: senha alterada só no site), gravamos a oficial.
 * Falhas ou demora da API não bloqueiam a página: mostramos o que já temos.
 */
export async function syncCredentialsFromRtk(stored: UserDto): Promise<UserDto> {
  const licenseId = stored.rtkLicenseId ?? stored.rtkLicense?.licenseId ?? null;
  if (!licenseId || !isRemoteRtkLicense(licenseId) || !isRtkApiConfigured()) return stored;

  try {
    const remote = await fetchRtkLicense(licenseId, { timeoutMs: 5_000 });
    const creds = remote?.credentials;
    if (!remote || !creds) return stored;

    const same =
      creds.username === stored.ntrip.username &&
      creds.password === stored.ntrip.password &&
      creds.server === stored.ntrip.server;
    if (same) return stored;

    const plan = stored.rtkLicense?.plan ?? stored.subscription.plan ?? "trial";
    const saved = await saveRtkLicenseForUser(
      stored.id,
      toLicenseRecord({ ...remote, credentials: creds }, plan),
    );
    logRtkError({
      event: "credentials.resynced",
      message: "Credenciais do site diferentes da RTKdata; restauradas as oficiais.",
      detail: licenseId,
    });
    return saved.ok ? saved.user : ((await findStoredUserById(stored.id)) ?? stored);
  } catch (error) {
    logRtkError({
      event: "credentials.sync_failed",
      message: "Não foi possível conferir as credenciais na RTKdata.",
      detail: error instanceof Error ? error.message : String(error),
    });
    return stored;
  }
}
