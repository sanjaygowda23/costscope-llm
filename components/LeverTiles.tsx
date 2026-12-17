import { findModel, type ModelPrice } from "@/lib/catalogue";
import { COMMITMENT_DISCOUNT, MIN_ROUTING_GAIN, ROUTING_SHARE } from "@/lib/engine/levers";
import { pct } from "@/lib/format";
import { Reveal } from "./Reveal";

const price = (n: number) => `$${n.toFixed(2)}`;
const model = (id: string) => findModel(id) as ModelPrice;
const LADDER = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"].map((m) => model(`anthropic/${m}`));
const CACHE = model("openai/gpt-6.2-sol");
const TOP_PRICE = LADDER[0].outputPerM;

const H = "text-2xl sm:text-3xl";

/** The five levers, each with a small picture drawn from the price list or the engine's own constants. */
export function LeverTiles() {
  return (
    <ol className="mt-12 grid gap-4 md:grid-cols-6">
      <li className="md:col-span-4">
        <Reveal className="flex h-full flex-col justify-between gap-10 rounded-3xl bg-night p-6 text-white sm:p-10">
          <div>
            <h3 className={H}>Cheaper model</h3>
            <p className="mt-3 max-w-lg text-lg">
              We find the cheapest model whose tier meets your quality need for that task.
            </p>
          </div>
          <div>
            <dl className="grid gap-4">
              {LADDER.map((m) => (
                <div key={m.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
                  <dt>{m.name}</dt>
                  <dd className="font-semibold">{price(m.outputPerM)}</dd>
                  <dd
                    aria-hidden="true"
                    className="col-span-2 h-8 rounded-sm bg-mint"
                    style={{ width: `${(m.outputPerM / TOP_PRICE) * 100}%` }}
                  />
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm">Price per million output tokens. Cheaper models are weaker on hard work.</p>
          </div>
        </Reveal>
      </li>

      <li className="md:col-span-2">
        <Reveal className="flex h-full flex-col justify-between gap-10 rounded-3xl bg-panel p-6 sm:p-8" delay={60}>
          <div>
            <h3 className={H}>Routing</h3>
            <p className="mt-3 text-lg">
              Easy requests go to a small model, but only when that saves {pct(MIN_ROUTING_GAIN)} or more.
            </p>
          </div>
          <div>
            <div aria-hidden="true" className="grid grid-cols-10 gap-1.5">
              {Array.from({ length: 50 }, (_, i) => (
                <span
                  key={i}
                  className={`aspect-square rounded-full ${i < 50 * ROUTING_SHARE.chat ? "bg-accent" : "bg-ink/15"}`}
                />
              ))}
            </div>
            <p className="mt-4 text-sm">
              We assume {pct(ROUTING_SHARE.chat)} of chat requests are easy enough to move.
            </p>
          </div>
        </Reveal>
      </li>

      <li className="md:col-span-3">
        <Reveal className="flex h-full flex-col justify-between gap-10 rounded-3xl bg-panel p-6 sm:p-8">
          <div>
            <h3 className={H}>Prompt caching</h3>
            <p className="mt-3 text-lg">
              Input that repeats is billed at the provider&apos;s cached price, above its minimum length.
            </p>
          </div>
          <div>
            <div className="grid grid-cols-[3fr_2fr] gap-1.5">
              <p className="rounded-l-xl bg-accent p-4 text-white">
                <span className="block text-2xl font-semibold">{price(CACHE.cache?.readPerM ?? CACHE.inputPerM)}</span>
                repeated
              </p>
              <p className="rounded-r-xl bg-ink/15 p-4">
                <span className="block text-2xl font-semibold">{price(CACHE.inputPerM)}</span>
                new
              </p>
            </div>
            <p className="mt-4 text-sm">Price per million input tokens on {CACHE.name}.</p>
          </div>
        </Reveal>
      </li>

      <li className="md:col-span-3">
        <Reveal className="flex h-full flex-col justify-between gap-10 rounded-3xl bg-mint p-6 sm:p-8" delay={60}>
          <div>
            <h3 className={H}>Batch</h3>
            <p className="mt-3 text-lg">Work that can wait a day gets the provider&apos;s batch or off-peak price.</p>
          </div>
          <p className="flex items-end justify-between gap-4">
            <span className="text-7xl leading-none font-semibold tracking-tighter sm:text-8xl">
              {pct(CACHE.batchDiscount)}
            </span>
            <span className="max-w-44 text-right">off at the providers that offer it</span>
          </p>
        </Reveal>
      </li>

      <li className="md:col-span-6">
        <Reveal className="grid items-center gap-6 rounded-3xl bg-accent p-6 text-white sm:grid-cols-[1fr_auto] sm:p-10">
          <div>
            <h3 className={H}>Commitment, via Meterline</h3>
            <p className="mt-3 max-w-xl text-lg">
              Meterline takes {pct(COMMITMENT_DISCOUNT)} off what is left when you commit to a volume. We show this
              separately, because you can get the rest without us.
            </p>
          </div>
          <p aria-hidden="true" className="text-7xl leading-none font-semibold tracking-tighter sm:text-9xl">
            {pct(COMMITMENT_DISCOUNT)}
          </p>
        </Reveal>
      </li>
    </ol>
  );
}
