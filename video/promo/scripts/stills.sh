#!/bin/zsh
# Renders portfolio images: every scene × language × theme, in 16:9 and 9:16.
# Output: out/stills/<format>/<scene>-<lang>-<theme>.png
set -e
cd "$(dirname "$0")/.."

FRAME=${FRAME:-120}   # far enough in that every entrance animation has settled

for format in wide reel; do
  if [ "$format" = "reel" ]; then comp=StillReel; reel=true; else comp=Still; reel=false; fi
  mkdir -p "out/stills/$format"
  for scene in intro desktop map mobile chat outro; do
    for lang in lv en; do
      for variant in dark light; do
        out="out/stills/$format/$scene-$lang-$variant.png"
        npx remotion still "$comp" "$out" \
          --frame="$FRAME" \
          --props="{\"scene\":\"$scene\",\"lang\":\"$lang\",\"variant\":\"$variant\",\"reel\":$reel}" \
          --log=error
        echo "$out"
      done
    done
  done
done
