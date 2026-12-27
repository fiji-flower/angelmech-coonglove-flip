# Angel City build 1 — Nacre Heights opens (27 Dec 2026)

**Status: built (ground floor start only).** This document records what Angel City build 1 adds to Freeride Pier, how it follows the approved v8 Nacre Promenade plan (`docs/LIDO-MILE-PROMENADE-PLAN-V8.md`), and what is **not built yet**. Real metres in this document use the v8 scale: one park unit = 0.42 m (`PARK_SCALE`).

---

## 1. Creator answers

- **N34 — keep the park open above +16.0 m.** There is no balcony and no skybridge over the park now.
- **N35 — the skybridge is deferred.** The level skybridge from the south terrace (Y 510, +16.0 m) to the Moon Basin Apartments roof (Y 611.6, 15.96 m) waits for a later pass, after this build.
- Scope of this pass: "Angel City build 1" — open Nacre Heights as playable ground for the ride and on foot, with real collision, and add the retrofuturist angelic landmark decor on the city slab. The full v8 two-floor town is not built in this pass (see section 7).

---

## 2. Opening Nacre Heights (the invisible wall is gone)

| Piece | Where | Change |
| --- | --- | --- |
| Static park record | `mobility/rooftop-course.js` | `C.bounds = {x: 108, z0: -520, z1: 306}` is unchanged. |
| Play bay | `nacreHeights.play` | New: `{x0: -111, x1: 111, z0: 304, z1: 431}` (x ±46.6 m, z 304..431 = plan Y 549.4..612.8 old park units × 0.42). |
| Ride clamp | `mobility/integration.js`, `step()` | North of z 304 the bay limits apply: x −110..110, z up to 430 (one unit inside the bay). The park limits and the Moon Basin hotel bay (z 170..302, west to −131.5) stay south of z 304. |
| On-foot walk | `freerideWalk()` | Allows the park (0.5 margin) and the bay (x ±110.5, z 304..430.5); bowls and the Nacre solids (0.6 expanded) and round posts (radius + 0.6) block her inside the bay. |
| Room bounds | `D.rooms.freeride` | `[-111 × PARK_SCALE, 111 × PARK_SCALE, -520 × PARK_SCALE, 431 × PARK_SCALE]` (metres: x ±46.62, z −218.4..181.02); sub label `Coastal mobility court · Angel City`. |
| Terrain | `terrainBase()` | For x −113..113, z 304..433: flat ground at height 0, `nacreColliders` attached, name `Nacre Heights avenue` (x −80..−48) or `Angel City plaza`. South of z 304 nothing changes (`Standard deck` etc.). |
| Route | `routes`, `starts.heights` | New route **Angel City avenue** (`heights`), start x −64, z 320, yaw 0; the pad sits at the start and faces north (yaw + π). |

The park deck ends at z 306 and the city slab covers z 304..432, so the seam is closed. Riding north from the park across z 304 opens the bay at once; riding south from the bay into the park and the hotel bay behaves as before.

---

## 3. Colliders (`nacreColliders`)

The new list lives in `mobility/rooftop-course.js` (also `nacreHeights.angelColliders` and `RooftopCourse.nacreColliders`). `nacreHeights.colliders` stays the Moon Basin lobby list (`hotelColliders`). Totals: **17 solids, 33 round posts**. Round posts store the drawn radius; hoverboard physics adds the 0.42 rider radius. Units are park units in riding space.

| Kind | Name | Footprint / centre | Height (y) |
| --- | --- | --- | --- |
| Solid | Six skyline towers | Opal Arms −112..−86 / 314..348; Angelwing −42..−16 / 312..344; Nacre Tower −114..−88 / 360..392; Moon Row −42..−16 / 356..386; Tide Court −112..−88 / 404..432; Pearl Spire −42..−16 / 398..428 | 0..roof (46, 38, 60, 50, 54, 64) |
| Solid | Nacre Heights gate column (×2) | x −98.7..−95.3 and −32.7..−29.3, z 307.3..310.7 | 0..12 |
| Solid | Avenue planter (×4) | x −85.2..−83.2 and −46..−44, z 319.5..321.5 and 375.5..377.5 | 0..1.16 |
| Solid | Seraph plinth | x 42..54, z 360..372 (square around the 6.0-radius base drum) | 0..0.9 |
| Solid | Sky Circle bench (×4) | (48, 352.2) 3.2 × 0.8; (48, 379.8) 3.2 × 0.8; (34.2, 366) 0.8 × 3.2; (61.8, 366) 0.8 × 3.2 | 0..0.85 |
| Round | Avenue lamp (×8) | x −82.6 and −45.4, z 326, 354, 382, 410, r 0.22 | 0..4.2 |
| Round | Nacre palm (×14) | ten avenue palms (z 316..426) and four Sky Circle corner palms (32, 350), (64, 350), (32, 382), (64, 382), r 0.52 | 0..trunk |
| Round | ANGEL CITY arch column (×2) | (−82.4, 428.4) and (−45.6, 428.4), r 1.25 | 0..21 |
| Round | Seraph spire (×1) | (48, 366), r 1.9 | 0.9..40.6 |
| Round | Sky Circle lamp (×8) | radius 10.4 around (48, 366), angles k × π/4 + 0.39, r 0.24 | 0..4.8 |

