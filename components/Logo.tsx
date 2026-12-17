/** The scope ring and three falling bars from the brand kit (public/costscope-icon.svg), in the text colour. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="3 3 58 58" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="4" />
      <path d="M32 5v9M32 50v9M5 32h9M50 32h9" stroke="currentColor" strokeWidth="4" />
      <path d="M20 24h6v18h-6zM29 30h6v12h-6zM38 36h6v6h-6z" fill="currentColor" />
    </svg>
  );
}

/**
 * One colour, like the brand kit's white version, because it only sits on dark fields.
 * The wordmark is live text because the brand kit sets it in Inter Medium, the font the page already loads.
 */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-2xl font-medium tracking-tight">
      <Mark className="size-8" />
      CostScope
    </span>
  );
}
