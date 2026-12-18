import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Wessal database...");

  // Clear existing data in dependency order
  await prisma.review.deleteMany();
  await prisma.order.deleteMany();
  await prisma.campaignApplication.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.servicePackage.deleteMany();
  await prisma.creatorProfile.deleteMany();
  await prisma.walletTransaction.deleteMany();
  await prisma.user.deleteMany();
  await prisma.platformSetting.deleteMany();

  // Platform settings
  await prisma.platformSetting.createMany({
    data: [
      { key: "commission_rate", value: "10" },
      { key: "bank_name", value: "CIH Bank" },
      { key: "bank_rib", value: "230 780 0000482910384756 12" },
      { key: "bank_holder", value: "WESSAL DIGITAL SARL" },
      { key: "support_whatsapp", value: "+212 6 00 11 22 33" },
    ],
  });

  const passwordHash = await bcrypt.hash("wessal123", 10);

  // 1. Admin Account
  await prisma.user.create({
    data: {
      name: "Admin Wessal",
      email: "admin@wessal.ma",
      passwordHash,
      role: "ADMIN",
      city: "Casablanca",
      phone: "+212 6 61 00 00 01",
      isVerified: true,
      walletBalance: 0,
    },
  });

  // 2. Demo Brands
  const brand1 = await prisma.user.create({
    data: {
      name: "Karim Bennani",
      companyName: "Atlas Glow Cosmetics",
      email: "brand@wessal.ma",
      passwordHash,
      role: "BRAND",
      city: "Casablanca",
      phone: "+212 6 62 11 22 33",
      isVerified: true,
      walletBalance: 3500,
      escrowBalance: 650,
    },
  });

  const brand2 = await prisma.user.create({
    data: {
      name: "Nadia Alami",
      companyName: "CasaTech E-com",
      email: "casatech@wessal.ma",
      passwordHash,
      role: "BRAND",
      city: "Rabat",
      phone: "+212 6 63 44 55 66",
      isVerified: true,
      walletBalance: 2200,
      escrowBalance: 0,
    },
  });

  // 3. Demo Creators (Micro-influencers & UGC Creators in Morocco)
  const creatorsData = [
    {
      name: "Salma Benali",
      email: "creator@wessal.ma",
      city: "Casablanca",
      phone: "+212 6 55 12 34 56",
      isVerified: true,
      walletBalance: 1450,
      bankName: "CIH Bank",
      rib: "230 780 1111222233334444 55",
      profile: {
        handle: "salma.ugc",
        bioAr: "صانعة محتوى UGC متخصصة في منتجات التجميل والعناية بالبشرة والـ E-commerce. فيديوهات إعلانية عالية التحويل بالدارجة والفرنسية.",
        bioFr: "Créatrice UGC spécialisée en beauté, skincare et e-commerce COD. Vidéos publicitaires à forte conversion en Darija et Français.",
        niche: "Beauty",
        creatorType: "UGC",
        followersCount: 28500,
        engagementRate: 7.4,
        instagramUrl: "https://instagram.com/salma.ugc",
        tiktokUrl: "https://tiktok.com/@salma.ugc",
        startingPrice: 350,
        rating: 4.9,
        reviewsCount: 18,
        completedOrders: 24,
        featured: true,
        portfolioJson: JSON.stringify([
          { title: "Sérum Argan Bio - UGC Ad", platform: "TIKTOK", views: "145K" },
          { title: "Unboxing Skincare Routine", platform: "INSTAGRAM", views: "62K" },
          { title: "Hook Viral COD Beauty", platform: "UGC_VIDEO", views: "210K" },
        ]),
      },
      packages: [
        {
          titleAr: "فيديو UGC إعلاني (30-45 ثانية)",
          titleFr: "Vidéo UGC Publicitaire (30-45s)",
          descriptionAr: "سيناريو جذاب + تصوير 4K + مونتاج ديناميكي مع نصوص بالدارجة أو الفرنسية جاهز للإعلانات الممولة.",
          descriptionFr: "Script accrocheur + tournage 4K + montage dynamique avec sous-titres prêt pour TikTok & Meta Ads.",
          platform: "UGC_VIDEO",
          deliveryDays: 2,
          revisions: 2,
          price: 350,
        },
        {
          titleAr: "باقة 3 فيديوهات UGC للاختبار (A/B Testing)",
          titleFr: "Pack 3 Vidéos UGC (A/B Testing)",
          descriptionAr: "3 فيديوهات بـ Hooks مختلفة لرفع نسبة التحويل فحملات الـ COD.",
          descriptionFr: "3 vidéos avec 3 hooks différents pour maximiser votre ROAS en e-commerce COD.",
          platform: "UGC_VIDEO",
          deliveryDays: 4,
          revisions: 2,
          price: 900,
        },
        {
          titleAr: "ريلز إنستغرام + 3 ستوريات مع رابط",
          titleFr: "Reel Instagram + 3 Stories avec lien",
          descriptionAr: "نشر مباشر على حسابي مع تجربة حقيقية للمنتج وتوجيه المتابعين للمتجر.",
          descriptionFr: "Publication directe sur mon compte avec test réel du produit et redirection vers votre boutique.",
          platform: "INSTAGRAM",
          deliveryDays: 3,
          revisions: 1,
          price: 650,
        },
      ],
    },
    {
      name: "Youssef El Amrani",
      email: "youssef@wessal.ma",
      city: "Marrakech",
      phone: "+212 6 54 98 76 54",
      isVerified: true,
      walletBalance: 920,
      bankName: "Attijariwafa Bank",
      rib: "007 450 0009988776655443 21",
      profile: {
        handle: "youssef.techma",
        bioAr: "مؤثر تقني ومراجع منتجات إلكترونية وگادجيتس. كنساعد متاجر الـ E-commerce يبيعو المنتجات التقنية بفيديوهات مقنعة.",
        bioFr: "Micro-influenceur Tech & Gadgets. J'aide les marques e-commerce à booster leurs ventes grâce à des reviews authentiques.",
        niche: "Tech",
        creatorType: "BOTH",
        followersCount: 64000,
        engagementRate: 6.2,
        instagramUrl: "https://instagram.com/youssef.techma",
        tiktokUrl: "https://tiktok.com/@youssef.techma",
        youtubeUrl: "https://youtube.com/@yousseftechma",
        startingPrice: 450,
        rating: 4.8,
        reviewsCount: 14,
        completedOrders: 19,
        featured: true,
        portfolioJson: JSON.stringify([
          { title: "Review Smartwatch Ultra MA", platform: "TIKTOK", views: "320K" },
          { title: "Test Écouteurs Bluetooth", platform: "YOUTUBE", views: "48K" },
        ]),
      },
      packages: [
        {
          titleAr: "فيديو تيك توك مراجعة منتج تقني",
          titleFr: "Vidéo TikTok Review Produit Tech",
          descriptionAr: "فيديو مفصل ومقنع كيشرح مميزات المنتج مع النشر على حسابي (64K متابع).",
          descriptionFr: "Vidéo complète et convaincante présentant les points forts du produit publiée sur mon TikTok (64K).",
          platform: "TIKTOK",
          deliveryDays: 3,
          revisions: 1,
          price: 600,
        },
        {
          titleAr: "فيديو UGC تقني بدون نشر",
          titleFr: "Vidéo UGC Tech (sans publication)",
          descriptionAr: "فيديو إعلاني احترافي مع صوت واضح ولقطات قريبة للمنتج.",
          descriptionFr: "Vidéo publicitaire pro avec voix-off claire et plans rapprochés du produit.",
          platform: "UGC_VIDEO",
          deliveryDays: 2,
          revisions: 2,
          price: 450,
        },
      ],
    },
    {
      name: "Kenza Tazi",
      email: "kenza@wessal.ma",
      city: "Rabat",
      phone: "+212 6 70 22 33 44",
      isVerified: true,
      walletBalance: 600,
      bankName: "BMCE Bank of Africa",
      rib: "011 810 0000554433221100 88",
      profile: {
        handle: "kenza.style",
        bioAr: "مؤثرة موضة وأزياء ولايف ستايل بالرباط. محتوى راقي وإبداعي للبراندات المغربية والعالمية.",
        bioFr: "Micro-influenceuse Mode & Lifestyle basée à Rabat. Contenu esthétique et authentique pour marques marocaines.",
        niche: "Fashion",
        creatorType: "MICRO_INFLUENCER",
        followersCount: 42000,
        engagementRate: 5.8,
        instagramUrl: "https://instagram.com/kenza.style",
        tiktokUrl: "https://tiktok.com/@kenza.style",
        startingPrice: 500,
        rating: 5.0,
        reviewsCount: 11,
        completedOrders: 12,
        featured: true,
        portfolioJson: JSON.stringify([
          { title: "Lookbook Caftan Moderne", platform: "INSTAGRAM", views: "95K" },
          { title: "Haul Streetwear Maroc", platform: "TIKTOK", views: "130K" },
        ]),
      },
      packages: [
        {
          titleAr: "ريلز موضة + ستوري تفاعلي",
          titleFr: "Reel Mode + Story Interactive",
          descriptionAr: "تنسيق إطلالة كاملة بمنتجات البراند مع تصوير خارجي احترافي.",
          descriptionFr: "Styling complet avec vos pièces et tournage extérieur esthétique.",
          platform: "INSTAGRAM",
          deliveryDays: 4,
          revisions: 1,
          price: 750,
        },
        {
          titleAr: "فيديو UGC Try-On Haul",
          titleFr: "Vidéo UGC Try-On Haul",
          descriptionAr: "فيديو تجربة الملابس أو الإكسسوارات جاهز لإعلانات إنستغرام.",
          descriptionFr: "Vidéo d'essayage prête pour vos publicités Instagram & TikTok.",
          platform: "UGC_VIDEO",
          deliveryDays: 3,
          revisions: 2,
          price: 500,
        },
      ],
    },
    {
      name: "Mehdi Chraibi",
      email: "mehdi@wessal.ma",
      city: "Tanger",
      phone: "+212 6 68 77 88 99",
      isVerified: true,
      walletBalance: 410,
      bankName: "CIH Bank",
      rib: "230 640 0000778899112233 44",
      profile: {
        handle: "mehdi.ecomugc",
        bioAr: "خبير فيديوهات UGC لمنتجات الدفع عند الاستلام (COD) — منتجات المنزل، السيارة، واللياقة. أسلوب عفوي كيبيع بالزاف.",
        bioFr: "Spécialiste vidéos UGC pour produits COD (maison, auto, fitness). Style naturel à fort taux de clic.",
        niche: "E-commerce",
        creatorType: "UGC",
        followersCount: 12300,
        engagementRate: 8.9,
        tiktokUrl: "https://tiktok.com/@mehdi.ecomugc",
        startingPrice: 250,
        rating: 4.9,
        reviewsCount: 22,
        completedOrders: 31,
        featured: true,
        portfolioJson: JSON.stringify([
          { title: "Gadget Cuisine Viral", platform: "UGC_VIDEO", views: "410K" },
          { title: "Accessoire Voiture COD", platform: "TIKTOK", views: "180K" },
        ]),
      },
      packages: [
        {
          titleAr: "فيديو UGC سريع لمنتج COD",
          titleFr: "Vidéo UGC Rapide Produit COD",
          descriptionAr: "فيديو مركز على المشكل والحل (Problem/Solution) بدارجة مغربية طبيعية.",
          descriptionFr: "Vidéo format Problème/Solution en Darija naturelle pour convertir rapidement.",
          platform: "UGC_VIDEO",
          deliveryDays: 2,
          revisions: 2,
          price: 250,
        },
        {
          titleAr: "باقة 4 فيديوهات + 3 Hooks",
          titleFr: "Pack 4 Vidéos + 3 Hooks",
          descriptionAr: "مثالية للمتاجر اللي كيديرو السكيلينغ فـ Facebook و TikTok Ads.",
          descriptionFr: "Idéal pour scaler vos campagnes Facebook & TikTok Ads au Maroc.",
          platform: "UGC_VIDEO",
          deliveryDays: 4,
          revisions: 2,
          price: 850,
        },
      ],
    },
    {
      name: "Imane Berrada",
      email: "imane@wessal.ma",
      city: "Agadir",
      phone: "+212 6 65 33 22 11",
      isVerified: false,
      walletBalance: 0,
      bankName: "Banque Populaire",
      rib: "101 010 0000332211445566 77",
      profile: {
        handle: "imane.foodies",
        bioAr: "صانعة محتوى طبخ ومطاعم ومنتجات غذائية طبيعية فـ أكادير. وصفات سهلة وتجارب مطاعم.",
        bioFr: "Créatrice Food, recettes et produits terroir à Agadir. Vidéos gourmandes et visites restaurants.",
        niche: "Food",
        creatorType: "BOTH",
        followersCount: 35000,
        engagementRate: 7.1,
        instagramUrl: "https://instagram.com/imane.foodies",
        tiktokUrl: "https://tiktok.com/@imane.foodies",
        startingPrice: 300,
        rating: 4.7,
        reviewsCount: 7,
        completedOrders: 9,
        featured: false,
        portfolioJson: JSON.stringify([
          { title: "Recette Amlou Bio Agadir", platform: "INSTAGRAM", views: "88K" },
        ]),
      },
      packages: [
        {
          titleAr: "فيديو وصفة بمنتجك الغذائي",
          titleFr: "Vidéo Recette avec votre Produit",
          descriptionAr: "تصوير احترافي لوصفة شهية كتبرز جودة المنتج ديالك.",
          descriptionFr: "Tournage pro d'une recette gourmande mettant en valeur votre produit.",
          platform: "INSTAGRAM",
          deliveryDays: 3,
          revisions: 1,
          price: 400,
        },
      ],
    },
    {
      name: "Omar Fassi",
      email: "omar@wessal.ma",
      city: "Fes",
      phone: "+212 6 69 11 44 77",
      isVerified: true,
      walletBalance: 540,
      bankName: "CIH Bank",
      rib: "230 270 0000665544332211 99",
      profile: {
        handle: "omar.fitma",
        bioAr: "كوتش رياضي ومؤثر لياقة بدنية وتغذية صحية. إشهارات للمكملات الغذائية وملابس الرياضة.",
        bioFr: "Coach sportif & micro-influenceur Fitness. Promotions pour compléments, nutrition et vêtements de sport.",
        niche: "Fitness",
        creatorType: "MICRO_INFLUENCER",
        followersCount: 51000,
        engagementRate: 6.5,
        instagramUrl: "https://instagram.com/omar.fitma",
        tiktokUrl: "https://tiktok.com/@omar.fitma",
        startingPrice: 400,
        rating: 4.9,
        reviewsCount: 9,
        completedOrders: 11,
        featured: false,
        portfolioJson: JSON.stringify([
          { title: "Routine Whey & Training", platform: "TIKTOK", views: "112K" },
        ]),
      },
      packages: [
        {
          titleAr: "فيديو رياضي + إشهار تيك توك",
          titleFr: "Vidéo Fitness + Post TikTok",
          descriptionAr: "دمج طبيعي للمنتج وسط حصة تدريبية مع كود برومو خاص.",
          descriptionFr: "Intégration naturelle du produit pendant un entraînement avec code promo.",
          platform: "TIKTOK",
          deliveryDays: 3,
          revisions: 1,
          price: 550,
        },
      ],
    },
  ];

  const createdCreators: { userId: string; profileId: string; firstPackageId: string }[] = [];

  for (const c of creatorsData) {
    const user = await prisma.user.create({
      data: {
        name: c.name,
        email: c.email,
        passwordHash,
        role: "CREATOR",
        city: c.city,
        phone: c.phone,
        isVerified: c.isVerified,
        walletBalance: c.walletBalance,
        bankName: c.bankName,
        rib: c.rib,
      },
    });

    const profile = await prisma.creatorProfile.create({
      data: {
        userId: user.id,
        ...c.profile,
      },
    });

    let firstPackageId = "";
    for (const pkg of c.packages) {
      const createdPkg = await prisma.servicePackage.create({
        data: {
          creatorId: profile.id,
          ...pkg,
        },
      });
      if (!firstPackageId) firstPackageId = createdPkg.id;
    }

    createdCreators.push({ userId: user.id, profileId: profile.id, firstPackageId });
  }

  // 4. Open Campaigns
  const campaign1 = await prisma.campaign.create({
    data: {
      brandId: brand1.id,
      title: "حملة إطلاق سيروم الأركان وفيتامين C - مطلوب 3 فيديوهات UGC",
      description:
        "نبحث عن صانعات محتوى UGC لتصوير فيديوهات قصيرة (30 ثانية) بالدارجة المغربية لإعلانات TikTok و Meta. المنتج يُرسل مجاناً لجميع المدن.",
      niche: "Beauty",
      city: "المغرب كامل",
      budget: 900,
      contentType: "UGC_VIDEO",
      status: "OPEN",
    },
  });

  await prisma.campaign.create({
    data: {
      brandId: brand2.id,
      title: "إشهار ساعة ذكية جديدة على TikTok - مراجعة حقيقية",
      description:
        "نريد مؤثر تقني لتقديم مراجعة صادقة وممتعة لساعة ذكية جديدة متوفرة بالدفع عند الاستلام (COD) في المغرب.",
      niche: "Tech",
      city: "Casablanca",
      budget: 700,
      contentType: "TIKTOK",
      status: "OPEN",
    },
  });

  await prisma.campaign.create({
    data: {
      brandId: brand1.id,
      title: "ستوريات وريلز لعرض نهاية السنة - منتجات طبيعية",
      description:
        "مطلوب ميكرو-مؤثرين (10K - 60K متابع) لنشر ريلز + ستوريات مع كود خصم خاص للزبناء في المغرب.",
      niche: "Lifestyle",
      city: "Rabat",
      budget: 650,
      contentType: "INSTAGRAM",
      status: "OPEN",
    },
  });

  // Sample application
  await prisma.campaignApplication.create({
    data: {
      campaignId: campaign1.id,
      creatorId: createdCreators[0].userId,
      pitch: "مرحباً! عندي خبرة كبيرة فمنتجات العناية بالبشرة، نقدر نصور ليكم 3 فيديوهات بـ Hooks قوية فـ 48 ساعة.",
      proposedPrice: 850,
      status: "PENDING",
    },
  });

  // 5. Orders (Completed with 10% commission + Delivered waiting approval)
  const completedOrder = await prisma.order.create({
    data: {
      brandId: brand1.id,
      creatorId: createdCreators[0].userId,
      packageId: createdCreators[0].firstPackageId,
      title: "فيديو UGC إعلاني - كريم الأركان الليلي",
      brief: "التركيز على الترطيب والنتيجة من أول أسبوع مع Call to Action واضح للطلب عبر الموقع.",
      amount: 1000,
      commissionRate: 0.1,
      commissionAmount: 100,
      creatorPayout: 900,
      status: "COMPLETED",
      deliverableUrl: "https://drive.google.com/file/d/demo-ugc-argan-video",
      deliverableNotes: "تم تسليم الفيديو بجودة 4K مع نسختين بالدارجة والفرنسية.",
      completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.review.create({
    data: {
      orderId: completedOrder.id,
      brandId: brand1.id,
      creatorId: createdCreators[0].userId,
      rating: 5,
      comment: "خدمة احترافية بزاف! الفيديو جاب لينا مبيعات مزيانة فـ TikTok Ads.",
    },
  });

  await prisma.order.create({
    data: {
      brandId: brand2.id,
      creatorId: createdCreators[1].userId,
      packageId: createdCreators[1].firstPackageId,
      title: "فيديو تيك توك مراجعة منتج تقني",
      brief: "إبراز عمر البطارية وجودة الشاشة مع تجربة الاتصال.",
      amount: 600,
      commissionRate: 0.1,
      commissionAmount: 60,
      creatorPayout: 540,
      status: "COMPLETED",
      deliverableUrl: "https://tiktok.com/@youssef.techma/video/demo123",
      deliverableNotes: "الفيديو منشور وجاب 45K مشاهدة فـ 24 ساعة!",
      completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
  });

  // Active delivered order (in Escrow 650 MAD, waiting Brand1 approval!)
  await prisma.order.create({
    data: {
      brandId: brand1.id,
      creatorId: createdCreators[0].userId,
      packageId: createdCreators[0].firstPackageId,
      title: "ريلز إنستغرام + 3 ستوريات مع رابط",
      brief: "تجربة مجموعة العناية بالشعر الجديدة وذكر العرض الخاص -20%.",
      amount: 650,
      commissionRate: 0.1,
      commissionAmount: 65,
      creatorPayout: 585,
      status: "DELIVERED",
      deliverableUrl: "https://instagram.com/reel/demo-wessal-650",
      deliverableNotes: "الريلز والستوريات واجدين، تقدر تراجعهم وتصادق على الطلب!",
    },
  });

  // 6. Wallet Transactions (including Pending Bank Deposit & Pending Withdrawal for Admin)
  await prisma.walletTransaction.createMany({
    data: [
      {
        userId: brand1.id,
        type: "DEPOSIT",
        amount: 5150,
        status: "APPROVED",
        method: "BANK_TRANSFER",
        reference: "VIR-CIH-2026-0091",
        receiptNote: "تحويل بنكي من حساب الشركة CIH",
        bankName: "CIH Bank",
      },
      {
        userId: brand1.id,
        type: "DEPOSIT",
        amount: 1500,
        status: "PENDING",
        method: "BANK_TRANSFER",
        reference: "VIR-CIH-2026-0148",
        receiptNote: "وصل التحويل البنكي لشحن حملات يناير - تم الإرسال من تطبيق CIH",
        bankName: "CIH Bank",
      },
      {
        userId: createdCreators[0].userId,
        type: "ESCROW_RELEASE",
        amount: 900,
        status: "APPROVED",
        method: "WALLET",
        reference: `ORDER-${completedOrder.id.slice(-6)}`,
        receiptNote: "صافي أرباح الطلب بعد خصم عمولة وصال 10%",
      },
      {
        userId: createdCreators[0].userId,
        type: "WITHDRAWAL",
        amount: 500,
        status: "PENDING",
        method: "BANK_TRANSFER",
        bankName: "CIH Bank",
        rib: "230 780 1111222233334444 55",
        receiptNote: "طلب سحب أرباح إلى حساب CIH",
      },
      {
        userId: createdCreators[3].userId,
        type: "WITHDRAWAL",
        amount: 300,
        status: "PENDING",
        method: "CASH_COD",
        receiptNote: "طلب سحب نقدي عبر Wafacash / Cash Plus - طنجة",
      },
    ],
  });

  console.log("✅ Wessal seed complete!");
  console.log("Demo Accounts (Password: wessal123):");
  console.log(" - Admin:   admin@wessal.ma");
  console.log(" - Brand:   brand@wessal.ma");
  console.log(" - Creator: creator@wessal.ma");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
