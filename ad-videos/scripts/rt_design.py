# Retargeting batch R01-R06 (warm audiences: video viewers, page/IG engagers, site ViewContent).
# pieces: (source, start_sec, [(phrase_end_sec, roman caption), ...]); phrases are contiguous.
H = "/home/user"
SRC = {
 "kfc":        {"path": f"{H}/dl/broll/kfc.mp4", "asr": f"{H}/work/rev/asr/kfc.json", "mode": "fill", "w": 1280, "h": 720, "cx": 0.25, "fh": 1700},
 "gcie":       {"path": f"{H}/dl/broll/gcie_reviews.mp4", "asr": f"{H}/work/rev/asr/gcie_reviews.json", "mode": "cover", "sharp": 0.8},
 "reviews0":   {"path": f"{H}/dl/broll/reviews0.mp4", "asr": f"{H}/work/rev/asr/reviews0.json", "mode": "cover", "sharp": 0.5},
 "reviews1":   {"path": f"{H}/dl/broll/reviews1.mp4", "asr": f"{H}/work/rev/asr/reviews1.json", "mode": "cover", "sharp": 0.5},
 "realvoices": {"path": f"{H}/dl/broll/realvoices.mp4", "asr": f"{H}/work/rev/asr/realvoices.json", "mode": "cover", "sharp": 0.8},
 "enroll":     {"path": f"{H}/dl/broll/enroll.mp4", "asr": f"{H}/work/rev/asr/enroll.json", "mode": "cover", "sharp": 0.8},
 "ad01":       {"path": f"{H}/ads/public/aroll/ad01.mp4", "asr": f"{H}/work/ad01_words.json", "mode": "cover", "sharp": 0},
 "H05":        {"path": f"{H}/work/hooks/H05.mp4", "asr": f"{H}/work/hooks/H05.words.json", "mode": "cover", "sharp": 0},
 **{k: {"path": f"{H}/ads/public/aroll/DSQ-{k}.mp4", "asr": f"{H}/work/ads2/asr/{k}.json", "mode": "cover", "sharp": 0} for k in ["AD02", "AD04", "AD06", "AD07"]},
}

KFC1 = ("kfc", 158.70, [(160.58, "You are in very very safe hands."), (164.32, "Dr. Shahid is an amazing personality,"),
                        (168.95, "and I'm going to start... I will not be able to justify what he does.")])
KFC1s = ("kfc", 158.70, [(160.58, "You are in very very safe hands."), (164.34, "Dr. Shahid is an amazing personality.")])
KFC2 = ("kfc", 172.84, [(176.65, "And I am very very impressed, the way he actually connects dots.")])
DR_INTRO = ("AD02", 24.85, [(26.30, "Main hoon Dr. Shahid Qureshi,"), (29.62, "aur pichle bees pachees saal se main is cheez ke andar kaam kar raha hoon.")])
DR_PROOF = ("AD02", 36.45, [(40.85, "Alhamdulillah main das hazar se zyada naujawanon ko is ke liye tayyar kar chuka hoon."),
                            (42.91, "Hamare is program ko Alhamdulillah"), (47.25, "United States mein mutaddid martaba best program award mil chuka hai.")])
CTA = ("AD04", 46.46, [(48.71, "Agar aap apne business ko shuru karna chahte hain"), (50.33, "ya is ko grow karna chahte hain"),
                       (52.12, "aur is ko barhana chahte hain, to"), (54.73, "GCE Batch 10 mein shamil ho jaiye"), (57.22, "aur neeche yeh button ko click kijiye.")])
GCIE_A = ("gcie", 0.70, [(2.70, "Business without money?"), (4.70, "Yes, it's possible! Aap bhi kar sakte hain,"),
                         (7.93, "kyunke Dr. Shahid Qureshi sahab sikha rahe hain entrepreneurship ka course,")])
