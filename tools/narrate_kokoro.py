#!/usr/bin/env python3
"""Fallback narrator (fast, CPU, no cloning): Kokoro am_liam at speed 0.85, each line placed at its start time.
  <venv python> tools/narrate_kokoro.py lines.json build/voice.wav [--length S] [--gap 0.55] [--voice am_liam] [--speed 0.85]
lines.json: [[start_seconds, "text"], ...]. A line starts later if the previous one runs long.
Models: tools/models/kokoro-v1.0.onnx + voices-v1.0.bin (`python kit.py setup` downloads them; KOKORO_DIR overrides)."""
import argparse, json, os, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

def main():
    p = argparse.ArgumentParser(); p.add_argument('lines'); p.add_argument('out')
    p.add_argument('--length', type=float); p.add_argument('--gap', type=float, default=.25)
    p.add_argument('--voice', default='am_liam'); p.add_argument('--speed', type=float, default=.85); a = p.parse_args()
    d = os.environ.get('KOKORO_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models')
    k = Kokoro(f'{d}/kokoro-v1.0.onnx', f'{d}/voices-v1.0.bin')
    clips, t_free, sr = [], 0.0, 24000
    for start, text in json.load(open(a.lines)):
        w, sr = k.create(text, voice=a.voice, speed=a.speed, lang='en-us'); s = max(start, t_free)
        if start > 0 and s > start: print(f'  note: "{text[:40]}" pushed {s - start:.2f}s later', file=sys.stderr)
        clips.append((s, w)); t_free = s + len(w) / sr + a.gap; print(f'{s:6.2f}s  {len(w) / sr:5.2f}s  {text}')
    end = max(s + len(w) / sr for s, w in clips)
    if a.length and end > a.length: sys.exit(f'narration ends at {end:.2f}s, past --length {a.length}s')
    out = np.zeros(int((a.length or end + .3) * sr), np.float32)
    for s, w in clips: i = int(s * sr); out[i:i + len(w)] += w
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True); sf.write(a.out, out, sr)

main()
