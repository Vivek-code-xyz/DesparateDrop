import Link from "next/link";
import { ParcelVisual } from "@/components/ParcelVisual";

export default function NotFound() {
  return (
    <div className="relative overflow-hidden flex-1 flex flex-col items-center justify-center py-16 text-center space-y-8">
      <span className="decor-word" aria-hidden="true">
        404
      </span>

      <ParcelVisual tipped />

      <div className="relative space-y-2">
        <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.025em]">
          This route goes nowhere.
        </h1>
        <p className="text-[16px] text-[var(--muted)] max-w-[44ch] mx-auto">
          The drop may have expired, already been claimed, or the link is incorrect.
        </p>
      </div>

      <div className="relative flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary h-11 px-5 text-sm inline-flex items-center">
          Home
        </Link>
        <Link
          href="/upload"
          className="h-11 px-5 rounded-[6px] border border-[var(--hairline)] bg-[var(--surface)] text-sm font-medium inline-flex items-center hover:border-[var(--input-border)] transition-colors"
        >
          Send files
        </Link>
      </div>
    </div>
  );
}
