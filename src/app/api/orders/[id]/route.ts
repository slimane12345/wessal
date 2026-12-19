import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { isSafeUrl } from "@/lib/rate-limit";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const { action, deliverableUrl, deliverableNotes, disputeReason, revisionNote, clientBrandId } =
      await req.json();

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    // Brand/Agency assigns or changes Client Brand on an order
    if (action === "ASSIGN_CLIENT_BRAND") {
      if (order.brandId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      let nextClientBrandId: string | null = null;
      if (typeof clientBrandId === "string" && clientBrandId.trim()) {
        const owned = await prisma.clientBrand.findFirst({
          where: { id: clientBrandId.trim(), ownerId: user.id },
          select: { id: true },
        });
        if (!owned) {
          return NextResponse.json({ error: "Client brand not found" }, { status: 404 });
        }
        nextClientBrandId = owned.id;
      }
      const updated = await prisma.order.update({
        where: { id },
        data: { clientBrandId: nextClientBrandId },
      });
      return NextResponse.json({ order: updated });
    }

    // Creator accepts PENDING order
    if (action === "ACCEPT") {
      if (order.creatorId !== user.id || order.status !== "PENDING") {
        return NextResponse.json({ error: "Cannot accept this order" }, { status: 403 });
      }
      const updated = await prisma.order.update({
        where: { id },
        data: { status: "IN_PROGRESS" },
      });
      await createNotification({
        userId: order.brandId,
        type: "ORDER",
        titleAr: "تم قبول طلبك!",
        titleFr: "Commande acceptée !",
        bodyAr: `بدأ المؤثر العمل على طلبك "${order.title}".`,
        bodyFr: `Le créateur a démarré votre commande "${order.title}".`,
        link: "/dashboard",
      });
      return NextResponse.json({ order: updated });
    }

    // Creator delivers work
    if (action === "DELIVER") {
      if (order.creatorId !== user.id || !["PENDING", "IN_PROGRESS"].includes(order.status)) {
        return NextResponse.json({ error: "Cannot deliver this order" }, { status: 403 });
      }
      if (!deliverableUrl?.trim() || !isSafeUrl(deliverableUrl, true)) {
        return NextResponse.json(
          { error: "Valid deliverable URL (https:// or uploaded file) required" },
          { status: 400 }
        );
      }
      let nextHistoryJson = order.revisionHistoryJson || "[]";
      try {
        const parsed = JSON.parse(nextHistoryJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const last = parsed[parsed.length - 1];
          if (last && !last.resolvedAt) {
            last.resolvedAt = new Date().toISOString();
            nextHistoryJson = JSON.stringify(parsed);
          }
        }
      } catch {
        // ignore invalid JSON
      }

      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: "DELIVERED",
          deliverableUrl: deliverableUrl.trim(),
          deliverableNotes: deliverableNotes?.trim() || "",
          deliveredAt: new Date(),
          revisionHistoryJson: nextHistoryJson,
        },
      });
      await createNotification({
        userId: order.brandId,
        type: "ORDER",
        titleAr:
          order.revisionsUsed > 0
            ? `تم تسليم التعديل #${order.revisionsUsed} للمراجعة (مهلة 72 ساعة)`
            : "تم تسليم العمل للمراجعة (مهلة 72 ساعة)",
        titleFr:
          order.revisionsUsed > 0
            ? `Révision #${order.revisionsUsed} livrée pour validation (72h)`
            : "Contenu livré pour validation (délai 72h)",
        bodyAr: `سلّم المؤثر العمل الخاص بالطلب "${order.title}". لديك 72 ساعة للمعاينة والمصادقة قبل الإطلاق التلقائي للأرباح.`,
        bodyFr: `Le créateur a livré "${order.title}". Vous disposez de 72h pour valider avant libération automatique.`,
        link: "/dashboard",
      });
      return NextResponse.json({ order: updated });
    }

    // Brand requests a structured video revision (within package revision allowance)
    if (action === "REQUEST_REVISION") {
      if (order.brandId !== user.id || order.status !== "DELIVERED") {
        return NextResponse.json(
          { error: "لا يمكن طلب تعديل إلا بعد تسليم العمل." },
          { status: 403 }
        );
      }
      if (order.revisionsUsed >= order.maxRevisions) {
        return NextResponse.json(
          {
            error: `استنفدت جميع التعديلات المجانية المتاحة (${order.maxRevisions}). يمكنك التواصل في المحادثة أو فتح نزاع.`,
          },
          { status: 400 }
        );
      }
      const note = typeof revisionNote === "string" ? revisionNote.trim() : "";
      if (note.length < 5) {
        return NextResponse.json(
          { error: "يرجى توضيح التعديلات المطلوبة بدقة (5 أحرف على الأقل)." },
          { status: 400 }
        );
      }

      const nextRound = order.revisionsUsed + 1;
      let history: Array<{ round: number; note: string; requestedAt: string; resolvedAt?: string }> = [];
      try {
        const parsed = JSON.parse(order.revisionHistoryJson || "[]");
        if (Array.isArray(parsed)) history = parsed;
      } catch {
        history = [];
      }
      history.push({
        round: nextRound,
        note: note.slice(0, 1000),
        requestedAt: new Date().toISOString(),
      });

      const transitioned = await prisma.order.updateMany({
        where: {
          id,
          brandId: user.id,
          status: "DELIVERED",
          revisionsUsed: order.revisionsUsed,
        },
        data: {
          status: "IN_PROGRESS",
          revisionsUsed: nextRound,
          revisionHistoryJson: JSON.stringify(history),
        },
      });
      if (transitioned.count !== 1) {
        return NextResponse.json({ error: "Order state changed, please refresh" }, { status: 409 });
      }

      await createNotification({
        userId: order.creatorId,
        type: "ORDER",
        titleAr: `🔄 طلب تعديل #${nextRound} من ${order.maxRevisions} على "${order.title}"`,
        titleFr: `🔄 Demande de révision #${nextRound}/${order.maxRevisions} sur "${order.title}"`,
        bodyAr: `ملاحظات البراند: ${note.slice(0, 140)}`,
        bodyFr: `Instructions de la marque : ${note.slice(0, 140)}`,
        link: "/dashboard",
      });

      const updated = await prisma.order.findUnique({ where: { id } });
      return NextResponse.json({ order: updated });
    }

    // Brand approves delivery -> Release Escrow! Creator gets 90%, Wessal earns 10%
    if (action === "APPROVE") {
      if (order.brandId !== user.id || order.status !== "DELIVERED") {
        return NextResponse.json({ error: "Cannot approve this order" }, { status: 403 });
      }

      let updated;
      try {
        updated = await prisma.$transaction(async (tx) => {
          const transitioned = await tx.order.updateMany({
            where: { id, brandId: user.id, status: "DELIVERED" },
            data: {
              status: "COMPLETED",
              completedAt: new Date(),
            },
          });
          if (transitioned.count !== 1) {
            throw new Error("INVALID_STATE");
          }

          await tx.user.update({
            where: { id: order.brandId },
            data: { escrowBalance: { decrement: order.amount } },
          });

          await tx.user.update({
            where: { id: order.creatorId },
            data: { walletBalance: { increment: order.creatorPayout } },
          });

          await tx.creatorProfile.updateMany({
            where: { userId: order.creatorId },
            data: { completedOrders: { increment: 1 } },
          });

          await tx.walletTransaction.create({
            data: {
              userId: order.creatorId,
              type: "ESCROW_RELEASE",
              amount: order.creatorPayout,
              status: "APPROVED",
              method: "WALLET",
              reference: `ORDER-${order.id.slice(-6)}`,
              receiptNote: `Net payout after ${Math.round(order.commissionRate * 100)}% Wessal commission (${order.commissionAmount} DH)`,
            },
          });

          return tx.order.findUnique({ where: { id } });
        });
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message === "INVALID_STATE") {
          return NextResponse.json({ error: "Order already processed" }, { status: 409 });
        }
        throw txErr;
      }

      await createNotification({
        userId: order.creatorId,
        type: "WALLET",
        titleAr: "تمت المصادقة وإطلاق أرباحك!",
        titleFr: "Livraison validée & paiement libéré !",
        bodyAr: `تمت إضافة ${order.creatorPayout} درهم إلى محفظتك بعد إكمال الطلب "${order.title}".`,
        bodyFr: `${order.creatorPayout} DH ont été crédités sur votre portefeuille pour "${order.title}".`,
        link: "/dashboard",
      });

      return NextResponse.json({ order: updated });
    }

    // Brand opens dispute
    if (action === "DISPUTE") {
      if (order.brandId !== user.id || !["IN_PROGRESS", "DELIVERED"].includes(order.status)) {
        return NextResponse.json({ error: "Cannot dispute this order" }, { status: 403 });
      }
      const reason = typeof disputeReason === "string" ? disputeReason.trim() : "";
      if (reason.length < 5) {
        return NextResponse.json(
          { error: "Please provide a clear reason for opening the dispute (min 5 chars)" },
          { status: 400 }
        );
      }
      const updated = await prisma.order.update({
        where: { id },
        data: { status: "DISPUTED", disputeReason: reason.slice(0, 1500) },
      });

      const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true },
      });

      await Promise.all([
        createNotification({
          userId: order.creatorId,
          type: "ORDER",
          titleAr: `تم فتح نزاع حول الطلب "${order.title}"`,
          titleFr: `Litige ouvert sur la commande "${order.title}"`,
          bodyAr: `سبب النزاع: ${reason.slice(0, 100)}. ستتدخل إدارة وصال للمراجعة والتحكيم.`,
          bodyFr: `Motif : ${reason.slice(0, 100)}. L'administration Wessal va arbitrer.`,
          link: "/dashboard",
        }),
        ...admins.map((admin) =>
          createNotification({
            userId: admin.id,
            type: "ORDER",
            titleAr: `نزاع جديد يحتاج تحكيم: ${order.title}`,
            titleFr: `Nouveau litige à arbitrer : ${order.title}`,
            bodyAr: `المبلغ: ${order.amount} درهم — السبب: ${reason.slice(0, 90)}`,
            bodyFr: `Montant : ${order.amount} DH — Motif : ${reason.slice(0, 90)}`,
            link: "/admin",
          })
        ),
      ]);

      return NextResponse.json({ order: updated });
    }

    // Cancel PENDING order -> Refund Brand Escrow back to Available Wallet
    if (action === "CANCEL") {
      if (
        (order.brandId !== user.id && order.creatorId !== user.id) ||
        order.status !== "PENDING"
      ) {
        return NextResponse.json({ error: "Cannot cancel this order" }, { status: 403 });
      }

      let updated;
      try {
        updated = await prisma.$transaction(async (tx) => {
          const transitioned = await tx.order.updateMany({
            where: { id, status: "PENDING" },
            data: { status: "CANCELLED" },
          });
          if (transitioned.count !== 1) {
            throw new Error("INVALID_STATE");
          }

          await tx.user.update({
            where: { id: order.brandId },
            data: {
              escrowBalance: { decrement: order.amount },
              walletBalance: { increment: order.amount },
            },
          });

          await tx.walletTransaction.create({
            data: {
              userId: order.brandId,
              type: "REFUND",
              amount: order.amount,
              status: "APPROVED",
              method: "WALLET",
              reference: `ORDER-${order.id.slice(-6)}`,
              receiptNote: "Refund from cancelled order",
            },
          });

          return tx.order.findUnique({ where: { id } });
        });
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message === "INVALID_STATE") {
          return NextResponse.json({ error: "Order already processed" }, { status: 409 });
        }
        throw txErr;
      }

      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("PATCH order error:", err);
    return NextResponse.json({ error: "Order update failed" }, { status: 500 });
  }
}
