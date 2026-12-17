import { expect, test } from "vitest";
import { catalogue } from "../catalogue";
import { TASK_TYPES } from "../schema";
import { tierOf } from "./downgrade";
import { big, makeCatalogue, model, testCatalogue, workedExample } from "./fixtures";
import { runEngine } from "./pipeline";

const pick = (line: Partial<typeof workedExample>, cat = testCatalogue) =>
  runEngine([{ ...workedExample, ...line }], cat).lines[0];

test("picks the cheapest model whose tier meets the quality need, never a lower tier", () => {
  expect(pick({ quality: "good_enough" }).recommendedModelId).toBe("mid"); // "small" is cheaper but tier 3
  expect(pick({ quality: "cheapest" }).recommendedModelId).toBe("small");
});

test("frontier never goes below tier 1 on the real catalogue, and never routes", () => {
  for (const taskType of TASK_TYPES) {
    for (const m of catalogue.models.filter((x) => !x.legacy && tierOf(catalogue, x.id, taskType) === 1)) {
      const r = pick({ taskType, quality: "frontier", modelId: m.id }, catalogue);
      expect(tierOf(catalogue, r.recommendedModelId, taskType)).toBe(1);
      expect(r.routedModelId).toBeNull();
    }
  }
});

test("keeps the current model when it is already the cheapest that qualifies", () => {
  const r = pick({ modelId: "mid" });
  expect(r.recommendedModelId).toBe("mid");
  expect(r.steps[0].saving).toBe(0);
  expect(r.reason).toContain("Stay on mid");
});

test("never recommends an older model or one whose context window is too small", () => {
  const cat = makeCatalogue([
    [big, 1],
    [model("old", 0.1, 0.1, { legacy: true }), 1],
    [model("tiny", 0.1, 0.1, { contextTokens: 1_000 }), 1],
  ]);
  const r = pick({ quality: "frontier" }, cat);
  expect(r.recommendedModelId).toBe("big");
  expect(r.alternatives).toEqual([]);
});

test("when two models cost the same, the higher index score wins", () => {
  const cat = makeCatalogue([
    [big, 1],
    [model("weaker", 0.1, 0.1, { indexScore: 28 }), 2],
    [model("stronger", 0.1, 0.1, { indexScore: 37 }), 2],
  ]);
  expect(pick({}, cat).recommendedModelId).toBe("stronger");
});
