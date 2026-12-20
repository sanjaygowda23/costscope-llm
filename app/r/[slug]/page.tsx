import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HeroArt } from "@/components/HeroArt";
import { Headline } from "@/components/report/Headline";
import { LeverChart } from "@/components/report/LeverChart";
import { LineBreakdown } from "@/components/report/LineBreakdown";
import { Method } from "@/components/report/Method";
import { usd } from "@/lib/format";
import { loadReport } from "@/lib/load-report";

// A saved report never changes, so each page is rendered on its first visit and then served
// from the cache. An empty list means no report is built ahead of time.
export const revalidate = false;
export function generateStaticParams() {
  return [];
}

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
    <>
      <div className="on-night relative overflow-hidden">
        <HeroArt quiet />
        <div className="page relative pt-10 pb-40 sm:pt-16 sm:pb-52">
          <Headline result={result} shared />
          <a href={auditLink} className="btn-light mt-8">
            Run your own audit
          </a>
        </div>
      </div>
      <div className="page relative -mt-24 grid gap-16 *:min-w-0 sm:-mt-32 sm:gap-28">
        <LeverChart result={result} />
        <LineBreakdown lines={lines} result={result} />
        <Method result={result} />
        <section className="rounded-3xl bg-mint p-6 sm:p-16">
          <h2 className="text-4xl sm:text-5xl">What would yours be?</h2>
          <p className="mt-3 max-w-xl">
            Enter your model, volume and token counts. You see the result before we ask for an email.
          </p>
          <a href={auditLink} className="btn mt-6">
            Run your own audit
          </a>
        </section>
      </div>
    </>
  );
}
