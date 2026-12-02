"use client";

import { useState } from "react";
import type { RankedTheme, Report, Source } from "@/lib/schema";

export type ReportData = {
  report: Report;
  themes: RankedTheme[];
  sources: Source[];
  mode: "search" | "paste";
  generatedAt: string;
  searches: string[];
  cached?: boolean;
};

const SENTIMENT: Record<Report["overall_sentiment"], string> = {
  very_negative: "Very negative",
  negative: "Negative",
  mixed: "Mixed",
  positive: "Positive",
  very_positive: "Very positive",
};

const SEVERITY_STYLE: Record<RankedTheme["severity"], string> = {
  critical: "bg-[var(--danger)] text-white",
  high: "bg-[var(--danger)]/15 text-[var(--danger)]",
  medium: "bg-[var(--warn)]/20 text-[var(--ink)]",
  low: "bg-[var(--line)] text-[var(--muted)]",
};

const label = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function safeUrl(url?: string) {
  return url && url.startsWith("https://") ? url : undefined;
}

function hostname(url?: string) {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
}

function toMarkdown({ report, themes, sources }: ReportData) {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const lines = [
    `# ${report.product}: user pain points`,
    "",
    report.summary,
    "",
    `**Overall sentiment:** ${SENTIMENT[report.overall_sentiment]}`,
    "",
    `## Fix first: ${report.top_recommendation.title}`,
    "",
    report.top_recommendation.rationale,
    "",
    "## Pain points (ranked by RICE)",
  ];
  themes.forEach((t, i) => {
    const o = t.opportunity;
    lines.push(
      "",
      `### ${i + 1}. ${t.title}`,
      `Severity: ${label(t.severity)} · Frequency: ${label(t.frequency)} · RICE ${t.rice} (R${o.reach} I${o.impact} C${o.confidence} E${o.effort})`,
      "",
      t.description,
      "",
      `**Who:** ${t.affected_users}`,
      "",
      ...t.quotes.map((q) => {
        const s = byId.get(q.source_id);
        return `> "${q.text}" ${s?.url ? `([source](${s.url}))` : `(${q.source_id})`}`;
      }),
      "",
      `**Problem:** ${o.problem_statement}`,
      `**Suggested fix:** ${o.suggested_fix}`,
    );
  });
  lines.push("", "## Limitations", "", report.coverage_notes, "", "_Generated with PainPoint_");
  return lines.join("\n");
}

/** Renders prose with source IDs (S3, F12, S10-S19) turned into small links to the source. */
function Cited({ text, byId }: { text: string; byId: Map<string, Source> }) {
  const parts = text.split(/\b([SF]\d{1,3})\b/g);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const href = safeUrl(byId.get(part)?.url);
        return href ? (
          <a key={i} href={href} target="_blank" rel="noopener noreferrer" title={byId.get(part)?.title} className="cite">
            {part}
          </a>
        ) : (
          <span key={i} className="cite">{part}</span>
        );
      })}
    </>
  );
}

