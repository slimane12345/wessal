"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  Rocket,
  Wand2,
  MapPin,
  BadgeCheck,
  Building2,
  Landmark,
  Check,
  Users,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { WessalLogo } from "@/components/WessalLogo";
import { CONTENT_TYPES, MOROCCAN_CITIES, NICHES, formatMAD } from "@/lib/constants";
import { uploadPublicAsset } from "@/lib/client-upload";

interface PortfolioItem {
  title: string;
  platform: string;
  views: string;
  mediaUrl?: string;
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

function parsePortfolio(json?: string): PortfolioItem[] {
  try {
    const parsed = JSON.parse(json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function OnboardingContent() {
  const { lang } = useLang();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [initialized, setInitialized] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Common / Account fields
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [city, setCity] = useState(MOROCCAN_CITIES[0]);
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bankName, setBankName] = useState("");
  const [rib, setRib] = useState("");

  // Creator fields
  const [bioAr, setBioAr] = useState("");
  const [bioFr, setBioFr] = useState("");
  const [niche, setNiche] = useState(NICHES[0].id);
  const [creatorType, setCreatorType] = useState("UGC");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [tiktokUrl, setTiktokUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);

  // Portfolio add form
  const [vidTitle, setVidTitle] = useState("");
  const [vidPlatform, setVidPlatform] = useState("TikTok");
  const [vidUrl, setVidUrl] = useState("");

  // Package form
  const [pkgTitleAr, setPkgTitleAr] = useState(PACKAGE_TEMPLATES[0].titleAr);
  const [pkgTitleFr, setPkgTitleFr] = useState(PACKAGE_TEMPLATES[0].titleFr);
  const [pkgDescAr, setPkgDescAr] = useState(PACKAGE_TEMPLATES[0].descAr);
  const [pkgPlatform, setPkgPlatform] = useState(PACKAGE_TEMPLATES[0].platform);
  const [pkgPrice, setPkgPrice] = useState(PACKAGE_TEMPLATES[0].price);
  const [pkgDays, setPkgDays] = useState(PACKAGE_TEMPLATES[0].days);

  // UI states
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaProgress, setMediaProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const flashToast = (msg: string) => {
    setErrorMsg("");
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth?mode=login");
      return;
    }
    if (user?.role === "ADMIN") {
      router.replace("/admin");
      return;
    }
    if (user && !initialized) {
      setName(user.name || "");
      setCompanyName(user.companyName || "");
      setCity(user.city || MOROCCAN_CITIES[0]);
      setPhone(user.phone || "");
      setAvatarUrl(user.avatarUrl || "");
      setBankName(user.bankName || "");
      setRib(user.rib || "");

      const cp = user.creatorProfile;
      if (cp) {
        setBioAr(cp.bioAr || "");
        setBioFr(cp.bioFr || "");
        setNiche(cp.niche || NICHES[0].id);
        setCreatorType(cp.creatorType || "UGC");
        setInstagramUrl(cp.instagramUrl || "");
        setTiktokUrl(cp.tiktokUrl || "");
        setYoutubeUrl(cp.youtubeUrl || "");
        setPortfolio(parsePortfolio(cp.portfolioJson));
      }

      const paramStep = Number(searchParams.get("step"));
      if (paramStep === 1 || paramStep === 2 || paramStep === 3) {
        setStep(paramStep);
      } else if (user.role === "CREATOR") {
        // Land on the first incomplete step (defaulting to Step 1 for fresh accounts)
        const pCount = parsePortfolio(cp?.portfolioJson).length;
        const pkgCount = cp?.packages?.length ?? 0;
        if (!user.avatarUrl) setStep(1);
        else if (pCount === 0) setStep(2);
        else if (pkgCount === 0) setStep(3);
        else setStep(1);
      }

      setInitialized(true);
    }
  }, [authLoading, user, initialized, router, searchParams]);

  const packages = user?.creatorProfile?.packages ?? [];
  const startingPrice = useMemo(() => {
    if (packages.length > 0) {
      return Math.min(...packages.map((p) => p.price));
    }
    return Number(pkgPrice) || 350;
  }, [packages, pkgPrice]);

  const readinessChecks = useMemo(() => {
    const hasBio = Boolean((bioAr || bioFr).trim().length >= 15);
    return [
      { key: "avatar", done: Boolean(avatarUrl), ar: "صورة شخصية", fr: "Photo" },
      { key: "bio", done: hasBio, ar: "نبذة تعريفية", fr: "Bio" },
      { key: "portfolio", done: portfolio.length >= 1, ar: "فيديو بورتفوليو", fr: "Vidéo" },
      { key: "package", done: packages.length >= 1, ar: "باقة خدمة", fr: "Pack" },
    ];
  }, [avatarUrl, bioAr, bioFr, portfolio.length, packages.length]);

  const readinessPct = Math.round(
    (readinessChecks.filter((c) => c.done).length / readinessChecks.length) * 100
  );

  if (authLoading || !user || !initialized) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-sm font-bold text-slate-500">
        {lang === "ar" ? "جاري تحضير صفحتك..." : "Chargement de votre espace..."}
      </div>
    );
  }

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
      await refreshUser();
      flashToast(
        lang === "ar"
          ? "✅ تم رفع وحفظ صورتك الشخصية تلقائياً!"
          : "✅ Photo enregistrée automatiquement !"
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSaveStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSaving(true);
    try {
      await patchProfile({
        name: name.trim() || user.name,
        city,
        phone: phone.trim(),
        avatarUrl,
        bioAr: bioAr.trim(),
        bioFr: bioFr.trim() || bioAr.trim(),
        niche,
        creatorType,
        instagramUrl: instagramUrl.trim(),
        tiktokUrl: tiktokUrl.trim(),
        youtubeUrl: youtubeUrl.trim(),
      });
      await refreshUser();
      flashToast(lang === "ar" ? "✅ تم حفظ معلوماتك الشخصية!" : "✅ Informations enregistrées !");
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  const savePortfolioArray = async (nextList: PortfolioItem[], msg: string) => {
    setSaving(true);
    try {
      await patchProfile({ portfolio: nextList });
      setPortfolio(nextList);
      await refreshUser();
      flashToast(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPortfolioVideo = async (file: File) => {
    setErrorMsg("");
    setMediaUploading(true);
    setMediaProgress(0);
    try {
      const result = await uploadPublicAsset(file, "deliverables", setMediaProgress);
      if (!result.url) {
        setErrorMsg(result.error || (lang === "ar" ? "فشل رفع الفيديو" : "Échec de l'envoi"));
        return;
      }
      const autoTitle =
        vidTitle.trim() ||
        (lang === "ar"
          ? `عمل فيديو ${portfolio.length + 1}`
          : `Vidéo portfolio ${portfolio.length + 1}`);
      const nextList = [
        ...portfolio,
        { title: autoTitle, platform: vidPlatform, views: "New", mediaUrl: result.url },
      ];
      await savePortfolioArray(
        nextList,
        lang === "ar"
          ? "✅ تم رفع وحفظ الفيديو في البورتفوليو تلقائياً!"
          : "✅ Vidéo sauvegardée dans votre portfolio !"
      );
      setVidTitle("");
      setVidUrl("");
    } finally {
      setMediaUploading(false);
      setMediaProgress(0);
    }
  };

  const handleAddPortfolioLink = async () => {
    if (!vidUrl.trim()) return;
    setErrorMsg("");
    const autoTitle =
      vidTitle.trim() ||
      (lang === "ar"
        ? `عمل فيديو ${portfolio.length + 1}`
        : `Vidéo portfolio ${portfolio.length + 1}`);
    const nextList = [
      ...portfolio,
      { title: autoTitle, platform: vidPlatform, views: "New", mediaUrl: vidUrl.trim() },
    ];
    await savePortfolioArray(
      nextList,
      lang === "ar" ? "✅ تم إضافة وحفظ الرابط!" : "✅ Lien sauvegardé !"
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

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgTitleAr.trim() || Number(pkgPrice) <= 0) return;
    setErrorMsg("");
    setSaving(true);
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
        setErrorMsg(d.error || "Failed to add package");
        return;
      }
      await refreshUser();
      flashToast(
        lang === "ar" ? "✅ تمت إضافة الباقة بنجاح! يمكنك إضافة باقة أخرى أو إنهاء الإعداد." : "✅ Pack ajouté avec succès !"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePackage = async (pkgId: string) => {
    setSaving(true);
    try {
      await fetch(`/api/packages?id=${pkgId}`, { method: "DELETE" });
      await refreshUser();
      flashToast(lang === "ar" ? "تم حذف الباقة." : "Pack supprimé.");
    } finally {
      setSaving(false);
    }
  };

  const handleFinishCreatorOnboarding = async () => {
    setErrorMsg("");
    setSaving(true);
    try {
      if (bankName.trim() || rib.trim()) {
        await patchProfile({
          bankName: bankName.trim(),
          rib: rib.trim(),
        });
        await refreshUser();
      }
      setStep(4);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  // BRAND ONBOARDING VIEW (clean 1-step experience)
  if (user.role === "BRAND") {
    const handleBrandSave = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      try {
        await patchProfile({
          name: name.trim() || user.name,
          companyName: companyName.trim() || user.name,
          city,
          phone: phone.trim(),
          avatarUrl,
        });
        await refreshUser();
        flashToast(lang === "ar" ? "✅ تم حفظ ملف العلامة التجارية!" : "✅ Profil marque enregistré !");
        router.push("/dashboard");
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Error");
      } finally {
        setSaving(false);
      }
    };

    return (
      <div className="min-h-[85vh] bg-slate-50 px-4 py-10 sm:py-14">
        <div className="mx-auto max-w-2xl">
          <div className="mb-6 flex items-center justify-between">
            <WessalLogo size="md" />
            <Link
              href="/dashboard"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.sessionStorage.setItem("wessal_onboarding_dismissed", "1");
                }
              }}
              className="text-xs font-bold text-slate-500 transition hover:text-slate-900"
            >
              {lang === "ar" ? "تخطي إلى لوحة التحكم ←" : "Passer au tableau de bord →"}
            </Link>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
            <div className="bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#6D28D9] px-7 py-7 text-white">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635] px-3 py-0.5 text-[11px] font-black text-slate-950">
                <Building2 className="h-3.5 w-3.5" />
                {lang === "ar" ? "إكمال ملف العلامة التجارية" : "Profil de votre marque"}
              </div>
              <h1 className="mt-3 text-2xl font-extrabold">
                {lang === "ar" ? `مرحباً بك ${user.name}!` : `Bienvenue ${user.name} !`}
              </h1>
              <p className="mt-1 text-sm text-violet-100/90">
                {lang === "ar"
                  ? "أضف شعار متجرك ومعلومات التواصل ليتعرف عليك صناع المحتوى بثقة."
                  : "Ajoutez le logo de votre marque pour inspirer confiance aux créateurs."}
              </p>
            </div>

            <form onSubmit={handleBrandSave} className="space-y-5 p-7">
              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
                  {errorMsg}
                </div>
              )}
              {toast && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
                  {toast}
                </div>
              )}

              <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-5 sm:flex-row">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={companyName || name}
                    className="h-20 w-20 rounded-2xl border-4 border-white object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-[#6D28D9] text-2xl font-black text-[#A3E635] shadow-md">
                    {(companyName || name).slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="text-center sm:text-start">
                  <div className="text-sm font-extrabold text-slate-900">
                    {lang === "ar" ? "شعار العلامة التجارية (Logo)" : "Logo de votre marque"}
                  </div>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-extrabold text-white hover:bg-violet-800">
                    <Upload className="h-3.5 w-3.5 text-[#A3E635]" />
                    {avatarUploading
                      ? lang === "ar"
                        ? "جاري الرفع..."
                        : "Envoi..."
                      : lang === "ar"
                      ? "ارفع شعارك"
                      : "Téléverser le logo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={avatarUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAvatarUpload(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "اسم المسؤول" : "Nom complet"}
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "اسم البراند / المتجر" : "Nom de la marque"}
                  </label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "المدينة" : "Ville"}
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  >
                    {MOROCCAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "رقم الهاتف / واتساب" : "Téléphone / WhatsApp"}
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+212 6..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                <button
                  type="submit"
                  disabled={saving || avatarUploading}
                  className="flex-1 rounded-xl bg-[#6D28D9] px-6 py-3 text-sm font-extrabold text-white shadow-md hover:bg-violet-800 disabled:opacity-50"
                >
                  {saving ? "..." : lang === "ar" ? "حفظ والدخول إلى لوحة التحكم" : "Enregistrer et continuer"}
                </button>
                <Link
                  href="/creators"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  {lang === "ar" ? "تصفح المؤثرين" : "Voir les créateurs"}
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // CREATOR FULL-PAGE ONBOARDING STUDIO
  const nicheLabel = NICHES.find((n) => n.id === niche)?.[lang] || niche;
  const isRtl = lang === "ar";
  const NextIcon = isRtl ? ArrowLeft : ArrowRight;
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const stepsNav = [
    { num: 1, icon: Camera, ar: "الهوية والصورة", fr: "Identité & Photo", done: Boolean(avatarUrl) },
    { num: 2, icon: Video, ar: "أعمالي والفيديوهات", fr: "Portfolio Vidéo", done: portfolio.length > 0 },
    { num: 3, icon: PackagePlus, ar: "باقات الخدمات", fr: "Packs & Tarifs", done: packages.length > 0 },
    { num: 4, icon: Rocket, ar: "الإطلاق والمعاينة", fr: "Lancement", done: step === 4 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-violet-50/30 to-slate-50 px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        {/* Top Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <WessalLogo size="md" />
            <span className="hidden h-6 w-px bg-slate-200 sm:block" />
            <span className="hidden text-xs font-extrabold text-[#6D28D9] sm:inline-flex sm:items-center sm:gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === "ar"
                ? "استوديو تجهيز ملف صانع المحتوى"
                : "Configuration du profil créateur"}
            </span>
          </div>

          <Link
            href="/dashboard"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.sessionStorage.setItem("wessal_onboarding_dismissed", "1");
              }
            }}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            {lang === "ar" ? "إكمال لاحقاً ← لوحة التحكم" : "Plus tard → Tableau de bord"}
          </Link>
        </div>

        {/* Hero Stepper Banner */}
        <div className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#6D28D9] p-6 text-white shadow-xl sm:p-7">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635] px-3 py-0.5 text-[11px] font-black text-slate-950">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {lang === "ar"
                  ? "تم تأكيد بريدك الإلكتروني بنجاح!"
                  : "Votre e-mail est vérifié !"}
              </div>
              <h1 className="mt-2.5 text-xl font-black sm:text-2xl">
                {lang === "ar"
                  ? `أهلاً بك ${user.name}! جهّز ملفك الاحترافي وباقتك الأولى الآن`
                  : `Bienvenue ${user.name} ! Finalisez votre profil et votre 1er pack`}
              </h1>
              <p className="mt-1 text-xs text-violet-100/90 sm:text-sm">
                {lang === "ar"
                  ? "املأ هذه الخطوات البسيطة لتظهر بشكل احترافي للبراندات وتبدأ استقبال الطلبات فوراً. كل صورة وفيديو يُحفظ تلقائياً!"
                  : "Complétez ces étapes pour séduire les marques dès le premier regard. Chaque photo et vidéo est sauvegardée automatiquement !"}
              </p>
            </div>
            <div className="shrink-0 rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur-xs ring-1 ring-white/15">
              <div className="text-2xl font-black text-[#A3E635]">{readinessPct}%</div>
              <div className="text-[11px] font-bold text-violet-100">
                {lang === "ar" ? "اكتمال الملف" : "Profil complété"}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {stepsNav.map((s) => {
              const Icon = s.icon;
              const active = step === s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setStep(s.num as 1 | 2 | 3 | 4)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
                    active
                      ? "bg-white text-[#0F172A] shadow-md"
                      : s.done
                      ? "bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-300/40"
                      : "bg-white/10 text-violet-100/80 hover:bg-white/15"
                  }`}
                >
                  {s.done && !active ? (
                    <Check className="h-4 w-4 text-[#A3E635]" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                  <span className="truncate">
                    {s.num}. {lang === "ar" ? s.ar : s.fr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        )}
        {toast && (
          <div className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {toast}
          </div>
        )}

        {/* Main 2-Column Layout: Form + Live Preview Card */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT: Step Content */}
          <div className="lg:col-span-8">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              {/* STEP 1: IDENTITY, AVATAR, BIO, SOCIALS */}
              {step === 1 && (
                <form onSubmit={handleSaveStep1} className="space-y-6">
                  <div>
                    <h2 className="text-lg font-black text-slate-900">
                      {lang === "ar"
                        ? "1. صورتك الشخصية ومعلوماتك الأساسية"
                        : "1. Photo de profil & informations"}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lang === "ar"
                        ? "هذه أول معلومة يراها صاحب البراند عند تصفح صناع المحتوى."
                        : "C'est la première chose que les marques voient dans le catalogue."}
                    </p>
                  </div>

                  {/* Avatar Upload */}
                  <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/40 p-5 text-center sm:flex-row sm:text-start">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={name}
                        className="h-24 w-24 shrink-0 rounded-2xl border-4 border-white object-cover shadow-md"
                      />
                    ) : (
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-[#6D28D9] to-[#0F172A] text-3xl font-black text-[#A3E635] shadow-md">
                        {(name || "W").slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="text-sm font-extrabold text-slate-900">
                        {lang === "ar" ? "الصورة الشخصية الاحترافية *" : "Votre photo de profil pro *"}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {lang === "ar"
                          ? "استعمل صورة واضحة وبإضاءة جيدة. تُحفظ تلقائياً فور اختيارها!"
                          : "Utilisez une photo nette et lumineuse. Sauvegarde automatique immédiate !"}
                      </p>
                      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-violet-800">
                        <Upload className="h-4 w-4 text-[#A3E635]" />
                        {avatarUploading
                          ? lang === "ar"
                            ? "جاري رفع الصورة..."
                            : "Envoi en cours..."
                          : avatarUrl
                          ? lang === "ar"
                            ? "تغيير الصورة"
                            : "Changer la photo"
                          : lang === "ar"
                          ? "ارفع صورتك الآن"
                          : "Choisir ma photo"}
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

                  {/* Basic Inputs */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {lang === "ar" ? "الاسم الكامل *" : "Nom complet *"}
                      </label>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold focus:border-[#6D28D9] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {lang === "ar" ? "رقم الهاتف / واتساب" : "Téléphone / WhatsApp"}
                      </label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+212 6..."
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {lang === "ar" ? "المدينة" : "Ville"}
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none"
                      >
                        {MOROCCAN_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        {lang === "ar" ? "التخصص الرئيسي" : "Niche principale"}
                      </label>
                      <select
                        value={niche}
                        onChange={(e) => setNiche(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none"
                      >
                        {NICHES.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n[lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Creator Type */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      {lang === "ar" ? "نوع المحتوى الذي تقدمه" : "Votre profil créateur"}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "UGC", ar: "صانع UGC", fr: "Créateur UGC" },
                        { id: "MICRO_INFLUENCER", ar: "ميكرو-مؤثر", fr: "Micro-influenceur" },
                        { id: "BOTH", ar: "الاثنان معاً", fr: "Les deux" },
                      ].map((tOpt) => (
                        <button
                          key={tOpt.id}
                          type="button"
                          onClick={() => setCreatorType(tOpt.id)}
                          className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                            creatorType === tOpt.id
                              ? "border-[#6D28D9] bg-violet-50 text-[#6D28D9] ring-1 ring-[#6D28D9]"
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {lang === "ar" ? tOpt.ar : tOpt.fr}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bio */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        {lang === "ar" ? "نبذة تعريفية جذابة عنك" : "Bio de présentation"}
                      </label>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6D28D9]">
                        <Wand2 className="h-3 w-3" />
                        {lang === "ar" ? "قوالب سريعة بنقرة" : "Modèles rapides"}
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
                          ? "عرّف البراندات بأسلوبك ومجالات تخصصك..."
                          : "Présentez votre style et vos spécialités aux marques..."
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
                          + {tpl.slice(0, 40)}…
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Social Links */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Instagram
                      </label>
                      <input
                        value={instagramUrl}
                        onChange={(e) => setInstagramUrl(e.target.value)}
                        placeholder="https://instagram.com/..."
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        TikTok
                      </label>
                      <input
                        value={tiktokUrl}
                        onChange={(e) => setTiktokUrl(e.target.value)}
                        placeholder="https://tiktok.com/@..."
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        YouTube
                      </label>
                      <input
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        placeholder="https://youtube.com/@..."
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end border-t border-slate-100 pt-5">
                    <button
                      type="submit"
                      disabled={saving || avatarUploading}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-7 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-violet-800 disabled:opacity-50"
                    >
                      {saving
                        ? "..."
                        : lang === "ar"
                        ? "حفظ والمتابعة للفيديوهات"
                        : "Enregistrer et passer aux vidéos"}
                      <NextIcon className="h-4 w-4 text-[#A3E635]" />
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2: PORTFOLIO VIDEOS */}
              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-black text-slate-900">
                      {lang === "ar"
                        ? "2. ارفع أفضل فيديوهاتك (البورتفوليو)"
                        : "2. Ajoutez vos meilleures vidéos"}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lang === "ar"
                        ? "كل فيديو ترفعه يُحفظ تلقائياً في ملفك العام ليراه البراند قبل الحجز."
                        : "Chaque vidéo est sauvegardée instantanément et visible avant commande."}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-semibold text-emerald-900">
                    {lang === "ar"
                      ? "🌟 ميزة المبدعين المؤسسين: أضف فيديوهين + وثّق هويتك لتحصل تلقائياً على أولوية الظهور في الصفحة الرئيسية!"
                      : "🌟 Avantage Créateurs Fondateurs : ajoutez 2 vidéos + vérifiez votre compte pour être mis en avant sur l'accueil !"}
                  </div>

                  {/* Upload Box */}
                  <div className="rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/40 p-5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        value={vidTitle}
                        onChange={(e) => setVidTitle(e.target.value)}
                        placeholder={
                          lang === "ar"
                            ? "عنوان العمل (مثال: فيديو عناية بالبشرة)"
                            : "Titre (ex: Vidéo skincare)"
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                      />
                      <select
                        value={vidPlatform}
                        onChange={(e) => setVidPlatform(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold"
                      >
                        <option value="TikTok">TikTok</option>
                        <option value="Instagram Reels">Instagram Reels</option>
                        <option value="UGC Ad">UGC Ad</option>
                        <option value="YouTube">YouTube</option>
                      </select>
                    </div>

                    <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl bg-[#6D28D9] px-5 py-4 text-center text-white shadow-sm transition hover:bg-violet-800">
                      <Upload className="h-5 w-5 text-[#A3E635]" />
                      <span className="mt-1.5 text-xs font-extrabold">
                        {mediaUploading
                          ? `${lang === "ar" ? "جاري رفع الفيديو..." : "Téléversement..."} (${mediaProgress}%)`
                          : lang === "ar"
                          ? "اضغط لرفع فيديو أو صورة من هاتفك / حاسوبك"
                          : "Cliquez pour téléverser une vidéo ou image"}
                      </span>
                      <span className="mt-0.5 text-[11px] text-violet-100/80">
                        {lang === "ar"
                          ? "حفظ تلقائي فوري • يدعم MP4 / MOV / WEBM / JPG / PNG"
                          : "Sauvegarde automatique • MP4 / MOV / WEBM / JPG / PNG"}
                      </span>
                      <input
                        type="file"
                        accept="video/*,image/jpeg,image/png,image/webp"
                        disabled={mediaUploading || saving}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadPortfolioVideo(file);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    {mediaUploading && (
                      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-violet-100">
                        <div
                          className="h-full rounded-full bg-[#6D28D9] transition-all"
                          style={{ width: `${mediaProgress}%` }}
                        />
                      </div>
                    )}

                    <div className="mt-4 flex gap-2">
                      <input
                        value={vidUrl}
                        onChange={(e) => setVidUrl(e.target.value)}
                        placeholder={
                          lang === "ar"
                            ? "أو ألصق رابط فيديو مباشرة (TikTok / Instagram / Drive...)"
                            : "Ou collez un lien vidéo (TikTok / Instagram / Drive...)"
                        }
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
                      />
                      <button
                        type="button"
                        disabled={!vidUrl.trim() || saving || mediaUploading}
                        onClick={handleAddPortfolioLink}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {lang === "ar" ? "إضافة" : "Ajouter"}
                      </button>
                    </div>
                  </div>

                  {/* Portfolio Grid */}
                  <div>
                    <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-slate-600">
                      <span>{lang === "ar" ? "الأعمال المحفوظة حالياً" : "Vos œuvres sauvegardées"}</span>
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-black text-[#6D28D9]">
                        {portfolio.length}
                      </span>
                    </div>

                    {portfolio.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                        {lang === "ar"
                          ? "لم تضف أي فيديو بعد. حتى فيديو واحد بسيط يضاعف ثقة البراندات بك!"
                          : "Aucune vidéo ajoutée pour l'instant."}
                      </div>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {portfolio.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {item.mediaUrl && /\.(mp4|webm|mov|m4v|mkv|3gp)(\?|$)/i.test(item.mediaUrl) ? (
                                <video
                                  src={item.mediaUrl}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="h-14 w-12 shrink-0 rounded-xl bg-black object-cover"
                                />
                              ) : item.mediaUrl && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(item.mediaUrl) ? (
                                <img
                                  src={item.mediaUrl}
                                  alt={item.title}
                                  className="h-14 w-12 shrink-0 rounded-xl object-cover"
                                />
                              ) : (
                                <div className="flex h-14 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-[#A3E635]">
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
                              disabled={saving}
                              onClick={() => handleRemovePortfolioItem(idx)}
                              className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <BackIcon className="h-4 w-4" />
                      {lang === "ar" ? "السابق" : "Précédent"}
                    </button>
                    <button
                      type="button"
                      disabled={mediaUploading || saving}
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-7 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-violet-800 disabled:opacity-50"
                    >
                      {lang === "ar" ? "المتابعة لإضافة الباقات" : "Passer aux packs"}
                      <NextIcon className="h-4 w-4 text-[#A3E635]" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: SERVICE PACKAGES + OPTIONAL BANK */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-black text-slate-900">
                      {lang === "ar"
                        ? "3. باقات الخدمات والأسعار"
                        : "3. Vos packs de services & tarifs"}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lang === "ar"
                        ? "أضف باقة واحدة على الأقل حتى يتمكن البراند من حجزك مباشرة عبر المنصة."
                        : "Créez au moins 1 pack pour permettre aux marques de vous réserver."}
                    </p>
                  </div>

                  {/* Already Created Packages */}
                  {packages.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-extrabold text-emerald-800">
                        {lang === "ar"
                          ? `✅ باقاتك المحفوظة (${packages.length}):`
                          : `✅ Vos packs enregistrés (${packages.length}) :`}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {packages.map((pkg) => (
                          <div
                            key={pkg.id}
                            className="flex items-start justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4"
                          >
                            <div className="min-w-0">
                              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                {pkg.platform}
                              </span>
                              <div className="mt-1.5 text-xs font-extrabold text-slate-900">
                                {lang === "ar" ? pkg.titleAr : pkg.titleFr}
                              </div>
                              <div className="mt-1 text-sm font-black text-[#6D28D9]">
                                {formatMAD(pkg.price, lang)}{" "}
                                <span className="text-[11px] font-semibold text-slate-500">
                                  • {pkg.deliveryDays} {lang === "ar" ? "أيام" : "j"}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDeletePackage(pkg.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Templates */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                    <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                      <Sparkles className="h-4 w-4 text-[#6D28D9]" />
                      {lang === "ar"
                        ? "قوالب جاهزة بنقرة واحدة (يمكنك تعديل السعر والتفاصيل):"
                        : "Modèles en 1 clic (modifiables librement) :"}
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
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
                                ? "border-[#6D28D9] bg-white ring-1 ring-[#6D28D9]"
                                : "border-slate-200 bg-white hover:border-violet-300"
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

                    <form onSubmit={handleAddPackage} className="mt-4 space-y-3">
                      <div>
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
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">
                          {lang === "ar" ? "وصف الخدمة (ماذا يتضمن السعر؟)" : "Description du pack"}
                        </label>
                        <textarea
                          rows={2}
                          value={pkgDescAr}
                          onChange={(e) => setPkgDescAr(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            {lang === "ar" ? "المنصة / النوع" : "Type"}
                          </label>
                          <select
                            value={pkgPlatform}
                            onChange={(e) => setPkgPlatform(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold"
                          >
                            {CONTENT_TYPES.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c[lang]}
                              </option>
                            ))}
                          </select>
                        </div>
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
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-black text-[#6D28D9]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            {lang === "ar" ? "المدة (أيام)" : "Délai (j)"}
                          </label>
                          <input
                            required
                            type="number"
                            min={1}
                            max={30}
                            value={pkgDays}
                            onChange={(e) => setPkgDays(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Plus className="h-4 w-4 text-[#A3E635]" />
                        {saving
                          ? "..."
                          : lang === "ar"
                          ? "حفظ وإضافة هذه الباقة لملفي"
                          : "Ajouter ce pack à mon profil"}
                      </button>
                    </form>
                  </div>

                  {/* Optional Bank Info */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-slate-800">
                      <Landmark className="h-4 w-4 text-[#6D28D9]" />
                      {lang === "ar"
                        ? "معلومات سحب الأرباح (اختياري الآن — يمكنك إضافتها لاحقاً)"
                        : "Coordonnées bancaires RIB (optionnel)"}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="CIH Bank / Attijariwafa / BMCE..."
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                      <input
                        value={rib}
                        onChange={(e) => setRib(e.target.value)}
                        placeholder="RIB (24 chiffres)"
                        className="rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <BackIcon className="h-4 w-4" />
                      {lang === "ar" ? "السابق" : "Précédent"}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleFinishCreatorOnboarding}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {packages.length > 0
                        ? lang === "ar"
                          ? "إنهاء الإعداد وإطلاق ملفي"
                          : "Terminer et publier mon profil"
                        : lang === "ar"
                        ? "إنهاء الآن والانتقال"
                        : "Terminer"}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: CELEBRATION & LAUNCH */}
              {step === 4 && (
                <div className="space-y-6 py-4 text-center">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#A3E635] text-slate-950 shadow-lg">
                    <Rocket className="h-10 w-10" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900">
                      {lang === "ar"
                        ? "🎉 مبروك! ملفك الاحترافي جاهز للعمل"
                        : "🎉 Bravo ! Votre profil pro est prêt"}
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                      {lang === "ar"
                        ? "أصبح بإمكان البراندات الآن اكتشاف أعمالك وحجز باقاتك مباشرة عبر الضمان المالي Escrow."
                        : "Les marques peuvent maintenant voir vos vidéos et réserver vos packs en toute sécurité."}
                    </p>
                  </div>

                  <div className="mx-auto grid max-w-lg grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {readinessChecks.map((c) => (
                      <div
                        key={c.key}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold ${
                          c.done
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-500"
                        }`}
                      >
                        {c.done ? "✅" : "○"} {lang === "ar" ? c.ar : c.fr}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                    <Link
                      href="/dashboard"
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          window.sessionStorage.setItem("wessal_onboarding_dismissed", "1");
                        }
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-7 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-violet-800"
                    >
                      {lang === "ar" ? "الانتقال إلى لوحة التحكم" : "Aller au tableau de bord"}
                    </Link>
                    {user.creatorProfile?.id && (
                      <Link
                        href={`/creators/${user.creatorProfile.id}`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-6 py-3.5 text-sm font-extrabold text-white transition hover:bg-slate-800"
                      >
                        <ExternalLink className="h-4 w-4 text-[#A3E635]" />
                        {lang === "ar" ? "معاينة صفحتي العامة" : "Voir mon profil public"}
                      </Link>
                    )}
                  </div>

                  {!user.isVerified && (
                    <div className="mx-auto max-w-md rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-xs text-violet-950">
                      <Link
                        href="/dashboard?tab=profile"
                        className="inline-flex items-center gap-1.5 font-extrabold text-[#6D28D9] underline"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        {lang === "ar"
                          ? "خطوة أخيرة مُوصى بها: وثّق هويتك (KYC) لتحصل على شارة التوثيق وأولوية الظهور!"
                          : "Dernière étape recommandée : vérifiez votre identité (KYC) pour obtenir le badge !"}
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Sticky Live Profile Card Preview */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900">
                  {lang === "ar" ? "👁️ معاينة بطاقتك للبراندات" : "👁️ Aperçu de votre carte"}
                </span>
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-[#6D28D9]">
                  LIVE
                </span>
              </div>

              {/* Frosted Glass Portrait Preview matching /creators */}
              <div className="relative flex aspect-[3/4.05] w-full flex-col justify-between overflow-hidden rounded-[24px] bg-[#0F172A] shadow-md">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={name}
                    className="absolute inset-0 h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-start justify-center bg-gradient-to-br from-[#1E1B4B] via-[#4C1D95] to-[#6D28D9] pt-16">
                    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10 text-3xl font-black text-white/90 ring-1 ring-white/20 backdrop-blur-xs">
                      {(name || "W").slice(0, 1).toUpperCase()}
                    </div>
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/30 via-transparent to-slate-950/60" />

                <div className="relative z-10 flex items-center justify-between gap-2 p-3">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-slate-900 backdrop-blur-md">
                    {nicheLabel}
                  </span>
                  {portfolio.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A]/80 px-2.5 py-1 text-[10px] font-extrabold text-[#A3E635] backdrop-blur-md">
                      <Play className="h-3 w-3 fill-current" />
                      {portfolio.length}
                    </span>
                  )}
                </div>

                <div className="relative z-10 m-3 rounded-2xl border border-white/40 bg-white/85 p-3.5 shadow-lg backdrop-blur-md">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-black text-slate-900">
                      {name || user.name}
                    </span>
                    {user.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-[#6D28D9]" />}
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-slate-500">
                    @{user.creatorProfile?.handle || "creator"}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-700">
                    {(lang === "ar" ? bioAr || bioFr : bioFr || bioAr) ||
                      (lang === "ar"
                        ? "أضف نبذة تعريفية لتظهر هنا..."
                        : "Ajoutez une bio pour l'afficher ici...")}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                      <MapPin className="h-3 w-3 text-[#6D28D9]" />
                      {city}
                    </span>
                    <span className="font-black text-[#0F172A]">
                      {lang === "ar" ? "ابتداءً من " : "dès "}
                      {formatMAD(startingPrice, lang)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Readiness Checklist */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                  <span>{lang === "ar" ? "قوة ملفك" : "Force du profil"}</span>
                  <span className="text-[#6D28D9]">{readinessPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#A3E635] transition-all duration-300"
                    style={{ width: `${readinessPct}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {readinessChecks.map((c) => (
                    <div
                      key={c.key}
                      className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold ${
                        c.done ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-500"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3 w-3 shrink-0 ${c.done ? "text-emerald-600" : "text-slate-300"}`}
                      />
                      <span>{lang === "ar" ? c.ar : c.fr}</span>
                    </div>
                  ))}
                </div>
                {user.creatorProfile?.isFoundingCreator && (
                  <div className="mt-2 flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-2 text-[10px] font-extrabold text-[#A3E635]">
                    <Users className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {lang === "ar"
                        ? "👑 أنت من المبدعين المؤسسين: عمولة 0% على أول 3 طلبات!"
                        : "👑 Founding Creator : 0% commission sur vos 3 premières commandes !"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center text-sm font-bold text-slate-500">
          Loading...
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
