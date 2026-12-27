const faqs = [
  {
    q: "What are the file size and count limits?",
    a: "Remote drops allow up to 5 files at 60 MB each. Direct P2P has no server file-size limit, constrained only by browser memory.",
  },
  {
    q: "How long do codes stay active?",
    a: "Remote drops expire after 7 minutes (or immediately once every file is claimed). Secret notes expire after 5 minutes. P2P rooms expire after 10 minutes.",
  },
  {
    q: "Why did my P2P transfer fail or stall?",
    a: "Direct P2P requires both tabs to stay open and can be blocked by strict symmetric NATs or corporate firewalls. Switch to Remote drop if a peer connection cannot be established.",
  },
  {
    q: "Can a chat app preview burn my secret note?",
    a: "No. Opening a secret note URL shows a manual Reveal note button first, so automated link previewers do not display or destroy the note.",
  },
];

export default function FaqPage() {
  return (
    <div className="max-w-[65ch] space-y-8">
      <div className="space-y-2 border-b border-[var(--hairline)] pb-6">
        <h1 className="text-[32px] sm:text-[48px] font-bold tracking-[-0.025em]">
          FAQ
        </h1>
      </div>

      <dl className="divide-y divide-[var(--hairline)]">
        {faqs.map((item) => (
          <div key={item.q} className="py-5 space-y-1.5">
            <dt className="text-base font-semibold text-[var(--ink)]">{item.q}</dt>
            <dd className="text-[16px] leading-[1.6] text-[var(--muted)]">{item.a}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
