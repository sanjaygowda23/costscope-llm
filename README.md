# CostScope

CostScope shows a team what its LLM bill should be. An engineer describes a workload, and it works out the saving from a cheaper model, routing, caching, batch and committed capacity, with a source for every price. It is for engineering leads and founding engineers who own an LLM bill, and it is a lead magnet for Meterline, the fictional company in the brief.

**Live URL:** https://costscope-llm.vercel.app
**Demo video:** https://youtu.be/Y32Y3eFcntE (3 minutes 24 seconds, narrated with an AI voice)

The name: CostScope puts your LLM bill under a scope, showing every model, lever and price with its source.

![Home page with the workload description box](docs/screenshots/home.png)
![Results page with yearly saving and lever chart](docs/screenshots/results.png)
![One workload with alternatives and the cost after each lever](docs/screenshots/breakdown.png)

## Quick start

You need Node 20.9 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. With the example settings, reports are kept in memory and the AI helper is off, so you need no accounts.

| Command | What it does |
| --- | --- |
| `npm test` | Runs all tests |
| `npm run lint` | Checks code style |
| `npm run typecheck` | Checks types |
| `npm run build` | Builds for production |
| `npm run data` | Rebuilds tiers and the two data docs after a price change |

## Deploy

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Create a Resend key and verify a sending domain. Without a domain, set `EMAIL_FROM` to `CostScope <onboarding@resend.dev>`; it then only emails your own Resend address.
3. Create a Gemini API key on a project with no billing. Add a Groq key as a backup if you want one.
4. Import the repo in Vercel and set the variables below.
5. Deploy, save a report, and check that the email arrives.

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Links in emails and previews |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Saving reports, rate limits and the spend cap |
| `IP_HASH_SALT` | Hashing IP addresses. Saving fails without it in production. |
| `AI_ENABLED`, `GEMINI_API_KEY`, `GROQ_API_KEY` | The AI helper |
| `DAILY_LLM_CAP_USD` | Lowering the daily cap. It can never go above $4. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Report emails |

Vercel applies a changed variable only after a redeploy. That includes turning the AI off with `AI_ENABLED`.

## Documents

| Topic | Files |
| --- | --- |
| How it is built | [ARCHITECTURE](ARCHITECTURE.md), [TESTS](TESTS.md), [PROMPTS](PROMPTS.md) |
| Where the data comes from | [PRICING_SOURCES](PRICING_SOURCES.md), [MODEL_TIERS](MODEL_TIERS.md) |
| Business | [GTM](GTM.md), [UNIT_ECONOMICS](UNIT_ECONOMICS.md), [METRICS](METRICS.md), [LANDING_COPY](LANDING_COPY.md), [CUSTOMER_CONVERSATIONS](CUSTOMER_CONVERSATIONS.md) |
| Build diary | [BUILD_LOG](BUILD_LOG.md), [DEVLOG](DEVLOG.md), [RETRO](RETRO.md) |

## Folders

| Folder | What is in it |
| --- | --- |
| `app/` | Pages, API routes and share images |
| `components/` | Form, results and page sections |
| `lib/engine/` | The cost engine and its tests |
| `lib/data/` | Prices and quality tiers |
| `lib/` | Checks, AI calls, limits, database and email |
| `supabase/` | Database tables and the spend cap |
| `scripts/` | Rebuilds the data files and the two data docs |
| `public/` | Logos |
| `docs/screenshots/` | Images used in this file |

## Decisions

1. **One Next.js app, no separate backend.** One repo and one deploy. The cost is that the server code is tied to Next.js routes.
2. **The engine runs in the browser, and again on the server when saving.** Results are instant, and nobody can save made-up numbers.
3. **A hand-built SVG chart instead of a chart library.** It shows the bill after each of the five levers, with a magnified scale when one lever removes most of it. This keeps the page light, at the price of no hover details.
4. **Budget is reserved before each AI call.** Reserving the worst case in one SQL statement means simultaneous requests cannot pass the cap. It also refuses some calls we could have afforded.
5. **A fixed lever order instead of searching for the best one.** People can follow it and check it by hand.

## Known limits

- Price-drop signups are stored, but nothing sends the alerts yet.
- The live site sends email from Resend's test address because it has no domain of its own. Resend delivers those emails only to the account owner, so other visitors see their report link on the page instead. The report is saved either way.
- Today's cost assumes list price. Someone already using caching or batch will see too large a saving.
- Quality tiers come from one general index, not a test for each task. See [MODEL_TIERS.md](MODEL_TIERS.md).

## Quality

Lighthouse on mobile, run on the live URL on 2026-12-20. The target is 85 for performance and 90 for the other two.

| Page | Performance | Accessibility | Best practices |
| --- | --- | --- | --- |
| Home | 99 | 100 | 100 |
| Results | 96 | 100 | 100 |
| Shared report | 99 | 100 | 100 |

![Lighthouse scores for the home page: 99, 100, 100](docs/screenshots/lighthouse-home.png)
![Lighthouse scores for the results page: 96, 100, 100](docs/screenshots/lighthouse-results.png)
![Lighthouse scores for a shared report: 99, 100, 100](docs/screenshots/lighthouse-report.png)
