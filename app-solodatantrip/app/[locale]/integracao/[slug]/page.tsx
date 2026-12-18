import Link from "next/link";
import { notFound } from "next/navigation";
import { NtripConnectionCard } from "@/components/ntrip-connection-card";
import { SiteHeader } from "@/components/site-header";
import { findGuide, INTEGRATION_GUIDES } from "@/lib/integration-guides";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) return { title: "Guia não encontrado | DATAGEONTRIP" };
  return {
    title: `${guide.title} — configurar RTK | DATAGEONTRIP`,
    description: guide.short,
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) notFound();

  const others = INTEGRATION_GUIDES.filter((g) => g.slug !== guide.slug);

  return (
    <>
      <SiteHeader />
      <main className="pt-[6.25rem] pb-16 sm:pt-[7.25rem] lg:pt-[8rem]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Link href="/integracao" className="text-sm text-muted hover:text-foreground">
            ← Central de Integração
          </Link>

          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{guide.title}</h1>
          <p className="mt-3 text-muted">{guide.intro}</p>

          <div className="mt-6 flex flex-wrap gap-2">
            {guide.devices.map((d) => (
              <span key={d} className="rounded-full border border-card-border bg-card px-3 py-1 text-xs text-muted">
                {d}
              </span>
            ))}
          </div>

          <section className="mt-10 rounded-2xl border border-card-border bg-card p-6">
            <h2 className="text-lg font-semibold">Antes de começar</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
              {guide.requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold">Passo a passo</h2>
            <ol className="mt-6 space-y-4">
              {guide.steps.map((step, i) => (
                <li key={step.title} className="flex gap-4 rounded-2xl border border-card-border bg-card p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-geo/15 font-semibold text-brand-geo">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-10">
            <NtripConnectionCard />
          </section>

          <section className="mt-10 rounded-2xl border border-card-border bg-card p-6">
            <h2 className="text-lg font-semibold">Dicas</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
              {guide.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">
              Os nomes dos menus podem mudar conforme a versão do app ou do firmware. Ficou travado?{" "}
              <Link href="/#contato" className="text-brand-geo hover:underline">
                Fale com o suporte
              </Link>
              .
            </p>
          </section>

          <section className="mt-12">
            <h2 className="text-lg font-semibold">Outros guias</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {others.map((g) => (
                <Link
                  key={g.slug}
                  href={`/integracao/${g.slug}`}
                  className="rounded-xl border border-card-border bg-card p-4 text-sm transition hover:border-brand-geo/60"
                >
                  <span className="font-medium">{g.title}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
