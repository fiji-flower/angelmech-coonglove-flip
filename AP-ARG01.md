# AP–ARG01 — A Ghost Town!!
First plushie victory · Argent's introduction

Base: angelmech-coonglove-flip-main (4).zip.

- On the first confirmed plushie win, the game completes the prize reveal and returns to Fiji holding the exact won plushie. Argent celebrates, introduces himself, and makes his ghost-town joke.
- This encounter is independent of Nullo's friendship/name progression. The name is saved only when revealed. It will not repeat on later wins. If interrupted before the name reveal, talk to the keeper again.
- Existing saves with a plushie and no introduction can meet Argent by talking to the keeper. Displayed furniture is not relocated.
- Duplicate prizes and existing inventory, quest, audio and world systems are retained.
- Atlas of Presence is intentionally not included.

## Installation
Full package: extract and launch using your usual game entry point.
Patch: extract the contents into the root of the exact base build, replacing the matching files. Back up the checkout first. Existing browser saves are retained for the same browser origin.

## Validation
Run from the game root:
`node tests/arcade-claw-unit.cjs`
`node tests/inhabiting.cjs`
`node tests/argent-first-win.cjs`

Automated tests and an actual software-rendered scene check passed. Full manual browser playthrough remains to be completed.
