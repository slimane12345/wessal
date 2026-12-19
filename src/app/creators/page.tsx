"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Search, SlidersHorizontal, BadgeCheck } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { CreatorCard, CreatorCardData } from "@/components/CreatorCard";
import { SmartMatchWidget } from "@/components/SmartMatchWidget";
import { MOROCCAN_CITIES, NICHES } from "@/lib/constants";

export default function CreatorsPage() {
  const { lang, t } = useLang();
  const [creators, setCreators] = useState<CreatorCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [niche, setNiche] = useState("");
  const [creatorType, setCreatorType] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const loadCreators = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (city) params.set("city", city);
    if (niche) params.set("niche", niche);
    if (creatorType) params.set("type", creatorType);
    if (verifiedOnly) params.set("verified", "true");

    try {
      const res = await fetch(`/api/creators?${params.toString()}`);
      const data = await res.json();
      setCreators(data.creators || []);
    } finally {
      setLoading(false);
    }
  }, [q, city, niche, creatorType, verifiedOnly]);

  useEffect(() => {
    const timer = setTimeout(loadCreators, 200);
    return () => clearTimeout(timer);
  }, [loadCreators]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-slate-900">{t.creators.title}</h1>
        <p className="mt-1 text-slate-600">{t.creators.subtitle}</p>
      </div>

      {/* Smart Matching Widget */}
      <SmartMatchWidget />

      {/* Filters Bar */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-3 start-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.creators.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 ps-10 pe-3 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            <option value="">{t.creators.allNiches}</option>
            {NICHES.map((n) => (
              <option key={n.id} value={n.id}>
                {n[lang]}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            <option value="">{t.creators.allCities}</option>
            {MOROCCAN_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={creatorType}
            onChange={(e) => setCreatorType(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            <option value="">{t.creators.allTypes}</option>
            <option value="UGC">{t.creators.typeUgc}</option>
            <option value="MICRO_INFLUENCER">{t.creators.typeMicro}</option>
            <option value="BOTH">{t.creators.typeBoth}</option>
          </select>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <BadgeCheck className="h-4 w-4 text-emerald-600" />
            {t.creators.verifiedOnly}
          </label>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              {creators.length} {lang === "ar" ? "نتيجة" : "résultats"}
            </span>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-[395px] animate-pulse rounded-[28px] bg-slate-200/70" />
          ))}
        </div>
      ) : creators.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          {t.creators.noResults}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {creators.map((c) => (
            <CreatorCard key={c.id} creator={c} />
          ))}
        </div>
      )}
    </div>
  );
}
