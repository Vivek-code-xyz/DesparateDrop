"use client";

import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";

export function FileDropZone({
  onFilesAdded,
  maxFiles = 5,
  maxSizeMb = 60,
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
        compact ? "min-h-[148px] p-4" : "min-h-[188px] p-6"
      } rounded-[12px] border flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-transform duration-150 select-none ${
        dragging
          ? "border-[var(--accent)] bg-[var(--raised)] -translate-y-0.5"
          : "border-[var(--hairline)] bg-[var(--raised)] hover:border-[var(--input-border)]"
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
      <UploadCloud
        className={`w-6 h-6 ${dragging ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <div className="space-y-1">
        <p className="text-sm font-medium text-[var(--ink)]">
          {dragging ? "Release to add files" : "Drop files here or choose files"}
        </p>
        <p className="text-[13px] text-[var(--muted)]">
          {subtitle || `Up to ${maxFiles} files, ${maxSizeMb} MB each`}
        </p>
      </div>
    </div>
  );
}
