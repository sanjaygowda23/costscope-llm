# Build log

## Day 1 — 2026-12-17
**Hours worked:** TODO, your own hours
**Shipped today:** First full version, built with Claude Code: price list for 28 models, cost engine, workload form, results page, AI intake, spend cap and rate limits, saved reports, share page and image, CI file and 49 tests. Not deployed yet.
**Learned:** Providers handle discounts very differently. Together's batch discount covers only two audio models, DeepSeek has off-peak prices instead of a batch API, and OpenAI lists no cached batch price for GPT-4o. Also, a model switch can remove so much spend that little is left for Meterline to sell.
**Stuck on:** Nothing blocking. Live AI, Supabase and email are untested because they need account keys.
**Tomorrow:** Send outreach messages, push to GitHub, deploy, and test with real keys.

### Assumptions made
- "One hosted open-weight model" means one hosting provider with three sizes. We used Together AI.
- The fictional company is named as fictional in the site footer.
- DeepSeek has two current models, so it has no third size.
- Older models such as GPT-4o can be chosen as the current model but are never recommended.
- Workload names are left off public reports, because they can identify a company.

<!--
Copy this for each day, including days off (Hours worked: 0, and why). Dates must match git log.

## Day 2 — 2026-12-18
**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**
-->
