"use client";

import {
  AlertCircle,
  CheckCircle2,
  Film,
  Info,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { motion } from "motion/react";
import { useId, useRef, useState } from "react";
import {
  ANALYSIS_TONES,
  TONE_LABELS,
  type AnalysisTone,
} from "@/lib/ai/schemas/cat-analysis";
import { cn, formatFileSize, formatTimecode } from "@/lib/utils/cn";
import { readVideoMetadata } from "@/lib/video/metadata";
import { validateVideoFileMeta } from "@/lib/video/validation";

export interface SelectedVideoItem {
  file: File;
  objectUrl: string;
  durationSeconds: number;
  width: number;
  height: number;
}

interface VideoUploadPanelProps {
  selectedVideo: SelectedVideoItem | null;
  onVideoSelected: (video: SelectedVideoItem | null) => void;
  tone: AnalysisTone;
  onToneChange: (tone: AnalysisTone) => void;
  disclaimerAccepted: boolean;
  onDisclaimerChange: (accepted: boolean) => void;
  onAnalyze: () => void;
  onWatchDemo: () => void;
  isAnalyzing: boolean;
  uploadProgress: number | null;
  errorMessage: string | null;
  limits: {
    maxUploadMb: number;
    maxDurationSeconds: number;
  };
}

export function VideoUploadPanel({
  selectedVideo,
  onVideoSelected,
  tone,
  onToneChange,
  disclaimerAccepted,
  onDisclaimerChange,
  onAnalyze,
  onWatchDemo,
  isAnalyzing,
  uploadProgress,
  errorMessage,
  limits,
}: VideoUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const disclaimerId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showInfoNote, setShowInfoNote] = useState(false);
  const [isReadingMeta, setIsReadingMeta] = useState(false);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setValidationError(null);

    const basicCheck = validateVideoFileMeta({
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!basicCheck.valid) {
      setValidationError(basicCheck.message);
      return;
    }

    setIsReadingMeta(true);
    const objectUrl = URL.createObjectURL(file);

    try {
      const meta = await readVideoMetadata(objectUrl);
      const durationCheck = validateVideoFileMeta({
        name: file.name,
        type: file.type,
        size: file.size,
        durationSeconds: meta.durationSeconds,
      });

      if (!durationCheck.valid) {
        URL.revokeObjectURL(objectUrl);
        setValidationError(durationCheck.message);
        return;
      }

      if (selectedVideo?.objectUrl) {
        URL.revokeObjectURL(selectedVideo.objectUrl);
      }

      onVideoSelected({
        file,
        objectUrl,
        durationSeconds: meta.durationSeconds,
        width: meta.width,
        height: meta.height,
      });
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setValidationError(
        err instanceof Error
          ? err.message
          : "Unable to read the selected MP4 file."
      );
    } finally {
      setIsReadingMeta(false);
    }
  };

  const clearSelection = () => {
    if (selectedVideo?.objectUrl) {
      URL.revokeObjectURL(selectedVideo.objectUrl);
    }
    setValidationError(null);
    onVideoSelected(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const activeError = validationError || errorMessage;
  const canSubmit =
    Boolean(selectedVideo) &&
    disclaimerAccepted &&
    !isAnalyzing &&
    !isReadingMeta;

  return (
    <section
      id="upload-workspace"
      aria-labelledby="upload-heading"
      className="mx-auto max-w-4xl scroll-mt-24"
    >
      <div className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.06)] sm:p-8">
        <div className="flex flex-col justify-between gap-3 border-b border-neutral-100 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
              Video Upload Studio
            </p>
            <h2
              id="upload-heading"
              className="mt-1 text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl"
            >
              Upload your cat video
            </h2>
          </div>
          <p className="text-xs text-neutral-500">
            MP4 up to {limits.maxUploadMb} MB · Max {limits.maxDurationSeconds}s
            · Private processing
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,.mp4"
          className="sr-only"
          aria-label="Choose an MP4 cat video from device, camera, or photo library"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {!selectedVideo ? (
          <div
            role="button"
            tabIndex={0}
            aria-label="Drop an MP4 cat video here or press Enter to browse files"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "mt-6 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40",
              isDragging
                ? "border-cyan-600 bg-cyan-50/60"
                : "border-neutral-300 bg-[#FAF9F6] hover:border-neutral-400 hover:bg-neutral-50"
            )}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 shadow-xs">
              <Upload className="h-5 w-5" />
            </div>
            <p className="mt-4 text-base font-medium text-neutral-900">
              {isReadingMeta
                ? "Inspecting video metadata..."
                : "Drop your cat MP4 here, or browse"}
            </p>
            <p className="mt-1.5 max-w-md text-sm text-neutral-500">
              Works with desktop files and mobile camera or gallery clips. Keep
              original audio enabled so AI can listen to meows, purrs, and
              chirps.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <span className="inline-flex h-9 items-center rounded-lg bg-neutral-900 px-4 text-sm font-medium text-white">
                Browse MP4 file
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onWatchDemo();
                }}
                className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Try sample demo instead
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950">
                <video
                  src={selectedVideo.objectUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[340px] w-full object-contain"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-neutral-200 bg-[#FAF9F6] p-4 lg:col-span-5">
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-cyan-700">
                    <Film className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium text-neutral-900"
                      title={selectedVideo.file.name}
                    >
                      {selectedVideo.file.name}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-neutral-500">
                      {formatFileSize(selectedVideo.file.size)} ·{" "}
                      {formatTimecode(selectedVideo.durationSeconds)} ·{" "}
                      {selectedVideo.width}×{selectedVideo.height}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Validated MP4 ready for audio-visual inspection</span>
                </div>

                {uploadProgress !== null && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-neutral-600">
                      <span>Uploading video securely</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(uploadProgress)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                      <motion.div
                        className="h-full bg-cyan-600"
                        initial={{ width: 0 }}
                        animate={{ width: `${uploadProgress}%` }}
                        transition={{ duration: 0.15 }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-neutral-200/80 pt-3">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={clearSelection}
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dialogue Tone Selector */}
        <div className="mt-6 border-t border-neutral-100 pt-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Dialogue style
            </span>
            <span className="text-xs text-neutral-500">
              {TONE_LABELS[tone].description}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Dialogue tone">
            {ANALYSIS_TONES.map((toneOption) => {
              const selected = tone === toneOption;
              return (
                <button
                  key={toneOption}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={isAnalyzing}
                  onClick={() => onToneChange(toneOption)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40",
                    selected
                      ? "border-neutral-900 bg-neutral-900 text-white"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                  )}
                >
                  {TONE_LABELS[toneOption].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mandatory Accuracy Disclaimer */}
        <div className="mt-6 rounded-xl border border-neutral-200 bg-[#FAF9F6] p-4">
          <div className="flex items-start gap-3">
            <input
              id={disclaimerId}
              type="checkbox"
              checked={disclaimerAccepted}
              disabled={isAnalyzing}
              onChange={(e) => onDisclaimerChange(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-neutral-300 text-neutral-900 focus:ring-2 focus:ring-cyan-600/40"
            />
            <div className="flex-1 text-sm leading-relaxed text-neutral-700">
              <label htmlFor={disclaimerId} className="cursor-pointer font-medium text-neutral-900">
                I understand that WhatTheCat generates AI-imagined
                conversations. It does not actually translate cat language or
                know what my cat is thinking. Results may be inaccurate.
              </label>
            </div>
            <button
              type="button"
              onClick={() => setShowInfoNote((prev) => !prev)}
              aria-expanded={showInfoNote}
              aria-label="Why AI cat interpretations can be inaccurate"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>

          {showInfoNote && (
            <p className="mt-2.5 ml-7 rounded-lg border border-cyan-200/70 bg-cyan-50/70 px-3 py-2 text-xs leading-relaxed text-cyan-950">
              AI interpretations can be wrong. Sounds, expressions and movements
              do not have a guaranteed human-language meaning.
            </p>
          )}
        </div>

        {activeError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div className="space-y-1">
              <p className="font-medium">Could not analyze this video</p>
              <p className="text-xs leading-relaxed text-red-800">{activeError}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-neutral-500">
            {!selectedVideo
              ? "Select an MP4 clip and confirm the disclaimer to begin."
              : !disclaimerAccepted
              ? "Check the accuracy acknowledgment box to enable analysis."
              : "Ready to run audio and visual cat observation."}
          </p>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={onAnalyze}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
          >
            Translate my cat
          </button>
        </div>
      </div>
    </section>
  );
}
