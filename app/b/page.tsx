import type { Metadata } from "next";
import { FunnelPage } from "@/components/FunnelPage";

/** Paid traffic lands here for the A/B test; keep it out of search so it can't compete with "/". */
export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: "/" } };

/** Funnel B: identical to "/", but the popup takes the Phase 1 (Discover) payment by bank transfer. */
export default function FunnelB() {
  return <FunnelPage variant="B" />;
}
