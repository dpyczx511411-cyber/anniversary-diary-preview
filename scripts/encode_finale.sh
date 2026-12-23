#!/usr/bin/env bash
# 将 45 秒压轴短片按微信 + iOS Safari + Android Chrome 零黑屏秒开标准转码
# 用法：./scripts/encode_finale.sh input_raw.mp4 ./assets/anniversary_finale_45s_web.mp4

set -euo pipefail

INPUT="${1:-raw_finale_45s.mp4}"
OUTPUT="${2:-./assets/anniversary_finale_45s_web.mp4}"

ffmpeg -y -i "$INPUT" \
  -vf "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=#14110f,format=yuv420p" \
  -c:v libx264 \
  -profile:v main \
  -level 4.0 \
  -crf 22 \
  -maxrate 3500k \
  -bufsize 7000k \
  -r 30 \
  -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 160k -ar 44100 \
  -movflags +faststart \
  "$OUTPUT"

echo "Done! Encoded mobile-ready video to $OUTPUT"
