#!/usr/bin/env bash
# Developed frames -> muted MP4.
# encode.sh FRAMES_DIR OUT.mp4 [CRF] [KEYFRAME_EVERY] [EXTRA_FILTER]
# Short keyframe distance keeps scrubbing smooth in both directions.
set -euo pipefail
in=$1 out=$2 crf=${3:-26} gop=${4:-6} extra=${5:+,$5}
ffmpeg -y -loglevel error -framerate 24 -pattern_type glob -i "$in/*.png" -an \
  -vf "null${extra},scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv" \
  -c:v libx264 -preset veryslow -crf "$crf" -g "$gop" -bf 0 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart "$out"
