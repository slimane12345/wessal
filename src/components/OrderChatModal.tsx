"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { X, Send, MessageSquare, ShieldAlert } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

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

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/${order.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setInput("");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex h-[82vh] max-h-[680px] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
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
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-5">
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
                    className={`max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                      isMine
                        ? "rounded-te-xs bg-emerald-600 text-white"
                        : isAdmin
                        ? "rounded-ts-xs border border-amber-200 bg-amber-50 text-amber-950"
                        : "rounded-ts-xs border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    {msg.content}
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

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="flex items-end gap-2.5 border-t border-slate-200 bg-white p-4"
        >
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
            disabled={sending || !input.trim()}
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
