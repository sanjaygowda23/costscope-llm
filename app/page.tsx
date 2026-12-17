import Link from "next/link";
import { LeverChart } from "@/components/report/LeverChart";
import { Caveats } from "@/components/report/Method";
import { Workload } from "@/components/Workload";
import { catalogue, TIER_SOURCE } from "@/lib/catalogue";
import { runEngine } from "@/lib/engine/pipeline";
import { num, usd } from "@/lib/format";
import { aiConfigured } from "@/lib/llm";
import { EXAMPLE_LINES } from "@/lib/workload";

const LEVER_STORY = [
  ["Cheaper model", "We find the cheapest model whose tier meets your quality need for that task."],
  ["Routing", "Easy requests go to a small model, but only when that saves 5% or more."],
  ["Prompt caching", "Input that repeats is billed at the provider's cached price, above its minimum length."],
  ["Batch", "Work that can wait a day gets the provider's batch or off-peak price."],
  ["Commitment", "Meterline takes 20% off what is left when you commit to a volume. We show this separately."],
];

// Kept in step with LANDING_COPY.md.
const QUESTIONS = [
  [
    "Is my data stored?",
    "Your numbers stay in your browser unless you save a report. If you save one, we store your workload figures and email. If you use the text box, that text goes to an AI provider to fill in the form, and we don't keep it.",
  ],
  [
    "How accurate is this?",
    "The arithmetic is exact for the prices and numbers you enter. The saving is an estimate, because it depends on how your traffic behaves and whether a cheaper model works for you. The results page lists every assumption.",
  ],
  [
    "Why should I trust the model recommendations?",
    "Each model's tier comes from a public benchmark index and a published rule. We name the source, show what you give up, and never recommend a switch to a model below the quality you chose.",
  ],
  ["Do you sell my email?", "No. We use it to send your report, and to contact you about a call if you ask for one."],
  [
    "What is Meterline and why is this free?",
    "Meterline sells LLM capacity at 20% off for teams that commit to a volume. This tool is free because some teams with large savings will want to talk to us. Most of the savings here don't need us at all.",
  ],
];

export default function Home() {
  const example = runEngine(EXAMPLE_LINES, catalogue);
  return (
    <>
      <section className="page pt-12 pb-10 sm:pt-20">
        <h1 className="max-w-4xl text-4xl leading-tight sm:text-6xl sm:leading-tight">
          Your LLM bill is too high. See by how much.
        </h1>
        <p className="mt-5 max-w-2xl text-lg sm:text-xl">
          CostScope finds cheaper models, caching and batch savings for your workload, with every price sourced. Free, no
          login.
        </p>
      </section>

      <section id="workloads" className="page scroll-mt-6">
        <Workload aiEnabled={aiConfigured()} />
      </section>

      <section className="mt-24 bg-panel py-16 sm:py-24">
        <div className="page grid gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
          <div>
            <h2 className="text-3xl">An example, worked through</h2>
            <p className="mt-4">
              A support bot on Claude Sonnet 4.6 with {num(EXAMPLE_LINES[0].requestsPerMonth)} chats a month, and a nightly
              job tagging {num(EXAMPLE_LINES[1].requestsPerMonth)} tickets a month on GPT-4o.
            </p>
            <p className="mt-6 text-5xl font-semibold tracking-tight">{usd(example.totals.baselineMonthly)}</p>
            <p>a month today</p>
            <p className="mt-4 text-5xl font-semibold tracking-tight text-accent">{usd(example.totals.finalMonthly)}</p>
            <p>a month with every lever</p>
          </div>
          <LeverChart result={example} />
        </div>
      </section>

      <section id="method" className="page scroll-mt-6 pt-16 sm:pt-24">
        <h2 className="text-3xl">How we work out the saving</h2>
        <p className="mt-4 max-w-3xl">
          Five levers, always in this order. Each one works on the cost left by the one before, so no saving is counted
          twice. No AI is involved in the maths.
        </p>
        <dl className="mt-8 border-b border-line">
          {LEVER_STORY.map(([name, text]) => (
            <div key={name} className="grid gap-1 border-t border-line py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-semibold">{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-12 grid gap-8 md:grid-cols-[3fr_2fr]">
          <div>
            <h3 className="mb-3 text-xl">What we assume</h3>
            <Caveats />
          </div>
          <div>
            <h3 className="mb-3 text-xl">Where the data comes from</h3>
            <p>
              {catalogue.models.length} model prices from official provider pages, checked {catalogue.version}. Quality tiers
              use the{" "}
              <a className="link" href={TIER_SOURCE.url} rel="noreferrer">
                {TIER_SOURCE.name}
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <section id="questions" className="page scroll-mt-6 pt-16 sm:pt-24">
        <h2 className="text-3xl">Questions</h2>
        <div className="mt-6 border-b border-line">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="border-t border-line">
              <summary className="py-4 text-lg font-medium">{q}</summary>
              <p className="max-w-3xl pb-5">{a}</p>
            </details>
          ))}
        </div>
        <Link href="#workloads" className="btn mt-10">
          Scope my LLM costs
        </Link>
      </section>
    </>
  );
}
