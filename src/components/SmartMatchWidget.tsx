"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  BadgeCheck,
  MapPin,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Wand2,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import { formatMAD, MOROCCAN_CITIES, NICHES } from "@/lib/constants";

interface MatchedCreator {
  id: string;
  handle: string;
  niche: string;
  creatorType: string;
  startingPrice: number;
  matchScore: number;
  reasonsAr: string[];
  reasonsFr: string[];
  recommendedPackage: {
    id: string;
    titleAr: string;
    titleFr: string;
    price: number;
    deliveryDays: number;
  } | null;
  user: {
    id: string;
    name: string;
    city: string | null;
    isVerified: boolean;
    avatarUrl?: string | null;
  };
}

export function SmartMatchWidget() {
  const { lang, dir } = useLang();
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  const [expanded, setExpanded] = useState(false);
  const [productDescription, setProductDescription] = useState("");
  const [niche, setNiche] = useState("");
  const [city, setCity] = useState("");
  const [budget, setBudget] = useState("");
  const [creatorType, setCreatorType] = useState("UGC");

  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [detectedNiche, setDetectedNiche] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchedCreator[]>([]);

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/creators/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productDescription,
          niche,
          city,
          budget: budget ? Number(budget) : undefined,
          creatorType,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMatches(data.matches || []);
        setDetectedNiche(data.detectedNiche || null);
        setHasSearched(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-8 overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white shadow-lg">
      {/* Header Bar */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start transition hover:bg-white/5 sm:px-6 sm:py-5"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
            <Wand2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-white sm:text-lg">
                {lang === "ar"
                  ? "المطابقة الذكية (Smart Matching)"
                  : "Smart Matching — Trouvez le créateur idéal"}
              </h2>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/30">
                AI Match
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              {lang === "ar"
                ? "صِف منتجك وميزانيتك وسنقترح لك فوراً أفضل صناع المحتوى الأنسب لمشروعك."
                : "Décrivez votre produit et votre budget pour obtenir instantanément les créateurs les plus pertinents."}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-emerald-200">
          <span className="hidden sm:inline">
            {expanded
              ? lang === "ar"
                ? "إخفاء"
                : "Masquer"
              : lang === "ar"
              ? "جرّب الآن"
              : "Essayer"}
          </span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {/* Expandable Form & Results */}
      {expanded && (
        <div className="border-t border-white/10 px-5 py-5 sm:px-6">
          <form onSubmit={handleMatch} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-emerald-200">
                {lang === "ar"
                  ? "ما هو منتجك أو خدمتك؟ (مثال: سيروم فيتامين C للبشرة في الدار البيضاء)"
                  : "Quel est votre produit ou service ? (ex: Sérum vitamine C à Casablanca)"}
              </label>
              <input
                type="text"
                required
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                placeholder={
                  lang === "ar"
                    ? "اكتب وصفاً مختصراً لمنتجك، الجمهور المستهدف، ونوع الفيديو..."
                    : "Décrivez votre produit, votre cible et le style de vidéo souhaité..."
                }
                className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-emerald-400 focus:bg-white/15 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-300">
                  {lang === "ar" ? "التخصص (أو تلقائي)" : "Niche (ou auto)"}
                </label>
                <select
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="">
                    {lang === "ar" ? "✨ اكتشاف تلقائي حسب الوصف" : "✨ Détection automatique"}
                  </option>
                  {NICHES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-300">
                  {lang === "ar" ? "الميزانية القصوى (درهم)" : "Budget max (MAD)"}
                </label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="Ex: 500"
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-300">
                  {lang === "ar" ? "المدينة (اختياري)" : "Ville (optionnel)"}
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="">{lang === "ar" ? "كل المدن المغربية" : "Toutes les villes"}</option>
                  {MOROCCAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-300">
                  {lang === "ar" ? "نوع صانع المحتوى" : "Type de créateur"}
                </label>
                <select
                  value={creatorType}
                  onChange={(e) => setCreatorType(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="">{lang === "ar" ? "الكل" : "Tous"}</option>
                  <option value="UGC">UGC</option>
                  <option value="MICRO_INFLUENCER">Micro-Influencer</option>
                  <option value="BOTH">UGC + Influencer</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-md transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {lang === "ar" ? "اقترح أفضل المؤثرين الآن" : "Trouver mes meilleurs matchs"}
              </button>
            </div>
          </form>

          {/* Results */}
          {hasSearched && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-emerald-300">
                  {lang === "ar"
                    ? `أفضل النتائج المقترحة لمنتجك (${matches.length})`
                    : `Meilleurs créateurs recommandés (${matches.length})`}
                </div>
                {detectedNiche && (
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                    {lang === "ar" ? "التخصص المكتشف:" : "Niche détectée :"} {detectedNiche}
                  </span>
                )}
              </div>

              {matches.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center text-xs text-slate-300">
                  <p>
                    {lang === "ar"
                      ? "لا يوجد صناع محتوى مطابقون حالياً. يمكنك نشر حملة مفتوحة ليقدم لك المؤثرون عروضهم!"
                      : "Aucun créateur correspondant pour le moment. Publiez une campagne ouverte pour recevoir des propositions !"}
                  </p>
                  <Link
                    href="/campaigns"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 font-extrabold text-slate-950 hover:bg-emerald-400"
                  >
                    {lang === "ar" ? "انشر حملة مجاناً" : "Publier une campagne"}
                    <Arrow className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {matches.map((m) => {
                    const reasons = lang === "ar" ? m.reasonsAr : m.reasonsFr;
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs transition hover:border-emerald-400/50 hover:bg-white/15"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              {m.user.avatarUrl ? (
                                <img
                                  src={m.user.avatarUrl}
                                  alt={m.user.name}
                                  className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-white/20"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-extrabold text-white">
                                  {m.user.name.slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1 truncate text-sm font-extrabold text-white">
                                  <span className="truncate">{m.user.name}</span>
                                  {m.user.isVerified && (
                                    <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                                  <span>@{m.handle}</span>
                                  {m.user.city && (
                                    <span className="inline-flex items-center gap-0.5">
                                      • <MapPin className="h-3 w-3" /> {m.user.city}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <span className="shrink-0 rounded-full bg-emerald-400/20 px-2.5 py-1 text-xs font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                              {m.matchScore}%
                            </span>
                          </div>

                          {/* Match Reasons */}
                          {reasons.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {reasons.map((r, i) => (
                                <span
                                  key={i}
                                  className="rounded-lg bg-slate-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-200"
                                >
                                  ✓ {r}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                          <div className="text-xs">
                            <span className="block text-[10px] text-slate-400">
                              {m.recommendedPackage
                                ? lang === "ar"
                                  ? "الباقة المقترحة:"
                                  : "Pack recommandé :"
                                : lang === "ar"
                                ? "ابتداءً من:"
                                : "À partir de :"}
                            </span>
                            <span className="font-extrabold text-emerald-300">
                              {formatMAD(
                                m.recommendedPackage?.price ?? m.startingPrice,
                                lang
                              )}
                            </span>
                          </div>

                          <Link
                            href={`/creators/${m.id}`}
                            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-300"
                          >
                            {lang === "ar" ? "عرض وحجز" : "Voir & réserver"}
                            <Arrow className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
