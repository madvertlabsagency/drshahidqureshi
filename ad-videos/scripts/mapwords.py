# Build cut-relative ASR (segments/words) from the full-source ASR via the EDL map.
import json,sys
k=sys.argv[1]; v=json.load(open('segs.json'))[k][0]
src=json.load(open(f'../asr/yt{v}.json'))
M=json.load(open(f'/home/user/ads/public/aroll/DSQ-{k}.mp4.json'))['map']
def m(t):
    for o,a,b in M:
        if a-0.03<=t<=b+0.03: return o+min(max(t,a),b)-a
    return None
out=[]
for s in src:
    ws=[]
    for w in s['words']:
        ov=[(max(w['s'],a0),min(w['e'],b0),o) for o,a0,b0 in M if min(w['e'],b0)-max(w['s'],a0)>0.06]
        if not ov: continue
        x0,x1,o=max(ov,key=lambda z:z[1]-z[0]); a0=[q for q in M if q[0]==o][0][1]
        a=o+x0-a0; b=o+x1-a0
        ws.append({"w":w['w'],"s":round(a,3),"e":round(max(b,a+0.05),3)})
    if ws: out.append({"start":ws[0]['s'],"end":ws[-1]['e'],"text":' '.join(x['w'].strip() for x in ws),"words":ws})
json.dump(out,open(f'asr/{k}.json','w'),ensure_ascii=False)
