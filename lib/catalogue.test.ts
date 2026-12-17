import { expect, test } from "vitest";
import { catalogue } from "./catalogue";
import rules from "./data/tier-rules.json";
import { TASK_TYPES } from "./schema";

const current = catalogue.models.filter((m) => !m.legacy);

test("every price has an https source and a checked-on date, and no id repeats", () => {
  for (const m of catalogue.models) {
    expect(m.sourceUrl).toMatch(/^https:\/\//);
    expect(m.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(m.inputPerM).toBeGreaterThan(0);
    if (m.cache) expect(m.cache.readPerM).toBeLessThan(m.inputPerM);
  }
  expect(new Set(catalogue.models.map((m) => m.id)).size).toBe(catalogue.models.length);
});

test("tiers.json matches the rule and the scores (run npm run data if this fails)", () => {
  const best = Math.max(...current.map((m) => m.indexScore ?? 0));
  for (const m of current) {
    for (const task of TASK_TYPES) {
      const { tier1, tier2 } = rules.tasks[task];
      const share = m.indexScore === null ? 0 : m.indexScore / best;
      const { tier, judgment } = catalogue.tiers[m.id][task];
      expect(tier, `${m.id} ${task}`).toBe(share >= tier1 ? 1 : share >= tier2 ? 2 : 3);
      expect(judgment).toBe(m.indexScore === null);
    }
  }
});
