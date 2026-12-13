"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { moveLead } from "../actions";
import { WaButton } from "../_components/Wa";

export type Card = { id: number; name: string; sub: string; pathway: string | null; funnel: string | null; digits: string | null; first: string; stage: string; ago: string };

export function Board({ stages, cards }: { stages: string[]; cards: Card[] }) {
  const [items, setItems] = useOptimistic(cards, (s: Card[], m: { id: number; stage: string }) => s.map((c) => (c.id === m.id ? { ...c, stage: m.stage } : c)));
  const [over, setOver] = useState<string | null>(null);
  const [, start] = useTransition();

  const drop = (stage: string, id: number) => {
    setOver(null);
    const c = items.find((x) => x.id === id);
    if (!c || c.stage === stage) return;
    if (stage === "Paid / Enrolled" && !confirm(`Mark ${c.name} as Paid / Enrolled? This sends their onboarding message.`)) return;
    start(async () => {
      setItems({ id, stage });
      await moveLead(id, stage);
    });
  };

  return (
    <div className="crm-board">
      {stages.map((s, i) => {
        const col = items.filter((c) => c.stage === s);
        return (
          <div
            key={s}
            className={`crm-col s${i}${over === s ? " over" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setOver(s); }}
            onDragLeave={() => setOver((o) => (o === s ? null : o))}
            onDrop={(e) => { e.preventDefault(); drop(s, Number(e.dataTransfer.getData("text/plain"))); }}
          >
            <div className="crm-col-head"><span>{s}</span><i>{col.length}</i></div>
            <div className="crm-col-body">
              {col.map((c) => (
                <div key={c.id} className="crm-kcard" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.id))}>
                  <div className="crm-kcard-top">
                    <Link href={`/crm/${c.id}`}>{c.name}</Link>
                    <WaButton compact digits={c.digits} text={`Assalam o Alaikum ${c.first}, this is the GCE team from Dr. Shahid Qureshi's office.`} />
                  </div>
                  {c.sub && <small>{c.sub}</small>}
                  <div className="crm-kcard-meta">
                    {c.funnel && <span className="tag">Funnel {c.funnel}</span>}
                    {c.pathway && <span className="tag gold">{c.pathway}</span>}
                    <span className="ago">{c.ago}</span>
                  </div>
                  <select aria-label="Move to stage" value={c.stage} onChange={(e) => drop(e.target.value, c.id)}>
                    {stages.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </div>
              ))}
              {!col.length && <p className="crm-col-empty">Drop leads here</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
