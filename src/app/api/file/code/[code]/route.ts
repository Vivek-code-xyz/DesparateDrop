import { NextRequest, NextResponse } from "next/server";
import { getRecord, type CodeIndex, type FileSession } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { error: "Enter a valid 6-digit code." },
      { status: 400 }
    );
  }

  const index = await getRecord<CodeIndex>("code", code);
  if (!index) {
    return NextResponse.json(
      { error: "Code not found or expired." },
      { status: 404 }
    );
  }

  if (index.kind === "p2p") {
    return NextResponse.json({
      kind: "p2p",
      code,
      expiresAt: index.expiresAt,
    });
  }

  const session = await getRecord<FileSession>("file", index.id);
  if (!session) {
    return NextResponse.json(
      { error: "Drop not found or expired." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    kind: "file",
    id: session.id,
    code: session.code,
    expiresAt: session.expiresAt,
    files: session.files.map((f) => ({
      originalName: f.originalName,
      size: f.size,
      mimeType: f.mimeType,
      downloaded: f.downloaded,
    })),
  });
}
