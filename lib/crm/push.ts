import "server-only";
import * as webpush from "web-push";
import { db } from "./db";

/* ------------------------------------------------------------------
 * Web push to the team's installed CRM app (phones + desktops).
 * VAPID keys are generated once and kept in crm_settings, so no env setup is needed.
 * ------------------------------------------------------------------ */

type Keys = { publicKey: string; privateKey: string };
let cached: Keys | null = null;

export async function vapidKeys(): Promise<Keys> {
  if (cached) return cached;
  const pg = await db();
  const row = (await pg.query("select value from crm_settings where key = 'vapid'")).rows[0];
  if (row) return (cached = row.value as Keys);
  const k = webpush.generateVAPIDKeys();
  await pg.query("insert into crm_settings (key, value) values ('vapid', $1) on conflict (key) do nothing", [k]);
  const again = (await pg.query("select value from crm_settings where key = 'vapid'")).rows[0];
  return (cached = again.value as Keys);
}

export async function saveSubscription(sub: { endpoint: string }, label: string) {
  const pg = await db();
  await pg.query(
    "insert into crm_push_subs (endpoint, sub, label) values ($1, $2, $3) on conflict (endpoint) do update set sub = $2, label = $3",
    [sub.endpoint, sub, label.slice(0, 120)],
  );
}

export async function removeSubscription(endpoint: string) {
  const pg = await db();
  await pg.query("delete from crm_push_subs where endpoint = $1", [endpoint]);
}

/** Sends to every subscribed team device. Returns a short status for the timeline. */
export async function pushTeam(title: string, body: string, url: string, tag?: string) {
  const pg = await db();
  const { rows } = await pg.query("select endpoint, sub from crm_push_subs");
  if (!rows.length) return "no devices";
  const k = await vapidKeys();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://gce.drshahidqureshi.com";
  webpush.setVapidDetails(site.startsWith("http") ? site : `https://${site}`, k.publicKey, k.privateKey);
  const payload = JSON.stringify({ title, body, url, tag });
  let sent = 0;
  await Promise.all(
    rows.map(async (r) => {
      try {
        await webpush.sendNotification(r.sub, payload, { TTL: 60 * 60 * 24 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await removeSubscription(r.endpoint);
        else console.error("[crm:push] failed", code, (e as Error).message);
      }
    }),
  );
  return `pushed to ${sent}/${rows.length} device${rows.length === 1 ? "" : "s"}`;
}
