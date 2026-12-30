import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getPlatformSettings } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { autoApproveExpiredOrders } from "@/lib/auto-approve";
import {
  getUsageRightsConfigFromDb,
  sanitizeUsageRightsConfig,
  USAGE_RIGHTS_SETTING_KEY,
} from "@/lib/usage-rights";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    await autoApproveExpiredOrders();

    const [orders, transactions, creators, brands, settings, openSupportTicketsCount, walletAggregate] = await Promise.all([
      prisma.order.findMany({
        include: {
          brand: { select: { id: true, name: true, companyName: true, email: true, phone: true } },
          creator: { select: { id: true, name: true, email: true, phone: true } },
          _count: { select: { messages: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.walletTransaction.findMany({
        where: { type: { in: ["DEPOSIT", "WITHDRAWAL"] } },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              companyName: true,
              phone: true,
              city: true,
              isVerified: true,
              walletBalance: true,
              escrowBalance: true,
              bankName: true,
              rib: true,
              creatorProfile: {
                select: {
                  id: true,
                  handle: true,
                  verificationStatus: true,
                  cinDocPath: true,
                  completedOrders: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.creatorProfile.findMany({
        where: {
          user: { emailVerified: true },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              city: true,
              bankName: true,
              rib: true,
              isVerified: true,
              walletBalance: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { role: "BRAND", emailVerified: true },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          city: true,
          companyName: true,
          isVerified: true,
          walletBalance: true,
          escrowBalance: true,
          brandVerificationStatus: true,
          brandIceNumber: true,
          brandWebsiteUrl: true,
          brandDocPath: true,
          brandVerificationNote: true,
          createdAt: true,
          _count: { select: { brandOrders: true, brandCampaigns: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      getPlatformSettings(),
      prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.user.aggregate({
        where: { role: { in: ["BRAND", "CREATOR"] }, emailVerified: true },
        _sum: { walletBalance: true },
      }),
    ]);

    const completedOrders = orders.filter((o) => o.status === "COMPLETED");
    const totalGmv = completedOrders.reduce((sum, o) => sum + o.amount, 0);
    const netRevenue = completedOrders.reduce((sum, o) => sum + o.commissionAmount, 0);
    const activeEscrow = orders
      .filter((o) => ["PENDING", "IN_PROGRESS", "DELIVERED", "DISPUTED"].includes(o.status))
      .reduce((sum, o) => sum + o.amount, 0);

    const pendingDeposits = transactions.filter((t) => t.type === "DEPOSIT" && t.status === "PENDING");
    const pendingWithdrawals = transactions.filter((t) => t.type === "WITHDRAWAL" && t.status === "PENDING");
    const pendingWithdrawalsAmount = pendingWithdrawals.reduce((sum, t) => sum + t.amount, 0);
    const totalUserWallets = walletAggregate._sum.walletBalance ?? 0;
    const totalUserLiabilities = totalUserWallets + activeEscrow + pendingWithdrawalsAmount;
    const expectedBankBalance = totalUserLiabilities + netRevenue;
    const pendingVerifications = creators.filter((c) => c.verificationStatus === "PENDING");
    const pendingBrandVerifications = brands.filter((b) => b.brandVerificationStatus === "PENDING");
    const disputedOrders = orders.filter((o) => o.status === "DISPUTED");

    return NextResponse.json({
      stats: {
        totalGmv,
        netRevenue,
        activeEscrow,
        totalUserWallets,
        pendingWithdrawalsAmount,
        totalUserLiabilities,
        expectedBankBalance,
        completedOrdersCount: completedOrders.length,
        creatorsCount: creators.length,
        brandsCount: brands.length,
        pendingDepositsCount: pendingDeposits.length,
        pendingWithdrawalsCount: pendingWithdrawals.length,
        pendingVerificationsCount: pendingVerifications.length,
        pendingBrandVerificationsCount: pendingBrandVerifications.length,
        openSupportTicketsCount,
      },
      transactions,
      creators,
      brands,
      disputedOrders,
      recentOrders: orders.slice(0, 15),
      settings,
      usageRightsConfig: await getUsageRightsConfigFromDb(),
    });
  } catch (err) {
    console.error("GET admin error:", err);
    return NextResponse.json({ error: "Failed to load admin data" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { action } = body;

    if (action === "APPROVE_TX" || action === "REJECT_TX") {
      const txRecord = await prisma.walletTransaction.findUnique({
        where: { id: body.transactionId },
      });
      if (!txRecord || txRecord.status !== "PENDING") {
        return NextResponse.json({ error: "Transaction not pending" }, { status: 400 });
      }

      try {
        if (action === "APPROVE_TX") {
          await prisma.$transaction(async (db) => {
            const updatedTx = await db.walletTransaction.updateMany({
              where: { id: txRecord.id, status: "PENDING" },
              data: { status: "APPROVED", adminNote: body.adminNote || "Approved by Admin" },
            });
            if (updatedTx.count !== 1) throw new Error("NOT_PENDING");
            if (txRecord.type === "DEPOSIT") {
              await db.user.update({
                where: { id: txRecord.userId },
                data: { walletBalance: { increment: txRecord.amount } },
              });
            }
          });
        } else {
          await prisma.$transaction(async (db) => {
            const updatedTx = await db.walletTransaction.updateMany({
              where: { id: txRecord.id, status: "PENDING" },
              data: { status: "REJECTED", adminNote: body.adminNote || "Rejected by Admin" },
            });
            if (updatedTx.count !== 1) throw new Error("NOT_PENDING");
            if (txRecord.type === "WITHDRAWAL") {
              await db.user.update({
                where: { id: txRecord.userId },
                data: { walletBalance: { increment: txRecord.amount } },
              });
            }
          });
        }
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message === "NOT_PENDING") {
          return NextResponse.json({ error: "Transaction already processed" }, { status: 409 });
        }
        throw txErr;
      }

      const isDeposit = txRecord.type === "DEPOSIT";
      const isApproved = action === "APPROVE_TX";
      const noteText = typeof body.adminNote === "string" && body.adminNote.trim() ? body.adminNote.trim() : "";
      await createNotification({
        userId: txRecord.userId,
        type: "WALLET",
        titleAr: isApproved
          ? isDeposit
            ? "تمت المصادقة على شحن محفظتك!"
            : "تمت المصادقة على طلب السحب!"
          : isDeposit
          ? "تم رفض طلب شحن المحفظة"
          : "تم رفض طلب السحب واسترجاع الرصيد",
        titleFr: isApproved
          ? isDeposit
            ? "Recharge de portefeuille approuvée !"
            : "Demande de retrait approuvée !"
          : isDeposit
          ? "Demande de recharge refusée"
          : "Demande de retrait refusée (solde remboursé)",
        bodyAr: `المبلغ: ${txRecord.amount} درهم.${noteText ? ` ملاحظة الإدارة: ${noteText}` : ""}`,
        bodyFr: `Montant : ${txRecord.amount} DH.${noteText ? ` Note admin : ${noteText}` : ""}`,
        link: "/dashboard",
      });

      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_USER") {
      const targetUser = await prisma.user.findUnique({
        where: { id: body.userId },
        select: { id: true, role: true, email: true, escrowBalance: true },
      });
      if (!targetUser) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      if (targetUser.role === "ADMIN" || targetUser.id === user.id) {
        return NextResponse.json(
          { error: "لا يمكن حذف حساب الإدارة." },
          { status: 403 }
        );
      }

      const activeOrdersCount = await prisma.order.count({
        where: {
          OR: [{ brandId: targetUser.id }, { creatorId: targetUser.id }],
          status: { in: ["PENDING", "IN_PROGRESS", "DELIVERED", "DISPUTED"] },
        },
      });
      if (activeOrdersCount > 0 || targetUser.escrowBalance > 0) {
        return NextResponse.json(
          {
            error:
              "لا يمكن حذف هذا الحساب حالياً لوجود طلبات نشطة أو رصيد محجوز في الضمان (Escrow). قم بإنهاء أو إلغاء الطلبات أولاً.",
          },
          { status: 409 }
        );
      }

      await prisma.user.delete({ where: { id: targetUser.id } });
      return NextResponse.json({ ok: true });
    }

    if (action === "TOGGLE_FOUNDING_CREATOR") {
      const profile = await prisma.creatorProfile.findUnique({
        where: { id: body.creatorProfileId },
      });
      if (!profile) {
        return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
      }
      const nextFounding = !profile.isFoundingCreator;
      await prisma.creatorProfile.update({
        where: { id: profile.id },
        data: {
          isFoundingCreator: nextFounding,
          ...(nextFounding ? { featured: true } : {}),
        },
      });
      if (nextFounding) {
        await createNotification({
          userId: profile.userId,
          type: "SYSTEM",
          titleAr: "👑 مبروك! تم اختيارك ضمن المبدعين المؤسسين (Founding Creator)",
          titleFr: "👑 Félicitations ! Vous êtes désormais Founding Creator",
          bodyAr:
            "حصلت على شارة Founding Creator + عمولة 0% على أول 3 طلبات مكتملة + أولوية الظهور في البحث!",
          bodyFr:
            "Vous bénéficiez du badge Founding Creator, 0% de commission sur vos 3 premières commandes et priorité dans la recherche !",
          link: "/dashboard",
        });
      }
      return NextResponse.json({ ok: true, isFoundingCreator: nextFounding });
    }

    if (action === "TOGGLE_FEATURED") {
      const profile = await prisma.creatorProfile.findUnique({
        where: { id: body.creatorProfileId },
      });
      if (!profile) {
        return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
      }
      const nextFeatured = !profile.featured;
      await prisma.creatorProfile.update({
        where: { id: profile.id },
        data: { featured: nextFeatured },
      });
      if (nextFeatured) {
        await createNotification({
          userId: profile.userId,
          type: "SYSTEM",
          titleAr: "⭐ مبروك! تم تمييز حسابك في الصفحة الرئيسية",
          titleFr: "⭐ Félicitations ! Votre profil est mis en avant",
          bodyAr: "حسابك يظهر الآن بأولوية في الصفحة الرئيسية وأعلى قائمة المؤثرين على وصال.",
          bodyFr: "Votre profil apparaît désormais en priorité sur la page d'accueil de Wessal.",
          link: "/dashboard",
        });
      }
      return NextResponse.json({ ok: true, featured: nextFeatured });
    }

    if (action === "TOGGLE_VERIFY") {
      const targetUser = await prisma.user.findUnique({
        where: { id: body.userId },
        include: { creatorProfile: true },
      });
      if (!targetUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

      const nextVerified = !targetUser.isVerified;
      let autoFeature = false;
      if (nextVerified && targetUser.creatorProfile && !targetUser.creatorProfile.featured) {
        try {
          const parsed = JSON.parse(targetUser.creatorProfile.portfolioJson || "[]");
          const mediaCount = Array.isArray(parsed)
            ? parsed.filter((i: { mediaUrl?: string }) => typeof i?.mediaUrl === "string" && i.mediaUrl.trim().length > 0).length
            : 0;
          if (mediaCount >= 2) {
            const featuredCount = await prisma.creatorProfile.count({ where: { featured: true } });
            if (featuredCount < 50) autoFeature = true;
          }
        } catch {
          // ignore invalid JSON
        }
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: body.userId },
          data: { isVerified: nextVerified },
        }),
        prisma.creatorProfile.updateMany({
          where: { userId: body.userId },
          data: {
            verificationStatus: nextVerified ? "APPROVED" : "NONE",
            verifiedAt: nextVerified ? new Date() : null,
            ...(autoFeature ? { featured: true } : {}),
          },
        }),
      ]);
      return NextResponse.json({ ok: true, autoFeatured: autoFeature });
    }

    if (action === "REVIEW_VERIFICATION") {
      const profile = await prisma.creatorProfile.findUnique({
        where: { id: body.creatorProfileId },
        include: { user: { select: { id: true, name: true } } },
      });
      if (!profile) {
        return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
      }

      const approve = body.decision === "APPROVE";
      const reason = typeof body.reason === "string" ? body.reason.trim() : "";

      let autoFeature = false;
      if (approve && !profile.featured) {
        try {
          const parsed = JSON.parse(profile.portfolioJson || "[]");
          const mediaCount = Array.isArray(parsed)
            ? parsed.filter((i: { mediaUrl?: string }) => typeof i?.mediaUrl === "string" && i.mediaUrl.trim().length > 0).length
            : 0;
          if (mediaCount >= 2) {
            const featuredCount = await prisma.creatorProfile.count({ where: { featured: true } });
            if (featuredCount < 50) autoFeature = true;
          }
        } catch {
          // ignore invalid JSON
        }
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: profile.userId },
          data: { isVerified: approve },
        }),
        prisma.creatorProfile.update({
          where: { id: profile.id },
          data: {
            verificationStatus: approve ? "APPROVED" : "REJECTED",
            verificationNote: approve ? null : reason || "Documents incomplete or unclear",
            verifiedAt: approve ? new Date() : null,
            ...(autoFeature ? { featured: true } : {}),
          },
        }),
      ]);

      await createNotification({
        userId: profile.userId,
        type: "SYSTEM",
        titleAr: approve
          ? autoFeature
            ? "⭐ مبروك! تم توثيق وتمييز حسابك في الصفحة الرئيسية"
            : "مبروك! تم توثيق حسابك على وصال"
          : "تحديث حول طلب توثيق حسابك",
        titleFr: approve
          ? autoFeature
            ? "⭐ Félicitations ! Compte vérifié et mis en avant"
            : "Félicitations ! Votre compte est vérifié"
          : "Mise à jour sur votre demande de vérification",
        bodyAr: approve
          ? autoFeature
            ? "تم تفعيل شارة التوثيق + أولوية الظهور في الصفحة الرئيسية ضمن أوائل صناع المحتوى المؤسسين!"
            : "تمت مراجعة وثائقك وتفعيل شارة التوثيق على بروفايلك. أضف فيديوهين في البورتفوليو لتحصل على أولوية الظهور في الصفحة الرئيسية!"
          : `لم يتم قبول الطلب حالياً. السبب: ${reason || "يرجى التأكد من وضوح البطاقة الوطنية وروابط حساباتك وإعادة الإرسال."}`,
        bodyFr: approve
          ? autoFeature
            ? "Votre badge vérifié et votre mise en avant sur la page d'accueil sont désormais actifs !"
            : "Votre dossier a été validé. Ajoutez au moins 2 vidéos à votre portfolio pour obtenir la mise en avant sur la page d'accueil !"
          : `Demande refusée. Motif : ${reason || "Veuillez vérifier la clarté de votre CIN et vos liens sociaux puis réessayer."}`,
        link: "/dashboard",
      });

      return NextResponse.json({ ok: true, autoFeatured: autoFeature });
    }

    if (action === "REVIEW_BRAND_VERIFICATION") {
      const brand = await prisma.user.findUnique({
        where: { id: body.userId },
        select: { id: true, role: true, name: true, companyName: true },
      });
      if (!brand || brand.role !== "BRAND") {
        return NextResponse.json({ error: "Brand not found" }, { status: 404 });
      }

      const approve = body.decision === "APPROVE";
      const reason = typeof body.reason === "string" ? body.reason.trim() : "";

      await prisma.user.update({
        where: { id: brand.id },
        data: {
          isVerified: approve,
          brandVerificationStatus: approve ? "APPROVED" : "REJECTED",
          brandVerificationNote: approve ? null : reason || "Documents incomplete or unclear",
        },
      });

      await createNotification({
        userId: brand.id,
        type: "SYSTEM",
        titleAr: approve ? "مبروك! تم توثيق حساب براندك على وصال" : "تحديث حول طلب توثيق البراند",
        titleFr: approve
          ? "Félicitations ! Votre compte marque est vérifié"
          : "Mise à jour sur la vérification de votre marque",
        bodyAr: approve
          ? "تمت مراجعة وثائقك وتفعيل شارة (براند موثّق) في حملاتك وطلباتك."
          : `لم يتم قبول الطلب حالياً. السبب: ${reason || "يرجى التأكد من وضوح الوثيقة ورابط المتجر وإعادة الإرسال."}`,
        bodyFr: approve
          ? "Votre dossier a été validé et le badge Marque Vérifiée est actif."
          : `Demande refusée. Motif : ${reason || "Veuillez vérifier vos documents et réessayer."}`,
        link: "/dashboard",
      });

      return NextResponse.json({ ok: true });
    }

    if (action === "RESOLVE_DISPUTE") {
      const order = await prisma.order.findUnique({ where: { id: body.orderId } });
      if (!order || order.status !== "DISPUTED") {
        return NextResponse.json({ error: "Order is not disputed" }, { status: 400 });
      }

      const resolutionNote =
        typeof body.note === "string" && body.note.trim()
          ? body.note.trim().slice(0, 1000)
          : null;

      try {
        if (body.resolution === "RETURN_TO_PROGRESS") {
          const transitioned = await prisma.order.updateMany({
            where: { id: order.id, status: "DISPUTED" },
            data: {
              status: "IN_PROGRESS",
              disputeResolutionNote:
                resolutionNote || "Returned to Creator for revision by Wessal Admin",
            },
          });
          if (transitioned.count !== 1) throw new Error("NOT_DISPUTED");

          await Promise.all([
            createNotification({
              userId: order.creatorId,
              type: "ORDER",
              titleAr: `قرار التحكيم: إعادة الطلب "${order.title}" للتعديل`,
              titleFr: `Arbitrage : commande "${order.title}" renvoyée en révision`,
              bodyAr: resolutionNote
                ? `ملاحظة الإدارة: ${resolutionNote}`
                : "أعادت الإدارة الطلب إلى قيد التنفيذ لإجراء التعديلات المطلوبة وإعادة التسليم.",
              bodyFr: resolutionNote
                ? `Note admin : ${resolutionNote}`
                : "L'admin a renvoyé la commande en cours pour effectuer les retouches.",
              link: "/dashboard",
            }),
            createNotification({
              userId: order.brandId,
              type: "ORDER",
              titleAr: `قرار التحكيم: إعادة الطلب "${order.title}" للمؤثر للتعديل`,
              titleFr: `Arbitrage : commande "${order.title}" renvoyée au créateur`,
              bodyAr: resolutionNote
                ? `ملاحظة الإدارة: ${resolutionNote}`
                : "تم إرجاع الطلب للمؤثر لإجراء التعديل، والضمان المالي لا يزال محجوزاً بأمان.",
              bodyFr: resolutionNote
                ? `Note admin : ${resolutionNote}`
                : "La commande est retournée en révision, vos fonds restent protégés en Escrow.",
              link: "/dashboard",
            }),
          ]);
        } else if (body.resolution === "RELEASE_TO_CREATOR") {
          await prisma.$transaction(async (db) => {
            const transitioned = await db.order.updateMany({
              where: { id: order.id, status: "DISPUTED" },
              data: {
                status: "COMPLETED",
                completedAt: new Date(),
                disputeResolutionNote:
                  resolutionNote || "Dispute resolved in favor of Creator",
              },
            });
            if (transitioned.count !== 1) throw new Error("NOT_DISPUTED");
            await db.user.update({
              where: { id: order.brandId },
              data: { escrowBalance: { decrement: order.amount } },
            });
            await db.user.update({
              where: { id: order.creatorId },
              data: { walletBalance: { increment: order.creatorPayout } },
            });
            await db.creatorProfile.updateMany({
              where: { userId: order.creatorId },
              data: { completedOrders: { increment: 1 } },
            });
            await db.walletTransaction.create({
              data: {
                userId: order.creatorId,
                type: "ESCROW_RELEASE",
                amount: order.creatorPayout,
                status: "APPROVED",
                method: "WALLET",
                reference: `DISPUTE-${order.id.slice(-6)}`,
                receiptNote: resolutionNote || "Dispute resolved in favor of Creator",
              },
            });
          });

          await Promise.all([
            createNotification({
              userId: order.creatorId,
              type: "WALLET",
              titleAr: `قرار التحكيم لصالحك: تم إطلاق ${order.creatorPayout} درهم`,
              titleFr: `Arbitrage en votre faveur : ${order.creatorPayout} DH libérés`,
              bodyAr: resolutionNote || `تم إكمال الطلب "${order.title}" وإضافة مستحقاتك لمحفظتك.`,
              bodyFr: resolutionNote || `La commande "${order.title}" a été validée en votre faveur.`,
              link: "/dashboard",
            }),
            createNotification({
              userId: order.brandId,
              type: "ORDER",
              titleAr: `قرار التحكيم على الطلب "${order.title}"`,
              titleFr: `Décision d'arbitrage sur "${order.title}"`,
              bodyAr: resolutionNote || "بعد مراجعة الـ Brief والتسليم، حكمت الإدارة بإطلاق الدفع للمؤثر.",
              bodyFr: resolutionNote || "Après examen du brief et du livrable, le paiement a été libéré au créateur.",
              link: "/dashboard",
            }),
          ]);
        } else {
          await prisma.$transaction(async (db) => {
            const transitioned = await db.order.updateMany({
              where: { id: order.id, status: "DISPUTED" },
              data: {
                status: "CANCELLED",
                disputeResolutionNote:
                  resolutionNote || "Dispute resolved: refunded to Brand",
              },
            });
            if (transitioned.count !== 1) throw new Error("NOT_DISPUTED");
            await db.user.update({
              where: { id: order.brandId },
              data: {
                escrowBalance: { decrement: order.amount },
                walletBalance: { increment: order.amount },
              },
            });
            await db.walletTransaction.create({
              data: {
                userId: order.brandId,
                type: "REFUND",
                amount: order.amount,
                status: "APPROVED",
                method: "WALLET",
                reference: `DISPUTE-${order.id.slice(-6)}`,
                receiptNote: resolutionNote || "Dispute resolved: refunded to Brand",
              },
            });
          });

          await Promise.all([
            createNotification({
              userId: order.brandId,
              type: "WALLET",
              titleAr: `قرار التحكيم: تم إرجاع ${order.amount} درهم لمحفظتك`,
              titleFr: `Arbitrage : ${order.amount} DH remboursés sur votre wallet`,
              bodyAr: resolutionNote || `تم إلغاء الطلب "${order.title}" واسترجاع المبلغ كاملاً.`,
              bodyFr: resolutionNote || `La commande "${order.title}" a été annulée et remboursée.`,
              link: "/dashboard",
            }),
            createNotification({
              userId: order.creatorId,
              type: "ORDER",
              titleAr: `قرار التحكيم على الطلب "${order.title}"`,
              titleFr: `Décision d'arbitrage sur "${order.title}"`,
              bodyAr: resolutionNote || "بعد مراجعة النزاع، قررت الإدارة إرجاع المبلغ للبراند.",
              bodyFr: resolutionNote || "Après examen du litige, l'administration a remboursé la marque.",
              link: "/dashboard",
            }),
          ]);
        }
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message === "NOT_DISPUTED") {
          return NextResponse.json({ error: "Dispute already resolved" }, { status: 409 });
        }
        throw txErr;
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "UPDATE_USAGE_RIGHTS") {
      const sanitized = sanitizeUsageRightsConfig(body.config);
      await prisma.platformSetting.upsert({
        where: { key: USAGE_RIGHTS_SETTING_KEY },
        update: { value: JSON.stringify(sanitized) },
        create: { key: USAGE_RIGHTS_SETTING_KEY, value: JSON.stringify(sanitized) },
      });
      return NextResponse.json({ ok: true, usageRightsConfig: sanitized });
    }

    if (action === "UPDATE_PIXELS") {
      const updates: [string, string][] = [
        ["meta_pixel_id", String(body.meta_pixel_id ?? "").trim()],
        ["tiktok_pixel_id", String(body.tiktok_pixel_id ?? "").trim()],
        ["ga4_id", String(body.ga4_id ?? "").trim()],
      ];
      for (const [key, value] of updates) {
        await prisma.platformSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "UPDATE_SETTINGS") {
      const updates: [string, string][] = [
        ["commission_rate", String(body.commission_rate ?? "10")],
        ["bank_name", String(body.bank_name ?? "CIH Bank")],
        ["bank_rib", String(body.bank_rib ?? "")],
        ["bank_holder", String(body.bank_holder ?? "WESSAL DIGITAL SARL")],
      ];
      for (const [key, value] of updates) {
        await prisma.platformSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("PATCH admin error:", err);
    return NextResponse.json({ error: "Admin action failed" }, { status: 500 });
  }
}
