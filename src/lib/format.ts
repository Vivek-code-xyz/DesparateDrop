export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy copy
    }
  }
  const el = document.createElement("textarea");
  el.value = text;
  el.style.position = "fixed";
  el.style.left = "-9999px";
  document.body.appendChild(el);
  el.focus();
  el.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(el);
  return ok;
}

export type FileGlyphKind =
  | "pdf"
  | "md"
  | "xlsx"
  | "docx"
  | "pptx"
  | "txt"
  | "csv"
  | "json"
  | "xml"
  | "html"
  | "css"
  | "js"
  | "py"
  | "jpg"
  | "png"
  | "gif"
  | "mp4"
  | "mp3"
  | "zip"
  | "file";

export interface FileBadgeStyle {
  tag: string;
  bg: string;
  fg: string;
  kind: FileGlyphKind;
}

export function getFileBadgeStyle(name: string, mimeType = ""): FileBadgeStyle {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  const tag = ext ? ext.slice(0, 4).toUpperCase() : "FILE";

  if (ext === "pdf" || mimeType === "application/pdf") {
    return { tag: "PDF", bg: "#DC2626", fg: "#FFFFFF", kind: "pdf" };
  }
  if (ext === "md") {
    return { tag: "MD", bg: "#1E293B", fg: "#FFFFFF", kind: "md" };
  }
  if (["xls", "xlsx"].includes(ext)) {
    return { tag, bg: "#0F7B3F", fg: "#FFFFFF", kind: "xlsx" };
  }
  if (["doc", "docx", "rtf", "odt"].includes(ext)) {
    return { tag, bg: "#0066D6", fg: "#FFFFFF", kind: "docx" };
  }
  if (["ppt", "pptx"].includes(ext)) {
    return { tag, bg: "#EA580C", fg: "#FFFFFF", kind: "pptx" };
  }
  if (["txt", "log"].includes(ext)) {
    return { tag, bg: "#475569", fg: "#FFFFFF", kind: "txt" };
  }
  if (ext === "csv") {
    return { tag: "CSV", bg: "#0F9D58", fg: "#FFFFFF", kind: "csv" };
  }
  if (ext === "json") {
    return { tag: "JSON", bg: "#7C3AED", fg: "#FFFFFF", kind: "json" };
  }
  if (ext === "xml") {
    return { tag: "XML", bg: "#EAB308", fg: "#FFFFFF", kind: "xml" };
  }
  if (["html", "htm"].includes(ext)) {
    return { tag: "HTML", bg: "#E34F26", fg: "#FFFFFF", kind: "html" };
  }
  if (ext === "css") {
    return { tag: "CSS", bg: "#0284C7", fg: "#FFFFFF", kind: "css" };
  }
  if (["js", "jsx", "ts", "tsx"].includes(ext)) {
    return { tag, bg: "#EAB308", fg: "#FFFFFF", kind: "js" };
  }
  if (ext === "py") {
    return { tag: "PY", bg: "#0284C7", fg: "#FFFFFF", kind: "py" };
  }
  if (ext === "png") {
    return { tag: "PNG", bg: "#DB2777", fg: "#FFFFFF", kind: "png" };
  }
  if (ext === "gif") {
    return { tag: "GIF", bg: "#7C3AED", fg: "#FFFFFF", kind: "gif" };
  }
  if (
    mimeType.startsWith("image/") ||
    ["jpg", "jpeg", "webp", "svg", "avif"].includes(ext)
  ) {
    return { tag: ext ? tag : "JPG", bg: "#7C3AED", fg: "#FFFFFF", kind: "jpg" };
  }
  if (mimeType.startsWith("video/") || ["mp4", "mov", "webm", "mkv"].includes(ext)) {
    return { tag: ext ? tag : "MP4", bg: "#0284C7", fg: "#FFFFFF", kind: "mp4" };
  }
  if (mimeType.startsWith("audio/") || ["mp3", "wav", "flac", "ogg"].includes(ext)) {
    return { tag: ext ? tag : "MP3", bg: "#7C3AED", fg: "#FFFFFF", kind: "mp3" };
  }
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) {
    return { tag, bg: "#854D0E", fg: "#FFFFFF", kind: "zip" };
  }
  return { tag, bg: "#475569", fg: "#FFFFFF", kind: "file" };
}
