# The Nacre Promenade — bottom-floor plan and three layouts

**Created 26 Dec 2026 from the creator's Nacre Promenade notes, quarter palettes and reference images.** Working district name: The Nacre Promenade — 真珠回廊. This is a design proposal, not canon and not built. Nothing in `docs/LIDO-MILE-CITY-PLAN.md`, `docs/LIDO-MILE-PHILOSOPHY.md` or the game changes until the creator picks a direction. Version 1 of the map (`docs/lido-mile-map.png`, 25 Dec 2026) stays unchanged and stays on the shelf next to these three plans for comparison. **Later, 26 Dec 2026 (second brief):** the base moved to the real map and every shop doubled; see `docs/LIDO-MILE-PROMENADE-PLAN-V3.md` and `docs/lido-mile-map-v3a.png` / `-v3b.png`. The v2 plans stay unchanged for comparison. **Later still (third brief):** see `docs/LIDO-MILE-PROMENADE-PLAN-V4.md` and `docs/lido-mile-map-v4.png` (two floors, shops on the top floor, park turned 180°). **Later still (fourth brief):** see `docs/LIDO-MILE-PROMENADE-PLAN-V5.md` and `docs/lido-mile-map-v5.png` (wider beach with the Tidal Lido and Sunset Courts on the sand, Freeride Pier on a sand peninsula with Nacre Heights attached at its east end, first floor +16.0 m). **Later still (fifth brief):** see `docs/LIDO-MILE-PROMENADE-PLAN-V6.md` and `docs/lido-mile-map-v6.png` (park reflected on the X axis and moved west, Nacre Heights meets the promenade south end with Moon Basin Apartments at the south, curved shoreline, pool upstairs, Cove Bridge). **Later still (sixth brief):** see `docs/LIDO-MILE-PROMENADE-PLAN-V7.md` and `docs/lido-mile-map-v7.png` (the Tidal Lido grows into a curling wave with the Flow Track, V-ramps, Boost Run and boost pads, Tide Lagoon, Xenoflora beds, shell pavilions and a vertical view). **Later still (seventh brief):** see `docs/LIDO-MILE-PROMENADE-PLAN-V8.md` and `docs/lido-mile-map-v8.png` (park heights in real metres — park unit × 0.42 m — and a clearance view proving the +16.0 m first floor clears the whole park; tallest piece 9.66 m, 6.34 m clear). **Later still (eighth brief):** see `docs/LIDO-MILE-PROMENADE-PLAN-V9.md` and `docs/lido-mile-map-v9.png` (the Nacre Promenade and its eight shops stay at grade y 0; the +16.0 m first floor begins east of it at X 110; the Grand Stair begins on the Nacre Heights walkway between the two tower rows, foot X 107.34 → head X 147.34; the East Extension grows east of Angel City).

**Maps for this document:**

| Plan | File | Idea in one line |
| --- | --- | --- |
| A · The Long Stair | `docs/lido-mile-map-v2a.png` | One 330 m stair for the whole mile; a straight promenade pier under it; the sand widens to the sports park. |
| B · Twin Stairs & Crescent | `docs/lido-mile-map-v2b.png` | Two stairs at the ends; a cantilevered upper boardwalk in the middle; a crescent pier that bends with the shore. |
| C · The Undercroft | `docs/lido-mile-map-v2c.png` | The top stair flight is the roof of the eight shops; stair blades at the lanes drop to the boardwalk and sand. |

