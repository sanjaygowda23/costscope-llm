import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Headline } from "@/components/report/Headline";
import { LeverChart } from "@/components/report/LeverChart";
import { LineBreakdown } from "@/components/report/LineBreakdown";
import { Method } from "@/components/report/Method";
import { usd } from "@/lib/format";
import { loadReport } from "@/lib/load-report";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = await loadReport((await params).slug);
  if (!report) return { title: "Report not found", robots: { index: false } };
  const { savingMonthly, baselineMonthly, finalMonthly } = report.result.totals;
  const title = `Saving ${usd(savingMonthly)}/month on LLM costs`;
  const description = `From ${usd(baselineMonthly)} to ${usd(finalMonthly)} a month. See how, then run your own audit. Free, no login.`;
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, siteName: "CostScope", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReport({ params }: Props) {
  const report = await loadReport((await params).slug);
  if (!report) notFound();
  const { lines, result } = report;
  const tasks = [...new Set(lines.map((l) => l.taskType))].join(",");
  // A plain link, because the form reads ?tasks= from the address bar, which a client-side
  // navigation updates only after the form has rendered.
  const auditLink = `/?tasks=${tasks}#workloads`;

  return (
    <div className="page grid gap-16 py-12 *:min-w-0 sm:gap-24 sm:py-16">
      <div>
        <Headline result={result} shared />
        <a href={auditLink} className="btn mt-8">
          Run your own audit
        </a>
      </div>
      <LeverChart result={result} />
      <LineBreakdown lines={lines} result={result} />
      <Method result={result} />
      <section className="bg-ink p-6 text-white sm:p-10">
        <h2 className="text-3xl">What would yours be?</h2>
        <p className="mt-3 max-w-xl">Enter your model, volume and token counts. You see the result before we ask for an email.</p>
        <a href={auditLink} className="btn mt-6">
          Run your own audit
        </a>
      </section>
    </div>
  );
}
