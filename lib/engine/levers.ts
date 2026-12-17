import type { Catalogue, ModelPrice } from "../catalogue";
import type { TaskType, WorkloadLine } from "../schema";
import { batchedRequestCost, cacheBlocker, cachedRequestCost, requestCost } from "./cost";
import type { LeverStep } from "./types";

/** Share of easy requests a router can send to a small model, by task. Our assumption. */
export const ROUTING_SHARE: Record<TaskType, number> = {
  classification: 0.5,
  chat: 0.3,
  rag: 0.3,
  summarisation: 0.2,
  codegen: 0.1,
  agentic: 0,
};

/** Routing means running a second model, so it has to save at least this share of the line. */
export const MIN_ROUTING_GAIN = 0.05;

/** Meterline's discount on committed capacity. */
export const COMMITMENT_DISCOUNT = 0.2;

const pct = (n: number) => `${Math.round(n * 100)}%`;

const finalOf = (steps: LeverStep[]) => steps[steps.length - 1].costAfter;

export type Route = { model: ModelPrice; share: number };

/** Picks the cheapest small model for the easy share, or says why routing does not apply. */
export function chooseRoute(cat: Catalogue, line: WorkloadLine, main: ModelPrice): { route: Route | null; why: string } {
  const share = ROUTING_SHARE[line.taskType];
  if (line.quality === "frontier") return { route: null, why: "Off, because you said quality is critical" };
  if (share === 0) return { route: null, why: "Off for agentic work, where one weak step breaks the chain" };

  const mainCost = requestCost(main, line);
  const small = cat.models
    .filter((m) => !m.legacy && m.size === "small" && m.id !== main.id)
    .filter((m) => m.contextTokens >= line.avgInputTokens + line.avgOutputTokens)
    .sort((a, b) => requestCost(a, line) - requestCost(b, line))[0];

  if (!small || requestCost(small, line) >= mainCost) {
    return { route: null, why: `${main.name} is already the cheapest option for easy requests` };
  }
  return { route: { model: small, share }, why: `${pct(share)} of requests are easy enough for ${small.name}` };
}

/** Runs levers 2 to 5 on a chosen model. Each step starts from the cost the last one left. */
export function applyLevers(line: WorkloadLine, main: ModelPrice, route: { route: Route | null; why: string }): LeverStep[] {
  const r = route.route;
  const blend = (cost: (m: ModelPrice) => number) =>
    line.requestsPerMonth * (r ? (1 - r.share) * cost(main) + r.share * cost(r.model) : cost(main));
  const served = r ? [main, r.model] : [main];
  const waits = line.batchableShare;

  const steps: LeverStep[] = [];
  let before = line.requestsPerMonth * requestCost(main, line);
  const push = (lever: LeverStep["lever"], costAfter: number, note: string) => {
    steps.push({ lever, costAfter, saving: before - costAfter, note });
    before = costAfter;
  };

  push("routing", blend((m) => requestCost(m, line)), route.why);

  const blocked = cacheBlocker(main, line);
  const anyCached = served.some((m) => !cacheBlocker(m, line));
  push(
    "caching",
    blend((m) => cachedRequestCost(m, line)),
    anyCached
      ? `${pct(line.cachedPrefixShare)} of input repeats; we assume 90% of it hits the cache`
      : (blocked ?? "No repeated prompt prefix"),
  );

  const discounted = served.some((m) => m.batchDiscount > 0);
  push(
    "batch",
    blend((m) => (1 - waits) * cachedRequestCost(m, line) + waits * batchedRequestCost(m, line)),
    waits === 0
      ? "Nothing in this workload can wait"
      : discounted
        ? `${pct(waits)} of requests can wait up to 24 hours${main.provider === "deepseek" ? ", so they run off-peak" : ""}`
        : `${main.name} has no batch discount`,
  );

  push("commitment", before * (1 - COMMITMENT_DISCOUNT), "20% off what is left, via Meterline committed capacity");
  return steps;
}

/**
 * Levers 2 to 5 with routing only where it pays. Routing is judged on the final cost, because a
 * small model without caching can cost more than the main model with it.
 */
export function planLevers(cat: Catalogue, line: WorkloadLine, main: ModelPrice) {
  const choice = chooseRoute(cat, line, main);
  const steps = applyLevers(line, main, choice);
  if (choice.route) {
    const unrouted = applyLevers(line, main, { route: null, why: "Would save under 5%, not worth running a second model" });
    if (finalOf(steps) > finalOf(unrouted) * (1 - MIN_ROUTING_GAIN)) {
      return { route: null, steps: unrouted, final: finalOf(unrouted) };
    }
  }
  return { route: choice.route, steps, final: finalOf(steps) };
}
