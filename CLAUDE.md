# Low-Poly "What If" Shorts kit

This repo makes 9:16 low-poly "What if…?" YouTube Shorts (three.js scene rendered headless, narrated, captioned,
sound-designed) and matching channel art. The finished example is `examples/volcano_short_9x16.mp4`.

- To make a short, follow the skill `.claude/skills/lowpoly-whatif-short/SKILL.md` (or run `/new-short <topic>`).
- To make a banner + profile picture, follow `.claude/skills/lowpoly-channel-art/SKILL.md` (or `/channel-art <name>`).
- New work goes in `projects/<name>/`, created with `tools/new.sh short|channel_art <name>`. Never edit `template/` for a single video.
- Python: use `.venv/bin/python` (made by `./setup.sh`); the Liam+ voice uses `.venv-voice/bin/python` (`./setup.sh --voice`).
  If `.venv` is missing, run `./setup.sh` first and tell the user what it installs.
- Rendering uses Playwright's Chromium. If a system Chromium must be used instead, set `CHROMIUM_PATH`.
- Look at your work: render stills and read them before rendering the full video; pull frames from the final file before calling it done.
- Check every fact that goes on screen or in the narration.
