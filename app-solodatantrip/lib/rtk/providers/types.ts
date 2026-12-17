import "server-only";

import type { CreateRtkLicenseResult, RtkLicenseRecord } from "../types";

export interface RtkProvisionParams {
  customerName: string;
  customerEmail: string;
  /** Slug interno do plano (trial, mensal, trimestral, anual, quinquenal, empresa). */
  plan: string;
  idempotencyKey: string;
  /** Referência do cliente na loja (ex.: DATAGEONTRIP-<userId>). */
  customerReference?: string;
  /** Mantido por compatibilidade; a API v1 atual não recebe username. */
  username?: string;
  country?: string;
  /** Número de streams (seats) da licença paga. */
  maxConnections?: number;
}

export interface RtkRenewParams extends RtkProvisionParams {
  previousLicenseId: string | null;
}

export interface RtkProvider {
  readonly name: string;
  provision(params: RtkProvisionParams): Promise<CreateRtkLicenseResult>;
  renew(params: RtkRenewParams): Promise<CreateRtkLicenseResult>;
}

export type { RtkLicenseRecord, CreateRtkLicenseResult };
