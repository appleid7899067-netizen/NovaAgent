#!/usr/bin/env bash
# Generate Android splash density PNGs from the promo image or SVG masters.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RES="$ROOT/android/app/src/main/res"
PROMO="$ROOT/resources/splash-promo.png"
PORT_SVG="$ROOT/resources/splash-port.svg"
LAND_SVG="$ROOT/resources/splash-land.svg"

if ! command -v convert >/dev/null 2>&1; then
  echo "ImageMagick 'convert' is required" >&2
  exit 1
fi

if [[ -f "$PROMO" ]]; then
  SRC_PORT="$PROMO"
  SRC_LAND="$PROMO"
  echo "Using resources/splash-promo.png"
elif [[ -f "$PORT_SVG" ]]; then
  SRC_PORT="$PORT_SVG"
  SRC_LAND="$LAND_SVG"
  echo "Using SVG masters"
else
  echo "No splash source found in resources/" >&2
  exit 1
fi

render() {
  local src="$1" dir="$2" size="$3"
  mkdir -p "$RES/$dir"
  convert "$src" -resize "${size}^" -gravity center -extent "$size" -quality 92 "$RES/$dir/splash.png"
  echo "wrote $dir/splash.png ($size)"
}

render "$SRC_PORT" drawable 1080x1920
render "$SRC_PORT" drawable-port-mdpi 320x480
render "$SRC_PORT" drawable-port-hdpi 480x800
render "$SRC_PORT" drawable-port-xhdpi 720x1280
render "$SRC_PORT" drawable-port-xxhdpi 1080x1920
render "$SRC_PORT" drawable-port-xxxhdpi 1440x2560

render "$SRC_LAND" drawable-land-mdpi 480x320
render "$SRC_LAND" drawable-land-hdpi 800x480
render "$SRC_LAND" drawable-land-xhdpi 1280x720
render "$SRC_LAND" drawable-land-xxhdpi 1920x1080
render "$SRC_LAND" drawable-land-xxxhdpi 2560x1440

mkdir -p "$ROOT/public"
convert "$SRC_PORT" -resize 1080x1920 -quality 85 "$ROOT/public/splash-bg.jpg"
echo "wrote public/splash-bg.jpg"
echo "Done. Run: npx cap sync android && cd android && ./gradlew assembleDebug"
