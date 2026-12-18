import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata = {
  title: "Recursos | DATAGEONTRIP",
  description:
    "Mapa de cobertura, Central de Integração, guia de início, solução de problemas e perguntas frequentes da DATAGEONTRIP.",
};

const featured = [
  {
    href: "/cobertura",
    title: "Mapa de cobertura",
    text: "Veja a precisão esperada (2 cm ou 10 cm) na sua região antes de começar.",
  },
  {
    href: "/integracao",
    title: "Central de Integração",
    text: "Guias passo a passo para Emlid, drones DJI, coletoras Android e receptores de topografia.",
  },
];

const more = [
  { href: "/como-comecar", title: "Como começar", text: "Do cadastro ao FIX RTK em 5 passos." },
  { href: "/solucao-de-problemas", title: "Solução de problemas", text: "Float, sem correção, erro de senha e mais." },
  { href: "/perguntas-frequentes", title: "Perguntas frequentes", text: "Serviço, conta, trial e pagamento." },
];

export default function RecursosPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-[6.25rem] pb-16 sm:pt-[7.25rem] lg:pt-[8rem]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-geo">Recursos</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Tudo para trabalhar com RTK sem complicação
            </h1>
            <p className="mt-3 text-muted">
              Confira a cobertura, configure seu equipamento e tire dúvidas — em um só lugar.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {featured.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-brand-geo/40 bg-card p-8 transition hover:border-brand-geo"
              >
                <h2 className="text-2xl font-bold group-hover:text-brand-geo">{item.title}</h2>
                <p className="mt-3 text-muted">{item.text}</p>
                <p className="mt-5 text-sm font-medium text-brand-geo">Abrir →</p>
              </Link>
            ))}
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            {more.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-card-border bg-card p-6 transition hover:border-brand-geo/60"
              >
                <h2 className="text-lg font-semibold group-hover:text-brand-geo">{item.title}</h2>
                <p className="mt-2 text-sm text-muted">{item.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
