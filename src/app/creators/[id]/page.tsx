"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  BadgeCheck,
  MapPin,
  Star,
  Users,
  Clock,
  RefreshCw,
  ShieldCheck,
  Play,
  X,
  CheckCircle2,
  AlertCircle,
  ImagePlus,
  Loader2,
  Bookmark,
  Award,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { useShortlist } from "@/components/ShortlistProvider";
import { VideoPortfolioGallery } from "@/components/VideoPortfolioGallery";
import { BriefGenerator } from "@/components/BriefGenerator";
import type { CreatorScoreResult } from "@/lib/creator-score";
import {
  formatFollowers,
  formatMAD,
  CONTENT_TYPES,
  NICHES,
  USAGE_RIGHTS_OPTIONS,
} from "@/lib/constants";
import type { UsageRightsConfig } from "@/lib/usage-rights";
import { trackOrderCreated } from "@/lib/analytics";
import { uploadPublicAsset } from "@/lib/client-upload";

interface ServicePkg {
  id: string;
  titleAr: string;
  titleFr: string;
  descriptionAr: string;
  descriptionFr: string;
  platform: string;
  deliveryDays: number;
  revisions: number;
  price: number;
}

interface CreatorDetail {
  id: string;
  handle: string;
  bioAr: string;
  bioFr: string;
  niche: string;
  creatorType: string;
  followersCount: number;
  engagementRate: number;
  portfolioJson: string;
  rating: number;
  reviewsCount: number;
  completedOrders: number;
  isFoundingCreator?: boolean;
  user: {
    id: string;
    name: string;
    city: string | null;
    avatarUrl?: string | null;
    isVerified: boolean;
    reviewsReceived: Array<{
      id: string;
      rating: number;
      comment: string;
      createdAt: string;
      brand: { name: string; companyName: string | null };
    }>;
  };
  packages: ServicePkg[];
  creatorScore?: CreatorScoreResult;
}

