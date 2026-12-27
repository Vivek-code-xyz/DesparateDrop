"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { CountdownTimer } from "@/components/CountdownTimer";
import { FileTileGrid } from "@/components/FileTileGrid";

interface SessionFile {
  originalName: string;
  size: number;
  mimeType: string;
  downloaded: boolean;
}

interface SessionData {
  kind?: "file" | "p2p";
  id: string;
  code: string;
  expiresAt: number;
  files: SessionFile[];
}

export function FileReceiver({ id, code }: { id?: string; code?: string }) {
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingIdx, setDownloadingIdx] = useState<number | null>(null);
  const [downloaded, setDownloaded] = useState<Set<number>>(new Set());
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const endpoint = code
      ? `/api/file/code/${encodeURIComponent(code)}`
      : `/api/file/${encodeURIComponent(id || "")}`;

    fetch(endpoint, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Code not available.");
        return data;
      })
      .then((data) => {
        if (data.kind === "p2p" && data.code) {
          router.replace(`/p2p/${data.code}`);
          return;
        }
        if (!active) return;
        setSession(data);
        const already = new Set<number>();
        data.files?.forEach((f: SessionFile, i: number) => {
          if (f.downloaded) already.add(i);
        });
        setDownloaded(already);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Code not available.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, code, router]);

  const handleDownload = async (index: number) => {
    if (!session) return;
    const file = session.files[index];
    setDownloadingIdx(index);
    setDownloadError(null);

    try {
      const res = await fetch(`/api/file/download/${session.id}/${index}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || "Download failed.");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.originalName || `file-${index + 1}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      setDownloaded((prev) => new Set(prev).add(index));
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloadingIdx(null);
    }
  };

  if (loading) {
    return (
      <div className="panel-enter w-full space-y-8">
        <div className="h-14 border-b border-[var(--hairline)] flex items-center justify-between">
          <div className="skeleton h-8 w-44" />
          <div className="skeleton h-5 w-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="skeleton h-32" />
            <div className="skeleton h-32" />
            <div className="skeleton h-32" />
          </div>
          <div className="lg:col-span-4 skeleton h-32" />
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="panel-enter max-w-md mx-auto py-16 text-center space-y-5">
        <AlertCircle className="w-8 h-8 text-[var(--danger)] mx-auto" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold">Code not available</h1>
          <p className="text-sm text-[var(--muted)]">{error}</p>
        </div>
        <Link
          href="/"
          className="inline-flex h-10 px-5 rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium items-center justify-center hover:border-[var(--input-border)] transition-colors"
        >
          Back to desk
        </Link>
      </div>
    );
  }

  if (downloaded.size >= session.files.length) {
    return (
      <div className="panel-enter max-w-md mx-auto py-16 text-center space-y-5">
        <CheckCircle2 className="w-8 h-8 text-[var(--success)] mx-auto" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold">Claimed and deleted</h1>
          <p className="text-sm text-[var(--muted)]">
            Every file in this drop has been downloaded and removed from storage.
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
    <div data-tool="receive" className="panel-enter relative w-full space-y-8">
      <div className="relative overflow-hidden flex items-center justify-between gap-4 border-b border-[var(--hairline)] pb-5 pt-2">
        <span className="decor-word" aria-hidden="true">
          RECEIVE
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
            Claim files
          </h1>
        </div>
        <div className="relative z-10">
          <CountdownTimer
            expiresAt={session.expiresAt}
            onExpire={() => setError("This drop has expired.")}
          />
        </div>
      </div>

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-4 shadow-[var(--shadow-1)]">
          <FileTileGrid
            items={session.files.map((f, idx) => ({
              name: f.originalName,
              size: f.size,
              mimeType: f.mimeType,
              status: downloaded.has(idx)
                ? "claimed"
                : downloadingIdx === idx
                  ? "downloading"
                  : "idle",
            }))}
            onDownload={handleDownload}
          />

          {downloadError && (
            <p className="text-sm text-[var(--danger)]" role="alert">
              {downloadError}
            </p>
          )}
        </div>

        <aside className="lg:col-span-4 rounded-[12px] border border-[var(--hairline)] bg-[var(--raised)] p-5 space-y-3 text-sm text-[var(--muted)]">
          <p className="text-[13px] font-medium font-[family-name:var(--font-mono)] uppercase tracking-[0.08em] text-[var(--ink)]">
            Ticket {session.code}
          </p>
          <p className="leading-relaxed">
            This is a one-time claim. Once every file is downloaded, the drop and its files are deleted from storage.
          </p>
        </aside>
      </div>
    </div>
  );
}
