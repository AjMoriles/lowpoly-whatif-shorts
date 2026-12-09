#!/usr/bin/env python3
"""Word-timed Shorts captions: faster-whisper word timestamps on build/voice.wav -> build/captions.ass
Words are spelled from lines.json (Whisper only supplies timing); 1-3 words on screen, current word in yellow."""
import json, re, librosa
from faster_whisper import WhisperModel
script = [w for _, line in json.load(open('lines.json')) for w in line.split()]
segs, _ = WhisperModel('small.en', device='cpu', compute_type='int8').transcribe(librosa.load('build/voice.wav', sr=16000)[0], word_timestamps=True, beam_size=5)
heard = [w for s in segs for w in s.words]
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
import difflib                                         # align script words to heard words; unmatched spans share their time
hn, sn = [norm(w.word) for w in heard], [norm(w) for w in script]
words = [None] * len(script)
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_opcodes():
    if tag == 'equal':
        for k in range(i2 - i1): words[i1 + k] = (script[i1 + k], heard[j1 + k].start, heard[j1 + k].end)
    elif i2 > i1:
        a0 = heard[j1].start if j2 > j1 else (heard[j1 - 1].end if j1 else 0); a1 = heard[j2 - 1].end if j2 > j1 else a0 + .3
        print(f'  timing "{" ".join(script[i1:i2])}" from heard "{" ".join(w.word.strip() for w in heard[j1:j2])}"')
        for k in range(i2 - i1): words[i1 + k] = (script[i1 + k], a0 + (a1 - a0) * k / (i2 - i1), a0 + (a1 - a0) * (k + 1) / (i2 - i1))
chunks, cur = [], []                                   # break after 3 words, at punctuation, or at a pause
for i, w in enumerate(words):
    cur.append(w)
    gap = words[i + 1][1] - w[2] if i + 1 < len(words) else 9
    if len(cur) == 3 or re.search(r"[.,?!…]$", w[0]) or gap > .35: chunks.append(cur); cur = []
if cur: chunks.append(cur)
ts = lambda x: f"{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}"
out = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "",
       "[V4+ Styles]", "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Cap,Inter ExtraBold,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,7,3,5,60,60,0,1",
       "Style: Title,Inter ExtraBold,112,&H00FFFFFF,&H00FFFFFF,&H00000000,&H78000000,0,0,0,0,100,100,0,0,1,9,5,5,40,40,0,1",
       "Style: Fact,Inter ExtraBold,64,&H00FFFFFF,&H00FFFFFF,&HB4201814,&H00000000,0,0,0,0,100,100,0,0,3,22,0,5,60,60,0,1", "",
       "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
TITLE_END = 3.4                                        # the hook line is shown as a big title instead of captions
out.append(f"Dialogue: 1,{ts(0)},{ts(TITLE_END)},Title,,0,0,0,,{{\\pos(540,380)\\fad(0,200)\\fscx60\\fscy60\\t(0,180,\\fscx108\\fscy108)\\t(180,300,\\fscx100\\fscy100)}}WHAT IF A VOLCANO\\N{{\\c&H00D7FF&}}ERUPTED IN TOWN?")
FACTS = [(13.0, 17.8, "PARÍCUTIN, MEXICO\\N{\\fs50}1943 · it grew out of a cornfield"),
         (25.0, 29.4, "LAVA ≈ 1,100 °C\\N{\\fs50}hot enough to melt copper")]
for a, b, txt in FACTS:
    out.append(f"Dialogue: 1,{ts(a)},{ts(b)},Fact,,0,0,0,,{{\\pos(540,400)\\fad(180,180)}}{txt}")
for ci, ch in enumerate(chunks):
    if ch[-1][2] <= TITLE_END: continue
    end_all = min(ch[-1][2] + .25, chunks[ci + 1][0][1] if ci + 1 < len(chunks) else 99)
    for wi, (w, a, b) in enumerate(ch):
        e = ch[wi + 1][1] if wi + 1 < len(ch) else end_all
        txt = ' '.join(("{\\c&H00D7FF&}" + x.upper() + "{\\c&HFFFFFF&}") if k == wi else x.upper() for k, (x, _, _) in enumerate(ch))
        pop = "{\\fscx112\\fscy112\\t(0,90,\\fscx100\\fscy100)}" if wi == 0 else ""
        out.append(f"Dialogue: 0,{ts(a)},{ts(e)},Cap,,0,0,0,,{{\\pos(540,1240)}}{pop}{txt}")
open('build/captions.ass', 'w').write('\n'.join(out) + '\n'); print(len(chunks), 'caption chunks')