export default function CreatorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { lang, t } = useLang();
  const { user, refreshUser } = useAuth();
  const { isSaved, toggle } = useShortlist();

  const [creator, setCreator] = useState<CreatorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPkg, setSelectedPkg] = useState<ServicePkg | null>(null);
  const [brief, setBrief] = useState("");
  const [usageRights, setUsageRights] = useState<string>("ORGANIC_ONLY");
  const [usageRightsConfig, setUsageRightsConfig] = useState<UsageRightsConfig>({
    enabled: true,
    options: USAGE_RIGHTS_OPTIONS.map((o) => ({ ...o, enabled: true })),
  });
  const [briefImages, setBriefImages] = useState<string[]>([]);
  const [clientBrands, setClientBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedClientBrandId, setSelectedClientBrandId] = useState("");
  const [isReorderFlow, setIsReorderFlow] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleProductImagesSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remaining = Math.max(0, 5 - briefImages.length);
    if (remaining === 0) return;

    setError("");
    setUploadingImg(true);
    try {
      for (const file of files.slice(0, remaining)) {
        const result = await uploadPublicAsset(file, "deliverables");
        if (result.url) {
          setBriefImages((prev) => [...prev, result.url!].slice(0, 5));
        } else if (result.error) {
          setError(result.error);
        }
      }
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  useEffect(() => {
    fetch(`/api/creators/${id}`)
      .then((r) => r.json())
      .then((d) => {
        const loaded: CreatorDetail | null = d.creator || null;
        setCreator(loaded);
        if (loaded && loaded.packages.length > 0 && typeof window !== "undefined") {
          const reorderParam = new URLSearchParams(window.location.search).get("reorder");
          if (reorderParam) {
            const matchedPkg =
              loaded.packages.find((p) => p.id === reorderParam) || loaded.packages[0];
            setSelectedPkg(matchedPkg);
            setIsReorderFlow(true);
          }
        }
      })
      .finally(() => setLoading(false));
    fetch("/api/settings/usage-rights", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.config) setUsageRightsConfig(d.config);
      })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (user?.role !== "BRAND") return;
    fetch("/api/agency/brands", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.brands) {
          setClientBrands(d.brands);
          try {
            const activeId = sessionStorage.getItem("wessal_active_client_brand");
            if (activeId && d.brands.some((b: { id: string }) => b.id === activeId)) {
              setSelectedClientBrandId(activeId);
            }
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, [user?.role]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPkg.id,
          brief,
          attachments: briefImages,
          usageRights,
          clientBrandId: selectedClientBrandId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "INSUFFICIENT_BALANCE") {
          setError(t.creators.insufficientBalance);
        } else {
          setError(data.error || "Booking failed");
        }
        return;
      }
      trackOrderCreated(selectedPkg.price, data.order?.id);
      try {
        sessionStorage.removeItem("wessal_active_client_brand");
      } catch {
        // ignore
      }
      await refreshUser();
      setSuccess(
        lang === "ar"
          ? "تم حجز الخدمة بنجاح والمبلغ محمي في الضمان (Escrow)! جاري التوجيه..."
          : "Commande confirmée et montant sécurisé en Escrow ! Redirection..."
      );
      setTimeout(() => router.push("/dashboard"), 1200);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-500">Loading...</div>;
  }

  if (!creator) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="text-slate-600">Creator not found.</p>
        <Link href="/creators" className="mt-4 inline-block font-bold text-emerald-600">
          ← {t.nav.creators}
        </Link>
      </div>
    );
  }

  let portfolio: Array<{ title: string; platform: string; views: string; mediaUrl?: string }> = [];
  try {
    portfolio = JSON.parse(creator.portfolioJson || "[]");
  } catch {
    portfolio = [];
  }

  const nicheLabel = NICHES.find((n) => n.id === creator.niche)?.[lang] || creator.niche;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Profile Banner */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            {creator.user.avatarUrl ? (
              <img
                src={creator.user.avatarUrl}
                alt={creator.user.name}
                className="h-20 w-20 shrink-0 rounded-3xl border border-slate-200 object-cover shadow"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-2xl font-extrabold text-white shadow">
                {creator.user.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900">{creator.user.name}</h1>
                {creator.user.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    <BadgeCheck className="h-4 w-4" />
                    {t.featured.verified}
                  </span>
                )}
                {creator.isFoundingCreator && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0F172A] to-[#6D28D9] px-3 py-0.5 text-xs font-extrabold text-[#A3E635] shadow-xs">
                    👑 {lang === "ar" ? "Founding Creator • مبدع مؤسس" : "Founding Creator"}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-slate-500">@{creator.handle}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
                <span className="rounded-full bg-slate-100 px-3 py-1">{nicheLabel}</span>
                {creator.user.city && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {creator.user.city}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <div className="flex items-center justify-center gap-1 text-lg font-extrabold text-slate-900">
                <Users className="h-4 w-4 text-emerald-600" />
                {formatFollowers(creator.followersCount)}
              </div>
              <div className="text-[11px] font-medium text-slate-500">{t.featured.followers}</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <div className="text-lg font-extrabold text-emerald-700">{creator.engagementRate}%</div>
              <div className="text-[11px] font-medium text-slate-500">{t.creators.engagement}</div>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3.5">
              <div className="flex items-center justify-center gap-1 text-lg font-extrabold text-amber-700">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {creator.rating.toFixed(1)}
              </div>
              <div className="text-[11px] font-medium text-amber-800">
                {creator.completedOrders} {t.creators.completedOrders}
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-slate-700 sm:text-base">
          {lang === "ar" ? creator.bioAr : creator.bioFr}
        </p>

        {/* Real-Performance Wessal Creator Score Card */}
        {creator.creatorScore && (
          <div className="mt-6 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#3B0764] p-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#6D28D9] text-[#A3E635] ring-2 ring-[#A3E635]/40">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-extrabold text-white sm:text-base">
                      {lang === "ar"
                        ? "تقييم الأداء الحقيقي (Wessal Creator Score)"
                        : "Score de performance réel (Wessal Creator Score)"}
                    </h3>
                    <span className="rounded-full bg-[#A3E635] px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      {lang === "ar" ? creator.creatorScore.tierAr : creator.creatorScore.tierFr}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    {lang === "ar"
                      ? `معدل إتمام الطلبات: ${creator.creatorScore.completionRate}% • متوسط التعديلات: ${creator.creatorScore.avgRevisions} لكل طلب`
                      : `Taux de complétion : ${creator.creatorScore.completionRate}% • Moy. révisions : ${creator.creatorScore.avgRevisions}/cmd`}
                  </p>
                </div>
              </div>

              <div className="flex items-baseline gap-1 rounded-2xl bg-white/10 px-4 py-2 ring-1 ring-white/15">
                <span className="text-3xl font-black text-[#A3E635]">
                  {creator.creatorScore.score}
                </span>
                <span className="text-xs font-bold text-slate-300">/100</span>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-5">
              {[
                {
                  label: lang === "ar" ? "جودة التقييم" : "Qualité",
                  val: creator.creatorScore.breakdown.quality,
                  max: 30,
                },
                {
                  label: lang === "ar" ? "الالتزام والموثوقية" : "Fiabilité",
                  val: creator.creatorScore.breakdown.reliability,
                  max: 25,
                },
                {
                  label: lang === "ar" ? "التوثيق والبورتفوليو" : "KYC & Portfolio",
                  val: creator.creatorScore.breakdown.trustAndPortfolio,
                  max: 20,
                },
                {
                  label: lang === "ar" ? "التفاعل الحقيقي" : "Engagement",
                  val: creator.creatorScore.breakdown.engagement,
                  max: 15,
                },
                {
                  label: lang === "ar" ? "الخبرة على وصال" : "Expérience",
                  val: creator.creatorScore.breakdown.experience,
                  max: 10,
                },
              ].map((m, idx) => (
                <div key={idx} className="rounded-xl bg-white/5 p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="truncate font-semibold text-slate-300">{m.label}</span>
                    <span className="font-mono font-extrabold text-[#A3E635]">
                      {m.val}/{m.max}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#A3E635]"
                      style={{ width: `${Math.round((m.val / m.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() =>
              toggle({
                id: creator.id,
                handle: creator.handle,
                bioAr: creator.bioAr,
                bioFr: creator.bioFr,
                niche: creator.niche,
                creatorType: creator.creatorType,
                followersCount: creator.followersCount,
                engagementRate: creator.engagementRate,
                startingPrice:
                  creator.packages.length > 0 ? creator.packages[0].price : 300,
                rating: creator.rating,
                reviewsCount: creator.reviewsCount,
                completedOrders: creator.completedOrders,
                portfolioJson: creator.portfolioJson,
                user: {
                  id: creator.user.id,
                  name: creator.user.name,
                  city: creator.user.city,
                  isVerified: creator.user.isVerified,
                  avatarUrl: creator.user.avatarUrl,
                },
              })
            }
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
              isSaved(creator.id)
                ? "border-[#6D28D9] bg-[#6D28D9] text-[#A3E635]"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-[#6D28D9]"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved(creator.id) ? "fill-current" : ""}`} />
            {isSaved(creator.id)
              ? lang === "ar"
                ? "محفوظ في القائمة المختصرة (Shortlist)"
                : "Dans votre Shortlist"
              : lang === "ar"
              ? "حفظ للمقارنة (Shortlist)"
              : "Ajouter à la Shortlist"}
          </button>
        </div>
      </div>

      {/* Video Portfolio Showcase (Watch before ordering!) */}
      <VideoPortfolioGallery
        items={portfolio}
        creatorName={creator.user.name}
        onBookClick={() => {
          document.getElementById("packages-section")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* Packages Section */}
      <div id="packages-section" className="mt-10">
        <h2 className="text-xl font-extrabold text-slate-900">{t.creators.packages}</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          {creator.packages.map((pkg) => {
            const platformLabel =
              CONTENT_TYPES.find((c) => c.id === pkg.platform)?.[lang] || pkg.platform;
            return (
              <div
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-400"
              >
                <div>
                  <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    {platformLabel}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">
                    {lang === "ar" ? pkg.titleAr : pkg.titleFr}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    {lang === "ar" ? pkg.descriptionAr : pkg.descriptionFr}
                  </p>
                  <div className="mt-4 flex items-center gap-4 text-xs font-semibold text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {pkg.deliveryDays} {t.creators.deliveryDays}
                    </span>
                    <span className="flex items-center gap-1">
                      <RefreshCw className="h-3.5 w-3.5" />
                      {pkg.revisions} {t.creators.revisions}
                    </span>
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <div className="mb-3 flex items-baseline justify-between">
                    <span className="text-2xl font-extrabold text-slate-900">
                      {formatMAD(pkg.price, lang)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Escrow
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      if (!user) {
                        router.push("/auth?mode=login");
                        return;
                      }
                      if (user.role !== "BRAND") {
                        alert(
                          lang === "ar"
                            ? "سجل الدخول بحساب براند باش تقدر تحجز باقة."
                            : "Connectez-vous avec un compte Marque pour réserver."
                        );
                        return;
                      }
                      setError("");
                      setSuccess("");
                      setSelectedPkg(pkg);
                    }}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                  >
                    {t.creators.bookNow}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reviews Section */}
      <div className="mt-10">
        <h2 className="text-xl font-extrabold text-slate-900">{t.creators.reviews}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {creator.user.reviewsReceived.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 md:col-span-2">
              {lang === "ar" ? "لا توجد تقييمات بعد." : "Aucun avis pour le moment."}
            </div>
          ) : (
            creator.user.reviewsReceived.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {rev.brand.companyName || rev.brand.name}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Booking Escrow Modal */}
      {selectedPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">{t.creators.orderModalTitle}</h3>
              <button
                onClick={() => setSelectedPkg(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBook} className="mt-4 space-y-4">
              {isReorderFlow && (
                <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-extrabold text-[#6D28D9]">
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {lang === "ar"
                      ? `إعادة طلب سريعة من ${creator.user.name} — نفس الباقة جاهزة للحجز!`
                      : `Re-commande rapide auprès de ${creator.user.name} — même pack pré-sélectionné !`}
                  </span>
                </div>
              )}
              {(() => {
                const activeOptions = usageRightsConfig.enabled
                  ? usageRightsConfig.options.filter((o) => o.enabled)
                  : [];
                const selectedOpt =
                  activeOptions.find((o) => o.id === usageRights) || activeOptions[0];
                const rightsFee =
                  usageRightsConfig.enabled && selectedOpt
                    ? Math.round(selectedPkg.price * selectedOpt.multiplier)
                    : 0;
                const grandTotal = selectedPkg.price + rightsFee;
                return (
                  <>
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <div className="text-sm font-bold text-slate-900">
                        {lang === "ar" ? selectedPkg.titleAr : selectedPkg.titleFr}
                      </div>
                      {rightsFee > 0 && (
                        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-600">
                          <span>
                            {lang === "ar"
                              ? "سعر الباقة + حقوق الاستخدام:"
                              : "Pack + Droits d'usage :"}
                          </span>
                          <span className="font-bold text-slate-800">
                            {formatMAD(selectedPkg.price, lang)} + {formatMAD(rightsFee, lang)}
                          </span>
                        </div>
                      )}
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-slate-600">{t.creators.totalToLock}:</span>
                        <span className="text-lg font-extrabold text-[#6D28D9]">
                          {formatMAD(grandTotal, lang)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                        <span>{t.dashboard.availableBalance}:</span>
                        <span className="font-bold text-slate-800">
                          {formatMAD(user?.walletBalance || 0, lang)}
                        </span>
                      </div>
                    </div>

                    {/* Usage Rights Selector (only shown when enabled in Admin Settings) */}
                    {usageRightsConfig.enabled && activeOptions.length > 0 && (
                      <div>
                        <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
                          {lang === "ar"
                            ? "مدة وحقوق استخدام الفيديو (Usage Rights):"
                            : "Durée & Droits d'utilisation vidéo (Usage Rights) :"}
                        </label>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {activeOptions.map((opt) => {
                            const active = (selectedOpt?.id || "ORGANIC_ONLY") === opt.id;
                            const extraFee = Math.round(selectedPkg.price * opt.multiplier);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setUsageRights(opt.id)}
                                className={`rounded-xl border p-2.5 text-start transition ${
                                  active
                                    ? "border-[#6D28D9] bg-violet-50 ring-1 ring-[#6D28D9]"
                                    : "border-slate-200 bg-white hover:border-violet-300"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-extrabold text-slate-900">
                                    {opt[lang]}
                                  </span>
                                  <span
                                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                      extraFee === 0
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-violet-100 text-[#6D28D9]"
                                    }`}
                                  >
                                    {extraFee === 0
                                      ? lang === "ar"
                                        ? "مشمول"
                                        : "Inclus"
                                      : `+${formatMAD(extraFee, lang)}`}
                                  </span>
                                </div>
                                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                                  {lang === "ar" ? opt.descAr : opt.descFr}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Agency Client Brand Selector (only if Brand manages client brands) */}
              {clientBrands.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-slate-700">
                    {lang === "ar"
                      ? "تخصيص الطلب لعلامة تجارية (وضع الوكالة — اختياري):"
                      : "Attribuer à une marque cliente (Agence — optionnel) :"}
                  </label>
                  <select
                    value={selectedClientBrandId}
                    onChange={(e) => setSelectedClientBrandId(e.target.value)}
                    className="w-full rounded-xl border border-violet-200 bg-violet-50/40 px-3 py-2 text-xs font-bold text-slate-800 focus:border-[#6D28D9] focus:outline-none"
                  >
                    <option value="">
                      {lang === "ar" ? "الحساب الرئيسي للبراند" : "Compte principal"}
                    </option>
                    {clientBrands.map((cb) => (
                      <option key={cb.id} value={cb.id}>
                        🏢 {cb.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Smart Brief Generator */}
              <BriefGenerator
                packageTitle={lang === "ar" ? selectedPkg.titleAr : selectedPkg.titleFr}
                onGenerate={(generated) => setBrief(generated)}
              />

              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700">
                  {t.creators.briefLabel}
                </label>
                <textarea
                  required
                  rows={5}
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder={t.creators.briefPlaceholder}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm leading-relaxed focus:border-[#6D28D9] focus:outline-none"
                />
              </div>

              {/* Optional Product Photos */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  {lang === "ar"
                    ? "صور المنتج أو أمثلة مرجعية (اختياري — حتى 5 صور)"
                    : "Photos du produit ou références (optionnel — max 5)"}
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  {briefImages.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative h-16 w-16 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                    >
                      <img
                        src={imgUrl}
                        alt={`Product ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setBriefImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-0.5 end-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {briefImages.length < 5 && (
                    <label
                      className={`flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition hover:border-emerald-400 hover:bg-emerald-50/50 hover:text-emerald-700 ${
                        uploadingImg ? "pointer-events-none opacity-60" : ""
                      }`}
                    >
                      {uploadingImg ? (
                        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                      ) : (
                        <>
                          <ImagePlus className="h-5 w-5" />
                          <span className="mt-0.5 text-[10px] font-bold">
                            {lang === "ar" ? "إضافة" : "Ajouter"}
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        disabled={uploadingImg}
                        onChange={handleProductImagesSelect}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{t.creators.commissionNote}</span>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-100 p-3 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting || uploadingImg}
                  className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? "..." : t.creators.confirmOrder}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
