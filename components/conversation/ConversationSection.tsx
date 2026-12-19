"use client";

import {
  Check,
  Copy,
  Download,
  MessageSquareQuote,
  Play,
  RefreshCw,
  Share2,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import {
  ANALYSIS_TONES,
  TONE_LABELS,
  type AnalysisTone,
  type CatIdentity,
  type ConversationTurn,
} from "@/lib/ai/schemas/cat-analysis";
import { cn, formatTimecode } from "@/lib/utils/cn";

interface ConversationSectionProps {
  conversation: ConversationTurn[];
  cats: CatIdentity[];
  sampledFrames: Record<string, string>;
  activeTurn: ConversationTurn | null;
  tone: AnalysisTone;
  isRegenerating: boolean;
  isDemo: boolean;
  onToneChange: (tone: AnalysisTone) => void;
  onRegenerate: () => void;
  onPlayFromTimestamp: (time: number) => void;
  onCopyTranscript: () => Promise<void>;
  onDownloadTxt: () => void;
  onDownloadSrt: () => void;
  onOpenShareModal: () => void;
}

export function ConversationSection({
  conversation,
  cats,
  sampledFrames,
  activeTurn,
  tone,
  isRegenerating,
  isDemo,
  onToneChange,
  onRegenerate,
  onPlayFromTimestamp,
  onCopyTranscript,
  onDownloadTxt,
  onDownloadSrt,
  onOpenShareModal,
}: ConversationSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await onCopyTranscript();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const getAvatar = (speakerId: string): string | null => {
    const cat = cats.find((c) => c.id === speakerId);
    if (!cat || cat.referenceTimestamp === null) {
      const firstKey = Object.keys(sampledFrames)[0];
      return firstKey ? sampledFrames[firstKey] : null;
    }
    const target = cat.referenceTimestamp;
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
      aria-labelledby="conversation-heading"
      className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-100 pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-800">
              <Sparkles className="h-3 w-3" />
              AI-imagined dialogue
            </span>
            {isDemo && (
              <span className="inline-flex items-center rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-orange-800">
                Sample Demo
              </span>
            )}
          </div>
          <h2
            id="conversation-heading"
            className="text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl"
          >
            What they might be saying...
          </h2>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isRegenerating}
            onClick={onRegenerate}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#FAF9F6] px-3 text-xs font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-50"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isRegenerating && "animate-spin")}
            />
            <span>
              {isRegenerating ? "Regenerating..." : "Regenerate dialogue"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadTxt}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>TXT</span>
          </button>

          <button
            type="button"
            onClick={onDownloadSrt}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>SRT</span>
          </button>

          <button
            type="button"
            onClick={onOpenShareModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Export &amp; Share</span>
          </button>
        </div>
      </div>

      {/* Tone Switcher */}
      <div className="mt-4 flex flex-col gap-2 rounded-xl border border-neutral-200/80 bg-[#FAF9F6] p-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-medium text-neutral-600">
          Tone:{" "}
          <span className="text-neutral-900">{TONE_LABELS[tone].description}</span>
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Change dialogue tone">
          {ANALYSIS_TONES.map((option) => (
            <button
              key={option}
              type="button"
              disabled={isRegenerating}
              onClick={() => onToneChange(option)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                tone === option
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              )}
            >
              {TONE_LABELS[option].label}
            </button>
          ))}
        </div>
      </div>

      {/* Dialogue Turns */}
      <div className="mt-5 space-y-3">
        {conversation.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-[#FAF9F6] p-4 text-sm text-neutral-600">
            <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
            <p>
              No imagined conversation was generated because no cats or dialogue
              cues could be clearly identified in this video.
            </p>
          </div>
        ) : (
          conversation.map((turn) => {
            const isActive = activeTurn?.id === turn.id;
            const cat = cats.find((c) => c.id === turn.speakerId);
            const avatar = getAvatar(turn.speakerId);
            const badgeStyle =
              cat?.accentRole === "ginger"
                ? "bg-orange-50 text-orange-800 border-orange-200"
                : cat?.accentRole === "grey"
                ? "bg-slate-100 text-slate-800 border-slate-200"
                : "bg-cyan-50 text-cyan-800 border-cyan-200";

            return (
              <div
                key={turn.id}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
                  isActive
                    ? "border-cyan-300 bg-cyan-50/40 shadow-[0_1px_6px_rgba(8,145,178,0.08)]"
                    : "border-neutral-200/80 bg-[#FAF9F6] hover:border-neutral-300"
                )}
              >
                <div className="flex items-start gap-3.5">
                  {avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatar}
                      alt={turn.speakerName}
                      className="h-11 w-11 shrink-0 rounded-lg border border-neutral-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-neutral-600">
                      {turn.speakerName.slice(0, 2)}
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-neutral-500">
                        {formatTimecode(turn.startTime)}
                      </span>
                      <span className="text-neutral-300">—</span>
                      <span
                        className={cn(
                          "rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                          badgeStyle
                        )}
                      >
                        {turn.speakerName}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400">
                        AI-imagined
                      </span>
                    </div>

                    <p className="text-base font-medium leading-snug text-neutral-900">
                      &ldquo;{turn.dialogue}&rdquo;
                    </p>

                    <p className="text-xs text-neutral-500">
                      Cue: {turn.associatedObservation}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onPlayFromTimestamp(turn.startTime)}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50 sm:self-center"
                >
                  <Play className="h-3 w-3" />
                  <span>Replay {formatTimecode(turn.startTime)}</span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
