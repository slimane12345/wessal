"use client";

import React from "react";
import Link from "next/link";
import { BadgeCheck, MapPin, Star, Users, Sparkles } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { formatFollowers, formatMAD, NICHES } from "@/lib/constants";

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
  user: {
    id: string;
    name: string;
    city: string | null;
    isVerified: boolean;
  };
}

const AVATAR_GRADIENTS = [
  "from-emerald-500 to-teal-700",
  "from-indigo-500 to-violet-700",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-700",
  "from-cyan-500 to-blue-700",
];

export function CreatorCard({ creator }: { creator: CreatorCardData }) {
  const { lang, t } = useLang();
  const nicheObj = NICHES.find((n) => n.id === creator.niche);
  const nicheLabel = nicheObj ? nicheObj[lang] : creator.niche;
  const initials = creator.user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const gradient = AVATAR_GRADIENTS[creator.user.name.length % AVATAR_GRADIENTS.length];

  const typeLabel =
    creator.creatorType === "UGC"
      ? t.creators.typeUgc
      : creator.creatorType === "MICRO_INFLUENCER"
      ? t.creators.typeMicro
      : t.creators.typeBoth;

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-base font-extrabold text-white shadow-sm`}
            >
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-slate-900">{creator.user.name}</h3>
                {creator.user.isVerified && (
                  <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label={t.featured.verified} />
                )}
              </div>
              <p className="text-xs font-medium text-slate-500">@{creator.handle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{creator.rating.toFixed(1)}</span>
          </div>
        </div>

        {/* Tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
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
            <Users className="h-3.5 w-3.5 text-emerald-600" />
            {formatFollowers(creator.followersCount)} {t.featured.followers}
          </span>
          <span>
            {t.featured.startingFrom}{" "}
            <strong className="text-sm font-extrabold text-emerald-700">
              {formatMAD(creator.startingPrice, lang)}
            </strong>
          </span>
        </div>

        <Link
          href={`/creators/${creator.id}`}
          className="block w-full rounded-xl bg-slate-900 py-2.5 text-center text-xs font-bold text-white transition group-hover:bg-emerald-600"
        >
          {t.featured.viewProfile}
        </Link>
      </div>
    </div>
  );
}
