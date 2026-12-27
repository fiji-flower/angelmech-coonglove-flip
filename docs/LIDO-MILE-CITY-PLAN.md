# The Lido Mile — city floor plan

**Build 0.002 · plan for review · 25–26 Dec 2026**

> Status: plan only. Nothing in this document is built in the game yet.
> The Lido Mile is a small seaside town on piers that joins Black Sand Cove
> behind Coonglove & Glass to the Lido shore of the Freeride Pier. It gives
> the hoverboard beach a far shore, gives the board a reason to exist between
> the cove and the park, and gives Fiji a street to race, a street to walk and
> a street full of silly shops to find by accident.
>
> Drawn map: `docs/lido-mile-map.png`. City character and sound: sections 12
> and 13. Philosophy and lore connections: `docs/LIDO-MILE-PHILOSOPHY.md`.

---

## 1. The idea

- **One far shore.** Today the Freeride Pier is a separate room and the cove
  ends at the glasshouse. The Lido beach becomes the far shore of the same
  bay. The town is the long way there: 345 m of quay, street and promenade.
- **Board first, never board only.** A rider can cross the whole town on the
  Longline in one run with hills, magnetic walls, roofs, rails and two gaps.
  A walker can cross the same town on flat sidewalks with a shop window every
  few metres. Neither line blocks the other.
- **The shortcut stays.** The old Sig out front of the shop (`mobPier` at
  world 55.65, 25.85) and the menu still launch straight to the park. The town
  is the road you take when you want the road.
- **Funny on purpose, quiet in the details.** Shop names are jokes. What is
  inside the window, taped to the door and painted on the floor is the small
  stuff Fiji finds while walking.
- **A race track you can live in.** The Longline is a one-way time-trial
  straight from the Hinge (u 6) to the Finish arch (u 338). The roofs and
  rails above it form the High Line. The park's own east edge completes the
  full circuit.

**The name joke.** They call it the Lido Mile. It is 338 m from the start
line to the finish arch. Nobody has re-measured it. The quarter stones at
u 84.5, 169 and 253.5 all say "APPROX." in small print.

---

## 2. What exists today (measured)

| Place | Where it is | Facts this plan uses |
| --- | --- | --- |
| Black Sand Cove (room `quay`) | world x 53.94..77, z 5.29..36.74 | East shore is the line x 77. Coonglove & Glass shell x 58..74, z 13.71..33.71. West door at (58, 19.21), garden door at (66.9, 13.71). |
| The Sig (`mobPier`) | world (55.65, 25.85) | Launch post in the cove. Needs a selected board and `coonglove.accessUnlocked`. Stays the fast travel. |
| Freeride Pier (room `freeride`) | park x -108..108, z -520..306 course units | `PARK_SCALE` 0.42 m per unit: 90.72 m x 346.92 m. Deck at y 0, sea at -0.935 park-group units. |
| Lido shore (park south) | park z -432..-518 | Sand from z -432, checker terrace -474..-446, pavilion -504..-478, east dune -484..-440, shore skirt to z -538.5, foam -538.2..-542.2, opal sun rings z -564. |
| Walk speed | 2.85 m/s (`explorer.js`) | 345 m is about 2 minutes of holding W. At an average board speed of 20 m/s it is about 17 seconds. |

**The park's east edge, from north to south.** The new town faces this line.
`u` is metres south of the park's north edge: `u = (306 - z) x 0.42`.

| Park landmark | Park z | u (m) |
| --- | --- | --- |
| Dreampunk Relay tower (roof 18.6) | 224..300 | 2.5..34.4 |
| Lantern pier stairs foot (x 85.25..89.25) | 207..222 | 35.3..41.6 |
| Lantern balcony pier (y 8.2) | 150..207 | 41.6..65.5 |
| East hill (x 62..98, h 6) | 51..105 | 84.4..107.1 |
| Pirate TV tower (roof 18.6) | -40..32 | 115.1..145.3 |
| Gap between Pirate TV and Signal Spire | -44..-40 | 145.3..147.0 |
| Signal Spire tower (roof 20.6) | -124..-44 | 147.0..180.6 |
| Venice bowls plaza; square pool rim at x 97.5 (z -226.5..-164.5) | -234..-126 | 181.4..226.8 |
| East giant hill, Lantern rolling street (h 21) | -334..-250 | 233.5..268.8 |
| Motel Nacre (x 52..88) | -392..-348 | 274.7..293.2 |
| Lido launch ramp (x 58..82) | -422..-400 | 296.5..305.8 |
| Lido beach, east of the pavilion (x 80..108) | -504..-518 | 340.2..346.1 |

---

## 3. The frame

**City metres.** `u` = metres south, 0 at the Cove Gate and the Hinge Plaza.
`v` = metres east of the park edge line, 0 at the park edge. All city heights
are y 0 on the park deck level, except the short G7 threshold ramp on the
Lido sand (gates, below). To compare with park units:
`park z = 306 - u / 0.42`, `park x = 108 + v / 0.42`.

**Footprint.** u 0..345.2, v 0..55 (sea wall). u 345.2 is park z -515.9, the
south edge of the Lido Gate; the town ends 1.7 m short of the park's south
bound (park z -520 is u 346.9). The town is built on piles east of the park
edge, like a bigger coastal deck. No existing park terrain, wall, rail, pool
or roof moves. The old walk stays as it is: alley, East Pier (x 3.4..26,
z 10.4..17.0), the Landing Quay decks, Black Sand Cove and the Coonglove &
Glass west door. G1 sits behind the glasshouse because the cove's east shore
at x 77 is the one place where that walk's shore meets open water toward the
park.

**Typical cross-section (v, metres).**

| v | Band | Width | Use |
| --- | --- | --- | --- |
| 0..2 | Park frontage | 2 | Low rail and gate openings. Gates only. |
| 2..8 | West Lane | 6 | Shopfront hops, Pit Stop bay, walking and slow riding. |
| 8..10.5 | West sidewalk | 2.5 | Window shopping, anchors, benches. Flat. |
| 10.5..19.5 | West row | 9 | Shops facing west; backs onto Tram Street. |
| 19.5..28.5 | Tram Street | 9 | Two tracks (v 21.6 and 26.4), stop islands v 23.2..25.6, the Diner tram, Depot bay. |
| 28.5..31 | East sidewalk | 2.5 | Window shopping, anchors. Flat. |
| 31..39 | East row | 8 | Shops facing west; roofs and magnet walls face the Longline. |
| 39..52 | Longline | 13 | Promenade. Town strip v 39..42 and sea strip v 50..52 are flat walking. Hills sit v 42..50. |
| 52..53 | Sea rail | 1 | Rail with one opening at the Hairpin Pier. |
| 53..55 | Shoulder | 2 | Rocks and sand. Not walkable. |
| 55+ | The bay | - | Water, the pier and the view. |

**Cross streets** cut v 2..52. Each one is flat and open to walkers.

| Street | u (m) | Width | Notes |
| --- | --- | --- | --- |
| A Steps Lane | 34..42 | 8 | G2 at the west end. |
| B Hill Lane | 98..104 | 6 | G3 at the west end. |
| C The Slot | 146..154 | 8 | No gate. Aligned with the tower gap at u 145.3..147.0. |
| D Bowl Lane | 204..212 | 8 | G4 at the west end. The Longline gap jump crosses it. |
| E Riviera Lane | 228..236 | 8 | G5 at the west end. |
| F Motel Lane | 290..298 | 8 | G6 at the west end. The Sundae Rail crosses it. |

**Gates.** Every gate is a seam between two rooms. A rider who crosses a park
gate keeps her speed, heading and board.

| Gate | Where in the city | Park side (park units) | Opens onto | Who |
| --- | --- | --- | --- | --- |
| G1 Cove Gate | u 0, v 12..24 (north end wall) | room `quay`, cove east shore world (77, 21.5) | Beach path behind Coonglove & Glass | walk, board |
| G2 Steps Gate | u 35..41, v 0..2 (Steps Lane) | x 108, z 208.4..222.7 | Lane at the Lantern pier stairs foot (x 89.25..108, z 207..223) | walk, board |
| G3 Hill Gate | u 99..103, v 0..2 (Hill Lane) | x 108, z 60.8..70.3 | Lane between the east hill foot (x 98) and the edge | walk, board |
| G4 Bowls Gate | u 205.5..210.5, v 0..2 (Bowl Lane) | x 108, z -183.3..-195.2 | 4.4 m deck lane between the square pool rim (x 97.5) and the edge | board, fenced walk lane |
| G5 Riviera Gate | u 230.5..233.4, v 0..2 (Riviera Lane) | x 108, z -242.8..-249.7 | Open deck at the Nacre Riviera gateway line, just north of the Lantern hill toe | walk, board |
| G6 Motel Gate | u 292.5..297.5, v 0..2 (Motel Lane) | x 88..108, z -390.4..-402.3 | Lane beside Motel Nacre's south-east corner and the Lido ramp | walk, board |
| G7 Lido Gate | u 341..345.2, v 0..2 | x 102..108, z -506..-516 | Lido sand east of the pavilion | walk, board |

Park gates G2..G7 need a selected board to enter the park, the same rule as
the Sig. Walking is free in the town and through G1. G7 has a viewing apron
on the city side so walkers can stand at the sand line without entering the
park. At G7 the Lido sand slopes from about -0.14 to -0.35 between x 102 and
x 108, so a flat 2 m timber threshold ramp (park x 102..106, z -510..-512)
sits on the sand to bring the path level with the gate; it changes no park
collision. G5 stops 0.3 m short of the Lantern hill toe, so its opening is
level deck too.

---

## 4. The whole town at a glance

**Panels A, B and C below** share one scale and one layout: 1 character =
2 m along `u`; each row is one `v` band from the cross-section. Rows run
top to bottom in the same order as the cross-section table (park side at the
top, bay at the bottom). Left is the cove, right is the Lido.

