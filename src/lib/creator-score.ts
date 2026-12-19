export interface CreatorScoreBreakdown {
  quality: number; // out of 30
  reliability: number; // out of 25
  trustAndPortfolio: number; // out of 20
  engagement: number; // out of 15
  experience: number; // out of 10
}

export interface CreatorScoreResult {
  score: number; // 0 - 100
  tier: "ELITE" | "PRO" | "RISING" | "NEW";
  tierAr: string;
  tierFr: string;
  completionRate: number; // 0 - 100%
  avgRevisions: number;
  breakdown: CreatorScoreBreakdown;
}

export interface CreatorScoreInput {
  isVerified: boolean;
  rating: number;
  reviewsCount: number;
  completedOrders: number;
  engagementRate: number;
  portfolioJson?: string | null;
  packagesCount: number;
  orderStats?: {
    totalOrders: number;
    completedOrders: number;
    disputedOrders: number;
    cancelledOrders: number;
    totalRevisionsUsed: number;
  };
}

export function computeCreatorScore(input: CreatorScoreInput): CreatorScoreResult {
  const stats = input.orderStats || {
    totalOrders: input.completedOrders,
    completedOrders: input.completedOrders,
    disputedOrders: 0,
    cancelledOrders: 0,
    totalRevisionsUsed: 0,
  };

  const completed = Math.max(input.completedOrders, stats.completedOrders);
  const finishedOrDisputed = completed + stats.disputedOrders + stats.cancelledOrders;

  // 1. Quality & Reviews (30 pts)
  // Real brand rating (22 pts) + low revisions efficiency (8 pts)
  const ratingPoints =
    input.reviewsCount > 0
      ? Math.round((Math.min(5, Math.max(0, input.rating)) / 5) * 22)
      : completed > 0
      ? 17
      : 12;

  const avgRevisions =
    completed > 0 ? Math.round((stats.totalRevisionsUsed / completed) * 10) / 10 : 0;
  const revisionEfficiency =
    completed === 0 ? 5 : avgRevisions <= 0.5 ? 8 : avgRevisions <= 1.2 ? 6 : 3;
  const quality = Math.min(30, ratingPoints + revisionEfficiency);

  // 2. Reliability & Completion (25 pts)
  const completionRate =
    finishedOrDisputed > 0
      ? Math.round((completed / finishedOrDisputed) * 100)
      : 100;
  let reliability =
    finishedOrDisputed > 0
      ? Math.round((completionRate / 100) * 25)
      : 16; // Neutral solid start for new creators with 0 disputes
  if (stats.disputedOrders > 0) {
    reliability = Math.max(5, reliability - stats.disputedOrders * 5);
  }

  // 3. Trust (KYC) & Video Portfolio (20 pts)
  let portfolioItemsCount = 0;
  try {
    const parsed = JSON.parse(input.portfolioJson || "[]");
    if (Array.isArray(parsed)) portfolioItemsCount = parsed.length;
  } catch {
    portfolioItemsCount = 0;
  }
  const kycPts = input.isVerified ? 10 : 0;
  const portfolioPts = Math.min(10, portfolioItemsCount * 3);
  const trustAndPortfolio = kycPts + portfolioPts;

  // 4. Engagement & Readiness (15 pts)
  const engPts = Math.min(11, Math.round((Math.min(12, Math.max(0, input.engagementRate)) / 12) * 11));
  const pkgPts = input.packagesCount > 0 ? 4 : 0;
  const engagement = engPts + pkgPts;

  // 5. Track Record / Experience on Wessal (10 pts)
  const experience = Math.min(10, completed * 2);

  const score = Math.min(
    100,
    Math.max(10, quality + reliability + trustAndPortfolio + engagement + experience)
  );

  let tier: CreatorScoreResult["tier"] = "NEW";
  let tierAr = "جديد على وصال";
  let tierFr = "Nouveau talent";

  if (score >= 85) {
    tier = "ELITE";
    tierAr = "نخبة وصال";
    tierFr = "Top Performer";
  } else if (score >= 70) {
    tier = "PRO";
    tierAr = "أداء متميز";
    tierFr = "Créateur Pro";
  } else if (score >= 50) {
    tier = "RISING";
    tierAr = "موهبة صاعدة";
    tierFr = "Talent prometteur";
  }

  return {
    score,
    tier,
    tierAr,
    tierFr,
    completionRate,
    avgRevisions,
    breakdown: {
      quality,
      reliability,
      trustAndPortfolio,
      engagement,
      experience,
    },
  };
}
