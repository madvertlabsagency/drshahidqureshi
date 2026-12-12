# name src start dur cropx(0-1 center frac or 'c')
B=/home/user/dl/broll; O=/home/user/ads/public/broll
mk(){ n=$1; s=$2; ss=$3; d=$4; cx=${5:-0.5}
 w=$(ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 $B/$s.mp4); h=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 $B/$s.mp4)
 if [ $w -gt $h ]; then vf="scale=-2:1920,crop=1080:1920:'max(0,min(iw-1080,iw*$cx-540))':0"; else vf="scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"; fi
 ffmpeg -nostdin -v error -y -ss $ss -t $d -i $B/$s.mp4 -an -vf "$vf,fps=30,setsar=1" -c:v libx264 -crf 18 -preset fast -pix_fmt yuv420p $O/$n.mp4; echo $n; }
mk aud1 nano2 64.3 3.5 0.45
mk qa nano3 7.9 3 0.5
