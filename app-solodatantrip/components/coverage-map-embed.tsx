import { buildCoverageEmbedUrl } from "@/lib/coverage-embed";

type CoverageMapEmbedProps = {
  compact?: boolean;
  className?: string;
  center?: [number, number];
  zoom?: number;
  ctas?: boolean;
};

export function CoverageMapEmbed({
  compact = false,
  className = "",
  center,
  zoom,
  ctas = true,
}: CoverageMapEmbedProps) {
  const src = buildCoverageEmbedUrl({
    color: "00C8F0",
    zoom: zoom ?? (compact ? 3 : 3.5),
    center,
    ctas,
  });

  const heightClass = compact
    ? "h-[420px] min-h-[420px]"
    : "h-[min(72vh,640px)] min-h-[420px]";

  return (
    <div
      className={`coverage-embed overflow-hidden rounded-xl border border-card-border ${className || heightClass}`}
    >
      <iframe
        src={src}
        title="Mapa de cobertura RTK"
        loading="lazy"
        allow="geolocation"
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-full w-full border-0"
        allowFullScreen
      />
    </div>
  );
}
