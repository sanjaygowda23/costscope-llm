import type { ReportResult } from "./engine/types";
import { LEVERS, type LeverName } from "./schema";

export type BillStep = { lever: LeverName; saving: number; left: number };

/** The whole bill after each lever, across every workload. */
export function billSteps({ totals, byLever }: Pick<ReportResult, "totals" | "byLever">): BillStep[] {
  let left = totals.baselineMonthly;
  return LEVERS.map((lever) => {
    left -= byLever[lever];
    return { lever, saving: byLever[lever], left };
  });
}

/** Below this share of the bill, what the first lever leaves is too thin to read at true scale. */
const ZOOM_BELOW = 0.25;

/** Whether the levers after the first need a second, magnified scale. */
export function needsZoom(baseline: number, steps: BillStep[]): boolean {
  const left = steps[0].left;
  return left > 0 && left < baseline * ZOOM_BELOW;
}
