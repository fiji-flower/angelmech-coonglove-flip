> Historical AM-CEL01R release notes. For the current moon, rainbow, clock and preview parameters, see AM-CEL02.md.

# AM–CEL01R · Celestial Architecture — Restored

Extract the full archive and open START-HERE.html. Select **Watch the sky** for an isolated preview card. Choose Balcony, Arcade pier or Moonpool; select Evening (18:36), Moonrise (20:15), Late midnight (01:00) or Dawn (05:42). A time preset pauses the clock. **Play sky** advances one day in 30 seconds; **Walk / orbit** releases the cinematic camera. Normal play is index.html.

## Visual reference

Compared the pre-celestial game (angelmech-coonglove-flip-main (2)) with AM-CEL01, using the actual game renderer at matched camera/time settings. The original sky had world-positioned moons, so apparent sizes varied by location. The original balcony is the common angular scale: Lavender 4.3206° diameter, Mint 1.3203° diameter. These angles do not change with camera translation. A camera's FOV still changes their on-screen size, as intended. Hoverboard mood retains its existing intentional celestial scale and color effects.

The large moon retains its 28-day period; the mint moon retains its independent 13-day period. Both preserve their 40° inclination and the mint moon's 82° offset. The three satellites orbit Lavender alone, at 1.46, 1.86 and 2.28 parent radii; their periods are 4.4, 6.3 and 8.6 game hours. Their radii are 11.5%, 9.6% and 8.3% of Lavender's radius.

## Atmosphere

The six non-evening palette stops are unchanged from the submitted custom settings. The original game evening sky gradient and cloud treatment are fully held from 17:48 through 19:54 with smooth transitions. The sky shader shades five analytical spheres only where visible; their limb edges have resolution-aware antialiasing, gentle internal gradients, low-contrast terminators and tinted circumlunar glow. No new mesh, high-resolution texture or fullscreen blur. The fallback uses tiny cached procedural sprites. Moonlight reflection widths follow the angular radii, while underlying sea animation and Moonpool lights remain unchanged. Layered mountain haze ramps up before and during late midnight and dawn, then fades by morning.

## Clock and compatibility

A new or legacy save without a celestial time starts at 19:48 on day six. Normal play advances one game day every **120 real minutes of active simulation** (7200 seconds). Hidden tabs and covered menus do not advance time. The fast clock is isolated in the explicit sky preview and plays only when requested. Existing memory-card fields and keys are unchanged, including saved celestial hour. Preserve your existing save backup when moving to a new extracted folder.

No unrelated asset, audio track, architecture, narrative, player control, inventory or furniture logic has been modified. This release changes only the celestial module, rendering, elapsed-time wiring, isolated preview controls, start instructions, and celestial regression tests.

## Validation

Celestial unit tests cover reference angular diameters, camera translation invariance, exact palette values, independent orbit periods, satellite radius/orbit ratios, midnight/dawn haze, the 7200-second clock, explicit preview pause and the save round trip. The original and restored renderer were captured using the game's actual GLSL through a native GLES replay harness. The test stills use matched static inspection cameras, not a live interactive browser recording. Verify a live playthrough on your own browser before replacing the working copy.
