import { NextResponse } from "next/server";
import { issueSignedToken, presignUrl } from "@vercel/blob";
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

    // Redirect directly to a short-lived signed Blob CDN URL so large videos support
    // native HTTP Range / 206 Partial Content seeking and bypass the 4.5MB function response limit.
    if (process.env.BLOB_STORE_ID) {
      try {
        const validUntil = Date.now() + 15 * 60 * 1000; // 15 minutes
        const signed = await issueSignedToken({
          pathname,
          operations: ["get"],
          validUntil,
        });
        const { presignedUrl } = await presignUrl(signed, {
          operation: "get",
          pathname,
          access: "private",
          validUntil,
        });
        return NextResponse.redirect(presignedUrl, 307);
      } catch (presignErr) {
        console.warn("Presign GET fallback to stream:", presignErr);
      }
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
