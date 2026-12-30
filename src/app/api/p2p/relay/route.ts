import { NextRequest, NextResponse } from "next/server";
import { deleteRecord, getRecord, putRecord, type P2PSession } from "@/lib/store";

interface RelayChunk {
  data: string;
  expiresAt: number;
}

interface RelayManifest {
  active: boolean;
  files: {
    name: string;
    size: number;
    mimeType: string;
    totalChunks: number;
  }[];
  expiresAt: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code : "";
    const fileIndex = Number(body?.fileIndex);
    const chunkIndex = Number(body?.chunkIndex);
    const totalChunks = Number(body?.totalChunks);
    const data = typeof body?.data === "string" ? body.data : "";

    if (!/^\d{6}$/.test(code) || !Number.isInteger(fileIndex) || !Number.isInteger(chunkIndex) || !data) {
      return NextResponse.json({ error: "Invalid relay chunk payload." }, { status: 400 });
    }

    const session = await getRecord<P2PSession>("p2p", code);
    if (!session) {
      return NextResponse.json({ error: "P2P room not found or expired." }, { status: 404 });
    }

    const expiresAt = Math.min(session.expiresAt, Date.now() + 5 * 60_000);

    await putRecord<RelayChunk>("p2p", `${code}-r-${fileIndex}-${chunkIndex}`, {
      data,
      expiresAt,
    });

    // Update manifest on first chunk of a file
    if (chunkIndex === 0) {
      const existing =
        (await getRecord<RelayManifest>("p2p", `${code}-relay`)) ?? {
          active: true,
          files: [],
          expiresAt: session.expiresAt,
        };
      existing.active = true;
      existing.files[fileIndex] = {
        name: String(body?.name || `file-${fileIndex}`),
        size: Number(body?.size || 0),
        mimeType: String(body?.mimeType || "application/octet-stream"),
        totalChunks,
      };
      await putRecord("p2p", `${code}-relay`, existing);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[P2P Relay] POST error:", err);
    return NextResponse.json({ error: "Relay chunk upload failed." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") || "";
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Invalid 6-digit code." }, { status: 400 });
  }

  const fileIndexParam = req.nextUrl.searchParams.get("fileIndex");
  const chunkIndexParam = req.nextUrl.searchParams.get("chunkIndex");

  if (fileIndexParam === null || chunkIndexParam === null) {
    const manifest = await getRecord<RelayManifest>("p2p", `${code}-relay`);
    if (!manifest) {
      return NextResponse.json({ active: false, files: [] });
    }
    return NextResponse.json(manifest);
  }

  const key = `${code}-r-${Number(fileIndexParam)}-${Number(chunkIndexParam)}`;
  const chunk = await getRecord<RelayChunk>("p2p", key);
  if (!chunk) {
    return NextResponse.json({ pending: true }, { status: 202 });
  }

  // Delete chunk immediately after delivery
  await deleteRecord("p2p", key);
  return NextResponse.json({ data: chunk.data });
}
