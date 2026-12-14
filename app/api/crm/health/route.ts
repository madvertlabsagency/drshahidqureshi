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
    return NextResponse.json({ ok: true, db: "connected", envVar });
  } catch (e) {
    const err = e as { code?: string; name?: string };
    return NextResponse.json({ ok: false, db: "error", envVar, code: err.code || err.name || "unknown" }, { status: 503 });
  }
}
