"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { FileDropZone } from "@/components/FileDropZone";
import { FileTileGrid } from "@/components/FileTileGrid";
import { CodeTicket } from "@/components/CodeTicket";
import { CountdownTimer } from "@/components/CountdownTimer";
import { formatBytes, getFileBadgeStyle } from "@/lib/format";

const MAX_FILES = Number(process.env.NEXT_PUBLIC_MAX_FILES || 5);
const MAX_SIZE_MB = Number(process.env.NEXT_PUBLIC_MAX_FILE_SIZE_MB || 60);
const CHUNK_SIZE = 16 * 1024;
const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

type Mode = "remote" | "p2p";
type P2PStage = "Waiting" | "Connecting" | "Connected" | "Transferring" | "Done";
type FileState = "queued" | "active" | "done";

function UploadWorkbench() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>(
    searchParams.get("mode") === "p2p" ? "p2p" : "remote"
  );
  const [files, setFiles] = useState<File[]>([]);
  const [fileStates, setFileStates] = useState<FileState[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [remoteSession, setRemoteSession] = useState<{
    id: string;
    code: string;
    shareUrl: string;
    expiresAt: number;
  } | null>(null);

  const [p2pRoom, setP2PRoom] = useState<{
    code: string;
    shareUrl: string;
    expiresAt: number;
  } | null>(null);
  const [p2pStage, setP2PStage] = useState<P2PStage>("Waiting");
  const [p2pProgress, setP2PProgress] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pollRef = useRef<number | null>(null);

  const cleanupP2P = (codeToDelete?: string) => {
    if (pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    pcRef.current?.close();
    pcRef.current = null;
    if (codeToDelete) {
      fetch(`/api/p2p?code=${encodeURIComponent(codeToDelete)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
  };

  useEffect(() => () => cleanupP2P(), []);

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  const handleFilesAdded = (incoming: File[]) => {
    setError(null);
    const next = [...files];
    for (const f of incoming) {
      if (mode === "remote" && next.length >= MAX_FILES) {
        setError(`Remote drops allow up to ${MAX_FILES} files.`);
        break;
      }
      if (mode === "remote" && f.size > MAX_SIZE_MB * 1024 * 1024) {
        setError(`"${f.name}" exceeds the ${MAX_SIZE_MB} MB remote limit.`);
        continue;
      }
      next.push(f);
    }
    setFiles(next);
    setFileStates(next.map(() => "queued"));
  };

  const handleRemoveFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setFileStates((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRemoteUpload = async () => {
    if (files.length === 0 || uploading) return;
    setUploading(true);
    setError(null);
    setUploadProgress(0);
    setFileStates(files.map(() => "queued"));

    try {
      const uploadedItems = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setFileStates((prev) => prev.map((s, idx) => (idx === i ? "active" : s)));

        const signRes = await fetch("/api/file/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name }),
        });
        const signData = await signRes.json();
        if (!signRes.ok) throw new Error(signData?.error || "Failed to sign upload.");

        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", signData.apiKey);
        formData.append("timestamp", String(signData.timestamp));
        formData.append("signature", signData.signature);
        formData.append("folder", signData.folder);
        formData.append("public_id", signData.publicId);

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${signData.cloudName}/auto/upload`,
          { method: "POST", body: formData }
        );
        const cloudData = await cloudRes.json();
        if (!cloudRes.ok) {
          throw new Error(cloudData?.error?.message || `Failed to upload ${file.name}.`);
        }

        uploadedItems.push({
          publicId: cloudData.public_id,
          secureUrl: cloudData.secure_url,
          resourceType: cloudData.resource_type,
          format: cloudData.format,
          originalName: file.name,
          size: file.size,
          mimeType: file.type || "application/octet-stream",
        });

        setFileStates((prev) => prev.map((s, idx) => (idx === i ? "done" : s)));
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }

      const sessionRes = await fetch("/api/file/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: uploadedItems }),
      });
      const sessionData = await sessionRes.json();
      if (!sessionRes.ok) throw new Error(sessionData?.error || "Failed to create drop.");

      setRemoteSession({
        id: sessionData.id,
        code: sessionData.code,
        shareUrl: `${window.location.origin}/file/${sessionData.id}`,
        expiresAt: sessionData.expiresAt,
      });
      setFiles([]);
      setFileStates([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const streamFiles = async (channel: RTCDataChannel, filesToSend: File[]) => {
    const totalBytes = filesToSend.reduce((sum, f) => sum + f.size, 0) || 1;
    let sentBytes = 0;
    channel.bufferedAmountLowThreshold = 64 * 1024;

    const waitBufferDrain = () =>
      new Promise<void>((resolve) => {
        if (channel.bufferedAmount <= 256 * 1024) return resolve();
        const onLow = () => {
          channel.removeEventListener("bufferedamountlow", onLow);
          resolve();
        };
        channel.addEventListener("bufferedamountlow", onLow);
      });

    setP2PStage("Transferring");
    for (let i = 0; i < filesToSend.length; i += 1) {
      const file = filesToSend[i];
      setFileStates((prev) => prev.map((s, idx) => (idx === i ? "active" : s)));
      channel.send(
        JSON.stringify({
          type: "file-start",
          index: i,
          name: file.name,
          size: file.size,
          mimeType: file.type || "application/octet-stream",
        })
      );
      let offset = 0;
      while (offset < file.size) {
        const buffer = await file.slice(offset, offset + CHUNK_SIZE).arrayBuffer();
        await waitBufferDrain();
        channel.send(buffer);
        offset += buffer.byteLength;
        sentBytes += buffer.byteLength;
        setP2PProgress(Math.min(100, Math.round((sentBytes / totalBytes) * 100)));
      }
      channel.send(JSON.stringify({ type: "file-end", index: i }));
      setFileStates((prev) => prev.map((s, idx) => (idx === i ? "done" : s)));
    }

    channel.send(JSON.stringify({ type: "all-done" }));
    setP2PProgress(100);
    setP2PStage("Done");
  };

  const handleStartP2P = async () => {
    if (files.length === 0) return;
    setError(null);
    setP2PStage("Waiting");
    setP2PProgress(0);
    setFileStates(files.map(() => "queued"));

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pcRef.current = pc;
      const channel = pc.createDataChannel("droprouter", { ordered: true });
      const localCandidates: RTCIceCandidateInit[] = [];
      let roomCode = "";
      let appliedAnswer = false;
      let appliedReceiverCandidates = 0;

      pc.onicecandidate = (ev) => {
        if (!ev.candidate) return;
        const cand = ev.candidate.toJSON();
        if (roomCode) {
          fetch("/api/p2p", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: roomCode, senderCandidates: [cand] }),
          }).catch(() => {});
        } else {
          localCandidates.push(cand);
        }
      };

      channel.onopen = () => {
        if (pollRef.current) {
          window.clearInterval(pollRef.current);
          pollRef.current = null;
        }
        setP2PStage("Connected");
        streamFiles(channel, files).catch((err) => {
          setError(err instanceof Error ? err.message : "Transfer interrupted.");
        });
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const res = await fetch("/api/p2p", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offer,
          senderCandidates: localCandidates,
          fileMeta: files.map((f) => ({
            name: f.name,
            size: f.size,
            type: f.type || "application/octet-stream",
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to create P2P room.");

      roomCode = data.code;
      setP2PRoom({
        code: data.code,
        shareUrl: `${window.location.origin}/p2p/${data.code}`,
        expiresAt: data.expiresAt,
      });

      pollRef.current = window.setInterval(async () => {
        try {
          const pollRes = await fetch(`/api/p2p?code=${encodeURIComponent(roomCode)}`, {
            cache: "no-store",
          });
          if (!pollRes.ok) return;
          const room = await pollRes.json();

          if (room.answer && !appliedAnswer) {
            appliedAnswer = true;
            setP2PStage("Connecting");
            await pc.setRemoteDescription(new RTCSessionDescription(room.answer));
          }

          if (Array.isArray(room.receiverCandidates)) {
            while (appliedReceiverCandidates < room.receiverCandidates.length) {
              const cand = room.receiverCandidates[appliedReceiverCandidates];
              appliedReceiverCandidates += 1;
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            }
          }
        } catch {
          // Keep polling
        }
      }, 1500);
    } catch (err) {
      cleanupP2P();
      setError(err instanceof Error ? err.message : "Failed to open P2P room.");
    }
  };

  const stages: P2PStage[] = ["Waiting", "Connecting", "Connected", "Transferring", "Done"];
  const activePercent = mode === "remote" ? uploadProgress : p2pProgress;
  const isTransferring = uploading || (p2pRoom !== null && p2pStage !== "Done");

  return (
    <div
      data-tool={mode === "p2p" ? "p2p" : "send"}
      className="panel-enter relative w-full space-y-6"
    >
      <div className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--hairline)] pb-5 pt-2">
        <span className="decor-word" aria-hidden="true">
          {mode === "p2p" ? "DIRECT" : "SEND"}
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
            {mode === "remote" ? "Send files" : "Direct P2P"}
          </h1>
        </div>

        {!remoteSession && !p2pRoom && (
          <div
            role="tablist"
            aria-label="Transfer route"
            className="relative z-10 inline-flex p-1 rounded-[6px] bg-[var(--raised)] border border-[var(--hairline)] self-start sm:self-auto"
          >
            {(["remote", "p2p"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`px-3.5 py-1.5 rounded-[4px] text-sm font-medium transition-colors duration-150 cursor-pointer ${
                  mode === m
                    ? "bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-1)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {m === "remote" ? "Remote drop" : "Direct P2P"}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Upper information bar */}
      <div className="rounded-[8px] border border-[var(--hairline)] bg-[var(--raised)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--muted)]">
        {mode === "remote" ? (
          <>
            <span>Up to {MAX_FILES} files, {MAX_SIZE_MB} MB each</span>
            <span className="font-[family-name:var(--font-mono)]">
              7 min TTL · Proxied download · Auto-purges on claim
            </span>
          </>
        ) : (
          <>
            <span className="text-[var(--ink)] font-medium">
              Keep this tab open until the transfer finishes.
            </span>
            <span className="font-[family-name:var(--font-mono)]">
              WebRTC RTCDataChannel · Zero cloud storage
            </span>
          </>
        )}
      </div>

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {remoteSession ? (
            <div className="space-y-4">
              <CodeTicket link={remoteSession.shareUrl} code={remoteSession.code} />
              <div className="flex items-center justify-between pt-2">
                <CountdownTimer
                  expiresAt={remoteSession.expiresAt}
                  onExpire={() => setRemoteSession(null)}
                />
                <button
                  type="button"
                  onClick={() => setRemoteSession(null)}
                  className="h-10 px-4 rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium hover:border-[var(--input-border)] cursor-pointer"
                >
                  New drop
                </button>
              </div>
            </div>
          ) : p2pRoom ? (
            <div className="space-y-4">
              <CodeTicket link={p2pRoom.shareUrl} code={p2pRoom.code} />

              <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs font-[family-name:var(--font-mono)]">
                  <span>SENDER</span>
                  <div className="flex-1 h-1.5 mx-3 rounded-[2px] bg-[var(--raised)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] transition-transform duration-150 origin-left"
                      style={{
                        transform: `scaleX(${
                          p2pStage === "Transferring" || p2pStage === "Done"
                            ? p2pProgress / 100
                            : (stages.indexOf(p2pStage) + 1) / stages.length
                        })`,
                      }}
                    />
                  </div>
                  <span>RECEIVER</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                  <span>
                    Status: <strong className="text-[var(--ink)]">{p2pStage}</strong>
                  </span>
                  <span className="font-[family-name:var(--font-mono)]">{p2pProgress}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <CountdownTimer expiresAt={p2pRoom.expiresAt} />
                <button
                  type="button"
                  onClick={() => {
                    cleanupP2P(p2pRoom.code);
                    setP2PRoom(null);
                    setFiles([]);
                    setFileStates([]);
                  }}
                  className="h-10 px-4 rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium hover:border-[var(--input-border)] cursor-pointer"
                >
                  Close room
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-5 shadow-[var(--shadow-1)]">
              <FileDropZone
                onFilesAdded={handleFilesAdded}
                maxFiles={MAX_FILES}
                maxSizeMb={MAX_SIZE_MB}
                subtitle={
                  mode === "remote"
                    ? `Up to ${MAX_FILES} files, ${MAX_SIZE_MB} MB each`
                    : "Any file size, streamed live between browsers"
                }
              />

              {files.length > 0 && (
                <div className="space-y-3">
                  <FileTileGrid
                    items={files.map((f, idx) => ({
                      name: f.name,
                      size: f.size,
                      mimeType: f.type,
                      status:
                        fileStates[idx] === "active"
                          ? "uploading"
                          : fileStates[idx] === "done"
                            ? "done"
                            : "idle",
                    }))}
                    onRemove={uploading ? undefined : handleRemoveFile}
                  />

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)] text-[13px] text-[var(--muted)] font-[family-name:var(--font-mono)]">
                    <span>
                      {files.length} file{files.length > 1 ? "s" : ""}
                    </span>
                    <span>Total {formatBytes(totalSize)}</span>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="text-sm text-[var(--danger)] flex items-center justify-between gap-3"
                >
                  <span className="inline-flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    {error}
                  </span>
                  {mode === "p2p" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("remote");
                        setError(null);
                      }}
                      className="text-xs underline text-[var(--ink)] shrink-0 cursor-pointer"
                    >
                      Use Remote drop
                    </button>
                  )}
                </div>
              )}

              {files.length > 0 && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={mode === "remote" ? handleRemoteUpload : handleStartP2P}
                  className="btn-primary w-full h-11 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                      <span>Uploading...</span>
                    </>
                  ) : mode === "remote" ? (
                    <span>Create ticket</span>
                  ) : (
                    <span>Open P2P room</span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right side: Live Transfer & File Tag Inspector */}
        <aside className="lg:col-span-4 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-5 space-y-4 shadow-[var(--shadow-1)]">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
            <span className="text-[13px] font-medium font-[family-name:var(--font-mono)] uppercase tracking-[0.08em] text-[var(--ink)]">
              Transfer queue
            </span>
            <span className="text-xs font-[family-name:var(--font-mono)] text-[var(--accent)]">
              {remoteSession
                ? "READY"
                : p2pRoom
                  ? p2pStage.toUpperCase()
                  : isTransferring
                    ? `${activePercent}%`
                    : `${files.length} SELECTED`}
            </span>
          </div>

          {(isTransferring || uploadProgress > 0 || p2pProgress > 0) && (
            <div className="relative overflow-hidden rounded-[6px] border border-[var(--hairline)] bg-[var(--raised)] p-3 space-y-2">
              {isTransferring && (
                <div
                  aria-hidden="true"
                  className="scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/4"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, var(--accent), transparent)",
                    opacity: 0.22,
                  }}
                />
              )}
              <div className="relative flex justify-between text-xs text-[var(--muted)]">
                <span>{mode === "remote" ? "Cloud upload" : "Peer stream"}</span>
                <span className="font-[family-name:var(--font-mono)] text-[var(--ink)]">
                  {activePercent}%
                </span>
              </div>
              <div className="relative h-1.5 w-full rounded-[2px] bg-[var(--surface)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${activePercent / 100})` }}
                />
              </div>
            </div>
          )}

          {files.length === 0 ? (
            <p className="text-sm text-[var(--muted)] py-2">
              {remoteSession
                ? "Ticket issued. Share the 6-digit code or QR on the left."
                : "Add files to inspect tags, sizes, and live upload progress here."}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--hairline)]">
              {files.map((file, idx) => {
                const state = fileStates[idx] || "queued";
                const badge = getFileBadgeStyle(file.name, file.type);
                return (
                  <li key={`${file.name}-${idx}`} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="px-1.5 py-0.5 rounded-[4px] text-[10px] font-semibold font-[family-name:var(--font-mono)] shrink-0"
                          style={{ backgroundColor: badge.bg, color: badge.fg }}
                        >
                          {badge.tag}
                        </span>
                        <span className="text-xs font-medium truncate text-[var(--ink)]">
                          {file.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-[family-name:var(--font-mono)] text-[var(--muted)] shrink-0">
                        {formatBytes(file.size)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1 rounded-[2px] bg-[var(--raised)] overflow-hidden">
                        <div
                          className="h-full transition-transform duration-150 origin-left"
                          style={{
                            backgroundColor:
                              state === "done" ? "var(--success)" : "var(--accent)",
                            transform: `scaleX(${
                              state === "done" ? 1 : state === "active" ? 0.55 : 0
                            })`,
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-[family-name:var(--font-mono)] text-[var(--muted)] w-14 text-right">
                        {state === "done" ? (
                          <span className="inline-flex items-center gap-1 text-[var(--success)]">
                            <CheckCircle2 className="w-3 h-3" /> Done
                          </span>
                        ) : state === "active" ? (
                          "Sending"
                        ) : (
                          "Queued"
                        )}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center py-20">
          <Loader2 className="w-5 h-5 text-[var(--accent)] animate-spin" strokeWidth={1.5} />
        </div>
      }
    >
      <UploadWorkbench />
    </Suspense>
  );
}
