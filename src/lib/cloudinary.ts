import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function getCloudinaryFolder(): string {
  return process.env.CLOUDINARY_FOLDER || "desperatedrop";
}

export function getCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export function createUploadSignature(publicId: string) {
  const c = getCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = getCloudinaryFolder();

  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
  };

  const signature = c.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET!
  );

  return {
    signature,
    timestamp,
    folder,
    publicId,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
  };
}

export function buildDeliveryUrl(
  publicId: string,
  resourceType: "image" | "video" | "raw" = "raw",
  explicitFormat?: string
): string {
  const c = getCloudinary();
  return c.url(publicId, {
    resource_type: resourceType,
    type: "upload",
    secure: true,
    sign_url: false,
    ...(explicitFormat ? { format: explicitFormat } : {}),
  });
}

export async function deleteCloudinaryAsset(
  publicId: string,
  resourceType: "image" | "video" | "raw" = "raw"
): Promise<void> {
  if (!isCloudinaryConfigured() || !publicId) return;
  const c = getCloudinary();
  try {
    await c.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
  } catch (err) {
    console.error(`[Cloudinary] Failed deleting ${publicId}:`, err);
  }
}
