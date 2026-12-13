import React from "react";
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig, Easing,
} from "remotion";
import { FONT, EMERALD, EMERALD2, EMERALD3, DEEP, GOLD, GOLD2, GOLD3, IVORY, RED, SKEW } from "./brand";

type Spec = any;
const FPS = 30;
const f = (s: number) => Math.round(s * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// approximate width-fit for Montserrat 900 caps
import { measureText } from "@remotion/layout-utils";
const fit = (text: string, size: number, maxW = 940) => {
  const w = measureText({ text: text.toUpperCase(), fontFamily: FONT, fontSize: 100, fontWeight: "900" }).width;
  return Math.min(size, (maxW / w) * 100 * 0.94);
};

const useT = () => useCurrentFrame() / FPS;

const pop = (frame: number, at: number, fps: number, cfg = { damping: 15, stiffness: 260, mass: 0.6 }) =>
  spring({ frame: frame - f(at), fps, config: cfg });

const heavy: React.CSSProperties = {
  fontFamily: FONT, fontWeight: 900, color: "#fff", textTransform: "uppercase", lineHeight: 1.02,
  letterSpacing: "-0.01em", textShadow: `5px 5px 0 ${DEEP}, 0 10px 40px rgba(0,0,0,.55)`,
};

// ---------- Background ----------
export const DarkField: React.FC = () => {
  const t = useT();
  const breathe = 1 + 0.04 * Math.sin((t * 2 * Math.PI) / 4);
  const slide = ((t * 220) % 1600) - 400;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 40%, ${EMERALD2} 0%, ${EMERALD} 45%, ${DEEP} 100%)`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 140, top: -260, width: 800, height: 700, borderRadius: "50%",
        background: `radial-gradient(closest-side, rgba(255,191,0,.30), rgba(255,191,0,0))`, transform: `scale(${breathe})` }} />
      <div style={{ position: "absolute", top: 1500, left: slide, width: 520, height: 180, transform: "skewX(-6deg)",
        background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.07), rgba(255,255,255,0))" }} />
      <div style={{ position: "absolute", top: 1760, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`, opacity: 0.55 }} />
      <Grain />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => {
  const fr = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity, mixBlendMode: "overlay" }}>
      <filter id={`g${fr % 4}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={fr % 4} /></filter>
      <rect width="100%" height="100%" filter={`url(#g${fr % 4})`} />
    </svg>
  );
};

// ---------- A-roll ----------
const ARoll: React.FC<{ src: string; pieces: { start: number; zoom: number }[]; origin?: string }> = ({ src, pieces, origin }) => {
  const t = useT();
  let i = 0;
  for (let k = 0; k < pieces.length; k++) if (pieces[k].start <= t + 1e-4) i = k;
  const p = pieces[i];
  const push = 1 + 0.012 * (t - p.start);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <OffthreadVideo src={staticFile(src)} muted style={{ width: 1080, height: 1920, transform: `scale(${p.zoom * push})`, transformOrigin: origin ?? "585px 930px", filter: "contrast(1.06) saturate(1.05)" }} />
    </AbsoluteFill>
  );
};

// ---------- B-roll ----------
const BRollClip: React.FC<{ src: string; dur: number; tr: string }> = ({ src, dur, tr }) => {
  const fr = useCurrentFrame();
  const push = interpolate(fr, [0, dur], [1.06, 1.14], clamp);
  let style: React.CSSProperties = {};
  let bar: React.ReactNode = null;
  if (tr === "wipe") {
    const p = interpolate(fr, [0, 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const x = -300 + p * 1700;
    style.clipPath = `polygon(0 0, ${x}px 0, ${x - 300}px 1920px, 0 1920px)`;
    if (p < 1) bar = <div style={{ position: "absolute", top: -100, left: x - 160, width: 34, height: 2200, background: GOLD, transform: "rotate(9deg)", boxShadow: `0 0 40px ${GOLD}` }} />;
  }
  let scale = push;
  if (tr === "punch") scale = push * interpolate(fr, [0, 6], [1.32, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  if (tr === "zoom") { scale = push * interpolate(fr, [0, 8], [1.6, 1], { ...clamp, easing: Easing.out(Easing.cubic) }); style.opacity = interpolate(fr, [0, 4], [0, 1], clamp); }
  let tx = 0, blur = 0;
  if (tr === "whip") { tx = interpolate(fr, [0, 6], [1080, 0], { ...clamp, easing: Easing.out(Easing.cubic) }); blur = interpolate(fr, [0, 6], [24, 0], clamp); }
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ ...style, overflow: "hidden", transform: `translateX(${tx}px)`, filter: blur ? `blur(${blur}px)` : undefined }}>
        <OffthreadVideo src={staticFile(`broll/${src}.mp4`)} muted style={{ width: 1080, height: 1920, transform: `scale(${scale})` }} />
        <AbsoluteFill style={{ background: "rgba(0,20,14,.22)" }} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.55) 100%)" }} />
      </AbsoluteFill>
      {bar}
    </AbsoluteFill>
  );
};

