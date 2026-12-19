import type { Metadata } from "next";
import { WhatTheCatStudio } from "@/components/workspace/WhatTheCatStudio";
import { SITE_CONFIG } from "@/lib/seo/config";

export const metadata: Metadata = {
  title: SITE_CONFIG.defaultTitle,
  description: SITE_CONFIG.defaultDescription,
  alternates: {
    canonical: `${SITE_CONFIG.url}/`,
  },
};

export default function HomePage() {
  return <WhatTheCatStudio />;
}
