import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  ACCEPTED_VIDEO_MIME_TYPES,
  getUploadLimits,
} from "@/lib/video/validation";

export async function GET() {
  const limits = getUploadLimits();
  return NextResponse.json(
    {
      directBlobUploadEnabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim()),
      limits: {
        maxUploadMb: limits.maxUploadMb,
        maxUploadBytes: limits.maxUploadBytes,
        maxDurationSeconds: limits.maxDurationSeconds,
        serverlessDirectBodyLimitBytes: limits.serverlessDirectBodyLimitBytes,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return NextResponse.json(
      {
        error:
          "Private Blob storage is not configured (missing BLOB_READ_WRITE_TOKEN).",
        code: "BLOB_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`upload-token:${ip}`, {
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many upload attempts. Please wait a moment and try again.",
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const limits = getUploadLimits();

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.toLowerCase().endsWith(".mp4")) {
          throw new Error("Only .mp4 video uploads are allowed.");
        }

        return {
          allowedContentTypes: [...ACCEPTED_VIDEO_MIME_TYPES],
          maximumSizeInBytes: limits.maxUploadBytes,
          addRandomSuffix: true,
          ttlDays: 1,
          validUntil: Date.now() + 15 * 60 * 1000,
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to authorize temporary private upload.";
    return NextResponse.json(
      { error: message, code: "UPLOAD_TOKEN_ERROR" },
      { status: 400 }
    );
  }
}
