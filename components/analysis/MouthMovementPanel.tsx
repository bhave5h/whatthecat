"use client";

import { Eye, RotateCcw, ScanLine } from "lucide-react";
import { useState } from "react";
import type {
  CatIdentity,
  MouthActivityEvent,
} from "@/lib/ai/schemas/cat-analysis";
import { cn, formatPreciseTimecode, formatTimecode } from "@/lib/utils/cn";

interface MouthMovementPanelProps {
  mouthActivity: MouthActivityEvent[];
  mouthTrackingNote: string;
  cats: CatIdentity[];
  sampledFrames: Record<string, string>;
  duration: number;
  currentTime: number;
  onSeekAndPlay: (time: number) => void;
  onSeek: (time: number) => void;
}

export function MouthMovementPanel({
  mouthActivity,
  mouthTrackingNote,
  cats,
  sampledFrames,
  duration,
  currentTime,
  onSeekAndPlay,
  onSeek,
}: MouthMovementPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    mouthActivity[0]?.id ?? null
  );

  const activeEvent =
    mouthActivity.find((m) => m.id === selectedId) ?? mouthActivity[0] ?? null;

  const matchedCat = activeEvent?.catId
    ? cats.find((c) => c.id === activeEvent.catId)
    : cats[0];

  const getFrameForEvent = (event: MouthActivityEvent | null): string | null => {
    if (!event) {
      const firstKey = Object.keys(sampledFrames)[0];
      return firstKey ? sampledFrames[firstKey] : null;
    }
    const mid = Number(((event.startTime + event.endTime) / 2).toFixed(2));
    const exactKey = mid.toFixed(2);
    if (sampledFrames[exactKey]) return sampledFrames[exactKey];

    // Nearest sampled frame key
    let closestKey: string | null = null;
    let bestDiff = Infinity;
    for (const k of Object.keys(sampledFrames)) {
      const diff = Math.abs(Number(k) - mid);
      if (diff < bestDiff) {
        bestDiff = diff;
        closestKey = k;
      }
    }
    return closestKey ? sampledFrames[closestKey] : null;
  };

  const frameSrc = getFrameForEvent(activeEvent);
  const safeDuration = Math.max(duration, 0.1);

  return (
    <section
      aria-labelledby="mouth-heading"
      className="rounded-xl border border-neutral-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ScanLine className="h-4 w-4 text-cyan-700" />
          <h3
            id="mouth-heading"
            className="text-sm font-semibold tracking-tight text-neutral-900"
          >
            Mouth movement
          </h3>
        </div>

        <span className="inline-flex items-center rounded-md border border-cyan-200/80 bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-800">
          Experimental observation
        </span>
      </div>

      {/* Sampled Frame Viewport */}
      <div className="mt-3 overflow-hidden rounded-lg border border-neutral-200 bg-[#F8FAFC]">
        {frameSrc ? (
          <div className="relative aspect-[4/3] w-full bg-neutral-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={frameSrc}
              alt={
                activeEvent
                  ? `Sampled video frame at ${formatPreciseTimecode(activeEvent.startTime)}`
                  : "Sampled frame from uploaded cat video"
              }
              className="h-full w-full object-contain"
            />

            {/* Approximate mouth-region overlay ONLY when model explicitly provided confident coordinates */}
            {activeEvent?.mouthRegion && (
              <div
                style={{
                  left: `${activeEvent.mouthRegion.x * 100}%`,
                  top: `${activeEvent.mouthRegion.y * 100}%`,
                  width: `${activeEvent.mouthRegion.width * 100}%`,
                  height: `${activeEvent.mouthRegion.height * 100}%`,
                }}
                className="pointer-events-none absolute rounded-md border-2 border-cyan-400 bg-cyan-400/10 shadow-[0_0_0_1px_rgba(8,145,178,0.35)]"
              >
                <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-neutral-950/85 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                  Mouth region (approx.)
                </span>
              </div>
            )}

            {/* Top HUD strip */}
            <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
              <span className="rounded bg-neutral-950/75 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white backdrop-blur-xs">
                {matchedCat ? matchedCat.name : "CAT FRAME"}
              </span>
              {activeEvent && (
                <span className="rounded bg-neutral-950/75 px-2 py-0.5 font-mono text-[10px] tabular-nums text-cyan-300 backdrop-blur-xs">
                  {formatPreciseTimecode(activeEvent.startTime)} –{" "}
                  {formatPreciseTimecode(activeEvent.endTime)}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center px-4 text-center text-xs text-neutral-500">
            <div className="space-y-1.5">
              <Eye className="mx-auto h-4 w-4 text-neutral-400" />
              <p>Frame preview unavailable for this clip.</p>
            </div>
          </div>
        )}

        {activeEvent ? (
          <div className="flex items-start justify-between gap-3 border-t border-neutral-200 bg-white px-3 py-2.5">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-neutral-900">
                {activeEvent.observation}
              </p>
              {activeEvent.audibleSound && (
                <p className="text-[11px] text-neutral-500">
                  Paired audio: {activeEvent.audibleSound}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSeekAndPlay(activeEvent.startTime)}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-neutral-200 bg-[#FAF9F6] px-2 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Replay</span>
            </button>
          </div>
        ) : (
          <div className="border-t border-neutral-200 bg-white px-3 py-2.5 text-xs text-neutral-600">
            No clear mouth movement was reliably visible in the sampled frames.
          </div>
        )}
      </div>

      {/* Mouth Activity Timeline */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold uppercase tracking-wider text-neutral-500">
            Mouth activity timeline
          </span>
          <span className="font-mono text-neutral-400">
            {mouthActivity.length}{" "}
            {mouthActivity.length === 1 ? "interval" : "intervals"}
          </span>
        </div>

        {mouthActivity.length > 0 ? (
          <>
            <div className="relative h-7 w-full overflow-hidden rounded-lg border border-neutral-200 bg-[#F8FAFC]">
              {mouthActivity.map((event) => {
                const left = Math.min(
                  98,
                  Math.max(0, (event.startTime / safeDuration) * 100)
                );
                const width = Math.max(
                  3,
                  ((event.endTime - event.startTime) / safeDuration) * 100
                );
                const isSelected = activeEvent?.id === event.id;
                const intensityClass =
                  event.intensity === "pronounced"
                    ? "bg-cyan-600"
                    : event.intensity === "moderate"
                    ? "bg-cyan-500/80"
                    : "bg-cyan-400/70";
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(event.id);
                      onSeek(event.startTime);
                    }}
                    title={`${formatPreciseTimecode(event.startTime)}: ${event.observation}`}
                    aria-label={`Inspect mouth movement at ${formatPreciseTimecode(event.startTime)}`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    className={cn(
                      "absolute top-1.5 bottom-1.5 rounded transition-all",
                      intensityClass,
                      isSelected && "ring-2 ring-neutral-900 ring-offset-1"
                    )}
                  />
                );
              })}

              {/* Current playhead */}
              <div
                style={{
                  left: `${Math.min(100, (currentTime / safeDuration) * 100)}%`,
                }}
                className="pointer-events-none absolute inset-y-0 w-[2px] bg-orange-600"
              />
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] tabular-nums text-neutral-400">
              <span>00:00</span>
              <span>Click segment to inspect frame</span>
              <span>{formatTimecode(safeDuration)}</span>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {mouthActivity.map((event) => {
                const selected = activeEvent?.id === event.id;
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(event.id);
                      onSeek(event.startTime);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors",
                      selected
                        ? "border-neutral-900 bg-neutral-900 text-white"
                        : "border-neutral-200 bg-[#FAF9F6] text-neutral-700 hover:bg-neutral-100"
                    )}
                  >
                    <span className="font-mono text-[10px] tabular-nums opacity-80">
                      {formatPreciseTimecode(event.startTime)}
                    </span>
                    <span className="capitalize">{event.intensity}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-[#FAF9F6] px-3 py-2.5 text-xs text-neutral-600">
            Mouth movements could not be isolated cleanly due to camera angle,
            distance, or occlusion.
          </div>
        )}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-neutral-500">
        {mouthTrackingNote}
      </p>
    </section>
  );
}
