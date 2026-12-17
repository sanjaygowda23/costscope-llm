"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { DraftLine } from "./workload";

const KEY = "costscope.lines.v1";
const EVENT = "costscope-lines";

// Used when the browser blocks storage, so the form still works for this visit.
let fallback: string | null = null;
let cachedRaw: string | null = null;
let cachedLines: DraftLine[] = [];

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? fallback;
  } catch {
    return fallback;
  }
}

function getSnapshot(): DraftLine[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const parsed: unknown = JSON.parse(raw ?? "[]");
      cachedLines = Array.isArray(parsed)
        ? parsed.filter((l): l is DraftLine => typeof l === "object" && l !== null && typeof l.id === "string")
        : [];
    } catch {
      cachedLines = [];
    }
  }
  return cachedLines;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

/** The workload lines, kept in localStorage. `undefined` while the server-rendered page loads. */
export function useStoredLines(): [DraftLine[] | undefined, (next: DraftLine[]) => void] {
  const lines = useSyncExternalStore<DraftLine[] | undefined>(subscribe, getSnapshot, () => undefined);
  const save = useCallback((next: DraftLine[]) => {
    const raw = JSON.stringify(next);
    fallback = raw;
    try {
      window.localStorage.setItem(KEY, raw);
    } catch {
      // Storage is blocked or full. The in-memory copy above is used instead.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [lines, save];
}
