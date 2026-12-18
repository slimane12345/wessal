import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl } from "@/lib/rate-limit";
import { isTrustedUploadUrl } from "@/lib/storage";
import { createNotification } from "@/lib/notifications";

interface PortfolioItemInput {
  title?: unknown;
  platform?: unknown;
  views?: unknown;
  mediaUrl?: unknown;
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const name = typeof body.name === "string" ? body.name.trim() : user.name;
    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const avatarUrl =
      typeof body.avatarUrl === "string" &&
      (body.avatarUrl === "" || isTrustedUploadUrl(body.avatarUrl, "/uploads/avatars/"))
        ? body.avatarUrl.trim() || null
        : user.avatarUrl;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        phone: typeof body.phone === "string" ? body.phone.trim() || null : user.phone,
        city: typeof body.city === "string" ? body.city.trim() || null : user.city,
        companyName:
          user.role === "BRAND" && typeof body.companyName === "string"
            ? body.companyName.trim() || null
            : user.companyName,
        avatarUrl,
        bankName:
          typeof body.bankName === "string" ? body.bankName.trim() || null : user.bankName,
        rib: typeof body.rib === "string" ? body.rib.trim() || null : user.rib,
      },
    });

    if (user.role === "CREATOR" && user.creatorProfile) {
      let portfolioJson = user.creatorProfile.portfolioJson;
      if (Array.isArray(body.portfolio)) {
        const sanitized = (body.portfolio as PortfolioItemInput[])
          .map((item) => ({
            title: typeof item.title === "string" ? item.title.trim() : "",
            platform: typeof item.platform === "string" ? item.platform.trim() : "TikTok",
            views: typeof item.views === "string" ? item.views.trim() : "0",
            ...(typeof item.mediaUrl === "string" &&
            item.mediaUrl.trim() &&
            isSafeUrl(item.mediaUrl, true)
              ? { mediaUrl: item.mediaUrl.trim() }
              : {}),
          }))
          .filter((item) => item.title.length > 0)
          .slice(0, 12);
        portfolioJson = JSON.stringify(sanitized);
      }

      const followersCount =
        body.followersCount !== undefined
          ? Math.max(0, Math.round(Number(body.followersCount) || 0))
          : user.creatorProfile.followersCount;

      const engagementRate =
        body.engagementRate !== undefined
          ? Math.min(100, Math.max(0, Number(body.engagementRate) || 0))
          : user.creatorProfile.engagementRate;

      const creatorType = ["UGC", "MICRO_INFLUENCER", "BOTH"].includes(body.creatorType)
        ? body.creatorType
        : user.creatorProfile.creatorType;

      // Auto-feature verified Founding Creators (first 50) once they add 2+ portfolio media items
      let autoFeature = false;
      if (user.isVerified && !user.creatorProfile.featured) {
        try {
          const parsed = JSON.parse(portfolioJson || "[]");
          const mediaCount = Array.isArray(parsed)
            ? parsed.filter((i: { mediaUrl?: string }) => typeof i?.mediaUrl === "string" && i.mediaUrl.trim().length > 0).length
            : 0;
          if (mediaCount >= 2) {
            const featuredCount = await prisma.creatorProfile.count({ where: { featured: true } });
            if (featuredCount < 50) autoFeature = true;
          }
        } catch {
          // ignore
        }
      }

      await prisma.creatorProfile.update({
        where: { userId: user.id },
        data: {
          bioAr:
            typeof body.bioAr === "string"
              ? body.bioAr.trim()
              : user.creatorProfile.bioAr,
          bioFr:
            typeof body.bioFr === "string"
              ? body.bioFr.trim()
              : user.creatorProfile.bioFr,
          niche:
            typeof body.niche === "string" && body.niche.trim()
              ? body.niche.trim()
              : user.creatorProfile.niche,
          creatorType,
          followersCount,
          engagementRate,
          instagramUrl:
            typeof body.instagramUrl === "string"
              ? body.instagramUrl.trim() && isSafeUrl(body.instagramUrl)
                ? body.instagramUrl.trim()
                : null
              : user.creatorProfile.instagramUrl,
          tiktokUrl:
            typeof body.tiktokUrl === "string"
              ? body.tiktokUrl.trim() && isSafeUrl(body.tiktokUrl)
                ? body.tiktokUrl.trim()
                : null
              : user.creatorProfile.tiktokUrl,
          youtubeUrl:
            typeof body.youtubeUrl === "string"
              ? body.youtubeUrl.trim() && isSafeUrl(body.youtubeUrl)
                ? body.youtubeUrl.trim()
                : null
              : user.creatorProfile.youtubeUrl,
          portfolioJson,
          ...(autoFeature ? { featured: true } : {}),
        },
      });

      if (autoFeature) {
        await createNotification({
          userId: user.id,
          type: "SYSTEM",
          titleAr: "⭐ مبروك! حصلت على أولوية الظهور في الصفحة الرئيسية",
          titleFr: "⭐ Félicitations ! Votre profil est mis en avant sur l'accueil",
          bodyAr: "لأن حسابك موثّق وأضفت أعمالاً في البورتفوليو، تم تفعيل ميزة الظهور المميز ضمن أوائل صناع المحتوى المؤسسين!",
          bodyFr: "Votre compte vérifié avec portfolio bénéficie désormais de la mise en avant prioritaire sur Wessal !",
          link: "/dashboard",
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH profile error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
