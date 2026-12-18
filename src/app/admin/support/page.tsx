"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Headphones,
  ArrowLeft,
  Search,
  Send,
  Phone,
  BadgeCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  Paperclip,
  FileText,
  X,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { formatMAD } from "@/lib/constants";

interface AdminTicketSummary {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  _count: { messages: number };
  messages: Array<{ content: string; isAdmin: boolean; createdAt: string }>;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    companyName: string | null;
    phone: string | null;
    city: string | null;
    isVerified: boolean;
  };
}

interface AdminTicketDetail extends Omit<AdminTicketSummary, "messages" | "user"> {
  user: AdminTicketSummary["user"] & { walletBalance?: number };
  messages: Array<{
    id: string;
    content: string;
    attachmentPath?: string | null;
    attachmentName?: string | null;
    isAdmin: boolean;
    createdAt: string;
    sender: { id: string; name: string; role: string; companyName: string | null };
  }>;
}

const CATEGORY_LABELS: Record<string, { ar: string; fr: string }> = {
  PAYMENT: { ar: "الدفع والمحفظة", fr: "Paiement & Wallet" },
  ORDER: { ar: "الطلبات والضمان", fr: "Commandes & Escrow" },
  VERIFICATION: { ar: "توثيق الحساب", fr: "Vérification KYC" },
  TECHNICAL: { ar: "تقني", fr: "Technique" },
  GENERAL: { ar: "عام", fr: "Général" },
};

