# Playtest notes — 2027, The Art of Growing

This file covers checks for the current build, CG–BOT04A.3. Old per-build notes stay in the other files in this folder.

## What the build notes report

The 2027 release notes list these checks for the current build:

- JavaScript syntax across the changed scripts.
- Journal memory and unlocks; eight held-key door cases.
- Six stereo sources and the portable deck.
- Coastal local recovery and local HTML dependencies.
- Dialogue and state logic, including old-save recognition for completed Nullo talks.
- ZIP integrity and original-asset comparison.
- Script syntax, navigation geometry and discovery/unlock conditions for Xenobiology, including the bank and pier positions.
- Movement and route checks for the greenhouse stairs, deck and curtains across the tested corridor and landing positions.
- Mocked Web Audio routing for the botanical and journal sounds, and software-rendered scene previews for the greenhouse, journal and Xenobiology scenes.

## What is not verified

The build notes record these limits directly:

- No live 3D browser rendering, listening or full device playtest was done on the build machine.
- `file://` save migration was not verified.
- The perceived audio balance, colour intensity and seated memory timing need playtesting on a real device.
- The rain exchange requires actual rain, which the post-encounter weather normally does not provide.
- The named electrical tape is silent until a later pass; its two sound-dependent talks stay locked.
- The deploy to GitHub Pages was checked for file presence and local links only.

## Repeating checks

The game runs directly from the extracted files. For a local web origin, run `python -m http.server 8000 --bind 127.0.0.1` in the extracted folder and open `http://127.0.0.1:8000/`; use a fresh port or browser profile if you want a separate memory card.

The repository keeps its optional scripts in `tests/`. They are a mix of build checks from several builds, not a single suite for the current build. Some need Node.js (many also use `@napi-rs/canvas` for software canvas rendering), and some need Playwright with a local Chromium and a running page. Run a script from the game root, for example:

```
node tests/disc-compat.cjs
node tests/stereo.cjs
node tests/garden.cjs
node tests/botanica.cjs
node tests/atlas-unit.cjs
node tests/rc24-controls-unit.cjs
```

Browser scripts read `ANGELMECH_URL` (default `http://127.0.0.1:8769/index.html`) and `CHROMIUM_PATH` where present. Older scripts may target earlier layouts or wording and can fail on the current build without meaning the game is broken. The build notes in `READ-ME-FIRST.txt` are the reference for what passed for this release.

## Manual path worth repeating

1. Start a new game, walk to the arcade and finish the first Signal Ghost talk. Confirm the Resonance Journal shortcut `N` appears and the ordinary journal `J` works.
2. Enter the arcade upstairs. Try the TV controls with E and Q, sit on the TV bench, and check the channel, volume, power and recording position after a reload.
3. Pick up the cassette, insert it, flip to Side B and check the saved position; return to the rooftop and confirm it is still audible.
4. Sit on a couch and on the TV bench, and let Nullo sit with you. Check the cushion prompts, standing up and the saved state.
5. Visit the greenhouse: climb the chrome staircase, use the Chromatic Pollination station, plant a seed and reload to confirm the saved tray.
6. Reach the forest stream after Nullo's Swimming Comma transmission, observe on foot, finish the talk and open Xenobiology in the Resonance Journals.
7. Reload an older save from the previous release and confirm rooms, credits, journal entries and settings carry over.

## Limits of this build

The world contains many connected spaces: the alley and service lane, the arcade and its upstairs rooms, the rooftop, the quiet pier, Coonglove & Glass, the greenhouse, the eastern coast, the Freeride Pier and the southern districts. The character and room art are executable low-poly interpretations of the supplied designs.

The software renderer uses depth-sorted triangles, flat colours and textured sign lettering. WebGL gives the richer materials, sky, coloured light and reflections. Physical phone hardware, Safari, Firefox, assistive technology and public hosting still need independent playtesting. Frame rate depends on the device.

The local memory card works within one browser origin. Audio starts with a player action. The merchandise uses fictional credits and the charm's physical edition is a concept. The Harmonic Atlas voices are fictional and are not measured biological tones.
