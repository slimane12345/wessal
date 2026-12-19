"use client";

import React from "react";
import Link from "next/link";
import {
  BadgeCheck,
  MapPin,
  Star,
  Users,
  Play,
  Bookmark,
  Award,
  TrendingUp,
} from "lucide-react";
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
  instagramUrl?: string | null;
  tiktokUrl?: string | null;
  youtubeUrl?: string | null;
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

const PORTRAIT_GRADIENTS = [
  "from-[#1E1B4B] via-[#4C1D95] to-[#6D28D9]",
  "from-[#0F172A] via-[#1E293B] to-[#6D28D9]",
  "from-[#312E81] via-[#6D28D9] to-[#0F172A]",
  "from-[#0F172A] via-[#3B0764] to-[#7C3AED]",
  "from-[#1E1B4B] via-[#0F172A] to-[#4C1D95]",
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
  const gradient = PORTRAIT_GRADIENTS[creator.user.name.length % PORTRAIT_GRADIENTS.length];

  let portfolioCount = 0;
  let coverImage: string | null = creator.user.avatarUrl || null;
  try {
    const parsed = JSON.parse(creator.portfolioJson || "[]");
    if (Array.isArray(parsed)) {
      portfolioCount = parsed.length;
      if (!coverImage) {
        const imgItem = parsed.find(
          (p: { mediaUrl?: string }) =>
            typeof p?.mediaUrl === "string" &&
            /\.(jpg|jpeg|png|webp)(\?|$)/i.test(p.mediaUrl)
        );
        if (imgItem?.mediaUrl) coverImage = imgItem.mediaUrl;
      }
    }
  } catch {
    portfolioCount = 0;
  }

  return (
    <div className="group relative rounded-[30px] border border-slate-200/90 bg-white p-1.5 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-violet-300 hover:shadow-xl">
      <Link
        href={`/creators/${creator.id}`}
        className="relative flex aspect-[3/4.15] min-h-[385px] w-full flex-col justify-between overflow-hidden rounded-[24px] bg-[#0F172A]"
      >
        {/* Full-bleed Portrait Background */}
        {coverImage ? (
          <img
            src={coverImage}
            alt={creator.user.name}
            className="absolute inset-0 h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className={`absolute inset-0 flex items-start justify-center bg-gradient-to-br ${gradient} pt-16`}
          >
            <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 text-4xl font-black tracking-tight text-white/90 ring-1 ring-white/20 backdrop-blur-xs">
              {initials}
            </div>
          </div>
        )}

        {/* Subtle Top & Bottom Scrim for Depth */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/55" />

        {/* Top Floating Pills */}
        <div className="relative z-10 flex items-start justify-between gap-2 p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white/88 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow-xs backdrop-blur-md">
              {nicheLabel}
            </span>
            {creator.isFoundingCreator && (
              <span className="rounded-full bg-[#0F172A]/85 px-2.5 py-1 text-[10px] font-extrabold text-[#A3E635] shadow-xs backdrop-blur-md">
                👑 Founding
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {portfolioCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-1 text-[10px] font-extrabold text-[#A3E635] backdrop-blur-md">
                <Play className="h-2.5 w-2.5 fill-current" />
                {portfolioCount}
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggle(creator);
              }}
              title={
                saved
                  ? lang === "ar"
                    ? "إزالة من القائمة المختصرة"
                    : "Retirer de la shortlist"
                  : lang === "ar"
                  ? "حفظ للمقارنة (Shortlist)"
                  : "Ajouter à la shortlist"
              }
              className={`flex h-8 w-8 items-center justify-center rounded-full shadow-xs backdrop-blur-md transition ${
                saved
                  ? "bg-[#6D28D9] text-[#A3E635]"
                  : "bg-white/85 text-slate-700 hover:bg-[#6D28D9] hover:text-white"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
            </button>
          </div>
        </div>

        {/* Bottom Frosted Glass Info Panel (like reference screenshot) */}
        <div className="relative z-10 m-2.5 rounded-[20px] border border-white/65 bg-white/84 p-3.5 text-slate-900 shadow-lg backdrop-blur-xl transition group-hover:bg-white/92">
          {/* Name + Verified */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1">
              <h3 className="truncate text-[16px] font-extrabold leading-tight text-slate-950">
                {creator.user.name}
              </h3>
              {creator.user.isVerified && (
                <BadgeCheck
                  className="h-4 w-4 shrink-0 text-[#6D28D9]"
                  aria-label={t.featured.verified}
                />
              )}
            </div>
            {creator.creatorScore && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-extrabold text-[#A3E635]">
                <Award className="h-2.5 w-2.5" />
                {creator.creatorScore.score}
              </span>
            )}
          </div>

          <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-500">
            @{creator.handle}
          </p>

          {/* Short Bio */}
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-700">
            {lang === "ar" ? creator.bioAr : creator.bioFr}
          </p>

          {/* Compact Metrics Strip */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-extrabold text-slate-900">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-[#6D28D9]" />
              {formatFollowers(creator.followersCount)}
            </span>
            <span className="inline-flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
              {creator.engagementRate}%
            </span>
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {creator.rating.toFixed(1)}
            </span>
          </div>

          {/* Bottom Row: City + Starting Price */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-900/10 pt-2.5 text-xs">
            <span className="inline-flex min-w-0 items-center gap-1 truncate font-semibold text-slate-600">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span className="truncate">{creator.user.city || "Maroc"}</span>
            </span>

            <span className="shrink-0 text-[11px] font-semibold text-slate-600">
              {lang === "ar" ? "ابتداءً من" : "dès"}{" "}
              <strong className="text-[13px] font-black text-slate-950">
                {formatMAD(creator.startingPrice, lang)}
              </strong>
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
