import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";

/** Moldura comum das páginas de Recursos (cabeçalho, título e rodapé de ajuda). */
export function ResourcePage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main className="pt-[6.25rem] pb-16 sm:pt-[7.25rem] lg:pt-[8rem]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Link href="/recursos" className="text-sm text-muted hover:text-foreground">
            ← Recursos
          </Link>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-brand-geo">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 text-muted">{intro}</p>
          <div className="mt-10">{children}</div>
          <div className="mt-12 rounded-2xl border border-card-border bg-card p-6 text-sm text-muted">
            Não achou o que precisava?{" "}
            <Link href="/#contato" className="text-brand-geo hover:underline">
              Fale com o suporte DATAGEONTRIP
            </Link>{" "}
            ou veja a{" "}
            <Link href="/integracao" className="text-brand-geo hover:underline">
              Central de Integração
            </Link>
            .
          </div>
        </div>
      </main>
    </>
  );
}
