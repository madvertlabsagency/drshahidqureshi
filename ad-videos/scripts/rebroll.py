# Re-assign B-roll in finished specs: themed pools, no repeats inside an ad, rotation across ads, extra cutaways in long A-roll stretches.
import json, sys, random, os
S = "/home/user/ads/src/specs"
AUD = ["ev_clap","ev_hands","gift_aud","gift_hall","nano_lany","nano_board","nano_pres","nano_mic","n1_yellow","n1_red","n1_teal","n1_final",
       "n3_seat","n3_pres","ev_lums","ev_mic","gift_crowd","kfc_stage","aud1","qa","student","pres","aud2","class1","group","discuss","clap"]
DR = ["nano_drscreen","ev_drclose","ev_walk","n3_walk","img_board","img_point","img_mic","img_grey","img_stand","nano_dr","ev_photo","gift_dr","sirclass","sirmic","stage"]
MED = ["tariq_both","tariq_dr","tariq_mufti","pod_red","pod_yt","pod_mehtab","med_tariq","med_hum","med_future","med_gift","med_saras","med_tbt","med_zeeshan","podcast","tv"]
AUTH = ["award1","award2","ban_babson","ban_intl","med_gift","gift_dr","kfc_stage"]
THEME = {**{k:"AUD" for k in ["aud1","aud2","class1","group","discuss","clap","qa","student","pres"]},
         **{k:"DR" for k in ["sirclass","sirmic","stage"]}, **{k:"MED" for k in ["podcast","tv"]}}
POOLS = {"AUD": AUD, "DR": DR, "MED": MED, "AUTH": AUTH}
TR = ["punch","whip","wipe","zoom","punch","whip"]
ids = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(S) if f.endswith(".json"))
for n, cid in enumerate(ids):
    p = f"{S}/{cid}.json"; sp = json.load(open(p))
    if "broll0" not in sp: sp["broll0"] = sp["broll"]  # keep the original plan for re-runs
    rng = random.Random(cid)
    used = set()
    cur = {k: (n * 7 if k == "AUD" else n * 5) % (len(v) - (5 if k == "AUD" else 0)) for k, v in POOLS.items()}
    def take(theme):
        pool = POOLS[theme]
        for _ in range(len(pool)):
            c = pool[cur[theme] % len(pool)]; cur[theme] += 1
            if c not in used: used.add(c); return c
        return rng.choice(pool)
    tint = sp.get("tint", [])
    out = []
    for b in sp["broll0"]:
        th = THEME.get(b["src"], "AUD")
        if any(abs(b["start"] - t["start"]) < 0.3 for t in tint): th = "AUTH"
        out.append({**b, "src": take(th)})
    # credibility moments: put a media/press clip under "Dr. Shahid" headline/pill windows if free
    lo = 1.6; hi = sp["funnel"]["start"] if sp["funnel"]["start"] < sp["duration"] else sp["voEnd"]
    def free(a, z): return all(z <= b["start"] - 0.2 or a >= b["end"] + 0.2 for b in out)
    for x in sp["text"]:
        if x["type"] in ("pill", "stat") and x["at"] < hi:
            a = x["at"] + 0.3; z = min(x["end"], a + 2.2)
            if z - a > 1.2 and free(a, z): out.append({"src": take("MED" if x["type"] == "pill" else "AUTH"), "start": round(a, 3), "end": round(z, 3), "tr": rng.choice(TR)})
    # extra cutaways in long A-roll stretches
    out.sort(key=lambda b: b["start"])
    edges = [lo] + [v for b in out for v in (b["start"], b["end"])] + [hi]
    gaps = [(edges[i], edges[i + 1]) for i in range(0, len(edges) - 1, 2)]
    for a, z in gaps:
        if z - a >= 4.2:
            k = 2 if z - a >= 9 else 1
            for j in range(k):
                c = a + (z - a) * (j + 1) / (k + 1); d = rng.uniform(1.5, 2.1)
                out.append({"src": take(rng.choice(["AUD", "AUD", "DR", "MED"])), "start": round(c - d / 2, 3), "end": round(c + d / 2, 3), "tr": rng.choice(TR)})
    sp["broll"] = sorted(out, key=lambda b: b["start"])
    json.dump(sp, open(p, "w"), indent=1)
    print(cid, len(sp["broll0"]), "->", len(sp["broll"]), len(used))
