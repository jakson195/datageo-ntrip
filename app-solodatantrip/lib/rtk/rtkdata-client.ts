import "server-only";

import { noStoreFetch } from "@/lib/http";
import { getRtkConfig } from "./config";
import { logRtkError } from "./logger";
import type { RtkApiMode, RtkCredentials, RtkLicenseRecord } from "./types";
import type { RtkLicenseStatus } from "./license-status";

/**
 * Cliente da Reseller API v1 da RTKdata.
 * - Auth: Authorization: Bearer rtk_test_… | rtk_live_…
 * - Toda chamada que altera estado leva Idempotency-Key (máx. 200 caracteres).
 * - Depois de um 5xx, repete com a MESMA chave (a API devolve o estado atual).
 */

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 1_000;

type Json = Record<string, unknown>;

export type RtkHttpResult =
  | { ok: true; status: number; body: Json; requestId: string | null }
  | {
      ok: false;
      status?: number;
      body?: Json;
      requestId: string | null;
      error: string;
      network?: boolean;
    };

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function extractRtkError(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const b = body as Json;
  if (typeof b.error === "string") return b.error;
  if (b.error && typeof b.error === "object") {
    const e = b.error as Json;
    return String(e.message ?? e.code ?? "");
  }
  return typeof b.message === "string" ? b.message : "";
}

export function clampIdempotencyKey(key: string): string {
  return key.length <= 200 ? key : key.slice(0, 200);
}

