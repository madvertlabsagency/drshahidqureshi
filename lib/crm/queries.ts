import "server-only";
import { db } from "./db";

export type ContactFilter = { q?: string; stage?: string; funnel?: string; pathway?: string; seg?: string; from?: string; to?: string };

/** Saved segments: each is a SQL condition on crm_contacts. Shown as tabs on /crm and exportable. */
export const SEGMENTS: { id: string; label: string; hint: string; sql: string }[] = [
  { id: "not_enrolled", label: "Not enrolled", hint: "Everyone who hasn't paid yet (excludes Lost)", sql: "stage not in ('Paid / Enrolled', 'Lost')" },
  { id: "hot", label: "Hot: payment pending", hint: "Started checkout or sent a receipt", sql: "stage in ('Payment Pending', 'Payment Verifying')" },
  { id: "verify", label: "Receipts to verify", hint: "Payment sent, team must confirm", sql: "stage = 'Payment Verifying'" },
  { id: "follow_up", label: "Needs follow-up", hint: "Not enrolled, no activity for 3+ days", sql: "stage not in ('Paid / Enrolled', 'Lost') and coalesce(last_event_at, created_at) < now() - interval '3 days'" },
  { id: "new_week", label: "New this week", hint: "Added in the last 7 days", sql: "created_at > now() - interval '7 days'" },
  { id: "enrolled", label: "Enrolled", hint: "Paid students", sql: "stage = 'Paid / Enrolled'" },
  { id: "consent", label: "Marketing OK", hint: "Agreed to marketing messages, not enrolled", sql: "marketing_consent = true and stage <> 'Paid / Enrolled'" },
  { id: "lost", label: "Lost", hint: "Marked lost by the team", sql: "stage = 'Lost'" },
];

function where(f: ContactFilter) {
  const conds: string[] = [];
  const args: unknown[] = [];
  if (f.q) {
    args.push(`%${f.q.toLowerCase()}%`);
    const i = args.length;
    args.push(`%${f.q.replace(/\D/g, "") || "~none~"}%`);
    conds.push(`(lower(coalesce(full_name,'')) like $${i} or lower(coalesce(email,'')) like $${i} or whatsapp_digits like $${i + 1})`);
  }
  if (f.stage) {
    args.push(f.stage);
    conds.push(`stage = $${args.length}`);
  }
  if (f.funnel) {
    args.push(`%${f.funnel}%`);
    conds.push(`funnel like $${args.length}`);
  }
  const seg = SEGMENTS.find((s) => s.id === f.seg);
  if (seg) conds.push(`(${seg.sql})`);
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) {
    args.push(f.from);
    conds.push(`created_at >= ($${args.length}::date at time zone 'Asia/Karachi')`);
  }
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) {
    args.push(f.to);
    conds.push(`created_at < (($${args.length}::date + 1) at time zone 'Asia/Karachi')`);
  }
  if (f.pathway) {
    args.push(f.pathway);
    conds.push(`pathway = $${args.length}`);
  }
  return { sql: conds.length ? `where ${conds.join(" and ")}` : "", args };
}

export async function listContacts(f: ContactFilter, limit = 500) {
  const pg = await db();
  const w = where(f);
  const { rows } = await pg.query(`select * from crm_contacts ${w.sql} order by coalesce(last_event_at, created_at) desc limit ${Number(limit)}`, w.args);
  return rows;
}

export async function segmentCounts() {
  const pg = await db();
  const cols = SEGMENTS.map((s) => `count(*) filter (where ${s.sql})::int as "${s.id}"`).join(", ");
  const { rows } = await pg.query(`select ${cols} from crm_contacts`);
  return rows[0] as Record<string, number>;
}

export async function stageCounts() {
  const pg = await db();
  const { rows } = await pg.query("select stage, count(*)::int as n from crm_contacts group by stage");
  return Object.fromEntries(rows.map((r) => [r.stage, r.n])) as Record<string, number>;
}

export async function summary() {
  const pg = await db();
  const { rows } = await pg.query(`
    select
      (select count(*)::int from crm_contacts) as total,
      (select count(*)::int from crm_contacts where created_at > now() - interval '24 hours') as today,
      (select count(*)::int from crm_contacts where created_at > now() - interval '7 days') as week,
      (select coalesce(sum(amount),0)::float from crm_orders where status = 'paid') as revenue`);
  return rows[0] as { total: number; today: number; week: number; revenue: number };
}

export async function getContact(id: number) {
  const pg = await db();
  const c = (await pg.query("select * from crm_contacts where id = $1", [id])).rows[0];
  if (!c) return null;
  const [events, orders, notes, jobs] = await Promise.all([
    pg.query("select * from crm_events where contact_id = $1 order by at desc limit 200", [id]),
    pg.query("select * from crm_orders where contact_id = $1 order by created_at desc", [id]),
    pg.query("select * from crm_notes where contact_id = $1 order by at desc", [id]),
    pg.query("select * from crm_jobs where contact_id = $1 order by run_at", [id]),
  ]);
  return { c, events: events.rows, orders: orders.rows, notes: notes.rows, jobs: jobs.rows };
}
