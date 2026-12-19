import crypto from "crypto";

export function getCloudinaryCreds() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim().replace(/^["']|["']$/g, "") || "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim().replace(/^["']|["']$/g, "") || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim().replace(/^["']|["']$/g, "") || "";
  return { cloudName, apiKey, apiSecret };
}

export function isCloudinaryEnabled(): boolean {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCreds();
  return Boolean(cloudName && apiKey && apiSecret);
}

export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("hex");
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  folder: string,
  publicId: string,
  mimeType: string
): Promise<string> {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCreds();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const resourceType = mimeType.startsWith("video/")
    ? "video"
    : mimeType.startsWith("image/")
    ? "image"
    : "raw";

  const paramsToSign: Record<string, string | number> = {
    folder,
    overwrite: "true",
    public_id: publicId,
    timestamp,
  };
  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  formData.append("file", blob, publicId);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("public_id", publicId);
  formData.append("overwrite", "true");
  formData.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw new Error(data?.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  return data.secure_url as string;
}

export async function fetchCloudinaryPrivateBuffer(
  folder: "kyc" | "support",
  fileKey: string
): Promise<Buffer> {
  const { cloudName } = getCloudinaryCreds();
  if (!cloudName) throw new Error("Cloudinary is not configured");

  // Try image, video, raw in order based on extension
  const lower = fileKey.toLowerCase();
  const candidates: Array<"image" | "video" | "raw"> =
    /\.(mp4|mov|webm|m4v|mkv|3gp)$/.test(lower)
      ? ["video", "raw", "image"]
      : /\.(jpg|jpeg|png|webp|gif)$/.test(lower)
      ? ["image", "raw", "video"]
      : ["raw", "image", "video"];

  const publicId = fileKey.replace(/\.[^.]+$/, "");

  for (const resourceType of candidates) {
    const urls = [
      `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/wessal_private/${folder}/${fileKey}`,
      `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/wessal_private/${folder}/${publicId}`,
    ];
    for (const url of urls) {
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        return Buffer.from(await res.arrayBuffer());
      }
    }
  }

  throw new Error("Private file not found in Cloudinary");
}
