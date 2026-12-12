import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sendCapi, sendToCrm } from "@/lib/server";
import { activeGateway, verifySafepayWebhook } from "@/lib/payments";

/**
 * Payment gateway webhook — server-to-server confirmation, backup for the customer
 * closing the tab before /api/payment/return. Verify signature → CRM payment.verified.
 * The CRM de-duplicates payment.verified by orderId / tracker.
 */
export async function POST(req: Request) {
  const raw = await req.text();

  if (activeGateway() === "safepay") {
    let body: { data?: Record<string, unknown> };
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    if (!verifySafepayWebhook(body, req.headers.get("x-sfpy-signature") || "")) return NextResponse.json({ ok: false }, { status: 401 });
    const d = body.data || {};
    const n = (d.notification || d) as Record<string, unknown>;
    const meta = (n.metadata || {}) as Record<string, unknown>;
    const type = String(d.type || "");
    const state = String(n.state || "");
    if (!/payment[:.]created|payment[:.]succeeded/.test(type) && !/PAID|COMPLETED|captured/i.test(state)) {
      return NextResponse.json({ ok: true, ignored: true });
    }
    const orderId = String(meta.order_id || n.order_id || "");
    await sendToCrm("payment.verified", {
      funnel: orderId.startsWith("GCE10-B-") ? "B" : "A",
      orderId,
      tracker: n.tracker,
      reference: n.reference,
      amount: n.amount,
      currency: n.currency || "PKR",
      method: "card",
      gateway: "safepay",
      email: (n.user as string) || undefined,
      source: "webhook",
      stage: "Paid / Enrolled",
    });
    return NextResponse.json({ ok: true });
  }

  // Generic HMAC-SHA256 (x-signature) for other gateways / manual confirmations.
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "Webhook not configured" }, { status: 503 });

  const sig = req.headers.get("x-signature") || "";
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const evt = JSON.parse(raw) as { status: string; orderId: string; amount: number; currency: string; email?: string; phone?: string };
  if (evt.status !== "paid") return NextResponse.json({ ok: true, ignored: true });

  await sendToCrm("payment.verified", {
    funnel: evt.orderId.startsWith("GCE10-B-") ? "B" : "A",
    orderId: evt.orderId,
    amount: evt.amount,
    currency: evt.currency,
    method: "card",
    email: evt.email,
    whatsapp: evt.phone,
    stage: "Paid / Enrolled",
  });
  await sendCapi({ eventName: "Purchase", eventId: `purchase_${evt.orderId}`, email: evt.email, phone: evt.phone, value: evt.amount, currency: evt.currency, consent: true });
  return NextResponse.json({ ok: true });
}
