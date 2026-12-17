"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Draws the bars inside it once, when they first come into view. They are never hidden, so nothing is lost without script. */
export function BarsIn({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        el.querySelectorAll(".bar").forEach((bar, i) =>
          bar.animate([{ transform: "scaleX(0)" }, { transform: "none" }], {
            duration: 300,
            delay: i * 50,
            easing: "ease-out",
            fill: "backwards",
          }),
        );
      },
      { threshold: 0.2 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return <div ref={ref}>{children}</div>;
}
