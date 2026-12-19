"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Film,
  Sparkles,
} from "lucide-react";
import { useLang } from "./LanguageProvider";

export interface PortfolioItem {
  title: string;
  platform: string;
  views: string;
  mediaUrl?: string;
}

interface VideoPortfolioGalleryProps {
  items: PortfolioItem[];
  creatorName: string;
  onBookClick?: () => void;
}

function isDirectVideo(url?: string): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v|mkv|3gp|ogv)(\?|$)/i.test(url);
}

function isDirectImage(url?: string): boolean {
  if (!url) return false;
  return /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url);
}

function getYoutubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "").trim();
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/shorts/")) {
        const id = u.pathname.split("/shorts/")[1]?.split("/")[0];
        return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
      }
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function VideoPortfolioGallery({
  items,
  creatorName,
  onBookClick,
}: VideoPortfolioGalleryProps) {
  const { lang } = useLang();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % items.length
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [activeIndex, items.length]);

  const activeItem = activeIndex !== null ? items[activeIndex] : null;
  const activeYoutube = activeItem ? getYoutubeEmbedUrl(activeItem.mediaUrl) : null;

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-[#6D28D9]">
            <Film className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {lang === "ar"
                ? "معرض أعمال الفيديو (Video Portfolio)"
                : "Portfolio Vidéo — Aperçu avant commande"}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === "ar"
                ? "شاهد أسلوب التصوير وجودة المونتاج قبل حجز أي باقة"
                : "Découvrez le style et la qualité vidéo du créateur avant de commander"}
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-extrabold text-[#6D28D9]">
            {items.length} {lang === "ar" ? "أعمال" : "réalisations"}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {lang === "ar"
            ? "لم يضف صانع المحتوى نماذج فيديو في البورتفوليو بعد."
            : "Ce créateur n'a pas encore ajouté de vidéos à son portfolio."}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item, idx) => {
            const hasVideo = isDirectVideo(item.mediaUrl);
            const hasImage = isDirectImage(item.mediaUrl);
            const hasYoutube = Boolean(getYoutubeEmbedUrl(item.mediaUrl));

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="group relative flex aspect-[9/14] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-[#0F172A] text-start shadow-sm transition hover:-translate-y-1 hover:border-[#6D28D9] hover:shadow-xl"
              >
                {/* Media Preview Background */}
                {hasVideo && item.mediaUrl ? (
                  <video
                    src={item.mediaUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-105 group-hover:opacity-100"
                  />
                ) : hasImage && item.mediaUrl ? (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="absolute inset-0 h-full w-full object-cover opacity-90 transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#6D28D9]" />
                )}

                {/* Dark gradient overlay for readability */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/20 to-slate-950/50" />

                {/* Top badges */}
                <div className="relative z-10 flex items-center justify-between gap-1.5 p-3">
                  <span className="rounded-lg bg-slate-950/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    {item.platform}
                  </span>
                  {item.views && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#A3E635]/90 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                      <Eye className="h-3 w-3" />
                      {item.views}
                    </span>
                  )}
                </div>

                {/* Center Play Button */}
                <div className="relative z-10 flex items-center justify-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#6D28D9]/90 text-[#A3E635] shadow-lg ring-4 ring-white/20 backdrop-blur-xs transition group-hover:scale-110 group-hover:bg-[#A3E635] group-hover:text-slate-950">
                    <Play className="h-5 w-5 fill-current" />
                  </div>
                </div>

                {/* Bottom title */}
                <div className="relative z-10 p-3">
                  <div className="line-clamp-2 text-xs font-extrabold leading-snug text-white">
                    {item.title}
                  </div>
                  <div className="mt-1 text-[10px] font-semibold text-violet-200">
                    {hasVideo || hasYoutube
                      ? lang === "ar"
                        ? "اضغط للمشاهدة ◀"
                        : "Cliquer pour lire ◀"
                      : hasImage
                      ? lang === "ar"
                        ? "عرض الصورة"
                        : "Voir l'image"
                      : lang === "ar"
                      ? "معاينة العمل"
                      : "Voir le projet"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox Video Player Modal */}
      {activeItem && activeIndex !== null && (
        <div
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0F172A] text-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold text-white">
                  {activeItem.title}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-300">
                  <span>{creatorName}</span>
                  <span>•</span>
                  <span className="text-[#A3E635]">{activeItem.platform}</span>
                  {activeItem.views && (
                    <>
                      <span>•</span>
                      <span>
                        {activeItem.views} {lang === "ar" ? "مشاهدة" : "vues"}
                      </span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                className="rounded-xl bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Player Area */}
            <div className="relative flex flex-1 items-center justify-center bg-black p-2">
              {isDirectVideo(activeItem.mediaUrl) && activeItem.mediaUrl ? (
                <video
                  key={activeItem.mediaUrl}
                  src={activeItem.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[62vh] w-full rounded-xl bg-black object-contain"
                />
              ) : activeYoutube ? (
                <iframe
                  src={activeYoutube}
                  title={activeItem.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="aspect-video w-full max-h-[60vh] rounded-xl"
                />
              ) : isDirectImage(activeItem.mediaUrl) && activeItem.mediaUrl ? (
                <img
                  src={activeItem.mediaUrl}
                  alt={activeItem.title}
                  className="max-h-[62vh] w-auto max-w-full rounded-xl object-contain"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                  <Film className="h-10 w-10 text-violet-400" />
                  <p className="text-sm font-bold text-slate-200">{activeItem.title}</p>
                  {activeItem.mediaUrl && (
                    <a
                      href={activeItem.mediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-bold text-white hover:bg-violet-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                      {lang === "ar" ? "فتح الرابط الأصلي" : "Ouvrir le lien externe"}
                    </a>
                  )}
                </div>
              )}

              {/* Prev / Next Navigation */}
              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + items.length) % items.length)
                    }
                    className="absolute start-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/80 p-2 text-white ring-1 ring-white/20 transition hover:bg-[#6D28D9]"
                    aria-label="Previous"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                    className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-900/80 p-2 text-white ring-1 ring-white/20 transition hover:bg-[#6D28D9]"
                    aria-label="Next"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Footer CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-slate-900/90 px-5 py-3.5">
              <span className="text-xs text-slate-300">
                {activeIndex + 1} / {items.length}
              </span>
              <div className="flex items-center gap-2">
                {activeItem.mediaUrl && (
                  <a
                    href={activeItem.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {lang === "ar" ? "فتح بنافذة جديدة" : "Ouvrir"}
                  </a>
                )}
                {onBookClick && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(null);
                      onBookClick();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#A3E635] px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-lime-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {lang === "ar" ? "أعجبك الأسلوب؟ احجز باقة الآن" : "Réserver un pack"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
