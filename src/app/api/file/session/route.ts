import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import {
  generateUniqueCode,
  putRecord,
  type CodeIndex,
  type FileSession,
  type StoredFileItem,
} from "@/lib/store";

const MAX_FILES = Number(process.env.NEXT_PUBLIC_MAX_FILES || 5);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawFiles = Array.isArray(body?.files) ? body.files : [];

    if (rawFiles.length === 0 || rawFiles.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Provide between 1 and ${MAX_FILES} files.` },
        { status: 400 }
      );
    }

    const files: StoredFileItem[] = rawFiles.map((f: Record<string, unknown>) => ({
      publicId: String(f.publicId || ""),
      secureUrl: String(f.secureUrl || ""),
      resourceType:
        f.resourceType === "image" || f.resourceType === "video"
          ? f.resourceType
          : "raw",
      format: typeof f.format === "string" ? f.format : undefined,
      originalName: String(f.originalName || "file"),
      size: Number(f.size || 0),
      mimeType: String(f.mimeType || "application/octet-stream"),
      downloaded: false,
    }));

    if (files.some((f) => !f.publicId || !f.secureUrl)) {
      return NextResponse.json(
        { error: "Invalid file upload metadata." },
        { status: 400 }
      );
    }

    const id = nanoid(10);
    const code = await generateUniqueCode();
    const ttlMin = Number(process.env.SESSION_TTL_FILE_MIN || 7);
    const expiresAt = Date.now() + ttlMin * 60_000;

    const session: FileSession = {
      id,
      code,
      files,
      createdAt: Date.now(),
      expiresAt,
    };

    const codeIndex: CodeIndex = {
      id,
      kind: "file",
      expiresAt,
    };

    await Promise.all([
      putRecord("file", id, session),
      putRecord("code", code, codeIndex),
    ]);

    return NextResponse.json({ id, code, expiresAt });
  } catch (err) {
    console.error("[FileSession] Error:", err);
    return NextResponse.json(
      { error: "Failed to create drop session." },
      { status: 500 }
    );
  }
}
