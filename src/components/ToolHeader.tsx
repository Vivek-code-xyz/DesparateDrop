import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function ToolHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  decor?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--hairline)] pb-6">
      <div className="space-y-2 min-w-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <h1 className="text-[32px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--ink)]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-[var(--muted)]">{subtitle}</p>
        )}
      </div>

      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
