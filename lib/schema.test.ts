import { describe, expect, test } from "vitest";
import { parseIntake, resolveModel } from "./intake";
import { OUTPUT_JSON_SCHEMA } from "./prompt";

const line = {
  label: "Support bot",
  modelId: "openai/gpt-4o",
  requestsPerMonth: 40000,
  avgInputTokens: 1500,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.6,
  batchableShare: 0,
  inferred: ["avgInputTokens", "avgOutputTokens"],
};
const reply = (over: object = {}) => JSON.stringify({ lines: [{ ...line, ...over }] });

test("valid LLM JSON becomes a form line with its estimated fields marked", () => {
  const out = parseIntake(reply())!;
  expect(out.lines[0]).toMatchObject({ modelId: "openai/gpt-4o", requestsPerMonth: 40000 });
  expect(out.lines[0].inferred).toEqual({ avgInputTokens: true, avgOutputTokens: true });
});

describe("bad LLM output is rejected", () => {
  test.each([
    ["not JSON", "Sure! Here is your JSON:"],
    ["empty text", ""],
    ["no workloads found", '{"lines":[]}'],
    ["missing field", JSON.stringify({ lines: [{ ...line, taskType: undefined }] })],
    ["unknown task type", reply({ taskType: "poetry" })],
    ["negative tokens", reply({ avgInputTokens: -5 })],
    ["share above 1", reply({ cachedPrefixShare: 60 })],
    ["number sent as text", reply({ requestsPerMonth: "40k" })],
    ["more than 10 lines", JSON.stringify({ lines: Array(11).fill(line) })],
  ])("%s", (_name, text) => expect(parseIntake(text)).toBeNull());
});

test("unlisted model names map to an allowed id and are marked as estimated", () => {
  expect(resolveModel("gpt-4o")).toEqual({ id: "openai/gpt-4o", match: "exact" });
  expect(resolveModel("Claude Haiku")).toMatchObject({ match: "close" });
  expect(resolveModel("Claude Haiku").id).toContain("haiku");

  const out = parseIntake(reply({ modelId: "Cohere Command", inferred: [] }))!;
  expect(out.lines[0].inferred?.modelId).toBe(true);
  expect(out.notes).toHaveLength(1);
});

test("provider schema meets strict mode: every field required, no extra fields", () => {
  const item = (OUTPUT_JSON_SCHEMA as any).properties.lines.items; // eslint-disable-line @typescript-eslint/no-explicit-any
  expect(item.additionalProperties).toBe(false);
  expect([...item.required].sort()).toEqual(Object.keys(item.properties).sort());
});
