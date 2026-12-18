"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CoverageMapEmbed } from "./coverage-map-embed";

type Props = {
  compact?: boolean;
  /** "light" para fundos claros (Área do cliente). */
  tone?: "dark" | "light";
  rootMargin?: string;
};

/** Mapa de cobertura (carrega ao chegar perto da tela) com a legenda das áreas. */
export function CoverageMapViewport({ compact = false, tone = "dark", rootMargin = "200px" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  const light = tone === "light";
  const muted = light ? "text-[#64748b]" : "text-muted";
  const placeholderClass = compact
    ? "h-[420px] min-h-[420px]"
    : "h-[min(72vh,640px)] min-h-[420px]";

  return (
    <div>
      <div ref={hostRef} className={placeholderClass}>
        {visible ? (
          <CoverageMapEmbed compact={compact} />
        ) : (
          <div
            className={`flex ${placeholderClass} items-center justify-center rounded-xl border text-sm ${
              light ? "border-[#e2e8f0] bg-[#f8fafc] text-[#64748b]" : "border-card-border bg-card text-muted"
            }`}
          >
            Carregando mapa de cobertura…
          </div>
        )}
      </div>

      <div className={`mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs ${muted}`}>
        <span>
          Áreas de <strong>2 cm</strong> (precisão centimétrica, FIX) e de <strong>10 cm</strong>{" "}
          (decimétrica). Pesquise sua cidade no mapa.
        </span>
        {!compact ? (
          <Link href="/cadastro" className="font-medium text-brand-geo hover:underline">
            Testar grátis no meu local →
          </Link>
        ) : null}
      </div>
    </div>
  );
}
