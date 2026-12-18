"use client";

import React from "react";
import { X, Printer, ShieldCheck, Sparkles } from "lucide-react";
import { useLang } from "./LanguageProvider";
import { formatMAD } from "@/lib/constants";

export interface InvoiceOrder {
  id: string;
  title: string;
  brief: string;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs print:static print:bg-white print:p-0">
      <div className="w-full max-w-2xl rounded-3xl bg-white p-7 shadow-2xl print:max-w-none print:rounded-none print:shadow-none">
        {/* Top controls (hidden on print) */}
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4 print:hidden">
          <h3 className="text-base font-extrabold text-slate-900">
            {lang === "ar" ? "وصل / فاتورة الطلب" : "Reçu / Facture de commande"}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Printer className="h-4 w-4" />
              {lang === "ar" ? "طباعة / حفظ PDF" : "Imprimer / PDF"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div className="space-y-6">
          <div className="flex items-start justify-between border-b border-slate-200 pb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-extrabold text-slate-900">Wessal.ma • وصال</div>
                <div className="text-xs text-slate-500">
                  Morocco UGC & Creator Marketplace
                </div>
              </div>
            </div>
            <div className="text-end text-xs">
              <div className="font-mono text-sm font-extrabold text-slate-900">
                INV-{order.id.slice(-8).toUpperCase()}
              </div>
              <div className="mt-0.5 text-slate-500">{dateStr}</div>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                {lang === "ar" ? "مدفوع عبر الضمان Escrow" : "Payé via Escrow"}
              </span>
            </div>
          </div>

          {/* Parties */}
          <div className="grid gap-4 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <div>
              <div className="font-bold text-slate-400">
                {lang === "ar" ? "العميل (البراند):" : "Client (Marque) :"}
              </div>
              <div className="mt-1 text-sm font-extrabold text-slate-900">
                {order.brand.companyName || order.brand.name}
              </div>
            </div>
            <div>
              <div className="font-bold text-slate-400">
                {lang === "ar" ? "مقدّم الخدمة (صانع المحتوى):" : "Prestataire (Créateur) :"}
              </div>
              <div className="mt-1 text-sm font-extrabold text-slate-900">
                {order.creator.name}
                {order.creator.creatorProfile?.handle && (
                  <span className="ms-1 text-xs font-normal text-slate-500">
                    (@{order.creator.creatorProfile.handle})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Line Item */}
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <table className="w-full text-start text-xs">
              <thead className="bg-slate-50 font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start">
                    {lang === "ar" ? "الخدمة" : "Prestation"}
                  </th>
                  <th className="px-4 py-3 text-end">
                    {lang === "ar" ? "المبلغ" : "Montant"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3.5">
                    <div className="font-extrabold text-slate-900">{order.title}</div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                      {order.brief}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-end font-extrabold text-slate-900">
                    {formatMAD(order.amount, lang)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{lang === "ar" ? "إجمالي الطلب:" : "Total commande :"}</span>
                <span className="font-bold text-slate-900">{formatMAD(order.amount, lang)}</span>
              </div>
              {userRole === "CREATOR" && (
                <>
                  <div className="flex justify-between text-slate-500">
                    <span>
                      {lang === "ar"
                        ? `عمولة وصال (${Math.round(order.commissionRate * 100)}%):`
                        : `Commission Wessal (${Math.round(order.commissionRate * 100)}%) :`}
                    </span>
                    <span>-{formatMAD(order.commissionAmount, lang)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-emerald-700">
                    <span>{lang === "ar" ? "صافي مستحقات المؤثر:" : "Net créateur :"}</span>
                    <span>{formatMAD(order.creatorPayout, lang)}</span>
                  </div>
                </>
              )}
              {userRole !== "CREATOR" && (
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-emerald-700">
                  <span>{lang === "ar" ? "المبلغ الإجمالي المدفوع:" : "Total payé :"}</span>
                  <span>{formatMAD(order.amount, lang)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
            {lang === "ar"
              ? "تم إصدار هذا الوصل إلكترونياً عبر منصة وصال (Wessal.ma) — الدفع محمي بنظام Escrow بالدرهم المغربي."
              : "Reçu généré électroniquement via Wessal.ma — Paiement sécurisé par Escrow en MAD."}
          </div>
        </div>
      </div>
    </div>
  );
}
