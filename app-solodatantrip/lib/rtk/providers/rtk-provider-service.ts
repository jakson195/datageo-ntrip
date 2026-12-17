import "server-only";

import { createHash } from "crypto";
import { getRtkConfig, isRtkApiConfigured } from "../config";
import { resolveRtkPlanSpec } from "../plan-map";
import { resolveRtkProvider } from "./multi-provider";
import type { RtkProvider, RtkProvisionParams } from "./types";
import type { CreateRtkLicenseResult } from "../types";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Chave estável para que um clique repetido (ou um retry) não crie duas licenças.
 * Mesmo e-mail + plano + dia → mesma chave → a API devolve a licença já criada.
 */
function defaultIdempotencyKey(...parts: string[]): string {
  return createHash("sha256").update(parts.join(":")).digest("hex").slice(0, 40);
}

export class RTKProviderService {
  private readonly provider: RtkProvider;

  constructor(provider?: RtkProvider) {
    this.provider = provider ?? resolveRtkProvider();
  }

  getProviderName(): string {
    return this.provider.name;
  }

  isConfigured(): boolean {
    return isRtkApiConfigured();
  }

  getDefaultPlan(): string {
    return getRtkConfig().defaultPlan;
  }

  private buildReference(customerReference: string | undefined, email: string): string {
    const shop = getRtkConfig().shopName;
    return customerReference?.trim() || `${shop}:${email}`;
  }

  async createLicense(
    customerName: string,
    customerEmail: string,
    plan?: string,
    idempotencyKey?: string,
    customerReference?: string,
  ): Promise<CreateRtkLicenseResult> {
    if (!this.isConfigured()) {
      return {
        ok: false,
        error: "Provisionamento RTK não configurado no servidor.",
        code: "NOT_CONFIGURED",
      };
    }

    const trimmedName = customerName.trim();
    const trimmedEmail = customerEmail.trim().toLowerCase();
    const selectedPlan = (plan?.trim() || this.getDefaultPlan()).toLowerCase();

    if (!trimmedName && !trimmedEmail) {
      return {
        ok: false,
        error: "Nome ou e-mail do cliente é obrigatório.",
        code: "VALIDATION_ERROR",
      };
    }

    if (!resolveRtkPlanSpec(selectedPlan)) {
      return {
        ok: false,
        error: `Plano "${selectedPlan}" não é suportado pela API RTKdata.`,
        code: "VALIDATION_ERROR",
      };
    }

    const config = getRtkConfig();
    const params: RtkProvisionParams = {
      customerName: trimmedName,
      customerEmail: trimmedEmail,
      plan: selectedPlan,
      idempotencyKey:
        idempotencyKey?.trim() ||
        defaultIdempotencyKey("provision", trimmedEmail, selectedPlan, today()),
      customerReference: this.buildReference(customerReference, trimmedEmail),
      country: config.defaultCountry,
      maxConnections: config.defaultMaxConnections,
    };

    return this.provider.provision(params);
  }

  /**
   * Renova a licença existente (POST /licenses/{id}/renew). Use uma chave nova
   * por renovação; o padrão é uma por licença por dia.
   */
  async renewLicense(
    customerName: string,
    customerEmail: string,
    previousLicenseId: string | null,
    plan?: string,
    idempotencyKey?: string,
    customerReference?: string,
  ): Promise<CreateRtkLicenseResult> {
    if (!this.isConfigured()) {
      return {
        ok: false,
        error: "Provisionamento RTK não configurado no servidor.",
        code: "NOT_CONFIGURED",
      };
    }

    const selectedPlan = (plan?.trim() || this.getDefaultPlan()).toLowerCase();
    if (!resolveRtkPlanSpec(selectedPlan)) {
      return {
        ok: false,
        error: `Plano "${selectedPlan}" não é suportado pela API RTKdata.`,
        code: "VALIDATION_ERROR",
      };
    }

    const email = customerEmail.trim().toLowerCase();
    const config = getRtkConfig();
    return this.provider.renew({
      customerName: customerName.trim(),
      customerEmail: email,
      plan: selectedPlan,
      previousLicenseId,
      idempotencyKey:
        idempotencyKey?.trim() ||
        defaultIdempotencyKey("renew", previousLicenseId ?? email, selectedPlan, today()),
      customerReference: this.buildReference(customerReference, email),
      country: config.defaultCountry,
      maxConnections: config.defaultMaxConnections,
    });
  }
}

export const rtkProviderService = new RTKProviderService();

/** @deprecated Use rtkProviderService.createLicense */
export async function createRTKLicense(
  customerName: string,
  customerEmail: string,
  plan?: string,
  idempotencyKey?: string,
): Promise<CreateRtkLicenseResult> {
  return rtkProviderService.createLicense(customerName, customerEmail, plan, idempotencyKey);
}

/** Compatibilidade com fluxo de cadastro existente */
export async function provisionRtkAccount(params: {
  email: string;
  name: string;
  idempotencyKey: string;
}): Promise<CreateRtkLicenseResult> {
  return rtkProviderService.createLicense(
    params.name,
    params.email,
    undefined,
    params.idempotencyKey,
  );
}
