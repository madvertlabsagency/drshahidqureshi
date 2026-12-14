import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/crm/auth";
import { pushTeam, removeSubscription, saveSubscription, vapidKeys } from "@/lib/crm/push";

export const dynamic = "force-dynamic";

/** GET: VAPID public key. POST: save this device. DELETE: remove it. PUT: send a test notification. */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, publicKey: (await vapidKeys()).publicKey });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { sub?: { endpoint?: string }; label?: string } | null;
  if (!body?.sub?.endpoint || !/^https:\/\//.test(body.sub.endpoint)) return NextResponse.json({ ok: false }, { status: 400 });
  await saveSubscription(body.sub as { endpoint: string }, String(body.label || "device"));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { endpoint?: string } | null;
  if (body?.endpoint) await removeSubscription(body.endpoint);
  return NextResponse.json({ ok: true });
}

export async function PUT() {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  const r = await pushTeam("GCE CRM notifications are on ✅", "You'll get an alert here for every new lead.", "/crm", "test");
  return NextResponse.json({ ok: true, result: r });
}
