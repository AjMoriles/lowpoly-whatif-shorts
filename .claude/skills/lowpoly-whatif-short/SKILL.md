---
name: lowpoly-whatif-short
description: Make a 9:16 low-poly "What if…?" YouTube Short (35–45 s) like examples/volcano_short_9x16.mp4 — script, narration, three.js scene with cutaways, word-by-word captions, fact cards, procedural SFX, final encode. Use when the user asks for a short, a "what if" video, or a video "like the volcano one".
---

# Low-poly "What if" short

The target is `examples/volcano_short_9x16.mp4`. Watch-list of what makes it work:

## Format
- 9:16, 1080x1920, 30 fps, 35–45 s, loudness −14 LUFS, H.264 + AAC.
- **0–0.6 s flash-forward** to the most dramatic moment (with a hit sound), then cut back to the calm start.
- **0–3.4 s big two-line title** ("WHAT IF A VOLCANO / ERUPTED IN TOWN?", second line yellow, pop-in) instead of captions on the hook line.
- The hook question is spoken by 0.3 s. The last shot echoes the first so the video loops.

## Picture
- Detailed low-poly: flat shading, a small palette, per-face shaded terrain, key + fill + rim light, fog. Props are Sculta models
  in `models/` (houses, trees, cars, lamps, rocks, clouds, the hero object). New props: write a `.sculta` file and build it with
  `npx -y sculta-3d@0.4.6 eval --strict --scene --out X.glb --render X.png < X.sculta` (Z-up; scene.js rotates it), or build from three.js primitives.
- Beats follow the **real narration timings**: narrate first, then set `T`, `KEYS` and `SHOTS` in `scene.js`.
- Main camera: Catmull-Rom keyframes (`KEYS`). Low shots fly along roads, never through models.
- **8–10 cutaways** (`SHOTS`: start/end time, camera start, camera end, look-at, optional scene-time map) so the picture changes every 2–4 s.
- Clear cause → effect: cracks glow, the hero object rises, things react (cars flee, houses tilt, windows light up).

## Text
- Word-by-word burned captions: Inter ExtraBold 92, uppercase, current word yellow, 1–3 words, mid-screen (y≈1240) so the app's buttons don't cover them. Spelled from the script; Whisper only gives the timing.
- 1–2 **fact cards** (dark translucent box near the top, y≈400) on lines that state real facts. Verify every fact.

## Sound
- Narration: **Liam+** (`tools/liam_plus.py`, Chatterbox clone of Kokoro am_liam, dramatic). Fallback when it isn't installed or is too slow: `tools/narrate_kokoro.py` (Kokoro am_liam 0.85).
- Procedural SFX timed to the beats (drone, rising rumble, cracks, one big hit, a texture bed, ambience at the end) + a **whoosh on every cut**; SFX duck under the voice.

## Workflow
Paths are relative to the new project folder `projects/<name>/`; `PY=../../.venv/bin/python` (Windows: `..\..\.venv\Scripts\python.exe`).
0. `python kit.py doctor` from the repo root; run `python kit.py setup` if anything is missing.
1. `python kit.py new short <name>` (from the repo root).
2. **Script** → `script_final.md` and `lines.json` (`[[start_s, "line"], ...]`; start 0 = right after the previous line; about 90 words for 38 s, 8–10 lines, hook first).
   Optional: draft cheaply with `tools/free-llm` (needs `OPENROUTER_API_KEY`), then edit and fact-check.
3. **Narrate**: `../../.venv-voice/bin/python ../../tools/liam_plus.py --timeline lines.json build/voice.wav --gap 0.55`
   (Windows: `..\..\.venv-voice\Scripts\python.exe`), or without the Liam+ install `$PY ../../tools/narrate_kokoro.py lines.json build/voice.wav --gap 0.55`). Note the printed start/length of each line.
4. **Scene**: rewrite `scene.js` for the topic — `T` beat times from step 3, the world, the hero event, `KEYS`, `SHOTS`, total
   length (`DUR` in `render.py` and `sound.py`, and the argument to `encode.py`). Keep the `window.ready` / `window.render(t)` API.
5. **Stills**: `$PY render.py stills 1 6 10 15 ...` at every beat and inside every cutaway → read the PNGs in `stills/` → fix
   (camera inside a model, empty frames, unreadable action) → repeat.
6. **Frames**: `$PY render.py frames build/video_silent.mp4` (≈10–15 min on CPU). Re-render one shot:
   `$PY render.py frames build/patch.mp4 FIRST_FRAME END_FRAME` and splice it in with ffmpeg.
7. **SFX**: edit the beat times and the `CUTS` list in `sound.py` → `$PY sound.py` → `build/sfx.wav`.
8. **Captions**: edit the title text, `TITLE_END` and `FACTS` in `captions.py` → `$PY captions.py` → `build/captions.ass`.
9. **Encode**: `$PY encode.py 39` → `short_9x16.mp4`.
10. **QC**: pull 6–8 frames from the final file and look at them; loudness ≈ −14 LUFS
    (`ffmpeg -i short_9x16.mp4 -af ebur128 -f null - 2>&1 | tail -12`); cut count
    (`ffmpeg -i short_9x16.mp4 -vf "select='gt(scene,0.3)',showinfo" -f null - 2>&1 | grep -c pts_time`) ≈ number of cutaways.
11. **Post copy** → `post_copy.md`: 5 title options, a 2–3 line description, 10–12 hashtags.
