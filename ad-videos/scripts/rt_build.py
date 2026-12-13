# Retargeting A-roll builder: joins pieces from mixed sources (Dr Shahid takes + testimonials)
# into one 1080x1920 clip, and writes an ASR-style segment file on the output timeline so
# gen_ad.py can design it like the other ads.
# usage: python3 rt_build.py R01   -> public/aroll/DSQ-R01.mp4 (+.json), /home/user/work/ads2/asr/R01.json
import json, sys, subprocess, tempfile
from rt_design import RT, SRC

RID = sys.argv[1]
D = RT[RID]
ROOT = "/home/user/ads"
out = f"{ROOT}/public/aroll/DSQ-{RID}.mp4"
_cache = {}

def src_words(key):
    if key in _cache: return _cache[key]
    path = SRC[key]["asr"]
    d = json.load(open(path))
    W = [w for s in d for w in s["words"]] if "words" in d[0] else d
    _cache[key] = W
    return W

td = tempfile.mkdtemp(); lst = []; segs = []; t = 0.0; m = []
for i, piece in enumerate(D["pieces"]):
    key, a, phrases = piece[0], piece[1], piece[2]
    b = phrases[-1][0]
    a = round(a * 30) / 30; b = round(b * 30) / 30; d = b - a
    S = SRC[key]; f = f"{td}/p{i:03d}.mov"
    if S["mode"] == "fill":
        fh = S.get("fh", 1300); fw = round(S["w"] * fh / S["h"] / 2) * 2
        x = int(min(max(fw * S["cx"] - 540, 0), fw - 1080))
        vf = (f"[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:3,eq=brightness=-0.10:saturation=0.8[bg];"
              f"[b]scale={fw}:{fh}:flags=lanczos,crop=1080:{fh}:{x}:0,unsharp=5:5:0.5[fg];[bg][fg]overlay=0:{(1920 - fh) // 2},fps=30[v]")
    else:
        sh = S.get("sharp", 0.6)
        vf = f"[0:v]scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,unsharp=5:5:{sh},fps=30[v]"
    af = f"[0:a]aresample=48000,loudnorm=I=-18:TP=-2:LRA=11,aresample=48000,afade=t=in:d=0.012,afade=t=out:st={d - 0.02:.3f}:d=0.02[au]"
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{max(0, a - 2):.4f}", "-i", S["path"], "-ss", f"{a - max(0, a - 2):.4f}", "-t", f"{d:.4f}",
                    "-filter_complex", f"{vf};{af}", "-map", "[v]", "-map", "[au]",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "1", f], check=True)
    real = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)
    # words -> output timeline, grouped by phrase
    W = src_words(key); pa = a
    for pe, roman in phrases:
        ws = [w for w in W if min(w["e"], pe) - max(w["s"], pa) > 0.04 or (w["s"] >= pa and w["e"] <= pe)]
        assert ws, (RID, key, pa, pe, roman)
        ow = [{"w": w["w"], "s": round(max(0, max(w["s"], pa) - a) + t, 3), "e": round(min(w["e"], pe, b) - a + t, 3)} for w in ws]
        segs.append({"start": ow[0]["s"], "end": ow[-1]["e"], "text": " ".join(w["w"].strip() for w in ws), "roman": roman, "words": ow})
        pa = pe
    m.append([round(t, 4), a, b]); t += real
    lst.append(f"file '{f}'")
open(f"{td}/l.txt", "w").write("\n".join(lst))
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{td}/l.txt", "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-r", "30",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", out], check=True)
json.dump({"pieces": [[x[1], x[2]] for x in m], "map": m, "dur": round(t, 4)}, open(out + ".json", "w"))
json.dump(segs, open(f"/home/user/work/ads2/asr/{RID}.json", "w"), ensure_ascii=False, indent=0)
k = 0
for s in segs:
    print(f"  [{s['start']:6.2f}] " + " ".join(f"{k + j}:{w['w'].strip()}" for j, w in enumerate(s["words"])) + f"   | {s['roman']}")
    k += len(s["words"])
print(out, round(t, 2))
