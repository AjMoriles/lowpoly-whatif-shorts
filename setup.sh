#!/usr/bin/env bash
# One-time setup. Linux or macOS. Needs: node 18+, npm, python 3.10+, ffmpeg (with libass), curl.
#   ./setup.sh           core: three.js, Python venv (render, captions, SFX), headless Chromium, Kokoro voice models
#   ./setup.sh --voice   also the Liam+ voice (Chatterbox, ~3 GB of PyTorch; slow on CPU but best quality)
set -euo pipefail
cd "$(dirname "$0")"
need() { command -v "$1" >/dev/null || { echo "missing: $1 ($2)" >&2; exit 1; }; }
need node "https://nodejs.org"; need npm "comes with node"; need python3 "https://python.org"
need ffmpeg "apt install ffmpeg / brew install ffmpeg"; need curl "apt install curl"
ffmpeg -hide_banner -filters 2>/dev/null | grep -q " subtitles " || echo "warning: this ffmpeg has no libass 'subtitles' filter; captions won't burn in" >&2

for d in template/short template/channel_art; do (cd "$d" && npm install --silent --no-audit --no-fund); done

[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q -r requirements.txt
.venv/bin/python -m playwright install chromium

mkdir -p tools/models
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "tools/models/$f" ] || curl -fL --retry 3 -o "tools/models/$f" "$base/$f"
done

if [ "${1:-}" = "--voice" ]; then
  [ -d .venv-voice ] || python3 -m venv .venv-voice
  .venv-voice/bin/pip install -q --upgrade pip
  .venv-voice/bin/pip install -q chatterbox-tts
fi
chmod +x tools/new.sh tools/free-llm template/short/encode.sh
echo "Setup done. Open this folder in Claude Code and ask: make a short about \"what if ...\""
