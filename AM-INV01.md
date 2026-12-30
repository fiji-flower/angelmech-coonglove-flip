# AM–INV01 — The Nacre Reliquary

Inventory portraits and collectible inspection, rebuilt around the actual 3D models.

## Three directions before the locked treatment

The review sheet is `docs/reliquary-directions.html`. It shows the same four specimens in all three directions using the real generated portraits.

- **A — Quiet Cabinet.** Flat petroleum tiles, object floating in a clear frame, small plain caption. Quietest, but carried and at-home plushies depend on the section heading alone and selection feedback is weak.
- **B — Nacre Vitrine (locked).** Transparent specimen portrait on a soft petroleum bloom, hairline frame, one quiet `Home` / `Carried` / `Held` badge, and a pearlescent chromatic rim only on hover, focus or selection. Inspection pairs the single live turntable with a serif specimen dossier and acquisition history.
- **C — Specimen Plate.** Museum catalogue grid with number, rules and italic serif captions. Strong editorial voice, but the extra chrome competes with the objects and slows scanning.

Direction B was the locked treatment at the time of AM–INV01. The inventory, inspect and plushie pages were later returned to their original quiet tiles; only the 3D studio icons for plushies were kept.

## Portrait pipeline

- `tools/build-reliquary-portraits.cjs` renders every portrait from the real model builder in `models.js` and the real Ghost Claw triangle meshes in `data/claw-plushies.js`. No generic symbols or unrelated illustrations are used.
- Static 256×256 transparent PNGs live in `assets/ui/reliquary/`: all five plushies plus the token, charm, tape, pink glass, meridian crystal, service key and signal receiver. The counter photograph remains the keepsake’s photo portrait.
- The shared studio view is orthographic and three-quarter, with one framing rule, soft key/fill light, restrained pearlescent rim and a soft contact shadow. This keeps apparent scale, angle and silhouette treatment consistent.
- Plushies use the full model normalized to 0.5 m. Saved Secret Plushie Lab recipes are matched from the same-origin nursery (`nacrevoid.ultimate-claw.nursery.v1`) or an explicit `plushieCustom` entry in the memory card. One shared recipe transform draws the saved look in both the studio portrait and the live turntable: fabric and ink overrides, patterns (plain, spots, leopard, stickers, stars) from the same seeded 128×64 textile bitmap, finishes (Nacre Velvet, Holographic Feral, Opal Vinyl, Microterminal Textile) with power and overlay, fangs, claws, chain, all twelve sigil motifs with region/scale/branch/thread settings, five halo palettes plus custom colour, bow, and the ribbon, antenna, fin and horn ear styles. Halo Fang and Trash Angel keep their native halos; Halo Fang already has native claws and chain. Live inspection bakes the recipe into sub-divided vertex colours on the cloned model, so the shared WebGL renderer stays unchanged. The portrait rasteriser samples the same pattern per pixel and applies the same optical finish. Saved sigil scale, surface flip, branch spacing and ear angle change the drawn result, and all of them are part of the portrait cache key. Ink still paints dark fabric when a plain pattern and fabric override are both saved. Static portraits remain the default for original finishes. No inventory slot owns a live animated 3D renderer.
- Custom portraits render one at a time off the inventory-open path. Cards open at once with the base or cached portrait, then swap in the finished data URL from the shared cache. A failed custom render logs a warning and keeps the base image. The room keeps the original physical prize mesh.

## Inventory and inspection

