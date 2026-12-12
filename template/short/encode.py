#!/usr/bin/env python3
"""Final 9:16 short (any OS): frames + burned captions + narration over ducked SFX at -14 LUFS -> short_9x16.mp4
  python encode.py [DURATION_SECONDS]     (default 39; run inside the project folder)
Inputs: build/video_silent.mp4, build/voice.wav, build/sfx.wav, build/captions.ass. Fonts: ../../fonts (Inter)."""
import os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
DUR = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('DUR', '39')
for f in ('build/video_silent.mp4', 'build/voice.wav', 'build/sfx.wav', 'build/captions.ass'):
    if not os.path.exists(f):
        sys.exit(f'missing {f}: run the earlier steps first (render.py frames, narration, sound.py, captions.py)')
ff = shutil.which('ffmpeg') or sys.exit('ffmpeg not found on PATH')
# relative paths with forward slashes: no drive-letter colons for the subtitles filter to trip over on Windows
graph = ("[0:v]subtitles=build/captions.ass:fontsdir=../../fonts[v];"
         "[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.6,asplit=2[vo][sc];"
         "[2:a]volume=0.55[s];[s][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[sd];"
         "[vo][sd]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
subprocess.run([ff, '-y', '-loglevel', 'error', '-i', 'build/video_silent.mp4', '-i', 'build/voice.wav', '-i', 'build/sfx.wav',
                '-filter_complex', graph, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
                '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-t', str(DUR), '-movflags', '+faststart',
                'short_9x16.mp4'], check=True)
print('wrote', os.path.join(HERE, 'short_9x16.mp4'))
