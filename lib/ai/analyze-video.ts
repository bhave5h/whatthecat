import { toFile } from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { getOpenAIClient, getOpenAIModel } from "@/lib/ai/client";
import { buildCatAnalysisPrompt } from "@/lib/ai/prompts/cat-analysis";
import {
  CatAnalysisResultSchema,
  type AnalysisTone,
  type CatAnalysisResult,
} from "@/lib/ai/schemas/cat-analysis";

export class VideoAnalysisError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(message: string, code = "ANALYSIS_FAILED", statusCode = 500) {
    super(message);
    this.name = "VideoAnalysisError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const POLL_INTERVAL_MS = 1500;
const MAX_POLL_DURATION_MS = 85_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function analyzeCatVideoBuffer(params: {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  tone: AnalysisTone;
  durationSeconds?: number | null;
}): Promise<{
  result: CatAnalysisResult;
  model: string;
  responseId: string;
}> {
  const client = getOpenAIClient();
  const model = getOpenAIModel();

  let uploadedFileId: string | null = null;

  try {
    const uploadable = await toFile(params.buffer, params.filename, {
      type: params.mimeType || "video/mp4",
    });

    const uploaded = await client.files.create({
      file: uploadable,
      purpose: "user_data",
    });

    uploadedFileId = uploaded.id;

    const prompt = buildCatAnalysisPrompt({
      tone: params.tone,
      durationSeconds: params.durationSeconds,
    });

    let response = await client.responses.parse({
      model,
      store: false,
      tools: [
        {
          type: "video_read",
          execution: "server",
        },
      ],
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_video_reference",
              execution: "server",
              file_id: uploadedFileId,
            },
            {
              type: "input_text",
              text: prompt,
            },
          ],
        },
      ],
      text: {
        format: zodTextFormat(CatAnalysisResultSchema, "cat_analysis"),
      },
    });

    const startedAt = Date.now();
    while (
      response.status === "queued" ||
      response.status === "in_progress"
    ) {
      if (Date.now() - startedAt > MAX_POLL_DURATION_MS) {
        throw new VideoAnalysisError(
          "Video analysis timed out before OpenAI finished inspecting the clip. Try a shorter clip under 30 seconds.",
          "ANALYSIS_TIMEOUT",
          504
        );
      }
      await sleep(POLL_INTERVAL_MS);
      const polled = await client.responses.retrieve(response.id);
      response = polled as typeof response;
    }

    if (response.status === "failed") {
      throw new VideoAnalysisError(
        response.error?.message ||
          "OpenAI could not complete analysis of this video.",
        "OPENAI_FAILED",
        502
      );
    }

    if (response.status === "cancelled") {
      throw new VideoAnalysisError(
        "The video analysis job was cancelled before completion.",
        "OPENAI_CANCELLED",
        502
      );
    }

    if (response.status === "incomplete") {
      const reason = response.incomplete_details?.reason ?? "incomplete";
      throw new VideoAnalysisError(
        `Video analysis stopped early (${reason}). Try a shorter or clearer MP4 clip.`,
        "ANALYSIS_INCOMPLETE",
        502
      );
    }

    if (response.output_parsed) {
      const validated = CatAnalysisResultSchema.parse(response.output_parsed);
      return {
        result: validated,
        model,
        responseId: response.id,
      };
    }

    // Fallback parse from output_text if retrieved after polling
    const rawText = response.output_text?.trim();
    if (!rawText) {
      throw new VideoAnalysisError(
        "OpenAI returned an empty analysis response for this video.",
        "EMPTY_ANALYSIS",
        502
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      throw new VideoAnalysisError(
        "OpenAI returned an unstructured response that could not be parsed.",
        "INVALID_ANALYSIS_FORMAT",
        502
      );
    }

    const validated = CatAnalysisResultSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new VideoAnalysisError(
        "The AI analysis output failed schema validation.",
        "SCHEMA_VALIDATION_FAILED",
        502
      );
    }

    return {
      result: validated.data,
      model,
      responseId: response.id,
    };
  } finally {
    if (uploadedFileId) {
      try {
        await client.files.delete(uploadedFileId);
      } catch {
        // Best-effort cleanup of temporary OpenAI user_data file
      }
    }
  }
}
