"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { FileDropZone } from "@/components/FileDropZone";
import { FileTileGrid } from "@/components/FileTileGrid";
import { CodeTicket } from "@/components/CodeTicket";
import { CountdownTimer } from "@/components/CountdownTimer";
import { ToolHeader } from "@/components/ToolHeader";
import { formatBytes, getFileBadgeStyle } from "@/lib/format";

const MAX_FILES = Number(process.env.NEXT_PUBLIC_MAX_FILES || 5);
const MAX_SIZE_MB = Number(process.env.NEXT_PUBLIC_MAX_FILE_SIZE_MB || 60);
const CHUNK_SIZE = 16 * 1024;
const CLOUD_CHUNK_SIZE = 6 * 1024 * 1024; // 6 MB chunks for Cloudinary >10 MB uploads
const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
];

// Gather local LAN (host) + STUN candidates into localDescription before signaling
function waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 1500): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      pc.removeEventListener("icegatheringstatechange", onChange);
      resolve();
    }, timeoutMs);
    const onChange = () => {
      if (pc.iceGatheringState === "complete") {
        window.clearTimeout(timer);
        pc.removeEventListener("icegatheringstatechange", onChange);
        resolve();
      }
    };
    pc.addEventListener("icegatheringstatechange", onChange);
  });
}

type Mode = "remote" | "p2p";
type P2PStage =
  | "Waiting"
  | "Connecting"
  | "Connected"
  | "Relaying"
  | "Transferring"
  | "Done";
type FileState = "queued" | "active" | "done";

