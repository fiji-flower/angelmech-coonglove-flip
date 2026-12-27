# The Nacre Promenade — version 3 plan (bottom floor, measured base)

**26 Dec 2026 · plan only · not built · drawn from the real game coordinates.** Working district name: The Nacre Promenade — 真珠回廊. This document holds the second pass on the two-level idea, made from the creator's notes of 26 Dec (second brief). It does not change `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, version 1 (`docs/lido-mile-map.png`), the v2 plans or the game. Nothing is decided; the creator compares and chooses.

**Maps for this document** (all 2920 × 3980 px, plan scale 5 px = 1 m, north up on the bottom-floor plan):

| Plan | File | Difference in one line |
| --- | --- | --- |
| A · The Stair at Nacre Heights | `docs/lido-mile-map-v3a.png` | Nacre Heights block east of the promenade at Y 250–358.4; the stair is in the middle reach of the promenade. |
| B · Nacre Heights beside the park | `docs/lido-mile-map-v3b.png` | Same plan, but the Nacre Heights block sits at the south end (Y 396–504.4), beside Freeride Pier: Moon Basin Apartments at the south. |

**Later, 26 Dec 2026 (third brief):** the creator preferred the base of plan B, turned the park 180° and moved the shops to the top floor. See `docs/LIDO-MILE-PROMENADE-PLAN-V4.md` and `docs/lido-mile-map-v4.png`; the v3 plans stay unchanged.

