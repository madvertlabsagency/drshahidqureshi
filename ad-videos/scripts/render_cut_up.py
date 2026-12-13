# render_cut_up.py cut.json video out.mp4 : per-piece accurate seek (low memory), upscale to 1080x1920, concat
import sys, json, subprocess, os, tempfile
c=json.load(open(sys.argv[1])); src=sys.argv[2]; out=sys.argv[3]
P=[[round(a*30)/30, round(b*30)/30] for a,b in c['pieces']]
td=tempfile.mkdtemp(); lst=[]
for i,(a,b) in enumerate(P):
    d=b-a; f=f"{td}/p{i:03d}.mov"
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-ss',f"{max(0,a-2):.4f}",'-i',src,'-ss',f"{a-max(0,a-2):.4f}",'-t',f"{d:.4f}",
      '-vf','scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,fps=30','-af',f"afade=t=in:d=0.012,afade=t=out:st={d-0.015:.3f}:d=0.015",
      '-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-c:a','pcm_s16le','-ar','48000',f],check=True)
    lst.append(f"file '{f}'")
open(f"{td}/l.txt","w").write("\n".join(lst))
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','concat','-safe','0','-i',f"{td}/l.txt",'-c:v','libx264','-preset','fast','-crf','17','-r','30','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k',out],check=True)
# real durations of pieces for the map
t=0; m=[]
for i,(a,b) in enumerate(P):
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f"{td}/p{i:03d}.mov"],capture_output=True,text=True).stdout)
    m.append([round(t,4),a,b]); t+=d
json.dump({"pieces":P,"map":m,"dur":round(t,4)},open(out+'.json','w'))
print(out, round(t,2))
