# Retro

> **STATUS: NOT WRITTEN.** The brief wants your own words, 150 to 400 for each answer. The notes are facts from the build to help you. Replace them, then delete this box.

## 1. The hardest bug

TODO

Notes from day 1:
- Naming a workload made the Calculate button do nothing. Each edit also saved an "estimated" flag for that field, and the checker refused the flag for `label`. The error had no field to attach to, so nothing appeared on screen. Unit tests passed; a browser test found it. The fix is `editLine` in `lib/workload.ts`.
- "Run your own audit" lost the preset tasks. The form read the address bar before in-app navigation had updated it.

## 2. A decision you reversed

TODO

Notes from day 1:
- Routing was first judged on list price. That could send work to a small model without caching and cancel the caching saving, so it is now judged on final cost.
- The plan chose a model by lowest list price. The engine now compares final cost, so an alternative cannot look cheaper than the recommendation.

## 3. How the intake prompt evolved, and an input that broke it

TODO. The prompt has not run against a live model yet. Run the six inputs in PROMPTS.md first.

## 4. AI coding tools: what you used, what you did not trust them with, and one time they were wrong

TODO

Notes from day 1:
- Claude Code wrote the first version of the code, tests and docs. Say so plainly.
- The bug in answer 1 was in code it wrote.

## 5. Your scores out of 10, with one sentence each

- **Discipline:** TODO
- **Code quality:** TODO
- **Design:** TODO
- **Problem-solving:** TODO
- **Product thinking:** TODO
