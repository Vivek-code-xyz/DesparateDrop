export default function HowItWorksPage() {
  return (
    <div className="max-w-[65ch] space-y-10">
      <div className="space-y-2 border-b border-[var(--hairline)] pb-6">
        <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.025em]">
          How it works
        </h1>
        <p className="text-[17px] leading-[1.6] text-[var(--muted)]">
          DropRouter supports two file transfer paths and one-time text notes, all without accounts.
        </p>
      </div>

      <ol className="space-y-8 border-l border-[var(--hairline)] pl-6">
        <li className="space-y-1.5">
          <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">01 REMOTE DROP</p>
          <h2 className="text-xl font-semibold">Signed direct-to-storage upload</h2>
          <p className="text-[16px] leading-[1.6] text-[var(--muted)]">
            Your browser requests a short-lived signature from the server and uploads up to 5 files (60 MB each) directly to Cloudinary. Once all files are downloaded through the proxy endpoint, they are deleted from storage.
          </p>
        </li>
        <li className="space-y-1.5">
          <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">02 DIRECT P2P</p>
          <h2 className="text-xl font-semibold">Browser-to-browser WebRTC</h2>
          <p className="text-[16px] leading-[1.6] text-[var(--muted)]">
            Sender and receiver exchange only WebRTC session descriptions and ICE candidates through the signaling route. File bytes stream directly over an encrypted RTCDataChannel in 16 KB chunks.
          </p>
        </li>
        <li className="space-y-1.5">
          <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">03 SECRET NOTE</p>
          <h2 className="text-xl font-semibold">Reveal-gated text</h2>
          <p className="text-[16px] leading-[1.6] text-[var(--muted)]">
            Notes up to 5,000 characters expire in 5 minutes. Opening the link shows a Reveal button first so automated link preview bots cannot read or burn the note.
          </p>
        </li>
      </ol>
    </div>
  );
}
