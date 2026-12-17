import { expect, test } from "vitest";
import { batchedRequestCost, cachedRequestCost, requestCost } from "./cost";
import { big, model, workedExample } from "./fixtures";
import { runEngine } from "./pipeline";
import { testCatalogue } from "./fixtures";

test("baseline matches the hand calculation: $420 a month", () => {
  // 40,000 x (2,000 x $3 + 300 x $15) / 1M
  expect(workedExample.requestsPerMonth * requestCost(big, workedExample)).toBeCloseTo(420, 10);
  expect(runEngine([workedExample], testCatalogue).totals.baselineMonthly).toBeCloseTo(420, 10);
});

test("long prompts are billed at the long-context rate", () => {
  const m = model("long", 1, 2, {
    longContext: { aboveInputTokens: 100_000, inputPerM: 5, outputPerM: 10, readPerM: 0.5, writePerM: 5 },
  });
  const usage = { avgOutputTokens: 1_000, cachedPrefixShare: 0 };
  expect(requestCost(m, { ...usage, avgInputTokens: 100_000 })).toBeCloseTo(0.102, 10);
  expect(requestCost(m, { ...usage, avgInputTokens: 100_001 })).toBeCloseTo(0.510005, 10);
});

test("batch ignores cache hits when a provider does not combine the two discounts", () => {
  const usage = { avgInputTokens: 10_000, avgOutputTokens: 0, cachedPrefixShare: 1 };
  const cache = { readPerM: 0.1, writePerM: 1, minPrefixTokens: 0 };
  const stacks = model("stacks", 1, 1, { cache });
  const separate = model("separate", 1, 1, { cache, batchStacksWithCache: false });
  // Cached: 10,000 x (0.9 x $0.10 + 0.1 x $1) / 1M = $0.0019. Plain: $0.01, so batch alone is $0.005.
  expect(cachedRequestCost(stacks, usage)).toBeCloseTo(0.0019, 10);
  expect(batchedRequestCost(stacks, usage)).toBeCloseTo(0.00095, 10);
  expect(batchedRequestCost(separate, usage)).toBeCloseTo(0.0019, 10);
});
