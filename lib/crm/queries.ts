import "server-only";
import { db } from "./db";

export type ContactFilter = { q?: string; stage?: string; funnel?: string; pathway?: string };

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
