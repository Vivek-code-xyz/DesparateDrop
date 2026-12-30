"use client";

import { getFileBadgeStyle } from "@/lib/format";
import { VerticalFileSvg } from "@/components/FileTileGrid";

const SAMPLE_FILES = [
  "report.pdf",
  "notes.md",
  "budget.xlsx",
  "brief.docx",
  "deck.pptx",
  "config.json",
  "app.js",
  "photo.png",
  "clip.mp4",
  "track.mp3",
  "bundle.zip",
  "index.html",
];

export function FileOrbitWheel() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[580px] h-[580px] scale-[0.62] min-[420px]:scale-[0.75] sm:scale-100 z-0 opacity-[0.16]"
    >
      <div className="orbit-wheel relative w-full h-full rounded-full border border-dashed border-[var(--hairline)]">
        {SAMPLE_FILES.map((name, idx) => {
          const angle = (idx * 360) / SAMPLE_FILES.length;
          const badge = getFileBadgeStyle(name);
          return (
            <div
              key={name}
              className="absolute left-1/2 top-1/2 -ml-8 -mt-10"
              style={{
                transform: `rotate(${angle}deg) translateY(-255px) rotate(-${angle}deg)`,
              }}
            >
              <div className="orbit-item scale-75">
                <VerticalFileSvg badge={badge} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
