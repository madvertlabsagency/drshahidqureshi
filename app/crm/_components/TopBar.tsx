import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/lib/crm/auth";
import { AppControls } from "./AppControls";

async function doLogout() {
  "use server";
  await logout();
  redirect("/crm/login");
}

/** Branded header shared by every CRM page. */
export function TopBar({ active, exportHref }: { active: "leads" | "pipeline" | "lead"; exportHref?: string }) {
  return (
    <header className="crm-top">
      <div className="crm-top-in">
        <Link href="/crm" className="crm-brand">
          <img src="/img/dsq-mark.svg" alt="" width={30} height={34} />
          <span>
            <b>GCE Leads</b>
            <small>Global Certificate in Entrepreneurship · Batch 10</small>
          </span>
        </Link>
        <nav className="crm-tabs">
          <Link href="/crm" className={active === "leads" ? "on" : ""}>Leads</Link>
          <Link href="/crm/pipeline" className={active === "pipeline" ? "on" : ""}>Pipeline</Link>
        </nav>
        <div className="crm-top-actions">
          <AppControls />
          {exportHref && <a className="crm-btn glass" href={exportHref}>Export CSV</a>}
          <form action={doLogout}><button className="crm-btn glass">Sign out</button></form>
        </div>
      </div>
    </header>
  );
}
