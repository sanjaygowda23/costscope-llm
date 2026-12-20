import "server-only";
import { env } from "./env";
import { findModel } from "./catalogue";
import { OUTPUT_JSON_SCHEMA, SYSTEM_PROMPT } from "./prompt";

export const MAX_OUTPUT_TOKENS = 1500;

export type LlmUsage = { inputTokens: number; outputTokens: number };
export type LlmReply = { text: string; usage: LlmUsage | null };

export class ProviderError extends Error {
  constructor(
    public kind: "timeout" | "provider_error",
    public retryable: boolean,
    message: string,
  ) {
    super(message);
  }
}

export type Provider = {
  name: string;
  /** Paid-tier prices, used for the spend cap even on a free key. */
  inputPerM: number;
  outputPerM: number;
  call(text: string, signal: AbortSignal): Promise<LlmReply>;
};

async function post(url: string, headers: Record<string, string>, body: unknown, signal: AbortSignal): Promise<unknown> {
  let status: number;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal,
    });
    if (res.ok) return await res.json();
    status = res.status;
  } catch (e) {
    if (signal.aborted) throw new ProviderError("timeout", true, "timed out");
    throw new ProviderError("provider_error", true, e instanceof Error ? e.message : "network error");
  }
  // Retry when the provider is down or our quota there is used up, not when our request is wrong.
  throw new ProviderError("provider_error", status >= 500 || status === 429, `HTTP ${status}`);
}

const GEMINI_MODEL = "google/gemini-3.5-flash-lite";

type GeminiReply = {
  steps?: { type: string; content?: { type: string; text?: string }[] }[];
  usage?: { total_input_tokens?: number; total_output_tokens?: number; total_thought_tokens?: number };
};

// API shape: https://ai.google.dev/api/interactions-api
function gemini(key: string): Provider {
  const price = findModel(GEMINI_MODEL)!;
  return {
    name: "gemini",
    inputPerM: price.inputPerM,
    outputPerM: price.outputPerM,
    async call(text, signal) {
      const data = (await post(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        { "x-goog-api-key": key, "Api-Revision": "2026-05-20" },
        {
          model: GEMINI_MODEL.split("/")[1],
          system_instruction: SYSTEM_PROMPT,
          input: text,
          store: false,
          response_format: { type: "text", mime_type: "application/json", schema: OUTPUT_JSON_SCHEMA },
          generation_config: { temperature: 0, thinking_level: "minimal", max_output_tokens: MAX_OUTPUT_TOKENS },
        },
        signal,
      )) as GeminiReply;
      const out = (data.steps ?? [])
        .filter((s) => s.type === "model_output")
        .flatMap((s) => s.content ?? [])
        .map((c) => c.text ?? "")
        .join("");
      const u = data.usage;
      return {
        text: out,
        usage:
          u?.total_input_tokens === undefined
            ? null
            : { inputTokens: u.total_input_tokens, outputTokens: (u.total_output_tokens ?? 0) + (u.total_thought_tokens ?? 0) },
      };
    },
  };
}

type GroqReply = {
  choices?: { message?: { content?: string } }[];
  usage?: { prompt_tokens: number; completion_tokens: number };
};

// Prices: https://console.groq.com/docs/models, checked 2026-12-17.
function groq(key: string): Provider {
  return {
    name: "groq",
    inputPerM: 0.17,
    outputPerM: 0.36,
    async call(text, signal) {
      const data = (await post(
        "https://api.groq.com/openai/v1/chat/completions",
        { authorization: `Bearer ${key}` },
        {
          model: "openai/gpt-oss-20b",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: text },
          ],
          temperature: 0,
          reasoning_effort: "low",
          max_completion_tokens: MAX_OUTPUT_TOKENS,
          response_format: { type: "json_schema", json_schema: { name: "workloads", strict: true, schema: OUTPUT_JSON_SCHEMA } },
        },
        signal,
      )) as GroqReply;
      return {
        text: data.choices?.[0]?.message?.content ?? "",
        usage: data.usage ? { inputTokens: data.usage.prompt_tokens, outputTokens: data.usage.completion_tokens } : null,
      };
    },
  };
}

/** Configured providers in the order they are tried. */
export function getProviders(): Provider[] {
  const list: Provider[] = [];
  const geminiKey = env("GEMINI_API_KEY");
  const groqKey = env("GROQ_API_KEY");
  if (geminiKey) list.push(gemini(geminiKey));
  if (groqKey) list.push(groq(groqKey));
  return list;
}

/** AI is on only when it is switched on and at least one key exists. */
export const aiConfigured = () => env("AI_ENABLED") === "true" && getProviders().length > 0;
