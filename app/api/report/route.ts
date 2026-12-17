import { randomBytes } from "node:crypto";
import { catalogue } from "@/lib/catalogue";
import { getStore } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { runEngine } from "@/lib/engine/pipeline";
import { ipHash, readJson, withinEmailLimit, withinRateLimit } from "@/lib/guard";
import { toPublicReport } from "@/lib/report";
import { ReportRequestSchema } from "@/lib/schema";
import { siteUrl } from "@/lib/site";

export const maxDuration = 30;

const error = (status: number, message: string) => Response.json({ ok: false, message }, { status });

export async function POST(req: Request) {
  try {
    const store = getStore();
    if (!store) return error(503, "Saving is not available right now. Your results are still on this page.");

    const { body, tooLarge } = await readJson(req, 20_000);
    if (tooLarge) return error(413, "That report is too large to save.");
    const parsed = ReportRequestSchema.safeParse(body);
    if (!parsed.success) return error(400, "Please check your email address and try again.");
    const { lines, lead } = parsed.data;

    const who = ipHash(req.headers);
    if (!(await withinRateLimit(store, "report", who)) || !(await withinEmailLimit(store, lead.email))) {
      return error(429, "Too many reports saved in a short time. Please try again later.");
    }

    // The browser's numbers are never trusted: the engine runs again here.
    const result = runEngine(lines, catalogue);
    if (!result.lines.some((l) => l.status === "ok")) return error(400, "Choose a model we have a price for first.");

    const report = toPublicReport(lines, result);
    const slug = randomBytes(9).toString("base64url"); // 12 characters, 72 random bits
    await store.saveReport(slug, report, {
      email: lead.email,
      company: lead.company || null,
      role: lead.role || null,
      spendBand: lead.spendBand ?? null,
      wantsCall: lead.wantsCall,
      ipHash: who,
    });

    const emailed = await sendReportEmail(lead.email, report, `${siteUrl()}/r/${slug}`, lead.wantsCall);
    return Response.json({ ok: true, slug, emailed });
  } catch (e) {
    console.error("report:", e instanceof Error ? e.message : e);
    return error(500, "We could not save your report. Please try again.");
  }
}
