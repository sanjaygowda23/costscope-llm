# Tests

Run everything with `npm test`. Run one area with, for example, `npx vitest run lib/engine`.

There are 55 tests in 13 files. They need no keys, database server or network.

| File | What it covers |
| --- | --- |
| `lib/engine/cost.test.ts` | The $420 starting cost matches a hand calculation; long prompts use the higher rate; batch and caching combine only where the provider allows it |
| `lib/engine/pipeline.test.ts` | **No double counting:** every step of the worked example, plus 500 random workloads on real prices; commitment is 20%, applied once and last; totals equal the sum of the lines; unknown models are left out; result bands switch at $50 and $1,000 |
| `lib/engine/downgrade.test.ts` | Picks the cheapest model that meets the quality need; frontier never drops below tier 1; stays put when nothing is cheaper; never suggests an older model or one with too little context; ties go to the higher score |
| `lib/engine/levers.test.ts` | Caching saves nothing without a cache price, below the minimum length or with no repeated input; caching uses the new model's price; batch at 0% and 100%; routing is skipped when it saves too little or loses the cache |
| `lib/catalogue.test.ts` | Every price has a source and date; the tier file matches its rule |
| `lib/schema.test.ts` | Valid AI output becomes form lines; nine kinds of bad output are refused; unknown models are matched and marked; the schema sent to the provider is strict |
| `lib/intake.test.ts` | Bad output, timeouts and outages give the right reason; the backup is used only when it should be; spend is corrected after a call; no call is made at the cap; Gemini and Groq replies are read correctly |
| `lib/report.test.ts` | A public report has no email, company, role or workload names |
| `lib/guard.test.ts` | Spend over the cap is refused; the cap cannot be raised; the sixth request in a minute is refused; IP addresses are hashed |
| `lib/env.test.ts` | Settings pasted with quotes or spaces are cleaned; a Supabase address with a path such as `/rest/v1/` is cut back to the project address |
| `lib/steps.test.ts` | The chart starts at today's bill and ends at the optimised one; it magnifies only when the first lever leaves a sliver |
| `lib/workload.test.ts` | A line stays valid after any edit; shared links can preset only known tasks; every home page example is valid, priced and saves money |
| `supabase/schema.test.ts` | Runs `schema.sql` in Postgres: 30 simultaneous requests cannot pass the cap; rate limits count correctly; the public roles have no rights on any table, even with Supabase's default grants; and they cannot read leads or reports |

## Checked by hand, not in CI

On 2026-12-17 a browser script ran the production build through the full flow at 1440px and 375px. It covered the form, a reload, results, saving, the shared page, the share image, a lean setup, AI failure and the request limits. Data was kept in memory.

After the redesign the same day, a second script ran the flow again at 1280px and 375px, with the AI reply faked in the browser. It also covered folding finished workloads, "estimated" marks, keyboard focus on errors, and pages wider than the screen. A third script checked the version with the AI helper off: the sentence box, the example picker and returning to a saved form.

**Not tested yet:** a live Gemini or Groq reply, a real Supabase project, and a real Resend email. Each needs an account key.
