import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`verify-email:${ip}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const { email, code } = await req.json();
    const normalizedEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
    const trimmedCode = typeof code === "string" ? code.replace(/\s+/g, "") : "";

    if (!normalizedEmail || !/^\d{6}$/.test(trimmedCode)) {
      return NextResponse.json(
        { error: "Valid email and 6-digit verification code are required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid verification code" }, { status: 400 });
    }

    if (user.emailVerified) {
      await setSessionCookie(user.id, user.role);
      return NextResponse.json({
        ok: true,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      });
    }

    const codeHash = crypto.createHash("sha256").update(trimmedCode).digest("hex");
    const isExpired = !user.emailOtpExpiry || user.emailOtpExpiry < new Date();

    if (!user.emailOtpHash || user.emailOtpHash !== codeHash || isExpired) {
      return NextResponse.json(
        { error: "Invalid or expired verification code" },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailOtpHash: null,
        emailOtpExpiry: null,
      },
    });

    await setSessionCookie(user.id, user.role);

    if (user.role === "CREATOR") {
      // Grant Founding Creator & featured priority ONLY after email verification
      const existingProfile = await prisma.creatorProfile.findUnique({
        where: { userId: user.id },
      });
      const foundingCount = await prisma.creatorProfile.count({
        where: { isFoundingCreator: true },
      });
      const qualifiesAsFounding = foundingCount < 10;

      if (existingProfile) {
        if (!existingProfile.isFoundingCreator && qualifiesAsFounding) {
          await prisma.creatorProfile.update({
            where: { userId: user.id },
            data: {
              isFoundingCreator: true,
              featured: true,
            },
          });
        }
      } else {
        const baseHandle =
          user.name
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .slice(0, 14) || "creator";
        const handle = `${baseHandle}${Math.floor(100 + Math.random() * 900)}`;
        await prisma.creatorProfile.create({
          data: {
            userId: user.id,
            handle,
            bioAr: "صانع محتوى مغربي جاهز للتعاون مع البراندات ومشاريع التجارة الإلكترونية.",
            bioFr: "Créateur de contenu marocain prêt à collaborer avec les marques et boutiques e-commerce.",
            niche: "E-commerce",
            creatorType: "UGC",
            followersCount: 5000,
            engagementRate: 6.0,
            startingPrice: 300,
            isFoundingCreator: qualifiesAsFounding,
            featured: qualifiesAsFounding,
          },
        });
      }

      await createNotification({
        userId: user.id,
        type: "SYSTEM",
        titleAr: "🚀 مرحباً بك في وصال! أكمل ملفك في دقيقتين",
        titleFr: "🚀 Bienvenue sur Wessal ! Complétez votre profil",
        bodyAr: "أضف صورتك الشخصية + فيديو واحد + أول باقة لتبدأ الظهور للبراندات واستقبال الطلبات المدفوعة.",
        bodyFr: "Ajoutez votre photo + 1 vidéo + 1er pack pour apparaître auprès des marques et recevoir vos commandes.",
        link: "/onboarding",
      });
    } else if (user.role === "BRAND") {
      await createNotification({
        userId: user.id,
        type: "SYSTEM",
        titleAr: "👋 مرحباً بك في وصال!",
        titleFr: "👋 Bienvenue sur Wessal !",
        bodyAr: "يمكنك الآن تصفح صناع المحتوى الموثقين أو إطلاق أول حملة UGC مع ضمان مالي Escrow.",
        bodyFr: "Découvrez nos créateurs vérifiés ou lancez votre première campagne UGC sécurisée par Escrow.",
        link: "/creators",
      });
    }

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city,
        walletBalance: user.walletBalance,
      },
    });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
