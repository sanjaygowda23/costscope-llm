import { modelName } from "@/lib/catalogue";
import type { LineResult, ReportResult } from "@/lib/engine/types";
import { num, pct, savingShare, usd } from "@/lib/format";
import { TASK_LABELS, type WorkloadLine } from "@/lib/schema";
import { Arrow, Toggle } from "../Icons";
import { LEVER_LABELS } from "./LeverChart";

type Line = Omit<WorkloadLine, "inferred">;

const cell = "border-t border-line px-3 py-3 align-top first:pl-0 last:pr-0";
const head = "whitespace-nowrap px-3 py-2 text-left font-medium first:pl-0 last:pr-0";
const headRight = "whitespace-nowrap px-3 py-2 text-right font-medium first:pl-0 last:pr-0";

function Steps({ r }: { r: LineResult }) {
  return (
    <details className="group mt-6 border-t border-line">
      <summary className="flex min-h-12 items-center justify-between gap-4 py-3 font-medium hover:text-accent">
        Cost after each lever
        <Toggle />
      </summary>
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Cost after each lever">
        <table className="w-full min-w-xl">
          <thead>
            <tr>
              <th scope="col" className={head}>Lever</th>
              <th scope="col" className={head}>What changes</th>
              <th scope="col" className={headRight}>Saving</th>
              <th scope="col" className={headRight}>Cost after</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className={`${cell} text-left font-normal`}>Today</th>
              <td className={cell}>List price, no caching or batch</td>
              <td className={cell} />
              <td className={`${cell} text-right`}>{usd(r.baselineMonthly)}</td>
            </tr>
            {r.steps.map((s) => (
              <tr key={s.lever}>
                <th scope="row" className={`${cell} text-left font-normal`}>{LEVER_LABELS[s.lever]}</th>
                <td className={cell}>{s.note}</td>
                <td className={`${cell} text-right`}>{usd(s.saving)}</td>
                <td className={`${cell} text-right`}>{usd(s.costAfter)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Alternatives({ r }: { r: LineResult }) {
  if (r.alternatives.length === 0) return <p className="mt-6 text-muted">No other model meets this quality need.</p>;
  return (
    <div className="mt-8">
      <h4 className="text-lg font-semibold">Other models that meet your need</h4>
      <div className="mt-1 overflow-x-auto" tabIndex={0} role="region" aria-label="Other models that meet your need">
        <table className="w-full min-w-xl">
          <thead>
            <tr>
              <th scope="col" className={head}>Model</th>
              <th scope="col" className={headRight}>A month</th>
              <th scope="col" className={head}>Tier</th>
              <th scope="col" className={head}>Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {r.alternatives.map((a) => (
              <tr key={a.modelId}>
                <th scope="row" className={`${cell} text-left font-normal`}>{modelName(a.modelId)}</th>
                <td className={`${cell} text-right`}>{usd(a.monthly)}</td>
                <td className={cell}>{a.tier}</td>
                <td className={cell}>{a.tradeOff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-muted">Monthly cost after every lever. Tier 1 is the strongest for this task.</p>
    </div>
  );
}

function CostBar({ label, cost, of }: { label: string; cost: number; of: number }) {
  return (
    <div className="grid grid-cols-[3rem_1fr_5rem] items-center gap-3">
      <dt>{label}</dt>
      <dd className="order-last text-right font-medium">{usd(cost)}</dd>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="h-5 w-full rounded-sm bg-accent/15" aria-hidden="true">
        <rect width={of > 0 ? Math.max(0.4, (cost / of) * 100) : 0} height="10" className="fill-accent" />
      </svg>
    </div>
  );
}

function LineCard({ r, line, index }: { r: LineResult; line: Line; index: number }) {
  const title = line.label.trim() || `Workload ${index + 1}`;
  if (r.status === "unknown_model") {
    return (
      <article className="card p-5 sm:p-10">
        <h3 className="text-xl">{title}</h3>
        <p className="mt-2">{r.reason}</p>
      </article>
    );
  }
  const saving = r.baselineMonthly - r.finalMonthly;
  const switches = r.recommendedModelId !== line.modelId;
  return (
    <article className="min-w-0 card p-5 sm:p-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-2xl">{title}</h3>
        <p className="text-muted">
          {TASK_LABELS[line.taskType]}, {num(line.requestsPerMonth)} requests a month
        </p>
      </div>
      <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-medium sm:text-2xl">
            <span>{modelName(line.modelId)}</span>
            {switches ? (
              <>
                <Arrow />
                <span>{modelName(r.recommendedModelId)}</span>
              </>
            ) : (
              <span className="text-base font-normal text-muted">stays</span>
            )}
          </p>
          {r.routedModelId && <p className="mt-1">Easy requests go to {modelName(r.routedModelId)}</p>}
          <p className="mt-3">{r.reason}</p>
        </div>
        <p className="lg:text-right">
          <span className="block text-4xl font-semibold tracking-tighter text-accent sm:text-5xl">{usd(saving)}</span>
          saved a month, {pct(savingShare(saving, r.baselineMonthly))} less
        </p>
      </div>
      <dl className="mt-6 grid gap-2">
        <CostBar label="Now" cost={r.baselineMonthly} of={r.baselineMonthly} />
        <CostBar label="After" cost={r.finalMonthly} of={r.baselineMonthly} />
      </dl>
      <Alternatives r={r} />
      <Steps r={r} />
    </article>
  );
}

export function LineBreakdown({ lines, result }: { lines: Line[]; result: ReportResult }) {
  return (
    <section>
      <h2 className="text-3xl tracking-tighter sm:text-5xl">What to change, workload by workload</h2>
      <div className="mt-8 grid gap-6">
        {result.lines.map((r, i) => (
          <LineCard key={r.lineId} r={r} line={lines[i]} index={i} />
        ))}
      </div>
    </section>
  );
}