const RELAY_CHUNK_SIZE = 512 * 1024; // 512 KB chunks for firewall-safe HTTP relay

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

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
  const relayStartedRef = useRef(false);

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

        const resourceType = file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("video/")
            ? "video"
            : "raw";

        const uploadUrl = `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`;
        let cloudData: Record<string, unknown> = {};

        if (file.size <= CLOUD_CHUNK_SIZE) {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("api_key", signData.apiKey);
          formData.append("timestamp", String(signData.timestamp));
          formData.append("signature", signData.signature);
          formData.append("folder", signData.folder);
          formData.append("public_id", signData.publicId);
          if (signData.uploadPreset) {
            formData.append("upload_preset", signData.uploadPreset);
          }

          const cloudRes = await fetch(uploadUrl, { method: "POST", body: formData });
          cloudData = await cloudRes.json();
          if (!cloudRes.ok) {
            const rawMsg =
              (cloudData?.error as { message?: string } | undefined)?.message ||
              `Failed to upload ${file.name}.`;
            if (rawMsg.includes("missing permissions")) {
              throw new Error(
                "Cloudinary API key is missing upload (create) permission. Use an Admin/Upload API key in Vercel Environment Variables."
              );
            }
            throw new Error(rawMsg);
          }
        } else {
          // Chunked upload for files > 6 MB
          const uniqueUploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
          const totalChunks = Math.ceil(file.size / CLOUD_CHUNK_SIZE);
          for (let cIdx = 0; cIdx < totalChunks; cIdx += 1) {
            const start = cIdx * CLOUD_CHUNK_SIZE;
            const end = Math.min(file.size, start + CLOUD_CHUNK_SIZE);
            const chunk = file.slice(start, end);

            const formData = new FormData();
            formData.append("file", chunk, file.name);
            formData.append("api_key", signData.apiKey);
            formData.append("timestamp", String(signData.timestamp));
            formData.append("signature", signData.signature);
            formData.append("folder", signData.folder);
            formData.append("public_id", signData.publicId);
            if (signData.uploadPreset) {
              formData.append("upload_preset", signData.uploadPreset);
            }

            const cloudRes = await fetch(uploadUrl, {
              method: "POST",
              headers: {
                "X-Unique-Upload-Id": uniqueUploadId,
                "Content-Range": `bytes ${start}-${end - 1}/${file.size}`,
              },
              body: formData,
            });
            cloudData = await cloudRes.json();
            if (!cloudRes.ok) {
              const rawMsg =
                (cloudData?.error as { message?: string } | undefined)?.message ||
                `Failed to upload ${file.name}.`;
              if (rawMsg.includes("10485760") || rawMsg.includes("File size too large")) {
                throw new Error(
                  `"${file.name}" exceeds Cloudinary's 10 MB free-plan limit. Switch to Direct P2P for large files (no size limit).`
                );
              }
              throw new Error(rawMsg);
            }
            setUploadProgress(
              Math.round(((i + (cIdx + 1) / totalChunks) / files.length) * 100)
            );
          }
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

  // Firewall/NAT fallback: stream 512 KB chunks through /api/p2p/relay
  const streamFilesViaRelay = async (roomCode: string, filesToSend: File[]) => {
    if (relayStartedRef.current) return;
    relayStartedRef.current = true;
    if (pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    pcRef.current?.close();
    pcRef.current = null;

    setError(null);
    setP2PStage("Relaying");
    const totalBytes = filesToSend.reduce((sum, f) => sum + f.size, 0) || 1;
    let sentBytes = 0;

    try {
      for (let i = 0; i < filesToSend.length; i += 1) {
        const file = filesToSend[i];
        setFileStates((prev) => prev.map((s, idx) => (idx === i ? "active" : s)));
        const totalChunks = Math.max(1, Math.ceil(file.size / RELAY_CHUNK_SIZE));

        for (let c = 0; c < totalChunks; c += 1) {
          const start = c * RELAY_CHUNK_SIZE;
          const end = Math.min(file.size, start + RELAY_CHUNK_SIZE);
          const buf = await file.slice(start, end).arrayBuffer();
          const res = await fetch("/api/p2p/relay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              code: roomCode,
              fileIndex: i,
              chunkIndex: c,
              totalChunks,
              name: file.name,
              size: file.size,
              mimeType: file.type || "application/octet-stream",
              data: arrayBufferToBase64(buf),
            }),
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData?.error || "Relay transfer failed.");
          }
          sentBytes += buf.byteLength;
          setP2PProgress(Math.min(100, Math.round((sentBytes / totalBytes) * 100)));
        }
        setFileStates((prev) => prev.map((s, idx) => (idx === i ? "done" : s)));
      }
      setP2PProgress(100);
      setP2PStage("Done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Relay transfer failed.");
    }
  };

  const handleStartP2P = async () => {
    if (files.length === 0) return;
    relayStartedRef.current = false;
    setError(null);
    setP2PStage("Waiting");
    setP2PProgress(0);
    setFileStates(files.map(() => "queued"));

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pcRef.current = pc;
      const channel = pc.createDataChannel("desperatedrop", { ordered: true });
      const localCandidates: RTCIceCandidateInit[] = [];
      let roomCode = "";
      let appliedAnswer = false;
      let appliedReceiverCandidates = 0;
      let connectTimeout: number | null = null;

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

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" && roomCode && !relayStartedRef.current) {
          if (connectTimeout) window.clearTimeout(connectTimeout);
          streamFilesViaRelay(roomCode, files);
        }
      };

      channel.onopen = () => {
        if (connectTimeout) window.clearTimeout(connectTimeout);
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
      // Embed local LAN (host) + STUN candidates directly into offer.sdp
      await waitForIceGathering(pc, 1500);

      const res = await fetch("/api/p2p", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offer: pc.localDescription ?? offer,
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
            // If direct WebRTC doesn't open within 6s (NAT/firewall), switch to backend relay
            connectTimeout = window.setTimeout(() => {
              if (channel.readyState !== "open" && !relayStartedRef.current) {
                streamFilesViaRelay(roomCode, files);
              }
            }, 6000);
          }

          if (Array.isArray(room.receiverCandidates)) {
            while (appliedReceiverCandidates < room.receiverCandidates.length) {
              const cand = room.receiverCandidates[appliedReceiverCandidates];
              appliedReceiverCandidates += 1;
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
          }
        } catch {
          // Keep polling
        }
      }, 1000);
    } catch (err) {
      cleanupP2P();
      setError(err instanceof Error ? err.message : "Failed to open P2P room.");
    }
  };

  const stages: P2PStage[] = [
    "Waiting",
    "Connecting",
    "Connected",
    "Relaying",
    "Transferring",
    "Done",
  ];
  const activePercent = mode === "remote" ? uploadProgress : p2pProgress;

  return (
    <div
      data-tool={mode === "p2p" ? "p2p" : "send"}
      className="panel-enter max-w-[820px] w-full mx-auto space-y-6"
    >
      <ToolHeader
        title={mode === "remote" ? "Send files" : "Direct P2P"}
        subtitle={
          mode === "remote"
            ? `Up to ${MAX_FILES} files, ${MAX_SIZE_MB} MB each. Expires in 7 minutes or once claimed.`
            : "Stream directly between browsers over WebRTC. Keep this tab open until finished."
        }
        right={
          !remoteSession && !p2pRoom ? (
            <div
              role="tablist"
              aria-label="Transfer route"
              className="inline-flex p-1 rounded-full bg-[var(--surface)] border border-[var(--hairline)]"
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
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors duration-150 cursor-pointer ${
                    mode === m
                      ? "bg-[var(--accent)] text-white shadow-[var(--shadow-1)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {m === "remote" ? "Remote drop" : "Direct P2P"}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      {remoteSession ? (
        <div className="space-y-5">
          <CodeTicket link={remoteSession.shareUrl} code={remoteSession.code} />
          <div className="flex items-center justify-between">
            <CountdownTimer
              expiresAt={remoteSession.expiresAt}
              onExpire={() => setRemoteSession(null)}
            />
            <button
              type="button"
              onClick={() => setRemoteSession(null)}
              className="h-10 px-5 rounded-[8px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium hover:border-[var(--input-border)] cursor-pointer"
            >
              Send more files
            </button>
          </div>
        </div>
      ) : p2pRoom ? (
        <div className="space-y-5">
          <CodeTicket link={p2pRoom.shareUrl} code={p2pRoom.code} />

          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-[family-name:var(--font-mono)]">
              <span>SENDER</span>
              <div className="flex-1 h-1.5 mx-3 rounded-full bg-[var(--raised)] overflow-hidden">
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
              className="h-10 px-5 rounded-[8px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium hover:border-[var(--input-border)] cursor-pointer"
            >
              Close room
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <FileDropZone
            onFilesAdded={handleFilesAdded}
            compact={files.length > 0}
            subtitle={
              mode === "remote"
                ? "Select up to 5 files (60 MB max each)"
                : "Select any files to stream peer-to-peer"
            }
          />

          {files.length > 0 && (
            <div className="space-y-5">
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

              {uploading && (
                <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-[var(--ink)]">
                      Uploading files...
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[var(--accent-text)]">
                      {activePercent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--raised)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] transition-transform duration-150 origin-left"
                      style={{ transform: `scaleX(${activePercent / 100})` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {files.map((file, idx) => {
                      const badge = getFileBadgeStyle(file.name, file.type);
                      const state = fileStates[idx] || "queued";
                      return (
                        <span
                          key={`${file.name}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[var(--hairline)] bg-[var(--raised)] text-xs"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: badge.bg }}
                          />
                          <span className="truncate max-w-[140px]">{file.name}</span>
                          {state === "done" && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--success)]" />
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)] flex items-center justify-between gap-3"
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

              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-sm text-[var(--muted)]">
                  <span className="font-semibold text-[var(--ink)]">
                    {files.length} file{files.length > 1 ? "s" : ""}
                  </span>{" "}
                  <span className="font-[family-name:var(--font-mono)]">
                    ({formatBytes(totalSize)})
                  </span>
                </div>

                <button
                  type="button"
                  disabled={uploading}
                  onClick={mode === "remote" ? handleRemoteUpload : handleStartP2P}
                  className="btn-primary w-full sm:w-auto h-11 px-6 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                      <span>Uploading...</span>
                    </>
                  ) : mode === "remote" ? (
                    <span>Create drop link</span>
                  ) : (
                    <span>Open P2P room</span>
                  )}
                </button>
              </div>
            </div>
          )}

          {files.length === 0 && error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}
        </div>
      )}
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
