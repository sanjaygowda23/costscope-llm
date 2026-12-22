# Build log

## Day 1 — 2026-12-17
**Hours worked:** About 2 in this project's sessions (18:55–20:52 IST), plus the earlier chat where the first version was built, which is not timed here.
**Shipped today:** First full version, built with Claude Code: price list for 28 models, cost engine, workload form, results page, AI intake, spend cap and rate limits, saved reports, share page and image, CI file and 52 tests. Redesigned the site twice: first around the bill stepping down, then as a dark green product page with one input box, a working example picker and a form that opens only when needed. Added the brand kit logo. Code is on GitHub. Not deployed yet.
**Learned:** Providers handle discounts very differently. Together's batch discount covers only two audio models, DeepSeek has off-peak prices instead of a batch API, and OpenAI lists no cached batch price for GPT-4o. Also, a model switch can remove so much spend that little is left for Meterline to sell.
**Stuck on:** Nothing blocking. Live AI, Supabase and email are untested because they need account keys.
**Tomorrow:** Send outreach messages, deploy, and test with real keys.

### Assumptions made
- "One hosted open-weight model" means one hosting provider with three sizes. We used Together AI.
- The fictional company is named as fictional in the site footer.
- DeepSeek has two current models, so it has no third size.
- Older models such as GPT-4o can be chosen as the current model but are never recommended.
- Workload names are left off public reports, because they can identify a company.

## Day 2 — 2026-12-18
**Hours worked:** Under 1.
**Shipped today:** No commits. Checked whether talking to teams about their AI usage was required (it is), and drafted outreach: a Reddit post, a LinkedIn post, a LinkedIn connection note and a personal message asking teams how they track and cut their LLM API costs. The messages were not sent; later LinkedIn connection requests were not accepted in time, so no one was reached.
**Learned:** The customer conversations have to be real. Public posts about LLM costs are useful for finding people to ask, but they are not conversations and cannot be written up as ones.
**Stuck on:** Finding people who run LLM features in production and will answer.
**Tomorrow:** Set up Supabase, Resend and Gemini, and deploy.

## Day 3 — 2026-12-19
**Hours worked:** 0.
**Shipped today:** No work on the project.
**Learned:** Nothing new.
**Stuck on:** Nothing.
**Tomorrow:** Set up the accounts and deploy.

## Day 4 — 2026-12-20
**Hours worked:** About 2.5 (14:09–14:18 and 21:56–midnight IST).
**Shipped today:** With Claude Code: deployed to Vercel with Supabase, Resend and Gemini. Tested the live site: AI intake, saving, email, public report, share image, rate limits, length limit and security headers, and searched the public JavaScript for keys. Lighthouse on the live URL: 99/100/100 home, 96/100/100 results, 99/100/100 shared report. Ran the six PROMPTS.md inputs against Gemini for the first time; all passed. Removed Supabase's default table access for the public roles, with a test. Settings are now cleaned of stray quotes and URL paths. Grouped the docs in the README. Made a narrated demo video.
**Learned:** A hosting dashboard keeps quotes and paths that a .env file drops: a Supabase URL ending in /rest/v1/ and an EMAIL_FROM in quotes each broke the live site, and the logs named both. Supabase gives the public roles access to new tables even with automatic grants switched off, so the schema now revokes it. The same AI input can give different answers: "a GPT-4-class model" became GPT-4.1 in one run and GPT-4o in the next. "A nightly job tags 200k tickets" was read as 200,000 a month, though the prompt's own example reads it as 6 million, and the count was not marked as estimated.
**Stuck on:** Without a domain, Resend's test sender only emails the account owner, so other visitors get the link on the page instead. Listed in the README's known limits.
**Tomorrow:** Speed up the live site, write the retro, and send the outreach messages for customer conversations.

### Assumptions made
- Without a sending domain, Resend's test address is acceptable, because the report link is always shown on the page as well.

## Day 5 — 2026-12-21
**Hours worked:** Under 1 (00:00–00:17 IST, continuing the night's session).
**Shipped today:** With Claude Code: found that the server code ran in Washington (iad1) by default while the database was in Frankfurt, so every database call crossed the Atlantic. Moved the functions to Frankfurt (fra1) in vercel.json. Saved report pages and share images are now cached after the first visit. The AI route reports its timings in a Server-Timing header. A database read from the live site went from 0.9–1.7 seconds to 0.75–0.96 seconds, most of which is the trip from India.
**Learned:** Vercel runs functions in iad1 unless told otherwise, and Supabase's "Auto" region had chosen Frankfurt. The response header x-vercel-id names both the edge and the function region, which showed the problem at once. Some slow requests came from this computer's own connection, since even cached pages sometimes took several seconds.
**Stuck on:** The live AI speed could not be measured after the change, because testing had used the day's AI limit for this connection. It resets at 05:30 IST.
**Tomorrow:** Upload the demo video, write the retro, run a final check and submit.

## Day 6 — 2026-12-22
**Hours worked:** About 1 by 14:40 IST.
**Shipped today:** Checked the project against the assignment. Confirmed the live AI works after the limit reset: HTTP 200 in 3.7 seconds, with the Server-Timing header showing about 1 second in the rate-limit checks and 1.3 seconds in Gemini. Uploaded the narrated demo video to YouTube (unlisted) and added the link to the README. Searched Reddit, Hacker News and LinkedIn for teams discussing LLM costs, as people to contact. Drafted the retro with Claude Code.
**Learned:** The rate-limit checks take about as long as the AI call itself, because each one is a separate database trip.
**Stuck on:** No one accepted the LinkedIn connection requests in time, so there are no customer conversations.
**Tomorrow:** Submitted today; nothing planned.
