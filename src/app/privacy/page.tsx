"use client";

import React from "react";
import Link from "next/link";
import { Lock, ArrowRight } from "lucide-react";
import { useLang } from "@/components/LanguageProvider";

export default function PrivacyPage() {
  const { lang } = useLang();

  const sections =
    lang === "ar"
      ? [
          {
            title: "1. حماية المعطيات الشخصية (القانون 09-08)",
            body: "تلتزم منصة وصال بحماية خصوصية ومعطيات جميع مستخدميها من علامات تجارية وصناع محتوى وفقاً لمقتضيات القانون المغربي رقم 09-08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي.",
          },
          {
            title: "2. المعطيات التي نجمعها",
            body: "نجمع فقط المعطيات الضرورية لتشغيل المنصة بأمان: الاسم الكامل، البريد الإلكتروني، المدينة، رقم الهاتف (واتساب)، معلومات الحساب البنكي (RIB) لغرض تحويل الأرباح، وروابط حسابات التواصل الاجتماعي.",
          },
          {
            title: "3. سرية وثائق التوثيق (البطاقة الوطنية CIN)",
            body: "تُحفظ صور البطاقة الوطنية (CIN) ولقطات الإحصائيات ومرفقات الدعم الفني في مساحة تخزين خاصة ومحمية لا يمكن لأي مستخدم أو جهة خارجية الوصول إليها، وتُستخدم حصراً من طرف إدارة وصال للتحقق من الهوية ومنع الاحتيال.",
          },
          {
            title: "4. أمن الحسابات وملفات تعريف الارتباط (Cookies)",
            body: "يتم تشفير كلمات المرور باستخدام خوارزمية bcrypt، وتُوقَّع جلسات الدخول بتوقيع رقمي آمن داخل كوكيز محمية (HttpOnly) لمنع سرقة الجلسات.",
          },
          {
            title: "5. حقوقك في التعديل والحذف",
            body: "يحق لك في أي وقت تعديل بيانات ملفك الشخصي من لوحة التحكم، أو مراسلة فريق الدعم الفني لطلب حذف حسابك ومعطياتك نهائياً بعد إتمام جميع الطلبات الجارية.",
          },
        ]
      : [
          {
            title: "1. Protection des données personnelles (Loi 09-08)",
            body: "Wessal.ma s'engage à protéger les données personnelles de ses utilisateurs conformément à la loi marocaine n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel.",
          },
          {
            title: "2. Données collectées",
            body: "Nous collectons uniquement les données nécessaires au bon fonctionnement du service : nom complet, e-mail, ville, téléphone (WhatsApp), coordonnées bancaires (RIB) pour les retraits et liens de réseaux sociaux.",
          },
          {
            title: "3. Confidentialité des documents KYC (CIN)",
            body: "Les copies de Carte Nationale (CIN), captures statistiques et pièces jointes du support sont stockées dans un espace privé sécurisé, strictement accessible uniquement à l'administration Wessal à des fins de vérification d'identité et de lutte contre la fraude.",
          },
          {
            title: "4. Sécurité & Cookies",
            body: "Les mots de passe sont chiffrés via bcrypt et les sessions sont protégées par signature cryptographique HMAC dans des cookies HttpOnly sécurisés.",
          },
          {
            title: "5. Vos droits d'accès et de suppression",
            body: "Vous pouvez modifier vos informations à tout moment depuis votre tableau de bord ou contacter le support pour demander la suppression définitive de votre compte une fois vos commandes terminées.",
          },
        ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {lang === "ar" ? "سياسة الخصوصية" : "Politique de Confidentialité"}
            </h1>
            <p className="text-xs text-slate-500">
              {lang === "ar" ? "متوافقة مع القانون المغربي 09-08" : "Conforme à la loi marocaine 09-08"}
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
