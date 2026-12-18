import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isSafeUrl } from "@/lib/rate-limit";
import { createNotification } from "@/lib/notifications";

const SAFE_KEY_REGEX = /^[0-9a-zA-Z_-]+\.(jpg|png|webp|pdf)$/;

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "BRAND") {
      return NextResponse.json({ error: "Only brands can access brand verification" }, { status: 403 });
    }

    return NextResponse.json({
      brandVerificationStatus: user.isVerified ? "APPROVED" : user.brandVerificationStatus,
      companyName: user.companyName,
      brandIceNumber: user.brandIceNumber,
      brandWebsiteUrl: user.brandWebsiteUrl,
      brandDocPath: user.brandDocPath,
      brandVerificationNote: user.brandVerificationNote,
      phone: user.phone,
    });
  } catch (err) {
    console.error("GET brand verification error:", err);
    return NextResponse.json({ error: "Failed to load verification info" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "BRAND") {
      return NextResponse.json({ error: "Only brands can submit verification" }, { status: 403 });
    }

    const body = await req.json();
    const brandDocPath =
      typeof body.brandDocPath === "string" && SAFE_KEY_REGEX.test(body.brandDocPath)
        ? body.brandDocPath
        : user.brandDocPath;

    if (!brandDocPath) {
      return NextResponse.json(
        { error: "Identity or company document (CIN / Auto-Entrepreneur / RC) is required" },
        { status: 400 }
      );
    }

    const rawWebsite = typeof body.brandWebsiteUrl === "string" ? body.brandWebsiteUrl.trim() : "";
    if (!rawWebsite || !isSafeUrl(rawWebsite)) {
      return NextResponse.json(
        { error: "Please provide a valid store website or social media URL (https://...)" },
        { status: 400 }
      );
    }

    const companyName =
      typeof body.companyName === "string" && body.companyName.trim()
        ? body.companyName.trim()
        : user.companyName;
    const brandIceNumber =
      typeof body.brandIceNumber === "string" ? body.brandIceNumber.trim().slice(0, 40) || null : null;
    const phone =
      typeof body.phone === "string" && body.phone.trim() ? body.phone.trim() : user.phone;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        companyName,
        phone,
        brandIceNumber,
        brandWebsiteUrl: rawWebsite,
        brandDocPath,
        brandVerificationStatus: "PENDING",
        brandVerificationNote: null,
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
          type: "SYSTEM",
          titleAr: "طلب توثيق براند جديد!",
          titleFr: "Nouvelle demande de vérification marque !",
          bodyAr: `أرسل البراند "${companyName || user.name}" ملف التوثيق (CIN/RC + رابط المتجر) للمراجعة.`,
          bodyFr: `La marque "${companyName || user.name}" a soumis son dossier de vérification.`,
          link: "/admin",
        })
      )
    );

    return NextResponse.json({ ok: true, brandVerificationStatus: "PENDING" });
  } catch (err) {
    console.error("POST brand verification error:", err);
    return NextResponse.json({ error: "Brand verification submission failed" }, { status: 500 });
  }
}
