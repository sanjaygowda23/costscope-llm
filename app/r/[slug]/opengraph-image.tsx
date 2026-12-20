import { ImageResponse } from "next/og";
import { LEVER_LABELS } from "@/components/report/LeverChart";
import { usd } from "@/lib/format";
import { loadReport } from "@/lib/load-report";
import { LEVERS } from "@/lib/schema";

export const alt = "CostScope report with the yearly LLM saving";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Like the page: made on the first request, then cached, because a saved report never changes.
export const revalidate = false;
export function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const report = await loadReport((await params).slug);
  const totals = report?.result.totals;
  const top = report && [...LEVERS].sort((a, b) => report.result.byLever[b] - report.result.byLever[a])[0];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 72px",
        background: "#07231b",
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", fontSize: 44 }}>
        <svg width="64" height="64" viewBox="3 3 58 58" fill="none" style={{ marginRight: 18 }}>
          <circle cx="32" cy="32" r="22" stroke="#ffffff" strokeWidth="4" />
          <path d="M32 5v9M32 50v9M5 32h9M50 32h9" stroke="#ffffff" strokeWidth="4" />
          <path d="M20 24h6v18h-6zM29 30h6v12h-6zM38 36h6v6h-6z" fill="#ffffff" />
        </svg>
        CostScope
      </div>
      {totals && top ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 144, lineHeight: 1, letterSpacing: -5, color: "#7fe0bf" }}>
            {usd(totals.savingAnnual)}
          </div>
          <div style={{ display: "flex", fontSize: 52, marginTop: 12 }}>a year in possible LLM savings</div>
          <div style={{ display: "flex", marginTop: 30, height: 28, width: 1056, background: "#14493a" }}>
            <div
              style={{
                display: "flex",
                height: 28,
                width: Math.max(4, totals.baselineMonthly > 0 ? (1056 * totals.finalMonthly) / totals.baselineMonthly : 0),
                background: "#7fe0bf",
              }}
            />
          </div>
          <div style={{ display: "flex", fontSize: 34, marginTop: 20, color: "#c9ded6" }}>
            {`From ${usd(totals.baselineMonthly)} to ${usd(totals.finalMonthly)} a month. Biggest lever: ${LEVER_LABELS[top].replace(/^./, (c) => c.toLowerCase())}.`}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", fontSize: 84, letterSpacing: -2 }}>See what your LLM bill should be</div>
      )}
      <div style={{ display: "flex", fontSize: 34 }}>What would yours be?</div>
    </div>,
    size,
  );
}
