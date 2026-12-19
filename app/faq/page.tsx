import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo/metadata";
import {
  getBreadcrumbJsonLd,
  getFaqJsonLd,
} from "@/lib/seo/structured-data";

export const metadata: Metadata = createPageMetadata({
  title: "FAQ",
  description:
    "Frequently asked questions about WhatTheCat: accuracy, multi-cat videos, original audio analysis, privacy, video formats, and pricing.",
  path: "/faq",
});

const FAQ_ITEMS = [
  {
    question: "Can AI actually translate cats?",
    answer:
      "No. WhatTheCat is an entertainment product, not a scientifically validated cat-language translator. AI cannot know what your cat is actually thinking or translate feline vocalizations into guaranteed human-language meanings. We clearly separate direct audio-visual observations from AI-imagined dialogue.",
  },
  {
    question: "Can I upload a video containing multiple cats?",
    answer:
      "Yes. WhatTheCat identifies distinct visible cats where possible (such as by coat color or markings) and generates a multi-speaker imagined conversation. If two cats look very similar or move out of frame, the analysis notes when persistent identity is uncertain.",
  },
  {
    question: "Does WhatTheCat listen to original audio?",
    answer:
      "Yes. Both the browser waveform visualizer (via Web Audio API) and the multimodal AI video analyzer inspect the video's original audio track so meows, chirps, purrs, hisses, and quiet pauses inform the timestamps and dialogue.",
  },
  {
    question: "How does it identify cat sounds?",
    answer:
      "The multimodal AI inspects the video's sound track alongside visual cues—such as whether a cat's mouth opens in frame or ears angle toward another cat—to note observable vocalizations like short meows, chirps, trills, or purrs.",
  },
  {
    question: "Why might the dialogue be inaccurate?",
    answer:
      "Feline vocalizations and body language vary enormously between individual cats and contexts, and background noise, camera angle, or occlusion can make cues ambiguous. Because generated dialogue is creative fiction inspired by observable moments, it can always misread the situation.",
  },
  {
    question: "Are videos saved?",
    answer:
      "WhatTheCat does not publish private user videos or permanently archive your clips by default. Temporary files used during server-side AI processing are deleted when analysis completes or fails, though third-party AI providers may retain transient logs or files briefly according to their own policies.",
  },
  {
    question: "Is WhatTheCat free?",
    answer:
      "Exploring the labelled sample demo experience is free and works without an API key. Running live AI analysis on your own uploaded videos uses server-side OpenAI Responses API capacity configured by the site operator.",
  },
  {
    question: "Which video formats are accepted?",
    answer:
      "WhatTheCat accepts MP4 (.mp4) video files up to the configured size and duration limits (default 50 MB and 60 seconds) to ensure reliable audio and visual inspection across browsers and our AI pipeline.",
  },
];

export default function FaqPage() {
  const breadcrumb = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "FAQ", path: "/faq" },
  ]);
  const faqJsonLd = getFaqJsonLd(FAQ_ITEMS);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumb, faqJsonLd]) }}
      />

      <header className="space-y-3 border-b border-neutral-200 pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
          Frequently Asked Questions
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
          Questions &amp; honest answers
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-neutral-600">
          Everything you need to know about how WhatTheCat handles cat videos,
          audio analysis, accuracy limits, and privacy.
        </p>
      </header>

      <dl className="mt-10 space-y-5">
        {FAQ_ITEMS.map((item) => (
          <div
            key={item.question}
            className="rounded-2xl border border-neutral-200/90 bg-[#FAF9F6] p-6"
          >
            <dt className="text-base font-semibold text-neutral-900">
              {item.question}
            </dt>
            <dd className="mt-2 text-sm leading-relaxed text-neutral-600">
              {item.answer}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-6">
        <p className="text-sm text-neutral-700">
          Want to see it in action right now?
        </p>
        <Link
          href="/#upload-workspace"
          className="inline-flex h-10 items-center rounded-xl bg-neutral-900 px-4 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          Open WhatTheCat studio
        </Link>
      </div>
    </main>
  );
}
