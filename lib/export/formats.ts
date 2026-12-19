import type {
  CatAnalysisResult,
  ConversationTurn,
} from "@/lib/ai/schemas/cat-analysis";
import { formatSrtTimestamp, formatTimecode } from "@/lib/utils/cn";

export function buildConversationTxt(
  analysis: CatAnalysisResult,
  isDemo = false
): string {
  const header = [
    `WhatTheCat — AI-Imagined Dialogue${isDemo ? " (DEMO SAMPLE)" : ""}`,
    "https://whatthecat.cv",
    "Disclaimer: This dialogue is AI-imagined entertainment and does not translate actual cat language.",
    "",
    `Summary: ${analysis.videoSummary}`,
    "",
    "--- CONVERSATION ---",
    "",
  ];

  const lines = analysis.conversation.map(
    (turn) =>
      `[${formatTimecode(turn.startTime)} - ${formatTimecode(turn.endTime)}] ${turn.speakerName}: "${turn.dialogue}" (${turn.associatedObservation})`
  );

  return [...header, ...lines].join("\n");
}

export function buildConversationSrt(conversation: ConversationTurn[]): string {
  return conversation
    .map((turn, index) => {
      const start = formatSrtTimestamp(turn.startTime);
      const end = formatSrtTimestamp(
        Math.max(turn.startTime + 0.6, turn.endTime)
      );
      return `${index + 1}\n${start} --> ${end}\n${turn.speakerName}: ${turn.dialogue}`;
    })
    .join("\n\n");
}

export function triggerTextDownload(
  content: string,
  filename: string,
  mimeType = "text/plain;charset=utf-8"
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function triggerDataUrlDownload(dataUrl: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Renders a crisp 1080x1920 (9:16) vertical share card for Instagram Stories, Reels, and WhatsApp.
 */
export async function renderVerticalShareCardPng(params: {
  analysis: CatAnalysisResult;
  catFrameUrl: string | null;
  isDemo?: boolean;
}): Promise<string> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable.");

  // Warm white editorial canvas
  ctx.fillStyle = "#FAF9F6";
  ctx.fillRect(0, 0, width, height);

  // Subtle top bar accent
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, 180);
  ctx.fillStyle = "#E5E7EB";
  ctx.fillRect(0, 180, width, 2);

  // Brand icon + wordmark
  const iconImg = await loadImage("/icon.png");
  if (iconImg) {
    ctx.drawImage(iconImg, 72, 54, 72, 72);
  }

  ctx.fillStyle = "#111827";
  ctx.font = "700 42px system-ui, -apple-system, sans-serif";
  ctx.fillText("WhatTheCat", iconImg ? 164 : 72, 98);

  ctx.fillStyle = "#0E7490";
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    params.isDemo ? "AI-IMAGINED DIALOGUE · DEMO" : "AI-IMAGINED DIALOGUE",
    iconImg ? 164 : 72,
    134
  );

  // Cat Thumbnail Container
  const frameX = 72;
  const frameY = 236;
  const frameW = width - 144;
  const frameH = 620;

  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frameW, frameH, 28);
  ctx.fill();

  const thumb = params.catFrameUrl ? await loadImage(params.catFrameUrl) : null;
  if (thumb) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(frameX, frameY, frameW, frameH, 28);
    ctx.clip();

    const imgRatio = thumb.width / thumb.height;
    const boxRatio = frameW / frameH;
    let drawW = frameW;
    let drawH = frameH;
    let drawX = frameX;
    let drawY = frameY;

    if (imgRatio > boxRatio) {
      drawH = frameH;
      drawW = frameH * imgRatio;
      drawX = frameX - (drawW - frameW) / 2;
    } else {
      drawW = frameW;
      drawH = frameW / imgRatio;
      drawY = frameY - (drawH - frameH) / 2;
    }
    ctx.drawImage(thumb, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // Cat identifier pill below image
  const primaryCat = params.analysis.cats[0];
  const catLabel = primaryCat ? primaryCat.name.toUpperCase() : "CAT";
  ctx.fillStyle = "#FFF7ED";
  ctx.strokeStyle = "#FED7AA";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(72, 896, 260, 54, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#C2410C";
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(catLabel, 96, 932);

  if (primaryCat) {
    ctx.fillStyle = "#4B5563";
    ctx.font = "500 24px system-ui, -apple-system, sans-serif";
    const descLines = wrapCanvasText(ctx, primaryCat.visualDescription, 620);
    ctx.fillText(descLines[0] || "", 356, 932);
  }

  // Imagined Dialogue Card(s)
  let cursorY = 990;
  const turns = params.analysis.conversation.slice(0, 3);

  if (turns.length === 0) {
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(72, cursorY, width - 144, 240, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#111827";
    ctx.font = "600 34px system-ui, -apple-system, sans-serif";
    const summaryLines = wrapCanvasText(
      ctx,
      params.analysis.videoSummary,
      width - 220
    ).slice(0, 4);
    summaryLines.forEach((line, i) => {
      ctx.fillText(line, 112, cursorY + 76 + i * 46);
    });
  } else {
    for (const turn of turns) {
      ctx.font = "600 34px system-ui, -apple-system, sans-serif";
      const lines = wrapCanvasText(ctx, `"${turn.dialogue}"`, width - 224).slice(
        0,
        3
      );
      const boxHeight = 98 + lines.length * 46;

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#E5E7EB";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(72, cursorY, width - 144, boxHeight, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#0891B2";
      ctx.font = "700 22px monospace";
      ctx.fillText(
        `${formatTimecode(turn.startTime)}  ·  ${turn.speakerName}`,
        112,
        cursorY + 48
      );

      ctx.fillStyle = "#111827";
      ctx.font = "600 34px system-ui, -apple-system, sans-serif";
      lines.forEach((line, idx) => {
        ctx.fillText(line, 112, cursorY + 102 + idx * 46);
      });

      cursorY += boxHeight + 24;
    }
  }

  // Footer Disclaimer + Canonical URL
  ctx.fillStyle = "#E5E7EB";
  ctx.fillRect(72, 1688, width - 144, 2);

  ctx.fillStyle = "#6B7280";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    "AI-imagined dialogue for entertainment only — not an actual translation.",
    72,
    1744
  );

  ctx.fillStyle = "#111827";
  ctx.font = "700 30px monospace";
  ctx.fillText("https://whatthecat.cv", 72, 1806);

  ctx.fillStyle = "#EA580C";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.fillText("What would your cat say?", 72, 1848);

  return canvas.toDataURL("image/png");
}
