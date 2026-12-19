"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { WessalLogo } from "./WessalLogo";

export function Footer() {
  const { lang, t } = useLang();

  return (
    <footer className="border-t border-slate-200 bg-white pt-12 pb-8 print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link href="/" className="group inline-flex items-center gap-2.5">
              <WessalLogo size="md" className="transition-transform duration-200 group-hover:scale-105" />
              <div className="flex flex-col">
                <span className="text-lg font-extrabold leading-none text-slate-900">
                  {t.brandName}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6D28D9]">
                  wessall.online
                </span>
              </div>
            </Link>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-500">
              <strong className="text-slate-800">{t.brandTagline}</strong> —{" "}
              {lang === "ar"
                ? "نظام ضمان مالي (Escrow) 100% بالدرهم المغربي لربط العلامات التجارية بأفضل صناع محتوى UGC والمؤثرين الموثقين."
                : "Paiement Escrow sécurisé en Dirhams (MAD) reliant les marques marocaines aux meilleurs créateurs UGC et micro-influenceurs vérifiés."}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-[11px] font-bold text-[#6D28D9]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#6D28D9]" />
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
