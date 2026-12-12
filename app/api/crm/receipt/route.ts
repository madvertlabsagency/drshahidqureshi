import { get } from "@vercel/blob";
import { isAdmin } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";

export const dynamic = "force-dynamic";

/** Streams a private payment receipt (Vercel Blob) to a signed-in team member. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const orderId = new URL(req.url).searchParams.get("order") || "";
  const pg = await db();
  const path = (await pg.query("select receipt_path from crm_orders where order_id = $1", [orderId])).rows[0]?.receipt_path;
  if (!path) return new Response("No receipt", { status: 404 });
  const r = await get(path, { access: "private" });
  if (!r || r.statusCode !== 200) return new Response("Receipt not found", { status: 404 });
  // Only images and PDFs open inline; anything else downloads, so an uploaded file can never run as a page here.
  const ct = r.blob.contentType || "application/octet-stream";
  const inline = /^image\/(png|jpe?g|webp|gif|heic)$|^application\/pdf$/.test(ct);
  return new Response(r.stream, {
    headers: {
      "content-type": inline ? ct : "application/octet-stream",
      "content-disposition": inline ? "inline" : "attachment",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
