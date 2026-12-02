"use client";

import { useState } from "react";
import type { RankedTheme, Report, Source } from "@/lib/schema";
import { CheckIcon, CopyIcon, ExternalIcon } from "./icons";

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
  // "(S1, S2, S3)" reads as clutter once IDs are superscripts: drop parentheses that only wrap citations.
  const clean = text.replace(/\s*\(\s*((?:[SF]\d{1,3}[\s,–-]*)+)\)/g, (_, inner: string) => "​" + inner.trim());
  const parts = clean.split(/\b([SF]\d{1,3})\b/g);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) {
          // Separators between two citations become a thin gap (or an en dash for ranges).
          const between = i > 0 && i < parts.length - 1;
          if (between && /^[\s,]+$/.test(part)) return <span key={i} className="cite">,</span>;
          if (between && /^\s*[–-]\s*$/.test(part)) return <span key={i} className="cite">{"–"}</span>;
          return part;
        }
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
      <span className="text-xs font-medium text-[var(--muted)]">{name}</span>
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
    <article className="flex flex-col gap-12">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="meta num">
            {mode === "search" ? `${sources.length} sources read` : `${sources.length} pieces of feedback`} ·{" "}
            Sentiment: {SENTIMENT[report.overall_sentiment]}
          </p>
          <button type="button" onClick={copy} className="btn-ghost text-sm">
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied" : "Copy as Markdown"}
          </button>
        </div>
        <h2 className="display text-4xl sm:text-5xl">What users hate about {report.product}</h2>
        <p className="max-w-[65ch] text-lg leading-relaxed text-[var(--ink-soft)]"><Cited text={report.summary} byId={byId} /></p>
      </header>

      <section className="rounded-2xl bg-[var(--accent-tint)] p-6 sm:p-8">
        <h3 className="heading text-2xl sm:text-3xl">
          <span className="text-[var(--accent)]">Fix first:</span> {report.top_recommendation.title}
        </h3>
        <p className="mt-3 max-w-[65ch] leading-relaxed text-[var(--ink-soft)]"><Cited text={report.top_recommendation.rationale} byId={byId} /></p>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="heading text-2xl sm:text-3xl">Pain points, ranked</h3>
          <p className="meta">RICE = Reach × Impact × Confidence ÷ Effort</p>
        </div>
        <ol className="flex flex-col gap-4">
          {themes.map((t, i) => (
            <li key={t.title} className="rounded-2xl border border-[var(--line)] p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <span className="num meta" aria-label={`Rank ${i + 1}`}>#{i + 1}</span>
                  <h4 className="heading text-xl sm:text-2xl">{t.title}</h4>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-medium ${SEVERITY_STYLE[t.severity]}`}>{label(t.severity)}</span>
                  <span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[var(--muted)]">{label(t.frequency)}</span>
                  <span className="num rounded-full bg-[var(--ink)] px-2.5 py-1 font-semibold text-[var(--paper)]">RICE {t.rice}</span>
                </div>
              </div>

              <p className="mt-3 max-w-[65ch] leading-relaxed text-[var(--ink-soft)]"><Cited text={t.description} byId={byId} /></p>
              <p className="meta mt-2">Affects: {t.affected_users}</p>

              {t.quotes.length > 0 && (
                <ul className="mt-5 flex flex-col gap-3 pl-3">
                  {t.quotes.map((q, qi) => {
                    const s = byId.get(q.source_id);
                    const href = safeUrl(s?.url);
                    return (
                      <li key={qi} className="quote">
                        “{q.text}”{" "}
                        {href ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="link ml-1.5 inline-flex items-center gap-1 whitespace-nowrap font-sans text-xs not-italic text-[var(--muted)]">
                            {hostname(href)}
                            <ExternalIcon className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="font-sans text-xs not-italic text-[var(--muted)]">({q.source_id})</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="mt-6 flex flex-col gap-4 rounded-xl bg-[var(--surface)] p-4 sm:p-5">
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

      <section className="border-t border-[var(--line)] pt-8">
        <h3 className="heading text-2xl">Limitations</h3>
        <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-soft)]"><Cited text={report.coverage_notes} byId={byId} /></p>
      </section>

      <details className="group">
        <summary className="cursor-pointer font-medium marker:text-[var(--muted)]">
          {mode === "search" ? `All ${sources.length} sources` : `All ${sources.length} feedback entries`}{" "}
          <span className="text-[var(--muted)]">({cited.size} quoted)</span>
        </summary>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {sources.map((s) => {
            const href = safeUrl(s.url);
            return (
              <li key={s.id} className="flex gap-2">
                <span className={`num w-8 shrink-0 text-xs leading-6 ${cited.has(s.id) ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>{s.id}</span>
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
