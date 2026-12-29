# Emberfall

[Play in browser](https://raresportan.github.io/emberfall/)

A puzzle game played on lantern-lit stones over water: gather every flame and reach the shrine gate, while each stone falls away as you leave it.

![Emberfall screenshot](First-Light.png)

## Install for offline play

Open [the browser game](https://raresportan.github.io/emberfall/) while online. Use the install option in Chrome or Edge, or **File → Add to Dock** in Safari on Mac. Open the installed game once while online. When **Ready to play offline** appears, you can launch it without a connection.

Emberfall requires WebGL 2. It remembers which garden you reached and starts that garden from the beginning when you return.

## Build on macOS

Requires macOS, the Swift compiler, and Node.js 18 or later.

```sh
npm ci
./build.sh
open "Emberfall.app"
```
