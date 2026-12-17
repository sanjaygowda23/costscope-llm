"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MAX_INTAKE_CHARS, MAX_LINES, WorkloadSchema, type IntakeFailure, type IntakeResponse } from "@/lib/schema";
import { useStoredLines } from "@/lib/use-stored-lines";
import { blankLine, EXAMPLE_LINES, tasksFromQuery, type DraftLine } from "@/lib/workload";
import { LineFields, type LineErrors } from "./LineFields";

const MANUAL = "Fill in the form below; your results are calculated the same way.";
const FAILURES: Record<IntakeFailure, string> = {
  too_long: `That description is over ${MAX_INTAKE_CHARS.toLocaleString("en-US")} characters. Shorten it, or fill in the form below.`,
  rate_limited: `You have used the AI helper a lot in a short time. ${MANUAL}`,
  cap_reached: `Our AI helper has hit today's limit. ${MANUAL}`,
  ai_off: `Our AI helper is off right now. ${MANUAL}`,
  timeout: `Our AI helper took too long. ${MANUAL}`,
  invalid_output: `We could not find an LLM workload in that text. Add the model and rough volume, or fill in the form below.`,
  provider_error: `Our AI helper is not responding. ${MANUAL}`,
};

type Notice = { tone: "error" | "info"; text: string };

/** Starting lines for a new visitor, or one who followed a shared report's link. */
function startingLines(): DraftLine[] {
  const tasks = tasksFromQuery(window.location.search);
  return tasks.length ? tasks.map((t, i) => blankLine(t, `start-${i + 1}`)) : [blankLine("chat", "start-1")];
}

export function Workload({ aiEnabled }: { aiEnabled: boolean }) {
  const router = useRouter();
  const [stored, save] = useStoredLines();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const ready = stored !== undefined;
  const lines = !ready ? [] : stored.length ? stored : startingLines();

  const update = (next: DraftLine[]) => {
    save(next);
    setErrors({});
  };

  function showForm(next: Notice | null) {
    setNotice(next);
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ block: "start" });
  }

  async function describe(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice(null);
    let result: IntakeResponse;
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(28_000),
      });
      result = await res.json();
    } catch {
      result = { ok: false, reason: "provider_error" };
    }
    setBusy(false);
    if (!result.ok) return showForm({ tone: "error", text: FAILURES[result.reason] ?? FAILURES.provider_error });
    update(result.lines);
    const n = result.lines.length;
    showForm({
      tone: "info",
      text: [
        `We found ${n} workload${n === 1 ? "" : "s"}. Check the fields marked "estimated": they were not in your description.`,
        ...result.notes,
      ].join(" "),
    });
  }

  function calculate(e: React.FormEvent) {
    e.preventDefault();
    const parsed = WorkloadSchema.safeParse(lines);
    if (parsed.success) {
      save(lines);
      router.push("/results");
      return;
    }
    const next: Record<string, LineErrors> = {};
    for (const issue of parsed.error.issues) {
      const [i, field] = issue.path;
      const line = lines[Number(i)];
      if (line && typeof field === "string") (next[line.id] ??= {})[field as keyof DraftLine] ??= issue.message;
    }
    setErrors(next);
    setNotice({ tone: "error", text: "Some fields need a value before we can calculate." });
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
  }

  return (
    <div>
      {aiEnabled && (
        <form onSubmit={describe} className="mb-16 border border-line bg-panel p-4 sm:p-6">
          <label htmlFor="describe" className="mb-2 block text-xl font-semibold tracking-tight">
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
            placeholder="Our support bot handles 40k chats a month on GPT-4o with a long system prompt, and a nightly job tags 200k tickets a month."
            className="field"
          />
          <p id="describe-hint" className="mt-1 text-sm text-muted">
            This text goes to an AI provider to fill in the form. Leave out customer data and secrets.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" className="btn" disabled={busy || !ready}>
              {busy ? "Reading your description" : "Fill in the form for me"}
            </button>
            <button type="button" className="btn-quiet" onClick={() => showForm(null)}>
              Fill in manually
            </button>
          </div>
        </form>
      )}

      <form ref={formRef} onSubmit={calculate} noValidate>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-6 text-3xl outline-none">
              Your workloads
            </h2>
            <p className="mt-2 text-muted">Add one for each job you run. Your entries stay in this browser until you save a report.</p>
          </div>
          <button type="button" className="btn-quiet" disabled={!ready} onClick={() => update(EXAMPLE_LINES)}>
            Load an example
          </button>
        </div>

        <div role="status">
          {notice && (
            <p className={`mb-6 border-l-4 bg-panel p-4 ${notice.tone === "error" ? "border-error" : "border-accent"}`}>
              {notice.text}
            </p>
          )}
        </div>

        <div className="grid min-h-[32rem] content-start gap-6 sm:min-h-80">
          {lines.map((line, i) => (
            <LineFields
              key={line.id}
              line={line}
              index={i}
              errors={errors[line.id] ?? {}}
              onChange={(next) => update(lines.map((l) => (l.id === line.id ? next : l)))}
              onRemove={lines.length > 1 ? () => update(lines.filter((l) => l.id !== line.id)) : null}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" className="btn" disabled={!ready}>
            Scope my LLM costs
          </button>
          <button
            type="button"
            className="btn-quiet"
            disabled={!ready || lines.length >= MAX_LINES}
            onClick={() => update([...lines, blankLine()])}
          >
            Add a workload
          </button>
        </div>
      </form>
    </div>
  );
}
