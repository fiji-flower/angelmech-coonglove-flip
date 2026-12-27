# The Nacre Promenade — version 6 plan (the west peninsula, reflected park, Cove Bridge)

**27 Dec 2026 · plan only · not built · drawn from the real game coordinates.** Working district name: The Nacre Promenade — 真珠回廊. This is the fifth pass on the two-level idea, made from the creator's notes of 27 Dec after seeing v5. It reflects the Freeride Pier park on the X axis, moves it west to the end of the promenade, curves the shoreline, puts the pool upstairs beside the park and adds the Cove Bridge. It does not change `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, version 1 (`docs/lido-mile-map.png`), the v2 plans, the v3 plans, the v4 plan or the v5 plan, or the game. Nothing is decided; the creator compares and chooses.

**Later, 27 Dec 2026 (sixth brief):** the creator asked for a much larger Tidal Lido with a dynamic shape, tracks and ramps, boost pads, aquatic and alien botanics, shell pavilions and a vertical view, so see `docs/LIDO-MILE-PROMENADE-PLAN-V7.md` and `docs/lido-mile-map-v7.png`. The v6 plan and map stay unchanged.

**Map for this document:** `docs/lido-mile-map-v6.png` (3950 × 5872 px, plan scale 4 px = 1 m, north up). Two plans in one frame (X −340…380 m, Y 0…664 m): **bottom floor** (y 0) on top, **first floor** (y +16.0 m) below, with the ground floor shown faint under it. Redraw with `python tools/make-promenade-v6.py` from the `coonglove-flip` folder (needs Pillow and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`).

---

## 1. What the creator asked for on 27 Dec (fifth brief)

- “Nacre Riviera was always on Freeride Pier.” It is: the park data says so. Check the real map first.
- “You just have to reflect the skatepark on the x-axis.” Reflect the park and push it all the way west so the peninsula sticks out to the left (west).
- Curve the shoreline.
- “Moon Basin Apartments is at the south, and Nacre Heights meets the promenade south end to the north of it.”
- “I love the idea of the pool or ‘communal waterfront’ being upstairs near the hoverboard park.”
- “The observation deck will probably have a view of the skatepark.”
- “Make sure the Lido Beach area of the skatepark drops off to the ocean to match up with our shoreline.”
- “The beach is a lot wider so that is good. Go further with it if you can.”
- “We can probably make a bridge to connect Black Sand Cove to the north promenade.”

## 2. Check against the real map: Nacre Riviera is part of Freeride Pier

In `mobility/rooftop-course.js` the park data defines `riviera = {name: 'Nacre Riviera', z0: bounds.z0 (−520), oldZ0: −234, motel, pavilion, lifeguard, beach, checker, …}`. So Nacre Riviera is the park's own south district, park z −520…−234 (120.12 m long): Motel Nacre, the Opal Pavilion and lifeguard tower, Lido Beach, the checker terrace, the two giant bombing hills and the Chromatide serpentine. It was never a separate piece, and it is not a terrace at the promenade. In v5 it sat at the park's west end; in v6 it is the west tip again, at the ocean.

## 3. What changed from v5

| Piece | v5 | v6 |
| --- | --- | --- |
| Freeride Pier park | turned 180°: X 30–376.92, Y 520–610.72 | reflected on the X axis (the horizontal east–west line) from v5 and moved west: X −292.08…54.84, Y 520–610.72. Nothing inside changes but the reflection |
| Park ends | old north (Nacre Heights) at the east end; old Lido shore at the west end | the same ends in the same order, but the park now starts at the promenade south end: Nacre Heights end at X 54.8, Lido shore tip at X −292.1 |
| Park gates | G2..G7 on the south edge (Y 610.7) | G2..G7 on the north edge (Y 520), facing the north sand |
| Nacre Heights | attached at the park east end: X 376.1–429.8, Y 518.3–612.4 | meets the promenade south end: X 54–107.8, Y 518.3–612.4, steps X 54–107.8, Y 510–518.3 |
| Moon Basin Apartments | north edge: X 321.5–371.0, Y 509.1–519.2 | at the south: X −0.6…49.0, Y 611.6–621.6, south of Nacre Heights |
| Sand peninsula | sand X 0–458, Y 497–650 | curved shoreline, X −302…112, Y 510–651. The west tip hugs the park Lido Beach |
| Park Lido Beach | inside the park's west end, on sand | the west tip at the ocean: z −518…−432 → X −291.2…−255.1; its shore bank (z −500) is X −283.7, right at the sea line |
| Lido Beach (west beach) | shore out to X −80, sand up to ~135 m wide | shore out to X −106, sand up to ~160 m wide; palapas along the shore, bonfire rings by the courts |
| The Tidal Lido | X −62…−14, Y 362–448 | X −78…−30, Y 366–452 (48 × 86 m), moved west with the wider sand |
| Sunset Courts | X −4…44, Y 366–446 | X −18…30, Y 368–448 (48 × 80 m), moved west with the wider sand |
| Communal waterfront pool | none | new (N28): first floor +16.0 m, on the south terrace, X 120–148, Y 452–490 (28 × 38 m), beside Pelagic Commons and the park |
| Observation deck | free deck X 44–54, Y 462–498 | the same deck; it now looks south and west over the skatepark (view rays drawn) |
| Cove Bridge | none | new (N29): 18 m footbridge, 4 m wide, Black Sand Cove (G1) → promenade north deck at X 94–98, Y 36.74 |
| First floor · shops · stair · city | +16.0 m; shops X 70–102; stair in the Nacre Plaza lane; Lido Mile X 114–169 | unchanged |

## 4. Bottom floor (y 0), north up, frame X −340…380 m, Y 0…664 m

**Measured, not moved (true coordinates):**

- Coast room (`coast-geometry.js`, X = x east, Y = z south): Coastal Alley x 0–3.4, z 10.4–17.0; East Pier · Sticky Ghosts Arcade x 3.435–26, z 10.375–17.045 (22.57 × 6.67 m); Eastern Pier deck 1 x 26–51.33, z 11.74–15.68; landing apron x 47.56–51.33, z 15.68–22.07; Landing Quay deck x 45.39–53.39, z 22.07–24.40; Black Sand Cove x 53.14–77, z 5.293–36.738; Coonglove & Glass x 58–74, z 13.71–33.71 (16 × 20 m), west door (58, 19.21), garden door (66.9, 13.71); the Sig (55.65, 25.85); Moon Pool (68, 29.71) r 2.5.
- Freeride Pier (`mobility/rooftop-course.js`, 0.42 m per park unit): park x −108..108, z −520..306 (90.72 × 346.92 m). Reflected on the X axis from v5 and moved west: plan X = −292.08 + (z + 520) × 0.42, plan Y = 610.72 − (x + 108) × 0.42 → X −292.08…54.84, Y 520–610.72. The old north end (z 306) is the east end at the promenade south end; the old east edge (x 108, the gates) is the north edge Y 520; the old south (z −520) is the west tip at the ocean. Nothing inside the park drawing changes but the reflection. Marked on the park: **Nacre Riviera**, the park's own west district (z −520…−234 → X −292…−172), with its **Lido Beach** at the ocean tip (z −518…−432 → X −291.2…−255.1) and the shore bank (z −500) at X −283.7; the **Dreampunk Relay** building (x 86–108, z 224–300, +18.6 m → X 20.4–52.3, Y 520–529.2).
- Gates G2..G7 are on the park north edge (Y 520) at their true park z; G1 Cove Gate stays on the cove at world (77, 21.5) and is the start of the Cove Bridge.
- Nacre Heights, attached at the park east end and reflected with the park: city x −112..112, z 304..432 → X 54–107.76, Y 518.32–612.4; tile walkway (avenue) x −80..−48, z 262..430 (13.44 m wide) → X 54–106.92, Y 585.52–598.96; gate z 309 → X 56.1, Y 578.38–606.1; six towers (Opal Arms, Angelwing, Nacre Tower, Moon Row, Tide Court, Pearl Spire); Moon Basin Apartments x −134..−110, z 174..292 → X −0.6…48.96, Y 611.56–621.64, roof +16.0 m, at the south.

**New in v6 (proposed):**

- Nacre Heights steps: X 54–107.76, Y 510–518.32, between the promenade south end (Y 510) and Nacre Heights (Y 518.32).
- Lido Beach: sand west of the promenade, widened again. The curved shoreline runs from the cove (52.5, 36.74) out to X −106 at Y 408, back to the bay corner at (−78, 494), then west along the peninsula north shore, round the west tip (−298 at Y 548–566, 4–6 m of sand outside the park Lido Beach), and along the south shore (Y 638–651) to the east corner at (112, 616). The polygon closes at (110, 595), (110, 510), (54, 510), (54, 36.74). Sand −0.45 m; the bay and the ocean −0.8 m.
- Sand peninsula: X −302…112, Y 510–651: the park, Nacre Heights and Moon Basin Apartments sit on it. Ocean west and south, the bay north.
- The Tidal Lido: sun deck X −78…−30, Y 366–452 (48 × 86 m); two tide pools, a round tidal pool with the floating gold stage, five night-market stalls on its north edge; 21–27 m of sand west of it.
- Sunset Courts (the v2 sports park): sand apron X −18…30, Y 368–448 (48 × 80 m); bleachers, a full court, a half court and a roller rink; bonfire rings on the sand by the boardwalk.
- Palapas: seven parasols along the west shore, north of the Tidal Lido.
- Cove Bridge (N29): 18 m footbridge, 4 m wide, from Black Sand Cove at G1 (77, 21.5) over the bay corner to the promenade north deck at X 94–98, Y 36.74; two piers in the water. The cove south edge also meets the boardwalk at Y 36.74 (X 54–74).
- Nacre Promenade: deck X 54–110, Y 36.74–510 as in v4/v5; the shop row X 70–102 is open deck under the shops. The stair stands in the Nacre Plaza lane (X 70–102, Y 260.64–267.36, 6.72 m wide, 32 m run), rising from the boardwalk side (X 70) to the head at X 102, +16.0 m. The free observation deck X 44–54, Y 462–498 now looks south and west over the skatepark.

## 5. First floor (y +16.0 m), north up, same frame

- Plate X 46–170, Y 36.74–510 at +16.0 m. West balcony X 46–70 (24 m) over the beach. Eight doubled shops X 70–102, Y spans 44–500 (same as v3/v4/v5). Back lane X 102–110.
- **Communal waterfront pool (N28):** pool X 120–148, Y 452–490 (28 × 38 m) on the south terrace, beside Pelagic Commons (shop 8, Communal Waterfront, Y 444–500, upstairs +20.2 m). Sun deck X 117–151, Y 449–493, loungers, two palms, lane lines and a gold step bench. It is upstairs right next to Nacre Heights and the Freeride Pier park, and looks west over the park.
- Stair: the same lane box X 70–102, Y 260.64–267.36; the head is at X 102 (east), steps run west down to Nacre Plaza (y 0). It opens onto the back lane.
- South terrace X 110–170, Y 381.94–510 (+16.0 m): the pool, sun deck and palms; looks south to Nacre Heights and west over the park.
- Lido Mile city: X 114–169 (55 m), Y 36.74–381.94 (345.2 m), version 1 layout rotated (u 0 Hinge north → u 345.2 Lido south; v 0 park frontage west → v 55 bay east); gates G2..G7 on the west edge face the back lane.
- East of X 170 is open air. The ground floor is drawn faint below: beach, Tidal Lido, Sunset Courts, promenade, Freeride Pier, Nacre Heights, Moon Basin Apartments, bay, ocean.

### The eight shops (same as v3/v4/v5)

| # | Shop | Quarter | Y (m) | Front | Depth | Rooms |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Second Bloom | Artisan | 44–96 | 52 m | 32 m | one room, single storey |
| 2 | Soft Circuit | Artisan | 104–152 | 48 m | 32 m | one room, single storey |
| 3 | Common Frequency | Artisan | 160–204 | 44 m | 32 m | one room, single storey |
| 4 | Afterimage | Artisan | 212–256 | 44 m | 32 m | one room, single storey |
| 5 | Little Ritual | Coastal Pop | 272–320 | 48 m | 32 m | 2 rooms + upstairs |
| 6 | Unfinished Things | Coastal Pop | 328–376 | 48 m | 32 m | 2 rooms + upstairs |
| 7 | The Molting Room | Coastal Pop | 384–436 | 52 m | 32 m | 2 rooms + upstairs |
| 8 | Pelagic Commons | Communal Waterfront | 444–500 | 56 m | 32 m | 2 rooms + upstairs (the pool is on the terrace beside) |

## 6. Levels

| Level | Height | What is there |
| --- | --- | --- |
| Shop upstairs (proposed) | +20.2 m | upstairs of the four two-room shops (4.2 m above the first floor) |
| First floor | +16.0 m | west balcony, the eight shops, back lane, south terrace with the communal waterfront pool, Lido Mile city |
| Moon Basin Apartments roof | +16.0 m | existing tower, level with the first floor, at the south of the peninsula |
| Bottom floor | 0.0 m | promenade deck, under-croft row, Tidal Lido, Sunset Courts, Freeride Pier, Nacre Heights, Moon Basin Apartments, coast room |
| Lido Beach | −0.45 m | wide west beach and peninsula sand |
| The bay and the ocean | −0.8 m | water north of the peninsula, and west and south of the beach and the peninsula |

## 7. Answers and open questions

- **Answered by the creator:** N26 Freeride Pier is reflected on the X axis and moved west (done). N27 Nacre Heights meets the promenade south end, north of Moon Basin Apartments at the south (done). N23/N24 the wider beach and the sand peninsula are approved and pushed further (shore to X −106, curved peninsula shoreline). The communal waterfront pool upstairs near the park is wanted; its place and size are drawn (N28). Nacre Riviera was always part of Freeride Pier: the real data confirms z −520…−234.
- **Closed by the plan:** N14 (first floor height) is +16.0 m; N16 (plan B base) stays; N17–N21 stay answered.
- **Still open:** N13 (stair landing on the city side: Nacre Plaza lane → back lane → city gates G4/G5), N15 (enlarge Coonglove & Glass later?), N22 (is the Nacre Plaza lane the right stair place?), N25 (shop upstairs at +20.2 m, 4.2 m over the first floor?).
- **New:** N28 Is the pool right on the south terrace (X 120–148, Y 452–490)? N29 Cove Bridge: route (G1 → X 94–98, Y 36.74), width 4 m and length 18 m?

## 8. What this pass does not change

- Version 1 (`docs/lido-mile-map.png`), the v2 plans, v3a/v3b, v4 and v5 stay for comparison.
- No game code, data, terrain, collision, test or build changes.
- Coonglove & Glass, the arcade pier, the Eastern Pier, Black Sand Cove, Freeride Pier (its layout; only the reflection and the move are new), Nacre Heights and Moon Basin Apartments (their measured sizes) keep their real sizes. Nacre Heights and Moon Basin Apartments are only reflected into the park's frame.

**Files in this pass:** `docs/LIDO-MILE-PROMENADE-PLAN-V6.md` (this file), `docs/lido-mile-map-v6.png`, `tools/make-promenade-v6.py`, the updated `lido/index.html`, a pointer in `docs/LIDO-MILE-PROMENADE-PLAN-V5.md`, a note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a note in `docs/LIDO-MILE-CITY-PLAN.md` section 4, a note in `docs/LIDO-MILE-PROMENADE-PLAN.md`, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

---

*Design proposal only, 27 Dec 2026. WD. Built from the creator's fifth Nacre Promenade brief; measured pieces follow the game coordinates. Version 1 stays unchanged.*
