import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const profile = await prisma.creatorProfile.findFirst({
      where: {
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

    return NextResponse.json({ creator: profile });
  } catch (err) {
    console.error("GET creator detail error:", err);
    return NextResponse.json({ error: "Failed to load creator" }, { status: 500 });
  }
}
