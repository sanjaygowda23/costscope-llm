import { findModel } from "@/lib/catalogue";
import { getStore } from "@/lib/db";
import { ipHash, readJson, withinRateLimit } from "@/lib/guard";
import { AlertRequestSchema } from "@/lib/schema";

const error = (status: number, message: string) => Response.json({ ok: false, message }, { status });

export async function POST(req: Request) {
  try {
    const store = getStore();
    if (!store) return error(503, "Alerts are not available right now.");

    const { body, tooLarge } = await readJson(req, 4_000);
    if (tooLarge) return error(413, "That request is too large.");
    const parsed = AlertRequestSchema.safeParse(body);
    if (!parsed.success) return error(400, "Please check your email address and try again.");
    const modelIds = [...new Set(parsed.data.modelIds)].filter(findModel);
    if (modelIds.length === 0) return error(400, "Choose a model we have a price for first.");
    if (!(await withinRateLimit(store, "alerts", ipHash(req.headers)))) {
      return error(429, "Too many requests. Please try again later.");
    }
    await store.saveAlert(parsed.data.email, modelIds);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("alerts:", e instanceof Error ? e.message : e);
    return error(500, "We could not save that. Please try again.");
  }
}
