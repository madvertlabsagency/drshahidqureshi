import "server-only";
import { GST_RATE, site } from "@/content/site";
import { signOrder } from "@/lib/server";

/** Phase 1 (Discover) order used by both funnels: the form leads straight to /pay. */
export function phase1Order(funnel: "A" | "B", c: { fullName: string; email: string; whatsapp: string; country: string }) {
  const p = site.pathways.find((x) => x.id === "discover")!;
  if (p.feePKR == null) return null;
  const total = Math.round(p.feePKR * (1 + GST_RATE));
  const id = `GCE10-${funnel}-${Date.now().toString(36).toUpperCase()}`;
  const token = signOrder({ id, funnel, pathway: p.id, total, name: c.fullName, email: c.email, whatsapp: c.whatsapp, country: c.country, ts: Date.now() });
  return { id, pathway: p.id, total, next: `/pay?order=${encodeURIComponent(token)}` };
}
