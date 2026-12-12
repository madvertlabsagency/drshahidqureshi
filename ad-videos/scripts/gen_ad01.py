# Builds src/specs/ad01.json: timeline for AD 01 from word timings of the clean cut.
import json, sys
W = json.load(open('/home/user/work/ad01_words.json'))
M = json.load(open('/home/user/ads/public/aroll/ad01.mp4.json'))
t = lambda i: round(W[i]['s'], 3)
VO_END = 49.62
END = 53.6
spec = {"fps": 30, "duration": END, "voEnd": VO_END}

# A-roll pieces -> zoom levels (alternate to hide jump cuts)
zooms = [1.1, 1.32, 1.18, 1.4]
spec["aroll"] = [{"start": m[0], "zoom": zooms[i % 4]} for i, m in enumerate(M["map"])]

# B-roll windows (voice continues underneath)
B = lambda f, a, b, tr="punch": {"src": f, "start": a, "end": b, "tr": tr}
spec["broll"] = [
    B("aud2", 2.24, 5.40, "wipe"),
    B("class1", 12.40, 15.70, "whip"),
    B("podcast", 28.55, 30.40, "punch"),
    B("sirclass", 30.40, 31.95, "wipe"),
    B("clap", 31.95, 33.80, "punch"),
    B("stage", 33.80, 36.40, "zoom"),
    B("group", t(131) - 0.05, t(134) - 0.05, "punch"),
    B("student", t(134) - 0.05, t(136) - 0.05, "whip"),
    B("qa", t(136) - 0.05, t(139) - 0.05, "punch"),
    B("discuss", t(139) - 0.05, 44.85, "whip"),
]
spec["tint"] = [{"start": 33.80, "end": 36.40, "amount": 0.72}]  # emerald tint on program reveal

H = lambda words, hl, end, y=300, size=144, eyebrow=None, per=False: {"type": "headline", "perWord": per, "words": [{"text": w, "at": a} for w, a in words], "hl": hl, "end": end, "y": y, "size": size, "eyebrow": eyebrow}
S = lambda text, at, end, sub=None, size=264, y=330, flash=False: {"type": "slam", "text": text, "at": at, "end": end, "sub": sub, "size": size, "y": y, "flash": flash}
L = lambda text, at, end, y=280: {"type": "label", "text": text, "at": at, "end": end, "y": y}

text = [
    S("HAR SAAL", 0.03, 2.22, size=252),
    S("HAZARON", t(7), t(10) - 0.04, sub="BUSINESS SCHOOLS SE", size=276),
    H([("BUSINESS", t(10)), ("GRADUATES", t(11))], "GRADUATES", 5.38, size=156),
    H([("APNA", t(22)), ("BUSINESS", t(23)), ("START?", t(24))], "START?", 9.0, size=150, eyebrow="KYA YEH BACHE"),
    S("AAKHIR?", 9.08, t(30) - 0.02, size=276),
    S("GRADUATES", t(30), t(35) - 0.02, sub="HUM BANA RAHE HAIN", size=264),
    S("ENTREPRENEURS?", t(35), 12.42, sub="YA", size=240, flash=True),
    L("BUSINESS SCHOOLS KA FOCUS", t(38), 15.62),
    H([("CHALTE", t(52)), ("HUE", t(53)), ("BUSINESS", t(54))], "BUSINESS", 19.06, size=160),
    {"type": "checklist", "eyebrow": "CHALTE HUE BUSINESS MEIN", "eyebrow2": "LEKIN AGAR YEH NA HON?", "swapAt": t(74),
     "items": [{"text": "RESOURCES", "at": t(63)}, {"text": "JAGAH", "at": t(66)}, {"text": "TEAM", "at": t(71)}],
     "start": t(59) - 0.05, "strikeAt": t(78), "end": t(81) - 0.05},
    H([("BUSINESS", t(82)), ("KAISE?", t(83))], "KAISE?", 26.6, size=170, eyebrow="PHIR"),
    H([("DR. SHAHID", t(88)), ("QURESHI", t(90))], "QURESHI", 28.5, size=156, eyebrow="MAIN HOON"),
    {"type": "pill", "text": "PhD ENTREPRENEURSHIP · TU BERLIN", "at": t(90) + 0.25, "end": 28.5, "y": 660},
    {"type": "stat", "num": 20, "suffix": "+", "big": "SAAL", "cap": "ENTREPRENEURSHIP EDUCATION", "at": 28.6, "end": 30.36, "y": 300},
    H([("PAKISTAN", t(102)), ("KE", t(103)), ("NAUJAWAN", t(104))], "NAUJAWAN", 31.92, size=156),
    {"type": "stat", "num": 10000, "suffix": "+", "big": "", "cap": "ENTREPRENEURS & MANAGERS TRAINED", "at": 31.98, "end": 33.76, "y": 300},
    H([("GLOBAL", t(113)), ("CERTIFICATE IN", t(114)), ("ENTREPRENEURSHIP", t(116))], "ENTREPRENEURSHIP", 36.36, y=470, size=170, eyebrow="GCE · BATCH 10", per=True),
    {"type": "strike", "words": [{"text": "SIRF", "at": t(121)}, {"text": "KAAM", "at": t(127)}, {"text": "KARNA", "at": t(128)}], "strikeAt": t(129), "stamp": "NAHI.", "end": t(130) - 0.04, "y": 320, "size": 130},
    S("BALKAY", t(130), t(131) - 0.06, size=288, flash=True),
    {"type": "counter", "items": [{"text": "START.", "at": t(134)}, {"text": "DEVELOP.", "at": t(136)}, {"text": "GROW.", "at": t(139)}], "pre": {"text": "EK KAROBAR", "at": t(131)}, "end": 44.84},
]
spec["text"] = text

