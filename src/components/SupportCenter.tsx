"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Headphones,
  Plus,
  Send,
  MessageSquare,
  CheckCircle2,
  Clock,
  Phone,
  X,
  Paperclip,
  FileText,
} from "lucide-react";
import { useLang } from "./LanguageProvider";

interface TicketSummary {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  _count: { messages: number };
  messages: Array<{ content: string; isAdmin: boolean; createdAt: string }>;
}

interface TicketDetail extends TicketSummary {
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

const CATEGORIES = [
  { id: "PAYMENT", ar: "الدفع والمحفظة والسحب", fr: "Paiement, Wallet & Retrait" },
  { id: "ORDER", ar: "الطلبات والضمان (Escrow)", fr: "Commandes & Escrow" },
  { id: "VERIFICATION", ar: "توثيق الحساب (KYC)", fr: "Vérification (KYC)" },
  { id: "TECHNICAL", ar: "مشكلة تقنية", fr: "Problème technique" },
  { id: "GENERAL", ar: "استفسار عام", fr: "Question générale" },
];

export default function SupportCenter({
  supportWhatsapp,
  onNotify,
}: {
  supportWhatsapp?: string;
  onNotify?: (msg: string) => void;
}) {
  const { lang } = useLang();
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // New ticket modal/form
  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [priority, setPriority] = useState("NORMAL");
  const [firstMessage, setFirstMessage] = useState("");
  const [newAttachment, setNewAttachment] = useState<{ fileKey: string; originalName: string } | null>(null);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [creating, setCreating] = useState(false);

  // Reply
  const [reply, setReply] = useState("");
  const [replyAttachment, setReplyAttachment] = useState<{ fileKey: string; originalName: string } | null>(null);
  const [uploadingReply, setUploadingReply] = useState(false);
  const [sending, setSending] = useState(false);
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

  const loadTickets = useCallback(async () => {
    try {
      const res = await fetch("/api/support", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTickets(data.tickets || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/support/${id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setDetail(data.ticket || null);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || (!firstMessage.trim() && !newAttachment)) return;
    setCreating(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          category,
          priority,
          message: firstMessage,
          attachmentPath: newAttachment?.fileKey,
          attachmentName: newAttachment?.originalName,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setShowNew(false);
        setSubject("");
        setFirstMessage("");
        setNewAttachment(null);
        setCategory("GENERAL");
        setPriority("NORMAL");
        await loadTickets();
        setSelectedId(data.ticket.id);
        onNotify?.(
          lang === "ar"
            ? "تم إرسال رسالتك إلى فريق دعم وصال بنجاح!"
            : "Votre ticket a été envoyé au support Wessal !"
        );
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to create ticket");
      }
    } finally {
      setCreating(false);
    }
  };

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
      }
    } finally {
      setSending(false);
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "OPEN":
        return {
          cls: "bg-amber-50 text-amber-700 border-amber-200",
          label: lang === "ar" ? "مفتوحة" : "Ouvert",
        };
      case "IN_PROGRESS":
        return {
          cls: "bg-sky-50 text-sky-700 border-sky-200",
          label: lang === "ar" ? "قيد المعالجة" : "En cours",
        };
      case "RESOLVED":
        return {
          cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
          label: lang === "ar" ? "تم الحل" : "Résolu",
        };
      default:
        return {
          cls: "bg-slate-100 text-slate-600 border-slate-200",
          label: lang === "ar" ? "مغلقة" : "Fermé",
        };
    }
  };

  const catLabel = (cat: string) =>
    CATEGORIES.find((c) => c.id === cat)?.[lang] || cat;

  return (
    <div className="mt-6 space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === "ar" ? "مركز الدعم الفني — وصال" : "Centre de Support — Wessal"}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === "ar"
                ? "راسل فريق الدعم حول أي استفسار بخصوص الطلبات، المحفظة، السحب، أو التوثيق."
                : "Contactez notre équipe pour toute question sur les commandes, paiements ou vérification."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {supportWhatsapp && (
            <a
              href={`https://wa.me/${supportWhatsapp.replace(/[^0-9]/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <Phone className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          )}
          <button
            onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            {lang === "ar" ? "تذكرة دعم جديدة" : "Nouveau ticket"}
          </button>
        </div>
      </div>

      {/* Split Layout: Tickets List + Conversation */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Ticket List */}
        <div className="space-y-2.5 lg:col-span-5">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
              Loading...
            </div>
          ) : tickets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-bold text-slate-600">
                {lang === "ar"
                  ? "لا توجد تذاكر دعم حالياً."
                  : "Aucun ticket de support pour le moment."}
              </p>
              <button
                onClick={() => setShowNew(true)}
                className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                {lang === "ar" ? "راسل الدعم الآن" : "Contacter le support"}
              </button>
            </div>
          ) : (
            tickets.map((tk) => {
              const st = statusBadge(tk.status);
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
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${st.cls}`}>
                      {st.label}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      #{tk.id.slice(-5)} • {tk._count.messages}{" "}
                      {lang === "ar" ? "رسائل" : "msg"}
                    </span>
                  </div>
                  <div className="mt-2 truncate text-sm font-extrabold text-slate-900">
                    {tk.subject}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                    {catLabel(tk.category)}
                  </div>
                  {tk.messages[0] && (
                    <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">
                      {tk.messages[0].isAdmin
                        ? lang === "ar"
                          ? "الدعم: "
                          : "Support : "
                        : ""}
                      {tk.messages[0].content}
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Selected Ticket Thread */}
        <div className="lg:col-span-7">
          {!detail ? (
            <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <Headphones className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-600">
                {lang === "ar"
                  ? "اختر تذكرة من القائمة لعرض المحادثة والرد"
                  : "Sélectionnez un ticket pour afficher la discussion"}
              </p>
            </div>
          ) : (
            <div className="flex h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold text-slate-900">
                    {detail.subject}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {catLabel(detail.category)} • #{detail.id.slice(-5)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    statusBadge(detail.status).cls
                  }`}
                >
                  {statusBadge(detail.status).label}
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/40 p-4">
                {detail.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.isAdmin ? "items-start" : "items-end"}`}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400">
                      <span className="font-bold text-slate-600">
                        {m.isAdmin
                          ? lang === "ar"
                            ? "فريق دعم وصال"
                            : "Support Wessal"
                          : lang === "ar"
                          ? "أنت"
                          : "Vous"}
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
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-950"
                          : "bg-slate-900 text-white"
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
                                className="max-h-48 rounded-xl border border-black/10 object-cover"
                              />
                            </a>
                          ) : (
                            <a
                              href={`/api/support/file/${m.attachmentPath}`}
                              target="_blank"
                              rel="noreferrer"
                              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold underline ${
                                m.isAdmin
                                  ? "bg-white text-emerald-800"
                                  : "bg-white/15 text-white"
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

              <form
                onSubmit={handleReply}
                className="space-y-2 border-t border-slate-200 bg-white p-3.5"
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
                <div className="flex items-end gap-2">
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
                        ? "اكتب ردك هنا أو أرفق صورة/ملف..."
                        : "Écrivez votre réponse ou joignez un fichier..."
                    }
                    className="flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || uploadingReply || (!reply.trim() && !replyAttachment)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {lang === "ar" ? "إرسال" : "Envoyer"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* NEW TICKET MODAL */}
      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Headphones className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900">
                  {lang === "ar" ? "فتح تذكرة دعم فني جديدة" : "Ouvrir un nouveau ticket"}
                </h3>
              </div>
              <button onClick={() => setShowNew(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "الموضوع" : "Sujet"}
                </label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={
                    lang === "ar"
                      ? "مثال: استفسار حول سحب الأرباح أو طلب #..."
                      : "Ex: Question sur mon retrait ou commande #..."
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "القسم" : "Catégorie"}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c[lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === "ar" ? "الأولوية" : "Priorité"}
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
                  >
                    <option value="LOW">{lang === "ar" ? "عادي" : "Basse"}</option>
                    <option value="NORMAL">{lang === "ar" ? "متوسط" : "Normale"}</option>
                    <option value="HIGH">{lang === "ar" ? "مستعجل" : "Urgente"}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar" ? "تفاصيل المشكلة أو الاستفسار" : "Détails de votre demande"}
                </label>
                <textarea
                  required
                  rows={4}
                  value={firstMessage}
                  onChange={(e) => setFirstMessage(e.target.value)}
                  placeholder={
                    lang === "ar"
                      ? "اشرح لنا كيف يمكننا مساعدتك بأكبر قدر من التفاصيل..."
                      : "Décrivez votre demande en détail..."
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === "ar"
                    ? "إرفاق صورة أو ملف (اختياري — JPG, PNG, PDF, MP4)"
                    : "Joindre une image ou un fichier (optionnel)"}
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs font-bold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50/40">
                  <Paperclip className="h-4 w-4 text-emerald-600" />
                  <span>
                    {uploadingNew
                      ? lang === "ar"
                        ? "جاري الرفع..."
                        : "Téléversement..."
                      : lang === "ar"
                      ? "اختر صورة أو ملف (بحد أقصى 15MB)"
                      : "Choisir une image ou un fichier (max 15 Mo)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/quicktime,video/webm"
                    disabled={uploadingNew}
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingNew(true);
                      const up = await uploadAttachment(f);
                      if (up) setNewAttachment(up);
                      setUploadingNew(false);
                      e.target.value = "";
                    }}
                  />
                </label>
                {newAttachment && (
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      {newAttachment.originalName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewAttachment(null)}
                      className="text-rose-600 hover:underline"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={creating || uploadingNew}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {creating ? (
                  <Clock className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {lang === "ar" ? "إرسال التذكرة للدعم" : "Envoyer au support"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
