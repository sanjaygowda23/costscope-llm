import type { Catalogue, ModelPrice, Tier } from "../catalogue";
import { TASK_TYPES, type WorkloadLine } from "../schema";

/** Made-up prices for tests, matching the worked example in ARCHITECTURE.md. Not real models. */
export function model(id: string, inputPerM: number, outputPerM: number, over: Partial<ModelPrice> = {}): ModelPrice {
  return {
    id,
    provider: "test",
    name: id,
    size: "mid",
    legacy: false,
    inputPerM,
    outputPerM,
    cache: null,
    batchDiscount: 0.5,
    batchStacksWithCache: true,
    contextTokens: 1_000_000,
    longContext: null,
    indexScore: 50,
    tradeOff: "test",
    note: null,
    sourceUrl: "https://example.com",
    checkedOn: "2026-12-17",
    ...over,
  };
}

const cache = (readPerM: number, writePerM: number, minPrefixTokens = 0) => ({ readPerM, writePerM, minPrefixTokens });

export const big = model("big", 3, 15, { size: "flagship", cache: cache(0.3, 3) });
export const mid = model("mid", 0.4, 1.6, { cache: cache(0.1, 0.4) });
export const small = model("small", 0.1, 0.4, { size: "small", cache: cache(0.025, 0.1) });

export function makeCatalogue(entries: [ModelPrice, Tier][]): Catalogue {
  return {
    version: "test",
    models: entries.map(([m]) => m),
    tiers: Object.fromEntries(
      entries.map(([m, tier]) => [
        m.id,
        Object.fromEntries(TASK_TYPES.map((t) => [t, { tier, judgment: false, source: "https://example.com" }])),
      ]),
    ) as Catalogue["tiers"],
  };
}

export const testCatalogue = makeCatalogue([
  [big, 1],
  [mid, 2],
  [small, 3],
]);

export const workedExample: WorkloadLine = {
  id: "worked",
  label: "Worked example",
  modelId: "big",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.6,
  batchableShare: 0.25,
};
