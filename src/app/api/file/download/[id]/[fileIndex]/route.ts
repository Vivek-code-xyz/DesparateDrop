import { NextRequest, NextResponse } from "next/server";
import { buildDeliveryUrl, buildPrivateDownloadUrl } from "@/lib/cloudinary";
import {
  getRecord,
  purgeFileSession,
  putRecord,
  type FileSession,
} from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; fileIndex: string }> }
) {
  const { id, fileIndex } = await params;
  const session = await getRecord<FileSession>("file", id);

  if (!session) {
    return NextResponse.json(
      { error: "Drop not found or expired." },
      { status: 404 }
    );
  }

  const idx = Number(fileIndex);
  const file = Number.isInteger(idx) ? session.files[idx] : undefined;
  if (!file) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const candidateUrls = [
    file.secureUrl,
    buildDeliveryUrl(file.publicId, file.resourceType, file.format, false),
    buildDeliveryUrl(file.publicId, file.resourceType, file.format, true),
    buildPrivateDownloadUrl(file.publicId, file.resourceType, file.format),
  ].filter((u, i, arr) => Boolean(u) && arr.indexOf(u) === i);

  let upstream: Response | null = null;
  let lastStatus = 0;
  for (const url of candidateUrls) {
    const attempt = await fetch(url, { cache: "no-store" });
    if (attempt.ok && attempt.body) {
      upstream = attempt;
      break;
    }
    lastStatus = attempt.status;
  }

  if (!upstream || !upstream.body) {
    return NextResponse.json(
      {
        error: `Unable to retrieve file from storage (provider returned ${lastStatus || "no response"}).`,
      },
      { status: 502 }
    );
  }

  // Mark claimed before streaming completes; purge immediately if all files are claimed.
  session.files[idx].downloaded = true;
  const allDownloaded = session.files.every((f) => f.downloaded);

  if (allDownloaded) {
    // Buffer or stream? Streaming is fine, purge after reading body.
    const data = await upstream.arrayBuffer();
    await purgeFileSession(session);
    return new NextResponse(data, {
      headers: {
        "Content-Type": file.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(file.originalName)}"`,
        "Content-Length": String(data.byteLength),
        "Cache-Control": "no-store",
      },
    });
  }

  await putRecord("file", session.id, session);

  const headers = new Headers({
    "Content-Type": file.mimeType || "application/octet-stream",
    "Content-Disposition": `attachment; filename="${encodeURIComponent(file.originalName)}"`,
    "Cache-Control": "no-store",
  });
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);

  return new NextResponse(upstream.body, { headers });
}
