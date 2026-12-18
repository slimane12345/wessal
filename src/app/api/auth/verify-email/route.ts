import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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
