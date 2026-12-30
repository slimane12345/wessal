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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeSafeHref(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export interface CampaignEmailInput {
  to: string;
  recipientName: string;
  subject: string;
  headline?: string;
  body: string;
  ctaText?: string;
  ctaUrl?: string;
}

export async function sendPromotionalCampaignEmail(
  input: CampaignEmailInput
): Promise<{ sent: boolean; devMode?: boolean }> {
  const safeName = input.recipientName || "عضو وصال";
  const personalizedSubject = input.subject.replace(/\{name\}/gi, safeName).trim();
  const personalizedHeadline = (input.headline || "").replace(/\{name\}/gi, safeName).trim();
  const personalizedBody = input.body.replace(/\{name\}/gi, safeName).trim();
  const safeCtaUrl = sanitizeSafeHref(input.ctaUrl);
  const safeCtaText = (input.ctaText || "").trim();

  if (!isSmtpConfigured()) {
    console.log(`[Wessal Campaign Email - Dev Mode] ${input.to} -> ${personalizedSubject}`);
    return { sent: false, devMode: true };
  }

  const from = process.env.SMTP_FROM || `Wessal <${process.env.SMTP_USER}>`;
  const transporter = getTransporter();

  const bodyHtml = escapeHtml(personalizedBody).replace(/\r?\n/g, "<br/>");
  const headlineHtml = personalizedHeadline
    ? `<h2 style="margin: 0 0 14px; font-size: 19px; color: #0f172a; line-height: 1.4;">${escapeHtml(personalizedHeadline)}</h2>`
    : "";
  const ctaHtml =
    safeCtaUrl && safeCtaText
      ? `<div style="text-align: center; margin: 26px 0 10px;">
           <a href="${escapeHtml(safeCtaUrl)}" style="display: inline-block; background: #6d28d9; color: #ffffff; text-decoration: none; font-weight: 800; padding: 13px 28px; border-radius: 12px; font-size: 14px;">
             ${escapeHtml(safeCtaText)}
           </a>
         </div>`
      : "";

  await transporter.sendMail({
    from,
    to: input.to,
    subject: personalizedSubject,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 18px; overflow: hidden; background: #ffffff;">
        <div style="background: linear-gradient(135deg, #0f172a 0%, #3b0764 55%, #6d28d9 100%); color: #ffffff; padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 22px; letter-spacing: 0.5px;">WESSAL | وصال</h1>
          <p style="margin: 6px 0 0; font-size: 12px; color: #a3e635; font-weight: bold;">كنربطو الإبداع بالفرص • wessall.online</p>
        </div>
        <div style="padding: 28px 26px; background: #ffffff; color: #1e293b; direction: rtl; text-align: right; line-height: 1.8;">
          ${headlineHtml}
          <div style="font-size: 14px; color: #334155;">${bodyHtml}</div>
          ${ctaHtml}
        </div>
        <div style="padding: 16px 24px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; direction: rtl;">
          <p style="margin: 0; font-size: 11px; color: #64748b;">
            وصلتك هذه الرسالة لأنك مسجل في منصة <strong>وصال (wessall.online)</strong>.
          </p>
        </div>
      </div>
    `,
  });

  return { sent: true };
}