**Drawn map.** `docs/lido-mile-map.png` draws this section to scale (10 px
per metre, two panels joined at u 204): streets, all 42 lots by name, gates,
hills, walls, roofs, rails, the pier, a key and a cross-section. The panels
below and the tables in this document stay the source. `tools/make-lido-map.py`
draws the image from those tables: run `python tools/make-lido-map.py` from
the `coonglove-flip` folder after a number changes. The tool needs Pillow
and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`; it reads
the plan and writes `docs/lido-mile-map.png` in place.

**Bottom-floor proposals (26 Dec 2026).** `docs/LIDO-MILE-PROMENADE-PLAN.md`
and the three map plans `docs/lido-mile-map-v2a.png` (A The Long Stair),
`docs/lido-mile-map-v2b.png` (B Twin Stairs & Crescent) and
`docs/lido-mile-map-v2c.png` (C The Undercroft) add the Nacre Promenade,
the sand line and a grand stair under the bay side of this town. They keep
the top-floor layout and every number in this plan. None is picked yet;
`docs/lido-mile-map.png` is still version 1.

**Version 3 bottom-floor plans (26 Dec 2026, later).** `docs/LIDO-MILE-PROMENADE-PLAN-V3.md`
and `docs/lido-mile-map-v3a.png` / `-v3b.png` rebuild the bottom floor on
the real game map: the coast room (Coonglove & Glass, Eastern Pier, arcade
pier) and Freeride Pier in true coordinates, Freeride Pier turned 90° on
the south beach, doubled promenade shops, Nacre Heights and Moon Basin
Apartments in their measured layout, the stair (6.72 m wide) up to the
first floor at +12.0 m, and The Tidal Lido. The top-floor city keeps the
layout and numbers of this plan. None is picked yet; `docs/lido-mile-map.png`
is still version 1.

**Version 4 two-floor plan (26 Dec 2026, third brief).** `docs/LIDO-MILE-PROMENADE-PLAN-V4.md`
and `docs/lido-mile-map-v4.png` build on plan B: the Freeride Pier park is
turned 180° on the south beach (gates on the south edge), the eight doubled
shops sit on the top floor (+12.0 m) behind the promenade with the stair
leading up to them, Lido Beach and Nacre Riviera sit at the west shore,
Dreampunk Relay is a new ground-floor zone at the south-east, The Tidal
Lido is dropped, and the Lido Mile city (version 1, 345.2 × 55 m) is on
the top floor, east of everything, running north–south (X 114–169,
Y 36.74–381.94). The top-floor city keeps the layout and numbers of this
plan. None is picked yet; `docs/lido-mile-map.png` is still version 1.

**Version 5 wide-beach plan (27 Dec 2026, fourth brief).** `docs/LIDO-MILE-PROMENADE-PLAN-V5.md`
and `docs/lido-mile-map-v5.png` build on v4: Lido Beach is widened west–east,
The Tidal Lido and Sunset Courts (the v2 sports park) sit on the sand,
Freeride Pier keeps its 180° turn and sits on a sand peninsula, Nacre Heights
is attached again at the park east end (rotated with the park), the new
Dreampunk Relay zone is deleted (the real building is on the park), Nacre
Riviera is part of Freeride Pier, and the first floor is +16.0 m with the
stair in the Nacre Plaza lane. The Lido Mile city (version 1, 345.2 × 55 m)
is on the first floor, east of everything, running north–south (X 114–169,
Y 36.74–381.94). The city keeps the layout and numbers of this plan. None is
picked yet; `docs/lido-mile-map.png` is still version 1.

**Version 6 west-peninsula plan (27 Dec 2026, fifth brief).** `docs/LIDO-MILE-PROMENADE-PLAN-V6.md`
and `docs/lido-mile-map-v6.png` build on v5: Freeride Pier is reflected on the
X axis and moved west (X −292.1…54.8, Y 520–610.7) with Nacre Riviera at the
west tip (the park's own district, z −520…−234); Nacre Heights meets the
promenade south end (X 54–107.8, Y 518.3–612.4) north of Moon Basin
Apartments at the south (X −0.6…49.0, Y 611.6–621.6); the sand peninsula has a
curved shoreline (X −302…112, Y 510–651) and the park Lido Beach drops to the
ocean; the Lido Beach shore grows out to X −106 with The Tidal Lido (X −78…−30,
Y 366–452), Sunset Courts (X −18…30, Y 368–448), palapas and bonfire rings;
the communal waterfront pool is upstairs on the south terrace (X 120–148,
Y 452–490) beside the park; the Cove Bridge links Black Sand Cove to the
promenade north end. The Lido Mile city keeps its v1 layout on the first floor
at +16.0 m. None is picked yet; `docs/lido-mile-map.png` is still version 1.

**Version 7 Tidal Lido plan (27 Dec 2026, sixth brief).** `docs/LIDO-MILE-PROMENADE-PLAN-V7.md`
and `docs/lido-mile-map-v7.png` build on v6: the Tidal Lido grows into a
curling wave on the sand (X −99…47, Y 300–480; 1.58 ha) that wraps the
Sunset Courts, with the Flow Track pump loop (3.6 m ribbon, ≈ 163 m), a
V-ramp duo (4.6 m), the ocean ledge, the Barrel Bowl (2.8 m deep), the
Boost Run hoverboard line (5 m wide, ≈ 267 m, 9 boost pads), the Tide
Lagoon (three tide pools, floating stage r 5 m), Xenoflora beds and beach
patches, and three shell pavilions (Kelp House, Barrel Shell, Tidegate
fan). A third panel adds a vertical view: sections A–A′ (Y 330) and
B–B′ (X −58). All other pieces stay as v6. None is picked yet;
`docs/lido-mile-map.png` is still version 1.

**Version 8 clearance view (27 Dec 2026, seventh brief).** `docs/LIDO-MILE-PROMENADE-PLAN-V8.md`
and `docs/lido-mile-map-v8.png` build on v7 with the park heights in real
metres (park unit × 0.42 m): Signal Spire 8.65 m, Pirate TV, Slush
House and Dreampunk Relay 7.81 m, Lido lifeguard tower 8.82 m, opal
pavilion 3.61 m with a colonnade of 7.06 m. A fourth panel, the clearance
view, gives a north-looking elevation and a height ladder against the
+16.0 m first floor: nothing in Freeride Pier reaches +16.0 m, and the
tallest piece, the Nacre Riviera west hill at 9.66 m, leaves 6.34 m
clear. All other pieces stay as v7. None is picked yet;
`docs/lido-mile-map.png` is still version 1.

**Version 9 (27 Dec 2026, eighth brief).** `docs/LIDO-MILE-PROMENADE-PLAN-V9.md`
and `docs/lido-mile-map-v9.png` build on v8 after Angel City build 1. The
Nacre Promenade and its eight shops stay at grade (y 0), level with
Freeride Pier and the beach; the +16.0 m first floor begins east of it at
X 110 (plate X 110–170, Y 36.74–612.085); the Grand Stair starts on the
Nacre Heights walkway between the two tower rows (foot X 107.34, 16.8 m
wide, 80 risers × 0.2 m, 40.0 m run, head X 147.34); and the East
Extension carries the bay east from z 431 to X 170 (ground slab X
107.34–170, Y 518.635–612.085, East Court under the plate, Nacre East
Terrace above). Lido Mile city, the pool and everything from v7–v8 stay.
None is picked yet; `docs/lido-mile-map.png` is still version 1.

Panel key: `G1`..`G7` gates, `#` building, `.` paving or open ground,
`^` hill, `_` magnet wall span, `=` tram tracks, `:` stop island, `x` flush
level crossing, `K` Bowl Kicker, `L` Bowl Kicker landing, `S` start line,
`F` finish line, `P` (in SEA) Hairpin Pier, `~` bay, `DN` Ding Ding Diner,
`HG` Hinge, `MP` city map board, `LS` Last Shop kiosk, `CT` Pigeon Clocktower,
`RC` World's Largest Receipt, lot codes in section 5.

The panels are drawn at 2 m per character (the ride strip in section 6 at
4 m), so a gate or lot edge can sit up to one character from its exact value.
The tables give the exact metres.

### Panel A · Hinge Plaza, Steps Lane, Nook Row (u 0..104)

```text
      0         20        40        60        80
 FRONT |G1===============G2 =============================G3=|
 WLANE |.........RC.MP...    ............................   |
 WWALK |.................    ............................   |
 W ROW |     LS.     CT#     #A1##A2##..P..#A4##A5###A6##   |
 TRAM |........HG.======    ============================   |
 EWALK |.................    ............................   |
 E ROW |                     ##E1#####E2#####E3#####E4###   |
 WALL |                          ____________________      |
 LONGLN |...S^^^^^^^^^....    ............................   |
 SEA |~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|
```

### Panel B · Tram Row, The Slot, Signal Row, Bowl Lane, Pit Stop (u 104..236)

```text
      104     120       140       160       180       200       220
 FRONT |==================================================G4 ==========G5=|
 WLANE |.....................    .........................    ........    |
 WWALK |.....................    .........................    ........    |
 W ROW |#B1###B2###B3####B4##    #C1###C2###C3###C4###C5##    ###PS###    |
 TRAM |:::DN::::::==========    ===========:::::::::=====    ========    |
 EWALK |.....................    .........................    ........    |
 E ROW |##E5#####E6#####E7###     ##E8######E9#####E10##      ##GS###     |
 WALL |  _________________                   _________                   |
 LONGLN |...^^^^^^^^^^^^...x..    ^^^^^^^^^^^^...........KK    LL......    |
 SEA |~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|
```

### Panel C · Motel Row, Lido Landing, Lido Gate (u 236..346)

```text
      236         260       280       300       320       340
 FRONT |============================G6======================G7=|
 WLANE |...........................    ........................|
 WWALK |...........................    ........................|
 W ROW |#D1###D2###D3####D4###D5##     #F1##F2##F3###F4##      |
 TRAM |=======:::::::=============    =================.......|
 EWALK |...........................    ........................|
 E ROW | ##E11#####E12#####E13###      #E14###E15####E16##     |
 WALL |     __________________                                |
 LONGLN |..^^^^^^^^^^^^^^^^.........    .^^^^^^^^^^.........F...|
 SEA |~~~~~~~~~~~~~~~~~~~~PPPPPP~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|
```

Panel edges: the Hinge Plaza fills u 0..34; the Lido Steps fill u 336..345.2
(east row ends at 336, west row at 334). Tram tracks run u 22..332.

---

## 5. Lots, shops and jokes

The **west row** shops face the West Lane sidewalk (v 8..10.5). The **east
row** shops face the Tram Street sidewalk (v 28.5..31); their backs (v 39)
carry the magnet walls and roofs of the Longline. The Signal Exchange
building and roof run u 154..202; its shopfronts E8..E10 start 2 m in from the
Slot corner. Shopfronts are street-facing
displays: recessed windows, a door, a step no higher than 0.12 m. Only two
buildings have walk-in floors: the Ding Ding Diner tram and the Tram Depot
bay. All shops are drawn from the street; no shop interior is needed in this
pass.

### West row, north to south

