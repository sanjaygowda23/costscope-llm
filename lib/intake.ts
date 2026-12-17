import { catalogue } from "./catalogue";
import { utcDay } from "./guard";
import { MAX_OUTPUT_TOKENS, ProviderError, type Provider } from "./llm";
import { OUTPUT_JSON_SCHEMA, SYSTEM_PROMPT } from "./prompt";
import { IntakeOutputSchema, type InferableField, type IntakeResponse, type WorkloadLine } from "./schema";
import type { Store } from "./store";

export const TIMEOUT_MS = 10_000;
/** Used when a model name matches nothing. The user is told to check it. */
const FALLBACK_MODEL = "openai/gpt-6.1-terra";

const PROMPT_BYTES = Buffer.byteLength(SYSTEM_PROMPT) + Buffer.byteLength(JSON.stringify(OUTPUT_JSON_SCHEMA));

/** The most one call can cost. A token is at least one byte, so the byte count is a safe upper limit. */
export const worstCaseCost = (p: Pick<Provider, "inputPerM" | "outputPerM">, text: string) =>
  ((PROMPT_BYTES + Buffer.byteLength(text)) * p.inputPerM + MAX_OUTPUT_TOKENS * p.outputPerM) / 1e6;

const simplify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const modelKeys = catalogue.models.flatMap((m) =>
  [m.name, m.id.split("/")[1]].map((key) => ({ id: m.id, key: simplify(key) })),
);

/** Maps whatever the model wrote to a catalogue id. Anything but "exact" means we had to guess. */
export function resolveModel(name: string): { id: string; match: "exact" | "close" | "none" } {
  if (catalogue.models.some((m) => m.id === name)) return { id: name, match: "exact" };
  const wanted = simplify(name);
  const same = modelKeys.find((k) => k.key === wanted);
  if (same) return { id: same.id, match: "exact" };
  if (wanted.length >= 4) {
    const gap = (key: string) => Math.abs(key.length - wanted.length);
    const close = modelKeys
      .filter(({ key }) => key.includes(wanted) || wanted.includes(key))
      .sort((a, b) => gap(a.key) - gap(b.key))[0];
    if (close) return { id: close.id, match: "close" };
  }
  return { id: FALLBACK_MODEL, match: "none" };
}

/** Checks the model's text against the schema and turns it into form lines, or returns null. */
export function parseIntake(text: string): { lines: WorkloadLine[]; notes: string[] } | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = IntakeOutputSchema.safeParse(raw);
  if (!parsed.success) return null;

  const notes: string[] = [];
  const lines = parsed.data.lines.map((l, i): WorkloadLine => {
    const { id: modelId, match } = resolveModel(l.modelId);
    const inferred: Partial<Record<InferableField, boolean>> = Object.fromEntries(l.inferred.map((f) => [f, true]));
    if (match !== "exact") inferred.modelId = true;
    if (match === "none") notes.push(`We could not match the model in workload ${i + 1}. Please choose it from the list.`);
    return { ...l, id: `ai-${i + 1}`, modelId, inferred };
  });
  return { lines, notes };
}

/**
 * Turns a description into form lines. Budget is reserved before each call and corrected after it.
 * A call that fails keeps its full reservation, because we cannot know what it cost.
 */
export async function runIntake(
  text: string,
  store: Store,
  providers: Provider[],
  capUsd: number,
  timeoutMs = TIMEOUT_MS,
): Promise<IntakeResponse> {
  let failure: "timeout" | "provider_error" = "provider_error";

  for (const provider of providers.slice(0, 2)) {
    const day = utcDay();
    const reserved = worstCaseCost(provider, text);
    if (!(await store.reserveSpend(day, reserved, capUsd))) return { ok: false, reason: "cap_reached" };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const reply = await provider.call(text, controller.signal);
      if (reply.usage) {
        const { inputTokens, outputTokens } = reply.usage;
        const actual = (inputTokens * provider.inputPerM + outputTokens * provider.outputPerM) / 1e6;
        await store.settleSpend(day, actual - reserved);
      }
      const parsed = parseIntake(reply.text);
      return parsed ? { ok: true, ...parsed } : { ok: false, reason: "invalid_output" };
    } catch (e) {
      if (!(e instanceof ProviderError)) throw e;
      console.error(`intake: ${provider.name} ${e.message}`);
      failure = e.kind;
      if (!e.retryable) break;
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, reason: failure };
}
