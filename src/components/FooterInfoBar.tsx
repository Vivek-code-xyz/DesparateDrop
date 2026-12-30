"use client";

import { useState } from "react";

interface InfoItem {
  id: string;
  label: string;
  title: string;
  points: { heading: string; text: string }[];
}

const INFO_ITEMS: InfoItem[] = [
  {
    id: "how-it-works",
    label: "How it works",
    title: "How DesperateDrop works",
    points: [
      {
        heading: "Remote drop",
        text: "Signed direct-to-Cloudinary upload (up to 5 files, 60 MB each). Purges after 1 claim or 7 minutes.",
      },
      {
        heading: "Direct P2P",
        text: "Streams directly browser-to-browser over WebRTC DataChannels with zero cloud file storage.",
      },
      {
        heading: "Secret note",
        text: "Up to 5,000 characters, 5-minute TTL, and manual Reveal gate so link previewers never burn it.",
      },
    ],
  },
  {
    id: "security",
    label: "Security",
    title: "Security & isolation",
    points: [
      {
        heading: "Proxied downloads",
        text: "Files stream through /api/file/download so raw storage URLs are never exposed.",
      },
      {
        heading: "WebRTC DTLS",
        text: "P2P transfers are encrypted peer-to-peer; the server only relays temporary SDP/ICE signals.",
      },
      {
        heading: "Auto-purge",
        text: "Claimed drops and expired sessions are deleted from storage immediately.",
      },
    ],
  },
  {
    id: "faq",
    label: "FAQ",
    title: "Frequently asked",
    points: [
      {
        heading: "Limits",
        text: "Remote: 5 files × 60 MB. P2P: no server size cap (browser memory only). Notes: 5,000 chars.",
      },
      {
        heading: "P2P stalled?",
        text: "Strict NATs or firewalls can block direct peers — switch to Remote drop anytime.",
      },
      {
        heading: "Link previews",
        text: "Secret notes require clicking Reveal note before content is displayed.",
      },
    ],
  },
  {
    id: "privacy",
    label: "Privacy & Terms",
    title: "Privacy & Terms",
    points: [
      {
        heading: "Zero accounts",
        text: "No sign-up, email, or user tracking. Only session metadata needed to route your code.",
      },
      {
        heading: "Retention",
        text: "7 min for Remote drops, 5 min for Secret notes, and 10 min for P2P signaling rooms.",
      },
      {
        heading: "Acceptable use",
        text: "Do not share malware, illegal content, or unauthorized copyrighted files.",
      },
    ],
  },
  {
    id: "about",
    label: "About",
    title: "About DesperateDrop",
    points: [
      {
        heading: "Built for speed",
        text: "Zero-account cross-device handoffs using a 6-digit code, link, or QR.",
      },
      {
        heading: "Stack",
        text: "Next.js App Router, Cloudinary signed uploads, and WebRTC DataChannels.",
      },
    ],
  },
];

export function FooterInfoBar() {
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div
      className="flex flex-wrap items-center gap-5 sm:gap-6"
      onMouseLeave={() => setActiveId(null)}
    >
      {INFO_ITEMS.map((item) => {
        const isOpen = activeId === item.id;
        return (
          <div
            key={item.id}
            className="relative"
            onMouseEnter={() => setActiveId(item.id)}
          >
            <button
              type="button"
              onClick={() => setActiveId(isOpen ? null : item.id)}
              onFocus={() => setActiveId(item.id)}
              aria-expanded={isOpen}
              className={`text-[13px] font-medium transition-colors duration-150 cursor-pointer py-1 ${
                isOpen
                  ? "text-[var(--accent-text)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {item.label}
            </button>

            {isOpen && (
              <div
                role="tooltip"
                className="panel-enter absolute bottom-full left-0 sm:left-1/2 sm:-translate-x-1/2 mb-3 w-[min(320px,calc(100vw-40px))] rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--shadow-3)] z-50 text-left"
              >
                <p className="text-sm font-semibold text-[var(--ink)] pb-2.5 mb-2.5 border-b border-[var(--hairline)]">
                  {item.title}
                </p>
                <dl className="space-y-2.5">
                  {item.points.map((pt) => (
                    <div key={pt.heading} className="space-y-0.5">
                      <dt className="text-xs font-semibold text-[var(--accent-text)]">
                        {pt.heading}
                      </dt>
                      <dd className="text-xs leading-relaxed text-[var(--muted)]">
                        {pt.text}
                      </dd>
                    </div>
                  ))}
                </dl>

                {/* Caret pointer tail aimed at hovered link */}
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-[var(--surface)] border-r border-b border-[var(--hairline)]"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
