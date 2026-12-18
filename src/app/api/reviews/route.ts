import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "BRAND") {
      return NextResponse.json({ error: "Only brands can leave reviews" }, { status: 403 });
    }

    const { orderId, rating, comment } = await req.json();
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.brandId !== user.id || order.status !== "COMPLETED") {
      return NextResponse.json({ error: "Order not eligible for review" }, { status: 400 });
    }

    const review = await prisma.review.create({
      data: {
        orderId,
        brandId: user.id,
        creatorId: order.creatorId,
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        comment: comment?.trim() || "",
      },
    });

    // Recompute creator average rating
    const allReviews = await prisma.review.findMany({
      where: { creatorId: order.creatorId },
    });
    const avg =
      allReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, allReviews.length);

    await prisma.creatorProfile.updateMany({
      where: { userId: order.creatorId },
      data: {
        rating: Math.round(avg * 10) / 10,
        reviewsCount: allReviews.length,
      },
    });

    return NextResponse.json({ review });
  } catch (err) {
    console.error("POST review error:", err);
    return NextResponse.json({ error: "Review failed" }, { status: 500 });
  }
}
