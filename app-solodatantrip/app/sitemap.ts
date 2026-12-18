import type { MetadataRoute } from "next";
import { INTEGRATION_GUIDES } from "@/lib/integration-guides";

const BASE = (process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://datageontrip.com.br").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: { path: string; priority: number }[] = [
    { path: "", priority: 1 },
    { path: "/cobertura", priority: 0.9 },
    { path: "/integracao", priority: 0.9 },
    { path: "/recursos", priority: 0.8 },
    { path: "/como-comecar", priority: 0.7 },
    { path: "/solucao-de-problemas", priority: 0.6 },
    { path: "/perguntas-frequentes", priority: 0.6 },
    { path: "/cadastro", priority: 0.7 },
    ...INTEGRATION_GUIDES.map((g) => ({ path: `/integracao/${g.slug}`, priority: 0.7 })),
  ];

  return pages.map((p) => ({
    url: `${BASE}${p.path}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: p.priority,
  }));
}
