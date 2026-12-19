"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Sparkles,
  Wallet,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  TrendingUp,
  BadgePercent,
  Video,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { CreatorCard, CreatorCardData } from "@/components/CreatorCard";

export default function HomePage() {
  const { lang, dir, t } = useLang();
  const [featured, setFeatured] = useState<CreatorCardData[]>([]);
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  useEffect(() => {
    fetch("/api/creators?featured=true")
      .then((r) => r.json())
      .then((d) => setFeatured(d.creators || []))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0F172A] via-[#131130] to-[#2E1065] py-20 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(109,40,217,0.42),transparent_52%),radial-gradient(circle_at_bottom_left,rgba(163,230,53,0.12),transparent_45%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#A3E635]/35 bg-[#6D28D9]/30 px-4 py-1.5 text-xs font-bold text-[#D9F99D] backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#A3E635]" />
              <span>{t.hero.badge}</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t.hero.title}
            </h1>

            <p className="mt-6 text-base leading-relaxed text-slate-300 sm:text-lg">
              {t.hero.subtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/creators"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#A3E635] px-7 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-lime-400/20 transition hover:bg-lime-300"
              >
                {t.hero.ctaBrand}
                <Arrow className="h-4 w-4" />
              </Link>
              <Link
                href="/auth?mode=register&role=CREATOR"
                className="inline-flex items-center gap-2 rounded-2xl border border-violet-300/30 bg-[#6D28D9]/40 px-7 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-[#6D28D9]/70"
              >
                {t.hero.ctaCreator}
              </Link>
            </div>
          </div>

          {/* Live Stats */}
          <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: "250+", label: t.hero.stat1Label },
              { value: "1,200+", label: t.hero.stat2Label },
              { value: "10%", label: t.hero.stat3Label },
              { value: "100%", label: t.hero.stat4Label },
            ].map((s, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center backdrop-blur-sm"
              >
                <div className="text-2xl font-extrabold text-[#A3E635] sm:text-3xl">{s.value}</div>
                <div className="mt-1 text-xs font-medium text-slate-300">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t.howItWorks.title}
          </h2>
          <p className="mt-2 text-slate-600">{t.howItWorks.subtitle}</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Wallet,
              title: t.howItWorks.step1Title,
              desc: t.howItWorks.step1Desc,
              color: "bg-violet-50 text-[#6D28D9]",
            },
            {
              icon: ShieldCheck,
              title: t.howItWorks.step2Title,
              desc: t.howItWorks.step2Desc,
              color: "bg-slate-900 text-[#A3E635]",
            },
            {
              icon: Video,
              title: t.howItWorks.step3Title,
              desc: t.howItWorks.step3Desc,
              color: "bg-lime-100 text-slate-900",
            },
          ].map((step, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${step.color}`}>
                <step.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Creators */}
      <section className="bg-white py-16 border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {t.featured.title}
              </h2>
              <p className="mt-1 text-slate-600">{t.featured.subtitle}</p>
            </div>
            <Link
              href="/creators"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6D28D9] hover:text-violet-800"
            >
              {t.featured.viewAll}
              <Arrow className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((c) => (
              <CreatorCard key={c.id} creator={c} />
            ))}
          </div>
        </div>
      </section>

      {/* Monetization / Transparency Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-[#6D28D9]">
            <BadgePercent className="h-4 w-4" />
            <span>{lang === "ar" ? "نموذج ربحي شفاف 10%" : "Commission transparente 10%"}</span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t.monetization.title}
          </h2>
          <p className="mt-2 text-slate-600">{t.monetization.subtitle}</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-4 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-white">
              <TrendingUp className="h-4 w-4 text-[#A3E635]" />
              {t.monetization.brandCardTitle}
            </div>
            <ul className="space-y-3 text-sm text-slate-700">
              {[t.monetization.brandPoint1, t.monetization.brandPoint2, t.monetization.brandPoint3].map(
                (pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#6D28D9]" />
                    <span>{pt}</span>
                  </li>
                )
              )}
            </ul>
            <Link
              href="/auth?mode=register&role=BRAND"
              className="mt-6 inline-block rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-800"
            >
              {t.hero.ctaBrand}
            </Link>
          </div>

          <div className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 to-slate-50 p-8 shadow-sm">
            <div className="mb-4 inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-3.5 py-1.5 text-xs font-bold text-white">
              <Sparkles className="h-4 w-4 text-[#A3E635]" />
              {t.monetization.creatorCardTitle}
            </div>
            <ul className="space-y-3 text-sm text-slate-800">
              {[
                t.monetization.creatorPoint1,
                t.monetization.creatorPoint2,
                t.monetization.creatorPoint3,
              ].map((pt, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#6D28D9]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/auth?mode=register&role=CREATOR"
              className="mt-6 inline-block rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-[#A3E635] hover:bg-slate-800"
            >
              {t.hero.ctaCreator}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
