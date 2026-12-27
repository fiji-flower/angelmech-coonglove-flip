# The Nacre Promenade — version 7 plan (the Tidal Lido rebuilt, shell pavilions, vertical view)

**27 Dec 2026 · plan only · not built · drawn on top of the real game coordinates.** Working district name: The Nacre Promenade — 真珠回廊. This is the sixth pass on the two-level idea, made from the creator's notes of 27 Dec after seeing v6, with six reference photos. It gives the Tidal Lido a much larger stage with a dynamic shape, adds tracks, mini ramps and boost pads for skaters and hoverboarders, adds sightseeing aquatic and alien botanics around the beach, adds shell pavilions, and adds a third panel: a vertical view. It does not change `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md`, version 1 (`docs/lido-mile-map.png`), the v2 plans, the v3 plans, the v4 plan, the v5 plan or the v6 plan, or the game. Nothing is decided; the creator compares and chooses.

Later, 27 Dec 2026 (seventh brief): version 8 corrects the park heights to real metres (park unit × 0.42 m) and adds the clearance view for the +16.0 m first floor; see `docs/LIDO-MILE-PROMENADE-PLAN-V8.md` and `docs/lido-mile-map-v8.png`.

**Map for this document:** `docs/lido-mile-map-v7.png` (3950 × 7080 px, plan scale 4 px = 1 m, north up). Three panels in one frame (X −340…380 m, Y 0…664 m): **bottom floor** (y 0) on top, **first floor** (y +16.0 m) below, and the **vertical view** (sections A–A′ and B–B′) at the bottom. Redraw with `python tools/make-promenade-v7.py` from the `coonglove-flip` folder (needs Pillow and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`).

---

## 1. What the creator asked for on 27 Dec (sixth brief) and the photos

- “Give the Tidal Lido a much larger stage and a more dynamic shape to accommodate for skaters and hoverboarders: tracks and mini ramps and boost pads.”
- “Sightseeing aquatic and alien botanics around the beach.”
- “More creative architecture and shapes for some of these — and maybe a vertical view.”
- “Be as creative as you wish.”

The six photos and what each one gave to v7:

| Photo | What it shows | What v7 takes |
| --- | --- | --- |
| 1 | Two skaters on a low ledge and a bench at sunset, palms, a sailboat on the water | The ocean ledge and a street ledge by the water; the low, rideable concrete furniture along the deck edge. |
| 2 | A beach skatepark under flowing white shell canopies, a pump bowl, a wooden boardwalk, palms | The three shell pavilions: Kelp House, Barrel Shell and the Tidegate shade fan; the Flow Yard with the bowl under the shell. |
| 3 | A curving bike path through pale sand, palms, a lifeguard tower, the sea | The sweeping, curved lines of the deck and the Boost Run; the open sand around the Lido stays clear and walkable. |
| 4 | A pump track: undulating concrete ribbons through sand with banked turns | The Flow Track: a closed 3.6 m concrete loop with rollers and banked berms. |
| 5 | A blue-and-yellow painted basketball court on the sand under round white shade canopies | The Sunset Courts stay (basketball + roller rink) and sit right inside the curl of the Lido; the Tidegate fan is the shade canopy at the entry. |
| 6 | A child on a scooter on a V-shaped mini ramp under a bridge | The V-ramp duo in the Flow Yard and the Barrel Bowl under the Barrel Shell. |

## 2. The Tidal Lido rebuilt: a curling wave on the sand

In v6 the Lido was a 48 × 86 m sun deck (X −78…−30, Y 366–452; 4,128 m²). In v7 it grows into a curling wave, about **3.8× larger**: **X −99…47, Y 300–480, 1.58 ha**. The deck follows the shore on the west, sweeps around the north, curls back east along the south arm and ends in a lip beside the observation deck. Its open mouth faces the promenade and the bonfire rings, and the **Sunset Courts sit inside the curl, unchanged** (X −18…30, Y 368–448). No straight edges: the outline is a smoothed closed curve (outer edge along the shore, inner edge around the court apron).

| Piece | Where (metres) | Size / note |
| --- | --- | --- |
| Lido deck (curling wave) | X −99…47, Y 300–480 | 1.58 ha, ≈ 3.8× the v6 stage, deck +0.3 m, gold edge |
| Flow Yard (zone) | West body, north half | ≈ 66 × 72 m of deck |
| Flow Track (pump track) | Loop X −90…−32, Y 354…403 | Closed loop, 3.6 m concrete ribbon, rollers + banked berms, ≈ 163 m |
| V-ramp duo | X −92…−72, Y 336–348 | 20 × 12 m, 4.6 m high, two facing quarter pipes with a spine |
| Ocean ledge | X −95…−93, Y 409–437 | Curved 1.7 m ledge, 28 m long, facing the sea |
| Barrel Bowl | Under the Barrel Shell, centre (17.5, 319) | 14 × 12.4 m, 2.8 m deep, three depth rings |
| Boost Run (hoverboard line) | (47, 342.5) → north arm → between lagoon and courts → (39, 463) | 5 m wide, ≈ 267 m, mint edges, 9 boost pads |
| Tide Lagoon | X −91…−53, Y 407–454 | Kelp Pool, Glass Pool and the stage pool; kelp, ripples |
| Floating stage | Centre (−55, 446) | Stage disc r 5 m on a pool r 8 m, stage top +0.5 m |
| Xenoflora beds | 3 beds, X −34…30, Y 465–478 | South arm; alien botanic planting |
| Xenoflora patches | (40, 256) r 6 · (30, 214) r 5.2 · (15, 172) r 4.6 | Three patches on the open sand north of the Lido |
| Kelp House | X −23…5, Y 303–333 | Glasshouse for the alien botanics, 8.8 m high |
| Barrel Shell | X 7…27.5, Y 305…332 | Cream shell over the Barrel Bowl, 9.0 m high |
| Tidegate fan | Apex (45, 338), r 19.5 m, X 26…45, Y 320–339 | Shade fan at the entry, 7.5 m high |
| Entry steps | X 46–54, Y 340–348 | From the promenade deck into the Lido (Tidegate) |

## 3. Tracks and mini ramps for skaters and hoverboarders

- **Flow Track** (skate + hoverboard pump loop): a closed concrete loop in the Flow Yard with a 3.6 m ribbon, rhythm rollers every ≈ 8.5 m and banked berms at the corners. The loop is ≈ 163 m around, X −90…−32, Y 354…403. It reads like the pump track in photo 4, planted in the middle of the deck.
- **V-ramp duo** (mini ramp): two facing quarter pipes with a 4.6 m spine, X −92…−72, Y 336–348 (photo 6). Their section is drawn in panel 3.
- **Ocean ledge**: a curved 1.7 m ledge along the west edge, facing the sea (photo 1).
- **Barrel Bowl**: a 2.8 m deep bowl under the Barrel Shell, seen from above in the plan and in section A–A′.
- **Boost Run** (hoverboard sightseeing line): a 5 m wide track, ≈ 267 m long, from the Tidegate entry (X 47, Y 342) along the north arm, south between the Tide Lagoon and the Sunset Courts, then east along the south arm to the observation-deck lip (X 39, Y 463). It has mint edge lines and **9 boost pads**: lime bars with forward chevrons, placed at 4.5 %, 13 %, 21.5 %, 30 %, 42 %, 56 %, 70 %, 84 % and 94 % of the run. The pads are the boost pads the creator asked for: a rider who crosses one gets a push along the chevrons.

## 4. Sightseeing aquatic and alien botanics

- **Tide Lagoon** (aquatic, west body south half): three tide pools — **Kelp Pool** (X −91…−56, Y 407–434), **Glass Pool** (X −84…−66, Y 436–452) and the **stage pool** around the floating stage (centre −55, 446; pool r 8 m, stage r 5 m, top +0.5 m). Kelp clumps, ripple lines and the stage disc sit in the water; the Boost Run passes just east of them.
- **Xenoflora Garden** (alien botanics): **3 beds** in the south arm (X −34…30, Y 465–478; about 20 × 10 m each) and **3 patches** on the open sand north of the Lido at (40, 256), (30, 214) and (15, 172). Each bed and patch is a rounded green island with bright lime, pink, mint and gold growth dots — the alien palette of the town.
- **Kelp House** (X −23…5, Y 303–333): the glasshouse that tends the collection. It is an organic glass shell with cream ribs, 8.8 m high, and it holds planting dots too.

## 5. Creative architecture: three shell pavilions

The photos of the white beach shells and the shade canopies led to three small pavilions on the north arm, all drawn as smooth organic shapes with ribs:

1. **Kelp House** — the alien botanic glasshouse (glass blue fill, cream ribs, 8.8 m high), X −23…5, Y 303–333.
2. **Barrel Shell** — a cream shell, 9.0 m high, X 7…27.5, Y 305…332, with the Barrel Bowl inside it (top open, like a shell around a pearl pool).
3. **Tidegate fan** — a 19.5 m radius shade fan at the promenade entry, 7.5 m high, with five ribs and a rib arc, standing over the steps (X 26…45, Y 320–339).

## 6. The vertical view (new third panel)

Panel 3 is a vertical view in two sections. Both use the same frame X/Y and the same style as the plans.

- **Section A–A′ — west → east at Y 330 m** (cut through the Lido north arm, the entry, the promenade, the shops and Lido Mile city). Along the cut 9.2 px = 1 m; heights 17 px = 1 m (×1.85); X −116…193 m; cut down to −4 m. Left to right: the ocean (−0.8 m), the Lido deck from X −94 (+0.3 m), the V-ramp duo (+4.6 m), the Flow Track rollers (+1.2–1.5 m), the Kelp House dome (+8.8 m), the Barrel Shell (+9.0 m) with the Barrel Bowl cut below the deck (−2.8 m), the Tidegate fan (+7.5 m), entry steps, 8 m of sand, the promenade deck at y 0 (open undercroft), the first-floor plate at +16.0 m on columns, the west balcony rail, the eight shops (+16.0 → +22.0 m), the back lane, Lido Mile city (+16.0 m; blocks to +21.0 and +22.5 m) on piles over the bay, and open air east of X 170.
- **Section B–B′ — north → south at X −58 m** (cut through Flow Yard, the Flow Track, the Tide Lagoon and the floating stage). Along the cut 12.5 px = 1 m; heights 30 px = 1 m (×2.4); Y 278–502 m. Left to right: Lido Beach sand (−0.45 m), the Lido deck from Y 313 to 472 (+0.3 m) on piles, the Boost Run crossing, the Flow Track rollers, Kelp Pool and the stage pool (surface −0.2 m, bed −2.6 m) with kelp, the floating stage on its float (+0.5 m), sand, and the bay at the peninsula corner (Y 494).

The heights panel in the right column of panel 3 lists every level from +22.0 m (shop roofs) down to −0.8 m (the bay and the ocean).

## 7. What stays from v6

- **Sunset Courts**: X −18…30, Y 368–448; bleachers, full + half basketball courts and roller rink — now inside the Lido curl.
- **Freeride Pier** reflected: X −292.08…54.84, Y 520–610.72, gates G2..G7 on the north edge (Y 520); **Nacre Heights** X 54–107.8, Y 518.3–612.4; **Moon Basin Apartments** X −0.6…49.0, Y 611.6–621.6.
- **Curved shoreline and sand peninsula** X −302…112, Y 510–651; the park Lido Beach at the west tip.
- **Cove Bridge**, the **observation deck** (X 44–54, Y 462–498), the **stair** (head X 102), the **eight doubled shops**, the back lane, **Lido Mile city** and the **communal waterfront pool** (+16.0 m, X 120–148, Y 452–490).
- **Palapas** move off the new deck: 6 along the shore north of the Lido (Y 96–262) and 2 south of it (Y 470 and 486). The four bonfire rings stay by the boardwalk.
- The first-floor plan is unchanged apart from the ghost of the new Lido beneath it and small label updates.

## 8. Questions for the creator

- **New:**
  - **N30.** Is the Tidal Lido size and curling-wave shape right (X −99…47, Y 300–480, around the Sunset Courts)?
  - **N31.** Three shell pavilions — Kelp House, Barrel Shell, Tidegate fan: keep this style, or push further?
  - **N32.** Boost Run route with 9 boost pads, the V-ramp duo, Barrel Bowl and the Xenoflora beds — right mix?
  - **N33.** Is the vertical view (sections A–A′ and B–B′) the right kind of extra view?
- **Still open from v6:** N13 (stair landing on the city side), N15 (enlarge Coonglove & Glass later?), N20 (city rotation), N22 (stair in the Nacre Plaza lane?), N25 (shop upstairs at +20.2 m), N28 (pool place and size), N29 (Cove Bridge route and width).

## 9. What this pass does not change

- Version 1 (`docs/lido-mile-map.png`), the v2 plans, v3a/v3b, v4, v5 and v6 stay for comparison.
- No game code, data, terrain, collision, test or build changes.
- Measured pieces (coast room, Freeride Pier, Nacre Heights, Moon Basin Apartments) keep their real coordinates. All new pieces are proposals.

**Files in this pass:** `docs/LIDO-MILE-PROMENADE-PLAN-V7.md` (this file), `docs/lido-mile-map-v7.png`, `tools/make-promenade-v7.py`, the updated `lido/index.html` (v7 block, and the side-by-side scrollboxes now show v7 next to version 1), a pointer in `docs/LIDO-MILE-PROMENADE-PLAN-V6.md`, a note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a note in `docs/LIDO-MILE-CITY-PLAN.md` section 4, a note in `docs/LIDO-MILE-PROMENADE-PLAN.md`, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

---

*Design proposal only, 27 Dec 2026. WD. Built from the creator's sixth Nacre Promenade brief and six reference photos; measured pieces follow the game coordinates. Version 1 stays unchanged.*
