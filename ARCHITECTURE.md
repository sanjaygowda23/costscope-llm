# Architecture

```mermaid
flowchart LR
  subgraph Browser
    F[Workload form] --> E[Cost engine]
    E --> R[Results page]
  end
  F -- description --> I[/api/intake/]
  I --> G{Limits and<br/>spend cap}
  G --> L[Gemini, then Groq]
  I -- checked fields --> F
  R -- workloads and email --> S[/api/report/]
  S --> E2[Cost engine again]
  S --> D[(Supabase)]
  S --> M[Resend email]
  G --> D
  D --> P[/r/slug page and share image/]
```

## From plain English to a report

1. The browser sends the description to `/api/intake`.
2. The server checks the length, the visitor's rate limit and today's AI budget.
3. Gemini turns the text into JSON. Groq is tried once if Gemini times out, is down or is out of quota.
4. Zod checks every field. Model names are matched to our list, and guesses are marked "estimated".
5. The user reviews the form and presses Calculate. Only then does any cost appear.
6. The engine runs in the browser. It is plain TypeScript with no AI or network.
7. On save, the server runs the engine again, stores its own result, emails the link and returns it.
8. `/r/[slug]` and its share image read only the `reports` table, which holds no email, company, role or workload name.

If any step before 5 fails, the user gets a one-line reason and the manual form.

## Cost engine

Each lever starts from the cost the last one left, so savings always add up to the original cost minus the final cost.

| Order | Lever | Rule | Why it sits here |
| --- | --- | --- | --- |
| 1 | Cheaper model | Cheapest eligible model after all levers, if its list price also beats the current one | Cache and batch prices belong to a model, so the model comes first |
| 2 | Routing | Send easy requests to a small model if the final cost falls 5% or more | This is a second model choice |
| 3 | Caching | 90% of repeated input at the read price, 10% at the write price | This changes the token bill |
| 4 | Batch | Provider discount on the share that can wait | The discount applies to that bill |
| 5 | Commitment | 20% off what is left, via Meterline | It applies to whatever spend remains |

Two choices differ from a simple "lowest list price" rule. The engine compares models on final cost, because a better cache price can beat a lower list price. It also drops routing when the small model's lack of caching would cancel the gain.

### Worked example

Made-up prices, checked by hand and used as a test: 40,000 requests, 2,000 tokens in, 300 out, 60% repeated, 25% can wait.

| Step | Cost after | Saving |
| --- | --- | --- |
| Today | $420.00 | |
| Cheaper model | $51.20 | $368.80 |
| Routing | $39.68 | $11.52 |
| Caching | $29.64 | $10.04 |
| Batch | $25.93 | $3.70 |
| Commitment | $20.75 | $5.19 |

### Assumptions

| Assumption | Value | Reason |
| --- | --- | --- |
| Easy requests that can be routed | Classification 50%, chat and RAG 30%, summarisation 20%, code 10%, agentic 0% | Our judgment. Simple tasks have more easy requests, and one weak step breaks an agent. |
| Routing when quality is critical | Off | The user asked for the best |
| Cache hit rate | 90% | Our judgment for steady traffic |
| DeepSeek prices | Peak rate, with off-peak used for work that can wait | Avoids overstating savings from moving to DeepSeek |

Provider rules are in [PRICING_SOURCES.md](PRICING_SOURCES.md).

## Why this stack

| Choice | Reason |
| --- | --- |
| Next.js and TypeScript | Pages, server routes and share images in one project |
| Tailwind CSS | Small CSS and no component library to load |
| Zod | One set of rules for the form, AI output and API requests |
| Supabase Postgres | Real transactions, which the spend cap depends on |
| Vercel, Frankfurt region | Server code runs in `fra1`, next to the Supabase database in Frankfurt (`eu-central-1`), set in `vercel.json`. Each request makes several database calls; from the default US region each one crossed the Atlantic. Static pages are still served from the edge nearest the visitor. |
| Resend | One call to send an email |
| Gemini 3.5 Flash-Lite, Groq as backup | Both return JSON matching a schema, at low cost |
| Vitest, with Postgres running in the test process | The spend cap is tested on the real SQL, with no server |

## Limits on cost, abuse and time

| Limit | Value | What happens when it is reached |
| --- | --- | --- |
| Description length | 2,000 characters | 413, shorten it or use the form |
| AI output | 1,500 tokens | A cut-off reply fails the check, so the form opens |
| AI helper per visitor | 5 a minute, 20 a day | 429, the form opens |
| Saved reports per visitor | 3 a minute, 10 a day | 429 |
| Reports to one email address | 5 a day | 429 |
| AI time | 10 seconds per provider, two at most | The form opens |
| AI spend | $4 a day, in UTC | 503, the form opens until 00:00 UTC |

**How the $5 limit holds.** Before each call we reserve its highest possible cost, counting one token for every byte of input and the full output limit, at paid prices. One SQL update checks and reserves together. After the call we correct it to the real cost. A failed call keeps its full reservation.

The highest cost for one Gemini call is $0.0055, so $4 covers at least 727 calls a day. If the database is missing, the AI stays off, because the cap could not be enforced. A key with no billing attached is a second barrier outside our code.

**Other protection.** Keys are read only on the server. Tables block all public access. IP addresses are stored as salted hashes. Forms have a hidden field that catches simple bots. AI text is never run, and the only free text we keep from it is a short name shown in an editable box.

## At 10,000 reports a day

1. Move rate limits to Redis, so each request does not write to Postgres.
2. Put emails in a queue with retries.
3. Report pages and share images are already cached: each is made on its first visit and then served from Vercel's cache, since a saved report never changes.
4. Cache AI results for identical descriptions.
5. Move to a paid AI plan and raise the cap on purpose, since $4 covers roughly 700 worst-case calls.
6. Delete old rate-limit rows on a schedule instead of on each request.
