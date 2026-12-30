"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Mail,
  Send,
  Users,
  Video,
  Building2,
  AlertCircle,
  Search,
  Sparkles,
  CheckCircle2,
  XCircle,
  FlaskConical,
  Bell,
  Eye,
  CheckSquare,
  Square,
} from "lucide-react";

interface RecipientItem {
  id: string;
  name: string;
  email: string;
  role: "BRAND" | "CREATOR";
  city: string | null;
  companyName: string | null;
  isVerified: boolean;
  hasAvatar: boolean;
  portfolioCount: number;
  packagesCount: number;
  isIncompleteCreator: boolean;
  createdAt: string;
}

type AudienceType = "ALL" | "CREATORS" | "BRANDS" | "INCOMPLETE_CREATORS" | "SELECTED";

const TEMPLATES = [
  {
    id: "complete_profile",
    label: "🎬 تذكير المؤثرين بإكمال الملف والباقة",
    audience: "INCOMPLETE_CREATORS" as AudienceType,
    subject: "{name}، أكمل ملفك على وصال لتبدأ استقبال طلبات البراندات 🚀",
    headline: "مرحباً {name}، فرصتك مع البراندات قريبة!",
    body: `لاحظنا أن ملفك على منصة وصال (WESSAL) لم يكتمل بعد (الصورة الشخصية، فيديو في البورتفوليو، أو باقة الخدمة).

البراندات حالياً تتصفح قائمة صناع المحتوى وتختار فقط الملفات الجاهزة التي تحتوي على فيديوهات وباقات واضحة.

أضفنا لك صفحة سريعة ومبسطة تجهّز بها ملفك بالكامل في أقل من دقيقتين 👇`,
    ctaText: "أكمل ملفي الشخصي الآن",
    ctaUrl: "https://wessall.online/onboarding",
  },
  {
    id: "brand_offer",
    label: "🏢 عرض خاص للبراندات والمتاجر",
    audience: "BRANDS" as AudienceType,
    subject: "عرض خاص لبراندك على وصال: صناع محتوى UGC جاهزون لإعلاناتك ✨",
    headline: "مرحباً {name}، ضاعف مبيعاتك بفيديوهات UGC احترافية!",
    body: `صناع محتوى UGC جدد ومبدعون من مختلف مدن المغرب انضموا الآن إلى منصة وصال لتصوير فيديوهات إعلانية عالية التحويل لمنتجاتك.

✔ أسعار شفافة بالدرهم المغربي
✔ حماية مالية كاملة عبر الضمان (Escrow)
✔ فيديوهات جاهزة لـ Meta Ads و TikTok Ads

تصفّح المواهب الآن وابدأ أول تعاون لك بكل ثقة.`,
    ctaText: "تصفّح صناع المحتوى الآن",
    ctaUrl: "https://wessall.online/creators",
  },
  {
    id: "founding_creators",
    label: "👑 إعلان المبدعين المؤسسين (0% عمولة)",
    audience: "CREATORS" as AudienceType,
    subject: "{name}، استفد من عمولة 0% ضمن المبدعين المؤسسين في وصال 👑",
    headline: "فرصة حصرية لأوائل صناع المحتوى على وصال!",
    body: `بصفتك من أوائل صناع المحتوى المسجلين على وصال، يمكنك الاستفادة من امتيازات برنامج WESSAL Founding Creators:

• عمولة 0% على أول 3 طلبات مكتملة
• شارة Founding Creator في ملفك
• أولوية الظهور في نتائج البحث والصفحة الرئيسية
• بدون أي حصرية — حرية كاملة في تسعير خدماتك

تأكد من رفع صورتك وفيديوهاتك وإنشاء باقتك الأولى لتتصدر القائمة!`,
    ctaText: "تجهيز ملفي والظهور في المقدمة",
    ctaUrl: "https://wessall.online/onboarding",
  },
];

interface AdminEmailCampaignsTabProps {
  onNotify: (msg: string) => void;
}