export async function rtkRequest(
  method: "GET" | "POST",
  path: string,
  options: {
    body?: unknown;
    idempotencyKey?: string;
    timeoutMs?: number;
    /** "v1" (padrão) ou "v2". */
    version?: "v1" | "v2";
  } = {},
): Promise<RtkHttpResult> {
  const config = getRtkConfig();
  if (!config.apiKey) {
    return { ok: false, requestId: null, error: "API RTK não configurada." };
  }

  const root = config.apiBaseUrl.replace(/\/v\d+$/, "");
  const url = `${root}/${options.version ?? "v1"}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    Accept: "application/json",
    "User-Agent": `${config.shopName}/1.0`,
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = clampIdempotencyKey(options.idempotencyKey);
  }

  let last: RtkHttpResult = { ok: false, requestId: null, error: "Falha desconhecida." };

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let response: Response;
    try {
      response = await noStoreFetch(url, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      });
    } catch (error) {
      last = {
        ok: false,
        requestId: null,
        network: true,
        error: error instanceof Error ? error.message : String(error),
      };
      if (attempt < MAX_ATTEMPTS) {
        await sleep(RETRY_BASE_MS * attempt);
        continue;
      }
      return last;
    }

    const requestId = response.headers.get("RTK-Request-Id");
    const text = await response.text().catch(() => "");
    let body: Json = {};
    if (text) {
      try {
        body = JSON.parse(text) as Json;
      } catch {
        body = { message: text.slice(0, 500) };
      }
    }

    if (response.ok) return { ok: true, status: response.status, body, requestId };

    last = {
      ok: false,
      status: response.status,
      body,
      requestId,
      error: extractRtkError(body) || `HTTP ${response.status}`,
    };

    const retryable = response.status >= 500 || response.status === 429;
    if (!retryable || attempt === MAX_ATTEMPTS) break;

    const retryAfter = Number(response.headers.get("Retry-After"));
    const waitMs =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 10_000)
        : RETRY_BASE_MS * attempt;

    logRtkError({
      event: "request.retry",
      message: `${method} ${path}: tentativa ${attempt}/${MAX_ATTEMPTS} falhou.`,
      httpStatus: response.status,
      detail: `${last.error} (RTK-Request-Id: ${requestId ?? "—"})`,
    });
    await sleep(waitMs);
  }

  return last;
}

// ─── Normalização da resposta ────────────────────────────────────────────────
// Formato confirmado no sandbox (17/12/2026): a licença vem na raiz, com
// { id, status, renewsAt, credentials: { username, password, host, port,
// mountpoint, mountpoints[] } }. As variações abaixo ficam como tolerância.

function pickString(obj: Json | undefined, ...keys: string[]): string | null {
  if (!obj) return null;
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return null;
}

function toIsoDate(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (value <= 0) return null;
    const ms = value > 1_000_000_000_000 ? value : value * 1000;
    return new Date(ms).toISOString();
  }
  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

export function mapRemoteStatus(raw: string | null): RtkLicenseStatus {
  switch ((raw ?? "").toLowerCase()) {
    case "active":
    case "activated":
    case "trial":
    case "trialing":
    case "reactivated":
      return "active";
    case "suspended":
    case "on_hold":
    case "hold":
      return "suspended";
    case "cancelled":
    case "canceled":
    case "expired":
    case "ended":
      return "expired";
    default:
      return "pending";
  }
}

function unwrapLicense(body: Json): Json {
  for (const key of ["license", "data", "object"]) {
    const inner = body[key];
    if (inner && typeof inner === "object" && !Array.isArray(inner)) return inner as Json;
  }
  return body;
}

function normalizeCredentials(raw: unknown): RtkCredentials | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Json;
  const username = pickString(c, "username", "user", "login");
  const password = pickString(c, "password", "pass");
  const server = pickString(c, "host", "server", "caster", "hostname");
  if (!username || !password || !server) return null;

  const mountpoints = Array.isArray(c.mountpoints) ? c.mountpoints : [];
  const firstMountpoint =
    typeof mountpoints[0] === "string"
      ? mountpoints[0]
      : mountpoints[0] && typeof mountpoints[0] === "object"
        ? pickString(mountpoints[0] as Json, "name", "mountpoint")
        : null;

  return {
    username,
    password,
    server,
    port: pickString(c, "port") ?? "2101",
    mountpoint:
      pickString(c, "defaultMountpoint", "default_mountpoint", "mountpoint") ??
      firstMountpoint ??
      "AUTO",
  };
}

export interface NormalizedRtkLicense {
  licenseId: string;
  status: RtkLicenseStatus;
  expiresAt: string | null;
  credentials: RtkCredentials | null;
  raw: Json;
}

export function normalizeRtkLicense(body: Json): NormalizedRtkLicense | null {
  const lic = unwrapLicense(body);
  const licenseId = pickString(lic, "id", "licenseId", "license_id");
  if (!licenseId) return null;

  return {
    licenseId,
    status: mapRemoteStatus(pickString(lic, "status", "state")),
    expiresAt: toIsoDate(
      lic.renewsAt ??
        lic.expiresAt ??
        lic.expires_at ??
        lic.endsAt ??
        lic.endDate ??
        lic.end_date ??
        lic.currentPeriodEnd ??
        lic.current_period_end,
    ),
    credentials: normalizeCredentials(lic.credentials ?? body.credentials),
    raw: lic,
  };
}

export function currentRtkMode(): RtkApiMode {
  return getRtkConfig().environment === "production" ? "production" : "test";
}

export function toLicenseRecord(
  normalized: NormalizedRtkLicense & { credentials: RtkCredentials },
  planLabel: string,
): RtkLicenseRecord {
  return {
    licenseId: normalized.licenseId,
    plan: planLabel,
    status: normalized.status,
    mode: currentRtkMode(),
    expiresAt: normalized.expiresAt,
    credentials: normalized.credentials,
  };
}

/** Licenças criadas pela API v2 têm id "lic_…" e só existem nas rotas /v2. */
export function isV2LicenseId(licenseId: string): boolean {
  return licenseId.trim().startsWith("lic_");
}

/** Lê uma licença v2 e junta as credenciais (GET /v2/licenses/{id}/credentials). */
async function fetchRtkLicenseV2(
  licenseId: string,
  timeoutMs?: number,
): Promise<NormalizedRtkLicense | null> {
  const path = `/licenses/${encodeURIComponent(licenseId)}`;
  const license = await rtkRequest("GET", path, { version: "v2", timeoutMs });
  if (!license.ok) {
    logRtkError({
      event: "license.fetch_failed",
      message: "Falha ao ler licença RTK (v2).",
      httpStatus: license.status,
      detail: `${license.error} (RTK-Request-Id: ${license.requestId ?? "—"})`,
    });
    return null;
  }
  const creds = await rtkRequest("GET", `${path}/credentials`, { version: "v2", timeoutMs });
  return normalizeRtkLicense({
    ...license.body,
    credentials: creds.ok ? creds.body : null,
  });
}

/** Lê a licença; as credenciais podem vir null logo após o provision. */
export async function fetchRtkLicense(
  licenseId: string,
  options: { timeoutMs?: number } = {},
): Promise<NormalizedRtkLicense | null> {
  if (isV2LicenseId(licenseId)) return fetchRtkLicenseV2(licenseId, options.timeoutMs);
  const result = await rtkRequest("GET", `/licenses/${encodeURIComponent(licenseId)}`, {
    timeoutMs: options.timeoutMs,
  });
  if (!result.ok) {
    logRtkError({
      event: "license.fetch_failed",
      message: "Falha ao ler licença RTK.",
      httpStatus: result.status,
      detail: `${result.error} (RTK-Request-Id: ${result.requestId ?? "—"})`,
    });
    return null;
  }
  return normalizeRtkLicense(result.body);
}

/** Espera as credenciais aparecerem (o caster pode demorar alguns segundos). */
export async function waitForRtkCredentials(
  licenseId: string,
  attempts = 3,
  delayMs = 2_000,
): Promise<NormalizedRtkLicense | null> {
  for (let i = 0; i < attempts; i += 1) {
    await sleep(delayMs);
    const license = await fetchRtkLicense(licenseId);
    if (license?.credentials) return license;
  }
  return null;
}
