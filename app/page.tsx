import { PainPointApp } from "@/components/painpoint-app";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-10 sm:py-16">
      <header className="flex items-center justify-between">
        <p className="font-semibold tracking-tight">
          Pain<span className="text-[var(--accent)]">Point</span>
        </p>
        <a href="https://github.com/JayC09/painpoint" target="_blank" rel="noopener noreferrer" className="link text-sm text-[var(--muted)]">
          GitHub
        </a>
      </header>

      <section className="mt-14 mb-10 sm:mt-20">
        <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
          What do users hate about it?
        </h1>
        <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-[var(--ink-soft)]">
          Name any product. PainPoint reads public reviews and discussions, groups the complaints,
          ranks them by RICE, and links every quote back to its source.
        </p>
      </section>

      <PainPointApp />

      <footer className="mt-24 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)]">
        Built with Claude and Next.js. Reports are AI-generated from public sources; check the linked evidence before acting on them.
      </footer>
    </main>
  );
}
