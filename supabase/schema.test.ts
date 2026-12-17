// Runs schema.sql in an in-process Postgres, so the spend cap is tested on the real SQL.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, test } from "vitest";

let db: PGlite;
const one = async (sql: string, params: unknown[] = []) => Object.values((await db.query(sql, params)).rows[0] as object)[0];

beforeAll(async () => {
  db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  await db.exec("grant usage on schema public to anon, authenticated, service_role;");
  const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
  await db.exec(schema);
  await db.exec(schema); // Safe to run twice
}, 60_000);

test("reserve_spend never lets many requests at once pass the cap", async () => {
  const calls = Array.from({ length: 30 }, () => one("select public.reserve_spend('2026-12-17', 0.3, 4)"));
  expect((await Promise.all(calls)).filter(Boolean)).toHaveLength(13);
  expect(Number(await one("select cost_usd from public.llm_usage"))).toBeCloseTo(3.9, 6);
  await db.query("select public.settle_spend('2026-12-17', -0.3)");
  expect(await one("select public.reserve_spend('2026-12-17', 0.3, 4)")).toBe(true);
});

test("hit_rate_limit allows the limit and refuses the next hit", async () => {
  const hit = () => one("select public.hit_rate_limit('k', date_trunc('minute', now()), 2)");
  expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
});

test("save_report stores both rows, and the public key can read neither", async () => {
  await db.query(
    "select public.save_report('slug', '[]', '{}', 'v', 'a@b.test', null, null, null, true, 'hash')",
  );
  expect(Number(await one("select count(*) from public.leads l join public.reports r on r.id = l.report_id"))).toBe(1);
  await db.exec("grant select on public.leads, public.reports to anon; set role anon;");
  try {
    expect(Number(await one("select count(*) from public.leads"))).toBe(0);
    expect(Number(await one("select count(*) from public.reports"))).toBe(0);
    await expect(db.query("select public.reserve_spend('2026-12-18', 1, 4)")).rejects.toThrow(/permission denied/);
  } finally {
    await db.exec("reset role");
  }
});
