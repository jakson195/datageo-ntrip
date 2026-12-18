import type { MetadataRoute } from "next";

const BASE = (process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://datageontrip.com.br").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/area-cliente", "/admin", "/redefinir-senha"],
    },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
