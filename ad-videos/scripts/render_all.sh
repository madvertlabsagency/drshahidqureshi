cd /home/user/ads
OUT=${OUT:-/mnt/project-files/ads/final}; mkdir -p $OUT
for id in "$@"; do
  if [ "$id" = DSQ-AD01 ]; then name="DSQ-AD01-MBA-Graduates-Ya-Entrepreneurs"; else h=${id#DSQ-}; name="$id-$(python3 -c "import sys;sys.path.insert(0,'scripts');from hooks_design import HOOKS;from ads_design import ADS;from rt_design import RT;print({**HOOKS,**ADS,**RT}['$h']['title'])")"; fi
  npx remotion render src/index.ts $id out/$name.mp4 --browser-executable=/opt/pw-browsers/chromium --concurrency=4 --crf=18 --log=error < /dev/null > /tmp/render-$id.log 2>&1 || { echo "FAIL $id"; continue; }
  cp out/$name.mp4 $OUT/
  echo "DONE $id $(date +%H:%M)"
done
echo ALL_DONE