Redraw any map with `python tools/make-promenade-plans.py` (or `python tools/make-promenade-plans.py a` for one plan) from the `coonglove-flip` folder. The tool reads the plan tables for the top-floor city and needs Pillow plus the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`. Each sheet is 2920 × 3040 px at 8 px per metre and holds the plan, a section, the eight shops, the four palettes and the sand line.

---

## 1. The idea in one breath

The Lido Mile becomes two floors.

- **Top floor, y +7.0 m — Lido Mile city.** The 345.2 m town of version 1: Hinge Plaza to Lido Gate, 42 lots, the tram, the Longline, the hills and the ride features. Its layout does not change. The Longline is now the balcony at the top of the stairs.
- **The grand stair, y +7.0 m down to 0.** A wide stair on the bay side of the town, with landings at the cross lanes and a grind rail down the flights. Under it or below it sits the bottom floor.
- **Bottom floor, y 0 — the Nacre Promenade.** Eight larger destination shops on a pier by the beach, in four quarters: Artisan Quarter, Coastal Pop Quarter, Communal Waterfront and Freeride Pier. North goes to Black Sand Cove and Coonglove & Glass; south goes to the Lido sand and the Freeride Pier skatepark.
- **The sand line.** The sand changes colour along the bottom floor: black at Coonglove & Glass, then violet, then pink through the Chromatic Resonance palette, then warm shell sand, then pale gold at the Lido. The shoreline bends, and the beach grows wider toward the skatepark.
- **The second floor over the beach.** Two-storey bridges tie the top floor and the stair mezzanine to decks out over the sand: upper deck y +7.0 m for boards, lower deck y +3.5 m (or +4.0 m in plan C) for walkers. In plan B the second floor is also a long cantilevered boardwalk, The Upper Nacre.
- **Two skybridges over the park.** One leaves the north end of the town and reaches the Moon Basin Apartments roof (y +16.0 m). One leaves Motel Row and reaches the top of the Nacre Riviera billboard (y +18.3 m), and hands riders to the existing gateway coaster rail.
- **Sunset Courts.** A retro-futuristic sports park on the wide south beach: full and half basketball courts, a roller rink, bleachers, and a sand path to the Freeride Pier.

The creator asked for several plans to compare, not one favourite. Plans A, B and C are in section 8. They share the eight shops, the sand line, the two skybridges, the sports park, the two lower gates and the two-storey bridge rule. They differ in how the stair, the promenade and the second floor are arranged.

## 2. How it sits on the existing map

The metres are the city metres of the plan: `u` = metres south (0 at Cove Gate and Hinge), `v` = metres east of the park edge line (0 at the park edge, positive toward the bay). Heights are metres above the park deck.

| Level | Height | What is there |
| --- | --- | --- |
| Moon Basin billboard top | +42.8 m | Existing rooftop board, 50 m wide, on the roof at +16.0 m. A backdrop, not a deck. |
| Nacre Riviera billboard top | +18.3 m | Existing board between two pastel towers; the gateway coaster rail starts at the board top. |
| Moon Basin Apartments roof | +16.0 m | Existing roof. A new skydeck lands on its north end, behind the billboard. |
| Top floor · Lido Mile city | +7.0 m | Version 1 layout, v 0–55, u 0–345.2. Longline at v 39–52 is the balcony. |
| Stair mezzanine | +3.5 m (A, B) / +4.0 m (C) | Middle landing of the stair; lower storey of the two-storey bridges starts here. |
| Promenade and boardwalk | 0 | Nacre Promenade pier, shops, boardwalk. |
| Sand | −0.45 m | Beach from the promenade to the shoreline. |
| Bay | −0.8 m | Water and the decks of the over-water bridges. |

**Measured landmarks used by the new plans** (park coordinates from the game, converted at 0.42 m per park unit):

| Landmark | u (m) | v (m) | Height | Use in the plans |
| --- | --- | --- | --- | --- |
| Moon Basin Apartments | 5.9–55.4 | −101.6 to −91.6 | roof +16.0, billboard top +42.8 | Moon Basin Skybridge and roof skydeck |
| Nacre Riviera billboard | 271.4–275.4 (board at 273.4) | −90.5 to −71.6 | top +18.3 | Riviera Skybridge and board-top skydeck |
| Existing Lido beach | 296.5–346.1 | −90.0 to −0.9 | sand | lower link at the south (G7L) |
| Black Sand Cove and Coonglove & Glass | north end, u 0 | through G1 | — | lower link at the north (G1L) |

**Two consequences to confirm (open questions N2 and N3):**

1. The top floor is 7.0 m above the park deck. The park gates G2..G7 stay on the park edge (v 0..2), so each gate needs stairs or a ramp up to the city floor, or the city frontage needs a park-level esplanade. The plans draw the gates as before and do not settle this.
2. The top floor sits on piles over the bay side as before; the bottom floor is a shelf and pier on piles too, so no park terrain, wall, pool, roof or collision moves. Sand on the shelf is real sand (see the Sand (Bulk) joke in the plan, section 5).

## 3. The Nacre Promenade: principles in the street

The ten existing principles become urban systems. The player should be able to feel all of them without ever opening the codex.

| Philosophical code | Expression in Angel City |
| --- | --- |
| The Art of Listening | Shops respond to observation, patience and curiosity. |
| Reciprocal Recognition | Shopkeepers gradually recognise Fiji's habits and preferences. |
| Recorded Truth | Objects keep documented histories and provenance. |
| Retained Truth | Objects carry gestures, associations and personal significance. |
| Semantic Patina | Repeated interactions accumulate new meaning. |
| The Right to Remain Unfinished | Imperfect creations are welcome in public life. |
| The Generosity of Mastery | Experienced artisans share knowledge with beginners. |
| Nobody Gets to Be Nobody Here | Even minor inhabitants have individuality. |
| The Duality of Preservation | Restoration does not automatically erase damage or history. |

The street itself carries the rest:

- Public benches that are not designed to discourage resting.
- Community bulletin boards.
- Free water refill stations.
- Small gardens maintained by neighbouring businesses.
- Rooftop shortcuts (and in these plans, bridge and skybridge shortcuts).
- Stray alien creatures with their own routines.
- Old signage beside new technology.
- Verticality: Fiji can ride Moonmilk over the same neighbourhood she has walked, and the neighbourhood reads differently from the roof.
- Some shops can be identified from their roofs alone (see the roof silhouettes in section 4).

## 4. The eight shops

These are larger attractions than the street-front lots on the top floor. They stay at street level on the bottom floor, in order from the Cove (north) to the skatepark (south). The order is the same in all three plans; only the metre positions change (section 8). The numbers match the circles on the maps.

### 1 · Second Bloom — Botanical Apothecary

- **Quarter:** Artisan. **Philosophy:** attention, ecological stewardship, unfinished becoming.
- **What it is:** alien plants, rescued botanical specimens, ceramic planters, seeds and botanical fragrances. The owner refuses to throw out a plant because it grew asymmetrically. Some specimens have unusual mutations; some adapted to industrial pollution; some look ordinary until seen by moonlight.
- **Architecture:** seafoam ceramic tiles, translucent peach awnings, hanging glass terrariums, vines escaping through the upper windows.
- **Signature mechanic:** a plant bought here keeps developing in Fiji's apartment. Its growth follows environmental conditions, not a happiness meter.
- **Acoustic signature:** water droplets, botanical chimes, airy overtones.
- **Line to keep:** "Not everything that grows differently needs to be corrected."
- **Universe threads:** the Tidelight Botanical Foundry now has a place in the everyday economy of Angel City.

### 2 · Soft Circuit — Translucent Electronics

- **Quarter:** Artisan. **Philosophy:** The Generosity of Mastery.
- **What it is:** a repair shop and electronics boutique for transparent devices, portable music players, cyberdecks, radios and odd domestic technology. The Coastal Pop Translucent Electronics designs live here. The real character is the teaching: diagrams beside the products, and the owner sometimes opens a device to show how it works.
- **Signature mechanic:** Fiji can inspect broken electronics, buy components and learn small repair techniques that become useful in ghost encounters. Nullo may later recognise a discontinued component in the window.
- **Acoustic signature:** electrical arpeggios, delicate relay clicks.
- **Line to keep:** "Knowledge becomes more valuable when it can travel."

### 3 · Common Frequency — Record & Listening Shop

- **Quarter:** Artisan. **Philosophy:** The Art of Listening, Reciprocal Recognition.
- **What it is:** a small independent record shop that doubles as a listening library and community radio exchange. Residents bring in recordings of local musicians, environmental sounds and experimental compositions.
- **On the shelves:** Pirate Radio FM releases, Glass After Hours vinyl pressings, recordings of tidal harps, anonymous experimental tracks, field recordings from the coastline, and music by inhabitants the player has not met yet. Every release has a handwritten recommendation card written by another inhabitant.
- **Signature mechanic:** records bought here play at home or in the workshop. Rare recordings carry frequencies that react to particular ghosts.
- **Acoustic signature:** dreamy breaks, distant vinyl, shuffled percussion.
- **Line to keep:** "There are things I would not have noticed alone."

### 4 · Afterimage — The Archive of Ordinary Things

- **Quarter:** Artisan. **Philosophy:** Recorded Truth, Retained Truth, The Duality of Preservation.
- **What it is:** secondhand objects, photographs, old cameras, jewellery, furniture and repaired personal possessions. Each object can carry two kinds of information, and neither replaces the other. Some objects have only one; some have neither.
- **Example (as written by the creator):** a portable cassette player, recorded truth — made in 2084, battery compartment replaced twice, previous owner unknown; retained truth — an anonymous recollection: "My sister used to turn it up whenever the train passed. She said the train deserved its own part in the song."
- **Why it matters:** no single archive contains a whole person. The shop can say that without exposition, and it gains weight after Lance's death without changing its purpose.
- **Acoustic signature:** tape flutter, warm sustained chords.
- **Line to keep:** "Preservation is not the same as restoration." Protect this shop from becoming generic.

### 5 · Little Ritual — Coastal Convenience

- **Quarter:** Coastal Pop. **Philosophy:** Semantic Patina, Persistence of Connection.
- **What it is:** Fiji's neighbourhood convenience shop. Colourful refrigerators, vegan snacks, reusable bottles, alien fruit drinks, stickers and seasonal treats. Not every meaningful place needs to sell meaningful artifacts — sometimes a meaningful place sells energy drinks.
- **How meaning arrives:** on the first visit the cashier simply asks what she wants. Later visits are recognised. Eventually a drink may already be sitting on the counter.
- **Architecture:** custard yellow, bubblegum pink, mint, tangerine and colourful transparent plastics.
- **Signature mechanic:** residents keep small routines. Fiji can join them, interrupt them, or find that they have changed.
- **Acoustic signature:** refrigerator hum, cheerful electronic jingles.
- **Line to keep:** "The word is the same. The room inside it has grown."

### 6 · Unfinished Things — The Open Atelier

- **Quarter:** Coastal Pop. **Philosophy:** The Right to Remain Unfinished, The Generosity of Mastery.
- **What it is:** a cooperative art shop where local painters, sculptors, textile designers and experimental creators sell work. There is a gallery and a shelf set aside for prototypes, failed experiments, studies and works in progress. Artists can sell those objects without pretending they are masterpieces.
- **Signature mechanic:** Fiji can make paintings, patterns and decorative objects, show them, trade them and earn in-game currency.
- **Real-world seed:** this is the natural in-world storefront for real prints, digital textures, collectibles and Petal Lucent merchandise, sharing one identity with the fiction.
- **Acoustic signature:** brushes, ceramic taps, irregular percussion.
- **Line to keep:** "Something does not have to be finished to deserve a place in the world."

### 7 · The Molting Room — Alternative Fashion & Modification

- **Quarter:** Coastal Pop. **Philosophy:** unfinished becoming, unconventional beauty.
- **What it is:** a boutique for alien streetwear, xenoglyph cosmetics, sculptural accessories, modular clothing and customised protective equipment. Home of the Kawaii Noir, Soft Killer and NACREVOID explorations. Customers bring old clothing to be modified rather than replaced.
- **Signature mechanic:** modular outfit customisation — asymmetrical accessories, board decals, makeup, material finishes and detachable components.
- **Real-world seed:** can later connect to fashion and character-design work.
- **Acoustic signature:** metallic chimes, club synth fragments.
- **Line to keep:** "Transformation does not require the destruction of everything you were."

### 8 · Pelagic Commons — The Ocean Window

- **Quarter:** Communal Waterfront. **Philosophy:** Nobody Gets to Be Nobody Here.
- **What it is:** part café, part marine observation station, part public gathering space — the last shop before the hoverboard park. Enormous windows over the ocean, tropical plants, colourful ceramics, communal tables, inexpensive vegan food and a free observation deck. Marine creatures sometimes come to the windows.
- **No purchase needed:** people can sit, watch the ocean, draw, listen to the radio or simply exist. Angel City must not say that the only way to join city life is to buy something.
- **Signature mechanic:** Fiji can sketch marine creatures, watch the tide change, meet inhabitants and occasionally find an unusual phenomenon.
- **Acoustic signature:** tidal harmonics, deep marine ambience.
- **Line to keep:** "There should be beautiful places where nobody owes anything for being there."

**How the shops are drawn on the maps.** Each shop is a pavilion 22–42 m long on the promenade pier: a number disc, the kind of shop, the name, one line of philosophy, one line of sound, and the four quarter colours in its accent bar. The bottom strip of each map lists all eight with their acoustic signatures and their u ranges in plans A, B and C. Name ideas are in section 10.

## 5. The chromatic progression

The colour moves with the walk: night plum and seafoam at the Cove, candy pastel in the middle, sea-teal and warm sand before the skatepark, and asphalt-and-neon at Freeride Pier. Each quarter has four colours and one acoustic mood.

| Quarter | Hex colours | Use | Sound |
| --- | --- | --- | --- |
| Artisan Quarter | `#171423` `#674779` `#D9A9DA` `#A6E0DE` | night plum · violet · lilac · seafoam | Vesperglass resonance → water drops → relay clicks → dreamy breaks |
| Coastal Pop Quarter | `#F7C4D9` `#FBE3A0` `#A6DFCB` `#B8BAF4` | pink · butter · mint · periwinkle | refrigerator hum → brushes and ceramic → metal chimes and club synth |
| Communal Waterfront | `#21475A` `#77CFD1` `#F3D8A4` `#F2A6B6` | deep sea · aqua · warm sand · coral | tidal harmonics and deep marine ambience |
| Freeride Pier | `#12141C` `#A4F53B` `#5179E8` `#E53EAC` | asphalt night · acid lime · sky blue · magenta | Asphalt Aquarium FM gradually emerges |

