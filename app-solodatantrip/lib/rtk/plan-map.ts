import "server-only";

/**
 * Slugs internos (pt-BR) → produto/prazo da Reseller API v1 da RTKdata.
 * `product`: ntrip_license (pago) | ntrip_demo (trial)
 * `term`: monthly (1–11) | annual (1–5), com `termAmount`.
 */
export type RtkApiPlanLabel = "trial" | "monthly" | "annual";

export interface RtkPlanSpec {
  /** Rótulo salvo na licença local (compatível com os dados já existentes). */
  label: RtkApiPlanLabel;
  product: "ntrip_license" | "ntrip_demo";
  term?: "monthly" | "annual";
  termAmount?: number;
  trialDurationDays?: 7 | 14 | 30;
  /** Prazo na API v2: meses (1–12) ou anos (gera expiresAt absoluto). */
  v2Months?: number;
  v2Years?: number;
}

const PAID_SPECS: Record<string, Omit<RtkPlanSpec, "product">> = {
  mensal: { label: "monthly", term: "monthly", termAmount: 1, v2Months: 1 },
  monthly: { label: "monthly", term: "monthly", termAmount: 1, v2Months: 1 },
  trimestral: { label: "monthly", term: "monthly", termAmount: 3, v2Months: 3 },
  quarterly: { label: "monthly", term: "monthly", termAmount: 3, v2Months: 3 },
  anual: { label: "annual", term: "annual", termAmount: 1, v2Months: 12 },
  annual: { label: "annual", term: "annual", termAmount: 1, v2Months: 12 },
  quinquenal: { label: "annual", term: "annual", termAmount: 5, v2Years: 5 },
  empresa: { label: "annual", term: "annual", termAmount: 1, v2Months: 12 },
};

function resolveTrialDays(): 7 | 14 | 30 {
  const raw = Number(process.env.TRIAL_DURATION_DAYS ?? 30);
  if (raw <= 7) return 7;
  if (raw <= 14) return 14;
  return 30;
}

export function resolveRtkPlanSpec(slug: string): RtkPlanSpec | null {
  const normalized = slug.trim().toLowerCase();
  if (normalized === "trial" || normalized === "demo") {
    return { label: "trial", product: "ntrip_demo", trialDurationDays: resolveTrialDays() };
  }
  const paid = PAID_SPECS[normalized];
  return paid ? { ...paid, product: "ntrip_license" } : null;
}

export function mapPlanSlugToRtkApi(slug: string): RtkApiPlanLabel | null {
  return resolveRtkPlanSpec(slug)?.label ?? null;
}

export function isRtkProvisionablePlan(slug: string): boolean {
  return resolveRtkPlanSpec(slug) !== null;
}

/** Corpo de prazo para POST /v2/licenses, /extend e /convert. */
export function v2TermBody(spec: RtkPlanSpec): { months: number } | { expiresAt: string } {
  if (spec.v2Years) {
    const end = new Date();
    end.setUTCFullYear(end.getUTCFullYear() + spec.v2Years);
    return { expiresAt: end.toISOString() };
  }
  return { months: spec.v2Months ?? 1 };
}
