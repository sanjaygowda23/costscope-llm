import type { ReportResult } from "@/lib/engine/types";
import { usd } from "@/lib/format";
import { LEVERS, type LeverName } from "@/lib/schema";

export const LEVER_LABELS: Record<LeverName, string> = {
  downgrade: "Cheaper model",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch",
  commitment: "Commitment, via Meterline",
};

export function LeverChart({ result }: { result: ReportResult }) {
  const most = Math.max(...LEVERS.map((l) => result.byLever[l]), 0.01);
  return (
    <section>
      <h2 className="text-3xl">Where the saving comes from</h2>
      <p className="mt-2 text-muted">Monthly saving from each lever, in the order we apply them.</p>
      <div aria-hidden="true" className="mt-6 grid gap-4">
        {LEVERS.map((lever) => {
          const value = result.byLever[lever];
          return (
            <div key={lever} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 sm:grid-cols-[14rem_1fr_7rem] sm:items-center">
              <span>{LEVER_LABELS[lever]}</span>
              <span className="text-right font-medium sm:order-last">{usd(value)}</span>
              <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="col-span-2 h-6 w-full bg-panel sm:col-span-1">
                {value > 0 && <rect width={Math.max(0.6, (value / most) * 100)} height="8" className="bar fill-accent" />}
              </svg>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>Monthly saving from each lever</caption>
        <thead>
          <tr>
            <th scope="col">Lever</th>
            <th scope="col">Saving a month</th>
          </tr>
        </thead>
        <tbody>
          {LEVERS.map((lever) => (
            <tr key={lever}>
              <th scope="row">{LEVER_LABELS[lever]}</th>
              <td>{usd(result.byLever[lever])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
