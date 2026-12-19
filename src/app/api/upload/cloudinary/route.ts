import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getCloudinaryCreds,
  isCloudinaryEnabled,
  signCloudinaryParams,
} from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

const ALLOWED_CATEGORIES = new Set(["deliverables", "receipts", "avatars"]);

export async function GET() {
  const { cloudName } = getCloudinaryCreds();
  return NextResponse.json(
    {
      enabled: isCloudinaryEnabled(),
      cloudName: isCloudinaryEnabled() ? cloudName : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  try {
    if (!isCloudinaryEnabled()) {
      return NextResponse.json({ error: "CLOUDINARY_NOT_CONFIGURED" }, { status: 503 });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`cloudinary-sign:${user.id}`, 40, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many uploads. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawCategory = typeof body?.category === "string" ? body.category : "deliverables";
    const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : "deliverables";

    const { cloudName, apiKey, apiSecret } = getCloudinaryCreds();
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `wessal/${category}`;

    const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);

    return NextResponse.json({
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    });
  } catch (err) {
    console.error("Cloudinary sign error:", err);
    return NextResponse.json({ error: "Failed to prepare upload" }, { status: 500 });
  }
}
