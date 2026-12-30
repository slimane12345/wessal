import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSmtpConfigured, sendPromotionalCampaignEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";

type AudienceType = "ALL" | "CREATORS" | "BRANDS" | "INCOMPLETE_CREATORS" | "SELECTED";

function countPortfolio(json?: string | null): number {
  try {
    const parsed = JSON.parse(json || "[]");
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function getRelativePath(url?: string): string {
  if (!url) return "/dashboard";
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.endsWith("wessall.online") || u.hostname.includes("localhost")) {
      return `${u.pathname}${u.search}` || "/dashboard";
    }
  } catch {
    // ignore
  }
  return "/dashboard";
}

export async function GET() {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      where: {
        role: { in: ["BRAND", "CREATOR"] },
        emailVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        city: true,
        companyName: true,
        avatarUrl: true,
        isVerified: true,
        createdAt: true,
        creatorProfile: {
          select: {
            portfolioJson: true,
            _count: { select: { packages: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const recipients = users.map((u) => {
      const portfolioCount = u.creatorProfile ? countPortfolio(u.creatorProfile.portfolioJson) : 0;
      const packagesCount = u.creatorProfile?._count?.packages ?? 0;
      const hasAvatar = Boolean(u.avatarUrl);
      const isIncompleteCreator =
        u.role === "CREATOR" && (!hasAvatar || portfolioCount === 0 || packagesCount === 0);

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role as "BRAND" | "CREATOR",
        city: u.city,
        companyName: u.companyName,
        isVerified: u.isVerified,
        hasAvatar,
        portfolioCount,
        packagesCount,
        isIncompleteCreator,
        createdAt: u.createdAt,
      };
    });

    return NextResponse.json({
      smtpConfigured: isSmtpConfigured(),
      adminEmail: admin.email,
      recipients,
    });
  } catch (err) {
    console.error("GET email-campaign error:", err);
    return NextResponse.json({ error: "Failed to load recipients" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const audience: AudienceType = ["ALL", "CREATORS", "BRANDS", "INCOMPLETE_CREATORS", "SELECTED"].includes(
      body.audience
    )
      ? body.audience
      : "ALL";
    const selectedUserIds: string[] = Array.isArray(body.selectedUserIds)
      ? body.selectedUserIds.filter((id: unknown): id is string => typeof id === "string")
      : [];
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const headline = typeof body.headline === "string" ? body.headline.trim() : "";
    const messageBody = typeof body.body === "string" ? body.body.trim() : "";
    const ctaText = typeof body.ctaText === "string" ? body.ctaText.trim() : "";
    const ctaUrl = typeof body.ctaUrl === "string" ? body.ctaUrl.trim() : "";
    const sendTestToAdmin = Boolean(body.sendTestToAdmin);
    const alsoNotify = Boolean(body.alsoNotify);

    if (!subject || !messageBody) {
      return NextResponse.json(
        { error: "موضوع الرسالة ونص العرض مطلوبان" },
        { status: 400 }
      );
    }

    if (ctaUrl && !/^https?:\/\//i.test(ctaUrl)) {
      return NextResponse.json(
        { error: "رابط الزر يجب أن يبدأ بـ https:// أو http://" },
        { status: 400 }
      );
    }

    // Test email sent ONLY to the logged-in admin
    if (sendTestToAdmin) {
      const result = await sendPromotionalCampaignEmail({
        to: admin.email,
        recipientName: admin.name,
        subject: `[تجربة] ${subject}`,
        headline,
        body: messageBody,
        ctaText,
        ctaUrl,
      });

      return NextResponse.json({
        ok: true,
        isTest: true,
        sentCount: result.sent ? 1 : 0,
        failedCount: 0,
        recipientsCount: 1,
        adminEmail: admin.email,
        devMode: Boolean(result.devMode),
      });
    }

    // Query real email-verified recipients
    const roleFilter =
      audience === "CREATORS" || audience === "INCOMPLETE_CREATORS"
        ? "CREATOR"
        : audience === "BRANDS"
        ? "BRAND"
        : { in: ["BRAND", "CREATOR"] };

    const dbUsers = await prisma.user.findMany({
      where: {
        role: roleFilter,
        emailVerified: true,
        ...(audience === "SELECTED" ? { id: { in: selectedUserIds } } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        creatorProfile: {
          select: {
            portfolioJson: true,
            _count: { select: { packages: true } },
          },
        },
      },
    });

    const targets =
      audience === "INCOMPLETE_CREATORS"
        ? dbUsers.filter((u) => {
            const pCount = u.creatorProfile ? countPortfolio(u.creatorProfile.portfolioJson) : 0;
            const pkgCount = u.creatorProfile?._count?.packages ?? 0;
            return !u.avatarUrl || pCount === 0 || pkgCount === 0;
          })
        : dbUsers;

    if (targets.length === 0) {
      return NextResponse.json(
        { error: "لا يوجد مستخدمون مطابقون للجمهور المختار" },
        { status: 400 }
      );
    }

    // Safety cap per campaign request to avoid timeouts / Gmail limits
    if (targets.length > 200) {
      return NextResponse.json(
        { error: "الحد الأقصى في الدفعة الواحدة هو 200 مستلم" },
        { status: 400 }
      );
    }

    let sentCount = 0;
    let failedCount = 0;
    let notifiedCount = 0;
    let devMode = false;
    const failedEmails: string[] = [];
    const notifLink = getRelativePath(ctaUrl);

    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      try {
        const res = await sendPromotionalCampaignEmail({
          to: target.email,
          recipientName: target.name,
          subject,
          headline,
          body: messageBody,
          ctaText,
          ctaUrl,
        });
        if (res.devMode) devMode = true;
        if (res.sent || res.devMode) sentCount += 1;
        else {
          failedCount += 1;
          failedEmails.push(target.email);
        }
      } catch (mailErr) {
        console.error(`Campaign email failed for ${target.email}:`, mailErr);
        failedCount += 1;
        failedEmails.push(target.email);
      }

      if (alsoNotify) {
        const title = (headline || subject).replace(/\{name\}/gi, target.name).slice(0, 120);
        const bodySnippet = messageBody.replace(/\{name\}/gi, target.name).slice(0, 220);
        await createNotification({
          userId: target.id,
          type: "SYSTEM",
          titleAr: title,
          titleFr: title,
          bodyAr: bodySnippet,
          bodyFr: bodySnippet,
          link: notifLink,
        });
        notifiedCount += 1;
      }

      // Gentle pacing so Gmail SMTP stays happy
      if (i < targets.length - 1 && !devMode) {
        await new Promise((r) => setTimeout(r, 150));
      }
    }

    return NextResponse.json({
      ok: true,
      recipientsCount: targets.length,
      sentCount,
      failedCount,
      failedEmails: failedEmails.slice(0, 20),
      notifiedCount,
      devMode,
    });
  } catch (err) {
    console.error("POST email-campaign error:", err);
    return NextResponse.json({ error: "فشل إرسال الحملة البريدية" }, { status: 500 });
  }
}
