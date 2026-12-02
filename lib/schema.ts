import { z } from "zod";

const score = z.number().int().min(1).max(5);

export const ReportSchema = z.object({
  product: z.string().describe("Product name as the user wrote it, corrected for spelling"),
  summary: z.string().describe("2-3 sentence overview of what users struggle with most"),
  overall_sentiment: z.enum(["very_negative", "negative", "mixed", "positive", "very_positive"]),
  themes: z
    .array(
      z.object({
        title: z.string().describe("Short name for the pain point, 2-6 words"),
        description: z.string().describe("What goes wrong for users, 1-2 sentences"),
        severity: z.enum(["low", "medium", "high", "critical"]),
        frequency: z.enum(["rare", "occasional", "common", "very_common"]),
        affected_users: z.string().describe("Which users hit this, e.g. 'new users on mobile'"),
        quotes: z
          .array(
            z.object({
              text: z.string().describe("Verbatim or near-verbatim user words, under 40 words"),
              source_id: z.string().describe("ID of the source this quote came from, e.g. S3 or F12"),
            }),
          )
          .describe("1-3 supporting quotes, each tied to a real source ID from the list"),
        opportunity: z.object({
          problem_statement: z.string().describe("'[User] needs a way to [goal] because [insight]'"),
          suggested_fix: z.string().describe("A concrete product change, one sentence"),
          reach: score.describe("1-5: how many users this affects"),
          impact: score.describe("1-5: how much fixing it improves their experience"),
          confidence: score.describe("1-5: how strong the evidence is"),
          effort: score.describe("1-5: rough build effort, 5 = hardest"),
        }),
      }),
    )
    .describe("3-7 distinct pain point themes"),
  top_recommendation: z.object({
    title: z.string(),
    rationale: z.string().describe("Why fix this first, 2-3 sentences, referencing the evidence"),
  }),
  coverage_notes: z
    .string()
    .describe("Limitations: thin evidence, skewed sources, outdated complaints, anything a PM should double-check"),
});

export type Report = z.infer<typeof ReportSchema>;

export type Source = { id: string; title: string; url?: string };

export type RankedTheme = Report["themes"][number] & { rice: number };

/** RICE-style score (reach x impact x confidence / effort), highest first. */
export function rankThemes(report: Report, sources: Source[]): RankedTheme[] {
  const ids = new Set(sources.map((s) => s.id));
  return report.themes
    .map((t) => ({
      ...t,
      // Drop any quote that doesn't point at a source we actually have.
      quotes: t.quotes.filter((q) => ids.has(q.source_id)),
      rice:
        Math.round(
          ((t.opportunity.reach * t.opportunity.impact * t.opportunity.confidence) /
            t.opportunity.effort) *
            10,
        ) / 10,
    }))
    .sort((a, b) => b.rice - a.rice);
}

export type ReportEvent = {
  type: "report";
  report: Report;
  themes: RankedTheme[];
  sources: Source[];
  mode: "search" | "paste";
  generatedAt: string;
  cached?: boolean;
};

export type StreamEvent =
  | { type: "status"; message: string }
  | { type: "search"; query: string }
  | { type: "sources"; count: number }
  | ReportEvent
  | { type: "error"; message: string };
