import { put, get } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

export function getBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return process.env.BLOB_READ_WRITE_TOKEN;
  }
  for (const [key, val] of Object.entries(process.env)) {
    if (
      key.endsWith("_READ_WRITE_TOKEN") &&
      typeof val === "string" &&
      val.startsWith("vercel_blob_rw_")
    ) {
      return val;
    }
  }
  return undefined;
}

export function isBlobEnabled(): boolean {
  return Boolean(getBlobToken());
}

export function isTrustedUploadUrl(url: string, localPrefix: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("..")) return false;
  if (trimmed.startsWith(localPrefix)) return true;
  if (trimmed.startsWith(`/api/blob${localPrefix}`)) return true;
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
  const token = getBlobToken();
  if (token) {
    const pathname = `uploads/${category}/${fileName}`;
    const blob = await put(pathname, buffer, {
      access: "private",
      contentType,
      addRandomSuffix: false,
      token,
    });
    return `/api/blob/${blob.pathname}`;
  }

  if (process.env.VERCEL === "1") {
    throw new Error(
      "التخزين السحابي (Vercel Blob) غير مفعّل بعد! افتح Vercel → Settings → Environment Variables وتأكد من وجود BLOB_READ_WRITE_TOKEN مفعّلاً على Production ثم اضغط Redeploy."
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
  const token = getBlobToken();
  if (token) {
    await put(`private/${folder}/${fileKey}`, buffer, {
      access: "private",
      contentType,
      addRandomSuffix: false,
      token,
    });
    return;
  }

  if (process.env.VERCEL === "1") {
    throw new Error(
      "التخزين السحابي (Vercel Blob) غير مفعّل بعد! افتح Vercel → Settings → Environment Variables وتأكد من وجود BLOB_READ_WRITE_TOKEN مفعّلاً على Production ثم اضغط Redeploy."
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
  const token = getBlobToken();
  if (token) {
    const pathname = `private/${folder}/${fileKey}`;
    const result = await get(pathname, { access: "private", token });
    if (!result || result.statusCode !== 200 || !result.stream) {
      throw new Error("Blob not found");
    }
    const res = new Response(result.stream);
    return Buffer.from(await res.arrayBuffer());
  }

  const filePath = path.join(process.cwd(), "private_uploads", folder, fileKey);
  return readFile(filePath);
}

export async function getUploadedBlobStream(pathname: string) {
  const token = getBlobToken();
  return get(pathname, { access: "private", token });
}
