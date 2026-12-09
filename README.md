# Low-Poly "What If" Shorts — a Claude Code kit

Make vertical **low-poly "What if…?" YouTube Shorts** with Claude Code: a three.js scene rendered frame by frame,
dramatic AI narration, word-by-word captions, fact cards, procedural sound effects, and matching **channel art**.

<img src="examples/preview.jpg" width="270" align="right">

**Example:** [`examples/volcano_short_9x16.mp4`](examples/volcano_short_9x16.mp4) — *"What if a volcano erupted in town?"* (39 s, 1080x1920).

## What you get
| | |
|---|---|
| `template/short/` | The full example short: scene (`scene.js`), renderer, narration lines, captions, SFX, encode script, 10 low-poly models |
| `template/channel_art/` | Low-poly banner (2560x1440, mobile-safe) + profile picture (800x800), channel name as a parameter |
| `.claude/skills/` | The recipe Claude follows: format, pacing, captions, sound, step-by-step workflow, QC |
| `.claude/commands/` | `/new-short <topic>` and `/channel-art <name>` |
| `tools/` | Liam+ narrator (Chatterbox voice clone), Kokoro fallback narrator, project starter, optional free-LLM helper |
| `fonts/` | Inter ExtraBold / Black (SIL OFL) for captions and titles |

## Install
Needs **Node 18+, Python 3.10+, ffmpeg (with libass), curl** and [Claude Code](https://code.claude.com).

```bash
git clone https://github.com/AjMoriles/lowpoly-whatif-shorts.git
```

```bash
cd lowpoly-whatif-shorts
```

```bash
./setup.sh
```

For the best voice (Liam+, about 3 GB of PyTorch), run this instead of plain `./setup.sh`:

```bash
./setup.sh --voice
```

## Use
Open the folder in Claude Code:

```bash
claude
```

Then ask in plain words, or use a command:

```
/new-short what if the Moon disappeared?
/channel-art My Channel Name | Big questions, explained with a bang.
```

Claude creates `projects/<name>/`, writes and fact-checks the script, narrates it, builds the scene from the narration
timings, checks stills, renders, adds SFX and captions, encodes, and checks the final file. A 40 s short takes about
15–30 minutes on a laptop CPU (most of it is rendering frames).

## Doing it by hand
```bash
tools/new.sh short moon
```

```bash
cd projects/moon && ../../.venv/bin/python ../../tools/narrate_kokoro.py lines.json build/voice.wav --gap 0.55
```

```bash
../../.venv/bin/python render.py stills 1 10 20
```

```bash
../../.venv/bin/python render.py frames build/video_silent.mp4 && ../../.venv/bin/python sound.py && ../../.venv/bin/python captions.py && ./encode.sh
```

See `.claude/skills/lowpoly-whatif-short/SKILL.md` for every step.

## Notes
- Rendering uses software WebGL in headless Chromium, so it runs anywhere (no GPU needed). Set `CHROMIUM_PATH` to use another Chromium.
- The first `captions.py` run downloads the Whisper `small.en` model (~500 MB).
- `tools/free-llm` is optional: it drafts scripts/titles with a free OpenRouter model if `OPENROUTER_API_KEY` is set.
- Voices: Kokoro (Apache-2.0), Chatterbox (MIT). `tools/voices/liam_ref.wav` is generated with Kokoro's `am_liam` voice.

## License
Code and models: MIT (see `LICENSE`). Inter font: SIL Open Font License (`fonts/LICENSE-Inter.txt`).
