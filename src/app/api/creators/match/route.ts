import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const NICHE_KEYWORDS: Record<string, string[]> = {
  Beauty: [
    "beauty", "skincare", "cosmetic", "serum", "cream", "argan", "makeup", "perfume", "parfum",
    "hair", "shampoo", "visage", "peau", "beaute", "beauté", "تجميل", "بشرة", "سيروم", "كريم",
    "شعر", "مكياج", "عناية", "أركان", "اركان", "عطر", "عطور", "صابون", "ماسك",
  ],
  "E-commerce": [
    "ecommerce", "e-commerce", "cod", "store", "shop", "dropshipping", "youcan", "shopify",
    "produit", "boutique", "livraison", "promo", "متجر", "تجارة", "منتج", "التوصيل", "تخفيض",
    "مبيعات", "اعلان", "إعلان", "كود", "منزل", "مطبخ", "اكسسوار",
  ],
  Tech: [
    "tech", "gadget", "phone", "mobile", "laptop", "watch", "smartwatch", "earbuds", "audio",
    "app", "saas", "software", "gaming", "electronic", "تقنية", "هاتف", "ساعة", "سماعات",
    "تطبيق", "موقع", "إلكترونيات", "الكترونيات", "شاحن", "كاميرا",
  ],
  Fashion: [
    "fashion", "mode", "clothes", "clothing", "dress", "caftan", "jellaba", "shoes", "sneakers",
    "bag", "hijab", "abayas", "jewelry", "style", "موضة", "ملابس", "أزياء", "ازياء", "قفطان",
    "جلابة", "حذاء", "أحذية", "شنطة", "حقيبة", "حجاب", "عباية", "مجوهرات", "نظارات",
  ],
  Food: [
    "food", "resto", "restaurant", "cafe", "coffee", "tea", "honey", "kitchen", "recipe",
    "sweet", "cake", "burger", "pizza", "طبخ", "مطعم", "مقهى", "قهوة", "شاي", "عسل", "أكل",
    "اكل", "حلويات", "مأكولات", "وصفة", "تغذية",
  ],
  Fitness: [
    "fitness", "gym", "sport", "protein", "supplement", "health", "workout", "yoga", "sante",
    "santé", "nutrition", "رياضة", "جيم", "صحة", "بروتين", "مكمل", "تنحيف", "لياقة", "تخسيس",
  ],
  Lifestyle: [
    "lifestyle", "travel", "hotel", "home", "decor", "family", "kids", "baby", "car", "vlog",
    "لايف", "سفر", "فندق", "ديكور", "عائلة", "أطفال", "اطفال", "سيارة", "يومي",
  ],
};

const CITY_ALIASES: Record<string, string[]> = {
  Casablanca: ["casablanca", "casa", "الدار البيضاء", "البيضاء", "كازا"],
  Rabat: ["rabat", "الرباط"],
  Marrakech: ["marrakech", "marrakesh", "مراكش"],
  Tanger: ["tanger", "tangier", "طنجة"],
  Agadir: ["agadir", "أكادير", "اكادير"],
  Fes: ["fes", "fez", "فاس"],
  Meknes: ["meknes", "مكناس"],
  Oujda: ["oujda", "وجدة"],
  Kenitra: ["kenitra", "القنيطرة"],
  Tetouan: ["tetouan", "تطوان"],
  Mohammedia: ["mohammedia", "المحمدية"],
};

function detectNicheFromText(text: string): string | null {
  const lower = text.toLowerCase();
  let bestNiche: string | null = null;
  let bestHits = 0;

  for (const [nicheId, keywords] of Object.entries(NICHE_KEYWORDS)) {
    let hits = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) hits += 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestNiche = nicheId;
    }
  }
  return bestNiche;
}

