# usage: cutlist.py src.wav "a-b,c-d,..." out.json  -> splits segments at internal silences, writes pieces
import sys, json, subprocess, re
wav, segs, out = sys.argv[1], sys.argv[2], sys.argv[3]
r = subprocess.run(['ffmpeg','-nostdin','-i',wav,'-af','silencedetect=n=-35dB:d=0.32','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',r)]; en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
sil=list(zip(st,en))
pieces=[]
for seg in segs.split(','):
    a,b=map(float,seg.split('-'))
    cur=a
    for s,e in sil:
        if s>a+0.05 and e<b-0.05:
            pieces.append([cur, s+0.10]); cur=e-0.08
    pieces.append([cur,b])
json.dump({"src":wav,"pieces":[[round(x,3),round(y,3)] for x,y in pieces]},open(out,'w'))
print(len(pieces), round(sum(y-x for x,y in pieces),2))
