"use client";

import { useState } from "react";
import { CheckCircle2, Download, Loader2, X } from "lucide-react";
import { formatBytes, getFileBadgeStyle, type FileBadgeStyle } from "@/lib/format";

export interface FileCardItem {
  name: string;
  size: number;
  mimeType?: string;
  status?: "idle" | "uploading" | "done" | "claimed" | "downloading" | "waiting";
  downloadUrl?: string;
}

function CenterGlyph({ badge }: { badge: FileBadgeStyle }) {
  switch (badge.kind) {
    case "pdf":
      return (
        <path
          d="M32 18C30 27 25 39 21 43C18 45 20 40 26 37C33 34 42 35 44 38C45 41 40 41 35 35C31 30 30 22 32 18Z"
          stroke={badge.bg}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "md":
      return (
        <g>
          <rect x="16" y="21" width="32" height="22" rx="4" stroke={badge.bg} strokeWidth="2.5" />
          <path d="M21 37V27L25 32L29 27V37" stroke={badge.bg} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M39 27V37M39 37L36 34M39 37L42 34" stroke={badge.bg} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "xlsx":
    case "csv":
      return (
        <g>
          <rect x="18" y="21" width="28" height="22" rx="2.5" stroke={badge.bg} strokeWidth="2.3" />
          <line x1="18" y1="28.5" x2="46" y2="28.5" stroke={badge.bg} strokeWidth="2" />
          <line x1="18" y1="36" x2="46" y2="36" stroke={badge.bg} strokeWidth="2" />
          <line x1="27.5" y1="21" x2="27.5" y2="43" stroke={badge.bg} strokeWidth="2" />
          <line x1="37" y1="21" x2="37" y2="43" stroke={badge.bg} strokeWidth="2" />
        </g>
      );
    case "docx":
      return (
        <g>
          <rect x="16" y="21" width="16" height="22" rx="3" fill={badge.bg} />
          <text x="24" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
            W
          </text>
          <line x1="36" y1="25" x2="47" y2="25" stroke={badge.bg} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="36" y1="32" x2="47" y2="32" stroke={badge.bg} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="36" y1="39" x2="44" y2="39" stroke={badge.bg} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case "pptx":
      return (
        <g>
          <rect x="16" y="21" width="16" height="22" rx="3" fill={badge.bg} />
          <text x="24" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
            P
          </text>
          <circle cx="41" cy="32" r="7" fill={badge.bg} opacity="0.25" />
          <path d="M41 25A7 7 0 0 1 48 32H41V25Z" fill={badge.bg} />
        </g>
      );
    case "json":
    case "css":
      return (
        <text
          x="32"
          y="39"
          textAnchor="middle"
          fill={badge.bg}
          fontSize="22"
          fontWeight="700"
          fontFamily="var(--font-mono), monospace"
        >
          {"{}"}
        </text>
      );
    case "xml":
      return (
        <text
          x="32"
          y="38"
          textAnchor="middle"
          fill={badge.bg}
          fontSize="16"
          fontWeight="700"
          fontFamily="var(--font-mono), monospace"
        >
          {"</>"}
        </text>
      );
    case "html":
      return (
        <g>
          <path d="M21 20H43L41 40L32 44L23 40L21 20Z" fill={badge.bg} />
          <text x="32" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800" fontFamily="sans-serif">
            5
          </text>
        </g>
      );
    case "js":
    case "py":
      return (
        <g>
          <rect x="19" y="20" width="26" height="24" rx="4" fill={badge.bg} />
          <text x="32" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800" fontFamily="var(--font-mono), monospace">
            {badge.tag}
          </text>
        </g>
      );
    case "jpg":
    case "png":
      return (
        <g>
          <rect x="17" y="21" width="30" height="22" rx="4" fill={badge.bg} />
          <circle cx="40" cy="27" r="2.8" fill="#FFFFFF" />
          <path d="M20 40L27 31L33 37L37 33L44 40H20Z" fill="#FFFFFF" />
        </g>
      );
    case "gif":
    case "mp4":
      return (
        <g>
          <rect x="17" y="22" width="30" height="20" rx="4" fill={badge.bg} />
          <path d="M29 27L38 32L29 37V27Z" fill="#FFFFFF" />
        </g>
      );
    case "mp3":
      return (
        <path
          d="M27 39V24L41 21V36M27 39A3 3 0 1 1 21 39A3 3 0 0 1 27 39ZM41 36A3 3 0 1 1 35 36A3 3 0 0 1 41 36Z"
          stroke={badge.bg}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "zip":
      return (
        <g>
          <rect x="21" y="19" width="22" height="26" rx="4" fill={badge.bg} />
          <line x1="32" y1="21" x2="32" y2="39" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="3 2" />
          <rect x="29" y="37" width="6" height="5" rx="1" fill="#FFFFFF" />
        </g>
      );
    default:
      return (
        <g>
          <line x1="20" y1="25" x2="40" y2="25" stroke={badge.bg} strokeWidth="3" strokeLinecap="round" />
          <line x1="20" y1="32" x2="44" y2="32" stroke={badge.bg} strokeWidth="3" strokeLinecap="round" />
          <line x1="20" y1="39" x2="35" y2="39" stroke={badge.bg} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
  }
}

export function VerticalFileSvg({ badge }: { badge: FileBadgeStyle }) {
  return (
    <svg
      viewBox="0 0 64 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-16 h-20 shrink-0"
      style={{ filter: "drop-shadow(0 8px 16px rgba(0, 0, 0, 0.25))" }}
      aria-hidden="true"
    >
      <path
        d="M6 8C6 4.68629 8.68629 2 12 2H42L58 18V72C58 75.3137 55.3137 78 52 78H12C8.68629 78 6 75.3137 6 72V8Z"
        fill="#F8FAFC"
      />
      <path d="M42 2V14C42 16.2091 43.7909 18 46 18H58L42 2Z" fill="#CBD5E1" />
      <CenterGlyph badge={badge} />
      <path
        d="M6 54H58V72C58 75.3137 55.3137 78 52 78H12C8.68629 78 6 75.3137 6 72V54Z"
        fill={badge.bg}
      />
      <text
        x="32"
        y="70"
        textAnchor="middle"
        fill={badge.fg}
        fontSize="11.5"
        fontWeight="800"
        fontFamily="var(--font-sans), sans-serif"
        letterSpacing="0.04em"
      >
        {badge.tag}
      </text>
    </svg>
  );
}

function TiltFileCard({
  item,
  index,
  onRemove,
  onDownload,
}: {
  item: FileCardItem;
  index: number;
  onRemove?: (index: number) => void;
  onDownload?: (index: number) => void;
}) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [removing, setRemoving] = useState(false);
  const badge = getFileBadgeStyle(item.name, item.mimeType);
  const isClaimed = item.status === "claimed" || item.status === "done";
  const isUploading = item.status === "uploading" || item.status === "waiting";
  const isDownloading = item.status === "downloading";

  const handleRemoveClick = () => {
    if (!onRemove || removing) return;
    setRemoving(true);
    window.setTimeout(() => onRemove(index), 180);
  };

  return (
    <div
      onMouseMove={(e) => {
        if (removing) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ x: -ny * 12, y: nx * 12 });
      }}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{
        transform: removing
          ? "scale(0.92)"
          : `perspective(600px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        opacity: removing ? 0 : 1,
      }}
      className="group panel-enter relative p-2 flex flex-col items-center gap-2 min-w-0 transition-[transform,opacity] duration-150 ease-out"
    >
      {onRemove && (
        <button
          type="button"
          onClick={handleRemoveClick}
          aria-label={`Remove ${item.name}`}
          className="absolute top-0 right-1 z-20 p-1 rounded-full bg-[var(--surface)] border border-[var(--hairline)] text-[var(--muted)] hover:text-[var(--danger)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 transition-opacity cursor-pointer"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      )}

      {/* Unboxed vertical SVG with bottom-to-up water fill during upload */}
      <div className="relative w-16 h-20">
        {isUploading ? (
          <>
            <div className="grayscale opacity-65">
              <VerticalFileSvg badge={badge} />
            </div>
            <div className="water-fill absolute inset-0">
              <VerticalFileSvg badge={badge} />
            </div>
          </>
        ) : (
          <VerticalFileSvg badge={badge} />
        )}
      </div>

      {/* File name & size always visible */}
      <div className="w-full text-center min-w-0">
        <p className="text-xs font-medium text-[var(--ink)] truncate" title={item.name}>
          {item.name}
        </p>
        <p className="text-[11px] font-[family-name:var(--font-mono)] text-[var(--muted)]">
          {formatBytes(item.size)}
        </p>
      </div>

      {onDownload && (
        <button
          type="button"
          disabled={isDownloading || isClaimed}
          onClick={() => onDownload(index)}
          className={`h-8 px-3 rounded-[6px] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-default ${
            isClaimed
              ? "border border-[var(--hairline)] text-[var(--success)]"
              : "btn-primary"
          }`}
        >
          {isDownloading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
          ) : isClaimed ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Claimed</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Download</span>
            </>
          )}
        </button>
      )}

      {!onDownload && item.downloadUrl && (
        <a
          href={item.downloadUrl}
          download={item.name}
          className="btn-primary h-8 px-3 text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Save</span>
        </a>
      )}
    </div>
  );
}

export function FileTileGrid({
  items,
  onRemove,
  onDownload,
}: {
  items: FileCardItem[];
  onRemove?: (index: number) => void;
  onDownload?: (index: number) => void;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 py-2">
      {items.map((item, idx) => (
        <TiltFileCard
          key={`${item.name}-${item.size}`}
          item={item}
          index={idx}
          onRemove={onRemove}
          onDownload={onDownload}
        />
      ))}
    </div>
  );
}