**The sand line.** The beach changes colour along `u`, not in a straight line. The maps draw the same stops:

| Stop (u) | Colour | Where |
| --- | --- | --- |
| 0 | `#171423` black sand | Coonglove & Glass, Black Sand Cove, the north end |
| 66 | `#674779` violet | Artisan Quarter, Second Bloom and Soft Circuit |
| 122 | `#F7C4D9` pink | Common Frequency, Afterimage, Little Ritual |
| 230 | `#F3D8A4` shell | Pelagic Commons and the Communal Waterfront |
| 300–346 | `#FBE3A0` pale gold | the sports park, the Lido sand and Freeride Pier |

**The shoreline.** It is not a straight edge in any of the three plans: the beach is narrow under the piers and opens into a wide south beach at Sunset Courts, which joins the existing Lido sand at G7L. Foam, wet sand and speckles follow the same line; the speckle colours switch with the quarter. This also gives Sand (Bulk) on the top floor a new joke: the sand on the bottom floor can be "the sand from next door".

## 6. The Coastal Symphony — the commercial movement

Each storefront adds a different musical or acoustic layer to the existing spatial audio system. The rule is more important than the table: layers overlap musically; they do not simply crossfade between unrelated tracks.

| Location | Acoustic signature |
| --- | --- |
| Coonglove & Glass | Vesperglass harmonics and workshop resonance |
| Second Bloom | Water droplets, botanical chimes, airy overtones |
| Soft Circuit | Electrical arpeggios and delicate relay clicks |
| Common Frequency | Dreamy breaks, distant vinyl and shuffled percussion |
| Afterimage | Tape flutter and warm sustained chords |
| Little Ritual | Refrigerator hum and cheerful electronic jingles |
| Unfinished Things | Brushes, ceramic taps and irregular percussion |
| The Molting Room | Metallic chimes and club synth fragments |
| Pelagic Commons | Tidal harmonics and deep marine ambience |
| Freeride Pier | Asphalt Aquarium FM gradually emerges |

