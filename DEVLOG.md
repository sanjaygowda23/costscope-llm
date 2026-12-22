# Dev log

The technical record of the build: every change in order, what it did and why. [BUILD_LOG.md](BUILD_LOG.md) is the daily diary (hours, what I learned, where I was stuck). Times are IST. Built with Claude Code; see [RETRO.md](RETRO.md), answer 4.

## 2026-12-17: first version

| Commit | Change | Why |
| --- | --- | --- |
| `8d1b08c` | Next.js App Router, strict TypeScript, Tailwind, Vitest, ESLint and a GitHub Actions job running lint, type checks and tests | One project holds the pages, API routes and share images, so there is one deploy and one CI job |
| `d74001b` | Price list for 28 models from six providers in `lib/data/pricing.json`, quality tiers per task type, and the cost engine applying five levers in a fixed order: model downgrade, routing, caching, batch, commitment | Every price has an official source and date. A fixed order keeps each saving explainable and stops levers counting the same money twice |
| `1219624` | `/api/intake` turns plain English into form fields with Gemini (Groq as backup). Replies are checked by a Zod schema. Added a daily AI spend cap, per-IP rate limits, saved reports in Supabase and email through Resend | The AI only fills in the form; code calculates every cost. The cap and limits bound the AI bill |
| `88adae7` | Workload form, results page, public report page `/r/[slug]` and its share image | The public report leaves out email, company, role and workload names |
| `3fae231` | Project docs and screenshots | |
| `01400cc` | Redesign as a dark green product page with one input box and a working example picker; the form opens only when needed | The first redesign was rejected as too plain |

## 2026-12-20: deploy and harden

| Commit | Change | Why |
| --- | --- | --- |
| `1fc864d` | Docs grouped in the README; Next's generated `AGENTS.md` turned off | Tidier repo root |
| `70a9ad8` | `schema.sql` revokes all table access from Supabase's `anon`, `authenticated` and `public` roles, with a test | A live check found the public roles had access to new tables despite automatic grants being off. Only the server's secret key should reach the data |
| `98d664b` | Recorded the first live run of the six test inputs in PROMPTS.md (all passed) and the Resend test-sender limit in the README | Without a domain, Resend's test sender only delivers to the account owner |
| `434f732` | `lib/env.ts`: every setting is trimmed of spaces and one pair of quotes, and the Supabase URL is cut back to its origin. Tests added | A Supabase URL with `/rest/v1/` on the end and an `EMAIL_FROM` pasted with quotes each broke the live site |
| `ef5307e` | Live URL and Lighthouse scores in the README: 99/100/100 home, 96/100/100 results, 99/100/100 shared report (mobile) | |

## 2026-12-21: speed

| Commit | Change | Why |
| --- | --- | --- |
| `487caa4` | Functions pinned to Mumbai (`bom1`). Report pages and share images built on first visit and then cached (`revalidate = false` with empty `generateStaticParams`) | Saved reports never change, so they should not hit the database on every visit. The Mumbai part was wrong; see the next rows |
| `925c2d1` | `/api/intake` sends a `Server-Timing` header splitting the time into rate limits, AI call and budget update | To measure where the time goes instead of guessing |
| `6633d39` | Functions moved to Frankfurt (`fra1`) | The database is in Frankfurt (Supabase "Auto" region). Database reads went from 0.9–1.7 s to 0.75–0.96 s |

## 2026-12-22: finish

| Commit | Change | Why |
| --- | --- | --- |
| `6b306be` | Demo video link in the README | |
| `209460d` | Build log filled for every day; customer conversations marked as unreached | No LinkedIn connection request was accepted before the deadline |
| `f815666` | Retro written | |

## Known open items

- Rate-limit checks take about 1 second of a 2.4-second AI request, because each is a separate database call. One combined database function would cut that.
- "A nightly job tags 200k tickets" is read as 200,000 a month without being marked as estimated. See PROMPTS.md.
- Email reaches only the Resend account owner until a sending domain is added.
