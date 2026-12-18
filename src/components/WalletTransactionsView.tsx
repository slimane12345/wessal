"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Lock,
  CheckCircle2,
  RotateCcw,
  FileText,
  Search,
  Clock,
  Wallet,
  Landmark,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import { formatMAD } from "@/lib/constants";

export interface WalletTxItem {
  id: string;
  type: string;
  amount: number;
  status: string;
  method: string;
  reference: string | null;
  receiptNote: string | null;
  receiptUrl?: string | null;
  bankName?: string | null;
  rib?: string | null;
  adminNote?: string | null;
  createdAt: string;
}

const CREDIT_TYPES = new Set(["DEPOSIT", "ESCROW_RELEASE", "REFUND"]);

export default function WalletTransactionsView({
  transactions,
}: {
  transactions: WalletTxItem[];
}) {
  const { lang, t } = useLang();
  const [filter, setFilter] = useState<"ALL" | "IN" | "OUT" | "PENDING">("ALL");
  const [query, setQuery] = useState("");

  const stats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let pendingCount = 0;
    let pendingAmount = 0;

    for (const tx of transactions) {
      if (tx.status === "PENDING") {
        pendingCount += 1;
        pendingAmount += tx.amount;
      } else if (tx.status === "APPROVED") {
        if (CREDIT_TYPES.has(tx.type)) {
          totalIn += tx.amount;
        } else {
          totalOut += tx.amount;
        }
      }
    }
    return { totalIn, totalOut, pendingCount, pendingAmount };
  }, [transactions]);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      const isCredit = CREDIT_TYPES.has(tx.type);
      if (filter === "IN" && !isCredit) return false;
      if (filter === "OUT" && isCredit) return false;
      if (filter === "PENDING" && tx.status !== "PENDING") return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${tx.reference || ""} ${tx.receiptNote || ""} ${tx.adminNote || ""} ${tx.bankName || ""} ${tx.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, filter, query]);

  const getTypeMeta = (type: string) => {
    switch (type) {
      case "DEPOSIT":
        return {
          label: lang === "ar" ? "شحن المحفظة" : "Recharge portefeuille",
          icon: <ArrowDownCircle className="h-4 w-4 text-emerald-600" />,
          iconBg: "bg-emerald-50 border-emerald-200",
          isCredit: true,
        };
      case "ESCROW_RELEASE":
        return {
          label: lang === "ar" ? "إطلاق أرباح طلب" : "Gain commande libéré",
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
          iconBg: "bg-emerald-50 border-emerald-200",
          isCredit: true,
        };
      case "REFUND":
        return {
          label: lang === "ar" ? "استرجاع رصيد" : "Remboursement",
          icon: <RotateCcw className="h-4 w-4 text-sky-600" />,
          iconBg: "bg-sky-50 border-sky-200",
          isCredit: true,
        };
      case "ESCROW_LOCK":
        return {
          label: lang === "ar" ? "حجز في الضمان (Escrow)" : "Bloqué en Escrow",
          icon: <Lock className="h-4 w-4 text-indigo-600" />,
          iconBg: "bg-indigo-50 border-indigo-200",
          isCredit: false,
        };
      case "WITHDRAWAL":
        return {
          label: lang === "ar" ? "سحب أرباح" : "Retrait de fonds",
          icon: <ArrowUpCircle className="h-4 w-4 text-rose-600" />,
          iconBg: "bg-rose-50 border-rose-200",
          isCredit: false,
        };
      default:
        return {
          label: type,
          icon: <Wallet className="h-4 w-4 text-slate-600" />,
          iconBg: "bg-slate-50 border-slate-200",
          isCredit: false,
        };
    }
  };

  const getMethodLabel = (method: string) => {
    switch (method) {
      case "BANK_TRANSFER":
        return lang === "ar" ? "تحويل بنكي (RIB)" : "Virement bancaire (RIB)";
      case "CASH_COD":
        return lang === "ar" ? "نقداً (Wafacash / Cash Plus)" : "Espèces (Wafacash / Cash Plus)";
      case "WALLET":
        return lang === "ar" ? "محفظة وصال" : "Portefeuille Wessal";
      default:
        return method;
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "REJECTED":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-amber-50 text-amber-800 border-amber-200";
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === "ar" ? "ar-MA" : "fr-MA", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  };

  return (
    <div className="mt-6 space-y-5">
      {/* Mini Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
            <span>{lang === "ar" ? "إجمالي الوارد (المصادق عليه)" : "Total entrées validées"}</span>
            <ArrowDownCircle className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-xl font-extrabold text-emerald-700">
            +{formatMAD(stats.totalIn, lang)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>{lang === "ar" ? "إجمالي الصادر / المحجوز" : "Total sorties / bloqués"}</span>
            <ArrowUpCircle className="h-4 w-4 text-slate-500" />
          </div>
          <div className="mt-1.5 text-xl font-extrabold text-slate-900">
            -{formatMAD(stats.totalOut, lang)}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-amber-800">
            <span>{lang === "ar" ? "عمليات قيد المراجعة" : "Opérations en attente"}</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-amber-900">{stats.pendingCount}</span>
            {stats.pendingAmount > 0 && (
              <span className="text-xs font-bold text-amber-700">
                ({formatMAD(stats.pendingAmount, lang)})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "ALL", ar: `الكل (${transactions.length})`, fr: `Tout (${transactions.length})` },
            { id: "IN", ar: "وارد (+)", fr: "Entrées (+)" },
            { id: "OUT", ar: "صادر (-)", fr: "Sorties (-)" },
            { id: "PENDING", ar: `قيد الانتظار (${stats.pendingCount})`, fr: `En attente (${stats.pendingCount})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id as typeof filter)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                filter === item.id
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item[lang]}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "ar" ? "بحث بالمرجع أو الملاحظة..." : "Rechercher réf / note..."}
            className="w-full rounded-xl border border-slate-200 py-1.5 pe-3 ps-8 text-xs outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Landmark className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-700">
            {transactions.length === 0
              ? lang === "ar"
                ? "لا توجد معاملات مالية بعد."
                : "Aucune transaction financière pour le moment."
              : lang === "ar"
              ? "لا توجد معاملات مطابقة للبحث أو الفلتر."
              : "Aucune transaction ne correspond à votre filtre."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 text-start">{lang === "ar" ? "المعاملة والتاريخ" : "Opération & Date"}</th>
                  <th className="px-4 py-3.5 text-start">{lang === "ar" ? "الطريقة" : "Méthode"}</th>
                  <th className="px-4 py-3.5 text-start">{lang === "ar" ? "التفاصيل والمرجع" : "Détails & Référence"}</th>
                  <th className="px-4 py-3.5 text-end">{lang === "ar" ? "المبلغ" : "Montant"}</th>
                  <th className="px-5 py-3.5 text-center">{lang === "ar" ? "الحالة" : "Statut"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => {
                  const meta = getTypeMeta(tx.type);
                  return (
                    <tr key={tx.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${meta.iconBg}`}
                          >
                            {meta.icon}
                          </div>
                          <div>
                            <div className="text-xs font-extrabold text-slate-900">{meta.label}</div>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {formatDate(tx.createdAt)}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                          {getMethodLabel(tx.method)}
                        </span>
                      </td>

                      <td className="max-w-xs px-4 py-4 text-xs text-slate-600">
                        <div className="space-y-1">
                          {tx.reference && (
                            <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                              {tx.reference}
                            </span>
                          )}
                          {tx.bankName && tx.type === "WITHDRAWAL" && (
                            <div className="text-[11px] text-slate-500">
                              {tx.bankName} {tx.rib ? `• ${tx.rib.slice(0, 6)}...${tx.rib.slice(-4)}` : ""}
                            </div>
                          )}
                          {tx.receiptNote && (
                            <p className="line-clamp-2 text-[11px] text-slate-600">{tx.receiptNote}</p>
                          )}
                          {tx.adminNote && (
                            <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-900">
                              {lang === "ar" ? "الإدارة:" : "Admin :"} {tx.adminNote}
                            </div>
                          )}
                          {tx.receiptUrl && (
                            <a
                              href={tx.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 underline"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              {t.dashboard.viewReceipt}
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-end">
                        <span
                          className={`font-mono text-sm font-extrabold ${
                            tx.status === "REJECTED"
                              ? "text-slate-400 line-through"
                              : meta.isCredit
                              ? "text-emerald-700"
                              : "text-slate-900"
                          }`}
                        >
                          {meta.isCredit ? "+" : "-"}
                          {formatMAD(tx.amount, lang)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span
                          className={`inline-block rounded-full border px-3 py-1 text-[11px] font-bold ${getStatusStyle(
                            tx.status
                          )}`}
                        >
                          {t.status[tx.status as keyof typeof t.status] || tx.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filtered.map((tx) => {
              const meta = getTypeMeta(tx.type);
              return (
                <div key={tx.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${meta.iconBg}`}
                      >
                        {meta.icon}
                      </div>
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">{meta.label}</div>
                        <div className="text-[11px] text-slate-400">{formatDate(tx.createdAt)}</div>
                      </div>
                    </div>
                    <div className="text-end">
                      <div
                        className={`font-mono text-sm font-extrabold ${
                          tx.status === "REJECTED"
                            ? "text-slate-400 line-through"
                            : meta.isCredit
                            ? "text-emerald-700"
                            : "text-slate-900"
                        }`}
                      >
                        {meta.isCredit ? "+" : "-"}
                        {formatMAD(tx.amount, lang)}
                      </div>
                      <span
                        className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusStyle(
                          tx.status
                        )}`}
                      >
                        {t.status[tx.status as keyof typeof t.status] || tx.status}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-bold">
                      {getMethodLabel(tx.method)}
                    </span>
                    {tx.reference && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-bold">
                        {tx.reference}
                      </span>
                    )}
                    {tx.receiptUrl && (
                      <a
                        href={tx.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-emerald-700 underline"
                      >
                        <FileText className="h-3 w-3" />
                        {t.dashboard.viewReceipt}
                      </a>
                    )}
                  </div>

                  {tx.receiptNote && <p className="text-xs text-slate-600">{tx.receiptNote}</p>}
                  {tx.adminNote && (
                    <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-900">
                      {lang === "ar" ? "ملاحظة الإدارة:" : "Note admin :"} {tx.adminNote}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
