import { NextResponse } from "next/server";
import { readOrder, reqMeta, sendCapi, sendToCrm, signOrder } from "@/lib/server";
import { verifySafepayReturn } from "@/lib/payments";

type Bound = { id: string; funnel?: string; pathway: string; name: string; email: string; whatsapp: string; country: string; ts?: number; total: number; tracker: string };

/**
 * Safepay sends the customer back here after paying (GET query or POST form, both handled).
 * Paid only if (a) the path token is ours and unmodified, (b) the returned tracker is the one we
 * created for this order, and (c) Safepay's HMAC signature over that tracker is valid.
 */
async function handle(req: Request, token: string) {
  const url = new URL(req.url);
  const params = new URLSearchParams(url.search);
  if (req.method === "POST") {
    const ct = req.headers.get("content-type") || "";
    try {
      if (ct.includes("application/json")) {
        for (const [k, v] of Object.entries((await req.json()) as Record<string, unknown>)) params.set(k, String(v));
      } else {
        const fd = await req.formData();
        fd.forEach((v, k) => params.set(k, String(v)));
      }
    } catch {}
  }
  const order = readOrder<Bound>(decodeURIComponent(token));
  const tracker = params.get("tracker") || params.get("beacon") || "";
  const sig = params.get("sig") || params.get("signature") || "";
  const origin = `${url.protocol}//${req.headers.get("x-forwarded-host") || url.host}`;

  if (!order) return NextResponse.redirect(`${origin}/welcome`, 303);
  const { total, tracker: expected, ...base } = order;
  const paid = !!expected && tracker === expected && verifySafepayReturn(tracker, sig);

  if (!paid) {
    console.warn("[payment:return] not verified", order.id);
    return NextResponse.redirect(`${origin}/welcome?order=${encodeURIComponent(signOrder(base))}`, 303);
  }

  const meta = reqMeta(req);
  await sendToCrm("payment.verified", {
    funnel: base.funnel || "A",
    orderId: base.id,
    pathway: base.pathway,
    amount: total,
    currency: "PKR",
    method: "card",
    gateway: "safepay",
    tracker,
    reference: params.get("reference") || undefined,
    email: base.email,
    whatsapp: base.whatsapp,
    stage: "Paid / Enrolled",
  });
  await sendCapi({ eventName: "Purchase", eventId: `purchase_${base.id}`, email: base.email, phone: base.whatsapp, value: total, currency: "PKR", ip: meta.ip, ua: meta.ua, fbp: meta.fbp, fbc: meta.fbc, consent: true });

  const receipt = signOrder({ ...base, total, paid: true, tracker });
  return NextResponse.redirect(`${origin}/welcome?order=${encodeURIComponent(receipt)}`, 303);
}

export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  return handle(req, (await ctx.params).token);
}
export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  return handle(req, (await ctx.params).token);
}
