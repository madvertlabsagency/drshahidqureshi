import { isAdmin } from "@/lib/crm/auth";
import { listContacts } from "@/lib/crm/queries";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rows = await listContacts(sp, 20000);
  const cols = ["id", "full_name", "email", "whatsapp", "country", "background", "pathway", "stage", "funnel", "source", "marketing_consent", "last_event", "last_event_at", "created_at", "attribution", "extra"];
  // Form fields stored in `extra` (city, currently, education, whyJoin, batch, heardFrom…) get their own columns.
  const extraKeys = [...new Set(rows.flatMap((r) => Object.keys(r.extra || {})))];
  const head = [...cols.filter((c) => c !== "extra"), ...extraKeys];
  const csv = [
    head.join(","),
    ...rows.map((r) => [...cols.filter((c) => c !== "extra").map((c) => cell(r[c] instanceof Date ? r[c].toISOString() : r[c])), ...extraKeys.map((k) => cell(r.extra?.[k]))].join(",")),
  ].join("\n");
  return new Response("﻿" + csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="gce-leads${sp.seg ? `-${sp.seg.replace(/[^a-z_]/g, "")}` : ""}-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
