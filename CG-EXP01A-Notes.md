# CG–EXP01A // Coonglove & Glass — The Architecture of Intimacy

Architecture blockout integrated into the supplied AngelMech source. This is a separate build; the original is not replaced.

## Launch
- Extract the entire build. On Windows, if Python 3 is installed, double-click START-CG-EXP01A.bat.
- Alternatively, in the extracted project folder run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/CG-EXP01A-START.html.
- Select **Enter architectural preview**, then **New Game**. The preview's separate memory card bypasses earlier story gates solely for architecture testing. Normal index.html retains the original progression.
- Select Cove overview for an exterior view; Stair foot for the physical route. Move out the workshop door, north up the stairs, then west onto the balcony. The balcony slider connects directly to the bedroom. Walk / orbit exits the special overview camera.
- If using the patch instead, first duplicate the supplied original project. Extract the patch directly into that copy (where index.html lives), allowing the listed source files to be replaced. Do not patch a live deployment or the only copy.

## Approved spatial parameters
- Ground footprint: 26 × 20 m (520 m²); preserves the old entry, dry approach, greenhouse and story interactions while extending east.
- Upper residence: 14 × 10 m directly above the eastern workshop. Floor elevation: 4.6 m. Roof rises towards the quiet ocean façade at exactly 26°: lower elevation 7.8 m; high elevation about 12.68 m.
- Ocean balcony: 14 × 3.27 m; connected exterior staircase, 24 modelled risers with continuous walkable support.
- Original Moon Pool retained in position, now set above an open sea-connected inlet. Greenhouse extends above the water on supports; the exterior blue spill is visible through/beyond the greenhouse.
- Two growing benches, generous open workshop frontage, room for tapes and instruments.
- Bedroom layout is an initial low-poly proxy inspired by the approved lab; shared bookshelf partly stocked with four books, remaining space and wall-integrated storage for future display items.
- Pink glass flower discovery deliberately not implemented; no new Lance dialogue or lore reveals yet.

## Engineering and validation
- Existing room identifier retained; ground, stair, balcony and residence are separate movement surfaces, not teleport rooms.
- Level-aware camera, interaction scope, field-map labels, save restoration; old save format maintained. Indoor audio and outdoor sea mix transitions use the original supplied assets.
- New regression test: `node tests/cg-exp01-unit.cjs`. Tested exact roof slope, traversals, actual explorer keyboard movement, collision, guardrails, story and board state, and old/new save restoration.
- Existing CG view, CG001, promenade and Coastal Symphony tests passed. The image sheet is generated using the game's actual software renderer (not a concept rendering). Browser execution couldn't be independently verified here because the local Chromium executable was missing.
- This phase is geometry and circulation, not final décor. Furniture repositioning, inventory-to-shelf placement, plant growth, actual instruments and tapes, later story events, and final lighting/material polish are future phases.
