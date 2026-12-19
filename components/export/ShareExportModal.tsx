"use client";

import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Share2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { CatAnalysisResult } from "@/lib/ai/schemas/cat-analysis";
import {
  buildConversationTxt,
  renderVerticalShareCardPng,
  triggerDataUrlDownload,
} from "@/lib/export/formats";
import { SITE_CONFIG } from "@/lib/seo/config";
import { formatTimecode } from "@/lib/utils/cn";

interface ShareExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: CatAnalysisResult;
  catFrameUrl: string | null;
  videoUrl: string;
  isDemo: boolean;
  onDownloadTxt: () => void;
  onDownloadSrt: () => void;
  onCopyTranscript: () => Promise<void>;
}

export function ShareExportModal({
  isOpen,
  onClose,
  analysis,
  catFrameUrl,
  videoUrl,
  isDemo,
  onDownloadTxt,
  onDownloadSrt,
  onCopyTranscript,
}: ShareExportModalProps) {
  const [cardState, setCardState] = useState<{
    key: string;
    url: string | null;
  }>({ key: "", url: null });
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [videoExportError, setVideoExportError] = useState<string | null>(null);

  const renderKey = isOpen
    ? `${isDemo ? "demo" : "user"}:${analysis.videoSummary}:${analysis.conversation
        .slice(0, 3)
        .map((c) => c.dialogue)
        .join("|")}:${catFrameUrl ?? ""}`
    : "";

  const isRenderingCard = Boolean(isOpen && cardState.key !== renderKey);
  const cardUrl = cardState.key === renderKey ? cardState.url : null;

  useEffect(() => {
    if (!isOpen || !renderKey) return;
    let active = true;
    renderVerticalShareCardPng({
      analysis,
      catFrameUrl,
      isDemo,
    })
      .then((url) => {
        if (active) setCardState({ key: renderKey, url });
      })
      .catch(() => {
        if (active) setCardState({ key: renderKey, url: null });
      });

    return () => {
      active = false;
    };
  }, [isOpen, renderKey, analysis, catFrameUrl, isDemo]);

  if (!isOpen) return null;

  const handleShareNative = async () => {
    const shareText = `${buildConversationTxt(analysis, isDemo)}\n\nTry WhatTheCat: ${SITE_CONFIG.url}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "WhatTheCat — AI-Imagined Cat Conversation",
          text: shareText,
          url: SITE_CONFIG.url,
        });
        return;
      } catch {
        // User cancelled or share unsupported
      }
    }
    await navigator.clipboard.writeText(SITE_CONFIG.url);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleExportCaptionedVideo = async () => {
    setVideoExportError(null);
    if (
      typeof MediaRecorder === "undefined" ||
      typeof HTMLCanvasElement.prototype.captureStream !== "function"
    ) {
      setVideoExportError(
        "Captioned video recording is not supported in this browser. Download the SRT subtitle file or 9:16 PNG card instead."
      );
      return;
    }

    setIsRenderingVideo(true);
    const video = document.createElement("video");
    video.src = videoUrl;
    video.crossOrigin = "anonymous";
    video.playsInline = true;
    video.muted = false;

    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error("Could not load video for export."));
      });

      const canvas = document.createElement("canvas");
      const width = Math.min(960, video.videoWidth || 640);
      const height = Math.round(
        width * ((video.videoHeight || 480) / (video.videoWidth || 640))
      );
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const stream = canvas.captureStream(24);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      video.currentTime = 0;
      video.muted = true;
      recorder.start();
      await video.play();

      let rafId = 0;
      const drawFrame = () => {
        ctx.drawImage(video, 0, 0, width, height);

        // Top watermark pill
        ctx.fillStyle = "rgba(17, 24, 39, 0.78)";
        ctx.beginPath();
        ctx.roundRect(16, 16, 260, 28, 6);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.fillText("WHATTHECAT · AI-IMAGINED", 26, 34);

        const activeTurn = analysis.conversation.find(
          (t) =>
            video.currentTime >= t.startTime && video.currentTime <= t.endTime
        );
        if (activeTurn) {
          const boxW = Math.min(width - 48, 560);
          const boxX = (width - boxW) / 2;
          const boxY = height - 88;
          ctx.fillStyle = "rgba(17, 24, 39, 0.85)";
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, 68, 12);
          ctx.fill();

          ctx.fillStyle = "#67E8F9";
          ctx.font = "700 11px system-ui, sans-serif";
          ctx.fillText(
            `${activeTurn.speakerName} · ${formatTimecode(activeTurn.startTime)}`,
            boxX + 16,
            boxY + 22
          );

          ctx.fillStyle = "#FFFFFF";
          ctx.font = "600 15px system-ui, sans-serif";
          ctx.fillText(
            `"${activeTurn.dialogue}"`.slice(0, 62),
            boxX + 16,
            boxY + 48
          );
        }

        if (!video.paused && !video.ended) {
          rafId = requestAnimationFrame(drawFrame);
        }
      };

      rafId = requestAnimationFrame(drawFrame);
      await new Promise<void>((resolve) => {
        video.onended = () => resolve();
      });
      cancelAnimationFrame(rafId);
      recorder.stop();

      const outBlob = await donePromise;
      const outUrl = URL.createObjectURL(outBlob);
      const anchor = document.createElement("a");
      anchor.href = outUrl;
      anchor.download = "whatthecat-captioned.webm";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(outUrl);
    } catch (err) {
      setVideoExportError(
        err instanceof Error
          ? err.message
          : "Unable to export captioned video in this browser."
      );
    } finally {
      video.pause();
      video.removeAttribute("src");
      video.load();
      setIsRenderingVideo(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700">
              Export &amp; Social Sharing
            </p>
            <h2
              id="share-modal-title"
              className="mt-0.5 text-lg font-semibold text-neutral-900"
            >
              Share your cat&apos;s AI-imagined conversation
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-12">
          {/* 9:16 Vertical Preview */}
          <div className="flex flex-col items-center rounded-xl border border-neutral-200 bg-[#FAF9F6] p-4 md:col-span-5">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              9:16 Story / Reel / WhatsApp Card
            </p>
            <div className="aspect-[9/16] w-full max-w-[210px] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
              {isRenderingCard ? (
                <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                  Rendering 9:16 card...
                </div>
              ) : cardUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cardUrl}
                  alt="WhatTheCat 9:16 vertical share card"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-4 text-center text-xs text-neutral-400">
                  Preview unavailable
                </div>
              )}
            </div>
          </div>

          {/* Export Actions */}
          <div className="flex flex-col justify-between gap-4 md:col-span-7">
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={!cardUrl}
                onClick={() =>
                  cardUrl &&
                  triggerDataUrlDownload(cardUrl, "whatthecat-story-9x16.png")
                }
                className="flex w-full items-center justify-between rounded-xl border border-neutral-900 bg-neutral-900 px-4 py-3 text-left text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-40"
              >
                <span className="flex items-center gap-2.5">
                  <ImageIcon className="h-4 w-4" />
                  <span>Download 9:16 Story Card (PNG)</span>
                </span>
                <Download className="h-4 w-4 opacity-80" />
              </button>

              <button
                type="button"
                disabled={isRenderingVideo}
                onClick={handleExportCaptionedVideo}
                className="flex w-full items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 text-left text-sm font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-50"
              >
                <span className="flex items-center gap-2.5">
                  <Film className="h-4 w-4 text-cyan-700" />
                  <span>
                    {isRenderingVideo
                      ? "Rendering captioned video..."
                      : "Download Captioned Video (WebM)"}
                  </span>
                </span>
                <Download className="h-4 w-4 text-neutral-400" />
              </button>

              {videoExportError && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {videoExportError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onDownloadTxt}
                  className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-[#FAF9F6] px-3 py-2.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Transcript (.TXT)</span>
                </button>
                <button
                  type="button"
                  onClick={onDownloadSrt}
                  className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-[#FAF9F6] px-3 py-2.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Subtitles (.SRT)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    await onCopyTranscript();
                    setCopiedText(true);
                    window.setTimeout(() => setCopiedText(false), 1800);
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  {copiedText ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedText ? "Copied text" : "Copy dialogue"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareNative}
                  className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  <Share2 className="h-3.5 w-3.5 text-orange-600" />
                  <span>{copiedLink ? "Link copied" : "Share WhatTheCat"}</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#FAF9F6] p-3 text-xs leading-relaxed text-neutral-600">
              <strong className="text-neutral-900">Privacy note:</strong>{" "}
              Your uploaded video stays private in your browser session and is
              never published to a public URL. Exported cards credit{" "}
              <span className="font-mono text-[11px]">{SITE_CONFIG.url}</span>{" "}
              with the AI-imagined entertainment disclaimer.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
