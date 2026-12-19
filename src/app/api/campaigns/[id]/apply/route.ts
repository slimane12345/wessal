import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCommissionRate } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CREATOR") {
      return NextResponse.json({ error: "Only creators can apply" }, { status: 403 });
    }

    const { id: campaignId } = await context.params;
    const { pitch, proposedPrice } = await req.json();

    if (!pitch || !proposedPrice || Number(proposedPrice) <= 0) {
      return NextResponse.json({ error: "Pitch and proposed price are required" }, { status: 400 });
    }

    const existing = await prisma.campaignApplication.findUnique({
      where: { campaignId_creatorId: { campaignId, creatorId: user.id } },
    });
    if (existing) {
      return NextResponse.json({ error: "Already applied to this campaign" }, { status: 409 });
    }

    const app = await prisma.campaignApplication.create({
      data: {
        campaignId,
        creatorId: user.id,
        pitch,
        proposedPrice: Number(proposedPrice),
      },
      include: { campaign: { select: { title: true, brandId: true } } },
    });

    await createNotification({
      userId: app.campaign.brandId,
      type: "CAMPAIGN",
      titleAr: "عرض جديد على حملتك!",
      titleFr: "Nouvelle candidature sur votre campagne !",
      bodyAr: `تقدّم ${user.name} لحملة "${app.campaign.title}" بسعر مقترح ${Number(proposedPrice)} درهم.`,
      bodyFr: `${user.name} a postulé à "${app.campaign.title}" pour ${Number(proposedPrice)} DH.`,
      link: "/dashboard",
    });

    return NextResponse.json({ application: app });
  } catch (err) {
    console.error("Apply campaign error:", err);
    return NextResponse.json({ error: "Application failed" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "BRAND" && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id: campaignId } = await context.params;
    const { applicationId, action } = await req.json();

    const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign || (campaign.brandId !== user.id && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    const application = await prisma.campaignApplication.findUnique({
      where: { id: applicationId },
    });
    if (!application || application.campaignId !== campaignId) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    if (application.status !== "PENDING") {
      return NextResponse.json({ error: "Application already processed" }, { status: 409 });
    }

    if (action === "REJECT") {
      await prisma.campaignApplication.updateMany({
        where: { id: applicationId, status: "PENDING" },
        data: { status: "REJECTED" },
      });
      return NextResponse.json({ ok: true });
    }

    // ACCEPT -> Atomically mark ACCEPTED, Lock Escrow from Brand Wallet and Create Order
    const amount = application.proposedPrice;
    const creatorProfile = await prisma.creatorProfile.findUnique({
      where: { userId: application.creatorId },
      select: { isFoundingCreator: true, completedOrders: true },
    });
    const standardRate = await getCommissionRate();
    const isFoundingZeroCommission =
      Boolean(creatorProfile?.isFoundingCreator) && (creatorProfile?.completedOrders ?? 0) < 3;
    const commissionRate = isFoundingZeroCommission ? 0 : standardRate;
    const commissionAmount = Math.round(amount * commissionRate * 100) / 100;
    const creatorPayout = Math.round((amount - commissionAmount) * 100) / 100;

    let order;
    try {
      order = await prisma.$transaction(async (tx) => {
        const accepted = await tx.campaignApplication.updateMany({
          where: { id: applicationId, campaignId, status: "PENDING" },
          data: { status: "ACCEPTED" },
        });
        if (accepted.count !== 1) {
          throw new Error("ALREADY_PROCESSED");
        }

        const debited = await tx.user.updateMany({
          where: { id: campaign.brandId, walletBalance: { gte: amount } },
          data: {
            walletBalance: { decrement: amount },
            escrowBalance: { increment: amount },
          },
        });
        if (debited.count !== 1) {
          throw new Error("INSUFFICIENT_BALANCE");
        }

        const createdOrder = await tx.order.create({
          data: {
            brandId: campaign.brandId,
            creatorId: application.creatorId,
            title: campaign.title,
            brief: `${campaign.description}\n\n[Creator Pitch]: ${application.pitch}`,
            amount,
            commissionRate,
            commissionAmount,
            creatorPayout,
            status: "IN_PROGRESS",
          },
        });

        await tx.walletTransaction.create({
          data: {
            userId: campaign.brandId,
            type: "ESCROW_LOCK",
            amount,
            status: "APPROVED",
            method: "WALLET",
            reference: `ORDER-${createdOrder.id.slice(-6)}`,
            receiptNote: `Escrow locked for campaign: ${campaign.title}`,
          },
        });

        return createdOrder;
      });
    } catch (txErr) {
      if (txErr instanceof Error && txErr.message === "INSUFFICIENT_BALANCE") {
        return NextResponse.json(
          { error: "INSUFFICIENT_BALANCE", message: "Insufficient wallet balance" },
          { status: 400 }
        );
      }
      if (txErr instanceof Error && txErr.message === "ALREADY_PROCESSED") {
        return NextResponse.json({ error: "Application already processed" }, { status: 409 });
      }
      throw txErr;
    }

    await createNotification({
      userId: application.creatorId,
      type: "ORDER",
      titleAr: "تم قبول عرضك في الحملة!",
      titleFr: "Votre candidature a été acceptée !",
      bodyAr: `قبلت العلامة التجارية عرضك في "${campaign.title}" وتم حجز ${amount} درهم في الضمان.`,
      bodyFr: `La marque a accepté votre offre sur "${campaign.title}" (${amount} DH en Escrow).`,
      link: "/dashboard",
    });

    return NextResponse.json({ order });
  } catch (err) {
    console.error("PATCH campaign app error:", err);
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}
