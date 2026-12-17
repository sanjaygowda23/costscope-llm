# Unit economics

> Every rate here is an assumption until real data replaces it. Only the engine results and the AI cost come from this build.

## The finding that shapes everything

**The better our advice, the less there is for Meterline to sell.** Meterline discounts the spend that remains after a team has optimised. These results come from our engine for one sample workload (3,000 tokens in, 350 out, 60% repeated):

| Workload | Spend left after the free levers |
| --- | --- |
| Chat on Claude Sonnet 4.6, good enough is fine | 2% |
| Code on Claude Opus 4.8, quality is critical | 27% |
| Code on GPT-6.2 Sol, quality is critical | 69% |

A chat team saving $20,000 a month may have $500 left to commit. So a large saving does not make a good lead. A good lead has large spend **left over**, which usually means quality-critical work.

## What a customer is worth

We count a lead as qualified when $5,000 a month is left after the free levers. At 27% left, that means about $18,500 a month today.

| Item | Maths | Value |
| --- | --- | --- |
| Billed after the 20% discount | $5,000 × 0.8 | $4,000 a month |
| Yearly revenue | $4,000 × 12 | $48,000 |
| Gross profit at a 12% margin | $48,000 × 0.12 | $5,760 a year |

The 12% assumes Meterline buys capacity about 30% below list price: it pays $3,520 and charges $4,000.

## Cost to win a customer

Chain for public channels: 10% of reports qualify, 25% of those leave an email, 10% of those take a call, and 20% of calls close. That is 1 customer per 2,000 reports.

Time is valued at $25 an hour. AI costs at most $0.0055 per report, so it is left out.

| Channel | Time | Reports | Customers | Cost per customer |
| --- | --- | --- | --- | --- |
| Show HN | 8 hours, $200 | 400 | 0.2 | $1,000 |
| Reddit answers | 10 hours, $250 | 100 | 0.05 | $5,000 |
| Ready-made reports for Meterline's customers | 6 hours, $150 | 40 | 0.9 | $167 |

The last row uses warmer rates: 50% qualify, 50% reply, 30% take a call and 30% close. Reddit barely pays back within a year, so it is for learning, not growth.

## Reaching $1M a year in 18 months

Here $1M means yearly revenue from committed capacity, not profit. At 12% it leaves about $121,000 of gross profit.

| Step | Maths | Needed |
| --- | --- | --- |
| Customers | $1M ÷ $48,000 | 21 |
| Calls | 21 ÷ 20% | 105 |
| Emails | 105 ÷ 10% | 1,050 |
| Qualified reports | 1,050 ÷ 25% | 4,200 |
| All reports | 4,200 ÷ 10% | 42,000, or 2,333 a month |

## What must be true

1. One report in ten comes from a team with $5,000 a month left after optimising. This is the riskiest assumption.
2. Meterline can buy capacity about 30% below list price.
3. Customers stay for a year. This model ignores churn.
4. Direct outreach does much of the work, because 2,333 public reports a month is a lot for a tool people use rarely.

**What I would change first:** the brief shows the call offer when savings pass $1,000 a month. I would test showing it when remaining spend passes $5,000 instead.
