import type { Catalogue, ModelPrice, Tier } from "../catalogue";
import type { QualityNeed, TaskType, WorkloadLine } from "../schema";
import { requestCost } from "./cost";

const MAX_TIER: Record<QualityNeed, Tier> = { frontier: 1, good_enough: 2, cheapest: 3 };

export const tierOf = (cat: Catalogue, modelId: string, task: TaskType): Tier | null =>
  cat.tiers[modelId]?.[task]?.tier ?? null;

/** Current-generation models that meet the quality need and can hold the request. */
export function eligibleModels(cat: Catalogue, line: WorkloadLine): ModelPrice[] {
  return cat.models.filter((m) => {
    const tier = tierOf(cat, m.id, line.taskType);
    return (
      !m.legacy &&
      tier !== null &&
      tier <= MAX_TIER[line.quality] &&
      m.contextTokens >= line.avgInputTokens + line.avgOutputTokens
    );
  });
}

/**
 * Picks the model to move to. A candidate must beat the current model on list price, so the
 * downgrade step is never negative. Among those, the lowest cost after every lever wins, because
 * a model with a better cache or batch price can end up cheaper than one with a lower list price.
 * When two cost the same, the one with the higher index score wins.
 */
export function chooseModel(
  cat: Catalogue,
  line: WorkloadLine,
  current: ModelPrice,
  finalCost: (model: ModelPrice) => number,
): ModelPrice {
  const currentList = requestCost(current, line);
  let best = current;
  let bestCost = finalCost(current);
  for (const m of eligibleModels(cat, line)) {
    if (m.id === current.id || requestCost(m, line) >= currentList) continue;
    const cost = finalCost(m);
    const tie = best.id !== current.id && Math.abs(cost - bestCost) <= bestCost * 1e-9;
    if (tie ? (m.indexScore ?? 0) > (best.indexScore ?? 0) : cost < bestCost) {
      best = m;
      bestCost = cost;
    }
  }
  return best;
}
