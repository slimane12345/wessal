import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/auth";

const SAFE_KEY_REGEX = /^[0-9a-zA-Z_-]+\.(jpg|png|webp|pdf)$/;

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { key } = await context.params;
    if (!SAFE_KEY_REGEX.test(key)) {
      return NextResponse.json({ error: "Invalid file key" }, { status: 400 });
    }

    const isAdmin = user.role === "ADMIN";
    const isOwner =
      user.creatorProfile?.cinDocPath === key ||
      user.creatorProfile?.analyticsDocPath === key ||
      user.brandDocPath === key;

    if (!isAdmin && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const filePath = path.join(process.cwd(), "private_uploads", "kyc", key);
    const data = await readFile(filePath);
    const ext = path.extname(key).toLowerCase();
    const contentType = EXT_TO_MIME[ext] || "application/octet-stream";

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
