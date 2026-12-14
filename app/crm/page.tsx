import Link from "next/link";
import { requireAdmin } from "@/lib/crm/auth";
import { TopBar } from "./_components/TopBar";
import { WaButton } from "./_components/Wa";
import { crmEnabled } from "@/lib/crm/db";
import { STAGES } from "@/lib/crm/ingest";
import { fmtDate } from "@/lib/crm/format";
import { SEGMENTS, listContacts, segmentCounts, stageCounts, summary } from "@/lib/crm/queries";

type SP = { q?: string; stage?: string; funnel?: string; pathway?: string; seg?: string; from?: string; to?: string };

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
  const [rows, counts, sum, segCounts] = await Promise.all([listContacts(sp), stageCounts(), summary(), segmentCounts()]);
  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    const s = p.toString();
    return s ? `/crm?${s}` : "/crm";
  };
  const exportQs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
    <TopBar active="leads" exportHref={`/api/crm/export${exportQs ? `?${exportQs}` : ""}`} />
    <main className="crm-wrap">
      <div className="crm-pagehead">
        <div>
          <h1>Leads</h1>
          <p className="crm-sub">Every lead from funnel A and funnel B, newest activity first.</p>
        </div>
      </div>

      <div className="crm-stats">
        <div className="dark"><span>Total leads</span><b>{sum.total}</b></div>
        <div><span>Last 24 hours</span><b>{sum.today}</b></div>
        <div><span>Last 7 days</span><b>{sum.week}</b></div>
        <div><span>Enrolled</span><b>{counts["Paid / Enrolled"] || 0}</b></div>
        <div className="gold"><span>Verified revenue</span><b>PKR {Math.round(sum.revenue).toLocaleString("en-PK")}</b></div>
      </div>

      <h2>Segments</h2>
      <div className="crm-segs">
        {SEGMENTS.map((s) => (
          <div key={s.id} className={`crm-seg${sp.seg === s.id ? " on" : ""}`}>
            <Link href={sp.seg === s.id ? qs({ seg: undefined }) : qs({ seg: s.id, stage: undefined })}>
              <b>{segCounts[s.id] ?? 0}</b>
              <span>{s.label}</span>
              <small>{s.hint}</small>
            </Link>
            <a className="crm-seg-x" href={`/api/crm/export?seg=${s.id}`} title={`Export ${s.label} as CSV`}>⤓ CSV</a>
          </div>
        ))}
      </div>

      <h2>Stages</h2>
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
        {sp.seg && <input type="hidden" name="seg" value={sp.seg} />}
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
        <label className="crm-date">From <input type="date" name="from" defaultValue={sp.from} /></label>
        <label className="crm-date">To <input type="date" name="to" defaultValue={sp.to} /></label>
        <button className="crm-btn">Filter</button>
        {(sp.q || sp.funnel || sp.pathway || sp.from || sp.to || sp.seg || sp.stage) && <Link className="crm-btn ghost" href="/crm">Clear</Link>}
      </form>

      <div className="crm-resultbar">
        <span>
          <b>{rows.length}</b> lead{rows.length === 1 ? "" : "s"}
          {sp.seg && <> in <b>{SEGMENTS.find((s) => s.id === sp.seg)?.label}</b></>}
          {sp.stage && <> at <b>{sp.stage}</b></>}
        </span>
        <a className="crm-btn gold" href={`/api/crm/export${exportQs ? `?${exportQs}` : ""}`}>⤓ Export this list</a>
      </div>

      <div className="crm-table-wrap">
        <table className="crm-table">
          <thead>
            <tr><th>Name</th><th>WhatsApp</th><th>Email</th><th>Stage</th><th>Pathway</th><th>Funnel</th><th>Last activity</th><th>Added</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><div className="crm-person"><span className="crm-avatar">{String(r.full_name || r.email || "?").trim().charAt(0).toUpperCase()}</span><div><Link href={`/crm/${r.id}`}>{r.full_name || "(no name)"}</Link><small>{[r.background, r.extra?.city || r.country, r.extra?.heardFrom && `via ${r.extra.heardFrom}`].filter(Boolean).join(" · ")}</small></div></div></td>
                <td><div className="crm-wa-cell">{r.whatsapp ? <><WaButton compact digits={r.whatsapp_digits} text={`Assalam o Alaikum ${String(r.full_name || "").split(" ")[0]}, this is the GCE team from Dr. Shahid Qureshi's office.`} /><span>{r.whatsapp}</span></> : "-"}</div></td>
                <td className="m-hide">{r.email || "-"}</td>
                <td className="m-stage"><span className={`crm-pill s${STAGES.indexOf(r.stage)}`}>{r.stage}</span></td>
                <td className="m-hide">{r.pathway || "-"}</td>
                <td className="m-hide">{r.funnel || "-"}</td>
                <td className="m-hide">{r.last_event || "-"}<small>{fmtDate(r.last_event_at)}</small></td>
                <td className="m-date">{fmtDate(r.created_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="crm-empty">No leads match.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
    </>
  );
}
