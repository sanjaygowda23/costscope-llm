import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { PublicReport } from "./report";
import { baseUrl, env } from "./env";
import { MemoryStore, type Lead, type Store } from "./store";

class SupabaseStore implements Store {
  constructor(private client: SupabaseClient) {}

  private async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.client.rpc(fn, args);
    if (error) throw new Error(`${fn} failed: ${error.message}`);
    return data as T;
  }

  reserveSpend(day: string, amountUsd: number, capUsd: number) {
    return this.rpc<boolean>("reserve_spend", { p_day: day, p_amount: amountUsd, p_cap: capUsd });
  }
  async settleSpend(day: string, deltaUsd: number) {
    await this.rpc("settle_spend", { p_day: day, p_delta: deltaUsd });
  }
  hitRateLimit(key: string, windowStart: Date, max: number) {
    return this.rpc<boolean>("hit_rate_limit", { p_key: key, p_window_start: windowStart.toISOString(), p_max: max });
  }
  async saveReport(slug: string, report: PublicReport, lead: Lead) {
    await this.rpc("save_report", {
      p_slug: slug,
      p_lines: report.lines,
      p_result: report.result,
      p_pricing_version: report.pricingVersion,
      p_email: lead.email,
      p_company: lead.company,
      p_role: lead.role,
      p_spend_band: lead.spendBand,
      p_wants_call: lead.wantsCall,
      p_ip_hash: lead.ipHash,
    });
  }
  async getReport(slug: string): Promise<PublicReport | null> {
    const { data, error } = await this.client
      .from("reports")
      .select("lines, result, pricing_version")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw new Error(`reading report failed: ${error.message}`);
    return data && { lines: data.lines, result: data.result, pricingVersion: data.pricing_version };
  }
  async saveAlert(email: string, modelIds: string[]) {
    const { error } = await this.client.from("price_alerts").insert({ email, model_ids: modelIds });
    if (error) throw new Error(`saving alert failed: ${error.message}`);
  }
}

// Kept on globalThis so pages and API routes share one copy inside a single local process.
const shared = globalThis as typeof globalThis & { __costscopeStore?: Store };

/**
 * Returns the database, or null when none is configured. Callers must treat null as "feature off":
 * without a database the spend cap cannot be enforced, so the AI must not run.
 */
export function getStore(): Store | null {
  if (shared.__costscopeStore) return shared.__costscopeStore;
  const url = baseUrl(env("SUPABASE_URL"));
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (url && key) {
    shared.__costscopeStore = new SupabaseStore(createClient(url, key, { auth: { persistSession: false } }));
  } else if (process.env.LOCAL_MEMORY_STORE === "true" && !process.env.VERCEL) {
    shared.__costscopeStore = new MemoryStore();
  }
  return shared.__costscopeStore ?? null;
}
