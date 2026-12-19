"use client";

import React, { useState } from "react";
import { Sparkles, Wand2, ChevronDown, ChevronUp } from "lucide-react";
import { useLang } from "./LanguageProvider";

interface BriefGeneratorProps {
  packageTitle: string;
  onGenerate: (generatedBrief: string) => void;
}

type GoalKey = "SALES_COD" | "AWARENESS" | "REVIEW" | "PROMO";
type ToneKey = "DARIJA" | "ARABIC" | "FRENCH" | "MIX";

export function BriefGenerator({ packageTitle, onGenerate }: BriefGeneratorProps) {
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const [productName, setProductName] = useState("");
  const [goal, setGoal] = useState<GoalKey>("SALES_COD");
  const [tone, setTone] = useState<ToneKey>("DARIJA");
  const [keyBenefit, setKeyBenefit] = useState("");

  const buildBrief = () => {
    const prod = productName.trim() || (lang === "ar" ? "[اسم المنتج]" : "[Nom du produit]");
    const benefit =
      keyBenefit.trim() ||
      (lang === "ar"
        ? "جودة عالية ونتيجة واضحة من أول استعمال"
        : "Haute qualité et résultat visible rapidement");

    if (lang === "ar") {
      const goalMap: Record<GoalKey, { label: string; hook: string; cta: string }> = {
        SALES_COD: {
          label: "زيادة المبيعات المباشرة (إعلانات COD / Meta & TikTok Ads)",
          hook: `طرح المشكل اليومي بشكل عفوي في أول 3 ثوانٍ ثم تقديم "${prod}" كحل عملي سريع.`,
          cta: "الدعوة للطلب الآن مع التذكير بالتوصيل السريع لجميع المدن والدفع عند الاستلام (COD).",
        },
        AWARENESS: {
          label: "التعريف بالبراند وبناء الثقة",
          hook: `بداية مشوقة تشد الانتباه حول تجربة جديدة ومميزة مع "${prod}".`,
          cta: "الدعوة لمتابعة الحساب واكتشاف باقي منتجات البراند.",
        },
        REVIEW: {
          label: "مراجعة وتجربة صادقة (Unboxing & Review)",
          hook: `فتح العلبة (Unboxing) وإظهار الانطباع الأول الحقيقي عن "${prod}".`,
          cta: "تقييم صادق للمنتج وتشجيع المتابعين على تجربته.",
        },
        PROMO: {
          label: "الترويج لعرض خاص أو تخفيض محدود",
          hook: `لفت الانتباه فوراً للعرض الحصري على "${prod}" قبل انتهاء الكمية.`,
          cta: "حث المشاهد على الاستفادة من التخفيض اليوم والطلب عبر الرابط.",
        },
      };

      const toneMap: Record<ToneKey, string> = {
        DARIJA: "الدارجة المغربية العفوية والطبيعية (بدون تصنّع)",
        ARABIC: "العربية الفصحى السلسة والاحترافية",
        FRENCH: "الفرنسية الاحترافية والواضحة",
        MIX: "مزيج طبيعي بين الدارجة المغربية والفرنسية",
      };

      const g = goalMap[goal];
      return [
        `🎯 المنتج / الخدمة: ${prod} (${packageTitle})`,
        `📈 الهدف: ${g.label}`,
        `🗣️ الأسلوب واللغة: ${toneMap[tone]}`,
        ``,
        `🎬 هيكل الفيديو المقترح (مقاس عمودي 9:16 • مدة 30–45 ثانية):`,
        `1) الخطّاف (أول 3 ثوانٍ): ${g.hook}`,
        `2) العرض والتجربة: إظهار "${prod}" عن قرب في إضاءة طبيعية واضحة مع إبراز الميزة الأساسية: (${benefit}).`,
        `3) الدعوة لاتخاذ إجراء (CTA): ${g.cta}`,
        ``,
        `✅ ملاحظات الجودة: صوت نقي، إضاءة جيدة، وتصوير ثابت بدون موسيقى عليها حقوق نشر.`,
      ].join("\n");
    }

    const goalMapFr: Record<GoalKey, { label: string; hook: string; cta: string }> = {
      SALES_COD: {
        label: "Conversion directe (Meta / TikTok Ads COD)",
        hook: `Présenter le problème en 3 secondes puis introduire "${prod}" comme la solution idéale.`,
        cta: "Inciter à commander dès maintenant avec livraison rapide et paiement à la livraison (COD).",
      },
      AWARENESS: {
        label: "Notoriété & image de marque",
        hook: `Ouverture captivante autour de la découverte de "${prod}".`,
        cta: "Inviter l'audience à suivre la marque et découvrir la collection.",
      },
      REVIEW: {
        label: "Unboxing & Avis authentique",
        hook: `Unboxing propre et première impression sincère sur "${prod}".`,
        cta: "Partager un avis honnête et recommander le produit.",
      },
      PROMO: {
        label: "Offre spéciale / Promotion limitée",
        hook: `Mettre en avant l'offre exclusive sur "${prod}" dès les 3 premières secondes.`,
        cta: "Encourager à profiter de la remise avant rupture de stock.",
      },
    };

    const toneMapFr: Record<ToneKey, string> = {
      DARIJA: "Darija marocaine naturelle et spontanée",
      ARABIC: "Arabe moderne fluide",
      FRENCH: "Français professionnel et naturel",
      MIX: "Mix naturel Darija / Français",
    };

    const g = goalMapFr[goal];
    return [
      `🎯 Produit / Service : ${prod} (${packageTitle})`,
      `📈 Objectif : ${g.label}`,
      `🗣️ Langue & Ton : ${toneMapFr[tone]}`,
      ``,
      `🎬 Structure recommandée (Format vertical 9:16 • 30–45s) :`,
      `1) Hook (3 premières secondes) : ${g.hook}`,
      `2) Démonstration : gros plan sur "${prod}" en lumière naturelle en soulignant le point fort : (${benefit}).`,
      `3) Call-To-Action (CTA) : ${g.cta}`,
      ``,
      `✅ Qualité attendue : audio clair, bonne luminosité et vidéo prête pour les publicités.`,
    ].join("\n");
  };

  return (
    <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-start"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6D28D9] text-[#A3E635]">
            <Wand2 className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-[#0F172A]">
              {lang === "ar"
                ? "مساعد كتابة البريف الاحترافي (Brief Generator)"
                : "Générateur de Brief pro (Brief Generator)"}
            </div>
            <div className="text-[10px] font-medium text-slate-600">
              {lang === "ar"
                ? "اكتب اسم منتجك وسنجهّز لك سيناريو وطلب احترافي في ثانية"
                : "Indiquez votre produit pour générer un brief clair en 1 clic"}
            </div>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[#6D28D9]" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#6D28D9]" />
        )}
      </button>

      {open && (
        <div className="mt-3 space-y-2.5 border-t border-violet-200/70 pt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder={
                lang === "ar" ? "اسم المنتج (مثال: سيروم فيتامين C)" : "Nom du produit (ex: Sérum Vit C)"
              }
              className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#6D28D9] focus:outline-none"
            />
            <input
              type="text"
              value={keyBenefit}
              onChange={(e) => setKeyBenefit(e.target.value)}
              placeholder={
                lang === "ar"
                  ? "أهم ميزة أو عرض (مثال: توصيل مجاني -30%)"
                  : "Point fort / offre (ex: Livraison offerte)"
              }
              className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#6D28D9] focus:outline-none"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as GoalKey)}
              className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#6D28D9] focus:outline-none"
            >
              <option value="SALES_COD">
                {lang === "ar" ? "🎯 هدف: مبيعات مباشرة (COD Ads)" : "🎯 Objectif : Ventes COD Ads"}
              </option>
              <option value="REVIEW">
                {lang === "ar" ? "📦 هدف: مراجعة وتجربة (Unboxing)" : "📦 Objectif : Unboxing & Avis"}
              </option>
              <option value="PROMO">
                {lang === "ar" ? "🔥 هدف: عرض وتخفيض محدود" : "🔥 Objectif : Offre & Promo"}
              </option>
              <option value="AWARENESS">
                {lang === "ar" ? "✨ هدف: تعريف بالبراند" : "✨ Objectif : Notoriété Marque"}
              </option>
            </select>

            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as ToneKey)}
              className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#6D28D9] focus:outline-none"
            >
              <option value="DARIJA">
                {lang === "ar" ? "🗣️ دارجة مغربية عفوية" : "🗣️ Darija marocaine naturelle"}
              </option>
              <option value="MIX">
                {lang === "ar" ? "🗣️ مزيج دارجة + فرنسية" : "🗣️ Mix Darija + Français"}
              </option>
              <option value="ARABIC">
                {lang === "ar" ? "🗣️ عربية فصحى سلسة" : "🗣️ Arabe moderne fluide"}
              </option>
              <option value="FRENCH">
                {lang === "ar" ? "🗣️ فرنسية احترافية" : "🗣️ Français professionnel"}
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              onGenerate(buildBrief());
              setOpen(false);
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6D28D9] py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-violet-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#A3E635]" />
            {lang === "ar" ? "توليد البريف الاحترافي الآن ⚡" : "Générer le brief pro maintenant ⚡"}
          </button>
        </div>
      )}
    </div>
  );
}
