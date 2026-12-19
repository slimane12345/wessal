import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand/Agency account required" }, { status: 403 });
    }

    const brands = await prisma.clientBrand.findMany({
      where: { ownerId: user.id },
      include: {
        orders: {
          select: { id: true, status: true, amount: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = brands.map(({ orders, ...b }) => ({
      ...b,
      ordersCount: orders.length,
      activeOrdersCount: orders.filter((o) =>
        ["PENDING", "IN_PROGRESS", "DELIVERED", "DISPUTED"].includes(o.status)
      ).length,
      totalSpent: orders
        .filter((o) => o.status !== "CANCELLED")
        .reduce((sum, o) => sum + o.amount, 0),
    }));

    return NextResponse.json({ brands: formatted });
  } catch (err) {
    console.error("GET agency brands error:", err);
    return NextResponse.json({ error: "Failed to load client brands" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand/Agency account required" }, { status: 403 });
    }

    const existingCount = await prisma.clientBrand.count({ where: { ownerId: user.id } });
    if (existingCount >= 25) {
      return NextResponse.json(
        { error: "تم بلوغ الحد الأقصى للعلامات التجارية (25 علامة تجارية)." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const niche = typeof body?.niche === "string" && body.niche.trim() ? body.niche.trim() : "E-commerce";
    const city = typeof body?.city === "string" && body.city.trim() ? body.city.trim().slice(0, 60) : null;
    const rawWebsite = typeof body?.website === "string" ? body.website.trim() : "";
    const website = rawWebsite && isSafeUrl(rawWebsite) ? rawWebsite.slice(0, 200) : null;
    const notes = typeof body?.notes === "string" && body.notes.trim() ? body.notes.trim().slice(0, 400) : null;

    if (name.length < 2) {
      return NextResponse.json({ error: "اسم العلامة التجارية مطلوب." }, { status: 400 });
    }

    const created = await prisma.clientBrand.create({
      data: {
        ownerId: user.id,
        name: name.slice(0, 100),
        niche,
        city,
        website,
        notes,
      },
    });

    return NextResponse.json({ brand: created }, { status: 201 });
  } catch (err) {
    console.error("POST agency brand error:", err);
    return NextResponse.json({ error: "Failed to create client brand" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand/Agency account required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing brand id" }, { status: 400 });
    }

    const deleted = await prisma.clientBrand.deleteMany({
      where: { id, ownerId: user.id },
    });
    if (deleted.count !== 1) {
      return NextResponse.json({ error: "Client brand not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE agency brand error:", err);
    return NextResponse.json({ error: "Failed to delete client brand" }, { status: 500 });
  }
}