| Code | u (m) | Front | What it is |
| --- | --- | --- | --- |
| A1 | 42..51 | Second Breakfast | A café open only for the fifteen minutes after you have eaten somewhere else. Sign: "BACK IN 15 MINUTES — DEC 22, TUESDAY". One warm plate in the window. |
| A2 | 51..60 | The Left Sock Exchange | Single socks on tiny pedestals; 40 left socks, one empty pedestal marked "reserved". "We accept right socks on consignment." |
| P | 60..70 | Hoverboard Parking (Day Rate) | An open lot, no building: three angled bays painted on the tiles, a meter, a sign: "DAY RATE: 0.00 — we just like saying 'Day Rate'." A cut-through from the West Lane to Tram Street. |
| A4 | 70..79 | Raccoon Title & Receipt Services | A counter window, a queue rope, a fist-sized rubber stamp and a framed paw print. "Stamp of approval: 1 credit. Receipts: free, and we keep them." |
| A5 | 79..89 | The Unclaimed Umbrella | Every umbrella left on the tram, for sale, all slightly bent. One pink umbrella on the rack: "if it is yours, you have already lost it once." |
| A6 | 89..98 | Tideglass Repairs | Lenses, watch glasses and tideglass. Glowing window line: "IF IT CATCHES A RAINBOW, WE CAN BEND IT BACK." |
| B1 | 104..113.5 | Closed For Lunch Since 1998 | Blinds half down, chalkboard: "SOUP OF THE DAY: RESIGNATION". It smells great. It has always smelled great. |
| B2 | 113.5..125 | Tram Depot No. 2 | "TRAMS, REPAIRS, APOLOGIES". Open walk-in bay (5 m wide, flat): one tram on blocks, half painted, destination board switched to "SORRY"; a spur track curves in from Tram Street. |
| B3 | 125..135.5 | Unsent Letters & Postcards | Pigeonholes floor to ceiling, a postbox, "POSTAGE DUE FROM YOU". One envelope in the window, addressed to "Later". |
| B4 | 135.5..146 | The Glass Slipper (Rejected) | A cobbler for hoverboards: glass slipper soles, deck wax, pastel grip tape. "We fix glass slippers. No questions." |
| C1 | 154..164 | Pirate Radio Nook · Signalwave 88.8 | A one-window studio with an ON AIR light and a live screen that shows the park radio station (Asphalt Aquarium FM or EchoDDT). "QUIET PLEASE — WE ARE LOUD." |
| C2 | 164..174 | Sticky Ghosts Arcade Outpost | One cabinet in the window: "TIDE TUNER II — GHOST MODE". Card: "Coming soon. Since Tuesday." The stool is empty. |
| C3 | 174..184 | The Library of Unfinished Books | Every book has a bookmark at the same page. "PLEASE RETURN THEM UNFINISHED." |
| C4 | 184..194 | Used Clouds | Gently used clouds: "low mileage, one previous owner". Window: a fluffy lamp and "TODAY'S CLOUD: PARTLY". |
| C5 | 194..204 | Sorry, We're Open | The sign has been flipped by mistake for years. Sells closing-down goods that never close. One chair, one lamp, one cat asleep in the window. |
| PS | 212..228 | The Pit Stop | Garage with an open flat bay (u 216..224), tyre stacks, counter at the back. "PIT STOP · SNACKS & SPOKES · OIL (emotional)". Two old fuel pumps outside are relabelled "CHARGE PUMPS — 99¢ — NOT ELECTRONS". |
| D1 | 236..246.6 | The Vacancy Museum | A museum of empty rooms: "all rooms available; that is the exhibit". A row of six little VACANCY signs in pastel colours, all lit. |
| D2 | 246.6..257.2 | One Night Only (Every Night) | A tiny revue bar. The marquee has lost letters: "NE NIGHT NLY". Posters for the owner's aunt's one-woman show. A piano plays two notes and stops. |
| D3 | 257.2..267.8 | The Nap Shop | Twenty-minute naps in hammocks in the window. "NO DREAMING INCLUDED — dreams sold separately at the newsstand." |
| D4 | 267.8..278.4 | The Last Pawn Shop Before the Beach | Takes winter coats, desk lamps, umbrellas and "a Tuesday"; sells sea glass, corks and single flip-flops. A Tuesday sits on the shelf with a tiny price tag. |
| D5 | 278.4..289 | Sandwich (The Original) | "SANDWICH — EST. LUNCH". A giant sandwich on the roof with one bite taken out. |
| F1 | 298..307 | Lido Realty: Beachfront Property (Not Beachfront) | Sells plots 400 m inland "with a view of the beach, from a chair". Window: a tiny beach in a jar. |
| F2 | 307..315.5 | Beach Umbrella Library | Borrow an umbrella for the day; return it "when the sun goes in". A wooden card catalogue and pastel umbrellas hanging like books. |
| F3 | 315.5..324 | The Flip-Flop Shrine | 412 single left flip-flops nailed to the wall; 6 right ones in a glass case. "PATRON SAINT OF THE TIDE — donations welcome, footwear optional." |
| F4 | 324..334 | Lido Bathhouse | Open colonnade with pastel changing-room doors. Two stand open: one has a bench, one has a mirror with a note "you look fine". Foot shower at the corner (press E). |

### East row, north to south

| Code | u (m) | Front | What it is |
| --- | --- | --- | --- |
| E1 | 42..56 | The Button Museum | 3,000 buttons, none labelled. Entry: 2 credits or one button. Window: the World's Largest Button (1.5 m) on a velvet stand. "PLEASE DO NOT PRESS." |
| E2 | 56..70 | Pigeon Clocktower Souvenirs | Snow globes, pigeon feed and little clocks, all three minutes early. "Matches the tower." |
| E3 | 70..84 | Bounce & Bounce | Sells one ball. "It is a lifestyle." Window: one bouncy ball on a cushion, tag: "SOLD — but you may look." |
| E4 | 84..98 | Future Lost & Found | Shelves of things you have not lost yet: one glove, one earring, an umbrella, a library card, a Tuesday. Every tag reads "NOT LOST YET". |
| E5 | 104..118 | Moth & Lamp Museum | Three lamps and one very happy moth. "Please do not tell the moth." A moth shadow moves on the window. |
| E6 | 118..132 | The Department of Small Weather | Issues weather over a tiny counter: "Today: 20% chance of drizzle in one square metre. Apply within." Barometer, rubber stamp, one form in triplicate. |
| E7 | 132..146 | The Right Sock Orphanage | Pairs with the Left Sock Exchange across the street. Socks in tiny beds. "Every right sock deserves a second chance." |
| E8 | 156..171 | Postcards From Places You Just Left | Postcards of this street, photographed ten seconds ago. "By the time you send them, they will be historical." |
| E9 | 171..186 | The Second Cup | A quiet tea shop: one cup in the window, one empty stool. "The second cup is always for someone else." A soft nod to the arcade, no lore. |
| E10 | 186..201 | Board Bands & Bandages | Grip tape, plasters and stickers: "I WALL-RODE THE SIGNAL EXCHANGE AND ALL I GOT WAS THIS STICKER". Free plaster with every sticker. |
| GS | 213..227 | The Grandstand & Race Office | Street-level race-office window with the records board; bleachers above facing the Longline (Pit Roof, riders only). |
| E11 | 238..254 | Sunscreen for People Who Never Go Outside | SPF 900, "a souvenir bottle in every window, unopened". The owner has never been to the beach and lives 60 m from it. |
| E12 | 254..270 | The Silent Disco (Closed) | A former silent disco that now sells quiet in jars: small, medium, large. "Quiet: locally sourced." |
| E13 | 270..286 | Souvenir & Regret | Snow globes of the city, "I survived the Slot" mugs, postcards; back shelf: "regrets, gently used, 2 for 1". |
| E14 | 298..310 | Scoop of the Day: Yesterday's | Ice cream kiosk. "Today's flavour: tomorrow." A giant melted cone on the roof with one slow drip. |
| E15 | 310..323 | The Lido Cinema (One Seat) | One seat, one screen, one film: "THE SEA" (a live screen of the waves). "Showtimes: all day, every day." |
| E16 | 323..336 | Sand (Bulk) | Sells sand by weight. "Yes, it is the sand from next door. No, you may not ask." Bins, a big scale, a chair-sized scoop. |

### Hinge Plaza (u 0..34) sightseeing

| Spot | u, v | What it is |
| --- | --- | --- |
| The Hinge | u 16..20, v 22..26 | A 7 m steel hinge with a two-faced sign; it turns a quarter turn on a slow cycle and on E. Face A: "YOU ARE HERE". Face B: "STILL HERE". Tram buffer stop right behind it. |
| City map board | u 24..27, v 9..10 | A 4 x 3 m plan of the town with a light for each district. "YOU ARE HERE" at the Hinge. |
| The Last Shop Before the City | u 11..16, v 10.5..15.5 | A 5 x 5 m kiosk that sells one thing: directions. "I'm going to the city." — "Then you want the shop before the shop before the city." |
| World's Largest Receipt | u 18..22, v 6..8 | A 12 m paper strip curling over a rail: hinge 4.00, 338 x metres @ 0.01, parking 0.00, "TOTAL 127 credits". |
| Pigeon Clocktower | u 27..32, v 12..18 | A 10 m pastel tower, three minutes fast for eleven years. Pigeons sit on the minute hand. |
| Board rack | u 20..24, v 6..8 | Eight empty slots. "Take a board, leave a board. Nobody has ever left one." For walking, the rack is scenery. |

### More sightseeing along the mile

| Spot | u (m) | What it is |
| --- | --- | --- |
| Next Tram board | 106, island | Painted board on the island: "NEXT TRAM IN 4 MINUTES". The digits never move. |
| Tram bell and shelter | 108..116, island | Bench, a bell on the shelter pole (E), a pigeon that does not move, a lost glove. Two smaller shelters wait at stops u 176..194 and u 250..264, empty. |
| Ding Ding Diner | 112..122, west track | A parked tram car turned into a diner. Walk in from the island. "DING DING DINER — ALL DAY BREAKFAST, ALL NIGHT REGRET". A cup on the counter is "almost ready". |
| Tram Depot apology board | 116..121, bay | "TRAM 12 IS UP ON BLOCKS. ITS DESTINATION BOARD STILL SAYS SORRY." |
| The Slot postcard view | 149..151, v 4..6 | A brass "STAND HERE" plate at the west end of the Slot; the street frames the park towers through the tower gap. |
| The Hairpin Pier | 276..288, v 51..90 | A 39 m timber pier with a round end (semicircle radius 6, centre u 282, v 84). Benches, a 25¢ telescope that is not plugged in, a plaque: "320 m from the Cove Gate. Still not at the Lido." |
| The Last Crest | 300..320, Longline | The last rise: the pavilion dome, the checker terrace, the sea and the opal sun rings come into view at once. |
| Lido Steps | 334..345.2 | Open end plaza: finish arch at u 338, finish bell, a floor compass, benches facing the bay. |
| Lido Gate | 341..345.2, v 0..2 | A small `LIDO NACRE` arch onto the sand. Sign: "You have reached the shore. The rest of the park is that way." |

---

## 6. The ride plan

**Ride strip.** 1 character = 4 m. `S` start, `F` finish, `^` hill, `_`
magnet wall, `=` roof deck, `-` rail, `x` flush level crossing, `K` Bowl
Kicker, `L` Bowl Kicker landing, `P` Hairpin Pier mouth, `A`..`F` cross
streets.

