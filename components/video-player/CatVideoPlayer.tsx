"use client";

import {
  Captions,
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type {
  CatIdentity,
  ConversationTurn,
} from "@/lib/ai/schemas/cat-analysis";
import { cn, formatTimecode } from "@/lib/utils/cn";

type SubtitleSize = "sm" | "md" | "lg";

interface CatVideoPlayerProps {
  videoUrl: string;
  posterUrl?: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onReplay: () => void;
  conversation: ConversationTurn[];
  cats: CatIdentity[];
  activeTurn: ConversationTurn | null;
  onExportSrt: () => void;
  isDemo?: boolean;
}

export function CatVideoPlayer({
  videoUrl,
  posterUrl,
  videoRef,
  currentTime,
  duration,
  isPlaying,
  isMuted,
  volume,
  onTogglePlay,
  onSeek,
  onToggleMute,
  onVolumeChange,
  onReplay,
  conversation,
  cats,
  activeTurn,
  onExportSrt,
  isDemo = false,
}: CatVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [subtitleSize, setSubtitleSize] = useState<SubtitleSize>("md");
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable in restricted embeds
    }
  };

  const activeSpeakerCat = activeTurn
    ? cats.find((c) => c.id === activeTurn.speakerId)
    : undefined;

  const speakerBadgeClasses =
    activeSpeakerCat?.accentRole === "ginger"
      ? "bg-orange-500/90 text-white"
      : activeSpeakerCat?.accentRole === "grey"
      ? "bg-slate-600/90 text-white"
      : "bg-cyan-600/90 text-white";

  const subtitleTextSize =
    subtitleSize === "sm"
      ? "text-xs sm:text-sm"
      : subtitleSize === "lg"
      ? "text-base sm:text-xl"
      : "text-sm sm:text-base";

  const safeDuration = Math.max(duration, 0.1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <div className="rounded-2xl border border-neutral-200/90 bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-4">
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.code === "Space" || e.key.toLowerCase() === "k") {
            e.preventDefault();
            onTogglePlay();
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            onSeek(Math.max(0, currentTime - 1));
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            onSeek(Math.min(safeDuration, currentTime + 1));
          }
        }}
        className="group relative overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
      >
        <video
          ref={videoRef}
          src={videoUrl}
          poster={posterUrl}
          playsInline
          preload="auto"
          onClick={onTogglePlay}
          className="mx-auto block max-h-[540px] w-full cursor-pointer object-contain"
        />

        {/* Refined Overlay Header Label */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-neutral-950/75 px-2.5 py-1 backdrop-blur-sm">
            <span className="text-[10px] font-semibold tracking-[0.14em] text-white">
              WHATTHECAT
            </span>
            <span className="h-2.5 w-px bg-white/25" />
            <span className="text-[10px] font-medium tracking-[0.1em] text-cyan-300">
              AI-IMAGINED DIALOGUE
            </span>
          </div>

          {isDemo && (
            <span className="rounded-md border border-orange-300/40 bg-orange-500/90 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white">
              DEMO
            </span>
          )}
        </div>

        {/* Synchronized Subtitle Overlay */}
        <AnimatePresence mode="wait">
          {subtitlesEnabled && activeTurn && (
            <motion.div
              key={activeTurn.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-col items-center text-center sm:inset-x-8 sm:bottom-6"
            >
              <div className="max-w-xl rounded-xl border border-white/15 bg-neutral-950/82 px-3.5 py-2 shadow-lg backdrop-blur-md">
                <div className="mb-1 flex items-center justify-center gap-2">
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase",
                      speakerBadgeClasses
                    )}
                  >
                    {activeTurn.speakerName}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-neutral-300">
                    {formatTimecode(activeTurn.startTime)}
                  </span>
                </div>
                <p
                  className={cn(
                    "font-semibold leading-snug tracking-tight text-white",
                    subtitleTextSize
                  )}
                >
                  &ldquo;{activeTurn.dialogue}&rdquo;
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Custom Player Controls Bar */}
      <div className="mt-3 space-y-2.5">
        {/* Scrubber with Dialogue Cue Markers */}
        <div className="relative flex items-center">
          <div className="relative h-2 w-full rounded-full bg-neutral-200">
            <div
              className="h-full rounded-full bg-cyan-600 transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
            {conversation.map((turn) => {
              const leftPct = Math.min(
                98,
                Math.max(0, (turn.startTime / safeDuration) * 100)
              );
              const isActive = activeTurn?.id === turn.id;
              return (
                <button
                  key={turn.id}
                  type="button"
                  title={`${turn.speakerName} (${formatTimecode(turn.startTime)})`}
                  aria-label={`Jump to ${turn.speakerName} line at ${formatTimecode(turn.startTime)}`}
                  onClick={() => onSeek(turn.startTime)}
                  style={{ left: `${leftPct}%` }}
                  className={cn(
                    "absolute top-1/2 h-3 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform",
                    isActive
                      ? "scale-125 bg-orange-600"
                      : "bg-neutral-500/80 hover:bg-neutral-900"
                  )}
                />
              );
            })}
          </div>
          <input
            type="range"
            min={0}
            max={safeDuration}
            step={0.05}
            value={Math.min(currentTime, safeDuration)}
            aria-label="Seek video timeline"
            onChange={(e) => onSeek(Number(e.target.value))}
            className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Transport + Time + Volume */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause video" : "Play video"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
              )}
            </button>

            <button
              type="button"
              onClick={onReplay}
              aria-label="Replay video from start"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <span className="px-1.5 font-mono text-xs tabular-nums text-neutral-600">
              {formatTimecode(currentTime)}{" "}
              <span className="text-neutral-400">/</span>{" "}
              {formatTimecode(duration)}
            </span>

            <div className="flex items-center gap-1.5 pl-1">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? "Unmute audio" : "Mute audio"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                aria-label="Volume"
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="hidden h-1.5 w-16 cursor-pointer accent-neutral-900 sm:block"
              />
            </div>
          </div>

          {/* Subtitle & Fullscreen Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSubtitlesEnabled((prev) => !prev)}
              aria-pressed={subtitlesEnabled}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
                subtitlesEnabled
                  ? "border-cyan-200 bg-cyan-50 text-cyan-900"
                  : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              )}
            >
              <Captions className="h-3.5 w-3.5" />
              <span>Subtitles</span>
            </button>

            <div
              className="inline-flex items-center rounded-lg border border-neutral-200 bg-white p-0.5"
              role="group"
              aria-label="Subtitle size"
            >
              {(["sm", "md", "lg"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSubtitleSize(sz)}
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[11px] font-medium uppercase transition-colors",
                    subtitleSize === sz
                      ? "bg-neutral-900 text-white"
                      : "text-neutral-500 hover:text-neutral-900"
                  )}
                >
                  {sz}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onExportSrt}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              title="Download SRT subtitles"
            >
              <Download className="h-3.5 w-3.5" />
              <span>SRT</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Clickable Subtitle Strip */}
        {conversation.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-t border-neutral-100 pt-2.5 pb-0.5">
            {conversation.map((turn) => {
              const active = activeTurn?.id === turn.id;
              return (
                <button
                  key={turn.id}
                  type="button"
                  onClick={() => onSeek(turn.startTime)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left text-xs transition-colors",
                    active
                      ? "border-cyan-300 bg-cyan-50/80 text-cyan-950"
                      : "border-neutral-200 bg-[#FAF9F6] text-neutral-600 hover:bg-neutral-100"
                  )}
                >
                  <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                    {formatTimecode(turn.startTime)}
                  </span>
                  <span className="font-semibold text-neutral-900">
                    {turn.speakerName}:
                  </span>
                  <span className="max-w-[170px] truncate">{turn.dialogue}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