export default function AdminEmailCampaignsTab({ onNotify }: AdminEmailCampaignsTabProps) {
  const [recipients, setRecipients] = useState<RecipientItem[]>([]);
  const [smtpConfigured, setSmtpConfigured] = useState(true);
  const [adminEmail, setAdminEmail] = useState("");
  const [loading, setLoading] = useState(true);

  const [audience, setAudience] = useState<AudienceType>("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "CREATOR" | "BRAND">("ALL");

  const [subject, setSubject] = useState("");
  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [ctaUrl, setCtaUrl] = useState("https://wessall.online/");
  const [alsoNotify, setAlsoNotify] = useState(true);

  const [sendingTest, setSendingTest] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    isTest?: boolean;
    sentCount: number;
    failedCount: number;
    recipientsCount: number;
    notifiedCount?: number;
    failedEmails?: string[];
    devMode?: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/email-campaign")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.recipients)) setRecipients(d.recipients);
        if (typeof d.smtpConfigured === "boolean") setSmtpConfigured(d.smtpConfigured);
        if (d.adminEmail) setAdminEmail(d.adminEmail);
      })
      .catch(() => setErrorMsg("تعذر تحميل قائمة المسجلين"))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const creators = recipients.filter((r) => r.role === "CREATOR").length;
    const brands = recipients.filter((r) => r.role === "BRAND").length;
    const incompleteCreators = recipients.filter((r) => r.isIncompleteCreator).length;
    return {
      ALL: recipients.length,
      CREATORS: creators,
      BRANDS: brands,
      INCOMPLETE_CREATORS: incompleteCreators,
      SELECTED: selectedIds.length,
    };
  }, [recipients, selectedIds.length]);

  const filteredList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return recipients.filter((r) => {
      if (roleFilter !== "ALL" && r.role !== roleFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.city || "").toLowerCase().includes(q) ||
        (r.companyName || "").toLowerCase().includes(q)
      );
    });
  }, [recipients, searchTerm, roleFilter]);

  const targetCount = counts[audience];

  const toggleUser = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    const ids = filteredList.map((r) => r.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const clearSelection = () => setSelectedIds([]);

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setAudience(tpl.audience);
    setSubject(tpl.subject);
    setHeadline(tpl.headline);
    setBody(tpl.body);
    setCtaText(tpl.ctaText);
    setCtaUrl(tpl.ctaUrl);
    setResultSummary(null);
    setErrorMsg("");
  };

  const handleSend = async (isTest: boolean) => {
    setErrorMsg("");
    setResultSummary(null);

    if (!subject.trim() || !body.trim()) {
      setErrorMsg("يرجى كتابة موضوع الرسالة ونص العرض أولاً.");
      return;
    }

    if (!isTest) {
      if (targetCount === 0) {
        setErrorMsg("لا يوجد أي مستلم محدد في الجمهور المختار.");
        return;
      }
      const confirmed = window.confirm(
        `هل أنت متأكد من إرسال هذه الرسالة إلى ${targetCount} شخص${
          alsoNotify ? " (بريد إلكتروني + إشعار داخل المنصة)" : " (بريد إلكتروني فقط)"
        }؟`
      );
      if (!confirmed) return;
    }

    if (isTest) setSendingTest(true);
    else setSendingCampaign(true);

    try {
      const res = await fetch("/api/admin/email-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          selectedUserIds: selectedIds,
          subject: subject.trim(),
          headline: headline.trim(),
          body: body.trim(),
          ctaText: ctaText.trim(),
          ctaUrl: ctaUrl.trim(),
          sendTestToAdmin: isTest,
          alsoNotify: isTest ? false : alsoNotify,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "فشل إرسال الرسالة");
        return;
      }
      setResultSummary(data);
      onNotify(
        isTest
          ? `تم إرسال النسخة التجريبية إلى ${data.adminEmail}`
          : `تم إرسال الحملة إلى ${data.sentCount} من أصل ${data.recipientsCount} مستلم!`
      );
    } catch {
      setErrorMsg("حدث خطأ في الاتصال بالخادم.");
    } finally {
      setSendingTest(false);
      setSendingCampaign(false);
    }
  };

  const previewName = "أمين";
  const previewSubject = (subject || "موضوع الحملة سيظهر هنا").replace(/\{name\}/gi, previewName);
  const previewHeadline = (headline || "").replace(/\{name\}/gi, previewName);
  const previewBody = (body || "نص الرسالة الترويجية أو العرض الخاص سيظهر هنا...").replace(
    /\{name\}/gi,
    previewName
  );

  if (loading) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-bold text-slate-500">
        جاري تحميل قائمة المسجلين المؤكدين...
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {!smtpConfigured && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <strong>تنبيه:</strong> إعدادات البريد (`SMTP_USER` / `SMTP_PASS`) غير مفعلة في البيئة الحالية، لذا سيتم تشغيل الإرسال في وضع التجربة (Dev Mode). على Vercel الإنتاجي ستُرسل الرسائل فعلياً عبر Gmail SMTP.
          </div>
        </div>
      )}

      {/* Templates Bar */}
      <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-lime-50/40 p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#6D28D9]">
          <Sparkles className="h-4 w-4" />
          قوالب جاهزة بنقرة واحدة (يمكنك تعديلها بحرية):
        </div>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs transition hover:border-[#6D28D9] hover:bg-violet-50 hover:text-[#6D28D9]"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT: Audience + Composer */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Audience Picker */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Users className="h-5 w-5 text-[#6D28D9]" />
              1. اختر المستلمين (الحسابات المؤكدة بالبريد فقط)
            </h3>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { id: "ALL" as AudienceType, label: "الكل", sub: "مؤثرين + براندات", icon: Users, count: counts.ALL },
                { id: "CREATORS" as AudienceType, label: "المؤثرون فقط", sub: "جميع صناع المحتوى", icon: Video, count: counts.CREATORS },
                { id: "BRANDS" as AudienceType, label: "البراندات فقط", sub: "أصحاب المتاجر والعلامات", icon: Building2, count: counts.BRANDS },
                { id: "INCOMPLETE_CREATORS" as AudienceType, label: "ملفات غير مكتملة", sub: "مؤثر بدون صورة/فيديو/باقة", icon: AlertCircle, count: counts.INCOMPLETE_CREATORS },
                { id: "SELECTED" as AudienceType, label: "أشخاص معينون", sub: "اختر بالاسم أو الإيميل", icon: CheckSquare, count: counts.SELECTED },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = audience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAudience(opt.id)}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-start transition ${
                      active
                        ? "border-[#6D28D9] bg-violet-50 ring-1 ring-[#6D28D9]"
                        : "border-slate-200 bg-slate-50/70 hover:border-violet-300"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon className={`h-4 w-4 ${active ? "text-[#6D28D9]" : "text-slate-500"}`} />
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                          active ? "bg-[#6D28D9] text-white" : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {opt.count}
                      </span>
                    </div>
                    <div className="mt-2 text-xs font-extrabold text-slate-900">{opt.label}</div>
                    <div className="text-[10px] text-slate-500">{opt.sub}</div>
                  </button>
                );
              })}
            </div>

            {/* Individual Recipient Selector */}
            {audience === "SELECTED" && (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="ابحث بالاسم أو البريد أو المدينة..."
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-9 pl-3 text-xs focus:border-[#6D28D9] focus:outline-none"
                    />
                  </div>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                  >
                    <option value="ALL">الكل</option>
                    <option value="CREATOR">مؤثرون</option>
                    <option value="BRAND">براندات</option>
                  </select>
                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold text-white hover:bg-slate-800"
                  >
                    تحديد الظاهرين
                  </button>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                  >
                    إلغاء الكل
                  </button>
                </div>

                <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pl-1">
                  {filteredList.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      لا توجد نتائج مطابقة للبحث.
                    </div>
                  ) : (
                    filteredList.map((r) => {
                      const checked = selectedIds.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleUser(r.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-start transition ${
                            checked
                              ? "border-[#6D28D9] bg-violet-50/80"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {checked ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-300" />
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-xs font-extrabold text-slate-900">
                                  {r.name}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                    r.role === "CREATOR"
                                      ? "bg-violet-100 text-[#6D28D9]"
                                      : "bg-emerald-100 text-emerald-800"
                                  }`}
                                >
                                  {r.role === "CREATOR" ? "مؤثر" : "براند"}
                                </span>
                                {r.isIncompleteCreator && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">
                                    ملف ناقص
                                  </span>
                                )}
                              </div>
                              <div className="truncate font-mono text-[11px] text-slate-500">
                                {r.email}
                              </div>
                            </div>
                          </div>
                          {r.city && (
                            <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                              {r.city}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. Email Composer */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Mail className="h-5 w-5 text-[#6D28D9]" />
              2. محتوى الرسالة أو العرض
            </h3>
            <p className="mt-1 text-[11px] text-slate-500">
              يمكنك كتابة <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[#6D28D9]">{"{name}"}</code> وسيتم استبدالها تلقائياً باسم كل مستلم!
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  موضوع البريد الإلكتروني (Subject) *
                </label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مثال: عرض خاص لمستخدمي وصال — خصم أو ميزة حصرية!"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold focus:border-[#6D28D9] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  العنوان الرئيسي داخل الرسالة (اختياري)
                </label>
                <input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="مثال: مرحباً {name}، لدينا خبر رائع لك!"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  نص الرسالة / تفاصيل العرض *
                </label>
                <textarea
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="اكتب رسالتك هنا بكل وضوح..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#6D28D9] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    نص الزر داخل الرسالة (اختياري)
                  </label>
                  <input
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    placeholder="مثال: اكتشف العرض الآن"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    رابط الزر (يجب أن يبدأ بـ https://)
                  </label>
                  <input
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder="https://wessall.online/onboarding"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-violet-200 bg-violet-50/50 px-3.5 py-3 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={alsoNotify}
                  onChange={(e) => setAlsoNotify(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#6D28D9]"
                />
                <Bell className="h-4 w-4 text-[#6D28D9]" />
                إرسال إشعار داخل المنصة وتنبيه Push على الهاتف لنفس الأشخاص أيضاً
              </label>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
                  {errorMsg}
                </div>
              )}

              {resultSummary && (
                <div
                  className={`rounded-2xl border p-4 text-xs ${
                    resultSummary.failedCount > 0
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-emerald-200 bg-emerald-50 text-emerald-900"
                  }`}
                >
                  <div className="flex items-center gap-2 font-extrabold">
                    {resultSummary.failedCount > 0 ? (
                      <XCircle className="h-4 w-4 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    )}
                    {resultSummary.isTest
                      ? `تم إرسال النسخة التجريبية بنجاح إلى بريدك (${adminEmail})`
                      : `تمت العملية: أُرسل ${resultSummary.sentCount} من أصل ${resultSummary.recipientsCount} بريد إلكتروني${
                          resultSummary.notifiedCount
                            ? ` + ${resultSummary.notifiedCount} إشعار داخل المنصة`
                            : ""
                        }${resultSummary.failedCount > 0 ? ` • فشل: ${resultSummary.failedCount}` : ""}`}
                  </div>
                  {resultSummary.devMode && (
                    <div className="mt-1 text-[11px] font-semibold">
                      (تم التشغيل في وضع التطوير المحلي لأن SMTP غير مفعّل هنا)
                    </div>
                  )}
                  {resultSummary.failedEmails && resultSummary.failedEmails.length > 0 && (
                    <div className="mt-1.5 font-mono text-[10px]">
                      فشل الإرسال إلى: {resultSummary.failedEmails.join(", ")}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                <button
                  type="button"
                  disabled={sendingTest || sendingCampaign}
                  onClick={() => handleSend(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-extrabold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <FlaskConical className="h-4 w-4 text-[#6D28D9]" />
                  {sendingTest ? "جاري الإرسال..." : "إرسال تجربة لبريدي أولاً"}
                </button>
                <button
                  type="button"
                  disabled={sendingCampaign || sendingTest || targetCount === 0}
                  onClick={() => handleSend(false)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-violet-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4 text-[#A3E635]" />
                  {sendingCampaign
                    ? "جاري إرسال الحملة..."
                    : `إرسال الحملة الآن (${targetCount} مستلم)`}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Live Email Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <Eye className="h-4 w-4 text-[#6D28D9]" />
                معاينة البريد كما سيظهر للمستلم
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                مثال: {previewName}
              </span>
            </div>

            <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px]">
              <div>
                <span className="font-bold text-slate-500">الموضوع: </span>
                <span className="font-extrabold text-slate-900">{previewSubject}</span>
              </div>
              <div className="mt-0.5">
                <span className="font-bold text-slate-500">المستلمون: </span>
                <span className="font-extrabold text-[#6D28D9]">{targetCount} حساب مؤكد</span>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="bg-gradient-to-br from-[#0F172A] via-[#3B0764] to-[#6D28D9] p-5 text-center text-white">
                <div className="text-lg font-black">WESSAL | وصال</div>
                <div className="mt-1 text-[11px] font-bold text-[#A3E635]">
                  كنربطو الإبداع بالفرص • wessall.online
                </div>
              </div>
              <div className="space-y-3 p-5 text-start">
                {previewHeadline && (
                  <h4 className="text-base font-extrabold text-slate-900">{previewHeadline}</h4>
                )}
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                  {previewBody}
                </p>
                {ctaText.trim() && ctaUrl.trim() && (
                  <div className="pt-2 text-center">
                    <span className="inline-block rounded-xl bg-[#6D28D9] px-5 py-2.5 text-xs font-extrabold text-white">
                      {ctaText}
                    </span>
                  </div>
                )}
              </div>
              <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-center text-[10px] text-slate-500">
                وصلتك هذه الرسالة لأنك مسجل في منصة <strong>وصال (wessall.online)</strong>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
