import type { Metadata } from "next";
import "./crm.css";

export const metadata: Metadata = { title: "Leads CRM", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return <div className="crm">{children}</div>;
}
