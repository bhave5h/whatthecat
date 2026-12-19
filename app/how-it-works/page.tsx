import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getBreadcrumbJsonLd } from "@/lib/seo/structured-data";

export const metadata: Metadata = createPageMetadata({
  title: "How It Works",
  description:
    "Learn how WhatTheCat analyzes original cat audio, visual expressions, and body language to generate synchronized AI-imagined conversations.",
  path: "/how-it-works",
});

const STEPS = [
  {
    code: "01",
    title: "Private MP4 Validation & Upload",
    body: "When you drop or select an MP4 clip, your browser validates the file type, size, and duration locally before any upload starts. In production, larger videos upload through temporary private storage and are cleaned up once processing finishes.",
  },
  {
    code: "02",
    title: "Listening to Original Audio",
    body: "In your browser, the Web Audio API decodes the real audio track into an interactive waveform—never simulated bars. On the server, OpenAI's multimodal model listens for meows, chirps, purrs, trills, and quiet pauses alongside their timestamps.",
  },
  {
    code: "03",
    title: "Observing Visual Behavior & Mouth Activity",
    body: "Using native video frame inspection, the AI logs visible cats, coat markings, ear angles, tail posture, and observable mouth openings. Because human facial-landmark models do not apply accurately to cats, WhatTheCat never draws fake mesh points.",
  },
  {
    code: "04",
    title: "Separating Fact from Imagination",
    body: "Direct observations ('short chirp at 00:02.1', 'ears angled forward') are kept separate from tentative interpretations ('may be tracking movement') and clearly labelled AI-imagined dialogue.",
  },
];

export default function HowItWorksPage() {
  const breadcrumb = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "How it works", path: "/how-it-works" },
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />

      <header className="space-y-3 border-b border-neutral-200 pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
          Pipeline &amp; Methodology
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
          How WhatTheCat works
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-neutral-600">
          WhatTheCat combines genuine browser audio-visual inspection with
          multimodal AI observation to turn everyday cat clips into synchronized,
          entertaining dialogue.
        </p>
      </header>

      <section className="mt-10 space-y-6">
        {STEPS.map((step) => (
          <article
            key={step.code}
            className="rounded-2xl border border-neutral-200/90 bg-[#FAF9F6] p-6"
          >
            <span className="font-mono text-xs font-semibold text-cyan-700">
              STEP {step.code}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-neutral-900">
              {step.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              {step.body}
            </p>
          </article>
        ))}
      </section>

      <section className="mt-10 rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-neutral-900">
          Ready to test it on your cat?
        </h2>
        <p className="mt-1.5 text-sm text-neutral-600">
          Upload an MP4 video or explore our labelled sample demo without an API
          key.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/#upload-workspace"
            className="inline-flex h-10 items-center rounded-xl bg-neutral-900 px-4 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Translate my cat
          </Link>
          <Link
            href="/faq"
            className="inline-flex h-10 items-center rounded-xl border border-neutral-200 bg-[#FAF9F6] px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
          >
            Read FAQ
          </Link>
        </div>
      </section>
    </main>
  );
}
