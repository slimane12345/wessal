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

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const safeRole = role === "CREATOR" ? "CREATOR" : "BRAND";
    const passwordHash = await bcrypt.hash(password, 10);
    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash("sha256").update(otpCode).digest("hex");
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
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
      const baseHandle = name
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
        },
      });
    }

    const mailResult = await sendVerificationOtpEmail(user.email, user.name, otpCode);

    return NextResponse.json({
      requiresVerification: true,
      email: user.email,
      ...(mailResult.devMode && process.env.NODE_ENV !== "production" ? { devOtp: otpCode } : {}),
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
