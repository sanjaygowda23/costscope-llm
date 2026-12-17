import Link from "next/link";
import { Demo } from "@/components/Demo";
import { FallingBars, HeroArt } from "@/components/HeroArt";
import { Toggle } from "@/components/Icons";
import { LeverTiles } from "@/components/LeverTiles";
import { Reveal } from "@/components/Reveal";
import { Assumptions, Caveats } from "@/components/report/Method";
import { Workload } from "@/components/Workload";
import { catalogue, PROVIDER_NAMES, TIER_SOURCE } from "@/lib/catalogue";
import { runEngine } from "@/lib/engine/pipeline";
import { aiConfigured } from "@/lib/llm";
import { DEMO_LINES } from "@/lib/workload";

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

const H2 = "text-4xl tracking-tighter sm:text-6xl";

const PROVIDERS = Object.entries(PROVIDER_NAMES).map(([id, name]) => {
  const models = catalogue.models.filter((m) => m.provider === id);
  return { id, name, count: models.length, url: models[0].sourceUrl };
});

export default function Home() {
  const cases = DEMO_LINES.map((line) => ({ line, result: runEngine([line], catalogue) }));
  return (
    <>
      <section id="start" className="on-night relative overflow-hidden">
        <HeroArt />
        <div className="page relative z-10 pt-8 text-center sm:pt-14">
          <h1 className="text-[2.6rem] leading-none tracking-[-0.05em] sm:text-7xl lg:text-[6rem]">
            Your LLM bill is too high. <span className="block">See by how much.</span>
          </h1>
          <p className="mx-auto mt-5 mb-8 max-w-2xl text-lg sm:mt-7 sm:mb-10 sm:text-xl">
            CostScope finds cheaper models, caching and batch savings for your workload, with every price sourced. Free,
            no login.
          </p>
          <Workload aiEnabled={aiConfigured()} />
        </div>
        <div className="relative mt-16 sm:mt-24">
          <FallingBars />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-white" />
          <div className="page relative">
            <Demo cases={cases} />
          </div>
        </div>
      </section>

      <section id="method" className="page scroll-mt-6 pt-24 sm:pt-40">
        <div className="grid items-end gap-6 lg:grid-cols-2">
          <h2 className={H2}>Five levers, pulled in order</h2>
          <p className="max-w-xl text-lg lg:justify-self-end">
            Each one works on the cost left by the one before, so no saving is counted twice.
          </p>
        </div>
        <LeverTiles />
      </section>

      <section id="sources" className="page scroll-mt-6 pt-24 sm:pt-40">
        <h2 className={H2}>AI reads your words. Code does the maths.</h2>
        <p className="mt-6 max-w-2xl text-lg">
          The AI helper only fills in the form. Every figure comes from {catalogue.models.length} published prices,
          checked <span className="whitespace-nowrap">{catalogue.version}</span>, and a fixed calculation you can
          follow.
        </p>
        <Reveal>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-3xl bg-line sm:grid-cols-2 lg:grid-cols-3">
            {PROVIDERS.map((p) => (
              <li key={p.id} className="bg-panel">
                <a href={p.url} rel="noreferrer" className="block h-full p-6 hover:bg-mint sm:p-8">
                  <span className="block text-2xl font-semibold tracking-tight">{p.name}</span>
                  <span className="mt-1 block">{p.count} models, see the price page</span>
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
        <div className="mt-16 grid gap-x-16 gap-y-12 md:grid-cols-2">
          <div>
            <h3 className="mb-4 text-2xl">What we assume</h3>
            <Assumptions />
          </div>
          <div>
            <h3 className="mb-4 text-2xl">Before you switch</h3>
            <Caveats />
            <p className="mt-6">
              Quality tiers use the{" "}
              <a className="link" href={TIER_SOURCE.url} rel="noreferrer">
                {TIER_SOURCE.name}
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <section id="questions" className="page grid scroll-mt-6 gap-x-16 gap-y-8 pt-24 sm:pt-40 lg:grid-cols-[1fr_2fr]">
        <h2 className={H2}>Questions</h2>
        <div className="border-b border-line">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} className="group border-t border-line">
              <summary className="flex items-center justify-between gap-6 py-6 text-xl font-medium hover:text-accent">
                {q}
                <Toggle />
              </summary>
              <p className="max-w-2xl pr-10 pb-6 text-lg">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="page pt-24 sm:pt-40">
        <div className="rounded-3xl bg-mint px-6 py-16 text-center sm:py-28">
          <h2 className={H2}>What should your bill be?</h2>
          <Link href="#start" className="btn mt-8 text-lg">
            Scope my LLM costs
          </Link>
        </div>
      </section>
    </>
  );
}
