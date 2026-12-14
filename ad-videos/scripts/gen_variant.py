# Builds a hook-variant ad: new hook (clean cut) + AD 01 body (A: from "Hamare business schools", B: from "Main hoon Dr. Shahid Qureshi").
# usage: python3 -I gen_variant.py H01   -> src/specs/<id>.json, public/aroll/<id>.mp4, /tmp/<id>-voice.wav
import json, sys, subprocess
from hooks_design import HOOKS

HID = sys.argv[1]
H = HOOKS[HID]
WORK = "/home/user/work/hooks"
ADS = "/home/user/ads"
BODY = {"A": 12.5, "B": 26.7}[H["body"]]
ad = json.load(open(f"{ADS}/src/specs/ad01.json"))
W = json.load(open(f"{WORK}/{HID}.words.json"))
R = H["roman"].split()
assert len(R) == len(W), (HID, len(R), len(W))
for w, r in zip(W, R): w["r"] = r
hm = json.load(open(f"{WORK}/{HID}.mp4.json"))
HD = round(round(hm["dur"] * 30) / 30, 4)
OFF = HD - BODY  # shift for body times
t = lambda i: round(W[i]["s"], 3)
cid = f"DSQ-{HID}"

# ---------- A-roll: hook + body ----------
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", str(BODY), "-i", f"{ADS}/public/aroll/ad01.mp4", "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", f"/tmp/{HID}-body.mp4"], check=True)
open(f"/tmp/{HID}-list.txt", "w").write(f"file '{WORK}/{HID}.mp4'\nfile '/tmp/{HID}-body.mp4'\n")
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"/tmp/{HID}-list.txt", "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-r", "30", "-c:a", "aac", "-b:a", "256k", f"{ADS}/public/aroll/{cid}.mp4"], check=True)
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", f"{ADS}/public/aroll/{cid}.mp4", "-vn", "-ac", "1", "-ar", "48000", f"/tmp/{cid}-voice.wav"], check=True)

zooms = [1.1, 1.32, 1.18, 1.4]
pieces = [{"start": m[0], "zoom": zooms[i % 4]} for i, m in enumerate(hm["map"])]
pieces += [{"start": round(p["start"] + OFF, 4), "zoom": p["zoom"]} for p in ad["aroll"] if p["start"] >= BODY - 0.01]

sh = lambda x: round(x + OFF, 3)
def startof(x):
    if x["type"] == "checklist": return x["start"]
    if x["type"] == "counter": return x["pre"]["at"]
    if x["type"] == "stat": return x["at"]
    return x["words"][0]["at"] if "words" in x else x["at"]
def shift(obj):
    if isinstance(obj, dict):
        return {k: (sh(v) if k in ("at", "end", "start", "swapAt", "strikeAt", "s", "e") and isinstance(v, (int, float)) else shift(v)) for k, v in obj.items()}
    if isinstance(obj, list): return [shift(v) for v in obj]
    return obj

spec = {"fps": 30}
END = round(ad["duration"] + OFF, 3)
spec["duration"] = END
spec["voEnd"] = sh(ad["voEnd"])
spec["aroll"] = pieces

# hook B-roll / text from the design, body ones shifted
def B(src, a, b, tr="punch"): return {"src": src, "start": a, "end": b, "tr": tr}
hook_broll = [B(s, t(a) - 0.05, t(b) - 0.05 if b < len(W) else HD, tr) for s, a, b, tr in H.get("broll", [])]
body_broll = [shift(b) for b in ad["broll"] if b["end"] > BODY + 0.3]
for b in body_broll: b["start"] = max(b["start"], HD)
spec["broll"] = hook_broll + body_broll
spec["tint"] = [shift(x) for x in ad["tint"] if x["start"] >= BODY]

def mk(item):
    ty = item[0]
    if ty == "S":
        _, text, a, b, kw = item
        return {"type": "slam", "text": text, "at": t(a), "end": (t(b) - 0.04) if b is not None else HD - 0.05, "sub": kw.get("sub"), "size": kw.get("size", 250), "y": kw.get("y", 330), "flash": kw.get("flash", False)}
    if ty == "H":
        _, words, hl, b, kw = item
        return {"type": "headline", "perWord": kw.get("per", False), "words": [{"text": w, "at": t(i)} for w, i in words], "hl": hl, "end": (t(b) - 0.04) if b is not None else HD - 0.05, "y": kw.get("y", 300), "size": kw.get("size", 150), "eyebrow": kw.get("eyebrow")}
    if ty == "X":  # strike
        _, words, sAt, stamp, b = item
        return {"type": "strike", "words": [{"text": w, "at": t(i)} for w, i in words], "strikeAt": t(sAt), "stamp": stamp, "end": (t(b) - 0.04) if b is not None else HD - 0.05, "y": 320, "size": 140}
    if ty == "C":  # checklist: items (text, idx, strikeIdx|None)
        _, eyebrow, items, a, b = item
        return {"type": "checklist", "eyebrow": eyebrow, "eyebrow2": eyebrow, "swapAt": 9999, "strikeAt": 9999,
                "items": [{"text": x, "at": t(i), **({"strikeAt": t(s)} if s is not None else {})} for x, i, s in items],
                "start": t(a) - 0.05, "end": (t(b) - 0.04) if b is not None else HD - 0.05}
text = [mk(i) for i in H["text"]]
text += [shift(x) for x in ad["text"] if startof(x) >= BODY - 0.1]
spec["text"] = text
spec["funnel"] = shift(ad["funnel"])
spec["endcard"] = shift(ad["endcard"])

# captions
SKIP = set(i for i, r in enumerate(R) if r == "_")
caps, cur = [], []
CW = [dict(w, r=w["r"]) for i, w in enumerate(W) if i not in SKIP]
for i, w in enumerate(CW):
    cur.append({"text": w["r"].upper(), "s": w["s"], "e": w["e"]})
    nxt = CW[i + 1]["s"] if i + 1 < len(CW) else 99
    if len(cur) == 4 or w["r"][-1] in ".,?" or nxt - w["e"] > 0.35:
        caps.append(cur); cur = []
if cur: caps.append(cur)
caps += [shift(c) for c in ad["captions"] if c[0]["s"] >= BODY - 0.05]
spec["captions"] = caps
spec["captionsOff"] = [[spec["funnel"]["start"], END]]
spec["sections"] = [{"start": 0, "end": HD, "pat": "hook"}] + [dict(shift(s)) for s in ad["sections"] if s["end"] > BODY + 0.1]
for s in spec["sections"][1:]: s["start"] = max(s["start"], HD)
spec["drops"] = [HD] + [sh(d) for d in ad["drops"]]
spec["join"] = HD
json.dump(spec, open(f"{ADS}/src/specs/{cid}.json", "w"), indent=1)
print(cid, "hook", HD, "total", END)
