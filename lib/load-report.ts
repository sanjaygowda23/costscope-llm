import "server-only";
import { cache } from "react";
import { getStore } from "./db";

/** Loads a public report once per request, for both the page and its metadata. */
export const loadReport = cache(async (slug: string) =>
  /^[\w-]{12}$/.test(slug) ? ((await getStore()?.getReport(slug)) ?? null) : null,
);