function detectCityFromText(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [city, aliases] of Object.entries(CITY_ALIASES)) {
    if (aliases.some((a) => lower.includes(a))) {
      return city;
    }
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const productDescription =
      typeof body?.productDescription === "string" ? body.productDescription.trim() : "";
    const explicitNiche = typeof body?.niche === "string" ? body.niche.trim() : "";
    const explicitCity = typeof body?.city === "string" ? body.city.trim() : "";
    const creatorType = typeof body?.creatorType === "string" ? body.creatorType.trim() : "";
    const budget = Number(body?.budget) > 0 ? Number(body.budget) : null;

    const targetNiche = explicitNiche || detectNicheFromText(productDescription) || "";
    const targetCity = explicitCity || detectCityFromText(productDescription) || "";

    // Extract meaningful tokens from description for keyword matching
    const tokens = productDescription
      .toLowerCase()
      .split(/[\s,،.!؟?;/\\-]+/)
      .filter((w: string) => w.length >= 3)
      .slice(0, 20);

    const profiles = await prisma.creatorProfile.findMany({
      where: {
        user: { emailVerified: true },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            city: true,
            isVerified: true,
            avatarUrl: true,
          },
        },
        packages: {
          orderBy: { price: "asc" },
        },
      },
    });

    const scored = profiles.map((p) => {
      let score = 15; // Base score for being active on Wessal
      const reasonsAr: string[] = [];
      const reasonsFr: string[] = [];

      // 1. Niche & Keyword Relevance (up to 35 pts)
      if (targetNiche) {
        if (p.niche.toLowerCase() === targetNiche.toLowerCase()) {
          score += 28;
          reasonsAr.push(`تخصص مطابق (${p.niche})`);
          reasonsFr.push(`Niche exacte (${p.niche})`);
        } else if (
          (targetNiche === "Beauty" && p.niche === "Lifestyle") ||
          (targetNiche === "Fashion" && p.niche === "Lifestyle") ||
          (targetNiche === "E-commerce" && p.creatorType !== "MICRO_INFLUENCER")
        ) {
          score += 12;
          reasonsAr.push(`مجال قريب (${p.niche})`);
          reasonsFr.push(`Niche compatible (${p.niche})`);
        }
      }

      const creatorText = `${p.bioAr} ${p.bioFr} ${p.niche} ${p.packages
        .map((pkg) => `${pkg.titleAr} ${pkg.titleFr} ${pkg.descriptionAr}`)
        .join(" ")}`.toLowerCase();

      let keywordHits = 0;
      for (const tok of tokens) {
        if (creatorText.includes(tok)) keywordHits += 1;
      }
      if (keywordHits > 0) {
        score += Math.min(10, keywordHits * 4);
        reasonsAr.push("وصفه يطابق منتجك");
        reasonsFr.push("Profil adapté au produit");
      }

      // 2. Budget Fit & Recommended Package (up to 20 pts)
      const lowestPrice =
        p.packages.length > 0 ? p.packages[0].price : p.startingPrice;
      let recommendedPackage = p.packages[0] || null;

      if (budget) {
        const withinBudget = p.packages.filter((pkg) => pkg.price <= budget);
        if (withinBudget.length > 0) {
          // Pick the richest package that still fits within budget
          recommendedPackage = withinBudget[withinBudget.length - 1];
          score += 20;
          reasonsAr.push(`ضمن ميزانيتك (${recommendedPackage.price} درهم)`);
          reasonsFr.push(`Dans votre budget (${recommendedPackage.price} DH)`);
        } else if (lowestPrice <= budget) {
          score += 18;
          reasonsAr.push(`سعره مناسب (${lowestPrice} درهم)`);
          reasonsFr.push(`Tarif adapté (${lowestPrice} DH)`);
        } else if (lowestPrice <= budget * 1.25) {
          score += 9;
          reasonsAr.push("سعره قريب من الميزانية");
          reasonsFr.push("Proche de votre budget");
        }
      } else {
        score += 10;
      }

      // 3. Content Type Fit (up to 12 pts)
      if (creatorType) {
        if (p.creatorType === creatorType || p.creatorType === "BOTH") {
          score += 12;
          reasonsAr.push(
            creatorType === "UGC"
              ? "متخصص في فيديوهات UGC"
              : "مؤثر مناسب للحملات"
          );
          reasonsFr.push(
            creatorType === "UGC" ? "Spécialiste UGC" : "Profil Influenceur"
          );
        }
      } else {
        score += 6;
      }

      // 4. City Proximity (up to 10 pts)
      if (targetCity && p.user.city?.toLowerCase() === targetCity.toLowerCase()) {
        score += 10;
        reasonsAr.push(`نفس المدينة (${p.user.city})`);
        reasonsFr.push(`Même ville (${p.user.city})`);
      }

      // 5. Trust & Verification (up to 10 pts)
      if (p.user.isVerified) {
        score += 7;
        reasonsAr.push("حساب موثّق (KYC)");
        reasonsFr.push("Compte vérifié (KYC)");
      }
      if (p.featured) {
        score += 3;
      }

      // 6. Track Record (up to 8 pts)
      if (p.completedOrders > 0) {
        score += Math.min(5, p.completedOrders);
      }
      if (p.rating >= 4.5 && p.reviewsCount > 0) {
        score += 3;
        reasonsAr.push(`تقييم ممتاز (${p.rating.toFixed(1)}★)`);
        reasonsFr.push(`Excellente note (${p.rating.toFixed(1)}★)`);
      }

      const finalScore = Math.min(99, Math.max(25, Math.round(score)));

      return {
        ...p,
        matchScore: finalScore,
        reasonsAr: reasonsAr.slice(0, 4),
        reasonsFr: reasonsFr.slice(0, 4),
        recommendedPackage: recommendedPackage
          ? {
              id: recommendedPackage.id,
              titleAr: recommendedPackage.titleAr,
              titleFr: recommendedPackage.titleFr,
              price: recommendedPackage.price,
              deliveryDays: recommendedPackage.deliveryDays,
            }
          : null,
      };
    });

    scored.sort((a, b) => b.matchScore - a.matchScore || b.completedOrders - a.completedOrders);

    return NextResponse.json({
      detectedNiche: targetNiche || null,
      detectedCity: targetCity || null,
      matches: scored.slice(0, 6),
    });
  } catch (err) {
    console.error("POST creators match error:", err);
    return NextResponse.json({ error: "Smart matching failed" }, { status: 500 });
  }
}
