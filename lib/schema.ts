import { z } from "zod";

// Zod tests for eval at start-up, which our Content-Security-Policy blocks and reports.
z.config({ jitless: true });

export const TASK_TYPES = ["chat", "classification", "summarisation", "codegen", "rag", "agentic"] as const;
export const QUALITY_NEEDS = ["frontier", "good_enough", "cheapest"] as const;
export const LEVERS = ["downgrade", "routing", "caching", "batch", "commitment"] as const;
export const SPEND_BANDS = ["under_1k", "1k_10k", "10k_50k", "over_50k"] as const;
export const MAX_LINES = 10;
export const MAX_INTAKE_CHARS = 2000;

export type TaskType = (typeof TASK_TYPES)[number];
export type QualityNeed = (typeof QUALITY_NEEDS)[number];
export type LeverName = (typeof LEVERS)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification",
  summarisation: "Summarisation",
  codegen: "Code generation",
  rag: "RAG and Q&A",
  agentic: "Agentic",
};

export const QUALITY_LABELS: Record<QualityNeed, string> = {
  frontier: "Frontier: quality is critical",
  good_enough: "Good enough",
  cheapest: "Cheapest that works",
};

export const SPEND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_1k: "Under $1k",
  "1k_10k": "$1k to $10k",
  "10k_50k": "$10k to $50k",
  over_50k: "Over $50k",
};

const count = (max: number, what: string) =>
  z
    .number({ error: `Enter ${what}` })
    .int("Use a whole number")
    .min(1, "Must be at least 1")
    .max(max, `Must be ${max.toLocaleString("en-US")} or less`);

const share = z.number({ error: "Enter a percentage" }).min(0, "Must be 0 or more").max(1, "Must be 100% or less");

/** The fields an LLM is allowed to fill in. Form input, API bodies and LLM output all use these rules. */
const lineFields = {
  label: z.string().trim().max(60, "Keep it under 60 characters"),
  requestsPerMonth: count(1e9, "requests per month"),
  avgInputTokens: count(1e6, "average input tokens"),
  avgOutputTokens: count(1e6, "average output tokens"),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_NEEDS),
  cachedPrefixShare: share,
  batchableShare: share,
};

export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixShare",
  "batchableShare",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  modelId: z.string().min(1, "Choose a model").max(80),
  ...lineFields,
  inferred: z.partialRecord(z.enum(INFERABLE_FIELDS), z.boolean()).optional(),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadSchema = z.array(WorkloadLineSchema).min(1, "Add at least one workload").max(MAX_LINES);

/** What the intake LLM must return. `modelId` is loose here because the server maps it to the catalogue. */
export const IntakeOutputSchema = z.object({
  lines: z
    .array(
      z.object({
        modelId: z.string().min(1).max(80),
        ...lineFields,
        inferred: z.array(z.enum(INFERABLE_FIELDS)).max(INFERABLE_FIELDS.length),
      }),
    )
    .min(1)
    .max(MAX_LINES),
});
export type IntakeOutput = z.infer<typeof IntakeOutputSchema>;

export const IntakeRequestSchema = z.object({ text: z.string().trim().min(1).max(MAX_INTAKE_CHARS) });

const optionalText = z.string().trim().max(100, "Keep it under 100 characters").optional();
/** Hidden from people. Only bots fill it in. */
const honeypot = z.string().max(0).optional();
const email = z.email("Enter a valid email address").max(254);

export const LeadSchema = z.object({
  email,
  company: optionalText,
  role: optionalText,
  spendBand: z.enum(SPEND_BANDS).optional(),
  wantsCall: z.boolean().default(false),
  website: honeypot,
});

export const ReportRequestSchema = z.object({ lines: WorkloadSchema, lead: LeadSchema });
export const AlertRequestSchema = z.object({
  email,
  modelIds: z.array(z.string().max(80)).min(1).max(MAX_LINES),
  website: honeypot,
});

export type IntakeFailure =
  | "too_long"
  | "rate_limited"
  | "cap_reached"
  | "ai_off"
  | "timeout"
  | "invalid_output"
  | "provider_error";

export type IntakeResponse =
  | { ok: true; lines: WorkloadLine[]; notes: string[] }
  | { ok: false; reason: IntakeFailure };
