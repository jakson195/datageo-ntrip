import Link from "next/link";
import { CoverageMapViewport } from "@/components/coverage-map-viewport";
import { NtripConnectionCard } from "@/components/ntrip-connection-card";
import { SiteHeader } from "@/components/site-header";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export const metadata = {
  title: "Mapa de cobertura RTK | DATAGEONTRIP",
  description:
    "Consulte a cobertura de correção GNSS (2 cm e 10 cm) por região. Dados Geodnet, mesma base do mapa RTK Data.",
};

export default function CoberturaPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-[6.25rem] pb-16 sm:pt-[7.25rem] lg:pt-[8rem]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-geo">
              Cobertura GNSS
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Mapa de cobertura RTK
            </h1>
            <p className="mt-3 text-muted">
              Pesquise sua cidade ou clique no mapa para ver a precisão estimada (2 cm ou
              10 cm). Mapa interativo da rede{" "}
              <a
                href="https://rtkdata.com/coverage/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-geo hover:underline"
              >
                RTK Data
              </a>
              .
            </p>
          </div>
          <CoverageMapViewport />
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-card-border bg-card p-6">
              <h2 className="font-semibold">Área de 2 cm</h2>
              <p className="mt-2 text-sm text-muted">
                Bases próximas o suficiente para precisão centimétrica com solução FIX — ideal para
                topografia, georreferenciamento e drones.
              </p>
            </div>
            <div className="rounded-2xl border border-card-border bg-card p-6">
              <h2 className="font-semibold">Área de 10 cm</h2>
              <p className="mt-2 text-sm text-muted">
                Mais longe das bases: a correção funciona, com precisão decimétrica. Bom para
                agricultura, mapeamento e navegação.
              </p>
            </div>
            <div className="rounded-2xl border border-card-border bg-card p-6">
              <h2 className="font-semibold">Teste no seu ponto</h2>
              <p className="mt-2 text-sm text-muted">
                O trial grátis de 30 dias é a melhor forma de confirmar a cobertura no seu local de
                trabalho.
              </p>
              <Link href="/cadastro" className="mt-3 inline-block text-sm font-medium text-brand-geo hover:underline">
                Começar trial →
              </Link>
            </div>
          </div>

          <div className="mt-10">
            <NtripConnectionCard />
          </div>

          <p className="mt-8 text-center text-sm text-muted">
            Já tem cobertura?{" "}
            <Link href="/integracao" className="text-brand-geo hover:underline">
              Veja como configurar seu equipamento
            </Link>
            . Sem cobertura na sua área?{" "}
            <Link href="/#contato" className="text-brand-geo hover:underline">
              Fale com a gente
            </Link>
            .
          </p>
        </div>
      </main>
    </>
  );
}
