import type { Metadata } from "next";
import { buildCanonicalUrl, SITE_CONFIG } from "@/lib/seo/config";

interface PageMetadataOptions {
  title?: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
  keywords?: string[];
}

export function createPageMetadata({
  title,
  description = SITE_CONFIG.defaultDescription,
  path = "/",
  noIndex = false,
  keywords,
}: PageMetadataOptions = {}): Metadata {
  const canonical = buildCanonicalUrl(path);
  const fullTitle = title ? `${title} | ${SITE_CONFIG.name}` : SITE_CONFIG.defaultTitle;

  return {
    title: fullTitle,
    description,
    keywords: keywords ?? [...SITE_CONFIG.keywords],
    alternates: {
      canonical,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
    openGraph: {
      type: "website",
      siteName: SITE_CONFIG.name,
      title: fullTitle,
      description,
      url: canonical,
      locale: "en_US",
      images: [
        {
          url: "/og.png",
          width: 1200,
          height: 630,
          alt: "WhatTheCat – What would your cat say?",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ["/og.png"],
    },
  };
}
