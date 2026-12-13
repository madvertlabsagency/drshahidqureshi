"use client";
import { usePathname } from "next/navigation";
import { formatPKR, site } from "@/content/site";

const discover = site.pathways.find((p) => p.id === "discover");

/** Funnel B (/b) is the direct-payment page: every main CTA shows the priority price. */
export function priorityLabel(short = false) {
  const usd = discover?.feeUSD ? `$${discover.feeUSD} USD` : "";
  const pkr = discover?.feePKR != null ? formatPKR(discover.feePKR).replace("PKR ", "") + " PKR" : "";
  if (short) return discover?.feeUSD ? `Enroll · $${discover.feeUSD}` : "Enroll Now";
  return ["Enroll on Priority Now", usd, pkr].filter(Boolean).join(" · ");
}

export function CtaLabel({ children, short = false }: { children: React.ReactNode; short?: boolean }) {
  const path = usePathname() || "/";
  const isB = path === "/b" || path.startsWith("/b/");
  return <>{isB ? priorityLabel(short) : children}</>;
}
