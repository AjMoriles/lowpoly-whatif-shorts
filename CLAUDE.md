# Low-Poly "What If" Shorts kit

This repo makes 9:16 low-poly "What if…?" YouTube Shorts (three.js scene rendered headless, narrated, captioned,
sound-designed) and matching channel art. The finished example is `examples/volcano_short_9x16.mp4`.

- To make a short, follow the skill `.claude/skills/lowpoly-whatif-short/SKILL.md` (or run `/new-short <topic>`).
- To make a banner + profile picture, follow `.claude/skills/lowpoly-channel-art/SKILL.md` (or `/channel-art <name>`).
- New work goes in `projects/<name>/`, created with `python kit.py new short|channel_art <name>`. Never edit `template/` for a single video.
- Python: use the kit's venv: `.venv/bin/python` on macOS/Linux, `.venv\Scripts\python.exe` on Windows (or `python kit.py py <script> ...`
  from anywhere). The Liam+ voice uses `.venv-voice` (`python kit.py setup --voice`); without it, use the Kokoro narrator.
- First thing in a new session: run `python kit.py doctor` (Windows: `py kit.py doctor`). If anything is MISSING, fix it
  (usually `python kit.py setup`, which needs Node.js, ffmpeg and Python 3.10-3.13) before starting a video, and tell the user
  what you install. Everything here is cross-platform Python; don't assume bash exists.
- Rendering uses Playwright's Chromium. If a system Chromium must be used instead, set `CHROMIUM_PATH`.
- Look at your work: render stills and read them before rendering the full video; pull frames from the final file before calling it done.
- Check every fact that goes on screen or in the narration.
