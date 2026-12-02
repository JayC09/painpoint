import Link from "next/link";
import { PainPointApp } from "@/components/painpoint-app";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-8 pb-10 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <p className="heading text-xl">
          Pain<span className="text-[var(--accent)]">Point</span>
        </p>
        <nav className="flex items-center gap-5">
          <Link href="/case-study" className="link meta">
            Case study
          </Link>
          <a href="https://github.com/JayC09/painpoint" target="_blank" rel="noopener noreferrer" className="link meta">
            GitHub
          </a>
        </nav>
      </header>

      <section className="mt-16 mb-10 sm:mt-24 sm:mb-12">
        <h1 className="display text-[2.75rem] sm:text-7xl">What do users hate about it?</h1>
        <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-[var(--ink-soft)]">
          Name any product. PainPoint reads public reviews and discussions, groups the complaints,
          ranks them by RICE, and links every quote back to its source.
        </p>
      </section>

      <PainPointApp />

      <footer className="meta mt-24 border-t border-[var(--line)] pt-6">
        Built with Claude and Next.js. Reports are AI-generated from public sources; check the linked evidence before acting on them.
      </footer>
    </main>
  );
}
