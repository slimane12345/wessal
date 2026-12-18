import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";
    const user = await getCurrentUser();

    const showPrivateApplications = mine && !!user;

    const campaigns = await prisma.campaign.findMany({
      where: showPrivateApplications ? { brandId: user.id } : { status: "OPEN" },
      include: {
        brand: {
          select: { id: true, name: true, companyName: true, city: true, isVerified: true },
        },
        applications: showPrivateApplications
          ? {
              include: {
                creator: {
                  select: {
                    id: true,
                    name: true,
                    city: true,
                    isVerified: true,
                    creatorProfile: {
                      select: { id: true, handle: true, followersCount: true, rating: true },
                    },
                  },
                },
              },
              orderBy: { createdAt: "desc" },
            }
          : {
              select: { id: true, creatorId: true },
            },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ campaigns });
  } catch (err) {
    console.error("GET campaigns error:", err);
    return NextResponse.json({ error: "Failed to load campaigns" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "BRAND" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Only brands can post campaigns" }, { status: 403 });
    }

    const { title, description, niche, city, budget, contentType } = await req.json();
    if (!title || !description || !budget || Number(budget) <= 0) {
      return NextResponse.json({ error: "Invalid campaign data" }, { status: 400 });
    }

    const campaign = await prisma.campaign.create({
      data: {
        brandId: user.id,
        title,
        description,
        niche: niche || "E-commerce",
        city: city || "المغرب كامل",
        budget: Number(budget),
        contentType: contentType || "UGC_VIDEO",
      },
    });

    return NextResponse.json({ campaign });
  } catch (err) {
    console.error("POST campaign error:", err);
    return NextResponse.json({ error: "Failed to create campaign" }, { status: 500 });
  }
}
