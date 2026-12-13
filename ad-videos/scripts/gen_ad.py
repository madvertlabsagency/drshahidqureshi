# Builds a full ad (own hook + body + CTA) from a clean talking-head cut.
# usage: python3 -I gen_ad.py AD02  -> src/specs/DSQ-AD02.json, /tmp/DSQ-AD02-voice.wav
# Design lives in ads_design.py: roman text per ASR segment, kinetic text by word index.
import json, sys, subprocess, re
from ads_design import ADS as DESIGNS
try:
    from rt_ads import RTADS
    DESIGNS = {**DESIGNS, **RTADS}
except ImportError:
    pass

AID = sys.argv[1]
D = DESIGNS[AID]
cid = f"DSQ-{AID}"
ROOT = "/home/user/ads"
segs = json.load(open(f"/home/user/work/ads2/asr/{AID}.json"))
cut = json.load(open(f"{ROOT}/public/aroll/{cid}.mp4.json"))
DUR_A = cut["dur"]
W = [w for s in segs for w in s["words"]]  # flat word list (index = design index)
t = lambda i: round(W[i]["s"], 3)
te = lambda i: round(W[i]["e"], 3)

# ---------- captions: Roman text per ASR segment, timed by char-proportional alignment ----------
R = D.get("roman") or [s["roman"] for s in segs]
assert len(R) == len(segs), (AID, len(R), len(segs))
CW = []
for s, rom in zip(segs, R):
    if rom.strip() in ("", "_"): continue
    ws = s["words"]
    L = [max(1, len(w["w"].strip())) for w in ws]
    tot = sum(L)
    def at(frac):  # char fraction -> time
        acc = 0
        for w, l in zip(ws, L):
            if acc + l >= frac * tot - 1e-9:
                return w["s"] + (w["e"] - w["s"]) * ((frac * tot - acc) / l)
            acc += l
        return ws[-1]["e"]
    rw = rom.split(); RL = [len(x) for x in rw]; rt = sum(RL); acc = 0
    for x, l in zip(rw, RL):
        a = at(acc / rt); acc += l; b = at(acc / rt)
        CW.append({"r": x, "s": round(a, 3), "e": round(max(b, a + 0.08), 3)})
caps, cur = [], []
for i, w in enumerate(CW):
    cur.append({"text": w["r"].upper(), "s": w["s"], "e": w["e"]})
    nxt = CW[i + 1]["s"] if i + 1 < len(CW) else 99
    if len(cur) == 4 or w["r"][-1] in ".,?!" or nxt - w["e"] > 0.35:
        caps.append(cur); cur = []
if cur: caps.append(cur)

VO_END = round(W[-1]["e"] + 0.15, 3)
END = round(VO_END + 4.0, 3)
FUN = t(D["funnel"]) - 0.05 if D.get("funnel") is not None else VO_END
BODY = t(D["body"]) - 0.05

spec = {"fps": 30, "duration": END, "voEnd": VO_END, "origin": D.get("origin", "540px 860px")}
zooms = D.get("zooms", [1.04, 1.28, 1.14, 1.36])
spec["aroll"] = [{"start": m[0], "zoom": zooms[i % len(zooms)]} for i, m in enumerate(cut["map"])]

def tm(x):  # index -> time, float -> seconds
    return t(x) - 0.05 if isinstance(x, int) else x
def B(src, a, b, tr="punch"): return {"src": src, "start": round(tm(a), 3), "end": round(tm(b), 3), "tr": tr}
spec["broll"] = [B(*b) for b in D.get("broll", [])]
spec["tint"] = [{"start": round(tm(a), 3), "end": round(tm(b), 3), "amount": 0.72} for a, b in D.get("tint", [])]

