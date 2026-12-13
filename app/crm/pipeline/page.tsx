import { requireAdmin } from "@/lib/crm/auth";
import { crmEnabled } from "@/lib/crm/db";
import { STAGES } from "@/lib/crm/ingest";
import { listContacts } from "@/lib/crm/queries";
import { TopBar } from "../_components/TopBar";
import { Board, type Card } from "./Board";

const ago = (d: Date | string | null) => {
  if (!d) return "";
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 60) return `${Math.max(m, 1)}m ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
};

export default async function Pipeline({ searchParams }: { searchParams: Promise<{ funnel?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  if (!crmEnabled()) return <main className="crm-wrap"><p className="crm-warn">Database not connected.</p></main>;
  const rows = await listContacts({ funnel: sp.funnel }, 1500);
  const cards: Card[] = rows.map((r) => ({
    id: r.id,
    name: r.full_name || r.email || "(no name)",
    sub: [r.background, r.extra?.city || r.country].filter(Boolean).join(" · "),
    pathway: r.pathway,
    funnel: r.funnel,
    digits: r.whatsapp_digits,
    first: String(r.full_name || "").split(" ")[0] || "",
    stage: r.stage,
    ago: ago(r.last_event_at || r.created_at),
  }));
  return (
    <>
      <TopBar active="pipeline" />
      <main className="crm-wrap wide">
        <div className="crm-pagehead">
          <div>
            <h1>Pipeline</h1>
            <p className="crm-sub">Drag a lead to another stage, or use the menu on the card.</p>
          </div>
          <form action="/crm/pipeline" className="crm-row">
            <select name="funnel" defaultValue={sp.funnel || ""}>
              <option value="">All funnels</option>
              <option value="A">Funnel A</option>
              <option value="B">Funnel B</option>
            </select>
            <button className="crm-btn">Filter</button>
          </form>
        </div>
        <Board stages={[...STAGES]} cards={cards} />
      </main>
    </>
  );
}
