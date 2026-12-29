# AM–GEO02 — The Crystal Horizon

## Approved geography
The user confirmed the exact AM-GEO01 experiment. AM-GEO02-approved.json preserves all landscape settings, not the temporary preview clock/camera. The game uses the same shared anchor (33,12) and fixed Waterchitect Castle center (-192.2723918703953, 3.65, -479.36677692024637), with an 8.4× distance multiplier, 8× scale, 7.5 elevation, 7° rotation and 21° bearing. The 1,080-triangle original tower/ring/wharf geometry is transformed, not duplicated. The single shared material retains rose and ice vertex colors; luminous highlights are hue-preserving. Four mountain ribbons (1,408 triangles total) retain the exported 12× distance and scale, 2.5 elevation and 2× separation. Haze density 0.145, violet #391f61, falloff .75, illumination 2.5, reflection 2.25. Late-midnight and dawn haze follows the existing time-dependent curve. Distant ocean extension uses two triangles.

The quay and residence have identical world-space geography. The arcade rooftop is a separate local scene; its horizon uses a translation based on the existing arcade footprint and local sea level. The separate Freeride arena's own geography is unchanged. From some Moonpool positions the existing exterior stairs naturally obscure part of the castle. No support, collision or travel geometry changed. This is deliberately distant scenery, not a new traversable destination.

## Celestial refinement
- Base angular radii, periods, inclination, tint and satellite orbital ratios from CEL02 stay intact.
- Both primary moons gain up to 8% apparent angular radius at the horizon and return smoothly to their original angular size by 25° elevation; the larger moon's three satellites retain proportional distances and sizes. Near-horizon surface brightness receives up to 7% lift. This is a stylized visual effect, not a physical orbit change.
- An analytic antialiased pearlescent rim and restrained, asymmetrical optical arc use the existing sky shader. Night sky luminance controls its intensity. No full-screen blur, extra moon geometry or high-resolution textures. The Canvas fallback uses approximate gradients.
- Existing evening palette, all custom time palettes, 120-real-minute day, event-only rainbow, CRT clock and audio remain unchanged.

## Preview
Open START-HERE.html, select Watch the sky, then New Game in the preview if needed. Choose a viewpoint and select Aim at castle to center the new horizon; switch back with Aim at moons. Select a time or scrub; Accelerate time is explicit, preview-only and starts paused. Normal story saves remain on the 120-minute day cycle. The old stand-alone AM-GEO01 lab is retained as a historical editable comparison, not the authority for the locked build.

## Validation
Geography and celestial unit checks, actual shared coastal scene geometry, world-coordinate placement, no duplicate old mountain bands, no save reset, 120-minute clock, independent orbits, closely spaced satellites, preview rates, rainbow, clock format, garden, stereo, recorded audio/zone transport, furniture, continuous stairs, glass doors, swimming, seated camera, recognition and save/migration tests pass. Native GLES render replay checked the actual scene/shaders from balcony, bedroom, Moonpool and arcade pier at evening, midnight and dawn, plus low and high moon angles. Browser interactive playthrough and device-specific FPS have not been verified. As in the previous build, full gameplay and the physically modeled architecture are unchanged; the software renderer approximates shader lighting.
