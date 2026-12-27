import { NextResponse } from "next/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    cloudinaryConfigured: isCloudinaryConfigured(),
    timestamp: Date.now(),
  });
}
