import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, isValidEmail } from "@/lib/rate-limit";
import { sendVerificationOtpEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many registration attempts. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { name, email, password, role, phone, city, companyName, niche, creatorType } = body;

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!isValidEmail(String(email).trim())) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    // Auto-clean abandoned unverified signups older than 24h (0 balance, never verified)
    const staleBefore = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await prisma.user
      .deleteMany({
        where: {
          emailVerified: false,
          role: { in: ["BRAND", "CREATOR"] },
          walletBalance: 0,
          escrowBalance: 0,
          createdAt: { lt: staleBefore },
        },
      })
      .catch(() => {});

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing && existing.emailVerified) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const safeRole = role === "CREATOR" ? "CREATOR" : "BRAND";
    const passwordHash = await bcrypt.hash(password, 10);
    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash("sha256").update(otpCode).digest("hex");
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000);

    // Send OTP email BEFORE or cleanly rollback if SMTP fails
    let mailResult: { sent: boolean; devMode?: boolean };
    try {
      mailResult = await sendVerificationOtpEmail(normalizedEmail, name.trim(), otpCode);
    } catch (mailErr) {
      console.error("SMTP sendVerificationOtpEmail error:", mailErr);
      const detail = mailErr instanceof Error ? mailErr.message : "Email delivery error";
      return NextResponse.json(
        { error: `تعذر إرسال رمز التأكيد للبريد الإلكتروني (${detail})` },
        { status: 500 }
      );
    }

    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: name.trim(),
            passwordHash,
            role: safeRole,
            phone: phone || null,
            city: city || "Casablanca",
            companyName: safeRole === "BRAND" ? companyName || name : null,
            emailVerified: false,
            emailOtpHash: otpHash,
            emailOtpExpiry: otpExpiry,
          },
        })
      : await prisma.user.create({
          data: {
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
            role: safeRole,
            phone: phone || null,
            city: city || "Casablanca",
            companyName: safeRole === "BRAND" ? companyName || name : null,
            walletBalance: 0,
            emailVerified: false,
            emailOtpHash: otpHash,
            emailOtpExpiry: otpExpiry,
          },
        });

    if (safeRole === "CREATOR") {
      const existingProfile = await prisma.creatorProfile.findUnique({
        where: { userId: user.id },
      });
      if (!existingProfile) {
        const baseHandle =
          name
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
            niche: niche || "E-commerce",
            creatorType: creatorType || "UGC",
            followersCount: 5000,
            engagementRate: 6.0,
            startingPrice: 300,
            // Defer Founding Creator & featured status until email is verified
            isFoundingCreator: false,
            featured: false,
          },
        });
      }
    }

    return NextResponse.json({
      requiresVerification: true,
      email: user.email,
      ...(mailResult.devMode && process.env.NODE_ENV !== "production" ? { devOtp: otpCode } : {}),
    });
  } catch (err) {
    console.error("Register error:", err);
    const code = (err as { code?: string })?.code;
    return NextResponse.json(
      { error: code ? `Registration failed (${code})` : "Registration failed" },
      { status: 500 }
    );
  }
}
