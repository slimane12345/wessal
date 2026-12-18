import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const campaign = await prisma.campaign.findUnique({ where: { id } });
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }
    if (campaign.brandId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const status = body.status === "CLOSED" ? "CLOSED" : "OPEN";

    const updated = await prisma.campaign.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json({ campaign: updated });
  } catch (err) {
    console.error("PATCH campaign error:", err);
    return NextResponse.json({ error: "Failed to update campaign" }, { status: 500 });
  }
}
