import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CREATOR" || !user.creatorProfile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { titleAr, titleFr, descriptionAr, descriptionFr, platform, deliveryDays, revisions, price } =
      await req.json();

    if (!titleAr || !price || Number(price) <= 0) {
      return NextResponse.json({ error: "Invalid package details" }, { status: 400 });
    }

    const pkg = await prisma.servicePackage.create({
      data: {
        creatorId: user.creatorProfile.id,
        titleAr,
        titleFr: titleFr || titleAr,
        descriptionAr: descriptionAr || "",
        descriptionFr: descriptionFr || descriptionAr || "",
        platform: platform || "UGC_VIDEO",
        deliveryDays: Number(deliveryDays) || 3,
        revisions: Number(revisions) || 2,
        price: Number(price),
      },
    });

    // Update starting price if lower
    const minPkg = await prisma.servicePackage.findFirst({
      where: { creatorId: user.creatorProfile.id },
      orderBy: { price: "asc" },
    });
    if (minPkg) {
      await prisma.creatorProfile.update({
        where: { id: user.creatorProfile.id },
        data: { startingPrice: minPkg.price },
      });
    }

    return NextResponse.json({ package: pkg });
  } catch (err) {
    console.error("POST package error:", err);
    return NextResponse.json({ error: "Failed to create package" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CREATOR" || !user.creatorProfile) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Package ID required" }, { status: 400 });

    await prisma.servicePackage.deleteMany({
      where: { id, creatorId: user.creatorProfile.id },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE package error:", err);
    return NextResponse.json({ error: "Failed to delete package" }, { status: 500 });
  }
}