```text
       0    20   40   60   80   100  120  140  160  180  200  220  240  260  280  300  320
 LONGLN | S^^^^                     ^^^^^^     ^^^^^^      K  L      ^^^^^^^^ PPP   ^^^^^    F  |
 WALLS  |             __________    ________          ____            _________                 |
 ROOFS  |          ==============  ==========  ============   ====  =============               |
 RAILS  |                ----------                      ------        -------------            |
 CROSS  |         A               B           C              D     E              F             |
```

### Feature table

Every feature uses a primitive the game already has: hills are terrain mounds,
walls are magnetic facades with a roof, rails are rounded point lists, ramps
are wedges, roofs are solid or open decks. No new physics is needed. Rows 1
to 19 follow the Longline southward; `High Line` rows sit above it. W3
(Signal Wall) is the Longline way up to the Signal Roof; the High Line race
below reaches that roof by the Slot jump instead.

| # | Feature | Type | u (m) | v (m) | Size / height | Line | Entry | Exit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Start arch and pad | gantry | 6 | 39..52 | - | Longline | - | - |
| 2 | Hinge Hump (H1) | hill | 8..26 | 42..50 | 3.2 high | Longline | any | Longline u 28; Q at the crest for extra air |
| 3 | Nook Wall (W1) | magnet wall | 52..92 | 39 | 5.4 high, Nook Roof y 5.4 | High Line | 14+ m/s | Nook Roof (u 42..98, v 31..39) |
| 4 | Washing Line | rail | 66 -> 107 | 36 -> 45.5 | y 6.4 to 1.0, three shallow dips | High Line | 6+ m/s | Longline u 107, across Hill Lane |
| 5 | Tram Hump (H2) | hill | 110..134 | 42..50 | 2.2 high | Longline | any | Longline u 136 |
| 6 | Level crossing | flush tracks | 140..143 | 39..52 | 0 | Longline | 10+ m/s | small rattle, no speed loss |
| 7 | Tram Wall (W2) | magnet wall | 108..142 | 39 | 6.0 high, Tram Roof y 6.0 | High Line | 14+ m/s | Tram Roof (u 104..146, v 31..39) |
| 8 | Slot jump | roof gap | 146..154 | 33..37 | 8 m gap, 6.0 up to 6.2 | High Line | 15+ m/s with Q | Signal Roof (u 154..202, v 31..39) |
| 9 | Signal Slide (H3) | hill | 154..178 | 42..50 | 4.8 high | Longline | any | Longline u 182 |
| 10 | Signal Wall (W3) | magnet wall | 180..198 | 39 | 6.2 high, Signal Roof y 6.2 | High Line | 14+ m/s | Signal Roof (u 154..202, v 31..39) |
| 11 | Drop Line | rail | 194 -> 219 | 35 | y 7.2 to 5.0 | High Line | 6+ m/s | Pit Roof u 219 (y 4.8), across Bowl Lane |
| 12 | Pit Drop | roof drop | 221..227 | 39 | 4.8 drop | High Line | any | Longline u 227; brace with Space |
| 13 | Bowl Kicker + landing | two wedges | 201..204 and 212..216 | 42.5..48.5 | 1.4 high, 8 m gap | Longline | 14+ m/s | Longline u 217; zebra crossing at v 48.5..52 |
| 14 | Long Down (H4) | hill | 240..272 | 42..50 | 3.6 high | Longline | any | Longline u 276 |
| 15 | Hairpin Pier loop | rail, one loop | 274.5 -> 289 | 47.5 at the ends, legs at 278 and 286, arc to v 88 | y 1.1, 1.6 near the far end, about 89 m long | Longline | 6+ m/s | Longline u 289, same heading south |
| 16 | Motel Wall (W4) | magnet wall | 246..282 | 39 | 5.0 high, Sundae Roof y 5.0 | High Line | 14+ m/s | Sundae Roof (u 238..288, v 31..39) |
| 17 | Sundae Rail | rail | 250 -> 300 | 35 -> 45.5 | y 6.1 to 1.0 | High Line | 6+ m/s | Longline u 300, across Motel Lane |
| 18 | Last Crest (H5) | hill | 300..320 | 42..50 | 2.0 high | Longline | any | Longline u 322; Q at the crest for the Lido Leap |
| 19 | Finish arch | gantry | 338 | 39..52 | - | Longline | - | Lido Steps, gate G7 at u 341..345.2 |

**Clearing the gaps.** A Q hop leaves at 8.1 m/s up against gravity 18, so it
stays in the air about 0.9 s. At 15 m/s that is about 13.5 m of travel and
still about 0.9 m of height after 8 m. The Bowl Kicker gap is 8 m and flat.
The Slot gap is 8 m with a 0.2 m rise. Both clear with room to spare. A rider
below the entry speed simply uses the flat street: every gap has a flat
bypass next to it. The table entry speeds are targets for the first physics
probe, not measured results.

### The three races

| Race | Route | Length | Start | Finish |
| --- | --- | --- | --- | --- |
| The Lido Mile Sprint | Hinge to Lido on the Longline. Any mix of hills, gaps, walls and the pier rail. | 332 m (u 6 to 338) | Start arch, u 6 | Finish arch, u 338 |
| The High Line | Hinge Hump, W1, Nook Roof, Washing Line, W2, Tram Roof, Slot jump onto Signal Roof, Drop Line, Pit Roof, Pit Drop, W4, Sundae Roof, Sundae Rail, Last Crest, Finish. Three walls, three rails, one roof gap, one roof drop. | about 360 m | Start arch, u 6 | Finish arch, u 338 |
| The Full Circuit | Sprint to the Finish, G7 onto the Lido sand, then north through the park's east line (Lido sand and Motel Nacre lane, east giant hill, Riviera lane, square pool lane, Signal Spire wall, Pirate TV wall, east hill, Lantern pier), out at G2 Steps Gate, Steps Lane back to the Hinge. At the east giant hill the east shoulder is only 0.84 m wide, so the park leg goes over the hill's north face and down its south side, or swings west of it at x < 64. | about 0.8 km | Start arch, u 6 | Start arch, u 6 |

**Sector boards.** Split 1 gantry at u 104 (Hill Lane), Split 2 gantry at u 204
(Bowl Lane), finish board at u 338. Sectors: u 6..104 is 98 m, u 104..204 is
100 m, u 204..338 is 134 m. Each board shows the last run's sector and the
best run (three 512 x 128 panels). Best times save to
`state.miles` (field list in section 10). The park's `state.mobility.best` is
not touched.

### Flow notes

1. **One line, two speeds.** The Longline is the speed line. Every hill sits
   in v 42..50 and leaves a 3 m flat strip on the town side (v 39..42) and a
   2 m flat strip on the sea side (v 50..52). Walkers and slow riders use the
   flat strips; the wall feet (v 39) stay clear.
2. **Every jump lands on the Longline.** Washing Line (u 107), Pit Drop
   (u 227), Bowl Kicker (u 216), Hairpin Pier (u 289), Sundae Rail
   (u 300). A rider can always bail to the flat street and keep her run.
3. **Wall, roof, rail, drop.** Each High Line block is the same rhythm:
   climb the wall on the way in, ride the roof, latch the rail, land ahead on
   the next roof or the Longline. The roof height steps down toward the Lido:
   5.4, 6.0, 6.2, 4.8, 5.0. The tallest roof is the Signal Exchange, at the
   middle of the town, so the skyline rises to the middle and falls to the sea.
4. **No wall after u 300.** The Lido Landing is flat and wide for the sprint
   and the Lido Leap. Nothing blocks the view of the shore.
5. **Cross streets are slow zones by design.** The Longline narrows between
   the walls on the town side and the sea rail on the sea side at Bowl Lane;
   bollards at the corners light up when a rider is near. The zebra at Bowl
   Lane sits at v 48.5..52, beside the kicker, never behind it.
6. **Rail hairpin.** The Hairpin Pier rail is one continuous line: south along
   the sea strip, out to sea, a 4 m-radius turn at the round end, back, and
   out onto the Longline at u 289 heading south again. Entry at 6+ m/s; the
tight arc is the same kind of rounded rail curve as the Venice south shore
hairpin.

---

## 7. The walking plan

**The walk line.** From G1 to G7 the walking route stays on flat paving:
the Hinge Plaza, the West Lane sidewalk (v 8..10.5), the cross streets, the
Tram Street islands, the east sidewalk (v 28.5..31) and the Longline's town
strip (v 39..42). Every anchor sits within 1.65 m of this line, the same
reach as the Coonglove tank anchors.

**The full walk.** Cove door to the Hinge is about 19 m across the cove and
the gate. Hinge to Lido Gate is 345 m. Add the Hairpin Pier out-and-back
(about 78 m) and the Slot detour, and the full walk is about 435 m: about 2.5
minutes at 2.85 m/s without stopping, or a good ten minutes with every window
read. If Fiji walks from the cove gate to the Lido Gate without riding, set
`state.miles.walked = true` and the Lido Gate line changes.

**No step-ups.** Walking has no step-up in this game, so every walking line
is flat. Shop doors are display doors (closed). The two open floors (Diner,
Depot bay) have flat thresholds. Stairs, bleachers and roofs are for riders
only or scenery.

### Walk anchors and lines

`E` prompts, shaped like existing anchors: id, name, position, lines. Lines
are first drafts for `data/disc.js` `things`.

