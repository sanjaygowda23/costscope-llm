import { expect, test } from "vitest";
import { WorkloadSchema } from "./schema";
import { catalogue } from "./catalogue";
import { runEngine } from "./engine/pipeline";
import { DEMO_LINES, editLine, EXAMPLE_LINES, tasksFromQuery, type DraftLine } from "./workload";

test("a line stays valid after any field is edited, and the edited field stops being an estimate", () => {
  const start: DraftLine = { ...EXAMPLE_LINES[0], inferred: { modelId: true, taskType: true } };
  for (const field of Object.keys(EXAMPLE_LINES[0]) as (keyof DraftLine)[]) {
    const edited = editLine(start, field, start[field]);
    expect(WorkloadSchema.safeParse([edited]).success, field).toBe(true);
  }
  expect(editLine(start, "modelId", "openai/gpt-4o").inferred).toEqual({ taskType: true });
});

test("shared links can only preset known tasks", () => {
  expect(tasksFromQuery("?tasks=rag,chat,rag,<script>")).toEqual(["rag", "chat"]);
  expect(tasksFromQuery("")).toEqual([]);
});

test("every home page example is valid, priced and saves money", () => {
  expect(WorkloadSchema.safeParse(DEMO_LINES).success).toBe(true);
  for (const line of runEngine(DEMO_LINES, catalogue).lines) {
    expect(line.status).toBe("ok");
    expect(line.finalMonthly).toBeLessThan(line.baselineMonthly);
  }
});
