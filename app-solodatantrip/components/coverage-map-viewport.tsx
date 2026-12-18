import Link from "next/link";

/**
 * Bloco de cobertura.
 *
 * O mapa incorporado da RTKdata (rtkdata.com/coverage-embed/) saiu do ar e a
 * página rtkdata.com/coverage/ não pode ser exibida dentro de outros sites.
 * Enquanto a RTKdata não fornece um novo link de incorporação para revendedores,
 * mostramos este bloco com o link do mapa (nova aba) e o convite ao trial.
 * Quando houver um link novo, ajuste lib/coverage-embed.ts e volte a usar
 * components/coverage-map-embed.tsx aqui.
 */
export const COVERAGE_MAP_URL = "https://rtkdata.com/coverage/";

type Props = {
  compact?: boolean;
  /** "light" para fundos claros (Área do cliente). */
  tone?: "dark" | "light";
};

export function CoverageMapViewport({ compact = false, tone = "dark" }: Props) {
  const light = tone === "light";
  const box = light
    ? "border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a]"
    : "border-card-border bg-card text-foreground";
  const muted = light ? "text-[#64748b]" : "text-muted";
  const chip = light ? "border-[#e2e8f0] bg-white" : "border-card-border bg-background/60";

  return (
    <div className={`rounded-xl border ${box} ${compact ? "p-5" : "p-6 sm:p-10"}`}>
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-geo/15 text-brand-geo">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" strokeLinejoin="round" />
            <circle cx="12" cy="9.5" r="2.5" />
          </svg>
        </span>
        <div>
          <h3 className={`font-semibold ${compact ? "text-base" : "text-xl"}`}>
            Consulte a cobertura na sua região
          </h3>
          <p className={`mt-1 text-sm ${muted}`}>
            Pesquise a cidade ou o local do trabalho no mapa da rede de estações e veja a precisão
            esperada.
          </p>
        </div>
      </div>

      <div className={`mt-5 grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${chip}`}>
          <span className="h-3 w-3 shrink-0 rounded-full bg-brand-ntrip" />
          <span>
            <strong>Área de 2 cm</strong> <span className={muted}>— precisão centimétrica (FIX)</span>
          </span>
        </div>
        <div className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${chip}`}>
          <span className="h-3 w-3 shrink-0 rounded-full bg-brand-geo" />
          <span>
            <strong>Área de 10 cm</strong> <span className={muted}>— precisão decimétrica</span>
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={COVERAGE_MAP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full btn-brand-primary px-6 py-2.5 text-sm font-semibold"
        >
          Ver mapa de cobertura ↗
        </a>
        <Link
          href="/cadastro"
          className={`rounded-full border px-6 py-2.5 text-sm font-medium ${
            light ? "border-[#cbd5e1] hover:bg-white" : "border-white/20 hover:border-white/40"
          }`}
        >
          Testar grátis no meu local
        </Link>
      </div>
      <p className={`mt-3 text-xs ${muted}`}>
        O mapa abre em uma nova aba. O trial de 30 dias é a forma mais segura de confirmar a
        cobertura no ponto exato do trabalho.
      </p>
    </div>
  );
}
