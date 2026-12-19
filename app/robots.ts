import type { MetadataRoute } from "next";
import { buildCanonicalUrl } from "@/lib/seo/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/how-it-works", "/about", "/faq", "/privacy", "/terms"],
        disallow: ["/api/", "/results/", "/private/", "/internal/"],
      },
    ],
    sitemap: buildCanonicalUrl("/sitemap.xml"),
    host: "https://whatthecat.cv",
  };
}