The eight ring lamps (`angelCity.ringLamps`) are computed in the course data at radius 10.4, angles k × π/4 + 0.39.

---

## 4. The retrofuturist angel quarter

All of it is decor in `decorateHeights()` (`mobility/integration.js`), built inside the 1.5× park wrapper at 0.28 m per unit.

### ANGEL CITY arch (over the avenue, z 428.4)

- Two 8-block pylons at x −82.4 and −45.6: blocks 3.4 wide × 2.52 high × 2.6 deep, centres y 1.3 + k × 2.6 (top 20.8). Blocks alternate the six pastel colours with a chrome-tile band every third block, with pale pink seam tubes and pink / cyan inner neon tubes.
- Chrome capitals at y 20.95, a diamond beacon at y 21.75 and two pearl lights at x ±0.92 on each pylon (beacons and lanterns bob with time and hold still under reduced motion).
- Tile marquee cabinet 29.7 × 7.9 × 0.7 at z 428.75, centre y 16.6; the painted board `angel-city-arch` is 28.8 × 7.2 at y 16.6, art at z 428.37, rotation π, facing south toward the park. Pink pilaster tubes sit at x −80.68 and −47.32, a cyan tube at y 20.5 and a gold tube at y 12.75; three pearl lights sit on the top tube.
- Seven-ray gold sunburst crown around a pearl sun at y 21.4 (sunL 2.6; rays at 90° + k × 0.38 rad, k −3..3).
- Tilted gold halo at y 28.0, radius 4.9: gold tube 0.3, hot inner ring 4.35, thin pink outer ring 5.6, four orbiting pearls, spin 0.34, tilt 0.16, flat axis ('y').
- Twin 8-feather wings rooted at x −80.9 and −47.1, y 20.3, z 426.95 (in front of the pylon faces): angles 82, 72, 62, 52, 42, 32, 22, 12°; lengths 5.6, 7.2, 8.4, 9.4, 10.0, 9.6, 8.4, 6.2; cream, gold and pink feather colours with a gold quill, on a gold shoulder boss.

### Halo Court medallion (under the arch)

Centre (−64, 418.5), radius 8.2: indigo outer disc 8.2, mid disc 5.3, pink pearl centre 1.7, a gold ring at radius 7.95 and 16 alternating gold and cyan rays from radius 5.41 to 7.38 / 8.08.

### Sky Circle plaza (centre 48, 366)

Indigo discs 12.7, 8.5 and 4.4; a cyan ring at radius 12.45 and a pink ring at 6.7; 32 sunburst rays from radius 6.9 to 12.2 / 10.2 / 8.9 / 10.2 (alternating gold and lilac); a gold sun dome (1.75 radius, then 0.9); 12 floating sparkles at radius 8.0 / 9.4 that bob as lanterns. Circle radius 10.6 is the `seraph.r` record.

### Seraph (centre 48, 366)

- Stepped plinth: three drums of radius 6.0, 5.2 and 4.4 (heights 0.36, 0.28, 0.26; top 0.91) with a chrome cap at y 0.9. In real metres the plinth is about 0.38 m high.
- Four-segment octagonal spire from y 0.9 to 39.8 (radii 1.9 → 1.7 → 1.45 → 1.15 → 0.5; segment joints at 12.4, 22.9, 32.4) in pastel tile, chrome bands at 0.98, 12.4, 22.9 and 32.4, lit windows on four faces, pink and cyan neon seams on the south corners, and a gold ball crown at y 40.05 and 40.62 (top 40.62 = 17.06 m).
- Twin 8-feather wings rooted at x 46.9 and 49.1, y 15.6: angles 80, 70, 60, 50, 40, 30, 20, 10°; lengths 5.4, 7.0, 8.2, 9.2, 9.8, 9.4, 8.2, 6.0.
- Upright halo at y 33.6 (14.11 m), radius 7.4: gold tube 0.3, hot inner ring 6.7, thin pink outer ring 8.12, four orbiting pearls; spin 0.42, tilt 0.16, axis 'z'.

### Halo ring lamps, benches, balustrades, grid, water, palms

