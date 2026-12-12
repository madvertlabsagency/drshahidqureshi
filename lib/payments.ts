import "server-only";
import crypto from "node:crypto";

/* ------------------------------------------------------------------
 * Online payment gateway adapter (funnel B "Pay Now").
 *
 * PAYMENT_GATEWAY selects the adapter. Only "safepay" is implemented; anything else
 * (incl. "manual") keeps the old flow: pending page + bank transfer, no online charge.
 *
 * Flow (no database needed):
 *  1. /api/checkout creates a Safepay tracker for the SERVER-computed total.
 *  2. The customer pays on Safepay's hosted page.
 *  3. Safepay redirects to /api/payment/return/<signed order token>. We check that the
 *     returned tracker is the one we created for this order and that Safepay's signature
 *     over it is valid, then fire payment.verified + Meta Purchase and show /welcome.
 *  4. /api/payment/webhook is the backup if the customer closes the tab before step 3.
 * ------------------------------------------------------------------ */

export type Gateway = "safepay" | "manual";

export function activeGateway(): Gateway {
  const g = (process.env.PAYMENT_GATEWAY || "manual").toLowerCase();
  if (g === "safepay" && process.env.SAFEPAY_API_KEY && process.env.SAFEPAY_SECRET_KEY) return "safepay";
  return "manual";
}

function safepayEnv() {
  return process.env.SAFEPAY_ENV === "production" ? "production" : "sandbox";
}

const SAFEPAY = {
  production: { api: "https://api.getsafepay.com", checkout: "https://getsafepay.com/checkout/pay" },
  sandbox: { api: "https://sandbox.api.getsafepay.com", checkout: "https://sandbox.api.getsafepay.com/checkout/pay" },
};

/** Creates a Safepay payment tracker for `amount` (PKR) and returns the hosted checkout URL. */
export async function createSafepayCheckout(opts: { orderId: string; amount: number; redirectUrl: (tracker: string) => string; cancelUrl: string }) {
  const env = safepayEnv();
  const res = await fetch(`${SAFEPAY[env].api}/order/v1/init`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client: process.env.SAFEPAY_API_KEY, amount: opts.amount, currency: "PKR", environment: env }),
  });
  if (!res.ok) throw new Error(`Safepay init failed: ${res.status}`);
  const json = (await res.json()) as { data?: { token?: string } };
  const tracker = json.data?.token;
  if (!tracker) throw new Error("Safepay init returned no tracker");
  const params = new URLSearchParams({
    beacon: tracker,
    env,
    order_id: opts.orderId,
    source: "custom",
    redirect_url: opts.redirectUrl(tracker),
    cancel_url: opts.cancelUrl,
    webhooks: "true",
  });
  return { tracker, url: `${SAFEPAY[env].checkout}?${params}` };
}

function safeEqual(a: string, b: string) {
  return a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** Safepay's redirect signature: HMAC-SHA256(tracker) with the merchant secret key. */
export function verifySafepayReturn(tracker: string, sig: string) {
  const secret = process.env.SAFEPAY_SECRET_KEY;
  if (!secret || !tracker || !sig) return false;
  const expected = crypto.createHmac("sha256", secret).update(tracker).digest("hex");
  return safeEqual(sig, expected);
}

/** Safepay webhook: header x-sfpy-signature = HMAC-SHA512(JSON of body.data) with the webhook secret. */
export function verifySafepayWebhook(body: { data?: unknown }, signature: string) {
  const secret = process.env.SAFEPAY_WEBHOOK_SECRET;
  if (!secret || !signature || body.data == null) return false;
  const expected = crypto.createHmac("sha512", secret).update(Buffer.from(JSON.stringify(body.data))).digest("hex");
  return safeEqual(signature, expected);
}

/** Absolute site origin for gateway redirect URLs (the domain the customer is actually on). */
export function siteOrigin(req: Request) {
  const u = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") || u.host;
  if (!host) return (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const proto = req.headers.get("x-forwarded-proto") || u.protocol.replace(":", "");
  return `${proto}://${host}`;
}
