export const MOROCCAN_CITIES = [
  "Casablanca",
  "Rabat",
  "Marrakech",
  "Tanger",
  "Agadir",
  "Fes",
  "Meknes",
  "Oujda",
  "Kenitra",
  "Tetouan",
  "Mohammedia",
];

export const NICHES = [
  { id: "Beauty", ar: "التجميل والعناية", fr: "Beauté & Skincare" },
  { id: "E-commerce", ar: "التجارة الإلكترونية (COD)", fr: "E-commerce & COD" },
  { id: "Tech", ar: "التقنية والإلكترونيات", fr: "Tech & Gadgets" },
  { id: "Fashion", ar: "الموضة والأزياء", fr: "Mode & Fashion" },
  { id: "Food", ar: "الطبخ والمطاعم", fr: "Food & Resto" },
  { id: "Fitness", ar: "الرياضة والصحة", fr: "Fitness & Santé" },
  { id: "Lifestyle", ar: "لايف ستايل", fr: "Lifestyle" },
];

export const CONTENT_TYPES = [
  { id: "UGC_VIDEO", ar: "فيديو UGC إعلاني", fr: "Vidéo UGC Ads" },
  { id: "TIKTOK", ar: "فيديو TikTok", fr: "Vidéo TikTok" },
  { id: "INSTAGRAM", ar: "ريلز / بوست Instagram", fr: "Reel / Post Instagram" },
  { id: "STORY", ar: "ستوريات مع رابط", fr: "Stories avec lien" },
  { id: "YOUTUBE", ar: "مراجعة YouTube", fr: "Review YouTube" },
];

export const USAGE_RIGHTS_OPTIONS = [
  {
    id: "ORGANIC_ONLY",
    multiplier: 0,
    ar: "استخدام عضوي فقط (Organic)",
    fr: "Usage organique uniquement",
    descAr: "نشر على حسابات البراند بدون إعلانات ممولة — مشمول مجاناً",
    descFr: "Publication sur vos réseaux sans publicité payante — inclus",
  },
  {
    id: "PAID_ADS_3M",
    multiplier: 0.2,
    ar: "حقوق إعلانات ممولة (3 أشهر)",
    fr: "Droits Publicité Payante (3 mois)",
    descAr: "تشغيل الفيديو في Meta Ads و TikTok Ads لمدة 3 أشهر (+20%)",
    descFr: "Diffusion sur Meta & TikTok Ads pendant 3 mois (+20%)",
  },
  {
    id: "PAID_ADS_12M",
    multiplier: 0.4,
    ar: "حقوق إعلانات ممولة (سنة كاملة)",
    fr: "Droits Publicité Payante (12 mois)",
    descAr: "ترخيص إعلاني شامل على جميع المنصات لمدة 12 شهراً (+40%)",
    descFr: "Licence publicitaire complète sur tous les canaux pendant 1 an (+40%)",
  },
  {
    id: "PERPETUAL_BUYOUT",
    multiplier: 0.7,
    ar: "ملكية وحقوق مفتوحة مدى الحياة",
    fr: "Cession complète à vie (Buyout)",
    descAr: "استخدام وتعديل وإعلانات مفتوحة بدون قيود زمنية (+70%)",
    descFr: "Utilisation, montage et publicité illimités à vie (+70%)",
  },
] as const;

export function getUsageRightsOption(id?: string | null) {
  return (
    USAGE_RIGHTS_OPTIONS.find((opt) => opt.id === id) || USAGE_RIGHTS_OPTIONS[0]
  );
}

export function formatMAD(amount: number, lang: "ar" | "fr" = "ar"): string {
  const formatted = new Intl.NumberFormat("fr-MA", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return lang === "ar" ? `${formatted} درهم` : `${formatted} DH`;
}

export function formatFollowers(count: number): string {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}
