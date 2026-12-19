import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getBreadcrumbJsonLd } from "@/lib/seo/structured-data";

export const metadata: Metadata = createPageMetadata({
  title: "Privacy Policy",
  description:
    "How WhatTheCat handles uploaded cat videos, temporary private storage, third-party OpenAI multimodal processing, and deletion.",
  path: "/privacy",
});

export default function PrivacyPage() {
  const breadcrumb = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy" },
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />

      <header className="space-y-3 border-b border-neutral-200 pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
          Privacy &amp; Data Handling
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="text-sm text-neutral-500">
          Applies to https://whatthecat.cv · Effective December 2026
        </p>
      </header>

      <div className="mt-10 space-y-8 text-sm leading-relaxed text-neutral-700">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            1. Private video handling
          </h2>
          <p>
            Uploaded cat videos may contain personal indoor spaces, voices, or
            home details. WhatTheCat does not publish user-uploaded videos to
            public URLs or searchable galleries by default. Your video preview,
            waveform decoding, frame sampling, and social card rendering happen
            locally inside your browser session.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            2. Temporary transfer &amp; cleanup
          </h2>
          <p>
            When you submit an MP4 clip for AI analysis, the file is transferred
            over HTTPS to our server endpoint (or via private temporary object
            storage for larger clips) and then uploaded to the OpenAI Files API
            with <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-xs">purpose: &quot;user_data&quot;</code> so it can be inspected
            by the multimodal model. Once analysis completes or fails, our server
            triggers deletion of both the temporary OpenAI file and any
            temporary private storage object.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            3. Third-party AI processing
          </h2>
          <p>
            To generate observations and AI-imagined conversations, your video
            is processed by OpenAI&apos;s API infrastructure. Even though
            WhatTheCat deletes uploaded temporary files immediately after a
            request finishes, third-party AI and cloud infrastructure providers
            may retain transient processing data, abuse-monitoring records, or
            backups for a limited period under their applicable enterprise and
            API data retention policies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-neutral-900">
            4. Credentials &amp; security
          </h2>
          <p>
            API keys remain strictly on the server and are never exposed to
            browser code. Rate limiting, MIME checks, container-header
            verification, and strict upload limits help protect the service from
            abuse. Please avoid uploading videos containing sensitive personal
            documents, private conversations, or identifiable minors.
          </p>
        </section>
      </div>
    </main>
  );
}
