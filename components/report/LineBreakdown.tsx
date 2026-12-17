import { modelName } from "@/lib/catalogue";
import type { LineResult, ReportResult } from "@/lib/engine/types";
import { num, pct, savingShare, usd } from "@/lib/format";
import { TASK_LABELS, type WorkloadLine } from "@/lib/schema";
import { LEVER_LABELS } from "./LeverChart";

type Line = Omit<WorkloadLine, "inferred">;

const cell = "border-t border-line px-3 py-3 align-top first:pl-0 last:pr-0";
const head = "whitespace-nowrap px-3 py-2 text-left font-medium first:pl-0 last:pr-0";
const headRight = "whitespace-nowrap px-3 py-2 text-right font-medium first:pl-0 last:pr-0";

function Steps({ r }: { r: LineResult }) {
  return (
    <details className="mt-6">
      <summary className="link py-2">See the cost after each lever</summary>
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
    <div className="mt-6">
      <h4 className="font-semibold">Other models that meet your need</h4>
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

function LineCard({ r, line, index }: { r: LineResult; line: Line; index: number }) {
  const title = line.label.trim() || `Workload ${index + 1}`;
  if (r.status === "unknown_model") {
    return (
      <article className="border border-line p-4 sm:p-6">
        <h3 className="text-xl">{title}</h3>
        <p className="mt-2">{r.reason}</p>
      </article>
    );
  }
  const saving = r.baselineMonthly - r.finalMonthly;
  return (
    <article className="min-w-0 border border-line p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-xl">{title}</h3>
        <p className="text-muted">
          {TASK_LABELS[line.taskType]}, {num(line.requestsPerMonth)} requests a month
        </p>
      </div>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-muted">Now</dt>
          <dd className="font-medium">{modelName(line.modelId)}</dd>
          <dd>{usd(r.baselineMonthly)} a month</dd>
        </div>
        <div>
          <dt className="text-muted">Change to</dt>
          <dd className="font-medium">
            {r.recommendedModelId === line.modelId ? "Same model" : modelName(r.recommendedModelId)}
            {r.routedModelId && `, easy requests to ${modelName(r.routedModelId)}`}
          </dd>
          <dd>{usd(r.finalMonthly)} a month</dd>
        </div>
        <div>
          <dt className="text-muted">Saving</dt>
          <dd className="font-medium text-accent">{usd(saving)} a month</dd>
          <dd>{pct(savingShare(saving, r.baselineMonthly))} less</dd>
        </div>
      </dl>
      <p className="mt-4">{r.reason}</p>
      <Alternatives r={r} />
      <Steps r={r} />
    </article>
  );
}

export function LineBreakdown({ lines, result }: { lines: Line[]; result: ReportResult }) {
  return (
    <section>
      <h2 className="text-3xl">What to change, workload by workload</h2>
      <div className="mt-6 grid gap-6">
        {result.lines.map((r, i) => (
          <LineCard key={r.lineId} r={r} line={lines[i]} index={i} />
        ))}
      </div>
    </section>
  );
}
