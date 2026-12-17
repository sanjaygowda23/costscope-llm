"use client";

import { useEffect, useRef } from "react";
import { usd } from "@/lib/format";

/** Counts up to a dollar amount once. Screen readers and reduced-motion users get the final figure. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 300));
      el.textContent = usd(t === 1 ? value : value * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = usd(value);
    };
  }, [value]);
  return (
    <>
      <span aria-hidden="true" ref={ref}>
        {usd(value)}
      </span>
      <span className="sr-only">{usd(value)}</span>
    </>
  );
}
