import { prisma } from "./prisma";
import { createNotification } from "./notifications";

export const AUTO_APPROVE_HOURS = 72;

export async function autoApproveExpiredOrders(): Promise<number> {
  try {
    const cutoff = new Date(Date.now() - AUTO_APPROVE_HOURS * 60 * 60 * 1000);

    const expiredOrders = await prisma.order.findMany({
      where: {
        status: "DELIVERED",
        OR: [
          { deliveredAt: { lte: cutoff } },
          { AND: [{ deliveredAt: null }, { updatedAt: { lte: cutoff } }] },
        ],
      },
      select: {
        id: true,
        title: true,
        brandId: true,
        creatorId: true,
        amount: true,
        commissionRate: true,
        commissionAmount: true,
        creatorPayout: true,
      },
    });

    let approvedCount = 0;

    for (const order of expiredOrders) {
      const settled = await prisma.$transaction(async (tx) => {
        const transitioned = await tx.order.updateMany({
          where: { id: order.id, status: "DELIVERED" },
          data: {
            status: "COMPLETED",
            completedAt: new Date(),
          },
        });
        if (transitioned.count !== 1) return false;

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
            reference: `AUTO-${order.id.slice(-6)}`,
            receiptNote: `Auto-approved after ${AUTO_APPROVE_HOURS}h review window (net after ${Math.round(
              order.commissionRate * 100
            )}% commission)`,
          },
        });

        return true;
      });

      if (settled) {
        approvedCount += 1;
        await Promise.all([
          createNotification({
            userId: order.creatorId,
            type: "WALLET",
            titleAr: "مصادقة تلقائية وإطلاق أرباحك!",
            titleFr: "Validation automatique & paiement libéré !",
            bodyAr: `انتهت مهلة المراجعة (${AUTO_APPROVE_HOURS} ساعة) للطلب "${order.title}" وتمت إضافة ${order.creatorPayout} درهم إلى محفظتك تلقائياً.`,
            bodyFr: `Le délai de ${AUTO_APPROVE_HOURS}h pour "${order.title}" est écoulé : ${order.creatorPayout} DH ont été crédités sur votre portefeuille.`,
            link: "/dashboard",
          }),
          createNotification({
            userId: order.brandId,
            type: "ORDER",
            titleAr: `تمت المصادقة التلقائية على الطلب "${order.title}"`,
            titleFr: `Commande "${order.title}" validée automatiquement`,
            bodyAr: `بعد مرور ${AUTO_APPROVE_HOURS} ساعة على التسليم دون اعتراض، تم إكمال الطلب وإتاحة تحميل الملف الأصلي.`,
            bodyFr: `Après ${AUTO_APPROVE_HOURS}h sans litige, la commande a été finalisée et le téléchargement complet est débloqué.`,
            link: "/dashboard",
          }),
        ]);
      }
    }

    return approvedCount;
  } catch (err) {
    console.error("Auto-approve check error:", err);
    return 0;
  }
}
