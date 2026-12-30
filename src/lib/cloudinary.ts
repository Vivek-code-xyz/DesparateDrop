import { v2 as cloudinary } from "cloudinary";

function env(name: string): string {
  return (process.env[name] || "").trim();
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env("CLOUDINARY_CLOUD_NAME") &&
      env("CLOUDINARY_API_KEY") &&
      env("CLOUDINARY_API_SECRET")
  );
}

export function getCloudinaryFolder(): string {
  return env("CLOUDINARY_FOLDER") || "desperatedrop";
}

export function getCloudinary() {
  cloudinary.config({
    cloud_name: env("CLOUDINARY_CLOUD_NAME"),
    api_key: env("CLOUDINARY_API_KEY"),
    api_secret: env("CLOUDINARY_API_SECRET"),
    secure: true,
  });
  return cloudinary;
}

export function createUploadSignature(publicId: string) {
  const c = getCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = getCloudinaryFolder();
  const uploadPreset = env("CLOUDINARY_UPLOAD_PRESET");

  const paramsToSign: Record<string, string | number> = {
    folder,
    public_id: publicId,
    timestamp,
    ...(uploadPreset ? { upload_preset: uploadPreset } : {}),
  };

  const signature = c.utils.api_sign_request(
    paramsToSign,
    env("CLOUDINARY_API_SECRET")
  );

  return {
    signature,
    timestamp,
    folder,
    publicId,
    ...(uploadPreset ? { uploadPreset } : {}),
    cloudName: env("CLOUDINARY_CLOUD_NAME"),
    apiKey: env("CLOUDINARY_API_KEY"),
  };
}

export function buildDeliveryUrl(
  publicId: string,
  resourceType: "image" | "video" | "raw" = "raw",
  explicitFormat?: string,
  signed = false
): string {
  const c = getCloudinary();
  return c.url(publicId, {
    resource_type: resourceType,
    type: "upload",
    secure: true,
    sign_url: signed,
    ...(explicitFormat ? { format: explicitFormat } : {}),
  });
}

export function buildPrivateDownloadUrl(
  publicId: string,
  resourceType: "image" | "video" | "raw" = "raw",
  explicitFormat?: string
): string {
  const c = getCloudinary();
  return c.utils.private_download_url(publicId, explicitFormat || "", {
    resource_type: resourceType,
    type: "upload",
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
