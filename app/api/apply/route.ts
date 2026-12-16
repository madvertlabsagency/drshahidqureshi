import { after, NextResponse } from "next/server";
import { reqMeta, sendCapi, sendToCrm, str, validateContact } from "@/lib/server";
import { validateApplicant } from "@/lib/applicant";

/**
 * Apply Now popup: the funnel's main lead capture.
 * Creates the CRM lead and sends Meta CompleteRegistration (CAPI) with the same event_id
 * the browser pixel used, so Meta deduplicates the two. Funnel A takes no payment: the popup
 * then shows the welcome video with a WhatsApp button.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (str(body.hp_gce)) return NextResponse.json({ ok: true, next: null }); // honeypot

  const { data, errors } = validateContact(body);
  const { background, extra } = validateApplicant(body, errors);
  const pathway = str(body.pathway, 20);
  const acceptTerms = body.acceptTerms === true;
  if (!acceptTerms) errors.acceptTerms = "Please accept the enrollment terms and privacy policy.";
  if (Object.keys(errors).length) return NextResponse.json({ ok: false, errors }, { status: 422 });

  const attribution = typeof body.attribution === "object" && body.attribution ? (body.attribution as Record<string, string>) : {};
  const eventId = str(body.eventId, 60) || `apply_${Date.now()}`;
  const meta = reqMeta(req);
  // Ad click id saved on landing (the form page URL may no longer carry ?fbclid).
  if (!meta.fbc && attribution.fbclid) meta.fbc = `fb.1.${Number(attribution.ts) || Date.now()}.${attribution.fbclid}`;
  const lead = { ...data, background, pathway: pathway || null, extra, marketingConsent: body.marketingConsent === true, attribution, source: "apply_popup" };

  // Respond at once; the CRM write, automations and CAPI run after the response so the
  // popup never hangs on a slow database or email provider.
  after(async () => {
    await sendToCrm("application.submitted", { funnel: "A", lead, stage: "New Application" });
    await sendCapi({ eventName: "CompleteRegistration", eventId, email: data.email, phone: data.whatsapp, ip: meta.ip, ua: meta.ua, fbp: meta.fbp, fbc: meta.fbc, sourceUrl: meta.url, consent: body.analyticsConsent === true });
  });
  // Funnel A has no payment: the popup shows Dr. Shahid's welcome video + WhatsApp button.
  return NextResponse.json({ ok: true, next: null });
}
