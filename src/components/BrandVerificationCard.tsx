"use client";

import React, { useEffect, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Upload,
  FileText,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { useLang } from "./LanguageProvider";

interface BrandVerificationState {
  brandVerificationStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  companyName: string | null;
  brandIceNumber: string | null;
  brandWebsiteUrl: string | null;
  brandDocPath: string | null;
  brandVerificationNote: string | null;
  phone: string | null;
}

export default function BrandVerificationCard({
  onSubmitted,
}: {
  onSubmitted?: (msg: string) => void;
}) {
  const { lang } = useLang();
  const [data, setData] = useState<BrandVerificationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [openForm, setOpenForm] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [iceNumber, setIceNumber] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [docKey, setDocKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const res = await fetch("/api/verification/brand", { cache: "no-store" });
      if (res.ok) {
        const d: BrandVerificationState = await res.json();
        setData(d);
        setCompanyName(d.companyName || "");
        setIceNumber(d.brandIceNumber || "");
        setWebsiteUrl(d.brandWebsiteUrl || "");
        setPhone(d.phone || "");
        setDocKey(d.brandDocPath || "");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const uploadDoc = async (file: File): Promise<string | null> => {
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
    if (!docKey) {
      setError(
        lang === "ar"
          ? "يرجى رفع صورة البطاقة الوطنية (CIN) أو السجل التجاري / المقاول الذاتي."
          : "Veuillez téléverser votre CIN, carte Auto-Entrepreneur ou RC."
      );
      return;
    }
    if (!websiteUrl.trim()) {
      setError(
        lang === "ar"
          ? "يرجى إدخال رابط المتجر أو صفحة البراند الرسمية."
          : "Veuillez indiquer le lien de votre boutique ou page officielle."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/verification/brand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          brandIceNumber: iceNumber,
          brandWebsiteUrl: websiteUrl,
          brandDocPath: docKey,
          phone,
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
          ? "تم إرسال ملف توثيق البراند بنجاح! ستراجعه الإدارة قريباً."
          : "Dossier de vérification marque envoyé ! L'admin le vérifiera rapidement."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) return null;

  if (data.brandVerificationStatus === "APPROVED") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <BadgeCheck className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-emerald-950">
              {lang === "ar"
                ? "حساب براندك موثّق بالكامل على وصال"
                : "Votre compte marque est vérifié sur Wessal"}
            </h3>
            <p className="text-xs text-emerald-800">
              {lang === "ar"
                ? "تظهر شارة (براند موثّق) في حملاتك وطلباتك مما يجذب أفضل المؤثرين بسرعة."
                : "Le badge Marque Vérifiée s'affiche sur vos campagnes et attire les meilleurs créateurs."}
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
              data.brandVerificationStatus === "PENDING"
                ? "bg-amber-100 text-amber-700"
                : data.brandVerificationStatus === "REJECTED"
                ? "bg-rose-100 text-rose-700"
                : "bg-indigo-100 text-indigo-700"
            }`}
          >
            {data.brandVerificationStatus === "PENDING" ? (
              <Clock className="h-5 w-5" />
            ) : data.brandVerificationStatus === "REJECTED" ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <Building2 className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {data.brandVerificationStatus === "PENDING"
                ? lang === "ar"
                  ? "طلب توثيق البراند قيد المراجعة"
                  : "Vérification de votre marque en cours"
                : data.brandVerificationStatus === "REJECTED"
                ? lang === "ar"
                  ? "تم رفض طلب توثيق البراند — يرجى التصحيح"
                  : "Demande refusée — veuillez corriger"
                : lang === "ar"
                ? "وثّق حساب براندك / متجرك (شارة براند موثّق)"
                : "Faites vérifier votre marque / boutique"}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {data.brandVerificationStatus === "PENDING"
                ? lang === "ar"
                  ? "استلمنا ملفك بنجاح وسيصلك إشعار فور مصادقة الإدارة."
                  : "Votre dossier a bien été reçu. Vous serez notifié dès validation."
                : data.brandVerificationStatus === "REJECTED" && data.brandVerificationNote
                ? `${lang === "ar" ? "السبب:" : "Motif :"} ${data.brandVerificationNote}`
                : lang === "ar"
                ? "ارفع CIN أو بطاقة المقاول الذاتي / السجل التجاري مع رابط متجرك لرفع ثقة المؤثرين."
                : "Soumettez votre CIN / RC / Auto-Entrepreneur et le lien de votre boutique pour rassurer les créateurs."}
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
              ? "إغلاق"
              : "Fermer"
            : data.brandVerificationStatus === "PENDING"
            ? lang === "ar"
              ? "تحديث الملف"
              : "Modifier le dossier"
            : lang === "ar"
            ? "تقديم طلب توثيق البراند"
            : "Vérifier ma marque"}
        </button>
      </div>

      {openForm && (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === "ar" ? "اسم البراند / الشركة *" : "Nom de la marque / Société *"}
              </label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === "ar" ? "رقم ICE (اختياري للشركات)" : "Numéro ICE (optionnel)"}
              </label>
              <input
                value={iceNumber}
                onChange={(e) => setIceNumber(e.target.value)}
                placeholder="001234567000089"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === "ar"
                  ? "رابط المتجر الإلكتروني أو صفحة Instagram / Facebook *"
                  : "Lien boutique ou page Instagram / Facebook *"}
              </label>
              <input
                required
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://mybrand.ma أو https://instagram.com/..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === "ar" ? "رقم واتساب المهني" : "WhatsApp professionnel"}
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+212 6..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {lang === "ar"
                ? "وثيقة الإثبات (CIN / بطاقة المقاول الذاتي / السجل التجاري RC) — سرية ولا يراها إلا الأدمن *"
                : "Justificatif (CIN / Auto-Entrepreneur / RC) — confidentiel, visible par l'admin *"}
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40">
              <Upload className="h-5 w-5 text-emerald-600" />
              <span className="mt-1 text-xs font-bold text-slate-700">
                {uploading
                  ? lang === "ar"
                    ? "جاري الرفع الآمن..."
                    : "Téléversement sécurisé..."
                  : lang === "ar"
                  ? "رفع صورة أو PDF (بحد أقصى 10MB)"
                  : "Téléverser Image ou PDF (max 10 Mo)"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                disabled={uploading}
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setError("");
                  setUploading(true);
                  const key = await uploadDoc(f);
                  if (key) setDocKey(key);
                  setUploading(false);
                }}
              />
            </label>
            {docKey && (
              <a
                href={`/api/verification/file/${docKey}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 underline"
              >
                <FileText className="h-3.5 w-3.5" />
                {lang === "ar" ? "تم رفع الوثيقة بنجاح (معاينة)" : "Document téléversé (Voir)"}
              </a>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || uploading}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting
                ? "..."
                : lang === "ar"
                ? "إرسال ملف توثيق البراند للمراجعة"
                : "Envoyer le dossier de vérification"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
