"use client";

import { useRef } from "react";

export function CodeBoxes({
  value,
  onChange,
  scanning = false,
}: {
  value: string;
  onChange: (next: string) => void;
  scanning?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  const updateAt = (index: number, char: string) => {
    const clean = char.replace(/\D/g, "");
    if (!clean) {
      const next = digits.map((d, i) => (i === index ? "" : d)).join("");
      onChange(next);
      return;
    }
    const arr = [...digits];
    for (let i = 0; i < clean.length && index + i < 6; i += 1) {
      arr[index + i] = clean[i];
    }
    onChange(arr.join(""));
    const nextFocus = Math.min(5, index + clean.length);
    refs.current[nextFocus]?.focus();
  };

  return (
    <div
      className="relative p-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--raised)] overflow-hidden"
      style={{
        boxShadow: "inset 0 2px 6px rgba(0, 0, 0, 0.28)",
      }}
    >
      {/* 3D scanner beam */}
      {(scanning || value.length === 6) && (
        <div
          aria-hidden="true"
          className="scan-beam pointer-events-none absolute inset-y-0 left-0 w-1/5"
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--accent), transparent)",
            opacity: scanning ? 0.35 : 0.16,
          }}
        />
      )}

      <div
        className="relative grid grid-cols-6 gap-1.5 sm:gap-2"
        role="group"
        aria-label="6-digit code"
      >
        {digits.map((digit, idx) => {
          const filled = Boolean(digit);
          return (
            <input
              key={idx}
              ref={(el) => {
                refs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={digit}
              aria-label={`Digit ${idx + 1}`}
              onChange={(e) => updateAt(idx, e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData
                  .getData("text")
                  .replace(/\D/g, "")
                  .slice(0, 6);
                if (pasted) {
                  e.preventDefault();
                  onChange(pasted);
                  refs.current[Math.min(5, pasted.length - 1)]?.focus();
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !digit && idx > 0) {
                  refs.current[idx - 1]?.focus();
                } else if (e.key === "ArrowLeft" && idx > 0) {
                  refs.current[idx - 1]?.focus();
                } else if (e.key === "ArrowRight" && idx < 5) {
                  refs.current[idx + 1]?.focus();
                }
              }}
              style={{
                transform: filled ? "translateY(-1px)" : "translateY(0)",
                boxShadow: filled
                  ? "0 3px 0 var(--accent-edge)"
                  : "0 3px 0 var(--hairline)",
              }}
              className={`h-13 sm:h-14 w-full rounded-[6px] border text-center text-xl sm:text-2xl font-semibold font-[family-name:var(--font-mono)] outline-none transition-transform duration-150 tabular-nums ${
                filled
                  ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]"
                  : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--ink)]"
              } focus:border-[var(--accent)]`}
            />
          );
        })}
      </div>
    </div>
  );
}
