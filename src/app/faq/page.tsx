"use client";

import React, { useState } from "react";
import Link from "next/link";
import { HelpCircle, ChevronDown } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

export default function FaqPage() {
  const { lang } = useLang();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items =
    lang === "ar"
      ? [
          {
            q: "كيف يضمن نظام Escrow حقي كبراند أو كصانع محتوى؟",
            a: "عند حجز باقة، يُحجز المبلغ بأمان داخل وصال. صانع المحتوى يبدأ التصوير وهو متأكد أن المال موجود ومضمون، والبراند لا يُطلق الدفع إلا بعد استلام الفيديو ومراجعته والمصادقة عليه.",
          },
          {
            q: "كيف أشحن محفظتي كبراند في المغرب؟",
            a: "من لوحة التحكم اضغط على (شحن المحفظة)، قم بتحويل بنكي (CIH، التجاري وفا بنك، BMCE...) إلى حساب وصال البنكي، ثم أرفق صورة وصل التحويل ليصادق عليه الأدمن ويُضاف الرصيد لمحفظتك.",
          },
          {
            q: "كيف أسحب أرباحي كصانع محتوى؟",
            a: "فور مصادقة البراند على العمل، ينتقل صافي ربحك (90%) إلى رصيدك المتاح. يمكنك طلب سحبه في أي وقت عبر التحويل البنكي (RIB) أو نقداً عبر Wafacash / Cash Plus.",
          },
          {
            q: "كيف أحصل على شارة التوثيق (حساب موثّق)؟",
            a: "من لوحة التحكم ← تبويب (الملف الشخصي والبورتفوليو) ← اضغط (تقديم طلب التوثيق)، ضع رمز التحقق في بايو حسابك، وارفع صورة البطاقة الوطنية (CIN) بسرية تامة ليراجعها الأدمن ويوثّق حسابك.",
          },
          {
            q: "كم تبلغ عمولة منصة وصال؟",
            a: "العمولة شفافة وبسيطة: 10% فقط تُقتطع من مستحقات صانع المحتوى عند نجاح الطلب وإكماله. التسجيل وتصفح المنصة مجاني 100%.",
          },
        ]
      : [
          {
            q: "Comment le système Escrow protège-t-il les marques et les créateurs ?",
            a: "Lors d'une commande, le montant est bloqué en sécurité chez Wessal. Le créateur filme avec la certitude d'être payé, et la marque ne libère les fonds qu'après réception et validation de la vidéo.",
          },
          {
            q: "Comment recharger mon portefeuille en tant que Marque au Maroc ?",
            a: "Depuis votre tableau de bord, cliquez sur 'Recharger', effectuez un virement bancaire marocain (CIH, Attijariwafa, BMCE...) et joignez la photo du reçu pour validation rapide par l'admin.",
          },
          {
            q: "Comment retirer mes gains en tant que Créateur ?",
            a: "Dès validation par la marque, votre gain net (90%) est crédité sur votre solde disponible. Vous pouvez demander un retrait par virement bancaire (RIB) ou en espèces (Wafacash / Cash Plus).",
          },
          {
            q: "Comment obtenir le badge Vérifié ?",
            a: "Depuis Tableau de bord > Profil & Portfolio > Demander la vérification : placez votre code unique dans votre bio sociale et téléversez votre CIN en toute confidentialité pour validation par l'équipe Wessal.",
          },
          {
            q: "Quelle est la commission de Wessal ?",
            a: "Wessal applique une commission transparente de 10% prélevée uniquement sur les gains du créateur à la réussite de la commande. L'inscription est 100% gratuite.",
          },
        ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <HelpCircle className="h-6 w-6" />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          {lang === "ar" ? "الأسئلة الشائعة (FAQ)" : "Questions Fréquentes (FAQ)"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {lang === "ar"
            ? "كل ما تحتاج معرفته حول العمل، الضمان المالي، والسحب على منصة وصال"
            : "Tout savoir sur l'Escrow, les retraits et le fonctionnement de Wessal"}
        </p>
      </div>

      <div className="mt-8 space-y-3">
        {items.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start font-extrabold text-slate-900 hover:bg-slate-50"
              >
                <span className="text-sm sm:text-base">{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                    open ? "rotate-180 text-emerald-600" : ""
                  }`}
                />
              </button>
              {open && (
                <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <p className="text-sm font-bold text-emerald-950">
          {lang === "ar"
            ? "لديك سؤال آخر؟ فريق الدعم جاهز لمساعدتك!"
            : "Une autre question ? Notre équipe support est là pour vous !"}
        </p>
        <Link
          href="/dashboard"
          className="mt-3 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
        >
          {lang === "ar" ? "راسل الدعم الفني من لوحة التحكم" : "Contacter le support"}
        </Link>
      </div>
    </div>
  );
}
