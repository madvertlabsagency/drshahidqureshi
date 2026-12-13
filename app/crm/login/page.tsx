import { redirect } from "next/navigation";
import { login } from "@/lib/crm/auth";

async function doLogin(form: FormData) {
  "use server";
  const ok = await login(String(form.get("password") || ""));
  redirect(ok ? "/crm" : "/crm/login?e=1");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const sp = await searchParams;
  const configured = Boolean(process.env.CRM_ADMIN_PASSWORD);
  return (
    <main className="crm-login">
      <form action={doLogin} className="crm-card">
        <img src="/img/dsq-mark.svg" alt="" className="crm-login-mark" />
        <h1>GCE Leads CRM</h1>
        <p className="crm-sub">Team sign-in</p>
        {!configured && <p className="crm-warn">Set CRM_ADMIN_PASSWORD in Vercel to enable the CRM.</p>}
        {sp.e && <p className="crm-warn">Wrong password.</p>}
        <input type="password" name="password" placeholder="Team password" autoFocus required />
        <button className="crm-btn">Sign in</button>
      </form>
    </main>
  );
}
