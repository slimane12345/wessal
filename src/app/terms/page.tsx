"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

export default function TermsPage() {
  const { lang } = useLang();

  const sections =
    lang === "ar"
      ? [
          {
            title: "1. تعريف المنصة ونطاق الخدمة",
            body: "منصة وصال (Wessal.ma) هي وسيط رقمي مغربي يربط العلامات التجارية ومتاجر التجارة الإلكترونية بصناع محتوى UGC والميكرو-مؤثرين في المغرب لإنجاز محتوى إعلاني وتسويقي بنظام الدفع المضمون (Escrow) بالدرهم المغربي.",
          },
          {
            title: "2. نظام الضمان المالي (Escrow) والعمولة",
            body: "عند حجز خدمة أو قبول عرض في حملة، يُحجز المبلغ بالكامل في حساب الضمان داخل وصال ولا يُحوَّل إلى صانع المحتوى إلا بعد تسليم العمل ومصادقة البراند عليه. لا يدفع البراند أي رسوم إضافية فوق سعر الخدمة، وتقتطع المنصة عمولة شفافة قدرها 10% من مستحقات صانع المحتوى عند إتمام الطلب بنجاح.",
          },
          {
            title: "3. شحن المحفظة وسحب الأرباح",
            body: "تتم عمليات شحن المحفظة عبر التحويل البنكي المغربي وتخضع لمراجعة ومصادقة الإدارة بعد التحقق من الوصل. يمكن لصناع المحتوى سحب أرباحهم المتاحة عبر التحويل البنكي (RIB) أو نقداً عبر وكالات التحويل (Wafacash / Cash Plus) بعد التحقق من البيانات.",
          },
          {
            title: "4. حقوق استخدام المحتوى (UGC)",
            body: "بمجرد مصادقة البراند على التسليم وإطلاق الدفع، يحصل البراند على حق استخدام الفيديو أو المحتوى المسلم في حملاته الإعلانية والتسويقية الرقمية، ما لم يُتفق كتابياً داخل محادثة الطلب على شروط إضافية.",
          },
          {
            title: "5. النزاعات والإلغاء",
            body: "يمكن إلغاء الطلب واسترجاع المبلغ بالكامل تلقائياً ما دام في حالة (قيد الانتظار). في حال وجود خلاف بعد التسليم، يحق للبراند فتح نزاع لتتدخل إدارة وصال وتراجع المحادثات والملفات المسلمة داخل المنصة للفصل العادل بين الطرفين. يُمنع منعاً باتاً التعامل المالي خارج المنصة لضمان حماية الطرفين.",
          },
        ]
      : [
          {
            title: "1. Objet de la plateforme",
            body: "Wessal.ma est une plateforme marocaine de mise en relation entre marques / e-commerçants et créateurs UGC & micro-influenceurs, sécurisée par un système de paiement Escrow en Dirhams marocains (MAD).",
          },
          {
            title: "2. Paiement Escrow & Commission (10%)",
            body: "Lors de la réservation d'un pack ou de l'acceptation d'une offre de campagne, le montant est bloqué en garantie (Escrow). Il n'est libéré au créateur qu'après livraison et validation par la marque. Wessal prélève une commission transparente de 10% uniquement à la réussite de la mission.",
          },
          {
            title: "3. Recharge du portefeuille & Retraits",
            body: "Les recharges par virement bancaire marocain sont créditées après vérification du reçu par l'administration. Les créateurs peuvent retirer leurs gains disponibles par virement RIB ou en espèces (Wafacash / Cash Plus).",
          },
          {
            title: "4. Droits d'utilisation du contenu UGC",
            body: "Dès validation de la livraison et libération du paiement, la marque obtient les droits d'exploitation publicitaire digitale du contenu livré, sauf accord différent consigné dans la messagerie de la commande.",
          },
          {
            title: "5. Litiges & Annulations",
            body: "Une commande en attente peut être annulée avec remboursement immédiat dans le portefeuille. En cas de désaccord après livraison, la marque peut ouvrir un litige : l'administration Wessal arbitre sur la base des échanges et livrables archivés sur la plateforme.",
          },
        ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {lang === "ar" ? "الشروط والأحكام" : "Conditions Générales d'Utilisation"}
            </h1>
            <p className="text-xs text-slate-500">
              {lang === "ar" ? "آخر تحديث: ديسمبر 2026" : "Dernière mise à jour : Décembre 2026"}
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {sections.map((s, idx) => (
            <div key={idx} className="border-b border-slate-100 pb-5 last:border-0 last:pb-0">
              <h2 className="text-base font-extrabold text-slate-900">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline"
          >
            <ArrowRight className="h-4 w-4" />
            {lang === "ar" ? "العودة للرئيسية" : "Retour à l'accueil"}
          </Link>
        </div>
      </div>
    </div>
  );
}
