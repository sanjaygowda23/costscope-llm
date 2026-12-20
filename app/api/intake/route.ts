import { getStore } from "@/lib/db";
import { dailyCap, ipHash, readJson, withinRateLimit } from "@/lib/guard";
import { runIntake } from "@/lib/intake";
import { aiConfigured, getProviders, type Provider } from "@/lib/llm";
import { IntakeRequestSchema, MAX_INTAKE_CHARS, type IntakeFailure, type IntakeResponse } from "@/lib/schema";

export const maxDuration = 30;

const STATUS: Record<IntakeFailure, number> = {
  too_long: 413,
  rate_limited: 429,
  cap_reached: 503,
  ai_off: 503,
  timeout: 504,
  invalid_output: 422,
  provider_error: 502,
};

const fail = (reason: IntakeFailure) =>
  Response.json({ ok: false, reason } satisfies IntakeResponse, { status: STATUS[reason] });

export async function POST(req: Request) {
  const started = performance.now();
  let aiMs = 0;
  // Measures time spent waiting for the AI provider, for the Server-Timing header.
  const timed = (p: Provider): Provider => ({
    ...p,
    call: async (text, signal) => {
      const s = performance.now();
      try {
        return await p.call(text, signal);
      } finally {
        aiMs += performance.now() - s;
      }
    },
  });
  try {
    // No database means no spend counter, so the AI stays off instead of running uncapped.
    const store = getStore();
    if (!aiConfigured() || !store) return fail("ai_off");

    // JSON can need up to 6 bytes for one character.
    const { body, tooLarge } = await readJson(req, MAX_INTAKE_CHARS * 6 + 200);
    if (tooLarge) return fail("too_long");
    const parsed = IntakeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues.some((i) => i.code === "too_big") ? "too_long" : "invalid_output");
    }
    if (!(await withinRateLimit(store, "intake", ipHash(req.headers)))) return fail("rate_limited");
    const limitMs = performance.now() - started;

    const result = await runIntake(parsed.data.text, store, getProviders().map(timed), dailyCap());
    const ms = (n: number) => n.toFixed(0);
    const total = performance.now() - started;
    // Server-Timing shows where the time went in the browser's network panel. It holds no data.
    const timing = `limits;dur=${ms(limitMs)}, ai;dur=${ms(aiMs)}, budget;dur=${ms(total - limitMs - aiMs)}, total;dur=${ms(total)}`;
    return Response.json(result, { status: result.ok ? 200 : STATUS[result.reason], headers: { "Server-Timing": timing } });
  } catch (e) {
    console.error("intake:", e instanceof Error ? e.message : e);
    return fail("provider_error");
  }
}
