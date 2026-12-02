import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "PainPoint case study — building an AI user research tool",
  description: "The problem, the product decisions, how I kept the AI honest, and how I cut the cost per report.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="heading text-3xl">{title}</h2>
      <div className="mt-5 flex flex-col gap-4 text-[17px] leading-relaxed text-[var(--ink-soft)]">{children}</div>
    </section>
  );
}

function Decision({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] p-5 sm:p-6">
      <h3 className="heading text-xl text-[var(--ink)]">{title}</h3>
      <div className="mt-2 flex flex-col gap-3 text-base leading-relaxed">{children}</div>
    </div>
  );
}

const METRICS: [string, string][] = [
  ["Report completion rate", "Share of started reports that finish. Below 90% means search or writing is failing."],
  ["Time to report", "Median seconds from submit to report. Target under 2 minutes."],
  ["Quote traceability", "Share of quotes the model returned that map to a real source. Target 100%; anything lower is dropped and logged."],
  ["Cost per report", "API spend per completed report, and the cache hit rate that brings it down."],
  ["Copy as Markdown rate", "The best value signal available: people only export a report they plan to use."],
  ["Repeat use", "Visitors who come back for a second product within a week."],
];

export default function CaseStudy() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-8 pb-10 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <Link href="/" className="heading text-xl">
          Pain<span className="text-[var(--accent)]">Point</span>
        </Link>
        <Link href="/" className="link meta">
          Try the tool
        </Link>
      </header>

      <article className="mt-16 sm:mt-20">
        <h1 className="display text-[2.5rem] sm:text-6xl">Building an AI research tool that shows its work</h1>
        <p className="mt-6 max-w-[60ch] text-lg leading-relaxed text-[var(--ink-soft)]">
          PainPoint answers one question a product manager asks all the time: what do users actually hate about this
          product? This is how I scoped it, where I made tradeoffs, and how I kept an AI tool honest and cheap enough to
          run in public.
        </p>

        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-[var(--line)] py-6 sm:grid-cols-4">
          {[
            ["Role", "Product, design, build"],
            ["Built with", "Claude API, Next.js, Vercel"],
            ["Time", "One day"],
            ["Status", "Live, open source"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="meta">{k}</dt>
              <dd className="mt-1 font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <Section title="The problem">
          <p>
            User complaints about a product are everywhere and nowhere: app store reviews, Reddit threads, Trustpilot,
            G2, forums. Pulling them together for a competitor teardown or a planning doc takes hours of reading, and
            the result is usually a gut-feel list with no sources.
          </p>
          <p>
            Generic AI chat makes this faster but less trustworthy. It will happily produce a confident list of
            &ldquo;top complaints&rdquo; with quotes nobody can check. For a PM, an unverifiable insight is worse than
            none, because it ends up in a roadmap discussion.
          </p>
        </Section>

        <Section title="Who it's for">
          <p>Two users kept coming up, and they need different things:</p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>
              <strong className="text-[var(--ink)]">A PM researching a market or competitor.</strong> The feedback is
              public, so the tool should go and find it.
            </li>
            <li>
              <strong className="text-[var(--ink)]">A PM sitting on their own feedback.</strong> Support tickets, NPS
              comments, interview notes. None of it is on the web, so no amount of searching helps.
            </li>
          </ul>
          <p>
            So PainPoint has two modes: <em>Research a product</em> searches the web, and <em>Paste feedback</em>{" "}
            analyzes what you bring. Both produce the same report.
          </p>
        </Section>

        <Section title="What it does">
          <p>Type a product name. In about two minutes you get:</p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li>3 to 7 distinct pain points, each with severity, frequency and who it affects</li>
            <li>Real user quotes for each, linked to the page they came from</li>
            <li>A problem statement and a suggested fix, scored on Reach, Impact, Confidence and Effort and ranked by RICE</li>
            <li>A single &ldquo;fix this first&rdquo; recommendation</li>
            <li>A limitations section saying where the evidence is thin</li>
          </ul>
          <p>
            <Link href="/sample" className="link text-[var(--accent)]">See the sample report on Duolingo</Link>, built from 71
            sources.
          </p>
        </Section>

        <Section title="Key decisions">
          <Decision title="Every quote must trace back to a source">
            <p>
              This was the central product requirement. The tool keeps a numbered list of every page it reads, and the
              model must tag each quote with one of those IDs. Before anything is shown, the app checks every ID against
              the list and drops any quote that doesn&apos;t match. In the Duolingo test, all 10 quotes traced back to a
              real page.
            </p>
          </Decision>
          <Decision title="Separate research from writing">
            <p>
              One model call searches the web and takes notes; a second turns those notes into a strictly structured
              report. Splitting them made the output predictable enough to render as a designed page rather than a wall
              of chat text, and it lets paste mode reuse the writing step without any searching.
            </p>
          </Decision>
          <Decision title="Say what the evidence can't support">
            <p>
              Every report ends with limitations. On Duolingo it pointed out on its own that Reddit and G2 hadn&apos;t
              turned up in its searches and that Trustpilot skews toward billing complaints. That honesty is a feature:
              it tells the PM what to double-check before acting.
            </p>
          </Decision>
          <Decision title="Never store private feedback">
            <p>
              Web research reports are cached so repeat lookups are free. Pasted feedback is sent to the model to write
              the report and is never stored or cached, because it may contain customer data.
            </p>
          </Decision>
        </Section>

        <Section title="Bringing the cost down">
          <p>
            The first working version used Claude&apos;s most capable model with up to 8 web searches. The output was
            excellent, and one report cost about <strong className="text-[var(--ink)]">$0.70</strong>. For a free
            public tool, that doesn&apos;t scale.
          </p>
          <p>
            The main cost wasn&apos;t the searches themselves but the model rereading every accumulated search result
            after each new search, so cost grew faster than the number of searches. Three changes:
          </p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li><strong className="text-[var(--ink)]">Sonnet instead of Opus:</strong> about half the price per token, still strong at research and writing.</li>
            <li><strong className="text-[var(--ink)]">4 targeted searches instead of 8:</strong> one per source type (Reddit, app stores, review sites, &ldquo;switched to a competitor&rdquo;), with lighter reasoning during research.</li>
            <li><strong className="text-[var(--ink)]">A 7-day cache:</strong> if anyone has researched a product this week, the next visitor gets it free.</li>
          </ul>
          <p>
            The estimated cost is now around $0.10 to $0.15 per new report, and zero for cached ones. To keep the bill
            bounded no matter how much traffic arrives, each visitor gets 3 reports a day, the whole site is capped at 40
            a day, and if the rate limiter is unreachable the tool refuses to run rather than run unmetered.
          </p>
        </Section>

        <Section title="How I'd measure success">
          <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
            {METRICS.map(([name, why], i) => (
              <div key={name} className={`grid gap-1 p-4 sm:grid-cols-[13rem_1fr] sm:gap-6 ${i > 0 ? "border-t border-[var(--line)]" : ""}`}>
                <p className="font-medium text-[var(--ink)]">{name}</p>
                <p className="text-base">{why}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="What I'd build next">
          <ul className="flex list-disc flex-col gap-2 pl-5">
            <li><strong className="text-[var(--ink)]">An eval set:</strong> 20 products with hand-checked pain points, so model or prompt changes are judged on evidence instead of one-off spot checks.</li>
            <li><strong className="text-[var(--ink)]">Better source coverage:</strong> direct Reddit and Google Play data, since web search doesn&apos;t always surface them.</li>
            <li><strong className="text-[var(--ink)]">Compare mode:</strong> two products side by side, which is how competitive research actually happens.</li>
            <li><strong className="text-[var(--ink)]">Trends:</strong> rerun monthly and show which complaints are growing or fading.</li>
            <li><strong className="text-[var(--ink)]">Export to where work happens:</strong> Jira, Linear or Notion, not just Markdown.</li>
          </ul>
        </Section>

        <Section title="What I learned">
          <p>
            With AI products, the model is rarely the hard part. The product work is deciding what the output has to
            guarantee (here: every claim is checkable), designing around what the model gets wrong, and treating cost
            as a product constraint from day one rather than a surprise on the first bill.
          </p>
        </Section>

        <div className="mt-16 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">Try PainPoint</Link>
          <a href="https://github.com/JayC09/painpoint" target="_blank" rel="noopener noreferrer" className="btn-ghost">
            View the code
          </a>
        </div>
      </article>

      <footer className="meta mt-24 border-t border-[var(--line)] pt-6">
        Built with Claude and Next.js.
      </footer>
    </main>
  );
}
