import { NextResponse } from "next/server";
import { runDueJobs } from "@/lib/crm/automations";
import { crmEnabled } from "@/lib/crm/db";

/** Sends due follow-ups. Called every 15 min by .github/workflows/crm-cron.yml (or Vercel Cron) with CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  if (!crmEnabled()) return NextResponse.json({ ok: false, error: "DATABASE_URL not set" }, { status: 503 });
  return NextResponse.json({ ok: true, ...(await runDueJobs()) });
}
export const POST = GET;
export const dynamic = "force-dynamic";
