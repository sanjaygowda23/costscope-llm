import { expect, test } from "vitest";
import { baseUrl, env } from "./env";

test("env drops the quotes and spaces a dashboard keeps", () => {
  const source = {
    QUOTED: '"CostScope <onboarding@resend.dev>"',
    SINGLE: "'abc'",
    SPACED: "  key-123 \n",
    PLAIN: "CostScope <onboarding@resend.dev>",
    INNER: 'Say "hi"',
    MISMATCHED: "\"abc'",
    EMPTY: '  ""  ',
  };
  expect(env("QUOTED", source)).toBe("CostScope <onboarding@resend.dev>");
  expect(env("SINGLE", source)).toBe("abc");
  expect(env("SPACED", source)).toBe("key-123");
  expect(env("PLAIN", source)).toBe("CostScope <onboarding@resend.dev>");
  expect(env("INNER", source)).toBe('Say "hi"');
  expect(env("MISMATCHED", source)).toBe("\"abc'");
  expect(env("EMPTY", source)).toBeUndefined();
  expect(env("MISSING", source)).toBeUndefined();
});

test("baseUrl keeps only the address of the Supabase project", () => {
  expect(baseUrl("https://abcd.supabase.co")).toBe("https://abcd.supabase.co");
  expect(baseUrl("https://abcd.supabase.co/")).toBe("https://abcd.supabase.co");
  expect(baseUrl("https://abcd.supabase.co/rest/v1/")).toBe("https://abcd.supabase.co");
  expect(baseUrl("abcd.supabase.co")).toBeUndefined();
  expect(baseUrl("ftp://abcd.supabase.co")).toBeUndefined();
  expect(baseUrl(undefined)).toBeUndefined();
});
