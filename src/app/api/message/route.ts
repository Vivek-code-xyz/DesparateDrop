import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { putRecord, type MessageSession } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const content = typeof body?.content === "string" ? body.content : "";
    const destroyOnRead = body?.destroyOnRead !== false;

    if (!content.trim()) {
      return NextResponse.json(
        { error: "Message content is required." },
        { status: 400 }
      );
    }

    if (content.length > 5000) {
      return NextResponse.json(
        { error: "Message too long (max 5000 characters)." },
        { status: 400 }
      );
    }

    const id = nanoid(12);
    const ttlMin = Number(process.env.SESSION_TTL_MESSAGE_MIN || 5);
    const expiresAt = Date.now() + ttlMin * 60_000;

    const session: MessageSession = {
      id,
      content,
      createdAt: Date.now(),
      expiresAt,
      destroyOnRead,
    };

    await putRecord("message", id, session);

    return NextResponse.json({ id, expiresAt, destroyOnRead });
  } catch (err) {
    console.error("[Message] Create error:", err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("missing permissions")) {
      return NextResponse.json(
        {
          error:
            "Cloudinary API key is missing upload (create) permission. Update CLOUDINARY_API_KEY / SECRET in Vercel.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create secret note." },
      { status: 500 }
    );
  }
}
