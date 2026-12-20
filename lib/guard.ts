import { createHash } from "node:crypto";
import { env } from "./env";
import type { Store } from "./store";

export const DEFAULT_DAILY_CAP_USD = 4;
const MINUTE = 60_000;
const DAY = 86_400_000;

export const LIMITS = {
  intake: { perMinute: 5, perDay: 20 },
  report: { perMinute: 3, perDay: 10 },
  alerts: { perMinute: 3, perDay: 10 },
} as const;

/** Most reports that can be emailed to one address in a day, whoever asks. Stops inbox flooding. */
export const MAX_EMAILS_PER_ADDRESS = 5;

/** The daily cap in USD. It can be lowered for testing but never raised above $4. */
export function dailyCap(value = env("DAILY_LLM_CAP_USD")): number {
  const n = value === undefined || value === "" ? DEFAULT_DAILY_CAP_USD : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, DEFAULT_DAILY_CAP_USD) : 0;
}

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

function salted(value: string): string {
  const salt = env("IP_HASH_SALT");
  // An unsalted IPv4 hash can be reversed by trying every address.
  if (!salt && process.env.VERCEL) throw new Error("IP_HASH_SALT is not set");
  return createHash("sha256").update(`${salt || "local-only"}:${value}`).digest("hex");
}

/** Vercel sets x-forwarded-for itself, so a visitor cannot choose the first address there. */
export function ipHash(headers: Headers): string {
  return salted(headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown");
}

const windowStart = (now: number, size: number) => new Date(Math.floor(now / size) * size);

export async function withinRateLimit(
  store: Store,
  route: keyof typeof LIMITS,
  who: string,
  now = Date.now(),
): Promise<boolean> {
  const { perMinute, perDay } = LIMITS[route];
  if (!(await store.hitRateLimit(`${route}:m:${who}`, windowStart(now, MINUTE), perMinute))) return false;
  return store.hitRateLimit(`${route}:d:${who}`, windowStart(now, DAY), perDay);
}

export const withinEmailLimit = (store: Store, email: string, now = Date.now()) =>
  store.hitRateLimit(`email:d:${salted(email.toLowerCase())}`, windowStart(now, DAY), MAX_EMAILS_PER_ADDRESS);

/** Reads a JSON body, refusing anything over `maxBytes`. `body` is undefined when it is not valid JSON. */
export async function readJson(req: Request, maxBytes: number): Promise<{ body?: unknown; tooLarge: boolean }> {
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) return { tooLarge: true };
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) return { tooLarge: true };
  try {
    return { body: JSON.parse(text), tooLarge: false };
  } catch {
    return { tooLarge: false };
  }
}
