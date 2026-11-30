# Lanterns of Vael

A single-player, tower-climbing 2D side-scroller in the MapleStory mould: pixel art in a 2D-HD scene (depth blur, glowing light), built as a web game and shipped as an Android app.

- `game-src/` — the game's source, split into modules. `python3 game-src/build.py` builds `www/`.
- `www/` — the built game (HTML, game.js, and PixiJS, the WebGL drawing library).
- `android/` — the Capacitor wrapper that turns the web game into an Android app.
- `.github/workflows/android.yml` — builds a signed APK on every push to `main` and publishes it as a GitHub release.

## Install a playtest build

Open the latest release on your Android phone, download the `.apk`, open it, and allow installs from that source when asked.

## Build locally (optional)

```
npm ci
npx cap sync android
cd android && ./gradlew assembleRelease
```
