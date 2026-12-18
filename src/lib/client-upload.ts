import { upload, uploadPresigned } from "@vercel/blob/client";

export async function uploadPublicAsset(
  file: File,
  category: "receipts" | "deliverables" | "avatars"
): Promise<{ url: string | null; error?: string }> {
  // Try direct-to-Vercel-Blob upload first (supports up to 100 MB videos, bypasses Vercel 4.5 MB API limit)
  try {
    const check = await fetch("/api/upload/blob", { cache: "no-store" });
    if (check.ok) {
      const { blobEnabled, mode } = await check.json();
      if (blobEnabled) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "file.mp4";
        const pathname = `uploads/${category}/${Date.now()}-${safeName}`;
        const blob =
          mode === "presigned"
            ? await uploadPresigned(pathname, file, {
                access: "private",
                handleUploadUrl: "/api/upload/blob",
              })
            : await upload(pathname, file, {
                access: "private",
                handleUploadUrl: "/api/upload/blob",
              });
        return { url: `/api/blob/${blob.pathname}` };
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Direct cloud upload failed";
    if (file.size > 4 * 1024 * 1024) {
      return { url: null, error: msg };
    }
  }

  // Fallback to standard /api/upload (local dev or small files)
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      if (res.status === 413) {
        return {
          url: null,
          error:
            "حجم الملف أكبر من حد الخادم (4.5MB). يرجى عمل Redeploy في Vercel لتفعيل Vercel Blob.",
        };
      }
      const d = await res.json().catch(() => ({}));
      return { url: null, error: d.error || `Upload failed (${res.status})` };
    }
    const data = await res.json();
    return { url: data.url || null };
  } catch {
    return { url: null, error: "Network error during upload" };
  }
}
