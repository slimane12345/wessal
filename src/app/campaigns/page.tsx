"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, MapPin, Plus, Users, X, CheckCircle2, BadgeCheck, Sparkles } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { CONTENT_TYPES, formatMAD, MOROCCAN_CITIES, NICHES } from "@/lib/constants";
import { CAMPAIGN_TEMPLATES, CampaignTemplate } from "@/lib/campaign-templates";
import { trackCampaignCreated } from "@/lib/analytics";

interface CampaignItem {
  id: string;
  title: string;
  description: string;
  niche: string;
  city: string;
  budget: number;
  contentType: string;
  createdAt: string;
  brand: { id: string; name: string; companyName: string | null; city: string | null; isVerified?: boolean };
  applications: Array<{ id: string; creatorId: string }>;
}

export default function CampaignsPage() {
  const { lang, t } = useLang();
  const { user } = useAuth();
  const router = useRouter();

  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [applyTarget, setApplyTarget] = useState<CampaignItem | null>(null);
  const [msg, setMsg] = useState("");

  // Create form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [niche, setNiche] = useState("E-commerce");
  const [city, setCity] = useState("المغرب كامل");
  const [budget, setBudget] = useState("600");
  const [contentType, setContentType] = useState("UGC_VIDEO");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const applyTemplate = (tpl: CampaignTemplate) => {
    setSelectedTemplateId(tpl.id);
    setTitle(lang === "ar" ? tpl.titleAr : tpl.titleFr);
    setDescription(lang === "ar" ? tpl.descriptionAr : tpl.descriptionFr);
    setNiche(tpl.niche);
    setContentType(tpl.contentType);
    setBudget(String(tpl.suggestedBudget));
  };

  // Apply form
  const [pitch, setPitch] = useState("");
  const [proposedPrice, setProposedPrice] = useState("");

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/campaigns");
      const data = await res.json();
      setCampaigns(data.campaigns || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, niche, city, budget: Number(budget), contentType }),
    });
    if (res.ok) {
      trackCampaignCreated(Number(budget) || 0);
      setShowCreate(false);
      setTitle("");
      setDescription("");
      loadCampaigns();
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    const res = await fetch(`/api/campaigns/${applyTarget.id}/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pitch, proposedPrice: Number(proposedPrice) }),
    });
    if (res.ok) {
      setApplyTarget(null);
      setPitch("");
      setMsg(lang === "ar" ? "تم إرسال عرضك بنجاح!" : "Candidature envoyée avec succès !");
      loadCampaigns();
      setTimeout(() => setMsg(""), 3000);
    } else {
      const d = await res.json();
      alert(d.error || "Error");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">{t.campaigns.title}</h1>
          <p className="mt-1 text-slate-600">{t.campaigns.subtitle}</p>
        </div>

        <button
          onClick={() => {
            if (!user) return router.push("/auth?mode=login");
            if (user.role !== "BRAND" && user.role !== "ADMIN") {
              alert(lang === "ar" ? "فقط البراندات يمكنهم نشر حملات." : "Seules les marques peuvent publier.");
              return;
            }
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          {t.campaigns.postCampaign}
        </button>
      </div>

      {msg && (
        <div className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-100 p-4 text-sm font-bold text-emerald-800">
          <CheckCircle2 className="h-5 w-5" />
          {msg}
        </div>
      )}

      {/* Campaigns List */}
      <div className="mt-8 grid gap-5">
        {loading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
        ) : (
          campaigns.map((camp) => {
            const nicheLabel = NICHES.find((n) => n.id === camp.niche)?.[lang] || camp.niche;
            const typeLabel = CONTENT_TYPES.find((c) => c.id === camp.contentType)?.[lang] || camp.contentType;
            const alreadyApplied = user && camp.applications.some((a) => a.creatorId === user.id);

            return (
              <div
                key={camp.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                        <Megaphone className="h-3.5 w-3.5" />
                        {typeLabel}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                        {nicheLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                        <MapPin className="h-3.5 w-3.5" />
                        {camp.city}
                      </span>
                    </div>

                    <h2 className="mt-3 text-xl font-extrabold text-slate-900">{camp.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{camp.description}</p>

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                        <span>{camp.brand.companyName || camp.brand.name}</span>
                        {camp.brand.isVerified && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            {lang === "ar" ? "براند موثّق" : "Marque vérifiée"}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {camp.applications.length} {t.campaigns.applicants}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
                    <div className="rounded-2xl bg-emerald-50 px-4 py-2 text-center">
                      <div className="text-[11px] font-semibold text-emerald-700">{t.campaigns.budget}</div>
                      <div className="text-xl font-extrabold text-emerald-800">
                        {formatMAD(camp.budget, lang)}
                      </div>
                    </div>

                    {alreadyApplied ? (
                      <span className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600">
                        {lang === "ar" ? "✓ تم التقديم" : "✓ Candidature envoyée"}
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          if (!user) return router.push("/auth?mode=login");
                          if (user.role !== "CREATOR") {
                            alert(
                              lang === "ar"
                                ? "سجل الدخول بحساب مؤثر للتقديم على الحملات."
                                : "Connectez-vous en tant que créateur pour postuler."
                            );
                            return;
                          }
                          setProposedPrice(String(camp.budget));
                          setApplyTarget(camp);
                        }}
                        className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-600"
                      >
                        {t.campaigns.applyNow}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Campaign Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">{t.campaigns.createTitle}</h3>
              <button onClick={() => setShowCreate(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sector Campaign Templates Picker */}
            <div className="mt-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                {lang === "ar"
                  ? "قوالب حملات جاهزة حسب القطاع (اضغط لتعبئة الحملة في ثانية):"
                  : "Modèles de campagnes prêts par secteur (cliquez pour pré-remplir) :"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CAMPAIGN_TEMPLATES.map((tpl) => {
                  const active = selectedTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                          : "border-emerald-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                      }`}
                    >
                      <span>{tpl.icon}</span>
                      <span>{lang === "ar" ? tpl.labelAr : tpl.labelFr}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.campaignTitle}</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.description}</label>
                <textarea
                  required
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm leading-relaxed"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.niche}</label>
                  <select
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  >
                    {NICHES.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n[lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.contentType}</label>
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  >
                    {CONTENT_TYPES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c[lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.city}</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  >
                    <option value="المغرب كامل">{t.creators.allCities}</option>
                    {MOROCCAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.budget} (DH)</label>
                  <input
                    required
                    type="number"
                    min={100}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {t.campaigns.publish}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {applyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-extrabold text-slate-900">{t.campaigns.applyNow}</h3>
              <button onClick={() => setApplyTarget(null)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleApply} className="mt-4 space-y-4">
              <p className="text-sm font-bold text-slate-800">{applyTarget.title}</p>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.proposedPrice}</label>
                <input
                  required
                  type="number"
                  min={50}
                  value={proposedPrice}
                  onChange={(e) => setProposedPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">{t.campaigns.pitchLabel}</label>
                <textarea
                  required
                  rows={4}
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {t.campaigns.submitApplication}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
