import type { Metadata } from "next";
import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DropRouter — Send it once. Then it's gone.",
  description:
    "Courier-style temporary file drops, direct WebRTC P2P transfers, and one-time secret notes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${inter.variable} ${interTight.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--ink)]">
        <ThemeProvider>
          <Navbar />
          <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 sm:px-6 py-8 sm:py-12 flex flex-col relative">
            {children}
          </main>
          <footer className="w-full border-t border-[var(--hairline)] mt-16 sm:mt-24">
            <div className="max-w-[1200px] mx-auto px-5 sm:px-6 py-12 space-y-8">
              <p
                aria-hidden="true"
                className="font-[family-name:var(--font-display)] font-extrabold tracking-[-0.05em] leading-[0.88] text-[clamp(48px,11vw,136px)] text-[var(--ink)] opacity-15 select-none"
              >
                DROPROUTER
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[var(--hairline)] text-[13px] text-[var(--muted)]">
                <div className="flex flex-wrap items-center gap-6">
                  <Link href="/how-it-works" className="hover:text-[var(--ink)] transition-colors">
                    How it works
                  </Link>
                  <Link href="/security" className="hover:text-[var(--ink)] transition-colors">
                    Security
                  </Link>
                  <Link href="/faq" className="hover:text-[var(--ink)] transition-colors">
                    FAQ
                  </Link>
                  <Link href="/privacy" className="hover:text-[var(--ink)] transition-colors">
                    Privacy & Terms
                  </Link>
                  <Link href="/about" className="hover:text-[var(--ink)] transition-colors">
                    About
                  </Link>
                </div>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--ink)] transition-colors"
                >
                  GitHub
                </a>
              </div>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
