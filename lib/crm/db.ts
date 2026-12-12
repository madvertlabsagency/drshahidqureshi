import "server-only";
import { Pool } from "pg";

/* ------------------------------------------------------------------
 * CRM database (Postgres: Neon / Supabase / any). Set DATABASE_URL.
 * The schema is created on first use, so no migration step is needed.
 * ------------------------------------------------------------------ */

declare global {
  // eslint-disable-next-line no-var
  var __crmPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __crmSchema: Promise<void> | undefined;
}

export function crmEnabled() {
  return Boolean(process.env.DATABASE_URL);
}

function pool() {
  if (!globalThis.__crmPool) {
    const url = process.env.DATABASE_URL!;
    const local = /localhost|127\.0\.0\.1|host=\/|@\/|%2Ftmp/.test(url);
    globalThis.__crmPool = new Pool({ connectionString: url, max: 3, ssl: local ? undefined : { rejectUnauthorized: false } });
  }
  return globalThis.__crmPool;
}

const SCHEMA = `
create table if not exists crm_contacts (
  id serial primary key,
  email text unique,
  whatsapp text,
  whatsapp_digits text,
  full_name text,
  country text,
  background text,
  pathway text,
  stage text not null default 'New Inquiry',
  funnel text,
  source text,
  marketing_consent boolean default false,
  attribution jsonb default '{}'::jsonb,
  extra jsonb default '{}'::jsonb,
  owner text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_event text,
  last_event_at timestamptz
);
create index if not exists crm_contacts_wa on crm_contacts (whatsapp_digits);
create index if not exists crm_contacts_stage on crm_contacts (stage);
create table if not exists crm_events (
  id serial primary key,
  contact_id int references crm_contacts(id) on delete cascade,
  event text not null,
  payload jsonb not null,
  at timestamptz not null default now()
);
create index if not exists crm_events_contact on crm_events (contact_id, at desc);
create table if not exists crm_orders (
  order_id text primary key,
  contact_id int references crm_contacts(id) on delete set null,
  pathway text,
  amount numeric,
  currency text,
  method text,
  status text,
  funnel text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table crm_orders add column if not exists tracker text;
alter table crm_orders add column if not exists receipt_path text;
alter table crm_orders add column if not exists txn_ref text;
create index if not exists crm_orders_tracker on crm_orders (tracker);
create table if not exists crm_notes (
  id serial primary key,
  contact_id int references crm_contacts(id) on delete cascade,
  body text not null,
  at timestamptz not null default now()
);
create table if not exists crm_jobs (
  id serial primary key,
  contact_id int references crm_contacts(id) on delete cascade,
  kind text not null,
  run_at timestamptz not null,
  status text not null default 'pending',
  result text,
  created_at timestamptz not null default now(),
  unique (contact_id, kind)
);
create index if not exists crm_jobs_due on crm_jobs (status, run_at);
`;

export async function db() {
  const p = pool();
  if (!globalThis.__crmSchema) {
    globalThis.__crmSchema = p.query(SCHEMA).then(() => undefined);
    globalThis.__crmSchema.catch(() => (globalThis.__crmSchema = undefined));
  }
  await globalThis.__crmSchema;
  return p;
}