Walking the promenade becomes an act of arranging music through space. Hoverboarding over the same stretch is a faster, more energetic take on the same composition: the top-floor Longline keeps its own layers, the stair landings thin the mix, and the two-storey bridges let a rider pass over a shop's layer without cutting it.

**Rules for the build.** The eight shop signatures stay small and local: each one is strongest within about 20 m of its frontage and fades into the quarter bed. The Freeride Pier tracklist keeps its own switch at the skatepark (the existing `coastal-symphony.js` behaviour). A quiet layer for the grand stair is proposed in open question N10: footsteps, a soft rail ring, and the stair's own air. No new audio code is written in this pass.

## 7. The vertical plan shared by all three plans

| Element | Rule |
| --- | --- |
| Top floor | City at y +7.0 m, v 0–55. Version 1 layout. The Longline sea edge (v 55) becomes the stair head. |
| Grand stair | 7.0 m rise. Two flights, each about 11 m run (0.48 m treads, 0.15 m risers), with a 4 m mezzanine landing between them. Landings at the cross lanes (Steps Lane, Hill Lane, The Slot, Bowl Lane, Riviera Lane, Motel Lane). Plan B uses the same stair at the two ends only. |
| Grind rails | Each plan has two or three rails down the flights (gold line with ring ends, same symbol as version 1). The main joke rail is called "The Longline Rail Goes Down". |
| Promenade pier | Deck at y 0, 6–8 m boardwalk, shop pavilions 16–19 m deep, 3.4 m high. On piles. |
| Two-storey bridges | Upper deck y +7.0 m (boards; 6 m wide), lower deck y +3.5 m (walkers; plan C +4.0 m), both starting at the stair and ending in a round or square bay deck with a rail ring. The lower deck ties into the mezzanine; the upper deck is flush with the city floor. Clear span over the sand 75–100 m in these plans. |
| Skybridges | 5–7 m wide, gentle grade. Moon Basin: u 8–14, 92 m, deck y 16.0 m (city +7.0 → +16.0). Riviera: u 270–277, 81 m, deck y 18.3 m. Railings both sides, deck ticks, one landing skydeck at each end. |
| Lower gates | G1L (Cove Path, lower) at the north end to Black Sand Cove; G7L (Lido Sands, lower) at the south end to the existing Lido beach and Freeride Pier. Both are walking links at y 0; park entry by board stays on the top-floor gates G2..G7 unless the creator wants otherwise (N11). |
| Riders | No new physics. Riders keep speed, heading and board across the gates and the stair edges; the bridge decks are flat; the rails use the existing rail rules. Stairs are for riders to hop and grind, not to roll down at speed. |
| Walking | The stair is the slow, free route between the two floors. Every stair has landings no more than 11 m apart so walking up is never a single climb. |

