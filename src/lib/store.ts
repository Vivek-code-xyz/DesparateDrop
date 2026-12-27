import {
  deleteCloudinaryAsset,
  getCloudinary,
  getCloudinaryFolder,
  isCloudinaryConfigured,
} from "./cloudinary";

export type RecordKind = "file" | "code" | "message" | "p2p";

export interface StoredFileItem {
  publicId: string;
  secureUrl: string;
  resourceType: "image" | "video" | "raw";
  format?: string;
  originalName: string;
  size: number;
  mimeType: string;
  downloaded: boolean;
}

export interface FileSession {
  id: string;
  code: string;
  files: StoredFileItem[];
  createdAt: number;
  expiresAt: number;
}

export interface CodeIndex {
  id: string;
  kind: "file" | "p2p";
  expiresAt: number;
}

export interface MessageSession {
  id: string;
  content: string;
  createdAt: number;
  expiresAt: number;
  destroyOnRead: boolean;
}

export interface P2PSession {
  code: string;
  offer: RTCSessionDescriptionInit | null;
  answer: RTCSessionDescriptionInit | null;
  senderCandidates: RTCIceCandidateInit[];
  receiverCandidates: RTCIceCandidateInit[];
  fileMeta: { name: string; size: number; type: string }[];
  createdAt: number;
  expiresAt: number;
}

// ponytail: in-memory fallback lets local dev & P2P/Notes work before Cloudinary keys are added
const globalStore = globalThis as typeof globalThis & {
  __ephemeralStore?: Map<string, string>;
};
const memoryStore = (globalStore.__ephemeralStore ??= new Map<string, string>());

function metaPublicId(kind: RecordKind, key: string): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "");
  return `${getCloudinaryFolder()}/_meta/${kind}/${safeKey}.json`;
}

export async function putRecord<T extends { expiresAt: number }>(
  kind: RecordKind,
  key: string,
  data: T
): Promise<void> {
  const serialized = JSON.stringify(data);
  if (!isCloudinaryConfigured()) {
    memoryStore.set(`${kind}:${key}`, serialized);
    return;
  }

  const c = getCloudinary();
  const publicId = metaPublicId(kind, key);
  const dataUri = `data:application/json;base64,${Buffer.from(serialized).toString("base64")}`;

  await c.uploader.upload(dataUri, {
    public_id: publicId,
    resource_type: "raw",
    overwrite: true,
    invalidate: true,
  });
}

export async function getRecord<T extends { expiresAt: number }>(
  kind: RecordKind,
  key: string
): Promise<T | null> {
  let raw: string | null = null;

  if (!isCloudinaryConfigured()) {
    raw = memoryStore.get(`${kind}:${key}`) ?? null;
  } else {
    const c = getCloudinary();
    const url = c.url(metaPublicId(kind, key), {
      resource_type: "raw",
      type: "upload",
      secure: true,
    });
    const res = await fetch(`${url}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    raw = await res.text();
  }

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as T;
    if (Date.now() > parsed.expiresAt) {
      await deleteRecord(kind, key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function deleteRecord(kind: RecordKind, key: string): Promise<void> {
  if (!isCloudinaryConfigured()) {
    memoryStore.delete(`${kind}:${key}`);
    return;
  }
  await deleteCloudinaryAsset(metaPublicId(kind, key), "raw");
}

export async function purgeFileSession(session: FileSession): Promise<void> {
  await Promise.all([
    ...session.files.map((f) => deleteCloudinaryAsset(f.publicId, f.resourceType)),
    deleteRecord("file", session.id),
    deleteRecord("code", session.code),
  ]);
}

export async function generateUniqueCode(): Promise<string> {
  for (let i = 0; i < 15; i += 1) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const existing = await getRecord<CodeIndex>("code", code);
    if (!existing) return code;
  }
  throw new Error("Unable to allocate a unique 6-digit code");
}
