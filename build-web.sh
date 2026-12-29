#!/bin/sh
set -eu
cd "$(dirname "$0")"

output=${1:-dist}
mkdir -p "$output"
sed -e '/^<!-- browser-loading-screen -->$/r web/loading.html' \
  -e 's|<script src="world.js"></script>||' src/garden.html > "$output/index.html"
cp web/loading.js "$output/"
cp node_modules/three/LICENSE "$output/Three-LICENSE.txt"
node_modules/.bin/esbuild src/game.js --bundle --minify --outfile="$output/game.js"
python3 web/build-offline.py "$output"
