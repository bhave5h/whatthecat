import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { buildCanonicalUrl } from "@/lib/seo/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");

  const lastModified = new Date("2026-12-19T00:00:00.000Z");

  return [
    {
      url: buildCanonicalUrl("/"),
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: buildCanonicalUrl("/how-it-works"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: buildCanonicalUrl("/about"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: buildCanonicalUrl("/faq"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: buildCanonicalUrl("/privacy"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.5,
    },
    {
      url: buildCanonicalUrl("/terms"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];
}
