import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { autoApproveExpiredOrders } from "@/lib/auto-approve";
import { isTrustedUploadUrl } from "@/lib/storage";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await autoApproveExpiredOrders();

    const transactions = await prisma.walletTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    const settings = await getPlatformSettings();

    return NextResponse.json({
      walletBalance: user.walletBalance,
      escrowBalance: user.escrowBalance,
      bankName: user.bankName,
      rib: user.rib,
      transactions,
      platformBank: {
        bankName: settings.bank_name,
        rib: settings.bank_rib,
        holder: settings.bank_holder,
        whatsapp: settings.support_whatsapp,
      },
    });
  } catch (err) {
    console.error("GET wallet error:", err);
    return NextResponse.json({ error: "Failed to load wallet" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { type, amount, method, reference, receiptNote, receiptUrl, bankName, rib } = await req.json();
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 1_000_000) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    if (type === "DEPOSIT") {
      const safeReceiptUrl =
        typeof receiptUrl === "string" && isTrustedUploadUrl(receiptUrl, "/uploads/receipts/")
          ? receiptUrl.trim()
          : null;

      const tx = await prisma.walletTransaction.create({
        data: {
          userId: user.id,
          type: "DEPOSIT",
          amount: numAmount,
          status: "PENDING",
          method: method || "BANK_TRANSFER",
          reference: reference?.trim() || `VIR-${Date.now().toString().slice(-6)}`,
          receiptNote: receiptNote?.trim() || "",
          receiptUrl: safeReceiptUrl,
          bankName: bankName || "CIH Bank",
        },
      });

      const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true },
      });
      await Promise.all(
        admins.map((admin) =>
          createNotification({
            userId: admin.id,
            type: "WALLET",
            titleAr: "طلب شحن محفظة جديد",
            titleFr: "Nouvelle demande de recharge",
            bodyAr: `طلب ${user.companyName || user.name} شحن ${numAmount} درهم (مرجع: ${tx.reference}).`,
            bodyFr: `${user.companyName || user.name} demande une recharge de ${numAmount} DH (Réf: ${tx.reference}).`,
            link: "/admin",
          })
        )
      );

      return NextResponse.json({ transaction: tx });
    }

    if (type === "WITHDRAWAL") {
      try {
        const tx = await prisma.$transaction(async (db) => {
          const debited = await db.user.updateMany({
            where: { id: user.id, walletBalance: { gte: numAmount } },
            data: {
              walletBalance: { decrement: numAmount },
              ...(bankName ? { bankName } : {}),
              ...(rib ? { rib } : {}),
            },
          });
          if (debited.count !== 1) {
            throw new Error("INSUFFICIENT_BALANCE");
          }

          return db.walletTransaction.create({
            data: {
              userId: user.id,
              type: "WITHDRAWAL",
              amount: numAmount,
              status: "PENDING",
              method: method || "BANK_TRANSFER",
              bankName: bankName || user.bankName || "",
              rib: rib || user.rib || "",
              receiptNote: receiptNote?.trim() || "",
            },
          });
        });

        const admins = await prisma.user.findMany({
          where: { role: "ADMIN" },
          select: { id: true },
        });
        await Promise.all(
          admins.map((admin) =>
            createNotification({
              userId: admin.id,
              type: "WALLET",
              titleAr: "طلب سحب أرباح جديد!",
              titleFr: "Nouvelle demande de retrait !",
              bodyAr: `طلب المؤثر ${user.name} سحب ${numAmount} درهم عبر ${method === "CASH_COD" ? "Wafacash / Cash Plus" : "التحويل البنكي (RIB)"}.`,
              bodyFr: `Le créateur ${user.name} demande un retrait de ${numAmount} DH via ${method === "CASH_COD" ? "Wafacash / Cash Plus" : "Virement RIB"}.`,
              link: "/admin",
            })
          )
        );

        return NextResponse.json({ transaction: tx });
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message === "INSUFFICIENT_BALANCE") {
          return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
        }
        throw txErr;
      }
    }

    return NextResponse.json({ error: "Invalid transaction type" }, { status: 400 });
  } catch (err) {
    console.error("POST wallet error:", err);
    return NextResponse.json({ error: "Transaction failed" }, { status: 500 });
  }
}
