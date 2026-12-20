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
  Volume2,
  VolumeX,
  Smartphone,
  CheckCircle2,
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

const SOUND_STORAGE_KEY = "wessal_notif_sound_v1";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function playNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Pleasant two-note chime (C6 -> E6)
    const freqs = [1046.5, 1318.5];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.3);
    });
  } catch {
    // Browser autoplay policy may block audio before first user gesture
  }
}

export function NotificationBell() {
  const { lang } = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushMsg, setPushMsg] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prevUnreadRef = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const savedSound = localStorage.getItem(SOUND_STORAGE_KEY);
      if (savedSound === "off") setSoundEnabled(false);
    } catch {
      // ignore
    }

    // Check browser & server Web Push capability
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window
    ) {
      fetch("/api/notifications/push", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then(async (d) => {
          if (d?.supported && d?.publicKey) {
            setPushSupported(true);
            try {
              const reg = await navigator.serviceWorker.getRegistration("/sw.js");
              const sub = await reg?.pushManager.getSubscription();
              if (sub) setPushSubscribed(true);
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {});
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const nextUnread: number = data.unreadCount || 0;
        const nextItems: NotificationItem[] = data.notifications || [];

        if (
          prevUnreadRef.current !== null &&
          nextUnread > prevUnreadRef.current &&
          soundEnabled
        ) {
          playNotificationChime();
        }
        prevUnreadRef.current = nextUnread;

        setItems(nextItems);
        setUnreadCount(nextUnread);
      }
    } catch {
      // ignore transient network errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 12000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, next ? "on" : "off");
    } catch {
      // ignore
    }
    if (next) playNotificationChime();
  };

  const enablePhonePush = async () => {
    setPushLoading(true);
    setPushMsg("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushMsg(
          lang === "ar"
            ? "تم رفض إذن الإشعارات في المتصفح. فعّلها من إعدادات الموقع."
            : "Autorisation refusée. Activez les notifications dans les réglages du navigateur."
        );
        return;
      }

      const keyRes = await fetch("/api/notifications/push", { cache: "no-store" });
      const keyData = await keyRes.json();
      if (!keyData?.publicKey) {
        setPushMsg(
          lang === "ar"
            ? "إشعارات الهاتف غير مهيأة على الخادم بعد."
            : "Notifications Push non configurées sur le serveur."
        );
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const applicationServerKey = urlBase64ToUint8Array(keyData.publicKey);
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
        });
      }

      const saveRes = await fetch("/api/notifications/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });

      if (saveRes.ok) {
        setPushSubscribed(true);
        playNotificationChime();
        setPushMsg(
          lang === "ar"
            ? "✅ تم تفعيل إشعارات الهاتف بنجاح! ستصلك التنبيهات حتى خارج المنصة."
            : "✅ Notifications téléphone activées ! Vous recevrez les alertes même hors ligne."
        );
      }
    } catch (err) {
      console.error("Enable push error:", err);
      setPushMsg(
        lang === "ar"
          ? "تعذر تفعيل الإشعارات على هذا المتصفح (على iPhone أضف الموقع للشاشة الرئيسية أولاً)."
          : "Impossible d'activer le Push ici (sur iPhone, ajoutez d'abord le site à l'écran d'accueil)."
      );
    } finally {
      setPushLoading(false);
    }
  };

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    prevUnreadRef.current = 0;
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
      setUnreadCount((c) => {
        const next = Math.max(0, c - 1);
        prevUnreadRef.current = next;
        return next;
      });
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
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#6D28D9]">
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
        <div className="flex items-center gap-1.5">
          {/* Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            className={`rounded-lg p-1.5 transition ${
              soundEnabled
                ? "bg-violet-50 text-[#6D28D9] hover:bg-violet-100"
                : "bg-slate-100 text-slate-400 hover:bg-slate-200"
            }`}
            title={
              soundEnabled
                ? lang === "ar"
                  ? "صوت التنبيه مفعّل (اضغط للكتم)"
                  : "Son activé (cliquer pour couper)"
                : lang === "ar"
                ? "صوت التنبيه مكتوم (اضغط للتفعيل)"
                : "Son coupé (cliquer pour activer)"
            }
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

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

      {/* Phone Push Notifications Banner */}
      {pushSupported && (
        <div className="border-b border-violet-100 bg-violet-50/70 px-4 py-2.5">
          {pushSubscribed ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-emerald-800">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {lang === "ar"
                  ? "إشعارات الهاتف مفعّلة (تصلك حتى خارج المنصة)"
                  : "Alertes téléphone actives (même hors plateforme)"}
              </span>
              <button
                type="button"
                onClick={async () => {
                  setPushMsg(
                    lang === "ar"
                      ? "جاري إرسال إشعار تجريبي لهاتفك..."
                      : "Envoi d'une notification test..."
                  );
                  const r = await fetch("/api/notifications/push", { method: "PUT" });
                  if (r.ok) {
                    setPushMsg(
                      lang === "ar"
                        ? "✅ تم الإرسال! انظر أعلى شاشة هاتفك الآن."
                        : "✅ Envoyée ! Regardez en haut de votre écran."
                    );
                  }
                }}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-emerald-700"
              >
                {lang === "ar" ? "تجربة الإشعار 🧪" : "Tester 🧪"}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-violet-950">
                <Smartphone className="h-3.5 w-3.5 text-[#6D28D9]" />
                {lang === "ar"
                  ? "استقبل الإشعارات على هاتفك خارج المنصة"
                  : "Recevez les alertes sur votre téléphone"}
              </span>
              <button
                type="button"
                disabled={pushLoading}
                onClick={enablePhonePush}
                className="rounded-lg bg-[#6D28D9] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-violet-800 disabled:opacity-60"
              >
                {pushLoading
                  ? "..."
                  : lang === "ar"
                  ? "تفعيل الآن 🔔"
                  : "Activer 🔔"}
              </button>
            </div>
          )}
          {pushMsg && (
            <p className="mt-1.5 text-[10px] font-semibold text-slate-600">{pushMsg}</p>
          )}
        </div>
      )}

      <div
        className={`divide-y divide-slate-100 overflow-y-auto overscroll-contain ${
          isMobile ? "max-h-[60vh]" : "max-h-96"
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
                item.isRead ? "bg-white" : "bg-violet-50/40"
              }`}
            >
              <div className="mt-0.5">{renderIcon(item.type)}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="break-words text-xs font-extrabold leading-snug text-slate-900">
                    {lang === "ar" ? item.titleAr : item.titleFr}
                  </span>
                  {!item.isRead && (
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#6D28D9] ring-2 ring-violet-100" />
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
        className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-[#6D28D9]"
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
