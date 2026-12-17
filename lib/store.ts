import type { PublicReport } from "./report";

export type Lead = {
  email: string;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  wantsCall: boolean;
  ipHash: string;
};

/** Everything the app needs from a database. Supabase in production, memory for local work and tests. */
export interface Store {
  /** True when the amount fits under today's cap and is now reserved. */
  reserveSpend(day: string, amountUsd: number, capUsd: number): Promise<boolean>;
  settleSpend(day: string, deltaUsd: number): Promise<void>;
  /** True while this key is within `max` hits for the window. */
  hitRateLimit(key: string, windowStart: Date, max: number): Promise<boolean>;
  saveReport(slug: string, report: PublicReport, lead: Lead): Promise<void>;
  getReport(slug: string): Promise<PublicReport | null>;
  saveAlert(email: string, modelIds: string[]): Promise<void>;
}

export class MemoryStore implements Store {
  spend = new Map<string, number>();
  hits = new Map<string, number>();
  reports = new Map<string, PublicReport>();
  leads: (Lead & { slug: string })[] = [];
  alerts: { email: string; modelIds: string[] }[] = [];

  async reserveSpend(day: string, amountUsd: number, capUsd: number) {
    const next = (this.spend.get(day) ?? 0) + amountUsd;
    if (next > capUsd) return false;
    this.spend.set(day, next);
    return true;
  }
  async settleSpend(day: string, deltaUsd: number) {
    this.spend.set(day, Math.max(0, (this.spend.get(day) ?? 0) + deltaUsd));
  }
  async hitRateLimit(key: string, windowStart: Date, max: number) {
    const k = `${key}@${windowStart.getTime()}`;
    const n = (this.hits.get(k) ?? 0) + 1;
    this.hits.set(k, n);
    return n <= max;
  }
  async saveReport(slug: string, report: PublicReport, lead: Lead) {
    // Copied through JSON so local behaviour matches a jsonb column.
    this.reports.set(slug, JSON.parse(JSON.stringify(report)));
    this.leads.push({ ...lead, slug });
  }
  async getReport(slug: string) {
    return this.reports.get(slug) ?? null;
  }
  async saveAlert(email: string, modelIds: string[]) {
    this.alerts.push({ email, modelIds });
  }
}
