import { ImageResponse } from "next/og";
import { LEVER_LABELS } from "@/components/report/LeverChart";
import { usd } from "@/lib/format";
import { loadReport } from "@/lib/load-report";
import { LEVERS } from "@/lib/schema";

export const alt = "CostScope report with the yearly LLM saving";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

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
        padding: 72,
        background: "#ffffff",
        color: "#111111",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", fontSize: 44 }}>
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none" style={{ marginRight: 18 }}>
          <circle cx="32" cy="32" r="23" stroke="#111111" strokeWidth="5" />
          <path d="M32 2v10M32 52v10M2 32h10M52 32h10" stroke="#111111" strokeWidth="5" />
          <path d="M20 20h7v24h-7zM28.5 27h7v17h-7zM37 34h7v10h-7z" fill="#0F7B5F" />
        </svg>
        Cost<span style={{ color: "#0F7B5F" }}>Scope</span>
      </div>
      {totals && top ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 150, lineHeight: 1, letterSpacing: -5, color: "#0F7B5F" }}>
            {usd(totals.savingAnnual)}
          </div>
          <div style={{ display: "flex", fontSize: 52, marginTop: 12 }}>a year in possible LLM savings</div>
          <div style={{ display: "flex", fontSize: 34, marginTop: 32, color: "#555555" }}>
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
