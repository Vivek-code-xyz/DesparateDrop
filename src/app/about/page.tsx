export default function AboutPage() {
  return (
    <div className="max-w-[65ch] space-y-8">
      <div className="space-y-2 border-b border-[var(--hairline)] pb-6">
        <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.025em]">
          About DropRouter
        </h1>
      </div>

      <div className="space-y-4 text-[16px] leading-[1.6] text-[var(--muted)]">
        <p>
          DropRouter is built for quick, zero-account handoffs between devices: drop a file, read out a 6-digit code, and let the session clean itself up.
        </p>
        <p>
          Built with Next.js App Router, Tailwind CSS, Cloudinary signed uploads, and WebRTC DataChannels.
        </p>
      </div>
    </div>
  );
}
