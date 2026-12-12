# Dr Shahid talking-head Meta ads (Remotion)

Dr Shahid's own talking-head clips are the A-roll and the voice (no AI VO). Footage, B-roll and renders stay out of git (`public/`, `out/`).

Pipeline for an ad:
1. Download the clip, transcode to 30 fps H.264 (rotation applied), Whisper (faster-whisper large-v3-turbo, `ur`) for word timings.
2. Cut retakes / repeated lines: `scripts/cutlist.py <wav> "a-b,c-d,..." cut.json` then `scripts/render_cut.py cut.json clip.mov public/aroll/<ad>.mp4` (also trims internal pauses). Re-run ASR on the clean cut and check nothing is repeated or missing.
3. Roman Urdu caption tokens mapped 1:1 to the ASR words (`src/specs/<ad>-words.json`).
4. `scripts/gen_ad01.py` builds the timeline spec (B-roll windows, kinetic text, funnel, end card, captions, sound sections).
5. Audio: `scripts/sound.py spec voice.wav bed.wav` (daf/clap/SFX only, ducked under voice), then `scripts/mix.sh voice bed <dur> public/audio/<ad>-mix.wav` (-14 LUFS, -1.5 dBTP).
6. `npx remotion render src/index.ts DSQ-AD01 out/<file>.mp4 --browser-executable=/opt/pw-browsers/chromium`
