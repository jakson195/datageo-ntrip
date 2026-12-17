import "server-only";

import { prisma } from "@/lib/db/prisma";
import { rtkLicenseRepository } from "@/lib/db/repositories/rtk-license.repository";
import { saveRtkLicenseForUser } from "@/lib/users-store";
import { appendRtkAuditLog } from "./audit-log";
import { logRtkError } from "./logger";
import { fetchRtkLicense, normalizeRtkLicense, toLicenseRecord } from "./rtkdata-client";
import type { RtkLicenseStatus } from "./license-status";

/** Eventos que a RTKdata envia para integrações v1 (8 tipos). */
const POSITIVE_EVENTS = new Set([
  "license.activated",
  "license.reactivated",
  "license.renewed",
  "license.updated",
  "license.created",
  "license.converted",
  "license.extended",
]);

const NEGATIVE_EVENTS: Record<string, RtkLicenseStatus> = {
  "license.suspended": "suspended",
  "license.cancelled": "expired",
  "license.canceled": "expired",
  "license.expired": "expired",
  "license.ended": "expired",
};

type Json = Record<string, unknown>;

export interface InboundRtkEvent {
  type: string;
  licenseId: string | null;
  deliveryId: string | null;
}

/** Aceita payload v1 (objeto da licença) e v2 (envelope do evento). */
export function parseInboundRtkEvent(body: Json, headers: Headers): InboundRtkEvent {
  const data = (body.data && typeof body.data === "object" ? body.data : null) as Json | null;
  const object = (data?.object && typeof data.object === "object" ? data.object : data) as Json | null;

  const type = String(
    body.type ?? body.event ?? body.eventType ?? headers.get("RTK-Event") ?? headers.get("RTK-Event-Type") ?? "",
  ).toLowerCase();

  const licenseFromBody = normalizeRtkLicense(object ?? (body.license as Json) ?? body);
  const licenseId =
    licenseFromBody?.licenseId ??
    (typeof body.licenseId === "string" ? body.licenseId : null) ??
    (typeof body.license_id === "string" ? body.license_id : null);

  const deliveryId =
    (typeof body.id === "string" && body.id !== licenseId ? body.id : null) ??
    headers.get("RTK-Delivery-Id") ??
    headers.get("RTK-Event-Id");

  return { type, licenseId, deliveryId };
}

export async function handleInboundRtkEvent(event: InboundRtkEvent): Promise<void> {
  if (event.type === "webhook.ping" || !event.licenseId) return;

  const local = await rtkLicenseRepository.findByLicenseId(event.licenseId);
  if (!local) {
    logRtkError({
      event: "webhook.unknown_license",
      message: "Webhook RTK para licença que não existe no banco local.",
      detail: `${event.type} ${event.licenseId}`,
    });
    return;
  }

  const negativeStatus = NEGATIVE_EVENTS[event.type];

  if (negativeStatus) {
    await rtkLicenseRepository.updateByLicenseId(event.licenseId, { status: negativeStatus });
    if (local.isPrimary) {
      await prisma.user.update({
        where: { id: local.userId },
        data: { credentialsActive: false, streams: 0 },
      });
    }
  } else if (POSITIVE_EVENTS.has(event.type)) {
    // O webhook só avisa; o estado oficial vem do GET /licenses/{id}.
    const remote = await fetchRtkLicense(event.licenseId);
    if (!remote) return;

    if (remote.credentials && local.isPrimary) {
      await saveRtkLicenseForUser(
        local.userId,
        toLicenseRecord({ ...remote, credentials: remote.credentials }, local.plan),
      );
    } else {
      await rtkLicenseRepository.updateByLicenseId(event.licenseId, {
        status: remote.status,
        expiresAt: remote.expiresAt ? new Date(remote.expiresAt) : undefined,
      });
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: local.userId },
    select: { email: true },
  });

  await appendRtkAuditLog({
    action: "license.webhook",
    userId: local.userId,
    userEmail: user?.email ?? "",
    licenseId: event.licenseId,
    ip: "rtkdata-webhook",
    metadata: { type: event.type, deliveryId: event.deliveryId },
  });
}
