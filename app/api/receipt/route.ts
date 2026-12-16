import { after, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { readOrder, reqMeta, sendCapi, sendToCrm, str } from "@/lib/server";

type BOrder = { id: string; funnel: string; pathway: string; total: number; name: string; email: string; whatsapp: string; country: string };

const MAX = 10 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };

/**
 * Funnels A and B: bank-transfer receipt upload. Stores the file privately in Vercel Blob
 * (when BLOB_READ_WRITE_TOKEN is set), tells the CRM (payment.pending, stage
 * "Receipt Uploaded") and sends Meta CAPI Purchase with the browser's event_id.
 * The enrollment team still verifies the money landed before onboarding.
 */
export async function POST(req: Request) {
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid upload." }, { status: 400 });
  }
  const order = readOrder<BOrder>(str(fd.get("order"), 2000));
  if (!order || (order.funnel !== "A" && order.funnel !== "B") || !order.total) return NextResponse.json({ ok: false, error: "Your session expired. Please start again." }, { status: 400 });

  const file = fd.get("receipt");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ ok: false, errors: { receipt: "Please attach your payment screenshot or PDF." } }, { status: 422 });
  if (file.size > MAX) return NextResponse.json({ ok: false, errors: { receipt: "File is too large (max 10 MB)." } }, { status: 422 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ ok: false, errors: { receipt: "Please upload a JPG, PNG, WEBP, HEIC or PDF file." } }, { status: 422 });

  const txnRef = str(fd.get("txnRef"), 80);
  let receiptPath: string | null = null;
  let receiptUrl: string | null = null;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(`receipts/${order.id}.${ext}`, file, { access: "private", addRandomSuffix: true, contentType: file.type });
      receiptPath = blob.pathname;
      receiptUrl = blob.url;
    } catch (e) {
      console.error("[receipt] blob upload failed", e);
    }
  }

  const meta = reqMeta(req);
  // Fixed id shared with the browser Pixel and the CRM "Mark paid" Purchase → Meta de-duplicates.
  const eventId = `purchase_${order.id}`;
  // Answer the buyer at once; CRM, automations and CAPI run after the response.
  after(async () => {
    await sendToCrm("payment.pending", {
      funnel: order.funnel,
      orderId: order.id,
      pathway: order.pathway,
      amount: order.total,
      currency: "PKR",
      method: "bank",
      email: order.email,
      whatsapp: order.whatsapp,
      name: order.name,
      receiptPath,
      receiptUrl,
      receiptStored: !!receiptPath,
      txnRef: txnRef || undefined,
      stage: "Receipt Uploaded",
    });
    await sendCapi({ eventName: "Purchase", eventId, email: order.email, phone: order.whatsapp, value: order.total, currency: "PKR", ip: meta.ip, ua: meta.ua, fbp: meta.fbp, fbc: meta.fbc, sourceUrl: meta.url, consent: fd.get("analyticsConsent") === "true" });
  });

  return NextResponse.json({ ok: true, stored: !!receiptPath });
}