- Eight halo ring lamps at radius 10.4, angles k × π/4 + 0.39: a 4.1-tall pole, chrome collar, a 4.6-long cross arm along z at y 4.18, a top pearl globe at y 4.55 and two hanging pearl globes at z ±2.3 (y 3.62). All 24 globes bob as lanterns.
- Four Sky Circle benches at (48, 352.2), (48, 379.8), (34.2, 366) and (61.8, 366): pastel seat, chrome rail, gold back and two pearl studs.
- North balustrade at z 431.25: 37 posts from x −108 to 108 every 6 units (2.0 high, pearl caps), gold top tube at y 1.96, lilac mid tube at y 1.08. Side balustrades at x ±111.25: posts from z 306 to 430 every 6.2 units, top and mid tubes from z 304.5 to 431.25, and a corner post at z 431.25.
- Pastel 12-unit plot grid on the east half: beams at y 0.045 along x −12..108 (step 12) and z 308..428 (step 12).
- North sea strip: 928 wide × 145 deep in park units (389.8 m × 60.9 m), centred z 447.5, top y −0.6233 park (the Freeride room sea level: its water box top is −0.935 build units, and the 1.5 wrapper makes that −0.6233 park units), same water colour and glow as the park sea; it closes the water from park z 375 to 520 at the same level as the rest of the sea, under the moved horizon blocks (the blocks keep their original clearance over the water).
- Four new palms at the Sky Circle corners (32, 350), (64, 350), (32, 382) and (64, 382) join `H.palms` (seeds 65–68; 46 palms).
- The twelve dark horizon blocks (old row at park z ≈ 352) moved north across the water to park z ≈ 470..499, because the old row stood inside Angel City.

---

## 5. Halos and the ANGEL CITY board

- `dyn.halos` has 8 entries `{g, s, base, tilt, spin, axis}`: six tower-crown halos (radius 2.9 at y h + 4.55, spin 0.5 + ti × 0.09) and the arch halo are flat ('y'); the Seraph halo is upright ('z'). Live: flat halos set `g.r[0] = tilt`, `g.r[1] = base + t × spin`, `s.r[1] = −t × (spin × 1.7 + 0.35)`; the upright halo sets `g.r[0] = tilt`, `g.r[1] = base`, `s.r[2] = t × spin`. Reduced motion holds `g.r = [tilt, base, 0]`, `s.r[1] = 0`, `s.r[2] = 0`.
- `halos: 8` is added to the `decorateHeights` return.
- `mobility/sign-art.js` defines `def('angel-city-arch', 1024, 256, ... hgCompose(..., 'ANGEL CITY'))`: the same calm 54 s sun cycle, reflective chrome marquee and `ANGEL CITY` title. `decorateHeights.animate` adds `G.paintArt('angel-city-arch', 0, true)` (held frame) and `G.paintArt('angel-city-arch', t, false)` (live, 14 Hz throttle with the gate and apartments boards). Painted boards: 36 on 48 planes.

---

## 6. Field map, tests and files

- `fieldmap.js`: in the Freeride Pier block, draws the Angel City avenue tint, the six tower footprints, the Sky Circle ring and the arch marker from `C.nacreHeights`.
- `tests/rc24-controls-unit.cjs`: 68 PASS lines. New block 2r-angel covers the play bay, room bounds and sub label, terrain names and collider lists, on-foot walk inside and around the bay, the ride from z 250 through the gateway at z 309 to the bay clamp at z 430, the ride back south, stops at a gate column, Opal Arms and the Seraph plinth, the east clamp at x 110, the route / start / pad, halos live and still, the `angel-city-arch` board and its `hgCompose` definition, the field map, this document and the README / RC24 doc / v8 notes. Existing checks updated where the counts or paint order changed: 2g room bounds, 2t (36 boards on 48 planes), 2w live paint order, and the 2r gate message (the park record stays at z 306; the play bay opens the slab).
- Files changed: `mobility/rooftop-course.js`, `mobility/integration.js`, `mobility/sign-art.js`, `fieldmap.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`, `docs/LIDO-MILE-PROMENADE-PLAN-V8.md` (build status and N34 / N35 answers only), and this file. Earlier plan documents are unchanged. `coonglove-flip.zip` is rebuilt.
- Viewed in the local browser preview (1600×900, still frames): the heights route mounted at the avenue start (HUD sub label `Coastal mobility court · Angel City`, terrain zone `Nacre Heights avenue`), the pastel avenue with its palms, lamps, planters and balustrades, the scrolling ANGEL CITY marquee and sun crown over the Halo Court medallion, and the Sky Circle with the Seraph spire and its upright feather halo, ring lamps, benches and palms. Not viewed in motion: continuous walking into the bay, the live halo spin and a full ride under the arch (the preview tab pauses animation while it is not in front). Note: from about 30 m the on-foot Freeride camera crops the top of the Seraph halo at the frame edge (existing walk camera pitch).

---

## 7. What is not built yet

- The rest of the v8 two-floor Nacre Promenade: the +16.0 m first floor plate (X 46–170, Y 0–510 in plan metres), the first-floor shops, the pool, the second-level town blocks and the towers behind them.
- The skybridge from the south terrace to the Moon Basin Apartments roof (N35): deferred to a later pass. The park stays fully open above +16.0 m (N34).
- Building east of Angel City: the bay ends at x 111 and the side balustrades at x ±111.25 are ready for the next east extension.
