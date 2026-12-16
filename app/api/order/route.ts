import { after, NextResponse } from "next/server";
import { site, type PathwayId } from "@/content/site";
import { reqMeta, sendCapi, sendToCrm, str, validateContact } from "@/lib/server";
import { phase1Order } from "@/lib/orders";
import { validateApplicant } from "@/lib/applicant";

/**
 * Funnel B "Pay Now" button: validates the buyer, creates the CRM lead (funnel: "B"),
 * fires CompleteRegistration + InitiateCheckout (browser + CAPI, same event_ids) and
 * sends them straight to /pay (bank details + receipt upload).
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (str(body.hp_gce)) return NextResponse.json({ ok: true, next: "/b" }); // honeypot

  const { data, errors } = validateContact(body);
  // Funnel B sells Phase 1 (Discover) only.
  const pathway = "discover" as PathwayId;
  const acceptTerms = body.acceptTerms === true;
  const marketingConsent = body.marketingConsent === true;
  const { background, extra } = validateApplicant(body, errors);
  const p = site.pathways.find((x) => x.id === pathway);

  if (!p) errors.pathway = "Please choose a pathway.";
  else if (p.feePKR == null) errors.pathway = "This pathway's fee is not published yet. Please choose another or contact us on WhatsApp.";
  if (!acceptTerms) errors.acceptTerms = "Please accept the enrollment terms and privacy policy.";
  if (Object.keys(errors).length || !p || p.feePKR == null) return NextResponse.json({ ok: false, errors }, { status: 422 });

  const attribution = typeof body.attribution === "object" && body.attribution ? (body.attribution as Record<string, string>) : {};
  const eventId = str(body.eventId, 60) || `order_${Date.now()}`;
  const meta = reqMeta(req);
  // Ad click id saved on landing (the form page URL may no longer carry ?fbclid).
  if (!meta.fbc && attribution.fbclid) meta.fbc = `fb.1.${Number(attribution.ts) || Date.now()}.${attribution.fbclid}`;
  const order = phase1Order("B", data);
  if (!order) return NextResponse.json({ ok: false, error: "Fee not published yet. Please contact us on WhatsApp." }, { status: 409 });
  const { id, total } = order;
  const lead = { ...data, background, pathway: p.id, marketingConsent, attribution, extra };

  // Send the buyer to /pay at once; CRM, automations and CAPI run after the response.
  after(async () => {
    await sendToCrm("enrollment.form_submitted", { funnel: "B", orderId: id, lead, stage: "Payment Pending", source: "pay_now_popup" });
    await sendToCrm("checkout.started", { funnel: "B", orderId: id, pathway: p.id, amount: total, currency: "PKR", method: "bank", email: data.email, whatsapp: data.whatsapp });
    // Same lead event as funnel A (browser fires registration_complete with this event_id).
    await sendCapi({ eventName: "CompleteRegistration", eventId, email: data.email, phone: data.whatsapp, ip: meta.ip, ua: meta.ua, fbp: meta.fbp, fbc: meta.fbc, sourceUrl: meta.url, consent: body.analyticsConsent === true });
    // InitiateCheckout: browser fires begin_checkout on /pay with the same ic_<orderId> id.
    await sendCapi({ eventName: "InitiateCheckout", eventId: `ic_${id}`, email: data.email, phone: data.whatsapp, value: total, currency: "PKR", ip: meta.ip, ua: meta.ua, fbp: meta.fbp, fbc: meta.fbc, sourceUrl: meta.url, consent: body.analyticsConsent === true });
  });
  return NextResponse.json({ ok: true, value: total, next: order.next });
}
