import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import "./globals.css";
import { RouteProgress } from "@/components/RouteProgress";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getSiteSettings } from "@/lib/settings";
import { getSiteUrl } from "@/lib/site-url";
import { PWARegister } from "@/components/PWARegister";

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return {
    metadataBase: new URL(await getSiteUrl()),
    title: {
      default: `${s.siteName} | ${s.siteTagline}`,
      template: `%s | ${s.siteName}`,
    },
    description: s.siteDescription,
    keywords: ["املاک", "خرید خانه", "فروش آپارتمان", "اجاره ملک", "رهن و اجاره", "آگهی املاک", "رزرو ویلا"],
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: s.siteName,
      title: `${s.siteName} | ${s.siteTagline}`,
      description: s.siteDescription,
      images: s.siteLogoUrl ? [s.siteLogoUrl] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: s.siteName,
      description: s.siteDescription,
    },
    robots: { index: true, follow: true },
    alternates: { canonical: "/" },
    manifest: "/manifest.webmanifest",
    icons: {
      icon: "/icon-192.png",
      apple: "/icon-192.png",
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        <PWARegister />
        <SiteHeader settings={settings} />
        <main className="page-in min-h-[calc(100vh-64px)]">{children}</main>
        <SiteFooter settings={settings} />
      </body>
    </html>
  );
}
