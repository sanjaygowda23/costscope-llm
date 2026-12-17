import { getStore } from "@/lib/db";
import { dailyCap, ipHash, readJson, withinRateLimit } from "@/lib/guard";
import { runIntake } from "@/lib/intake";
import { aiConfigured, getProviders } from "@/lib/llm";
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

    const result = await runIntake(parsed.data.text, store, getProviders(), dailyCap());
    return Response.json(result, { status: result.ok ? 200 : STATUS[result.reason] });
  } catch (e) {
    console.error("intake:", e instanceof Error ? e.message : e);
    return fail("provider_error");
  }
}
