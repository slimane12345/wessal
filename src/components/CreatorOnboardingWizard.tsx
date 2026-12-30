"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Camera,
  Video,
  PackagePlus,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Upload,
  Plus,
  Trash2,
  Play,
  ExternalLink,
  ShieldCheck,
  X,
  Rocket,
  Wand2,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import type { AuthUser } from "@/components/AuthProvider";
import { CONTENT_TYPES, NICHES, formatMAD } from "@/lib/constants";
import { uploadPublicAsset } from "@/lib/client-upload";

interface PortfolioItem {
  title: string;
  platform: string;
  views: string;
  mediaUrl?: string;
}

interface CreatorOnboardingWizardProps {
  user: AuthUser;
  onClose: () => void;
  onUpdated: (msg?: string) => Promise<void> | void;
  onGoToProfile: () => void;
}

const BIO_TEMPLATES = {
  ar: [
    "صانع محتوى UGC مغربي متخصص في فيديوهات إعلانية عفوية عالية التحويل لمتاجر التجارة الإلكترونية والبراندات.",
    "مبدعة محتوى في الجمال والموضة ولايف ستايل — أقدّم فيديوهات ريلز وتيك توك جذابة بالدارجة والعربية والفرنسية.",
    "أصوّر فيديوهات مراجعة وتجربة منتجات حقيقية (Unboxing & Reviews) تساعد البراندات على مضاعفة المبيعات.",
  ],
  fr: [
    "Créateur UGC marocain spécialisé dans les vidéos publicitaires authentiques à forte conversion pour marques e-commerce.",
    "Créatrice beauté, mode & lifestyle — je réalise des Reels et TikTok naturels en darija, arabe et français.",
    "Spécialiste unboxing & tests produits face caméra pour booster la confiance et vos ventes.",
  ],
};

const PACKAGE_TEMPLATES = [
  {
    titleAr: "فيديو UGC إعلاني (30-60 ثانية)",
    titleFr: "Vidéo UGC Ads (30-60s)",
    descAr: "فيديو عمودي جاهز للإعلانات الممولة مع خطاف قوي (Hook) ومونتاج احترافي وترجمة.",
    descFr: "Vidéo verticale prête pour Ads avec hook percutant, montage dynamique et sous-titres.",
    platform: "UGC_VIDEO",
    price: "350",
    days: "3",
  },
  {
    titleAr: "فيديو TikTok + نشر على حسابي",
    titleFr: "Vidéo TikTok + Publication",
    descAr: "تصوير ومونتاج فيديو إبداعي متوافق مع الترند ونشره مباشرة على حسابي في تيك توك.",
    descFr: "Tournage, montage tendance et publication directe sur mon compte TikTok.",
    platform: "TIKTOK",
    price: "500",
    days: "3",
  },
  {
    titleAr: "باقة 3 فيديوهات إعلانية متكاملة",
    titleFr: "Pack 3 Vidéos Ads",
    descAr: "3 زوايا تسويقية مختلفة (Hook Testing) لرفع نتائج حملاتك الإعلانية على Meta و TikTok.",
    descFr: "3 angles marketing différents pour tester et scaler vos campagnes Meta & TikTok.",
    platform: "UGC_VIDEO",
    price: "900",
    days: "5",
  },
];

