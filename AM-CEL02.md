# AM–CEL02 / AM–GEO01 — Historical build notes

Superseded for geography by AM-GEO02.md. The text below describes the preceding build.

## Implemented in the game

- Lavender's apparent diameter is now 4.84° (+12% over AM–CEL01R). Mint retains its 1.32° diameter. Their orbit periods, inclinations and custom tints are unchanged. Improved pastel illumination and softer atmospheric shading retain their rounded, distant appearance.
- The three satellites remain exclusive to Lavender. Their orbital radii are now 1.27, 1.59 and 1.93 parent radii, so both their relative and absolute angular separation decrease. Their periods are unchanged.
- The post-transmission rainbow records the actual game hour when the storm clears. It fades over at most 3 game hours and disappears by the next midnight, whichever comes first. Older completed saves without an event time do not unexpectedly replay the rainbow. The original storm-cleared story flags and weather/puddle timing remain intact.
- A 12-hour mint CRT clock lives underneath the minimap and shows time indoors and outside. It uses seven-segment digits, a matching cyan colon with tiny slanted edges, and two small stacked AM/PM lights that glow in their own half of the day. The regular day remains 120 real minutes of active play.
- **START-HERE.html → Watch the sky** opens the isolated preview. Select a camera and time, scrub continuously, then press **Accelerate time**. Choose 30-second, 2-minute, 10-minute or normal 120-minute days; the preview starts paused. The normal game never receives preview speed changes.

## AM–GEO01 (provisional only)

Double-click AM-GEO01-Horizon-Laboratory.html to open the self-contained 3D lab. It reuses the actual game scenery, original castle mesh, eight outer towers, luminous ring and wharf. The lab is independent of the normal game and never accesses or modifies your memory card. The rendered gallery includes original and experimental views from four camera locations, and the two celestial revisions.

The experimental castle transforms around a world anchor at (33, 12) in X/Z, centered between the coast locations; the original center is (-13, -33). Starting distance multiplier: 4; starting physical scale: 4.2; the example also tries a +37° world bearing to establish clearer ocean sightlines. Both multipliers and the bearing are editable. Four mountain ribbons have an initial distance multiplier of 6, with adjustable scale, elevation and separation. Distance-aware desaturation/haze increases at midnight and dawn. A small procedural surface reflection carries the distant castle's glow while the ocean and moon reflections retain their existing behavior.

Use Original, Study or Split comparison, drag to pan and scroll/adjust the field of view. Export an experiment JSON when ready for approval. Exporting does not install any geometry. The game file's environments.js, playable geography, audio, movement, existing castle and mountain positions are unchanged. The lab contains its own render and scene variants, with a single 1,080-triangle distant castle material batch and four 1,408-triangle mountain ribbons in total. Render updates are on demand or capped to a 25 Hz preview; the software fallback simplifies water/lighting. No additional high-resolution textures.

## Validation

Celestial tests, preview time rates, event-specific rainbow expiry and clock formatting, save round trip, bedroom/doors/stairs, pool, garden and stereo tests pass. The separate existing expansion suite reaches the previously known stale greenhouse-position assertion after passing the new rainbow check. Actual game shader and lab scene captures were verified by native GLES replay, with no GL errors. Interactive browser playthrough is not verified in this environment.
