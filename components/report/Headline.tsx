import type { ReportResult } from "@/lib/engine/types";
import { pct, savingShare, usd } from "@/lib/format";
import { CountUp } from "../CountUp";
import { Arrow } from "../Icons";

/** Keeps long amounts on one line on a phone. */
const bigSize = (text: string) =>
  text.length <= 7 ? "text-7xl sm:text-9xl lg:text-[12rem]" : text.length <= 9 ? "text-6xl sm:text-8xl lg:text-9xl" : "text-4xl sm:text-7xl";

export function Headline({ result, shared = false }: { result: ReportResult; shared?: boolean }) {
  const { baselineMonthly, finalMonthly, savingMonthly, savingAnnual } = result.totals;
  const commitment = result.byLever.commitment;
  const lean = result.band === "efficient";
  return (
    <section aria-live="polite">
      <p className="flex flex-wrap items-center gap-x-3 text-2xl font-medium tracking-tight sm:text-4xl">
        <span>{usd(baselineMonthly)}</span>
        <Arrow />
        <span>{usd(finalMonthly)}</span>
        <span className="text-lg font-normal tracking-normal sm:text-2xl">a month</span>
      </p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-12 gap-y-6 sm:mt-6">
        {lean ? (
          <h1 className="text-5xl sm:text-7xl">{shared ? "This" : "Your"} setup is already lean</h1>
        ) : (
          <h1>
            <span className={`block leading-none tracking-[-0.06em] text-mint ${bigSize(usd(savingAnnual))}`}>
              <CountUp value={savingAnnual} />
            </span>{" "}
            <span className="mt-3 block text-2xl sm:text-3xl">
              a year {shared ? "in possible savings" : "you could save"}
            </span>
          </h1>
        )}
        {!lean && (
          <p className="rounded-2xl bg-night-soft px-6 py-5">
            <span className="block text-4xl leading-none font-semibold tracking-tight sm:text-5xl">
              {pct(savingShare(savingMonthly, baselineMonthly))} less
            </span>
            <span className="mt-2 block">{usd(savingMonthly)} off every month</span>
          </p>
        )}
      </div>
      {!lean && (
        <p className="mt-8 max-w-2xl">
          {usd(commitment)} of the monthly saving is Meterline&apos;s 20% committed-capacity discount. You can get the
          other {usd(savingMonthly - commitment)} on your own.
        </p>
      )}
    </section>
  );
}
