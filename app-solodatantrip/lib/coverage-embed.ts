/**
 * Mapa de cobertura incorporável da RTKdata (v2).
 * Endereço usado pela própria rtkdata.com/coverage/; não bloqueia iframe.
 *
 * Opções (lidas pelo app do mapa):
 *  - primary: cor de destaque (hex sem #)
 *  - center: "longitude,latitude"   - zoom: 0 a 18
 *  - search / geolocate / marker / attribution: "1" ou "0"
 *  - cta + cta_text: botão de teste grátis (https, texto até 32 caracteres)
 *  - contact + contact_text: botão de contato
 *  - sem brand=rtkdata o mapa não mostra os botões da RTKdata
 */
export const COVERAGE_EMBED_BASE = "https://coverage.rtkdata.com/embed/v2/";

const SITE = (process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://datageontrip.com.br").replace(/\/$/, "");

export type CoverageEmbedOptions = {
  /** hex sem # */
  color?: string;
  zoom?: number;
  /** [latitude, longitude] */
  center?: [number, number];
  search?: boolean;
  geolocate?: boolean;
  /** Mostrar botões "Testar grátis" e "Falar com a gente" dentro do mapa. */
  ctas?: boolean;
};

const DEFAULT_CENTER: [number, number] = [-14, -54];

export function buildCoverageEmbedUrl(options: CoverageEmbedOptions = {}): string {
  const params = new URLSearchParams();
  params.set("primary", (options.color ?? "00C8F0").replace(/^#/, ""));

  const [lat, lng] = options.center ?? DEFAULT_CENTER;
  params.set("center", `${lng},${lat}`);
  params.set("zoom", String(options.zoom ?? 3.5));

  if (options.search === false) params.set("search", "0");
  if (options.geolocate === false) params.set("geolocate", "0");

  if (options.ctas === false) {
    params.set("cta", "0");
    params.set("contact", "0");
  } else {
    params.set("cta", `${SITE}/cadastro`);
    params.set("cta_text", "Testar 30 dias grátis");
    params.set("contact", `${SITE}/#contato`);
    params.set("contact_text", "Falar com a gente");
  }

  return `${COVERAGE_EMBED_BASE}?${params.toString()}`;
}
