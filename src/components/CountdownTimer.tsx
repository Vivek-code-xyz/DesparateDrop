"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export function CountdownTimer({
  expiresAt,
  onExpire,
}: {
  expiresAt: number;
  onExpire?: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, expiresAt - Date.now())
  );

  useEffect(() => {
    const tick = () => {
      const next = Math.max(0, expiresAt - Date.now());
      setRemainingMs(next);
      if (next === 0 && onExpire) onExpire();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt, onExpire]);

  const totalSec = Math.ceil(remainingMs / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  const formatted = `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;

  return (
    <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[13px] text-[var(--muted)] tabular-nums">
      <Clock className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.5} aria-hidden="true" />
      <span>{remainingMs === 0 ? "Expired" : `Expires in ${formatted}`}</span>
    </span>
  );
}