Redraw with `python tools/make-promenade-v3.py` (or `... a` / `... b`) from the `coonglove-flip` folder. Needs Pillow and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`.

---

## 1. What the creator asked for on 26 Dec (second brief)

- Use accurate measurements from Coonglove & Glass, the arcade pier, the Eastern Pier and everything in the existing map. Include the existing map with its existing coordinates.
- Double every shop, and everything on the Nacre Promenade.
- Turn the skatepark (Freeride Pier) 90° and put it on the bottom floor on the beach, past the Nacre Promenade, at the south side, opposite Coonglove & Glass. Enter the park from the beach with the gate system.
- Moon Basin Apartments around the set of stairs. The stairs go up past the existing tile walkway in Nacre Heights, start at the beginning where the buildings end, are about half as wide as the walkway, and are framed by a hill of alien botanical plants. Keep the current buildings and pastel tiles. The beach is very low; the tall stairs lead to the first floor of the Lido Mile city plan.
- Lido Beach to the west of the promenade, Nacre Heights to the east, Moon Basin Apartments to the south.
- The old v2 sports-park plot ("Freeride Pier plot") is let go and replaced by something new.
- Coonglove & Glass keeps its current size now; an enlargement is open for later.
- Plan v2c was the closest to the vision for the promenade placement.

## 2. Measured base (real game data, not moved)

**Coast room** (`coast-geometry.js`; world metres, east = x, and here south = z):

| Part | Coordinates | Size |
| --- | --- | --- |
| Coastal Alley (start) | x 0–3.4, z 10.4–17.0 | — |
| East Pier · Sticky Ghosts Arcade (the arcade pier) | x 3.435–26, z 10.375–17.045 | 22.57 × 6.67 m pier |
| Eastern Pier deck 1 | x 26–51.333, z 11.738–15.682 | 25.33 × 3.94 m |
| Eastern Pier landing apron | x 47.556–51.333, z 15.682–22.071 | 3.78 × 6.39 m |
| Landing Quay deck | x 45.389–53.389, z 22.071–24.404 | 8.0 × 2.33 m |
| Black Sand Cove shore polygon | x 53.14–77, z 5.293–36.738 | about 24 × 31 m |
| Coonglove & Glass shell | x 58–74, z 13.71–33.71 | 16.0 × 20.0 m |
| West door · garden door | (58, 19.21) · (66.9, 13.71) | — |
| The Sig (`mobPier`) | (55.65, 25.85) | — |
| Moon Pool | centre (68, 29.71), radius 2.5 | — |
| Tide Head · Landing Quay (area names) | x ≥ 47.55, z ≥ 15.68 · x ≥ 45.38, z ≥ 22.07 | — |

**Freeride Pier park** (`mobility/rooftop-course.js`, park units × 0.42 m):

| Part | Park units | Metres |
| --- | --- | --- |
| Park bounds | x −108..108, z −520..306 | 90.72 × 346.92 m |
| Moon Basin Apartments | x −134..−110, z 174..292, roof 38 | 10.08 × 49.56 m, roof +16.0 m |
| Nacre Heights tile avenue | x −80..−48, z 262..430 | 13.44 m wide × 70.56 m long |
| Nacre Heights gate | x −97..−31, z 309, top 15 | 27.72 m wide, +6.3 m |
| Nacre Heights towers | Opal Arms, Angelwing, Nacre Tower, Moon Row, Tide Court, Pearl Spire; z 312–432 | heights 16.0–26.9 m |
| Lido Beach | x −106..106, z −518..−432 | 89.04 m × 36.12 m |
| Checker terrace | x −36..36, z −474..−446 | 30.24 × 11.76 m |
| Opal pavilion · lifeguard tower | x 42..80, z −504..−478 · x 16..28, z −488..−476 | 15.96 × 10.92 m · 5.04 × 5.04 m |
| Motel Nacre · Lido launch ramp | x 52..88, z −392..−348 · x 58..82, z −422..−400 | 15.12 × 18.48 m · 10.08 × 9.24 m |

On the sheets the coast room is drawn at (X = x, Y = z) in metres. The Nacre Heights block is placed at X 114–163.56, with `X = 114 + (x + 134) × 0.42` and `Y = 358.36 − (z − 174) × 0.42` in plan A (add 146.0 m in plan B). The park is placed at `X = 30 + (306 − z) × 0.42`, `Y = 520 + (108 − x) × 0.42` (turned 90°: original north → west).

## 3. Plan A · The Stair at Nacre Heights (bottom floor, north up)

**Frame.** X = east (right), Y = south (down), metres. The bottom-floor sheet shows X 0–372, Y 0–612.

- **Coast (existing, top-left):** X 0–77, Y 5.3–36.7, true coordinates. G1 Cove Gate stays at world (77, 21.5).
- **Nacre Promenade (new, south from the cove):** deck X 54–110 (56 m deep), Y 36.74–510 (473.3 m long). Boardwalk X 54–70 (16 m), shop row X 70–102 (32 m deep), back lane X 102–110 (8 m). Steps to the sand at each lane. Nacre Plaza at Y 256–272. Free observation deck at X 44–54, Y 462–498.
- **Lido Beach (new sand, west of the promenade):** from the boardwalk (X 54) out to a bending shore: X 52 at Y 37, 47 at Y 60, 40 at Y 110, 34 at Y 170, 28 at Y 240, 22 at Y 310, 16 at Y 390, 12 at Y 470, 10 at Y 520. Beach width grows from 2 m to about 44 m. The sand line: black at Coonglove & Glass (Y 37) → violet → pink (about Y 250) → shell → pale gold at the Lido end (Y 510).
- **Nacre Heights (measured, east of the promenade):** block X 114–163.56, Y 250–358.36. Moon Basin Apartments X 114–124.08, Y 308.9–358.36 (+16.0 m roof, billboard on the east face). Tile walkway X 136.72–150.16, Y 250.8–321.4 (13.44 m wide checkered tiles). Gate line at Y 301.7. Six pastel towers on both sides of the walkway.
- **The stair (new):** X 140.04–146.76 — 6.72 m wide, half of the 13.44 m walkway. Y 322.0 at the foot (bottom floor, y 0) to Y 300.4 at the top (first floor, y +12.0 m). It starts at the beginning of the walkway, right where the buildings end, beside Moon Basin Apartments. A hill of alien botanical plants frames it: X 124–140 and X 148–164, Y 300–347.
- **Freeride Pier, turned 90° (measured, south of the promenade on the beach):** X 30–376.92 (346.92 m), Y 520–610.72 (90.72 m). Original north → west. The old east edge (with the gates) faces north, to the beach path at Y 514–520. The old Lido shore is the east end (X 340–376). Gates on the north edge: G2 X 65.0–71.0 · G3 128.0–132.0 · G4 235.4–240.4 · G5 260.4–263.4 · G6 322.4–327.4 · G7 370.9–375.2.
- **The Tidal Lido (new, replaces the v2 sports-park plot):** X 14–50, Y 384–464, on the west beach: two tide pools, a floating stage, a sun deck and a night-market row of five stalls. It takes the place of the old invented "Freeride Pier / Sunset Courts" plot on the v2 sheets.

## 4. Plan B · Nacre Heights beside the park

Same sheet, same promenade, beach, coast, stair and rotated park. Only the Nacre Heights block moves 146 m south:

- Block X 114–163.56, Y 396–504.36. Moon Basin Apartments Y 454.9–504.36. Tile walkway Y 396.8–467.4. Gate line at Y 447.7. Towers Y 396–446.4.
- Stair X 140.04–146.76, Y 446.4–468.0, foot at the south (y 0), top at the north (+12.0 m).
- Alien botanical hill frames the stair at Y 446–493.
- Now Moon Basin Apartments and the stair stand at the south end of the promenade, next to Freeride Pier, and the north reach of the promenade looks straight down the beach to the stair.

## 5. The eight shops, doubled

Every shop is twice as wide and twice as deep as in v2c: fronts 44–56 m (v2c 22–28 m), depth 32 m (v2c 16 m). Two-room shops have a front room (16 m), a rear room (16 m) and an upper floor at +4.2 to +8.4 m. Positions are Y on the promenade (shop row X 70–102).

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

The **Freeride Pier quarter** is the park itself: the turned skatepark south of the promenade. Quarter palettes, shop texts, the ten principles and the Coastal Symphony rule stay as in `docs/LIDO-MILE-PROMENADE-PLAN.md`.

## 6. Heights and section

| Level | Height | What is there |
| --- | --- | --- |
| Moon Basin Apartments roof | +16.0 m | existing tower, billboard on the east face |
| First floor · Lido Mile city | +12.0 m | version 1 city layout, unchanged (345.2 × 55 m), at the top of the stair (proposed height; v2 used +7.0 m) |
| Upper floors of beach shops | +4.2 to +8.4 m | Little Ritual, Unfinished Things, The Molting Room, Pelagic Commons |
| Ground floor · Nacre Promenade, shops, Nacre Heights deck, park deck | 0 | promenade deck, shop fronts, tile walkway, Freeride Pier deck |
| Sand · Lido Beach | −0.45 m | low beach along the whole promenade |
| Bay | −0.8 m | water west of the shore |

## 7. Open questions (N13–N17; N1–N12 of the v2 plan stay open)

- **N13. Where does the stair land on the first floor?** The city edge (v 0–2, u 0–345.2) or a lane? Plan A shows the first-floor strip as a locator only and leaves the landing open.
- **N14. First-floor height:** +12.0 m is proposed (v2 used +7.0 m). Keep +12.0, use +7.0, or match the Moon Basin roof at +16.0?
- **N15. Coonglove & Glass:** keep 16 × 20 m now (as asked). Later enlargement: which direction (east, south, or up)?
- **N16. Plan A or plan B** for the Nacre Heights block: mid-promenade (A) or beside the park at the south (B)? Or a third place?
- **N17. The Tidal Lido:** keep the name and the three pieces (tide pools, floating stage, night market)? Any other idea for the old v2 plot is welcome.

## 8. What this pass does not change

- Version 1 (`docs/lido-mile-map.png`), the v2 plans (`-v2a/b/c.png`) and v2c stay for comparison.
- No game code, data, terrain, collision, test or build changes.
- Coonglove & Glass, the arcade pier, the Eastern Pier, Black Sand Cove, Freeride Pier and Nacre Heights keep their measured sizes and internal layouts.

**Files in this pass:** `docs/LIDO-MILE-PROMENADE-PLAN-V3.md` (this file), `docs/lido-mile-map-v3a.png`, `docs/lido-mile-map-v3b.png`, `tools/make-promenade-v3.py`, the updated `lido/index.html`, a note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a pointer in `docs/LIDO-MILE-CITY-PLAN.md` section 4, a pointer in `docs/LIDO-MILE-PROMENADE-PLAN.md`, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

---

*Design proposal only, 26 Dec 2026. WD. Built from the creator's second Nacre Promenade brief; measured pieces follow the game coordinates. Version 1 stays unchanged.*
