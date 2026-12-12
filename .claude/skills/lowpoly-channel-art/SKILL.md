---
name: lowpoly-channel-art
description: Make a low-poly YouTube banner (2560x1440, mobile-safe) and profile picture (800x800) that match the shorts — an erupting volcano at dusk with the channel name. Use when the user asks for a banner, channel art, a profile picture, pfp, or channel branding.
---

# Low-poly channel art

1. `python kit.py new channel_art <name>` (repo root) → `projects/<name>/`. `PY=../../.venv/bin/python` (Windows: `..\..\.venv\Scripts\python.exe`).
2. Banner: `$PY render.py banner "mode=banner&name=<Channel Name>&tag=<tagline>"` → `out/banner.png`.
   The first word is drawn in a yellow→orange gradient, the rest in white; both have a dark outline.
3. Profile picture: `$PY render.py pfp "mode=pfp"` → `out/pfp.png` (volcano only: text is unreadable at icon size).
4. Check the banner's **mobile safe area** (centre 1546x423): `ffmpeg -y -i out/banner.png -vf crop=1546:423:507:508 out/safe_draft.png`
   and read it. The whole title, the tagline and the crater must be inside it. Adjust `.title`/`.tag` `top`/`left`/`font-size`
   in `index.html`, or the camera with `&cam=x,y,z,lookX,lookY,lookZ`.
5. Long names: lower `font-size` in `body.banner .title` until the second line ends left of the volcano (x < ~1760).
6. Other themes: change the sky gradient, palette, hero object and props in `brand.js` (same models as the short template).
