import type { Metadata } from "next";
import Navbar from "../components/navbar";
import Footer from "../components/footer";
import MobileTabBar from "../components/mobile-tab-bar";
import "./globals.css";
import { Toast } from "@heroui/react";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://iranstarter.ir";
const siteName = "ایران‌استارتر";
const siteDescription =
  "پلتفرم حمایت جمعی ایرانی برای پیدا کردن حامی، تامین مالی پروژه‌های خلاق، و تبدیل ایده‌های نو به محصول.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: {
    default: `${siteName} | حمایت جمعی پروژه‌های خلاق ایرانی`,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  keywords: [
    "ایران‌استارتر",
    "حمایت جمعی",
    "سرمایه‌گذاری جمعی",
    "تامین مالی جمعی",
    "پروژه خلاق",
    "Kickstarter فارسی",
  ],
  alternates: {
    canonical: "/",
  },
  manifest: "/favicons/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicons/favicon.ico", sizes: "any" },
      { url: "/favicons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/favicons/apple-touch-icon.png", sizes: "180x180" }],
    other: [
      {
        rel: "mask-icon",
        url: "/favicons/safari-pinned-tab.svg",
        color: "#154d35",
      },
    ],
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "/",
    siteName,
    title: `${siteName} | حمایت جمعی پروژه‌های خلاق ایرانی`,
    description: siteDescription,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "ایران‌استارتر - حمایت جمعی برای پروژه‌های خلاق ایرانی",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} | حمایت جمعی پروژه‌های خلاق ایرانی`,
    description: siteDescription,
    images: ["/og-image.jpg"],
  },
  appleWebApp: {
    capable: true,
    title: siteName,
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  category: "crowdfunding",
  other: {
    enamad: "17559268",
    "msapplication-TileColor": "#f8f3e7",
    "theme-color": "#f8f3e7",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen antialiased">
        <div className="flex min-h-screen flex-col pb-16 md:pb-0">
          <Toast.Provider />
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
        </div>
        <MobileTabBar />
      </body>
    </html>
  );
}
