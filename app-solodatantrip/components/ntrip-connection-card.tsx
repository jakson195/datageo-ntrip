import Link from "next/link";
import { NTRIP_CONNECTION } from "@/lib/integration-guides";

/** Dados de conexão NTRIP da rede usada pelo DATAGEONTRIP. */
export function NtripConnectionCard() {
  return (
    <section className="rounded-2xl border border-card-border bg-card p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-geo">
        Dados de conexão
      </p>
      <h2 className="mt-2 text-xl font-bold sm:text-2xl">Use estes dados em qualquer equipamento</h2>
      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-card-border bg-background/60 p-4">
          <dt className="text-xs uppercase tracking-wide text-muted">Servidor (caster)</dt>
          <dd className="mt-1 font-mono text-base">{NTRIP_CONNECTION.host}</dd>
        </div>
        <div className="rounded-xl border border-card-border bg-background/60 p-4">
          <dt className="text-xs uppercase tracking-wide text-muted">Porta</dt>
          <dd className="mt-1 font-mono text-base">{NTRIP_CONNECTION.port}</dd>
        </div>
        <div className="rounded-xl border border-card-border bg-background/60 p-4">
          <dt className="text-xs uppercase tracking-wide text-muted">Usuário e senha</dt>
          <dd className="mt-1 text-sm">
            Na{" "}
            <Link href="/area-cliente/credenciais" className="text-brand-geo hover:underline">
              Área do cliente → Credenciais RTK
            </Link>
          </dd>
        </div>
      </dl>
      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-muted">
        Pontos de montagem (mountpoints)
      </h3>
      <ul className="mt-3 divide-y divide-card-border rounded-xl border border-card-border">
        {NTRIP_CONNECTION.mountpoints.map((mp) => (
          <li key={mp.name} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-6">
            <span className="w-44 shrink-0 font-mono text-sm text-brand-geo">{mp.name}</span>
            <span className="text-sm text-muted">{mp.note}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">
        Na dúvida, use <span className="font-mono text-foreground">SMART</span> e mantenha ativado o
        envio de posição (GGA) do receptor.
      </p>
    </section>
  );
}
