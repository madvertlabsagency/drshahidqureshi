import "server-only";
import { runAutomations } from "./automations";
import { db } from "./db";
import { STAGES } from "./ingest";

/** Team moves a lead to another stage (lead page or pipeline board). */
export async function changeStage(id: number, stage: string) {
  if (!STAGES.includes(stage as (typeof STAGES)[number])) return false;
  const pg = await db();
  const prev = (await pg.query("select stage from crm_contacts where id = $1", [id])).rows[0]?.stage;
  if (prev === undefined || prev === stage) return false;
  await pg.query("update crm_contacts set stage = $2, updated_at = now() where id = $1", [id, stage]);
  await pg.query("insert into crm_events (contact_id, event, payload) values ($1, 'team.stage_changed', $2)", [id, { from: prev, to: stage }]);
  if (stage === "Paid / Enrolled" || stage === "Lost")
    await pg.query("update crm_jobs set status = 'cancelled' where contact_id = $1 and status = 'pending'", [id]);
  // Manually confirmed payment (e.g. bank transfer) → same receipt + onboarding as a gateway payment.
  // Prefer the "Mark paid" button on an order (also tells Meta). Without an order, still onboard the student.
  if (stage === "Paid / Enrolled") {
    await pg.query("update crm_orders set status = 'paid', updated_at = now() where contact_id = $1 and status = 'verifying'", [id]);
    await runAutomations("payment.verified", { source: "team" }, { contactId: id, isNew: false, stage, prevStage: prev });
  }
  return true;
}
