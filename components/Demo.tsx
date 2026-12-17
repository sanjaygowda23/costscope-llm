"use client";

import { useState } from "react";
import { modelName } from "@/lib/catalogue";
import type { ReportResult } from "@/lib/engine/types";
import { num, pct, savingShare, usd } from "@/lib/format";
import type { WorkloadLine } from "@/lib/schema";
import { Arrow } from "./Icons";
import { StepChart } from "./report/LeverChart";

export type DemoCase = { line: WorkloadLine; result: ReportResult };

/** The real engine's output for four example workloads, worked out on the server. */
export function Demo({ cases }: { cases: DemoCase[] }) {
  const [picked, setPicked] = useState(0);
  const { line, result } = cases[picked];
  const { baselineMonthly, finalMonthly, savingMonthly } = result.totals;
  const next = result.lines[0].recommendedModelId;

  return (
    <div className="card grid overflow-hidden lg:grid-cols-[20rem_1fr]">
      <div className="bg-panel p-3 sm:p-5">
        <h2 className="px-3 pt-2 pb-4 text-xl">Pick an example</h2>
        <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
          {cases.map((c, i) => (
            <button
              key={c.line.id}
              type="button"
              aria-pressed={i === picked}
              onClick={() => setPicked(i)}
              className="cursor-pointer rounded-2xl p-3 text-left hover:bg-white aria-pressed:bg-night aria-pressed:text-white"
            >
              <span className="block text-lg font-semibold">{c.line.label}</span>
              <span className="block">
                {num(c.line.requestsPerMonth)} a month on {modelName(c.line.modelId)}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="min-w-0 p-5 sm:p-10" aria-live="polite">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <p className="flex flex-wrap items-center gap-x-3 text-4xl font-semibold tracking-tighter sm:text-6xl">
              <span>{usd(baselineMonthly)}</span>
              <Arrow />
              <span className="text-accent">{usd(finalMonthly)}</span>
            </p>
            <p className="mt-2 text-lg">
              a month{next === line.modelId ? `, staying on ${modelName(next)}` : `, by moving to ${modelName(next)}`}
            </p>
          </div>
          <p className="rounded-full bg-mint px-4 py-1.5 text-lg font-semibold">
            {pct(savingShare(savingMonthly, baselineMonthly))} less
          </p>
        </div>
        <div className="mt-8">
          <StepChart key={line.id} result={result} />
        </div>
      </div>
    </div>
  );
}
