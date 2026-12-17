import type { Tier } from "../catalogue";
import type { LeverName } from "../schema";

export type LeverStep = { lever: LeverName; costAfter: number; saving: number; note: string };

export type Alternative = { modelId: string; monthly: number; tier: Tier; tradeOff: string };

export type LineResult = {
  lineId: string;
  status: "ok" | "unknown_model";
  baselineMonthly: number;
  steps: LeverStep[];
  finalMonthly: number;
  recommendedModelId: string;
  /** Model that takes the routed share, or null when routing does not apply. */
  routedModelId: string | null;
  reason: string;
  alternatives: Alternative[];
};

export type Band = "meterline" | "normal" | "efficient";

export type ReportResult = {
  lines: LineResult[];
  totals: { baselineMonthly: number; finalMonthly: number; savingMonthly: number; savingAnnual: number };
  byLever: Record<LeverName, number>;
  band: Band;
  pricingVersion: string;
};
