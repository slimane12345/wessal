import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeCreatorScore } from "@/lib/creator-score";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const profile = await prisma.creatorProfile.findFirst({
      where: {
        user: { emailVerified: true },
        OR: [{ id }, { handle: id }, { userId: id }],
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            city: true,
            isVerified: true,
            avatarUrl: true,
            reviewsReceived: {
              include: {
                brand: { select: { name: true, companyName: true } },
              },
              orderBy: { createdAt: "desc" },
            },
          },
        },
        packages: {
          orderBy: { price: "asc" },
        },
      },
    });

    if (!profile) {
      return NextResponse.json({ error: "Creator not found" }, { status: 404 });
    }

    const creatorOrders = await prisma.order.findMany({
      where: { creatorId: profile.userId },
      select: { status: true, revisionsUsed: true },
    });

    const orderStats = {
      totalOrders: creatorOrders.length,
      completedOrders: creatorOrders.filter((o) => o.status === "COMPLETED").length,
      disputedOrders: creatorOrders.filter((o) => o.status === "DISPUTED").length,
      cancelledOrders: creatorOrders.filter((o) => o.status === "CANCELLED").length,
      totalRevisionsUsed: creatorOrders.reduce((s, o) => s + (o.revisionsUsed || 0), 0),
    };

    const creatorScore = computeCreatorScore({
      isVerified: profile.user.isVerified,
      rating: profile.rating,
      reviewsCount: profile.reviewsCount,
      completedOrders: profile.completedOrders,
      engagementRate: profile.engagementRate,
      portfolioJson: profile.portfolioJson,
      packagesCount: profile.packages.length,
      orderStats,
    });

    return NextResponse.json({ creator: { ...profile, creatorScore } });
  } catch (err) {
    console.error("GET creator detail error:", err);
    return NextResponse.json({ error: "Failed to load creator" }, { status: 500 });
  }
}
