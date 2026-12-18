import { put, list } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

export function isBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function isTrustedUploadUrl(url: string, localPrefix: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith(localPrefix) && !trimmed.includes("..")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

export async function savePublicFile(
  category: "receipts" | "deliverables" | "avatars",
  fileName: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  if (isBlobEnabled()) {
    const blob = await put(`uploads/${category}/${fileName}`, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  if (process.env.VERCEL === "1") {
    throw new Error(
      "التخزين السحابي (Vercel Blob) غير مفعّل بعد! افتح Vercel → Storage → Create Blob → Connect to wessal ثم اضغط Redeploy."
    );
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", category);
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, fileName), buffer);
  return `/uploads/${category}/${fileName}`;
}

export async function savePrivateFile(
  folder: "kyc" | "support",
  fileKey: string,
  buffer: Buffer,
  contentType: string
): Promise<void> {
  if (isBlobEnabled()) {
    await put(`private/${folder}/${fileKey}`, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: false,
    });
    return;
  }

  if (process.env.VERCEL === "1") {
    throw new Error(
      "التخزين السحابي (Vercel Blob) غير مفعّل بعد! افتح Vercel → Storage → Create Blob → Connect to wessal ثم اضغط Redeploy."
    );
  }

  const privateDir = path.join(process.cwd(), "private_uploads", folder);
  await mkdir(privateDir, { recursive: true });
  await writeFile(path.join(privateDir, fileKey), buffer);
}

export async function readPrivateFile(
  folder: "kyc" | "support",
  fileKey: string
): Promise<Buffer> {
  if (isBlobEnabled()) {
    const pathname = `private/${folder}/${fileKey}`;
    const result = await list({ prefix: pathname, limit: 1 });
    const match = result.blobs.find((b) => b.pathname === pathname) || result.blobs[0];
    if (!match) {
      throw new Error("Blob not found");
    }
    const res = await fetch(match.url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Failed to fetch blob");
    }
    return Buffer.from(await res.arrayBuffer());
  }

  const filePath = path.join(process.cwd(), "private_uploads", folder, fileKey);
  return readFile(filePath);
}
