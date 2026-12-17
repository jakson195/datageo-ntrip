import { createHmac, randomBytes, randomUUID } from "crypto";
import type { Plan } from "@prisma/client";
import { getTrialDurationDays, isTrialPlan } from "@/lib/ntrip/trial-config";

function defaultCasterHost(): string {
  return process.env.NTRIP_SERVER?.trim() || "sa.geodnet.com";
}

function defaultCasterPort(): string {
  return process.env.NTRIP_PORT?.trim() || "2101";
}

function defaultMountpoint(): string {
  return process.env.NTRIP_MOUNTPOINT?.trim() || "AUTO";
}

function defaultMode(): "test" | "production" {
  const raw = process.env.RTK_API_MODE?.trim().toLowerCase();
  return raw === "production" || raw === "prod" ? "production" : "test";
}

function sanitizeUsernamePart(value: string): string {
  return value.replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase() || "user";
}

/** Usuário NTRIP enviado à RTKdata (API v2): dgntrip_<nome do e-mail>_<código>. */
export function generateRtkUsername(email: string): string {
  const localPart = sanitizeUsernamePart(email.split("@")[0] ?? "user");
  const suffix = randomBytes(2).toString("hex");
  return `dgntrip_${localPart}_${suffix}`;
}

/** Senha NTRIP aleatória (12 caracteres, letras e números). */
export function generateRtkPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function generateLocalNtripLicense(
  email: string,
  plan: Pick<Plan, "slug" | "durationDays">,
) {
  const username = generateRtkUsername(email);
  const password = randomBytes(9).toString("base64url").slice(0, 12);
  const durationDays = isTrialPlan(plan.slug)
    ? getTrialDurationDays(plan.durationDays)
    : plan.durationDays;
  const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

  return {
    licenseId: `local-${randomUUID()}`,
    plan: plan.slug,
    status: "active" as const,
    mode: defaultMode(),
    expiresAt: expiresAt.toISOString(),
    credentials: {
      server: defaultCasterHost(),
      port: defaultCasterPort(),
      mountpoint: defaultMountpoint(),
      username,
      password,
    },
  };
}

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

function credentialSecret(): string {
  return (
    process.env.RTK_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "dev-only-rtk-credential-seed"
  );
}

function hmac(seed: string): Buffer {
  return createHmac("sha256", credentialSecret()).update(seed).digest();
}

/**
 * Usuário determinístico a partir de uma semente (a Idempotency-Key):
 * a mesma operação repetida gera o mesmo usuário, e a RTKdata aceita a repetição.
 */
export function deriveRtkUsername(email: string, seed: string): string {
  const localPart = sanitizeUsernamePart(email.split("@")[0] ?? "user");
  return `dgntrip_${localPart}_${hmac(`u:${seed}`).toString("hex").slice(0, 4)}`;
}

/** Senha determinística e secreta (HMAC com o segredo do servidor). */
export function deriveRtkPassword(seed: string): string {
  return Array.from(hmac(`p:${seed}`).subarray(0, 12), (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join("");
}
