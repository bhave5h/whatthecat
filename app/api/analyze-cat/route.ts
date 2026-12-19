import { del, get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  analyzeCatVideoBuffer,
  VideoAnalysisError,
} from "@/lib/ai/analyze-video";
import { OpenAIConfigError } from "@/lib/ai/client";
import { ANALYSIS_TONES, type AnalysisTone } from "@/lib/ai/schemas/cat-analysis";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  getUploadLimits,
  hasMp4Signature,
  validateVideoFileMeta,
} from "@/lib/video/validation";

export const maxDuration = 60;

const BlobAnalyzePayloadSchema = z.object({
  blobPathname: z.string().min(1).max(512),
  filename: z.string().min(1).max(255),
  mimeType: z.string().default("video/mp4"),
  fileSize: z.number().positive(),
  durationSeconds: z.number().positive().nullable().optional(),
  tone: z.enum(ANALYSIS_TONES).default("funny"),
  disclaimerAccepted: z.literal(true),
});

async function streamToBuffer(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number
): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new VideoAnalysisError(
        "Uploaded video exceeds the maximum allowed byte limit.",
        "FILE_TOO_LARGE",
        413
      );
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks.map((c) => Buffer.from(c)));
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`analyze-cat:${ip}`, {
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        error:
          "Analysis rate limit reached. Please wait a couple of minutes before uploading another clip.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  const limits = getUploadLimits();
  let blobPathnameToDelete: string | null = null;

  try {
    const contentType = request.headers.get("content-type") || "";

    let videoBuffer: Buffer;
    let filename = "cat-video.mp4";
    let mimeType = "video/mp4";
    let durationSeconds: number | null = null;
    let tone: AnalysisTone = "funny";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("video");
      const rawTone = String(formData.get("tone") ?? "funny");
      const rawDuration = formData.get("durationSeconds");
      const disclaimerAccepted = formData.get("disclaimerAccepted") === "true";

      if (!disclaimerAccepted) {
        return NextResponse.json(
          {
            ok: false,
            code: "DISCLAIMER_REQUIRED",
            error:
              "You must accept the entertainment disclaimer before analyzing a video.",
          },
          { status: 400 }
        );
      }

      if (!(file instanceof File)) {
        return NextResponse.json(
          {
            ok: false,
            code: "MISSING_VIDEO",
            error: "No MP4 video file was included in the request.",
          },
          { status: 400 }
        );
      }

      const parsedTone = z.enum(ANALYSIS_TONES).safeParse(rawTone);
      if (!parsedTone.success) {
        return NextResponse.json(
          {
            ok: false,
            code: "INVALID_TONE",
            error: "Invalid dialogue tone selected.",
          },
          { status: 400 }
        );
      }
      tone = parsedTone.data;

      const parsedDuration =
        rawDuration !== null && rawDuration !== ""
          ? Number(rawDuration)
          : null;
      durationSeconds =
        parsedDuration !== null && Number.isFinite(parsedDuration)
          ? parsedDuration
          : null;

      const metaCheck = validateVideoFileMeta({
        name: file.name,
        type: file.type,
        size: file.size,
        durationSeconds,
      });

      if (!metaCheck.valid) {
        return NextResponse.json(
          {
            ok: false,
            code: metaCheck.code,
            error: metaCheck.message,
          },
          { status: metaCheck.code === "FILE_TOO_LARGE" ? 413 : 400 }
        );
      }

      filename = file.name || "cat-video.mp4";
      mimeType = file.type || "video/mp4";
      const arrayBuf = await file.arrayBuffer();
      videoBuffer = Buffer.from(arrayBuf);
    } else if (contentType.includes("application/json")) {
      const rawBody = await request.json();
      const parsedBody = BlobAnalyzePayloadSchema.safeParse(rawBody);

      if (!parsedBody.success) {
        return NextResponse.json(
          {
            ok: false,
            code: "INVALID_REQUEST",
            error:
              "Invalid analysis payload. Ensure disclaimer is accepted and video metadata is valid.",
          },
          { status: 400 }
        );
      }

      const payload = parsedBody.data;
      if (
        payload.blobPathname.includes("..") ||
        !payload.blobPathname.toLowerCase().endsWith(".mp4")
      ) {
        return NextResponse.json(
          {
            ok: false,
            code: "INVALID_BLOB_PATH",
            error: "Invalid temporary video path.",
          },
          { status: 400 }
        );
      }
      blobPathnameToDelete = payload.blobPathname;
      tone = payload.tone;
      durationSeconds = payload.durationSeconds ?? null;
      filename = payload.filename;
      mimeType = payload.mimeType;

      const metaCheck = validateVideoFileMeta({
        name: payload.filename,
        type: payload.mimeType,
        size: payload.fileSize,
        durationSeconds,
      });

      if (!metaCheck.valid) {
        return NextResponse.json(
          {
            ok: false,
            code: metaCheck.code,
            error: metaCheck.message,
          },
          { status: metaCheck.code === "FILE_TOO_LARGE" ? 413 : 400 }
        );
      }

      const privateBlob = await get(payload.blobPathname, {
        access: "private",
        useCache: false,
      });

      if (!privateBlob || privateBlob.statusCode !== 200 || !privateBlob.stream) {
        return NextResponse.json(
          {
            ok: false,
            code: "UPLOAD_NOT_FOUND",
            error:
              "The uploaded video could not be retrieved from temporary private storage. Please upload again.",
          },
          { status: 404 }
        );
      }

      videoBuffer = await streamToBuffer(
        privateBlob.stream,
        limits.maxUploadBytes
      );
    } else {
      return NextResponse.json(
        {
          ok: false,
          code: "UNSUPPORTED_CONTENT_TYPE",
          error: "Expected multipart/form-data or application/json request.",
        },
        { status: 415 }
      );
    }

    if (!hasMp4Signature(videoBuffer)) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_MP4_CONTAINER",
          error:
            "The uploaded file does not appear to be a valid MP4 video container.",
        },
        { status: 400 }
      );
    }

    const analysis = await analyzeCatVideoBuffer({
      buffer: videoBuffer,
      filename,
      mimeType,
      tone,
      durationSeconds,
    });

    return NextResponse.json(
      {
        ok: true,
        result: analysis.result,
        meta: {
          model: analysis.model,
          tone,
          durationSeconds,
          analyzedAt: new Date().toISOString(),
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    if (error instanceof OpenAIConfigError) {
      return NextResponse.json(
        {
          ok: false,
          code: error.code,
          error: error.message,
        },
        { status: 503 }
      );
    }

    if (error instanceof VideoAnalysisError) {
      return NextResponse.json(
        {
          ok: false,
          code: error.code,
          error: error.message,
        },
        { status: error.statusCode }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred during cat video analysis.";

    return NextResponse.json(
      {
        ok: false,
        code: "INTERNAL_ANALYSIS_ERROR",
        error: message,
      },
      { status: 500 }
    );
  } finally {
    if (blobPathnameToDelete && process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
      try {
        await del(blobPathnameToDelete);
      } catch {
        // Best-effort cleanup of temporary private upload
      }
    }
  }
}
