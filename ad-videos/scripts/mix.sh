# mix.sh voice.wav bed.wav dur out.wav : voice + bed, loudnorm -14 LUFS / -1.5 dBTP (two-pass)
V=$1; B=$2; D=$3; O=$4
ffmpeg -nostdin -v error -y -i $V -i $B -filter_complex "[0]highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,apad,atrim=0:$D[v];[1]apad,atrim=0:$D[b];[v][b]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo" -ar 48000 /tmp/premix.wav
J=$(ffmpeg -nostdin -i /tmp/premix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -nostdin -v error -y -i /tmp/premix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 $O
ffmpeg -nostdin -i $O -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" 
