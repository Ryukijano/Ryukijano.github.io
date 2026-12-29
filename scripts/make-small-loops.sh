#!/bin/sh
# Makes a small animated image of every loop in public/assets/prints, for a phone
# that will not play video by itself. Run it after make-loops.py or make-motion.py:
#     sh scripts/make-small-loops.sh [print ...]
cd "$(dirname "$0")/../public/assets/prints" || exit 1
[ $# -gt 0 ] || set -- $(ls ./*.webm | sed 's|^\./||; s|\.webm$||')
for id in "$@"; do
  # Coarser until it is under a megabyte.
  for quality in 35 25 15 5; do
    ffmpeg -v error -y -i "$id.webm" -vf 'fps=8,scale=320:-2:flags=lanczos' \
      -c:v libwebp_anim -q:v $quality -compression_level 6 -loop 0 "$id-small.webp"
    [ "$(wc -c < "$id-small.webp")" -ge 1000000 ] || break
  done
done
