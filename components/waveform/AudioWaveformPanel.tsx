"use client";

import { Volume2, VolumeX, Waves } from "lucide-react";
import { useRef } from "react";
import type { VocalizationCue } from "@/lib/ai/schemas/cat-analysis";
import { cn, formatPreciseTimecode, formatTimecode } from "@/lib/utils/cn";
import type { ExtractedWaveform } from "@/lib/video/waveform";

interface AudioWaveformPanelProps {
  waveform: ExtractedWaveform | null;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onSeek: (time: number) => void;
  vocalizationCues: VocalizationCue[];
  audioSummary: string;
}

export function AudioWaveformPanel({
  waveform,
  isLoading,
  currentTime,
  duration,
  isMuted,
  onToggleMute,
  onSeek,
  vocalizationCues,
  audioSummary,
}: AudioWaveformPanelProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const safeDuration = Math.max(duration, waveform?.durationSeconds || 0, 0.1);
  const progressRatio = Math.min(1, Math.max(0, currentTime / safeDuration));

  const seekFromClientX = (clientX: number) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (clientX - rect.left) / Math.max(1, rect.width))
    );
    onSeek(ratio * safeDuration);
  };

  return (
    <section
      aria-labelledby="audio-heading"
      className="rounded-xl border border-neutral-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Waves className="h-4 w-4 text-cyan-700" />
          <h3
            id="audio-heading"
            className="text-sm font-semibold tracking-tight text-neutral-900"
          >
            Original audio
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] tabular-nums text-neutral-500">
            {formatPreciseTimecode(currentTime)}
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute original audio" : "Mute original audio"}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-200 bg-[#FAF9F6] px-2 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100"
          >
            {isMuted ? (
              <>
                <VolumeX className="h-3 w-3" />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3 w-3 text-cyan-700" />
                <span>Audio on</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-3">
        {isLoading ? (
          <div className="flex h-20 items-center justify-center rounded-lg border border-neutral-200 bg-[#F8FAFC] px-4">
            <div className="flex w-full items-center gap-1">
              {Array.from({ length: 48 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-6 flex-1 animate-pulse rounded-full bg-neutral-200"
                />
              ))}
            </div>
          </div>
        ) : waveform?.hasAudio && waveform.peaks.length > 0 ? (
          <div className="space-y-2">
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Audio waveform scrubber"
              aria-valuemin={0}
              aria-valuemax={Number(safeDuration.toFixed(1))}
              aria-valuenow={Number(currentTime.toFixed(1))}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  onSeek(Math.max(0, currentTime - 0.5));
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  onSeek(Math.min(safeDuration, currentTime + 0.5));
                }
              }}
              onPointerDown={(e) => seekFromClientX(e.clientX)}
              className="relative flex h-20 cursor-pointer select-none items-center gap-[2px] overflow-hidden rounded-lg border border-neutral-200 bg-[#F8FAFC] px-2.5 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
            >
              {/* Vocalization band highlights */}
              {vocalizationCues.map((cue) => {
                const left = Math.min(100, (cue.startTime / safeDuration) * 100);
                const width = Math.max(
                  1.5,
                  ((cue.endTime - cue.startTime) / safeDuration) * 100
                );
                return (
                  <div
                    key={cue.id}
                    style={{ left: `${left}%`, width: `${width}%` }}
                    className="pointer-events-none absolute inset-y-0 bg-cyan-500/10 border-x border-cyan-500/20"
                  />
                );
              })}

              {/* Real Web Audio API RMS bars */}
              {waveform.peaks.map((peak, idx) => {
                const barRatio = idx / Math.max(1, waveform.peaks.length - 1);
                const isPlayed = barRatio <= progressRatio;
                const heightPct = Math.max(10, Math.round(peak * 100));
                return (
                  <div
                    key={idx}
                    className="relative z-10 flex h-full flex-1 items-center"
                  >
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={cn(
                        "w-full rounded-full transition-colors duration-75",
                        isPlayed ? "bg-cyan-600" : "bg-neutral-300"
                      )}
                    />
                  </div>
                );
              })}

              {/* Playhead indicator */}
              <div
                style={{ left: `${progressRatio * 100}%` }}
                className="pointer-events-none absolute inset-y-0 z-20 w-[2px] bg-orange-600"
              />
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] tabular-nums text-neutral-400">
              <span>00:00</span>
              <span>
                Web Audio API · {(waveform.sampleRate / 1000).toFixed(1)} kHz
              </span>
              <span>{formatTimecode(safeDuration)}</span>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-[#FAF9F6] px-3.5 py-3 text-xs text-neutral-600">
            {waveform?.reason ||
              "No audible track was decoded from this video file."}
          </div>
        )}
      </div>

      {/* Detected vocalization pills */}
      {vocalizationCues.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {vocalizationCues.map((cue) => {
            const active =
              currentTime >= cue.startTime && currentTime <= cue.endTime;
            return (
              <button
                key={cue.id}
                type="button"
                onClick={() => onSeek(cue.startTime)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors",
                  active
                    ? "border-cyan-300 bg-cyan-50 text-cyan-950 font-medium"
                    : "border-neutral-200 bg-[#FAF9F6] text-neutral-700 hover:bg-neutral-100"
                )}
              >
                <span className="font-mono text-[10px] tabular-nums text-neutral-500">
                  {formatPreciseTimecode(cue.startTime)}
                </span>
                <span>{cue.soundType}</span>
              </button>
            );
          })}
        </div>
      )}

      <p className="mt-3 text-xs leading-relaxed text-neutral-600">
        {audioSummary}
      </p>
    </section>
  );
}
