import { TASK_TYPES, type TaskType, type WorkloadLine } from "./schema";

/** A line being edited. Numbers are null while the box is empty. */
export type DraftLine = Omit<
  WorkloadLine,
  "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens" | "cachedPrefixShare" | "batchableShare"
> & {
  requestsPerMonth: number | null;
  avgInputTokens: number | null;
  avgOutputTokens: number | null;
  cachedPrefixShare: number | null;
  batchableShare: number | null;
};

export const newId = () => Math.random().toString(36).slice(2, 10);

export const blankLine = (taskType: TaskType = "chat", id = newId()): DraftLine => ({
  id,
  label: "",
  modelId: "",
  requestsPerMonth: null,
  avgInputTokens: null,
  avgOutputTokens: null,
  taskType,
  quality: "good_enough",
  cachedPrefixShare: 0,
  batchableShare: 0,
});

/** Changes one field. An edited field has been checked by the user, so it stops being an estimate. */
export function editLine<K extends keyof DraftLine>(line: DraftLine, field: K, value: DraftLine[K]): DraftLine {
  const inferred = Object.fromEntries(Object.entries(line.inferred ?? {}).filter(([name]) => name !== field));
  return { ...line, [field]: value, inferred };
}

export const EXAMPLE_LINES: WorkloadLine[] = [
  {
    id: "example-1",
    label: "Support bot",
    modelId: "anthropic/claude-sonnet-4-6",
    requestsPerMonth: 120000,
    avgInputTokens: 3000,
    avgOutputTokens: 350,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0.6,
    batchableShare: 0,
  },
  {
    id: "example-2",
    label: "Nightly ticket tagging",
    modelId: "openai/gpt-4o",
    requestsPerMonth: 300000,
    avgInputTokens: 500,
    avgOutputTokens: 20,
    taskType: "classification",
    quality: "good_enough",
    cachedPrefixShare: 0.3,
    batchableShare: 1,
  },
];

/** One-click examples on the home page. The first two together are EXAMPLE_LINES. */
export const DEMO_LINES: WorkloadLine[] = [
  ...EXAMPLE_LINES,
  {
    id: "example-3",
    label: "Code assistant",
    modelId: "anthropic/claude-opus-4-8",
    requestsPerMonth: 60000,
    avgInputTokens: 6000,
    avgOutputTokens: 900,
    taskType: "codegen",
    quality: "frontier",
    cachedPrefixShare: 0.7,
    batchableShare: 0,
  },
  {
    id: "example-4",
    label: "Docs search",
    modelId: "openai/gpt-4.1",
    requestsPerMonth: 200000,
    avgInputTokens: 4000,
    avgOutputTokens: 250,
    taskType: "rag",
    quality: "good_enough",
    cachedPrefixShare: 0.4,
    batchableShare: 0,
  },
];

/** Reads ?tasks=chat,rag from a shared report's "run your own" link. */
export function tasksFromQuery(search: string): TaskType[] {
  const wanted = (new URLSearchParams(search).get("tasks") ?? "").split(",");
  return [...new Set(wanted)].filter((t): t is TaskType => (TASK_TYPES as readonly string[]).includes(t)).slice(0, 5);
}
