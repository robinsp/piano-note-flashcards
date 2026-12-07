#!/bin/sh
# Render the app icon PNGs from icons/icon.svg with headless Chrome (no other tools needed).
#
#   tools/render-icons.sh               writes icons/icon-180.png, icon-192.png, icon-512.png
#   tools/render-icons.sh --previews    also writes the docs/screenshots/icon-*.png review images
#
# Set CHROME to the browser binary if it is not found automatically.
set -eu
cd "$(dirname "$0")/.."

if [ -z "${CHROME:-}" ]; then
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
           "/Applications/Chromium.app/Contents/MacOS/Chromium" \
           google-chrome google-chrome-stable chromium chromium-browser; do
    if [ -x "$c" ] || command -v "$c" >/dev/null 2>&1; then CHROME=$c; break; fi
  done
fi
[ -n "${CHROME:-}" ] || { echo "Chrome not found; set CHROME=/path/to/chrome" >&2; exit 1; }

# shot URL WIDTH HEIGHT SCALE OUT
shot() {
  "$CHROME" --headless --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --force-device-scale-factor="$4" --window-size="$2,$3" \
    --default-background-color=ffffffff --screenshot="$5" "$1" >/dev/null 2>&1
  echo "wrote $5"
}

for size in 180 192 512; do
  shot "file://$PWD/tools/icon-render.html#$size" "$size" "$size" 1 "icons/icon-$size.png"
done

if [ "${1:-}" = "--previews" ]; then
  page="file://$PWD/tools/icon-preview.html"
  shot "$page#sizes" 860 560 1 docs/screenshots/icon-sizes.png
  shot "$page#home" 390 300 3 docs/screenshots/icon-home.png
fi
