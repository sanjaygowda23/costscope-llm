import { expect, test } from "vitest";
import { catalogue } from "./catalogue";
import { runEngine } from "./engine/pipeline";
import { toPublicReport } from "./report";
import type { WorkloadLine } from "./schema";
import { EXAMPLE_LINES } from "./workload";

test("a public report has no email, company, role or free-text labels", () => {
  const lines = EXAMPLE_LINES.map((l) => ({ ...l, label: "Acme Corp bot", email: "a@acme.test", company: "Acme", role: "CTO" }));
  const report = toPublicReport(lines as WorkloadLine[], runEngine(lines, catalogue));
  expect(JSON.stringify(report)).not.toMatch(/acme|cto|email|company|"role"/i);
  expect(report.lines.map((l) => l.label)).toEqual(["Chat", "Classification"]);
});
