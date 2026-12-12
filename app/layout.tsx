import type { Metadata, Viewport } from "next";
import { Analytics } from "@/components/ui/Analytics";
import "./brand.css";
import "./globals.css";

const url = process.env.NEXT_PUBLIC_SITE_URL || "https://gce.drshahidqureshi.com";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "GCE Batch 10, Global Certificate in Entrepreneurship | Dr. Shahid Qureshi", template: "%s | GCE Batch 10 · Dr. Shahid Qureshi" },
  description:
    "Business without money? Yes, it's possible. Learn to start and grow with what you already have in Dr. Shahid Qureshi's internationally recognised Global Certificate in Entrepreneurship, Batch 10.",
  openGraph: {
    title: "Business Without Money? Yes, It's Possible. | GCE Batch 10 with Dr. Shahid Qureshi",
    description: "The entrepreneurship program behind two USASBE recognitions (2017 & 2021). Live online. Practical frameworks. A global community.",
    images: ["/img/usasbe-award-2.webp"],
    type: "website",
  },
  icons: { icon: "/img/dsq-mark.svg" },
};

export const viewport: Viewport = { themeColor: "#003D2B", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Montserrat:wght@700;800&family=Poppins:wght@500;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
