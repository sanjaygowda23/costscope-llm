import "server-only";
import { Resend } from "resend";
import { modelName } from "./catalogue";
import { env } from "./env";
import { usd } from "./format";
import type { PublicReport } from "./report";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function reportEmail(report: PublicReport, url: string, wantsCall: boolean) {
  const { totals, lines } = report.result;
  const subject =
    totals.savingMonthly >= 1 ? `Your LLM cost report: save ${usd(totals.savingMonthly)}/month` : "Your LLM cost report";
  const rows = lines.flatMap((l, i) =>
    l.status === "ok"
      ? [
          {
            label: report.lines[i].label,
            text: `${usd(l.baselineMonthly)} to ${usd(l.finalMonthly)} a month with ${modelName(l.recommendedModelId)}`,
          },
        ]
      : [],
  );
  const intro = `You spend about ${usd(totals.baselineMonthly)} a month. With every lever applied, that falls to ${usd(totals.finalMonthly)}. The last step assumes Meterline's 20% committed-capacity discount.`;
  const call = wantsCall ? "You asked for a call. Someone from Meterline will reply to this address." : "";
  const caveat = "These are estimates from published prices. Test a cheaper model on your own requests before you switch.";

  return {
    subject,
    text: [intro, ...rows.map((r) => `${r.label}: ${r.text}`), `Open your report: ${url}`, call, caveat]
      .filter(Boolean)
      .join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#111111;max-width:560px">
<p style="font-size:24px;font-weight:600;margin:0 0 16px">${escapeHtml(usd(totals.savingAnnual))} a year in possible savings</p>
<p>${escapeHtml(intro)}</p>
<ul style="padding-left:20px">${rows.map((r) => `<li><strong>${escapeHtml(r.label)}</strong>: ${escapeHtml(r.text)}</li>`).join("")}</ul>
<p><a href="${escapeHtml(url)}" style="display:inline-block;background:#0F7B5F;color:#ffffff;padding:12px 20px;text-decoration:none">Open your report</a></p>
${call ? `<p>${escapeHtml(call)}</p>` : ""}
<p style="color:#555555;font-size:14px">${escapeHtml(caveat)}</p></div>`,
  };
}

/** Sends the report link. Returns false when email is off or fails; the lead is already stored. */
export async function sendReportEmail(to: string, report: PublicReport, url: string, wantsCall: boolean): Promise<boolean> {
  const key = env("RESEND_API_KEY");
  const from = env("EMAIL_FROM");
  if (!key || !from) {
    console.warn("email: RESEND_API_KEY or EMAIL_FROM is not set, so nothing was sent");
    return false;
  }
  try {
    const { error } = await new Resend(key).emails.send({ from, to, ...reportEmail(report, url, wantsCall) });
    if (error) console.error(`email: ${error.message}`);
    return !error;
  } catch (e) {
    console.error("email:", e instanceof Error ? e.message : e);
    return false;
  }
}
