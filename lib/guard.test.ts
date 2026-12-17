import { afterEach, expect, test, vi } from "vitest";
import { dailyCap, ipHash, LIMITS, withinRateLimit } from "./guard";
import { MemoryStore } from "./store";

afterEach(() => vi.unstubAllEnvs());

test("a reservation that would pass the cap is refused and changes nothing", async () => {
  const store = new MemoryStore();
  expect(await store.reserveSpend("d", 3.9, 4)).toBe(true);
  expect(await store.reserveSpend("d", 0.2, 4)).toBe(false);
  expect(store.spend.get("d")).toBe(3.9);
});

test("the cap can be lowered but never raised, and a bad value turns the AI off", () => {
  expect([undefined, "", "0.01", "50", "abc", "-1"].map((v) => dailyCap(v))).toEqual([4, 4, 0.01, 4, 0, 0]);
});

test("the sixth intake in a minute is refused, and other visitors are not affected", async () => {
  const store = new MemoryStore();
  const now = Date.UTC(2026, 11, 17, 12);
  for (let i = 0; i < LIMITS.intake.perMinute; i++) expect(await withinRateLimit(store, "intake", "a", now)).toBe(true);
  expect(await withinRateLimit(store, "intake", "a", now)).toBe(false);
  expect(await withinRateLimit(store, "intake", "b", now)).toBe(true);
  expect(await withinRateLimit(store, "intake", "a", now + 60_000)).toBe(true);
});

test("IP addresses are stored only as hashes, and production refuses to run without a salt", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" });
  expect(ipHash(headers)).toMatch(/^[0-9a-f]{64}$/);
  vi.stubEnv("IP_HASH_SALT", "");
  vi.stubEnv("VERCEL", "1");
  expect(() => ipHash(headers)).toThrow("IP_HASH_SALT");
});
