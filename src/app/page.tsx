"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  CloudUpload,
  Database,
  FileText,
  Radio,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { CodeBoxes } from "@/components/CodeBoxes";
import { FileOrbitWheel } from "@/components/FileOrbitWheel";

const quickCards = [
  {
    href: "/upload?mode=remote",
    icon: CloudUpload,
    title: "Send files",
    meta: "5 files · 60 MB",
  },
  {
    href: "/upload?mode=p2p",
    icon: Radio,
    title: "Direct P2P",
    meta: "Live WebRTC",
  },
  {
    href: "/message",
    icon: FileText,
    title: "Secret note",
    meta: "Burn on read",
  },
];

function RouteIllustration({ kind }: { kind: "remote" | "p2p" | "note" }) {
  if (kind === "remote") {
    return (
      <svg viewBox="0 0 64 52" fill="none" className="w-14 h-12 shrink-0" aria-hidden="true">
        <rect x="10" y="6" width="38" height="28" rx="5" fill="#1557B0" opacity="0.5" />
        <path
          d="M6 16C6 13.7909 7.79086 12 10 12H22L26 16H50C52.2091 16 54 17.7909 54 20V42C54 44.2091 52.2091 46 50 46H10C7.79086 46 6 44.2091 6 42V16Z"
          fill="#1A73E8"
        />
        <path
          d="M30 35V25M30 25L26 29M30 25L34 29"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "p2p") {
    return (
      <svg viewBox="0 0 72 52" fill="none" className="w-16 h-12 shrink-0" aria-hidden="true">
        <rect x="4" y="14" width="22" height="16" rx="3" fill="#1A73E8" />
        <path d="M2 32H28L26 36H4L2 32Z" fill="#1557B0" />
        <rect x="46" y="14" width="22" height="16" rx="3" fill="#5F6368" />
        <path d="M44 32H70L68 36H46L44 32Z" fill="#3C4043" />
        <path
          d="M30 22H42M30 22L33 19M30 22L33 25M42 22L39 19M42 22L39 25"
          stroke="#8AB4F8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 52" fill="none" className="w-14 h-12 shrink-0" aria-hidden="true">
      <rect x="10" y="6" width="32" height="38" rx="4" fill="#8AB4F8" />
      <line x1="17" y1="15" x2="35" y2="15" stroke="#1557B0" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="17" y1="22" x2="35" y2="22" stroke="#1557B0" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="17" y1="29" x2="28" y2="29" stroke="#1557B0" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="34" y="24" width="20" height="18" rx="4" fill="#1A73E8" stroke="#E8F0FE" strokeWidth="1.5" />
      <path d="M39 24V20C39 17.2386 41.2386 15 44 15C46.7614 15 49 17.2386 49 20V24" stroke="#E8F0FE" strokeWidth="2" />
      <circle cx="44" cy="33" r="2" fill="#FFFFFF" />
    </svg>
  );
}

const routes = [
  {
    code: "ROUTE 01",
    kind: "remote" as const,
    name: "Remote drop",
    href: "/upload?mode=remote",
    cta: "Start remote drop",
    summary:
      "Async handoff backed by signed temporary storage. Best when the receiver is offline.",
    specs: [
      { label: "Limit", value: "5 files, 60 MB each" },
      { label: "Lifetime", value: "7 min or 1 claim" },
    ],
  },
  {
    code: "ROUTE 02",
    kind: "p2p" as const,
    name: "Direct P2P",
    href: "/upload?mode=p2p",
    cta: "Open P2P room",
    summary:
      "Encrypted browser-to-browser stream over WebRTC. Zero cloud file storage.",
    specs: [
      { label: "Limit", value: "Unlimited size" },
      { label: "Lifetime", value: "10 min room" },
    ],
  },
  {
    code: "ROUTE 03",
    kind: "note" as const,
    name: "Secret note",
    href: "/message",
    cta: "Seal a note",
    summary:
      "Short-lived text with a manual reveal gate so link preview bots never burn it.",
    specs: [
      { label: "Limit", value: "5,000 characters" },
      { label: "Lifetime", value: "5 min or 1 read" },
    ],
  },
];

const steps = [
  {
    num: "01",
    icon: Upload,
    title: "Add files or a note",
    detail: "Drop up to 5 files for Remote, open a live P2P stream, or write a one-time note.",
  },
  {
    num: "02",
    icon: Share2,
    title: "Share code, link, or QR",
    detail: "Send the 6-digit code, direct URL, or scannable QR across any device.",
  },
  {
    num: "03",
    icon: Trash2,
    title: "Claimed and purged",
    detail: "Once downloaded or expired, files and session metadata are deleted.",
  },
];

const guarantees = [
  {
    icon: Database,
    title: "What is stored",
    detail:
      "Remote drops store files and session metadata on Cloudinary until claimed or expired. Direct P2P stores only WebRTC handshake signals.",
  },
  {
    icon: Clock,
    title: "For how long",
    detail:
      "Remote drops expire in 7 minutes, secret notes in 5 minutes, and P2P rooms in 10 minutes.",
  },
  {
    icon: ShieldCheck,
    title: "Who can read it",
    detail:
      "Anyone with the 6-digit code or direct link. Downloads proxy through the server so storage URLs stay hidden.",
  },
];

export default function HomePage() {
  const [tab, setTab] = useState<"receive" | "send">("receive");
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const canReceive = code.length === 6 && !checking;

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canReceive) return;
    setChecking(true);
    setError(null);

    try {
      const res = await fetch(`/api/file/code/${code}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Code not available.");
      router.push(data.kind === "p2p" ? `/p2p/${code}` : `/file/code/${code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Code not available.");
      setChecking(false);
    }
  };

  return (
    <div className="panel-enter relative w-full space-y-16 sm:space-y-32">
      {/* Hero: Big typography + 3 compact 3D cards, 5-col Level-2 Console */}
      <section className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center pt-2 sm:pt-6">
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-5">
            <h1 className="text-[clamp(42px,6.2vw,76px)] font-semibold leading-[1.03] tracking-[-0.035em] text-[var(--ink)]">
              Send files. Share notes.
              <br />
              Then they&apos;re{" "}
              <span style={{ color: "var(--accent-text)" }}>gone.</span>
            </h1>
            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[var(--muted)] max-w-[48ch]">
              Files are deleted after one claim or when the timer runs out. Stream live over WebRTC or hand off with a 6-digit code.
            </p>
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5 sm:gap-3.5 max-w-[560px]">
            {quickCards.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="card-3d group relative overflow-hidden p-0 flex flex-col min-w-0"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {/* Dark/neutral lower-right corner accent matching reference */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 w-5 h-7 sm:w-6 sm:h-9"
                    style={{ backgroundColor: "var(--raised)" }}
                  />

                  {/* Inner curved surface framing content */}
                  <div className="relative z-10 mt-1.5 mr-2 sm:mt-2 sm:mr-2.5 flex-1 rounded-tr-[20px] sm:rounded-tr-[26px] bg-[var(--surface)] p-3 sm:p-4 flex flex-col justify-between gap-3 sm:gap-4">
                    <Icon
                      className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-transform duration-150 group-hover:scale-105"
                      style={{ color: "var(--accent-text)" }}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] sm:text-sm font-semibold text-[var(--ink)] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] sm:text-xs font-[family-name:var(--font-mono)] text-[var(--muted)] truncate mt-0.5">
                        {item.meta}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Single Level 2 Console (Google Material 3 surface + sliding segmented pill) */}
        <div className="lg:col-span-5 relative">
          <FileOrbitWheel />
          <div className="relative z-10 rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-6 shadow-[var(--shadow-2)]">
          <div
            role="tablist"
            aria-label="Console mode"
            className="relative grid grid-cols-2 p-1 rounded-full bg-[var(--raised)] border border-[var(--hairline)]"
          >
            {/* Sliding active pill */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[var(--bg)] shadow-[var(--shadow-1)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                tab === "receive" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              role="tab"
              aria-selected={tab === "send"}
              onClick={() => setTab("send")}
              className={`relative z-10 h-9 rounded-full text-sm font-medium transition-colors duration-150 cursor-pointer ${
                tab === "send"
                  ? "text-[var(--ink)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              Send
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "receive"}
              onClick={() => setTab("receive")}
              className={`relative z-10 h-9 rounded-full text-sm font-medium transition-colors duration-150 cursor-pointer ${
                tab === "receive"
                  ? "text-[var(--ink)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              Receive
            </button>
          </div>

          {tab === "receive" ? (
            <form onSubmit={handleReceive} className="panel-enter space-y-4">
              <div className="space-y-2.5">
                <label className="block text-sm font-medium text-[var(--ink)]">
                  Enter 6-digit code
                </label>
                <CodeBoxes
                  value={code}
                  scanning={checking}
                  onChange={(next) => {
                    setError(null);
                    setCode(next);
                  }}
                />
              </div>

              {error && (
                <p className="text-sm text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!canReceive}
                className={`w-full h-12 rounded-full text-sm font-semibold transition-[transform,background-color,color,opacity] duration-150 ${
                  canReceive
                    ? "brand-gradient-bg text-white shadow-[var(--shadow-1)] hover:opacity-95 active:translate-y-0.5 cursor-pointer"
                    : "bg-[var(--raised)] text-[var(--muted)] border border-[var(--hairline)] cursor-not-allowed"
                }`}
              >
                {checking ? "Scanning code..." : "Scan & Receive"}
              </button>
            </form>
          ) : (
            <div className="panel-enter space-y-3">
              <Link
                href="/upload?mode=remote"
                className="brand-gradient-bg w-full h-12 rounded-full text-sm font-semibold text-white flex items-center justify-center gap-2 shadow-[var(--shadow-1)] hover:opacity-95 transition-opacity"
              >
                <span>Choose files (Remote drop)</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Link
                  href="/upload?mode=p2p"
                  className="h-11 rounded-full border border-[var(--hairline)] bg-[var(--bg)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-text)] flex items-center justify-center transition-colors duration-150"
                >
                  Direct P2P
                </Link>
                <Link
                  href="/message"
                  className="h-11 rounded-full border border-[var(--hairline)] bg-[var(--bg)] text-sm font-medium text-[var(--ink)] hover:border-[var(--accent-text)] flex items-center justify-center transition-colors duration-150"
                >
                  Secret note
                </Link>
              </div>
            </div>
          )}
          </div>
        </div>
      </section>

      {/* Three Routes Cards */}
      <section className="relative z-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.02em]">
            Three <span style={{ color: "var(--accent-text)" }}>Routes</span>
          </h2>
          <p className="text-sm text-[var(--muted)] sm:border-l sm:border-[var(--hairline)] sm:pl-4">
            Pick the path that fits file size, privacy, and device availability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {routes.map((route, idx) => (
            <Link
              key={route.code}
              href={route.href}
              className="group relative overflow-hidden rounded-[14px] border border-[var(--hairline)] bg-[var(--surface)] px-6 pt-10 pb-7 flex flex-col items-center justify-between text-center gap-6 shadow-[var(--shadow-1)] hover:border-[var(--accent)] hover:-translate-y-0.5 transition-[transform,border-color,box-shadow] duration-150"
            >
              {/* Top-right decorative striped circle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full"
                style={{
                  backgroundColor: "var(--accent)",
                  opacity: idx === 0 ? 0.22 : idx === 1 ? 0.17 : 0.26,
                  backgroundImage:
                    "repeating-linear-gradient(-35deg, transparent, transparent 6px, rgba(255,255,255,0.18) 6px, rgba(255,255,255,0.18) 9px)",
                }}
              />

              {/* Centered illustration overlapping the circle */}
              <div className="relative z-10 pt-2 pb-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1">
                <div className="scale-125">
                  <RouteIllustration kind={route.kind} />
                </div>
              </div>

              {/* Centered title, description & compact specs */}
              <div className="relative z-10 space-y-2.5 max-w-[30ch]">
                <h3 className="text-[20px] font-bold tracking-[-0.01em] text-[var(--ink)]">
                  {route.name}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--muted)]">
                  {route.summary}
                </p>
                <p className="pt-1 text-xs font-[family-name:var(--font-mono)] text-[var(--muted)]">
                  {route.specs[0].value} · {route.specs[1].value}
                </p>
              </div>

              {/* Arrow starts left; on hover swaps smoothly to right end over text */}
              <span
                className="relative z-10 mt-1 inline-flex items-center h-10 w-[206px] px-1.5 rounded-full border text-sm font-semibold overflow-hidden transition-colors duration-200"
                style={{
                  borderColor: "var(--accent)",
                  color: "var(--accent-text)",
                }}
              >
                <span
                  className="absolute left-1.5 w-7 h-7 rounded-full flex items-center justify-center text-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[164px]"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="w-full text-center pl-7 pr-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-5">
                  {route.cta}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Steps: Google Material 3 tonal cards */}
      <section className="relative z-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.02em]">
            How it <span style={{ color: "var(--accent-text)" }}>works</span>
          </h2>
          <p className="text-sm text-[var(--muted)] sm:border-l sm:border-[var(--hairline)] sm:pl-4">
            Three steps from selection to automatic cleanup.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((s) => {
            const StepIcon = s.icon;
            return (
              <div
                key={s.num}
                className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-4 shadow-[var(--shadow-1)]"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex items-center justify-center h-8 px-3 rounded-full font-[family-name:var(--font-mono)] text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-text)",
                    }}
                  >
                    {s.num}
                  </span>
                  <StepIcon
                    className="w-4 h-4 text-[var(--muted)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-[18px] font-semibold text-[var(--ink)]">
                    {s.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--muted)]">
                    {s.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trust & Retention Band */}
      <section className="relative z-10 rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-1)]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 divide-y md:divide-y-0 md:divide-x divide-[var(--hairline)]">
          {guarantees.map((g, idx) => {
            const GIcon = g.icon;
            return (
              <div
                key={g.title}
                className={`space-y-2 ${
                  idx === 0
                    ? "pb-5 md:pb-0 md:pr-6"
                    : idx === 1
                      ? "py-5 md:py-0 md:px-6"
                      : "pt-5 md:pt-0 md:pl-6"
                }`}
              >
                <div className="flex items-center gap-2">
                  <GIcon
                    className="w-4 h-4 shrink-0"
                    style={{ color: "var(--accent-text)" }}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-[var(--ink)]">{g.title}</p>
                </div>
                <p className="text-sm leading-relaxed text-[var(--muted)]">
                  {g.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ready to send? Geometric Bauhaus CTA Banner */}
      <section className="relative z-10 brand-gradient-bg overflow-hidden rounded-[14px] px-8 py-10 sm:px-12 sm:py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-white shadow-[var(--shadow-2)]">
        {/* Subtle geometric shapes matching reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-white/[0.08]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute right-0 inset-y-0 w-[340px]"
        >
          {/* Semi-circle */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-28 h-14 rounded-b-full bg-white/[0.09]" />
          {/* Top circle */}
          <div className="absolute right-24 -top-10 w-24 h-24 rounded-full bg-white/[0.1]" />
          {/* Center square */}
          <div className="absolute right-24 top-1/2 -translate-y-1/2 w-24 h-24 bg-white/[0.07]" />
          {/* Diagonal triangle */}
          <div
            className="absolute right-0 top-0 w-28 h-28 bg-white/[0.09]"
            style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
          />
          {/* Bottom-right circle */}
          <div className="absolute -right-6 -bottom-10 w-32 h-32 rounded-full bg-white/[0.1]" />
        </div>

        <div className="relative z-10 space-y-1.5 max-w-[44ch]">
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em]">
            Ready to send?
          </h2>
          <p className="text-sm sm:text-base text-white/90">
            Start a remote drop, open a live P2P room, or seal a secret note.
          </p>
        </div>
        <Link
          href="/upload?mode=remote"
          className="relative z-10 h-11 px-7 rounded-full bg-white text-[#1A73E8] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shrink-0 shadow-sm"
        >
          <span>Send files</span>
          <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
