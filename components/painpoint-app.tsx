"use client";

import { useEffect, useRef, useState } from "react";
import type { StreamEvent } from "@/lib/schema";
import sample from "@/lib/samples/duolingo.json";
import { SearchIcon } from "./icons";
import { ReportView, type ReportData } from "./report-view";

type Mode = "search" | "paste";
type Phase = "idle" | "running" | "done" | "error";

const SAMPLE = sample as unknown as ReportData;

export function PainPointApp() {
  const [mode, setMode] = useState<Mode>("search");
  const [product, setProduct] = useState("");
  const [focus, setFocus] = useState("");
  const [feedback, setFeedback] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [status, setStatus] = useState("");
  const [searches, setSearches] = useState<string[]>([]);
  const [sourceCount, setSourceCount] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReportData | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase !== "running") return;
    const start = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (result) reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  function showSample() {
    setResult(SAMPLE);
    setIsSample(true);
    setPhase("done");
    setError("");
  }

  function handle(event: StreamEvent) {
    switch (event.type) {
      case "status":
        setStatus(event.message);
        break;
      case "search":
        setSearches((s) => [...s, event.query]);
        break;
      case "sources":
        setSourceCount(event.count);
        break;
      case "report":
        setResult({ ...event, searches: [] });
        setPhase("done");
        break;
      case "error":
        setError(event.message);
        setPhase("error");
        break;
    }
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPhase("running");
    setStatus(mode === "search" ? "Starting research" : "Reading your feedback");
    setSearches([]);
    setSourceCount(0);
    setError("");
    setResult(null);
    setIsSample(false);
    setElapsed(0);

    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, product, focus, feedback }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong. Please try again.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as StreamEvent;
          if (event.type === "report" || event.type === "error") finished = true;
          handle(event);
        }
      }
      if (!finished) throw new Error("The connection dropped before the report finished. Please try again.");
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPhase("error");
    }
  }

  function cancel() {
    abortRef.current?.abort();
    setPhase("idle");
  }

  const running = phase === "running";
  const canSubmit = product.trim().length > 0 && (mode === "search" || feedback.trim().length > 0) && !running;

  return (
    <div className="flex flex-col gap-12">
      <form onSubmit={run} className="flex flex-col gap-5" aria-busy={running}>
        <div role="tablist" aria-label="Input mode" className="inline-flex w-fit max-w-full rounded-full border border-[var(--line)] p-1 text-sm">
          {(
            [
              ["search", "Research a product"],
              ["paste", "Paste feedback"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              disabled={running}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 font-medium transition-colors sm:px-4 ${
                mode === value ? "bg-[var(--ink)] text-[var(--paper)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={`grid gap-3 ${mode === "search" ? "sm:grid-cols-[1fr_auto]" : ""}`}>
          <label className="sr-only" htmlFor="product">Product name</label>
          <input
            id="product"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            maxLength={80}
            placeholder={mode === "search" ? "Product, e.g. Notion or Spotify" : "Product name"}
            className="field text-lg"
            autoComplete="off"
            disabled={running}
          />
          {mode === "search" && (
            <button type="submit" disabled={!canSubmit} className="btn-primary order-last sm:order-none">
              Find pain points
            </button>
          )}
          {mode === "search" && (
            <div className="sm:col-span-2">
              <label className="sr-only" htmlFor="focus">Focus area (optional)</label>
              <input
                id="focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                maxLength={80}
                placeholder="Optional focus: onboarding, pricing, mobile app…"
                className="field text-sm"
                disabled={running}
              />
            </div>
          )}
        </div>

        {mode === "paste" && (
          <div className="flex flex-col gap-3">
            <label className="sr-only" htmlFor="feedback">Feedback</label>
            <textarea
              id="feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={9}
              maxLength={60000}
              placeholder={"Paste support tickets, NPS comments, interview notes or reviews.\nOne piece of feedback per line."}
              className="field resize-y text-[15px] leading-relaxed"
              disabled={running}
            />
            <div className="flex items-center justify-between gap-4">
              <p className="meta">
                Not stored. Sent to Claude only to write this report.
              </p>
              <button type="submit" disabled={!canSubmit} className="btn-primary">
                Analyze feedback
              </button>
            </div>
          </div>
        )}

        {!running && !result && (
          <p className="meta">
            3 free reports per day.{" "}
            <button type="button" onClick={showSample} className="link">
              See a sample report on Duolingo
            </button>
          </p>
        )}
      </form>

      {running && (
        <section aria-live="polite" className="rise rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-medium">{status}…</p>
            <p className="num meta">
              {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
            </p>
          </div>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-[var(--line)]">
            <div className="progress-bar h-full w-1/3 rounded-full bg-[var(--accent)]" />
          </div>
          {mode === "search" && (
            <>
              <p className="meta mt-4">
                {sourceCount > 0 ? `${sourceCount} sources found so far. ` : ""}Usually takes about 2 minutes.
              </p>
              {searches.length > 0 && (
                <ul className="mt-4 flex flex-col gap-1.5 text-sm">
                  {searches.map((q, i) => (
                    <li key={i} className="rise flex items-center gap-2.5 text-[var(--ink-soft)]">
                      <SearchIcon className="shrink-0 text-[var(--accent)]" />
                      <span>Searched “{q}”</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          <button type="button" onClick={cancel} className="link mt-5 text-sm">
            Cancel
          </button>
        </section>
      )}

      {phase === "error" && (
        <div role="alert" className="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/5 p-5 text-sm">
          <p>{error}</p>
          <button type="button" onClick={showSample} className="link mt-2">
            See the sample report instead
          </button>
        </div>
      )}

      {result && (
        <div ref={reportRef} className="rise scroll-mt-8">
          {result.cached && !isSample && (
            <p className="mb-6 rounded-xl bg-[var(--surface)] px-4 py-3 text-sm">
              Someone researched {result.report.product} recently, so this is that report from {result.generatedAt}. It didn&apos;t use one of your free reports.
            </p>
          )}
          {isSample && (
            <p className="mb-8 rounded-xl bg-[var(--accent-tint)] px-4 py-3 text-sm">
              Sample report, generated {SAMPLE.generatedAt}. Run your own above.
            </p>
          )}
          <ReportView data={result} />
        </div>
      )}
    </div>
  );
}
