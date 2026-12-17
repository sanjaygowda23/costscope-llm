"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MAX_INTAKE_CHARS, MAX_LINES, WorkloadSchema, type IntakeFailure, type IntakeResponse } from "@/lib/schema";
import { useStoredLines } from "@/lib/use-stored-lines";
import { blankLine, DEMO_LINES, EXAMPLE_LINES, tasksFromQuery, type DraftLine } from "@/lib/workload";
import { DescribeBox, SentenceBox, type Sentence } from "./Composer";
import { LineFields, LineSummary, type LineErrors } from "./LineFields";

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

/** The first problem with each field, by line id. */
function findErrors(lines: DraftLine[]): Record<string, LineErrors> {
  const found: Record<string, LineErrors> = {};
  const parsed = WorkloadSchema.safeParse(lines);
  for (const issue of parsed.error?.issues ?? []) {
    const [i, field] = issue.path;
    const line = lines[Number(i)];
    if (line && typeof field === "string") (found[line.id] ??= {})[field as keyof DraftLine] ??= issue.message;
  }
  return found;
}

/** The input box, then the full form once there is something to put in it. */
export function Workload({ aiEnabled }: { aiEnabled: boolean }) {
  const router = useRouter();
  const [stored, save] = useStoredLines();
  const [opened, setOpened] = useState(false);
  const sentenceId = useRef("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [folded, setFolded] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const ready = stored !== undefined;
  const lines = !ready ? [] : stored.length ? stored : startingLines();
  const open = opened || (ready && (stored.length > 0 || tasksFromQuery(window.location.search).length > 0));

  const update = (next: DraftLine[]) => {
    save(next);
    setErrors({});
  };

  const focusSoon = (selector: string) =>
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(selector)?.focus());

  function fold(line: DraftLine) {
    const problems = findErrors([line]);
    setErrors({ ...errors, [line.id]: problems[line.id] ?? {} });
    if (problems[line.id]) return focusSoon("[aria-invalid=true]");
    setFolded([...folded, line.id]);
    focusSoon(`[id="${line.id}-edit"]`);
  }

  function unfold(line: DraftLine) {
    setFolded(folded.filter((id) => id !== line.id));
    focusSoon(`[id="${line.id}-label"]`);
  }

  function addLine() {
    const problems = findErrors(lines);
    const next = blankLine();
    setFolded(lines.filter((l) => !problems[l.id]).map((l) => l.id));
    update([...lines, next]);
    focusSoon(`[id="${next.id}-label"]`);
  }

  function loadExample(example: DraftLine[]) {
    setFolded([]);
    update(example);
    showForm({ tone: "info", text: "This is an example. Change any field, or calculate it as it is." });
  }

  /** Without the AI helper: starts a line from the sentence, or updates the one it started before. */
  function startFrom(sentence: Sentence) {
    const known = lines.find((l) => l.id === sentenceId.current);
    const line = { ...(known ?? blankLine()), ...sentence };
    sentenceId.current = line.id;
    const others = stored?.length ? lines.filter((l) => l.id !== line.id) : [];
    update(known ? lines.map((l) => (l.id === line.id ? line : l)) : [...others, line].slice(-MAX_LINES));
    setFolded(others.filter((l) => !findErrors([l])[l.id]).map((l) => l.id));
    showForm({ tone: "info", text: "Good start. Add your average token counts to see the cost." });
  }

  function showForm(next: Notice | null) {
    setOpened(true);
    setNotice(next);
    // Waits for the form, which may not be on the page yet.
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "start" });
    });
  }

  async function describe(text: string) {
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
    setFolded([]);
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
    const next = findErrors(lines);
    setFolded(folded.filter((id) => !next[id]));
    setErrors(next);
    setNotice({ tone: "error", text: "Some fields need a value before we can calculate." });
    focusSoon("[aria-invalid=true]");
  }

  return (
    <div>
      <div className="mx-auto max-w-4xl">
        {aiEnabled ? (
          <DescribeBox busy={busy} ready={ready} onDescribe={describe} onManual={() => showForm(null)} />
        ) : (
          <SentenceBox ready={ready} onStart={startFrom} />
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="mr-1">Or try</span>
          {DEMO_LINES.map((line) => (
            <button
              key={line.id}
              type="button"
              disabled={!ready}
              onClick={() => loadExample([line])}
              className="btn-night"
            >
              {line.label}
            </button>
          ))}
        </div>
      </div>

      <section id="workloads" className="scroll-mt-4" aria-label="Your workloads">
        {open && (
          <div className="card mt-12 p-4 text-left sm:mt-16 sm:p-10">
            <form ref={formRef} onSubmit={calculate} noValidate>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-12 text-3xl outline-none sm:text-4xl">
                    Your workloads
                  </h2>
                  <p className="mt-3 max-w-xl">
                    Add one for each job you run. Your entries stay in this browser until you save a report.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-quiet"
                  disabled={!ready}
                  onClick={() => loadExample(EXAMPLE_LINES)}
                >
                  Load an example
                </button>
              </div>

              <div role="status">
                {notice && (
                  <p
                    className={`mb-6 rounded-2xl p-4 ${notice.tone === "error" ? "border-2 border-error" : "bg-panel"}`}
                  >
                    {notice.text}
                  </p>
                )}
              </div>

              <div className="grid content-start gap-4">
                {lines.map((line, i) =>
                  folded.includes(line.id) ? (
                    <LineSummary key={line.id} line={line} index={i} onEdit={() => unfold(line)} />
                  ) : (
                    <LineFields
                      key={line.id}
                      line={line}
                      index={i}
                      errors={errors[line.id] ?? {}}
                      onChange={(next) => update(lines.map((l) => (l.id === line.id ? next : l)))}
                      onRemove={lines.length > 1 ? () => update(lines.filter((l) => l.id !== line.id)) : null}
                      onDone={lines.length > 1 ? () => fold(line) : null}
                    />
                  ),
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button type="submit" className="btn" disabled={!ready}>
                  Scope my LLM costs
                </button>
                <button
                  type="button"
                  className="btn-quiet"
                  disabled={!ready || lines.length >= MAX_LINES}
                  onClick={addLine}
                >
                  Add a workload
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
