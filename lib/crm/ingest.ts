import "server-only";
import { crmEnabled, db } from "./db";

/* ------------------------------------------------------------------
 * Turns every sendToCrm() event into a contact + timeline entry.
 * Contacts are matched by email first, then by WhatsApp digits, then by orderId.
 * ------------------------------------------------------------------ */

export const STAGES = [
  "New Inquiry",
  "Masterclass Registered",
  "New Application",
  "Consultation Requested",
  "Payment Pending",
  "Payment Verifying",
  "Paid / Enrolled",
  "Lost",
] as const;
export type Stage = (typeof STAGES)[number];

/** Automatic events only move a contact forward, never back (Lost is manual only). */
const RANK: Record<string, number> = {
  "New Inquiry": 0,
  "Masterclass Registered": 1,
  "New Application": 2,
  "Consultation Requested": 2,
  "Payment Pending": 3,
  "Payment Verifying": 4,
  "Paid / Enrolled": 5,
};

const EVENT_STAGE: Record<string, Stage> = {
  "resource.downloaded": "New Inquiry",
  "masterclass.registered": "Masterclass Registered",
  "application.submitted": "New Application",
  "consultation.requested": "Consultation Requested",
  "enrollment.form_submitted": "Payment Pending",
  "checkout.started": "Payment Pending",
  "checkout.incomplete": "Payment Pending",
  "payment.pending": "Payment Verifying",
  "payment.verified": "Paid / Enrolled",
};

type Obj = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
/** WhatsApp → international digits. Pakistani local numbers (03xx…) become 923xx…. */
export const digits = (v: string | null) => {
  if (!v) return null;
  let d = v.replace(/\D/g, "");
  if (/^03\d{9}$/.test(d)) d = `92${d.slice(1)}`;
  return d.replace(/^0+/, "") || null;
};

/** duplicate: this exact payment.verified was already recorded (gateway webhook + return URL both report it). */
export type IngestResult = { contactId: number | null; isNew: boolean; stage: string | null; prevStage: string | null; duplicate?: boolean };

export async function recordCrmEvent(event: string, payload: Obj): Promise<IngestResult | null> {
  if (!crmEnabled()) return null;
  const pg = await db();
  const lead = (payload.lead && typeof payload.lead === "object" ? payload.lead : {}) as Obj;
  const email = (s(lead.email) || s(payload.email))?.toLowerCase() || null;
  const whatsapp = s(lead.whatsapp) || s(payload.whatsapp) || s(payload.phone);
  const wa = digits(whatsapp);
  const tracker = s(payload.tracker);
  let orderId = s(payload.orderId);
  if (!orderId && tracker) orderId = (await pg.query("select order_id from crm_orders where tracker = $1", [tracker])).rows[0]?.order_id ?? null;
  const prevOrder = orderId ? (await pg.query("select status from crm_orders where order_id = $1", [orderId])).rows[0] : undefined;
  const duplicate = event === "payment.verified" && prevOrder?.status === "paid";
  const funnel = s(payload.funnel) || s(lead.funnel) || "A";
  const pStage = s(payload.stage);
  const stage = (pStage && pStage in RANK ? pStage : null) || EVENT_STAGE[event] || null;

  // 1. find the contact
  let row: Obj | undefined;
  if (email) row = (await pg.query("select * from crm_contacts where email = $1", [email])).rows[0];
  if (!row && wa && wa.length >= 7) row = (await pg.query("select * from crm_contacts where whatsapp_digits = $1 order by id limit 1", [wa])).rows[0];
  if (!row && orderId)
    row = (await pg.query("select c.* from crm_orders o join crm_contacts c on c.id = o.contact_id where o.order_id = $1", [orderId])).rows[0];

  const fields = {
    full_name: s(lead.fullName) || s(payload.name),
    country: s(lead.country),
    background: s(lead.background),
    pathway: s(lead.pathway) || s(payload.pathway),
    source: s(lead.source) || event,
  };
  const attribution = lead.attribution && typeof lead.attribution === "object" ? lead.attribution : {};
  const extra = lead.extra && typeof lead.extra === "object" ? lead.extra : {};
  const consent = lead.marketingConsent === true;

  let isNew = false;
  const prevStage = (row?.stage as string) ?? null;
  if (!row) {
    if (!email && !wa) {
      await pg.query("insert into crm_events (contact_id, event, payload) values (null, $1, $2)", [event, payload]);
      return { contactId: null, isNew: false, stage: null, prevStage: null, duplicate };
    }
    isNew = true;
    row = (
      await pg.query(
        `insert into crm_contacts (email, whatsapp, whatsapp_digits, full_name, country, background, pathway, stage, funnel, source,
           marketing_consent, attribution, extra, last_event, last_event_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,now())
         on conflict (email) do update set updated_at = now()
         returning *`,
        [email, whatsapp, wa, fields.full_name, fields.country, fields.background, fields.pathway, stage || "New Inquiry", funnel, fields.source, consent, attribution, extra, event],
      )
    ).rows[0];
  } else {
    const advance = stage && row.stage !== "Lost" && (RANK[stage] ?? -1) > (RANK[row.stage as string] ?? -1);
    row = (
      await pg.query(
        `update crm_contacts set
           email = coalesce(email, $2), whatsapp = coalesce($3, whatsapp), whatsapp_digits = coalesce($4, whatsapp_digits),
           full_name = coalesce($5, full_name), country = coalesce($6, country), background = coalesce($7, background),
           pathway = coalesce($8, pathway), stage = case when $9::text is not null then $9 else stage end,
           funnel = case when funnel is null then $10 when position($10 in funnel) > 0 then funnel else funnel || ',' || $10 end,
           marketing_consent = marketing_consent or $11,
           attribution = case when attribution = '{}'::jsonb then $12::jsonb else attribution end,
           extra = extra || $13::jsonb, last_event = $14, last_event_at = now(), updated_at = now()
         where id = $1 returning *`,
        [row.id, email, whatsapp, wa, fields.full_name, fields.country, fields.background, fields.pathway, advance ? stage : null,
         funnel, consent, attribution, extra, event],
      )
    ).rows[0];
  }
  const contactId = row!.id as number;

  if (orderId) {
    // never move a paid order back to an earlier status
    const status = prevOrder?.status === "paid" ? "paid" : event === "payment.verified" ? "paid" : event === "payment.pending" ? "verifying" : "started";
    await pg.query(
      `insert into crm_orders (order_id, contact_id, pathway, amount, currency, method, status, funnel, tracker, receipt_path, txn_ref)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       on conflict (order_id) do update set contact_id = coalesce(crm_orders.contact_id, $2),
         pathway = coalesce(crm_orders.pathway, $3),
         amount = coalesce($4, crm_orders.amount), currency = coalesce($5, crm_orders.currency),
         method = coalesce($6, crm_orders.method), status = $7, tracker = coalesce($9, crm_orders.tracker),
         receipt_path = coalesce($10, crm_orders.receipt_path), txn_ref = coalesce($11, crm_orders.txn_ref), updated_at = now()`,
      [orderId, contactId, fields.pathway, typeof payload.amount === "number" ? payload.amount : null, s(payload.currency) || "PKR", s(payload.method), status, funnel, tracker,
       s(payload.receiptPath), s(payload.txnRef)],
    );
  }

  await pg.query("insert into crm_events (contact_id, event, payload) values ($1, $2, $3)", [contactId, event, payload]);
  return { contactId, isNew, stage: row!.stage as string, prevStage, duplicate };
}
