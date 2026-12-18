"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  MessageSquare,
  Wallet,
  Megaphone,
  CheckCheck,
  X,
} from "lucide-react";
import { useLang } from "./LanguageProvider";

interface NotificationItem {
  id: string;
  type: string;
  titleAr: string;
  titleFr: string;
  bodyAr: string;
  bodyFr: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const { lang } = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 15000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        // Ignore clicks inside the mobile portal panel
        const target = e.target as HTMLElement | null;
        if (target?.closest("[data-notification-portal='true']")) return;
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleClickItem = async (item: NotificationItem) => {
    if (!item.isRead) {
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      }).catch(() => {});
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    if (item.link) {
      router.push(item.link);
    }
  };

  const renderIcon = (type: string) => {
    switch (type) {
      case "MESSAGE":
        return (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <MessageSquare className="h-4 w-4" />
          </div>
        );
      case "WALLET":
        return (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Wallet className="h-4 w-4" />
          </div>
        );
      case "CAMPAIGN":
        return (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Megaphone className="h-4 w-4" />
          </div>
        );
      default:
        return (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Briefcase className="h-4 w-4" />
          </div>
        );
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

  const renderPanelContent = (isMobile: boolean) => (
    <>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold text-slate-900">
            {lang === "ar" ? "الإشعارات" : "Notifications"}
          </span>
          {unreadCount > 0 && (
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>{lang === "ar" ? "قراءة الكل" : "Tout lire"}</span>
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              aria-label={lang === "ar" ? "إغلاق" : "Fermer"}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div
        className={`divide-y divide-slate-100 overflow-y-auto overscroll-contain ${
          isMobile ? "max-h-[65vh]" : "max-h-96"
        }`}
      >
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Bell className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-slate-400">
              {lang === "ar"
                ? "لا توجد إشعارات حالياً."
                : "Aucune notification pour le moment."}
            </p>
          </div>
        ) : (
          items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleClickItem(item)}
              className={`flex w-full items-start gap-3 px-4 py-3.5 text-start transition active:bg-slate-100 hover:bg-slate-50 ${
                item.isRead ? "bg-white" : "bg-emerald-50/50"
              }`}
            >
              <div className="mt-0.5">{renderIcon(item.type)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="break-words text-xs font-extrabold leading-snug text-slate-900">
                    {lang === "ar" ? item.titleAr : item.titleFr}
                  </span>
                  {!item.isRead && (
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
                  )}
                </div>
                <p className="mt-1 break-words line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {lang === "ar" ? item.bodyAr : item.bodyFr}
                </p>
                <span className="mt-1.5 block text-[10px] font-medium text-slate-400">
                  {formatTime(item.createdAt)}
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </>
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
        }}
        className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
        aria-label={lang === "ar" ? "الإشعارات" : "Notifications"}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Desktop dropdown */}
      {open && (
        <div className="absolute end-0 z-50 mt-2 hidden w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:block">
          {renderPanelContent(false)}
        </div>
      )}

      {/* Mobile full-width floating sheet (via portal to bypass navbar backdrop-filter) */}
      {open &&
        mounted &&
        createPortal(
          <div
            data-notification-portal="true"
            dir={lang === "ar" ? "rtl" : "ltr"}
            className="sm:hidden"
          >
            <div
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[90] bg-slate-900/35 backdrop-blur-[2px]"
            />
            <div className="fixed inset-x-3 top-16 z-[100] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              {renderPanelContent(true)}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
