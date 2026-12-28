# Nacre Promenade build 1 — the promenade at grade, from the Freeride Pier to the cove

**28 Dec 2026 · built · follows `docs/LIDO-MILE-PROMENADE-PLAN-V9.md` (map version 9) and `docs/ANGEL-CITY-BUILD-1.md`.**

Nacre Promenade build 1 puts the version 9 promenade into the Freeride Pier room. It starts at the Freeride Pier / Angel City edge and runs north up to Black Sand Cove and the Coonglove & Glass gate. All of it stands at grade with the Freeride Pier and the beach. The first-floor plate sits at +16 m.

The build is in a new module, `promenade.js` (`window.TuesdayPromenade`). It is loaded in `index.html` after `mobility/sign-art.js` and before `mobility/integration.js`.

**Coordinates and scale.** Plan metres map to room metres as `x = 565.36 − plan Y` and `z = plan X + 73.68`. The Freeride Pier course draws its park group at 1.5×, so every promenade mesh is built in build-local units: plan metres × 0.28 (park units × 0.6667). Terrain, zones, colliders and `rideClamp` stay in park units (metres ÷ 0.42). `mobility/integration.js` registers the Freeride Pier room bounds in room metres: x −46.725..528.62, z −218.4..243.68.

## Shop plots only (not built yet)

The eight shops on Nacre Promenade are **plots only**. Each plot has a measured pad 32 m deep (plan X 70..102) and 44 to 56 m wide, in the shop fill colour, with an accent border, a dashed build line, 1 m and 5 m measuring ticks, quarter palette swatches, four corner pearls, and a **name sign** (8.4 × 2.625 m, centred at 2.65 m so its top sits at 3.96 m, the single-storey roof line) on two 1.36 m posts at the boardwalk edge. Each sign has two faces (west to the boardwalk, east to the plot) and reads: shop name, shop kind, `PLOT N m × 32 m · AT GRADE · NOT BUILT YET`, quarter name and the four quarter colours. No shop walls, roofs, interiors or shop design are built. Every plot is empty ground above the 0.07 m pad.

| # | Shop | Kind | Quarter | Plan Y | Width |
| --- | --- | --- | --- | --- | --- |
| 1 | Second Bloom | Botanical Apothecary | Artisan | 44..96 | 52 m |
| 2 | Soft Circuit | Translucent Electronics | Artisan | 104..152 | 48 m |
| 3 | Common Frequency | Record & Listening Shop | Artisan | 160..204 | 44 m |
| 4 | Afterimage | The Archive of Ordinary Things | Artisan | 212..256 | 44 m |
| 5 | Little Ritual | Coastal Convenience | Pop | 272..320 | 48 m |
| 6 | Unfinished Things | The Open Atelier | Pop | 328..376 | 48 m |
| 7 | The Molting Room | Alternative Fashion & Modification | Pop | 384..436 | 52 m |
| 8 | Pelagic Commons | The Ocean Window | Water | 444..500 | 56 m |

- Plot fills and accents: Second Bloom `#A6E0DE` / `#D9A9DA`; Soft Circuit `#D9A9DA` / `#674779`; Common Frequency `#674779` / `#D9A9DA` (dark board); Afterimage `#A6E0DE` / `#171423`; Little Ritual `#FBE3A0` / `#F7C4D9`; Unfinished Things `#F7C4D9` / `#FBE3A0`; The Molting Room `#B8BAF4` / `#A6DFCB`; Pelagic Commons `#77CFD1` / `#F2A6B6`. These match `tools/promenade_kit.py`.
- Coordinated quarter palettes: Artisan `#171423 #674779 #D9A9DA #A6E0DE` (night plum, violet, lilac, seafoam); Coastal Pop `#F7C4D9 #FBE3A0 #A6DFCB #B8BAF4` (pink, butter, mint, periwinkle); Communal Waterfront `#21475A #77CFD1 #F3D8A4 #F2A6B6` (deep sea, aqua, warm sand, coral).
- Shop lanes sit between the plots: Y 96–104, 152–160, 204–212, 320–328, 376–384 and 436–444.

## Promenade at grade

- Boardwalk plan X 54–70 (16 m) from Y 36.74 to 510, with plank lines, gold edge inlays, 18 pearl lamps and 5 benches.
- Shop band X 70–102: plot pads, lanes and paving. Back lane X 102–110 with gold edge and pearl lights, closed by the back wall at X 109.3–110.05 (2.65 m high) with six painted graffiti murals on its west face.
- Nacre Plaza X 54–72, Y 256–272: a medallion (ring, 16 rays, pearl centre) and the **Angelmecha statue** on a plinth at (63, 264): pearl and gold body, cyan visor and chest core, pink crest, six-feather wing fans on its back, and an upright spinning halo at its head. Boardwalk benches sit at the plaza edges so the centre lane stays open.
- South gateway arch at Y 505.5 (pastel blocks, two pylons, wings, flat halo) with the `NACRE PROMENADE` board (`promenade-gate`) on its south face (Y 505.72, seen when leaving the Freeride Pier) and the `FREERIDE PIER` board (`promenade-pier`) on its north face (Y 505.28, seen when riding south toward the Pier). Cove gateway arch at Y 41.6 with the `BLACK SAND COVE` board.
- Forecourt plan X 54–107.76, Y 510–518.32, with pastel stripes.

