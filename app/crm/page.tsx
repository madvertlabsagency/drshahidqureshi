import Link from "next/link";
import { redirect } from "next/navigation";
import { logout, requireAdmin } from "@/lib/crm/auth";
import { crmEnabled } from "@/lib/crm/db";
import { STAGES } from "@/lib/crm/ingest";
import { fmtDate } from "@/lib/crm/format";
import { listContacts, stageCounts, summary } from "@/lib/crm/queries";

type SP = { q?: string; stage?: string; funnel?: string; pathway?: string };

async function doLogout() {
  "use server";
  await logout();
  redirect("/crm/login");
}

export default async function CrmHome({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  if (!crmEnabled())
    return (
      <main className="crm-wrap">
        <h1>Leads CRM</h1>
        <p className="crm-warn">Database not connected. Add DATABASE_URL (Neon / Supabase Postgres) in Vercel and redeploy.</p>
      </main>
    );
  const [rows, counts, sum] = await Promise.all([listContacts(sp), stageCounts(), summary()]);
  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    const s = p.toString();
    return s ? `/crm?${s}` : "/crm";
  };
  const exportQs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <main className="crm-wrap">
      <div className="crm-head">
        <h1>GCE Leads CRM</h1>
        <div className="crm-row">
          <a className="crm-btn ghost" href={`/api/crm/export${exportQs ? `?${exportQs}` : ""}`}>Export CSV</a>
          <form action={doLogout}><button className="crm-btn ghost">Sign out</button></form>
        </div>
      </div>

      <div className="crm-stats">
        <div><b>{sum.total}</b><span>Total leads</span></div>
        <div><b>{sum.today}</b><span>Last 24 hours</span></div>
        <div><b>{sum.week}</b><span>Last 7 days</span></div>
        <div><b>{counts["Paid / Enrolled"] || 0}</b><span>Enrolled</span></div>
        <div><b>PKR {Math.round(sum.revenue).toLocaleString("en-PK")}</b><span>Verified revenue</span></div>
      </div>

      <div className="crm-stages">
        <Link href={qs({ stage: undefined })} className={!sp.stage ? "on" : ""}>All <i>{sum.total}</i></Link>
        {STAGES.map((s) => (
          <Link key={s} href={qs({ stage: s })} className={sp.stage === s ? "on" : ""}>
            {s} <i>{counts[s] || 0}</i>
          </Link>
        ))}
      </div>

      <form className="crm-filters" action="/crm">
        {sp.stage && <input type="hidden" name="stage" value={sp.stage} />}
        <input name="q" defaultValue={sp.q} placeholder="Search name, email or WhatsApp" />
        <select name="funnel" defaultValue={sp.funnel || ""}>
          <option value="">All funnels</option>
          <option value="A">Funnel A</option>
          <option value="B">Funnel B</option>
        </select>
        <select name="pathway" defaultValue={sp.pathway || ""}>
          <option value="">All pathways</option>
          <option value="discover">Discover</option>
          <option value="develop">Develop</option>
          <option value="transform">Transform</option>
          <option value="guidance">Needs guidance</option>
        </select>
        <button className="crm-btn">Filter</button>
      </form>

      <div className="crm-table-wrap">
        <table className="crm-table">
          <thead>
            <tr><th>Name</th><th>WhatsApp</th><th>Email</th><th>Stage</th><th>Pathway</th><th>Funnel</th><th>Last activity</th><th>Added</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/crm/${r.id}`}>{r.full_name || "(no name)"}</Link><small>{[r.background, r.extra?.city || r.country, r.extra?.heardFrom && `via ${r.extra.heardFrom}`].filter(Boolean).join(" · ")}</small></td>
                <td>{r.whatsapp ? <a href={`https://wa.me/${r.whatsapp_digits}`} target="_blank" rel="noreferrer">{r.whatsapp}</a> : "-"}</td>
                <td>{r.email || "-"}</td>
                <td><span className={`crm-pill s${STAGES.indexOf(r.stage)}`}>{r.stage}</span></td>
                <td>{r.pathway || "-"}</td>
                <td>{r.funnel || "-"}</td>
                <td>{r.last_event || "-"}<small>{fmtDate(r.last_event_at)}</small></td>
                <td>{fmtDate(r.created_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="crm-empty">No leads match.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
