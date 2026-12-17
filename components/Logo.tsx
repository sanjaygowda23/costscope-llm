export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="23" stroke="currentColor" strokeWidth="5" />
      <path d="M32 2v10M32 52v10M2 32h10M52 32h10" stroke="currentColor" strokeWidth="5" />
      <path d="M20 20h7v24h-7zM28.5 27h7v17h-7zM37 34h7v10h-7z" className="fill-accent" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-medium tracking-tight">
      <Mark className="size-7" />
      <span>
        Cost<span className="text-accent">Scope</span>
      </span>
    </span>
  );
}
