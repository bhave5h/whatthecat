"use client";

import { upload as uploadBlob } from "@vercel/blob/client";
import {
  ArrowRight,
  ChevronDown,
  FlaskConical,
  Play,
  Sparkles,
  Upload,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnalysisProcessingView } from "@/components/analysis/AnalysisProcessingView";
import { BehavioralObservationsPanel } from "@/components/analysis/BehavioralObservationsPanel";
import { CatIdentificationPanel } from "@/components/analysis/CatIdentificationPanel";
import { MouthMovementPanel } from "@/components/analysis/MouthMovementPanel";
import { ConversationSection } from "@/components/conversation/ConversationSection";
import { ShareExportModal } from "@/components/export/ShareExportModal";
import {
  VideoUploadPanel,
  type SelectedVideoItem,
} from "@/components/upload/VideoUploadPanel";
import { CatVideoPlayer } from "@/components/video-player/CatVideoPlayer";
import { AudioWaveformPanel } from "@/components/waveform/AudioWaveformPanel";
import type {
  AnalysisTone,
  CatAnalysisResult,
} from "@/lib/ai/schemas/cat-analysis";
import {
  DEMO_VIDEO_CONFIG,
  getDemoAnalysisResult,
} from "@/lib/demo/sample-analysis";
import {
  buildConversationSrt,
  buildConversationTxt,
  triggerTextDownload,
} from "@/lib/export/formats";
import { cn } from "@/lib/utils/cn";
import { extractSampleFrames } from "@/lib/video/metadata";
import {
  extractRealAudioWaveform,
  type ExtractedWaveform,
} from "@/lib/video/waveform";

interface AnalysisMeta {
  model: string;
  tone: AnalysisTone;
  durationSeconds: number | null;
  analyzedAt: string;
}

interface UploadCapabilities {
  directBlobUploadEnabled: boolean;
  limits: {
    maxUploadMb: number;
    maxUploadBytes: number;
    maxDurationSeconds: number;
    serverlessDirectBodyLimitBytes: number;
  };
}

type StudioSession =
  | {
      kind: "idle";
    }
  | {
      kind: "demo";
      videoUrl: string;
      posterUrl: string;
      durationSeconds: number;
      tone: AnalysisTone;
      analysis: CatAnalysisResult;
    }
  | {
      kind: "user";
      video: SelectedVideoItem;
      tone: AnalysisTone;
      analysis: CatAnalysisResult;
      meta: AnalysisMeta;
    };

function postFormDataWithProgress(
  url: string,
  formData: FormData,
  onProgress: (pct: number) => void
): Promise<{ status: number; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress((event.loaded / event.total) * 100);
      }
    };

    xhr.onload = () => {
      onProgress(100);
      try {
        const parsed = JSON.parse(xhr.responseText || "{}");
        resolve({ status: xhr.status, json: parsed });
      } catch {
        reject(
          new Error(
            xhr.status === 413
              ? "Video file exceeds the serverless upload body limit (4.5 MB). Enable BLOB_READ_WRITE_TOKEN for larger MP4 uploads up to 50 MB."
              : `Server returned an unexpected response (${xhr.status}).`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Network connection was interrupted while uploading your video. Please check your connection and try again."
        )
      );
    };

    xhr.ontimeout = () => {
      reject(
        new Error(
          "The upload or analysis request timed out. Try a shorter clip and try again."
        )
      );
    };

    xhr.timeout = 130_000;
    xhr.send(formData);
  });
}

