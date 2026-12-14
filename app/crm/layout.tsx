import type { Metadata, Viewport } from "next";
import "./crm.css";

export const metadata: Metadata = {
  title: "GCE Leads CRM",
  robots: { index: false, follow: false },
  manifest: "/crm/manifest.webmanifest",
  appleWebApp: { capable: true, title: "GCE CRM", statusBarStyle: "black-translucent" },
  icons: { icon: "/crm-icons/icon-192.png", apple: "/crm-icons/apple-180.png" },
};
export const viewport: Viewport = { themeColor: "#003d2b", width: "device-width", initialScale: 1, viewportFit: "cover" };
export const dynamic = "force-dynamic";

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return <div className="crm">{children}</div>;
}
