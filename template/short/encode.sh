#!/bin/bash
# Final 9:16 short: frames + burned captions + narration over SFX (ducked) at -14 LUFS -> volcano_short_9x16.mp4
set -e; cd "$(dirname "$0")"
ffmpeg -y -loglevel error -i build/video_silent.mp4 -i build/voice.wav -i build/sfx.wav -filter_complex \
 "[0:v]subtitles=build/captions.ass:fontsdir=../../fonts[v];\
  [1:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.6,asplit=2[vo][sc];\
  [2:a]volume=0.55[s];[s][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[sd];\
  [vo][sd]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -t "${DUR:-39}" -movflags +faststart short_9x16.mp4
ffprobe -v error -show_entries stream=codec_name,width,height:format=duration -of compact short_9x16.mp4