def endt(b): return (t(b) - 0.04) if isinstance(b, int) else (FUN - 0.02 if b is None else b)
def mk(item):
    ty = item[0]
    if ty == "S":
        _, text, a, b, kw = item
        return {"type": "slam", "text": text, "at": t(a), "end": endt(b), "sub": kw.get("sub"), "size": kw.get("size", 250), "y": kw.get("y", 330), "flash": kw.get("flash", False)}
    if ty == "H":
        _, words, hl, b, kw = item
        return {"type": "headline", "perWord": kw.get("per", False), "words": [{"text": w, "at": t(i)} for w, i in words], "hl": hl, "end": endt(b), "y": kw.get("y", 300), "size": kw.get("size", 150), "eyebrow": kw.get("eyebrow")}
    if ty == "X":
        _, words, sAt, stamp, b = item
        return {"type": "strike", "words": [{"text": w, "at": t(i)} for w, i in words], "strikeAt": t(sAt), "stamp": stamp, "end": endt(b), "y": 320, "size": 140}
    if ty == "C":
        _, eyebrow, items, a, b = item[:5]
        kw = item[5] if len(item) > 5 else {}
        return {"type": "checklist", "eyebrow": eyebrow, "eyebrow2": kw.get("eyebrow2", eyebrow), "swapAt": t(kw["swap"]) if "swap" in kw else 9999, "strikeAt": t(kw["strike"]) if "strike" in kw else 9999,
                "items": [{"text": x, "at": t(i), **({"strikeAt": t(s)} if s is not None else {})} for x, i, s in items],
                "start": t(a) - 0.05, "end": endt(b)}
    if ty == "P":  # pill
        _, text, a, b, kw = item
        return {"type": "pill", "text": text, "at": t(a) + 0.25, "end": endt(b), "y": kw.get("y", 660)}
    if ty == "T":  # stat count-up
        _, num, suffix, big, cap, a, b = item
        return {"type": "stat", "num": num, "suffix": suffix, "big": big, "cap": cap, "at": t(a), "end": endt(b), "y": 300}
    if ty == "N":  # counter 01/02/03
        _, pre, items, b = item
        return {"type": "counter", "items": [{"text": x, "at": t(i)} for x, i in items], "pre": {"text": pre[0], "at": t(pre[1])} if pre else {"text": "", "at": t(items[0][1])}, "end": endt(b)}
    if ty == "L":
        _, text, a, b = item[:4]
        kw = item[4] if len(item) > 4 else {}
        return {"type": "label", "text": text, "at": tm(a) + 0.05, "end": endt(b), "y": kw.get("y", 280)}
    raise ValueError(ty)
spec["text"] = [mk(i) for i in D["text"]]

steps = D.get("steps", ["GCE BATCH 10", "NEECHE DIYE GAYE LINK PAR", "CLICK KIJIYE"])
fdur = VO_END - FUN
spec["funnel"] = {"start": round(FUN, 3) if D.get("funnel") is not None else END + 1, "end": round(VO_END + 0.02, 3) if D.get("funnel") is not None else END + 2, "video": "siteflow", "eyebrow": "— GCE BATCH 10 —",
    "steps": [{"text": s, "at": round(FUN + k * fdur / len(steps), 3)} for k, s in enumerate(steps)],
    "taps": [{"at": round(FUN + 3.35, 3), "x": 0.5, "y": 0.838}]}
spec["endcard"] = {"start": VO_END, "promise": D["promise"], "cta": D.get("cta", "APPLY NOW"), "url": "drshahidqureshi.vercel.app", "details": D.get("details", "Starts 9 January 2027 · Live Online")}
spec["captions"] = caps
spec["captionsOff"] = [[round(FUN, 3), END]]

# music sections: hook, then alternating energy every ~7s through the body, funnel, out
pats = D.get("pats") or ["groove", "drop", "drop2", "groove", "drop", "drop2", "groove", "drop2", "drop", "groove", "drop2", "drop"]
secs = [{"start": 0.0, "end": round(BODY, 3), "pat": "hook"}]
cuts = [BODY] + [tm(x) for x in D.get("beats", [])] + [FUN]
cuts = sorted(set(round(c, 3) for c in cuts))
for k in range(len(cuts) - 1):
    sec = {"start": cuts[k], "end": cuts[k + 1], "pat": pats[k % len(pats)]}
    if sec["pat"] == "drop" and k % 2 == 1: sec["claps"] = True
    secs.append(sec)
if D.get("funnel") is not None: secs += [{"start": round(FUN, 3), "end": VO_END, "pat": "groove"}]
secs += [{"start": VO_END, "end": END, "pat": "out"}]
spec["sections"] = secs
spec["drops"] = [round(BODY, 3)] + [round(tm(x), 3) for x in D.get("drops", [])] + [VO_END]
json.dump(spec, open(f"{ROOT}/src/specs/{cid}.json", "w"), indent=1)
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", f"{ROOT}/public/aroll/{cid}.mp4", "-vn", "-ac", "1", "-ar", "48000", f"/tmp/{cid}-voice.wav"], check=True)
print(cid, "body", round(BODY, 2), "funnel", round(FUN, 2), "total", END, "caps", len(caps))