| id | u, v | Prompt | Line (draft) |
| --- | --- | --- | --- |
| lmMap | 25.5, 9.5 | Read the city map | "THE LIDO MILE. 345 metres of town, 338 metres of race. Whoever named it had a beautiful amount of confidence." |
| lmHinge | 18, 22 | Turn the Hinge | "The Hinge turns a quarter turn and stops. Both faces say YOU ARE HERE. — Helpful." |
| lmKiosk | 13.5, 9.5 | Visit the Last Shop Before the City | "I'm going to the city." — "Then you want the shop before the shop before the city." — "I'll come back." — "That's the spirit." |
| lmReceipt | 20, 7 | Read the World's Largest Receipt | "Hinge 4.00. 338 metres at 0.01 each. Parking 0.00. Total: 127 credits. — It costs exactly what I have. That feels personal." |
| lmStoneA | 84.5, 9.5 | Read the quarter stone | "1/4 LIDO MILE (approx.). The plate has four little footprints and one large sigh." |
| lmTramBoard | 106, 23.5 | Read the tram board | "NEXT TRAM IN 4 MINUTES. The sign has said four since it was installed. The digits have not moved once." |
| lmBell | 108.5, 23.5 | Ring the tram bell | "Ding. The tram is not coming. The bell was still worth it." |
| lmDiner | 116, 23.5 | Look into the Ding Ding Diner | "Two booths, one counter, one cup of tea that is almost ready. It has been almost ready for years." |
| lmDepot | 118.5, 16 | Read the apology board | "TRAM 12 IS UP ON BLOCKS. ITS DESTINATION BOARD STILL SAYS SORRY. — Same, tram. Same." |
| lmSlot | 150, 5 | Stand in the Slot view | "Two towers, one gap, one clean rectangle of the park. Somebody put a brass plate here so nobody would walk past it." |
| lmStoneB | 169, 30 | Read the half stone | "1/2 LIDO MILE (approx.). Half of a mile that was never a mile. Still a nice place to stand." |
| lmPitStop | 220, 16.5 | Ask at the Pit Stop counter | "Snacks, spokes, and oil (emotional). — What's the oil for? — The oil is for the riders." |
| lmBoard | 220, 30.5 | Read the race noticeboard | "SPRINT, HIGH LINE, FULL CIRCUIT. Somebody has scratched 'PIT LANE 5 km/h (good luck)' onto the paint." |
| lmStoneC | 253.5, 9.5 | Read the three-quarter stone | "3/4 LIDO MILE (approx.). The last quarter is downhill and the sea is already cheering." |
| lmPierTelescope | 280, 85 | Look through the 25¢ telescope | "It takes 25 cents. It is not plugged in. It works anyway. The Lido looks close. It is not." |
| lmPierPlaque | 284, 85 | Read the pier plaque | "320 m from the Cove Gate. Still not at the Lido. — Whoever wrote this had a long lunch." |
| lmShrine | 320, 9.5 | Count the left flip-flops | "412 left. 6 right. The right ones have their own glass case and a small sign: 'PATRON SAINT OF THE TIDE'." |
| lmShower | 334.5, 9.5 | Rinse your feet | "Sand: removed. 0.3 kg. You feel lighter." |
| lmFutureLost | 91, 30.5 | Look in the Future Lost & Found | "One glove. One umbrella. One Tuesday. All tagged NOT LOST YET. — I'd like to keep it that way." |
| lmFinishBell | 339, 42 | Ring the finish bell | "Ding. A clean run. (Or: Ding. A nice walk.)" |
| lmLidoSign | 343, 6 | Read the Lido gate sign | "LIDO NACRE — this way. Took the long way. Worth it." (Adds "You walked the whole Lido Mile." when `walked` is true.) |

### Small details by district (no prompt needed)

