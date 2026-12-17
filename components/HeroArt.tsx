/** The logo, enlarged to fill the screen: the scope ring. Decoration only. */
export function HeroArt({ quiet = false }: { quiet?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 200 200"
        fill="none"
        className={`absolute top-0 size-[70rem] max-w-none text-night-soft ${quiet ? "-right-80" : "left-1/2 -translate-x-1/2"}`}
      >
        <circle
          className="turn"
          cx="100"
          cy="100"
          r="92"
          stroke="currentColor"
          strokeWidth="5"
          strokeDasharray="0.5 2.711"
        />
        <circle cx="100" cy="100" r="78" stroke="currentColor" strokeWidth="5" />
        <path d="M100 12v26M100 162v26M12 100h26M162 100h26" stroke="currentColor" strokeWidth="5" />
      </svg>
    </div>
  );
}

/** The logo's falling bars, standing behind the demo. Decoration only. */
export function FallingBars() {
  return (
    <svg
      viewBox="0 0 120 60"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-1/2 h-[46rem] w-full fill-accent/40"
      aria-hidden="true"
    >
      <path d="M0 0h17v60H0zM25.75 15h17v45h-17zM51.5 27h17v33h-17zM77.25 37h17v23h-17zM103 45h17v15h-17z" />
    </svg>
  );
}
