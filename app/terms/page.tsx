import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getBreadcrumbJsonLd } from "@/lib/seo/structured-data";

export const metadata: Metadata = createPageMetadata({
  title: "Terms of Use",
  description:
    "Terms of Use and mandatory entertainment disclaimer for WhatTheCat (https://whatthecat.cv).",
  path: "/terms",
});

export default function TermsPage() {
  const breadcrumb = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Terms of Use", path: "/terms" },
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />

      <header className="space-y-3 border-b border-neutral-200 pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-600">
          Terms &amp; Entertainment Disclaimer
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
          Terms of Use
        </h1>
        <p className="text-sm text-neutral-500">
          Applies to https://whatthecat.cv · Effective December 2026
        </p>
      </header>

      <div className="mt-10 space-y-8 text-sm leading-relaxed text-neutral-700">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            1. Entertainment-only disclaimer
          </h2>
          <p>
            WhatTheCat generates fictional, AI-imagined dialogue inspired by
            audible sounds and visual moments in cat videos. It does not
            scientifically translate cat language, diagnose feline health, or
            determine a pet&apos;s genuine thoughts or medical state. Do not
            rely on WhatTheCat for veterinary, behavioral, or safety decisions.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            2. User content &amp; permissions
          </h2>
          <p>
            You retain all rights to videos you upload. By submitting a video,
            you confirm that you own the footage or have permission from the
            rights holder to process it with WhatTheCat and its underlying AI
            inference provider.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            3. Acceptable use
          </h2>
          <p>
            Do not upload unlawful, abusive, or harmful content, attempt to
            bypass upload size or rate limits, or misrepresent AI-imagined
            output as verified animal communication research.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            4. Service availability
          </h2>
          <p>
            WhatTheCat is provided &ldquo;as is&rdquo; without warranties of
            uninterrupted availability or interpretation accuracy. Features and
            upload limits may be adjusted to protect service reliability.
          </p>
        </section>
      </div>
    </main>
  );
}