function Score({ name, value, hint }: { name: string; value: number; hint: string }) {
  return (
    <div title={hint} className="flex flex-col items-center gap-1">
      <span className="text-[11px] uppercase tracking-wider text-[var(--muted)]">{name}</span>
      <span className="flex gap-0.5" aria-label={`${name} ${value} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`h-1.5 w-3 rounded-full ${n <= value ? "bg-[var(--ink)]" : "bg-[var(--line)]"}`} />
        ))}
      </span>
    </div>
  );
}

export function ReportView({ data }: { data: ReportData }) {
  const { report, themes, sources, mode } = data;
  const [copied, setCopied] = useState(false);
  const byId = new Map(sources.map((s) => [s.id, s]));
  const cited = new Set(themes.flatMap((t) => t.quotes.map((q) => q.source_id)));

  async function copy() {
    await navigator.clipboard.writeText(toMarkdown(data));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--muted)]">
            {mode === "search" ? `${sources.length} sources read` : `${sources.length} pieces of feedback`} ·{" "}
            Sentiment: {SENTIMENT[report.overall_sentiment]}
          </p>
          <button type="button" onClick={copy} className="btn-ghost text-sm">
            {copied ? "Copied" : "Copy as Markdown"}
          </button>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">What users hate about {report.product}</h2>
        <p className="max-w-[65ch] text-lg leading-relaxed text-[var(--ink-soft)]"><Cited text={report.summary} byId={byId} /></p>
      </header>

      <section className="rounded-2xl bg-[var(--ink)] p-6 text-[var(--paper)] sm:p-8">
        <p className="text-xs uppercase tracking-widest opacity-60">Fix this first</p>
        <h3 className="mt-2 text-2xl font-semibold">{report.top_recommendation.title}</h3>
        <p className="mt-3 max-w-[65ch] leading-relaxed opacity-85"><Cited text={report.top_recommendation.rationale} byId={byId} /></p>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-xl font-semibold">Pain points, ranked</h3>
          <p className="text-xs text-[var(--muted)]" title="Reach × Impact × Confidence ÷ Effort">
            Ranked by RICE score
          </p>
        </div>
        <ol className="flex flex-col gap-4">
          {themes.map((t, i) => (
            <li key={t.title} className="rounded-2xl border border-[var(--line)] p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <span className="tabular-nums text-sm text-[var(--muted)]">{String(i + 1).padStart(2, "0")}</span>
                  <h4 className="text-lg font-semibold">{t.title}</h4>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-medium ${SEVERITY_STYLE[t.severity]}`}>{label(t.severity)}</span>
                  <span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[var(--muted)]">{label(t.frequency)}</span>
                  <span className="rounded-full border border-[var(--line)] px-2.5 py-1 tabular-nums font-medium">RICE {t.rice}</span>
                </div>
              </div>

              <p className="mt-3 max-w-[65ch] leading-relaxed text-[var(--ink-soft)]"><Cited text={t.description} byId={byId} /></p>
              <p className="mt-1 text-sm text-[var(--muted)]">Affects: {t.affected_users}</p>

              {t.quotes.length > 0 && (
                <ul className="mt-4 flex flex-col gap-2">
                  {t.quotes.map((q, qi) => {
                    const s = byId.get(q.source_id);
                    const href = safeUrl(s?.url);
                    return (
                      <li key={qi} className="border-l-2 border-[var(--accent)] pl-4 text-[15px]">
                        <q className="italic">{q.text}</q>{" "}
                        {href ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="link whitespace-nowrap text-xs not-italic">
                            {hostname(href)} ↗
                          </a>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">({q.source_id})</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="mt-5 flex flex-col gap-4 rounded-xl bg-[var(--surface)] p-4">
                <div className="flex flex-col gap-2 text-sm">
                  <p><span className="font-medium">Problem: </span>{t.opportunity.problem_statement}</p>
                  <p><span className="font-medium">Suggested fix: </span>{t.opportunity.suggested_fix}</p>
                </div>
                <div className="flex flex-wrap gap-5 border-t border-[var(--line)] pt-3">
                  <Score name="Reach" value={t.opportunity.reach} hint="How many users this affects" />
                  <Score name="Impact" value={t.opportunity.impact} hint="How much fixing it helps" />
                  <Score name="Conf." value={t.opportunity.confidence} hint="How strong the evidence is" />
                  <Score name="Effort" value={t.opportunity.effort} hint="Rough build effort (5 = hardest)" />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-dashed border-[var(--line)] p-6">
        <h3 className="font-semibold">Limitations</h3>
        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-soft)]"><Cited text={report.coverage_notes} byId={byId} /></p>
      </section>

      <details className="group">
        <summary className="cursor-pointer text-sm font-medium">
          {mode === "search" ? `All ${sources.length} sources` : `All ${sources.length} feedback entries`}{" "}
          <span className="text-[var(--muted)]">({cited.size} quoted)</span>
        </summary>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {sources.map((s) => {
            const href = safeUrl(s.url);
            return (
              <li key={s.id} className="flex gap-2">
                <span className={`tabular-nums text-xs ${cited.has(s.id) ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>{s.id}</span>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="link truncate">
                    {s.title || hostname(href)}
                  </a>
                ) : (
                  <span className="truncate text-[var(--ink-soft)]">{s.title}</span>
                )}
              </li>
            );
          })}
        </ul>
      </details>
    </article>
  );
}
