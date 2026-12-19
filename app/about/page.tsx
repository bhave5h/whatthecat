import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getBreadcrumbJsonLd } from "@/lib/seo/structured-data";

export const metadata: Metadata = createPageMetadata({
  title: "About",
  description:
    "About WhatTheCat: why we built an honest, playful AI cat video interpretation studio that celebrates feline personality without fake science.",
  path: "/about",
});

export default function AboutPage() {
  const breadcrumb = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />

      <header className="space-y-3 border-b border-neutral-200 pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-600">
          About WhatTheCat
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
          Every meow has a story.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-neutral-600">
          WhatTheCat is built for cat lovers, pet creators, and anyone who has
          ever watched two cats stare across a hallway and wondered what
          negotiation was taking place.
        </p>
      </header>

      <div className="mt-10 space-y-8 text-sm leading-relaxed text-neutral-700">
        <section className="space-y-2.5">
          <h2 className="text-xl font-semibold text-neutral-900">
            Playful imagination, honest engineering
          </h2>
          <p>
            Many novelty pet apps claim to &ldquo;translate&rdquo; animal speech
            or overlay arbitrary charts to look scientific. WhatTheCat takes the
            opposite approach: we treat feline behavior observation with
            technical respect, and we label every line of generated dialogue for
            what it truly is—AI-imagined entertainment.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xl font-semibold text-neutral-900">
            What the workspace shows you
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Real audio waveforms</strong> decoded directly from your
              video file in the browser.
            </li>
            <li>
              <strong>Sampled video frames</strong> showing observable moments
              without fabricated facial landmark meshes.
            </li>
            <li>
              <strong>Clear separation</strong> between observable cues,
              tentative behavioral interpretations, and imagined comedy or
              dramatic lines.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-[#FAF9F6] p-6">
          <h2 className="text-base font-semibold text-neutral-900">
            Try WhatTheCat today
          </h2>
          <p className="mt-1 text-neutral-600">
            Jump straight into the studio at{" "}
            <Link href="/" className="font-medium text-cyan-800 underline">
              https://whatthecat.cv
            </Link>{" "}
            to analyze your own clip or inspect our live demo.
          </p>
        </section>
      </div>
    </main>
  );
}
