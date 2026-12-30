"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Wallet,
  ShieldCheck,
  Briefcase,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  ExternalLink,
  AlertTriangle,
  Plus,
  Trash2,
  Star,
  Landmark,
  X,
  MessageSquare,
  Upload,
  FileText,
  Printer,
  Clock,
  Lock,
  Download,
  RefreshCw,
  Rocket,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { CONTENT_TYPES, formatMAD, getUsageRightsOption } from "@/lib/constants";
import OrderChatModal from "@/components/OrderChatModal";
import ProfileEditor from "@/components/ProfileEditor";
import SupportCenter from "@/components/SupportCenter";
import OrderInvoiceModal from "@/components/OrderInvoiceModal";
import WalletTransactionsView from "@/components/WalletTransactionsView";
import AgencyDashboardTab, { AgencyClientBrand } from "@/components/AgencyDashboardTab";
import { CreatorStudioHeader } from "@/components/CreatorStudioHeader";
import CreatorOnboardingWizard from "@/components/CreatorOnboardingWizard";
import { uploadPublicAsset } from "@/lib/client-upload";
import { trackDepositSubmitted } from "@/lib/analytics";

interface OrderItem {
  id: string;
  title: string;
  brief: string;
  briefAttachmentsJson?: string;
  usageRights?: string;
  usageRightsFee?: number;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  creatorPayout: number;
  status: string;
  deliverableUrl: string | null;
  deliverableNotes: string | null;
  disputeReason?: string | null;
  disputeResolutionNote?: string | null;
  maxRevisions?: number;
  revisionsUsed?: number;
  revisionHistoryJson?: string;
  createdAt: string;
  updatedAt?: string;
  deliveredAt?: string | null;
  brand: { id: string; name: string; companyName: string | null };
  creator: { id: string; name: string; creatorProfile?: { id?: string; handle: string } | null };
  clientBrand?: { id: string; name: string; niche: string } | null;
  packageId?: string | null;
  review?: { id: string; rating: number } | null;
  messagesCount?: number;
  unreadMessagesCount?: number;
}

interface WalletTx {
  id: string;
  type: string;
  amount: number;
  status: string;
  method: string;
  reference: string | null;
  receiptNote: string | null;
  receiptUrl?: string | null;
  bankName?: string | null;
  rib?: string | null;
  adminNote?: string | null;
  createdAt: string;
}

interface BrandCampaign {
  id: string;
  title: string;
  budget: number;
  status: string;
  applications: Array<{
    id: string;
    pitch: string;
    proposedPrice: number;
    status: string;
    creator: { id: string; name: string; city: string | null };
  }>;
}

