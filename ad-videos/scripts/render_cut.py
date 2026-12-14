# render_cut.py cut.json video.mov out.mp4  (frame-rounded at 30fps; short audio fades at joins)
import sys, json, subprocess
c=json.load(open(sys.argv[1])); src=sys.argv[2]; out=sys.argv[3]
P=[[round(a*30)/30, round(b*30)/30] for a,b in c['pieces']]
f=[]; 
for i,(a,b) in enumerate(P):
    d=b-a
    f.append(f"[0:v]trim={a}:{b},setpts=PTS-STARTPTS[v{i}]")
    f.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={d-0.015:.3f}:d=0.015[a{i}]")
f.append(''.join(f"[v{i}][a{i}]" for i in range(len(P)))+f"concat=n={len(P)}:v=1:a=1[v][a]")
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',src,'-filter_complex',';'.join(f),'-map','[v]','-map','[a]','-r','30','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-ar','48000',out],check=True)
# emit edit map: list of [out_start, src_start, src_end]
t=0; m=[]
for a,b in P: m.append([round(t,4),a,b]); t+=b-a
json.dump({"pieces":P,"map":m,"dur":round(t,4)},open(out+'.json','w'))
print(out, round(t,2))
