import { upload, uploadPresigned } from "@vercel/blob/client";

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

const MAX_BYTES_BY_CATEGORY: Record<"receipts" | "deliverables" | "avatars", number> = {
  receipts: 10 * 1024 * 1024,
  deliverables: 250 * 1024 * 1024,
  avatars: 5 * 1024 * 1024,
};

function inferContentType(file: File): string {
  if (file.type && file.type !== "application/octet-stream") {
    return file.type;
  }
  const dotIdx = file.name.lastIndexOf(".");
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : "";
  return EXT_TO_MIME[ext] || "video/mp4";
}

function uploadDirectToCloudinary(
  file: File,
  sign: {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    folder: string;
    signature: string;
  },
  onProgress?: (percent: number) => void
): Promise<{ url: string | null; error?: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${sign.cloudName}/auto/upload`
    );

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress?.(Math.min(99, Math.max(1, Math.round((ev.loaded / ev.total) * 100))));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          onProgress?.(100);
          resolve({ url: data.secure_url });
          return;
        }
        resolve({
          url: null,
          error: data?.error?.message || `Cloudinary upload failed (${xhr.status})`,
        });
      } catch {
        resolve({ url: null, error: `Cloudinary upload failed (${xhr.status})` });
      }
    };

    xhr.onerror = () => {
      resolve({ url: null, error: "تعذر الاتصال بـ Cloudinary أثناء رفع الملف" });
    };

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", sign.apiKey);
    formData.append("timestamp", String(sign.timestamp));
    formData.append("folder", sign.folder);
    formData.append("signature", sign.signature);
    xhr.send(formData);
  });
}

function uploadViaXhr(
  file: File,
  category: "receipts" | "deliverables" | "avatars",
  onProgress?: (percent: number) => void
): Promise<{ url: string | null; error?: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress?.(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          onProgress?.(100);
          resolve({ url: data.url || null });
        } catch {
          resolve({ url: null, error: "Invalid server response" });
        }
        return;
      }

      if (xhr.status === 413) {
        resolve({
          url: null,
          error:
            "حجم الملف أكبر من حد الخادم (4.5MB). يرجى إضافة مفاتيح Cloudinary في Vercel ثم Redeploy.",
        });
        return;
      }

      try {
        const d = JSON.parse(xhr.responseText);
        resolve({ url: null, error: d.error || `Upload failed (${xhr.status})` });
      } catch {
        resolve({ url: null, error: `Upload failed (${xhr.status})` });
      }
    };

    xhr.onerror = () => {
      resolve({ url: null, error: "تعذر الاتصال بالخادم أثناء رفع الملف" });
    };

    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);
    xhr.send(formData);
  });
}

export async function uploadPublicAsset(
  file: File,
  category: "receipts" | "deliverables" | "avatars",
  onProgress?: (percent: number) => void
): Promise<{ url: string | null; error?: string }> {
  const maxBytes = MAX_BYTES_BY_CATEGORY[category];
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      url: null,
      error: `حجم الملف كبير جداً (الحد الأقصى ${maxMb}MB)`,
    };
  }

  onProgress?.(1);

  // 1. Primary: Direct Signed Upload to Cloudinary (25GB free, instant video CDN, bypasses Vercel limits)
  try {
    const signRes = await fetch("/api/upload/cloudinary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category }),
    });
    if (signRes.ok) {
      const sign = await signRes.json();
      if (sign?.cloudName && sign?.signature) {
        return await uploadDirectToCloudinary(file, sign, onProgress);
      }
    }
  } catch {
    // Fall through to Vercel Blob or local upload
  }

  // 2. Secondary: Direct-to-Vercel-Blob upload (if Cloudinary is not configured)
  let cloudEnabled = false;
  let cloudError: string | null = null;

  try {
    const check = await fetch("/api/upload/blob", { cache: "no-store" });
    if (check.ok) {
      const { blobEnabled, mode } = await check.json();
      cloudEnabled = Boolean(blobEnabled);
      if (blobEnabled) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "file.mp4";
        const pathname = `uploads/${category}/${Date.now()}-${safeName}`;
        const contentType = inferContentType(file);
        const useMultipart = file.size > 4 * 1024 * 1024;

        const uploadOptions = {
          access: "private" as const,
          handleUploadUrl: "/api/upload/blob",
          contentType,
          multipart: useMultipart,
          onUploadProgress: (ev: { percentage: number }) => {
            onProgress?.(Math.min(99, Math.max(1, Math.round(ev.percentage))));
          },
        };

        const blob =
          mode === "presigned"
            ? await uploadPresigned(pathname, file, uploadOptions)
            : await upload(pathname, file, uploadOptions);

        onProgress?.(100);
        return { url: `/api/blob/${blob.pathname}` };
      }
    }
  } catch (err) {
    cloudError = err instanceof Error ? err.message : "Direct cloud upload failed";
    if (file.size > 4 * 1024 * 1024) {
      return { url: null, error: `فشل الرفع السحابي للفيديو (${cloudError})` };
    }
  }

  // 3. Fallback: standard /api/upload (local dev or small files < 4MB)
  const fallbackResult = await uploadViaXhr(file, category, onProgress);
  if (!fallbackResult.url && cloudEnabled && cloudError) {
    return {
      url: null,
      error: `${fallbackResult.error || "فشل رفع الملف"} (${cloudError})`,
    };
  }
  return fallbackResult;
}
