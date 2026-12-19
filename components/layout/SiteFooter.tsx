import Link from "next/link";
import { BrandLogoMark } from "@/components/layout/SiteHeader";
import { VisitorCounter } from "@/components/layout/VisitorCounter";
import { SITE_CONFIG } from "@/lib/seo/config";

export function SiteFooter() {
  return (
    <footer className="border-t border-neutral-200/90 bg-[#FAF9F6]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-flex">
              <BrandLogoMark />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-neutral-600">
              Turn meows into conversations. WhatTheCat uses multimodal AI audio
              and video observation to imagine what your cat might be saying.
            </p>
            <p className="text-xs text-neutral-500">
              Entertainment product only — AI-imagined dialogue does not
              translate actual cat language.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Product
              </p>
              <ul className="space-y-2 text-sm text-neutral-600">
                <li>
                  <Link href="/#upload-workspace" className="hover:text-neutral-900">
                    Analyze a video
                  </Link>
                </li>
                <li>
                  <Link href="/#demo-trigger" className="hover:text-neutral-900">
                    Sample demo
                  </Link>
                </li>
                <li>
                  <Link href="/how-it-works" className="hover:text-neutral-900">
                    How it works
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Information
              </p>
              <ul className="space-y-2 text-sm text-neutral-600">
                <li>
                  <Link href="/about" className="hover:text-neutral-900">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="hover:text-neutral-900">
                    FAQ
                  </Link>
                </li>
                <li>
                  <a href="/llms.txt" className="hover:text-neutral-900">
                    llms.txt
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Legal &amp; Domain
              </p>
              <ul className="space-y-2 text-sm text-neutral-600">
                <li>
                  <Link href="/privacy" className="hover:text-neutral-900">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-neutral-900">
                    Terms of Use
                  </Link>
                </li>
                <li>
                  <a
                    href={SITE_CONFIG.url}
                    className="font-mono text-xs text-neutral-500 hover:text-neutral-900"
                  >
                    {SITE_CONFIG.domain}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-neutral-200/80 pt-6 text-xs text-neutral-500 sm:flex-row sm:items-center">
          <p>© 2026 WhatTheCat ({SITE_CONFIG.domain}). All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3">
            <VisitorCounter />
            <p>Canonical domain: {SITE_CONFIG.url}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
