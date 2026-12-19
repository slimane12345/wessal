import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getCommissionRate } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { autoApproveExpiredOrders } from "@/lib/auto-approve";
import { isTrustedUploadUrl } from "@/lib/storage";
import { getUsageRightsConfigFromDb } from "@/lib/usage-rights";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await autoApproveExpiredOrders();

    const where =
      user.role === "ADMIN"
        ? {}
        : user.role === "CREATOR"
        ? { creatorId: user.id }
        : { brandId: user.id };

    const orders = await prisma.order.findMany({
      where,
      include: {
        brand: { select: { id: true, name: true, companyName: true, city: true } },
        creator: {
          select: {
            id: true,
            name: true,
            city: true,
            creatorProfile: { select: { id: true, handle: true } },
          },
        },
        package: true,
        clientBrand: { select: { id: true, name: true, niche: true } },
        review: true,
        _count: {
          select: { messages: true },
        },
        messages: {
          where: {
            senderId: { not: user.id },
            isRead: false,
          },
          select: { id: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formattedOrders = orders.map(({ messages, _count, ...rest }) => ({
      ...rest,
      messagesCount: _count.messages,
      unreadMessagesCount: messages.length,
    }));

    return NextResponse.json({ orders: formattedOrders });
  } catch (err) {
    console.error("GET orders error:", err);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "BRAND") {
      return NextResponse.json({ error: "Only brands can book packages" }, { status: 403 });
    }

    const { packageId, brief, attachments, usageRights, clientBrandId } = await req.json();
    if (!packageId || !brief?.trim()) {
      return NextResponse.json({ error: "Package and brief are required" }, { status: 400 });
    }

    let validClientBrandId: string | null = null;
    if (typeof clientBrandId === "string" && clientBrandId.trim()) {
      const ownedBrand = await prisma.clientBrand.findFirst({
        where: { id: clientBrandId.trim(), ownerId: user.id },
        select: { id: true },
      });
      if (ownedBrand) validClientBrandId = ownedBrand.id;
    }

    const safeAttachments: string[] = Array.isArray(attachments)
      ? attachments
          .filter(
            (u): u is string =>
              typeof u === "string" && isTrustedUploadUrl(u, "/uploads/")
          )
          .slice(0, 5)
      : [];

    const pkg = await prisma.servicePackage.findUnique({
      where: { id: packageId },
      include: { creator: true },
    });
    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }

    const rightsConfig = await getUsageRightsConfigFromDb();
    let selectedRightsId = "ORGANIC_ONLY";
    let usageRightsFee = 0;

    if (rightsConfig.enabled) {
      const enabledOptions = rightsConfig.options.filter((o) => o.enabled);
      const matched =
        enabledOptions.find((o) => o.id === usageRights) || enabledOptions[0];
      if (matched) {
        selectedRightsId = matched.id;
        usageRightsFee = Math.round(pkg.price * matched.multiplier);
      }
    }

    const amount = pkg.price + usageRightsFee;
    const standardCommissionRate = await getCommissionRate();
    const isFoundingZeroCommission =
      Boolean(pkg.creator.isFoundingCreator) && pkg.creator.completedOrders < 3;
    const commissionRate = isFoundingZeroCommission ? 0 : standardCommissionRate;
    const commissionAmount = Math.round(amount * commissionRate * 100) / 100;
    const creatorPayout = Math.round((amount - commissionAmount) * 100) / 100;

    let order;
    try {
      order = await prisma.$transaction(async (tx) => {
        const debited = await tx.user.updateMany({
          where: { id: user.id, walletBalance: { gte: amount } },
          data: {
            walletBalance: { decrement: amount },
            escrowBalance: { increment: amount },
          },
        });
        if (debited.count !== 1) {
          throw new Error("INSUFFICIENT_BALANCE");
        }

        const created = await tx.order.create({
          data: {
            brandId: user.id,
            creatorId: pkg.creator.userId,
            packageId: pkg.id,
            clientBrandId: validClientBrandId,
            title: pkg.titleAr,
            brief: brief.trim(),
            briefAttachmentsJson: JSON.stringify(safeAttachments),
            usageRights: selectedRightsId,
            usageRightsFee,
            maxRevisions: pkg.revisions ?? 2,
            amount,
            commissionRate,
            commissionAmount,
            creatorPayout,
            status: "PENDING",
          },
        });

        await tx.walletTransaction.create({
          data: {
            userId: user.id,
            type: "ESCROW_LOCK",
            amount,
            status: "APPROVED",
            method: "WALLET",
            reference: `ORDER-${created.id.slice(-6)}`,
            receiptNote: `Escrow locked for package: ${pkg.titleFr}`,
          },
        });

        return created;
      });
    } catch (txErr) {
      if (txErr instanceof Error && txErr.message === "INSUFFICIENT_BALANCE") {
        return NextResponse.json(
          { error: "INSUFFICIENT_BALANCE", message: "Insufficient wallet balance" },
          { status: 400 }
        );
      }
      throw txErr;
    }

    await createNotification({
      userId: pkg.creator.userId,
      type: "ORDER",
      titleAr: "طلب خدمة جديد!",
      titleFr: "Nouvelle commande reçue !",
      bodyAr: `قام ${user.companyName || user.name} بحجز "${pkg.titleAr}" بمبلغ ${amount} درهم (محمي في الضمان).`,
      bodyFr: `${user.companyName || user.name} a réservé "${pkg.titleFr}" pour ${amount} DH (Escrow).`,
      link: "/dashboard",
    });

    return NextResponse.json({ order });
  } catch (err) {
    console.error("POST order error:", err);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