- The inventory, inspect and plushie pages use their original quiet layout again: the **Fiji’s pocket / Inventory** panel with the original tile grid, the classic turntable inspect view, and the flat **Fiji’s plushies** list with Hold / Put in pocket actions. The AM–INV01 card groups, badges, specimen dossier panel and CSS block were removed.
- Only plushies use the 3D studio portrait icons from `assets/ui/reliquary/` so they match the other collectibles’ photo-style icons. Every other collectible keeps its original icon from `assets/ui/`.
- Live plushie inspection still applies the saved Secret Plushie Lab recipe through `Reliquary.customizeRoot`, with full drag / WASD / arrow rotation, wheel and button zoom, reset and the angle/zoom meter.
- Acquisition metadata (`state.acquired`) and the `Reliquary` helpers (portrait pipeline, saved recipe matching, facts, history, location labels) remain in the data layer. Older saves remain valid and show `Date not recorded` when an acquisition date is missing.
- `memory.js` restores `acquired` and optional `plushieCustom` entries while sanitizing them; cards without either load exactly as before.

## Plushie display, sigils and cat box

- Plushies can be displayed on the bed and on every movable furniture piece: vanity, quiet cabinet, sofa, pearl table, CRT stereo, shared shelf and bedside table. The built-in wall shelf with the pink glass flower and the window garden (plants) are excluded. Old saves that placed plushies on the old flower-shelf position migrate to the shared shelf, and overflow moves to another piece with room.
- Plushie sigils are cropped to the sampled plush surface and split at silhouette gaps or large depth jumps. Every ribbon vertex stays within about 3 mm of the body on the tested default wrap, and under 1 cm even at the largest scale and branch settings, with a tiny flush relief. Wrap designs read as painted-on tattoos instead of protruding ribbons.
- The bed sitting command is offered from the foot, left and right sides only; the headboard side under the flower shelf stays empty, including in moved or rotated room layouts, and getting up from a top seat never lands in the shelf zone. The pink glass flower keeps the first prompt while Fiji is in its stand-off range, so its looking moments still play and save. The plushie preview card finishes the house visit first, so the flower prompt also works on the shared preview link.
- The keepsake box keeps its black shell, now with pastel rainbow accents (pink, mint, lilac, gold and soft blue). It sits on the low shared shelf by the vanity, follows that shelf when the room layout moves, and its front face shows the katakana 「ネコ」 in pastel rainbow bands from a baked 64×32 pixel bitmap.

## Layout, input and motion

- The restored inventory uses the original responsive tile grid and the original inspect stage layout. The keepsake box canvas label now reads "Open black cat keepsake box in the room".
- Cards are real buttons; controls have accessible names; the canvas is keyboard-operable. Reduced motion is respected by the existing UI.

## Checks

- `NODE_PATH="$TEMP/am-testdeps/node_modules" node tools/build-reliquary-portraits.cjs` regenerates all twelve portraits.
- `NODE_PATH="$TEMP/am-testdeps/node_modules" node tests/reliquary-unit.cjs` covers portraits, saved recipe matching, patterns and finishes in portrait and live vertex baking, added halo/bow/antenna/fin/horn/fang/claw/chain/sigil geometry, sensitivity to sigil scale/flip/spacing and ear angle, cache-key invalidation, plain-pattern ink overrides, native Halo Fang parts, the Applied row, async queue return, home/carried grouping, acquisition history, memory round-trip and model cache isolation.
- `tests/inhabiting.cjs` covers display reachability and placement on every movable furniture piece, exclusion of the flower shelf and plants, slot migration, cat box shelf placement, shelf-following pose, pastel palette, absence of neon and lettering; `tests/cg-exp01-unit.cjs` covers the three-side bed command, clear flower shelf, flower prompt priority, right-side bed seat and get-up point; `tests/reliquary-unit.cjs` covers sigil cropping, flush 3D surface distance, portraits, recipes and memory round-trip.
- Headless Chrome with SwiftShader WebGL confirmed the restored inventory style with 3D plushie icons only, the old plushie inspect stage, the flat plushies list, the right-side bed prompt and seated state, and clean console/page output. Standalone WebGL renders confirmed the sigil wrap stays flush and the cat box shows a black shell with pastel rainbow accents and 「ネコ」 on the low shared shelf.
- `tests/rc24-controls-unit.cjs` stops at its pre-existing stale camera assertion (`const near=.055,far=360`) after earlier RC24 checks pass; this change does not touch `engine.js`.