export default function AdminSupportPage() {
  const { lang } = useLang();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [tickets, setTickets] = useState<AdminTicketSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  // Reply
  const [reply, setReply] = useState("");
  const [replyAttachment, setReplyAttachment] = useState<{ fileKey: string; originalName: string } | null>(null);
  const [uploadingReply, setUploadingReply] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const uploadAttachment = async (
    file: File
  ): Promise<{ fileKey: string; originalName: string } | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/support/upload", { method: "POST", body: fd });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(d.error || (lang === "ar" ? "فشل رفع الملف" : "Échec du téléversement"));
      return null;
    }
    return { fileKey: d.fileKey, originalName: d.originalName };
  };

  const notify = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 3000);
  };

  const loadTickets = useCallback(async () => {
    try {
      const res = await fetch("/api/support", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setTickets(d.tickets || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/support/${id}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setDetail(d.ticket || null);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) {
      router.push("/auth?mode=login");
    } else if (user?.role === "ADMIN") {
      loadTickets();
    }
  }, [authLoading, user, router, loadTickets]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    loadDetail(selectedId);
    const interval = setInterval(() => loadDetail(selectedId), 6000);
    return () => clearInterval(interval);
  }, [selectedId, loadDetail]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [detail?.messages.length]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || (!reply.trim() && !replyAttachment) || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/support/${selectedId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: reply,
          attachmentPath: replyAttachment?.fileKey,
          attachmentName: replyAttachment?.originalName,
        }),
      });
      if (res.ok) {
        setReply("");
        setReplyAttachment(null);
        await Promise.all([loadDetail(selectedId), loadTickets()]);
        notify(lang === "ar" ? "تم إرسال الرد وإشعار المستخدم!" : "Réponse envoyée !");
      }
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedId) return;
    const res = await fetch(`/api/support/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      await Promise.all([loadDetail(selectedId), loadTickets()]);
      notify(lang === "ar" ? "تم تحديث حالة التذكرة!" : "Statut du ticket mis à jour !");
    }
  };

  if (authLoading || !user || user.role !== "ADMIN") {
    return <div className="py-16 text-center text-slate-500">Loading Support Desk...</div>;
  }

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const resolvedCount = tickets.filter((t) => ["RESOLVED", "CLOSED"].includes(t.status)).length;

  const filtered = tickets.filter((tk) => {
    if (statusFilter !== "ALL" && tk.status !== statusFilter) return false;
    if (roleFilter !== "ALL" && tk.user.role !== roleFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const hay = `${tk.subject} ${tk.user.name} ${tk.user.companyName || ""} ${tk.user.email} ${tk.id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const statusPill = (status: string) => {
    switch (status) {
      case "OPEN":
        return {
          cls: "bg-amber-50 text-amber-800 border-amber-200",
          label: lang === "ar" ? "مفتوحة" : "Ouvert",
        };
      case "IN_PROGRESS":
        return {
          cls: "bg-sky-50 text-sky-800 border-sky-200",
          label: lang === "ar" ? "قيد المعالجة" : "En cours",
        };
      case "RESOLVED":
        return {
          cls: "bg-emerald-50 text-emerald-800 border-emerald-200",
          label: lang === "ar" ? "تم الحل" : "Résolu",
        };
      default:
        return {
          cls: "bg-slate-100 text-slate-600 border-slate-200",
          label: lang === "ar" ? "مغلقة" : "Fermé",
        };
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {lang === "ar" ? "العودة إلى لوحة الأدمن" : "Retour à l'administration"}
          </Link>
          <div className="mt-1 flex items-center gap-2.5">
            <Headphones className="h-7 w-7 text-emerald-600" />
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {lang === "ar" ? "مركز الدعم الفني — الإدارة" : "Support Desk — Admin"}
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "ar"
              ? "إدارة تذاكر المؤثرين والبراندات والرد عليها ومتابعة حلها"
              : "Gérez et répondez aux tickets des créateurs et des marques"}
          </p>
        </div>
      </div>

      {toast && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          {toast}
        </div>
      )}

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-amber-800">
            <span>{lang === "ar" ? "تذاكر مفتوحة" : "Ouverts"}</span>
            <AlertCircle className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-900">{openCount}</div>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-sky-800">
            <span>{lang === "ar" ? "قيد المعالجة" : "En cours"}</span>
            <Clock className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-sky-900">{inProgressCount}</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
            <span>{lang === "ar" ? "تم حلها / مغلقة" : "Résolus / Fermés"}</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-900">{resolvedCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>{lang === "ar" ? "إجمالي التذاكر" : "Total tickets"}</span>
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">{tickets.length}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "ar"
                ? "ابحث بالموضوع، الاسم، أو البريد..."
                : "Rechercher par sujet, nom ou email..."
            }
            className="w-full rounded-xl border border-slate-200 py-2 pe-3 ps-9 text-xs outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
        >
          <option value="ALL">{lang === "ar" ? "كل الحالات" : "Tous les statuts"}</option>
          <option value="OPEN">{lang === "ar" ? "مفتوحة" : "Ouvert"}</option>
          <option value="IN_PROGRESS">{lang === "ar" ? "قيد المعالجة" : "En cours"}</option>
          <option value="RESOLVED">{lang === "ar" ? "تم الحل" : "Résolu"}</option>
          <option value="CLOSED">{lang === "ar" ? "مغلقة" : "Fermé"}</option>
        </select>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
        >
          <option value="ALL">{lang === "ar" ? "الكل (مؤثرون + براندات)" : "Tous (Créateurs + Marques)"}</option>
          <option value="CREATOR">{lang === "ar" ? "المؤثرون فقط" : "Créateurs uniquement"}</option>
          <option value="BRAND">{lang === "ar" ? "البراندات فقط" : "Marques uniquement"}</option>
        </select>
      </div>

      {/* Main Split Helpdesk */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Queue */}
        <div className="max-h-[640px] space-y-2.5 overflow-y-auto lg:col-span-5">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
              Loading...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
              {lang === "ar"
                ? "لا توجد تذاكر مطابقة للفلتر."
                : "Aucun ticket correspondant aux filtres."}
            </div>
          ) : (
            filtered.map((tk) => {
              const st = statusPill(tk.status);
              const active = selectedId === tk.id;
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setSelectedId(tk.id)}
                  className={`w-full rounded-2xl border p-4 text-start transition ${
                    active
                      ? "border-emerald-500 bg-emerald-50/40 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          tk.user.role === "CREATOR"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {tk.user.role === "CREATOR"
                          ? lang === "ar"
                            ? "مؤثر"
                            : "Créateur"
                          : lang === "ar"
                          ? "براند"
                          : "Marque"}
                      </span>
                      {tk.priority === "HIGH" && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                          {lang === "ar" ? "مستعجل" : "Urgent"}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400">#{tk.id.slice(-5)}</span>
                  </div>

                  <div className="mt-2 truncate text-sm font-extrabold text-slate-900">
                    {tk.subject}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <span>{tk.user.companyName || tk.user.name}</span>
                    {tk.user.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />}
                    <span className="text-slate-400">•</span>
                    <span className="text-[11px] text-emerald-700">
                      {CATEGORY_LABELS[tk.category]?.[lang] || tk.category}
                    </span>
                  </div>

                  {tk.messages[0] && (
                    <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">
                      {tk.messages[0].content}
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Thread & User Context */}
        <div className="lg:col-span-7">
          {!detail ? (
            <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <Headphones className="h-12 w-12 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-600">
                {lang === "ar"
                  ? "اختر تذكرة من القائمة لعرض تفاصيل المستخدم والرد عليه"
                  : "Sélectionnez un ticket pour voir les détails et répondre"}
              </p>
            </div>
          ) : (
            <div className="flex h-[640px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* Ticket Top Bar */}
              <div className="border-b border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-extrabold text-slate-900">
                      {detail.subject}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <strong className="text-slate-900">
                        {detail.user.companyName || detail.user.name}
                      </strong>
                      <span>({detail.user.email})</span>
                      {detail.user.city && <span>• {detail.user.city}</span>}
                      {detail.user.walletBalance !== undefined && (
                        <span className="font-bold text-emerald-700">
                          • {formatMAD(detail.user.walletBalance, lang)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {detail.user.phone && (
                      <a
                        href={`https://wa.me/${detail.user.phone.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                    <select
                      value={detail.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                    >
                      <option value="OPEN">{lang === "ar" ? "مفتوحة" : "Ouvert"}</option>
                      <option value="IN_PROGRESS">{lang === "ar" ? "قيد المعالجة" : "En cours"}</option>
                      <option value="RESOLVED">{lang === "ar" ? "تم الحل" : "Résolu"}</option>
                      <option value="CLOSED">{lang === "ar" ? "مغلقة" : "Fermé"}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Conversation */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/40 p-5">
                {detail.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.isAdmin ? "items-end" : "items-start"}`}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400">
                      <span className="font-bold text-slate-600">
                        {m.isAdmin
                          ? lang === "ar"
                            ? "أنت (دعم وصال)"
                            : "Vous (Support)"
                          : m.sender.companyName || m.sender.name}
                      </span>
                      <span>•</span>
                      <span>
                        {new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : "fr-MA", {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "short",
                        }).format(new Date(m.createdAt))}
                      </span>
                    </div>
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                        m.isAdmin
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-200 bg-white text-slate-800"
                      }`}
                    >
                      {m.content && <div>{m.content}</div>}
                      {m.attachmentPath && (
                        <div className="mt-2">
                          {/\.(jpg|png|webp)$/i.test(m.attachmentPath) ? (
                            <a
                              href={`/api/support/file/${m.attachmentPath}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={`/api/support/file/${m.attachmentPath}`}
                                alt={m.attachmentName || "attachment"}
                                className="max-h-52 rounded-xl border border-black/10 object-cover"
                              />
                            </a>
                          ) : (
                            <a
                              href={`/api/support/file/${m.attachmentPath}`}
                              target="_blank"
                              rel="noreferrer"
                              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold underline ${
                                m.isAdmin
                                  ? "bg-white/15 text-white"
                                  : "bg-slate-100 text-slate-800"
                              }`}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              {m.attachmentName || (lang === "ar" ? "عرض الملف" : "Voir le fichier")}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Reply Box */}
              <form
                onSubmit={handleReply}
                className="space-y-2 border-t border-slate-200 bg-white p-4"
              >
                {replyAttachment && (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      {replyAttachment.originalName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyAttachment(null)}
                      className="text-rose-600 hover:underline"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex items-end gap-2.5">
                  <label
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    title={lang === "ar" ? "إرفاق صورة أو ملف" : "Joindre une image ou un fichier"}
                  >
                    <Paperclip className="h-4 w-4" />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/quicktime,video/webm"
                      disabled={uploadingReply}
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setUploadingReply(true);
                        const up = await uploadAttachment(f);
                        if (up) setReplyAttachment(up);
                        setUploadingReply(false);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <textarea
                    rows={2}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder={
                      uploadingReply
                        ? lang === "ar"
                          ? "جاري رفع الملف..."
                          : "Téléversement..."
                        : lang === "ar"
                        ? "اكتب رد الإدارة أو أرفق صورة/ملف (سيصل للمستخدم إشعار فوري)..."
                        : "Écrivez la réponse support ou joignez un fichier..."
                    }
                    className="flex-1 resize-none rounded-xl border border-slate-300 px-3.5 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || uploadingReply || (!reply.trim() && !replyAttachment)}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {lang === "ar" ? "إرسال الرد" : "Répondre"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
