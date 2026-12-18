import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, isValidEmail } from "@/lib/rate-limit";
import { sendVerificationOtpEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { email } = await req.json();
    const normalizedEmail = typeof email === "string" ? email.toLowerCase().trim() : "";

    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    const rl = checkRateLimit(`resend-otp:${ip}:${normalizedEmail}`, 4, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Please wait ${rl.retryAfterSec}s before requesting a new code.` },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, email: true, emailVerified: true },
    });

    if (!user || user.emailVerified) {
      return NextResponse.json({ ok: true });
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash("sha256").update(otpCode).digest("hex");
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailOtpHash: otpHash,
        emailOtpExpiry: otpExpiry,
      },
    });

    let mailResult: { sent: boolean; devMode?: boolean };
    try {
      mailResult = await sendVerificationOtpEmail(user.email, user.name, otpCode);
    } catch (mailErr) {
      console.error("Resend OTP SMTP error:", mailErr);
      const detail = mailErr instanceof Error ? mailErr.message : "Email delivery error";
      return NextResponse.json(
        { error: `تعذر إرسال رمز التأكيد للبريد الإلكتروني (${detail})` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      ...(mailResult.devMode && process.env.NODE_ENV !== "production" ? { devOtp: otpCode } : {}),
    });
  } catch (err) {
    console.error("Resend OTP error:", err);
    return NextResponse.json({ error: "Failed to resend verification code" }, { status: 500 });
  }
}
