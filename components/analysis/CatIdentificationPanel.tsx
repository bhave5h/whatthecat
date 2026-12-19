"use client";

import { AlertTriangle, Cat } from "lucide-react";
import type { CatIdentity } from "@/lib/ai/schemas/cat-analysis";
import { cn, formatTimecode } from "@/lib/utils/cn";

interface CatIdentificationPanelProps {
  cats: CatIdentity[];
  hasIdentifiableCats: boolean;
  sampledFrames: Record<string, string>;
  onSeek: (time: number) => void;
}

export function CatIdentificationPanel({
  cats,
  hasIdentifiableCats,
  sampledFrames,
  onSeek,
}: CatIdentificationPanelProps) {
  const getThumbnailForCat = (cat: CatIdentity): string | null => {
    if (cat.referenceTimestamp === null) {
      const firstKey = Object.keys(sampledFrames)[0];
      return firstKey ? sampledFrames[firstKey] : null;
    }
    const target = Number(cat.referenceTimestamp.toFixed(2));
    const exact = sampledFrames[target.toFixed(2)];
    if (exact) return exact;

    let nearest: string | null = null;
    let bestDiff = Infinity;
    for (const k of Object.keys(sampledFrames)) {
      const diff = Math.abs(Number(k) - target);
      if (diff < bestDiff) {
        bestDiff = diff;
        nearest = sampledFrames[k];
      }
    }
    return nearest;
  };

  return (
    <section
      aria-labelledby="cats-heading"
      className="rounded-xl border border-neutral-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cat className="h-4 w-4 text-orange-600" />
          <h3
            id="cats-heading"
            className="text-sm font-semibold tracking-tight text-neutral-900"
          >
            Cat identification
          </h3>
        </div>
        <span className="font-mono text-[11px] text-neutral-500">
          {cats.length} {cats.length === 1 ? "cat" : "cats"}
        </span>
      </div>

      {!hasIdentifiableCats || cats.length === 0 ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-950">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
          <p>
            No distinct cats could be reliably identified across this clip. Try
            uploading a clearer shot with visible faces or coats.
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          {cats.map((cat) => {
            const thumb = getThumbnailForCat(cat);
            const accentClass =
              cat.accentRole === "ginger"
                ? "border-orange-200 bg-orange-50 text-orange-900"
                : cat.accentRole === "grey"
                ? "border-slate-200 bg-slate-100 text-slate-800"
                : "border-neutral-200 bg-neutral-100 text-neutral-800";

            return (
              <div
                key={cat.id}
                className="flex items-start gap-3 rounded-lg border border-neutral-200/80 bg-[#FAF9F6] p-2.5"
              >
                {thumb ? (
                  <button
                    type="button"
                    onClick={() =>
                      cat.referenceTimestamp !== null &&
                      onSeek(cat.referenceTimestamp)
                    }
                    className="relative h-14 w-16 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-900"
                    title={
                      cat.referenceTimestamp !== null
                        ? `Jump to ${formatTimecode(cat.referenceTimestamp)}`
                        : cat.name
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={`${cat.name} video frame`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ) : (
                  <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-400">
                    <Cat className="h-5 w-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                        accentClass
                      )}
                    >
                      {cat.name}
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-medium",
                        cat.identityConfidence === "clear"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-800"
                      )}
                    >
                      {cat.identityConfidence === "clear"
                        ? "Clear ID"
                        : "Uncertain ID"}
                    </span>
                  </div>

                  <p className="text-xs leading-snug text-neutral-700">
                    {cat.visualDescription}
                  </p>

                  {cat.identityNote && (
                    <p className="text-[11px] leading-snug text-amber-800">
                      Note: {cat.identityNote}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
