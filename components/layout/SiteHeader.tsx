"use client";

import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";

const NAV_ITEMS = [
  { label: "How it works", href: "/how-it-works" },
  { label: "About", href: "/about" },
  { label: "FAQ", href: "/faq" },
  { label: "Try it", href: "/#upload-workspace" },
];

export function BrandLogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-neutral-200/90 bg-[#FAF9F6] shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
        <Image
          src="/icon.png"
          alt="WhatTheCat logo"
          width={32}
          height={32}
          className="h-7 w-7 object-contain"
          priority
        />
      </span>
      <span className="flex items-center gap-1.5">
        <span className="text-[17px] font-semibold tracking-[-0.02em] text-neutral-900">
          WhatTheCat
        </span>
        <svg
          width="14"
          height="12"
          viewBox="0 0 14 12"
          fill="none"
          aria-hidden="true"
          className="text-orange-600/80"
        >
          <path
            d="M1.5 10.5V2.2L4.8 4.8H9.2L12.5 2.2V10.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="5" cy="7.5" r="0.8" fill="currentColor" />
          <circle cx="9" cy="7.5" r="0.8" fill="currentColor" />
        </svg>
      </span>
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
          aria-label="WhatTheCat home"
        >
          <BrandLogoMark />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href !== "/#upload-workspace" && pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-sm font-medium transition-colors rounded-md px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40",
                  active
                    ? "text-neutral-900"
                    : "text-neutral-600 hover:text-neutral-900"
                )}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/#upload-workspace"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-neutral-900 px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)] transition-colors hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
          >
            Translate my cat
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-neutral-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/#upload-workspace"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex h-10 items-center justify-center rounded-lg bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Translate my cat
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
