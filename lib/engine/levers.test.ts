import { expect, test } from "vitest";
import type { WorkloadLine } from "../schema";
import { big, makeCatalogue, mid, model, small, testCatalogue, workedExample } from "./fixtures";
import { runEngine } from "./pipeline";
import type { Catalogue } from "../catalogue";

// Agentic work is never routed, so these tests see one lever at a time.
const step = (lever: string, line: Partial<WorkloadLine>, cat: Catalogue = testCatalogue) =>
  runEngine([{ ...workedExample, taskType: "agentic", ...line }], cat).lines[0].steps.find((s) => s.lever === lever)!;

test("caching saves 0 with no cache price, a prefix under the minimum, or no repeated prefix", () => {
  const noCache = makeCatalogue([[model("only", 1, 1), 1]]);
  const highMinimum = makeCatalogue([[model("only", 1, 1, { cache: { readPerM: 0.1, writePerM: 1, minPrefixTokens: 4096 } }), 1]]);
  expect(step("caching", { modelId: "only" }, noCache).saving).toBe(0);
  expect(step("caching", { modelId: "only" }, highMinimum).saving).toBe(0); // 1,200-token prefix
  expect(step("caching", { modelId: "only", avgInputTokens: 10_000 }, highMinimum).saving).toBeGreaterThan(0);
  expect(step("caching", { cachedPrefixShare: 0 }).saving).toBe(0);
});

test("caching is priced on the recommended model, not the current one", () => {
  // On mid: 40,000 x 1,200 tokens x ($0.40 - (0.9 x $0.10 + 0.1 x $0.40)) / 1M = $12.96
  expect(step("caching", { modelId: big.id }).saving).toBeCloseTo(12.96, 8);
});

test("batch saves 0 when nothing can wait or there is no discount, and exactly half when all of it can", () => {
  expect(step("batch", { batchableShare: 0 }).saving).toBe(0);
  const none = makeCatalogue([[{ ...mid, batchDiscount: 0 }, 1]]);
  expect(step("batch", { modelId: "mid", batchableShare: 1 }, none).saving).toBe(0);
  const all = step("batch", { batchableShare: 1 });
  expect(all.saving).toBeCloseTo(all.costAfter, 10);
});

test("routing is skipped when it would save under 5% of the line", () => {
  const nearlySame = makeCatalogue([
    [mid, 1],
    [{ ...small, inputPerM: 0.38, outputPerM: 1.5, cache: { readPerM: 0.095, writePerM: 0.38, minPrefixTokens: 0 } }, 3],
  ]);
  const r = runEngine([{ ...workedExample, modelId: "mid" }], nearlySame).lines[0];
  expect(r.routedModelId).toBeNull();
  expect(r.steps[1].saving).toBe(0);
});

test("routing is skipped when losing the cache would cancel the gain", () => {
  // The small model is cheaper on list price, but it cannot cache the 90% of input that repeats.
  const cat = makeCatalogue([
    [mid, 1],
    [{ ...small, inputPerM: 0.2, outputPerM: 1.6, cache: null }, 3],
  ]);
  const r = runEngine([{ ...workedExample, modelId: "mid", cachedPrefixShare: 0.9, batchableShare: 0 }], cat).lines[0];
  expect(r.routedModelId).toBeNull();
});
