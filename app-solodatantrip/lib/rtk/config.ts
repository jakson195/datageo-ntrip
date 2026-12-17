import "server-only";

export type RtkEnvironment = "sandbox" | "production";

/** Base da Reseller API v1 da RTKdata (docs.rtkdata.com/reseller-hub/api/api-v1). */
const DEFAULT_API_BASE_URL = "https://reseller.rtkdata.com/v1";

/** Hosts da API antiga; se aparecerem no .env, usamos a URL atual. */
const LEGACY_HOSTS = ["rtkdata-reseller-1.onrender.com"];

/** Nome da loja: vai no User-Agent e no prefixo do customerReference. */
const DEFAULT_SHOP_NAME = "DATAGEONTRIP";

function resolveEnvironment(): RtkEnvironment {
  const raw = process.env.RTK_API_MODE?.trim().toLowerCase();
  if (raw === "production" || raw === "prod" || raw === "live") return "production";
  return "sandbox";
}

let legacyWarningShown = false;

function resolveApiBaseUrl(): string {
  const explicit =
    process.env.RTK_API_BASE_URL?.trim() ||
    process.env.RTK_API_URL?.trim() ||
    process.env.RTK_API_URL_PRODUCTION?.trim() ||
    process.env.RTK_RESELLER_API_URL?.trim();

  if (!explicit) return DEFAULT_API_BASE_URL;

  const cleaned = explicit.replace(/\/provision\/?$/, "").replace(/\/$/, "");
  if (LEGACY_HOSTS.some((host) => cleaned.includes(host))) {
    if (!legacyWarningShown) {
      legacyWarningShown = true;
      console.warn(
        JSON.stringify({
          service: "rtk-license",
          level: "warn",
          event: "config.legacy_base_url",
          message: `RTK_API_BASE_URL aponta para a API antiga; usando ${DEFAULT_API_BASE_URL}.`,
        }),
      );
    }
    return DEFAULT_API_BASE_URL;
  }

  return cleaned;
}

function resolveApiKey(environment: RtkEnvironment): string | null {
  if (environment === "production") {
    return (
      process.env.RTK_API_KEY_PRODUCTION?.trim() ||
      process.env.RTK_API_KEY_LIVE?.trim() ||
      null
    );
  }

  return (
    process.env.RTK_API_KEY_TEST?.trim() ||
    process.env.RTK_API_KEY?.trim() ||
    process.env.RTK_RESELLER_API_TOKEN?.trim() ||
    null
  );
}

function resolvePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw ?? fallback);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export interface RtkConfig {
  environment: RtkEnvironment;
  apiBaseUrl: string;
  /** @deprecated use apiBaseUrl + "/provision" */
  apiUrl: string;
  apiKey: string | null;
  defaultPlan: string;
  defaultCountry: string;
  /** Número de streams (seats) por licença paga. */
  defaultMaxConnections: number;
  isProduction: boolean;
  shopName: string;
  /** Segredo de assinatura do endpoint de webhook cadastrado no portal RTKdata. */
  webhookSecret: string | null;
}

export function getRtkConfig(): RtkConfig {
  const environment = resolveEnvironment();
  const apiBaseUrl = resolveApiBaseUrl();
  const apiKey = resolveApiKey(environment);

  return {
    environment,
    apiBaseUrl,
    apiUrl: `${apiBaseUrl}/provision`,
    apiKey,
    defaultPlan:
      process.env.RTK_DEFAULT_PLAN?.trim() ||
      process.env.RTK_PROVISION_PLAN?.trim() ||
      "trial",
    defaultCountry: process.env.RTK_DEFAULT_COUNTRY?.trim() || "BR",
    defaultMaxConnections: Math.min(
      resolvePositiveInt(
        process.env.RTK_DEFAULT_SEATS ?? process.env.RTK_DEFAULT_MAX_CONNECTIONS,
        1,
      ),
      999,
    ),
    isProduction: environment === "production",
    shopName: process.env.RTK_SHOP_NAME?.trim() || DEFAULT_SHOP_NAME,
    webhookSecret: process.env.RTK_WEBHOOK_SECRET?.trim() || null,
  };
}

export function isRtkApiConfigured(): boolean {
  return Boolean(getRtkConfig().apiKey);
}

/** @deprecated Use isRtkApiConfigured */
export function isRtkProvisionEnabled(): boolean {
  return isRtkApiConfigured();
}

/** customerReference enviado à RTKdata: DATAGEONTRIP-<id do usuário>. */
export function rtkCustomerReference(userId: string): string {
  return `${getRtkConfig().shopName}-${userId}`;
}
