import { describe, expect, test } from "vitest";
import { catalogue } from "../catalogue";
import { LEVERS, QUALITY_NEEDS, TASK_TYPES, type WorkloadLine } from "../schema";
import { testCatalogue, workedExample } from "./fixtures";
import { bandFor, runEngine } from "./pipeline";

/** Small seeded generator, so a failure can be reproduced. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomLine(rand: () => number, i: number): WorkloadLine {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const share = () => pick([0, 1, rand()]);
  return {
    id: `r${i}`,
    label: "",
    modelId: pick(catalogue.models).id,
    requestsPerMonth: Math.ceil(10 ** (rand() * 8)),
    avgInputTokens: Math.ceil(10 ** (rand() * 5.6)),
    avgOutputTokens: Math.ceil(10 ** (rand() * 4)),
    taskType: pick(TASK_TYPES),
    quality: pick(QUALITY_NEEDS),
    cachedPrefixShare: share(),
    batchableShare: share(),
  };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("no double counting", () => {
  test("worked example matches the hand calculation at every step", () => {
    const { lines, totals } = runEngine([workedExample], testCatalogue);
    const expected = [51.2, 39.68, 29.636, 25.9315, 20.7452];
    lines[0].steps.forEach((s, i) => expect(s.costAfter).toBeCloseTo(expected[i], 4));
    expect(sum(lines[0].steps.map((s) => s.saving))).toBeCloseTo(420 - 20.7452, 4);
    expect(totals.savingAnnual).toBeCloseTo(totals.savingMonthly * 12, 10);
  });

  test("lever savings add up to baseline minus final for 500 random workloads on real prices", () => {
    const rand = rng(20261217);
    for (let i = 0; i < 500; i++) {
      const line = randomLine(rand, i);
      const r = runEngine([line], catalogue);
      const tolerance = Math.max(1, r.totals.baselineMonthly) * 1e-9;
      const gap = sum(LEVERS.map((l) => r.byLever[l])) - (r.totals.baselineMonthly - r.totals.finalMonthly);
      expect(Math.abs(gap), JSON.stringify(line)).toBeLessThan(tolerance);
      for (const s of r.lines[0].steps) {
        expect(s.saving, `${s.lever} ${JSON.stringify(line)}`).toBeGreaterThan(-tolerance);
        expect(s.costAfter).toBeGreaterThanOrEqual(0);
      }
      expect(r.lines[0].steps.map((s) => s.lever)).toEqual([...LEVERS]);
    }
  });
});

test("commitment is exactly 20% of the cost after batch, applied once and last", () => {
  const steps = runEngine([workedExample], testCatalogue).lines[0].steps;
  const batch = steps[3];
  const commitment = steps[4];
  expect([batch.lever, commitment.lever]).toEqual(["batch", "commitment"]);
  expect(commitment.saving).toBeCloseTo(batch.costAfter * 0.2, 10);
  expect(commitment.costAfter).toBeCloseTo(batch.costAfter * 0.8, 10);
});

test("totals for several lines equal the sum of each line on its own", () => {
  const rand = rng(7);
  const lines = Array.from({ length: 6 }, (_, i) => randomLine(rand, i));
  const all = runEngine(lines, catalogue).totals;
  const each = lines.map((l) => runEngine([l], catalogue).totals);
  expect(all.baselineMonthly).toBeCloseTo(sum(each.map((t) => t.baselineMonthly)), 4);
  expect(all.finalMonthly).toBeCloseTo(sum(each.map((t) => t.finalMonthly)), 4);
});

test("a model we have no price for is flagged and left out of the totals", () => {
  const r = runEngine([workedExample, { ...workedExample, id: "x", modelId: "gone" }], testCatalogue);
  expect(r.lines[1].status).toBe("unknown_model");
  expect(r.totals.baselineMonthly).toBeCloseTo(420, 10);
});

test("report bands switch at $50 and $1,000 a month", () => {
  expect([49.99, 50, 1000, 1000.01].map(bandFor)).toEqual(["efficient", "normal", "normal", "meterline"]);
});
