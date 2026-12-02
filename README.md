# PainPoint

**Ask "what do users hate about this product?" and get a ranked, sourced answer in about two minutes.**

[Try it](https://painpoint-gray.vercel.app) · [Sample report (Duolingo)](https://painpoint-gray.vercel.app/sample) · [Case study](https://painpoint-gray.vercel.app/case-study)

PainPoint searches public feedback (app store reviews, Reddit, Trustpilot, G2, forums), groups the complaints into
distinct pain points, scores each one with RICE, and links every quote back to the page it came from. It also has a
paste mode for private feedback such as support tickets, NPS comments or interview notes.

## Why it exists

Pulling user complaints together for a competitor teardown or planning doc takes hours, and generic AI chat gives you
confident lists with quotes nobody can check. PainPoint's core rule: **every claim must be traceable to a source.**

## What a report contains

- 3 to 7 pain points with severity, frequency and who is affected
- Verbatim user quotes, each linked to its source
- A problem statement and suggested fix per pain point, scored on Reach, Impact, Confidence and Effort
- One "fix this first" recommendation
- A limitations section that says where the evidence is thin
- Copy as Markdown for pasting into docs

## How it works

```
Product name ──► 1. Research (Claude + web search, max 4 searches)
                    tracks every page read as S1, S2, …
                         │
Pasted feedback ─────────┤ entries numbered F1, F2, …
                         ▼
                 2. Write report (Claude, structured output)
                    every quote must cite a source ID
                         │
                         ▼
                 3. Verify: quotes whose ID isn't in the source list are dropped
                    rank pain points by RICE
```

Progress streams to the browser as it happens (each search, sources found so far).

## Product decisions

| Decision | Why |
|---|---|
| Two modes: web research and paste | Competitive research uses public data; your own feedback isn't on the web. |
| Separate research and writing steps | Makes the output predictable enough to render as a designed report, and lets paste mode reuse the writer. |
| Quotes must cite real source IDs | An unverifiable insight is worse than none once it reaches a roadmap discussion. |
| Limitations section in every report | Tells the reader what to double-check. |
| Pasted feedback is never stored | It may contain customer data. |

## Cost controls

The first version cost about **$0.70 per report** (Opus, 8 searches). Changes:

- **Claude Sonnet 5.5** instead of Opus for both steps
- **4 targeted searches** instead of 8, with low reasoning effort during research (each search adds results the model rereads, so cost grows faster than the search count)
- **7-day cache** of web research reports in Redis: repeat products are free

Estimated cost is now about $0.10–0.15 per new report. Spend is capped with **3 reports per visitor per day** and
**40 per site per day**; if the rate limiter can't be reached, reports are refused rather than run unmetered.

## Tech

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Anthropic SDK (Claude Sonnet 5.5, web search tool, structured
outputs, Zod) · Redis (rate limiting and cache) · Vercel

```
app/page.tsx                 home page
app/api/report/route.ts      streaming report endpoint, cache, rate limit
app/case-study/page.tsx      case study
app/sample/page.tsx          static sample report
lib/engine.ts                research and report-writing steps
lib/schema.ts                report schema and RICE ranking
lib/ratelimit.ts, cache.ts   Redis helpers
components/                  form, progress and report UI
```

## Run locally

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY and REDIS_URL
npm run dev
```

Reports are AI-generated from public sources. Check the linked evidence before acting on them.
