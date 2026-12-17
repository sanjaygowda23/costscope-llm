"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { AlertForm } from "@/components/AlertForm";
import { LeadForm } from "@/components/LeadForm";
import { Headline } from "@/components/report/Headline";
import { LeverChart } from "@/components/report/LeverChart";
import { LineBreakdown } from "@/components/report/LineBreakdown";
import { Method } from "@/components/report/Method";
import { catalogue } from "@/lib/catalogue";
import { runEngine } from "@/lib/engine/pipeline";
import { usd } from "@/lib/format";
import { WorkloadSchema } from "@/lib/schema";
import { useStoredLines } from "@/lib/use-stored-lines";

export function Results() {
  const [stored] = useStoredLines();
  const [wantsCall, setWantsCall] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const report = useMemo(() => {
    const parsed = WorkloadSchema.safeParse(stored);
    return parsed.success ? { lines: parsed.data, result: runEngine(parsed.data, catalogue) } : null;
  }, [stored]);

  if (stored === undefined) {
    return (
      <div className="page min-h-dvh py-12">
        <h1 className="text-4xl">Your results</h1>
        <p className="mt-4">Working out your costs.</p>
      </div>
    );
  }
  if (!report) {
    return (
      <div className="page min-h-dvh py-12">
        <h1 className="text-4xl">Tell us about a workload first</h1>
        <p className="mt-4">We need a model, a volume and token counts to work out your costs.</p>
        <Link href="/#workloads" className="btn mt-6">
          Go to the form
        </Link>
      </div>
    );
  }

  const { lines, result } = report;
  const { savingMonthly } = result.totals;

  function askForCall() {
    setWantsCall(true);
    emailRef.current?.focus({ preventScroll: true });
    emailRef.current?.scrollIntoView({ block: "center" });
  }

  return (
    <div className="page grid gap-16 py-12 *:min-w-0 sm:gap-24 sm:py-16">
      <div>
        <Headline result={result} />
        {result.band === "meterline" && (
          <div className="mt-8 bg-ink p-6 text-white sm:flex sm:items-center sm:justify-between sm:gap-8">
            <p className="text-xl">
              You could save {usd(savingMonthly)} a month. Talk to Meterline about making the switch and taking 20% off
              what is left.
            </p>
            <button type="button" className="btn mt-4 shrink-0 sm:mt-0" onClick={askForCall}>
              Book a 15-minute call
            </button>
          </div>
        )}
        {result.band === "efficient" && (
          <div className="mt-8 border border-line bg-panel p-6">
            <p>
              We found {usd(savingMonthly)} a month, which isn&apos;t worth a migration. Leave your email and we&apos;ll tell
              you if a price drop changes that.
            </p>
            <AlertForm modelIds={[...new Set(lines.map((l) => l.modelId))]} />
          </div>
        )}
        <p className="mt-6">
          <Link href="/#workloads" className="link">
            Change my workloads
          </Link>
        </p>
      </div>
      <LeverChart result={result} />
      <LineBreakdown lines={lines} result={result} />
      <Method result={result} />
      <section id="save" className="grid gap-6 border border-line bg-panel p-4 sm:p-6 md:grid-cols-[2fr_3fr] md:gap-12">
        <div>
          <h2 className="text-3xl">Save this report</h2>
          <p className="mt-3">Get a link you can send to your team. It opens without a login.</p>
        </div>
        <LeadForm lines={lines} wantsCall={wantsCall} onWantsCall={setWantsCall} emailRef={emailRef} />
      </section>
    </div>
  );
}