## Lido Beach and Tidal Lido

- Lido Beach: sand strip west of the boardwalk from Y 36.74 to 510 with a gradient from black sand at the cove to pale shell sand at the forecourt end, a shoreline skirt to the water, a foam line, four palms, two short piers, the Tidal Lido board, and the observation deck (X 44–54, Y 462–498) with rails and three sight lines.
- Tidal Lido: the curling-wave deck ring (chaikin-smoothed from the v8 outer and inner polygons), wave lines, three Sunset Courts with cyan hoops, the Flow Track loop, the Boost Run ribbon with 9 boost pads, the Tide Lagoon with two pools and the floating stage (r 5 disc in an r 8 pool) with its flat halo, three Xenoflora beds and three beach patches, the Kelp House glasshouse, the Barrel Shell with the Barrel Bowl, and the Tidegate fan (r 19.5, ribs at 188°, 206°, 224°, 242°, 262°).

## Grand Stair and stair-head overlook

- The Grand Stair climbs from plan X 107.34 to 147.34: **80 risers** (30 + 25 + 25), 0.2 m rise, 0.42 m tread, **40 m run**, +16 m. Two landings at +6 m (X 119.94–123.14) and +11 m (X 133.64–136.84). Gold handrails, lilac mid rails, pearl posts, newels with pearl finials.
- Stair-head overlook X 147.34–170, Y 583.84–600.64 at +16 m: inlaid medallion, four lantern posts, the Lido Mile board, and balustrades on both sides and the east end.
- Two threshold guardian statues stand at the stair foot (X 108.4, Y 581.0 and 603.6).

## East Extension and East Court

- East Extension slab X 107.34–170, Y 518.635–612.085 with a 12 m pastel paving grid and 18 columns; the bay apron X 105.6–107.34 along its west edge is walkable and at grade (X 110 / 140 / 170 at Y 523, 537, 551, 565, 579, 606.36) and edge piles every 12 m.
- **East Court** (at grade under the plate): six **17 × 26 m** plots in two rows of three at Y 521–547 and 551–577, each with a pad, gold dashed border, corner pearls and a `PLOT n · 17 × 26 m` label post. The `EAST COURT` board stands at the entry ring (X 111.3, Y 549). Two planters sit in the centre aisle, side balustrades close Y 518.635 and Y 612.085, and an end balustrade closes X 170.

## First-floor plate (+16 m)

- Plate X 110–170 from Y 36.74 to 612.085 at +16 m, with the stair well open at X 110–147.34, Y 583.84–600.64, balustrades round the plate and the stair well, and the East Gallery (X 110–114) with benches and seams.
- **Lido Mile city** (X 114–169, Y 36.74–381.94): stylised pastel massing (two rows of blocks, a central street at X 139–145, ten rows), lit windows, awnings, roof tanks and lamps, 8 blade signs along the gallery edge, and Lido Mile boards.
- South Terrace (Y 381.94–518.635): sun stripes, loungers, palms, the communal pool (X 120–148, Y 452–490, 28 × 38 m) with floating pearls, steps, ladder and label, and lanterns.
- **Nacre East Terrace** (Y 518.635–612.085): the halo medallion at (136, 546), r 11, with 16 rays; 8 ring lamps at radius 13 from 22.3°; 3 benches at (126 / 136 / 146, 564.6); 4 palms at (116, 556), (116, 579), (148, 556), (148, 580.5); and two pavilion plots (X 152–168, Y 523–546 and 550–573) with label posts.
- South Gallery (Y 600.64–612.085): label, benches, planters.
- **Walkable now:** the stair-head overlook (X 147.34–169.15, Y 584.5–600.0) is the walkable part of the +16 m level. The other terraces (East Gallery, Lido Mile city, South Terrace and pool, Nacre East Terrace) are visual only in build 1 and are seen from the overlook.

## Left for build 2

- From the version 9 list of pieces that stay from v8: the V-ramp duo and the ocean ledge on the Tidal Lido, the Cove Bridge, and the third shell pavilion (build 1 has the Kelp House and the Barrel Shell).
- Walking the +16 m terraces (East Gallery, Lido Mile city, South Terrace, pool and Nacre East Terrace).
- Shop buildings and East Court / East Terrace pavilion buildings; the shop plots wait for the shop designs.

## Ride, walk and gates

