# The Nacre Promenade — version 8 plan (real park metres, clearance view for the +16.0 m first floor)

**27 Dec 2026 · plan only · not built · drawn on top of the real game coordinates.** Working district name: The Nacre Promenade — 真珠回廊. This is the seventh pass on the two-level idea, made from the creator's notes of 27 Dec after seeing v7: refer to Freeride Pier's current measurements, check that the +16.0 m first floor gives clearance over the park, and draw a vertical view for it. It corrects the park heights to real metres (park unit × 0.42 m) and adds a fourth panel, the clearance view. It does not change `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, version 1 (`docs/lido-mile-map.png`), the v2–v7 plans, or the game. Nothing is decided; the creator compares and chooses.

**Map for this document:** `docs/lido-mile-map-v8.png` (3950 × 8340 px, plan scale 4 px = 1 m, north up). Four panels in one frame (X −340…380 m, Y 0…664 m): **bottom floor** (y 0) on top, **first floor** (y +16.0 m) below, the **vertical view** (sections A–A′ and B–B′) of v7, and the new **clearance view** at the bottom. Redraw with `python tools/make-promenade-v8.py` from the `coonglove-flip` folder (needs Pillow and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`).

> **Build status — 27 Dec 2026.** The creator approved this plan and build 1 is now in the game: Angel City on the Nacre Heights slab, with Nacre Heights open to ride and to walk (see `docs/ANGEL-CITY-BUILD-1.md`). The full two-floor Nacre Promenade in this plan is not built yet. Creator answers: **N34** — keep the park open above +16.0 m; no balcony and no skybridge over the park now. **N35** — the skybridge is deferred to a later pass.

> **Version 9 pointer (27 Dec 2026, eighth brief).** The builder's notes of 27 Dec change the plan in three places: the Nacre Promenade and its eight shops stay at grade (y 0), the +16.0 m first floor begins east of it at X 110, the Grand Stair begins on the Nacre Heights walkway between the two tower rows (foot X 107.34 → head X 147.34), and the East Extension grows east of Angel City. See `docs/LIDO-MILE-PROMENADE-PLAN-V9.md` and `docs/lido-mile-map-v9.png`. This v8 document and its map stay unchanged for comparison.

---

## 1. What the creator asked for on 27 Dec (seventh brief)

- “Push this for now on the webpage that you created today. That looks awesome.”
- “Refer to the Freeride Pier's current measurements and make sure the 16.0 m height gives clearance where we need it.”
- “Go ahead and make the vertical for that so I can see what we are working with, please.”
- “A glass house in a mini skatepark is wild.” — the Kelp House glasshouse stays.

---

## 2. Real park metres: the scale and the correction

Freeride Pier data (`mobility/rooftop-course.js`, read-only) gives heights in park units. One park unit is **0.42 m** (`PARK_SCALE`; the lifeguard cabin 5.52 units ≈ 2.3 m gives the same scale). The coast room, the Nacre Heights towers and Moon Basin Apartments already used real metres. Version 6 and version 7 printed the park roof heights in park units and called them metres. Version 8 corrects them on every panel.