// ---------- Text pieces ----------
const Eyebrow: React.FC<{ text: string; color?: string; size?: number }> = ({ text, color = GOLD, size = 40 }) => (
  <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: size, letterSpacing: "0.16em", color, textTransform: "uppercase", marginBottom: 18, whiteSpace: "nowrap", textShadow: "0 4px 18px rgba(0,0,0,.6)", display: "flex", alignItems: "center", gap: 18, justifyContent: "center" }}>
    <span style={{ width: 46, height: 5, background: color, borderRadius: 3 }} />{text}<span style={{ width: 46, height: 5, background: color, borderRadius: 3 }} />
  </div>
);

const exitStyle = (fr: number, end: number, n = 5) => {
  const e = interpolate(fr, [f(end) - n, f(end)], [0, 1], clamp);
  return { opacity: 1 - e, transform: `translateY(${-30 * e}px)` };
};

const Headline: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const size = Math.min(...it.words.map((w: any) => fit(w.text, it.size, 900)));
  const ex = exitStyle(fr, it.end);
  const eyeP = it.eyebrow ? pop(fr, it.words[0].at - 0.1, fps) : 0;
  return (
    <div style={{ position: "absolute", top: it.y, left: 60, width: 960, textAlign: "center", ...ex }}>
      {it.eyebrow && <div style={{ opacity: eyeP, transform: `translateY(${(1 - eyeP) * 20}px)` }}><Eyebrow text={it.eyebrow} /></div>}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.28, rowGap: size * 0.08, transform: SKEW }}>
        {it.words.map((w: any, i: number) => {
          if (fr < f(w.at)) return <span key={i} style={{ ...heavy, fontSize: it.perWord ? fit(w.text, it.size, 960) : size, opacity: 0 }}>{w.text}</span>;
          const p = pop(fr, w.at, fps);
          const isHl = w.text === it.hl;
          const ws = it.perWord ? fit(w.text, it.size, 960) : size;
          const wipe = interpolate(fr - f(w.at), [1, 7], [0, 1], clamp);
          return (
            <span key={i} style={{ position: "relative", display: "inline-block", transform: `translateY(${(1 - p) * 0.5 * size}px) scale(${1.25 - 0.25 * p})`, opacity: Math.min(1, p * 1.6) }}>
              {isHl && <span style={{ position: "absolute", left: -14, right: -14, top: "8%", bottom: "2%", borderRadius: 10, background: `linear-gradient(100deg, ${GOLD3}, ${GOLD} 45%, ${GOLD2})`, transform: `scaleX(${wipe})`, transformOrigin: "left", boxShadow: "0 10px 30px rgba(0,0,0,.35)" }} />}
              <span style={{ ...heavy, fontSize: ws, position: "relative", color: isHl && wipe > 0.4 ? EMERALD : "#fff", textShadow: isHl && wipe > 0.4 ? "none" : heavy.textShadow }}>{w.text}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Blob: React.FC<{ y: number; h?: number }> = ({ y, h = 520 }) => (
  <div style={{ position: "absolute", left: -100, right: -100, top: y - h / 2, height: h, background: "radial-gradient(closest-side, rgba(0,20,14,.62), rgba(0,20,14,0))" }} />
);

const Slam: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = pop(fr, it.at, fps, { damping: 11, stiffness: 320, mass: 0.55 });
  const size = fit(it.text, it.size, 980);
  const exitP = interpolate(fr, [f(it.end) - 3, f(it.end)], [0, 1], clamp);
  const bar = interpolate(fr - f(it.at), [3, 11], [0, 300], clamp);
  return (
    <>
      <Blob y={it.y + size * 0.4} />
      <div style={{ position: "absolute", top: it.y, left: 0, width: 1080, textAlign: "center", opacity: (1 - exitP) * Math.min(1, p * 2), transform: `scale(${(1.45 - 0.45 * p) * (1 + 0.1 * exitP)})` }}>
        {it.sub && <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 46, color: GOLD, letterSpacing: "0.18em", marginBottom: 6, textShadow: "0 3px 14px rgba(0,0,0,.7)" }}>{it.sub}</div>}
        <div style={{ ...heavy, fontSize: size, transform: SKEW, whiteSpace: "nowrap" }}>{it.text}</div>
        <div style={{ margin: "18px auto 0", width: bar, height: 12, borderRadius: 6, background: `linear-gradient(90deg, ${GOLD3}, ${GOLD2})`, boxShadow: `0 0 24px ${GOLD}88`, transform: SKEW }} />
      </div>
    </>
  );
};

const Label: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const p = interpolate(fr - f(it.at), [0, 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ex = exitStyle(fr, it.end);
  return (
    <div style={{ position: "absolute", top: it.y, left: 0, width: 1080, display: "flex", justifyContent: "center", opacity: p * ex.opacity, transform: `translateY(${(1 - p) * -24}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "22px 36px 22px 26px", borderRadius: 22, background: "rgba(0,20,14,.62)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,.14)", maxWidth: 980 }}>
        <div style={{ width: 10, alignSelf: "stretch", borderRadius: 5, background: GOLD }} />
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fit(it.text, 52, 880), color: "#fff", letterSpacing: "0.02em", whiteSpace: "nowrap" }}>{it.text}</div>
      </div>
    </div>
  );
};

const Pill: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = pop(fr, it.at, fps);
  const ex = exitStyle(fr, it.end);
  return (
    <div style={{ position: "absolute", top: it.y, left: 0, width: 1080, display: "flex", justifyContent: "center", opacity: p * ex.opacity, transform: `scale(${0.8 + 0.2 * p})` }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: fit(it.text, 38, 820), whiteSpace: "nowrap", color: GOLD, padding: "14px 30px", borderRadius: 999, border: `3px solid ${GOLD}`, background: "rgba(0,20,14,.6)", letterSpacing: "0.06em" }}>{it.text}</div>
    </div>
  );
};

const Stat: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = pop(fr, it.at, fps, { damping: 12, stiffness: 260, mass: 0.6 });
  const c = interpolate(fr - f(it.at), [0, 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const n = Math.round(it.num * c).toLocaleString("en-US");
  const cap = interpolate(fr - f(it.at), [8, 15], [0, 1], clamp);
  const ex = exitStyle(fr, it.end);
  return (
    <>
      <Blob y={it.y + 180} h={700} />
      <div style={{ position: "absolute", top: it.y, left: 0, width: 1080, textAlign: "center", ...ex }}>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 24, transform: `${SKEW} scale(${1.4 - 0.4 * p})`, opacity: Math.min(1, p * 2) }}>
          <span style={{ ...heavy, fontSize: 250, color: GOLD }}>{n}{it.suffix}</span>
          {it.big && <span style={{ ...heavy, fontSize: 150 }}>{it.big}</span>}
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fit(it.cap, 60, 960), color: "#fff", letterSpacing: "0.04em", opacity: cap, transform: `translateY(${(1 - cap) * 20}px)`, whiteSpace: "nowrap", textShadow: "0 4px 18px rgba(0,0,0,.7)" }}>{it.cap}</div>
      </div>
    </>
  );
};

const Check: React.FC<{ bad: number }> = ({ bad }) => (
  <div style={{ width: 92, height: 92, borderRadius: 46, background: bad > 0.5 ? RED : GOLD, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 8px 24px rgba(0,0,0,.4)", transform: `rotate(${bad * 180}deg)` }}>
    <svg width={52} height={52} viewBox="0 0 24 24">{bad > 0.5
      ? <path d="M5 5 L19 19 M19 5 L5 19" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      : <path d="M4 12.5 L9.5 18 L20 6" stroke={EMERALD} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}</svg>
  </div>
);

const Checklist: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = fr / FPS;
  const inP = pop(fr, it.start, fps);
  const ex = exitStyle(fr, it.end);
  const swapped = t >= it.swapAt;
  return (
    <>
      <Blob y={560} h={900} />
      <div style={{ position: "absolute", top: 250, left: 40, width: 1000, opacity: inP * ex.opacity, transform: ex.transform }}>
        <div style={{ transform: `scale(${swapped ? interpolate(fr - f(it.swapAt), [0, 6], [1.2, 1], clamp) : 1})` }}>
          <Eyebrow text={swapped ? it.eyebrow2 : it.eyebrow} color={swapped ? "#fff" : GOLD} size={swapped ? 40 : 36} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 26, marginTop: 20, alignItems: "flex-start", paddingLeft: 90 }}>
          {it.items.map((x: any, i: number) => {
            const p = pop(fr, x.at, fps, { damping: 12, stiffness: 240, mass: 0.6 });
            const sAt = x.strikeAt ?? it.strikeAt + i * 0.1;
            const strike = interpolate(fr - f(sAt), [0, 6], [0, 1], clamp);
            const bad = interpolate(fr - f(sAt), [0, 5], [0, 1], clamp);
            if (fr < f(x.at)) return <div key={i} style={{ height: it.items.length > 4 ? 107 : 127 }} />;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 34, transform: `translateX(${(1 - p) * -260}px)`, opacity: Math.min(1, p * 1.5) }}>
                <Check bad={bad} />
                <div style={{ position: "relative" }}>
                  <div style={{ ...heavy, fontSize: fit(x.text, it.items.length > 4 ? 104 : 124, 760), whiteSpace: "nowrap", transform: SKEW, opacity: 1 - 0.45 * strike }}>{x.text}</div>
                  <div style={{ position: "absolute", left: -10, top: "50%", height: 14, width: `calc(${strike * 100}% + 20px)`, background: RED, borderRadius: 7, transform: "rotate(-3deg)", boxShadow: "0 4px 14px rgba(0,0,0,.4)" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

const Strike: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const strike = interpolate(fr - f(it.strikeAt), [0, 6], [0, 1], clamp);
  const st = pop(fr, it.strikeAt + 0.1, fps, { damping: 10, stiffness: 300, mass: 0.6 });
  const ex = exitStyle(fr, it.end);
  const size = fit(it.words.map((w: any) => w.text).join(" "), it.size, 900);
  return (
    <>
      <Blob y={it.y + 160} h={700} />
      <div style={{ position: "absolute", top: it.y, left: 60, width: 960, textAlign: "center", ...ex }}>
        <div style={{ position: "relative", display: "inline-flex", gap: 30, transform: SKEW }}>
          {it.words.map((w: any, i: number) => {
            const p = pop(fr, w.at, fps);
            return <span key={i} style={{ ...heavy, fontSize: size, opacity: fr < f(w.at) ? 0 : Math.min(1, p * 1.6) * (1 - 0.4 * strike), display: "inline-block", transform: `translateY(${(1 - p) * 60}px) scale(${1.25 - 0.25 * p})` }}>{w.text}</span>;
          })}
          <div style={{ position: "absolute", left: -20, top: "48%", height: 18, width: `calc(${strike * 100}% + 40px)`, background: RED, borderRadius: 9, transform: "rotate(-2deg)" }} />
        </div>
        {fr >= f(it.strikeAt + 0.1) && (
          <div style={{ marginTop: 34, display: "inline-block", transform: `rotate(-6deg) scale(${1.6 - 0.6 * st})`, opacity: Math.min(1, st * 2), background: RED, padding: "6px 40px 12px", borderRadius: 16, boxShadow: "0 14px 40px rgba(0,0,0,.45)" }}>
            <span style={{ ...heavy, fontSize: 150, textShadow: "none" }}>{it.stamp}</span>
          </div>
        )}
      </div>
    </>
  );
};

const Counter: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = fr / FPS;
  let idx = -1;
  it.items.forEach((x: any, i: number) => { if (t >= x.at) idx = i; });
  const ex = exitStyle(fr, it.end);
  const n = it.items.length;
  if (idx < 0) {
    const p = pop(fr, it.pre.at, fps);
    return (<><Blob y={440} /><div style={{ position: "absolute", top: 360, width: 1080, textAlign: "center", opacity: p, transform: `scale(${1.3 - 0.3 * p})` }}><div style={{ ...heavy, fontSize: fit(it.pre.text, 130, 960), whiteSpace: "nowrap", transform: SKEW }}>{it.pre.text}</div></div></>);
  }
  const x = it.items[idx];
  const p = pop(fr, x.at, fps, { damping: 11, stiffness: 320, mass: 0.55 });
  const size = fit(x.text, 250, 980);
  return (
    <>
      <Blob y={480} h={700} />
      <div style={{ position: "absolute", top: 270, left: 0, width: 1080, textAlign: "center", ...ex }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 52, color: GOLD, letterSpacing: "0.4em", textShadow: "0 4px 18px rgba(0,0,0,.7)" }}>0{idx + 1} / 0{n}</div>
        <div style={{ ...heavy, fontSize: size, marginTop: 10, transform: `${SKEW} scale(${1.5 - 0.5 * p})`, opacity: Math.min(1, p * 2) }}>{x.text}</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 30 }}>
          {it.items.map((_: any, i: number) => (
            <div key={i} style={{ width: i === idx ? 76 : 18, height: 18, borderRadius: 9, background: i <= idx ? GOLD : "rgba(255,255,255,.25)" }} />
          ))}
        </div>
      </div>
    </>
  );
};

// ---------- Funnel ----------
const Funnel: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame(); // local
  const { fps } = useVideoConfig();
  const t = fr / FPS + it.start;
  const rise = spring({ frame: fr, fps, config: { damping: 14, stiffness: 170, mass: 0.8 } });
  let si = 0;
  it.steps.forEach((s: any, i: number) => { if (t >= s.at) si = i; });
  const step = it.steps[si];
  const sp = pop(fr + f(it.start), step.at, fps);
  const W = 680, H = Math.round(W * 1992 / 1170), BZ = 16;
  const push = 1 + 0.035 * (fr / ((it.end - it.start) * FPS));
  const top = 490;
  return (
    <AbsoluteFill>
      <DarkField />
      <div style={{ position: "absolute", top: 240, width: 1080, textAlign: "center" }}>
        <Eyebrow text={it.eyebrow.replace(/—/g, "").trim()} size={36} />
        <div style={{ display: "flex", justifyContent: "center", gap: 14, margin: "4px 0 18px" }}>
          {it.steps.map((_: any, i: number) => <div key={i} style={{ width: i === si ? 76 : 18, height: 18, borderRadius: 9, background: i <= si ? GOLD : "rgba(255,255,255,.18)" }} />)}
        </div>
        <div style={{ ...heavy, fontSize: fit(step.text, 78, 980), transform: `${SKEW} translateY(${(1 - sp) * 30}px)`, opacity: sp, whiteSpace: "nowrap" }}>{step.text}</div>
      </div>
      <div style={{ position: "absolute", left: (1080 - W - 2 * BZ) / 2, top: top + (1 - rise) * 260, transform: `scale(${(0.92 + 0.08 * rise) * push})`, transformOrigin: "50% 0%",
        width: W + 2 * BZ, height: H + 2 * BZ, borderRadius: 64, background: "#0c0f0e", padding: BZ, boxShadow: `0 40px 90px rgba(0,0,0,.6), 0 0 80px ${GOLD}33`, border: "2px solid rgba(255,255,255,.12)" }}>
        <div style={{ width: W, height: H, borderRadius: 50, overflow: "hidden", position: "relative", background: IVORY }}>
          <OffthreadVideo src={staticFile(`broll/${it.video}.mp4`)} muted style={{ width: W, height: H }} />
          {it.taps.map((tp: any, i: number) => {
            const lf = fr - f(tp.at - it.start);
            if (lf < 0 || lf > 24) return null;
            const r = interpolate(lf, [0, 18], [20, 120], clamp);
            const o = interpolate(lf, [0, 18, 24], [1, 0.6, 0], clamp);
            const press = lf < 6 ? 0.85 : 1;
            return (
              <React.Fragment key={i}>
                <div style={{ position: "absolute", left: tp.x * W - r, top: tp.y * H - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `8px solid ${GOLD}`, opacity: o }} />
                <div style={{ position: "absolute", left: tp.x * W - 26, top: tp.y * H - 26, width: 52, height: 52, borderRadius: "50%", background: "rgba(0,61,43,.55)", transform: `scale(${press})`, opacity: o }} />
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- End card ----------
const EndCard: React.FC<{ it: any }> = ({ it }) => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: fr, fps, config: { damping: 13, stiffness: 180, mass: 0.7 } });
  const breathe = 1 + 0.012 * Math.sin(fr / 12);
  const under = interpolate(fr, [8, 22], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cta = spring({ frame: fr - 30, fps, config: { damping: 10, stiffness: 220, mass: 0.7 } });
  const shine = interpolate((fr - 40) % 45, [0, 20], [-200, 700], clamp);
  const url = interpolate(fr, [44, 54], [0, 1], clamp);
  const det = interpolate(fr, [36, 46], [0, 1], clamp);
  const nudge = 8 * Math.sin(fr / 4);
  return (
    <AbsoluteFill>
      <DarkField />
      <div style={{ position: "absolute", top: 300, width: 1080, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ background: IVORY, borderRadius: 34, padding: "34px 48px", transform: `scale(${(0.86 + 0.14 * logo) * breathe})`, opacity: logo, boxShadow: `0 30px 70px rgba(0,0,0,.45), 0 0 0 4px ${GOLD}55` }}>
          <Img src={staticFile("img/dsq-logo.webp")} style={{ width: 600, display: "block" }} />
        </div>
        <div style={{ width: 380 * under, height: 8, borderRadius: 4, background: GOLD, marginTop: 34 }} />
        <div style={{ marginTop: 40 }}><Eyebrow text="GCE · BATCH 10" size={42} /></div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 26px", width: 940, marginTop: 8, transform: SKEW }}>
          {it.promise.map(([w, hl]: [string, boolean], i: number) => {
            const p = spring({ frame: fr - 8 - i * 3, fps, config: { damping: 15, stiffness: 260, mass: 0.6 } });
            return (
              <span key={i} style={{ position: "relative", display: "inline-block", opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * 40}px)` }}>
                {hl && <span style={{ position: "absolute", left: -12, right: -12, top: "8%", bottom: "2%", borderRadius: 10, background: `linear-gradient(100deg, ${GOLD3}, ${GOLD} 45%, ${GOLD2})`, transform: `scaleX(${p})`, transformOrigin: "left" }} />}
                <span style={{ ...heavy, position: "relative", fontSize: 104, color: hl ? EMERALD : "#fff", textShadow: hl ? "none" : heavy.textShadow }}>{w}</span>
              </span>
            );
          })}
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 40, color: "rgba(255,255,255,.88)", marginTop: 30, opacity: det }}>{it.details}</div>
        <div style={{ marginTop: 44, position: "relative", overflow: "hidden", borderRadius: 999, transform: `scale(${0.6 + 0.4 * cta})`, opacity: Math.min(1, cta * 2),
          background: `linear-gradient(135deg, ${GOLD2}, ${GOLD} 45%, ${GOLD3})`, padding: "30px 64px", boxShadow: `0 16px 40px rgba(224,165,0,.45)` }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 64, color: EMERALD, display: "flex", alignItems: "center", gap: 24, letterSpacing: "0.02em" }}>
            {it.cta}<span style={{ transform: `translateX(${nudge}px)` }}>→</span>
          </div>
          <div style={{ position: "absolute", top: 0, bottom: 0, left: shine, width: 120, background: "linear-gradient(100deg, transparent, rgba(255,255,255,.7), transparent)", transform: "skewX(-20deg)" }} />
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40, color: GOLD, marginTop: 34, opacity: url, transform: `translateY(${(1 - url) * 20}px)` }}>{it.url}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Captions ----------
const Captions: React.FC<{ chunks: any[][]; off: number[][] }> = ({ chunks, off }) => {
  const t = useT();
  if (off.some(([a, b]) => t >= a && t < b)) return null;
  let ci = -1;
  for (let i = 0; i < chunks.length; i++) if (chunks[i][0].s - 0.05 <= t) ci = i;
  if (ci < 0) return null;
  const ch = chunks[ci];
  const last = ch[ch.length - 1];
  const nextS = ci + 1 < chunks.length ? chunks[ci + 1][0].s - 0.05 : 1e9;
  if (t > Math.min(last.e + 0.5, nextS)) return null;
  let cur = 0;
  ch.forEach((w, i) => { if (w.s <= t + 0.02) cur = i; });
  return (
    <div style={{ position: "absolute", top: 1400, left: 0, width: 1080, display: "flex", justifyContent: "center" }}>
      <div style={{ background: "rgba(0,20,14,.86)", borderRadius: 18, padding: "16px 28px", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 18px", maxWidth: 980, boxShadow: "0 10px 30px rgba(0,0,0,.35)" }}>
        {ch.map((w, i) => {
          const spoken = w.s <= t + 0.02;
          const isCur = i === cur;
          return <span key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 62, lineHeight: 1.18, color: isCur ? GOLD : "#fff", opacity: spoken ? 1 : 0.35, transform: `scale(${isCur ? 1.06 : 1})`, display: "inline-block" }}>{w.text}</span>;
        })}
      </div>
    </div>
  );
};

