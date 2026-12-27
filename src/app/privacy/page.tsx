export default function PrivacyPage() {
  return (
    <div className="panel-enter max-w-[65ch] space-y-10">
      <div className="space-y-2 border-b border-[var(--hairline)] pb-6">
        <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.025em]">
          Privacy & Terms
        </h1>
        <p className="text-[17px] leading-[1.6] text-[var(--muted)]">
          Last updated: December 2026. Plain summary of what DropRouter keeps and for how long.
        </p>
      </div>

      <nav aria-label="Contents" className="border-b border-[var(--hairline)] pb-6 flex flex-wrap gap-6 text-sm text-[var(--accent-text)]">
        <a href="#data" className="hover:underline">Data kept</a>
        <a href="#retention" className="hover:underline">Retention</a>
        <a href="#acceptable-use" className="hover:underline">Acceptable use</a>
      </nav>

      <div className="space-y-8 text-[16px] leading-[1.6] text-[var(--muted)]">
        <section id="data" className="space-y-2">
          <h2 className="text-xl font-bold text-[var(--ink)]">Data kept</h2>
          <p>
            DropRouter requires no account, email address, or login. Remote drops temporarily store the uploaded files and file metadata (names, sizes, MIME types, and 6-digit claim codes). Direct P2P transfers store only WebRTC handshake signals.
          </p>
        </section>

        <section id="retention" className="space-y-2">
          <h2 className="text-xl font-bold text-[var(--ink)]">Retention</h2>
          <p>
            Remote drops are deleted immediately once all files are downloaded, or after 7 minutes. Secret notes are deleted upon confirmation or after 5 minutes. P2P rooms expire after 10 minutes.
          </p>
        </section>

        <section id="acceptable-use" className="space-y-2">
          <h2 className="text-xl font-bold text-[var(--ink)]">Acceptable use</h2>
          <p>
            Do not use DropRouter to distribute malware, illegal content, or copyrighted material you do not have permission to share.
          </p>
        </section>
      </div>
    </div>
  );
}