GCIE_B = ("gcie", 7.93, [(11.11, "aur is ke andar aap seekhenge ke apne paas jo aap ke resources hain,"), (12.37, "un ko utilize karte hue,")])
GCIE_C = ("gcie", 14.15, [(14.87, "make money out of nothing!"), (17.49, "Aap bohat kuch naya bana sakte hain.")])
SALMAN_A = ("reviews0", 3.76, [(6.40, "Sir main actually naya venture karna chah raha tha,"), (9.10, "aap se learn kar ke, actually inspired by you,"),
                               (12.22, "aap ki woh effectuation jo thi, us ne meri life change ki thi,"), (13.40, "paanch chhe saal pehle.")])
SALMAN_B = ("reviews0", 34.44, [(36.95, "Is cheez par maine apna jo mera already business tha,"), (39.13, "us mein improvement ki, to meri life kaafi change hui,"),
                                (41.10, "isi ke paradigm mein maine kiya.")])
JOB = ("AD06", 64.81, [(67.13, "Aap ko apni naukri fauran chhodne ki zaroorat nahi."), (68.79, "Inhi mojooda halaat mein"),
                       (71.55, "aur thode se time aur resources ke saath"), (75.10, "aap different perspective se naye imkaanaat talaash kar sakte hain.")])
HUNDRED = ("realvoices", 108.12, [(110.06, "Aap recommend karenge?"), (111.55, "InshaAllah, bilkul! Hundred percent.")])
EFFECTIVE = ("realvoices", 72.66, [(75.56, "Yeh hundred percent effective session hai.")])
RASHID = ("enroll", 16.98, [(18.80, "Ek bohat hi thought-provoking course hai,"), (21.58, "kyunke yeh aap ko sochne par majboor karta hai."),
                            (25.64, "Jo lage bandhe entrepreneurship ke theories aur principles hain,"), (29.60, "un se hat kar, out of the box sochne par aap ko majboor karta hai.")])
FAROOQ = ("reviews1", 3.80, [(5.29, "Ji sir, Alhamdulillah,"), (8.70, "main yeh samajhta hoon ke life mein bohat change aaya hai.")])
UMAIR = ("enroll", 69.62, [(73.62, "Pehle mera jo concept tha woh bohat limited tha,"), (77.52, "ke shayad entrepreneurship sirf business ya paisa kamane ka naam hai."),
                           (79.98, "Lekin entrepreneurship se pata chala ke"), (85.00, "yeh, hamara jo Islamic view hai, us ke mutabiq hai.")])
HOOK_DEGREE = ("H05", 0.0, [(3.14, "Business degree ka na hona aap ki kamzori nahi,"), (8.50, "balkay asal kamzori yeh hai ke aap apni salahiyaton aur capabilities ko na dekh paayen.")])
DR_GCE = ("ad01", 26.62, [(28.22, "Main hoon Dr. Shahid Qureshi,"), (33.80, "aur hum is baat ke upar kaam karte hain ke kaise Pakistan ke naujawanon ko is baat ke upar tayyar kiya jaye."),
                          (35.84, "Global Certificate in Entrepreneurship.")])
SWIM = ("AD07", 2.86, [(6.37, "Kya aap sirf swimming ki kitaabein parh kar swimming seekh sakte hain?"),
                       (11.00, "Agar nahi, to business ki kitaabein parh kar business karna kaise seekh sakte hain?")])

RT = {
 "R01": {"title": "RT-KFC-Review-Safe-Hands", "pieces": [KFC1, KFC2, DR_INTRO, DR_PROOF, CTA]},
 "R02": {"title": "RT-Business-Without-Money-Reviews", "pieces": [GCIE_A, GCIE_B, GCIE_C, SALMAN_A, SALMAN_B, JOB, CTA]},
 "R03": {"title": "RT-Real-Voices-Review-Montage", "pieces": [HUNDRED, RASHID, FAROOQ, UMAIR, EFFECTIVE, CTA]},
 "R04": {"title": "RT-Hook-Degree-Plus-Reviews", "pieces": [HOOK_DEGREE, DR_GCE, GCIE_A, FAROOQ, CTA]},
 "R05": {"title": "RT-Authority-Swimming-Awards-KFC", "pieces": [SWIM, DR_INTRO, DR_PROOF, KFC1s, CTA]},
 "R06": {"title": "RT-Last-Call-Naukri-Mat-Chhoro", "pieces": [JOB, SALMAN_B, HUNDRED, CTA]},
}
