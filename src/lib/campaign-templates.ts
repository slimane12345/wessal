export interface CampaignTemplate {
  id: string;
  niche: string;
  icon: string;
  labelAr: string;
  labelFr: string;
  contentType: string;
  suggestedBudget: number;
  titleAr: string;
  titleFr: string;
  descriptionAr: string;
  descriptionFr: string;
}

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: "ecom-cod",
    niche: "E-commerce",
    icon: "🛒",
    labelAr: "تجارة إلكترونية (COD)",
    labelFr: "E-commerce (COD)",
    contentType: "UGC_VIDEO",
    suggestedBudget: 500,
    titleAr: "فيديو UGC إعلاني عالي التحويل لمتجر إلكتروني (بالدارجة)",
    titleFr: "Vidéo UGC Ads haute conversion E-commerce (Darija)",
    descriptionAr:
      "نبحث عن صانع محتوى UGC لتصوير فيديو إعلاني عمودي (9:16) مدته 30–45 ثانية بالدارجة المغربية لإعلانات Facebook و TikTok:\n• أول 3 ثوانٍ (Hook): طرح المشكل الذي يحله المنتج بشكل طبيعي.\n• الشرح والتجربة: إظهار المنتج عن قرب وتجربته فعلياً.\n• الخاتمة (CTA): تشجيع على الطلب مع التذكير بالتوصيل السريع والدفع عند الاستلام (COD).",
    descriptionFr:
      "Nous recherchons un créateur UGC pour une vidéo verticale (9:16) de 30 à 45s en Darija pour nos campagnes Meta & TikTok Ads :\n• Hook (3 sec) : présenter le problème résolu par le produit.\n• Démonstration : gros plan + utilisation réelle du produit.\n• CTA : inciter à commander avec livraison rapide et paiement à la livraison (COD).",
  },
  {
    id: "beauty-skincare",
    niche: "Beauty",
    icon: "✨",
    labelAr: "التجميل والعناية",
    labelFr: "Beauté & Skincare",
    contentType: "UGC_VIDEO",
    suggestedBudget: 600,
    titleAr: "فيديو تجربة منتج عناية بالبشرة / تجميل (قبل وبعد)",
    titleFr: "Vidéo UGC Skincare / Beauté (Routine & Résultat)",
    descriptionAr:
      "مطلوب صانعة محتوى متخصصة في العناية بالبشرة لتصوير فيديو عفوي في إضاءة طبيعية (30–50 ثانية):\n• فتح العلبة وإظهار قوام المنتج على البشرة.\n• شرح أهم المكونات والفوائد بأسلوب صادق وقريب من المتابعين.\n• إظهار الإشراقة والنتيجة بعد التطبيق + دعوة للطلب من المتجر.",
    descriptionFr:
      "Recherche créatrice skincare pour une vidéo authentique en lumière naturelle (30–50s) :\n• Unboxing et texture du produit sur la peau.\n• Explication des bienfaits sur un ton naturel et crédible.\n• Résultat visible après application + appel à l'action.",
  },
  {
    id: "fashion-tryon",
    niche: "Fashion",
    icon: "👗",
    labelAr: "الموضة والأزياء",
    labelFr: "Mode & Fashion",
    contentType: "INSTAGRAM",
    suggestedBudget: 700,
    titleAr: "ريلز Try-On وتنسيق إطلالات لبراند ملابس مغربي",
    titleFr: "Reel Try-On & Styling pour marque de mode marocaine",
    descriptionAr:
      "نبحث عن صانع/صانعة محتوى موضة لتصوير Reel أنيق (25–40 ثانية):\n• انتقالات سريعة (Transitions) بـ 2 إلى 3 إطلالات مختلفة بالقطعة.\n• لقطات قريبة لجودة القماش والخياطة والتفاصيل.\n• موسيقى ترند مع ذكر اسم البراند في الوصف والتعليق.",
    descriptionFr:
      "Nous cherchons un(e) créateur(trice) mode pour un Reel dynamique (25–40s) :\n• Transitions fluides avec 2 à 3 idées de looks.\n• Plans rapprochés sur la qualité du tissu et les finitions.\n• Musique tendance et mention de la marque.",
  },
  {
    id: "tech-unboxing",
    niche: "Tech",
    icon: "📱",
    labelAr: "التقنية والإلكترونيات",
    labelFr: "Tech & Gadgets",
    contentType: "TIKTOK",
    suggestedBudget: 650,
    titleAr: "فيديو Unboxing ومراجعة سريعة لمنتج تقني على TikTok",
    titleFr: "Vidéo Unboxing & Test rapide produit Tech sur TikTok",
    descriptionAr:
      "مطلوب فيديو TikTok سريع ومشوق (35–60 ثانية) لاستعراض منتج تقني:\n• فتح العلبة (Unboxing) وإبراز المحتويات.\n• تجربة أهم 3 مميزات عملية في الحياة اليومية.\n• خلاصة سريعة: لمن يناسب هذا المنتج + كيفية الطلب.",
    descriptionFr:
      "Besoin d'une vidéo TikTok dynamique (35–60s) pour un produit tech :\n• Unboxing propre montrant tous les accessoires.\n• Démonstration des 3 fonctionnalités clés en situation réelle.\n• Verdict rapide et appel à l'action.",
  },
  {
    id: "food-resto",
    niche: "Food",
    icon: "🍽️",
    labelAr: "المطاعم والطبخ",
    labelFr: "Food & Resto",
    contentType: "TIKTOK",
    suggestedBudget: 550,
    titleAr: "فيديو تذوق وزيارة مطعم / استعراض منتج غذائي (ASMR)",
    titleFr: "Vidéo dégustation & découverte restaurant / produit food",
    descriptionAr:
      "نبحث عن صانع محتوى Food لتصوير فيديو شهي وعالي الجودة (30–45 ثانية):\n• لقطات قريبة جداً للأطباق أو المنتج مع صوت طبيعي (ASMR).\n• ردة فعل حقيقية أثناء التذوق وتقييم النكهة والجودة.\n• ذكر العنوان / المدينة أو رابط الطلب والتوصيل.",
    descriptionFr:
      "Recherche créateur Food pour une vidéo gourmande (30–45s) :\n• Gros plans appétissants avec ambiance / ASMR.\n• Réaction authentique à la dégustation.\n• Mention de l'adresse / ville ou modalités de livraison.",
  },
  {
    id: "fitness-health",
    niche: "Fitness",
    icon: "💪",
    labelAr: "الرياضة والصحة",
    labelFr: "Fitness & Santé",
    contentType: "UGC_VIDEO",
    suggestedBudget: 600,
    titleAr: "فيديو روتين رياضي وتجربة منتج لياقة / مكمل غذائي",
    titleFr: "Vidéo routine sportive & test produit Fitness",
    descriptionAr:
      "مطلوب صانع محتوى رياضي لتصوير فيديو حماسي في القاعة الرياضية أو المنزل (30–45 ثانية):\n• لقطة بداية قوية أثناء التمرين.\n• إدماج المنتج في الروتين اليومي وشرح فائدته للرياضيين.\n• نصيحة سريعة + دعوة للاستفادة من العرض الحالي.",
    descriptionFr:
      "Recherche créateur sport/fitness pour une vidéo énergique (30–45s) :\n• Ouverture dynamique pendant l'entraînement.\n• Intégration naturelle du produit dans la routine.\n• Conseil rapide + appel à l'action sur l'offre en cours.",
  },
  {
    id: "lifestyle-stories",
    niche: "Lifestyle",
    icon: "🏡",
    labelAr: "لايف ستايل وفنادق",
    labelFr: "Lifestyle & Hôtels",
    contentType: "STORY",
    suggestedBudget: 800,
    titleAr: "تغطية ستوريات + ريلز تجربة يومية / ديكور / إقامة",
    titleFr: "Pack Stories avec lien + Reel expérience Lifestyle",
    descriptionAr:
      "نبحث عن ميكرو-مؤثر لايف ستايل لتغطية تجربة حقيقية (4 إلى 5 ستوريات مع رابط + فيديو Reel واحد):\n• تصوير عفوي للأجواء والتفاصيل المميزة.\n• مشاركة الانطباع الشخصي بكل مصداقية مع المتابعين.\n• إضافة ملصق الرابط (Link Sticker) وكود التخفيض الخاص بالمتابعين.",
    descriptionFr:
      "Recherche micro-influenceur Lifestyle pour une couverture authentique (4–5 Stories avec lien + 1 Reel) :\n• Mise en valeur naturelle de l'expérience et des détails.\n• Retour d'expérience sincère auprès de la communauté.\n• Sticker lien + code promo dédié.",
  },
];
