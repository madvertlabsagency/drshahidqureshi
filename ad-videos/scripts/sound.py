# Inspiring score (pads, piano arpeggio, soft pulse) + SFX for a DSQ ad, driven by the spec. No music.
# usage: python3 -I sound.py spec.json voice.wav out_bed_sfx.wav
import json, sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
spec = json.load(open(sys.argv[1]))
DUR = spec["duration"]
N = int(DUR * SR) + SR

def env(n, a, d):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
    return e

def noise(n): return rng.standard_normal(n)

def bp(x, lo, hi):
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    X[(fr < lo) | (fr > hi)] = 0
    return np.fft.irfft(X, len(x))

def norm(x, peak=1.0): return x / (np.max(np.abs(x)) + 1e-9) * peak

def dum(gain=1.0):
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 62 + 50 * np.exp(-t * 30)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.16)
    s += 0.25 * bp(noise(n), 80, 600) * env(n, 0.001, 0.03)
    return norm(s, gain)

def tak(gain=0.55, hi=False):
    n = int(0.12 * SR); t = np.arange(n) / SR
    s = bp(noise(n), 1800 if not hi else 3000, 5000 if not hi else 8000) * env(n, 0.0005, 0.025 if not hi else 0.015)
    s += 0.5 * np.sin(2 * np.pi * (420 if not hi else 650) * t) * env(n, 0.0005, 0.03)
    return norm(s, gain)

def clap(gain=0.5):
    n = int(0.2 * SR); s = np.zeros(n)
    for k, off in enumerate([0, 0.009, 0.018]):
        i = int(off * SR); m = n - i
        s[i:] += bp(noise(m), 900, 3500) * env(m, 0.0005, 0.012 if k < 2 else 0.07)
    return norm(s, gain)

def whoosh(gain=0.45, dur=0.38, rise=True):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    x = noise(n); out = np.zeros(n); seg = n // 8
    for k in range(8):
        lo = 300 + (k if rise else 7 - k) * 500
        a, b = k * seg, (k + 1) * seg if k < 7 else n
        out[a:b] = bp(x[a:b], lo, lo + 2500)
    e = np.sin(np.pi * t) ** 2
    return norm(out * e, gain)

def boom(gain=0.9):
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = 46 + 30 * np.exp(-t * 12)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.35)
    return norm(s, gain)

def doof(gain=1.0):
    a = boom(0.8); b = dum(0.9); n = max(len(a), len(b))
    s = np.zeros(n); s[:len(a)] += a; s[:len(b)] += b
    s[:len(b)] += 0.6 * np.roll(b, int(0.03 * SR))
    h = bp(noise(int(0.35 * SR)), 500, 2200) * env(int(0.35 * SR), 0.02, 0.12)  # breathy "hah"
    s[:len(h)] += 0.18 * h
    return norm(s, gain)

def click(gain=0.35):
    n = int(0.03 * SR)
    return norm(bp(noise(n), 2500, 9000) * env(n, 0.0002, 0.004), gain)

def swish(gain=0.25): return whoosh(gain, 0.22)

def riser(gain=0.35, dur=0.6):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    return norm(bp(noise(n), 1500, 7000) * t ** 3, gain)

bed = np.zeros(N); sfx = np.zeros(N)
def put(buf, at, s, g=1.0):
    i = int(at * SR)
    if i < 0 or i >= len(buf): return
    m = min(len(s), len(buf) - i); buf[i:i + m] += g * s[:m]

# ---------- inspiring score (pads + piano arpeggio + soft pulse), replaces the daf groove ----------
BPM = 120; BEAT = 60 / BPM; BAR = 4 * BEAT
CHORDS = [[48, 52, 55, 60, 64], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60]]  # C G Am F
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def pad_note(m, dur, gain):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for det in (-0.08, 0.0, 0.07):
        f0 = mtof(m + det)
        for h in range(1, 7): s += np.sin(2 * np.pi * f0 * h * t + h) / h ** 1.6
    e = np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.6)
    return s * e * gain
def pluck(m, gain, dec=0.7):
    n = int(1.4 * SR); t = np.arange(n) / SR; f0 = mtof(m)
    s = np.sin(2 * np.pi * f0 * t) + 0.35 * np.sin(4 * np.pi * f0 * t) * np.exp(-t * 6) + 0.12 * np.sin(6 * np.pi * f0 * t) * np.exp(-t * 9)
    return s * np.exp(-t / dec) * np.minimum(1, t / 0.004) * gain
def pulse(gain):
    n = int(0.35 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (48 + 40 * np.exp(-t * 25)) * t) * np.exp(-t / 0.12) * gain
def snap(gain):
    n = int(0.15 * SR); return bp(noise(n), 1200, 6000) * env(n, 0.001, 0.03) * gain
LEVEL = {"hook": 1, "groove": 1, "drop": 2, "drop2": 3, "out": 4, "none": 0}
def level_at(t):
    for sec in spec.get("sections", []):
        if sec["start"] <= t < sec["end"]: return LEVEL[sec["pat"]]
    return 0
