cd /home/user/ads
for id in "$@"; do
  D=$(python3 -c "import json;print(json.load(open('src/specs/$id.json'))['duration'])")
  /home/user/venv/bin/python -I scripts/sound.py src/specs/$id.json /tmp/$id-voice.wav /tmp/$id-bed.wav >/dev/null
  bash scripts/mix.sh /tmp/$id-voice.wav /tmp/$id-bed.wav $D public/audio/$id-mix.wav | tr '\n' ' '; echo $id
done