function parsePortfolioList(json?: string): PortfolioItem[] {
  try {
    const parsed = JSON.parse(json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function CreatorOnboardingWizard({
  user,
  onClose,
  onUpdated,
  onGoToProfile,
}: CreatorOnboardingWizardProps) {
  const { lang } = useLang();
  const cp = user.creatorProfile;

  const initialPortfolio = useMemo(() => parsePortfolioList(cp?.portfolioJson), [cp?.portfolioJson]);
  const packagesCount = cp?.packages?.length ?? 0;

  // Determine the first incomplete step so returning users jump straight where needed
  const initialStep = useMemo(() => {
    if (!user.avatarUrl) return 1;
    if (initialPortfolio.length === 0) return 2;
    if (packagesCount === 0) return 3;
    return 1;
  }, [user.avatarUrl, initialPortfolio.length, packagesCount]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialStep as 1 | 2 | 3 | 4);

  // Step 1: Avatar, Bio, Niche & Socials
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [bioAr, setBioAr] = useState(cp?.bioAr || "");
  const [bioFr, setBioFr] = useState(cp?.bioFr || "");
  const [niche, setNiche] = useState(cp?.niche || NICHES[0].id);
  const [instagramUrl, setInstagramUrl] = useState(cp?.instagramUrl || "");
  const [tiktokUrl, setTiktokUrl] = useState(cp?.tiktokUrl || "");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [savingStep1, setSavingStep1] = useState(false);

  // Step 2: Portfolio Videos (auto-saved immediately to DB!)
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(initialPortfolio);
  const [vidTitle, setVidTitle] = useState("");
  const [vidPlatform, setVidPlatform] = useState("TikTok");
  const [vidUrl, setVidUrl] = useState("");
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaProgress, setMediaProgress] = useState(0);
  const [savingPortfolio, setSavingPortfolio] = useState(false);

  // Step 3: First Package
  const [pkgTitleAr, setPkgTitleAr] = useState(PACKAGE_TEMPLATES[0].titleAr);
  const [pkgTitleFr, setPkgTitleFr] = useState(PACKAGE_TEMPLATES[0].titleFr);
  const [pkgDescAr, setPkgDescAr] = useState(PACKAGE_TEMPLATES[0].descAr);
  const [pkgPlatform, setPkgPlatform] = useState(PACKAGE_TEMPLATES[0].platform);
  const [pkgPrice, setPkgPrice] = useState(PACKAGE_TEMPLATES[0].price);
  const [pkgDays, setPkgDays] = useState(PACKAGE_TEMPLATES[0].days);
  const [savingPkg, setSavingPkg] = useState(false);

  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const flashStatus = (msg: string) => {
    setErrorMsg("");
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3000);
  };

  const patchProfile = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to save");
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setErrorMsg("");
    setAvatarUploading(true);
    try {
      const result = await uploadPublicAsset(file, "avatars");
      if (!result.url) {
        setErrorMsg(result.error || (lang === "ar" ? "فشل رفع الصورة" : "Échec de l'envoi"));
        return;
      }
      setAvatarUrl(result.url);
      await patchProfile({ avatarUrl: result.url });
      await onUpdated();
      flashStatus(lang === "ar" ? "✅ تم رفع وحفظ صورتك الشخصية تلقائياً!" : "✅ Photo enregistrée automatiquement !");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSaveStep1 = async () => {
    setErrorMsg("");
    setSavingStep1(true);
    try {
      await patchProfile({
        avatarUrl,
        bioAr: bioAr.trim(),
        bioFr: bioFr.trim() || bioAr.trim(),
        niche,
        instagramUrl: instagramUrl.trim(),
        tiktokUrl: tiktokUrl.trim(),
      });
      await onUpdated();
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingStep1(false);
    }
  };

  const savePortfolioArray = async (next: PortfolioItem[], successLabel: string) => {
    setSavingPortfolio(true);
    try {
      await patchProfile({ portfolio: next });
      setPortfolio(next);
      await onUpdated();
      flashStatus(successLabel);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSavingPortfolio(false);
    }
  };

  const handleVideoFileUpload = async (file: File) => {
    setErrorMsg("");
    setMediaUploading(true);
    setMediaProgress(0);
    try {
      const result = await uploadPublicAsset(file, "deliverables", setMediaProgress);
      if (!result.url) {
        setErrorMsg(result.error || (lang === "ar" ? "فشل رفع الفيديو" : "Échec du téléversement"));
        return;
      }
      const autoTitle =
        vidTitle.trim() ||
        (lang === "ar" ? `عمل فيديو ${portfolio.length + 1}` : `Vidéo portfolio ${portfolio.length + 1}`);
      const nextItem: PortfolioItem = {
        title: autoTitle,
        platform: vidPlatform,
        views: "New",
        mediaUrl: result.url,
      };
      const nextList = [...portfolio, nextItem];
      await savePortfolioArray(
        nextList,
        lang === "ar" ? "✅ تم رفع وحفظ الفيديو في البورتفوليو تلقائياً!" : "✅ Vidéo ajoutée et sauvegardée !"
      );
      setVidTitle("");
      setVidUrl("");
    } finally {
      setMediaUploading(false);
      setMediaProgress(0);
    }
  };

  const handleAddVideoByLink = async () => {
    if (!vidUrl.trim()) return;
    setErrorMsg("");
    const autoTitle =
      vidTitle.trim() ||
      (lang === "ar" ? `عمل فيديو ${portfolio.length + 1}` : `Vidéo portfolio ${portfolio.length + 1}`);
    const nextList: PortfolioItem[] = [
      ...portfolio,
      {
        title: autoTitle,
        platform: vidPlatform,
        views: "New",
        mediaUrl: vidUrl.trim(),
      },
    ];
    await savePortfolioArray(
      nextList,
      lang === "ar" ? "✅ تم إضافة وحفظ الرابط في البورتفوليو!" : "✅ Lien ajouté et sauvegardé !"
    );
    setVidTitle("");
    setVidUrl("");
  };

  const handleRemovePortfolioItem = async (idx: number) => {
    const nextList = portfolio.filter((_, i) => i !== idx);
    await savePortfolioArray(
      nextList,
      lang === "ar" ? "تم حذف العمل." : "Élément supprimé."
    );
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgTitleAr.trim() || Number(pkgPrice) <= 0) return;
    setErrorMsg("");
    setSavingPkg(true);
    try {
      const res = await fetch("/api/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleAr: pkgTitleAr.trim(),
          titleFr: pkgTitleFr.trim() || pkgTitleAr.trim(),
          descriptionAr: pkgDescAr.trim(),
          descriptionFr: pkgDescAr.trim(),
          platform: pkgPlatform,
          price: Number(pkgPrice),
          deliveryDays: Number(pkgDays) || 3,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d.error || "Failed to create package");
        return;
      }
      await onUpdated(
        lang === "ar" ? "🎉 تم إنشاء باقتك الأولى وتجهيز ملفك بنجاح!" : "🎉 Premier pack créé avec succès !"
      );
      setStep(4);
    } finally {
      setSavingPkg(false);
    }
  };

  const stepMeta = [
    {
      num: 1,
      icon: Camera,
      ar: "الصورة والنبذة",
      fr: "Photo & Bio",
      done: Boolean(avatarUrl),
    },
    {
      num: 2,
      icon: Video,
      ar: "فيديوهات الأعمال",
      fr: "Vidéos",
      done: portfolio.length > 0,
    },
    {
      num: 3,
      icon: PackagePlus,
      ar: "أول باقة",
      fr: "1er Pack",
      done: packagesCount > 0,
    },
  ];

  const isRtl = lang === "ar";
  const NextIcon = isRtl ? ArrowLeft : ArrowRight;
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/80 p-3 backdrop-blur-sm sm:p-5">
      <div className="relative flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-violet-300/30 bg-white shadow-2xl">
        {/* Top Gradient Header */}
        <div className="relative bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#6D28D9] px-5 py-5 text-white sm:px-7">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(163,230,53,0.18),transparent_55%)]" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635] px-2.5 py-0.5 text-[11px] font-black text-slate-950">
                <Rocket className="h-3.5 w-3.5" />
                {lang === "ar" ? "إعداد سريع في دقيقتين" : "Configuration rapide (2 min)"}
              </div>
              <h2 className="mt-2 text-lg font-extrabold sm:text-xl">
                {step === 4
                  ? lang === "ar"
                    ? "🎉 مبروك! ملفك جاهز لاستقبال البراندات"
                    : "🎉 Bravo ! Votre profil est prêt"
                  : lang === "ar"
                  ? `أهلاً ${user.name}! لنجهّز ملفك الاحترافي`
                  : `Bienvenue ${user.name} ! Préparons votre profil`}
              </h2>
              <p className="mt-0.5 text-xs text-violet-100/90">
                {step === 4
                  ? lang === "ar"
                    ? "أصبح ملفك يظهر بشكل احترافي للبراندات والمعلنين على وصال."
                    : "Les marques peuvent désormais découvrir vos vidéos et réserver vos packs."
                  : lang === "ar"
                  ? "الصورة + فيديو واحد + باقة واحدة = فرصتك الحقيقية للحصول على أول طلب مدفوع."
                  : "1 photo + 1 vidéo + 1 pack = votre meilleure chance de décrocher une commande."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white"
              title={lang === "ar" ? "لاحقاً" : "Plus tard"}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Stepper */}
          {step !== 4 && (
            <div className="relative mt-5 grid grid-cols-3 gap-2">
              {stepMeta.map((s) => {
                const Icon = s.icon;
                const active = step === s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setStep(s.num as 1 | 2 | 3)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-bold transition sm:text-xs ${
                      active
                        ? "bg-white text-[#0F172A] shadow-md"
                        : s.done
                        ? "bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-300/40"
                        : "bg-white/10 text-violet-100/80 hover:bg-white/15"
                    }`}
                  >
                    {s.done && !active ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#A3E635]" />
                    ) : (
                      <Icon className="h-3.5 w-3.5" />
                    )}
                    <span className="truncate">
                      {s.num}. {lang === "ar" ? s.ar : s.fr}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
              {statusMsg}
            </div>
          )}

          {/* STEP 1: AVATAR & BIO */}
          {step === 1 && (
            <div className="space-y-5">
              {/* Avatar Upload */}
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-violet-300 bg-violet-50/50 p-5 text-center sm:flex-row sm:text-start">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user.name}
                    className="h-24 w-24 shrink-0 rounded-2xl border-4 border-white object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-[#6D28D9] to-[#0F172A] text-3xl font-black text-[#A3E635] shadow-md">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                )}

                <div className="flex-1">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {lang === "ar" ? "صورتك الشخصية الاحترافية *" : "Votre photo de profil pro *"}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {lang === "ar"
                      ? "الصناع الذين يضيفون صورة واضحة يحصلون على ثقة وطلبات أكثر بـ 3 مرات. تُحفظ الصورة تلقائياً فور رفعها!"
                      : "Les créateurs avec photo reçoivent 3x plus de demandes. Sauvegarde automatique instantanée !"}
                  </p>
                  <div className="mt-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-violet-800">
                      <Upload className="h-4 w-4 text-[#A3E635]" />
                      {avatarUploading
                        ? lang === "ar"
                          ? "جاري رفع الصورة..."
                          : "Téléversement..."
                        : avatarUrl
                        ? lang === "ar"
                          ? "تغيير الصورة الشخصية"
                          : "Changer la photo"
                        : lang === "ar"
                        ? "ارفع صورتك الآن"
                        : "Ajouter ma photo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={avatarUploading}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleAvatarUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Bio with 1-click suggestions */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-slate-800">
                    {lang === "ar" ? "نبذة تعريفية سريعة (تظهر للبراندات)" : "Votre bio courte (visible par les marques)"}
                  </label>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6D28D9]">
                    <Wand2 className="h-3 w-3" />
                    {lang === "ar" ? "أو اختر قالباً جاهزاً" : "Ou modèle rapide"}
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={lang === "ar" ? bioAr : bioFr}
                  onChange={(e) => {
                    if (lang === "ar") setBioAr(e.target.value);
                    else setBioFr(e.target.value);
                  }}
                  placeholder={
                    lang === "ar"
                      ? "مثال: صانع محتوى UGC متخصص في فيديوهات إعلانية لمنتجات العناية والتجارة الإلكترونية..."
                      : "Ex: Créateur UGC spécialisé dans les vidéos publicitaires e-commerce..."
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {BIO_TEMPLATES[lang].map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (lang === "ar") setBioAr(tpl);
                        else setBioFr(tpl);
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-[#6D28D9]"
                    >
                      + {tpl.slice(0, 38)}…
                    </button>
                  ))}
                </div>
              </div>

              {/* Niche & Social Links */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "تخصصك الرئيسي" : "Votre niche"}
                  </label>
                  <select
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    {NICHES.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n[lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Instagram</label>
                  <input
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">TikTok</label>
                  <input
                    value={tiktokUrl}
                    onChange={(e) => setTiktokUrl(e.target.value)}
                    placeholder="https://tiktok.com/@..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PORTFOLIO VIDEOS */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-semibold text-emerald-900">
                {lang === "ar"
                  ? "🌟 كل فيديو ترفعه يُحفظ تلقائياً في ملفك العام! أضف فيديوهين + وثّق هويتك لتحصل على أولوية الظهور في الصفحة الرئيسية."
                  : "🌟 Chaque vidéo ajoutée est sauvegardée automatiquement ! Ajoutez 2 vidéos + vérifiez votre compte pour être mis en avant sur l'accueil."}
              </div>

              {/* Quick Upload Box */}
              <div className="rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/40 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={vidTitle}
                    onChange={(e) => setVidTitle(e.target.value)}
                    placeholder={
                      lang === "ar"
                        ? "عنوان الفيديو (مثال: إعلان عطر أو منتج عناية)"
                        : "Titre (ex: Pub soin visage)"
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <select
                    value={vidPlatform}
                    onChange={(e) => setVidPlatform(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="TikTok">TikTok</option>
                    <option value="Instagram Reels">Instagram Reels</option>
                    <option value="UGC Ad">UGC Ad</option>
                    <option value="YouTube">YouTube</option>
                  </select>
                </div>

                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-violet-800">
                    <Upload className="h-4 w-4 text-[#A3E635]" />
                    {mediaUploading
                      ? `${lang === "ar" ? "جاري رفع الفيديو..." : "Envoi en cours..."} (${mediaProgress}%)`
                      : lang === "ar"
                      ? "ارفع فيديو من هاتفك أو حاسوبك (حفظ تلقائي)"
                      : "Téléverser une vidéo (sauvegarde auto)"}
                    <input
                      type="file"
                      accept="video/*,image/jpeg,image/png,image/webp"
                      disabled={mediaUploading || savingPortfolio}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleVideoFileUpload(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {/* Progress bar */}
                {mediaUploading && (
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-violet-100">
                    <div
                      className="h-full rounded-full bg-[#6D28D9] transition-all"
                      style={{ width: `${mediaProgress}%` }}
                    />
                  </div>
                )}

                {/* OR paste link */}
                <div className="mt-3 flex gap-2">
                  <input
                    value={vidUrl}
                    onChange={(e) => setVidUrl(e.target.value)}
                    placeholder={
                      lang === "ar"
                        ? "أو ألصق رابط الفيديو مباشرة (TikTok / Instagram / Drive...)"
                        : "Ou collez un lien vidéo (TikTok / Instagram / Drive...)"
                    }
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!vidUrl.trim() || savingPortfolio || mediaUploading}
                    onClick={handleAddVideoByLink}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {lang === "ar" ? "إضافة" : "Ajouter"}
                  </button>
                </div>
              </div>

              {/* Saved Portfolio Items */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-600">
                  <span>
                    {lang === "ar" ? "أعمالك المحفوظة الآن:" : "Vos vidéos sauvegardées :"}
                  </span>
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
                    {portfolio.length}
                  </span>
                </div>

                {portfolio.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                    {lang === "ar"
                      ? "لم ترفع أي فيديو بعد. ارفع حتى فيديو واحد قصير لتبدأ جذب البراندات!"
                      : "Aucune vidéo ajoutée pour l'instant. Ajoutez au moins 1 vidéo pour convaincre les marques !"}
                  </div>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {portfolio.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {item.mediaUrl && /\.(mp4|webm|mov|m4v|mkv|3gp)(\?|$)/i.test(item.mediaUrl) ? (
                            <video
                              src={item.mediaUrl}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-12 w-12 shrink-0 rounded-lg bg-black object-cover"
                            />
                          ) : item.mediaUrl && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(item.mediaUrl) ? (
                            <img
                              src={item.mediaUrl}
                              alt={item.title}
                              className="h-12 w-12 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-[#A3E635]">
                              <Play className="h-4 w-4 fill-current" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold text-slate-900">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500">{item.platform}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={savingPortfolio}
                          onClick={() => handleRemovePortfolioItem(idx)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: FIRST PACKAGE */}
          {step === 3 && (
            <form id="onboarding-pkg-form" onSubmit={handleCreatePackage} className="space-y-4">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                  <Sparkles className="h-4 w-4 text-[#6D28D9]" />
                  {lang === "ar"
                    ? "اختر قالباً جاهزاً بنقرة واحدة (أو عدّل السعر كما يناسبك):"
                    : "Choisissez un modèle en 1 clic (modifiable librement) :"}
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {PACKAGE_TEMPLATES.map((tpl, idx) => {
                    const isSelected = pkgTitleAr === tpl.titleAr;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setPkgTitleAr(tpl.titleAr);
                          setPkgTitleFr(tpl.titleFr);
                          setPkgDescAr(tpl.descAr);
                          setPkgPlatform(tpl.platform);
                          setPkgPrice(tpl.price);
                          setPkgDays(tpl.days);
                        }}
                        className={`rounded-xl border p-3 text-start transition ${
                          isSelected
                            ? "border-[#6D28D9] bg-violet-50 ring-1 ring-[#6D28D9]"
                            : "border-slate-200 bg-slate-50 hover:border-violet-300"
                        }`}
                      >
                        <div className="text-xs font-extrabold text-slate-900">
                          {lang === "ar" ? tpl.titleAr : tpl.titleFr}
                        </div>
                        <div className="mt-1 text-xs font-black text-[#6D28D9]">
                          {formatMAD(Number(tpl.price), lang)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "عنوان الباقة *" : "Titre du pack *"}
                  </label>
                  <input
                    required
                    value={pkgTitleAr}
                    onChange={(e) => {
                      setPkgTitleAr(e.target.value);
                      setPkgTitleFr(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "ماذا ستحصل عليه البراند؟" : "Ce que la marque reçoit"}
                  </label>
                  <textarea
                    rows={2}
                    value={pkgDescAr}
                    onChange={(e) => setPkgDescAr(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "نوع المحتوى" : "Type de contenu"}
                  </label>
                  <select
                    value={pkgPlatform}
                    onChange={(e) => setPkgPlatform(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold"
                  >
                    {CONTENT_TYPES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c[lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === "ar" ? "السعر (DH) *" : "Prix (DH) *"}
                    </label>
                    <input
                      required
                      type="number"
                      min={50}
                      value={pkgPrice}
                      onChange={(e) => setPkgPrice(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-extrabold text-[#6D28D9]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {lang === "ar" ? "مدة التسليم (أيام)" : "Délai (jours)"}
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      max={30}
                      value={pkgDays}
                      onChange={(e) => setPkgDays(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold"
                    />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* STEP 4: CELEBRATION */}
          {step === 4 && (
            <div className="space-y-5 py-2 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#A3E635] text-slate-950 shadow-lg">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              {/* Mini Preview Card */}
              <div className="mx-auto flex max-w-md items-center gap-4 rounded-2xl border border-violet-200 bg-violet-50/50 p-4 text-start">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user.name}
                    className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-xs"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#6D28D9] text-xl font-black text-[#A3E635]">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-extrabold text-slate-900">{user.name}</div>
                  <div className="text-xs text-slate-500">
                    {niche} • {user.city}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span className="rounded-full bg-white px-2 py-0.5 text-[#6D28D9] ring-1 ring-violet-200">
                      🎬 {portfolio.length} {lang === "ar" ? "فيديو" : "vidéo(s)"}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                      📦 {formatMAD(Number(pkgPrice) || 350, lang)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
                {cp?.id && (
                  <Link
                    href={`/creators/${cp.id}`}
                    onClick={onClose}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-5 py-3 text-xs font-extrabold text-white transition hover:bg-slate-800"
                  >
                    <ExternalLink className="h-4 w-4 text-[#A3E635]" />
                    {lang === "ar" ? "شاهد صفحتك العامة" : "Voir mon profil public"}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToProfile();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-5 py-3 text-xs font-extrabold text-[#6D28D9] transition hover:bg-violet-100"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {lang === "ar" ? "وثّق حسابك (KYC) لشارة الثقة" : "Vérifier mon identité (KYC)"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-7">
          {step === 4 ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-[#6D28D9] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-violet-800"
            >
              {lang === "ar" ? "الانتقال إلى لوحة التحكم ✓" : "Aller au tableau de bord ✓"}
            </button>
          ) : (
            <>
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep((step - 1) as 1 | 2 | 3)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <BackIcon className="h-3.5 w-3.5" />
                    {lang === "ar" ? "السابق" : "Précédent"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-2 py-2 text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  {lang === "ar" ? "تخطي الآن" : "Plus tard"}
                </button>
              </div>

              {step === 1 && (
                <button
                  type="button"
                  disabled={savingStep1 || avatarUploading}
                  onClick={handleSaveStep1}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-violet-800 disabled:opacity-50"
                >
                  {savingStep1
                    ? "..."
                    : lang === "ar"
                    ? "حفظ والمتابعة للفيديوهات"
                    : "Enregistrer et continuer"}
                  <NextIcon className="h-4 w-4 text-[#A3E635]" />
                </button>
              )}

              {step === 2 && (
                <button
                  type="button"
                  disabled={mediaUploading || savingPortfolio}
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-violet-800 disabled:opacity-50"
                >
                  {portfolio.length > 0
                    ? lang === "ar"
                      ? "المتابعة لإنشاء أول باقة"
                      : "Passer au 1er pack"
                    : lang === "ar"
                    ? "تخطي وإضافة أول باقة"
                    : "Passer au 1er pack"}
                  <NextIcon className="h-4 w-4 text-[#A3E635]" />
                </button>
              )}

              {step === 3 && (
                <button
                  type="submit"
                  form="onboarding-pkg-form"
                  disabled={savingPkg}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {savingPkg
                    ? "..."
                    : lang === "ar"
                    ? "إنشاء الباقة وإنهاء الإعداد"
                    : "Créer le pack et terminer"}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
