# Dr Shahid talking-head Meta ads (Remotion)

Dr Shahid's own talking-head clips are the A-roll and the voice (no AI VO). Footage, B-roll and renders stay out of git (`public/`, `out/`).

Pipeline for an ad:
1. Download the clip, transcode to 30 fps H.264 (rotation applied), Whisper (faster-whisper large-v3-turbo, `ur`) for word timings.
2. Cut retakes / repeated lines: `scripts/cutlist.py <wav> "a-b,c-d,..." cut.json` then `scripts/render_cut.py cut.json clip.mov public/aroll/<ad>.mp4` (also trims internal pauses). Re-run ASR on the clean cut and check nothing is repeated or missing.
3. Roman Urdu caption tokens mapped 1:1 to the ASR words (`src/specs/<ad>-words.json`).
4. `scripts/gen_ad01.py` builds the timeline spec (B-roll windows, kinetic text, funnel, end card, captions, sound sections).
5. Audio: `scripts/sound.py spec voice.wav bed.wav` (inspiring score: pads, piano arpeggio, soft pulse, plus SFX; ducked under voice), then `scripts/mix.sh voice bed <dur> public/audio/<ad>-mix.wav` (-14 LUFS, -1.5 dBTP).
6. `npx remotion render src/index.ts DSQ-AD01 out/<file>.mp4 --browser-executable=/opt/pw-browsers/chromium`

## Hook variants (H01-H15)
`scripts/gen_variant.py Hxx` joins a clean hook cut with the AD 01 body (A: from "Hamare business schools", B: from "Main hoon Dr. Shahid Qureshi"). Hook text and Roman tokens live in `scripts/hooks_design.py`.

## Full ads AD02-AD08 (YouTube recordings)
Source: four long 720p recordings (AD 02-08 bodies, CTAs and hooks). Per ad:
1. Pick the cleanest take, list its ranges (retakes and repeated lines left out), `cutlist.py` with `SIL=-40`.
2. `scripts/render_cut_up.py cut.json source.mp4 public/aroll/DSQ-ADxx.mp4` (per-piece seek, low memory, upscaled to 1080x1920).
3. `scripts/mapwords.py ADxx` maps the full-source Whisper words onto the cut (no re-ASR needed).
4. Design in `scripts/ads_design.py` (Roman text per segment, kinetic text by word index), then `scripts/gen_ad.py ADxx`.
5. `scripts/write_index.py`, `scripts/audio_all.sh DSQ-ADxx`, `scripts/render_all.sh DSQ-ADxx`.

## B-roll v2 and retargeting batch

- `scripts/mk_broll_lib.py` builds the larger B-roll library (VSL clips, testimonials, podcasts, photos, press, awards) into `public/broll/`.
- `scripts/rebroll.py` re-plans B-roll in every spec from themed pools (audience, Dr Shahid, media, authority) so no clip repeats inside an ad.
- Retargeting ads R01-R06: `rt_design.py` lists the pieces (source, in/out, caption per phrase), `rt_build.py R0x` joins them into `public/aroll/DSQ-R0x.mp4` and writes word timings, `rt_ads.py` holds the kinetic design, then `gen_ad.py R0x` -> `audio_all.sh` -> `render_all.sh` as usual.