- **Riding**: `PR.rideClamp` allows the Angel City bay, East Extension, Grand Stair and overlook (x −110.4..110.4, z 304..579.4), the promenade (x 131..1257.8, z 304.4..431.2) and the forecourt (x 108..132, z 304.4..431.4), in park units. The board climbs the whole Grand Stair and stops at the stair-head overlook. The beach and Tidal Lido are on foot only. `mobility/rooftop-course.js` `terrainBase` takes promenade heights, names and colliders; `mobility/integration.js` uses the clamp in the ride step, the promenade walk rules in `freerideWalk`, and builds/animates the promenade in `buildCourse`.
- **On foot**: `PR.walk` / `PR.blocked` cover the boardwalk, plots, lanes, back lane, plaza, forecourt, East Court, bay apron, Grand Stair, overlook, beach sand and the Tidal Lido deck ring. The court zone starts at X 105.6 and the stair/overlook zone at X 106.6, so the bay apron beside the stair balustrades joins the forecourt to the stair foot with no gap; a 0.15 m walk-path test from the forecourt reaches the East Court, the whole Grand Stair, the overlook and the South Gallery. Colliders: plinths, gate pylons, sign posts, lamps, benches, palms, columns, planters, rails, shell posts, stage, pools, Tidegate posts.
- **Gates**: the quay gets the `promenadeGate` object at (63.5, 35.9) reach 2.6 and portal `promenadeGate` (spawn plan 62.5, 43.0 facing south along the boardwalk into the promenade); the Freeride Pier gets the `coveGate` object at room (525.56, 137.18) reach 3 and portal `coveGate` (quay spawn 65.5, 35.1). A ridden board comes through either cove gate and parks beside her on the far side.
- The Angel City north balustrade at z 431.25 is removed; the slab now meets the East Extension and the forecourt at grade.

## Painted boards and signs

- 20 boards are registered in the `NacreSignArt` registry map from `promenade.js` (a local `def` helper calls `registry.set(id, {w, h, fn})`; `mobility/sign-art.js` exposes the map as `registry`, and `NacreSignArt.painter(id)` reads it): 8 shop name boards (1024 × 320), `promenade-gate` (south face), `promenade-pier` (north face), `promenade-cove`, `promenade-east-court`, `promenade-lido`, `promenade-lido-mile` (1024 × 256), and 6 graffiti murals (1024 × 256: ANGELMECHA, SECOND BLOOM, NO SIGNAL · ALL SIGNAL, STAY WEIRD · STAY PEARL, BE KIND · REWIND, TIDAL LIDO). 33 painted planes stand in the world.
- Gateway arch boards sit on two faces at Y ± 0.22, 2 cm in front of the gold frame (Y ± 0.2) and the dark backing (Y ± 0.16), so the frame never hides the paint. Shop name boards are 8.4 × 2.625 m, centred at 2.65 m (top 3.96 m), on two 1.36 m posts at Y ± 3.9 with the painted face at plan X 70.58 (west) and 70.99 (east), so the shop name reads whole from the boardwalk.
- 86 plain `G.sign` plates: East Court plot labels, pavilion plot labels, gallery and pool labels, and 8 Lido Mile blade signs.

## Checks

- `node --check promenade.js` and the edited runtime files: OK.
- `tests/promenade-unit.cjs`: shop data against `tools/promenade_kit.py`, measurements, terrain, walk/blocked, a 0.15 m walk-path check from the forecourt to the East Court, the Grand Stair, the overlook and the South Gallery, colliders, `rideClamp`, gateways, 20 board painters in a canvas stub, the build with a counting 3D stub, runtime wiring and docs.
- `tests/rc24-controls-unit.cjs`: 72 PASS (including 2g bounds, 2r-angel ride up the Grand Stair to the overlook, east onto the promenade, and the new clamp positions; 81 painted planes, 55 registered boards).
- `tests/mobility-ui-unit.cjs` 2 PASS, `tests/coastal-symphony-unit.cjs` 6 PASS, `tests/expansion-unit.cjs` 23 PASS.
- `node --check` on `promenade.js`, `mobility/integration.js`, `mobility/rooftop-course.js`, `interface.js` and `fieldmap.js`: OK.
- The rebuilt `coonglove-flip.zip` was extracted and opened from `file://` in headless Chrome: 20 spots (south gate arch and board, boardwalk with plot pads and name signs, graffiti wall, Nacre Plaza and Angelmecha statue, Grand Stair, overlook and city, Lido Beach, Tidal Lido, East Court, East and South Terraces, cove gate arch and board, quay gate prompt) rendered with zero page errors. The 20 painters were also drawn to PNG and read (shop names, plot sizes, palettes, `BLACK SAND COVE`, `TIDAL LIDO`, `EAST COURT`, `LIDO MILE`, `NACRE PROMENADE`, `FREERIDE PIER`, six murals).
- Fixed during the browser check: the vertex colour feed now passes one `[r, g, b]` array per vertex; the build uses build-local units (metres × 0.28) inside the 1.5× park wrapper; boards register through the `NacreSignArt` registry map; the room bounds are in room metres; the arch gold frame no longer covers the boards; the gate board has a dark band behind its gold line so the sun rays do not cross the words.
- Fixes after the audit: the stair foot is no longer sealed (zones and a walk-path test, see above); the shop name boards are lowered from 8.95 m to 2.65 m so the name reads from the boardwalk; the gate spawn wording is corrected (she faces south along the boardwalk); `Mob.parkBeside` now owns the parked-board write after a gate; dead branches in `promenade.js` are removed; build 2 items are listed above.