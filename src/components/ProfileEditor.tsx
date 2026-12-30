"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Save,
  Upload,
  Plus,
  Trash2,
  ExternalLink,
  Play,
  User as UserIcon,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { AuthUser } from "@/components/AuthProvider";
import { MOROCCAN_CITIES, NICHES } from "@/lib/constants";
import CreatorVerificationCard from "@/components/CreatorVerificationCard";
import BrandVerificationCard from "@/components/BrandVerificationCard";
import { uploadPublicAsset } from "@/lib/client-upload";

interface PortfolioItem {
  title: string;
  platform: string;
  views: string;
  mediaUrl?: string;
}

interface ProfileEditorProps {
  user: AuthUser;
  onSaved: (message: string) => Promise<void> | void;
}

export default function ProfileEditor({ user, onSaved }: ProfileEditorProps) {
  const { lang, t } = useLang();
  const cp = user.creatorProfile;

  const parsePortfolio = (): PortfolioItem[] => {
    try {
      const parsed = JSON.parse(cp?.portfolioJson || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  // Account fields
  const [name, setName] = useState(user.name || "");
  const [companyName, setCompanyName] = useState(user.companyName || "");
  const [city, setCity] = useState(user.city || MOROCCAN_CITIES[0]);
  const [phone, setPhone] = useState(user.phone || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [bankName, setBankName] = useState(user.bankName || "");
  const [rib, setRib] = useState(user.rib || "");

  // Creator fields
  const [bioAr, setBioAr] = useState(cp?.bioAr || "");
  const [bioFr, setBioFr] = useState(cp?.bioFr || "");
  const [niche, setNiche] = useState(cp?.niche || NICHES[0].id);
  const [creatorType, setCreatorType] = useState(cp?.creatorType || "UGC");
  const [followersCount, setFollowersCount] = useState(String(cp?.followersCount ?? 0));
  const [engagementRate, setEngagementRate] = useState(String(cp?.engagementRate ?? 4.5));
  const [instagramUrl, setInstagramUrl] = useState(cp?.instagramUrl || "");
  const [tiktokUrl, setTiktokUrl] = useState(cp?.tiktokUrl || "");
  const [youtubeUrl, setYoutubeUrl] = useState(cp?.youtubeUrl || "");
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(parsePortfolio);

  // New portfolio item form
  const [newTitle, setNewTitle] = useState("");
  const [newPlatform, setNewPlatform] = useState("TikTok");
  const [newViews, setNewViews] = useState("15K");
  const [newMediaUrl, setNewMediaUrl] = useState("");

  // Loading states
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaProgress, setMediaProgress] = useState(0);
  const [autoSaving, setAutoSaving] = useState(false);
  const [saving, setSaving] = useState(false);

  const autoPatchProfile = async (payload: Record<string, unknown>, okMsg: string) => {
    setAutoSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await onSaved(okMsg);
      }
    } finally {
      setAutoSaving(false);
    }
  };

  const uploadAsset = async (
    file: File,
    category: "avatars" | "deliverables",
    onProgress?: (percent: number) => void
  ): Promise<string | null> => {
    const result = await uploadPublicAsset(file, category, onProgress);
    if (!result.url) {
      alert(result.error || (lang === "ar" ? "فشل رفع الملف" : "Échec du téléversement"));
      return null;
    }
    return result.url;
  };

  const handleAddPortfolio = async () => {
    if (!newTitle.trim()) return;
    const nextItem: PortfolioItem = {
      title: newTitle.trim(),
      platform: newPlatform,
      views: newViews.trim() || "0",
      ...(newMediaUrl.trim() ? { mediaUrl: newMediaUrl.trim() } : {}),
    };
    const nextList = [...portfolio, nextItem];
    setPortfolio(nextList);
    setNewTitle("");
    setNewViews("15K");
    setNewMediaUrl("");
    await autoPatchProfile(
      { portfolio: nextList },
      lang === "ar"
        ? "✅ تم إضافة وحفظ العمل في البورتفوليو تلقائياً!"
        : "✅ Réalisation ajoutée et sauvegardée !"
    );
  };

  const handleRemovePortfolio = async (index: number) => {
    const nextList = portfolio.filter((_, i) => i !== index);
    setPortfolio(nextList);
    await autoPatchProfile(
      { portfolio: nextList },
      lang === "ar" ? "تم حذف العمل من البورتفوليو." : "Réalisation supprimée."
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          companyName,
          city,
          phone,
          avatarUrl,
          bankName,
          rib,
          ...(user.role === "CREATOR"
            ? {
                bioAr,
                bioFr,
                niche,
                creatorType,
                followersCount: Number(followersCount) || 0,
                engagementRate: Number(engagementRate) || 0,
                instagramUrl,
                tiktokUrl,
                youtubeUrl,
                portfolio,
              }
            : {}),
        }),
      });
      if (res.ok) {
        await onSaved(t.dashboard.profileSaved);
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to save profile");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-6 space-y-6">
      {user.role === "CREATOR" && (
        <CreatorVerificationCard onSubmitted={(msg) => onSaved(msg)} />
      )}
      {user.role === "BRAND" && (
        <BrandVerificationCard onSubmitted={(msg) => onSaved(msg)} />
      )}
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header & Public Profile Link */}
      <div className="overflow-hidden rounded-3xl border border-violet-200/80 bg-white shadow-sm">
        <div className="h-16 bg-gradient-to-r from-[#0F172A] via-[#3B0764] to-[#6D28D9]" />
        <div className="flex flex-col justify-between gap-4 px-6 pb-6 pt-0 sm:flex-row sm:items-end">
          <div className="-mt-8 flex items-end gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="h-20 w-20 rounded-2xl border-4 border-white object-cover shadow-md"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-[#6D28D9] to-[#0F172A] text-2xl font-black text-[#A3E635] shadow-md">
                {name ? name.slice(0, 2).toUpperCase() : <UserIcon className="h-8 w-8" />}
              </div>
            )}
            <div className="pb-1">
              <div className="text-base font-extrabold text-slate-900">
                {name || (lang === "ar" ? "ملفك الشخصي" : "Votre profil")}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#6D28D9] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-violet-800">
                  <Upload className="h-3.5 w-3.5" />
                  {avatarUploading ? t.dashboard.uploading : t.dashboard.uploadAvatar}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={avatarUploading}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setAvatarUploading(true);
                      const url = await uploadAsset(file, "avatars");
                      if (url) {
                        setAvatarUrl(url);
                        await autoPatchProfile(
                          { avatarUrl: url },
                          lang === "ar"
                            ? "✅ تم رفع وحفظ صورتك الشخصية تلقائياً!"
                            : "✅ Photo de profil sauvegardée automatiquement !"
                        );
                      }
                      setAvatarUploading(false);
                    }}
                  />
                </label>
                <span className="text-[11px] text-slate-400">JPG, PNG, WEBP (max 5 MB)</span>
              </div>
            </div>
          </div>

          {user.role === "CREATOR" && cp && (
            <Link
              href={`/creators/${cp.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-extrabold text-[#6D28D9] transition hover:bg-violet-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.dashboard.viewPublicProfile}
            </Link>
          )}
        </div>
      </div>

      {/* Basic Info */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-xs font-black text-[#6D28D9]">
            1
          </span>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {lang === "ar" ? "المعلومات الشخصية والحساب البنكي" : "Informations personnelles & RIB"}
            </h3>
            <p className="text-[11px] text-slate-500">
              {lang === "ar"
                ? "أضف اسمك، مدينتك، رقم هاتفك وبيانات السحب البنكي لاستلام أرباحك."
                : "Ajoutez votre nom, ville, téléphone et RIB pour recevoir vos paiements."}
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.fullName}</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
          </div>

          {user.role === "BRAND" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {t.auth.companyName}
              </label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.city}</label>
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
            <label className="mb-1 block text-xs font-bold text-slate-700">{t.auth.phone}</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+212 6..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
          </div>

          {user.role === "CREATOR" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.dashboard.bankName}
                </label>
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="CIH Bank / Attijariwafa"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.dashboard.ribLabel}
                </label>
                <input
                  value={rib}
                  onChange={(e) => setRib(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Creator Specific Info */}
      {user.role === "CREATOR" && cp && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-extrabold text-slate-900">
              {lang === "ar" ? "تفاصيل صانع المحتوى" : "Détails du créateur"}
            </h3>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.dashboard.bioArLabel}
                </label>
                <textarea
                  rows={3}
                  value={bioAr}
                  onChange={(e) => setBioAr(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.dashboard.bioFrLabel}
                </label>
                <textarea
                  rows={3}
                  value={bioFr}
                  onChange={(e) => setBioFr(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.campaigns.niche}
                </label>
                <select
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                >
                  {NICHES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "النوع" : "Catégorie"}
                </label>
                <select
                  value={creatorType}
                  onChange={(e) => setCreatorType(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                >
                  <option value="UGC">{t.creators.typeUgc}</option>
                  <option value="MICRO_INFLUENCER">{t.creators.typeMicro}</option>
                  <option value="BOTH">{t.creators.typeBoth}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "عدد المتابعين" : "Nombre d'abonnés"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={followersCount}
                  onChange={(e) => setFollowersCount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.creators.engagement} (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={engagementRate}
                  onChange={(e) => setEngagementRate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <h4 className="mt-6 text-xs font-extrabold uppercase tracking-wider text-slate-400">
              {t.dashboard.socialLinks}
            </h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <input
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/..."
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={tiktokUrl}
                onChange={(e) => setTiktokUrl(e.target.value)}
                placeholder="https://tiktok.com/@..."
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://youtube.com/@..."
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Portfolio Manager */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-xs font-black text-[#6D28D9]">
                  3
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {t.dashboard.portfolioManager}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {lang === "ar"
                      ? "ارفع أفضل فيديوهاتك ليشاهدها البراند قبل طلب الباقة."
                      : "Ajoutez vos meilleures vidéos pour convaincre les marques avant commande."}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-extrabold text-[#6D28D9]">
                {portfolio.length} {lang === "ar" ? "أعمال" : "vidéos"}
              </span>
            </div>

            {user.creatorProfile?.isFoundingCreator ? (
              <div className="mt-3 rounded-2xl border border-violet-300 bg-gradient-to-r from-[#0F172A] to-[#4C1D95] px-4 py-3 text-xs text-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-[#A3E635]">
                    👑 {lang === "ar" ? "WESSAL Founding Creator — المبدع المؤسس" : "WESSAL Founding Creator"}
                  </span>
                  <span className="rounded-full bg-[#A3E635] px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    {lang === "ar"
                      ? `متبقي ${Math.max(0, 3 - (user.creatorProfile.completedOrders || 0))} من 3 طلبات بعمولة 0%`
                      : `${Math.max(0, 3 - (user.creatorProfile.completedOrders || 0))}/3 commandes à 0% commission`}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-200">
                  {lang === "ar"
                    ? "تستفيد من عمولة 0% على أول 3 طلبات مكتملة + أولوية الظهور في البحث + شارة المبدع المؤسس بدون أي حصرية."
                    : "0% de commission sur vos 3 premières commandes + priorité dans la recherche + badge Founding Creator sans exclusivité."}
                </p>
              </div>
            ) : user.creatorProfile?.featured ? (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                {lang === "ar"
                  ? "⭐ مبروك! حسابك مميّز حالياً ويظهر بأولوية في الصفحة الرئيسية وأعلى قائمة المؤثرين."
                  : "⭐ Félicitations ! Votre profil est mis en avant en priorité sur la page d'accueil."}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                {lang === "ar"
                  ? "🌟 ميزة صناع المحتوى المؤسسين: وثّق حسابك وأضف فيديوهين على الأقل في البورتفوليو لتحصل تلقائياً على أولوية الظهور في الصفحة الرئيسية (لأول 50 صانع محتوى)."
                  : "🌟 Avantage Créateurs Fondateurs : faites vérifier votre compte et ajoutez au moins 2 vidéos à votre portfolio pour apparaître automatiquement en priorité sur la page d'accueil (50 premiers créateurs)."}
              </div>
            )}

            {/* Existing items */}
            <div className="mt-4 space-y-2.5">
              {portfolio.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {lang === "ar"
                    ? "لم تضف أي أعمال سابقة بعد."
                    : "Aucune réalisation ajoutée pour le moment."}
                </p>
              ) : (
                portfolio.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {item.mediaUrl && /\.(mp4|webm|mov|m4v|mkv|3gp)(\?|$)/i.test(item.mediaUrl) ? (
                        <video
                          src={item.mediaUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-12 w-12 shrink-0 rounded-xl bg-black object-cover ring-1 ring-slate-200"
                        />
                      ) : item.mediaUrl && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(item.mediaUrl) ? (
                        <img
                          src={item.mediaUrl}
                          alt={item.title}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-[#A3E635]">
                          <Play className="h-4 w-4 fill-current" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">
                          {item.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{item.platform}</span>
                          <span>•</span>
                          <span className="font-bold text-emerald-700">{item.views}</span>
                          {item.mediaUrl && (
                            <a
                              href={item.mediaUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 font-bold text-indigo-600 underline"
                            >
                              {lang === "ar" ? "معاينة" : "Voir"}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePortfolio(idx)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add new portfolio item */}
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={t.dashboard.portfolioTitle}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-2"
                />
                <select
                  value={newPlatform}
                  onChange={(e) => setNewPlatform(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="TikTok">TikTok</option>
                  <option value="Instagram Reels">Instagram Reels</option>
                  <option value="UGC Ad">UGC Ad</option>
                  <option value="YouTube">YouTube</option>
                </select>
                <input
                  value={newViews}
                  onChange={(e) => setNewViews(e.target.value)}
                  placeholder={t.dashboard.portfolioViews}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <input
                  value={newMediaUrl}
                  onChange={(e) => setNewMediaUrl(e.target.value)}
                  placeholder={t.dashboard.portfolioMedia}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-2"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">
                  <Upload className="h-3.5 w-3.5" />
                  {mediaUploading
                    ? `${t.dashboard.uploading} (${mediaProgress}%)`
                    : lang === "ar"
                    ? "رفع فيديو/صورة للعمل"
                    : "Téléverser vidéo/image"}
                  <input
                    type="file"
                    accept="video/*,image/jpeg,image/png,image/webp"
                    disabled={mediaUploading}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setMediaUploading(true);
                      setMediaProgress(0);
                      const url = await uploadAsset(file, "deliverables", setMediaProgress);
                      if (url) {
                        const autoTitle =
                          newTitle.trim() ||
                          (lang === "ar"
                            ? `عمل فيديو ${portfolio.length + 1}`
                            : `Vidéo portfolio ${portfolio.length + 1}`);
                        const nextList: PortfolioItem[] = [
                          ...portfolio,
                          {
                            title: autoTitle,
                            platform: newPlatform,
                            views: newViews.trim() || "New",
                            mediaUrl: url,
                          },
                        ];
                        setPortfolio(nextList);
                        setNewTitle("");
                        setNewMediaUrl("");
                        await autoPatchProfile(
                          { portfolio: nextList },
                          lang === "ar"
                            ? "✅ تم رفع وحفظ الفيديو في البورتفوليو تلقائياً!"
                            : "✅ Vidéo téléversée et sauvegardée automatiquement !"
                        );
                      }
                      setMediaUploading(false);
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={handleAddPortfolio}
                  disabled={!newTitle.trim() || mediaUploading || autoSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {autoSaving
                    ? lang === "ar"
                      ? "جاري الحفظ..."
                      : "Sauvegarde..."
                    : t.dashboard.addPortfolioItem}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Save Button */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 sm:flex-row">
        <p className="text-xs font-semibold text-slate-600">
          {lang === "ar"
            ? "تأكد من الضغط على حفظ التغييرات لتحديث ملفك العام وبورتفوليو الفيديو."
            : "Cliquez sur enregistrer pour mettre à jour votre profil public et votre portfolio."}
        </p>
        <button
          type="submit"
          disabled={saving || avatarUploading || mediaUploading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-7 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-violet-800 disabled:opacity-50 sm:w-auto"
        >
          <Save className="h-4 w-4 text-[#A3E635]" />
          {saving ? t.dashboard.savingProfile : t.dashboard.saveProfile}
        </button>
      </div>
    </form>
    </div>
  );
}
