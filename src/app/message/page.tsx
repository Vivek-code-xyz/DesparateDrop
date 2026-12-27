"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { CodeTicket } from "@/components/CodeTicket";
import { CountdownTimer } from "@/components/CountdownTimer";

export default function MessageComposePage() {
  const [content, setContent] = useState("");
  const [destroyOnRead, setDestroyOnRead] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    id: string;
    shareUrl: string;
    expiresAt: number;
    destroyOnRead: boolean;
  } | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || creating) return;
    setCreating(true);
    setError(null);

    try {
      const res = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, destroyOnRead }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to seal note.");

      setCreated({
        id: data.id,
        shareUrl: `${window.location.origin}/message/${data.id}`,
        expiresAt: data.expiresAt,
        destroyOnRead: data.destroyOnRead,
      });
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to seal note.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div data-tool="note" className="panel-enter relative w-full space-y-8">
      <div className="relative overflow-hidden flex items-center justify-between gap-4 border-b border-[var(--hairline)] pb-5 pt-2">
        <span className="decor-word" aria-hidden="true">
          SEALED
        </span>
        <div className="relative z-10 flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Back</span>
          </Link>
          <span className="text-[var(--hairline)]">/</span>
          <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.025em]">
            Secret note
          </h1>
        </div>
      </div>

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          {created ? (
            <div className="space-y-4">
              <CodeTicket link={created.shareUrl} />
              <div className="flex items-center justify-between">
                <CountdownTimer
                  expiresAt={created.expiresAt}
                  onExpire={() => setCreated(null)}
                />
                <button
                  type="button"
                  onClick={() => setCreated(null)}
                  className="h-10 px-4 rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium hover:border-[var(--input-border)] cursor-pointer"
                >
                  Write another
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleCreate}
              className="rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-5 shadow-[var(--shadow-1)]"
            >
              <div className="relative">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  maxLength={5000}
                  rows={8}
                  placeholder="Write your secret note..."
                  className="w-full rounded-[6px] border border-[var(--input-border)] bg-[var(--raised)] p-4 font-[family-name:var(--font-mono)] text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)] resize-y"
                />
                <span className="absolute bottom-3 right-3 text-xs font-[family-name:var(--font-mono)] text-[var(--muted)]">
                  {content.length}/5000
                </span>
              </div>

              <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-[var(--ink)]">
                    Burn after reading
                  </p>
                  <p className="text-[13px] text-[var(--muted)]">
                    Recipient reveals the note manually so link previewers cannot burn it.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={destroyOnRead}
                  onChange={(e) => setDestroyOnRead(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                />
              </label>

              {error && (
                <p className="text-sm text-[var(--danger)]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={creating || !content.trim()}
                className="btn-primary w-full h-11 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                    <span>Sealing...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                    <span>Seal note</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-4 rounded-[12px] border border-[var(--hairline)] bg-[var(--raised)] p-5 space-y-3 text-sm text-[var(--muted)]">
          <p className="text-[13px] font-medium font-[family-name:var(--font-mono)] uppercase tracking-[0.08em] text-[var(--ink)]">
            Note rules
          </p>
          <ul className="space-y-2 leading-relaxed">
            <li>Up to 5,000 characters.</li>
            <li>Expires automatically after 5 minutes.</li>
            <li>Requires a manual click on Reveal note before showing text.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
