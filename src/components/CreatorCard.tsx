"use client";

import React from "react";
import Link from "next/link";
import { BadgeCheck, MapPin, Star, Users, Sparkles, Play, Bookmark, Award } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { useShortlist } from "./ShortlistProvider";
import { formatFollowers, formatMAD, NICHES } from "@/lib/constants";
import type { CreatorScoreResult } from "@/lib/creator-score";

export interface CreatorCardData {
  id: string;
  handle: string;
  bioAr: string;
  bioFr: string;
  niche: string;
  creatorType: string;
  followersCount: number;
  engagementRate: number;
  startingPrice: number;
  rating: number;
  reviewsCount: number;
  completedOrders: number;
  isFoundingCreator?: boolean;
  portfolioJson?: string;
  creatorScore?: CreatorScoreResult;
  user: {
    id: string;
    name: string;
    city: string | null;
    isVerified: boolean;
    avatarUrl?: string | null;
  };
}

const AVATAR_GRADIENTS = [
  "from-[#6D28D9] to-indigo-800",
  "from-slate-800 to-[#6D28D9]",
  "from-violet-600 to-fuchsia-700",
  "from-indigo-600 to-violet-700",
  "from-[#0F172A] to-violet-800",
];

export function CreatorCard({ creator }: { creator: CreatorCardData }) {
  const { lang, t } = useLang();
  const { isSaved, toggle } = useShortlist();
  const saved = isSaved(creator.id);
  const nicheObj = NICHES.find((n) => n.id === creator.niche);
  const nicheLabel = nicheObj ? nicheObj[lang] : creator.niche;
  const initials = creator.user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const gradient = AVATAR_GRADIENTS[creator.user.name.length % AVATAR_GRADIENTS.length];

  let portfolioCount = 0;
  try {
    const parsed = JSON.parse(creator.portfolioJson || "[]");
    if (Array.isArray(parsed)) portfolioCount = parsed.length;
  } catch {
    portfolioCount = 0;
  }

  const typeLabel =
    creator.creatorType === "UGC"
      ? t.creators.typeUgc
      : creator.creatorType === "MICRO_INFLUENCER"
      ? t.creators.typeMicro
      : t.creators.typeBoth;

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-md">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {creator.user.avatarUrl ? (
              <img
                src={creator.user.avatarUrl}
                alt={creator.user.name}
                className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-slate-200"
              />
            ) : (
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-base font-extrabold text-white shadow-sm`}
              >
                {initials}
              </div>
            )}
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-slate-900">{creator.user.name}</h3>
                {creator.user.isVerified && (
                  <BadgeCheck className="h-4 w-4 text-[#6D28D9]" aria-label={t.featured.verified} />
                )}
              </div>
              <p className="text-xs font-medium text-slate-500">@{creator.handle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{creator.rating.toFixed(1)}</span>
            </div>
            <button
              type="button"
              onClick={() => toggle(creator)}
              title={
                saved
                  ? lang === "ar"
                    ? "إزالة من القائمة المختصرة"
                    : "Retirer de la shortlist"
                  : lang === "ar"
                  ? "حفظ للمقارنة (Shortlist)"
                  : "Ajouter à la shortlist"
              }
              className={`rounded-lg border p-1.5 transition ${
                saved
                  ? "border-[#6D28D9] bg-[#6D28D9] text-[#A3E635]"
                  : "border-slate-200 bg-white text-slate-400 hover:border-violet-300 hover:bg-violet-50 hover:text-[#6D28D9]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
            </button>
          </div>
        </div>

        {/* Tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {creator.isFoundingCreator && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0F172A] to-[#6D28D9] px-2.5 py-0.5 text-[10px] font-extrabold text-[#A3E635] shadow-xs">
              👑 Founding Creator
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9]">
            <Sparkles className="h-3 w-3" />
            {typeLabel}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            {nicheLabel}
          </span>
          {creator.user.city && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              <MapPin className="h-3 w-3" />
              {creator.user.city}
            </span>
          )}
          {portfolioCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[10px] font-extrabold text-[#A3E635]">
              <Play className="h-2.5 w-2.5 fill-current" />
              {portfolioCount} {lang === "ar" ? "فيديو" : "vidéos"}
            </span>
          )}
          {creator.creatorScore && (
            <span
              title={lang === "ar" ? "تقييم الأداء الحقيقي على وصال" : "Score de performance réel Wessal"}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                creator.creatorScore.score >= 85
                  ? "bg-lime-100 text-slate-950 ring-1 ring-lime-400/60"
                  : creator.creatorScore.score >= 70
                  ? "bg-violet-100 text-[#6D28D9]"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <Award className="h-3 w-3" />
              Score {creator.creatorScore.score}/100
            </span>
          )}
        </div>

        {/* Bio */}
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {lang === "ar" ? creator.bioAr : creator.bioFr}
        </p>
      </div>

      {/* Footer stats & CTA */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1 font-semibold text-slate-700">
            <Users className="h-3.5 w-3.5 text-[#6D28D9]" />
            {formatFollowers(creator.followersCount)} {t.featured.followers}
          </span>
          <span>
            {t.featured.startingFrom}{" "}
            <strong className="text-sm font-extrabold text-[#6D28D9]">
              {formatMAD(creator.startingPrice, lang)}
            </strong>
          </span>
        </div>

        <Link
          href={`/creators/${creator.id}`}
          className="block w-full rounded-xl bg-[#0F172A] py-2.5 text-center text-xs font-bold text-white transition group-hover:bg-[#6D28D9]"
        >
          {t.featured.viewProfile}
        </Link>
      </div>
    </div>
  );
}
