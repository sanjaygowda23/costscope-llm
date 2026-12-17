const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Rounds for display only. Small amounts keep their cents. */
export const usd = (n: number) => (Math.abs(n) >= 100 ? whole.format(n) : cents.format(n));
export const num = (n: number) => n.toLocaleString("en-US");
export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const savingShare = (saving: number, baseline: number) => (baseline > 0 ? saving / baseline : 0);
