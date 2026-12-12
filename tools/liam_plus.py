#!/usr/bin/env python3
"""Narrator "Liam+": the Kokoro am_liam voice (speed 0.85) cloned into Chatterbox at a dramatic setting.
Run with the .venv-voice Python (created by `python kit.py setup --voice`). Reference clip: voices/liam_ref.wav.

  liam_plus.py "One line of text." out.wav
  liam_plus.py --timeline lines.json out.wav --length 15   # lines.json: [[start_s, "text"], ...]; places each line,
                                                           # pushes a line later if the previous one runs long
Options: --exaggeration 0.9 --cfg 0.3 (L3 settings) --seed 7 (same input -> same take)"""
import argparse, json, os, sys
os.environ.setdefault("TQDM_DISABLE", "1")  # hide per-line sampling progress bars
import torch, torchaudio
from chatterbox.tts import ChatterboxTTS
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voices', 'liam_ref.wav')
GAP = 0.25  # default minimum silence between placed lines (s); --gap overrides

def main():
    p = argparse.ArgumentParser(); p.add_argument('text'); p.add_argument('out')
    p.add_argument('--timeline', action='store_true'); p.add_argument('--length', type=float)
    p.add_argument('--exaggeration', type=float, default=.9); p.add_argument('--cfg', type=float, default=.3)
    p.add_argument("--seed", type=int, default=7); p.add_argument("--gap", type=float, default=GAP); a = p.parse_args()
    torch.set_num_threads(os.cpu_count() or 4)
    m = ChatterboxTTS.from_pretrained(device='cpu')
    def say(text):
        torch.manual_seed(a.seed)
        return m.generate(text, audio_prompt_path=REF, exaggeration=a.exaggeration, cfg_weight=a.cfg)[0]
    if not a.timeline:
        torchaudio.save(a.out, say(a.text)[None], m.sr); return
    lines = json.load(open(a.text)); clips, t_free = [], 0.0
    for start, text in lines:
        w = say(text); s = max(start, t_free)
        if start > 0 and s > start: print(f'  note: "{text[:40]}" pushed {s - start:.2f}s later (previous line ran long)', file=sys.stderr)
        clips.append((s, w)); t_free = s + w.shape[-1] / m.sr + a.gap
        print(f'{s:6.2f}s  {w.shape[-1] / m.sr:5.2f}s  {text}')
    end = max(s + w.shape[-1] / m.sr for s, w in clips)
    if a.length and end > a.length: sys.exit(f'narration ends at {end:.2f}s, past --length {a.length}s')
    out = torch.zeros(int((a.length or end + .3) * m.sr))
    for s, w in clips: i = int(s * m.sr); out[i:i + w.shape[-1]] += w
    torchaudio.save(a.out, out[None], m.sr)

main()
