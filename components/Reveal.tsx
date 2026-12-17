"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Lifts its content into place once, on the way into view. Nothing is hidden beforehand, so it never depends on script. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Content already on screen stays put.
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      el.animate(
        [
          { opacity: 0, transform: "translateY(32px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 300, delay, easing: "ease-out", fill: "backwards" },
      );
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, [delay]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
