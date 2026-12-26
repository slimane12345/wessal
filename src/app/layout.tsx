import type { Metadata } from "next";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { ShortlistProvider } from "@/components/ShortlistProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { getPlatformSettings } from "@/lib/auth";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  weight: ["400", "500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://wessall.online"),
  manifest: "/manifest.json",
  title: {
    default: "WESSAL | وصال — كنربطو الإبداع بالفرص",
    template: "%s | WESSAL • wessall.online",
  },
  description:
    "WESSAL | وصال — كنربطو الإبداع بالفرص. منصة المغرب الأولى لربط البراندات ومتاجر التجارة الإلكترونية بصناع محتوى UGC والميكرو-مؤثرين الموثقين بنظام الضمان المالي Escrow بالدرهم المغربي.",
  keywords: [
    "UGC Morocco",
    "Wessal",
    "وصال",
    "صناع محتوى المغرب",
    "مؤثرين المغرب",
    "إعلانات التجارة الإلكترونية المغرب",
    "Micro-influenceurs Maroc",
  ],
  openGraph: {
    type: "website",
    locale: "ar_MA",
    alternateLocale: ["fr_MA"],
    siteName: "wessall.online",
    title: "Wessal | منصة وصال للمؤثرين وصناع محتوى UGC في المغرب",
    description:
      "اربط مشروعك بأفضل صناع محتوى UGC والميكرو-مؤثرين فالمغرب مع ضمان الدفع Escrow بالدرهم المغربي.",
  },
  twitter: {
    card: "summary_large_image",
    title: "wessall.online | منصة وصال للـ UGC والمؤثرين في المغرب",
    description:
      "فيديوهات UGC إعلانية وميكرو-مؤثرون موثقون في المغرب بضمان مالي Escrow.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || process.env.META_PIXEL_ID || "";
  let tiktokPixelId = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || process.env.TIKTOK_PIXEL_ID || "";
  let gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.GA_MEASUREMENT_ID || "";

  try {
    const settings = await getPlatformSettings();
    if (settings.meta_pixel_id?.trim()) metaPixelId = settings.meta_pixel_id.trim();
    if (settings.tiktok_pixel_id?.trim()) tiktokPixelId = settings.tiktok_pixel_id.trim();
    if (settings.ga4_id?.trim()) gaId = settings.ga4_id.trim();
  } catch {
    // Fallback to env vars if DB is unavailable during build
  }

  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AnalyticsScripts
          metaPixelId={metaPixelId}
          tiktokPixelId={tiktokPixelId}
          gaId={gaId}
        />
        <LanguageProvider>
          <AuthProvider>
            <ShortlistProvider>
              <div className="flex min-h-screen flex-col">
                <Navbar />
                <main className="flex-1">{children}</main>
                <Footer />
              </div>
            </ShortlistProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
