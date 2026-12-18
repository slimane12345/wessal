"use client";

import React from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

export default function NotFound() {
  const { lang } = useLang();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-5xl font-extrabold text-slate-900">404</h1>
      <p className="mt-2 text-base font-bold text-slate-700">
        {lang === "ar" ? "عذراً، هذه الصفحة غير موجودة" : "Oups, cette page est introuvable"}
      </p>
      <p className="mt-1 text-sm text-slate-500">
        {lang === "ar"
          ? "ربما تم نقل الرابط أو حذفه. يمكنك العودة للرئيسية أو تصفح المؤثرين."
          : "Le lien a peut-être été déplacé ou supprimé."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
        >
          {lang === "ar" ? "الصفحة الرئيسية" : "Accueil"}
        </Link>
        <Link
          href="/creators"
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          {lang === "ar" ? "تصفح المؤثرين" : "Explorer les créateurs"}
        </Link>
      </div>
    </div>
  );
}