**Skybridge clearances to check before a build pass.** The Moon Basin arm crosses the park above the Dreampunk Relay area (roof +7.8 m) and the park edge; the Riviera arm crosses above the square pool and the east hill foot (hills are 6–9 m high) toward the billboard. Both deck heights clear the hills, but the exact pylon and deck clearance against towers, palms and rails is a job for the next measured pass, not for this drawing pass.

## 8. The three layout plans

All three keep the top-floor city strip, the eight shops in order, the sand line, Sunset Courts, the two-storey bridges, the two landmark skybridges and the lower gates G1L / G7L. They are meant to be compared, not ranked. Pick one, or take one plan and borrow a piece of another.

| | A · The Long Stair | B · Twin Stairs & Crescent | C · The Undercroft |
| --- | --- | --- | --- |
| Map | `docs/lido-mile-map-v2a.png` | `docs/lido-mile-map-v2b.png` | `docs/lido-mile-map-v2c.png` |
| Stair | One stair, u 10–340, 330 m wide, v 55–83; two flights + 4 m mezzanine | North Stair u 16–92 and South Stair u 308–342; sea wall between them | Top flight v 55–70 (y 7.0 → 4.0) over the shops; mezzanine v 70–75; stair blades at the lanes, v 75–92 |
| Promenade | Straight pier u 24–292, v 83–108 | Crescent pier u 88–312, centreline bows v 96 → 108 → 96 | Undercroft shops u 20–248, v 56–69; covered arcade v 70–75; boardwalk v 75–84 |
| Second floor | Three two-storey bridges over the beach | The Upper Nacre boardwalk (u 92–300, v 55–67, y 7.0) + three stair towers + three two-storey bridges | Three two-storey bridges from city and mezzanine; the mezzanine itself runs the whole front |
| Beach | Straight promenade, shore bends and widens to the south | Sand runs under the crescent pier; widest crescent beach at the south | Sand starts right at the boardwalk (v 84); widest at the sports park |
| Showpiece | The single 330 m arrival stair | The bend: curved pier, curved shops, rideable upper boardwalk | The shops under the stairs and the rain-day arcade |
| Watch out for | Detailing and maintaining 330 m of stair; shade on the upper promenade | More vertical links (two stairs + three towers) and curved shop floors | Shade and headroom under the stair for the shops; headroom rule 4.0–7.0 m |

