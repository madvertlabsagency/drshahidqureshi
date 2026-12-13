# Kinetic designs for the retargeting batch (indices = flat word index of the built cut, see rt_build output).
# Captions come from rt_design phrases. Name labels sit just above the captions (y=1250);
# kinetic text over a reviewer's face sits low (y~880) so the face stays clear.
from rt_design import RT
F, T_ = False, True
LY = {"y": 1250}
LO = 880  # y for kinetic text over testimonials
STEPS = ["BUSINESS SHURU YA GROW?", "GCE BATCH 10 MEIN SHAMIL HON", "NEECHE BUTTON CLICK KIJIYE"]

def ad(rid, **kw):
    return {"title": RT[rid]["title"], "steps": STEPS, **kw}

RTADS = {
 # R01: third-party authority first (COO KFC Pakistan), then Dr Shahid's own credentials, then CTA.
 "R01": ad("R01", body=42, funnel=91, zooms=[1.0, 1.06, 1.06, 1.24, 1.14],
  broll=[("kfc_title", 0.0, 2.0, "zoom"), ("kfc_stage", 26, 30, "whip"), ("ev_walk", 48, 56, "wipe"), ("ev_clap", 64, 71, "whip"),
         ("award1", 80, 85, "zoom"), ("ban_babson", 85, 91, "punch")],
  tint=[(80, 91)],
  text=[
   ("L", "HUMAYUN SAJID · COO, KFC PAKISTAN", 2.0, 30, LY),
   ("S", "SAFE HANDS", 6, 8, {"sub": "YOU ARE IN VERY VERY", "size": 250, "y": LO, "flash": True}),
   ("H", [("AMAZING", 12), ("PERSONALITY", 13)], "AMAZING", 14, {"size": 150, "eyebrow": "DR. SHAHID IS AN", "y": LO}),
   ("H", [("JUSTIFY", 26), ("WHAT HE DOES", 27)], "WHAT HE DOES", 30, {"size": 130, "eyebrow": "I WILL NOT BE ABLE TO", "y": LO, "per": True}),
   ("H", [("CONNECTS", 40), ("THE DOTS", 41)], "THE DOTS", 42, {"size": 160, "eyebrow": "VERY VERY IMPRESSED", "y": LO}),
   ("H", [("DR. SHAHID", 44), ("QURESHI", 46)], "QURESHI", 47, {"size": 156, "eyebrow": "MAIN HOON"}),
   ("P", "PhD ENTREPRENEURSHIP · GERMANY", 46, 50, {}),
   ("T", 20, "+", "SAAL", "ENTREPRENEURSHIP EDUCATION", 49, 61),
   ("T", 10000, "+", "", "NAUJAWAN TAYYAR KIYE", 63, 75),
   ("H", [("UNITED STATES", 80), ("BEST PROGRAM", 85), ("AWARD", 87)], "AWARD", 91, {"size": 130, "eyebrow": "MUTADDID MARTABA", "per": True})],
  beats=[61, 75], drops=[80],
  promise=[["YOU'RE", F], ["IN", F], ["SAFE", T_], ["HANDS.", F]]),

 # R02: objection killer "paisa nahi hai" -> peer proof -> "naukri chhorna zaroori nahi" -> CTA.
 "R02": ad("R02", body=56, funnel=149, zooms=[1.0, 1.0, 1.0, 1.0, 1.0, 1.16, 1.14],
  broll=[("nano_board", 32, 39, "wipe"), ("n1_final", 106, 111, "punch"), ("img_point", 127, 135, "wipe"), ("nano_pres", 139, 148, "whip")],
  text=[
   ("L", "GCE PARTICIPANT", 0.15, 14, LY),
   ("S", "WITHOUT MONEY?", 0, 3, {"sub": "BUSINESS", "size": 190, "y": LO}),
   ("S", "YES, POSSIBLE!", 4, 12, {"size": 190, "y": LO, "flash": True}),
   ("H", [("DR. SHAHID", 14), ("QURESHI", 16)], "QURESHI", 21, {"size": 140, "eyebrow": "SIKHA RAHE HAIN", "y": LO}),
   ("H", [("APNE", 32), ("RESOURCES", 37)], "RESOURCES", 44, {"size": 150, "eyebrow": "JO PAAS HAI", "y": LO}),
   ("S", "OUT OF NOTHING", 44, 49, {"sub": "MAKE MONEY", "size": 180, "y": LO, "flash": True}),
   ("L", "SALMAN · LIVE CLASS REVIEW", 56, 118, LY),
   ("H", [("NAYA", 60), ("VENTURE", 61)], "VENTURE", 66, {"size": 160, "eyebrow": "SIR MAIN", "y": LO}),
   ("S", "EFFECTUATION", 76, 86, {"sub": "NE MERI LIFE CHANGE KI", "size": 170, "y": LO, "flash": True}),
   ("H", [("ALREADY", 98), ("BUSINESS", 99)], "BUSINESS", 101, {"size": 150, "eyebrow": "MERA", "y": LO}),
   ("S", "LIFE CHANGE HUI", 106, 111, {"sub": "IMPROVEMENT KI", "size": 170, "y": LO}),
   ("X", [("NAUKRI", 121), ("CHHODNI?", 123)], 125, "ZAROORAT NAHI.", 127),
   ("C", "INHI HALAAT MEIN", [("THODA TIME", 132, None), ("THODE RESOURCES", 136, None), ("NAYE IMKAANAAT", 143, None)], 127, 149)],
  beats=[90, 118, 127], drops=[118],
  promise=[["BUSINESS", F], ["WITHOUT", F], ["MONEY?", F], ["YES.", T_]]),

 # R03: pure social proof, four real participants back to back.
 "R03": ad("R03", body=8, funnel=112, zooms=[1.0, 1.0, 1.0, 1.0, 1.0, 1.14],
  broll=[("n3_pres", 25, 31, "wipe"), ("nano_lany", 93, 99, "whip")],
  text=[
   ("L", "LIVE SESSION REVIEW", 0.1, 8, LY),
   ("H", [("RECOMMEND", 1), ("KARENGE?", 2)], "RECOMMEND", 4, {"size": 150, "y": LO}),
   ("S", "100%", 6, 8, {"sub": "INSHAALLAH BILKUL", "size": 330, "y": LO, "flash": True}),
   ("L", "RASHID MAHMOOD · GCE PARTICIPANT", 8, 50, LY),
   ("H", [("THOUGHT", 12), ("PROVOKING", 13)], "PROVOKING", 16, {"size": 150, "eyebrow": "BOHAT HI", "y": LO}),
   ("S", "SOCHNE PAR MAJBOOR", 20, 25, {"size": 150, "y": LO}),
   ("S", "OUT OF THE BOX", 39, 50, {"size": 180, "y": LO, "flash": True}),
   ("L", "MUHAMMAD FAROOQ · GERMANY", 50, 64, LY),
   ("S", "BOHAT CHANGE", 58, 64, {"sub": "LIFE MEIN", "size": 190, "y": LO}),
   ("L", "MUHAMMAD UMAIR · GCE PARTICIPANT", 64, 106, LY),
   ("H", [("SIRF", 76), ("PAISA KAMANA?", 82)], "PAISA KAMANA?", 87, {"size": 140, "eyebrow": "PEHLE SOCHA", "y": LO}),
   ("H", [("ISLAMIC VIEW", 99), ("KE MUTABIQ", 103)], "ISLAMIC VIEW", 106, {"size": 140, "eyebrow": "ENTREPRENEURSHIP", "y": LO, "per": True}),
   ("S", "100% EFFECTIVE", 107, 112, {"sub": "SESSION", "size": 180, "y": LO, "flash": True})],
  beats=[50, 64, 87], drops=[39, 106],
  promise=[["REAL", F], ["LOG.", F], ["REAL", F], ["CHANGE.", T_]]),

 # R04: one strong hook + 7s intro + two quick reviews + CTA (short, for 15-40s placements).
 "R04": ad("R04", body=25, funnel=95, zooms=[1.12, 1.24, 1.0, 1.0, 1.14], origin="585px 930px",
  broll=[("ev_drclose", 30, 41, "wipe"), ("gift_crowd", 41, 52, "whip"), ("n1_red", 52, 57, "punch")],
  text=[
   ("X", [("DEGREE", 2), ("NA HONA", 5)], 8, "KAMZORI NAHI.", 10),
   ("H", [("ASAL", 11), ("KAMZORI", 12)], "KAMZORI", 15, {"size": 180}),
   ("C", "APNI", [("SALAHIYATEIN", 18, None), ("CAPABILITIES", 20, None)], 15, 25, {"eyebrow2": "NA DEKH PAANA"}),
   ("H", [("DR. SHAHID", 27), ("QURESHI", 29)], "QURESHI", 30, {"size": 156, "eyebrow": "MAIN HOON"}),
   ("P", "PhD ENTREPRENEURSHIP · GERMANY", 29, 34, {}),
   ("H", [("PAKISTAN KE", 41), ("NAUJAWAN", 43)], "NAUJAWAN", 52, {"size": 150, "eyebrow": "TAYYAR KARNA"}),
   ("S", "GCE", 53, 57, {"sub": "GLOBAL CERTIFICATE IN ENTREPRENEURSHIP", "size": 300, "flash": True}),
   ("L", "GCE PARTICIPANT", 57, 81, LY),
   ("S", "WITHOUT MONEY?", 57, 60, {"sub": "BUSINESS", "size": 190, "y": LO}),
   ("S", "YES, POSSIBLE!", 61, 69, {"size": 190, "y": LO, "flash": True}),
   ("L", "MUHAMMAD FAROOQ · GERMANY", 81, 95, LY),
   ("S", "BOHAT CHANGE", 89, 95, {"sub": "LIFE MEIN", "size": 190, "y": LO})],
  beats=[57, 81], drops=[53],
  promise=[["APNI", F], ["SALAHIYAT", T_], ["PEHCHANIYE.", F]]),
 # R05: authority stack: curiosity hook, credentials over press/awards, KFC COO endorsement, CTA.
 "R05": ad("R05", body=25, funnel=88, zooms=[1.06, 1.06, 1.24, 1.0, 1.14],
  broll=[("med_tariq", 30, 37, "wipe"), ("tariq_both", 37, 44, "whip"), ("med_hum", 44, 50, "punch"), ("gift_hall", 50, 58, "whip"),
         ("award2", 63, 68, "zoom"), ("ban_intl", 68, 74, "punch"), ("kfc_title", 74, 78, "zoom")],
  tint=[(63, 74)],
  text=[
   ("H", [("SWIMMING", 3), ("KITAABON SE?", 5)], "SWIMMING", 11, {"size": 140, "eyebrow": "KYA AAP SEEKH SAKTE HAIN", "per": True}),
   ("X", [("BUSINESS", 14), ("KITAABON SE?", 16)], 21, "NAHI.", 25),
   ("H", [("DR. SHAHID", 27), ("QURESHI", 29)], "QURESHI", 30, {"size": 156, "eyebrow": "MAIN HOON"}),
   ("P", "PhD ENTREPRENEURSHIP · GERMANY", 29, 34, {}),
   ("T", 20, "+", "SAAL", "ENTREPRENEURSHIP EDUCATION", 32, 44),
   ("T", 10000, "+", "", "NAUJAWAN TAYYAR KIYE", 46, 58),
   ("H", [("UNITED STATES", 63), ("BEST PROGRAM", 68), ("AWARD", 70)], "AWARD", 74, {"size": 130, "eyebrow": "MUTADDID MARTABA", "per": True}),
   ("L", "HUMAYUN SAJID · COO, KFC PAKISTAN", 78, 88, LY),
   ("S", "SAFE HANDS", 80, 82, {"sub": "YOU ARE IN VERY VERY", "size": 250, "y": LO, "flash": True}),
   ("H", [("AMAZING", 86), ("PERSONALITY", 87)], "AMAZING", 88, {"size": 150, "eyebrow": "DR. SHAHID IS AN", "y": LO})],
  beats=[44, 58, 74], drops=[63],
  promise=[["BUSINESS", F], ["PARHNA", F], ["NAHI,", F], ["KARNA", T_], ["SEEKHEIN.", F]]),

 # R06: last call for warm viewers who hesitated: remove the job-risk objection, one peer proof, one 100%, CTA.
 "R06": ad("R06", body=9, funnel=67, zooms=[1.14, 1.0, 1.0, 1.14],
  broll=[("ev_hands", 13, 21, "wipe"), ("nano_drscreen", 21, 31, "whip")],
  text=[
   ("X", [("NAUKRI", 3), ("CHHODNI?", 5)], 7, "ZAROORAT NAHI.", 9),
   ("C", "INHI HALAAT MEIN", [("THODA TIME", 14, None), ("THODE RESOURCES", 18, None), ("NAYE IMKAANAAT", 25, None)], 9, 31),
   ("L", "SALMAN · LIVE CLASS REVIEW", 31, 59, LY),
   ("H", [("ALREADY", 39), ("BUSINESS", 40)], "BUSINESS", 42, {"size": 150, "eyebrow": "MERA", "y": LO}),
   ("S", "LIFE CHANGE HUI", 47, 52, {"sub": "IMPROVEMENT KI", "size": 170, "y": LO}),
   ("P", "BATCH 10 · 9 JANUARY 2027 · LIVE ONLINE", 52, 59, {"y": 1140}),
   ("L", "LIVE SESSION REVIEW", 59, 67, LY),
   ("S", "100%", 65, 67, {"sub": "INSHAALLAH BILKUL", "size": 330, "y": LO, "flash": True})],
  beats=[31, 59], drops=[59],
  promise=[["BATCH 10", T_], ["9 JANUARY", F], ["2027.", F]]),
}