| Piece | Park data | v6 / v7 label | Real height (v8) |
| --- | --- | --- | --- |
| Signal Spire roof | 20.6 u | +20.6 m | **8.65 m** |
| Pirate TV roof | 18.6 u | +18.6 m | **7.81 m** |
| Slush House roof | 18.6 u | +18.6 m | **7.81 m** |
| Dreampunk Relay roof | 18.6 u | +18.6 m | **7.81 m** |
| Lido lifeguard tower | 21.0 u | +21.0 m | **8.82 m** |
| Lido opal pavilion deck | 8.6 u | +8.6 m | **3.61 m** |
| Lido opal pavilion colonnade | 16.8 u | +16.8 m | **7.06 m** |
| Motel Nacre roof | 7.0 u | +7.0 m | **2.94 m** |
| Rooftop deck | 7.2 u | +7.2 m | **3.02 m** |
| Moonspire terrace, bridge, overlook | 9.0 u | +9.0 m | **3.78 m** |
| Lantern balcony, Tideglass annex | 8.2 u | +8.2 m | **3.44 m** |
| Slush House sky rail | 19.6 u | +19.6 m | **8.23 m** |
| Tidal ridge hill | 11.0 u | — | **4.62 m** |
| Breakwater descent hill | 17.0 u | — | **7.14 m** |
| Lantern rolling street hill | 6.0 u | — | **2.52 m** |
| Nacre Riviera west bombing hill | 23.0 u | — | **9.66 m** |
| Nacre Riviera east bombing hill | 21.0 u | — | **8.82 m** |
| Lido beach dunes | 4.6 / 4.4 u | — | **1.93 / 1.85 m** |
| Nacre Heights gate | 15.0 u | — | **6.30 m** |
| Nacre Heights towers | 38–64 u | 15.96–26.88 m | **15.96–26.88 m** (unchanged) |
| Moon Basin Apartments roof | 38.0 u | +16.0 m | **15.96 m ≈ +16.0 m** |
| Moon Basin Apartments lobby ceiling | 13.2 u | — | **5.54 m** |

Bowls and ramps were already in metres: main bowl 4.62–7.25 m deep, clover 4.83–5.67, square 4.62, serpentine 3.95–4.28, pearl 3.99–4.20; ramps Lido launch 2.35 m (lip 2.31), Moonspire 1.93 (lip 1.89), Lantern 1.76 (lip 1.89), Freestyle 1.26 (lip 1.68), original 1.18 (lip 1.47); deck posts 0.36 m.

---

## 3. Clearance check: does +16.0 m clear the park?

**Yes. Nothing in Freeride Pier reaches +16.0 m.** The tallest piece is the Nacre Riviera west bombing hill: 23 u = 9.66 m, at plan X −216.5…−178.7, Y 593.1–609.0. It gives 6.34 m of clear air below the first floor.

| Piece (tallest first) | Real height | Clear below +16.0 m | Plan X (m) | Plan Y (m) |
| --- | --- | --- | --- | --- |
| Nacre Riviera west bombing hill | 9.66 m | **6.34 m** | −216.5…−178.7 | 593.1–609.0 |
| Nacre Riviera east bombing hill | 8.82 m | **7.18 m** | −214.0…−178.7 | 520.8–538.5 |
| Lido lifeguard tower | 8.82 m | **7.18 m** | −278.6…−273.6 | 553.6–558.6 |
| Signal Spire roof | 8.65 m | **7.35 m** | −125.8…−92.2 | 520.0–523.4 |
| Slush House sky rail | 8.23 m | **7.77 m** | −67.0…−36.7 | 528.4–558.6 |
| Slush House roof | 7.81 m | **8.19 m** | −67.0…−36.7 | 528.4–558.6 |
| Pirate TV roof | 7.81 m | **8.19 m** | −90.5…−60.2 | 551.9–582.2 |
| Dreampunk Relay roof | 7.81 m | **8.19 m** | 20.4–52.3 | 520.0–529.2 |
| Breakwater descent hill | 7.14 m | **8.86 m** | −121.6…−67.8 | 590.6–605.7 |
| Lido opal pavilion colonnade | 7.06 m | **8.94 m** | −285.4…−274.4 | 531.8–547.7 |
| Nacre Heights gate | 6.30 m | **9.70 m** | 56.1 | 578.4–606.1 |

Everything else in the park is lower: Tidal ridge 4.62 m (11.38 m clear), Moonspire terrace, bridge and overlook 3.78 m, opal pavilion deck 3.61 m, Tideglass annex and Lantern balcony 3.44 m, rooftop deck 3.02 m, Motel Nacre 2.94 m, Lantern rolling street 2.52 m, dunes 1.93 and 1.85 m.

---

## 4. Where the first floor sits

