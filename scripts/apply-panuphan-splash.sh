#!/usr/bin/env bash
# Generate Android splash density PNGs from resources/splash-*.svg
# Requires: ImageMagick (convert)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="$ROOT/resources/splash-port.svg"
LAND="$ROOT/resources/splash-land.svg"
RES="$ROOT/android/app/src/main/res"

if ! command -v convert >/dev/null 2>&1; then
  echo "ImageMagick 'convert' is required" >&2
  exit 1
fi

render_port() {
  local dir="$1" size="$2"
  mkdir -p "$RES/$dir"
  convert -background '#0b0b0f' "$PORT" -resize "${size}^" -gravity center -extent "$size" "$RES/$dir/splash.png"
  echo "wrote $dir/splash.png ($size)"
}

render_land() {
  local dir="$1" size="$2"
  mkdir -p "$RES/$dir"
  convert -background '#0b0b0f' "$LAND" -resize "${size}^" -gravity center -extent "$size" "$RES/$dir/splash.png"
  echo "wrote $dir/splash.png ($size)"
}

render_port drawable 1080x1920
render_port drawable-port-mdpi 320x480
render_port drawable-port-hdpi 480x800
render_port drawable-port-xhdpi 720x1280
render_port drawable-port-xxhdpi 1080x1920
render_port drawable-port-xxxhdpi 1440x2560

render_land drawable-land-mdpi 480x320
render_land drawable-land-hdpi 800x480
render_land drawable-land-xhdpi 1280x720
render_land drawable-land-xxhdpi 1920x1080
render_land drawable-land-xxxhdpi 2560x1440

echo "Done. Run: npx cap sync android && cd android && ./gradlew assembleDebug"
