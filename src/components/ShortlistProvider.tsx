"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Bookmark,
  X,
  Scale,
  BadgeCheck,
  Star,
  MapPin,
  Users,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Play,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import { formatFollowers, formatMAD, NICHES } from "@/lib/constants";
import type { CreatorCardData } from "./CreatorCard";

const STORAGE_KEY = "wessal_shortlist_v1";
const MAX_SHORTLIST = 6;

interface ShortlistContextValue {
  items: CreatorCardData[];
  isSaved: (id: string) => boolean;
  toggle: (creator: CreatorCardData) => void;
  remove: (id: string) => void;
  clear: () => void;
  openCompare: () => void;
}

const ShortlistContext = createContext<ShortlistContextValue>({
  items: [],
  isSaved: () => false,
  toggle: () => {},
  remove: () => {},
  clear: () => {},
  openCompare: () => {},
});

export function useShortlist() {
  return useContext(ShortlistContext);
}

export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const { lang, dir } = useLang();
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const [items, setItems] = useState<CreatorCardData[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.slice(0, MAX_SHORTLIST));
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items, hydrated]);

  const isSaved = useCallback(
    (id: string) => items.some((c) => c.id === id),
    [items]
  );

  const toggle = useCallback((creator: CreatorCardData) => {
    setItems((prev) => {
      if (prev.some((c) => c.id === creator.id)) {
        return prev.filter((c) => c.id !== creator.id);
      }
      if (prev.length >= MAX_SHORTLIST) {
        return [...prev.slice(1), creator];
      }
      return [...prev, creator];
    });
  }, []);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    setCompareOpen(false);
  }, []);

  const minPrice =
    items.length > 0 ? Math.min(...items.map((c) => c.startingPrice)) : null;
  const maxEngagement =
    items.length > 0 ? Math.max(...items.map((c) => c.engagementRate)) : null;

  return (
    <ShortlistContext.Provider
      value={{
        items,
        isSaved,
        toggle,
        remove,
        clear,
        openCompare: () => setCompareOpen(true),
      }}
    >
      {children}

      {/* Floating Shortlist Bar */}
      {hydrated && items.length > 0 && (
        <div className="fixed bottom-4 inset-x-3 z-40 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-violet-400/30 bg-[#0F172A]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md print:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9] text-[#A3E635]">
              <Bookmark className="h-4 w-4 fill-current" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-white">
                {lang === "ar"
                  ? `القائمة المختصرة (${items.length}/${MAX_SHORTLIST})`
                  : `Shortlist (${items.length}/${MAX_SHORTLIST})`}
              </div>
              <div className="truncate text-[11px] text-slate-300">
                {items.map((c) => c.user.name.split(" ")[0]).join(" • ")}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A3E635] px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-xs transition hover:bg-lime-300"
            >
              <Scale className="h-3.5 w-3.5" />
              <span>{lang === "ar" ? "مقارنة الآن" : "Comparer"}</span>
            </button>
            <button
              type="button"
              onClick={clear}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-rose-400"
              title={lang === "ar" ? "تفريغ القائمة" : "Vider la liste"}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareOpen && (
        <div
          onClick={() => setCompareOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-[#0F172A] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6D28D9] text-[#A3E635]">
                  <Scale className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    {lang === "ar"
                      ? `مقارنة صناع المحتوى المحفوظين (${items.length})`
                      : `Comparaison des créateurs (${items.length})`}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {lang === "ar"
                      ? "قارن الأسعار، التفاعل، التوثيق وعدد الفيديوهات لاختيار الأنسب لمنتجك"
                      : "Comparez les tarifs, l'engagement et la vérification pour choisir le meilleur profil"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={clear}
                    className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                  >
                    {lang === "ar" ? "مسح الكل" : "Tout effacer"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  className="rounded-xl bg-white/10 p-2 text-slate-300 hover:bg-white/20 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-auto p-5">
              {items.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  {lang === "ar"
                    ? "لم تحفظ أي صانع محتوى للمقارنة بعد."
                    : "Aucun créateur dans votre shortlist pour le moment."}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((c) => {
                    const nicheObj = NICHES.find((n) => n.id === c.niche);
                    const nicheLabel = nicheObj ? nicheObj[lang] : c.niche;
                    let videoCount = 0;
                    try {
                      const p = JSON.parse(c.portfolioJson || "[]");
                      if (Array.isArray(p)) videoCount = p.length;
                    } catch {
                      videoCount = 0;
                    }
                    const isBestPrice = items.length > 1 && minPrice === c.startingPrice;
                    const isBestEng = items.length > 1 && maxEngagement === c.engagementRate;

                    return (
                      <div
                        key={c.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              {c.user.avatarUrl ? (
                                <img
                                  src={c.user.avatarUrl}
                                  alt={c.user.name}
                                  className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                                />
                              ) : (
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9] text-sm font-extrabold text-white">
                                  {c.user.name.slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1 truncate text-sm font-extrabold text-slate-900">
                                  <span className="truncate">{c.user.name}</span>
                                  {c.user.isVerified && (
                                    <BadgeCheck className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500">@{c.handle}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => remove(c.id)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title={lang === "ar" ? "إزالة" : "Retirer"}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-3 space-y-2 rounded-xl bg-white p-3 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">
                                {lang === "ar" ? "السعر الابتدائي" : "Tarif dès"}
                              </span>
                              <span
                                className={`font-extrabold ${
                                  isBestPrice
                                    ? "rounded-md bg-lime-100 px-2 py-0.5 text-slate-900"
                                    : "text-[#6D28D9]"
                                }`}
                              >
                                {formatMAD(c.startingPrice, lang)}
                                {isBestPrice && (lang === "ar" ? " • الأفضل" : " • Top")}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">
                                {lang === "ar" ? "التخصص" : "Niche"}
                              </span>
                              <span className="font-bold text-slate-800">{nicheLabel}</span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">
                                {lang === "ar" ? "المدينة" : "Ville"}
                              </span>
                              <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                                <MapPin className="h-3 w-3 text-slate-400" />
                                {c.user.city || "—"}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">
                                {lang === "ar" ? "المتابعون" : "Abonnés"}
                              </span>
                              <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                                <Users className="h-3 w-3 text-[#6D28D9]" />
                                {formatFollowers(c.followersCount)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">
                                {lang === "ar" ? "نسبة التفاعل" : "Engagement"}
                              </span>
                              <span
                                className={`font-extrabold ${
                                  isBestEng
                                    ? "rounded-md bg-violet-100 px-2 py-0.5 text-[#6D28D9]"
                                    : "text-slate-800"
                                }`}
                              >
                                {c.engagementRate}%
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">
                                {lang === "ar" ? "التقييم / الطلبات" : "Note / Commandes"}
                              </span>
                              <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                {c.rating.toFixed(1)} ({c.completedOrders})
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">
                                {lang === "ar" ? "أعمال الفيديو" : "Portfolio Vidéo"}
                              </span>
                              <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                                <Play className="h-3 w-3 text-[#6D28D9]" />
                                {videoCount}
                              </span>
                            </div>
                          </div>
                        </div>

                        <Link
                          href={`/creators/${c.id}`}
                          onClick={() => setCompareOpen(false)}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6D28D9] py-2.5 text-xs font-extrabold text-white transition hover:bg-violet-800"
                        >
                          {lang === "ar" ? "عرض الملف والحجز" : "Voir le profil & réserver"}
                          <Arrow className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ShortlistContext.Provider>
  );
}
