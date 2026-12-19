"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ShieldCheck } from "lucide-react";
import { useLang } from "./LanguageProvider";

export function Footer() {
  const { lang, t } = useLang();

  return (
    <footer className="border-t border-slate-200 bg-white pt-12 pb-8 print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-extrabold leading-none text-slate-900">
                  {t.brandName}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                  wessall.online
                </span>
              </div>
            </Link>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-500">
              {t.brandTagline} —{" "}
              {lang === "ar"
                ? "نظام ضمان مالي (Escrow) 100% بالدرهم المغربي لربط العلامات التجارية بأفضل صناع محتوى UGC والمؤثرين الموثقين."
                : "Paiement Escrow sécurisé en Dirhams (MAD) reliant les marques marocaines aux meilleurs créateurs UGC et micro-influenceurs vérifiés."}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              {lang === "ar"
                ? "حماية الضمان Escrow • عمولة شفافة 10% • MAD"
                : "Protection Escrow • Commission 10% • MAD"}
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              {lang === "ar" ? "المنصة" : "Plateforme"}
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/creators" className="hover:text-emerald-700">
                  {t.nav.creators}
                </Link>
              </li>
              <li>
                <Link href="/campaigns" className="hover:text-emerald-700">
                  {t.nav.campaigns}
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-emerald-700">
                  {lang === "ar" ? "الأسئلة الشائعة (FAQ)" : "Questions fréquentes (FAQ)"}
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-emerald-700">
                  {t.nav.dashboard}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              {lang === "ar" ? "القانونية والثقة" : "Légal & Confiance"}
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/terms" className="hover:text-emerald-700">
                  {lang === "ar" ? "الشروط والأحكام" : "Conditions d'utilisation"}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-emerald-700">
                  {lang === "ar" ? "سياسة الخصوصية (قانون 09-08)" : "Politique de confidentialité"}
                </Link>
              </li>
              <li>
                <Link href="/auth?mode=register" className="hover:text-emerald-700">
                  {t.nav.register}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row">
          <div>
            © {new Date().getFullYear()} wessall.online —{" "}
            {lang === "ar" ? "جميع الحقوق محفوظة 🇲🇦" : "Tous droits réservés 🇲🇦"}
          </div>
          <div>
            {lang === "ar"
              ? "مصمم خصيصاً لسوق التجارة الإلكترونية وصناع المحتوى في المغرب"
              : "Conçu pour l'écosystème E-commerce & Créateurs au Maroc"}
          </div>
        </div>
      </div>
    </footer>
  );
}
