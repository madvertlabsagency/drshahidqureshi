"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { whatsappHref } from "@/components/ui/Button";
import { site } from "@/content/site";
import { hasConsent, track } from "@/lib/tracking";

export function CopyRow({ label, value, display }: { label: string; value: string; display?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="bank-row">
      <span>{label}</span>
      <b>{display || value}</b>
      <button
        type="button"
        className="copy-btn"
        onClick={() => {
          navigator.clipboard?.writeText(value).then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          });
        }}
      >
        {done ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function ReceiptForm({ order, value, pathway, orderId, funnel }: { order: string; value: number; pathway: string; orderId: string; funnel: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState<null | { stored: boolean }>(null);
  const wa = whatsappHref(site.contact.whatsapp, `Assalam o Alaikum, here is my payment receipt for GCE Batch 10, order ${orderId}.`);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    const fd = new FormData(e.currentTarget);
    // Same id the CRM "Mark paid" button uses, so Meta counts this Purchase only once.
    const eventId = `purchase_${orderId}`;
    fd.set("order", order);
    fd.set("eventId", eventId);
    fd.set("analyticsConsent", String(hasConsent()));
    try {
      const res = await fetch("/api/receipt", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setErr(json.errors?.receipt || "");
        setMsg(json.error || (json.errors?.receipt ? "" : "Upload failed. Please try again or send the receipt on WhatsApp."));
        setBusy(false);
        return;
      }
      track("receipt_submitted", { pathway, value, currency: "PKR", funnel }, eventId);
      setDone({ stored: !!json.stored });
    } catch {
      setMsg("Upload failed. Please try again or send the receipt on WhatsApp.");
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className="pop-done" role="status" style={{ textAlign: "center", padding: "18px 0" }}>
        <span className="success-ring sm"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
        <h3>Receipt Received, JazakAllah!</h3>
        <p className="pop-sub">Our team will verify your transfer and confirm your seat in GCE Batch 10 on WhatsApp, usually within a few hours. Order {orderId}.</p>
        {!done.stored && <a href={wa} target="_blank" rel="noopener" className="btn btn-emerald">Also send it on WhatsApp</a>}
      </div>
    );

  return (
    <form onSubmit={submit} noValidate>
      <div className={`field${err ? " has-err" : ""}`}>
        <label htmlFor="receipt">Payment screenshot or PDF</label>
        <input id="receipt" name="receipt" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" required />
        {err && <span className="err">{err}</span>}
      </div>
      <div className="field">
        <label htmlFor="txnRef">Transaction ID (optional)</label>
        <input id="txnRef" name="txnRef" placeholder="e.g. TID / reference from your bank app" />
      </div>
      <button className="btn btn-primary btn-lg btn-block" disabled={busy} style={{ marginTop: 12 }}>
        {busy ? "Uploading…" : "Submit Payment Receipt"} {!busy && <Icon name="arrow" />}
      </button>
      <div className={`form-msg${msg ? " show" : ""}`} role="alert">{msg}</div>
      <p className="cta-note" style={{ textAlign: "center" }}>
        Upload not working? <a href={wa} target="_blank" rel="noopener">Send the screenshot on WhatsApp</a>.
      </p>
    </form>
  );
}

/** Fires browser InitiateCheckout once per order, same event_id as the server CAPI call (ic_<orderId>). */
export function CheckoutTracker({ orderId, value, funnel }: { orderId: string; value: number; funnel: string }) {
  useEffect(() => {
    const key = `ic_${orderId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    track("begin_checkout", { pathway: "discover", value, currency: "PKR", funnel }, key);
  }, [orderId, value, funnel]);
  return null;
}

/** Floating WhatsApp button for questions before paying. */
export function WhatsAppWidget({ orderId }: { orderId: string }) {
  const href = whatsappHref(site.contact.whatsapp, `Assalam o Alaikum, I have a question about paying for GCE Batch 10 (order ${orderId}).`);
  return (
    <a href={href} target="_blank" rel="noopener" className="wa-float" aria-label="Ask a question on WhatsApp" onClick={() => track("whatsapp_click", { placement: "pay_page" })}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3Z"/></svg>
      <span>Questions? WhatsApp us</span>
    </a>
  );
}
