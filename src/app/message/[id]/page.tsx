"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Loader2,
  Trash2,
} from "lucide-react";
import { CountdownTimer } from "@/components/CountdownTimer";
import { copyToClipboard } from "@/lib/format";

interface NoteData {
  content: string;
  expiresAt: number;
  destroyOnRead: boolean;
}

export default function MessageViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [note, setNote] = useState<NoteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [destroyed, setDestroyed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/message/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Note not available.");
        return data as NoteData;
      })
      .then((data) => {
        if (active) setNote(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Note not available.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCopy = async () => {
    if (!note) return;
    await copyToClipboard(note.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDestroy = async () => {
    if (!note) return;
    await copyToClipboard(note.content);
    setDestroyed(true);
    await fetch(`/api/message/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(
      () => {}
    );
  };

  if (loading) {
    return (
      <div className="panel-enter w-full space-y-8">
        <div className="h-14 border-b border-[var(--hairline)] flex items-center justify-between">
          <div className="skeleton h-8 w-44" />
          <div className="skeleton h-5 w-28" />
        </div>
        <div className="skeleton h-40 max-w-lg" />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-5">
        <AlertCircle className="w-8 h-8 text-[var(--danger)] mx-auto" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold">Note not available</h1>
          <p className="text-sm text-[var(--muted)]">
            {error || "This note has already been destroyed or expired."}
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex h-10 px-5 rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium items-center justify-center"
        >
          Back to desk
        </Link>
      </div>
    );
  }

  if (destroyed) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-5">
        <CheckCircle2 className="w-8 h-8 text-[var(--success)] mx-auto" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold">Copied and destroyed</h1>
          <p className="text-sm text-[var(--muted)]">
            The note is in your clipboard and its link has been permanently invalidated.
          </p>
        </div>
        <Link
          href="/"
          className="btn-primary inline-flex h-10 px-5 text-sm items-center justify-center"
        >
          Done
        </Link>
      </div>
    );
  }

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
        <div className="relative z-10">
          <CountdownTimer
            expiresAt={note.expiresAt}
            onExpire={() => setError("This note has expired.")}
          />
        </div>
      </div>

      {!revealed ? (
        <div className="max-w-lg rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-4 shadow-[var(--shadow-1)]">
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            This note is sealed so link previewers cannot open it automatically. Click below to reveal it.
          </p>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="btn-primary h-11 px-5 text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4" strokeWidth={1.5} />
            <span>Reveal note</span>
          </button>
        </div>
      ) : (
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-5 shadow-[var(--shadow-1)]">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--hairline)]">
              <span className="text-[13px] font-medium font-[family-name:var(--font-mono)] uppercase tracking-[0.08em] text-[var(--muted)]">
                Message
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="h-9 px-3 rounded-[6px] border border-[var(--hairline)] bg-[var(--raised)] text-sm font-medium inline-flex items-center gap-1.5 hover:border-[var(--input-border)] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success)]" strokeWidth={1.5} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" strokeWidth={1.5} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <pre className="whitespace-pre-wrap break-words font-[family-name:var(--font-mono)] text-sm leading-relaxed text-[var(--ink)] select-all">
              {note.content}
            </pre>
          </div>

          <aside className="lg:col-span-4 rounded-[12px] border border-[var(--hairline)] bg-[var(--raised)] p-5 space-y-4">
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              {note.destroyOnRead
                ? "Burn this note once you have copied what you need."
                : "Available until the 5-minute timer expires, or destroy it now."}
            </p>
            <button
              type="button"
              onClick={handleDestroy}
              className="btn-primary w-full h-11 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
              <span>Copy & destroy</span>
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
