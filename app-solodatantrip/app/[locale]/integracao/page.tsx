import Link from "next/link";
import { NtripConnectionCard } from "@/components/ntrip-connection-card";
import { SiteHeader } from "@/components/site-header";
import { INTEGRATION_GUIDES } from "@/lib/integration-guides";

export const metadata = {
  title: "Central de Integração NTRIP | DATAGEONTRIP",
  description:
    "Guias passo a passo para configurar a correção RTK DATAGEONTRIP em receptores Emlid, drones DJI, coletoras Android e receptores GNSS de topografia.",
};

export default function IntegracaoPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-[6.25rem] pb-16 sm:pt-[7.25rem] lg:pt-[8rem]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-geo">
              Central de Integração
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Configure seu equipamento em poucos minutos
            </h1>
            <p className="mt-3 text-muted">
              Qualquer receptor GNSS com cliente NTRIP funciona com a DATAGEONTRIP. Escolha seu
              equipamento e siga o passo a passo, ou use os dados de conexão abaixo direto no seu
              software de campo.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {INTEGRATION_GUIDES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/integracao/${guide.slug}`}
                className="group rounded-2xl border border-card-border bg-card p-6 transition hover:border-brand-geo/60"
              >
                <h2 className="text-lg font-semibold group-hover:text-brand-geo">{guide.title}</h2>
                <p className="mt-2 text-sm text-muted">{guide.short}</p>
                <p className="mt-4 text-sm font-medium text-brand-geo">Ver guia →</p>
              </Link>
            ))}
          </div>

          <div className="mt-12">
            <NtripConnectionCard />
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            {[
              {
                title: "1. Crie sua conta",
                text: "O trial grátis libera usuário e senha RTK na hora.",
                href: "/cadastro",
                cta: "Começar trial",
              },
              {
                title: "2. Confira a cobertura",
                text: "Veja no mapa a precisão esperada na sua região.",
                href: "/cobertura",
                cta: "Abrir mapa",
              },
              {
                title: "3. Precisa de ajuda?",
                text: "Nosso suporte ajuda a configurar o seu equipamento.",
                href: "/#contato",
                cta: "Falar com o suporte",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-card-border bg-card p-6">
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted">{item.text}</p>
                <Link href={item.href} className="mt-4 inline-block text-sm font-medium text-brand-geo hover:underline">
                  {item.cta} →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
