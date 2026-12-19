import nodemailer from "nodemailer";

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  const user = process.env.SMTP_USER!.trim().replace(/^["']|["']$/g, "");
  const pass = process.env.SMTP_PASS!.replace(/[\s"']/g, "");
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST.trim(),
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: { user, pass },
    });
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export async function sendVerificationOtpEmail(
  to: string,
  name: string,
  otpCode: string
): Promise<{ sent: boolean; devMode?: boolean }> {
  if (!isSmtpConfigured()) {
    console.log(`[Wessal OTP - Dev Mode] ${to} -> ${otpCode}`);
    return { sent: false, devMode: true };
  }

  const from = process.env.SMTP_FROM || `Wessal <${process.env.SMTP_USER}>`;
  const transporter = getTransporter();

  await transporter.sendMail({
    from,
    to,
    subject: `رمز تأكيد حسابك على وصال: ${otpCode} | Code de vérification Wessal`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0f172a 0%, #6d28d9 100%); color: #ffffff; padding: 20px 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px;">WESSAL | وصال</h1>
          <p style="margin: 6px 0 0; font-size: 12px; color: #a3e635; font-weight: bold;">كنربطو الإبداع بالفرص • wessall.online</p>
        </div>
        <div style="padding: 24px; background: #ffffff; color: #0f172a; direction: rtl; text-align: right;">
          <p style="margin: 0 0 12px; font-size: 14px;">مرحباً <strong>${name}</strong>،</p>
          <p style="margin: 0 0 16px; font-size: 13px; color: #475569;">
            شكراً لتسجيلك في منصة وصال. لإتمام إنشاء حسابك وتأكيد بريدك الإلكتروني، أدخل الرمز التالي:
          </p>
          <div style="background: #f5f3ff; border: 1px dashed #6d28d9; border-radius: 12px; padding: 16px; text-align: center; margin: 16px 0;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #6d28d9; font-family: monospace;">${otpCode}</span>
          </div>
          <p style="margin: 0 0 16px; font-size: 12px; color: #64748b;">
            هذا الرمز صالح لمدة <strong>15 دقيقة</strong> فقط. إذا لم تقم بإنشاء حساب على وصال، يمكنك تجاهل هذه الرسالة.
          </p>
          <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 16px 0;" />
          <p style="margin: 0; font-size: 12px; color: #64748b; direction: ltr; text-align: left;">
            Bonjour <strong>${name}</strong>, votre code de vérification Wessal est <strong>${otpCode}</strong> (valable 15 minutes).
          </p>
        </div>
      </div>
    `,
  });

  return { sent: true };
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string
): Promise<{ sent: boolean; devMode?: boolean }> {
  if (!isSmtpConfigured()) {
    console.log(`[Wessal Password Reset - Dev Mode] ${to} -> ${resetUrl}`);
    return { sent: false, devMode: true };
  }

  const from = process.env.SMTP_FROM || `Wessal <${process.env.SMTP_USER}>`;
  const transporter = getTransporter();

  await transporter.sendMail({
    from,
    to,
    subject: "استعادة كلمة المرور على وصال | Réinitialisation mot de passe Wessal",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0f172a 0%, #6d28d9 100%); color: #ffffff; padding: 20px 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px;">WESSAL | وصال</h1>
        </div>
        <div style="padding: 24px; background: #ffffff; color: #0f172a; direction: rtl; text-align: right;">
          <p style="margin: 0 0 12px; font-size: 14px;">طلبت استعادة كلمة المرور لحسابك على منصة وصال.</p>
          <p style="margin: 0 0 18px; font-size: 13px; color: #475569;">اضغط على الزر أدناه لتعيين كلمة مرور جديدة (الرابط صالح لمدة ساعة واحدة):</p>
          <div style="text-align: center; margin: 20px 0;">
            <a href="${resetUrl}" style="display: inline-block; background: #6d28d9; color: #ffffff; text-decoration: none; font-weight: bold; padding: 12px 24px; border-radius: 10px; font-size: 14px;">
              تعيين كلمة مرور جديدة / Réinitialiser
            </a>
          </div>
          <p style="margin: 0; font-size: 11px; color: #94a3b8; word-break: break-all; direction: ltr; text-align: left;">
            ${resetUrl}
          </p>
        </div>
      </div>
    `,
  });

  return { sent: true };
}
