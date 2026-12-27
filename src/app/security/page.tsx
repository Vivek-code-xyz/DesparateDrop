export default function SecurityPage() {
  return (
    <div className="max-w-[65ch] space-y-10">
      <div className="space-y-2 border-b border-[var(--hairline)] pb-6">
        <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.025em]">
          Security
        </h1>
        <p className="text-[17px] leading-[1.6] text-[var(--muted)]">
          Plain facts about what DropRouter stores, how long it lives, and what the server can see.
        </p>
      </div>

      <div className="space-y-8 text-[16px] leading-[1.6] text-[var(--muted)]">
        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-[var(--ink)]">Transport & storage</h2>
          <p>
            All HTTP traffic runs over HTTPS. Remote drop files and session metadata are stored temporarily in Cloudinary and deleted when all files in a drop are claimed or when the 7-minute TTL expires.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-[var(--ink)]">Proxied downloads</h2>
          <p>
            Receivers download remote files through <code className="font-[family-name:var(--font-mono)] text-sm text-[var(--ink)]">/api/file/download</code> so raw Cloudinary storage URLs are never exposed to the client.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-[var(--ink)]">Direct P2P</h2>
          <p>
            WebRTC DataChannels use DTLS encryption between peers. The server only relays SDP offers, answers, and ICE candidates for up to 10 minutes.
          </p>
        </section>
      </div>
    </div>
  );
}
