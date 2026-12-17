"use client";

import Link from "next/link";
import { useState, type Ref } from "react";
import { SPEND_BANDS, SPEND_LABELS, type WorkloadLine } from "@/lib/schema";

type Props = {
  lines: WorkloadLine[];
  wantsCall: boolean;
  onWantsCall: (next: boolean) => void;
  emailRef: Ref<HTMLInputElement>;
};

type State = { step: "idle" | "busy" } | { step: "error"; message: string } | { step: "done"; slug: string; emailed: boolean };

/** Posts JSON and returns a message to show on failure. */
export async function send<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return data.ok ? { ok: true, data } : { ok: false, message: data.message };
  } catch {
    return { ok: false, message: "We could not reach the server. Check your connection and try again." };
  }
}

/** Hidden from people. A bot that fills it in is rejected by the server. */
export function Honeypot() {
  return (
    <div className="absolute -left-[9999px]" aria-hidden="true">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function Saved({ slug, emailed, wantsCall }: { slug: string; emailed: boolean; wantsCall: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/r/${slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false); // The link is on screen, so it can still be copied by hand.
    }
  };
  return (
    <div role="status">
      <p className="text-xl font-semibold">Your report is saved.</p>
      <p className="mt-2">
        {emailed ? "We have emailed you the link." : "We could not send the email, so copy this link to keep your report."}
        {wantsCall && " We have also noted that you want a call."}
      </p>
      <p className="mt-2">
        <Link className="link break-all" href={`/r/${slug}`}>
          {url}
        </Link>
      </p>
      <button type="button" className="btn mt-4" onClick={copy}>
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}

export function LeadForm({ lines, wantsCall, onWantsCall, emailRef }: Props) {
  const [state, setState] = useState<State>({ step: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim() || undefined;
    setState({ step: "busy" });
    const res = await send<{ slug: string; emailed: boolean }>("/api/report", {
      lines,
      lead: {
        email: text("email"),
        company: text("company"),
        role: text("role"),
        spendBand: text("spendBand"),
        wantsCall,
        website: text("website"),
      },
    });
    setState(res.ok ? { step: "done", slug: res.data.slug, emailed: res.data.emailed } : { step: "error", message: res.message });
  }

  if (state.step === "done") return <Saved slug={state.slug} emailed={state.emailed} wantsCall={wantsCall} />;

  return (
    <form onSubmit={submit} className="relative">
      <Honeypot />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="mb-1 block font-medium">Email</label>
          <input ref={emailRef} id="email" name="email" type="email" required maxLength={254} autoComplete="email" className="field" />
        </div>
        <div>
          <label htmlFor="company" className="mb-1 block font-medium">Company (optional)</label>
          <input id="company" name="company" type="text" maxLength={100} autoComplete="organization" className="field" />
        </div>
        <div>
          <label htmlFor="role" className="mb-1 block font-medium">Role (optional)</label>
          <input id="role" name="role" type="text" maxLength={100} autoComplete="organization-title" className="field" />
        </div>
        <div>
          <label htmlFor="spendBand" className="mb-1 block font-medium">Monthly spend (optional)</label>
          <select id="spendBand" name="spendBand" className="field-select" defaultValue="">
            <option value="">Prefer not to say</option>
            {SPEND_BANDS.map((b) => (
              <option key={b} value={b}>{SPEND_LABELS[b]}</option>
            ))}
          </select>
        </div>
      </div>
      <label className="mt-4 flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-5 accent-accent" checked={wantsCall} onChange={(e) => onWantsCall(e.target.checked)} />
        I want a 15-minute call about committed capacity
      </label>
      <button type="submit" className="btn mt-3" disabled={state.step === "busy"}>
        {state.step === "busy" ? "Saving" : "Save and email my report"}
      </button>
      <p className="mt-3 text-sm text-muted">
        We&apos;ll email you this report. No spam. The shared link never shows your email, company, role or workload names.
      </p>
      <p role="alert" className="mt-2 font-medium text-error empty:hidden">
        {state.step === "error" ? state.message : ""}
      </p>
    </form>
  );
}
