import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { utcDay } from "./guard";
import { runIntake, worstCaseCost } from "./intake";
import { getProviders, ProviderError, type Provider } from "./llm";
import { MemoryStore } from "./store";

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const good = JSON.stringify({
  lines: [
    {
      label: "Bot",
      modelId: "openai/gpt-4o",
      requestsPerMonth: 1000,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      taskType: "chat",
      quality: "good_enough",
      cachedPrefixShare: 0,
      batchableShare: 0,
      inferred: [],
    },
  ],
});
const usage = { inputTokens: 1000, outputTokens: 100 };
const provider = (call: Provider["call"]): Provider => ({ name: "fake", inputPerM: 1, outputPerM: 1, call: vi.fn(call) });
const replies = (text: string) => provider(async () => ({ text, usage }));
const fails = (kind: "timeout" | "provider_error", retryable: boolean) =>
  provider(async () => {
    throw new ProviderError(kind, retryable, "test");
  });
const hangs = () =>
  provider(
    (_t, signal) =>
      new Promise((_, reject) => signal.addEventListener("abort", () => reject(new ProviderError("timeout", true, "test")))),
  );

test("garbage output returns invalid_output and is not retried", async () => {
  const backup = replies(good);
  expect(await runIntake("x", new MemoryStore(), [replies("no idea")], 4)).toEqual({ ok: false, reason: "invalid_output" });
  await runIntake("x", new MemoryStore(), [replies("no idea"), backup], 4);
  expect(backup.call).not.toHaveBeenCalled();
});

test("a provider that hangs is cut off and reported as a timeout", async () => {
  expect(await runIntake("x", new MemoryStore(), [hangs()], 4, 20)).toEqual({ ok: false, reason: "timeout" });
});

test("the backup provider is used once after a timeout or outage, but not after a bad request", async () => {
  expect(await runIntake("x", new MemoryStore(), [hangs(), replies(good)], 4, 20)).toMatchObject({ ok: true });
  const backup = replies(good);
  const bad = await runIntake("x", new MemoryStore(), [fails("provider_error", false), backup], 4);
  expect(bad).toEqual({ ok: false, reason: "provider_error" });
  expect(backup.call).not.toHaveBeenCalled();
});

test("the spend reservation is corrected to the real cost after a call", async () => {
  const store = new MemoryStore();
  await runIntake("x", store, [replies(good)], 4);
  expect(store.spend.get(utcDay())).toBeCloseTo(1100 / 1e6, 12);
});

test("no call is made once the cap is reached", async () => {
  const p = replies(good);
  const cap = worstCaseCost(p, "x") * 0.99;
  expect(await runIntake("x", new MemoryStore(), [p], cap)).toEqual({ ok: false, reason: "cap_reached" });
  expect(p.call).not.toHaveBeenCalled();
});

test("Gemini and Groq replies are read from their documented shapes", async () => {
  vi.stubEnv("GEMINI_API_KEY", "g");
  vi.stubEnv("GROQ_API_KEY", "q");
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: "A" }] }],
        usage: { total_input_tokens: 5, total_output_tokens: 2, total_thought_tokens: 3 },
      }),
    )
    .mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content: "B" } }], usage: { prompt_tokens: 7, completion_tokens: 4 } }),
    )
    .mockResolvedValueOnce(new Response("", { status: 400 }));
  vi.stubGlobal("fetch", fetchMock);
  const [gemini, groq] = getProviders();
  const signal = new AbortController().signal;
  expect(await gemini.call("x", signal)).toEqual({ text: "A", usage: { inputTokens: 5, outputTokens: 5 } });
  expect(await groq.call("x", signal)).toEqual({ text: "B", usage: { inputTokens: 7, outputTokens: 4 } });
  await expect(gemini.call("x", signal)).rejects.toMatchObject({ retryable: false });
});
