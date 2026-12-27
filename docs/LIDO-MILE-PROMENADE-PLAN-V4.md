# The Nacre Promenade — version 4 plan (the two floors, shops on top)

**26 Dec 2026 · plan only · not built · drawn from the real game coordinates.** Working district name: The Nacre Promenade — 真珠回廊. This is the third pass on the two-level idea, made from the creator's notes of 26 Dec after seeing v3b. It follows plan B (v3b) and turns it. It does not change `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, version 1 (`docs/lido-mile-map.png`), the v2 plans or the v3 plans, or the game. Nothing is decided; the creator compares and chooses.

**Later, 27 Dec 2026 (fourth brief):** the creator wanted a wider beach with the Tidal Lido and Sunset Courts on the sand and the park on a sand peninsula, so see `docs/LIDO-MILE-PROMENADE-PLAN-V5.md` and `docs/lido-mile-map-v5.png`. The v4 plan and map stay unchanged.

**Map for this document:** `docs/lido-mile-map-v4.png` (2920 × 6340 px, plan scale 5 px = 1 m, north up). Two plans in one frame (X 0–380 m, Y 0–640 m): **bottom floor** (y 0) on top, **top floor** (y +12.0 m) below. Redraw with `python tools/make-promenade-v4.py` from the `coonglove-flip` folder (needs Pillow and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`).

---

## 1. What the creator asked for on 26 Dec (third brief)

- v3b is closer to the vision. Turn it 180° from there. Keep Moon Basin Apartments in the same spot at the beginning of the pier.
- Put the shops on the top floor behind the Nacre Promenade, and the staircase leads there.
- Lido Beach and Nacre Riviera will be closer to the shore on the west.
- Dreampunk Relay (spelled “dreaampunk relay” in the note) will be south-east.
- Lido Mile will be on the top floor, east of everything, running south and north.
- The creator will answer the open questions once the visions line up.

## 2. What changed from v3b

| Piece | v3b | v4 |
| --- | --- | --- |
| Freeride Pier | turned 90°: old Lido shore east, old east edge (gates) north | turned 180°: old Lido shore west (X 30–66), old east edge (gates) south (Y 610.7) |
| Shops (×2) | ground floor, X 70–102 | top floor +12.0 m behind the promenade, X 70–102 |
| Ground floor under the shops | shop row | open deck under the shops (bays tinted, numbers kept) |
| Stair and Nacre Heights | block X 114–163.56, Y 396–504.36 | same spot; the stair now leads to the shops and Lido Mile |
| Moon Basin Apartments | X 114–124.08, Y 454.9–504.36 | same spot |
| Lido Beach | sand between promenade and shore | same sand, plus **Nacre Riviera**: a 7 m pale terrace ribbon along the shore, Y 150–400 |
| Lido Mile city | first-floor mini panel in the plan | top floor, X 114–169, Y 36.74–381.94, running north–south |
| Tidal Lido (v3) | west beach, X 14–50, Y 388–458 | dropped (it was my idea, not from a brief) |
| Dreampunk Relay | — | new zone, ground floor, south-east, X 182–368, Y 404–514 |

## 3. Bottom floor (y 0), north up, same frame

**Measured, not moved (true coordinates):**

- Coast room (`coast-geometry.js`, X = x east, Y = z south): Coastal Alley x 0–3.4, z 10.4–17.0; East Pier · Sticky Ghosts Arcade x 3.435–26, z 10.375–17.045 (22.57 × 6.67 m); Eastern Pier deck 1 x 26–51.33, z 11.74–15.68 (25.33 × 3.94 m); landing apron x 47.56–51.33, z 15.68–22.07; Landing Quay deck x 45.39–53.39, z 22.07–24.40; Black Sand Cove x 53.14–77, z 5.293–36.738; Coonglove & Glass x 58–74, z 13.71–33.71 (16.0 × 20.0 m), doors (58, 19.21) and (66.9, 13.71); the Sig (55.65, 25.85); Moon Pool (68, 29.71) r 2.5. Coonglove & Glass keeps its size now (N15).
- Freeride Pier park (`mobility/rooftop-course.js` × 0.42 m): bounds 90.72 × 346.92 m (x −108..108, z −520..306). Moon Basin Apartments x −134..−110, z 174..292 (roof +16.0 m). Tile avenue x −80..−48, z 262..430 (13.44 × 70.56 m). Gate z 309. Six towers (Opal Arms, Angelwing, Nacre Tower, Moon Row, Tide Court, Pearl Spire). Lido Beach z −518..−432; checker terrace x −36..36, z −474..−446; opal pavilion x 42..80, z −504..−478; lifeguard x 16..28, z −488..−476; Motel Nacre x 52..88, z −392..−348; launch ramp x 58..82, z −422..−400; five bowls; four hills; three edge towers.

**New or changed (proposed):**

- **Nacre Promenade deck** X 54–110, Y 36.74–510: boardwalk X 54–70, under-croft shop row X 70–102 (open deck), back lane X 102–110; lanes and steps; Nacre Plaza Y 256–272; free observation deck X 44–54, Y 462–498; land deck Y 500–510.
- **Lido Beach**: sand at −0.45 m between the bending shore and the boardwalk, black at Coonglove & Glass → violet → pink → shell → pale gold at the south.
- **Nacre Riviera**: 7 m pale terrace ribbon at the west shore, Y 150–400, palmed.
- **Nacre Heights block** X 114–163.56, Y 396–504.36 (the v3b place): tile walkway X 136.72–150.16, Y 396.84–467.4; gate line z 309 → Y 447.66; six pastel towers; Moon Basin Apartments X 114–124.08, Y 454.9–504.36.
- **The stair**: X 140.04–146.76 (6.72 m wide, half of the 13.44 m walkway), Y 446.4 (top, +12.0 m) to 468.0 (foot, y 0), inside the south end of the walkway, where the buildings end. An alien botanical hill (X 124–140 and 148–164, Y 446–493) frames it.
- **Freeride Pier, turned 180° from v3b**: X 30–376.92, Y 520–610.72. Old north → west end (old Lido shore, X 30–66); old south → east end; old east edge with the gates → south edge Y 610.7; old west edge → north edge Y 520.
- **Gates from the beach**: G1 stays at world (77, 21.5). On the park south edge (Y 610.7): G2 X 335.9–341.9 · G3 273.9–277.9 · G4 166.4–171.4 · G5 143.5–146.4 · G6 79.4–84.4 · G7 31.7–35.9 (true park z through `X = 30 + (z + 520) × 0.42`).
- **Dreampunk Relay**: new ground-floor zone at the south-east, X 182–368, Y 404–514, north-east of the park: relay mast, loop track, four signal sheds (a first guess, N19).

## 4. Top floor (y +12.0 m), north up, same frame

Plate X 46–170, Y 36.74–510; open air east of X 170 (the bottom floor below).

- **Nacre Riviera terrace** X 46–70 (24 m) along the west edge, in front of the shops.
- **The eight doubled shops** X 70–102 (same spans as v3): fronts 44–56 m, depth 32 m; Little Ritual, Unfinished Things, The Molting Room and Pelagic Commons have 2 rooms + an upstairs (proposed above the shop: +16.2 → +20.4 m, N20).
- **Back lane / gallery** X 102–110.
- **Landing plaza** X 110–170, Y 381.94–510: the stair head at X 140.04–146.76, Y 446.4–468.0 (arrow down to y 0), Moon Basin Apartments roof (+16.0 m) at X 114–124.08, Y 454.9–504.36, and the top of the alien hill.
- **Lido Mile city** X 114–169 (55 m), Y 36.74–381.94 (345.2 m): east of everything, running north–south. Version 1 layout with 42 lots, unchanged; rotated: u 0 Hinge north → u 345.2 Lido south; v 0 park frontage west → v 55 bay east. Gates G2..G7 sit on the west edge (X 114), facing the back lane.
- North of Y 36.74 the existing coast room lies below at its true coordinates (drawn as a ghost).

| # | Shop | Quarter | Y (m) | Front | Depth | Rooms |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Second Bloom | Artisan | 44–96 | 52 m | 32 m | one room, single storey |
| 2 | Soft Circuit | Artisan | 104–152 | 48 m | 32 m | one room, single storey |
| 3 | Common Frequency | Artisan | 160–204 | 44 m | 32 m | one room, single storey |
| 4 | Afterimage | Artisan | 212–256 | 44 m | 32 m | one room, single storey |
| 5 | Little Ritual | Coastal Pop | 272–320 | 48 m | 32 m | 2 rooms + upstairs |
| 6 | Unfinished Things | Coastal Pop | 328–376 | 48 m | 32 m | 2 rooms + upstairs |
| 7 | The Molting Room | Coastal Pop | 384–436 | 52 m | 32 m | 2 rooms + upstairs |
| 8 | Pelagic Commons | Communal Waterfront | 444–500 | 56 m | 32 m | 2 rooms + upstairs |

## 5. Levels

| Level | Height | What is there |
| --- | --- | --- |
| Moon Basin Apartments roof | +16.0 m | existing tower |
| Top floor | +12.0 m | Nacre Riviera terrace, the eight shops, landing plaza, Lido Mile city |
| Shop upstairs (proposed) | +16.2 → +20.4 m | upstairs of the four two-room shops (4.2 m above the top floor) |
| Bottom floor | 0.0 m | promenade deck, under-croft row, Nacre Heights, Dreampunk Relay, Freeride Pier deck |
| Lido Beach | −0.45 m | sand with Nacre Riviera at the shore |
| The bay | −0.8 m | water west of the shore |

## 6. Open questions

- **N18.** Did “turn it 180°” mean the Freeride Pier park (drawn so here, 180° from v3b) or the whole v3b sheet (south up)? v4 keeps the real map north up.
- **N19.** Dreampunk Relay: right place (X 182–368, Y 404–514, ground floor, north-east of the park)? What goes in it? Name kept as written; spelled “Dreampunk Relay” on the sheet.
- **N20.** Are the shops and Lido Mile both at +12.0 m? Does Lido Mile sit east of the shops as drawn? Is the rotation right (Hinge north, Lido south)? Is the shop upstairs above the top floor (+16.2 → +20.4 m)?
- **N21.** Nacre Riviera: a terrace in front of the top-floor shops (as drawn) or a ground-level shore front?
- **Still open:** N13 (stair landing on the city), N14 (first-floor height +12.0 m), N15 (enlarge Coonglove & Glass later). **Closed by this pass:** N16 (plan B chosen as the base), N17 (The Tidal Lido is dropped).

## 7. What this pass does not change

- Version 1 (`docs/lido-mile-map.png`), the v2 plans, v3a and v3b stay for comparison.
- No game code, data, terrain, collision, test or build changes.
- Coonglove & Glass, the arcade pier, the Eastern Pier, Black Sand Cove, Freeride Pier, Nacre Heights and Moon Basin Apartments keep their measured sizes and internal layouts.

**Files in this pass:** `docs/LIDO-MILE-PROMENADE-PLAN-V4.md` (this file), `docs/lido-mile-map-v4.png`, `tools/make-promenade-v4.py`, the updated `lido/index.html`, a pointer in `docs/LIDO-MILE-PROMENADE-PLAN-V3.md`, a note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a note in `docs/LIDO-MILE-CITY-PLAN.md` section 4, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

---

*Design proposal only, 26 Dec 2026. WD. Built from the creator's third Nacre Promenade brief; measured pieces follow the game coordinates. Version 1 stays unchanged.*
