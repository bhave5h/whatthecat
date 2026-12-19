import OpenAI from "openai";

export class OpenAIConfigError extends Error {
  readonly code = "OPENAI_NOT_CONFIGURED";
  constructor(message: string) {
    super(message);
    this.name = "OpenAIConfigError";
  }
}

export function getOpenAIModel(): string {
  return process.env.OPENAI_VIDEO_MODEL?.trim() || "gpt-6.3-astra";
}

export function getOpenAIClient(): OpenAI {
  if (typeof window !== "undefined") {
    throw new Error("OpenAI client cannot be instantiated in browser code.");
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new OpenAIConfigError(
      "OPENAI_API_KEY is not configured on the server. Add your OpenAI API key to .env.local (or Vercel environment variables) to analyze uploaded videos, or explore the Demo experience without a key."
    );
  }

  return new OpenAI({
    apiKey,
    timeout: 120_000,
    maxRetries: 2,
  });
}
