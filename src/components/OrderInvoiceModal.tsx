"use client";

import React from "react";
import { X, Printer, ShieldCheck, CheckCircle2 } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { WessalLogo } from "./WessalLogo";
import { formatMAD, getUsageRightsOption } from "@/lib/constants";

export interface InvoiceOrder {
  id: string;
  title: string;
  brief: string;
  usageRights?: string;
  usageRightsFee?: number;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  creatorPayout: number;
  status: string;
  createdAt: string;
  brand: { id: string; name: string; companyName: string | null };
  creator: { id: string; name: string; creatorProfile?: { handle: string } | null };
}

export default function OrderInvoiceModal({
  order,
  userRole,
  onClose,
}: {
  order: InvoiceOrder;
  userRole: string;
  onClose: () => void;
}) {
  const { lang } = useLang();
  const dateStr = new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : "fr-MA", {
    dateStyle: "long",
  }).format(new Date(order.createdAt));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Sticky Top Controls (hidden on print) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-4 py-3.5 sm:px-6 print:hidden">
          <h3 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
            {lang === "ar" ? "وصل / فاتورة الطلب" : "Reçu / Facture de commande"}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <Printer className="h-4 w-4" />
              <span>{lang === "ar" ? "طباعة / PDF" : "Imprimer / PDF"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable & Printable Invoice Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7">
          <div id="wessal-printable-invoice" className="space-y-5 bg-white">
            {/* Invoice Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start">
              <div className="flex items-center gap-3">
                <WessalLogo size="lg" />
                <div>
                  <div className="text-lg font-extrabold leading-tight text-slate-900">
                    wessall.online • وصال
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    {lang === "ar"
                      ? "منصة المغرب للمؤثرين وصناع محتوى UGC"
                      : "Morocco UGC & Creator Marketplace"}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:block sm:bg-transparent sm:p-0 sm:text-end">
                <div>
                  <div className="font-mono text-sm font-extrabold text-slate-900">
                    INV-{order.id.slice(-8).toUpperCase()}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{dateStr}</div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 sm:mt-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {lang === "ar" ? "مدفوع عبر الضمان Escrow" : "Payé via Escrow"}
                </span>
              </div>
            </div>

            {/* Parties */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-white p-3 shadow-2xs">
                <div className="text-[11px] font-bold text-slate-400">
                  {lang === "ar" ? "العميل (البراند):" : "Client (Marque) :"}
                </div>
                <div className="mt-1 text-sm font-extrabold text-slate-900">
                  {order.brand.companyName || order.brand.name}
                </div>
              </div>
              <div className="rounded-xl bg-white p-3 shadow-2xs">
                <div className="text-[11px] font-bold text-slate-400">
                  {lang === "ar" ? "مقدّم الخدمة (صانع المحتوى):" : "Prestataire (Créateur) :"}
                </div>
                <div className="mt-1 text-sm font-extrabold text-slate-900">
                  {order.creator.name}
                  {order.creator.creatorProfile?.handle && (
                    <span className="ms-1 text-xs font-medium text-slate-500">
                      (@{order.creator.creatorProfile.handle})
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Service Details */}
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-extrabold text-slate-600">
                <span>{lang === "ar" ? "تفاصيل الخدمة" : "Détails de la prestation"}</span>
                <span>{lang === "ar" ? "المبلغ" : "Montant"}</span>
              </div>
              <div className="flex flex-col justify-between gap-2.5 p-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-slate-900">{order.title}</div>
                  {order.usageRights && (
                    <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-[#6D28D9]">
                      <ShieldCheck className="h-3 w-3" />
                      {lang === "ar" ? "ترخيص الاستخدام:" : "Licence d'usage :"}{" "}
                      {getUsageRightsOption(order.usageRights)[lang]}
                    </div>
                  )}
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {order.brief}
                  </p>
                </div>
                <div className="shrink-0 self-end rounded-lg bg-slate-50 px-3 py-1.5 font-mono text-sm font-extrabold text-slate-900 sm:self-start sm:bg-transparent sm:p-0">
                  {formatMAD(order.amount, lang)}
                </div>
              </div>
            </div>

            {/* Totals Summary Box */}
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
              <div className="mx-auto w-full space-y-2 text-xs sm:ms-auto sm:me-0 sm:max-w-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>{lang === "ar" ? "إجمالي الطلب:" : "Total commande :"}</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatMAD(order.amount, lang)}
                  </span>
                </div>

                {userRole === "CREATOR" ? (
                  <>
                    <div className="flex items-center justify-between text-slate-500">
                      <span>
                        {lang === "ar"
                          ? `عمولة وصال (${Math.round(order.commissionRate * 100)}%):`
                          : `Commission Wessal (${Math.round(order.commissionRate * 100)}%) :`}
                      </span>
                      <span className="font-mono">-{formatMAD(order.commissionAmount, lang)}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-emerald-200 pt-2.5 text-sm font-extrabold text-emerald-800">
                      <span>{lang === "ar" ? "صافي مستحقات المؤثر:" : "Net créateur :"}</span>
                      <span className="font-mono text-base">
                        {formatMAD(order.creatorPayout, lang)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between border-t border-emerald-200 pt-2.5 text-sm font-extrabold text-emerald-800">
                    <span>{lang === "ar" ? "المبلغ الإجمالي المدفوع:" : "Total payé :"}</span>
                    <span className="font-mono text-base">{formatMAD(order.amount, lang)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Stamp */}
            <div className="flex flex-col items-center gap-1.5 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-500">
              <div className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {lang === "ar" ? "وصل إلكتروني معتمد — wessall.online" : "Reçu électronique certifié — wessall.online"}
              </div>
              <p className="text-[10px] text-slate-400">
                {lang === "ar"
                  ? "تم إصدار هذا الوصل إلكترونياً عبر منصة وصال — الدفع محمي بنظام Escrow بالدرهم المغربي (MAD)."
                  : "Reçu généré électroniquement via wessall.online — Paiement sécurisé par Escrow en Dirhams (MAD)."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