// ---------- FX ----------
const flashTimes = (spec: Spec): number[] => {
  const out: number[] = spec.join ? [spec.join] : [];
  spec.text.forEach((x: any) => {
    if (x.type === "slam" && x.flash) out.push(x.at);
    if (x.type === "counter") x.items.forEach((i: any) => out.push(i.at));
  });
  return out;
};
const shakeTimes = (spec: Spec): number[] => {
  const out: number[] = [];
  spec.text.forEach((x: any) => {
    if (x.type === "slam" && x.size >= 200) out.push(x.at);
    if (x.type === "counter") x.items.forEach((i: any) => out.push(i.at));
    if (x.type === "strike") out.push(x.strikeAt + 0.1);
  });
  return out;
};

const Flash: React.FC<{ times: number[] }> = ({ times }) => {
  const fr = useCurrentFrame();
  let o = 0;
  times.forEach((s) => { const d = fr - f(s); if (d >= 0 && d < 5) o = Math.max(o, 0.55 * (1 - d / 5)); });
  if (!o) return null;
  return <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, rgba(255,255,255,1), rgba(255,240,200,.4) 60%, transparent)", opacity: o, mixBlendMode: "screen" }} />;
};

// ---------- Main ----------
export const DsqAd: React.FC<{ spec: Spec; aroll: string; audio: string }> = ({ spec, aroll, audio }) => {
  const fr = useCurrentFrame();
  let sx = 0, sy = 0;
  shakeTimes(spec).forEach((s) => {
    const d = fr - f(s);
    if (d >= 0 && d < 9) { const a = 14 * (1 - d / 9); sx += a * Math.sin(d * 2.7); sy += a * Math.cos(d * 3.3); }
  });
  const t = fr / FPS;
  const tint = spec.tint.find((x: any) => t >= x.start && t < x.end);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${sx || sy ? 1.03 : 1})` }}>
        <ARoll src={aroll} pieces={spec.aroll} origin={spec.origin} />
        {spec.broll.map((b: any, i: number) => (
          <Sequence key={i} from={f(b.start)} durationInFrames={f(b.end) - f(b.start)} layout="none">
            <AbsoluteFill><BRollClip src={b.src} dur={f(b.end) - f(b.start)} tr={b.tr} /></AbsoluteFill>
          </Sequence>
        ))}
        {tint && <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,38,27,${tint.amount}) 0%, rgba(0,61,43,${tint.amount * 0.75}) 60%, rgba(0,38,27,${tint.amount}) 100%)` }} />}
        {/* legibility shades */}
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,20,14,.78) 0%, rgba(0,20,14,.38) 30%, rgba(0,20,14,0) 48%, rgba(0,20,14,0) 64%, rgba(0,20,14,.55) 100%)" }} />
        <Grain opacity={0.05} />
        {spec.text.map((x: any, i: number) => {
          const start = x.type === "checklist" ? x.start : x.type === "counter" ? x.pre.at : x.words ? x.words[0].at - 0.15 : x.at;
          const end = x.end;
          if (t < start - 0.2 || t > end + 0.05) return null;
          const C: any = { headline: Headline, slam: Slam, label: Label, pill: Pill, stat: Stat, checklist: Checklist, strike: Strike, counter: Counter }[x.type];
          return <C key={i} it={x} />;
        })}
        <Sequence from={f(spec.funnel.start)} durationInFrames={f(spec.funnel.end) - f(spec.funnel.start)} layout="none">
          <AbsoluteFill><Funnel it={spec.funnel} /></AbsoluteFill>
        </Sequence>
        <Sequence from={f(spec.endcard.start)} layout="none">
          <AbsoluteFill><EndCard it={spec.endcard} /></AbsoluteFill>
        </Sequence>
        <Captions chunks={spec.captions} off={spec.captionsOff} />
      </AbsoluteFill>
      <Flash times={flashTimes(spec)} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