ARP = [0, 2, 3, 4, 3, 2, 1, 2]
nb = int(DUR / BAR) + 2
for b in range(nb):
    t0 = b * BAR; ch = CHORDS[b % 4]
    if t0 >= DUR: break
    lv = level_at(t0)
    if lv == 4:  # end card: resolve on C, let it ring
        for m in [36, 48, 55, 60, 64, 67, 72]: put(bed, t0, pad_note(m, 3.6, 0.05))
        for k, m in enumerate([72, 76, 79, 84]): put(bed, t0 + k * 0.12, pluck(m, 0.22, 1.2))
        break
    for m in ch: put(bed, t0, pad_note(m, BAR + 0.3, 0.032 if lv < 3 else 0.042))
    put(bed, t0, pad_note(ch[0] - 12, BAR + 0.3, 0.05))
    for k in range(8):
        tt = t0 + k * BEAT / 2; lv2 = level_at(tt)
        put(bed, tt, pluck(ch[ARP[k]] + 12, 0.11 if k % 2 == 0 else 0.07))
        if lv2 >= 2 and k % 2 == 0: put(bed, tt, pulse(0.5 if k % 4 == 0 else 0.3))
        if lv2 >= 3 and k in (2, 6): put(bed, tt, snap(0.22)); put(bed, tt, clap(0.18))
        if lv2 >= 3: put(bed, tt + BEAT / 4, pluck(ch[ARP[(k + 3) % 8]] + 24, 0.04))

# ---------- accents from the spec ----------
for x in spec["text"]:
    ty = x["type"]
    if ty == "slam":
        put(sfx, x["at"] - 0.18, whoosh(0.3, 0.22)); put(sfx, x["at"], pulse(0.9)); put(sfx, x["at"], snap(0.3))
        if x.get("flash"): put(sfx, x["at"], doof(0.85))
    elif ty == "headline":
        put(sfx, x["words"][0]["at"] - 0.05, swish(0.22))
        for w in x["words"]:
            put(sfx, w["at"], click(0.16))
            if w["text"] == x["hl"]: put(sfx, w["at"], snap(0.25)); put(sfx, w["at"], click(0.3))
    elif ty in ("label", "pill"):
        put(sfx, x["at"], click(0.3))
    elif ty == "stat":
        put(sfx, x["at"] - 0.5, riser(0.3, 0.5)); put(sfx, x["at"], doof(0.8))
        for k in range(6): put(sfx, x["at"] + k * 0.08, click(0.12))
    elif ty == "checklist":
        for it in x["items"]: put(sfx, it["at"], snap(0.35)); put(sfx, it["at"], click(0.3))
        put(sfx, x["strikeAt"], pulse(0.9)); put(sfx, x["strikeAt"] + 0.12, pulse(0.7)); put(sfx, x["strikeAt"] + 0.24, pulse(0.6))
    elif ty == "strike":
        for w in x["words"]: put(sfx, w["at"], click(0.18))
        put(sfx, x["strikeAt"], whoosh(0.3, 0.2)); put(sfx, x["strikeAt"] + 0.1, doof(0.8))
    elif ty == "counter":
        put(sfx, x["pre"]["at"], swish(0.25))
        for it in x["items"]: put(sfx, it["at"] - 0.3, riser(0.25, 0.3)); put(sfx, it["at"], doof(0.95))

for b in spec["broll"]:
    tr = b["tr"]
    if tr in ("whip", "zoom"): put(sfx, b["start"] - 0.15, whoosh(0.32, 0.3))
    elif tr == "wipe": put(sfx, b["start"] - 0.1, whoosh(0.26, 0.25))
    else: put(sfx, b["start"], whoosh(0.18, 0.18))

fn = spec["funnel"]
put(sfx, fn["start"] - 0.2, whoosh(0.4, 0.4))
for s_ in fn["steps"][1:]: put(sfx, s_["at"], click(0.35))
for tp in fn["taps"]: put(sfx, tp["at"], click(0.45)); put(sfx, tp["at"] + 0.07, click(0.35))
ec = spec["endcard"]["start"]
put(sfx, ec - 0.6, riser(0.35, 0.6)); put(sfx, ec, doof(1.0)); 

# drops: tiny silence gap in the bed before each drop
for d in spec.get("drops", []):
    i0, i1 = int((d - 0.12) * SR), int(d * SR); bed[i0:i1] *= np.linspace(1, 0, i1 - i0) ** 0.3 * 0
    put(sfx, d - 0.5, riser(0.3, 0.45))

# ---------- duck the bed under the voice ----------
w = wave.open(sys.argv[2]); ch = w.getnchannels()
v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
if ch == 2: v = v.reshape(-1, 2).mean(1)
v = np.pad(v, (0, max(0, N - len(v))))[:N]
win = int(0.05 * SR)
rms = np.sqrt(np.convolve(v ** 2, np.ones(win) / win, mode="same"))
act = np.clip((20 * np.log10(rms + 1e-9) + 45) / 15, 0, 1)
sm = np.convolve(act, np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
duck = 1 - 0.5 * sm
mix_bed = bed * duck * 0.17 + sfx * 0.13
mix_bed = mix_bed[: int(DUR * SR)]
# fade tail
tail = int(0.6 * SR); mix_bed[-tail:] *= np.linspace(1, 0, tail)
out = (np.clip(mix_bed, -1, 1) * 32767).astype(np.int16)
o = wave.open(sys.argv[3], "w"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(out.tobytes()); o.close()
print("ok", round(np.sqrt(np.mean(mix_bed ** 2)), 4))