function DashboardContent() {
  const { lang, t } = useLang();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [tab, setTab] = useState<"orders" | "wallet" | "extra" | "agency" | "profile" | "support">("orders");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [transactions, setTransactions] = useState<WalletTx[]>([]);
  const [platformBank, setPlatformBank] = useState({ bankName: "", rib: "", holder: "", whatsapp: "" });
  const [myCampaigns, setMyCampaigns] = useState<BrandCampaign[]>([]);
  const [agencyBrands, setAgencyBrands] = useState<AgencyClientBrand[]>([]);
  const [filterClientBrandId, setFilterClientBrandId] = useState<string>("");

  // Modals
  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [deliverOrder, setDeliverOrder] = useState<OrderItem | null>(null);
  const [reviewOrder, setReviewOrder] = useState<OrderItem | null>(null);
  const [chatOrder, setChatOrder] = useState<OrderItem | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderItem | null>(null);
  const [disputeOrder, setDisputeOrder] = useState<OrderItem | null>(null);
  const [disputeReasonInput, setDisputeReasonInput] = useState("");
  const [revisionOrder, setRevisionOrder] = useState<OrderItem | null>(null);
  const [revisionNoteInput, setRevisionNoteInput] = useState("");
  const [showAddPkg, setShowAddPkg] = useState(false);

  // Forms
  const [depAmount, setDepAmount] = useState("1000");
  const [depRef, setDepRef] = useState("");
  const [depNote, setDepNote] = useState("");
  const [depReceiptUrl, setDepReceiptUrl] = useState("");
  const [depUploading, setDepUploading] = useState(false);

  const [wdAmount, setWdAmount] = useState("300");
  const [wdMethod, setWdMethod] = useState("BANK_TRANSFER");
  const [wdBank, setWdBank] = useState("CIH Bank");
  const [wdRib, setWdRib] = useState("");
  const [wdNote, setWdNote] = useState("");

  const [delUrl, setDelUrl] = useState("");
  const [delNotes, setDelNotes] = useState("");
  const [delUploading, setDelUploading] = useState(false);
  const [delProgress, setDelProgress] = useState(0);

  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");

  const [pkgTitleAr, setPkgTitleAr] = useState("");
  const [pkgTitleFr, setPkgTitleFr] = useState("");
  const [pkgDescAr, setPkgDescAr] = useState("");
  const [pkgPlatform, setPkgPlatform] = useState("UGC_VIDEO");
  const [pkgPrice, setPkgPrice] = useState("400");
  const [pkgDays, setPkgDays] = useState("3");

  const [toast, setToast] = useState("");

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 3500);
  };

  const loadAll = useCallback(async () => {
    if (!user) return;
    const [oRes, wRes] = await Promise.all([fetch("/api/orders"), fetch("/api/wallet")]);
    if (oRes.ok) {
      const oData = await oRes.json();
      setOrders(oData.orders || []);
    }
    if (wRes.ok) {
      const wData = await wRes.json();
      setTransactions(wData.transactions || []);
      setPlatformBank(wData.platformBank || {});
      if (wData.bankName) setWdBank(wData.bankName);
      if (wData.rib) setWdRib(wData.rib);
    }
    if (user.role === "BRAND") {
      const [cRes, aRes] = await Promise.all([
        fetch("/api/campaigns?mine=true"),
        fetch("/api/agency/brands"),
      ]);
      if (cRes.ok) {
        const cData = await cRes.json();
        setMyCampaigns(cData.campaigns || []);
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setAgencyBrands(aData.brands || []);
      }
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth?mode=login");
    } else if (user?.role === "ADMIN") {
      router.push("/admin");
    } else if (user) {
      loadAll();
    }
  }, [authLoading, user, router, loadAll]);

  // Honor URL deep-links (?tab=profile|extra|wallet|support|agency & ?setup=1)
  // and gently auto-open the setup wizard once per session for incomplete creators
  useEffect(() => {
    if (!user || user.role === "ADMIN" || onboardingChecked) return;

    const qTab = searchParams.get("tab");
    const validTabs = ["orders", "wallet", "extra", "agency", "profile", "support"];
    if (qTab && validTabs.includes(qTab)) {
      setTab(qTab as "orders" | "wallet" | "extra" | "agency" | "profile" | "support");
    }

    if (user.role === "CREATOR") {
      const wantSetup = searchParams.get("setup") === "1";
      let portfolioCount = 0;
      try {
        const parsed = JSON.parse(user.creatorProfile?.portfolioJson || "[]");
        if (Array.isArray(parsed)) portfolioCount = parsed.length;
      } catch {
        portfolioCount = 0;
      }
      const packagesCount = user.creatorProfile?.packages?.length ?? 0;
      const isCriticallyIncomplete =
        !user.avatarUrl && portfolioCount === 0 && packagesCount === 0;

      const dismissed =
        typeof window !== "undefined" &&
        window.sessionStorage.getItem("wessal_onboarding_dismissed") === "1";

      if (wantSetup || (isCriticallyIncomplete && !dismissed && !qTab)) {
        setShowOnboarding(true);
      }
    }
    setOnboardingChecked(true);
  }, [user, searchParams, onboardingChecked]);

  if (authLoading || !user) {
    return <div className="py-16 text-center text-slate-500">Loading...</div>;
  }

  const handleOrderAction = async (orderId: string, action: string, extra?: Record<string, string>) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    if (res.ok) {
      await refreshUser();
      await loadAll();
      notify(lang === "ar" ? "تم تحديث حالة الطلب بنجاح!" : "Commande mise à jour avec succès !");
    } else {
      const d = await res.json();
      alert(d.error || "Action failed");
    }
  };

  const uploadFile = async (
    file: File,
    category: "receipts" | "deliverables",
    onProgress?: (percent: number) => void
  ): Promise<string | null> => {
    const result = await uploadPublicAsset(file, category, onProgress);
    if (!result.url) {
      alert(result.error || (lang === "ar" ? "فشل رفع الملف" : "Échec du téléversement"));
      return null;
    }
    return result.url;
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "DEPOSIT",
        amount: Number(depAmount),
        method: "BANK_TRANSFER",
        reference: depRef,
        receiptNote: depNote,
        receiptUrl: depReceiptUrl || undefined,
      }),
    });
    if (res.ok) {
      trackDepositSubmitted(Number(depAmount) || 0);
      setShowDeposit(false);
      setDepRef("");
      setDepNote("");
      setDepReceiptUrl("");
      await loadAll();
      notify(
        lang === "ar"
          ? "تم إرسال طلب الشحن! سيصادق عليه الأدمن فور التحقق من التحويل."
          : "Demande de recharge envoyée ! L'admin la validera après vérification."
      );
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "WITHDRAWAL",
        amount: Number(wdAmount),
        method: wdMethod,
        bankName: wdBank,
        rib: wdRib,
        receiptNote: wdNote,
      }),
    });
    if (res.ok) {
      setShowWithdraw(false);
      setWdNote("");
      await refreshUser();
      await loadAll();
      notify(lang === "ar" ? "تم إرسال طلب السحب بنجاح!" : "Demande de retrait envoyée !");
    } else {
      const d = await res.json();
      alert(d.error || "Withdrawal failed");
    }
  };

  const handleDeliverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverOrder) return;
    await handleOrderAction(deliverOrder.id, "DELIVER", {
      deliverableUrl: delUrl,
      deliverableNotes: delNotes,
    });
    setDeliverOrder(null);
    setDelUrl("");
    setDelNotes("");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: reviewOrder.id, rating: revRating, comment: revComment }),
    });
    if (res.ok) {
      setReviewOrder(null);
      setRevComment("");
      await loadAll();
      notify(lang === "ar" ? "شكراً على تقييمك!" : "Merci pour votre avis !");
    }
  };

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleAr: pkgTitleAr,
        titleFr: pkgTitleFr || pkgTitleAr,
        descriptionAr: pkgDescAr,
        descriptionFr: pkgDescAr,
        platform: pkgPlatform,
        price: Number(pkgPrice),
        deliveryDays: Number(pkgDays),
      }),
    });
    if (res.ok) {
      setShowAddPkg(false);
      setPkgTitleAr("");
      setPkgTitleFr("");
      setPkgDescAr("");
      await refreshUser();
      notify(lang === "ar" ? "تمت إضافة الباقة بنجاح!" : "Pack ajouté avec succès !");
    }
  };

  const handleDeletePackage = async (pkgId: string) => {
    await fetch(`/api/packages?id=${pkgId}`, { method: "DELETE" });
    await refreshUser();
  };

  const handleToggleCampaignStatus = async (campaignId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "OPEN" ? "CLOSED" : "OPEN";
    const res = await fetch(`/api/campaigns/${campaignId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadAll();
      notify(
        nextStatus === "CLOSED"
          ? lang === "ar"
            ? "تم إغلاق الحملة بنجاح."
            : "Campagne clôturée avec succès."
          : lang === "ar"
          ? "تمت إعادة فتح الحملة."
          : "Campagne réouverte."
      );
    }
  };

  const handleAcceptApplicant = async (campaignId: string, applicationId: string) => {
    const res = await fetch(`/api/campaigns/${campaignId}/apply`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationId, action: "ACCEPT" }),
    });
    if (res.ok) {
      await refreshUser();
      await loadAll();
      notify(lang === "ar" ? "تم قبول المؤثر وحجز المبلغ في الضمان!" : "Créateur accepté & fonds bloqués en Escrow !");
    } else {
      const d = await res.json();
      alert(d.error === "INSUFFICIENT_BALANCE" ? t.creators.insufficientBalance : d.error);
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "COMPLETED":
      case "APPROVED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "DELIVERED":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "IN_PROGRESS":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "DISPUTED":
      case "REJECTED":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  const activeCount = orders.filter((o) => ["PENDING", "IN_PROGRESS", "DELIVERED"].includes(o.status)).length;
  const completedCount = orders.filter((o) => o.status === "COMPLETED").length;
  const pendingCreatorActions = orders.filter((o) => ["PENDING", "IN_PROGRESS"].includes(o.status)).length;
  const inEscrowEarnings = orders
    .filter((o) => ["PENDING", "IN_PROGRESS", "DELIVERED", "DISPUTED"].includes(o.status))
    .reduce((sum, o) => sum + o.creatorPayout, 0);
  const totalEarned = orders
    .filter((o) => o.status === "COMPLETED")
    .reduce((sum, o) => sum + o.creatorPayout, 0);

  const getAutoApproveCountdown = (ord: OrderItem) => {
    const baseIso = ord.deliveredAt || ord.updatedAt || ord.createdAt;
    const deadlineMs = new Date(baseIso).getTime() + 72 * 60 * 60 * 1000;
    const diffMs = Math.max(0, deadlineMs - Date.now());
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return { hours, minutes };
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Creator Studio Header & KPIs vs Brand Header & KPIs */}
      {user.role === "CREATOR" ? (
        <>
          <CreatorStudioHeader
            user={user}
            activeOrdersCount={activeCount}
            pendingActionsCount={pendingCreatorActions}
            inEscrowEarnings={inEscrowEarnings}
            totalEarned={totalEarned}
            completedOrdersCount={completedCount}
            onWithdraw={() => setShowWithdraw(true)}
            onAddPackage={() => {
              setTab("extra");
              setShowAddPkg(true);
            }}
            onGoToTab={(nextTab) => setTab(nextTab)}
            onStartWizard={() => setShowOnboarding(true)}
          />
          {toast && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-100 p-3.5 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
              {toast}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Brand Header */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {t.dashboard.welcome}، {user.companyName || user.name}
              </h1>
              <p className="text-sm text-slate-500">
                {t.auth.roleBrand} • {user.city}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setShowDeposit(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-violet-800"
              >
                <ArrowDownCircle className="h-4 w-4 text-[#A3E635]" />
                {t.dashboard.topUpWallet}
              </button>
            </div>
          </div>

          {toast && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-100 p-3.5 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
              {toast}
            </div>
          )}

          {/* Brand KPI Cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>{t.dashboard.availableBalance}</span>
                <Wallet className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {formatMAD(user.walletBalance, lang)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>{t.dashboard.escrowBalance}</span>
                <ShieldCheck className="h-5 w-5 text-[#6D28D9]" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-[#6D28D9]">
                {formatMAD(user.escrowBalance, lang)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>{t.dashboard.activeOrders}</span>
                <Briefcase className="h-5 w-5 text-amber-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{activeCount}</div>
            </div>
          </div>
        </>
      )}

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab("orders")}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "orders" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {t.dashboard.myOrders} ({orders.length})
        </button>
        <button
          onClick={() => setTab("wallet")}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "wallet" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {t.dashboard.myWallet} ({transactions.length})
        </button>
        <button
          onClick={() => setTab("extra")}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "extra" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {user.role === "BRAND" ? t.dashboard.myCampaigns : t.dashboard.myPackages}
        </button>
        {user.role === "BRAND" && (
          <button
            onClick={() => setTab("agency")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === "agency" ? "bg-[#6D28D9] text-white" : "text-slate-600 hover:bg-violet-50 hover:text-[#6D28D9]"
            }`}
          >
            {lang === "ar"
              ? `🏢 الوكالة (${agencyBrands.length})`
              : `🏢 Agence (${agencyBrands.length})`}
          </button>
        )}
        <button
          onClick={() => setTab("profile")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "profile"
              ? "bg-[#6D28D9] text-white shadow-sm"
              : user.role === "CREATOR"
              ? "border border-violet-200 bg-violet-50/80 text-[#6D28D9] hover:bg-violet-100"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <span>👤</span>
          <span>{t.dashboard.myProfile}</span>
        </button>
        <button
          onClick={() => setTab("support")}
          className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === "support" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {lang === "ar" ? "الدعم الفني" : "Support"}
        </button>
      </div>

      {/* TAB 4: PROFILE & PORTFOLIO */}
      {tab === "profile" && (
        <ProfileEditor
          user={user}
          onSaved={async (msg) => {
            await refreshUser();
            notify(msg);
          }}
        />
      )}

      {/* TAB 5: SUPPORT CENTER */}
      {tab === "support" && (
        <SupportCenter
          supportWhatsapp={platformBank.whatsapp}
          onNotify={(msg) => notify(msg)}
        />
      )}

      {/* TAB: AGENCY MULTI-BRAND DASHBOARD */}
      {tab === "agency" && user.role === "BRAND" && (
        <AgencyDashboardTab
          brands={agencyBrands}
          onRefresh={loadAll}
          onFilterOrdersByBrand={(brandId) => {
            setFilterClientBrandId(brandId);
            setTab("orders");
          }}
        />
      )}

      {/* TAB 1: ORDERS */}
      {tab === "orders" && (
        <div className="mt-6 space-y-4">
          {user.role === "BRAND" && agencyBrands.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs">
              <span className="font-bold text-slate-500">
                {lang === "ar" ? "تصفية حسب العلامة:" : "Filtrer par marque :"}
              </span>
              <button
                type="button"
                onClick={() => setFilterClientBrandId("")}
                className={`rounded-lg px-3 py-1.5 font-bold transition ${
                  !filterClientBrandId
                    ? "bg-[#0F172A] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {lang === "ar" ? "الكل" : "Toutes"} ({orders.length})
              </button>
              {agencyBrands.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setFilterClientBrandId(b.id)}
                  className={`rounded-lg px-3 py-1.5 font-bold transition ${
                    filterClientBrandId === b.id
                      ? "bg-[#6D28D9] text-white"
                      : "bg-violet-50 text-[#6D28D9] hover:bg-violet-100"
                  }`}
                >
                  🏢 {b.name} ({b.ordersCount})
                </button>
              ))}
            </div>
          )}

          {(() => {
            const visibleOrders = filterClientBrandId
              ? orders.filter((o) => o.clientBrand?.id === filterClientBrandId)
              : orders;
            if (visibleOrders.length === 0) {
              if (user.role === "CREATOR") {
                let pCount = 0;
                try {
                  const parsed = JSON.parse(user.creatorProfile?.portfolioJson || "[]");
                  if (Array.isArray(parsed)) pCount = parsed.length;
                } catch {
                  pCount = 0;
                }
                const pkgCount = user.creatorProfile?.packages?.length ?? 0;
                const missingItems: string[] = [];
                if (!user.avatarUrl) missingItems.push(lang === "ar" ? "الصورة الشخصية" : "Photo de profil");
                if (pCount === 0) missingItems.push(lang === "ar" ? "فيديو في البورتفوليو" : "Vidéo portfolio");
                if (pkgCount === 0) missingItems.push(lang === "ar" ? "باقة خدمة وسعر" : "Pack de service");

                if (missingItems.length > 0) {
                  return (
                    <div className="rounded-3xl border-2 border-dashed border-violet-300 bg-gradient-to-br from-violet-50 via-white to-lime-50/40 p-8 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6D28D9] text-[#A3E635] shadow-md">
                        <Rocket className="h-6 w-6" />
                      </div>
                      <h3 className="mt-3 text-base font-extrabold text-slate-900">
                        {lang === "ar"
                          ? "ملفك غير ظاهر بشكل كامل للبراندات بعد!"
                          : "Votre profil n'est pas encore prêt pour les marques !"}
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600">
                        {lang === "ar"
                          ? `لكي تحصل على أول طلب مدفوع، ينقصك الآن: ${missingItems.join(" • ")}.`
                          : `Pour recevoir votre 1ère commande, il manque : ${missingItems.join(" • ")}.`}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowOnboarding(true)}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-6 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-violet-800"
                      >
                        <Rocket className="h-4 w-4 text-[#A3E635]" />
                        {lang === "ar" ? "أكمل ملفي الآن (دقيقتين فقط)" : "Compléter mon profil (2 min)"}
                      </button>
                    </div>
                  );
                }
              }
              return (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  {lang === "ar" ? "لا توجد طلبات حالياً." : "Aucune commande pour le moment."}
                </div>
              );
            }
            return visibleOrders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-bold ${statusColor(
                          ord.status
                        )}`}
                      >
                        {t.status[ord.status as keyof typeof t.status] || ord.status}
                      </span>
                      <span className="text-xs font-medium text-slate-400">#{ord.id.slice(-6)}</span>
                      {user.role === "BRAND" && agencyBrands.length > 0 ? (
                        <select
                          value={ord.clientBrand?.id || ""}
                          onChange={(e) =>
                            handleOrderAction(ord.id, "ASSIGN_CLIENT_BRAND", {
                              clientBrandId: e.target.value,
                            })
                          }
                          className="rounded-full border border-violet-300 bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold text-[#A3E635] focus:outline-none"
                          title={lang === "ar" ? "تخصيص الطلب لعلامة تجارية" : "Attribuer à une marque"}
                        >
                          <option value="" className="bg-white text-slate-800">
                            {lang === "ar" ? "🏢 تخصيص لعلامة..." : "🏢 Assigner marque..."}
                          </option>
                          {agencyBrands.map((b) => (
                            <option key={b.id} value={b.id} className="bg-white text-slate-900">
                              🏢 {b.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        ord.clientBrand && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold text-[#A3E635]">
                            🏢 {ord.clientBrand.name}
                          </span>
                        )
                      )}
                      {ord.usageRights && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9] border border-violet-200">
                          <ShieldCheck className="h-3 w-3" />
                          {getUsageRightsOption(ord.usageRights)[lang]}
                        </span>
                      )}
                      {typeof ord.maxRevisions === "number" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                          <RefreshCw className="h-3 w-3 text-[#6D28D9]" />
                          {lang === "ar"
                            ? `التعديلات: ${ord.revisionsUsed ?? 0}/${ord.maxRevisions}`
                            : `Révisions : ${ord.revisionsUsed ?? 0}/${ord.maxRevisions}`}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 text-lg font-extrabold text-slate-900">{ord.title}</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{ord.brief}</p>

                    {(() => {
                      let imgs: string[] = [];
                      try {
                        const parsed = JSON.parse(ord.briefAttachmentsJson || "[]");
                        if (Array.isArray(parsed)) imgs = parsed.filter((x) => typeof x === "string");
                      } catch {
                        imgs = [];
                      }
                      if (imgs.length === 0) return null;
                      return (
                        <div className="mt-3">
                          <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                            {lang === "ar" ? "صور المنتج المرفقة:" : "Photos du produit jointes :"}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {imgs.map((imgUrl, idx) => (
                              <a
                                key={idx}
                                href={imgUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="group relative h-16 w-16 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:border-emerald-400"
                              >
                                <img
                                  src={imgUrl}
                                  alt={`Product ${idx + 1}`}
                                  className="h-full w-full object-cover transition group-hover:scale-105"
                                />
                              </a>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                      <span>
                        {lang === "ar" ? "البراند:" : "Marque:"}{" "}
                        <strong className="text-slate-800">{ord.brand.companyName || ord.brand.name}</strong>
                      </span>
                      <span>
                        {lang === "ar" ? "المؤثر:" : "Créateur:"}{" "}
                        <strong className="text-slate-800">{ord.creator.name}</strong>
                      </span>
                    </div>

                    {ord.status === "DISPUTED" && ord.disputeReason && (
                      <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                        <div className="font-extrabold">
                          {lang === "ar" ? "سبب النزاع المفتوح:" : "Motif du litige :"}
                        </div>
                        <p className="mt-0.5">{ord.disputeReason}</p>
                      </div>
                    )}

                    {ord.status !== "DISPUTED" && ord.disputeResolutionNote && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
                        <strong className="text-slate-900">
                          {lang === "ar" ? "ملاحظة التحكيم (الإدارة):" : "Décision d'arbitrage :"}
                        </strong>{" "}
                        {ord.disputeResolutionNote}
                      </div>
                    )}

                    {/* Revision History Timeline */}
                    {(() => {
                      let revHistory: Array<{
                        round: number;
                        note: string;
                        requestedAt: string;
                        resolvedAt?: string;
                      }> = [];
                      try {
                        const parsed = JSON.parse(ord.revisionHistoryJson || "[]");
                        if (Array.isArray(parsed)) revHistory = parsed;
                      } catch {
                        revHistory = [];
                      }
                      if (revHistory.length === 0) return null;
                      return (
                        <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/60 p-3 text-xs">
                          <div className="mb-1.5 flex items-center gap-1.5 font-extrabold text-[#6D28D9]">
                            <RefreshCw className="h-3.5 w-3.5" />
                            {lang === "ar"
                              ? `سجل التعديلات (${revHistory.length}/${ord.maxRevisions ?? 2})`
                              : `Historique des révisions (${revHistory.length}/${ord.maxRevisions ?? 2})`}
                          </div>
                          <div className="space-y-1.5">
                            {revHistory.map((rev) => (
                              <div
                                key={rev.round}
                                className="rounded-lg bg-white/90 px-3 py-2 text-slate-700 border border-violet-100"
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-extrabold text-slate-900">
                                    {lang === "ar" ? `التعديل #${rev.round}` : `Révision #${rev.round}`}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      rev.resolvedAt
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-amber-100 text-amber-800"
                                    }`}
                                  >
                                    {rev.resolvedAt
                                      ? lang === "ar"
                                        ? "تم إعادة التسليم ✓"
                                        : "Re-livré ✓"
                                      : lang === "ar"
                                      ? "قيد التعديل..."
                                      : "En cours de retouche..."}
                                  </span>
                                </div>
                                <p className="mt-1 whitespace-pre-wrap text-slate-600">{rev.note}</p>
                                {!rev.resolvedAt && user.role === "CREATOR" && ord.status === "IN_PROGRESS" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDelUrl("");
                                      setDelNotes("");
                                      setDeliverOrder(ord);
                                    }}
                                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-violet-800"
                                  >
                                    <Upload className="h-3.5 w-3.5" />
                                    {lang === "ar"
                                      ? `رفع وإرسال الفيديو المعدّل (التعديل #${rev.round})`
                                      : `Téléverser la vidéo révisée (#${rev.round})`}
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {ord.status === "DELIVERED" && (() => {
                      const rem = getAutoApproveCountdown(ord);
                      return (
                        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
                          <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>
                            {lang === "ar"
                              ? `المصادقة التلقائية وإطلاق الأرباح خلال: ${rem.hours} ساعة و ${rem.minutes} دقيقة (في حال عدم المصادقة أو فتح نزاع).`
                              : `Validation automatique dans ${rem.hours}h ${rem.minutes}m si aucune action ou litige n'est ouvert.`}
                          </span>
                        </div>
                      );
                    })()}

                    {ord.deliverableUrl && (() => {
                      const isVideo = /\.(mp4|webm|mov)$/i.test(ord.deliverableUrl);
                      const isLockedPreview =
                        isVideo && user.role === "BRAND" && ord.status !== "COMPLETED";

                      return (
                        <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-indigo-900">
                              {isLockedPreview ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <Lock className="h-3.5 w-3.5 text-indigo-700" />
                                  {lang === "ar"
                                    ? "معاينة محمية قبل المصادقة (التحميل مقفل):"
                                    : "Aperçu protégé avant validation (téléchargement verrouillé) :"}
                                </span>
                              ) : (
                                lang === "ar" ? "العمل المسلّم:" : "Contenu livré :"
                              )}
                            </div>
                            {!isLockedPreview && isVideo && (
                              <a
                                href={ord.deliverableUrl}
                                download
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                              >
                                <Download className="h-3.5 w-3.5" />
                                {lang === "ar" ? "تحميل الفيديو الأصلي" : "Télécharger la vidéo"}
                              </a>
                            )}
                          </div>

                          {!isLockedPreview && (
                            <a
                              href={ord.deliverableUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex items-center gap-1 break-all font-bold text-indigo-700 underline"
                            >
                              {ord.deliverableUrl}
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </a>
                          )}

                          {ord.deliverableNotes && (
                            <p className="mt-1.5 text-indigo-800">{ord.deliverableNotes}</p>
                          )}

                          {isVideo && (
                            <div
                              className="relative mt-2.5 overflow-hidden rounded-xl border border-indigo-200 bg-black"
                              onContextMenu={isLockedPreview ? (e) => e.preventDefault() : undefined}
                            >
                              <video
                                src={ord.deliverableUrl}
                                controls
                                controlsList={isLockedPreview ? "nodownload noplaybackrate" : undefined}
                                disablePictureInPicture={isLockedPreview}
                                className="max-h-64 w-full"
                              />
                              {isLockedPreview && (
                                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none">
                                  <div className="-rotate-12 rounded-xl border border-white/30 bg-slate-900/45 px-5 py-2 text-center backdrop-blur-[1px]">
                                    <div className="text-sm font-extrabold tracking-widest text-white/85">
                                      WESSALL.ONLINE PREVIEW
                                    </div>
                                    <div className="text-[10px] font-bold text-emerald-300/90">
                                      {lang === "ar"
                                        ? "معاينة فقط — يُفتح التحميل بعد المصادقة"
                                        : "Aperçu uniquement — Téléchargement après validation"}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {isLockedPreview && (
                            <p className="mt-2 text-[11px] font-semibold text-indigo-800">
                              {lang === "ar"
                                ? "لإزالة العلامة المائية وتحميل الفيديو الأصلي بجودة كاملة، اضغط على (المصادقة وإطلاق الدفع)."
                                : "Validez la livraison pour retirer le filigrane et télécharger la vidéo originale."}
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Amount & Actions */}
                  <div className="flex shrink-0 flex-col items-start gap-2.5 md:items-end">
                    <div className="rounded-xl bg-slate-50 px-4 py-2.5 text-end">
                      <div className="text-lg font-extrabold text-slate-900">
                        {formatMAD(ord.amount, lang)}
                      </div>
                      {user.role === "CREATOR" && (
                        <div className="text-[11px] font-semibold text-emerald-700">
                          {lang === "ar" ? "صافي الربح (90%):" : "Gain net (90%) :"}{" "}
                          {formatMAD(ord.creatorPayout, lang)}
                        </div>
                      )}
                    </div>

                    {/* Order Chat Button */}
                    <button
                      onClick={() => setChatOrder(ord)}
                      className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>{t.dashboard.orderChat}</span>
                      {(ord.messagesCount ?? 0) > 0 && (
                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-600">
                          {ord.messagesCount}
                        </span>
                      )}
                      {(ord.unreadMessagesCount ?? 0) > 0 && (
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
                          {ord.unreadMessagesCount}
                        </span>
                      )}
                    </button>

                    {/* Creator Actions */}
                    {user.role === "CREATOR" && ord.status === "PENDING" && (
                      <button
                        onClick={() => handleOrderAction(ord.id, "ACCEPT")}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        {t.dashboard.acceptOrder}
                      </button>
                    )}

                    {user.role === "CREATOR" && ["PENDING", "IN_PROGRESS"].includes(ord.status) && (
                      <button
                        onClick={() => {
                          setDelUrl("");
                          setDelNotes("");
                          setDeliverOrder(ord);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white ${
                          (ord.revisionsUsed ?? 0) > 0
                            ? "bg-[#6D28D9] hover:bg-violet-800"
                            : "bg-indigo-600 hover:bg-indigo-700"
                        }`}
                      >
                        {(ord.revisionsUsed ?? 0) > 0 ? (
                          <>
                            <Upload className="h-3.5 w-3.5" />
                            {lang === "ar"
                              ? `رفع الفيديو المعدّل (#${ord.revisionsUsed})`
                              : `Livrer la révision (#${ord.revisionsUsed})`}
                          </>
                        ) : (
                          t.dashboard.deliverOrder
                        )}
                      </button>
                    )}

                    {/* Brand Actions */}
                    {user.role === "BRAND" && ord.status === "DELIVERED" && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleOrderAction(ord.id, "APPROVE")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {t.dashboard.approveRelease}
                        </button>
                        {(ord.revisionsUsed ?? 0) < (ord.maxRevisions ?? 2) && (
                          <button
                            onClick={() => {
                              setRevisionOrder(ord);
                              setRevisionNoteInput("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-bold text-[#6D28D9] hover:bg-violet-100"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {lang === "ar"
                              ? `طلب تعديل (${(ord.maxRevisions ?? 2) - (ord.revisionsUsed ?? 0)})`
                              : `Révision (${(ord.maxRevisions ?? 2) - (ord.revisionsUsed ?? 0)})`}
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setDisputeOrder(ord);
                            setDisputeReasonInput("");
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {t.dashboard.openDispute}
                        </button>
                      </div>
                    )}

                    {user.role === "BRAND" && ord.status === "IN_PROGRESS" && (
                      <button
                        onClick={() => {
                          setDisputeOrder(ord);
                          setDisputeReasonInput("");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {t.dashboard.openDispute}
                      </button>
                    )}

                    {user.role === "BRAND" && ord.status === "PENDING" && (
                      <button
                        onClick={() => handleOrderAction(ord.id, "CANCEL")}
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                      >
                        {lang === "ar" ? "إلغاء واسترجاع المبلغ" : "Annuler & Rembourser"}
                      </button>
                    )}

                    {ord.status === "COMPLETED" && user.role === "BRAND" && ord.creator.creatorProfile?.id && (
                      <Link
                        href={`/creators/${ord.creator.creatorProfile.id}${
                          ord.packageId ? `?reorder=${ord.packageId}` : "?reorder=1"
                        }`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-violet-800"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-[#A3E635]" />
                        {lang === "ar" ? "إعادة الطلب من نفس المؤثر" : "Recommander ce créateur"}
                      </Link>
                    )}

                    {ord.status === "COMPLETED" && (
                      <button
                        onClick={() => setInvoiceOrder(ord)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        {lang === "ar" ? "وصل / فاتورة" : "Facture / Reçu"}
                      </button>
                    )}

                    {user.role === "BRAND" && ord.status === "COMPLETED" && !ord.review && (
                      <button
                        onClick={() => setReviewOrder(ord)}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                      >
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {t.dashboard.leaveReview}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ));
          })()}
        </div>
      )}

      {/* TAB 2: WALLET HISTORY */}
      {tab === "wallet" && <WalletTransactionsView transactions={transactions} />}

      {/* TAB 3: BRAND CAMPAIGNS OR CREATOR PACKAGES */}
      {tab === "extra" && user.role === "BRAND" && (
        <div className="mt-6 space-y-4">
          {myCampaigns.map((camp) => (
            <div key={camp.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-slate-900">{camp.title}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      camp.status === "OPEN"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {t.status[camp.status as keyof typeof t.status] || camp.status}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-emerald-700">{formatMAD(camp.budget, lang)}</span>
                  <button
                    onClick={() => handleToggleCampaignStatus(camp.id, camp.status)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    {camp.status === "OPEN"
                      ? lang === "ar"
                        ? "إغلاق الحملة"
                        : "Clôturer"
                      : lang === "ar"
                      ? "إعادة فتح"
                      : "Réouvrir"}
                  </button>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {camp.applications.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {lang === "ar" ? "لا توجد عروض متقدمة بعد." : "Aucune candidature pour l'instant."}
                  </p>
                ) : (
                  camp.applications.map((app) => (
                    <div
                      key={app.id}
                      className="flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {app.creator.name} ({app.creator.city}) —{" "}
                          <span className="text-emerald-700">{formatMAD(app.proposedPrice, lang)}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{app.pitch}</p>
                      </div>
                      {app.status === "PENDING" ? (
                        <button
                          onClick={() => handleAcceptApplicant(camp.id, app.id)}
                          className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          {t.dashboard.acceptApplicant}
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-slate-500">{app.status}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "extra" && user.role === "CREATOR" && (
        <div className="mt-6">
          <div className="mb-4 flex justify-end">
            <button
              onClick={() => setShowAddPkg(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              {t.dashboard.addPackage}
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {user.creatorProfile?.packages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    {pkg.platform}
                  </span>
                  <h3 className="mt-2 font-bold text-slate-900">
                    {lang === "ar" ? pkg.titleAr : pkg.titleFr}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {lang === "ar" ? pkg.descriptionAr : pkg.descriptionFr}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-lg font-extrabold text-emerald-700">
                    {formatMAD(pkg.price, lang)}
                  </span>
                  <button
                    onClick={() => handleDeletePackage(pkg.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DEPOSIT MODAL (Bank Transfer) */}
      {showDeposit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">{t.dashboard.topUpWallet}</h3>
              <button onClick={() => setShowDeposit(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs">
              <div className="mb-2 flex items-center gap-1.5 font-extrabold text-emerald-900">
                <Landmark className="h-4 w-4" />
                {t.dashboard.bankInfoTitle}
              </div>
              <div className="space-y-1 text-emerald-800">
                <div><strong>Banque:</strong> {platformBank.bankName}</div>
                <div><strong>Titulaire:</strong> {platformBank.holder}</div>
                <div className="font-mono font-bold"><strong>RIB:</strong> {platformBank.rib}</div>
              </div>
            </div>

            <form onSubmit={handleDeposit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.amountMad}</label>
                <input
                  required
                  type="number"
                  min={100}
                  value={depAmount}
                  onChange={(e) => setDepAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.transferRef}</label>
                <input
                  required
                  value={depRef}
                  onChange={(e) => setDepRef(e.target.value)}
                  placeholder="Ex: VIR-CIH-2026-9912"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.dashboard.uploadReceipt}
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40">
                  <Upload className="h-5 w-5 text-emerald-600" />
                  <span className="mt-1 text-xs font-bold text-slate-700">
                    {depUploading ? t.dashboard.uploading : t.dashboard.uploadReceipt}
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    {t.dashboard.uploadReceiptHint}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    disabled={depUploading}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setDepUploading(true);
                      const url = await uploadFile(file, "receipts");
                      if (url) setDepReceiptUrl(url);
                      setDepUploading(false);
                    }}
                  />
                </label>
                {depReceiptUrl && (
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                    <a
                      href={depReceiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-bold text-emerald-800 underline"
                    >
                      <FileText className="h-4 w-4" />
                      {t.dashboard.viewReceipt}
                    </a>
                    <button
                      type="button"
                      onClick={() => setDepReceiptUrl("")}
                      className="text-rose-600 hover:underline"
                    >
                      {lang === "ar" ? "إزالة" : "Retirer"}
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.receiptNote}</label>
                <textarea
                  rows={2}
                  value={depNote}
                  onChange={(e) => setDepNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={depUploading}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {t.dashboard.submitDeposit}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* WITHDRAW MODAL (RIB / Cash COD) */}
      {showWithdraw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">{t.dashboard.withdrawFunds}</h3>
              <button onClick={() => setShowWithdraw(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleWithdraw} className="mt-4 space-y-3">
              <div className="rounded-xl bg-slate-50 p-3 text-xs font-bold text-slate-700">
                {t.dashboard.availableBalance}: {formatMAD(user.walletBalance, lang)}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.amountMad}</label>
                <input
                  required
                  type="number"
                  min={50}
                  max={user.walletBalance}
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.withdrawMethod}</label>
                <select
                  value={wdMethod}
                  onChange={(e) => setWdMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                >
                  <option value="BANK_TRANSFER">{t.dashboard.bankTransfer}</option>
                  <option value="CASH_COD">{t.dashboard.cashCod}</option>
                </select>
              </div>
              {wdMethod === "BANK_TRANSFER" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.bankName}</label>
                    <input
                      required
                      value={wdBank}
                      onChange={(e) => setWdBank(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.ribLabel}</label>
                    <input
                      required
                      value={wdRib}
                      onChange={(e) => setWdRib(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.receiptNote}</label>
                <input
                  value={wdNote}
                  onChange={(e) => setWdNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {t.dashboard.submitWithdraw}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DELIVER MODAL */}
      {deliverOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                {(deliverOrder.revisionsUsed ?? 0) > 0
                  ? lang === "ar"
                    ? `إرسال الفيديو المعدّل (التعديل #${deliverOrder.revisionsUsed})`
                    : `Livrer la vidéo révisée (#${deliverOrder.revisionsUsed})`
                  : t.dashboard.deliverOrder}
              </h3>
              <button onClick={() => setDeliverOrder(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleDeliverSubmit} className="mt-4 space-y-4">
              {(() => {
                if (!deliverOrder.revisionsUsed) return null;
                let latestNote = "";
                try {
                  const arr = JSON.parse(deliverOrder.revisionHistoryJson || "[]");
                  if (Array.isArray(arr) && arr.length > 0) {
                    latestNote = arr[arr.length - 1]?.note || "";
                  }
                } catch {
                  latestNote = "";
                }
                if (!latestNote) return null;
                return (
                  <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs text-violet-950">
                    <div className="font-extrabold text-[#6D28D9]">
                      {lang === "ar"
                        ? `🔄 ملاحظات التعديل المطلوبة من البراند (#${deliverOrder.revisionsUsed}):`
                        : `🔄 Retouches demandées par la marque (#${deliverOrder.revisionsUsed}) :`}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-slate-700">{latestNote}</p>
                  </div>
                );
              })()}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] font-semibold text-emerald-900">
                {lang === "ar"
                  ? "🔒 حماية المؤثر: عند رفع الفيديو مباشرة عبر وصال، يظهر للبراند كمعاينة محمية بعلامة مائية بدون تحميل حتى يصادق على الطلب، وإذا لم يرد خلال 72 ساعة تصلك أرباحك تلقائياً!"
                  : "🔒 Protection créateur : les vidéos téléversées ici sont protégées par un filigrane sans téléchargement jusqu'à validation, avec libération automatique après 72h !"}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {t.dashboard.uploadDeliverable}
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-4 text-center transition hover:border-indigo-400 hover:bg-indigo-50">
                  <Upload className="h-5 w-5 text-indigo-600" />
                  <span className="mt-1 text-xs font-bold text-indigo-900">
                    {delUploading
                      ? `${t.dashboard.uploading} (${delProgress}%)`
                      : t.dashboard.uploadDeliverable}
                  </span>
                  {delUploading ? (
                    <div className="mt-2 h-2 w-full max-w-xs overflow-hidden rounded-full bg-indigo-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-200"
                        style={{ width: `${delProgress}%` }}
                      />
                    </div>
                  ) : (
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      {t.dashboard.uploadDeliverableHint}
                    </span>
                  )}
                  <input
                    type="file"
                    accept="video/*,image/jpeg,image/png,image/webp,application/pdf"
                    disabled={delUploading}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setDelUploading(true);
                      setDelProgress(0);
                      const url = await uploadFile(file, "deliverables", setDelProgress);
                      if (url) setDelUrl(url);
                      setDelUploading(false);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.deliverableUrl}</label>
                <input
                  required
                  type="text"
                  value={delUrl}
                  onChange={(e) => setDelUrl(e.target.value)}
                  placeholder="https://drive.google.com/... or /uploads/deliverables/..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.dashboard.deliverableNotes}</label>
                <textarea
                  rows={3}
                  value={delNotes}
                  onChange={(e) => setDelNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={delUploading}
                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {t.dashboard.deliverOrder}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">{t.dashboard.leaveReview}</h3>
              <button onClick={() => setReviewOrder(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= revRating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder={lang === "ar" ? "كيف كانت تجربتك مع المؤثر؟" : "Comment s'est passée la collaboration ?"}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {lang === "ar" ? "إرسال التقييم" : "Publier l'avis"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD PACKAGE MODAL */}
      {showAddPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">{t.dashboard.addPackage}</h3>
              <button onClick={() => setShowAddPkg(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddPackage} className="mt-4 space-y-3">
              <input
                required
                value={pkgTitleAr}
                onChange={(e) => setPkgTitleAr(e.target.value)}
                placeholder="عنوان الباقة بالعربية (مثلاً: فيديو UGC إعلاني)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              <input
                value={pkgTitleFr}
                onChange={(e) => setPkgTitleFr(e.target.value)}
                placeholder="Titre en français (ex: Vidéo UGC Publicitaire)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              <textarea
                rows={2}
                value={pkgDescAr}
                onChange={(e) => setPkgDescAr(e.target.value)}
                placeholder={lang === "ar" ? "وصف الخدمة..." : "Description du pack..."}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={pkgPlatform}
                  onChange={(e) => setPkgPlatform(e.target.value)}
                  className="rounded-xl border border-slate-200 px-2 py-2.5 text-xs"
                >
                  {CONTENT_TYPES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c[lang]}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  min={50}
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(e.target.value)}
                  placeholder="Price DH"
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <input
                  required
                  type="number"
                  min={1}
                  value={pkgDays}
                  onChange={(e) => setPkgDays(e.target.value)}
                  placeholder="Days"
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {t.dashboard.addPackage}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ORDER CHAT MODAL */}
      {chatOrder && (
        <OrderChatModal
          order={chatOrder}
          currentUserId={user.id}
          onClose={() => setChatOrder(null)}
          onMessagesChange={loadAll}
        />
      )}

      {/* PRINTABLE ORDER INVOICE MODAL */}
      {invoiceOrder && (
        <OrderInvoiceModal
          order={invoiceOrder}
          userRole={user.role}
          onClose={() => setInvoiceOrder(null)}
        />
      )}

      {/* OPEN DISPUTE MODAL */}
      {disputeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-base font-extrabold text-slate-900">
                  {t.dashboard.openDispute} — #{disputeOrder.id.slice(-6)}
                </h3>
              </div>
              <button onClick={() => setDisputeOrder(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (disputeReasonInput.trim().length < 5) return;
                await handleOrderAction(disputeOrder.id, "DISPUTE", {
                  disputeReason: disputeReasonInput.trim(),
                });
                setDisputeOrder(null);
                setDisputeReasonInput("");
              }}
              className="mt-4 space-y-4"
            >
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {lang === "ar"
                  ? "سيتم تجميد المبلغ في الضمان وإيقاف عدّاد الـ 72 ساعة التلقائي فوراً، وستراجع إدارة وصال الـ Brief والفيديو والمحادثة للفصل بالعدل."
                  : "Les fonds resteront bloqués en Escrow et le délai de 72h sera suspendu pendant l'arbitrage par Wessal."}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "اشرح سبب النزاع بالتفصيل *" : "Expliquez le motif du litige en détail *"}
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={4}
                  value={disputeReasonInput}
                  onChange={(e) => setDisputeReasonInput(e.target.value)}
                  placeholder={
                    lang === "ar"
                      ? "مثال: الفيديو المسلم لم يلتزم بالسيناريو المتفق عليه في الـ Brief أو يوجد خلل في الصوت..."
                      : "Ex: La vidéo livrée ne respecte pas le brief convenu..."
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-rose-600 py-3 text-sm font-bold text-white hover:bg-rose-700"
              >
                {lang === "ar" ? "تأكيد فتح النزاع وإرساله للإدارة" : "Confirmer l'ouverture du litige"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* REVISION REQUEST MODAL */}
      {revisionOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-[#6D28D9]" />
                <h3 className="text-lg font-extrabold text-slate-900">
                  {lang === "ar"
                    ? `طلب تعديل (#${(revisionOrder.revisionsUsed ?? 0) + 1} من ${revisionOrder.maxRevisions ?? 2})`
                    : `Demande de révision (#${(revisionOrder.revisionsUsed ?? 0) + 1}/${revisionOrder.maxRevisions ?? 2})`}
                </h3>
              </div>
              <button onClick={() => setRevisionOrder(null)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (revisionNoteInput.trim().length < 5) return;
                await handleOrderAction(revisionOrder.id, "REQUEST_REVISION", {
                  revisionNote: revisionNoteInput.trim(),
                });
                setRevisionOrder(null);
                setRevisionNoteInput("");
              }}
              className="mt-4 space-y-4"
            >
              <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs text-violet-950">
                {lang === "ar"
                  ? "سيتم إرجاع الطلب إلى (قيد التنفيذ) وإيقاف عدّاد الـ 72 ساعة مؤقتاً حتى يقوم المؤثر بالتعديل وإعادة تسليم الفيديو."
                  : "La commande repassera en cours et le délai de 72h sera mis en pause jusqu'à la nouvelle livraison du créateur."}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar"
                    ? "حدّد التعديلات المطلوبة بدقة (مع ذكر الثواني إن أمكن) *"
                    : "Précisez les retouches souhaitées (avec timecodes si possible) *"}
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={4}
                  value={revisionNoteInput}
                  onChange={(e) => setRevisionNoteInput(e.target.value)}
                  placeholder={
                    lang === "ar"
                      ? "مثال: في الثانية 0:08 يرجى إضافة نص السعر على الشاشة وتعديل جملة الدعوة للطلب في النهاية..."
                      : "Ex: À 0:08, merci d'ajouter le prix à l'écran et ajuster le CTA à la fin..."
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#6D28D9] py-3 text-sm font-bold text-white hover:bg-violet-800"
              >
                {lang === "ar" ? "إرسال طلب التعديل للمؤثر 🔄" : "Envoyer la demande de révision 🔄"}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* CREATOR ONBOARDING WIZARD */}
      {showOnboarding && user.role === "CREATOR" && (
        <CreatorOnboardingWizard
          user={user}
          onClose={() => {
            if (typeof window !== "undefined") {
              window.sessionStorage.setItem("wessal_onboarding_dismissed", "1");
            }
            setShowOnboarding(false);
          }}
          onUpdated={async (msg) => {
            await refreshUser();
            if (msg) notify(msg);
          }}
          onGoToProfile={() => setTab("profile")}
        />
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-500">Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