**Shop positions on the promenade (u, metres; all three plans use the same order).**

| # | Shop | A | B | C |
| --- | --- | --- | --- | --- |
| 1 | Second Bloom | 42–68 | 96–120 | 20–46 |
| 2 | Soft Circuit | 70–94 | 126–146 | 48–72 |
| 3 | Common Frequency | 100–124 | 154–176 | 78–100 |
| 4 | Afterimage | 126–146 | 182–202 | 102–124 |
| 5 | Little Ritual | 156–180 | 208–230 | 132–156 |
| 6 | Unfinished Things | 182–204 | 236–256 | 158–182 |
| 7 | The Molting Room | 210–236 | 260–280 | 184–210 |
| 8 | Pelagic Commons | 242–280 | 286–308 | 220–248 |

### Plan A · The Long Stair

- **Stair:** u 10–340, v 55–83. Top terrace at +7.0 m (v 55–57), flight to +3.5 m (v 57–68), mezzanine (v 68–72), lower flight to 0 (v 72–83). Landings at six cross lanes. Rails at u 65 (The Longline Rail Goes Down), u 176 (Slot Rail) and u 262 (Freeride Rail).
- **Promenade:** u 24–292, v 83–108. Boardwalk v 83–90, shops v 90–108. Three gaps with sand steps (u 94–100, 204–210, 236–242). Pelagic Commons has a free observation deck bump to v 117 at u 250–274.
- **Beach:** sand from v 108 where the deck ends; shoreline from v 116 in the north to v 168 at the Lido. Widest at the sports park (u 264–334, v 116–156).
- **Bridges:** Tide Line Bridge (u 94–100, 87 m), The Undertow (u 204–210, 95 m), Freeride Flyover (u 284–290, 97 m).
- **Strongest:** one big arrival moment. Every shop sits on one clear line and the stair reads at once from the bay. **Weakest:** a 330 m stair is a lot of repeating structure; the straight pier does less with the shoreline than B or C.

### Plan B · Twin Stairs & Crescent

- **Stairs:** North Stair u 16–92 (rail at u 38) and South Stair u 308–342 (rail at u 325).
- **The Upper Nacre:** u 92–300, v 55–67, y +7.0 m, 12 m wide, cantilevered over the sand. Board lane marked with a lime dashed line; rails both sides. Three stair towers at u 121, 177 and 258 drop to the promenade.
- **Crescent pier:** u 88–312, 24 m deep; centreline v = 96 + 12 sin(π (u − 84) / 212), so the pier bows to v 108 at the middle. Boardwalk on the inner 8 m, shops on the outer 16 m; shop fronts and labels turn with the curve.
- **Beach:** sand runs under the whole crescent (from v 72) and around it; shore from v 118 in the north to v 172 at the Lido. The crescent beach is widest between u 230 and u 300.
- **Bridges:** Tide Line Bridge (u 148–154, 87 m), The Undertow (u 230–236, 93 m), Freeride Flyover (u 280–286, 103 m).
- **Sports park:** Sunset Courts shifted east to u 310–342 so it sits beside, not under, Pelagic Commons.
- **Strongest:** the bending shoreline and a rideable second floor over the beach; the most "retro-futuristic boardwalk" of the three. **Weakest:** more vertical links to tune, and curved shop floors need care in the build.

