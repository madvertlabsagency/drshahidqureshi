import { NextResponse } from "next/server";
import { GST_RATE, site } from "@/content/site";
import { readOrder, reqMeta, sendCapi, sendToCrm, signOrder, str } from "@/lib/server";
import { activeGateway, createSafepayCheckout, siteOrigin } from "@/lib/payments";

type Order = { id: string; funnel?: string; pathway: string; name: string; email: string; whatsapp: string; country: string; ts?: number };

/**
 * Initiates payment. Price is ALWAYS recomputed on the server from content/site.ts —
 * the browser never sends an amount.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const order = readOrder<Order>(str(body.order, 2000));
  if (!order) return NextResponse.json({ ok: false, error: "Your session expired. Please restart enrollment." }, { status: 400 });
  const p = site.pathways.find((x) => x.id === order.pathway);
  if (!p || p.feePKR == null) return NextResponse.json({ ok: false, error: "This pathway's fee is not yet published. Our team will contact you." }, { status: 409 });

  const method = str(body.method, 20);
  if (!["card", "bank"].includes(method)) return NextResponse.json({ ok: false, error: "Choose a payment method." }, { status: 422 });

  const total = Math.round(p.feePKR * (1 + GST_RATE));
  const funnel = order.funnel || "A";
  const meta = reqMeta(req);
  const pay = { funnel, orderId: order.id, pathway: p.id, amount: total, currency: "PKR", method, email: order.email, whatsapp: order.whatsapp };
  await sendToCrm("checkout.started", pay);
  await sendCapi({ eventName: "InitiateCheckout", eventId: str(body.eventId, 60) || order.id, email: order.email, phone: order.whatsapp, value: total, currency: "PKR", ip: meta.ip, ua: meta.ua, fbp: meta.fbp, fbc: meta.fbc, sourceUrl: meta.url, consent: body.analyticsConsent === true });

  const raw = str(body.order, 2000);
  const token = encodeURIComponent(raw);
  if (method === "card" && activeGateway() === "safepay") {
    try {
      const origin = siteOrigin(req);
      const base = baseOrder(order);
      const { url } = await createSafepayCheckout({
        orderId: order.id,
        amount: total,
        // The tracker is signed into the return path, so that URL can only confirm THIS order's payment.
        redirectUrl: (tracker) => `${origin}/api/payment/return/${signOrder({ ...base, total, tracker })}`,
        cancelUrl: `${origin}/checkout?order=${token}&cancelled=1`,
      });
      return NextResponse.json({ ok: true, next: url, external: true });
    } catch (e) {
      console.error("[checkout] safepay", e);
      return NextResponse.json({ ok: false, error: "Online payment is temporarily unavailable. Please try again or choose bank transfer." }, { status: 502 });
    }
  }
  await sendToCrm("payment.pending", pay);
  return NextResponse.json({ ok: true, next: `/checkout/pending?order=${token}&method=${method}` });
}

function baseOrder(o: Order) {
  const { id, funnel, pathway, name, email, whatsapp, country, ts } = o;
  return { id, funnel, pathway, name, email, whatsapp, country, ts };
}
