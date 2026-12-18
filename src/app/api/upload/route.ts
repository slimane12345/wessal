import { NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { savePublicFile } from "@/lib/storage";

const MP4_BOX_TYPES = new Set([
  "ftyp",
  "moov",
  "mdat",
  "wide",
  "free",
  "skip",
  "pnot",
  "uuid",
  "meta",
]);

function verifyMagicBytes(buffer: Buffer, mimeType: string): boolean {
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
    case "video/webm":
    case "video/x-matroska":
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    case "video/avi":
    case "video/x-msvideo":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "AVI "
      );
    case "video/ogg":
      return buffer.subarray(0, 4).toString("ascii") === "OggS";
    case "video/mpeg":
      return (
        buffer[0] === 0x00 &&
        buffer[1] === 0x00 &&
        buffer[2] === 0x01 &&
        (buffer[3] === 0xba || buffer[3] === 0xb3)
      );
    case "video/mp4":
    case "video/quicktime":
    case "video/x-m4v":
    case "video/3gpp": {
      const box = buffer.subarray(4, 8).toString("ascii");
      if (MP4_BOX_TYPES.has(box)) return true;
      // Some camera/phone MP4/MOV files place ftyp/moov slightly after leading null bytes
      return buffer.subarray(0, 64).includes(Buffer.from("ftyp"));
    }
    default:
      return false;
  }
}

const EXT_TO_MIME: Record<string, string> = {
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".webm": "video/webm",
  ".3gp": "video/3gpp",
  ".mkv": "video/x-matroska",
  ".avi": "video/x-msvideo",
  ".mpeg": "video/mpeg",
  ".mpg": "video/mpeg",
  ".ogv": "video/ogg",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

type UploadCategory = "receipts" | "deliverables" | "avatars";

const CATEGORY_CONFIG: Record<
  UploadCategory,
  { maxSizeBytes: number; allowedMimes: Record<string, string> }
> = {
  receipts: {
    maxSizeBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimes: {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
      "application/pdf": ".pdf",
    },
  },
  deliverables: {
    maxSizeBytes: 250 * 1024 * 1024, // 250 MB
    allowedMimes: {
      "video/mp4": ".mp4",
      "video/quicktime": ".mov",
      "video/x-m4v": ".mp4",
      "video/3gpp": ".mp4",
      "video/webm": ".webm",
      "video/x-matroska": ".mkv",
      "video/avi": ".avi",
      "video/x-msvideo": ".avi",
      "video/mpeg": ".mpeg",
      "video/ogg": ".ogv",
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
      "application/pdf": ".pdf",
    },
  },
  avatars: {
    maxSizeBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimes: {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    },
  },
};

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`upload:${user.id}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many uploads. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const rawCategory = String(formData.get("category") || "receipts");

    if (!(rawCategory in CATEGORY_CONFIG)) {
      return NextResponse.json({ error: "Invalid upload category" }, { status: 400 });
    }
    const category = rawCategory as UploadCategory;
    const config = CATEGORY_CONFIG[category];

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "File is empty" }, { status: 400 });
    }

    if (file.size > config.maxSizeBytes) {
      const maxMb = Math.round(config.maxSizeBytes / (1024 * 1024));
      return NextResponse.json(
        { error: `File too large (max ${maxMb} MB)` },
        { status: 400 }
      );
    }

    let effectiveMime = file.type;
    if (!effectiveMime || effectiveMime === "application/octet-stream") {
      const dotIdx = file.name.lastIndexOf(".");
      const rawExt = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : "";
      if (EXT_TO_MIME[rawExt]) {
        effectiveMime = EXT_TO_MIME[rawExt];
      }
    }

    const ext = config.allowedMimes[effectiveMime];
    if (!ext) {
      return NextResponse.json(
        { error: `Unsupported file type: ${effectiveMime || "unknown"}` },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!verifyMagicBytes(buffer, effectiveMime)) {
      return NextResponse.json(
        { error: "File content does not match declared file type" },
        { status: 400 }
      );
    }

    const fileName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    const url = await savePublicFile(category, fileName, buffer, effectiveMime);

    return NextResponse.json(
      {
        url,
        originalName: file.name,
        size: file.size,
        mimeType: effectiveMime,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("File upload error:", err);
    const msg = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