### Plan C · The Undercroft

- **Stair:** upper flight u 16–334, v 55–70, y +7.0 → +4.0. It is the roof of the shops. Mezzanine u 8–342, v 70–75, y +4.0. Eight stair blades (u 8–16, 34–42, 98–104, 146–154, 204–212, 228–236, 290–298, 334–342) run v 75–92 from +4.0 down to the sand. Rail on The Slot blade at u 150.
- **Promenade:** shops u 20–248, v 56–69, under the flight; covered arcade v 70–75 (headroom 4.0 m); open boardwalk v 75–84; sand starts at v 84.
- **Bridges:** Tide Line Bridge (u 124–132, 89 m), The Undertow (u 248–254, 91 m), Freeride Flyover (u 284–290, 93 m). Upper deck +7.0 m from the city, lower deck +4.0 m from the mezzanine.
- **Strongest:** real layers — the shops are literally under the stairs, the arcade works in rain, and from the beach the stair is also a roof. **Weakest:** shop light is shaded; headroom and lighting under the stair need a rule and a lighting pass.

## 9. Shared pieces: the two skybridges, Sunset Courts, the lower links

### Moon Basin Skybridge

Leaves Hinge Plaza at u 8–14 from a small sky tower on the city edge (y +7.0), runs 92 m west across the park and rises to a skydeck on the north end of the Moon Basin Apartments roof at y +16.0 m. The rooftop billboard faces east and covers the roof's east edge, so the deck lands behind it at the north end. From the deck: stairs up to the billboard catwalk (view only), and the existing Moon Basin lip rail down to the forecourt. Skydeck, bridge deck and rail ends all use the version 1 gold-ring symbol.

### Riviera Skybridge

Leaves Motel Row at u 270–277 (city y +7.0), runs 81 m west across the park, climbs to y +18.3 m and lands on the top of the Nacre Riviera billboard (u 273.4, v −90.5 to −71.6). A board-top skydeck sits on the billboard's top edge. The existing gateway coaster rail starts at that top edge (four switchbacks down to the Chromatide serpentine); the skybridge delivers riders straight onto it. This turns the billboard into a real junction instead of only scenery.

### Sunset Courts (Freeride Sports Park)

On the wide south beach, in the Freeride Pier palette (`#12141C`, `#A4F53B`, `#5179E8`, `#E53EAC`):

- One full basketball court (28 × 15 m, lime key and hoops) and one half court.
- A roller rink (about 28 × 14 m) with a central medallion; retro-futurist roller-disco lighting at night.
- Bleachers along the landward edge.
- A sand path south to the existing Lido sand and the Freeride Pier skatepark through G7L.
- Sound: Asphalt Aquarium FM gradually emerges here (section 6).

### Lower gates and the wrap-around

- **G1L · Cove Path (lower):** the north end of the promenade links over the black sand to the existing path behind Coonglove & Glass and into Black Sand Cove.
- **G7L · Lido Sands (lower):** the south end of the promenade wraps the foot of the Lido Steps to the existing Lido beach and Freeride Pier.
- Both are walking links at y 0. Riding into the park still uses the top-floor gates G2..G7 with a board, as in the plan.

## 10. New names — a starting list to react to

The creator asked for help with new names for these shops later. These are options, not decisions; the working names in this document and on the maps stay until the creator chooses.

| # | Working name | Name ideas | Why it could fit |
| --- | --- | --- | --- |
| 1 | Second Bloom | The Sideways Garden · Corner Growth | the plant that grew wrong and stayed |
| 2 | Soft Circuit | See-Through Repairs · The Glass Schematic | transparent devices; diagrams on the wall |
| 3 | Common Frequency | Needle & Neighbour · Side B Citizens | listening together; a record shop that knows its street |
| 4 | Afterimage | The Ordinary Archive · Two Histories | the shop most worth protecting; two truths per object |
| 5 | Little Ritual | The Usual · Again, Please | the drink that is already on the counter |
| 6 | Unfinished Things | Still Working · The Open Atelier | a shelf for studies and failed experiments |
| 7 | The Molting Room | The Next Skin · Shed & Sutured | identity as something modified, not discarded |
| 8 | Pelagic Commons | The Ocean Window · Free Seats, Sea Included | nobody owes anything for being there |

The district name **The Nacre Promenade — 真珠回廊** is the working name and is used throughout. Freeride Pier keeps its own name.

## 11. Jokes, signs and small details kept

