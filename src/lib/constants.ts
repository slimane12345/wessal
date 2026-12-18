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
