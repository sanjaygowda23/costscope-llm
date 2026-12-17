import type { ReportResult } from "@/lib/engine/types";
import { pct, savingShare, usd } from "@/lib/format";
import { CountUp } from "../CountUp";

export function Headline({ result, shared = false }: { result: ReportResult; shared?: boolean }) {
  const { baselineMonthly, finalMonthly, savingMonthly, savingAnnual } = result.totals;
  const commitment = result.byLever.commitment;
  const figures = [
    ["Today", usd(baselineMonthly), "a month at list price"],
    ["Optimised", usd(finalMonthly), "a month with every lever"],
    ["Saving", pct(savingShare(savingMonthly, baselineMonthly)), `${usd(savingMonthly)} a month`],
  ];
  return (
    <section aria-live="polite">
      <h1 className="text-4xl sm:text-6xl">
        {result.band === "efficient" ? (
          `${shared ? "This" : "Your"} setup is already lean`
        ) : (
          <>
            <span className="text-accent">
              <CountUp value={savingAnnual} />
            </span>{" "}
            a year {shared ? "in possible savings" : "you could save"}
          </>
        )}
      </h1>
      <dl className="mt-8 grid border border-line sm:grid-cols-3">
        {figures.map(([label, value, note]) => (
          <div key={label} className="border-line p-4 not-last:border-b sm:p-6 sm:not-last:border-r sm:not-last:border-b-0">
            <dt className="text-muted">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-tight">{value}</dd>
            <dd className="text-muted">{note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-3xl">
        {usd(commitment)} of the monthly saving is Meterline&apos;s 20% committed-capacity discount. You can get the other{" "}
        {usd(savingMonthly - commitment)} on your own.
      </p>
    </section>
  );
}
