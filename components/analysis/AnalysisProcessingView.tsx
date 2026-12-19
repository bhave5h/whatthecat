"use client";

import { Ear, Eye, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface AnalysisProcessingViewProps {
  filename: string;
  uploadProgress: number | null;
}

const STAGES = [
  {
    code: "01",
    title: "Listening",
    description: "Listening to those little meows...",
    icon: Ear,
  },
  {
    code: "02",
    title: "Observing",
    description: "Looking at expressions and movements...",
    icon: Eye,
  },
  {
    code: "03",
    title: "Imagining",
    description: "Putting their conversation together...",
    icon: Sparkles,
  },
];

export function AnalysisProcessingView({
  filename,
  uploadProgress,
}: AnalysisProcessingViewProps) {
  const isUploading = uploadProgress !== null && uploadProgress < 100;

  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)] sm:p-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
            Multimodal Video Analysis
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-neutral-900">
            {isUploading
              ? "Uploading video securely..."
              : "Analyzing audio and visual cues"}
          </h2>
        </div>
        <span className="rounded-md border border-neutral-200 bg-[#FAF9F6] px-2.5 py-1 font-mono text-xs text-neutral-600">
          {filename}
        </span>
      </div>

      {/* Honest Progress Indicator */}
      <div className="mt-6 space-y-2">
        <div className="flex items-center justify-between text-xs text-neutral-600">
          <span>
            {isUploading
              ? "Transferring MP4 bytes"
              : "OpenAI video_read inspection in progress"}
          </span>
          <span className="font-mono tabular-nums text-neutral-500">
            {isUploading
              ? `${Math.round(uploadProgress)}%`
              : "Working (indeterminate)"}
          </span>
        </div>

        <div className="relative h-2 w-full overflow-hidden rounded-full bg-neutral-100">
          {isUploading ? (
            <div
              style={{ width: `${uploadProgress}%` }}
              className="h-full rounded-full bg-cyan-600 transition-[width] duration-150"
            />
          ) : (
            <motion.div
              className="absolute inset-y-0 w-1/3 rounded-full bg-cyan-600"
              initial={{ x: "-100%" }}
              animate={{ x: "300%" }}
              transition={{
                repeat: Infinity,
                duration: 1.5,
                ease: "easeInOut",
              }}
            />
          )}
        </div>
      </div>

      {/* 3 Stages */}
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {STAGES.map((stage) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.code}
              className="rounded-xl border border-neutral-200/80 bg-[#FAF9F6] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-cyan-700">
                  {stage.code} — {stage.title}
                </span>
                <Icon className="h-4 w-4 text-neutral-500" />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                {stage.description}
              </p>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs text-neutral-500">
        Please keep this tab open. Processing usually takes 10–35 seconds
        depending on clip length.
      </p>
    </section>
  );
}
