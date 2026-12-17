import { findModel, TIER_SOURCE } from "@/lib/catalogue";
import { CACHE_HIT_RATE } from "@/lib/engine/cost";
import { COMMITMENT_DISCOUNT, MIN_ROUTING_GAIN, ROUTING_SHARE } from "@/lib/engine/levers";
import type { ReportResult } from "@/lib/engine/types";
import { pct } from "@/lib/format";
import { LEVERS } from "@/lib/schema";
import { LEVER_LABELS } from "./LeverChart";

/** The caveats a careful reader needs before acting on the number. */
export function Caveats() {
  return (
    <ul className="grid list-disc gap-2 pl-5 marker:text-accent">
      <li>
        Today&apos;s cost is list price with no caching or batch. If you already use either, your real saving is
        smaller.
      </li>
      <li>
        Model tiers use scores at high reasoning effort. Reasoning tokens bill as output, so a new model can produce
        more output than you entered.
      </li>
      <li>Test a cheaper model on 50 to 100 of your own requests before you switch.</li>
    </ul>
  );
}

const ASSUMPTIONS = [
  ["Repeated input that hits the cache", pct(CACHE_HIT_RATE), "Low or uneven traffic will hit it less often."],
  [
    "Requests easy enough to route",
    `${pct(ROUTING_SHARE.agentic)} to ${pct(ROUTING_SHARE.classification)}`,
    "Highest for classification, none for agentic work.",
  ],
  ["Least saving that justifies routing", pct(MIN_ROUTING_GAIN), "Below this, a second model isn't worth running."],
  ["Meterline's committed-capacity discount", pct(COMMITMENT_DISCOUNT), "Taken off what the other levers leave."],
];

/** Read from the engine's own constants, so the page can't drift from the maths. */
export function Assumptions() {
  return (
    <table className="w-full">
      <caption className="sr-only">What we assume</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Assumption</th>
          <th scope="col">Value</th>
        </tr>
      </thead>
      <tbody>
        {ASSUMPTIONS.map(([what, value, why]) => (
          <tr key={what} className="border-t border-line last:border-b">
            <th scope="row" className="py-3 pr-4 text-left font-normal">
              <span className="block font-medium">{what}</span>
              <span className="text-muted">{why}</span>
            </th>
            <td className="py-3 text-right align-top font-medium whitespace-nowrap">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** One pricing page per provider that appears in the report. */
function pricingPages(result: ReportResult): string[] {
  const ids = result.lines.flatMap((l) =>
    l.status === "ok" ? [l.recommendedModelId, l.routedModelId, ...l.alternatives.map((a) => a.modelId)] : [],
  );
  return [...new Set(ids.flatMap((id) => (id && findModel(id)?.sourceUrl) || []))];
}

export function Method({ result }: { result: ReportResult }) {
  return (
    <section>
      <h2 className="text-3xl tracking-tighter sm:text-5xl">How far to trust this number</h2>
      <div className="mt-8 grid gap-x-16 gap-y-12 md:grid-cols-2">
        <div>
          <h3 className="mb-4 text-xl">Check these first</h3>
          <Caveats />
          <h3 className="mt-10 text-xl">Lever order</h3>
          <p className="mt-3">
            {LEVERS.map((l, i) => (i ? LEVER_LABELS[l].replace(/^./, (c) => c.toLowerCase()) : LEVER_LABELS[l])).join(
              ", then ",
            )}
            . Each works on the cost left by the one before, so no saving is counted twice.
          </p>
        </div>
        <div>
          <h3 className="mb-4 text-xl">What we assume</h3>
          <Assumptions />
          <h3 className="mt-10 text-xl">Sources</h3>
          <p className="mt-3">Prices checked {result.pricingVersion}, in US dollars.</p>
          <ul className="mt-2 grid gap-1">
            {pricingPages(result).map((url) => (
              <li key={url}>
                <a className="link break-words" href={url} rel="noreferrer">
                  Pricing at {new URL(url).hostname}
                </a>
              </li>
            ))}
            <li>
              <a className="link" href={TIER_SOURCE.url} rel="noreferrer">
                {TIER_SOURCE.name}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
