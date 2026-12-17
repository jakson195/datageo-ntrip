import "server-only";

import { createHmac, timingSafeEqual } from "crypto";

/**
 * Verificação do cabeçalho RTK-Signature (HMAC-SHA256 sobre o horário de
 * entrega e o corpo bruto, com o segredo do endpoint).
 *
 * A documentação pública não detalha o formato exato do cabeçalho. Aceitamos:
 *   - "t=<timestamp>,v1=<hex>" (estilo Stripe), assinando "<t>.<corpo>"
 *   - assinatura pura + timestamp em RTK-Timestamp / RTK-Delivery-Time
 * CONFIRMAR o formato em API > Docs e remover as variantes que não se aplicam.
 */

const TOLERANCE_SECONDS = 5 * 60;

export interface ParsedSignature {
  timestamp: string | null;
  signatures: string[];
}

export function parseRtkSignature(header: string, headers: Headers): ParsedSignature {
  const parts = header.split(",").map((p) => p.trim()).filter(Boolean);
  let timestamp: string | null = null;
  const signatures: string[] = [];

  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq > 0 && /^[a-z0-9_]+$/i.test(part.slice(0, eq))) {
      const key = part.slice(0, eq).toLowerCase();
      const value = part.slice(eq + 1);
      if (key === "t" || key === "ts" || key === "timestamp") timestamp = value;
      else if (key.startsWith("v") || key === "sig" || key === "signature") signatures.push(value);
    } else {
      signatures.push(part.replace(/^sha256=/i, ""));
    }
  }

  timestamp ??=
    headers.get("RTK-Timestamp") ??
    headers.get("RTK-Delivery-Time") ??
    headers.get("RTK-Signature-Timestamp");

  return { timestamp, signatures };
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function isFresh(timestamp: string): boolean {
  const n = Number(timestamp);
  const ms = Number.isFinite(n)
    ? n > 1_000_000_000_000
      ? n
      : n * 1000
    : new Date(timestamp).getTime();
  if (!Number.isFinite(ms)) return false;
  return Math.abs(Date.now() - ms) <= TOLERANCE_SECONDS * 1000;
}

export function verifyRtkSignature(
  rawBody: string,
  header: string | null,
  headers: Headers,
  secrets: string[],
): { ok: true } | { ok: false; reason: string } {
  if (!header) return { ok: false, reason: "missing_signature" };
  if (secrets.length === 0) return { ok: false, reason: "secret_not_configured" };

  const { timestamp, signatures } = parseRtkSignature(header, headers);
  if (!timestamp) return { ok: false, reason: "missing_timestamp" };
  if (!isFresh(timestamp)) return { ok: false, reason: "stale_timestamp" };
  if (signatures.length === 0) return { ok: false, reason: "missing_signature" };

  const payloads = [`${timestamp}.${rawBody}`, `${timestamp}${rawBody}`];

  for (const secret of secrets) {
    for (const payload of payloads) {
      const mac = createHmac("sha256", secret).update(payload, "utf8");
      const digest = mac.digest();
      const hex = digest.toString("hex");
      const b64 = digest.toString("base64");
      for (const sig of signatures) {
        if (safeEqual(sig.toLowerCase(), hex) || safeEqual(sig, b64)) return { ok: true };
      }
    }
  }

  return { ok: false, reason: "signature_mismatch" };
}

/** RTK_WEBHOOK_SECRET aceita mais de um segredo separado por vírgula (troca de segredo). */
export function rtkWebhookSecrets(raw: string | null | undefined): string[] {
  return (raw ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}
