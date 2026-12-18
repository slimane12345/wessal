import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

const SAFE_KEY_REGEX = /^[0-9a-zA-Z_-]+\.(jpg|png|webp|pdf)$/;

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CREATOR" || !user.creatorProfile) {
      return NextResponse.json({ error: "Only creators can access verification" }, { status: 403 });
    }

    let code = user.creatorProfile.verificationCode;
    if (!code) {
      code = `WESSAL-${crypto.randomInt(1000, 9999)}`;
      await prisma.creatorProfile.update({
        where: { id: user.creatorProfile.id },
        data: { verificationCode: code },
      });
    }

    return NextResponse.json({
      verificationStatus: user.isVerified ? "APPROVED" : user.creatorProfile.verificationStatus,
      verificationCode: code,
      cinDocPath: user.creatorProfile.cinDocPath,
      analyticsDocPath: user.creatorProfile.analyticsDocPath,
      verificationNote: user.creatorProfile.verificationNote,
      instagramUrl: user.creatorProfile.instagramUrl,
      tiktokUrl: user.creatorProfile.tiktokUrl,
      youtubeUrl: user.creatorProfile.youtubeUrl,
      phone: user.phone,
      bankName: user.bankName,
      rib: user.rib,
    });
  } catch (err) {
    console.error("GET verification error:", err);
    return NextResponse.json({ error: "Failed to load verification info" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "CREATOR" || !user.creatorProfile) {
      return NextResponse.json({ error: "Only creators can submit verification" }, { status: 403 });
    }

    const body = await req.json();
    const cinDocPath =
      typeof body.cinDocPath === "string" && SAFE_KEY_REGEX.test(body.cinDocPath)
        ? body.cinDocPath
        : user.creatorProfile.cinDocPath;

    const analyticsDocPath =
      typeof body.analyticsDocPath === "string" && SAFE_KEY_REGEX.test(body.analyticsDocPath)
        ? body.analyticsDocPath
        : user.creatorProfile.analyticsDocPath;

    if (!cinDocPath) {
      return NextResponse.json(
        { error: "CIN document is required for verification" },
        { status: 400 }
      );
    }

    const instagramUrl =
      typeof body.instagramUrl === "string" && body.instagramUrl.trim() && isSafeUrl(body.instagramUrl)
        ? body.instagramUrl.trim()
        : null;
    const tiktokUrl =
      typeof body.tiktokUrl === "string" && body.tiktokUrl.trim() && isSafeUrl(body.tiktokUrl)
        ? body.tiktokUrl.trim()
        : null;
    const youtubeUrl =
      typeof body.youtubeUrl === "string" && body.youtubeUrl.trim() && isSafeUrl(body.youtubeUrl)
        ? body.youtubeUrl.trim()
        : null;

    if (!instagramUrl && !tiktokUrl && !youtubeUrl) {
      return NextResponse.json(
        { error: "Please provide at least one social media profile URL" },
        { status: 400 }
      );
    }

    const code =
      user.creatorProfile.verificationCode || `WESSAL-${crypto.randomInt(1000, 9999)}`;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          phone: typeof body.phone === "string" ? body.phone.trim() || user.phone : user.phone,
          bankName:
            typeof body.bankName === "string" ? body.bankName.trim() || user.bankName : user.bankName,
          rib: typeof body.rib === "string" ? body.rib.trim() || user.rib : user.rib,
        },
      }),
      prisma.creatorProfile.update({
        where: { id: user.creatorProfile.id },
        data: {
          verificationStatus: "PENDING",
          verificationCode: code,
          cinDocPath,
          analyticsDocPath,
          verificationNote: null,
          instagramUrl,
          tiktokUrl,
          youtubeUrl,
        },
      }),
    ]);

    // Notify all admins
    const admins = await prisma.user.findMany({
      where: { role: "ADMIN" },
      select: { id: true },
    });

    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin.id,
          type: "SYSTEM",
          titleAr: "طلب توثيق مؤثر جديد!",
          titleFr: "Nouvelle demande de vérification créateur !",
          bodyAr: `أرسل ${user.name} (@${user.creatorProfile?.handle}) ملف التوثيق (CIN + حسابات التواصل) للمراجعة.`,
          bodyFr: `${user.name} (@${user.creatorProfile?.handle}) a soumis son dossier de vérification (CIN + réseaux).`,
          link: "/admin",
        })
      )
    );

    return NextResponse.json({ ok: true, verificationStatus: "PENDING" });
  } catch (err) {
    console.error("POST verification error:", err);
    return NextResponse.json({ error: "Verification submission failed" }, { status: 500 });
  }
}
