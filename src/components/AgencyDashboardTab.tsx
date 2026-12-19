"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Trash2,
  ExternalLink,
  MapPin,
  Briefcase,
  Sparkles,
  Filter,
} from "lucide-react";
import { useLang } from "./LanguageProvider";
import { formatMAD, MOROCCAN_CITIES, NICHES } from "@/lib/constants";

export interface AgencyClientBrand {
  id: string;
  name: string;
  niche: string;
  city: string | null;
  website: string | null;
  notes: string | null;
  ordersCount: number;
  activeOrdersCount: number;
  totalSpent: number;
}

interface AgencyDashboardTabProps {
  brands: AgencyClientBrand[];
  onRefresh: () => Promise<void>;
  onFilterOrdersByBrand: (brandId: string) => void;
}

export default function AgencyDashboardTab({
  brands,
  onRefresh,
  onFilterOrdersByBrand,
}: AgencyDashboardTabProps) {
  const { lang } = useLang();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("E-commerce");
  const [city, setCity] = useState("Casablanca");
  const [website, setWebsite] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const totalAgencySpent = brands.reduce((s, b) => s + b.totalSpent, 0);
  const totalAgencyOrders = brands.reduce((s, b) => s + b.ordersCount, 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/agency/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, niche, city, website, notes }),
      });
      if (res.ok) {
        setName("");
        setWebsite("");
        setNotes("");
        setShowAdd(false);
        await onRefresh();
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to add brand");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (brand: AgencyClientBrand) => {
    const ok = window.confirm(
      lang === "ar"
        ? `حذف العلامة التجارية "${brand.name}" من لوحة الوكالة؟ (ستبقى طلباتها السابقة محفوظة في حسابك).`
        : `Supprimer la marque "${brand.name}" de votre espace agence ? (Les commandes passées restent conservées).`
    );
    if (!ok) return;
    const res = await fetch(`/api/agency/brands?id=${brand.id}`, { method: "DELETE" });
    if (res.ok) {
      await onRefresh();
    }
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-violet-200/80 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#4C1D95] p-6 text-white sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A3E635]/20 px-3 py-0.5 text-[11px] font-extrabold text-[#A3E635] ring-1 ring-[#A3E635]/40">
            <Building2 className="h-3.5 w-3.5" />
            {lang === "ar" ? "وضع الوكالات و Media Buyers" : "Mode Agence & Media Buyers"}
          </div>
          <h2 className="mt-2 text-xl font-extrabold">
            {lang === "ar"
              ? "لوحة إدارة العلامات التجارية (Agency Dashboard)"
              : "Gestion Multi-Marques (Agency Dashboard)"}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {lang === "ar"
              ? "أضف جميع متاجر وعلامات زبنائك في مكان واحد، خصّص كل طلب للبراند المعني، وتابع ميزانية كل عميل بدقة."
              : "Centralisez toutes vos marques clientes, attribuez chaque commande à la bonne marque et suivez le budget par client."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#A3E635] px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-lime-300"
        >
          <Plus className="h-4 w-4" />
          {lang === "ar" ? "إضافة علامة تجارية" : "Ajouter une marque"}
        </button>
      </div>

      {/* Agency KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-bold text-slate-500">
            {lang === "ar" ? "العلامات المدارة" : "Marques gérées"}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-[#6D28D9]">{brands.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-bold text-slate-500">
            {lang === "ar" ? "إجمالي طلبات العملاء" : "Commandes clients"}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">{totalAgencyOrders}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-bold text-slate-500">
            {lang === "ar" ? "إجمالي الميزانية المصروفة" : "Budget total investi"}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700">
            {formatMAD(totalAgencySpent, lang)}
          </div>
        </div>
      </div>

      {/* Add Brand Form */}
      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm space-y-4"
        >
          <h3 className="text-sm font-extrabold text-slate-900">
            {lang === "ar" ? "إضافة علامة تجارية / متجر جديد" : "Nouvelle marque cliente"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === "ar" ? "اسم العلامة التجارية *" : "Nom de la marque *"}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
            <select
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {NICHES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n[lang]}
                </option>
              ))}
            </select>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {MOROCCAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://store.ma (اختياري)"
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
          </div>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              lang === "ar"
                ? "ملاحظات سريعة عن هوية البراند أو الجمهور المستهدف (اختياري)"
                : "Notes internes sur la marque ou la cible (optionnel)"
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              {lang === "ar" ? "إلغاء" : "Annuler"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#6D28D9] px-5 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-60"
            >
              {saving ? "..." : lang === "ar" ? "حفظ العلامة التجارية" : "Enregistrer"}
            </button>
          </div>
        </form>
      )}

      {/* Client Brands Grid */}
      {brands.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">
            {lang === "ar"
              ? "لم تضف أي علامة تجارية فرعية بعد."
              : "Aucune marque cliente ajoutée pour le moment."}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {lang === "ar"
              ? "إذا كنت تدير عدة متاجر أو تعمل كوكالة / Media Buyer، أضف علاماتك هنا لتنظيم الطلبات لكل عميل."
              : "Si vous gérez plusieurs boutiques ou clients, ajoutez vos marques ici pour organiser chaque commande."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {brands.map((b) => {
            const nicheObj = NICHES.find((n) => n.id === b.niche);
            return (
              <div
                key={b.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-violet-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 font-extrabold text-[#6D28D9]">
                        {b.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-900">{b.name}</h3>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span>{nicheObj ? nicheObj[lang] : b.niche}</span>
                          {b.city && (
                            <span className="inline-flex items-center gap-0.5">
                              • <MapPin className="h-3 w-3" /> {b.city}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(b)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title={lang === "ar" ? "حذف" : "Supprimer"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {b.notes && (
                    <p className="mt-3 line-clamp-2 text-xs text-slate-600">{b.notes}</p>
                  )}

                  {b.website && (
                    <a
                      href={b.website}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#6D28D9] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {b.website.replace(/^https?:\/\//, "")}
                    </a>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <div className="text-[10px] font-semibold text-slate-500">
                        {lang === "ar" ? "الطلبات" : "Commandes"}
                      </div>
                      <div className="font-extrabold text-slate-900">
                        {b.ordersCount}{" "}
                        {b.activeOrdersCount > 0 && (
                          <span className="text-[10px] text-amber-600">
                            ({b.activeOrdersCount} {lang === "ar" ? "نشط" : "actifs"})
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-slate-500">
                        {lang === "ar" ? "الميزانية" : "Budget"}
                      </div>
                      <div className="font-extrabold text-[#6D28D9]">
                        {formatMAD(b.totalSpent, lang)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onFilterOrdersByBrand(b.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    {lang === "ar" ? "الطلبات" : "Commandes"}
                  </button>
                  <Link
                    href={`/creators?clientBrandId=${b.id}`}
                    onClick={() => {
                      try {
                        sessionStorage.setItem("wessal_active_client_brand", b.id);
                      } catch {
                        // ignore
                      }
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#6D28D9] px-3 py-2 text-xs font-bold text-white hover:bg-violet-800"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#A3E635]" />
                    {lang === "ar" ? "اطلب مؤثر" : "Réserver"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
