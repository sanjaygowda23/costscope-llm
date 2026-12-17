import type { ModelPrice, PriceSet } from "../catalogue";
import type { WorkloadLine } from "../schema";

/** Share of the repeated prefix that is served from cache. The rest is billed as cache writes. */
export const CACHE_HIT_RATE = 0.9;

export type Usage = Pick<WorkloadLine, "avgInputTokens" | "avgOutputTokens" | "cachedPrefixShare">;

/** The prices that apply to a request of this size, including any long-prompt rate. */
export function pricesFor(model: ModelPrice, inputTokens: number): PriceSet {
  const long = model.longContext;
  if (long && inputTokens > long.aboveInputTokens) {
    return {
      inputPerM: long.inputPerM,
      outputPerM: long.outputPerM,
      readPerM: model.cache ? long.readPerM : null,
      writePerM: model.cache ? long.writePerM : null,
    };
  }
  return {
    inputPerM: model.inputPerM,
    outputPerM: model.outputPerM,
    readPerM: model.cache?.readPerM ?? null,
    writePerM: model.cache?.writePerM ?? null,
  };
}

/** Cost of one request in USD at list price, with no discounts. */
export function requestCost(model: ModelPrice, usage: Usage): number {
  const p = pricesFor(model, usage.avgInputTokens);
  return (usage.avgInputTokens * p.inputPerM + usage.avgOutputTokens * p.outputPerM) / 1e6;
}

/** Why caching saves nothing on this model, or null when it applies. */
export function cacheBlocker(model: ModelPrice, usage: Usage): string | null {
  const prefix = usage.avgInputTokens * usage.cachedPrefixShare;
  if (prefix === 0) return "No repeated prompt prefix";
  if (!model.cache) return `${model.name} has no listed cache price`;
  if (prefix < model.cache.minPrefixTokens) {
    return `The repeated ${Math.round(prefix).toLocaleString("en-US")} tokens are under the ${model.cache.minPrefixTokens.toLocaleString("en-US")}-token minimum for ${model.name}`;
  }
  return null;
}

/** Cost of one request in USD with prompt caching. Never more than the plain cost. */
export function cachedRequestCost(model: ModelPrice, usage: Usage): number {
  const plain = requestCost(model, usage);
  if (cacheBlocker(model, usage)) return plain;
  const p = pricesFor(model, usage.avgInputTokens);
  const prefix = usage.avgInputTokens * usage.cachedPrefixShare;
  const prefixRate = CACHE_HIT_RATE * p.readPerM! + (1 - CACHE_HIT_RATE) * p.writePerM!;
  const cached = plain - (prefix * (p.inputPerM - prefixRate)) / 1e6;
  return Math.min(plain, cached);
}

/** Cost of one request that can wait, using the provider's batch or off-peak price. */
export function batchedRequestCost(model: ModelPrice, usage: Usage): number {
  const cached = cachedRequestCost(model, usage);
  if (model.batchDiscount === 0) return cached;
  // Some providers bill every batch token at the batch rate and ignore cache hits.
  const base = model.batchStacksWithCache ? cached : requestCost(model, usage);
  return Math.min(cached, base * (1 - model.batchDiscount));
}
