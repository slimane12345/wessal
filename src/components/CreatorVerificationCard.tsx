"use client";

import React, { useEffect, useState } from "react";
import {
  BadgeCheck,
  ShieldCheck,
  Upload,
  FileText,
  Clock,
  AlertTriangle,
  Copy,
  Check,
} from "lucide-react";
import { useLang } from "./LanguageProvider";

interface VerificationState {
  verificationStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  verificationCode: string;
  cinDocPath: string | null;
  analyticsDocPath: string | null;
  verificationNote: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  youtubeUrl: string | null;
  phone: string | null;
  bankName: string | null;
  rib: string | null;
}

export default function CreatorVerificationCard({
  onSubmitted,
}: {
  onSubmitted?: (msg: string) => void;
}) {
  const { lang } = useLang();
  const [data, setData] = useState<VerificationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [openForm, setOpenForm] = useState(false);

  const [cinKey, setCinKey] = useState("");
  const [analyticsKey, setAnalyticsKey] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [tiktokUrl, setTiktokUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [bankName, setBankName] = useState("");
  const [rib, setRib] = useState("");

  const [uploadingCin, setUploadingCin] = useState(false);
  const [uploadingAnalytics, setUploadingAnalytics] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const res = await fetch("/api/verification", { cache: "no-store" });
      if (res.ok) {
        const d: VerificationState = await res.json();
        setData(d);
        setCinKey(d.cinDocPath || "");
        setAnalyticsKey(d.analyticsDocPath || "");
        setInstagramUrl(d.instagramUrl || "");
        setTiktokUrl(d.tiktokUrl || "");
        setYoutubeUrl(d.youtubeUrl || "");
        setPhone(d.phone || "");
        setBankName(d.bankName || "");
        setRib(d.rib || "");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const uploadKyc = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/verification/upload", { method: "POST", body: fd });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error || (lang === "ar" ? "فشل رفع الوثيقة" : "Échec du téléversement"));
      return null;
    }
    return d.fileKey || null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!cinKey) {
      setError(
        lang === "ar"
          ? "يرجى رفع صورة البطاقة الوطنية (CIN) أولاً."
          : "Veuillez téléverser votre carte nationale (CIN) d'abord."
      );
      return;
    }
    if (!instagramUrl.trim() && !tiktokUrl.trim() && !youtubeUrl.trim()) {
      setError(
        lang === "ar"
          ? "يرجى إضافة رابط حساب واحد على الأقل (TikTok أو Instagram أو YouTube)."
          : "Veuillez renseigner au moins un lien social (TikTok, Instagram ou YouTube)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cinDocPath: cinKey,
          analyticsDocPath: analyticsKey || undefined,
          instagramUrl,
          tiktokUrl,
          youtubeUrl,
          phone,
          bankName,
          rib,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Submission failed");
        return;
      }
      setOpenForm(false);
      await load();
      onSubmitted?.(
        lang === "ar"
          ? "تم إرسال ملف التوثيق بنجاح! سيقوم الأدمن بمراجعته قريباً."
          : "Dossier de vérification envoyé ! L'admin le vérifiera rapidement."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = () => {
    if (!data?.verificationCode) return;
    navigator.clipboard?.writeText(data.verificationCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading || !data) return null;

  if (data.verificationStatus === "APPROVED") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <BadgeCheck className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-emerald-950">
              {lang === "ar" ? "حسابك موثّق بالكامل على وصال" : "Votre compte est vérifié sur Wessal"}
            </h3>
            <p className="text-xs text-emerald-800">
              {lang === "ar"
                ? "تظهر شارة التوثيق على بروفايلك مما يزيد ثقة البراندات وفرص قبولك في الحملات."
                : "Le badge vérifié est actif sur votre profil, renforçant la confiance des marques."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              data.verificationStatus === "PENDING"
                ? "bg-amber-100 text-amber-700"
                : data.verificationStatus === "REJECTED"
                ? "bg-rose-100 text-rose-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {data.verificationStatus === "PENDING" ? (
              <Clock className="h-5 w-5" />
            ) : data.verificationStatus === "REJECTED" ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {data.verificationStatus === "PENDING"
                ? lang === "ar"
                  ? "طلب التوثيق قيد المراجعة من الإدارة"
                  : "Demande de vérification en cours d'examen"
                : data.verificationStatus === "REJECTED"
                ? lang === "ar"
                  ? "تم رفض طلب التوثيق — يرجى التصحيح وإعادة الإرسال"
                  : "Demande refusée — veuillez corriger et renvoyer"
                : lang === "ar"
                ? "وثّق حسابك كصانع محتوى (شارة التوثيق)"
                : "Faites vérifier votre compte créateur"}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {data.verificationStatus === "PENDING"
                ? lang === "ar"
                  ? "لقد استلمنا وثائقك (CIN وحساباتك). سيصلك إشعار فور انتهاء المراجعة."
                  : "Nous avons bien reçu votre dossier (CIN + réseaux). Vous serez notifié dès validation."
                : data.verificationStatus === "REJECTED" && data.verificationNote
                ? `${lang === "ar" ? "السبب:" : "Motif :"} ${data.verificationNote}`
                : lang === "ar"
                ? "أرسل صورة البطاقة الوطنية (CIN) وروابط حساباتك لإثبات هويتك وزيادة مبيعاتك."
                : "Soumettez votre CIN et vos liens sociaux pour prouver votre identité et rassurer les marques."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpenForm(!openForm)}
          className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          {openForm
            ? lang === "ar"
              ? "إغلاق النموذج"
              : "Fermer"
            : data.verificationStatus === "PENDING"
            ? lang === "ar"
              ? "تحديث الملف المرسل"
              : "Modifier mon dossier"
            : lang === "ar"
            ? "تقديم طلب التوثيق"
            : "Demander la vérification"}
        </button>
      </div>

      {openForm && (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
          {/* Bio Verification Code */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-indigo-950">
                  {lang === "ar"
                    ? "رمز إثبات ملكية الحساب (ضعه مؤقتاً في البايو على TikTok أو Instagram):"
                    : "Code de vérification (placez-le temporairement dans votre bio TikTok/Instagram) :"}
                </div>
                <div className="mt-1 font-mono text-base font-extrabold tracking-wider text-indigo-700">
                  {data.verificationCode}
                </div>
              </div>
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied
                  ? lang === "ar"
                    ? "تم النسخ"
                    : "Copié"
                  : lang === "ar"
                  ? "نسخ الرمز"
                  : "Copier"}
              </button>
            </div>
          </div>

          {/* Private KYC Uploads */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === "ar"
                  ? "صورة البطاقة الوطنية (CIN) — سرية ولا يراها إلا الأدمن *"
                  : "Carte Nationale (CIN) — confidentiel, visible par l'admin uniquement *"}
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40">
                <Upload className="h-5 w-5 text-emerald-600" />
                <span className="mt-1 text-xs font-bold text-slate-700">
                  {uploadingCin
                    ? lang === "ar"
                      ? "جاري الرفع الآمن..."
                      : "Téléversement sécurisé..."
                    : lang === "ar"
                    ? "رفع صورة CIN أو PDF"
                    : "Téléverser CIN (Image/PDF)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  disabled={uploadingCin}
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setError("");
                    setUploadingCin(true);
                    const key = await uploadKyc(file);
                    if (key) setCinKey(key);
                    setUploadingCin(false);
                  }}
                />
              </label>
              {cinKey && (
                <a
                  href={`/api/verification/file/${cinKey}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {lang === "ar" ? "تم رفع CIN بنجاح (معاينة)" : "CIN téléversée (Voir)"}
                </a>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === "ar"
                  ? "لقطة شاشة لإحصائيات الحساب (Insights / Analytics) — اختياري"
                  : "Capture d'écran des statistiques (Insights) — optionnel"}
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40">
                <Upload className="h-5 w-5 text-indigo-600" />
                <span className="mt-1 text-xs font-bold text-slate-700">
                  {uploadingAnalytics
                    ? lang === "ar"
                      ? "جاري الرفع..."
                      : "Téléversement..."
                    : lang === "ar"
                    ? "رفع لقطة الإحصائيات"
                    : "Téléverser capture Insights"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  disabled={uploadingAnalytics}
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setError("");
                    setUploadingAnalytics(true);
                    const key = await uploadKyc(file);
                    if (key) setAnalyticsKey(key);
                    setUploadingAnalytics(false);
                  }}
                />
              </label>
              {analyticsKey && (
                <a
                  href={`/api/verification/file/${analyticsKey}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-indigo-700 underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {lang === "ar" ? "تم رفع الإحصائيات (معاينة)" : "Insights téléversés (Voir)"}
                </a>
              )}
            </div>
          </div>

          {/* Social URLs & Contact */}
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={tiktokUrl}
              onChange={(e) => setTiktokUrl(e.target.value)}
              placeholder="https://tiktok.com/@username"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/username"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/@channel"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={lang === "ar" ? "رقم واتساب (+212...)" : "WhatsApp (+212...)"}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder={lang === "ar" ? "البنك (CIH / Attijari...)" : "Banque (CIH, Attijari...)"}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={rib}
              onChange={(e) => setRib(e.target.value)}
              placeholder="RIB (24 chiffres)"
              className="rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || uploadingCin || uploadingAnalytics}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting
                ? "..."
                : lang === "ar"
                ? "إرسال ملف التوثيق للمراجعة"
                : "Envoyer le dossier de vérification"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
