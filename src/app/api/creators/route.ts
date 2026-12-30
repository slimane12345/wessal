import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCreatorScore } from "@/lib/creator-score";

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
          emailVerified: true,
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
      orderBy: [
        { isFoundingCreator: "desc" },
        { featured: "desc" },
        { rating: "desc" },
        { completedOrders: "desc" },
      ],
    });

    const filtered = q
      ? profiles.filter((p) => {
          const hay = `${p.user.name} ${p.handle} ${p.niche} ${p.user.city || ""} ${p.bioAr} ${p.bioFr}`.toLowerCase();
          return hay.includes(q.toLowerCase());
        })
      : profiles;

    // Fetch real order performance stats for listed creators in 1 batch query
    const userIds = filtered.map((p) => p.userId);
    const orders =
      userIds.length > 0
        ? await prisma.order.findMany({
            where: { creatorId: { in: userIds } },
            select: { creatorId: true, status: true, revisionsUsed: true },
          })
        : [];

    const statsByCreator = new Map<
      string,
      {
        totalOrders: number;
        completedOrders: number;
        disputedOrders: number;
        cancelledOrders: number;
        totalRevisionsUsed: number;
      }
    >();

    for (const o of orders) {
      const cur = statsByCreator.get(o.creatorId) || {
        totalOrders: 0,
        completedOrders: 0,
        disputedOrders: 0,
        cancelledOrders: 0,
        totalRevisionsUsed: 0,
      };
      cur.totalOrders += 1;
      if (o.status === "COMPLETED") cur.completedOrders += 1;
      if (o.status === "DISPUTED") cur.disputedOrders += 1;
      if (o.status === "CANCELLED") cur.cancelledOrders += 1;
      cur.totalRevisionsUsed += o.revisionsUsed || 0;
      statsByCreator.set(o.creatorId, cur);
    }

    const enriched = filtered.map((p) => ({
      ...p,
      creatorScore: computeCreatorScore({
        isVerified: p.user.isVerified,
        rating: p.rating,
        reviewsCount: p.reviewsCount,
        completedOrders: p.completedOrders,
        engagementRate: p.engagementRate,
        portfolioJson: p.portfolioJson,
        packagesCount: p.packages.length,
        orderStats: statsByCreator.get(p.userId),
      }),
    }));

    return NextResponse.json({ creators: enriched });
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
