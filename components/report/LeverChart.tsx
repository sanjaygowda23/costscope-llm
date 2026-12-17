import type { ReactNode } from "react";
import type { ReportResult } from "@/lib/engine/types";
import { usd } from "@/lib/format";
import type { LeverName } from "@/lib/schema";
import { billSteps, needsZoom, type BillStep } from "@/lib/steps";
import { BarsIn } from "../BarsIn";

export const LEVER_LABELS: Record<LeverName, string> = {
  downgrade: "Cheaper model",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch",
  commitment: "Commitment, via Meterline",
};

type Layout = { row: string; bar: string; numbers: string };

// Stacked puts each bar under its label, for phones and narrow panels.
const STACKED: Layout = {
  row: "grid grid-cols-[1fr_auto_4.5rem] items-baseline gap-x-3 gap-y-1.5",
  bar: "order-last col-span-3",
  numbers: "",
};
const WIDE: Layout = {
  row: `${STACKED.row} sm:grid-cols-[13rem_1fr_5.5rem_5.5rem] sm:items-center sm:gap-x-4`,
  bar: "order-last col-span-3 sm:order-1 sm:col-span-1",
  numbers: "sm:order-2",
};

/** One bar: solid for the cost left, pale for what this lever removes. Colours follow the text around it. */
function Bar({ left, saving, scale }: { left: number; saving: number; scale: number }) {
  const x = scale > 0 ? (Math.max(0, left) / scale) * 100 : 0;
  const cut = scale > 0 ? (Math.max(0, saving) / scale) * 100 : 0;
  return (
    <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="block h-5 w-full rounded-sm fill-accent sm:h-7">
      <g className="bar">
        <rect width={Math.max(x, left > 0 ? 0.4 : 0)} height="10" />
        <rect x={x} width={cut} height="10" opacity="0.2" />
      </g>
    </svg>
  );
}

/** The bill stepping down, lever by lever. Adds a magnified scale when the first lever removes most of it. */
export function StepChart({ result, stacked = false }: { result: ReportResult; stacked?: boolean }) {
  const layout = stacked ? STACKED : WIDE;
  const baseline = result.totals.baselineMonthly;
  const steps = billSteps(result);
  const zoom = needsZoom(baseline, steps);
  const rest = steps[0].left;

  const row = (label: ReactNode, saving: string, left: string, bar: ReactNode) => (
    <div className={layout.row}>
      <span>{label}</span>
      <span className={`text-right opacity-75 ${layout.numbers}`}>{saving}</span>
      <span className={`text-right font-medium ${layout.numbers}`}>{left}</span>
      <span className={layout.bar}>{bar}</span>
    </div>
  );
  const lever = (s: BillStep, scale: number) => (
    <div key={s.lever}>
      {row(
        LEVER_LABELS[s.lever],
        s.saving >= 0.005 ? `−${usd(s.saving)}` : "none",
        usd(s.left),
        <Bar {...s} scale={scale} />,
      )}
    </div>
  );

  return (
    <BarsIn>
      <div aria-hidden="true" className="grid gap-3">
        {row("", "Saves", "Left", null)}
        {row("Today", "", usd(baseline), <Bar left={baseline} saving={0} scale={baseline} />)}
        {lever(steps[0], baseline)}
        {zoom && (
          <div className={`${layout.row} ${stacked ? "" : "sm:-my-3"}`}>
            <span className={`text-sm ${stacked ? "col-span-3" : "col-span-3 sm:col-span-1"}`}>
              Zoomed in on the last {usd(rest)}
            </span>
            <svg
              viewBox="0 0 100 30"
              preserveAspectRatio="none"
              className={`block h-10 w-full fill-accent ${layout.bar}`}
            >
              <polygon points={`0,0 ${(rest / baseline) * 100},0 100,30 0,30`} opacity="0.12" />
            </svg>
          </div>
        )}
        {steps.slice(1).map((s) => lever(s, zoom ? rest : baseline))}
      </div>
      {/* A table ignores the 1px width of sr-only, so the wrapper carries it. */}
      <div className="sr-only">
        <table>
          <caption>Monthly saving from each lever, and the cost left after it</caption>
          <thead>
            <tr>
              <th scope="col">Lever</th>
              <th scope="col">Saving a month</th>
              <th scope="col">Cost left</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Today</th>
              <td />
              <td>{usd(baseline)}</td>
            </tr>
            {steps.map((s) => (
              <tr key={s.lever}>
                <th scope="row">{LEVER_LABELS[s.lever]}</th>
                <td>{usd(s.saving)}</td>
                <td>{usd(s.left)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </BarsIn>
  );
}

export function LeverChart({ result }: { result: ReportResult }) {
  return (
    <section className="card p-5 sm:p-10">
      <h2 className="text-3xl tracking-tighter sm:text-5xl">Where the saving comes from</h2>
      <p className="mt-3 mb-8 max-w-2xl">
        Your monthly bill after each lever, in the order we apply them. The pale part of a bar is what that lever
        removes.
      </p>
      <StepChart result={result} />
    </section>
  );
}