# Funnel walkthrough (phone with the real site)
spec["funnel"] = {"start": 44.85, "end": VO_END + 0.02, "video": "siteflow", "eyebrow": "— GCE BATCH 10 —",
    "steps": [{"text": "TAFSEEL SE JANIYE", "at": 44.85}, {"text": "NEECHE DIYE GAYE LINK PAR", "at": t(153)}, {"text": "CLICK KIJIYE", "at": t(158)}],
    "taps": [{"at": t(158) + 0.1, "x": 0.785, "y": 0.925}]}

spec["endcard"] = {"start": VO_END, "promise": [["BUSINESS", False], ["MANAGE", False], ["NAHI,", False], ["CREATE", True], ["KARNA", False], ["SEEKHEIN.", False]],
    "cta": "APPLY NOW", "url": "drshahidqureshi.vercel.app", "details": "Starts 9 January 2027 · Live Online"}

# Captions: chunks of <=4 words, break at punctuation / gaps
MERGE = {26: "sakenge?", 119: "aapko"}  # ASR split these into two tokens
CW = []
for i, w in enumerate(W):
    if i - 1 in MERGE: CW[-1]['e'] = w['e']; continue
    CW.append(dict(w, r=MERGE.get(i, w['r'])))
caps, cur = [], []
W2 = CW
for i, w in enumerate(W2):
    cur.append({"text": w['r'].upper(), "s": w['s'], "e": w['e']})
    nxt = W2[i + 1]['s'] if i + 1 < len(W2) else 99
    if len(cur) == 4 or w['r'][-1] in '.,?' or nxt - w['e'] > 0.35:
        caps.append(cur); cur = []
if cur: caps.append(cur)
spec["captions"] = caps
spec["captionsOff"] = [[44.85, END]]
spec["sections"] = [
    {"start": 0.0, "end": 12.40, "pat": "hook"},
    {"start": 12.40, "end": 19.08, "pat": "groove"},
    {"start": 19.08, "end": 26.62, "pat": "drop", "claps": True},
    {"start": 26.62, "end": 33.80, "pat": "drop2"},
    {"start": 33.80, "end": t(130), "pat": "groove"},
    {"start": t(130), "end": 44.85, "pat": "drop2", "claps": True},
    {"start": 44.85, "end": VO_END, "pat": "groove"},
    {"start": VO_END, "end": END, "pat": "out"},
]
spec["drops"] = [t(130), VO_END]
json.dump(spec, open('/home/user/ads/src/specs/ad01.json', 'w'), indent=1)
print('ok', len(caps))
