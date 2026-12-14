import { NextResponse } from "next/server";
import { db, dbUrlVar } from "@/lib/crm/db";

export const dynamic = "force-dynamic";

/** Public, secret-free status check: is the CRM database reachable? */
export async function GET() {
  const envVar = dbUrlVar();
  if (!envVar) return NextResponse.json({ ok: false, db: "missing", hint: "No DATABASE_URL / POSTGRES_URL in this deployment's environment" }, { status: 503 });
  try {
    const pg = await db();
    await pg.query("select 1");
    // Secret-free activity summary (no names, emails or numbers) to debug lead capture.
    const counts = (await pg.query("select (select count(*) from crm_contacts)::int as contacts, (select count(*) from crm_events)::int as events, (select count(*) from crm_events where at > now() - interval '1 hour')::int as events_last_hour")).rows[0];
    const recent = (await pg.query("select event, payload->>'funnel' as funnel, at from crm_events order by at desc limit 15")).rows;
    return NextResponse.json({ ok: true, db: "connected", envVar, counts, recent });
  } catch (e) {
    const err = e as { code?: string; name?: string };
    return NextResponse.json({ ok: false, db: "error", envVar, code: err.code || err.name || "unknown" }, { status: 503 });
  }
}
