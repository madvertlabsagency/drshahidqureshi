import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/* Single shared team password: CRM_ADMIN_PASSWORD. The cookie holds an HMAC, never the password. */
const COOKIE = "crm_session";

function token() {
  const pw = process.env.CRM_ADMIN_PASSWORD;
  if (!pw) return null;
  return crypto.createHmac("sha256", pw).update("gce-crm-v1").digest("base64url");
}

export async function isAdmin() {
  const t = token();
  const c = (await cookies()).get(COOKIE)?.value;
  return Boolean(t && c && c.length === t.length && crypto.timingSafeEqual(Buffer.from(c), Buffer.from(t)));
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/crm/login");
}

export async function login(password: string) {
  const pw = process.env.CRM_ADMIN_PASSWORD;
  if (!pw || password.length !== pw.length || !crypto.timingSafeEqual(Buffer.from(password), Buffer.from(pw))) return false;
  (await cookies()).set(COOKIE, token()!, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return true;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}
