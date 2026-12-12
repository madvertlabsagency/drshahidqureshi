# Funnel architecture

```
Meta Ads / Alumni / Organic
        │
        ▼
  /  (VSL sales page) ──► #pricing ──► /enroll?pathway=… ──► /checkout ──► gateway ──► /welcome
        │                                   │ "need guidance"        │ bank transfer
        │                                   ▼                        ▼
        ├──► /masterclass ──► /masterclass/confirmed ──► /replay   /checkout/pending
        ├──► /consultation
        └──► /resources (lead magnets)
```

### Funnel B (`/b`): pay now by bank transfer + receipt upload

Same sales page as `/`, but every Apply / Enroll CTA opens a **Pay Now** popup
(name, email, WhatsApp, country, pathway, terms).

1. **Pay Now** → `POST /api/order` → CRM `enrollment.form_submitted` + `checkout.started` (method `bank`),
   Meta **InitiateCheckout** (Pixel + CAPI, same event_id) → `/b/pay`.
2. `/b/pay`: bank details with copy buttons (`content/site.ts → bank`) + receipt upload on the same page.
3. **Submit Payment Receipt** → `POST /api/receipt` → file stored privately in Vercel Blob
   (`BLOB_READ_WRITE_TOKEN`), CRM `payment.pending` with `stage: "Receipt Uploaded"` and `receiptPath`,
   Meta **Purchase** with value (Pixel + CAPI, same event_id). Chosen by the client so ads optimise on
   receipts; the team still verifies the transfer before onboarding.

* Run the A/B split in Meta Ads (two ad sets, same creative): A → `/?utm_content=funnel_a`, B → `/b?utm_content=funnel_b`.
* Every B CRM payload carries `funnel: "B"`; B order ids start with `GCE10-B-`.
* Only pathways with a published fee can be bought; others show "Fee on request".
* `/b` is `noindex` with canonical `/`.

## Tracking (consent-aware)

* GTM + GA4 with Consent Mode v2 (default **denied**), Meta Pixel loads only after consent.
* Browser events pushed to `dataLayer`: `cta_click`, `video_start`, `video_progress` (25/50/75/95),
  `view_pricing`, `generate_lead`, `view_checkout`, `begin_checkout`, `masterclass_register`,
  `consultation_request`, `resource_download`.
* Each event has an `event_id`; the same id is sent to Meta **Conversions API** from the server
  for deduplication.
* **Apply Now popup = main lead capture.** Every `/enroll` link and the sticky "Apply Now" bar open it.
  On submit: browser `registration_complete` → Meta Pixel **CompleteRegistration**, and `POST /api/apply`
  sends **CompleteRegistration** via CAPI with the same `event_id`, plus CRM event `application.submitted`.
* Video wall clips are hosted in Google Drive folder "DSQ Funnel Clips (website)" and played via
  `drive.google.com/file/d/<id>/preview`. The folder must be shared as *Anyone with the link: Viewer*.
  IDs live in `content/site.ts → videos.wall / videos.sirClips`. Never commit video files.
* **Purchase**: funnel A sends it only after a verified gateway payment; funnel B sends it when the
  bank-transfer receipt is uploaded (see Funnel B above).

## CRM automation map

Every API route posts a signed JSON event to `CRM_WEBHOOK_URL` (GoHighLevel, HubSpot, Make, n8n…).

| Event | Pipeline stage | Automation to start |
| --- | --- | --- |
| `resource.downloaded` | New Inquiry | Welcome + educational nurture |
| `masterclass.registered` | Masterclass Registered | Confirmation + reminders (24h, 1h, live) |
| `masterclass.attended` / `.missed` | Attended / — | Replay + enrollment invitation |
| `application.submitted` | New Application | WhatsApp confirmation + pathway guidance |
| `enrollment.form_submitted` | Payment Pending | Enrollment guidance |
| `consultation.requested` | Consultation Requested | Notify enrollment team |
| `checkout.started` → no payment | Payment Pending | Incomplete-checkout follow-up (consent) |
| `payment.verified` | Paid / Enrolled | Receipt + onboarding + community invite |

Attribution (UTMs, fbclid, gclid, landing page) is captured on first visit and sent with every lead.

## Leads CRM (`/crm`)

Every `sendToCrm()` call is also stored in the built-in CRM when `DATABASE_URL` is set (tables are created
automatically). `CRM_WEBHOOK_URL` stays optional for Zapier / Make / n8n.

* **Login:** `/crm`, team password `CRM_ADMIN_PASSWORD`. Pages are `noindex` and have no tracking.
* **Contacts** are matched by email, then WhatsApp digits (03xx → 923xx), then orderId / payment tracker.
  Automatic events only move a stage forward; `Lost` and manual changes are the team's.
* **Data contract** for any funnel: `sendToCrm(event, { funnel: "A" | "B", lead: { fullName, email, whatsapp, country,
  background, pathway, marketingConsent, attribution, extra }, stage?, orderId?, amount?, currency?, method?, email?, whatsapp?, tracker? })`.
  Missing `funnel` = "A". Unknown form fields go in `lead.extra` and show on the contact page.
* `payment.verified` is deduplicated per order (gateway webhook + return URL), so receipts go out once.
* **Automations** (`lib/crm/automations.ts`, copy in `lib/crm/channels.ts`), each logged on the timeline:
  new contact → team alert email; new lead → welcome email + WhatsApp template; `checkout.started` →
  follow-ups at 1h and 24h (only with marketing consent, cancelled on payment); `payment.pending` (bank receipt uploaded) → team alert + checkout follow-ups cancelled; the team opens the receipt
  (private Vercel Blob, `/api/crm/receipt`) and presses **Mark paid** on the order, which sends `payment.verified` (Meta Purchase only for orders without a receipt, since funnel B fires it on upload);
  `payment.verified` or team marks "Paid / Enrolled" → receipt email + onboarding WhatsApp.
  Channels stay off ("not configured") until `RESEND_API_KEY` / `WHATSAPP_*` env vars are set.
* **Follow-up runner:** `/api/crm/cron` (Bearer `CRON_SECRET`), called every 15 min by
  `.github/workflows/crm-cron.yml` (GitHub repo secrets `SITE_URL`, `CRON_SECRET`).

## Payments

* Prices are recomputed on the server from `content/site.ts`; the browser never sends an amount.
* Orders are HMAC-signed tokens (`lib/server.ts`), no database needed.
* Gateway: **Safepay** (`lib/payments.ts`), on when `PAYMENT_GATEWAY=safepay` and the Safepay keys are set.
  `/api/checkout` creates a Safepay tracker for the server-computed total and signs `{order, total, tracker}`
  into the return URL. `/api/payment/return/<token>` marks the order paid only if the returned tracker matches
  and Safepay's HMAC-SHA256 signature over it is valid; then CRM `payment.verified` + CAPI `Purchase`.
* `/api/payment/webhook` (Safepay: `x-sfpy-signature`, HMAC-SHA512) is the backup if the customer closes the tab.
  Set the webhook URL in the Safepay dashboard to `https://<domain>/api/payment/webhook`.
* Without a gateway nobody is marked enrolled by opening a success URL.

## Before launch checklist

- [ ] Approve Discover / Transform fees, GST rate, installment & refund terms (`content/site.ts`)
- [ ] Final VSL YouTube ID, student video testimonials, written reviews with permission
- [ ] Payment gateway + webhook secret, CRM webhook, GTM / GA4 / Pixel / CAPI token
- [ ] Legal review of privacy, terms and refund pages
- [ ] High-res originals for USASBE / IGNITE photos (`public/img/*.webp`)
