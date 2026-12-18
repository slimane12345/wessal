import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_KYC_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIMES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

function verifyKycMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  switch (mimeType) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "application/pdf":
      return buffer.subarray(0, 4).toString("ascii") === "%PDF";
    default:
      return false;
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "CREATOR" && user.role !== "BRAND")) {
      return NextResponse.json({ error: "Only creators and brands can upload KYC documents" }, { status: 403 });
    }

    const rl = checkRateLimit(`kyc-upload:${user.id}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many uploads. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_KYC_BYTES) {
      return NextResponse.json({ error: "File must be between 1B and 10MB" }, { status: 400 });
    }

    const ext = ALLOWED_MIMES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WEBP, and PDF are allowed" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!verifyKycMagicBytes(buffer, file.type)) {
      return NextResponse.json(
        { error: "File content does not match declared file type" },
        { status: 400 }
      );
    }

    const fileKey = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    const privateDir = path.join(process.cwd(), "private_uploads", "kyc");
    await mkdir(privateDir, { recursive: true });
    await writeFile(path.join(privateDir, fileKey), buffer);

    return NextResponse.json({ fileKey }, { status: 201 });
  } catch (err) {
    console.error("KYC upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
