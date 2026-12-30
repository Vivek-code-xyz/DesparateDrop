import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";
import { FooterInfoBar } from "@/components/FooterInfoBar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://desperatedrop.vercel.app"),
  title: {
    default: "DesperateDrop — Send it once. Then it's gone.",
    template: "%s | DesperateDrop",
  },
  description:
    "Temporary cloud file drops, direct browser-to-browser WebRTC P2P transfers, and reveal-gated secret notes.",
  keywords: [
    "file transfer",
    "ephemeral file sharing",
    "WebRTC P2P",
    "secret note",
    "temporary file drop",
  ],
  openGraph: {
    type: "website",
    url: "https://desperatedrop.vercel.app",
    siteName: "DesperateDrop",
    title: "DesperateDrop — Send it once. Then it's gone.",
    description:
      "Temporary cloud file drops, direct browser-to-browser WebRTC P2P transfers, and reveal-gated secret notes.",
  },
  twitter: {
    card: "summary_large_image",
    title: "DesperateDrop — Send it once. Then it's gone.",
    description:
      "Temporary cloud file drops, direct browser-to-browser WebRTC P2P transfers, and reveal-gated secret notes.",
  },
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
      className={`${jakarta.variable} ${jetbrains.variable}`}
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
                className="font-[family-name:var(--font-display)] font-bold tracking-[-0.04em] leading-[0.9] text-[clamp(38px,9vw,112px)] text-[var(--ink)] opacity-15 select-none"
              >
                DESPERATEDROP
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[var(--hairline)] text-[13px] text-[var(--muted)]">
                <FooterInfoBar />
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
