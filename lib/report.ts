import type { ReportResult } from "./engine/types";
import { TASK_LABELS, type TaskType, type WorkloadLine } from "./schema";

/** The only shape that is stored in `reports` and shown at /r/[slug]. */
export type PublicReport = {
  lines: Omit<WorkloadLine, "inferred">[];
  result: ReportResult;
  pricingVersion: string;
};

/**
 * Builds the public copy of a report. Labels are free text and can name a company or a product,
 * so each one is replaced by its task type.
 */
export function toPublicReport(lines: WorkloadLine[], result: ReportResult): PublicReport {
  const seen: Partial<Record<TaskType, number>> = {};
  return {
    lines: lines.map((l) => {
      const n = (seen[l.taskType] = (seen[l.taskType] ?? 0) + 1);
      return {
        id: l.id,
        label: n === 1 ? TASK_LABELS[l.taskType] : `${TASK_LABELS[l.taskType]} ${n}`,
        modelId: l.modelId,
        requestsPerMonth: l.requestsPerMonth,
        avgInputTokens: l.avgInputTokens,
        avgOutputTokens: l.avgOutputTokens,
        taskType: l.taskType,
        quality: l.quality,
        cachedPrefixShare: l.cachedPrefixShare,
        batchableShare: l.batchableShare,
      };
    }),
    result,
    pricingVersion: result.pricingVersion,
  };
}
