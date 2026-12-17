import pricing from "./data/pricing.json";
import tiersFile from "./data/tiers.json";
import type { TaskType } from "./schema";

export type Tier = 1 | 2 | 3;

export type PriceSet = {
  inputPerM: number;
  outputPerM: number;
  /** null when the provider lists no prompt-caching price */
  readPerM: number | null;
  writePerM: number | null;
};

export type ModelPrice = {
  id: string;
  provider: string;
  name: string;
  size: "flagship" | "mid" | "small";
  /** Older models can be picked as the current model but are never recommended. */
  legacy: boolean;
  inputPerM: number;
  outputPerM: number;
  cache: null | { readPerM: number; writePerM: number; minPrefixTokens: number };
  /** Share taken off work that can wait. 0 means the provider has no such discount. */
  batchDiscount: number;
  batchStacksWithCache: boolean;
  contextTokens: number;
  /** Higher prices that apply to the whole request above an input size. */
  longContext: null | {
    aboveInputTokens: number;
    inputPerM: number;
    outputPerM: number;
    readPerM: number;
    writePerM: number;
  };
  indexScore: number | null;
  tradeOff: string;
  note: string | null;
  sourceUrl: string;
  checkedOn: string;
};

export type Tiers = Record<string, Record<TaskType, { tier: Tier; judgment: boolean; source: string }>>;

export type Catalogue = { version: string; models: ModelPrice[]; tiers: Tiers };

export const catalogue: Catalogue = {
  version: pricing.version,
  models: pricing.models as ModelPrice[],
  tiers: tiersFile.models as unknown as Tiers,
};

export const TIER_SOURCE = tiersFile.source;

export const PROVIDER_NAMES: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI (open-weight)",
};

const byId = new Map(catalogue.models.map((m) => [m.id, m]));
export const findModel = (id: string) => byId.get(id);
export const modelName = (id: string) => byId.get(id)?.name ?? "Unknown model";
