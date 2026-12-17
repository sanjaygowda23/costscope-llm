"use client";

import { useState } from "react";
import { Honeypot, send } from "./LeadForm";

export function AlertForm({ modelIds }: { modelIds: string[] }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setState("busy");
    setMessage("");
    const res = await send("/api/alerts", {
      email: String(data.get("email") ?? "").trim(),
      website: String(data.get("website") ?? ""),
      modelIds,
    });
    setState(res.ok ? "done" : "idle");
    if (!res.ok) setMessage(res.message);
  }

  if (state === "done") {
    return (
      <p role="status" className="mt-4 font-medium">
        You are on the list for price drops on these models.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="relative mt-4">
      <Honeypot />
      <label htmlFor="alert-email" className="mb-1 block font-medium">
        Email
      </label>
      <div className="flex flex-wrap gap-3">
        <input id="alert-email" name="email" type="email" required maxLength={254} autoComplete="email" className="field sm:max-w-80" />
        <button type="submit" className="btn" disabled={state === "busy"}>
          Tell me when prices drop
        </button>
      </div>
      <p role="alert" className="mt-2 font-medium text-error empty:hidden">
        {message}
      </p>
    </form>
  );
}