- The first-floor plate is plan X 46–170 and ends at Y 510. The park north gates G2..G7 sit at Y 520, 10 m further south. **No part of the first floor is above the park**; the whole 90.72 × 346.92 m block is open to the sky.
- The nearest piece to the plate is Dreampunk Relay (X 20.4–52.3, Y 520.0–529.2, roof 7.81 m). It overlaps the plate in X (46–52.3) but not in Y: 10 m north of the plate at its closest point, and its roof is 8.19 m below the floor.
- Moon Basin Apartments roof: 38 u = 15.96 m, 4 cm below the first floor and flush with it. The apartments (Y 611.6–621.6) and Nacre Heights (Y 518.3–612.4) stand outside the park on the same deck.
- The Nacre Heights towers rise above +16.0 m: Angelwing 15.96 m, Opal Arms 19.32, Moon Row 21.00, Tide Court 22.68, Nacre Tower 25.20, Pearl Spire 26.88 m. They are the only real pieces taller than the first floor.

---

## 5. The new clearance view (panel 4)

Panel 4 of `docs/lido-mile-map-v8.png` (y 7028–8208 px) holds three parts:

- **North-looking elevation** (X −300…180 m far→near, 5.79 px = 1 m wide, 18 px = 1 m high). Moon Basin Apartments and Nacre Heights at the back, Freeride Pier in front. The +16.0 m first floor is a gold dashed line; the first-floor plate (X 46–170, 15.2–16.0 m) is a thin dashed band. Three arrows and tags show the clearance above the west hill (6.34 m), the lifeguard tower (7.18 m) and Dreampunk Relay (8.19 m); a fourth tag shows the apartments roof flush with the floor.
- **Height ladder** below the elevation: 18 bars, one for every real piece from Pearl Spire (26.88 m) to the Nacre Heights gate (6.30 m), with a gold tick at 16.0 m. A caption gives the bowls, ramps and the correction.
- **Notes column** at the right: the answer, the vertical view, the correction table and questions N34–N35.

---

## 6. What stays from v7 and v6

- The curling-wave Tidal Lido (X −99…47, Y 300–480) around the Sunset Courts, the Flow Track, V-ramp duo, ocean ledge, Barrel Bowl, Boost Run with 9 boost pads, the Tide Lagoon with the floating stage, the Xenoflora beds and patches, and the three shell pavilions — including **the Kelp House glasshouse** (X −23…5, Y 303–333, 8.8 m) in the mini skatepark.
- The vertical view (panel 3, sections A–A′ and B–B′) and both plans, with only the park height labels corrected.
- The reflected Freeride Pier, Nacre Heights, Moon Basin Apartments, the first-floor shops, the pool and Lido Mile city.

---

## 7. Questions for the creator

- **N34.** The +16.0 m first floor gives 6.34 m of clear air or more over the whole park. Keep the park fully open above, or add a balcony or skybridge from the first floor out over the park?
- **N35.** A skybridge from the south terrace (Y 510, +16.0 m) to the Moon Basin Apartments roof (Y 611.6, 15.96 m) would be level and 101.6 m long, over the park east side (at Dreampunk Relay 8.19 m below). Build it?
- **Answer (27 Dec 2026):** N34 — keep the park open above +16.0 m. No balcony and no skybridge over the park now.
- **Answer (27 Dec 2026):** N35 — the skybridge is deferred to a later pass, after Angel City build 1 is in place.
- Still open from v6 and v7: N13, N15, N20, N22, N25, N28, N29, N30–N33.

---

## 8. What this pass does not change

The game, the game data, the game tests, `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, version 1 (`docs/lido-mile-map.png`), the v2 plans, the v3 plans, the v4, v5, v6 and v7 maps and documents stay as they are. New in this pass: `docs/LIDO-MILE-PROMENADE-PLAN-V8.md` (this file), `docs/lido-mile-map-v8.png`, `tools/make-promenade-v8.py`, the updated `lido/index.html` (v8 block, and the side-by-side scrollboxes now show v8 next to version 1), a pointer in `docs/LIDO-MILE-PROMENADE-PLAN-V7.md`, a note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a note in `docs/LIDO-MILE-CITY-PLAN.md` section 4, a note in `docs/LIDO-MILE-PROMENADE-PLAN.md`, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

---

*Design proposal only, 27 Dec 2026. WD. Built from the creator's seventh Nacre Promenade brief; measured pieces follow the game coordinates. Version 1 stays unchanged.*
