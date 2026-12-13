# fix_endcard.sh FILE... : re-render only the end card of each finished ad and splice it onto the existing video (audio untouched)
cd /home/user/ads
for f in "$@"; do
  b=$(basename "$f"); id=$(echo "$b" | cut -d- -f1-2)
  spec=src/specs/$id.json; [ "$id" = DSQ-AD01 ] && spec=src/specs/ad01.json
  F=$(python3 -c "import json;print(int(json.load(open('$spec'))['endcard']['start']*30)-3)")
  N=$(ffprobe -v error -select_streams v -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$f" | tr -d ",")
  npx remotion render src/index.ts $id /tmp/ec_$id.mp4 --frames=$F-$((N-1)) --muted --browser-executable=/opt/pw-browsers/chromium --concurrency=4 --crf=16 --log=error < /dev/null > /tmp/ec_$id.log 2>&1 || { echo "FAIL render $id"; continue; }
  ffmpeg -nostdin -v error -y -i "$f" -i /tmp/ec_$id.mp4 -filter_complex "[0:v]trim=end_frame=$F,setpts=PTS-STARTPTS[a];[1:v]setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]" \
    -map "[v]" -map 0:a -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 -c:a copy -movflags +faststart /tmp/fx_$b || { echo "FAIL splice $id"; continue; }
  M=$(ffprobe -v error -select_streams v -count_packets -show_entries stream=nb_read_packets -of csv=p=0 /tmp/fx_$b | tr -d ",")
  if [ "$M" = "$N" ]; then cp /tmp/fx_$b "$f"; echo "OK $id frames $N"; else echo "MISMATCH $id $N vs $M"; fi
done
