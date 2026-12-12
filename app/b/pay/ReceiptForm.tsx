"use client";
import { useState } from "react";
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

export function ReceiptForm({ order, value, pathway, orderId }: { order: string; value: number; pathway: string; orderId: string }) {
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
      track("receipt_submitted", { pathway, value, currency: "PKR", funnel: "B" }, eventId);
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
