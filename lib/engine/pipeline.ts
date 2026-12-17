import type { Catalogue, ModelPrice } from "../catalogue";
import { LEVERS, TASK_LABELS, type LeverName, type WorkloadLine } from "../schema";
import { requestCost } from "./cost";
import { chooseModel, eligibleModels, tierOf } from "./downgrade";
import { planLevers } from "./levers";
import type { Band, LeverStep, LineResult, ReportResult } from "./types";

export const METERLINE_THRESHOLD = 1000;
export const EFFICIENT_THRESHOLD = 50;

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function bandFor(savingMonthly: number): Band {
  if (savingMonthly > METERLINE_THRESHOLD) return "meterline";
  if (savingMonthly < EFFICIENT_THRESHOLD) return "efficient";
  return "normal";
}

function buildReason(cat: Catalogue, line: WorkloadLine, current: ModelPrice, chosen: ModelPrice, steps: LeverStep[]): string {
  const parts: string[] = [];
  if (chosen.id === current.id) {
    const tier = tierOf(cat, current.id, line.taskType);
    parts.push(
      tier === null || eligibleModels(cat, line).some((m) => m.id === current.id)
        ? `Stay on ${current.name}: nothing cheaper meets your quality need`
        : `Stay on ${current.name}: every model that meets your quality need costs more`,
    );
  } else {
    const cheaper = 1 - requestCost(chosen, line) / requestCost(current, line);
    const tier = tierOf(cat, chosen.id, line.taskType);
    parts.push(
      `Move to ${chosen.name}: tier ${tier} for ${TASK_LABELS[line.taskType].replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} at ${pct(cheaper)} lower list price`,
    );
  }
  const saves = (lever: LeverName) => (steps.find((s) => s.lever === lever)?.saving ?? 0) > 0;
  const extras: string[] = [];
  if (saves("caching")) {
    const tokens = Math.round(line.avgInputTokens * line.cachedPrefixShare);
    extras.push(`cache the ${tokens.toLocaleString("en-US")} tokens that repeat`);
  }
  if (saves("batch")) extras.push("send the work that can wait as a batch");
  if (extras.length) parts.push(extras.join(" and "));
  return `${parts.join("; ")}.`;
}

export function runLine(cat: Catalogue, line: WorkloadLine): LineResult {
  const current = cat.models.find((m) => m.id === line.modelId);
  if (!current) {
    return {
      lineId: line.id,
      status: "unknown_model",
      baselineMonthly: 0,
      steps: [],
      finalMonthly: 0,
      recommendedModelId: line.modelId,
      routedModelId: null,
      reason: "We have no price for this model, so this line is left out of the totals. Choose another model to include it.",
      alternatives: [],
    };
  }

  const baseline = line.requestsPerMonth * requestCost(current, line);
  const finalCost = (m: ModelPrice) => planLevers(cat, line, m).final;
  const chosen = chooseModel(cat, line, current, finalCost);
  const { route, steps, final } = planLevers(cat, line, chosen);
  const afterDowngrade = line.requestsPerMonth * requestCost(chosen, line);

  const downgrade: LeverStep = {
    lever: "downgrade",
    costAfter: afterDowngrade,
    saving: baseline - afterDowngrade,
    note: chosen.id === current.id ? `${current.name} stays` : `${current.name} to ${chosen.name}`,
  };

  const alternatives = eligibleModels(cat, line)
    .filter((m) => m.id !== chosen.id && m.id !== current.id)
    .map((m) => ({ modelId: m.id, monthly: finalCost(m), tier: tierOf(cat, m.id, line.taskType)!, tradeOff: m.tradeOff }))
    .sort((a, b) => a.monthly - b.monthly)
    .slice(0, 3);

  return {
    lineId: line.id,
    status: "ok",
    baselineMonthly: baseline,
    steps: [downgrade, ...steps],
    finalMonthly: final,
    recommendedModelId: chosen.id,
    routedModelId: route?.model.id ?? null,
    reason: buildReason(cat, line, current, chosen, steps),
    alternatives,
  };
}

/** The whole cost engine: pure, with no network, clock or AI. */
export function runEngine(lines: WorkloadLine[], cat: Catalogue): ReportResult {
  const results = lines.map((l) => runLine(cat, l));
  const sum = (pick: (r: LineResult) => number) => results.reduce((t, r) => t + pick(r), 0);
  const baselineMonthly = sum((r) => r.baselineMonthly);
  const finalMonthly = sum((r) => r.finalMonthly);
  const savingMonthly = baselineMonthly - finalMonthly;
  const byLever = Object.fromEntries(
    LEVERS.map((lever) => [lever, sum((r) => r.steps.find((s) => s.lever === lever)?.saving ?? 0)]),
  ) as Record<LeverName, number>;

  return {
    lines: results,
    totals: { baselineMonthly, finalMonthly, savingMonthly, savingAnnual: savingMonthly * 12 },
    byLever,
    band: bandFor(savingMonthly),
    pricingVersion: cat.version,
  };
}
