/**
 * Reads a server setting. Values pasted into a hosting dashboard often keep the quotes or spaces
 * from a .env file, which .env files drop but dashboards do not. This removes them.
 */
export function env(name: string, source: Record<string, string | undefined> = process.env): string | undefined {
  let value = source[name]?.trim();
  if (value && value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.at(-1) === value[0]) {
    value = value.slice(1, -1).trim();
  }
  return value || undefined;
}

/** Keeps only the scheme and host, so "https://x.supabase.co/rest/v1/" becomes "https://x.supabase.co". */
export function baseUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : undefined;
  } catch {
    return undefined;
  }
}
