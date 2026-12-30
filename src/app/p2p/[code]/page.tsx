"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { FileTileGrid } from "@/components/FileTileGrid";
import { ToolHeader } from "@/components/ToolHeader";

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
];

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

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

type P2PStage = "Waiting" | "Connecting" | "Connected" | "Relaying" | "Transferring" | "Done";

export default function P2PReceivePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number; type?: string }[]>([]);
  const [stage, setStage] = useState<P2PStage>("Waiting");
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState<
    { name: string; size: number; url: string }[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  useEffect(() => {
    let active = true;
    let pollId: number | null = null;
    let relayStarted = false;
    let webrtcOpened = false;

    const receiveViaRelay = async (
      manifestFiles: { name: string; size: number; mimeType: string; totalChunks: number }[]
    ) => {
      if (relayStarted || webrtcOpened || !active) return;
      relayStarted = true;
      if (pollId) {
        window.clearInterval(pollId);
        pollId = null;
      }
      pcRef.current?.close();
      setStage("Relaying");

      const totalExpected =
        manifestFiles.reduce((sum, f) => sum + (f.size || 0), 0) || 1;
      let receivedBytes = 0;

      for (let fIdx = 0; fIdx < manifestFiles.length; fIdx += 1) {
        const f = manifestFiles[fIdx];
        const parts: ArrayBuffer[] = [];

        for (let cIdx = 0; cIdx < f.totalChunks; cIdx += 1) {
          if (!active) return;
          // Poll until sender uploads chunk cIdx
          let chunkData: string | null = null;
          while (active && !chunkData) {
            const cRes = await fetch(
              `/api/p2p/relay?code=${encodeURIComponent(code)}&fileIndex=${fIdx}&chunkIndex=${cIdx}`,
              { cache: "no-store" }
            );
            if (cRes.status === 200) {
              const json = await cRes.json();
              chunkData = json.data;
              break;
            }
            await new Promise((r) => window.setTimeout(r, 450));
          }
          if (chunkData) {
            const buf = base64ToArrayBuffer(chunkData);
            parts.push(buf);
            receivedBytes += buf.byteLength;
            if (active) {
              setProgress(Math.min(100, Math.round((receivedBytes / totalExpected) * 100)));
            }
          }
        }

        const blob = new Blob(parts, { type: f.mimeType || "application/octet-stream" });
        const finished = {
          name: f.name,
          size: f.size,
          url: URL.createObjectURL(blob),
        };
        if (active) setCompleted((prev) => [...prev, finished]);
      }

      if (active) {
        setProgress(100);
        setStage("Done");
      }
    };

    const connect = async () => {
      try {
        const res = await fetch(`/api/p2p?code=${encodeURIComponent(code)}`, {
          cache: "no-store",
        });
        const room = await res.json();
        if (!res.ok) throw new Error(room?.error || "P2P room not available.");
        if (!active) return;

        const meta = Array.isArray(room.fileMeta) ? room.fileMeta : [];
        setFileMeta(meta);
        const totalExpected =
          meta.reduce((sum: number, f: { size?: number }) => sum + (f.size || 0), 0) ||
          1;

        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;
        setStage("Connecting");

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === "failed" && active && !relayStarted) {
            // Stay calm and wait for sender's automatic relay manifest
            setStage("Relaying");
          }
        };

        pc.onicecandidate = (ev) => {
          if (!ev.candidate) return;
          fetch("/api/p2p", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              code,
              receiverCandidates: [ev.candidate.toJSON()],
            }),
          }).catch(() => {});
        };

        pc.ondatachannel = (ev) => {
          webrtcOpened = true;
          if (pollId) {
            window.clearInterval(pollId);
            pollId = null;
          }
          const channel = ev.channel;
          channel.binaryType = "arraybuffer";

          let currentFile: {
            name: string;
            size: number;
            mimeType: string;
            chunks: ArrayBuffer[];
          } | null = null;
          let receivedBytes = 0;

          channel.onopen = () => {
            if (active) setStage("Connected");
          };

          channel.onmessage = (msgEvent) => {
            if (typeof msgEvent.data === "string") {
              const packet = JSON.parse(msgEvent.data);
              if (packet.type === "file-start") {
                currentFile = {
                  name: packet.name,
                  size: packet.size,
                  mimeType: packet.mimeType || "application/octet-stream",
                  chunks: [],
                };
                if (active) setStage("Transferring");
              } else if (packet.type === "file-end" && currentFile) {
                const blob = new Blob(currentFile.chunks, {
                  type: currentFile.mimeType,
                });
                const finished = {
                  name: currentFile.name,
                  size: currentFile.size,
                  url: URL.createObjectURL(blob),
                };
                currentFile = null;
                if (active) setCompleted((prev) => [...prev, finished]);
              } else if (packet.type === "all-done") {
                if (active) {
                  setProgress(100);
                  setStage("Done");
                }
              }
              return;
            }

            if (msgEvent.data instanceof ArrayBuffer && currentFile) {
              currentFile.chunks.push(msgEvent.data);
              receivedBytes += msgEvent.data.byteLength;
              if (active) {
                setProgress(
                  Math.min(100, Math.round((receivedBytes / totalExpected) * 100))
                );
              }
            }
          };
        };

        await pc.setRemoteDescription(new RTCSessionDescription(room.offer));
        let appliedSenderCandidates = 0;
        if (Array.isArray(room.senderCandidates)) {
          for (const cand of room.senderCandidates) {
            appliedSenderCandidates += 1;
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
        }

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await waitForIceGathering(pc, 1500);

        await fetch("/api/p2p", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, answer: pc.localDescription ?? answer }),
        });

        // Poll for late sender candidates AND backend relay manifest
        pollId = window.setInterval(async () => {
          try {
            const [pRes, rRes] = await Promise.all([
              fetch(`/api/p2p?code=${encodeURIComponent(code)}`, { cache: "no-store" }),
              fetch(`/api/p2p/relay?code=${encodeURIComponent(code)}`, { cache: "no-store" }),
            ]);

            if (rRes.ok) {
              const relay = await rRes.json();
              if (relay?.active && Array.isArray(relay.files) && relay.files.length > 0) {
                receiveViaRelay(relay.files);
                return;
              }
            }

            if (pRes.ok) {
              const latest = await pRes.json();
              if (Array.isArray(latest.senderCandidates)) {
                while (appliedSenderCandidates < latest.senderCandidates.length) {
                  const cand = latest.senderCandidates[appliedSenderCandidates];
                  appliedSenderCandidates += 1;
                  await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
                }
              }
            }
          } catch {
            // ignore
          }
        }, 1200);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to join P2P room.");
        }
      }
    };

    connect();
    return () => {
      active = false;
      if (pollId) window.clearInterval(pollId);
      pcRef.current?.close();
    };
  }, [code]);

  if (error) {
    return (
      <div className="panel-enter max-w-md mx-auto py-16 text-center space-y-5">
        <AlertCircle className="w-8 h-8 text-[var(--danger)] mx-auto" strokeWidth={1.5} />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold">P2P room unavailable</h1>
          <p className="text-sm text-[var(--muted)]">{error}</p>
        </div>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary h-10 px-5 text-sm cursor-pointer"
          >
            Retry
          </button>
          <Link
            href="/upload?mode=remote"
            className="h-10 px-5 rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium inline-flex items-center"
          >
            Send as Remote drop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div data-tool="p2p" className="panel-enter max-w-[820px] w-full mx-auto space-y-6">
      <ToolHeader
        title="Direct P2P"
        subtitle="Keep this tab open until the transfer finishes. Falls back to server relay if a firewall blocks direct peer connection."
        right={
          <span className="font-[family-name:var(--font-mono)] text-sm text-[var(--muted)]">
            Room {code}
          </span>
        }
      />

      <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-6 space-y-5 shadow-[var(--shadow-1)]">
        <div className="relative overflow-hidden rounded-xl border border-[var(--hairline)] bg-[var(--raised)] p-4 space-y-2.5">
          {stage !== "Done" && (
            <div
              aria-hidden="true"
              className="scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/4"
              style={{
                background:
                  "linear-gradient(90deg, transparent, var(--accent-text), transparent)",
                opacity: 0.2,
              }}
            />
          )}
          <div className="relative flex items-center justify-between text-xs font-[family-name:var(--font-mono)]">
            <span>SENDER</span>
            <div className="flex-1 h-1.5 mx-3 rounded-full bg-[var(--surface)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
            <span>RECEIVER</span>
          </div>
          <div className="relative flex items-center justify-between text-xs text-[var(--muted)]">
            <span>
              Status: <strong className="text-[var(--ink)]">{stage}</strong>
            </span>
            <span className="font-[family-name:var(--font-mono)]">{progress}%</span>
          </div>
        </div>

        {fileMeta.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="skeleton h-32" />
            <div className="skeleton h-32" />
          </div>
        ) : (
          <FileTileGrid
            items={fileMeta.map((meta) => {
              const ready = completed.find((c) => c.name === meta.name);
              return {
                name: meta.name,
                size: meta.size,
                mimeType: meta.type,
                status: ready ? "done" : "waiting",
                downloadUrl: ready?.url,
              };
            })}
          />
        )}
      </div>
    </div>
  );
}