- **The Longline Rail Goes Down** — the main grind rail from the Longline to the promenade; nobody has measured the drop. The quarter stones on the top floor still all say "APPROX."
- **Sand (Bulk)** on the top floor now sells "the sand from next door" for real: the bottom floor's black-to-pink sand line. "DO NOT TAKE THE SAND HOME. IT KNOWS THE WAY BACK."
- **The Upper Nacre** (plan B) — a boardwalk named as if it were a regency terrace.
- **The Undertow** and **Tide Line Bridge** — bridge names that sound like weather warnings.
- **Sunset Courts** — basketball at the end of the known world; the hoops are always slightly rusty in the same place.
- **The two lower gates** are labelled G1L and G7L, so signs can say "G7L" and visitors can wonder where G1 through G6 went (they are upstairs).
- **Pelagic Commons** has a free observation deck: the one place on the promenade where the sign says "no purchase needed" and means it.
- **Sign dates:** any new sign uses a real date. The ferry timetable (section 21.1 of the note) and "BACK IN 15 MINUTES — DEC 22, TUESDAY" stay as they are.
- **No sign** calls the district a lifestyle, a destination or a content opportunity.

## 12. What this pass does not change

- **Version 1 stays.** `docs/lido-mile-map.png` is unchanged. The three version 2 files are new names; version 1 is never overwritten.
- **The top floor is unchanged.** All 42 lots, the 7 gates, the tram, the hills, the ride features, the anchors and the signs stay as in `docs/LIDO-MILE-CITY-PLAN.md`; the new maps draw the same strip from the plan tables.
- **The park does not move.** No terrain, wall, pool, roof, rail or collision changes. The skybridges are drawn over the park for clearance discussion only.
- **No game code, data, test or build changes.** This is a drawing and design pass.

**Files in this pass:** `docs/LIDO-MILE-PROMENADE-PLAN.md` (this file), `docs/lido-mile-map-v2a.png`, `docs/lido-mile-map-v2b.png`, `docs/lido-mile-map-v2c.png`, `tools/make-promenade-plans.py`, `tools/promenade_kit.py`, `tools/promenade_city.py`, `tools/promenade_plans.py`, `tools/promenade_panels.py`, the updated `lido/index.html`, a map-versions note in `docs/LIDO-MILE-PHILOSOPHY.md` section 22, a pointer in `docs/LIDO-MILE-CITY-PLAN.md` section 4, and dated log lines in `README.md` and `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## 13. Open questions for the creator

These are numbered N1 to N12 so they do not disturb questions 1 to 22 in the note (section 24). Nothing here is decided.

- **N1. Which layout?** A · The Long Stair, B · Twin Stairs & Crescent, C · The Undercroft, or a mix (for example A's single stair with B's crescent south beach). No recommendation: you asked to compare them first. The comparison table is in section 8.
- **N2. The 7.0 m step up from the park.** Gates G2..G7 stay on the park edge. Options: (a) add a stair or ramp at each gate up to the city floor (recommended); (b) raise the park edge with a shared esplanade (changes park geometry — not recommended); (c) keep only two gates and make the others viewing points. Which?
- **N3. Stair size.** 7.0 m rise with two ~11 m flights and a 4 m mezzanine (recommended). Lower (5.0 m) would make the bottom floor less "under" the town; higher needs more ramp at the gates.
- **N4. The Morning After ramen counter.** Should it move to the bottom floor as a ninth, smaller front (recommended: decide later, after a plan is picked), or stay optional on the top floor?
- **N5. Two-storey bridges.** Upper y +7.0 boards, lower y +3.5 (or +4.0) walkers; three bridges per plan (recommended). Should the lower decks also tie into shop roofs, or only the stair mezzanine?
- **N6. The two landmark skybridges.** Keep both (recommended), only the Riviera one, or only the Moon Basin one? The Riviera landing hands riders to the existing gateway coaster; the Moon Basin landing sits behind the billboard. Exact clearances need a measured pass.
- **N7. Sunset Courts.** Full + half basketball, roller rink, bleachers (recommended). Add a skate snake-run, an outdoor gym, or shade sails? Is "Sunset Courts" the right name?
- **N8. The sand.** Real sand on the pier shelf (recommended; pays off Sand (Bulk)) or painted deck? Keep the five sand stops as written, or make the pink stop stronger?
- **N9. Shop names.** Keep the working names or choose alternates from section 10? Any of the eight that must keep its working name?
- **N10. The stair's own sound.** Add a quiet stair layer — footsteps, a soft rail ring, stair air (recommended) — or leave the stair to the quarter layers?
- **N11. Lower gates G1L / G7L.** Walk free, no board needed (recommended); park entry by board stays on the top-floor gates G2..G7.
- **N12. Bay deck rail rings.** Give every bridge end deck a small gold rail ring as in version 1 (recommended) or keep the deck ends as plain lookouts?

---

*Design proposal only, 26 Dec 2026. WD. Built from the creator's Nacre Promenade notes, quarter palettes and reference images; the eight shop texts follow the creator's wording closely. No game code, data, test or map version 1 changed. Version 1 stays for side-by-side review.*
