import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth";
import { getBlobToken, isBlobEnabled } from "@/lib/storage";

export async function GET() {
  return NextResponse.json({ blobEnabled: isBlobEnabled() });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!isBlobEnabled()) {
    return NextResponse.json(
      { error: "BLOB_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const token = getBlobToken();
  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      ...(token ? { token } : {}),
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser();
        if (!user) {
          throw new Error("Unauthorized");
        }

        if (
          !pathname.startsWith("uploads/deliverables/") &&
          !pathname.startsWith("uploads/receipts/") &&
          !pathname.startsWith("uploads/avatars/")
        ) {
          throw new Error("Invalid upload path");
        }

        return {
          allowedContentTypes: [
            "video/mp4",
            "video/quicktime",
            "video/webm",
            "video/x-m4v",
            "video/3gpp",
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf",
          ],
          maximumSizeInBytes: 100 * 1024 * 1024, // 100 MB
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // Upload completed directly to Vercel Blob
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
