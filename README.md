# DesperateDrop

Temporary cloud file drops, direct browser-to-browser WebRTC P2P transfers, and reveal-gated secret notes — built as a unified Next.js App Router application for Vercel.

## Features
- **Remote Drop**: Signed direct-to-Cloudinary uploads (up to 5 files, 60 MB each), proxied downloads, and automatic purge on claim or 7-minute expiry.
- **Direct P2P**: Encrypted browser-to-browser `RTCDataChannel` file streaming with lightweight signaling.
- **Secret Note**: Up to 5,000 characters, 5-minute TTL, and a manual reveal gate to prevent link-preview bots from burning notes.

## Deploy on Vercel
1. Import this repository in **Vercel → Add New Project**.
2. Set the environment variables from `.env.example` in **Project Settings → Environment Variables**.
3. Deploy — both frontend pages and `/api/*` backend routes run in a single Next.js app.
