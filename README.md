# PainPoint

Ask "what's wrong with this product?" and get a ranked, sourced report of user pain points.

PainPoint searches public sources (Reddit, app store reviews, G2/Capterra, Hacker News),
groups the complaints into themes, scores them, and links every claim back to where it came from.
It also has a paste mode for private feedback such as support tickets or NPS comments.

Built with Next.js, the Claude API (web search tool) and Vercel.

## Status

Work in progress. See the case study (coming soon) for the product thinking behind it.

## Run locally

```bash
npm install
cp .env.example .env.local   # add your ANTHROPIC_API_KEY
npm run dev
```
