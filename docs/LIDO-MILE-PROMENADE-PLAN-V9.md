# The Nacre Promenade — version 9 plan (the promenade at grade, the first floor east of it, the Grand Stair, the East Extension)

**27 Dec 2026 · plan only · not built · drawn after Angel City build 1.** Working district name: The Nacre Promenade — 真珠回廊. This is the eighth pass on the two-level idea, made from the creator's notes of 27 Dec after seeing the Angel City build: the first floor should begin east after the Nacre Promenade; 16 m is still a good size for the first floor; the steps should begin down the walkway of Nacre Heights between the two rows of buildings; the Nacre Promenade running north to Black Sand Cove and Coonglove & Glass stays on level with Freeride Pier and the beach, with no elevation; some shops can have two floors later, designed when we get to each shop; building east of Angel City: the bay ends at x 111 and the side balustrades at x ±111.25 are ready for the next east extension. It does not change `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, `docs/LIDO-MILE-PROMENADE-PLAN.md`, version 1 (`docs/lido-mile-map.png`), the v2–v8 plans, or the game. Nothing is decided; the creator compares and chooses.

**Map for this document:** `docs/lido-mile-map-v9.png` (3950 × 9100 px, plan scale 4 px = 1 m, north up). Four panels in one frame (X −340…380 m, Y 0…664 m): **bottom floor** (y 0) on top, **first floor** (y +16.0 m) below it, the **vertical view** (section A–A′ at Y 330 and section C–C′ along the walkway at Y 592.24) and the new **East Extension zoom** (ground and first floor at 12 px = 1 m) at the bottom. Redraw with `python tools/make-promenade-v9.py` from the `coonglove-flip` folder (needs Pillow, the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`, and the unchanged `tools/make-promenade-v8.py` as its base).

> **Build status — 27 Dec 2026.** Angel City build 1 is in the game on the Nacre Heights slab, with Nacre Heights open to ride and to walk (see `docs/ANGEL-CITY-BUILD-1.md`). The full two-floor Nacre Promenade is not built yet, and nothing in this version 9 plan is built: there is no game code, data or test change. Creator answers that still stand: **N34** — keep the park open above +16.0 m; no balcony and no skybridge over the park now. **N35** — the skybridge is deferred to a later pass.
>
> **Build status — 28 Dec 2026: Build 1 is built.** `docs/PROMENADE-BUILD-1.md` and `promenade.js` now build the version 9 plan in the Freeride Pier room at grade, from the Angel City bay north to Black Sand Cove and the Coonglove & Glass gate: the 8 shop plots with name signs (plots only, shop design not built yet), boardwalk, lanes, back lane, Nacre Plaza, forecourt, Lido Beach, Tidal Lido, Grand Stair (80 risers, 40 m, +16 m) and overlook, East Court with six plots, and the first-floor plate at +16 m with the Lido Mile city, South Terrace, pool, Nacre East Terrace and South Gallery. Build 1 leaves the V-ramp duo, the ocean ledge, the Cove Bridge and the third shell pavilion (section 7) for build 2; the +16 m terraces except the stair-head overlook are visual and are seen from the overlook.

---

## 1. What the creator asked for on 27 Dec (eighth brief)

- “the first floor, i wanted that to begin east after the nacre promenade.”
- “i think 16 m is still a good size for the first floor but the steps should begin down the walkway of nacre heights between the two rows of buildings.”
- “i think the nacre promenade running to north up to the black sand cove and coonglove & glass should honestly stay on level with freeride pier and the beach, baby. that doesn't need to have any elevation.”
- “some of the shops can have two floors but we will add all that when we get to designing each individual shop.”
- “Building east of Angel City: the bay ends at x 111 and the side balustrades at x ±111.25 are ready for the next east extension.”
- “i think our best bet is to design the next extensions with the changes i am describing before implementing anything new.”

---

## 2. What changes from v8

| Piece | v8 | v9 |
| --- | --- | --- |
| Nacre Promenade | promenade deck at y 0 under the first-floor plate; the eight shops on the first floor at +16.0 m | **at grade (y 0), level with Freeride Pier, Nacre Heights and the beach, open to the sky**: boardwalk X 54–70 (16 m), eight shops X 70–102 (32 m), back lane X 102–110 (8 m), Y 36.74–510 |
| The eight shops | first floor X 70–102, +16.0 → +22.0 m; four two-room shops with upstairs at +20.2 m | **at grade X 70–102**, y 0 → +6.0 m roofs, single storey now; some may get a second storey later, designed one by one (N36) |
| First-floor plate | X 46–170, Y 36.74–510 (124 × 473.26 m = 58,684 m²); west balcony X 46–70 over the sand; undercroft under the shops | **X 110–170, Y 36.74–612.085 (60 × 575.35 m = 34,521 m², 3.45 ha)** on piles over the bay: begins at X 110, east of the promenade; no west balcony, no undercroft |
| Stair | in the Nacre Plaza lane, X 70–102, Y 260.64–267.36, head at X 102 | **the Grand Stair** on the Nacre Heights walkway axis (Y 592.24, between the two tower rows): foot X 107.34 → head X 147.34 at +16.0 m; 16.8 m wide, 80 risers × 0.2 m, 3 flights, landings +6.0 and +11.0 m, 40.0 m run |
| Forecourt | steps from the promenade south end up to Nacre Heights | **level with Nacre Heights (y 0)**: X 54–107.76, Y 510–518.32, no steps |
| South terrace | X 110–170, Y 381.94–510 | X 110–170, Y 381.94–518.635; the communal pool stays at X 120–148, Y 452–490 |
| East of Angel City | open air | **East Extension**: ground slab X 107.34–170, Y 518.635–612.085 on piles over the bay; East Court under the plate (6 future plots); Nacre East Terrace above (stair head, halo medallion, lamps, benches, palms, 2 future pavilion plots) |
| Stays as v8 | — | Tidal Lido curling wave, Flow Track, V-ramp duo, Barrel Bowl, Kelp House, Barrel Shell, Tidegate fan, Tide Lagoon, Xenoflora, Sunset Courts, Lido Beach, reflected Freeride Pier, Nacre Heights & Angel City build 1, Moon Basin Apartments, Lido Mile city X 114–169, Y 36.74–381.94, communal pool, Cove Bridge, observation deck |

**Area check:** v8 plate 124 × 473.26 m = 58,684 m² · v9 plate 60 × 575.345 m = 34,521 m² (−24,163 m²: the west balcony, the promenade strip and everything south of Y 510 go back to the bay and the wet beach) · East Extension ground slab +5,855.6 m² over the bay.

---

## 3. The Nacre Promenade at grade (y 0)

- **X 54–110, Y 36.74–510** (56 × 473.26 m = 26,502.6 m², 2.65 ha), all at y 0. North end at the cove south edge (Y 36.74) stays; open to the sky for the whole length.
- **Boardwalk X 54–70** (16 m, wood boards) with the seven lanes off it: the six 8 m shop lanes at Y 96–104, 152–160, 204–212, 320–328, 376–384 and 436–444, and the wide Nacre Plaza lane X 54–72 at Y 256–272 (no stair in it now).
- **Eight doubled shops X 70–102** (32 m deep), same spans, colours and quarters as v8, all at grade (single storey now, +6.0 m roofs):

| Shop | Kind | Quarter | Y span | Front |
| --- | --- | --- | --- | --- |
| 1 Second Bloom | Botanical Apothecary | Artisan | 44–96 | 52 m · one room |
| 2 Soft Circuit | Translucent Electronics | Artisan | 104–152 | 48 m · one room |
| 3 Common Frequency | Record & Listening Shop | Artisan | 160–204 | 44 m · one room |
| 4 Afterimage | The Archive of Ordinary Things | Artisan | 212–256 | 44 m · one room |
| 5 Little Ritual | Coastal Convenience | Coastal Pop | 272–320 | 48 m · front + rear room |
| 6 Unfinished Things | The Open Atelier | Coastal Pop | 328–376 | 48 m · front + rear room |
| 7 The Molting Room | Alternative Fashion & Modification | Coastal Pop | 384–436 | 52 m · front + rear room |
| 8 Pelagic Commons | The Ocean Window | Communal Waterfront | 444–500 | 56 m · front + rear room |

- **Back lane X 102–110** (8 m), paved, at y 0. The first-floor plate begins right behind it at X 110.
- **Second storeys later (N36).** Every shop is single storey in this plan. Some may get a second storey when each shop is designed: shops 5–8 already have a front and rear room and are the natural first candidates; shops 1–4 can take a rear stair or a small upper room at the back. On the sheet, section A–A′ shows the option as a dashed pink outline up to +10.0 m.
- **Nacre Plaza lane** X 54–72, Y 256–272 stays wide and open at grade; the v8 stair is gone.
- **Forecourt X 54–107.76, Y 510–518.32** is level (y 0): the promenade south end meets Nacre Heights with no steps.
- The free observation deck on the sand (X 44–54, Y 462–498) and its two dashed sight lines stay as v8.

---

## 4. The first floor (+16.0 m) begins at X 110

**Plate X 110–170, Y 36.74–612.085** — 60 m wide, 575.35 m long, 34,521 m² (3.45 ha), at +16.0 m on piles over the bay; the same height as v8. Columns on the X 110, X 140 and X 170 lines at Y 523, 537, 551, 565, 579 and 606.36 (East Court and slab), and column dots every 12 m along the plate edges at X 110 and X 170 from Y 44 to Y 608; a balustrade runs round the whole west, east and north edges and along the stair well.

| Part | X | Y | Size | Notes |
| --- | --- | --- | --- | --- |
| East gallery | 110–114 | 36.74–381.94 | 4 × 345.2 m | deck along the city with a rail over the bay; looks west over the Nacre Promenade at grade |
| Lido Mile city | 114–169 | 36.74–381.94 | 55 × 345.2 m | version 1 layout, unchanged from v8; gates G2..G7 on the west edge now open straight onto the east gallery and its rail |
| South terrace | 110–170 | 381.94–518.635 | 60 × 136.7 m | sun deck, loungers, 4 palms; looks south to Nacre Heights and west over the Freeride Pier park |
| Communal waterfront pool | 120–148 | 452–490 | 28 × 38 m | unchanged from v8; beside Pelagic Commons (Y 444–500) |
| Nacre East Terrace | 110–170 | 518.635–612.085 | 60 × 93.45 m | stair well, stair head, halo medallion, ring lamps, benches, palms, 2 future pavilion plots |
| Stair well (open) | 110–147.34 | 583.84–600.64 | 37.34 × 16.8 m | no plate above the Grand Stair |
| Stair head | 147.34–170 | 583.84–600.64 | 22.66 × 16.8 m | arrives at +16.0 m |
| South gallery | 110–170 | 600.64–612.085 | 60 × 11.445 m | along the south edge of the terrace, view over the shore and the bay |

- East of X 170 is open air in this plan (N39). The bottom floor below the plate (X 110–170, Y 36.74–518.635) is the bay; the Nacre Promenade below stays open to the sky and is only shown faint as the ground floor below.
- **Nacre East Terrace details:** halo medallion r 11 m at (136, 546) with 16 rays (gold and cyan) and a pearl centre; 8 ring lamps at r 13 m (angles k × 45° + 22.3°); 3 benches at Y 564.6 (X 126, 136, 146); 4 palms at (116, 556), (116, 579), (148, 556), (148, 580.5); 2 future pavilion plots X 152–168, Y 523–546 and Y 550–573 (16 × 23 m), to design later.

---

## 5. The Grand Stair (from the Nacre Heights walkway)

The Nacre Heights tile walkway (13.44 m wide, Y 585.52–598.96, axis Y 592.24 = park x −64) runs between the two tower rows. The stair begins on it at the bay end of the slab and climbs east into the first floor.

| Flight | X from → to | Plan run | Height | Risers |
| --- | --- | --- | --- | --- |
| Foot | 107.34 | — | 0.0 m | — |
| Flight 1 | 107.34 → 119.94 | 12.6 m | 0.0 → +6.0 m | 30 |
| Landing 1 | 119.94 → 123.14 | 3.2 m | +6.0 m | — |
| Flight 2 | 123.14 → 133.64 | 10.5 m | +6.0 → +11.0 m | 25 |
| Landing 2 | 133.64 → 136.84 | 3.2 m | +11.0 m | — |
| Flight 3 | 136.84 → 147.34 | 10.5 m | +11.0 → +16.0 m | 25 |
| Head | 147.34 | — | +16.0 m | — |

- **Total:** 80 risers × 0.2 m = 16.0 m rise · tread 0.42 m · run 40.0 m (30 × 0.42 + 3.2 + 25 × 0.42 + 3.2 + 25 × 0.42 = 40.0 m) · 21.8° average pitch.
- **Width 16.8 m:** Y 583.84–600.64, centred on the walkway axis Y 592.24. In park units: x −84..−44, z 431.0–526.2. The gap between the tower rows is 18.48 m (Y 583.0–601.48; Pearl Spire ends at Y 583.0, Opal Arms starts at Y 601.48), so the stair fits between the rows without touching a tower: 0.84 m clear each side. The stair overlaps the 13.44 m tile walkway by 1.68 m on each side.
- **Foot X 107.34:** the bay end (park z 431), just east of the ANGEL CITY arch (X 106.65, marquee 12.75–20.5 m, halo bar +28.0 m). The stair starts outside the arch, on the first metre of the new slab.
- **Balustrades** on both edges (gold, with newel posts at the foot); **handrail** 0.9 m above the steps; the flight and landing profiles are drawn in section C–C′ (panel 3) and the stair in plan in panel 4.
- **Stair well:** X 110–147.34, Y 583.84–600.64 has no floor above the stair; the stair head lands at X 147.34 on the East Terrace (X 147.34–170).

---

## 6. The East Extension (building east of Angel City)

- **Bay end:** Angel City build 1 stops at z 431 (park) → **X 107.34**. `CITY_END_X = 107.34`.
- **Side balustrades** at x ±111.25 continue east: **Y 518.635** (north side, x +111.25) and **Y 612.085** (south side, x −111.25) from X 107.34 to X 170. A straight end balustrade closes the slab at **X 170** for now, ready for the next east extension.
- **Ground slab X 107.34–170, Y 518.635–612.085** — 62.66 × 93.45 m = **5,855.6 m²**, at y 0 on piles over the bay (park units x ±111.25, z 431.0–580.2), with a 12 m pastel paving grid. West of X 107.34 the Angel City slab and the Nacre Heights tile avenue stay as built; the shore at the south-west corner of the slab stays on the sand.
- **Columns under the plate:** on the X 110, X 140 and X 170 lines at Y 523, 537, 551, 565, 579 and 606.36 (no column falls in the stair well).
- **East Court (y 0, under the plate):**

| Plot | X | Y | Size |
| --- | --- | --- | --- |
| 1 | 112–129 | 521–547 | 17 × 26 m |
| 2 | 131.5–148.5 | 521–547 | 17 × 26 m |
| 3 | 151–168 | 521–547 | 17 × 26 m |
| 4 | 112–129 | 551–577 | 17 × 26 m |
| 5 | 131.5–148.5 | 551–577 | 17 × 26 m |
| 6 | 151–168 | 551–577 | 17 × 26 m |

  - Centre aisle Y 547–551, and a clear ring: X 110–112, X 168–170, Y 518.635–521, Y 577–583.84. All six plots are kept low/open for now (single-storey pavilions or open stalls, to be designed one by one) because the plate and the East Terrace sit above them at +16.0 m. South gallery Y 600.64–612.085 (11.5 m wide) runs under the terrace's south edge; the stair head zone X 147.34–170, Y 583.84–600.64 stays open as the foot of the stair head.
- **Nacre East Terrace (first floor, +16.0 m):** as listed in section 4 — the stair well, the stair head, the halo medallion, the 8 ring lamps, the 3 benches, the 4 palms, the 2 future pavilion plots (X 152–168, Y 523–546 and 550–573), the south gallery, and a balustrade round the west, north, east and south edges and the stair well.

---

## 7. What stays from v8

- The curling-wave Tidal Lido (X −99…47, Y 300–480) around the Sunset Courts, the Flow Track, V-ramp duo, ocean ledge, Barrel Bowl, Boost Run with 9 boost pads, the Tide Lagoon with the floating stage, the Xenoflora beds and patches, and the three shell pavilions — including the Kelp House glasshouse (X −23…5, Y 303–333, 8.8 m).
- The reflected Freeride Pier, the park Lido beach at the west tip, Nacre Heights (six towers, gate at X 56.1, tile avenue) and Angel City build 1, Moon Basin Apartments (roof 15.96 m).
- Lido Mile city X 114–169, Y 36.74–381.94 (version 1, unchanged), the communal waterfront pool X 120–148, Y 452–490, the Cove Bridge, the observation deck, the eight shop names, kinds, colours and quarter palettes.
- N34: the park stays open above +16.0 m (the plate is not above any park square: it is at X 110–170, east of the park's east end X 54.84). N35: the skybridge stays deferred.

---

## 8. Questions for the creator

- **N36.** Is the promenade at grade right — boardwalk 16 m, the eight shops single storey at grade X 70–102, back lane 8 m, open to the sky — with a second storey added later shop by shop (shops 5–8 first)?
- **N37.** First-floor plate X 110–170, Y 36.74–612.085 (60 × 575.35 m, 3.45 ha) at +16.0 m, with a 4 m east gallery along the city: does the first floor begin at X 110, right behind the back lane?
- **N38.** Grand Stair: 16.8 m wide on the walkway axis Y 592.24, foot X 107.34 (east of the ANGEL CITY arch), 80 risers × 0.2 m, tread 0.42 m, flights 30 / 25 / 25, landings 3.2 m at +6.0 and +11.0 m, run 40.0 m, head X 147.34 — right size and place?
- **N39.** East Extension ground X 107.34–170, Y 518.635–612.085 (5,855.6 m²): is X 170 the right east end for now, with an end balustrade ready for the next extension?
- **N40.** East Court under the plate: 6 future plots 17 × 26 m, or keep the court open? East Terrace: 2 future pavilion plots at X 152–168, or more open terrace?
- Still open from v6–v8: N13, N15, N20, N22, N25, N28, N29, N30–N33 (the v8 answers N34 and N35 stand).

---

## 9. What this pass does not change

The game, the game data, the game tests, `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, `docs/LIDO-MILE-PROMENADE-PLAN.md`, version 1 (`docs/lido-mile-map.png`), the v2 plans, the v3 plans, the v4, v5, v6, v7 and v8 maps and documents, and `tools/make-promenade-v8.py` stay as they are. New in this pass: `docs/LIDO-MILE-PROMENADE-PLAN-V9.md` (this file), `docs/lido-mile-map-v9.png`, `tools/make-promenade-v9.py`, the updated `lido/index.html` (v9 block at the top; the side-by-side scrollboxes now show v9 next to version 1), a pointer in `docs/LIDO-MILE-PROMENADE-PLAN-V8.md`, a note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a note in `docs/LIDO-MILE-CITY-PLAN.md`, a note in `docs/LIDO-MILE-PROMENADE-PLAN.md`, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

---

*Design proposal only, 27 Dec 2026. WD. Built from the creator's eighth Nacre Promenade brief; measured pieces follow the game coordinates (Angel City build 1: bay x ±111, z 304..431, balustrades x ±111.25 / z 431.25). Version 1 and versions 2–8 stay unchanged.*