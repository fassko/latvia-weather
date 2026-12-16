#!/bin/zsh
# Renders text-free device mockups (laptop + phone) at 2400×1600.
# Output: out/mockups/<background>/<page>-<lang>-<theme>.png
# The `transparent` set has no backdrop, so it drops onto any canvas.
set -e
cd "$(dirname "$0")/.."

for background in gradient none; do
  dir=$([ "$background" = "none" ] && echo transparent || echo gradient)
  mkdir -p "out/mockups/$dir"
  for page in home map chat; do
    for lang in lv en; do
      for variant in dark light; do
        out="out/mockups/$dir/$page-$lang-$variant.png"
        npx remotion still Mockup "$out" \
          --frame=0 \
          --props="{\"page\":\"$page\",\"lang\":\"$lang\",\"variant\":\"$variant\",\"background\":\"$background\"}" \
          --log=error
        echo "$out"
      done
    done
  done
done
