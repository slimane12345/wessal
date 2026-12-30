"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  TrendingUp,
  BadgePercent,
  ArrowDownCircle,
  ArrowUpCircle,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Settings,
  AlertTriangle,
  FileText,
  ExternalLink,
  Eye,
  X,
  Phone,
  ShieldCheck,
  Copy,
  Check,
  Landmark,
  Headphones,
  MessageSquare,
  RotateCcw,
  Building2,
  Star,
  Trash2,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { formatMAD } from "@/lib/constants";
import type { UsageRightsConfig } from "@/lib/usage-rights";
import OrderChatModal from "@/components/OrderChatModal";
import AdminEmailCampaignsTab from "@/components/AdminEmailCampaignsTab";

interface AdminData {
  stats: {
    totalGmv: number;
    netRevenue: number;
    activeEscrow: number;
    totalUserWallets?: number;
    pendingWithdrawalsAmount?: number;
    totalUserLiabilities?: number;
    expectedBankBalance?: number;
    completedOrdersCount: number;
    creatorsCount: number;
    brandsCount: number;
    pendingDepositsCount: number;
    pendingWithdrawalsCount: number;
    pendingVerificationsCount?: number;
    pendingBrandVerificationsCount?: number;
    openSupportTicketsCount?: number;
  };
  transactions: Array<{
    id: string;
    type: string;
    amount: number;
    status: string;
    method: string;
    reference: string | null;
    receiptNote: string | null;
    receiptUrl?: string | null;
    bankName: string | null;
    rib: string | null;
    adminNote?: string | null;
    createdAt: string;
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      companyName: string | null;
      phone?: string | null;
      city?: string | null;
      isVerified?: boolean;
      walletBalance?: number;
      escrowBalance?: number;
      bankName?: string | null;
      rib?: string | null;
      creatorProfile?: {
        id: string;
        handle: string;
        verificationStatus: string;
        cinDocPath?: string | null;
        completedOrders: number;
      } | null;
    };
  }>;
  creators: Array<{
    id: string;
    handle: string;
    niche: string;
    bioAr: string;
    bioFr: string;
    followersCount: number;
    engagementRate: number;
    completedOrders: number;
    featured?: boolean;
    isFoundingCreator?: boolean;
    instagramUrl?: string | null;
    tiktokUrl?: string | null;
    youtubeUrl?: string | null;
    verificationStatus: string;
    verificationCode?: string | null;
    cinDocPath?: string | null;
    analyticsDocPath?: string | null;
    verificationNote?: string | null;
    user: {
      id: string;
      name: string;
      email: string;
      phone?: string | null;
      city: string | null;
      bankName?: string | null;
      rib?: string | null;
      isVerified: boolean;
      walletBalance: number;
    };
  }>;
  brands?: Array<{
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    city: string | null;
    companyName: string | null;
    isVerified: boolean;
    walletBalance: number;
    escrowBalance: number;
    brandVerificationStatus: string;
    brandIceNumber?: string | null;
    brandWebsiteUrl?: string | null;
    brandDocPath?: string | null;
    brandVerificationNote?: string | null;
    _count?: { brandOrders: number; brandCampaigns: number };
  }>;
  disputedOrders: Array<{
    id: string;
    title: string;
    brief: string;
    amount: number;
    creatorPayout: number;
    status: string;
    deliverableUrl?: string | null;
    deliverableNotes?: string | null;
    disputeReason?: string | null;
    createdAt: string;
    brand: { id: string; name: string; companyName: string | null; email?: string; phone?: string | null };
    creator: { id: string; name: string; email?: string; phone?: string | null };
    _count?: { messages: number };
  }>;
  settings: Record<string, string>;
  usageRightsConfig?: UsageRightsConfig;
}

