/**
 * Planos DATAGEONTRIP (valores em reais).
 * billingPriceBrl é o valor cobrado no período; o mesmo valor vai para o banco
 * pelo scripts/ensure-plans.mjs a cada deploy — mantenha os dois iguais.
 */

export type MarketingPlan = {
  slug: string;
  name: string;
  /** Preço mensal equivalente exibido no card (BRL). null = sob consulta. */
  monthlyBrl: number | null;
  periodLabel: string;
  summary: string;
  features: string[];
  cta: string;
  href: string;
  highlight?: boolean;
  badge?: string;
  badgeVariant?: "popular" | "tco";
  /** Preço total cobrado no período (BRL) — usado no banco */
  billingPriceBrl: number;
  durationDays: number;
  maxDevices: number;
};

/** Preço do plano mensal: referência para mostrar a economia dos outros planos. */
export const MONTHLY_REFERENCE_BRL = 260;

export function formatPlanBrl(value: number, monthly = false): string {
  const formatted = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
  return monthly ? `${formatted} / mês` : formatted;
}

/** Economia em % em relação ao plano mensal, arredondada. */
export function savingsPercent(plan: MarketingPlan): number | null {
  if (plan.monthlyBrl == null || plan.monthlyBrl >= MONTHLY_REFERENCE_BRL) return null;
  return Math.round((1 - plan.monthlyBrl / MONTHLY_REFERENCE_BRL) * 100);
}

const CHECKOUT_HREF = "/area-cliente/assinatura";

export const MARKETING_PLANS: MarketingPlan[] = [
  {
    slug: "mensal",
    name: "Plano Mensal",
    monthlyBrl: 260,
    periodLabel: "/ mês",
    summary: "Comece hoje, cancele quando quiser.",
    features: [
      "Conjunto completo de recursos RTK, sem limitação de desempenho",
      "1 licença = 1 fluxo de dados simultâneo",
      "Troque de dispositivo quando quiser",
    ],
    cta: "Assinar Mensal",
    href: CHECKOUT_HREF,
    billingPriceBrl: 260,
    durationDays: 30,
    maxDevices: 1,
  },
  {
    slug: "trimestral",
    name: "Plano Trimestral",
    monthlyBrl: 216,
    periodLabel: "/ mês",
    summary: "Economize 17% pagando a cada 3 meses (R$ 648 no trimestre).",
    features: [
      "Todos os recursos RTK do plano mensal",
      "1 licença com renovação trimestral",
      "Suporte por WhatsApp",
    ],
    cta: "Assinar Trimestral",
    href: CHECKOUT_HREF,
    billingPriceBrl: 648,
    durationDays: 90,
    maxDevices: 2,
  },
  {
    slug: "anual",
    name: "Plano Anual",
    monthlyBrl: 199.98,
    periodLabel: "/ mês",
    summary: "Economize 23% com um ano inteiro de acesso (R$ 2.399,76 no ano).",
    features: [
      "Todos os recursos principais do RTK",
      "Adicione licenças à medida que sua empresa cresce",
      "Suporte prioritário",
    ],
    cta: "Assinar Anual",
    href: CHECKOUT_HREF,
    highlight: true,
    badge: "POPULAR",
    badgeVariant: "popular",
    billingPriceBrl: 2399.76,
    durationDays: 365,
    maxDevices: 3,
  },
  {
    slug: "quinquenal",
    name: "Plano de 5 anos",
    monthlyBrl: 192,
    periodLabel: "/ mês",
    summary: "Economize 26% — o menor custo total entre os planos (R$ 11.520 em 5 anos).",
    features: [
      "Faça um orçamento e concentre-se no trabalho de campo",
      "Adicione licenças extras com preço fixo",
      "Suporte prioritário",
    ],
    cta: "Assinar 5 anos",
    href: CHECKOUT_HREF,
    badge: "MENOR CUSTO",
    badgeVariant: "tco",
    billingPriceBrl: 11520,
    durationDays: 365 * 5,
    maxDevices: 5,
  },
  {
    slug: "empresa",
    name: "Empresa",
    monthlyBrl: null,
    periodLabel: "",
    summary: "Preços por volume e faturamento centralizado.",
    features: [
      "Gerente de sucesso dedicado",
      "Adaptável às suas necessidades",
      "Pedido de compra / faturamento",
      "Vários acessos simultâneos",
    ],
    cta: "Solicite um orçamento",
    href: "/#contato",
    billingPriceBrl: 0,
    durationDays: 365,
    maxDevices: 50,
  },
];

/** Planos persistidos no PostgreSQL (trial + assinaturas) */
export const DATABASE_PLANS = [
  { slug: "trial", name: "Trial", price: 0, durationDays: 30, maxDevices: 1 },
  ...MARKETING_PLANS.filter((p) => p.slug !== "empresa").map((p) => ({
    slug: p.slug,
    name: p.name,
    price: p.billingPriceBrl,
    durationDays: p.durationDays,
    maxDevices: p.maxDevices,
  })),
  {
    slug: "empresa",
    name: "Empresa",
    price: 0,
    durationDays: 365,
    maxDevices: 50,
  },
];
