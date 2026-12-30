"use client";

import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";

export function FileDropZone({
  onFilesAdded,
  subtitle,
  compact = false,
}: {
  onFilesAdded: (files: File[]) => void;
  maxFiles?: number;
  maxSizeMb?: number;
  subtitle?: string;
  compact?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFilesAdded(Array.from(list));
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`w-full ${
        compact ? "min-h-[140px] p-6" : "min-h-[260px] p-8"
      } rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-4 text-center cursor-pointer transition-[border-color,background-color,transform] duration-150 select-none ${
        dragging
          ? "border-[var(--accent)] bg-[var(--accent-soft)] -translate-y-0.5"
          : "border-[var(--hairline)] bg-[var(--surface)] hover:border-[var(--input-border)]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        className={`w-14 h-14 rounded-full flex items-center justify-center transition-[transform,colors] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          dragging ? "scale-110" : "scale-100"
        }`}
        style={{
          backgroundColor: "var(--accent-soft)",
          color: "var(--accent-text)",
        }}
      >
        <UploadCloud className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
      </div>

      <div className="space-y-1">
        <p className="text-base font-semibold text-[var(--ink)]">
          {dragging ? "Release to add files" : "Drop files here or browse"}
        </p>
        {subtitle && (
          <p className="text-sm text-[var(--muted)]">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
