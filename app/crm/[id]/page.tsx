import { Fragment } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/crm/auth";
import { runAutomations } from "@/lib/crm/automations";
import { WA_QUICK } from "@/lib/crm/channels";
import { db } from "@/lib/crm/db";
import { fmtDate } from "@/lib/crm/format";
import { STAGES } from "@/lib/crm/ingest";
import { getContact } from "@/lib/crm/queries";
import { sendCapi, sendToCrm } from "@/lib/server";

async function setStage(form: FormData) {
  "use server";
  await requireAdmin();
  const id = Number(form.get("id"));
  const stage = String(form.get("stage"));
  if (!STAGES.includes(stage as (typeof STAGES)[number])) return;
  const pg = await db();
  const prev = (await pg.query("select stage from crm_contacts where id = $1", [id])).rows[0]?.stage;
  await pg.query("update crm_contacts set stage = $2, updated_at = now() where id = $1", [id, stage]);
  await pg.query("insert into crm_events (contact_id, event, payload) values ($1, 'team.stage_changed', $2)", [id, { from: prev, to: stage }]);
  if (stage === "Paid / Enrolled" || stage === "Lost")
    await pg.query("update crm_jobs set status = 'cancelled' where contact_id = $1 and status = 'pending'", [id]);
  // Manually confirmed payment (e.g. bank transfer) → same receipt + onboarding as a gateway payment.
  if (stage === "Paid / Enrolled" && prev !== stage) {
    // Prefer the "Mark paid" button on an order (also tells Meta). Without an order, still onboard the student.
    await pg.query("update crm_orders set status = 'paid', updated_at = now() where contact_id = $1 and status = 'verifying'", [id]);
    await runAutomations("payment.verified", { source: "team" }, { contactId: id, isNew: false, stage, prevStage: prev });
  }
  redirect(`/crm/${id}`);
}

async function addNote(form: FormData) {
  "use server";
  await requireAdmin();
  const id = Number(form.get("id"));
  const body = String(form.get("body") || "").trim().slice(0, 4000);
  if (body) {
    const pg = await db();
    await pg.query("insert into crm_notes (contact_id, body) values ($1, $2)", [id, body]);
  }
  redirect(`/crm/${id}`);
}

/** Team confirms a bank transfer / receipt: same path as a gateway payment (CRM + Meta Purchase unless already sent). */
async function markPaid(form: FormData) {
  "use server";
  await requireAdmin();
  const id = Number(form.get("id"));
  const orderId = String(form.get("orderId"));
  const pg = await db();
  const o = (await pg.query("select o.*, c.email, c.whatsapp from crm_orders o join crm_contacts c on c.id = o.contact_id where o.order_id = $1 and o.contact_id = $2", [orderId, id])).rows[0];
  if (o && o.status !== "paid") {
    const amount = o.amount != null ? Number(o.amount) : undefined;
    await sendToCrm("payment.verified", { funnel: o.funnel || "A", orderId, amount, currency: o.currency || "PKR", method: o.method, email: o.email, whatsapp: o.whatsapp, source: "team", stage: "Paid / Enrolled" });
    // A receipt upload (funnel A or B, status "verifying") already sent Purchase (event_id purchase_<orderId>):
    // Meta only dedupes within 48h, so never send a second one for receipt orders.
    const receiptSent = !!o.receipt_path || (o.method === "bank" && o.status === "verifying");
    if (!receiptSent)
      await sendCapi({ eventName: "Purchase", eventId: `purchase_${orderId}`, email: o.email ?? undefined, phone: o.whatsapp ?? undefined, value: amount, currency: o.currency || "PKR", consent: true });
  }
  redirect(`/crm/${id}`);
}

/** Friendly names for the Apply / Pay form's extra fields. */
const EXTRA_LABELS: Record<string, string> = {
  city: "City",
  currently: "Currently",
  education: "Education",
  batch: "Batch",
  heardFrom: "Heard about us",
};