export function WhatTheCatStudio() {
  const [capabilities, setCapabilities] = useState<UploadCapabilities>({
    directBlobUploadEnabled: false,
    limits: {
      maxUploadMb: 50,
      maxUploadBytes: 50 * 1024 * 1024,
      maxDurationSeconds: 60,
      serverlessDirectBodyLimitBytes: 4 * 1024 * 1024,
    },
  });

  const [selectedVideo, setSelectedVideo] = useState<SelectedVideoItem | null>(
    null
  );
  const [tone, setTone] = useState<AnalysisTone>("funny");
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [session, setSession] = useState<StudioSession>({ kind: "idle" });

  // Playback & Extracted Client Media State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);

  const [waveformState, setWaveformState] = useState<{
    key: string;
    data: ExtractedWaveform;
  } | null>(null);
  const [framesState, setFramesState] = useState<{
    key: string;
    frames: Record<string, string>;
  }>({ key: "", frames: {} });
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [mobileTechOpen, setMobileTechOpen] = useState(false);

  const activeVideoUrl =
    session.kind === "user"
      ? session.video.objectUrl
      : session.kind === "demo"
      ? session.videoUrl
      : "";

  const activeMediaKey =
    session.kind === "idle"
      ? ""
      : `${session.kind}:${activeVideoUrl}:${session.analysis.mouthActivity.length}:${session.analysis.cats.length}`;

  const waveform =
    activeMediaKey && waveformState?.key === activeMediaKey
      ? waveformState.data
      : null;
  const isDecodingAudio = Boolean(
    activeMediaKey && waveformState?.key !== activeMediaKey
  );
  const sampledFrames = useMemo(
    () =>
      activeMediaKey && framesState.key === activeMediaKey
        ? framesState.frames
        : {},
    [activeMediaKey, framesState]
  );

  useEffect(() => {
    fetch("/api/upload-token")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.limits) {
          setCapabilities(data);
        }
      })
      .catch(() => undefined);
  }, []);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (selectedVideo?.objectUrl) {
        URL.revokeObjectURL(selectedVideo.objectUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wire video element events when session is active
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || session.kind === "idle") return;

    const onTimeUpdate = () => setCurrentTime(videoEl.currentTime);
    const onLoadedMeta = () => {
      if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
        setDuration(videoEl.duration);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    videoEl.addEventListener("timeupdate", onTimeUpdate);
    videoEl.addEventListener("loadedmetadata", onLoadedMeta);
    videoEl.addEventListener("play", onPlay);
    videoEl.addEventListener("pause", onPause);
    videoEl.addEventListener("ended", onEnded);

    return () => {
      videoEl.removeEventListener("timeupdate", onTimeUpdate);
      videoEl.removeEventListener("loadedmetadata", onLoadedMeta);
      videoEl.removeEventListener("play", onPlay);
      videoEl.removeEventListener("pause", onPause);
      videoEl.removeEventListener("ended", onEnded);
    };
  }, [session]);

  // Extract genuine Web Audio waveform & real video frames whenever session activates
  useEffect(() => {
    if (session.kind === "idle" || !activeMediaKey) {
      return;
    }

    let cancelled = false;
    const sourceForAudio =
      session.kind === "user" ? session.video.file : session.videoUrl;
    const sourceUrlForFrames =
      session.kind === "user" ? session.video.objectUrl : session.videoUrl;

    extractRealAudioWaveform(sourceForAudio, 112)
      .then((wf) => {
        if (!cancelled) {
          setWaveformState({ key: activeMediaKey, data: wf });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWaveformState({
            key: activeMediaKey,
            data: {
              hasAudio: false,
              peaks: [],
              durationSeconds: 0,
              sampleRate: 0,
              reason: "Could not decode audio waveform from this clip.",
            },
          });
        }
      });

    const timestamps: number[] = [];
    session.analysis.mouthActivity.forEach((m) => {
      timestamps.push((m.startTime + m.endTime) / 2);
    });
    session.analysis.cats.forEach((c) => {
      if (c.referenceTimestamp !== null) timestamps.push(c.referenceTimestamp);
    });
    if (timestamps.length === 0) {
      timestamps.push(0.5);
    }

    extractSampleFrames(sourceUrlForFrames, timestamps, 640).then((frames) => {
      if (!cancelled) {
        setFramesState({ key: activeMediaKey, frames });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [session, activeMediaKey]);

  const runVideoAnalysis = useCallback(
    async (targetVideo: SelectedVideoItem, targetTone: AnalysisTone) => {
      setErrorMessage(null);
      setUploadProgress(0);

      const needsBlobUpload =
        targetVideo.file.size >
        capabilities.limits.serverlessDirectBodyLimitBytes;

      if (needsBlobUpload && capabilities.directBlobUploadEnabled) {
        const safeName = targetVideo.file.name
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .replace(/\.mp4$/i, "");
        const pathname = `tmp-uploads/${Date.now()}-${safeName || "cat"}.mp4`;

        const blob = await uploadBlob(pathname, targetVideo.file, {
          access: "private",
          handleUploadUrl: "/api/upload-token",
          contentType: "video/mp4",
          multipart: targetVideo.file.size > 10 * 1024 * 1024,
          onUploadProgress: (evt) => {
            setUploadProgress(evt.percentage);
          },
        });

        setUploadProgress(100);

        const res = await fetch("/api/analyze-cat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            blobPathname: blob.pathname,
            filename: targetVideo.file.name,
            mimeType: targetVideo.file.type || "video/mp4",
            fileSize: targetVideo.file.size,
            durationSeconds: targetVideo.durationSeconds,
            tone: targetTone,
            disclaimerAccepted: true,
          }),
        });

        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) {
          throw new Error(
            json.error || `Analysis failed with status ${res.status}.`
          );
        }

        return {
          result: json.result as CatAnalysisResult,
          meta: json.meta as AnalysisMeta,
        };
      }

      if (needsBlobUpload && !capabilities.directBlobUploadEnabled) {
        // Still attempt local FormData if running locally (non-Vercel), or guide clearly if 413
      }

      const formData = new FormData();
      formData.append("video", targetVideo.file);
      formData.append("tone", targetTone);
      formData.append(
        "durationSeconds",
        String(targetVideo.durationSeconds.toFixed(2))
      );
      formData.append("disclaimerAccepted", "true");

      const { status, json } = await postFormDataWithProgress(
        "/api/analyze-cat",
        formData,
        (pct) => setUploadProgress(pct)
      );

      if (status >= 400 || !json.ok) {
        throw new Error(
          typeof json.error === "string"
            ? json.error
            : `Analysis failed with status ${status}.`
        );
      }

      return {
        result: json.result as CatAnalysisResult,
        meta: json.meta as AnalysisMeta,
      };
    },
    [capabilities]
  );

  const handleAnalyze = async () => {
    if (!selectedVideo || !disclaimerAccepted) return;
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const { result, meta } = await runVideoAnalysis(selectedVideo, tone);
      setCurrentTime(0);
      setIsPlaying(false);
      setDuration(selectedVideo.durationSeconds);
      setSession({
        kind: "user",
        video: selectedVideo,
        tone,
        analysis: result,
        meta,
      });
      window.setTimeout(() => {
        resultsAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong while analyzing your cat video."
      );
    } finally {
      setIsAnalyzing(false);
      setUploadProgress(null);
    }
  };

  const handleLaunchDemo = () => {
    setErrorMessage(null);
    setCurrentTime(0);
    setIsPlaying(false);
    setDuration(DEMO_VIDEO_CONFIG.durationSeconds);
    setSession({
      kind: "demo",
      videoUrl: DEMO_VIDEO_CONFIG.src,
      posterUrl: DEMO_VIDEO_CONFIG.poster,
      durationSeconds: DEMO_VIDEO_CONFIG.durationSeconds,
      tone,
      analysis: getDemoAnalysisResult(tone),
    });
    window.setTimeout(() => {
      resultsAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const handleToneChangeOrRegenerate = async (nextTone: AnalysisTone) => {
    setTone(nextTone);
    if (session.kind === "demo") {
      setSession({
        ...session,
        tone: nextTone,
        analysis: getDemoAnalysisResult(nextTone),
      });
      return;
    }

    if (session.kind === "user") {
      setIsRegenerating(true);
      setErrorMessage(null);
      try {
        const { result, meta } = await runVideoAnalysis(
          session.video,
          nextTone
        );
        setSession({
          ...session,
          tone: nextTone,
          analysis: result,
          meta,
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Could not regenerate dialogue."
        );
      } finally {
        setIsRegenerating(false);
        setUploadProgress(null);
      }
    }
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  };

  const seekTo = (time: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(time, el.duration || time));
    setCurrentTime(el.currentTime);
  };

  const seekAndPlay = (time: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(time, el.duration || time));
    setCurrentTime(el.currentTime);
    el.play().catch(() => undefined);
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const handleVolumeChange = (nextVol: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = nextVol;
    el.muted = nextVol === 0;
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
  };

  const replayFromStart = () => {
    seekAndPlay(0);
  };

  const activeTurn = useMemo(() => {
    if (session.kind === "idle") return null;
    return (
      session.analysis.conversation.find(
        (turn) => currentTime >= turn.startTime && currentTime <= turn.endTime
      ) ?? null
    );
  }, [session, currentTime]);

  const primaryFrameUrl = useMemo(() => {
    const firstKey = Object.keys(sampledFrames)[0];
    if (firstKey) return sampledFrames[firstKey];
    return session.kind === "demo" ? DEMO_VIDEO_CONFIG.poster : null;
  }, [sampledFrames, session.kind]);

  const handleDownloadTxt = () => {
    if (session.kind === "idle") return;
    triggerTextDownload(
      buildConversationTxt(session.analysis, session.kind === "demo"),
      "whatthecat-dialogue.txt"
    );
  };

  const handleDownloadSrt = () => {
    if (session.kind === "idle") return;
    triggerTextDownload(
      buildConversationSrt(session.analysis.conversation),
      "whatthecat-subtitles.srt",
      "application/x-subrip;charset=utf-8"
    );
  };

  const handleCopyTranscript = async () => {
    if (session.kind === "idle") return;
    await navigator.clipboard.writeText(
      buildConversationTxt(session.analysis, session.kind === "demo")
    );
  };

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="border-b border-neutral-200/80 bg-[#FAF9F6]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-600" />
              <span>Every meow has a story</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl font-semibold tracking-[-0.03em] text-neutral-900 sm:text-5xl lg:text-[54px] lg:leading-[1.06]">
                What would your cat say?
              </h1>
              <p className="text-lg font-medium text-neutral-700 sm:text-xl">
                Your cat has a lot to say. Let&apos;s hear it.
              </p>
              <p className="max-w-xl text-base leading-relaxed text-neutral-600">
                Those curious meows, dramatic stares and mysterious
                conversations. Upload a video and let AI imagine what&apos;s
                happening.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#upload-workspace"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
              >
                <Upload className="h-4 w-4" />
                <span>Analyze a cat video</span>
              </a>

              <button
                id="demo-trigger"
                type="button"
                onClick={handleLaunchDemo}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
              >
                <Play className="h-4 w-4 text-orange-600" />
                <span>Watch an example</span>
              </button>
            </div>

            <p className="text-xs text-neutral-500">
              Entertainment-first multimodal AI. Direct audio &amp; visual
              observations separated from AI-imagined dialogue.
            </p>
          </div>

          {/* Editorial Workspace Visual Preview (real sample frame, zero generic cartoon illustration) */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-neutral-200/90 bg-white p-3.5 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.08)] sm:p-4">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold tracking-wider text-neutral-900 uppercase">
                    WhatTheCat Studio
                  </span>
                  <span className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-orange-800">
                    Sample Preview
                  </span>
                </div>
                <span className="font-mono text-neutral-400">00:02.2 / 00:05</span>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-12">
                <div className="relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950 sm:col-span-7">
                  <Image
                    src="/demo/sample-cat-poster.jpg"
                    alt="Sample cat standing by a glass door vocalizing"
                    width={640}
                    height={480}
                    priority
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="absolute inset-x-3 bottom-3 rounded-lg border border-white/15 bg-neutral-950/82 px-3 py-2 text-center backdrop-blur-md">
                    <span className="inline-block rounded bg-orange-500/90 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-white uppercase">
                      HOLLY · AI-IMAGINED
                    </span>
                    <p className="mt-1 text-xs font-semibold text-white">
                      &ldquo;Open the sliding door immediately.&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2.5 sm:col-span-5">
                  <div className="rounded-lg border border-neutral-200/80 bg-[#FAF9F6] p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-800">
                      Observed Audio + Visual
                    </p>
                    <p className="mt-1 text-xs font-medium text-neutral-900">
                      Chirp peak at 00:02.2
                    </p>
                    <p className="mt-0.5 text-[11px] text-neutral-600">
                      Jaw opens in profile; ears angled forward toward door.
                    </p>
                  </div>

                  <div className="rounded-lg border border-neutral-200/80 bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between text-[10px] text-neutral-500">
                      <span className="font-semibold uppercase tracking-wider">
                        Waveform
                      </span>
                      <span className="font-mono">44.1 kHz</span>
                    </div>
                    <div className="mt-2 flex h-7 items-center gap-[2px]">
                      {[22, 30, 64, 48, 34, 88, 72, 95, 40, 26, 70, 54, 60, 32].map(
                        (h, i) => (
                          <div
                            key={i}
                            style={{ height: `${h}%` }}
                            className={cn(
                              "flex-1 rounded-full",
                              i < 8 ? "bg-cyan-600" : "bg-neutral-300"
                            )}
                          />
                        )
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLaunchDemo}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-neutral-900 hover:bg-neutral-50"
                  >
                    <span>Explore interactive demo</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Studio Area */}
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {isAnalyzing ? (
          <AnalysisProcessingView
            filename={selectedVideo?.file.name || "cat-video.mp4"}
            uploadProgress={uploadProgress}
          />
        ) : (
          <VideoUploadPanel
            selectedVideo={selectedVideo}
            onVideoSelected={(video) => {
              setSelectedVideo(video);
              setErrorMessage(null);
            }}
            tone={tone}
            onToneChange={setTone}
            disclaimerAccepted={disclaimerAccepted}
            onDisclaimerChange={setDisclaimerAccepted}
            onAnalyze={handleAnalyze}
            onWatchDemo={handleLaunchDemo}
            isAnalyzing={isAnalyzing}
            uploadProgress={uploadProgress}
            errorMessage={errorMessage}
            limits={capabilities.limits}
          />
        )}

        {/* Active Video Analysis Workspace (Real or Demo) */}
        {session.kind !== "idle" && (
          <section
            ref={resultsAnchorRef}
            aria-label="Cat video analysis workspace"
            className="scroll-mt-20 space-y-6"
          >
            {/* Status / Mode Header Banner */}
            <div
              className={cn(
                "flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center",
                session.kind === "demo"
                  ? "border-orange-200 bg-orange-50/70"
                  : "border-cyan-200 bg-cyan-50/50"
              )}
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                {session.kind === "demo" ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-md bg-orange-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      <FlaskConical className="h-3 w-3" />
                      DEMO
                    </span>
                    <span className="font-medium text-neutral-900">
                      Sample experience (no API key required)
                    </span>
                    <span className="text-neutral-600">
                      · {DEMO_VIDEO_CONFIG.attribution}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-md bg-cyan-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                      <Sparkles className="h-3 w-3" />
                      Live AI Analysis
                    </span>
                    <span className="font-medium text-neutral-900">
                      Analyzed with {session.meta.model} · AI-imagined dialogue
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                {session.kind === "demo" && (
                  <a
                    href="#upload-workspace"
                    className="inline-flex h-8 items-center rounded-lg border border-orange-300 bg-white px-3 text-xs font-medium text-orange-900 hover:bg-orange-50"
                  >
                    Upload your own video
                  </a>
                )}
                {session.kind === "user" && errorMessage && (
                  <span className="text-xs font-medium text-red-700">
                    {errorMessage}
                  </span>
                )}
              </div>
            </div>

            {/* Summary Bar */}
            <div className="rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-4 py-3 text-sm text-neutral-700">
              <span className="font-semibold text-neutral-900">
                Scene summary:{" "}
              </span>
              {session.analysis.videoSummary}
            </div>

            {/* Two-Column Analysis Workspace: ~60% Left Video / ~40% Right Technical Panel */}
            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <CatVideoPlayer
                  videoUrl={activeVideoUrl}
                  posterUrl={
                    session.kind === "demo" ? session.posterUrl : undefined
                  }
                  videoRef={videoRef}
                  currentTime={currentTime}
                  duration={duration}
                  isPlaying={isPlaying}
                  isMuted={isMuted}
                  volume={volume}
                  onTogglePlay={togglePlay}
                  onSeek={seekTo}
                  onToggleMute={toggleMute}
                  onVolumeChange={handleVolumeChange}
                  onReplay={replayFromStart}
                  conversation={session.analysis.conversation}
                  cats={session.analysis.cats}
                  activeTurn={activeTurn}
                  onExportSrt={handleDownloadSrt}
                  isDemo={session.kind === "demo"}
                />
              </div>

              <div className="space-y-4 lg:col-span-5">
                {/* Mobile collapsible toggle for technical panels */}
                <div className="lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileTechOpen((prev) => !prev)}
                    aria-expanded={mobileTechOpen}
                    className="flex w-full items-center justify-between rounded-xl border border-neutral-200 bg-[#FAF9F6] px-4 py-3 text-sm font-semibold text-neutral-900"
                  >
                    <span>
                      Technical analysis ({session.analysis.cats.length} cats ·{" "}
                      {session.analysis.observations.length} cues)
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        mobileTechOpen && "rotate-180"
                      )}
                    />
                  </button>
                </div>

                <div
                  className={cn(
                    "space-y-4",
                    !mobileTechOpen && "hidden lg:block"
                  )}
                >
                  <MouthMovementPanel
                    mouthActivity={session.analysis.mouthActivity}
                    mouthTrackingNote={session.analysis.mouthTrackingNote}
                    cats={session.analysis.cats}
                    sampledFrames={sampledFrames}
                    duration={duration}
                    currentTime={currentTime}
                    onSeekAndPlay={seekAndPlay}
                    onSeek={seekTo}
                  />

                  <AudioWaveformPanel
                    waveform={waveform}
                    isLoading={isDecodingAudio}
                    currentTime={currentTime}
                    duration={duration}
                    isMuted={isMuted}
                    onToggleMute={toggleMute}
                    onSeek={seekTo}
                    vocalizationCues={session.analysis.vocalizationCues}
                    audioSummary={session.analysis.audioSummary}
                  />

                  <CatIdentificationPanel
                    cats={session.analysis.cats}
                    hasIdentifiableCats={session.analysis.hasIdentifiableCats}
                    sampledFrames={sampledFrames}
                    onSeek={seekTo}
                  />

                  <BehavioralObservationsPanel
                    observations={session.analysis.observations}
                    possibleInterpretations={
                      session.analysis.possibleInterpretations
                    }
                    limitations={session.analysis.limitations}
                    cats={session.analysis.cats}
                    currentTime={currentTime}
                    onSeek={seekTo}
                  />
                </div>
              </div>
            </div>

            {/* Full AI-Imagined Conversation Section */}
            <ConversationSection
              conversation={session.analysis.conversation}
              cats={session.analysis.cats}
              sampledFrames={sampledFrames}
              activeTurn={activeTurn}
              tone={session.tone}
              isRegenerating={isRegenerating}
              isDemo={session.kind === "demo"}
              onToneChange={handleToneChangeOrRegenerate}
              onRegenerate={() => handleToneChangeOrRegenerate(session.tone)}
              onPlayFromTimestamp={seekAndPlay}
              onCopyTranscript={handleCopyTranscript}
              onDownloadTxt={handleDownloadTxt}
              onDownloadSrt={handleDownloadSrt}
              onOpenShareModal={() => setShareModalOpen(true)}
            />

            <ShareExportModal
              isOpen={shareModalOpen}
              onClose={() => setShareModalOpen(false)}
              analysis={session.analysis}
              catFrameUrl={primaryFrameUrl}
              videoUrl={activeVideoUrl}
              isDemo={session.kind === "demo"}
              onDownloadTxt={handleDownloadTxt}
              onDownloadSrt={handleDownloadSrt}
              onCopyTranscript={handleCopyTranscript}
            />
          </section>
        )}

        {/* How It Works Editorial Strip */}
        <section
          aria-labelledby="overview-heading"
          className="border-t border-neutral-200/80 pt-12"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
                How WhatTheCat Works
              </p>
              <h2
                id="overview-heading"
                className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900"
              >
                From raw meows to synchronized dialogue
              </h2>
            </div>
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-700 hover:text-neutral-900"
            >
              <span>Read technical pipeline</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Listen to original audio",
                body: "Your browser decodes the genuine audio waveform via Web Audio API while OpenAI inspects meows, chirps, purrs, and pauses.",
              },
              {
                step: "02",
                title: "Observe visual body cues",
                body: "Frames are inspected for cat identity, ear angles, gaze direction, and observable jaw movement—separating facts from guesswork.",
              },
              {
                step: "03",
                title: "Imagine & share the story",
                body: "Generate timestamped AI-imagined subtitles, switch dialogue tone, download SRT captions, or export a 9:16 social story card.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-neutral-200/80 bg-[#FAF9F6] p-5"
              >
                <span className="font-mono text-xs font-semibold text-cyan-700">
                  {item.step}
                </span>
                <h3 className="mt-2 text-base font-semibold text-neutral-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
