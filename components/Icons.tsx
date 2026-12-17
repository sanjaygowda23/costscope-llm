/** Read out as "to", as in "$2,145 to $38.76". */
export function Arrow({ className = "" }: { className?: string }) {
  return (
    <>
      <svg
        viewBox="0 0 32 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className={`h-[0.5em] w-[1em] shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path d="M0 8h30M23 1l7 7-7 7" />
      </svg>
      <span className="sr-only"> to </span>
    </>
  );
}

/** A plus that becomes a minus when the surrounding <details className="group"> is open. */
export function Toggle() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="size-4 shrink-0 text-accent"
      aria-hidden="true"
    >
      <path d="M1 8h14" />
      <path d="M8 1v14" className="origin-center transition-transform duration-200 ease-out group-open:scale-y-0" />
    </svg>
  );
}