export default function AdminPage() {
  const { lang, t } = useLang();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<"finance" | "creators" | "brands" | "disputes" | "campaigns" | "settings">("finance");
  const [commissionRate, setCommissionRate] = useState("10");
  const [bankName, setBankName] = useState("CIH Bank");
  const [bankRib, setBankRib] = useState("");
  const [bankHolder, setBankHolder] = useState("");
  const [metaPixelId, setMetaPixelId] = useState("");
  const [tiktokPixelId, setTiktokPixelId] = useState("");
  const [ga4Id, setGa4Id] = useState("");
  const [usageRightsConfig, setUsageRightsConfig] = useState<UsageRightsConfig | null>(null);
  const [reviewCreator, setReviewCreator] = useState<AdminData["creators"][number] | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [reviewTx, setReviewTx] = useState<AdminData["transactions"][number] | null>(null);
  const [txAdminNote, setTxAdminNote] = useState("");
  const [copiedRib, setCopiedRib] = useState(false);
  const [reviewDispute, setReviewDispute] = useState<AdminData["disputedOrders"][number] | null>(null);
  const [disputeDecisionNote, setDisputeDecisionNote] = useState("");
  const [disputeChatOrder, setDisputeChatOrder] = useState<AdminData["disputedOrders"][number] | null>(null);
  const [reviewBrand, setReviewBrand] = useState<NonNullable<AdminData["brands"]>[number] | null>(null);
  const [brandRejectReason, setBrandRejectReason] = useState("");
  const [toast, setToast] = useState("");

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 3000);
  };

  const loadAdmin = useCallback(async () => {
    const res = await fetch("/api/admin");
    if (res.ok) {
      const json: AdminData = await res.json();
      setData(json);
      setCommissionRate(json.settings.commission_rate || "10");
      setBankName(json.settings.bank_name || "CIH Bank");
      setBankRib(json.settings.bank_rib || "");
      setBankHolder(json.settings.bank_holder || "");
      setMetaPixelId(json.settings.meta_pixel_id || "");
      setTiktokPixelId(json.settings.tiktok_pixel_id || "");
      setGa4Id(json.settings.ga4_id || "");
      if (json.usageRightsConfig) {
        setUsageRightsConfig(json.usageRightsConfig);
      }
    }
  }, []);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) {
      router.push("/auth?mode=login");
    } else if (user?.role === "ADMIN") {
      loadAdmin();
    }
  }, [authLoading, user, router, loadAdmin]);

  const adminPatch = async (payload: Record<string, unknown>, msg: string) => {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await loadAdmin();
      notify(msg);
    }
  };

  if (authLoading || !data) {
    return <div className="py-16 text-center text-slate-500">Loading Admin Panel...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t.admin.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.admin.subtitle}</p>
        </div>
        <Link
          href="/admin/support"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Headphones className="h-4 w-4" />
          <span>{lang === "ar" ? "مركز الدعم الفني" : "Support Desk"}</span>
          {(data.stats.openSupportTicketsCount ?? 0) > 0 && (
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-emerald-700">
              {data.stats.openSupportTicketsCount}
            </span>
          )}
        </Link>
      </div>

      {toast && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-100 p-3.5 text-sm font-bold text-emerald-800">
          <CheckCircle2 className="h-5 w-5" />
          {toast}
        </div>
      )}

      {/* KPI Grid */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t.admin.totalGmv}</span>
            <TrendingUp className="h-5 w-5 text-slate-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatMAD(data.stats.totalGmv, lang)}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-100">
            <span>{t.admin.netRevenue}</span>
            <BadgePercent className="h-5 w-5 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-extrabold">
            {formatMAD(data.stats.netRevenue, lang)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t.admin.pendingDeposits}</span>
            <ArrowDownCircle className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-600">
            {data.stats.pendingDepositsCount}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{t.admin.pendingWithdrawals}</span>
            <ArrowUpCircle className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-indigo-600">
            {data.stats.pendingWithdrawalsCount}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Landmark className="h-4 w-4 text-emerald-400" />
            <span>
              {lang === "ar"
                ? "خزينة المنصة ومطابقة الحساب البنكي (المحاسبة)"
                : "Trésorerie & Réconciliation Bancaire"}
            </span>
          </div>
          <span className="text-[11px] text-slate-300">
            {lang === "ar"
              ? "قارن هذه الأرقام مع رصيد حسابك البنكي الحقيقي"
              : "Comparez ces montants avec votre compte bancaire réel"}
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white/5 p-3.5">
            <div className="text-[11px] font-bold text-amber-300">
              {lang === "ar"
                ? "أمانات المستخدمين (يجب أن تبقى في البنك)"
                : "Fonds utilisateurs (à garder en banque)"}
            </div>
            <div className="mt-1 text-xl font-extrabold text-white">
              {formatMAD(data.stats.totalUserLiabilities ?? 0, lang)}
            </div>
            <div className="mt-1 text-[10px] text-slate-300">
              {lang === "ar" ? "محافظ:" : "Wallets:"}{" "}
              {formatMAD(data.stats.totalUserWallets ?? 0, lang)} • Escrow:{" "}
              {formatMAD(data.stats.activeEscrow, lang)} •{" "}
              {lang === "ar" ? "سحوبات معلقة:" : "Retraits:"}{" "}
              {formatMAD(data.stats.pendingWithdrawalsAmount ?? 0, lang)}
            </div>
          </div>

          <div className="rounded-xl bg-emerald-500/15 p-3.5 ring-1 ring-emerald-400/30">
            <div className="text-[11px] font-bold text-emerald-300">
              {lang === "ar"
                ? "ربحك الصافي (متاح للسحب الشخصي)"
                : "Votre bénéfice net (retirable)"}
            </div>
            <div className="mt-1 text-xl font-extrabold text-emerald-300">
              {formatMAD(data.stats.netRevenue, lang)}
            </div>
            <div className="mt-1 text-[10px] text-emerald-100/80">
              {lang === "ar"
                ? "مجموع العمولات المحققة من الطلبات المكتملة"
                : "Total des commissions sur commandes terminées"}
            </div>
          </div>

          <div className="rounded-xl bg-white/5 p-3.5">
            <div className="text-[11px] font-bold text-sky-300">
              {lang === "ar"
                ? "إجمالي الرصيد المفترض في بنك المنصة"
                : "Solde bancaire total attendu"}
            </div>
            <div className="mt-1 text-xl font-extrabold text-white">
              {formatMAD(data.stats.expectedBankBalance ?? 0, lang)}
            </div>
            <div className="mt-1 text-[10px] text-slate-300">
              {lang === "ar"
                ? "أمانات المستخدمين + صافي أرباحك"
                : "Fonds utilisateurs + votre bénéfice net"}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "finance", label: lang === "ar" ? "التحويلات والسحوبات" : "Virements & Retraits" },
          {
            id: "creators",
            label:
              lang === "ar"
                ? `المؤثرون (${data.creators.length})${
                    (data.stats.pendingVerificationsCount ?? 0) > 0
                      ? ` • ${data.stats.pendingVerificationsCount} طلب توثيق`
                      : ""
                  }`
                : `Créateurs (${data.creators.length})${
                    (data.stats.pendingVerificationsCount ?? 0) > 0
                      ? ` • ${data.stats.pendingVerificationsCount} à vérifier`
                      : ""
                  }`,
          },
          {
            id: "brands",
            label:
              lang === "ar"
                ? `البراندات (${data.brands?.length ?? 0})${
                    (data.stats.pendingBrandVerificationsCount ?? 0) > 0
                      ? ` • ${data.stats.pendingBrandVerificationsCount} طلب توثيق`
                      : ""
                  }`
                : `Marques (${data.brands?.length ?? 0})${
                    (data.stats.pendingBrandVerificationsCount ?? 0) > 0
                      ? ` • ${data.stats.pendingBrandVerificationsCount} à vérifier`
                      : ""
                  }`,
          },
          { id: "disputes", label: lang === "ar" ? `النزاعات (${data.disputedOrders.length})` : `Litiges (${data.disputedOrders.length})` },
          { id: "campaigns", label: lang === "ar" ? "📧 حملات البريد والعروض" : "📧 Campagnes E-mail" },
          { id: "settings", label: lang === "ar" ? "إعدادات العمولة والبنك" : "Commission & Banque" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === item.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: FINANCE */}
      {tab === "finance" && (
        <div className="mt-6 space-y-3">
          {data.transactions.map((tx) => (
            <div
              key={tx.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      tx.type === "DEPOSIT"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-indigo-50 text-indigo-700"
                    }`}
                  >
                    {tx.type}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                    {tx.method}
                  </span>
                  <span className="text-xs font-bold text-amber-700">
                    {t.status[tx.status as keyof typeof t.status] || tx.status}
                  </span>
                </div>
                <div className="mt-2 font-bold text-slate-900">
                  {tx.user.companyName || tx.user.name} ({tx.user.email}) —{" "}
                  <span className="text-emerald-700">{formatMAD(tx.amount, lang)}</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {tx.reference && <span className="font-mono font-bold">Ref: {tx.reference} • </span>}
                  {tx.rib && <span className="font-mono font-bold">RIB: {tx.rib} ({tx.bankName}) • </span>}
                  {tx.receiptNote}
                </div>
                {tx.receiptUrl && (
                  <a
                    href={tx.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {t.dashboard.viewReceipt}
                  </a>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  onClick={() => {
                    setReviewTx(tx);
                    setTxAdminNote(tx.adminNote || "");
                    setCopiedRib(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {lang === "ar" ? "مراجعة التفاصيل" : "Détails"}
                </button>
                {tx.status === "PENDING" && (
                  <>
                    <button
                      onClick={() =>
                        adminPatch(
                          { action: "APPROVE_TX", transactionId: tx.id },
                          lang === "ar" ? "تمت المصادقة وتحديث المحفظة!" : "Transaction approuvée !"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {t.admin.approve}
                    </button>
                    <button
                      onClick={() =>
                        adminPatch(
                          { action: "REJECT_TX", transactionId: tx.id },
                          lang === "ar" ? "تم رفض العملية." : "Transaction refusée."
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-4 w-4" />
                      {t.admin.reject}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: CREATORS */}
      {tab === "creators" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {data.creators.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5 font-extrabold text-slate-900">
                  <span>{c.user.name}</span>
                  {c.user.isVerified && <BadgeCheck className="h-4 w-4 text-emerald-600" />}
                  {c.isFoundingCreator && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-extrabold text-[#A3E635]">
                      👑 Founding Creator
                    </span>
                  )}
                  {c.featured && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {lang === "ar" ? "مميز بالرئيسية" : "En vedette"}
                    </span>
                  )}
                  {c.verificationStatus === "PENDING" && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      {lang === "ar" ? "طلب توثيق معلق" : "Vérification en attente"}
                    </span>
                  )}
                  {c.verificationStatus === "REJECTED" && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                      {lang === "ar" ? "مرفوض" : "Refusé"}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  @{c.handle} • {c.niche} • {c.user.city}
                </div>
                <div className="mt-1 text-xs font-bold text-emerald-700">
                  Wallet: {formatMAD(c.user.walletBalance, lang)} • {c.completedOrders} orders
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  onClick={() => {
                    setReviewCreator(c);
                    setRejectReason(c.verificationNote || "");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {lang === "ar" ? "مراجعة الملف" : "Examiner"}
                </button>
                <button
                  onClick={() =>
                    adminPatch(
                      { action: "TOGGLE_FOUNDING_CREATOR", creatorProfileId: c.id },
                      c.isFoundingCreator
                        ? lang === "ar"
                          ? "تم إزالة شارة المبدع المؤسس."
                          : "Badge Founding Creator retiré."
                        : lang === "ar"
                        ? "👑 تم منح شارة Founding Creator (عمولة 0% على أول 3 طلبات)!"
                        : "👑 Badge Founding Creator attribué (0% commission sur 3 commandes) !"
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    c.isFoundingCreator
                      ? "bg-[#0F172A] text-[#A3E635] hover:bg-slate-800"
                      : "border border-violet-200 bg-violet-50 text-[#6D28D9] hover:bg-violet-100"
                  }`}
                >
                  👑{" "}
                  {c.isFoundingCreator
                    ? lang === "ar"
                      ? "مبدع مؤسس ✓"
                      : "Founding ✓"
                    : lang === "ar"
                    ? "منح Founding"
                    : "Founding"}
                </button>
                <button
                  onClick={() =>
                    adminPatch(
                      { action: "TOGGLE_FEATURED", creatorProfileId: c.id },
                      c.featured
                        ? lang === "ar"
                          ? "تم إزالة المؤثر من الصفحة الرئيسية."
                          : "Retiré de la page d'accueil."
                        : lang === "ar"
                        ? "⭐ تم تمييز المؤثر في الصفحة الرئيسية!"
                        : "⭐ Créateur mis en avant sur l'accueil !"
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    c.featured
                      ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      c.featured ? "fill-amber-500 text-amber-500" : "text-slate-400"
                    }`}
                  />
                  {c.featured
                    ? lang === "ar"
                      ? "إلغاء التمييز"
                      : "Retirer"
                    : lang === "ar"
                    ? "تمييز بالرئيسية"
                    : "Mettre en avant"}
                </button>
                <button
                  onClick={() =>
                    adminPatch(
                      { action: "TOGGLE_VERIFY", userId: c.user.id },
                      lang === "ar" ? "تم تحديث حالة التوثيق." : "Statut de vérification mis à jour."
                    )
                  }
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                    c.user.isVerified
                      ? "border border-slate-200 text-slate-700 hover:bg-slate-100"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {c.user.isVerified ? t.admin.unverifyCreator : t.admin.verifyCreator}
                </button>
                <button
                  onClick={() => {
                    const ok = window.confirm(
                      lang === "ar"
                        ? `هل أنت متأكد من حذف حساب المؤثر "${c.user.name}" (${c.user.email}) نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`
                        : `Supprimer définitivement le compte créateur "${c.user.name}" (${c.user.email}) ? Cette action est irréversible.`
                    );
                    if (!ok) return;
                    adminPatch(
                      { action: "DELETE_USER", userId: c.user.id },
                      lang === "ar" ? "تم حذف حساب المؤثر بنجاح." : "Compte créateur supprimé."
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                  title={lang === "ar" ? "حذف الحساب نهائياً" : "Supprimer le compte"}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {lang === "ar" ? "حذف" : "Supprimer"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: BRANDS */}
      {tab === "brands" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {(data.brands || []).map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5 font-extrabold text-slate-900">
                  <span>{b.companyName || b.name}</span>
                  {b.isVerified && <BadgeCheck className="h-4 w-4 text-emerald-600" />}
                  {b.brandVerificationStatus === "PENDING" && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      {lang === "ar" ? "طلب توثيق معلق" : "Vérification en attente"}
                    </span>
                  )}
                  {b.brandVerificationStatus === "REJECTED" && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                      {lang === "ar" ? "مرفوض" : "Refusé"}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  {b.email} • {b.city || "—"}
                </div>
                <div className="mt-1 text-xs font-bold text-emerald-700">
                  Wallet: {formatMAD(b.walletBalance, lang)} • Escrow: {formatMAD(b.escrowBalance, lang)} •{" "}
                  {b._count?.brandOrders ?? 0} {lang === "ar" ? "طلبات" : "cmd"}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  onClick={() => {
                    setReviewBrand(b);
                    setBrandRejectReason(b.brandVerificationNote || "");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {lang === "ar" ? "مراجعة البراند" : "Examiner"}
                </button>
                <button
                  onClick={() => {
                    const ok = window.confirm(
                      lang === "ar"
                        ? `هل أنت متأكد من حذف حساب البراند "${b.companyName || b.name}" (${b.email}) نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`
                        : `Supprimer définitivement le compte marque "${b.companyName || b.name}" (${b.email}) ? Cette action est irréversible.`
                    );
                    if (!ok) return;
                    adminPatch(
                      { action: "DELETE_USER", userId: b.id },
                      lang === "ar" ? "تم حذف حساب البراند بنجاح." : "Compte marque supprimé."
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                  title={lang === "ar" ? "حذف الحساب نهائياً" : "Supprimer le compte"}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {lang === "ar" ? "حذف" : "Supprimer"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: DISPUTES */}
      {tab === "disputes" && (
        <div className="mt-6 space-y-4">
          {data.disputedOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              {lang === "ar" ? "لا توجد نزاعات مفتوحة حالياً." : "Aucun litige en cours."}
            </div>
          ) : (
            data.disputedOrders.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/40 p-5 md:flex-row md:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-rose-700">
                    <AlertTriangle className="h-4 w-4" />
                    <span>DISPUTE #{ord.id.slice(-6)}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-slate-600">
                      {ord._count?.messages ?? 0} {lang === "ar" ? "رسائل" : "msg"}
                    </span>
                  </div>
                  <div className="mt-1 font-extrabold text-slate-900">
                    {ord.title} — {formatMAD(ord.amount, lang)}
                  </div>
                  <div className="text-xs text-slate-600">
                    {ord.brand.companyName || ord.brand.name} vs {ord.creator.name}
                  </div>
                  {ord.disputeReason && (
                    <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-rose-800">
                      {lang === "ar" ? "السبب:" : "Motif :"} {ord.disputeReason}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setReviewDispute(ord);
                      setDisputeDecisionNote("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {lang === "ar" ? "غرفة التحكيم والمراجعة" : "Arbitrer le litige"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: EMAIL CAMPAIGNS & OFFERS */}
      {tab === "campaigns" && (
        <AdminEmailCampaignsTab onNotify={(msg) => notify(msg)} />
      )}

      {/* TAB: SETTINGS */}
      {tab === "settings" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* General Platform Settings */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div className="mb-4 flex items-center gap-2 font-extrabold text-slate-900">
              <Settings className="h-5 w-5 text-[#6D28D9]" />
              {t.admin.settingsTitle}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                adminPatch(
                  {
                    action: "UPDATE_SETTINGS",
                    commission_rate: commissionRate,
                    bank_name: bankName,
                    bank_rib: bankRib,
                    bank_holder: bankHolder,
                  },
                  lang === "ar" ? "تم حفظ الإعدادات بنجاح!" : "Paramètres enregistrés !"
                );
              }}
              className="space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.admin.commissionRate}</label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.bankName}</label>
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Bank Holder</label>
                <input
                  value={bankHolder}
                  onChange={(e) => setBankHolder(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Platform RIB</label>
                <input
                  value={bankRib}
                  onChange={(e) => setBankRib(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#6D28D9] px-6 py-2.5 text-sm font-bold text-white hover:bg-violet-800"
              >
                {t.admin.saveSettings}
              </button>
            </form>

            {/* Marketing Pixels & Analytics (Live Instant Save — No Redeploy Needed!) */}
            <div className="mt-8 border-t border-slate-200 pt-6">
              <div className="mb-2 flex items-center gap-2 font-extrabold text-slate-900">
                <TrendingUp className="h-5 w-5 text-[#6D28D9]" />
                {lang === "ar"
                  ? "تتبع الإعلانات والبيكسل (Meta / TikTok / GA4)"
                  : "Pixels publicitaires (Meta / TikTok / GA4)"}
              </div>
              <p className="mb-4 text-xs text-slate-500">
                {lang === "ar"
                  ? "أدخل رقم البيكسل هنا واضغط حفظ — يتفعّل فوراً على wessall.online بدون الحاجة لإعادة النشر!"
                  : "Collez vos IDs ici et enregistrez — activation immédiate sans redéploiement !"}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminPatch(
                    {
                      action: "UPDATE_PIXELS",
                      meta_pixel_id: metaPixelId,
                      tiktok_pixel_id: tiktokPixelId,
                      ga4_id: ga4Id,
                    },
                    lang === "ar"
                      ? "✅ تم حفظ وتفعيل البيكسل فوراً على الموقع!"
                      : "✅ Pixels enregistrés et activés immédiatement !"
                  );
                }}
                className="space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Meta Pixel ID (Facebook / Instagram)
                  </label>
                  <input
                    value={metaPixelId}
                    onChange={(e) => setMetaPixelId(e.target.value)}
                    placeholder="Ex: 123456789012345"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    TikTok Pixel ID
                  </label>
                  <input
                    value={tiktokPixelId}
                    onChange={(e) => setTiktokPixelId(e.target.value)}
                    placeholder="Ex: C1234567890ABCDEFG"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Google Analytics 4 (Measurement ID)
                  </label>
                  <input
                    value={ga4Id}
                    onChange={(e) => setGa4Id(e.target.value)}
                    placeholder="Ex: G-XXXXXXXXXX"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F172A] px-6 py-2.5 text-sm font-bold text-[#A3E635] hover:bg-slate-800"
                >
                  {lang === "ar" ? "حفظ وتفعيل البيكسل الآن" : "Activer les Pixels maintenant"}
                </button>
              </form>
            </div>
          </div>

          {/* Usage Rights Feature Settings */}
          {usageRightsConfig && (
            <div className="rounded-2xl border border-violet-200 bg-white p-6 shadow-sm lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-[#6D28D9]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {lang === "ar"
                        ? "إعدادات حقوق استخدام الفيديو (Usage Rights)"
                        : "Paramètres des droits d'utilisation (Usage Rights)"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {lang === "ar"
                        ? "تحكّم في تفعيل الميزة بالكامل، ونسبة كل ترخيص، وتفاصيله الظاهرة للبراندات."
                        : "Activez/désactivez la fonctionnalité et personnalisez chaque licence et son pourcentage."}
                    </p>
                  </div>
                </div>

                {/* Master Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setUsageRightsConfig((prev) =>
                      prev ? { ...prev, enabled: !prev.enabled } : prev
                    )
                  }
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    usageRightsConfig.enabled
                      ? "bg-emerald-600 text-white shadow-xs hover:bg-emerald-700"
                      : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      usageRightsConfig.enabled ? "bg-[#A3E635]" : "bg-slate-500"
                    }`}
                  />
                  {usageRightsConfig.enabled
                    ? lang === "ar"
                      ? "الميزة مفعّلة (ON)"
                      : "Activée (ON)"
                    : lang === "ar"
                    ? "الميزة موقوفة (OFF)"
                    : "Désactivée (OFF)"}
                </button>
              </div>

              {!usageRightsConfig.enabled && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                  {lang === "ar"
                    ? "⚠️ الميزة موقوفة حالياً: لن يظهر اختيار حقوق الاستخدام للبراندات عند الحجز، وسيُحسب سعر الباقة الأساسي فقط."
                    : "⚠️ Désactivée : les marques ne verront pas les options de droits d'usage lors de la réservation."}
                </div>
              )}

              <div className={`mt-4 space-y-3 ${!usageRightsConfig.enabled ? "opacity-60" : ""}`}>
                {usageRightsConfig.options.map((opt, idx) => {
                  const isBase = opt.id === "ORGANIC_ONLY";
                  const pct = Math.round(opt.multiplier * 100);
                  return (
                    <div
                      key={opt.id}
                      className={`rounded-2xl border p-4 transition ${
                        opt.enabled
                          ? "border-slate-200 bg-slate-50/70"
                          : "border-dashed border-slate-200 bg-slate-50/30 opacity-65"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-[#A3E635]">
                            {opt.id}
                          </span>
                          {isBase && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              {lang === "ar" ? "الخيار الأساسي (مشمول)" : "Base incluse"}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          {!isBase && (
                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                              <span>{lang === "ar" ? "النسبة (%):" : "Taux (%) :"}</span>
                              <input
                                type="number"
                                min={0}
                                max={200}
                                value={pct}
                                onChange={(e) => {
                                  const nextPct = Math.max(0, Math.min(200, Number(e.target.value) || 0));
                                  setUsageRightsConfig((prev) => {
                                    if (!prev) return prev;
                                    const nextOpts = [...prev.options];
                                    nextOpts[idx] = { ...opt, multiplier: nextPct / 100 };
                                    return { ...prev, options: nextOpts };
                                  });
                                }}
                                className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-center font-mono text-xs font-extrabold text-[#6D28D9]"
                              />
                            </label>
                          )}

                          {!isBase && (
                            <button
                              type="button"
                              onClick={() =>
                                setUsageRightsConfig((prev) => {
                                  if (!prev) return prev;
                                  const nextOpts = [...prev.options];
                                  nextOpts[idx] = { ...opt, enabled: !opt.enabled };
                                  return { ...prev, options: nextOpts };
                                })
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                opt.enabled
                                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                  : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                              }`}
                            >
                              {opt.enabled
                                ? lang === "ar"
                                  ? "مفعّل ✓"
                                  : "Actif ✓"
                                : lang === "ar"
                                ? "موقوف"
                                : "Inactif"}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <input
                          value={opt.ar}
                          onChange={(e) =>
                            setUsageRightsConfig((prev) => {
                              if (!prev) return prev;
                              const nextOpts = [...prev.options];
                              nextOpts[idx] = { ...opt, ar: e.target.value };
                              return { ...prev, options: nextOpts };
                            })
                          }
                          placeholder="العنوان بالعربية"
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                        <input
                          value={opt.fr}
                          onChange={(e) =>
                            setUsageRightsConfig((prev) => {
                              if (!prev) return prev;
                              const nextOpts = [...prev.options];
                              nextOpts[idx] = { ...opt, fr: e.target.value };
                              return { ...prev, options: nextOpts };
                            })
                          }
                          placeholder="Titre en français"
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                        <input
                          value={opt.descAr}
                          onChange={(e) =>
                            setUsageRightsConfig((prev) => {
                              if (!prev) return prev;
                              const nextOpts = [...prev.options];
                              nextOpts[idx] = { ...opt, descAr: e.target.value };
                              return { ...prev, options: nextOpts };
                            })
                          }
                          placeholder="الوصف بالعربية"
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-600"
                        />
                        <input
                          value={opt.descFr}
                          onChange={(e) =>
                            setUsageRightsConfig((prev) => {
                              if (!prev) return prev;
                              const nextOpts = [...prev.options];
                              nextOpts[idx] = { ...opt, descFr: e.target.value };
                              return { ...prev, options: nextOpts };
                            })
                          }
                          placeholder="Description en français"
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] text-slate-600"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    adminPatch(
                      { action: "UPDATE_USAGE_RIGHTS", config: usageRightsConfig },
                      lang === "ar"
                        ? "✅ تم حفظ إعدادات حقوق الاستخدام بنجاح!"
                        : "✅ Paramètres des droits d'utilisation enregistrés !"
                    )
                  }
                  className="rounded-xl bg-[#6D28D9] px-6 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-violet-800"
                >
                  {lang === "ar" ? "حفظ إعدادات حقوق الاستخدام" : "Enregistrer les droits d'usage"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CREATOR REVIEW & KYC VERIFICATION MODAL */}
      {reviewCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {reviewCreator.user.name} (@{reviewCreator.handle})
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {reviewCreator.user.email} • {reviewCreator.user.city} • {reviewCreator.niche}
                </p>
              </div>
              <button
                onClick={() => setReviewCreator(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Contact & Bank */}
              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "الهاتف / واتساب:" : "Téléphone / WhatsApp :"}
                  </span>
                  <div className="mt-1 flex items-center gap-2 font-bold text-slate-900">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{reviewCreator.user.phone || "—"}</span>
                    {reviewCreator.user.phone && (
                      <a
                        href={`https://wa.me/${reviewCreator.user.phone.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-200"
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "الحساب البنكي (RIB):" : "Compte bancaire (RIB) :"}
                  </span>
                  <div className="mt-1 font-mono font-bold text-slate-900">
                    {reviewCreator.user.bankName ? `${reviewCreator.user.bankName} — ` : ""}
                    {reviewCreator.user.rib || "—"}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "المتابعون والتفاعل:" : "Abonnés & Engagement :"}
                  </span>
                  <div className="mt-1 font-bold text-slate-900">
                    {reviewCreator.followersCount.toLocaleString()} • {reviewCreator.engagementRate}%
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "رمز التحقق في البايو:" : "Code de vérification bio :"}
                  </span>
                  <div className="mt-1 font-mono font-extrabold text-indigo-700">
                    {reviewCreator.verificationCode || "—"}
                  </div>
                </div>
              </div>

              {/* Social Links & Public Profile */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="font-extrabold text-slate-900">
                  {lang === "ar" ? "حسابات التواصل الاجتماعي والبروفايل:" : "Réseaux sociaux & Profil :"}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {reviewCreator.tiktokUrl && (
                    <a
                      href={reviewCreator.tiktokUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800"
                    >
                      TikTok <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {reviewCreator.instagramUrl && (
                    <a
                      href={reviewCreator.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-pink-600 px-3 py-1.5 font-bold text-white hover:bg-pink-700"
                    >
                      Instagram <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {reviewCreator.youtubeUrl && (
                    <a
                      href={reviewCreator.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700"
                    >
                      YouTube <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <Link
                    href={`/creators/${reviewCreator.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    {lang === "ar" ? "معاينة البروفايل والبورتفوليو" : "Voir profil & portfolio"}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {/* Private KYC Documents */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="font-extrabold text-emerald-950">
                  {lang === "ar"
                    ? "وثائق التحقق الخاصة (لا تفتح إلا للأدمن):"
                    : "Documents KYC privés (accès admin uniquement) :"}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {reviewCreator.cinDocPath ? (
                    <a
                      href={`/api/verification/file/${reviewCreator.cinDocPath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
                    >
                      <FileText className="h-4 w-4" />
                      {lang === "ar" ? "فتح البطاقة الوطنية (CIN)" : "Ouvrir la CIN"}
                    </a>
                  ) : (
                    <span className="rounded-xl bg-amber-100 px-3 py-2 font-bold text-amber-800">
                      {lang === "ar" ? "لم يتم رفع CIN بعد" : "CIN non fournie"}
                    </span>
                  )}

                  {reviewCreator.analyticsDocPath ? (
                    <a
                      href={`/api/verification/file/${reviewCreator.analyticsDocPath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700"
                    >
                      <FileText className="h-4 w-4" />
                      {lang === "ar" ? "فتح لقطة الإحصائيات (Insights)" : "Ouvrir Insights"}
                    </a>
                  ) : (
                    <span className="rounded-xl bg-slate-100 px-3 py-2 font-semibold text-slate-500">
                      {lang === "ar" ? "لا توجد لقطة إحصائيات" : "Pas de capture Insights"}
                    </span>
                  )}
                </div>
              </div>

              {/* Decision Controls */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {lang === "ar"
                      ? "سبب الرفض (في حال رفض الطلب — سيصل للمؤثر في إشعار):"
                      : "Motif du refus (envoyé en notification au créateur si refusé) :"}
                  </label>
                  <input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder={
                      lang === "ar"
                        ? "مثال: صورة CIN غير واضحة أو لم نجد رمز التحقق في البايو..."
                        : "Ex: Photo CIN floue ou code absent de la bio..."
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminPatch(
                        {
                          action: "REVIEW_VERIFICATION",
                          creatorProfileId: reviewCreator.id,
                          decision: "REJECT",
                          reason: rejectReason,
                        },
                        lang === "ar" ? "تم رفض طلب التوثيق وإشعار المؤثر." : "Demande refusée."
                      );
                      setReviewCreator(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-4 w-4" />
                    {lang === "ar" ? "رفض الطلب" : "Refuser"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminPatch(
                        {
                          action: "REVIEW_VERIFICATION",
                          creatorProfileId: reviewCreator.id,
                          decision: "APPROVE",
                        },
                        lang === "ar" ? "تم توثيق حساب المؤثر بنجاح!" : "Créateur vérifié avec succès !"
                      );
                      setReviewCreator(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {lang === "ar" ? "قبول وتوثيق الحساب" : "Approuver & Vérifier"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRANSACTION (WITHDRAWAL / DEPOSIT) FULL DETAILS MODAL */}
      {reviewTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Landmark className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {reviewTx.type === "WITHDRAWAL"
                      ? lang === "ar"
                        ? "مراجعة تفاصيل طلب سحب الأرباح"
                        : "Détails de la demande de retrait"
                      : lang === "ar"
                      ? "مراجعة تفاصيل طلب شحن المحفظة"
                      : "Détails de la demande de recharge"}
                  </h3>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                    {t.status[reviewTx.status as keyof typeof t.status] || reviewTx.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : "fr-MA", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(reviewTx.createdAt))}
                </p>
              </div>
              <button
                onClick={() => setReviewTx(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Highlighted Amount & Method */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div>
                  <span className="font-bold text-emerald-900">
                    {lang === "ar" ? "المبلغ المطلوب:" : "Montant demandé :"}
                  </span>
                  <div className="mt-0.5 text-2xl font-extrabold text-emerald-700">
                    {formatMAD(reviewTx.amount, lang)}
                  </div>
                </div>
                <div className="text-end">
                  <span className="font-bold text-slate-600">
                    {lang === "ar" ? "طريقة الدفع / السحب:" : "Méthode :"}
                  </span>
                  <div className="mt-1 rounded-lg bg-white px-3 py-1 font-extrabold text-slate-900 shadow-xs">
                    {reviewTx.method === "CASH_COD"
                      ? lang === "ar"
                        ? "نقداً (Wafacash / Cash Plus)"
                        : "Espèces (Wafacash / Cash Plus)"
                      : lang === "ar"
                      ? "تحويل بنكي (RIB)"
                      : "Virement Bancaire (RIB)"}
                  </div>
                </div>
              </div>

              {/* Requester Identity & Contact */}
              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "الاسم الكامل:" : "Nom complet :"}
                  </span>
                  <div className="mt-1 flex items-center gap-1.5 font-extrabold text-slate-900">
                    <span>{reviewTx.user.companyName || reviewTx.user.name}</span>
                    {reviewTx.user.isVerified && (
                      <BadgeCheck className="h-4 w-4 text-emerald-600" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {reviewTx.user.email} • {reviewTx.user.city || "—"}
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "الهاتف / واتساب:" : "Téléphone / WhatsApp :"}
                  </span>
                  <div className="mt-1 flex items-center gap-2 font-bold text-slate-900">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{reviewTx.user.phone || "—"}</span>
                    {reviewTx.user.phone && (
                      <a
                        href={`https://wa.me/${reviewTx.user.phone.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 hover:bg-emerald-200"
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "الرصيد الحالي المتاح:" : "Solde disponible actuel :"}
                  </span>
                  <div className="mt-1 font-extrabold text-slate-900">
                    {formatMAD(reviewTx.user.walletBalance ?? 0, lang)}
                  </div>
                </div>

                {reviewTx.user.creatorProfile && (
                  <div>
                    <span className="font-bold text-slate-500">
                      {lang === "ar" ? "الطلبات المكتملة / التوثيق:" : "Commandes / Statut KYC :"}
                    </span>
                    <div className="mt-1 font-bold text-slate-900">
                      {reviewTx.user.creatorProfile.completedOrders}{" "}
                      {lang === "ar" ? "طلب مكتمل" : "commandes"} •{" "}
                      {reviewTx.user.isVerified
                        ? lang === "ar"
                          ? "موثق ✓"
                          : "Vérifié ✓"
                        : lang === "ar"
                        ? "غير موثق"
                        : "Non vérifié"}
                    </div>
                  </div>
                )}
              </div>

              {/* Bank / Transfer Details */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="font-extrabold text-slate-900">
                  {reviewTx.type === "WITHDRAWAL"
                    ? lang === "ar"
                      ? "تفاصيل الحساب البنكي / الاستلام:"
                      : "Coordonnées bancaires / retrait :"
                    : lang === "ar"
                    ? "تفاصيل التحويل والوصل:"
                    : "Détails du virement et reçu :"}
                </div>

                {(reviewTx.bankName || reviewTx.user.bankName) && (
                  <div>
                    <span className="font-bold text-slate-500">
                      {lang === "ar" ? "البنك:" : "Banque :"}{" "}
                    </span>
                    <span className="font-bold text-slate-900">
                      {reviewTx.bankName || reviewTx.user.bankName}
                    </span>
                  </div>
                )}

                {(reviewTx.rib || reviewTx.user.rib) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400">RIB (24)</span>
                      <span className="font-mono text-sm font-extrabold text-slate-900">
                        {reviewTx.rib || reviewTx.user.rib}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          reviewTx.rib || reviewTx.user.rib || ""
                        );
                        setCopiedRib(true);
                        setTimeout(() => setCopiedRib(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                    >
                      {copiedRib ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedRib
                        ? lang === "ar"
                          ? "تم النسخ"
                          : "Copié"
                        : lang === "ar"
                        ? "نسخ RIB"
                        : "Copier RIB"}
                    </button>
                  </div>
                )}

                {reviewTx.reference && (
                  <div>
                    <span className="font-bold text-slate-500">
                      {lang === "ar" ? "المرجع:" : "Référence :"}{" "}
                    </span>
                    <span className="font-mono font-bold text-slate-900">{reviewTx.reference}</span>
                  </div>
                )}

                {reviewTx.receiptNote && (
                  <div>
                    <span className="font-bold text-slate-500">
                      {lang === "ar" ? "ملاحظة المستخدم:" : "Note utilisateur :"}{" "}
                    </span>
                    <span className="text-slate-800">{reviewTx.receiptNote}</span>
                  </div>
                )}

                {/* Links to CIN (for creator withdrawal verification) & Receipt (for deposit) */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {reviewTx.user.creatorProfile?.cinDocPath && (
                    <a
                      href={`/api/verification/file/${reviewTx.user.creatorProfile.cinDocPath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white hover:bg-emerald-700"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {lang === "ar" ? "فتح البطاقة الوطنية (CIN) للمطابقة" : "Ouvrir la CIN"}
                    </a>
                  )}
                  {reviewTx.user.creatorProfile && (
                    <Link
                      href={`/creators/${reviewTx.user.creatorProfile.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {lang === "ar" ? "بروفايل المؤثر" : "Profil créateur"}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                  {reviewTx.receiptUrl && (
                    <a
                      href={reviewTx.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 font-bold text-white hover:bg-indigo-700"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {t.dashboard.viewReceipt}
                    </a>
                  )}
                </div>
              </div>

              {/* Admin Note & Approve/Reject Buttons */}
              {reviewTx.status === "PENDING" ? (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      {lang === "ar"
                        ? "ملاحظة الإدارة (رقم التحويل / كود Wafacash أو سبب الرفض — سيصل للمستخدم):"
                        : "Note admin (Réf virement / code Wafacash ou motif de refus — envoyé à l'utilisateur) :"}
                    </label>
                    <input
                      value={txAdminNote}
                      onChange={(e) => setTxAdminNote(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "مثال: تم التحويل عبر CIH مرجع #88291 أو كود Wafacash..."
                          : "Ex: Virement CIH effectué réf #88291 ou code Wafacash..."
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminPatch(
                          {
                            action: "REJECT_TX",
                            transactionId: reviewTx.id,
                            adminNote: txAdminNote,
                          },
                          lang === "ar"
                            ? "تم رفض العملية وإرجاع الرصيد."
                            : "Transaction refusée et solde remboursé."
                        );
                        setReviewTx(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-bold text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-4 w-4" />
                      {t.admin.reject}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminPatch(
                          {
                            action: "APPROVE_TX",
                            transactionId: reviewTx.id,
                            adminNote: txAdminNote,
                          },
                          lang === "ar"
                            ? "تمت المصادقة على العملية بنجاح!"
                            : "Transaction approuvée avec succès !"
                        );
                        setReviewTx(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {t.admin.approve}
                    </button>
                  </div>
                </div>
              ) : (
                reviewTx.adminNote && (
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <strong>{lang === "ar" ? "ملاحظة الإدارة:" : "Note admin :"}</strong>{" "}
                    {reviewTx.adminNote}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN ARBITRATION ROOM MODAL */}
      {reviewDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-rose-700">
                  <AlertTriangle className="h-5 w-5" />
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {lang === "ar" ? "غرفة التحكيم وحل النزاع" : "Salle d'arbitrage"} — #
                    {reviewDispute.id.slice(-6)}
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {reviewDispute.title} •{" "}
                  <strong className="text-emerald-700">
                    {formatMAD(reviewDispute.amount, lang)}
                  </strong>
                </p>
              </div>
              <button
                onClick={() => setReviewDispute(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Parties */}
              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-400">
                    {lang === "ar" ? "البراند (العميل):" : "Marque (Client) :"}
                  </span>
                  <div className="mt-1 font-extrabold text-slate-900">
                    {reviewDispute.brand.companyName || reviewDispute.brand.name}
                  </div>
                  <div className="text-[11px] text-slate-500">{reviewDispute.brand.email}</div>
                  {reviewDispute.brand.phone && (
                    <a
                      href={`https://wa.me/${reviewDispute.brand.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                    >
                      <Phone className="h-3 w-3" /> WhatsApp
                    </a>
                  )}
                </div>
                <div>
                  <span className="font-bold text-slate-400">
                    {lang === "ar" ? "المؤثر (صانع المحتوى):" : "Créateur :"}
                  </span>
                  <div className="mt-1 font-extrabold text-slate-900">
                    {reviewDispute.creator.name}
                  </div>
                  <div className="text-[11px] text-slate-500">{reviewDispute.creator.email}</div>
                  {reviewDispute.creator.phone && (
                    <a
                      href={`https://wa.me/${reviewDispute.creator.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                    >
                      <Phone className="h-3 w-3" /> WhatsApp
                    </a>
                  )}
                </div>
              </div>

              {/* Dispute Reason */}
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                <div className="font-extrabold text-rose-900">
                  {lang === "ar" ? "سبب النزاع المصرّح به:" : "Motif du litige :"}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-rose-800">
                  {reviewDispute.disputeReason ||
                    (lang === "ar" ? "لم يُذكر سبب محدد." : "Aucun motif précisé.")}
                </p>
              </div>

              {/* Original Brief */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="font-extrabold text-slate-900">
                  {lang === "ar" ? "الاتفاق الأصلي (Brief):" : "Brief original convenu :"}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">{reviewDispute.brief}</p>
              </div>

              {/* Deliverable & Video Preview */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-indigo-950">
                    {lang === "ar" ? "العمل المسلّم من المؤثر:" : "Contenu livré par le créateur :"}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDisputeChatOrder(reviewDispute)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    {lang === "ar"
                      ? `فتح محادثة الطلب (${reviewDispute._count?.messages ?? 0}) والتدخل كأدمن`
                      : `Ouvrir le chat (${reviewDispute._count?.messages ?? 0}) en tant qu'Admin`}
                  </button>
                </div>

                {reviewDispute.deliverableUrl ? (
                  <div className="mt-2">
                    <a
                      href={reviewDispute.deliverableUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 break-all font-bold text-indigo-700 underline"
                    >
                      {reviewDispute.deliverableUrl}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    {reviewDispute.deliverableNotes && (
                      <p className="mt-1 text-indigo-900">{reviewDispute.deliverableNotes}</p>
                    )}
                    {/\.(mp4|webm|mov)$/i.test(reviewDispute.deliverableUrl) && (
                      <video
                        src={reviewDispute.deliverableUrl}
                        controls
                        className="mt-2.5 max-h-64 w-full rounded-xl bg-black"
                      />
                    )}
                  </div>
                ) : (
                  <p className="mt-1.5 font-semibold text-amber-800">
                    {lang === "ar"
                      ? "لم يقم المؤثر بتسليم أي رابط أو ملف بعد."
                      : "Le créateur n'a encore livré aucun contenu."}
                  </p>
                )}
              </div>

              {/* Arbitration Decision */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {lang === "ar"
                      ? "قرار وحيثيات التحكيم (يصل للبراند والمؤثر في إشعار):"
                      : "Note / Motif de la décision (envoyé aux deux parties) :"}
                  </label>
                  <input
                    value={disputeDecisionNote}
                    onChange={(e) => setDisputeDecisionNote(e.target.value)}
                    placeholder={
                      lang === "ar"
                        ? "مثال: يرجى تعديل الصوت في الثانية 12 وإعادة التسليم، أو: العمل مطابق للـ Brief بالكامل..."
                        : "Ex: Merci d'ajuster l'audio et relivrer, ou : livrable conforme au brief..."
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminPatch(
                        {
                          action: "RESOLVE_DISPUTE",
                          orderId: reviewDispute.id,
                          resolution: "RETURN_TO_PROGRESS",
                          note: disputeDecisionNote,
                        },
                        lang === "ar"
                          ? "تم إرجاع الطلب للمؤثر لإجراء التعديل!"
                          : "Commande renvoyée en révision !"
                      );
                      setReviewDispute(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 font-bold text-sky-800 hover:bg-sky-100"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {lang === "ar" ? "إعادة للتعديل" : "Renvoyer en révision"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminPatch(
                        {
                          action: "RESOLVE_DISPUTE",
                          orderId: reviewDispute.id,
                          resolution: "REFUND_BRAND",
                          note: disputeDecisionNote,
                        },
                        lang === "ar"
                          ? "تم الحكم بإرجاع المبلغ للبراند."
                          : "Remboursé à la marque."
                      );
                      setReviewDispute(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 font-bold text-white hover:bg-slate-800"
                  >
                    <XCircle className="h-4 w-4" />
                    {t.admin.refundBrand}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminPatch(
                        {
                          action: "RESOLVE_DISPUTE",
                          orderId: reviewDispute.id,
                          resolution: "RELEASE_TO_CREATOR",
                          note: disputeDecisionNote,
                        },
                        lang === "ar"
                          ? "تم الحكم لصالح المؤثر وإطلاق الدفع!"
                          : "Libéré au créateur !"
                      );
                      setReviewDispute(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t.admin.resolveToCreator}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN ORDER CHAT INTERVENTION MODAL */}
      {disputeChatOrder && user && (
        <OrderChatModal
          order={disputeChatOrder}
          currentUserId={user.id}
          onClose={() => setDisputeChatOrder(null)}
        />
      )}

      {/* BRAND REVIEW & VERIFICATION MODAL */}
      {reviewBrand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {reviewBrand.companyName || reviewBrand.name}
                  </h3>
                  {reviewBrand.isVerified && <BadgeCheck className="h-4 w-4 text-emerald-600" />}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {reviewBrand.name} • {reviewBrand.email} • {reviewBrand.city || "—"}
                </p>
              </div>
              <button
                onClick={() => setReviewBrand(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "الهاتف / واتساب:" : "Téléphone / WhatsApp :"}
                  </span>
                  <div className="mt-1 flex items-center gap-2 font-bold text-slate-900">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{reviewBrand.phone || "—"}</span>
                    {reviewBrand.phone && (
                      <a
                        href={`https://wa.me/${reviewBrand.phone.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "رقم ICE:" : "Numéro ICE :"}
                  </span>
                  <div className="mt-1 font-mono font-extrabold text-slate-900">
                    {reviewBrand.brandIceNumber || "—"}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <span className="font-bold text-slate-500">
                    {lang === "ar" ? "المتجر / الصفحة الرسمية:" : "Boutique / Page officielle :"}
                  </span>
                  <div className="mt-1">
                    {reviewBrand.brandWebsiteUrl ? (
                      <a
                        href={reviewBrand.brandWebsiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-indigo-700 underline"
                      >
                        {reviewBrand.brandWebsiteUrl}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                <div className="font-extrabold text-emerald-950">
                  {lang === "ar"
                    ? "وثيقة التوثيق الخاصة (CIN / المقاول الذاتي / RC):"
                    : "Justificatif privé (CIN / Auto-Entrepreneur / RC) :"}
                </div>
                <div className="mt-2.5">
                  {reviewBrand.brandDocPath ? (
                    <a
                      href={`/api/verification/file/${reviewBrand.brandDocPath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
                    >
                      <FileText className="h-4 w-4" />
                      {lang === "ar" ? "فتح الوثيقة السرية" : "Ouvrir le document"}
                    </a>
                  ) : (
                    <span className="rounded-xl bg-amber-100 px-3 py-2 font-bold text-amber-800">
                      {lang === "ar" ? "لم يرفع البراند وثيقة بعد" : "Aucun document fourni"}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {lang === "ar"
                      ? "سبب الرفض (في حال رفض التوثيق — سيصل للبراند):"
                      : "Motif du refus (envoyé à la marque) :"}
                  </label>
                  <input
                    value={brandRejectReason}
                    onChange={(e) => setBrandRejectReason(e.target.value)}
                    placeholder={
                      lang === "ar"
                        ? "مثال: الوثيقة غير واضحة أو رابط المتجر لا يعمل..."
                        : "Ex: Document illisible ou lien boutique invalide..."
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminPatch(
                        {
                          action: "REVIEW_BRAND_VERIFICATION",
                          userId: reviewBrand.id,
                          decision: "REJECT",
                          reason: brandRejectReason,
                        },
                        lang === "ar" ? "تم رفض طلب توثيق البراند." : "Demande marque refusée."
                      );
                      setReviewBrand(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-4 w-4" />
                    {lang === "ar" ? "رفض / إلغاء التوثيق" : "Refuser / Retirer"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminPatch(
                        {
                          action: "REVIEW_BRAND_VERIFICATION",
                          userId: reviewBrand.id,
                          decision: "APPROVE",
                        },
                        lang === "ar" ? "تم توثيق حساب البراند بنجاح!" : "Marque vérifiée avec succès !"
                      );
                      setReviewBrand(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {lang === "ar" ? "قبول وتوثيق البراند" : "Approuver & Vérifier"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
