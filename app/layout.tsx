import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Newsreader } from "next/font/google";
import "./globals.css";

// Interface text: a warm grotesk that stays legible at small sizes.
const sans = Hanken_Grotesk({
  variable: "--font-ui",
  subsets: ["latin"],
});

// Headings and report prose accents: an editorial serif, so the output reads like a research brief.
const serif = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "PainPoint — find what users hate about any product",
  description: "AI research tool that scans public reviews and discussions to surface and rank user pain points, with sources.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#151412" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
