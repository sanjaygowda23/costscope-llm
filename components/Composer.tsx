"use client";

import { useState } from "react";
import { MAX_INTAKE_CHARS, TASK_LABELS, TASK_TYPES, type TaskType } from "@/lib/schema";
import { modelOptions } from "./LineFields";

const BOX = "rounded-3xl bg-white p-4 text-left text-ink sm:p-6";

type DescribeProps = { busy: boolean; ready: boolean; onDescribe: (text: string) => void; onManual: () => void };

/** One box for a plain-English description. The AI helper turns it into form fields. */
export function DescribeBox({ busy, ready, onDescribe, onManual }: DescribeProps) {
  const [text, setText] = useState("");
  return (
    <form
      className={`${BOX} outline-mint focus-within:outline-4`}
      onSubmit={(e) => {
        e.preventDefault();
        onDescribe(text);
      }}
    >
      <label htmlFor="describe" className="block font-semibold">
        Describe your workload
      </label>
      <textarea
        id="describe"
        required
        rows={3}
        maxLength={MAX_INTAKE_CHARS}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-describedby="describe-hint"
        placeholder="Our support bot handles 40k chats a month on GPT-4o with a long system prompt, and a nightly job tags 200k tickets."
        className="mt-2 block w-full resize-none text-lg outline-none placeholder:text-muted sm:text-xl"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="submit" className="btn max-sm:w-full" disabled={busy || !ready} aria-busy={busy}>
          {busy ? "Reading your description" : "Fill in the form for me"}
        </button>
        <button type="button" className="btn-quiet max-sm:w-full" onClick={onManual}>
          Fill in manually
        </button>
      </div>
      <p id="describe-hint" className="mt-3 text-sm text-muted">
        This text goes to an AI provider to fill in the form. Leave out customer data and secrets.
      </p>
    </form>
  );
}

export type Sentence = { taskType: TaskType; modelId: string; requestsPerMonth: number };

const BLANK = "min-h-12 max-w-full field-sizing-content rounded-xl bg-panel px-3 font-semibold text-accent-dark hover:bg-line";

/** The same start without AI: a sentence with three blanks. */
export function SentenceBox({ ready, onStart }: { ready: boolean; onStart: (sentence: Sentence) => void }) {
  const [taskType, setTask] = useState<TaskType>("chat");
  const [modelId, setModel] = useState("openai/gpt-4o");
  const [requests, setRequests] = useState("40000");
  return (
    <form
      className={`${BOX} [&_:focus-visible]:outline-accent`}
      onSubmit={(e) => {
        e.preventDefault();
        onStart({ taskType, modelId, requestsPerMonth: Number(requests) });
      }}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 text-xl font-medium tracking-tight sm:text-2xl">
        <span>We run</span>
        <select
          aria-label="Task"
          className={`${BLANK} cursor-pointer`}
          value={taskType}
          onChange={(e) => setTask(e.target.value as TaskType)}
        >
          {TASK_TYPES.map((t) => (
            <option key={t} value={t}>
              {TASK_LABELS[t]}
            </option>
          ))}
        </select>
        <span>on</span>
        <select
          aria-label="Model you use today"
          className={`${BLANK} cursor-pointer`}
          value={modelId}
          onChange={(e) => setModel(e.target.value)}
        >
          {modelOptions}
        </select>
        <span>with</span>
        <input
          aria-label="Monthly requests"
          type="number"
          inputMode="numeric"
          required
          min={1}
          max={1e9}
          step={1}
          className={`${BLANK} min-w-28`}
          value={requests}
          onChange={(e) => setRequests(e.target.value)}
        />
        <span>requests a month.</span>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <button type="submit" className="btn max-sm:w-full" disabled={!ready}>
          Scope this workload
        </button>
        <p className="text-sm text-muted">Next, add your token counts. No email needed.</p>
      </div>
    </form>
  );
}
