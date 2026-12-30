# AM–LUX01 / AM–GEO03 — Midnight Radiance & Nacre Gulf

Base: user-supplied angelmech-coonglove-flip-main (3).zip. No asset, audio, save schema, celestial orbit, moon size, castle setting, or residence layout replacements.

## Approved lighting
Radiance 145%; inner moonbow 180%; atmospheric illumination 170%; reflection 180%; outer moonbow 80%; prismatic rays 45%. The exact approved V3 shader and CPU fallback are integrated. The timing envelope fades in after 20:00, peaks around midnight, and disappears before morning; existing daytime and evening palettes, independent lunar motion and three parent satellites remain. The 120-minute normal day and separate accelerated preview remain. No full-screen bloom/blur.

## Geography blockout
World-space +Z south. A broad, 95m-wide crescent spans the new gulf. A public walking spur continues from the existing landing apron around the west bank and southern shore to the east peninsula. Black faceted sand, sloping tidal shelf and restrained mint/orchid night ribbons. Rocky private headland at the south tip of the residence; glass and Moonpool untouched. The new map uses the exact shared collision polygons. Existing promenade portal stays in place for compatibility until the bridge is designed. Two candidate bridge landings reserved in gulf.js; no final bridge or new city portal in this pass. The shore glows via lightweight animated opacity, not swimming trails/interactive footsteps yet.

## Preview and travel
Open START-HERE.html → Explore the new sky and gulf. New Game in the separate preview card. Choose Nacre Gulf, Walk / orbit to move onshore. Choose Midnight and Find parent moon to inspect its rings. For normal story play, use index.html and walk from the existing pier to the landing just before the shop, then follow the pale path south. Use the map to locate the new crescent. Existing story saves are unchanged.

## Validation
New lux-gulf.cjs checks exact settings, 120-minute clock, daytime envelope, continuous walking, headland boulder collisions, water continuity and geometry construction. Existing celestial, geography, bedroom/expansion residence, promenade and inhabiting tests pass. Legacy expansion-unit.cjs has a greenhouse-position assertion failure at line 113 which reproduces in the untouched input ZIP. Native GL replay compiled and rendered the shader successfully (0x0 GL errors); no full interactive browser playthrough or audio listening test performed.