- **Hinge Plaza:** hopscotch painted in pastel on the West Lane ("1, 2, 3,
  5, 8, 13"); a bent lamp post with a plaster on it; a bench plaque: "FOR
  WHOEVER GETS HERE FIRST"; a pigeon standing on one leg by the receipt.
- **Nook Row:** a parking meter that reads "FREE"; a shop cat in the Button
  Museum window; chalk on the corner: "SORRY FOR THE NOISE — THE FUTURE LOST
  & FOUND IS MOVING IN"; a vending machine at A6 that only sells stamps; the
  bathroom-tile mosaic of a wave outside A5.
- **Tram Row:** newspapers on the island bench ("THE LIDO LEDGER — TODAY:
  TOMORROW, PROBABLY"); a single lost glove; a warm bakery smell at B1; a
  paint tin and a kettle by the Depot bay; the Diner's door mat: "wipe your
  fins".
- **The Slot:** a bench facing the towers; the brass "STAND HERE" plate; a
  painted rectangle on the north wall: "WISH YOU WERE HERE (you are)".
- **Signal Row:** a cracked tile with a hand-painted star and "EVERYTHING
  OKAY?" tape on it; a bench with a plaque: "IN MEMORY OF THE TIDE. IT CAME
  BACK."; a small library box on the sidewalk at C3 with one book missing.
- **Pit Stop:** a stack of tyres with one painted pastel pink; a chalkboard:
  "TODAY'S LAP: YESTERDAY'S"; pit-lane arrows and a 5 km/h sign with "(good
  luck)" in marker.
- **Motel Row:** a row of deck chairs on the pier; a fishing line with no
  hook ("NO FISHING — THE FISH ARE UNION"); the Nap Shop's hammocks; a
  sandwich-shaped bench outside D5.
- **Lido Landing:** the foot shower; a rack of beach umbrellas; a sign at
  Sand (Bulk): "DO NOT TAKE THE SAND HOME. IT KNOWS THE WAY BACK."; a chalk
  sun on the paving with a queue rope; the finish bell.

---

## 8. Finding it by accident

**From the cove (first discovery, no board needed).** After the latch opens
Coonglove & Glass, the east beach strip behind the glasshouse (world x 74..77)
gets a small gate at (77, 21.5). A new door prompt at the garden door says
"There is a second path behind the glasshouse." The gate leads to the Hinge
(u 0). The Sig stays where it is at (55.65, 25.85); it still launches to the
park. Its plate gets one extra line: "Or take the Lido Mile. 338 m, on foot
or on the board."

**From the park.** G7 on the Lido beach is the first thing a rider sees when
she turns around at the shore: a low arch where the edge rail breaks, with
footprints in the sand leading to it. The other gates (G2..G6) are breaks in
the park's east edge rail with a small sign that names the street. If she
rolls through at any speed she is in the town at the same u.

**On the map.** Once G1 or G7 has been used, the field map adds the town on
its own room panel with pins for the Hinge, the Diner, the Slot, the Hairpin
Pier and the Lido Gate. The existing 21 pins (all in quay, shop, upstairs,
merch and roof) stay as they are.

**Story beats.** No main-story flag changes. New journal entry `lidomile`,
with three short versions chosen by state: walked, rode, raced (with a time).
A new line when stepping onto the Lido sand through G7 from the city:
"A whole shore. I thought the park was just a park."

**The shared station.** The Pirate Radio Nook screen follows the same park
radio station as the Moon Basin wall TV (Aquarium or EchoDDT), so both shores
play the same station. The Nook's speaker is a quiet mix of that station
inside a 6 m radius.

---

## 9. Signs, map and sound

### New sign-art boards (for `mobility/sign-art.js` later)

| Id | Size | Kind | Content |
| --- | --- | --- | --- |
| lido-mile-welcome | 1024 x 256 | static | Arch: "THE LIDO MILE · 338 m (they call it a mile)" |
| lido-mile-map | 1024 x 768 | static | The city plan with "YOU ARE HERE" at the Hinge |
| hinge-sign | 768 x 384 | static, both faces | "YOU ARE HERE" / "STILL HERE" |
| last-shop-kiosk | 512 x 256 | static | "THE LAST SHOP BEFORE THE CITY — directions only" |
| receipt | 384 x 1024 | static | The itemised receipt, total 127 credits |
| next-tram | 512 x 192 | static | "NEXT TRAM IN 4 MINUTES" (the digits never move) |
| ding-ding-diner | 1024 x 256 | static | "DING DING DINER · ALL DAY BREAKFAST · ALL NIGHT REGRET" |
| tram-depot | 768 x 256 | static | "DEPOT No. 2 · TRAMS · REPAIRS · APOLOGIES" |
| pirate-radio-nook | 512 x 256 | live, station | Aquarium / EchoDDT art plus ON AIR, from `TuesdayMobility.station()` |
| city-split-1, city-split-2, city-finish | 512 x 128 each | live on finish | Sector and best times |
| motel-row-shops | 768 x 256 | static | One shared strip: Vacancy Museum, One Night Only, Nap Shop |
| sandwich-roof | 768 x 256 | static | Giant sandwich sign |
| flip-flop-count | 768 x 384 | static | "412 LEFT · 6 RIGHT" |
| lido-finish | 1024 x 256 | static | "FINISH · LIDO MILE" |
| lido-gate-sign | 512 x 256 | static | "LIDO NACRE — this way to the sea" |
| lido-cinema | 512 x 256 | live, 6 Hz | "NOW SHOWING: THE SEA" wave loop (the only continuous one) |

Five of the 18 boards are live: pirate-radio-nook (repaints only when the
station changes), the three sector boards (only when a new time arrives) and
lido-cinema (the only continuously animated one, 6 Hz). The other 13,
including the Next Tram board, are static. The existing 35-board, 47-plane
counts change only when these are built.

### Field map

The town is a tall thin room (345 x 55 m). `fieldmap.js` draws it from the
same `LidoMile` data as the world: lot blocks, roofs, hills, rails, gates and
anchors, using the existing CRT palette (plum glass, orange lots, pink
rooms). The full map panel fits the strip by height and pans with Fiji, or
turns the strip sideways; the small radar keeps the same scale as the park.
Pins: Hinge, Diner, Slot, Hairpin Pier, Lido Gate, plus one per discovered
shop cluster.

### Sound

See section 13 for the full sound plan: area beds, point emitters, the
flicker layer, the audio wiring and the proposed checks. Short version: soft
surf grows from Tram Row to the Lido; gulls and the park radio (inside 6 m of
the Pirate Radio Nook); a two-note piano at the Diner; and synthesized bell
and shower cues, all offline-safe.

---

## 10. Build notes

**New data module.** `mobility/lido-mile.js` (global `LidoMile`), shaped like
`mobility/rooftop-course.js`: `bounds` (u 0..345.2, v 0..55), `streets`,
`lots`, `roofs` (solid + open), `walls`, `rails`, `hills`, `ramps`, `gates`,
`anchors`. Room-local axes: x = v (east), z = -u (south is -z, the same
heading convention as the park).

**Room.** A new `lidomile` room in `data/disc.js`: name "The Lido Mile", sub
"Cove to Lido · pier town", bounds x 0..55, z -345.2..0. Portals pair through
`TuesdayCoast.portals`-style anchors: G1 with `quay`; G2..G7 with `freeride`.

**Riding and walking in one room.** Recommended: `lidomile` runs the ride
host like `freeride` and adds a step-off switch. Entered from the cove on
foot, she walks. Entered with a board selected, or through a park gate, she
rides. B steps off to walk (the same flat collision), B mounts again. Walking
and riding share one geometry list, so no wall is ever a different shape for
either host.

**Gate seams.** Riding through a gate moves her to the paired room at the
matched u, keeping speed, heading and board. In `freeride`, the park-clamp
gets gate exceptions at x 108 for the six z ranges in section 3, exactly the
way the Moon Basin lobby bay already opens the west edge. No other park
physics, terrain, wall, rail, pool or roof changes.

**Decorator.** `decorateLidoMile` next to the other decorators in
`mobility/integration.js` (or its own file if it grows): deck tiles, lot
fronts, awnings, signs, palms, lamps, tram tracks, the Diner and Depot
interiors, the Hinge, the pier. Reuse the `LIDO_SAND` colours for the plaza
and the beach-coloured paving at G7. Reuse existing tile, palm and lamp
primitives to keep draw calls near the park's.

**Sky, storm, save.** The town uses the Freeride sky and dynamic moons (it
looks onto the same park) and takes part in storms like `quay` and
`freeride`. New optional save fields, the single list: `state.miles = {sprint,
highLine, lap, walked, seen, flicker, undercroft}`: four race best times
(seconds, 0 = none), `walked` and `seen` booleans, `flicker` 0..2 (reveal
stage, section 12.7), `undercroft` boolean. Existing cards load them as zeros
and false. `state.mobility` keys are untouched.

**Phases.**

| Phase | What | Done when |
| --- | --- | --- |
| 0 | This plan, names and coordinates locked | Reviewed by the creator |
| 1 | Hinge Plaza, Nook Row fronts, Longline to Hill Lane, G1, G2, G3, cove path | Walk from the cove door to the park at the Lantern stairs; scale feels right |
| 2 | Tram Row, Diner, Depot, Slot, Signal Row fronts, Bowl Lane and Kicker, Motel Row, Lido Landing, G4..G7, Finish | The 332 m sprint runs end to end, walking line flat the whole way |
| 3 | Nook Roof, Tram Roof, Signal Roof, Pit Roof, Sundae Roof, W1..W4, Washing Line, Drop Line, Hairpin Pier loop, Sundae Rail, Slot jump | High Line and full circuit run clean; each landing tested at its entry speed |
| 4 | Shops, signs, live boards, 21 anchors and lines, details, sound, field map, journal | Every anchor reachable on foot; every line reads right |
| 5 | Playtest and tuning | Speed targets, gate speeds, walking clearances, phone frame rate checked |

**Checks for the build.** A new `tests/lido-mile-unit.cjs`:
lots stay inside their rows and u ranges with no overlap; gates stay inside
the park z ranges and clear of park towers, hills, roofs and walls; hills and
ramps stay inside v 42..50 and clear of the flat strips; every rail point
is above its base surface and ends on a named roof or on the Longline; physics
probes with `HoverboardPhysics` for every entry speed (Hinge Hump, Washing
Line latch and landing, Slot jump, Bowl Kicker gap, Drop Line, Pit Drop,
Hairpin Pier loop, Sundae Rail, Last Crest); walking probes that every anchor
is within 1.65 m of flat paving at least 1.2 m from wall feet and landing
zones; portal pairs both ways; live boards read the station and the best
times; new sign ids registered. Update the `2t` board/plane counts and add a
field map check when the boards and map land. Existing PASS counts stay as
they are until then.

---

## 11. Open questions for the creator

1. **Room or extension?** This plan assumes a separate `lidomile` room with
   seven seams. The alternative is to extend the park room eastward, which
   costs more park-bounds and physics changes. Recommended: separate room.
2. **Board at the cove gate?** Recommended: walking into the town from the
   cove needs no board, and park gates need a selected board (same rule as
   the Sig). The other choice is to hand her a spare board at the rack.
3. **Interiors.** Only the Ding Ding Diner tram and the Depot bay have open
   floors; everything else is a window shop. Add one or two enterable shops
   later only if a favourite needs it.
4. **The name and the joke.** "The Lido Mile", 338 m, "approx." on every
   stone. Easy to rename before any sign is painted.
5. **Race emphasis.** Recommended: Sprint and High Line first, full circuit
   in phase 3. A reverse direction (Lido to Hinge) is possible but the hills
   and roof drops are laid out for southbound runs.
6. **Lore weight (expanded 25–26 Dec 2026).** Section 12 adds the creator's
   direction: a town emptied on Tuesday 22 December when the harbour ferry
   crashed in the bay (cause open: an earthquake or an underwater or
   underground mystery), kept flickering by ghosts, raccoons, tideglow power
   and a secret group of underground ravers who turn out to be the last
   survivors. The plan keeps this in a thin layer (signs, sounds, the flicker
   in the lights); the raver reveal is optional and late. The arcade's open
   questions (the cup's owner, the ghost's identity, the token, the Butterfly
   Gang route) stay open. Open: how many raver clues to show before the
   reveal, and whether the undercroft becomes a real room. The full
   philosophy and lore connections are in `docs/LIDO-MILE-PHILOSOPHY.md`.

---

## 12. City character: names, look and lore

**The city in one line.** A pastel seaside town that closed for lunch and never
quite reopened: recently deserted, still lit, still polite, and quietly kept
alive by the ones who never left. This section records the creator's direction
of 25 Dec 2026: the town flickers with ghosts, raccoons and small neighbours,
runs on renewable energy, and hides a group of underground ravers who turn
out to be some of the last survivors.

**What emptied the town (26 Dec 2026).** On Tuesday 22 December the harbour
ferry crashed in the bay with most of the town's people aboard. The cause
stays open: an earthquake, or something under the water or under the ground
that moved. No sign names it. The town keeps the date on the sign at Second
Breakfast ("BACK IN 15 MINUTES — DEC 22, TUESDAY") and still behaves as if
everyone is coming back. This replaces the earlier idea of a sudden plague:
the tragedy is an ordinary machine on ordinary water, and the ghosts remain
ghosts. Philosophy connections: `docs/LIDO-MILE-PHILOSOPHY.md`, section 21.

### 12.1 The naming theme: polite absence

Every current shop name does one job, and it could hang over one window
display:

| Job | What it does | Examples from the plan |
| --- | --- | --- |
| Open, for someone else | the shop is shut, but on purpose | Closed For Lunch Since 1998; Sorry, We're Open; One Night Only (Every Night) |
| Bureaucracy of small things | treats a tiny or absent thing as official | Raccoon Title & Receipt Services; The Department of Small Weather; Hoverboard Parking (Day Rate); Lido Realty: Beachfront Property (Not Beachfront) |
| What the sea and the tram give back | seconds, lefts and returns | The Left Sock Exchange across from The Right Sock Orphanage; The Unclaimed Umbrella; The Flip-Flop Shrine; Future Lost & Found; The Last Pawn Shop Before the Beach |
| Polite surrealism | one absurd object, sold without a wink | Used Clouds; The Nap Shop; quiet in jars at The Silent Disco (Closed); a Tuesday on the shelf with a price tag |
| Late-time | everything happens a little late or a little early | Second Breakfast; clocks three minutes early; The Second Cup; "Today's flavour: tomorrow"; "Back in 15 minutes — Dec 22, Tuesday" |
| Repair and second chances | mends and pairs things | Tideglass Repairs; The Glass Slipper (Rejected); Board Bands & Bandages; The Library of Unfinished Books ("return them unfinished") |

### 12.2 Theme directions

Four directions were weighed. They stack; they do not compete.

- **A · Closed, With Confidence (current).** Polite absence and cheerful
  bureaucracy. All 40 names stay; the tone is "the town is fine, thank you".
  Recommended as the street layer.
- **B · Tide Bureaucracy.** Every shop is a small office of the harbour. Use
  it for civic signs, forms and stamp text: Office of Low Tide, Bureau of
  Missing Left Feet, Harbour Office of Unclaimed Umbrellas, Ministry of Second
  Weather. The Department of Small Weather and Raccoon Title & Receipt
  Services already sit in this key.
- **C · One Long After-Party.** Names that hint the town is the last night of
  a festival that never ended: One Night Only (Every Night); The Silent Disco
  (Closed); The Vacancy Museum; "Showtimes: all day, every day". This is the
  seam that pays off when the ravers are found. Optional additions:
  Afterparty Supplies, The Last Dance Practice, Encore Laundry.
- **D · Tide Salvage.** The sea economy: everything is what the water or the
  tram gave back. The Last Pawn Shop Before the Beach, Unsent Letters, Sand
  (Bulk), Driftwood Titles, Lost Buoys & Found. It sits under A without
  changing anything.

**Recommendation:** keep A as the street, use B for paper and signage, let D
dress the windows, and keep C as the hidden seam.

### 12.3 What makes a name fit the aesthetic

- **One name, one window.** A name fits if the display can be seen from the
  name alone: 40 left socks on pedestals, one ball on a cushion, a sandwich
  with one bite missing, 412 flip-flops. If it needs an explanation instead
  of a window, it is generic.
- **Readable at 20 m/s.** Signs are for riders as much as walkers: two or
  three beats, hard consonants, no pun that needs a second look.
- **A sign painter's rules.** Pastel board, hand-painted capitals, one letter
  missing or one word taped on: "NE NIGHT NLY", "BACK IN 15 MINUTES — DEC 22,
  TUESDAY". The look is do-over, not decay: the paint is fresh because
  somebody keeps repainting.
- **An ordinary anchor.** Every odd thing gets an ordinary fact on it: a
  date, a count, a price, a signature. The dated sign at Second Breakfast is
  the model: the town's time is stuck on a real Tuesday, 22 December.
- **A paper prop in every window.** A stamp, a queue rope, a price tag, a
  form in triplicate, a receipt. The jokes are physical.
- **Plain place names, funny shop names.** Streets and features use worn
  hardware words: Hinge, Slot, Depot, Pit Stop, Longline, Hairpin Pier, Last
  Crest. Shops are allowed to be silly; the town never winks at itself. That
  contrast is why the silly names read as a real place.
- **The joke is in the total, not the shout.** The receipt totals 127 credits
  (Fiji's starting balance). Parking costs 0.00. A "Day Rate" exists only to
  be said. Counted things (412 left, 6 right, 338 m, 15 minutes, 3 minutes
  fast, 20% drizzle in one square metre, 22 December) read like the town's handwriting.
- **Colour and light.** Peach, mint, pink, butter and sky pastels against a
  plum night; gold for machines, rails and signs; blue for the bay; timber for
  the pier. Signs are the bright, loud thing in town, and they are loud in a
  whisper.

### 12.4 How it fits the story

- **Absence is the arcade's subject.** The memory cabinet, the chipped cup,
  the photograph and a little ghost who picked up someone's habits: the Lido
  Mile turns that into a street. Every shop keeps something for someone who
  is coming back.
- **Echoes, not answers.** Future Lost & Found ("NOT LOST YET"), Unsent
  Letters ("Later"), The Library of Unfinished Books, The Second Cup (a soft
  nod to the cup scene), The Vacancy Museum (empty rooms as the exhibit).
  Nothing here answers the cup, the ghost, the token or the Butterfly Gang.
- **Shared motifs.** Tuesdays (a Tuesday on the pawn-shop shelf, the dated
  sign at Second Breakfast, "Back in 15 minutes — Dec 22, Tuesday", "Coming
  soon. Since Tuesday."), 127 credits (the receipt), the radio
  station (the Pirate Radio Nook plays the same Aquarium or EchoDDT station as
  the Moon Basin wall TV and the park), the arcade (Sticky Ghosts Outpost,
  "TIDE TUNER II — GHOST MODE"), the raccoons (Raccoon Title & Receipt
  Services), tideglass (Tideglass Repairs), the bay's tideglow.
- **Small new beats only.** Journal entry `lidomile` (walked, rode, raced), the
  Lido Gate line when `state.miles.walked` is true, and the G7 line: "A whole
  shore. I thought the park was just a park."
- **The reveal.** Section 12.7. The absence theme pays off: the town looks
  empty because the people who kept it running live under it.

### 12.5 How it fits the philosophy

- **Keep the porch light on.** The town is empty and still stamps receipts,
  still apologises on tram boards, still lights every VACANCY sign. Care
  without an audience.
- **Repair, pair, pass on.** Left socks across from right socks; Tideglass
  Repairs; The Glass Slipper; Board Bands & Bandages; the umbrella library;
  the pawn shop. Nothing is thrown away; everything is on consignment to the
  next owner.
- **Free, with a straight face.** Parking 0.00, receipts free "and we keep
  them", stamps for one credit, "CHARGE PUMPS — 99¢ — NOT ELECTRONS". A gift
  economy with paperwork, so nobody feels in debt.
- **Energy as common sense.** The town runs on tideglow, a living glow-algae
  from the bay: a clear liquid that glows like a glowstick and is pumped
  through clear tubes under the kerbs and beside the rails, grown in shallow
  glass trays and bent into pastel hues by tideglass from Tideglass Repairs.
  The opal sun rings, the tide turbine under the Hairpin Pier and wind strips
  on the roofs top it up. It charges nothing for the power and asks nothing
  back. Full description: `docs/LIDO-MILE-PHILOSOPHY.md`, section 21.2.
- **Racing is play.** 338 m called a mile, "approx." on every quarter stone,
  a finish bell anyone may ring. The only rule is the flat bypass for anyone
  who does not want the gap.
- **Nobody is left out of the joke.** Ghosts, raccoons, pigeons, a cat and a
  moth hold jobs, counters and small offices.

### 12.6 How it fits the personality

- **Polite, sleepy, quietly proud.** "Sorry, We're Open", "Apologies" at the
  depot, a clocktower three minutes fast for eleven years, beachfront property
  that is not beachfront. High self-regard, no shame.
- **Sentimental, not sad.** The flip-flop shrine, "IN MEMORY OF THE TIDE. IT
  CAME BACK.", "FOR WHOEVER GETS HERE FIRST". The town jokes so it does not
  have to cry.
- **Tidy-brained.** "20% chance of drizzle in one square metre"; every book
  bookmarked at the same page; the Hinge answers "YOU ARE HERE" / "STILL
  HERE". Ritual as comfort.
- **A confiding host.** Chalk on corners, tape on tiles, a warm plate in the
  window, "walk in from the island", a door mat that says "wipe your fins".
- **Flickering with life.** The lights dip; the VACANCY signs stay lit; the
  cinema runs for one seat; the radio light says ON AIR. Recently deserted is
  not the same as dead.

### 12.7 The ones who stayed: ghosts, raccoons, neighbours, ravers

**Ghosts (they stay close to a habit).**
- The little ghost and the Signal ghost (existing), and the Jelly ghosts in
  the bay by the pier pilings (existing addendum).
- The baker of B1: Closed For Lunch Since 1998 still smells of bread because
  the baker never left; the blinds stay half down.
- The band of D2: One Night Only (Every Night); the piano plays two notes and
  stops.
- The conductor of Tram 12: the depot tram's destination board still says
  SORRY; at the hour the tram should arrive, the island bell rings once.
- The last commuter: sits on the empty shelter at u 176..194; nothing moves,
  but the bench is always warm.
- The last runner: on a wet night the finish bell at u 338 rings once by
  itself, and the checkered line is a little brighter.

**Ghost keepers (26 Dec 2026).** Each ghost has its own spectral frequency
(Persistence of Connection: the individuality of ghosts). A keeper shows
itself through one channel and may pass one plain piece of town lore: the
baker at B1 (bread warmth), the band at D2 (two notes), the conductor of
Tram 12 (the SORRY board and one island bell), the last commuter (a warm
bench at u 176..194), the last runner (the finish bell), the Silent Disco DJ
(warm jars, "DO NOT SHAKE") and the arcade ghost at C2 (the Ghost Mode
attract loop and one card kept current). No keeper gives an item, a quest,
an achievement or an answer to the arcade's open questions. Table, draft
lines and rules: `docs/LIDO-MILE-PHILOSOPHY.md`, section 9.

**Raccoons (they have jobs now).**
- The Rain-market raccoon and the Rainbow raccoon on the arcade roof
  (existing).
- The title clerks of A4: paw-print stamps on every receipt; they work nights.
- The night foreman of the Pit Stop: sleeps in the pink tyre; leaves the
  bolts in a neat row.
- The finish-line gang: two raccoons ring the finish bell and run.
- The board rack tenant: sits in one of the eight empty slots at u 20..24,
  v 6..8, every night. Nobody has ever left a board.

**Small neighbours.**
- The Pigeon Committee: tower pigeons sit on the minute hand; the shelter
  pigeon never moves and never makes a sound (everything else in town does).
- The staff of C5: one chair, one lamp, one cat asleep in the window; the cat
  is the entire staff.
- The moth of E5: do not tell the moth.
- The hermit crab at The Flip-Flop Shrine lives in one lost left flip-flop;
  it is counted as number 413.
- The Slot gulls: they ride the wind chord between the towers and leave on
  the same gust every time.

**The afterparty (the reveal).** A small group of underground ravers is
secretly behind the town's flicker, and they turn out to be some of the last
survivors: the ones who were not on the ferry that December.
- **Who.** Perhaps eight people who never left the last party. They sleep in
  the dry rooms under Tram Street: the old tram undercroft, reached through
  the Pit Stop bay (a hatch in the pit floor), the back of the Depot bay, and
  the space behind the cinema screen at E15.
- **What they do.** They run the town's one small sound system, and it shares
  the town's tideglow current. They keep the radio transmitter ON AIR, repaint the
  VACANCY signs, keep the Diner warmer warm and clear the drains. They are
  the reason the town is recently deserted yet flickering with life.
- **The irony.** The party people became the caretakers. "One Night Only
  (Every Night)" is their sign; The Silent Disco (Closed) was their first
  venue, and "quiet in jars" is their front: the town's quiet, jarred so the
  bass does not reach the street. The ones who never grew out of "one night
  only" are the ones holding the whole town up.
- **How the player meets them.** Not before the reveal. Clues come first, in
  this order:
  1. The lights dip for half a second at the finish bell; the cinema screen
     (E15) flickers to the same tempo.
  2. A sub-bass thump is heard at the Pit Stop hatch and at grates along the
     Longline at u 156, 221 and 274.
  3. The Silent Disco jars are warm and one has a tape label: "DO NOT
     SHAKE". The Diner's two-note piano phrase is answered by two notes from
     the Depot bay.
  4. The hatch opens after the three race formats are done (sprint, High
     Line, full circuit), or after the walked badge plus three clues.
  5. Down in the undercroft: warm bulbs on shared power, a kettle, a pile of
     flip-flops by the ladder, and the people. Their first line: "You rang
     the finish bell. We heard it down here."
- **Tone of the reveal.** Warm, tired, funny, generous. They are not a threat
  and not a secret society; they are the neighbours. They give Fiji a
  wristband (scenery; optional item later). One of them adds: "We kept the
  lights on for whoever got here first." They do not know who the ghosts are
  either.
- **Field map.** Hidden-layer pins at the Pit Stop hatch, the three Longline
  grates, the cinema screen and the Silent Disco jars; the buried-layer pin
  "The Undercroft" appears once met.
- **What stays open.** The arcade's ghost, cup, Lance, the photograph and the
  memory cabinet stay unexplained. The ravers are living people; the ghosts
  remain ghosts.
- **Optional save fields.** `state.miles.flicker` (0 none seen, 1 suspecting,
  2 inside) and `state.miles.undercroft` (true once met), both in the
  section 10 list; old cards load them as 0 and false.

### 12.8 If a name feels generic: alternatives

| Now | Why it may feel plain | Alternatives |
| --- | --- | --- |
| The High Line (race) | borrowed from the New York park | The Overline · The Roofline · The Sky Lane |
| Used Clouds (C4) | familiar whimsy | Cloud Consignment · Partly Cloudy (Second Hand) · The Cloud Rehoming Centre |
| The Nap Shop (D3) | plain | The Borrowed Hour · Siesta Outlet · The 20-Minute Country |
| Bounce & Bounce (E3) | light, easy to forget | One Ball · The Ball (SOLD) · Third Bounce |
| The Second Cup (E9) | soft, not funny on its own | The Other Cup · The Spare Cup · The Cup Opposite |
| Pirate Radio Nook | two friendly clichés in one name | Signalwave 88.8 · The ON AIR Room · Signalwave Corner |
| Hairpin Pier | fine, but plain | keep (a road name; the rail loop already does the work) |
| Long Down (H4) | plain racing word | keep (road names should be plain); Last Crest stays, and the jump is already the Lido Leap |

District names are optional too: The Slot → The Gap; Steps Lane → Lantern
Lane; Lido Landing → The Last Block; the Longline and the Lido Mile stay. The
current set is the recommendation.

---

## 13. The sound of the Lido Mile

**The sound in one line.** A quiet seaside town at night: surf that grows as
you walk east, a tram-wire hum on Tram Street, small voices behind glass, and
a low thump under it all that you keep thinking you imagined. This section
supersedes the short sound list in section 9.

### 13.1 What you hear on foot, district by district

- **Hinge Plaza:** the 12 m receipt flutters; the Hinge creaks and clunks a
  quarter turn (every 40 s, and on E); pigeons coo on the clocktower; a steel
  knock as the wind moves the tram buffer.
- **Nook Row:** four different door chimes (A1 ceramic, A2 two soft notes, C2
  an 8-bit blip, E1 buttons); a stamp thud at A4 every 12–20 s; a glass
  shimmer at Tideglass Repairs; a sizzle and extractor hum from B1; a kettle
  and a far radio jingle at the Depot bay.
- **Tram Row:** wire hum rises near the tracks; the island bell rings once in
  a gust; the Diner piano plays two notes every 20 s; tarp flap on the
  shelter. The shelter pigeon makes no sound at all (the joke is that
  everything else does).
- **The Slot:** a wind chord between the towers (band-passed noise with two
  wooden resonances, like a flute note); the park radio leaks from the Nook
  inside 6 m.
- **Signal Row:** studio hum and tape hiss at C1; the C2 cabinet plays its
  attract loop to nobody; pages turn in the library box at C3; postcards
  flap at E8; a grip-tape peel tick at E10.
- **Pit Stop:** a tyre pump hiss, a spanner clank, and under the concrete a
  sub-bass thump.
- **Motel Row:** the marquee buzzer and VACANCY neon buzz, the two-note piano
  from D2, a hammock rope creak at D3, the sea coming up under everything.
- **Lido Landing:** surf and gulls take over; the finish bell (E, and once on
  a new best); the foot shower (E, a 4 s hiss); the cinema's single speaker
  playing "THE SEA" quietly; the scoop scrape at Sand (Bulk); the ice-cream
  fridge hum.
- **Hairpin Pier:** waves under the planks (more low end), halyard lines
  tinging on the railings, the 25¢ telescope clunk, the slow thrum of the tide
  turbine under the deck at low tide, and the far thump of the afterparty
  getting a little clearer with each clue.
- **The bay:** layered surf that grows from v 39 to v 97; a far buoy bell; a
  gull call every 8–20 s from a different side.

### 13.2 Three layers

1. **Beds (always on, one per cross-section band).** Street air, tram wire,
   sea wind, surf, gulls. Weight follows v (the band the walker is in) and u
   (Tram Row and the Lido raise or lower particular beds).
2. **Spots (point emitters, 3–7 m radius).** Shop chimes, stamps, piano,
   radio, cabinet, bells, shower, cinema, telescope. Weight follows distance
   in u and v, with a faster attack and a slower release on foot, so a spot
   "arrives and lingers" as Fiji walks past.
3. **The flicker (the after-hours layer).** Sub-bass and a rare 0.35 s dim
   pulse on the lamps. It is tied to the reveal stage `state.miles.flicker`
   (0, 1, 2), so the town sounds empty, then suspicious, then alive.

### 13.3 Bed and spot table

| Id | Where (u, v) | Reach | Sound | Source |
| --- | --- | --- | --- | --- |
| bedStreet | West Lane, sidewalks, Longline flat strips | band weight | soft air, tarp flutter, quiet civic hum | synth noise + low-pass, slow LFO |
| bedTram | v 19.5..28.5, u 22..332 | band weight | 100/150 Hz wire hum, wobble | 3 oscillators + slow LFO |
| bedWind | v 39..55, u 0..345 | grows toward the sea | sea wind, flag flutter, halyard ting on the pier | filtered noise + sparse pings |
| bedSurf | bay, v 52..97 | grows from v 39 | surf cycle, wash, low roll | the ocean buffer formula from sound.js, or the six surf stems |
| bedGulls | whole town, stronger near the shore | broad, sparse | gull calls every 8–20 s | one short buffer, panned left and right |
| chimeA1, chimeA2, chimeC2, chimeE1 | A1, A2, C2, E1 fronts (v 10.5 / 28.5) | 4.5 m, inner 1.2 | four distinct door chimes | short synth notes in the `pip` style |
| stampA4 | 74.5, 10.5 | 4 m | rubber stamp thud on paper, every 12–20 s | short noise burst + 180 Hz thump |
| glassA6 | 93.5, 10.5 | 4 m | faint glass shimmer | 2–3 high sines with a slow beat |
| sizzleB1 | 108.7, 10.5 | 5 m | warm sizzle, extractor | filtered noise, band 300–1200 Hz |
| kettleB2 | 119, 12 | 4 m | kettle whistle, rare (every 35–60 s) | filtered noise sweep |
| pianoD2 | 251.9, 19.5 | 7 m | two-note phrase (A4, E5), then stops | two soft triangle notes |
| pianoFar | 251.9, 19.5 and Depot bay 119, 12 | 22 m, low | the same two notes, answered from the Depot | same buffer at low gain |
| radioNook | 159, 10.5 | 6 m | park station (Aquarium or EchoDDT), low-passed | existing station buffers; follows `TuesdayMobility.station()` |
| cabinetC2 | 169, 28.5 | 5 m | 8-bit attract loop, Ghost Mode | short synth loop, quiet |
| neonD1 | 241, 10.5 | 3.5 m | VACANCY neon buzz and tick | 60 Hz + crackle |
| tramBell | 108.5, 23.5 (island) | on E; auto once | short ding-ding | synth bell, two partials |
| slotWind | 150, v 5..12 | corridor width | wind chord, two resonances | band-passed noise, slow swell |
| pumpPit | 220, 16.5 | 5 m | tyre pump hiss, spanner clank | noise burst + metal ping |
| finishBell | 339, 42 | on E; auto once on best | long bright bell | synth bell, three partials |
| showerFoot | 334.5, 9.5 | on E, 4 s | foot shower hiss | high-passed noise, 4 s envelope |
| cinemaE15 | 316.5, 28.5 | 5 m | "THE SEA": tiny surf through one speaker | quiet loop of bedSurf, band 400–2500 Hz |
| scoopE14 | 304, 28.5 | 4 m | scoop scrape on a bin | short noise scrape |
| pierUnder | 282, v 56..84 | on the pier deck | waves under planks, timber creak | low-passed surf + occasional creak |
| telescope | 280, 85 | on E | coin clunk, then a dry lens tick | two short clicks |
| turbine | 282, v 52..58 | 2–8 m from the pier mouth | tide turbine thrum, slow 3 s cycle | 38 Hz + 57 Hz sines, amplitude LFO |
| flickerBass | Pit Stop bay 220, 16.5; Longline grates 156/221/274, v 41; cinema 316.5, 28.5; Silent Disco 262, 28.5 | 4–6 m at stage 0; wide at stage 2 | after-hours thump, 58–62 BPM | 48/96 Hz sine hits, short envelope |

### 13.4 How to implement it

**Module.** New `lido-sound.js` (global `TuesdayLidoSound`), loaded before
`sound.js` in `index.html`. It owns its own node graph on the same
AudioContext, like `TuesdayCoastal` does: `attach(context, destination)`,
`setListener(state)`, `setLevels(environment)`, `setEnabled(value)`,
`presence()`, `zonesFor(state)`, `cue(id)`, `debug()`.

**Pure weight function first.** `zonesFor(state)` is pure and tested, like
`TuesdayCoastal.zonesFor`: input `{room, x, z, miles: {flicker}}`; room-local
axes are x = v, z = -u, so `u = -z` and `v = x`. Output:
`{beds: {...}, spots: {...}, flicker: {...}}`. Each spot weight is
`ss(inner, outer, hypot(u - u0, v - v0)) * side`, where `side` is 1 on the
correct side of the street and 0.35 across it (facade sounds are quieter from
the far sidewalk). Beds are band weights from v with 3 m soft borders, like
the six passage weights in `zonesFor`.

**Beds.** Build four looping buffers once at attach, in the style of
`waterfallBed` in coastal-symphony.js: `streetBed(6 s)`, `tramHum(8 s)`,
`windBed(9 s)`, and surf: reuse the existing surf buffers if `TuesdayCoastal`
exposes them, or build one 12 s ocean buffer with the formula already in
`sound.js`. Gulls: one pre-built 7 s buffer with three or four calls at
random offsets, looped with a gain LFO so calls stay sparse.

**Spots.** All spots are gain nodes fed by shared buffers or tiny one-shots.
Update weights at 10 Hz with time constants set by speed:
`tau = clamp(1.2 - speed * 0.05, 0.12, 1.2)` on attack, times 2.2 on release.
At walking speed (2.85 m/s) a spot blooms over about 1 s and fades over 2 s;
at riding speed (20 m/s) it passes in a blink. Speed comes from the listener
delta (`hypot(dx, dz) / dt`, smoothed). Lateral pan around the middle of
the room: `pan = clamp((v - 27.5) / 24, -0.6, 0.6)` (park side left, bay side
right) when `StereoPannerNode` exists.

**One-shot cues and prompts.** Tram bell, finish bell, Hinge clunk, foot
shower, telescope and scoop fire from the existing anchor handler (E prompt)
through `TuesdayLidoSound.cue(id)`; automatic ones (finish bell on a new best)
keep a 20 s cooldown and do not fire on load if Fiji is already inside. Same
AudioContext, offline-safe, no new files.

**The flicker.** A separate bus `flickerGain`. Stage 0: `flickerBass` spots
only (Pit Stop, the three grates, the cinema, the Silent Disco). Stage 1
(`miles.flicker >= 1`): spots gain +6 dB and the pianoFar answer joins. Stage
2 (inside the undercroft): a full 58–62 BPM loop under Tram Street at low
gain, plus a `flickerPulse()` value (0..1, decaying about 0.35 s) that the
decorator may read to dip lamp emissive by up to 25% on the beat. Audio never
changes game state; it only reads `state.miles.flicker`.

**Integration points (existing files, when built).**
- `coastal-symphony.js`: no change needed. `zonesFor(state)` already returns
  zeros for any room other than `quay`, `coonglove` and `freeride`, so the six
  Symphony passages and the surf layers stay silent in `lidomile`; the park
  skate layer is `freeride` only.
- `sound.js`: in `create()`, attach `TuesdayLidoSound` on the same `context`
  through a new `lidoDuck` gain beside `coastalDuck`; in `setListener(state)`
  forward to it; mute and enable use the same master.
- `explorer.js`: already calls `TuesdaySound.setListener(state)`; no change.
- `index.html`: one more `<script src="lido-sound.js" defer></script>` before
  `sound.js`.

**Voices and budget.** Four looping beds, one gull loop, up to six active spot
gains, one flicker loop and two one-shots: about 14 nodes sounding at once,
all started once at attach. No new decode work at run time and no new asset
weight. All weight maths is pure and cheap.

**Checks for the build.** Extend the proposed `tests/lido-mile-unit.cjs` (or a
new `tests/lido-sound-unit.cjs`) with pure probes: state at (v 9.5, u 46.5)
gives `chimeA1` > 0.6 and `chimeA2` < 0.2; state at (v 5, u 150) gives
`slotWind` > 0.8; state at the pier end (v 85, u 282) gives `bedSurf` > 0.7
and `telescope` near 1; state at the Pit Stop bay (v 16.5, u 220) gives
`flickerBass` > 0.6 at stage 0; room `quay` returns all zeros; stage 2 raises
`flickerBass` at (v 24, u 300) above 0.1. No PASS lines change until the
build pass.

---

*Plan only. Changed files for this pass: `docs/LIDO-MILE-CITY-PLAN.md` (new),
`README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.*

*Audit pass, 25 Dec 2026: gate G5 shortened to u 230.5..233.4, the G7 sand
threshold ramp added, the Lido beach u range corrected to 340.2..346.1,
the east giant hill crossing and the Eastern Pier route added, and the
live-board, pin-count and anchor notes corrected.*

*Map, character and sound pass, 25 Dec 2026: `docs/lido-mile-map.png`
drawn from the tables; section 12 (naming layers, theme directions,
name alternatives, the flicker lore, the afterparty reveal); section 13
(beds, spots, the flicker layer and the audio wiring). Plan only.*

*Map tool, 25 Dec 2026: `tools/make-lido-map.py` added; the drawn map is
redrawn from the plan tables by it and the drawn-map paragraph in section 4
names the command. Plan only.*

*Philosophy and lore pass, 26 Dec 2026: the town emptied in a harbour ferry
crash on Tuesday 22 December (cause open: an earthquake or an underwater or
underground mystery) instead of a plague; the town runs on tideglow, a living
glow-algae liquid; signs get ordinary dates (Second Breakfast: "BACK IN 15
MINUTES — DEC 22, TUESDAY"); ghost keepers have individual channels; the
full philosophy and lore connections are in the new note
`docs/LIDO-MILE-PHILOSOPHY.md`. Plan only.*
