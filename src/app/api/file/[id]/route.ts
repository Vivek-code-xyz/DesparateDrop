import { NextRequest, NextResponse } from "next/server";
import { getRecord, type FileSession } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getRecord<FileSession>("file", id);

  if (!session) {
    return NextResponse.json(
      { error: "Drop not found or expired." },
      { status: 404 }
    );
  }

  return NextResponse.json({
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
