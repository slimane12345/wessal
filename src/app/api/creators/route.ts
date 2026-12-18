import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const city = searchParams.get("city") || "";
    const niche = searchParams.get("niche") || "";
    const creatorType = searchParams.get("type") || "";
    const verifiedOnly = searchParams.get("verified") === "true";
    const featured = searchParams.get("featured") === "true";

    const profiles = await prisma.creatorProfile.findMany({
      where: {
        ...(niche ? { niche } : {}),
        ...(creatorType ? { creatorType } : {}),
        ...(featured ? { featured: true } : {}),
        user: {
          ...(city ? { city } : {}),
          ...(verifiedOnly ? { isVerified: true } : {}),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            city: true,
            isVerified: true,
            avatarUrl: true,
          },
        },
        packages: {
          orderBy: { price: "asc" },
        },
      },
      orderBy: [{ featured: "desc" }, { rating: "desc" }, { completedOrders: "desc" }],
    });

    const filtered = q
      ? profiles.filter((p) => {
          const hay = `${p.user.name} ${p.handle} ${p.niche} ${p.user.city || ""} ${p.bioAr} ${p.bioFr}`.toLowerCase();
          return hay.includes(q.toLowerCase());
        })
      : profiles;

    return NextResponse.json({ creators: filtered });
  } catch (err) {
    console.error("GET creators error:", err);
    return NextResponse.json({ error: "Failed to load creators" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CREATOR" || !user.creatorProfile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { bioAr, bioFr, niche, creatorType, followersCount, instagramUrl, tiktokUrl, city, bankName, rib } = body;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(city ? { city } : {}),
        ...(bankName !== undefined ? { bankName } : {}),
        ...(rib !== undefined ? { rib } : {}),
      },
    });

    const updated = await prisma.creatorProfile.update({
      where: { id: user.creatorProfile.id },
      data: {
        ...(bioAr !== undefined ? { bioAr } : {}),
        ...(bioFr !== undefined ? { bioFr } : {}),
        ...(niche ? { niche } : {}),
        ...(creatorType ? { creatorType } : {}),
        ...(followersCount !== undefined ? { followersCount: Number(followersCount) || 0 } : {}),
        ...(instagramUrl !== undefined ? { instagramUrl } : {}),
        ...(tiktokUrl !== undefined ? { tiktokUrl } : {}),
      },
    });

    return NextResponse.json({ profile: updated });
  } catch (err) {
    console.error("PUT creator error:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
