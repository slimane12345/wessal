import { NextResponse } from "next/server";
import { issueSignedToken } from "@vercel/blob";
import {
  handleUpload,
  handleUploadPresigned,
  type HandleUploadBody,
  type HandleUploadPresignedBody,
} from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth";
import { getBlobToken, isBlobEnabled } from "@/lib/storage";

const ALLOWED_CONTENT_TYPES = [
  "video/*",
  "image/*",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
  "video/3gpp",
  "video/x-matroska",
  "video/avi",
  "video/x-msvideo",
  "video/mpeg",
  "video/ogg",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const MAX_UPLOAD_BYTES = 250 * 1024 * 1024; // 250 MB

function isValidUploadPathname(pathname: string): boolean {
  return (
    (pathname.startsWith("uploads/deliverables/") ||
      pathname.startsWith("uploads/receipts/") ||
      pathname.startsWith("uploads/avatars/")) &&
    !pathname.includes("..")
  );
}

export async function GET() {
  const blobEnabled = isBlobEnabled();
  const mode = process.env.BLOB_WEBHOOK_PUBLIC_KEY ? "presigned" : "token";
  return NextResponse.json({ blobEnabled, mode });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!isBlobEnabled()) {
    return NextResponse.json({ error: "BLOB_NOT_CONFIGURED" }, { status: 503 });
  }

  const rawBody = await request.json();

  try {
    // OIDC / Presigned mode (Vercel Blob v2 with BLOB_STORE_ID + BLOB_WEBHOOK_PUBLIC_KEY)
    if (
      rawBody?.type === "blob.generate-presigned-url" ||
      (rawBody?.type === "blob.upload-completed" && process.env.BLOB_WEBHOOK_PUBLIC_KEY)
    ) {
      const jsonResponse = await handleUploadPresigned({
        body: rawBody as HandleUploadPresignedBody,
        request,
        getSignedToken: async (pathname) => {
          const user = await getCurrentUser();
          if (!user) throw new Error("Unauthorized");
          if (!isValidUploadPathname(pathname)) {
            throw new Error("Invalid upload path");
          }

          const token = await issueSignedToken({
            pathname,
            operations: ["put"],
            allowedContentTypes: ALLOWED_CONTENT_TYPES,
            maximumSizeInBytes: MAX_UPLOAD_BYTES,
          });

          return {
            token,
            urlOptions: {
              addRandomSuffix: true,
            },
          };
        },
      });

      return NextResponse.json(jsonResponse);
    }

    // Legacy BLOB_READ_WRITE_TOKEN mode
    const token = getBlobToken();
    const jsonResponse = await handleUpload({
      body: rawBody as HandleUploadBody,
      request,
      ...(token ? { token } : {}),
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Unauthorized");
        if (!isValidUploadPathname(pathname)) {
          throw new Error("Invalid upload path");
        }
        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    console.error("Blob upload handler error:", error);
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
