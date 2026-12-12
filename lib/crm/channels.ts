import "server-only";

/* ------------------------------------------------------------------
 * Outbound channels. Each returns a short status string for the timeline.
 * Nothing is sent until the matching env vars are set ("not configured").
 *
 *   Email:    RESEND_API_KEY, CRM_FROM_EMAIL ("GCE Team <team@drshahidqureshi.com>")
 *   Alerts:   CRM_ALERT_EMAILS (comma separated)
 *   WhatsApp: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and an approved template
 *             name per message in WHATSAPP_TEMPLATE_<KIND> (e.g. WHATSAPP_TEMPLATE_WELCOME)
 * ------------------------------------------------------------------ */

type Obj = Record<string, unknown>;
const site = () => process.env.NEXT_PUBLIC_SITE_URL || "https://drshahidqureshi.vercel.app";

/** Email copy. Keep it short; {first} is the lead's first name. */
const EMAILS: Record<string, { subject: string; body: (v: { first: string }) => string }> = {
  welcome: {
    subject: "Welcome to GCE Batch 10",
    body: ({ first }) =>
      `Assalam o Alaikum ${first},\n\nThank you for your interest in the Global Certificate in Entrepreneurship, Batch 10 with Dr. Shahid Qureshi. Classes start Saturday 9 January 2027.\n\nOur team will contact you on WhatsApp shortly. You can also reserve your seat here: ${site()}/enroll\n\nGCE Team`,
  },
  checkout_followup_1h: {
    subject: "Your GCE Batch 10 seat is still waiting",
    body: ({ first }) =>
      `Assalam o Alaikum ${first},\n\nYou started your enrollment for GCE Batch 10 but the payment wasn't completed. If anything went wrong, just reply to this email or message us on WhatsApp and we'll help.\n\nComplete your enrollment: ${site()}/enroll\n\nGCE Team`,
  },
  checkout_followup_24h: {
    subject: "Seats for GCE Batch 10 are filling up",
    body: ({ first }) =>
      `Assalam o Alaikum ${first},\n\nA quick reminder that your GCE Batch 10 enrollment is still incomplete. Classes start 9 January 2027.\n\nComplete your enrollment: ${site()}/enroll\n\nGCE Team`,
  },
  paid: {
    subject: "You're enrolled in GCE Batch 10",
    body: ({ first }) =>
      `Assalam o Alaikum ${first},\n\nWelcome to GCE Batch 10! Your payment is confirmed. We'll share your class schedule and community link on WhatsApp before classes start on Saturday 9 January 2027.\n\nGCE Team`,
  },
};

async function resend(to: string[], subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.CRM_FROM_EMAIL;
  if (!key || !from) return "not configured";
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    return r.ok ? "sent" : `failed (${r.status})`;
  } catch {
    return "failed";
  }
}

export async function sendEmail(to: string, kind: string, vars: { first: string }) {
  const t = EMAILS[kind];
  if (!t) return "no template";
  return resend([to], t.subject, t.body(vars));
}

export async function teamAlert(subject: string, c: Obj) {
  const to = (process.env.CRM_ALERT_EMAILS || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (!to.length) return "not configured";
  const lines = [
    `Name: ${c.full_name ?? "-"}`,
    `Email: ${c.email ?? "-"}`,
    `WhatsApp: ${c.whatsapp ?? "-"}`,
    `Country: ${c.country ?? "-"}`,
    `Background: ${c.background ?? "-"}`,
    `Pathway: ${c.pathway ?? "-"}`,
    `Stage: ${c.stage}`,
    `Funnel: ${c.funnel ?? "-"}`,
    "",
    `Open in CRM: ${site()}/crm/${c.id}`,
  ];
  return resend(to, subject, lines.join("\n"));
}

export async function sendWhatsAppTemplate(to: string, kind: string, params: string[]) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env[`WHATSAPP_TEMPLATE_${kind.toUpperCase()}`];
  if (!token || !phoneId || !template) return "not configured";
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to.replace(/\D/g, ""),
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: params.length ? [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] : undefined,
        },
      }),
    });
    return r.ok ? "sent" : `failed (${r.status})`;
  } catch {
    return "failed";
  }
}

/** Prefilled click-to-chat messages the team can send by hand from the CRM. */
export const WA_QUICK: { label: string; text: (first: string) => string }[] = [
  { label: "Intro", text: (f) => `Assalam o Alaikum ${f}, this is the GCE team from Dr. Shahid Qureshi's office. Thank you for applying for GCE Batch 10. Do you have a minute to talk about which pathway suits you?` },
  { label: "Payment help", text: (f) => `Assalam o Alaikum ${f}, we noticed your GCE Batch 10 enrollment isn't complete yet. Can we help you with the payment?` },
  { label: "Payment received", text: (f) => `Assalam o Alaikum ${f}, we've received your payment. Welcome to GCE Batch 10! Classes start Saturday 9 January 2027.` },
];
