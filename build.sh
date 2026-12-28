#!/bin/sh
set -eu
cd "$(dirname "$0")"

app=Emberfall.app
contents="$app/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"

cp src/Info.plist "$contents/"
cp src/garden.html src/Garden.icns "$contents/Resources/"
cp node_modules/three/LICENSE "$contents/Resources/Three-LICENSE.txt"
node_modules/.bin/esbuild src/game.js --bundle --minify --outfile="$contents/Resources/world.js"

swiftc -O -module-cache-path "${TMPDIR:-/tmp}/EmberfallModules" src/main.swift -o "$contents/MacOS/Emberfall"
codesign --force --sign - "$app"
codesign --verify --strict --deep "$app"
