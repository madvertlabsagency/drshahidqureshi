import { NextResponse } from "next/server";
import { GST_RATE, professionalBackgrounds, site, type PathwayId } from "@/content/site";
import { reqMeta, sendCapi, sendToCrm, signOrder, str, validateContact } from "@/lib/server";

/**
 * Funnel B "Pay Now" button: validates the buyer, creates the CRM lead (funnel: "B"),
 * fires InitiateCheckout (browser + CAPI, same event_id) and sends them straight to
 * /b/pay (bank details + receipt upload). No application step.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (str(body.company)) return NextResponse.json({ ok: true, next: "/b" }); // honeypot

  const { data, errors } = validateContact(body);
  // Funnel B sells Phase 1 (Discover) only.
  const pathway = "discover" as PathwayId;
  const acceptTerms = body.acceptTerms === true;
  const marketingConsent = body.marketingConsent === true;
  const background = str(body.background, 60);
  const p = site.pathways.find((x) => x.id === pathway);
  if (!professionalBackgrounds.includes(background)) errors.background = "Please select your background.";

  if (!p) errors.pathway = "Please choose a pathway.";
  else if (p.feePKR == null) errors.pathway = "This pathway's fee is not published yet. Please choose another or contact us on WhatsApp.";
  if (!acceptTerms) errors.acceptTerms = "Please accept the enrollment terms and privacy policy.";
  if (Object.keys(errors).length || !p || p.feePKR == null) return NextResponse.json({ ok: false, errors }, { status: 422 });

  const total = Math.round(p.feePKR * (1 + GST_RATE));
  const attribution = typeof body.attribution === "object" && body.attribution ? (body.attribution as Record<string, string>) : {};
  const eventId = str(body.eventId, 60) || `order_${Date.now()}`;
  const meta = reqMeta(req);
  const id = `GCE10-B-${Date.now().toString(36).toUpperCase()}`;
  const lead = { ...data, background, pathway: p.id, marketingConsent, attribution, extra: {} as Record<string, string> };

  await sendToCrm("enrollment.form_submitted", { funnel: "B", orderId: id, lead, stage: "Payment Pending", source: "pay_now_popup" });
  await sendToCrm("checkout.started", { funnel: "B", orderId: id, pathway: p.id, amount: total, currency: "PKR", method: "bank", email: data.email, whatsapp: data.whatsapp });
  await sendCapi({ eventName: "InitiateCheckout", eventId, email: data.email, phone: data.whatsapp, value: total, currency: "PKR", ip: meta.ip, ua: meta.ua, sourceUrl: meta.url, consent: body.analyticsConsent === true });

  const order = signOrder({ id, funnel: "B", pathway: p.id, total, name: data.fullName, email: data.email, whatsapp: data.whatsapp, country: data.country, ts: Date.now() });
  return NextResponse.json({ ok: true, value: total, next: `/b/pay?order=${encodeURIComponent(order)}` });
}
