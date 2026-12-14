# sheet.sh out.png img1 img2 ... (4 per row)
out=$1; shift; n=$#; args=""; i=0; lay=""
for x in "$@"; do args="$args -i $x"; c=$((i%6)); r=$((i/6)); lay="$lay|$((c*270))_$((r*480))"; i=$((i+1)); done
ffmpeg -nostdin -v error -y $args -filter_complex "$(for j in $(seq 0 $((n-1))); do echo -n "[$j]scale=270:480,drawtext=text='$(basename ${@:$((j+1)):1} .png | sed 's/.*_//')':x=6:y=6:fontsize=22:fontcolor=yellow:box=1:boxcolor=black[v$j];"; done)$(for j in $(seq 0 $((n-1))); do echo -n "[v$j]"; done)xstack=inputs=$n:layout=${lay#|}:fill=black" $out
