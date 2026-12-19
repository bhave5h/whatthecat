import { z } from "zod";

export const ANALYSIS_TONES = [
  "funny",
  "dramatic",
  "sarcastic",
  "wholesome",
  "realistic",
] as const;

export type AnalysisTone = (typeof ANALYSIS_TONES)[number];

export const TONE_LABELS: Record<
  AnalysisTone,
  { label: string; description: string }
> = {
  funny: {
    label: "Funny",
    description: "Witty, sharp internet-culture cat humor",
  },
  dramatic: {
    label: "Dramatic",
    description: "High-stakes theatrical soap-opera energy",
  },
  sarcastic: {
    label: "Sarcastic",
    description: "Dry, unimpressed feline superiority",
  },
  wholesome: {
    label: "Wholesome",
    description: "Warm, affectionate, curious companionship",
  },
  realistic: {
    label: "Realistic interpretation",
    description:
      "Observation-grounded phrasing of possible feline intent without fictional banter",
  },
};

export const CatIdentitySchema = z.object({
  id: z.string().describe("Stable identifier such as cat-1 or cat-2"),
  name: z
    .string()
    .describe("Short display identifier such as GINGER, GREY, or CAT 1"),
  visualDescription: z
    .string()
    .describe("Concise observable coat, markings, and appearance"),
  accentRole: z
    .enum(["ginger", "grey", "neutral"])
    .describe("UI color accent category matching the cat's coat"),
  identityConfidence: z
    .enum(["clear", "uncertain"])
    .describe(
      "Whether this cat can be reliably distinguished across the whole video"
    ),
  identityNote: z
    .string()
    .nullable()
    .describe(
      "Caveat if identity across shots or off-screen moments is uncertain"
    ),
  referenceTimestamp: z
    .number()
    .min(0)
    .nullable()
    .describe("Timestamp in seconds where this cat is clearly visible"),
});

export const ObservationItemSchema = z.object({
  id: z.string(),
  timestamp: z.number().min(0).describe("Approximate timestamp in seconds"),
  endTimestamp: z
    .number()
    .min(0)
    .nullable()
    .describe("Optional end timestamp in seconds if sustained"),
  catId: z
    .string()
    .nullable()
    .describe("Associated cat ID, or null if attribution is uncertain"),
  type: z.enum([
    "vocalization",
    "mouth_movement",
    "ear_posture",
    "tail_body",
    "interaction",
  ]),
  description: z
    .string()
    .describe("Direct factual observation of sound or body movement"),
  evidence: z
    .enum(["Audio", "Visual", "Audio + Visual"])
    .describe("Modality supporting this observation"),
  possibleInterpretation: z
    .string()
    .nullable()
    .describe(
      "Tentative, non-factual interpretation phrased with 'may' or 'could'"
    ),
});

export const MouthRegionBoxSchema = z.object({
  x: z.number().min(0).max(1).describe("Normalized left 0..1"),
  y: z.number().min(0).max(1).describe("Normalized top 0..1"),
  width: z.number().min(0).max(1).describe("Normalized width 0..1"),
  height: z.number().min(0).max(1).describe("Normalized height 0..1"),
});

export const MouthActivityEventSchema = z.object({
  id: z.string(),
  catId: z.string().nullable(),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  intensity: z.enum(["subtle", "moderate", "pronounced"]),
  observation: z
    .string()
    .describe("Observed mouth/jaw movement (e.g. 'Mouth opens during meow')"),
  audibleSound: z
    .string()
    .nullable()
    .describe("Audible sound paired with movement, if any"),
  mouthRegion: MouthRegionBoxSchema.nullable().describe(
    "Approximate normalized bounding box around the cat's mouth ONLY when clearly visible; otherwise null"
  ),
});

export const VocalizationCueSchema = z.object({
  id: z.string(),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  catId: z.string().nullable(),
  soundType: z.string().describe("e.g., short meow, trill, chirp, purr, hiss"),
  confidence: z.enum(["high", "moderate", "uncertain"]),
});

export const ConversationTurnSchema = z.object({
  id: z.string(),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  speakerId: z.string().describe("Matches a cat id or 'cat-unknown'"),
  speakerName: z.string().describe("Display speaker label, e.g. GINGER"),
  dialogue: z.string().describe("The AI-imagined line or realistic note"),
  associatedObservation: z
    .string()
    .describe("Short observable cue tied to this line"),
  tone: z.enum(ANALYSIS_TONES),
  isImagined: z.literal(true),
});

export const CatAnalysisResultSchema = z.object({
  videoSummary: z.string(),
  hasAudibleVocalizations: z.boolean(),
  hasIdentifiableCats: z.boolean(),
  audioSummary: z.string(),
  cats: z.array(CatIdentitySchema),
  observations: z.array(ObservationItemSchema),
  possibleInterpretations: z.array(z.string()),
  mouthActivity: z.array(MouthActivityEventSchema),
  mouthTrackingNote: z.string(),
  vocalizationCues: z.array(VocalizationCueSchema),
  conversation: z.array(ConversationTurnSchema),
  limitations: z.array(z.string()).min(1),
  overallConfidence: z.enum(["high", "moderate", "low"]),
});

export type CatIdentity = z.infer<typeof CatIdentitySchema>;
export type ObservationItem = z.infer<typeof ObservationItemSchema>;
export type MouthActivityEvent = z.infer<typeof MouthActivityEventSchema>;
export type VocalizationCue = z.infer<typeof VocalizationCueSchema>;
export type ConversationTurn = z.infer<typeof ConversationTurnSchema>;
export type CatAnalysisResult = z.infer<typeof CatAnalysisResultSchema>;
