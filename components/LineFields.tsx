"use client";

import type { ReactNode } from "react";
import { catalogue, modelName, PROVIDER_NAMES } from "@/lib/catalogue";
import {
  QUALITY_LABELS,
  QUALITY_NEEDS,
  TASK_LABELS,
  TASK_TYPES,
  type InferableField,
  type QualityNeed,
  type TaskType,
} from "@/lib/schema";
import { num } from "@/lib/format";
import { editLine, type DraftLine } from "@/lib/workload";

export type LineErrors = Partial<Record<keyof DraftLine, string>>;

type Props = {
  line: DraftLine;
  index: number;
  errors: LineErrors;
  onChange: (next: DraftLine) => void;
  onRemove: (() => void) | null;
  /** Folds the card. Null when there is only one workload. */
  onDone: (() => void) | null;
};

/** Every priced model, grouped by provider. */
export const modelOptions = Object.entries(PROVIDER_NAMES).map(([provider, name]) => {
  const models = catalogue.models.filter((m) => m.provider === provider);
  return (
    <optgroup key={provider} label={name}>
      {models.map((m) => (
        <option key={m.id} value={m.id}>
          {m.name}
          {m.legacy ? " (older)" : ""}
        </option>
      ))}
    </optgroup>
  );
});

const toPercent = (share: number | null) => (share === null ? "" : String(Math.round(share * 10000) / 100));

function Group({ title, columns, children }: { title: string; columns: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line py-6 lg:grid lg:grid-cols-[10rem_1fr] lg:gap-x-8">
      <legend className="float-left mb-4 w-full font-semibold lg:mb-0 lg:w-40">{title}</legend>
      <div className={`clear-left grid gap-x-4 gap-y-5 lg:col-start-2 ${columns}`}>{children}</div>
    </fieldset>
  );
}

/** A finished workload, folded to one line. */
export function LineSummary({ line, index, onEdit }: { line: DraftLine; index: number; onEdit: () => void }) {
  const name = line.label.trim() || `Workload ${index + 1}`;
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line p-4 sm:px-8">
      <div className="min-w-0">
        <h3 className="text-xl">{name}</h3>
        <p className="mt-1">
          {modelName(line.modelId)}, {num(line.requestsPerMonth ?? 0)} requests a month, {num(line.avgInputTokens ?? 0)}{" "}
          tokens in and {num(line.avgOutputTokens ?? 0)} out
        </p>
      </div>
      <button type="button" id={`${line.id}-edit`} onClick={onEdit} className="link min-h-11 cursor-pointer px-2">
        Edit<span className="sr-only"> {name}</span>
      </button>
    </div>
  );
}

export function LineFields({ line, index, errors, onChange, onRemove, onDone }: Props) {
  const id = (field: string) => `${line.id}-${field}`;
  const guessed = Object.values(line.inferred ?? {}).some(Boolean);

  const set = <K extends keyof DraftLine>(field: K, value: DraftLine[K]) => onChange(editLine(line, field, value));

  const wrap = (field: keyof DraftLine, label: string, control: ReactNode, hint?: string, className = "") => (
    <div className={`flex min-w-0 flex-col ${className}`}>
      <label htmlFor={id(field)} className="mb-1 font-medium">
        {label}
        {line.inferred?.[field as InferableField] && (
          <span className="ml-2 rounded-full border border-field px-2 text-sm font-normal whitespace-nowrap">estimated</span>
        )}
      </label>
      {control}
      {hint && (
        <p id={id(`${field}-hint`)} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {errors[field] && (
        <p id={id(`${field}-error`)} className="mt-1 text-sm font-medium text-error">
          {errors[field]}
        </p>
      )}
    </div>
  );

  const aria = (field: keyof DraftLine, hasHint = false) => ({
    id: id(field),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby":
      [
        hasHint && id(`${field}-hint`),
        line.inferred?.[field as InferableField] && id("guessed"),
        errors[field] && id(`${field}-error`),
      ]
        .filter(Boolean)
        .join(" ") || undefined,
  });

  const count = (
    field: "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens",
    label: string,
    placeholder: string,
    hint?: string,
  ) =>
    wrap(
      field,
      label,
      <input
        {...aria(field, Boolean(hint))}
        type="number"
        inputMode="numeric"
        min={1}
        step={1}
        placeholder={placeholder}
        className="field"
        value={line[field] ?? ""}
        onChange={(e) => set(field, e.target.value === "" ? null : Number(e.target.value))}
      />,
      hint,
    );

  const percent = (field: "cachedPrefixShare" | "batchableShare", label: string, hint: string) =>
    wrap(
      field,
      label,
      <input
        {...aria(field, true)}
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step="any"
        className="field"
        value={toPercent(line[field])}
        onChange={(e) => set(field, e.target.value === "" ? null : Number(e.target.value) / 100)}
      />,
      hint,
    );

  return (
    <fieldset className="rounded-2xl border border-line px-4 sm:px-8">
      <legend className="sr-only">Workload {index + 1}</legend>
      <div className="flex min-h-18 items-center justify-between gap-4">
        <h3 className="text-2xl">{line.label.trim() || `Workload ${index + 1}`}</h3>
        {onRemove && (
          <button type="button" onClick={onRemove} className="link min-h-11 cursor-pointer px-2">
            Remove<span className="sr-only"> workload {index + 1}</span>
          </button>
        )}
      </div>
      {guessed && (
        <p id={id("guessed")} className="mb-6 max-w-2xl">
          Fields marked &quot;estimated&quot; were not in your description, so the AI helper filled in a likely value.
          Correct any that look wrong.
        </p>
      )}
      <Group title="What you run" columns="sm:grid-cols-2">
        {wrap(
          "label",
          "Name (optional)",
          <input
            {...aria("label")}
            type="text"
            maxLength={60}
            placeholder="Support bot"
            autoComplete="off"
            className="field"
            value={line.label}
            onChange={(e) => set("label", e.target.value)}
          />,
        )}
        {wrap(
          "modelId",
          "Current model",
          <select
            {...aria("modelId")}
            className="field-select"
            value={line.modelId}
            onChange={(e) => set("modelId", e.target.value)}
          >
            <option value="">Choose a model</option>
            {modelOptions}
          </select>,
        )}
        {wrap(
          "taskType",
          "Task",
          <select
            {...aria("taskType")}
            className="field-select"
            value={line.taskType}
            onChange={(e) => set("taskType", e.target.value as TaskType)}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>,
        )}
        {wrap(
          "quality",
          "Quality you need",
          <select
            {...aria("quality")}
            className="field-select"
            value={line.quality}
            onChange={(e) => set("quality", e.target.value as QualityNeed)}
          >
            {QUALITY_NEEDS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABELS[q]}
              </option>
            ))}
          </select>,
        )}
      </Group>
      <Group title="How much" columns="sm:grid-cols-3">
        {count("requestsPerMonth", "Requests a month", "40000")}
        {count("avgInputTokens", "Input tokens", "1500", "Average per request")}
        {count("avgOutputTokens", "Output tokens", "300", "Average, with any reasoning tokens")}
      </Group>
      <Group title="What can cost less" columns="sm:grid-cols-2">
        {percent("cachedPrefixShare", "Repeated input %", "Same start every time, like a system prompt")}
        {percent("batchableShare", "Can wait %", "Requests that can take up to 24 hours")}
      </Group>
      {onDone && (
        <div className="border-t border-line py-4 text-right">
          <button type="button" className="btn-quiet" onClick={onDone}>
            Done<span className="sr-only"> with workload {index + 1}</span>
          </button>
        </div>
      )}
    </fieldset>
  );
}
