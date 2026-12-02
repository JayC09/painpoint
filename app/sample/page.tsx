import type { Metadata } from "next";
import Link from "next/link";
import { ReportView, type ReportData } from "@/components/report-view";
import sample from "@/lib/samples/duolingo.json";

export const metadata: Metadata = {
  title: "Sample PainPoint report: Duolingo",
  description: "What users hate about Duolingo, ranked by RICE, with every quote linked to its source.",
};

const SAMPLE = sample as unknown as ReportData;

export default function SamplePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-8 pb-10 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <Link href="/" className="heading text-xl">
          Pain<span className="text-[var(--accent)]">Point</span>
        </Link>
        <nav className="flex items-center gap-5">
          <Link href="/case-study" className="link meta">Case study</Link>
          <Link href="/" className="link meta">Run your own</Link>
        </nav>
      </header>
      <p className="mt-12 mb-8 rounded-xl bg-[var(--accent-tint)] px-4 py-3 text-sm">
        Sample report, generated {SAMPLE.generatedAt}.{" "}
        <Link href="/" className="link">Run one on any product</Link>.
      </p>
      <ReportView data={SAMPLE} />
      <footer className="meta mt-24 border-t border-[var(--line)] pt-6">
        Reports are AI-generated from public sources; check the linked evidence before acting on them.
      </footer>
    </main>
  );
}
