import type { Metadata } from "next";
import Link from "next/link";
import { Shell, SideSummary } from "@/components/ui/Shell";
import { Icon } from "@/components/ui/Icon";
import { Ph } from "@/components/ui/Ph";
import { formatPKR, site } from "@/content/site";
import { readOrder } from "@/lib/server";
import { CopyRow, ReceiptForm } from "./ReceiptForm";

export const metadata: Metadata = { title: "Complete your payment", robots: { index: false } };

type BOrder = { id: string; funnel: string; pathway: string; total: number; name: string; email: string; whatsapp: string };

/** Funnel B step 2: bank details + receipt upload on one page (no separate checkout / upload pages). */
export default async function Pay({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const order = readOrder<BOrder>(sp.order);
  const p = order && site.pathways.find((x) => x.id === order.pathway);
  if (!order || order.funnel !== "B" || !p)
    return (
      <Shell title="Let's restart your enrollment" lead="Your payment session was not found or has expired.">
        <div className="card center"><Link href="/b" className="btn btn-primary">Back to the program <Icon name="arrow" /></Link></div>
      </Shell>
    );
  const b = site.bank;
  const hasBank = !!(b.accountNumber || b.iban);
  return (
    <Shell steps={{ labels: ["Your details", "Pay & upload receipt", "Confirmed"], active: 1 }} eyebrow="Bank transfer" title="Transfer and Upload Your Receipt" lead={`Assalam o Alaikum, ${order.name.split(" ")[0]}. Send ${formatPKR(order.total)} to the account below, then upload the screenshot here.`}>
      <div className="form-shell">
        <div className="card">
          <h3 style={{ marginBottom: 4 }}>1. Transfer {formatPKR(order.total)}</h3>
          <p className="cta-note" style={{ marginTop: 0 }}>Bank app, internet banking, Raast, JazzCash or Easypaisa (send to bank account / IBAN). Please add the payment reference below.</p>
          {hasBank ? (
            <div className="bank-box">
              {b.bankName && <CopyRow label="Bank" value={b.bankName} />}
              {b.accountTitle && <CopyRow label="Account title" value={b.accountTitle} />}
              {b.accountNumber && <CopyRow label="Account number" value={b.accountNumber} />}
              {b.iban && <CopyRow label="IBAN" value={b.iban.replace(/\s/g, "")} display={b.iban} />}
              {b.swift && <CopyRow label="SWIFT (international)" value={b.swift} />}
              {b.branch && <CopyRow label="Branch" value={b.branch} />}
              <CopyRow label="Amount" value={String(order.total)} display={formatPKR(order.total)} />
              <CopyRow label="Payment reference" value={`${order.name} ${b.referenceSuffix}`} />
            </div>
          ) : (
            <p style={{ marginTop: 10 }}>
              Our team will share the bank details with you on WhatsApp right away. <Ph>Add bank details in content/site.ts → bank</Ph>
            </p>
          )}
          <h3 style={{ margin: "26px 0 4px" }}>2. Upload your payment receipt</h3>
          <ReceiptForm order={sp.order!} value={order.total} pathway={p.id} orderId={order.id} />
        </div>
        <SideSummary>
          <span className="eyebrow">Your order</span>
          <h3 style={{ color: "var(--ivory)" }}>GCE Batch 10, Phase 1: {p.name}</h3>
          <p style={{ marginBottom: 16 }}>{p.weeks} weeks{site.enrollment.commencementDate ? ` · starts ${site.enrollment.commencementDate}` : ""}</p>
          <div className="sum-line"><span>Order reference</span><span>{order.id}</span></div>
          <div className="sum-line total"><span>Total payable</span><span>{formatPKR(order.total)}</span></div>
          <div className="trust-mini">
            <div><Icon name="shield" /> Seat confirmed on WhatsApp after the team verifies your transfer (usually within a few hours)</div>
            <div><Icon name="lock" /> Your receipt is stored privately · <Link href="/refund-policy" style={{ color: "var(--gold)" }}>refund policy</Link></div>
          </div>
        </SideSummary>
      </div>
    </Shell>
  );
}
