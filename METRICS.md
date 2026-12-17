# Metrics

## North Star: qualified leads a week

A qualified lead is a saved report with $5,000 a month or more left after the free levers.

This is the spend Meterline can actually sell into. Savings alone would mislead us: a chat team can save 98% and have almost nothing left to commit. [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) has the numbers. Daily active users would also mislead us, because people check a bill a few times a year.

Both figures needed are already stored with each report: the final cost and the commitment saving. Added together, they give the spend left.

## Three inputs

| Input | Target (assumed) | What moves it |
| --- | --- | --- |
| Finished reports per visitor | 30% | Form length, AI helper quality, page speed |
| Emails left on qualified reports | 25% | Trust in the number, and clear sources |
| New reports started from each shared link | 0.2 | The share image and the "Run your own audit" button |

## What to measure first

No analytics are installed yet. I would add these events in this order, with a tool that uses no cookies:

1. `calculated`, with the result band and remaining-spend range
2. `intake_failed`, with the reason
3. `report_saved`, and whether a call was requested
4. `shared_report_viewed`, then `audit_started_from_share`
5. `landed`, with the traffic source

`calculated` comes first because it shows whether the right teams are arriving. Never send workload names, descriptions or emails to analytics.

## The number that would change our direction

**Under 5% of the first 500 reports have $5,000 a month left.** Then public traffic is bringing teams Meterline cannot serve. I would stop chasing visitors and put the time into ready-made reports for gateway customers.

A second warning sign is the AI helper failing on more than 30% of attempts. At that point it is slowing people down, so I would put the form first.
