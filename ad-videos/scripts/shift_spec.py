# shift_spec.py OLD_EDL NEW_EDL file.json [...]: remap every time value from the old A-roll timeline to the new one
# (piecewise offset per cut piece). Used after rebuilding an A-roll whose piece durations changed slightly.
import json, sys, bisect
old = json.load(open(sys.argv[1]))["map"]; new = json.load(open(sys.argv[2]))["map"]
assert len(old) == len(new)
OS = [m[0] for m in old]; NS = [m[0] for m in new]
def f(t):
    i = max(0, bisect.bisect_right(OS, t + 1e-6) - 1)
    return round(t - OS[i] + NS[i], 3)
TK = {"start", "end", "at", "s", "e", "strikeAt", "swapAt", "duration", "voEnd"}
def walk(x, key=None):
    if isinstance(x, dict):
        return {k: (f(v) if k in TK and isinstance(v, (int, float)) and v < 9000 and not (k == "start" and key == "aroll") else walk(v, k)) for k, v in x.items()}
    if isinstance(x, list):
        if key in ("captionsOff", "drops"):
            return [walk(v, key) if isinstance(v, list) else (f(v) if isinstance(v, (int, float)) else v) for v in x]
        return [walk(v, key) for v in x]
    return x
for p in sys.argv[3:]:
    d = json.load(open(p))
    if p.endswith("aroll.json"): pass
    d = walk(d)
    if isinstance(d, dict) and "aroll" in d:  # A-roll piece starts come straight from the new map
        for k, a in enumerate(d["aroll"]): a["start"] = NS[k]
    json.dump(d, open(p, "w"), ensure_ascii=False, indent=1)
    print("shifted", p)
