import "server-only";
import { db } from "./db";
import type { IngestResult } from "./ingest";
import { sendEmail, sendWhatsAppTemplate, teamAlert } from "./channels";
import { pushTeam } from "./push";

/* ------------------------------------------------------------------
 * Automation rules. Runs right after an event is stored.
 * Instant actions run inline; delayed ones become rows in crm_jobs and are
 * sent by /api/crm/cron (called every 15 min by .github/workflows/crm-cron.yml).
 * Every action is logged on the contact's timeline as automation.*.
 * ------------------------------------------------------------------ */

type Obj = Record<string, unknown>;

const HOUR = 3600_000;

/** Delayed follow-ups: kind → delay. Cancelled automatically once the contact pays. */
export const FOLLOW_UPS: Record<string, { after: number; label: string }> = {
  checkout_followup_1h: { after: 1 * HOUR, label: "Checkout follow-up (1 hour)" },
  checkout_followup_24h: { after: 24 * HOUR, label: "Checkout follow-up (24 hours)" },
};

export async function logAutomation(contactId: number, kind: string, result: string) {
  const pg = await db();
  await pg.query("insert into crm_events (contact_id, event, payload) values ($1, $2, $3)", [contactId, `automation.${kind}`, { result }]);
}

async function schedule(contactId: number, kind: string) {
  const pg = await db();
  const f = FOLLOW_UPS[kind];
  await pg.query(
    `insert into crm_jobs (contact_id, kind, run_at) values ($1, $2, now() + ($3 || ' milliseconds')::interval)
     on conflict (contact_id, kind) do nothing`,
    [contactId, kind, String(f.after)],
  );
}

async function cancel(contactId: number, prefix: string) {
  const pg = await db();
  await pg.query("update crm_jobs set status = 'cancelled' where contact_id = $1 and status = 'pending' and kind like $2", [contactId, `${prefix}%`]);
}

async function contact(id: number) {
  const pg = await db();
  return (await pg.query("select * from crm_contacts where id = $1", [id])).rows[0] as Obj | undefined;
}

export async function runAutomations(event: string, payload: Obj, res: IngestResult) {
  if (!res.contactId || res.duplicate) return;
  const id = res.contactId;
  const c = await contact(id);
  if (!c) return;
  const first = String(c.full_name || "").split(" ")[0] || "there";

  // New person in the CRM → tell the team (phone push + optional email).
  if (res.isNew) {
    const ex = (c.extra || {}) as Record<string, string>;
    const where = [c.background, ex.city || c.country, c.funnel ? `Funnel ${c.funnel}` : ""].filter(Boolean).join(" · ");
    await logAutomation(id, "team_push", await pushTeam(`🔔 New lead: ${c.full_name || c.email}`, where || String(c.stage), `/crm/${id}`, `lead-${id}`));
    const r = await teamAlert(`New lead: ${c.full_name || c.email} (${event})`, c);
    await logAutomation(id, "team_alert", r);
  }

  // Lead captured → welcome (only once per contact).
  if (res.isNew && ["application.submitted", "enrollment.form_submitted", "masterclass.registered", "resource.downloaded", "consultation.requested"].includes(event)) {
    if (c.email) await logAutomation(id, "welcome_email", await sendEmail(String(c.email), "welcome", { first }));
    if (c.whatsapp) await logAutomation(id, "welcome_whatsapp", await sendWhatsAppTemplate(String(c.whatsapp), "welcome", [first]));
  }

  if (event === "checkout.started") {
    for (const kind of Object.keys(FOLLOW_UPS)) await schedule(id, kind);
  }

  if (event === "payment.pending") {
    await cancel(id, "checkout_"); // they've paid / sent a receipt: no "complete your payment" nudges
    const receipt = payload.receiptStored ? ", receipt uploaded" : "";
    await logAutomation(id, "team_push_payment", await pushTeam(`💰 Payment to verify: ${c.full_name || c.email}`, `${payload.amount ?? "?"} PKR · ${payload.method || "bank"}${receipt}`, `/crm/${id}`, `pay-${id}`));
    const r = await teamAlert(`Payment to verify: ${c.full_name || c.email} (${payload.method || "manual"}, ${payload.amount ?? "?"} PKR${receipt})`, c);
    await logAutomation(id, "team_alert_payment", r);
  }

  if (event === "payment.verified") {
    await cancel(id, "checkout_");
    if (c.email) await logAutomation(id, "receipt_email", await sendEmail(String(c.email), "paid", { first }));
    if (c.whatsapp) await logAutomation(id, "onboarding_whatsapp", await sendWhatsAppTemplate(String(c.whatsapp), "paid", [first]));
  }
}

/** Runs due jobs; called by the cron route. */
export async function runDueJobs(limit = 50) {
  const pg = await db();
  const { rows } = await pg.query(
    `update crm_jobs set status = 'running' where id in (
       select id from crm_jobs where status = 'pending' and run_at <= now() order by run_at limit $1 for update skip locked)
     returning *`,
    [limit],
  );
  let sent = 0;
  for (const job of rows) {
    const c = await contact(job.contact_id);
    let result = "skipped";
    if (c && c.stage !== "Paid / Enrolled" && c.stage !== "Lost") {
      const first = String(c.full_name || "").split(" ")[0] || "there";
      const parts: string[] = [];
      if (c.email && c.marketing_consent) parts.push(`email: ${await sendEmail(String(c.email), job.kind, { first })}`);
      if (c.whatsapp && c.marketing_consent) parts.push(`whatsapp: ${await sendWhatsAppTemplate(String(c.whatsapp), job.kind, [first])}`);
      result = parts.join(" · ") || "no consent";
      sent++;
    }
    await pg.query("update crm_jobs set status = 'done', result = $2 where id = $1", [job.id, result]);
    if (c) await logAutomation(job.contact_id, job.kind, result);
  }
  return { processed: rows.length, sent };
}
