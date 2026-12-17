import { after, NextResponse } from "next/server";
import { getRtkConfig } from "@/lib/rtk/config";
import { handleInboundRtkEvent, parseInboundRtkEvent } from "@/lib/rtk/inbound-webhook";
import { logRtkError } from "@/lib/rtk/logger";
import { rtkWebhookSecrets, verifyRtkSignature } from "@/lib/rtk/webhook-signature";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Webhook da RTKdata. Cadastre no portal (API > Webhooks):
 *   https://<seu domínio>/api/webhooks/rtkdata
 * e coloque o segredo de assinatura em RTK_WEBHOOK_SECRET.
 *
 * Responde 2xx em menos de 10 s e processa depois (after).
 * 4xx não é reenviado pela RTKdata; por isso só respondemos 401 para assinatura inválida.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const secrets = rtkWebhookSecrets(getRtkConfig().webhookSecret);

  const verification = verifyRtkSignature(
    rawBody,
    request.headers.get("RTK-Signature"),
    request.headers,
    secrets,
  );

  if (!verification.ok) {
    logRtkError({
      event: "webhook.signature_rejected",
      message: "Webhook RTK com assinatura inválida.",
      code: verification.reason,
    });
    const status = verification.reason === "secret_not_configured" ? 503 : 401;
    return NextResponse.json({ ok: false, error: verification.reason }, { status });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const event = parseInboundRtkEvent(body, request.headers);

  after(async () => {
    try {
      await handleInboundRtkEvent(event);
    } catch (error) {
      logRtkError({
        event: "webhook.processing_failed",
        message: "Falha ao processar webhook RTK.",
        detail: `${event.type} ${event.licenseId}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  });

  return NextResponse.json({ ok: true, received: event.type || "unknown" });
}
