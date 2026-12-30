# AM–SET01 / The Last Shore
Base: AngelMech AM–BOT05 Cathedral Canopy. This pass adds the external coastal settlement at the far southern end of Nacrewood; the private gulf, house, forest interior and existing gameplay remain in place.

## Visit
Extract the full ZIP; open START-HERE.html, choose Explore the three coastal boutiques and start the separate sky-preview New Game. Choose Last Shore for the aerial view, then individual shop views, Daylight / Evening / Midnight, or Walk / orbit for Fiji's movement. In regular play, continue south through Nacrewood along the trail. The preview controls do not alter the regular 120-minute cycle.

## Design
- Tooth Fairy and Mineral Memory angle toward a shared courtyard; Second Sky faces them from the south.
- The original Foundry models are adapted to game-scale mesh geometry. Approved chrome .95, iridescence .92, opacity 1, glow 1, folded wings 0, bolts and halo on. The exported midnight view is not a fixed world time.
- 66 metres of additional southern terrain, black volcanic sand, 11 palms, 43 ferns, 55 rocks, 30 crystal clusters and a winding path to the reserved bridge approach.
- Interiors, shopkeepers, interaction and the bridge are deferred. Shop shells have collision.
- Mesh scales and shader materials are adapted for the game's renderer; no full-screen glow pass or new textures were added. The look is an in-engine adaptation rather than an exact duplicate of the separate lab.

## Validation
Node syntax and Last Shore, Cathedral, Living Shore, Cathedral ride and LUX/Gulf unit tests passed. Native GLES2 shader compile/link and still rendering passed. A full interactive browser playthrough has not been performed.

## Apply patch
Back up the AM–BOT05 source. Extract the patch directly into that source root (merge/overwrite changed files); retain all existing assets. The full ZIP is a standalone complete build. No new save schema or audio changes.
