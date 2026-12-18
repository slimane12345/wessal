import { NextResponse } from "next/server";
import { getUploadedBlobStream, isBlobEnabled } from "@/lib/storage";

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    if (!isBlobEnabled()) {
      return NextResponse.json({ error: "Blob storage not enabled" }, { status: 404 });
    }

    const { path: segments } = await context.params;
    const pathname = segments.join("/");

    // Only allow serving public-category uploads (never private/kyc or private/support!)
    if (
      !pathname.startsWith("uploads/") ||
      pathname.includes("..")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const result = await getUploadedBlobStream(pathname);
    if (!result || result.statusCode !== 200 || !result.stream) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.blob.contentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET blob proxy error:", err);
    return NextResponse.json({ error: "Failed to load file" }, { status: 500 });
  }
}
