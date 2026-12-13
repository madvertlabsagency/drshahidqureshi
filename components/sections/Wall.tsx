"use client";
import Image from "next/image";
import { CtaLabel } from "@/components/ui/CtaLabel";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { Vsl } from "@/components/ui/Vsl";
import { track } from "@/lib/tracking";
import { site, type WallClip } from "@/content/site";

function Card({ c, onOpen }: { c: WallClip; onOpen: (c: WallClip) => void }) {
  const isGlimpse = c.id.startsWith("g-");
  return (
    <figure className={`wl-card wl-${c.shape}${c.featured ? " wl-feat" : ""}`}>
      <button type="button" className="wl-media" onClick={() => onOpen(c)} aria-label={`Play video: ${c.name}`}>
        <Image src={`/img/wall/${c.id}.webp`} alt="" fill sizes={c.featured ? "(max-width: 760px) 100vw, 760px" : "(max-width: 760px) 50vw, 300px"} style={{ objectFit: "cover" }} />
        <span className="wl-shade" />
        <span className="play play-sm"><svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" /></svg></span>
        {c.featured && <span className="wl-tag">Testimonial · KFC Pakistan</span>}
      </button>
      <figcaption>
        {isGlimpse ? <p className="wl-cap">{c.quote}</p> : <blockquote>&ldquo;{c.quote}&rdquo;</blockquote>}
        <b>{c.name}</b>
        <small>{c.role}</small>
      </figcaption>
    </figure>
  );
}

/** Testimonial wall (video), then Dr. Shahid's own clips, then the VSL again with the CTA. */
export function Wall() {
  const [open, setOpen] = useState<WallClip | null>(null);
  const v = site.videos;
  const show = (c: WallClip) => {
    setOpen(c);
    track("video_start", { video_id: c.id, video_title: c.name, placement: "wall" });
  };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, []);

  return (
    <section className="sec-ivory wall" id="wall" aria-labelledby="wall-title">
      <div className="container">
        <Reveal className="center">
          <span className="eyebrow">In their own words</span>
          <h2 id="wall-title">
            Look What Our Students <span className="emerald-text">Tell Us.</span>
          </h2>
          <p className="lead narrow-lead">
            Founders, professionals and business leaders, recorded in class, at events and on Zoom. Press play and hear it from them.
          </p>
        </Reveal>
        {v.wall.filter((c) => c.featured).map((c) => (
          <Reveal key={c.id} className="wl-cell-feat">
            <Card c={c} onOpen={show} />
          </Reveal>
        ))}
        <div className="wl-grid">
          {v.wall.filter((c) => !c.featured).map((c) => (
            <div key={c.id} className="wl-cell">
              <Card c={c} onOpen={show} />
            </div>
          ))}
        </div>

        <Reveal className="center wl-sub">
          <span className="eyebrow">Hear it from Dr. Shahid</span>
          <h3>Podcasts, Interviews and Moments From Class</h3>
        </Reveal>
        <div className="wl-row">
          {v.sirClips.map((c) => (
            <Card key={c.id} c={c} onOpen={show} />
          ))}
        </div>

        <Reveal className="wl-vsl">
          <Vsl
            variant="vsl"
            title="Business Without Money? Yes, It's Possible."
            label={`Watch ${v.vsl.label} · ${v.vsl.duration}`}
            eyebrow="THE FULL INVITATION FROM DR. SHAHID"
            headline={
              <>
                Hear the Full
                <br />
                <em>Invitation</em>
                <br />
                From Dr. Shahid.
              </>
            }
          />
        </Reveal>
        <Reveal className="cta-row center">
          <Button href="/enroll" size="lg" trackId="wall_apply"><CtaLabel>Apply Now for GCE Batch 10</CtaLabel></Button>
        </Reveal>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="pop-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
            <motion.div className={`pop wl-pop wl-pop-${open.shape}`} role="dialog" aria-modal="true" aria-label={open.name} initial={{ y: 30 }} animate={{ y: 0 }}>
              <button className="pop-x" onClick={() => setOpen(null)} aria-label="Close">×</button>
              <div className="wl-frame">
                <iframe src={`https://drive.google.com/file/d/${open.drive}/preview`} title={open.name} allow="autoplay; fullscreen" allowFullScreen />
              </div>
              <div className="wl-pop-cap"><b>{open.name}</b><small>{open.role}</small></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
