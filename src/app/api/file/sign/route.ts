import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { createUploadSignature, isCloudinaryConfigured } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local or Vercel.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const fileName = typeof body?.fileName === "string" ? body.fileName : "file";
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 60);
    const publicId = `${Date.now()}-${nanoid(6)}-${safeName}`;

    const signed = createUploadSignature(publicId);
    return NextResponse.json(signed);
  } catch (err) {
    console.error("[Sign] Error:", err);
    return NextResponse.json(
      { error: "Failed to prepare upload signature." },
      { status: 500 }
    );
  }
}
