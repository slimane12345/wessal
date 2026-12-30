"use client";

import React from "react";
import Link from "next/link";
import {
  Wallet,
  ShieldCheck,
  TrendingUp,
  Briefcase,
  ArrowUpCircle,
  ExternalLink,
  Megaphone,
  Plus,
  BadgeCheck,
  CheckCircle2,
  Circle,
  Star,
  Clock,
  Sparkles,
  UserCircle2,
  Rocket,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import { formatMAD } from "@/lib/constants";
import type { AuthUser } from "./AuthProvider";

interface CreatorStudioHeaderProps {
  user: AuthUser;
  activeOrdersCount: number;
  pendingActionsCount: number;
  inEscrowEarnings: number;
  totalEarned: number;
  completedOrdersCount: number;
  onWithdraw: () => void;
  onAddPackage: () => void;
  onGoToTab: (tab: "orders" | "wallet" | "extra" | "profile" | "support") => void;
  onStartWizard?: () => void;
}

export function CreatorStudioHeader({
  user,
  activeOrdersCount,
  pendingActionsCount,
  inEscrowEarnings,
  totalEarned,
  completedOrdersCount,
  onWithdraw,
  onAddPackage,
  onGoToTab,
  onStartWizard,
}: CreatorStudioHeaderProps) {
  const { lang } = useLang();
  const profile = user.creatorProfile;

  let portfolioCount = 0;
  try {
    const parsed = JSON.parse(profile?.portfolioJson || "[]");
    if (Array.isArray(parsed)) portfolioCount = parsed.length;
  } catch {
    portfolioCount = 0;
  }

  const packagesCount = profile?.packages?.length ?? 0;
  const hasAvatar = Boolean(user.avatarUrl);
  const isVerified = Boolean(user.isVerified);
  const isFounding = Boolean(profile?.isFoundingCreator);
  const foundingFreeRemaining = Math.max(0, 3 - (profile?.completedOrders ?? completedOrdersCount));

  const checklist = [
    {
      done: hasAvatar,
      labelAr: "إضافة صورة شخصية احترافية",
      labelFr: "Ajouter une photo de profil pro",
      action: () => onGoToTab("profile"),
    },
    {
      done: portfolioCount >= 2,
      labelAr: `رفع فيديوهين في البورتفوليو (${Math.min(portfolioCount, 2)}/2)`,
      labelFr: `Ajouter 2 vidéos au portfolio (${Math.min(portfolioCount, 2)}/2)`,
      action: () => onGoToTab("profile"),
    },
    {
      done: packagesCount >= 1,
      labelAr: "إنشاء باقة خدمة واحدة على الأقل",
      labelFr: "Créer au moins 1 pack de service",
      action: onAddPackage,
    },
    {
      done: isVerified,
      labelAr: "توثيق الهوية (KYC) لشارة الثقة",
      labelFr: "Vérifier votre identité (KYC)",
      action: () => onGoToTab("profile"),
    },
  ];

  const completedSteps = checklist.filter((c) => c.done).length;
  const readinessPct = Math.round((completedSteps / checklist.length) * 100);

  return (
    <div className="space-y-5">
      {/* Studio Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-300/40 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#4C1D95] p-6 text-white shadow-xl sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(163,230,53,0.14),transparent_48%)]" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          {/* Creator Identity */}
          <div className="flex items-start gap-4">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-16 w-16 shrink-0 rounded-2xl border-2 border-white/20 object-cover shadow-md"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#6D28D9] text-2xl font-black text-[#A3E635] ring-2 ring-white/20">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-white sm:text-2xl">
                  {lang === "ar" ? `مرحباً، ${user.name}` : `Bonjour, ${user.name}`}
                </h1>
                {isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/40">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {lang === "ar" ? "موثّق" : "Vérifié"}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onGoToTab("profile")}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/40 hover:bg-amber-400/30"
                  >
                    {lang === "ar" ? "⚠️ وثّق حسابك الآن" : "⚠️ Vérifier mon compte"}
                  </button>
                )}
                {isFounding && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#A3E635] px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    👑 Founding Creator
                  </span>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                {profile?.handle && <span className="font-mono text-violet-200">@{profile.handle}</span>}
                {profile?.niche && <span>• {profile.niche}</span>}
                {user.city && <span>• {user.city}</span>}
                {isFounding && foundingFreeRemaining > 0 && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold text-[#A3E635]">
                    {lang === "ar"
                      ? `متبقي ${foundingFreeRemaining}/3 طلبات بعمولة 0%`
                      : `${foundingFreeRemaining}/3 commandes à 0%`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Studio Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onGoToTab("profile")}
              className="relative inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#0F172A] shadow-md transition hover:bg-violet-50"
            >
              <UserCircle2 className="h-4 w-4 text-[#6D28D9]" />
              {lang === "ar" ? "ملفي الشخصي والبورتفوليو" : "Mon Profil & Portfolio"}
              {readinessPct < 100 && (
                <span className="flex h-2 w-2 rounded-full bg-[#6D28D9] ring-2 ring-violet-200" />
              )}
            </button>

            <button
              type="button"
              onClick={onWithdraw}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A3E635] px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-lime-300"
            >
              <ArrowUpCircle className="h-4 w-4" />
              {lang === "ar" ? "سحب الأرباح" : "Retirer mes gains"}
            </button>

            <button
              type="button"
              onClick={onAddPackage}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-xs font-bold text-white ring-1 ring-violet-400/40 transition hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              {lang === "ar" ? "باقة جديدة" : "Nouveau pack"}
            </button>

            <Link
              href="/campaigns"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <Megaphone className="h-4 w-4 text-[#A3E635]" />
              {lang === "ar" ? "الحملات المفتوحة" : "Campagnes"}
            </Link>

            {profile?.id && (
              <Link
                href={`/creators/${profile.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/15"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {lang === "ar" ? "ملفي العام" : "Profil public"}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 4 Creator KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{lang === "ar" ? "الرصيد القابل للسحب" : "Solde disponible"}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {formatMAD(user.walletBalance, lang)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-emerald-700">
            {lang === "ar" ? "جاهز للتحويل لحسابك البنكي" : "Prêt pour retrait bancaire"}
          </div>
        </div>

        <div className="rounded-2xl border border-violet-200/80 bg-violet-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>{lang === "ar" ? "أرباح قيد الضمان (Escrow)" : "Gains en Escrow"}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-[#6D28D9]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-[#6D28D9]">
            {formatMAD(inEscrowEarnings, lang)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            {lang === "ar" ? "تُفرج فور مصادقة البراند" : "Libérés dès validation marque"}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{lang === "ar" ? "إجمالي أرباحك الصافية" : "Total gains nets"}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime-100 text-slate-900">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">
            {formatMAD(totalEarned, lang)}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            {completedOrdersCount} {lang === "ar" ? "طلب مكتمل" : "commandes terminées"}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{lang === "ar" ? "الطلبات النشطة والتقييم" : "Commandes & Note"}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="text-2xl font-black text-slate-900">{activeOrdersCount}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {(profile?.rating ?? 5).toFixed(1)}
            </span>
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            {pendingActionsCount > 0
              ? lang === "ar"
                ? `⚡ ${pendingActionsCount} طلب ينتظر إجراءك الآن`
                : `⚡ ${pendingActionsCount} action(s) requise(s)`
              : lang === "ar"
              ? "كل الطلبات محدّثة ✓"
              : "Tout est à jour ✓"}
          </div>
        </div>
      </div>

      {/* Profile Readiness Checklist (shown until 100% complete) */}
      {readinessPct < 100 ? (
        <div className="rounded-2xl border-2 border-violet-300 bg-gradient-to-br from-violet-50 via-white to-lime-50/40 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#6D28D9]" />
              <h2 className="text-sm font-extrabold text-slate-900">
                {lang === "ar"
                  ? "أكمل ملفك الاحترافي لجذب البراندات بسرعة"
                  : "Complétez votre profil pro pour recevoir plus de commandes"}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-violet-100 px-3 py-0.5 text-xs font-extrabold text-[#6D28D9]">
                {readinessPct}%
              </span>
              {onStartWizard && (
                <button
                  type="button"
                  onClick={onStartWizard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-violet-800"
                >
                  <Rocket className="h-3.5 w-3.5 text-[#A3E635]" />
                  {lang === "ar" ? "أكمل ملفك في دقيقتين" : "Configurer en 2 min"}
                </button>
              )}
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#A3E635] transition-all duration-300"
              style={{ width: `${readinessPct}%` }}
            />
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {checklist.map((step, i) => (
              <button
                key={i}
                type="button"
                onClick={step.action}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-start text-xs font-bold transition ${
                  step.done
                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-[#6D28D9]"
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span className={step.done ? "line-through opacity-80" : ""}>
                  {lang === "ar" ? step.labelAr : step.labelFr}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-bold text-emerald-900">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {lang === "ar"
              ? "🎉 ملفك الاحترافي مكتمل 100% وموثّق وجاهز لاستقبال الطلبات!"
              : "🎉 Votre profil pro est complet à 100%, vérifié et prêt à recevoir des commandes !"}
          </span>
        </div>
      )}
    </div>
  );
}
