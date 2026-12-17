import { describe, expect, it } from "vitest";
import { catalogue } from "./catalogue";
import { runEngine } from "./engine/pipeline";
import { billSteps, needsZoom } from "./steps";
import { EXAMPLE_LINES } from "./workload";

describe("billSteps", () => {
  const result = runEngine(EXAMPLE_LINES, catalogue);
  const steps = billSteps(result);

  it("starts at today's bill and ends at the optimised one", () => {
    expect(steps[0].left + steps[0].saving).toBeCloseTo(result.totals.baselineMonthly, 6);
    expect(steps.at(-1)!.left).toBeCloseTo(result.totals.finalMonthly, 6);
  });

  it("zooms only when the first lever leaves a sliver", () => {
    expect(needsZoom(result.totals.baselineMonthly, steps)).toBe(true);
    expect(needsZoom(100, [{ lever: "downgrade", saving: 10, left: 90 }])).toBe(false);
    expect(needsZoom(0, [{ lever: "downgrade", saving: 0, left: 0 }])).toBe(false);
  });
});
