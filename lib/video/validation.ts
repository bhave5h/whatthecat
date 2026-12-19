export const ACCEPTED_VIDEO_MIME_TYPES = ["video/mp4"] as const;
export const ACCEPTED_VIDEO_EXTENSIONS = [".mp4"] as const;

export function getUploadLimits() {
  const maxUploadMb = Number(process.env.MAX_UPLOAD_MB ?? "50");
  const maxDurationSeconds = Number(
    process.env.MAX_VIDEO_DURATION_SECONDS ?? "60"
  );

  return {
    maxUploadMb: Number.isFinite(maxUploadMb) && maxUploadMb > 0 ? maxUploadMb : 50,
    maxUploadBytes:
      (Number.isFinite(maxUploadMb) && maxUploadMb > 0 ? maxUploadMb : 50) *
      1024 *
      1024,
    maxDurationSeconds:
      Number.isFinite(maxDurationSeconds) && maxDurationSeconds > 0
        ? maxDurationSeconds
        : 60,
    serverlessDirectBodyLimitBytes: 4 * 1024 * 1024, // Safe margin under Vercel's 4.5 MB body limit
  };
}

export function validateVideoFileMeta(input: {
  name: string;
  type: string;
  size: number;
  durationSeconds?: number | null;
}): { valid: true } | { valid: false; code: string; message: string } {
  const limits = getUploadLimits();
  const lowerName = input.name.toLowerCase();
  const hasValidExt = ACCEPTED_VIDEO_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const normalizedType = input.type.toLowerCase().split(";")[0].trim();
  const hasValidMime =
    normalizedType === "video/mp4" ||
    (normalizedType === "" && hasValidExt);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      code: "UNSUPPORTED_FORMAT",
      message:
        "Unsupported video format. WhatTheCat currently accepts MP4 (.mp4) files compatible with our audio-visual pipeline.",
    };
  }

  if (input.size <= 0) {
    return {
      valid: false,
      code: "EMPTY_FILE",
      message: "The selected video file appears to be empty.",
    };
  }

  if (input.size > limits.maxUploadBytes) {
    return {
      valid: false,
      code: "FILE_TOO_LARGE",
      message: `Video exceeds the ${limits.maxUploadMb} MB upload limit. Trim or compress your MP4 clip and try again.`,
    };
  }

  if (
    typeof input.durationSeconds === "number" &&
    Number.isFinite(input.durationSeconds)
  ) {
    if (input.durationSeconds <= 0.3) {
      return {
        valid: false,
        code: "VIDEO_TOO_SHORT",
        message: "The video is too short to observe cat expressions or sounds.",
      };
    }
    if (input.durationSeconds > limits.maxDurationSeconds) {
      return {
        valid: false,
        code: "DURATION_TOO_LONG",
        message: `Video duration (${Math.round(input.durationSeconds)}s) exceeds the ${limits.maxDurationSeconds}s limit.`,
      };
    }
  }

  return { valid: true };
}

/**
 * Checks ISO Base Media File Format header ('ftyp' box at bytes 4..7)
 * to ensure uploaded bytes are actually an MP4 container.
 */
export function hasMp4Signature(buffer: Buffer | Uint8Array): boolean {
  if (buffer.byteLength < 12) return false;
  const ftyp = String.fromCharCode(
    buffer[4],
    buffer[5],
    buffer[6],
    buffer[7]
  );
  return ftyp === "ftyp";
}
