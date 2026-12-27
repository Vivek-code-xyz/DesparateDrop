"use client";

import { useState } from "react";
import { Check, Copy, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { copyToClipboard } from "@/lib/format";

export function CodeTicket({
  link,
  code,
}: {
  link: string;
  code?: string;
}) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [showQr, setShowQr] = useState(false);

  const handleCopy = async (value: string, type: "code" | "link") => {
    await copyToClipboard(value);
    setCopied(type);
    window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="ticket-flip w-full rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--shadow-2)] overflow-hidden">
      {code && (
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-dashed border-[var(--hairline)]">
          <div>
            <p className="text-[13px] font-medium font-[family-name:var(--font-mono)] uppercase tracking-[0.08em] text-[var(--muted)]">
              Claim ticket
            </p>
            <p className="mt-1 text-[32px] sm:text-[40px] leading-none font-semibold tracking-[0.2em] font-[family-name:var(--font-mono)] text-[var(--accent)] tabular-nums">
              {code}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(code, "code")}
            className="btn-primary h-10 px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {copied === "code" ? (
              <>
                <Check className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Copy code</span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={link}
            aria-label="Share link"
            className="flex-1 min-w-0 h-11 px-3 rounded-[6px] border border-[var(--input-border)] bg-[var(--raised)] text-sm font-[family-name:var(--font-mono)] text-[var(--ink)] outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleCopy(link, "link")}
              className="flex-1 sm:flex-none h-11 px-4 rounded-[6px] border border-[var(--hairline)] bg-[var(--raised)] text-sm font-medium text-[var(--ink)] hover:border-[var(--input-border)] inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
            >
              {copied === "link" ? (
                <>
                  <Check className="w-4 h-4 text-[var(--success)]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Copy link</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowQr((v) => !v)}
              aria-expanded={showQr}
              aria-label="Toggle QR code"
              className={`h-11 w-11 rounded-[6px] border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                showQr
                  ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--raised)]"
                  : "border-[var(--hairline)] bg-[var(--raised)] text-[var(--ink)] hover:border-[var(--input-border)]"
              }`}
            >
              <QrCode className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>

        {showQr && (
          <div className="pt-2 flex flex-col items-center gap-2">
            <div className="p-3 rounded-[6px] bg-white border border-[var(--hairline)]">
              <QRCodeSVG value={link} size={156} />
            </div>
            <p className="text-[13px] text-[var(--muted)]">Scan to claim</p>
          </div>
        )}
      </div>
    </div>
  );
}
