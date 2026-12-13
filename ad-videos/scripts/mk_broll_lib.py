# Build vertical 1080x1920 B-roll clips. modes: crop (cover crop at cx), fill (blur bg + fit width), img (cover + ken burns), imgfill (blur bg + fit + ken burns)
import subprocess, sys
B="/home/user/dl/broll"; I="/home/user/drshahidqureshi/public/img"; O="/home/user/ads/public/broll"
C=[
 # name, mode, src, start, dur, cx
 ("kfc_stage","crop","kfc",18,4,0.55), ("kfc_talk","crop","kfc",140,4,0.55),
 ("gift_crowd","crop","legacy",15,4,0.5), ("gift_hall","crop","legacy",26,4,0.5), ("gift_dr","crop","legacy",40,4,0.42), ("gift_aud","crop","legacy",70,4,0.5),
 ("nano_dr","crop","nano2",7,4,0.45), ("nano_sofa","crop","nano2",23,4,0.5), ("nano_board","crop","nano2",39,4,0.45), ("nano_pres","crop","nano2",72,4,0.45),
 ("nano_mic","crop","nano2",88,4,0.5), ("nano_lany","crop","nano2",104,4,0.55), ("nano_drscreen","crop","nano2",120,4,0.6),
 ("pod_tech","fill","rec214300",2,4,0.5), ("pod_red","crop","rec214530",3,4,0.42), ("pod_yt","crop","rec214640",8,4,0.5),
 ("pod_mehtab","crop","rec214906",50,4,0.5), ("pod_mehtab2","crop","rec214906",90,4,0.5),
 ("tariq_dr","crop","rec215212",4,4,0.3), ("tariq_both","fill","rec215212",24,4,0.5), ("tariq_mufti","crop","rec215212",28,4,0.72),
 ("ev_mic","crop","nano0",1,3.5,0.5), ("ev_clap","crop","nano0",5,3.5,0.5), ("ev_lums","crop","nano0",9,3.5,0.5), ("ev_drclose","crop","nano0",13,3.5,0.5),
 ("ev_photo","crop","nano0",16.5,3.5,0.5), ("ev_walk","crop","nano0",20.5,3.5,0.5), ("ev_hands","crop","nano0",25,4,0.5),
 ("n1_yellow","crop","nano1",1.6,2.5,0.5), ("n1_red","crop","nano1",4.8,2.5,0.5), ("n1_final","crop","nano1",6.5,2.5,0.5), ("n1_teal","crop","nano1",9.5,2.5,0.5),
 ("n3_walk","crop","nano3",7.5,3.5,0.5), ("n3_seat","crop","nano3",31,3.5,0.5), ("n3_pres","crop","nano3",37,3.5,0.5),
 ("img_board","img","sir/classroom-standing.webp",0,4,0.5), ("img_point","img","sir/pointing.webp",0,4,0.5), ("img_mic","img","sir/speaking-mic.webp",0,4,0.5),
 ("img_grey","img","sir/mic-crop.webp",0,4,0.5), ("img_stand","img","sir/standing-crop.webp",0,4,0.5),
 ("med_future","imgfill","media/future-podcast.webp",0,4,0.5), ("med_gift","imgfill","media/gift-interview.webp",0,4,0.5), ("med_hum","imgfill","media/hum-news.webp",0,4,0.5),
 ("med_saras","imgfill","media/saras.webp",0,4,0.5), ("med_tariq","imgfill","media/tariq-masood.webp",0,4,0.5), ("med_tbt","imgfill","media/tbt.webp",0,4,0.5),
 ("med_zeeshan","imgfill","media/zeeshan-usmani.webp",0,4,0.5), ("ban_intl","imgfill","banners/01-model-goes-international.webp",0,4,0.5),
 ("ban_babson","imgfill","banners/02-babson-recognition.webp",0,4,0.5), ("award1","imgfill","usasbe-award-1.webp",0,4,0.5), ("award2","imgfill","usasbe-award-2.webp",0,4,0.5),
]
only=set(sys.argv[1:])
for n,m,s,st,d,cx in C:
    if only and n not in only: continue
    o=f"{O}/{n}.mp4"; N=int(d*30)
    if m=="crop":
        cmd=["ffmpeg","-nostdin","-v","error","-y","-ss",str(st),"-t",str(d),"-i",f"{B}/{s}.mp4","-an","-vf",
             f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:'max(0,min(iw-1080,iw*{cx}-540))':'(ih-1920)/2',fps=30,setsar=1"]
    elif m=="fill":
        cmd=["ffmpeg","-nostdin","-v","error","-y","-ss",str(st),"-t",str(d),"-i",f"{B}/{s}.mp4","-an","-filter_complex",
             "[0]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:3,eq=brightness=-0.18[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2,fps=30,setsar=1"]
    elif m=="img":
        cmd=["ffmpeg","-nostdin","-v","error","-y","-loop","1","-t",str(d),"-i",f"{I}/{s}","-an","-vf",
             f"scale=2160:3840:force_original_aspect_ratio=increase,crop=2160:3840,zoompan=z='1+0.0016*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={N}:s=1080x1920:fps=30,setsar=1"]
    else:
        cmd=["ffmpeg","-nostdin","-v","error","-y","-loop","1","-t",str(d),"-i",f"{I}/{s}","-an","-filter_complex",
             f"[0]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:3,eq=brightness=-0.2[bg];[b]scale=2160:-2,zoompan=z='1+0.0012*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={N}:s=1080x608:fps=30[fg];[bg][fg]overlay=0:(H-h)/2,fps=30,setsar=1"]
    cmd+=["-frames:v",str(N),"-c:v","libx264","-crf","18","-preset","fast","-pix_fmt","yuv420p",o]
    r=subprocess.run(cmd,capture_output=True,text=True); print(n, "ok" if r.returncode==0 else r.stderr[-300:], flush=True)
