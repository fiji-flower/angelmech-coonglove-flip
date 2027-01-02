# Fiji's Tuesday — continuity and expansion

This file describes the world of the current build, 2027 — The Art of Growing (CG–BOT04A.3). Older per-build documents in this folder are history.

## Confirmed character and world direction

Fiji is the AngelMech character the player controls. Her silhouette depends on broad, angular pink and violet locks, a tropical flower, an expressive face and layered alternative streetwear. Her dark straps, off-shoulder lavender sleeves and small wing-marked pack stay readable from behind. Lance appears with Fiji in her personal counter photograph and builds the Moonmilk (Fiji) and Thornscript (Lance) hoverboards at the Coonglove & Glass workstations.

Coonglove & Glass and Sticky Ghosts Arcade have distinct identities, interiors, ownership and histories. Fiji and Lance have an established connection to Coonglove & Glass. The memory cabinet in the arcade holds memories of someone gone, and a little ghost has begun adopting that person's mannerisms. The player may interpret what inherited memory means. Everyday habits, shared objects and a recognisable door carry the opening.

The little ghost of the arcade is Nullo. His story starts as the Signal Ghost encounter in the alley. Recording 002, the Swimming Comma, later brings the first Xenobiology study at the forest stream. Nullo's full story, the owner of the cup, the token's purpose and the route below the Butterfly Gang emblem stay open threads.

## The world in this build

| Part of the Tuesday | Current treatment |
| --- | --- |
| Coastal approach | A rain-bright alley with a service lane behind the storefront row, an open ocean edge, tide rail, market raccoon and the arcade on Fiji's right |
| Arcade encounter | The chipped six-sided cup, worn START button, clipped photograph, two taps and the empty stool; the first Signal Ghost talk with Nullo |
| Sticky Ghosts Arcade | Playable claw cabinet with Heaven with a Coin Slot, tide tuner, LED art, vending machine and the arcade music |
| Listening lounge | Nullo's television with six stations, his cassette player and two shelves of objects, the table deck with the chamber composition, two couches, the TV bench and the six cushions |
| Rooftop | The raccoon, the butterfly, lanterns and a seat where Nullo may keep Fiji company |
| Quiet pier | Nullo's receiver and his quiet residence at the seaward end of the arcade pier beyond the raccoon |
| Greenhouse | The Hanging Conservatory: mezzanine, staircase, 24 trays, Chromatic Pollination, seed bank and the rebuilt bonsai and pool vines |
| Forest stream | Swimming Commas at the west tributary near x 73, z 126, and the first Xenobiology observation |
| Resonance Journals | Signal Theory and the other disciplines, the Harmonic Atlas inside Xenobiology, and the Listening Field |
| Ghost Guide | Atlas journal with living inscriptions, portraits and retained memories |
| Southern coast | Eastern coast and Freeride Pier, Venice bowls, Nacre Riviera, Nacre Heights, Angel City, Nacre Promenade and the Lido shore |
| Objects and economy | Tideglass token, 127 starting credits and the shop display prices stage a self-contained visit |

## Nullo's continuity

Nullo's residence is persistent and changes only on qualifying arcade arrivals, never on a clock. He can be in the alley, the arcade, the listening lounge, the rooftop or on the quiet arcade pier. He never moves in front of Fiji. Old saves that have already learned his name can talk to him again. His relationships and memories are kept as flags and entries, and the Ghost Guide records the new retained memories.

## Making a small change

**Add an interaction.** Choose a room in `data/disc.js`, add a uniquely named anchor and place the matching object at the same x and z in the environment. Coordinates are in metres. Y is up. A factor of one is one metre. Fiji moves toward negative Z at the start. Give the anchor a reachable radius and use its y value to frame the close-up. Add dialogue to `things`, a first-person note to `entries` and a field map layer in `fieldmap.js` if the map should show it. Walk up from both sides and check that furniture leaves space inside the reach radius.

**Add a lounge object or seat.** The lounge geometry lives in `data/disc.js`; `lounge-objects.js` adds the shelves and table deck, `lounge-life.js` adds cushions and seating, and `nullo-home.js` adds Nullo's anchors. Check the prompt cycle with Q, the seated view and the saved state.

**Add a room.** Create a room record with bounds, a spawn point, obstacles and interactable anchors. Register a geometry builder in `environments.js` and a passage in `interface.js`. Define the return spawn for each connecting room. Cross each threshold in both directions and reload a card from inside the room.

**Add a journal entry.** Ordinary entries live with the journal in `data/disc.js` and `interface.js`. Living inscriptions live in `living-inscriptions.js`, with portrait routines in `atlas-portraits.js` and the layout in `atlas.html`. Resonance Journal content lives in `resonance/app.js`. Keep memory and unlock flags in `memory.js` and check old saves.

**Add merchandise.** Define its name, availability, fictional price and examination text in `data/disc.js`. Create a true 3D mesh in `models.js`. Include back or underside details. Place the same model on a shelf and in the inspector. Supply an inventory thumbnail and route its anchor to the inspector. Check the purchase, duplicate handling and saved balance. Keep physical-product development status separate from the credit economy.

**Change Fiji.** The head, torso, arms and legs are articulated groups in `models.js`. The back of the model faces +Z. Keep a reference portrait and a rear-view screenshot side by side during silhouette changes. Review the face from an orbit and the flower under warm and cool light.

**Change the evidence.** The first arcade encounter resolves after the cabinet, photograph and ghost observations. Keep the cup usable before and after resolution. Read both choices, change an interpretation in the journal, then load the written memory. Nullo's talks after the encounter are separate and saved.

The title image and personal photographs are display derivatives of artwork supplied for this project. The navigating environments, character, props, moonlit sky, signs and object turntables render locally from meshes and code.
