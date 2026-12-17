"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { AlertForm } from "@/components/AlertForm";
import { HeroArt } from "@/components/HeroArt";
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
      <div className="page min-h-dvh py-16 sm:py-24">
        <h1 className="text-4xl">Your results</h1>
        <p className="mt-4">Working out your costs.</p>
      </div>
    );
  }
  if (!report) {
    return (
      <div className="page min-h-dvh py-16 sm:py-24">
        <h1 className="text-4xl">Tell us about a workload first</h1>
        <p className="mt-4">We need a model, a volume and token counts to work out your costs.</p>
        <Link href="/#start" className="btn mt-6">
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
    <>
      <div className="on-night relative overflow-hidden">
        <HeroArt quiet />
        <div className="page relative pt-10 pb-40 sm:pt-16 sm:pb-52">
          <Headline result={result} />
          {result.band === "meterline" && (
            <p className="mt-8 max-w-2xl text-xl sm:text-2xl">
              Talk to Meterline about making the switch and taking 20% off what is left.
            </p>
          )}
          {result.band === "efficient" && (
            <div className="card mt-10 p-5 sm:p-8">
              <p>
                We found {usd(savingMonthly)} a month, which isn&apos;t worth a migration. Leave your email and
                we&apos;ll tell you if a price drop changes that.
              </p>
              <AlertForm modelIds={[...new Set(lines.map((l) => l.modelId))]} />
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            {result.band === "meterline" && (
              <button type="button" className="btn-light" onClick={askForCall}>
                Book a 15-minute call
              </button>
            )}
            <a href="#save" className="btn-night">
              Save this report
            </a>
            <Link href="/#workloads" className="btn-night">
              Change my workloads
            </Link>
          </div>
        </div>
      </div>
      <div className="page relative -mt-24 grid gap-16 *:min-w-0 sm:-mt-32 sm:gap-28">
        <LeverChart result={result} />
        <LineBreakdown lines={lines} result={result} />
        <Method result={result} />
        <section
          id="save"
          className="grid scroll-mt-6 gap-8 rounded-3xl bg-panel p-5 sm:p-12 md:grid-cols-[2fr_3fr] md:gap-16"
        >
          <div>
            <h2 className="text-3xl tracking-tighter sm:text-5xl">Save this report</h2>
            <p className="mt-3">Get a link you can send to your team. It opens without a login.</p>
          </div>
          <LeadForm lines={lines} wantsCall={wantsCall} onWantsCall={setWantsCall} emailRef={emailRef} />
        </section>
      </div>
    </>
  );
}
