# The Nacre Promenade — version 5 plan (the wide beach, the peninsula, first floor +16.0 m)

**27 Dec 2026 · plan only · not built · drawn from the real game coordinates.** Working district name: The Nacre Promenade — 真珠回廊. This is the fourth pass on the two-level idea, made from the creator's notes of 27 Dec after seeing v4. It keeps the v4 turn of the Freeride Pier park and adds back the wide beach. It does not change `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, version 1 (`docs/lido-mile-map.png`), the v2 plans, the v3 plans or the v4 plan, or the game. Nothing is decided; the creator compares and chooses.

**Later, 27 Dec 2026 (fifth brief):** the creator asked for the park to be reflected on the X axis and moved west, so see `docs/LIDO-MILE-PROMENADE-PLAN-V6.md` and `docs/lido-mile-map-v6.png`. The v5 plan and map stay unchanged.

**Map for this document:** `docs/lido-mile-map-v5.png` (3280 × 5840 px, plan scale 4 px = 1 m, north up). Two plans in one frame (X −100…460 m, Y 0…660 m): **bottom floor** (y 0) on top, **first floor** (y +16.0 m) below, with the ground floor shown faint under it. Redraw with `python tools/make-promenade-v5.py` from the `coonglove-flip` folder (needs Pillow and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`).

---

## 1. What the creator asked for on 27 Dec (fourth brief)

- The v4 sheet is closer. The beach can be much bigger, with more on it.
- The Tidal Lido idea is wanted; Tidal Lido and the sports park can sit on the sand if Lido Beach is wider from west to east.
- Freeride Pier can sit on the sand and take a peninsula shape. The park is closer to what the creator wants, and v4 turned it 180° the right way.
- Nacre Heights must not be separated from the hoverboard park: revert it. Do not change anything on Freeride Pier. Give the park ocean and sand around it (a peninsula shape if needed).
- Add more space on the beach first.
- “Dreampunk Relay” meant the one already on the Freeride Pier: delete the new one. Nacre Riviera is also part of Freeride Pier.
- The first floor can be +16.0 m.

## 2. What changed from v4

| Piece | v4 | v5 |
| --- | --- | --- |
| Lido Beach | sand 10–44 m wide between promenade and shore | shore bends out to X −80 m; sand up to ~135 m wide (Y 150–495) |
| The Tidal Lido | dropped | back on the sand, X −62…−14, Y 362–448 (48 × 86 m): tide pools, floating stage, night market |
| Sunset Courts (sports park) | absent | back on the sand, X −4…44, Y 366–446 (48 × 80 m): full + half basketball, roller rink, bleachers |
| Freeride Pier | turned 180°, X 30–376.92, Y 520–610.72 | the same turn, nothing inside changed; now on a sand peninsula (sand X 0–458, Y 497–650; the bay north, ocean south and east) |
| Nacre Heights | separate block X 114–163.56, Y 396–504.36 | attached at the park east end, rotated with the park: city X 376.1–429.8, Y 518.3–612.4; Moon Basin Apartments X 321.5–371.0, Y 509.1–519.2 |
| Nacre Riviera | new 7 m terrace ribbon at the shore, new top-floor terrace | part of Freeride Pier: its west district (old z −520…−234 → X 30–150.1). Both new terraces deleted |
| Dreampunk Relay | new zone X 182–368, Y 404–514 | deleted; the existing park building is marked (x 86–108, z 224–300, +18.6 m → X 342.5–374.4, Y 601.5–610.7) |
| First floor | +12.0 m | +16.0 m |
| The stair | inside Nacre Heights, X 140.04–146.76, Y 446.4–468.0 | in the Nacre Plaza lane, X 70–102, Y 260.64–267.36; ground y 0 → first floor +16.0 m |
| West strip of the first floor | Nacre Riviera terrace X 46–70 | west balcony X 46–70 (24 m) over the beach |
| South terrace (first floor) | landing plaza X 110–170, Y 381.94–510 with the stair head | same place, now a south terrace; the stair no longer lands here |

## 3. Bottom floor (y 0), north up, same frame

**Measured, not moved (true coordinates):**

- Coast room (`coast-geometry.js`, X = x east, Y = z south): Coastal Alley x 0–3.4, z 10.4–17.0; East Pier · Sticky Ghosts Arcade x 3.435–26, z 10.375–17.045 (22.57 × 6.67 m); Eastern Pier deck 1 x 26–51.33, z 11.74–15.68; landing apron x 47.56–51.33, z 15.68–22.07; Landing Quay deck x 45.39–53.39, z 22.07–24.40; Black Sand Cove x 53.14–77, z 5.293–36.738; Coonglove & Glass x 58–74, z 13.71–33.71 (16 × 20 m), west door (58, 19.21), garden door (66.9, 13.71); the Sig (55.65, 25.85); Moon Pool (68, 29.71) r 2.5.
- Freeride Pier (`mobility/rooftop-course.js`, 0.42 m per park unit): park x −108..108, z −520..306 (90.72 × 346.92 m). Turned 180° as in v4: X 30–376.92, Y 520–610.72 (old north → west end, old east edge with the gates → south edge Y 610.7). Nothing inside the park drawing changed from v4. Marked on the park: **Nacre Riviera** (the west district, z −520…−234 → X 30–150.1; old Lido shore z −518..−432 → X 30–66) and the **Dreampunk Relay** building (x 86–108, z 224–300, +18.6 m → X 342.5–374.4, Y 601.5–610.7).
- Nacre Heights, attached at the park east end and rotated with the park: city x −112..112, z 304..432 → X 376.1–429.8, Y 518.3–612.4; tile walkway (avenue) x −80..−48, z 262..430 (13.44 m wide) → Y 531.8–545.2, X 376.1–429.0; gate z 309 → X 378.2, Y 524.6–552.3; six towers (Opal Arms, Angelwing, Nacre Tower, Moon Row, Tide Court, Pearl Spire); Moon Basin Apartments x −134..−110, z 174..292 → X 321.5–371.0, Y 509.1–519.2, roof +16.0 m.
- Gates G2..G7 stay on the park south edge (Y 610.7) at their true park z; G1 Cove Gate stays on the cove at world (77, 21.5).

**New in v5 (proposed):**

- Lido Beach: sand west of the promenade, widened west–east. Shore control points (Y, X): (36.74, 52.5), (48, 49), (70, 40), (100, 24), (140, 2), (190, −26), (245, −50), (305, −66), (365, −76), (420, −80), (465, −74), (495, −58). Sand −0.45 m; the bay −0.8 m.
- Sand peninsula: X 0–458, Y 497–650. It joins the beach at the promenade south end (X 54–110, Y 510) and carries Freeride Pier and Nacre Heights. Ocean south and east, the bay north.
- The Tidal Lido: sun deck X −62…−14, Y 362–448 (48 × 86 m); two tide pools, a round tidal pool with the floating gold stage, five night-market stalls on its north edge.
- Sunset Courts (the v2 sports park): sand apron X −4…44, Y 366–446 (48 × 80 m); bleachers, a full court (28 × 15 m), a half court (16 × 11 m) and a roller rink (16 × 8.2 m ellipse).
- Nacre Promenade: deck X 54–110, Y 36.74–510 as in v4; the shop row X 70–102 is open deck under the shops (bays tinted, numbers kept). The stair stands in the Nacre Plaza lane (X 70–102, Y 260.64–267.36, 6.72 m wide, 32 m run), rising from the boardwalk side (X 70) to the head at X 102, +16.0 m; the back lane X 102–110 leads to the shops and the city gates.

## 4. First floor (y +16.0 m), north up, same frame

- Plate X 46–170, Y 36.74–510 at +16.0 m. West balcony X 46–70 (24 m) over the beach. Eight doubled shops X 70–102, Y spans 44–500 (same as v3/v4). Back lane X 102–110.
- Stair: the same lane box X 70–102, Y 260.64–267.36; the head is at X 102 (east), steps run west down to Nacre Plaza (y 0). It opens onto the back lane.
- South terrace X 110–170, Y 381.94–510 (+16.0 m), over the bay, looking south to the peninsula. No stair lands here now.
- Lido Mile city: X 114–169 (55 m), Y 36.74–381.94 (345.2 m), version 1 layout rotated (u 0 Hinge north → u 345.2 Lido south; v 0 park frontage west → v 55 bay east); gates G2..G7 on the west edge face the back lane.
- East of X 170 is open air. The ground floor is drawn faint below: beach, Tidal Lido, Sunset Courts, promenade, Freeride Pier, Nacre Heights, bay.

### The eight shops (same as v3/v4)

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
| Shop upstairs (proposed) | +20.2 m | upstairs of the four two-room shops (4.2 m above the first floor) |
| First floor | +16.0 m | west balcony, the eight shops, back lane, south terrace, Lido Mile city |
| Moon Basin Apartments roof | +16.0 m | existing tower, level with the first floor, on the peninsula |
| Bottom floor | 0.0 m | promenade deck, under-croft row, Tidal Lido, Sunset Courts, Freeride Pier, Nacre Heights, coast room |
| Lido Beach | −0.45 m | wide west beach and peninsula sand |
| The bay | −0.8 m | water west of the shore and north of the peninsula |

## 6. Answers and open questions

- **Answered by this pass:** N17 The Tidal Lido is wanted (back on the sand). N18 The park turn is right. N19 The new Dreampunk Relay is deleted; the real one is on the park. N20 The first floor is +16.0 m (shops and Lido Mile together); the city rotation is still to confirm. N21 Nacre Riviera is part of Freeride Pier (the west district of the park).
- **Closed by the plan:** N14 (first floor height) is now +16.0 m; N16 (plan B base) stays.
- **Still open:** N13 (stair landing on the city side: now Nacre Plaza lane → back lane → city gates G4/G5), N15 (enlarge Coonglove & Glass later?).
- **New:** N22 Is the Nacre Plaza lane the right stair place (or the promenade south end)? N23 The Tidal Lido and Sunset Courts: sizes and places on the sand? N24 Peninsula sand shape and size (X 0–458, Y 497–650)? N25 Shop upstairs at +20.2 m (4.2 m over the first floor)?

## 7. What this pass does not change

- Version 1 (`docs/lido-mile-map.png`), the v2 plans, v3a/v3b and v4 stay for comparison.
- No game code, data, terrain, collision, test or build changes.
- Coonglove & Glass, the arcade pier, the Eastern Pier, Black Sand Cove, Freeride Pier (its layout and turn) and Nacre Heights (its measured layout) keep their real sizes. Nacre Heights is only rotated back into the park's frame.

**Files in this pass:** `docs/LIDO-MILE-PROMENADE-PLAN-V5.md` (this file), `docs/lido-mile-map-v5.png`, `tools/make-promenade-v5.py`, the updated `lido/index.html`, a pointer in `docs/LIDO-MILE-PROMENADE-PLAN-V4.md`, a note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a note in `docs/LIDO-MILE-CITY-PLAN.md` section 4, a note in `docs/LIDO-MILE-PROMENADE-PLAN.md`, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

---

*Design proposal only, 27 Dec 2026. WD. Built from the creator's fourth Nacre Promenade brief; measured pieces follow the game coordinates. Version 1 stays unchanged.*
