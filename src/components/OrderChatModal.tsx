"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  X,
  Send,
  MessageSquare,
  ShieldAlert,
  Paperclip,
  FileText,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { uploadPublicAsset } from "@/lib/client-upload";

export interface ChatOrderInfo {
  id: string;
  title: string;
  status: string;
  brand: { id: string; name: string; companyName: string | null };
  creator: { id: string; name: string };
}

interface OrderMessageItem {
  id: string;
  content: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    role: string;
    companyName: string | null;
  };
}

interface OrderChatModalProps {
  order: ChatOrderInfo;
  currentUserId: string;
  onClose: () => void;
  onMessagesChange?: () => void;
}

function isImageAttachment(url: string, name?: string | null): boolean {
  return /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url) || /\.(jpg|jpeg|png|webp|gif)$/i.test(name || "");
}

export default function OrderChatModal({
  order,
  currentUserId,
  onClose,
  onMessagesChange,
}: OrderChatModalProps) {
  const { lang, t } = useLang();
  const [messages, setMessages] = useState<OrderMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(0);

  const fetchMessages = useCallback(
    async (silent = false) => {
      try {
        const res = await fetch(`/api/orders/${order.id}/messages`);
        if (res.ok) {
          const data = await res.json();
          const nextMessages: OrderMessageItem[] = data.messages || [];
          setMessages(nextMessages);
          if (!silent && onMessagesChange) {
            onMessagesChange();
          }
        }
      } catch {
        if (!silent) {
          setError(
            lang === "ar"
              ? "تعذر تحميل الرسائل."
              : "Impossible de charger les messages."
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [order.id, lang, onMessagesChange]
  );

  useEffect(() => {
    fetchMessages(false);
    const interval = setInterval(() => {
      fetchMessages(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevCountRef.current = messages.length;
  }, [messages]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const result = await uploadPublicAsset(file, "deliverables");
      if (!result.url) {
        setError(result.error || (lang === "ar" ? "فشل رفع الملف" : "Échec du téléversement"));
        return;
      }
      setAttachmentUrl(result.url);
      setAttachmentName(file.name);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !attachmentUrl) || sending || uploading) return;

    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/${order.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: trimmed,
          attachmentUrl: attachmentUrl || undefined,
          attachmentName: attachmentName || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setInput("");
        setAttachmentUrl("");
        setAttachmentName("");
        onMessagesChange?.();
      } else {
        const data = await res.json();
        setError(
          data.error ||
            (lang === "ar" ? "فشل إرسال الرسالة." : "Échec de l'envoi du message.")
        );
      }
    } catch {
      setError(
        lang === "ar" ? "خطأ في الاتصال بالخادم." : "Erreur de connexion au serveur."
      );
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : "fr-MA", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "short",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  };

  const counterpartyName =
    currentUserId === order.brand.id
      ? order.creator.name
      : order.brand.companyName || order.brand.name;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
      <div className="flex h-[85vh] max-h-[700px] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 shrink-0 text-emerald-600" />
              <h3 className="truncate text-base font-extrabold text-slate-900">
                {order.title}
              </h3>
              <span className="shrink-0 rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                #{order.id.slice(-6)}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {t.dashboard.chatWith}:{" "}
              <strong className="text-slate-700">{counterpartyName}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Safety notice */}
        <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50/70 px-5 py-2 text-[11px] font-medium text-emerald-800">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{t.dashboard.chatSafetyNote}</span>
        </div>

        {/* Messages Body */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-4 sm:p-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              {lang === "ar" ? "جاري تحميل المحادثة..." : "Chargement de la discussion..."}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <MessageSquare className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                {t.dashboard.chatEmptyTitle}
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                {t.dashboard.chatEmptyDesc}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender.id === currentUserId;
              const isAdmin = msg.sender.role === "ADMIN";
              const senderDisplay =
                msg.sender.role === "BRAND" && msg.sender.companyName
                  ? msg.sender.companyName
                  : msg.sender.name;
              const hasImg =
                msg.attachmentUrl && isImageAttachment(msg.attachmentUrl, msg.attachmentName);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] text-slate-400">
                    <span className="font-bold text-slate-600">
                      {isMine
                        ? lang === "ar"
                          ? "أنت"
                          : "Vous"
                        : senderDisplay}
                    </span>
                    {isAdmin && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        Admin
                      </span>
                    )}
                    <span>•</span>
                    <span>{formatTime(msg.createdAt)}</span>
                  </div>
                  <div
                    className={`max-w-[85%] space-y-2 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                      isMine
                        ? "rounded-te-xs bg-emerald-600 text-white"
                        : isAdmin
                        ? "rounded-ts-xs border border-amber-200 bg-amber-50 text-amber-950"
                        : "rounded-ts-xs border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    {msg.attachmentUrl &&
                      (hasImg ? (
                        <a
                          href={msg.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded-xl"
                        >
                          <img
                            src={msg.attachmentUrl}
                            alt={msg.attachmentName || "attachment"}
                            className="max-h-60 w-auto max-w-full rounded-xl object-cover"
                          />
                        </a>
                      ) : (
                        <a
                          href={msg.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold underline ${
                            isMine
                              ? "bg-emerald-700/60 text-white"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          <FileText className="h-4 w-4 shrink-0" />
                          <span className="max-w-[200px] truncate">
                            {msg.attachmentName || (lang === "ar" ? "ملف مرفق" : "Fichier joint")}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ))}
                    {msg.content && (
                      <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Error */}
        {error && (
          <div className="border-t border-rose-100 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Pending Attachment Preview */}
        {attachmentUrl && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-emerald-50/60 px-4 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              {isImageAttachment(attachmentUrl, attachmentName) ? (
                <img
                  src={attachmentUrl}
                  alt={attachmentName}
                  className="h-10 w-10 rounded-lg border border-emerald-200 object-cover"
                />
              ) : (
                <FileText className="h-5 w-5 shrink-0 text-emerald-700" />
              )}
              <span className="truncate font-bold text-emerald-900">
                {attachmentName || (lang === "ar" ? "صورة جاهزة للإرسال" : "Image prête")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachmentUrl("");
                setAttachmentName("");
              }}
              className="rounded-lg p-1 text-slate-500 hover:bg-rose-100 hover:text-rose-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="flex items-end gap-2 border-t border-slate-200 bg-white p-3 sm:p-4"
        >
          <label
            className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 ${
              uploading ? "pointer-events-none opacity-60" : ""
            }`}
            title={lang === "ar" ? "إرفاق صورة أو ملف" : "Joindre une image ou un fichier"}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            ) : (
              <Paperclip className="h-4 w-4" />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/quicktime"
              disabled={uploading}
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.dashboard.chatPlaceholder}
            maxLength={2000}
            className="flex-1 resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
          <button
            type="submit"
            disabled={sending || uploading || (!input.trim() && !attachmentUrl)}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{t.dashboard.chatSend}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
