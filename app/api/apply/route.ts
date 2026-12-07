import { NextResponse } from "next/server";
import { professionalBackgrounds } from "@/content/site";
import { reqMeta, sendCapi, sendToCrm, str, validateContact } from "@/lib/server";

/**
 * Apply Now popup: the funnel's main lead capture.
 * Creates the CRM lead and sends Meta CompleteRegistration (CAPI) with the same event_id
 * the browser pixel used, so Meta deduplicates the two.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (str(body.company)) return NextResponse.json({ ok: true, next: null }); // honeypot

  const { data, errors } = validateContact(body);
  const background = str(body.background, 60);
  const pathway = str(body.pathway, 20);
  const acceptTerms = body.acceptTerms === true;
  if (!professionalBackgrounds.includes(background)) errors.background = "Please select your background.";
  if (!acceptTerms) errors.acceptTerms = "Please accept the enrollment terms and privacy policy.";
  if (Object.keys(errors).length) return NextResponse.json({ ok: false, errors }, { status: 422 });

  const attribution = typeof body.attribution === "object" && body.attribution ? (body.attribution as Record<string, string>) : {};
  const eventId = str(body.eventId, 60) || `apply_${Date.now()}`;
  const meta = reqMeta(req);
  const lead = { ...data, background, pathway: pathway || null, marketingConsent: body.marketingConsent === true, attribution, source: "apply_popup" };

  await sendToCrm("application.submitted", { lead, stage: "New Application" });
  await sendCapi({ eventName: "CompleteRegistration", eventId, email: data.email, phone: data.whatsapp, ip: meta.ip, ua: meta.ua, sourceUrl: meta.url, consent: body.analyticsConsent === true });

  return NextResponse.json({ ok: true, next: null });
}
