"use client";
import Image from "next/image";
import { priorityLabel } from "./CtaLabel";
import { whatsappHref } from "./Button";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { LeadForm } from "./LeadForm";
import { track } from "@/lib/tracking";
import { site, type PathwayId } from "@/content/site";

/**
 * 1) Enrollment application popup: every link to /enroll opens this modal instead of a new page
 *    (the link stays as a no-JS fallback). The pathway in the link is preselected.
 * 2) Interest popup: appears once per session after a short delay, with Dr. Shahid's photo.
 */
export function Popups({ variant = "A" }: { variant?: "A" | "B" }) {
  const [enroll, setEnroll] = useState<null | PathwayId | "guidance" | "any">(null);
  const [done, setDone] = useState(false);
  const [interest, setInterest] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a[href^='/enroll']") as HTMLAnchorElement | null;
      if (!a || e.metaKey || e.ctrlKey) return;
      // Capture phase + stopPropagation: stops next/link from navigating to /enroll before the popup opens.
      e.preventDefault();
      e.stopPropagation();
      const p = new URL(a.href).searchParams.get("pathway") as PathwayId | null;
      setInterest(false);
      setDone(false);
      setEnroll(p || "any");
      track("enroll_popup_open", { pathway: p || "none", funnel: variant });
    };
    document.addEventListener("click", onClick, true);

    let shown = false;
    try {
      shown = sessionStorage.getItem("gce_interest_seen") === "1";
    } catch {}
    const t = shown
      ? undefined
      : setTimeout(() => {
          setEnroll((cur) => {
            if (!cur) setInterest(true);
            return cur;
          });
          try {
            sessionStorage.setItem("gce_interest_seen", "1");
          } catch {}
        }, 7000);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (t) clearTimeout(t);
    };
  }, [variant]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (setEnroll(null), setInterest(false));
    document.addEventListener("keydown", esc);
    document.body.style.overflow = enroll ? "hidden" : "";
    return () => {
      document.removeEventListener("keydown", esc);
      // Popup unmounts when the form navigates to the next page: never leave the page scroll-locked.
      document.body.style.overflow = "";
    };
  }, [enroll]);

  return (
    <AnimatePresence>
      {enroll && (
        <motion.div key="enroll" className="pop-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && setEnroll(null)}>
          <motion.div className="pop pop-enroll" role="dialog" aria-modal="true" aria-label={variant === "B" ? "GCE Batch 10 enrollment" : "GCE Batch 10 application"} initial={{ y: 40, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, opacity: 0 }}>
            <button className="pop-x" onClick={() => setEnroll(null)} aria-label="Close">×</button>
            <div className="pop-side">
              <Image src="/img/sir/pointing-crop.webp" alt="Dr. Shahid Qureshi" fill sizes="320px" style={{ objectFit: "cover", objectPosition: "50% 15%" }} />
              <div className="pop-side-cap">
                <b>GCE Batch 10</b>
                <span>Starts Saturday, 9 January 2027</span>
              </div>
            </div>
            <div className="pop-body">
              {done ? (
                <div className="pop-done" role="status">
                  <span className="success-ring sm"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
                  <h3>Application Received</h3>
                  <p className="pop-sub">Thank you. Dr. Shahid&apos;s team will contact you on WhatsApp to confirm your seat in GCE Batch 10 and help you choose the right pathway.</p>
                  <a href={whatsappHref(site.contact.whatsapp, "Assalam o Alaikum, I just applied for GCE Batch 10. How do I pay?")} target="_blank" rel="noopener" className="btn btn-emerald">Ask us on WhatsApp</a>
                </div>
              ) : variant === "B" ? (
                <>
                  <span className="eyebrow">GCE Batch 10 · Phase 1</span>
                  <h3>Start Your GCE Journey</h3>
                  <p className="pop-sub">Begin with Phase 1 (Discover){site.enrollment.commencementDate ? `, starting ${site.enrollment.commencementDate}` : ""}. Enter your details and you go straight to the payment page.{site.enrollment.admissionsClose ? ` Admissions close ${site.enrollment.admissionsClose}.` : ""}</p>
                  <LeadForm kind="buy" submitLabel={priorityLabel()} />
                </>
              ) : (
                <>
                  <span className="eyebrow">Apply now · Batch 10</span>
                  <h3>Reserve Your Place in GCE Batch 10</h3>
                  <p className="pop-sub">Takes less than a minute. Next you go straight to the payment page for Phase 1 (Discover).{site.enrollment.admissionsClose ? ` Admissions close ${site.enrollment.admissionsClose}.` : ""}</p>
                  <LeadForm kind="apply" submitLabel="Continue to Payment" defaultPathway={enroll === "any" ? undefined : enroll} onDone={() => setDone(true)} />
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
      {interest && !enroll && (
        <motion.div key="interest" className="pop-interest" role="dialog" aria-label="Register your interest" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}>
          <button className="pop-x" onClick={() => setInterest(false)} aria-label="Close">×</button>
          <div className="pi-photo">
            <Image src="/img/sir/pointing-crop.webp" alt="Dr. Shahid Qureshi" fill sizes="140px" style={{ objectFit: "cover", objectPosition: "50% 10%" }} />
          </div>
          <div className="pi-body">
            <b>Interested in GCE Batch 10?</b>
            <p>Register your interest and Dr. Shahid&apos;s team will share the details with you.</p>
            <a href="/enroll" className="btn btn-primary" data-cta="interest_popup">Register My Interest</a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
