const CANONICAL_PRODUCTION_URL = "https://whatthecat.cv";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) {
    return CANONICAL_PRODUCTION_URL;
  }

  try {
    const parsed = new URL(raw);
    const isHttps = parsed.protocol === "https:";
    const isLocalhost =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname.endsWith(".local");

    if (!isHttps || isLocalhost) {
      return CANONICAL_PRODUCTION_URL;
    }

    // Enforce non-www apex domain as canonical
    const hostname = parsed.hostname.replace(/^www\./i, "");
    return `https://${hostname}${parsed.port ? `:${parsed.port}` : ""}`;
  } catch {
    return CANONICAL_PRODUCTION_URL;
  }
}

export const SITE_CONFIG = {
  name: "WhatTheCat",
  domain: "whatthecat.cv",
  url: getSiteUrl(),
  tagline: "What would your cat say?",
  supportingLine: "Turn meows into conversations.",
  defaultTitle: "WhatTheCat – AI Cat Video Translator & Conversation Generator",
  defaultDescription:
    "Upload a cat video and discover what your cat might be saying. WhatTheCat analyzes meows, sounds and visual cues to generate funny, AI-imagined conversations.",
  keywords: [
    "AI cat video translator",
    "What are my cats saying?",
    "Cat meow translator",
    "AI cat conversation generator",
    "Funny cat dialogue generator",
    "Cat video analysis",
    "Turn cat videos into conversations",
    "WhatTheCat",
  ],
} as const;

export function buildCanonicalUrl(path = "/"): string {
  const base = SITE_CONFIG.url.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return normalizedPath === "/" ? `${base}/` : `${base}${normalizedPath}`;
}