const label = (e: string) => e.replace(/[._]/g, " ");

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const data = await getContact(Number(id));
  if (!data) notFound();
  const { c, events, orders, notes, jobs } = data;
  const first = String(c.full_name || "").split(" ")[0] || "";
  const attribution = Object.entries((c.attribution || {}) as Record<string, string>).filter(([, v]) => v);
  const ex = (c.extra || {}) as Record<string, unknown>;
  const whyJoin = typeof ex.whyJoin === "string" ? ex.whyJoin : "";
  const extra = Object.entries(ex).filter(([k, v]) => k !== "whyJoin" && v !== "" && v != null).map(([k, v]) => [EXTRA_LABELS[k] || k, v] as const);

  return (
    <main className="crm-wrap">
      <p><Link href="/crm">← All leads</Link></p>
      <div className="crm-head">
        <div>
          <h1>{c.full_name || "(no name)"}</h1>
          <p className="crm-sub">Added {fmtDate(c.created_at)} · Funnel {c.funnel || "-"} · First source: {c.source || "-"}</p>
        </div>
        <form action={setStage} className="crm-row">
          <input type="hidden" name="id" value={c.id} />
          <select name="stage" defaultValue={c.stage}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
          <button className="crm-btn">Update stage</button>
        </form>
      </div>

      <div className="crm-grid">
        <div className="crm-card">
          <h2>Contact</h2>
          <dl>
            <dt>WhatsApp</dt><dd>{c.whatsapp || "-"}</dd>
            <dt>Email</dt><dd>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : "-"}</dd>
            {c.country && (<><dt>Country</dt><dd>{c.country}</dd></>)}
            <dt>Currently does</dt><dd>{c.background || "-"}</dd>
            <dt>Pathway</dt><dd>{c.pathway || "-"}</dd>
            <dt>Marketing consent</dt><dd>{c.marketing_consent ? "Yes" : "No"}</dd>
            {extra.map(([k, v]) => (<Fragment key={k}><dt>{k}</dt><dd>{String(v)}</dd></Fragment>))}
          </dl>
          {whyJoin && (
            <div className="crm-why">
              <h3>Why they want to join</h3>
              <p>{whyJoin}</p>
            </div>
          )}
          {c.whatsapp_digits && (
            <div className="crm-wa">
              <h3>WhatsApp</h3>
              {WA_QUICK.map((q) => (
                <a key={q.label} className="crm-btn wa" target="_blank" rel="noreferrer" href={`https://wa.me/${c.whatsapp_digits}?text=${encodeURIComponent(q.text(first))}`}>{q.label}</a>
              ))}
            </div>
          )}
          {attribution.length > 0 && (
            <>
              <h3>Attribution</h3>
              <dl>{attribution.map(([k, v]) => (<Fragment key={k}><dt>{k}</dt><dd>{String(v)}</dd></Fragment>))}</dl>
            </>
          )}
        </div>

        <div className="crm-card">
          <h2>Notes</h2>
          <form action={addNote} className="crm-note-form">
            <input type="hidden" name="id" value={c.id} />
            <textarea name="body" rows={3} placeholder="Call notes, objections, next step…" />
            <button className="crm-btn">Add note</button>
          </form>
          {notes.map((n) => (<div key={n.id} className="crm-note"><small>{fmtDate(n.at)}</small><p>{n.body}</p></div>))}

          {orders.length > 0 && (
            <>
              <h2>Orders</h2>
              <table className="crm-table small">
                <thead><tr><th>Order</th><th>Amount</th><th>Method</th><th>Status</th><th>Updated</th><th></th></tr></thead>
                <tbody>{orders.map((o) => (
                  <tr key={o.order_id}>
                    <td>{o.order_id}{o.txn_ref && <small>Ref: {o.txn_ref}</small>}</td>
                    <td>{o.amount != null ? `${o.currency} ${Number(o.amount).toLocaleString("en-PK")}` : "-"}</td>
                    <td>{o.method || "-"}{o.receipt_path && <small><a href={`/api/crm/receipt?order=${encodeURIComponent(o.order_id)}`} target="_blank" rel="noreferrer">View receipt</a></small>}</td>
                    <td>{o.status}</td>
                    <td>{fmtDate(o.updated_at)}</td>
                    <td>{o.status !== "paid" && (
                      <form action={markPaid}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="orderId" value={o.order_id} /><button className="crm-btn">Mark paid</button></form>
                    )}</td>
                  </tr>
                ))}</tbody>
              </table>
            </>
          )}

          {jobs.length > 0 && (
            <>
              <h2>Scheduled follow-ups</h2>
              <ul className="crm-list">{jobs.map((j) => (<li key={j.id}>{label(j.kind)} · {fmtDate(j.run_at)} · <b>{j.status}</b>{j.result ? ` (${j.result})` : ""}</li>))}</ul>
            </>
          )}
        </div>

        <div className="crm-card wide">
          <h2>Timeline</h2>
          <ul className="crm-timeline">
            {events.map((e) => (
              <li key={e.id} className={e.event.startsWith("automation.") ? "auto" : e.event.startsWith("team.") ? "team" : ""}>
                <b>{label(e.event)}</b> <small>{fmtDate(e.at)}</small>
                {e.event.startsWith("automation.") ? <span> · {e.payload.result}</span> : e.event === "team.stage_changed" ? <span> · {e.payload.from} → {e.payload.to}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
