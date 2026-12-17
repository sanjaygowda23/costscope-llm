import { findModel, TIER_SOURCE } from "@/lib/catalogue";
import type { ReportResult } from "@/lib/engine/types";

/** The caveats a careful reader needs before acting on the number. */
export function Caveats() {
  return (
    <ul className="grid list-disc gap-2 pl-5">
      <li>Today&apos;s cost is list price with no caching or batch. If you already use either, your real saving is smaller.</li>
      <li>
        Model tiers use scores at high reasoning effort. Reasoning tokens bill as output, so a new model can produce more
        output than you entered.
      </li>
      <li>We assume 90% of the repeated input hits the cache. Low or uneven traffic will hit it less often.</li>
      <li>The share of requests that routing can move is our assumption: 50% for classification, down to 0% for agentic work.</li>
      <li>Test a cheaper model on 50 to 100 of your own requests before you switch.</li>
    </ul>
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
      <h2 className="text-3xl">How far to trust this number</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-[3fr_2fr]">
        <Caveats />
        <div>
          <h3 className="text-xl">Sources</h3>
          <p className="mt-2">Prices checked {result.pricingVersion}, in US dollars.</p>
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
