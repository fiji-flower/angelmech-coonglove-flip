# Build 0.002 RC24 · RC1B control parity and coastal sound restore

This addendum records the changes made in `angelboard-protolab` after the RC24 ZIP
was delivered. The RC1B core files in `mobility/` (`cinematic-audio.js`, `rooftop-course.js`,
`nacre-board-foundry.js`) are unchanged. `hoverboard-physics.js` has one
steering-side fix, recorded at the end of this file.

## Controls brought up to the RC1B ride lab

- `mobility/integration.js`: the host key map (`KEYMAP`) now maps arrows to W/A/S/D,
  `Space` and `hop` to the hop input, `z`/`x` to the 180°/360° spins and adds the
  touch `overhead` input (Halo). A/D remember the spin side (key repeat ignored, the
  latest deliberate press wins, the active spin keeps its side, a new ride starts
  RIGHT). Added `unlock(prefs)` to start the board audio inside a mount gesture.
  Notices now cover landing grade and retention, spin exit, perfect spin lock,
  clean-trick drive buff, shortcut and flow links.
- `mobility/mobility.css`: the touch ride pad holds 13 buttons in a 4-column grid
  with a pressed state.
- `index.html`: `#mob-touch` now has A, W, S, D, F, G, Hop, Q, Halo, Slide (Shift),
  E, Z and X, matching the RC1B ride lab pad.
- `interface.js`: the ride HUD now shows 8 cue slots (Q vault/thrust, F/G trick,
  Shift+F halo, E latch with release hint, Z/X spin with direction and LOCK NOW,
  Space hop/landing brace, S brake → reverse / hold to reverse % / reverse engaged /
  W+S polarity lock, Shift + A/D powerslide or double-tap S + A/D brake slide with countersteer, and
  W propulsion or clean-trick drive buff). The F/G and W slots also show the air
  hover burst count, GLIDE time left, burning burst and F · MOONLOOP READY. The
  flow line shows the stage count and every label. The instruction list and move
  tip list the full RC1B control set plus the hover bursts, Moonloop and the trick-lab
  additions (S tap Moonball carve and double-tap brake, G forward tilt, F+G Seraph
  Sling, R Ophanim Retrospin, 1–6 tricks and fusions, J reset).
  Launching the pier and mounting at the quay unlock the board audio.
- `explorer.js`: the ride audio context is unlocked during a ride step if needed,
  and on Freeride Pier creation and quay ride start.

## Sound restored

- `coastal-symphony.js`: the Freeride Pier room now asks for Offshore Voices (.70)
  and Behind the Headland (.30), so the symphony and recorded surf play there. The
  quay fade for points off the route changed from 9–14 m to 28–40 m, so the whole
  dry quay, the eastern pier and the wide ride strip keep the Coastal Symphony.
  `updateWeights` keeps the coastal transport active in `freeride`.
- The board drive and trick layers still follow Settings → Audio output and Master
  volume and now start on mount instead of staying silent until a later gesture.

## Tests

- `tests/rc24-controls-unit.cjs` (new): host key map, every RC1B riding input
  through the host keys (W, S reverse, W+S polarity lock, A/D and arrows, Q, F/G with
  direction, Shift+F and touch Halo, Shift+A/D powerslide, Shift+D and double-tap S + D
  brake slide, Z/X direction memory and order, new ride starts RIGHT, Space/Hop
  perfect lock), the W+E wall → rail → rooftop flow, all 20 touch buttons in
  `index.html`, and coastal
  coverage for the Freeride Pier room, quay, eastern pier and ride strip.
- `tests/coastal-symphony-unit.cjs`: off-route silence moved to a far point and
  added checks for the quay/pier/ride strip coverage and the Freeride Pier zone.
- `tests/mobility-ui-unit.cjs`: adds `prefs` to its eval scope so the mount/launch
  audio unlock call runs.
- `README.md`: the ride control section lists the full RC1B set and the sound
  coverage.

All tests ran in Node only. No real browser was opened: WebGL rendering, the new
touch pad layout and audible mixing were not checked in a browser.

## Arcade: storm rain and the Ghost Claw cabinet

- **Storm rain in the arcade.** `sound.js` already makes a soft roof rain wash and
  loud individual roof drops for the arcade and the glasshouse, but they were only
  switched on when `changeRoom` ran. A storm can begin while Fiji is inside the
  arcade: winning the Tide Tuner (3/3, `best = 3`) or receiving the service key
  from the little ghost makes `TuesdayExpansion.stormActive` true at once. Neither
  place called `S.setStorm`, so the roof rain stayed silent until Fiji left and
  re-entered. `showTideVictory()` and the service-key branch in `keeperKey()` now
  call `S.setStorm?.(E.stormActive(state))`, so the roof rain and loud drops fade
  in as soon as the storm begins. The `signal-storm` CSS overlay stays outside
  only, as before.
- **Ghost Claw in place.** `playClaw()` no longer opens a new tab. It shows
  `#claw-overlay` over the arcade with `#claw-game` (same-origin iframe) loading
  Heaven with a Coin Slot; `#claw-return` or Esc closes it. The arcade score is
  quiet (`S.enable(false)`) while the claw game plays and restored when it closes
  if sound was on. `syncLock` and the key handler block walking and other game
  keys while it is open. The public host loads
  `https://fiji-flower.github.io/heaven-with-a-coin-slot/` on
  `fiji-flower.github.io`. Local files, local servers and other hosts load the
  bundled `heaven-with-a-coin-slot/index.html` copy beside the game. That copy
  has a small `postMessage` bridge (`ghost-claw-state`) which updates
  `clawBridgeState`; `clawProgress()` reads it when the iframe is cross-origin
  (as on `file://`), so first-win return also works from disk. `nhi-p01.js` and
  `claw-holo.js` are classic scripts so the hologram host is defined when the
  game opens from disk.
  If the overlay markup is missing, the old new-tab fallback is kept.
- **First-win return.** While the overlay is open, `checkClaw()` (every 300 ms)
  reads the claw game's own `#counter` (`PRIZES nn`) and `#prizeReveal` state. A
  rise in prizes starts a win; the overlay stays open while the prize reveal shows.
  When the reveal closes (Continue, or its own ~10 s timer; 6 s fallback if the
  reveal never appears) and this memory card has not returned yet
  (`state.clawReturned`), Fiji is placed at `CLAW_FRONT` (2.81, 2.09, facing the
  cabinet at 4.15, 1.25), `explorer.setRoom(state)` rebuilds the arcade at that
  spot, the hologram invite opens, and the toast reads `Prize recovered · Sticky
  Ghosts Arcade`. Later wins stay in the claw game so Fiji can keep playing or use
  Return to the arcade. `clawReturned` is stored in the memory card
  (`memory.js` fresh default, `expansion.js` restore).
- **Local test start.** `arcadeTestStart()` in `interface.js` accepts
  `?arcade=1` only on `127.0.0.1`, `localhost` or `[::1]`; New Game then starts a
  fresh memory in the shop at the claw machine with the service key (storm
  active). It is inactive on the public host.
- **Tests.** `tests/arcade-claw-unit.cjs` (new) drives the real `playClaw`,
  `clawProgress`, `checkClaw` and `closeClaw` functions against a stub page: in-place
  overlay, no new tab, quiet arcade score, reveal kept open, first-win return to
  the claw machine with saved flag and hologram invite, later win staying open,
  manual return, and the 6 s fallback. It also checks the storm sync calls, the
  markup and styles, `clawUrl()` on public/local/file hosts, and the local-only
  test start. `npm test` in the repository root includes it.

The jsdom test harness (not in the repository) booted the full game page and
confirmed: a storm-active save in the shop plays roof rain (.341) and roof drops
(.558); winning the Tide Tuner in the shop now switches `storm` on with the same
roof rain and drops (it was silent before this fix); `?arcade=1` New Game starts
in the shop at the claw machine with the storm active; the overlay path and
first-win return work with a fake claw document. The real Ghost Claw page inside
the iframe, WebGL drawing and audible mixing were not checked in a real browser.

## Skatepark: steering side and tracklist

- **Steering mirror fixed.** The renderer looks along the heading
  `(sin yaw, cos yaw)` and shows +X on the screen left when facing +Z, but the
  RC1B physics steered and leaned with +X as "right". Result: A turned the board
  to the screen right and D to the screen left. `mobility/hoverboard-physics.js`
  now uses `steer = (a ? 1 : 0) - (d ? 1 : 0)` in `simulateStep` and `stepWall`,
  remembers the spin side the same way (`rememberSpinDirection`: A = +1, D = -1,
  host `spinSteer` negated), starts a new ride with `spinDirection = -1` (RIGHT),
  and the D 360 shuvit angle is `-TAU` so it spins toward the screen right. Lean,
  drift, countersteer, wall climb, slide, rail, flips, grabs and every parameter
  value are otherwise unchanged. `interface.js` maps +1 (and an active spin with
  sign > 0) to `← LEFT` and -1 to `RIGHT →`. Flip and grab names stay tied to
  the keys (A heel flip / left rail grab, D 360 shuvit / right rail grab).
  The old labs at the repository root keep their own `hoverboard-physics.js`
  copies and are not changed.
- **Coastal Symphony off at the skatepark.** `coastal-symphony.js` `zonesFor`
  returns all six passage weights at zero for `freeride` (before: Offshore
  Voices .70 and Behind the Headland .30 in the RC24 notes above), so no passage
  music, surf stem or rail stem plays there, and `presence()` returns 1 in
  `freeride` so the legacy exterior melody stays quiet too. The whole quay,
  eastern pier, wide ride strip and Coonglove & Glass still use the Symphony.
- **Skatepark tracklist.** The Freeride Pier now plays three tracks on
  `skateLayer`. Track 1 is "Thorn Theory (Sugarbyte Mix — Intercept)", the
  owner-supplied MP3 (320 kb/s, 44.1 kHz stereo, 114.3 s, 0.182 RMS), copied
  to `assets/skatepark/thorn-theory-sugarbyte-intercept.mp3` (SHA-256
  `e7121521b2e6…`); the owner's WAV stays outside the repository. Track 2 is
  "The Aquarium After Dark" below. Track 3 is "Illegal Frequencies (Sugarbyte
  Arrangement)" below. `SKATE_TRACKS` in `coastal-symphony.js` lists all three.
  The owner-supplied "Pirate Frequency FM — Station Identity"
  (Clear Repeat, 256 kb/s, 44.1 kHz stereo, 1,606,745 bytes, title tag
  "Pirate Frequency FM — Station Identity (Clear Repeat)") is copied to
  `assets/skatepark/pirate-frequency-fm-station-identity-audition-fm-clear-repeat.mp3`
  and held in `SKATE_IDENT`. It plays between tracks: Thorn Theory → station
  identity → After Dark → station identity → Illegal Frequencies → station
  identity → Thorn Theory, looping. Each item
  plays once and the next starts 0.05 s after it ends. The identity measured
  50.15 s, 0.128 RMS and 0.867 peak in headless Chrome, so its gain is .56 on
  the .7 layer (near the tracks' pre-layer level of about .072). If the
  identity is missing, the tracks rotate as before;
  if only one music track loads but the identity is present, the identity
  still plays between its repeats. A missing file never blocks the other
  track or the stems. Each source feeds a level node (`track gain / SKATE_GAIN`) into the
  same `skateLayer`; Thorn Theory is about 1.76× louder than After Dark
  (0.182 vs 0.103 RMS), so its layer gain is .40 instead of .7, and Illegal
  Frequencies (0.198 RMS) uses .36, to keep the measured park level near
  0.12 RMS. `debug()` reports `skateTrack`.
- **Placeholder track (track 2).** "The Aquarium After Dark" (PFL-001-AD01: 72 bars,
  120 BPM, 54% swing, 144 s) was rendered from the supplied kit with
  `render-after-dark.cjs` (Node only) and encoded to
  `assets/skatepark/the-aquarium-after-dark.mp3` (192 kb/s, 32 kHz stereo,
  ~3.5 MB). The official WAV supplied later by the owner is byte-identical to
  that kit render (SHA-256 `9b8c7489a8ee…`), and the MP3 was re-encoded from it.
  The kit (README, engine, patch, arrangement JSON, renderer) is kept
  in `assets/skatepark/source/`. `coastal-symphony.js` loads the track on its
  own (`SKATE_TRACK`), separately from the stems so a late or missing file never
  blocks them, loops it on `skateLayer` (`SKATE_GAIN` .7 into `musicOut`, set by
  measuring the real output in headless Chrome: .30 gave about 0.015 RMS and was
  buried under the board engine; .7 gives about 0.12 RMS in the loud middle
  section and about 0.04 in the soft intro, near the coast walk's 0.08 RMS),
  starts and restarts on its own in `tick()` so a failed Symphony stem never
  silences it (an `ASSETS.map(loadBuffer)` call passed the array index as the
  new full-path flag and broke every stem load but the first; fixed to
  `ASSETS.map(name => loadBuffer(name))` and covered by the unit test), opens
  it only in `freeride`, and stops and restarts it with the other loops (mute,
  hidden tab). The track has a soft ending, so the loop has a short quiet gap
  before it restarts. It is the second track in the skatepark list.
- **Illegal Frequencies (track 3, added 21 Dec 2026).** The owner added
  `Illegal-Frequencies-Sugarbyte-Arrangement.wav` to the local project folder:
  168.0 s, 44.1 kHz stereo 16-bit PCM, no tags, 29,635,244 bytes, peak 0.602,
  RMS 0.198, soft ending (last 0.1 s peak < .001). It was encoded at 320 kb/s
  44.1 kHz stereo to `assets/skatepark/illegal-frequencies-sugarbyte-arrangement.mp3`
  (6,721,912 bytes) with ID3 tags TIT2 "Illegal Frequencies (Sugarbyte
  Arrangement)" and TPE1 "Sugarbyte"; the owner's WAV stays outside the
  repository. Headless Chromium decoded the MP3 at 168.05 s, 44.1 kHz stereo,
  0.1977 RMS and 0.672 peak; its gain is .36 (.7 * .103 / .198) on the .7
  layer. It sits third in `SKATE_TRACKS`, between the station identity after
  After Dark and the identity before the loop back to Thorn Theory. No audio
  listening check was done.
- **Tests.** `tests/rc24-controls-unit.cjs` adds a steering-side check (A and
  Left arrow increase yaw and move the board toward screen left, D and Right
  arrow move it toward screen right, and the board leans into the turn) and
  updates the spin-memory signs (+1 = left). `tests/coastal-symphony-unit.cjs`
  checks the MP3 and kit files, the zero `freeride` zone, the tracklist order
  and rotation (Thorn Theory, station identity, After Dark, station identity,
  Illegal Frequencies, station identity, then Thorn Theory again), each
  track's level node and gain, and that the Symphony layers stay shut at the
  skatepark.
  `tests/mobility-unit.cjs` and `tests/mobility-ui-unit.cjs` spin signs updated.
- **Local skatepark test start.** `skateTestStart()` in `interface.js` accepts
  `?skate=1` only on `127.0.0.1`, `localhost` or `[::1]`: New Game then starts a
  fresh memory in the Freeride Pier on Moonmilk (board audio unlocked) with no
  story unlocks needed. It is inactive on the public host. The public link
  `index.html` with no parameter still starts at the Coastal Alley.
- **Radio and UFO over the storm.** Thunder, rumble, rain, breeze and surf feed
  `ambienceBus`; the Coastal Symphony and skatepark radio layer feed their own
  `coastalDuck` bus, and the board UFO drive uses a separate `HoverboardAudio`
  context. `TuesdaySound.setStorm(true)` and the thunder interval do not
  disable, mute or duck `coastalDuck`, so the Freeride radio tracks, Pirate
  Frequency FM station identity and UFO drive play over the storm.
  The old motor-like sub/glass/shimmer oscillators are removed, so the old
  car-motor fallback can never play; a failed UFO sample load sets
  `ufo.failed` and `Mob.unlock`/`Engine.unlock` retries it the next time the
  board audio unlocks (for example on the next ride key press). Resume calls
  are coalesced with one in-flight `resumePromise`. The supplied UFO MP3 has
  about four seconds of digital silence at its end; `loopEndFor()` in
  `mobility/cinematic-audio.js` trims the loop to the last audible sample
  (about 6.83 s of 11 s) so the drive does not cut out for four seconds every
  cycle. `Mob.unlock` and `explorer.walk` resume the board `AudioContext` when
  it exists but is not running.

## Ride visuals: chromatic wake from the ride lab

- The RC1B ride lab drew a chromatic wake: two ribbon sides that shift hue
  (side offset 65°, +105° with age, +18° wave over time), three layers each
  (wide glow, body, bright core), and magnetic sparks with hue bursts on boost,
  landing, trick buff, slide / countersteer, spin, flow link, reverse and rail or
  wall events. The RC24 ride only drew a thin 20-segment box line in the board
  colour. `mobility/integration.js` now keeps the lab wake and spark state
  (wake 130%, trail persistence 1.80 s, magnetic sparks 140%, same event hues) and draws
  it with `paint(ctx, view)` on a new 2D overlay canvas `#ride-trail` above
  `#world`. `explorer.js` calls `ride.paint` each frame with the same eye, aim
  and fov as `render.draw`, so the ribbon and sparks stay locked to the world
  camera. Physics, steering and carving are untouched. Reduced motion clears the
  wake and sparks. The old box trail nodes are removed.
- `tests/rc24-controls-unit.cjs` checks that the wake draws hue-shifted ribbon
  strokes on the overlay and that reduced motion clears the layer.

## Ride camera, rumble and edge speed lines

- Ride camera in `camera()` (`mobility/integration.js`) sits a little further
  back and higher than the RC1B lab chase view: base distance 5.6 m (was 4.2;
  first raised to 4.85), base eye height 3.35 m (was 2.65; first raised to
  2.95), aim 1.08 m (was 1.01). The speed pullback and lift are slightly
  larger. In a Venice pool (`bowlAt` depth above 0) the
  camera adds up to +0.6 m distance, +0.55 m eye height and +0.30 m aim height,
  so it pans up a little more. `explorer.js` keeps its own eye/look smoothing.
  Reduced motion shows the ride camera without the rumble shake.
- Acceleration rumble: while W drives on the ground or a rail, `updateFX()`
  builds `rumble` from telemetry thrust and acceleration. `camera()` adds a
  subtle high-frequency offset to eye and aim (max about 0.05 m eye; 0.039 m
  measured at 1.3 s of W). Boost and landing pulses add a little more. There is
  no shake at rest.
- Edge wind/speed lines: `paint()` draws the lab speed veil, 18 radial lines on
  an ellipse around the screen edge, in `rgba(190,235,255, …)`. Strength follows
  speed above 7 m/s, the lab FX values, rumble and boost pulse. Lines hide with
  reduced motion.
- Tests: `tests/rc24-controls-unit.cjs` checks the higher and further camera,
  the extra bowl pullback/lift/aim, the small shake while accelerating, no
  shake at rest and the edge line colour.

## UFO board drive sound

- The owner supplied `olenchic-ufo-fx-154829.mp3` and asked for a UFO-like
  board sound instead of a car motor. It is copied to
  `assets/audio/olenchic-ufo-fx-154829.mp3` (256 kb/s, 44.1 kHz stereo MP3,
  351,921 bytes).
- `mobility/cinematic-audio.js` (RC24 copy only; the root RC1B lab engine and
  its hash are unchanged) now loads the sample with `fetch` and
  `decodeAudioData`, plays it as a looping `AudioBufferSourceNode` and sets
  `playbackRate` 0.80–1.35+ and gain from speed, load/thrust, Q boost and trick
  buff (`mixFor().ufo`, `.ufoRate`). Wind, magnetic/rail contact and event
  tones stay procedural. The old triangle/sine sub/glass/shimmer drone and its
  `mixFor()` fields are removed, so the old motor-like sound cannot return.
  A transient sample failure sets `ufo.failed`; the next `Engine.unlock()`
  (driven by `Mob.unlock`, ride keys and the walk unlock) clears it and retries
  the load, and concurrent resume calls share one `resumePromise`. The supplied clip is audible
  for about 0-6.8 s and silent for the rest of its 11 s; `loopEndFor()` sets
  `loopEnd` to the last audible sample (about 6.83 s of 11 s) so the loop skips
  the four-second silent tail. On
  `file://`, this loader and `coastal-symphony.js` read `assets/local-audio.js`
  through `local-audio-loader.js` because browsers block `fetch` on local files.
  Rebuild the pack after changing audio with `node tools/build-local-audio.cjs`.
- `tests/rc24-controls-unit.cjs` checks the MP3 file, the engine path, the loop,
  the `loopEnd` trim of the silent tail, pitch and level response, removal of
  the old motor drone, and that a failed load retries on the next unlock.
  `tests/rhythm-audio-unit.cjs` checks that the storm does not disable the
  Freeride radio/coastal layer or duck its bus.

## Board tuning from the HBL-007 lab settings

- The owner first sent `HBL-007-ride (3).csv`, a lab ride log. From its logged
  forces and motion, five values were read (drag 0.02, brake 875 N, Q lift
  19 m/s², clean-trick drive 0.43, steer response 2.5 rad/s). The owner then
  sent the full lab slider list (20 Dec 2026); those slider values now replace
  the log read and cover every physics group. In particular steer response is
  3.3 rad/s, Q launch speed 10.9 m/s, corner speed 14.5 m/s, wall entry speed
  13.5 m/s, spin entry 10.5 m/s, halo spin time 1.3 s and gravity 12.6 m/s².
- `labTuning` in `mobility/integration.js` holds all lab physics values. The lab
  slider names map 1:1 to RC24 physics keys: mass, thrust, topSpeed, drag,
  slopeGain (downhill gravity), hoverHeight, spring, damping, fieldRange,
  brakeForce, reverseSpeed, reverseThrust, reverseDelay, lockForce, turnRate,
  grip, carveGrip, spinMinSpeed, spin180Time, spin360Time, spinDrag,
  spinLockWindow, spinCooldown, transferReach, transferRedirect,
  transferLandingRetention, airWallReach, flowWindow, trickBuffTime,
  trickBuffPower, perfectBuffPower, boostSpeed, boostAccel, boostDuration,
  cornerBonus, cornerMinSpeed, cornerGrace, wallMinSpeed, wallClimbAccel,
  wallHoldTime, wallFieldG, wallPopSpeed, wallCaptureRange, wallCaptureAccel,
  wallAutoClimb, railMinSpeed, railReach, railDrag, railPopSpeed, railThrust,
  landingWindow, perfectRetention, cleanRetention, hardRetention, hopSpeed,
  airControl, flipTime, gravity, overheadMinHeight, overheadTime, and the
  Art of Carving keys driftMinSpeed, driftTurnGain, driftBrakeFactor,
  driftMaxAngle, driftRecover, counterGrip, driftMomentum.
- The two boards ride differently. Moonmilk uses all `labTuning` values above
  (its earlier hop, Q launch and air steering extras are replaced by the lab
  values). Owner tuning of 20 Dec 2026: Moonmilk thrust is raised from the lab
  720 N to 1500 N and top speed from 40 to 46 m/s so her acceleration is much
  faster (W: about 19.4 m/s at 1 s, 34.6 m/s at 2 s and 45.7 m/s after 5 s; the
  old 900 N tuning gave 11.7 / 22.2 / 34.8 m/s at 1 / 2 / 4 s). Q lift stays at
  the lab values (Q launch 10.9 m/s, lift 19 m/s², burn 0.46 s; holding Q for
  0.5 s at rest rises about 9 m on the park deck). Her hop stays high:
  `hopSpeed` 8.1 m/s (lab value) and gravity is higher: 18 m/s² (lab 12.6). On
  the flat deck a Space hop rises about 1.8 m. A `hopForward` value of .35 cuts
  the forward speed at takeoff, so a hop at 22 m/s travels about 8.0 m instead
  of 20.5 m. The higher gravity pulls a bowl launch back down so a jump out of a
  pool at the right angle falls back into the pool.
- Hover drive (physics defaults, so both boards get it): ground coast drag stays
  at .02 s⁻¹ after the glide hold ends. `coastHoldTime` 5 s: each second of W
  drive on the ground banks one second of drag-free coast (up to 5 s), so 5 s of
  accelerating gives 5 s of coasting before speed starts to drop; braking,
  reversing or polarity lock cancels it. At 5 s of W the board reaches about
  45.7 m/s with a 5.0 s hold; after release it keeps 100% speed for 4.9 s, then
  drag starts (about 99.4% at 5.2 s). In the air, a fresh W press fires a short
  forward hover burst: `airBursts` 5 per jump, `airBurstAccel` 28 m/s² for
  `airBurstTime` 0.18 s (about +5 m/s), `airBurstSpeed` cap 52 m/s and a small
  `airBurstLift` 6 m/s². Holding W through a jump does not fire a burst; bursts
  refill on landing. After a 2 s W run and a Q launch, five timed W bursts
  stretch the jump from about 41 m to 70 m and add a little height, landing
  clean. An air W tap sets `moonloopUntil = time + moonloopWindow` (0.65 s,
  default and Moonmilk lab tuning). F during the 0.18 s burst or the 0.65 s
  window performs the **Moonloop** backflip (pitch −360°, 320 points, clean
  landing); F without a burst or after the window ends stays the normal flip.
  Telemetry adds `moonloopReady` and `moonloopWindow`. Air bursts add wake
  sparks, a boost pulse, a UFO drive surge, a short two-tone chirp, and a sky
  mood pulse; the Moonloop has its own rising tone and gold sparks.
- Air lift (Moonmilk): while she is in the air and Q is held, it redirects
  horizontal momentum upward and slows outward drift for up to 0.8 s of air
  time (`airLiftTime`), adding 10 m/s² of lift (`airLiftAccel`), 4.5 s⁻¹ of
  horizontal damping (`airLiftDrag`) and turning 25% of the lost horizontal
  speed into upward speed (`airLiftConvert`). Starting from W for 2 s (22 m/s)
  and holding Q for 1.4 s on the flat deck, she rises about 17.8 m and lands
  about 14.7 m away at 5.4 m/s; without air lift the same input rises about
  8.7 m and flies about 50 m at 18.7 m/s. A Space hop then held Q gives about
  13.3 m of height and 8.4 m of travel. The ride HUD shows HOLD Q · AIR LIFT
  while airborne and Q · AIR LIFT while lifting. Thornscript has no air lift
  and keeps its RC1B hop carry. Thornscript uses its RC1B Magnetic
  Precision profile: the core RC1B physics values with `grip: 5.0`,
  `counterGrip: 1.55`, `railReach: 1.28`, `railDrag: .043` and
  `wallCaptureRange: 4.55`, plus two owner tweaks on 20 Dec 2026 so it feels
  less sluggish and draggy: `drag: .07` (from .13) and `carveGrip: 1.0` (from
  .72). Its original description is restored.
- Freeride Pier scale: `PARK_SCALE = SCALE * 1.5` (.42). `buildCourse()` puts
  every park mesh in a wrapper group scaled 1.5×; the freeride room bounds,
  route starts (`pad`) and the freeride ride mapping use `PARK_SCALE`. The
  coastal quay ride keeps `SCALE` (.28). The rider, board, camera, controls and
  physics keep their size and units, so the park is 1.5× larger relative to the
  board and the same route takes the same sim time. The park map (`fieldmap.js`)
  draws with `PARK_SCALE`.
- "The Art of Carving" group: slide entry speed 12.5 m/s, slide steering 2×,
  slide brake strength 0.75×, maximum slip 1.05 rad, grip recovery 9.5 s⁻¹,
  countersteer grip 2.1×, slide momentum redirect 1×. These values were sent in
  a second message because that group was collapsed in the first copy.
- Cinematic & audio from the lab: chromatic wake 130%, trail persistence
  1.80 s, magnetic sparks 140% (`FX` in `create()`), camera motion 90%
  (`CAMERA_MOTION`). Camera motion scales the speed drift and the lean side
  shift of the ride camera. The lab Sound volume 70% is not copied: the ride
  engine volume still follows Settings → Audio → Master volume.
- Rider pose: Fiji crouches when W drives on the ground (no air, wall or rail)
  and during powerslides (`driftBlend`). The drive crouch eases in at 7 s⁻¹ and
  eases out at 5 s⁻¹. The still pose shows no drive crouch.
- Venice bowl extension: the park bounds grow south from `z0: -126` (`coreZ0`) to
  `z0: -234`, adding a 108-unit (45.4 m) plaza. `bowls` in
  `mobility/rooftop-course.js` holds three in-ground pools inspired by the
  Venice Beach Skatepark (about 16,000 sq ft / 1,486 m² of concrete; main pool
  about 6 ft to 9.5 ft deep). Owner scaling of 20 Dec 2026: the pools are 1.5×
  larger in plan and 2.5× deeper than the first bowl build, with 2.5× wider
  transitions (`wall`) so the wall slope stays the same (about 1.3). Main pool
  runs 4.62 m (15 ft) to 7.25 m (23.75 ft) deep; main pool spine
  `[[-75,-192,21.25,11],[-57,-195,25.5,13],[-41,-189,27,15.25],[-28,-184,21.25,17.25]]`,
  clover `[[15,-200,16.5,11.5],[22,-191,12.75,12.5],[30,-181,16.5,13.5]]`, square
  `[[75,-204,22.5,11],[75,-187,22.5,11]]`. Each pool is a spine of
  `[x, z, halfWidth, depth]` with a smoothstep wall (slope 0 at the rim and at
  the floor). The height field is the lowest of all pool walls, so it is
  continuous; `terrain()` reports the pool name and slope (`bowl` id). A deep
  pool drop is a free fall, so the landing can be HARD unless the rider presses
  Space at LAND NOW to brace. The old grip/magnet ride strips apply only for
  `z > coreZ0`. `buildCourse()` draws the south plaza on a 1.5-unit grid with
  per-vertex depth colours (pale concrete rim to blue-grey floor), skips lane
  dashes inside the pools, and adds a VENICE BOWLS signpost at the plaza entry.
  New route `bowl` (Venice bowls) starts at (-52, -230) facing the main pool.
  The physics core is unchanged: gravity along the terrain slope pumps the board
  down and up the transition. Because the pools reach below the sea plane, the
  water box is split into four pieces around the plaza, the old foundation slab
  stops at `coreZ0`, and the south plaza becomes a deep pier block (floor slab
  top at -17.35 units, outer skirts down from the deck) so the bowls stay dry.
  `fieldmap.js` draws the pools on the park map.
- Bowl guide lines: `bowlGuides()` in `mobility/integration.js` builds 18
  guides, a pair on both rims of every spine point of the three Venice pools
  (main 8, clover 6, square 4; near-identical rims are merged). Each guide has
  a climb line up the transition to the takeoff rim and a flight arc computed
  with the board gravity, launched inward from the rim at 8 m/s sideways and
  9 m/s up. The arc rises above the rim and lands back inside the same pool
  (with Moonmilk gravity 18 m/s²: up to +2.3 m above the rim; landings from
  -6.5 to -13.2 on the wall and floor). `paint()` draws the guides on the ride
  overlay only while the rider is in the bowl plaza (`sim.z < coreZ0`) and
  motion is not reduced. In a 2.7 s cycle a gold light packet climbs the wall,
  a second packet runs along the flight arc, and then the lines fade out. Each
  guide has a 0.29 s offset so the lines light in turn. The guides are visual
  only and do not change physics or steering.
- `mobility/hoverboard-physics.js` only adds the hoverboard drive: faster
  Moonmilk thrust via `labTuning` in `mobility/integration.js`, the 5 s free
  glide hold, five air W bursts per jump, the Moonloop backflip and the new
  telemetry fields (`coastHold`, `airBursts`, `airBurst`, `moonloopReady`,
  `moonloopWindow`). `tests/rc24-controls-unit.cjs`
  checks all 106 Moonmilk tuning values (with thrust 1500, top speed 46, hop
  8.1, gravity 18, hop carry .35, air lift 10 / 4.5 / .25 / .8 s and the hover
  drive keys), the Thornscript profile (including drag .07 and carveGrip
  1.0), that the two boards differ, the 1.5× park scale, the bowl extension
  (bounds, pool size and depth scaling in feet and metres, wall slope, both
  boards riding into the main pool and launching out clean with a braced
  landing), the high short Moonmilk hop, the kept Q lift, the air lift, the
  5 s drag-free glide, the five air bursts (holding W does not burst, bursts
  refill on landing) and the Moonloop, and the 44 bowl guide arcs (both rims
  along each pool spine) landing back in their pools, the FX constants and the
  1.80 s trail persistence. The spin lock test loops were lengthened from 160
  to 260 frames and some reversal runs shortened from 4 s to 3 s of W, because
  the faster board now finishes its 360° spin later and reaches the launch ramp
  sooner. The bowl camera check now asks for +0.1 m over flat (was +0.25 m),
  because the faster flat run lets the flat camera reach more of its speed
  pull-back.

## Sky and moon personality

- **Sky visibility fix.** `engine.js` used the room sky box mesh for the
  procedural sky (`key === "sky"`, shader branch `uKind > 5.5`) and the camera
  far plane was 180. In the Freeride Pier the 340×100×340 sky box sits inside
  the 1.5× wrapper (about 510 units wide, half-depth 255), so its faces were
  clipped beyond the far plane and the sky could pop in and out with camera
  position. The freeride moons (about world `(-36, 28.5, 184)` r 6.9 and
  `(-18, 37.5, 178)` r 2.775) were also clipped from the south of the park, and
  grew suddenly as the camera approached them. Now `renderer.draw()` draws the
  sky first as a camera-centred cube (half-size 100, `skyCube()`), with depth
  test off and depth writes off, whenever the scene contains a sky material
  (`hasSky`). Scene sky-box groups (`g.kind === 6`) are skipped so the sky is
  not drawn twice. `camera()` uses `far = 360`. The board preview has no sky
  mesh, so its canvas stays transparent as before. Software 3D still leaves
  the sky to the CSS `#play` gradient.
- **Dynamic moons (Freeride Pier only).** The two quay/roof moons in
  `environments.js` (`ocean()`) and the two Freeride Pier moons in
  `mobility/integration.js` (`buildCourse()`) are dynamic groups. Each
  environment returns `skyMoons` (node, world position, base radius, weight,
  spin and hue rates) and its `animate(t, still, storm, wet, mood)` poses them
  only when `mood.live` is not `false`: scale grows with mood, rotation spins
  the facets on the surface, and `node.tint` shifts the colour. The WebGL
  vertex shader multiplies colour by `uTint`; the software renderer applies the
  same tint in `visit()`. In Coastal Alley, the roof and indoor rooms
  `explorer.js` passes a neutral `live:false` mood, so `poseSkyMoons()` sets
  scale 1, zero rotation and the original untinted colour (white tint): the
  moons keep their original static look.
- **Ride-synced mood (pier only).** `updateSkyMood(dt)` in `explorer.js`
  builds a mood from the live ride state only when `state.room === "freeride"`:
  speed, air time, Q boost / air lift, trick buff, flips, grabs, halo spins,
  ground spins, walls, rails, slides, flow tags, plus fresh event pulses for new
  score, spins, wall/rail entry, takeoff and landing, clean/perfect landings,
  boost, flips, grabs and halo. At rest at the pier a low ambient mood keeps
  the moons breathing and slowly swirling. Reduced motion at the pier holds
  the moons at scale 1 with zero rotation and a fixed tint. Every other room
  resets the mood to neutral with `live:false`.
- **Sky shader effects (pier only).** `uSkyMood` (energy, swirl phase, hue
  phase, kick) and `uMoonA` / `uMoonB` (world position + current world radius)
  drive `moonSwirl()` in `engine.js`: rainbow spiral arms, concentric rings and
  a soft halo around each moon, colour cycling through an opal ramp, opal
  aurora ribbons across the upper sky, a small sky hue drift and star twinkle.
  The swirls are part of the sky pass, so buildings, hills and the moon meshes
  occlude them correctly. The two moons counter-rotate and hue-shift in
  opposite directions. `render.draw` receives the mood and moon list only when
  the room is the Freeride Pier (and motion is not reduced); elsewhere it gets
  the neutral mood and an empty moon list, so no swirls or star twinkle appear.
  `explorer.js` writes `dataset.skyGrow` on `#world` for checks (`1.000`
  outside the pier).
- **Tests.** `tests/rc24-controls-unit.cjs` checks the 360 far plane, the
  depth-free sky pass, sky-box skipping, `uSkyMood`/`uMoonA`/`uMoonB` and
  `uTint`, the software tint path, the pier-only mood feed, neutral mood and
  empty moon list outside the pier, static untinted moon restore for
  `live:false`, moon world coordinates (r 6.9 / 2.775), proportional growth,
  opposite swirl, hue tinting and the reduced-motion still moon.

## Magnet walls, hover glow, plasma and celestial bowl dive guides

- **Magnet wall fix.** `stepWall()` in `mobility/hoverboard-physics.js` now
  uses the travel direction (`vz < 0` reverses the screen side) so A always
  climbs a wall on her screen left and D a wall on her screen right, in both
  +Z and −Z travel; `wallTilt` and `leaveWall()` use the same travel sign.
  The curved ramp was only one-sided before: from behind the vertical facade
  she passed straight through. `simulateStep()` now blocks the front face from
  the lane, blocks the back face from behind the facade and pushes out of the
  curved ramp solid, so neither wall can be crossed from either side.
- **Hover glow and lavender plasma.** `paint()` in `mobility/integration.js`
  draws a layered pastel chromatic glow on the ground under the board (cyan,
  pink, lavender halo plus a warm core and two chromatic side lobes; it follows
  ground height and fades with hover height) so the board reads as hovering.
  `updateFX()` emits lavender-violet plasma blobs and wisp strokes from the back
  of the board (about 5/s at rest up to about 29/s at speed, capped at 110
  particles); they drift up and rearward and fade. Both draw with fill/stroke
  only on the existing overlay and are hidden under reduced motion.
- **Camera.** Pulled back and raised again: base distance 5.6 m, eye height
  3.35 m, lead 1.2 m, bowl pull-back +0.6 m, bowl lift +0.55 m. At 2 s of W
  the camera sits about 6.6 m back and 3.8 m up (6.8 / 4.1 in a deep pool).
- **Bowl dive arrows and angle help.** Each of the 44 bowl guides (18 Venice,
  22 serpentine, 4 pearl) now carries
  `rim`, `out`, `inward`, a unique `key` and `approach` ground points (2.2 m
  steps out to 20 m along the deck, stopping at water or the plaza edge).
  `pickDive()` in `mobility/integration.js` scores guides only when she is
  grounded on the deck in the bowl plaza, moving at least 3 m/s within 6 m of
  an approach line and aligned at least 0.35 with its inward direction. The
  best guide fades in: pastel aqua-violet chevrons lie on the deck pointing to
  the rim with a rim line, pulsing toward the pool, and turn warm gold when she
  is aligned (`align` > .62, small lateral offset); `dive.ready` needs align
  > .86, lateral < 2.2 m and 1–9 m before the rim. While aligned the guide
  gently trims sideways speed toward the line using physics defaults
  `bowlAssistRate` 3.2 s⁻¹ and `bowlAssistAccel` 9 m/s² (lateral only, no
  added speed; skipped in spins, slides, reverse and in the air). The ride HUD
  gets a new cue: A/D · FOLLOW THE DIVE ARROWS while active, W · DIVE LINE
  ALIGNED · A/D TRIM when ready, otherwise W · BOWL DIVE LINE · A/D ALIGN; the
  move tip mentions the glowing dive arrows. `sim.telemetry.bowlGuide` carries
  key, name, active, ready, alpha, align, back and lateral.
- **Celestial vaporwave bowl look.** The periodic guide arcs now use pastel
  aqua-to-violet climb lines and gold flight arcs; 54 tiny pastel stars per
  pool twinkle on the pool floors and walls; gold and violet pool stardust
  rises around the board while she rides into a pool. All are fill/stroke
  overlays and hidden under reduced motion.
- **Tests.** `tests/rc24-controls-unit.cjs` sections 2j, 2l and 2m check the new
  camera thresholds, both walls blocking from lane and behind, the climb key in
  +Z and −Z with matching lean, the glow and lavender plasma fills/strokes and
  their valid colour strings, reduced motion clearing them, the dive guide
  lighting when aligned, trimming sideways speed (2.20 -> 1.93 m/s in the
  test), painting aqua-violet and gold chevrons, fading when misaligned, and
  the HUD cue text.

### Nacre Riviera (south district, 20 Dec 2026)

- **Bounds and terrain.** `bounds.z0` moved from -234 to -520 (area 178,416
  sq units; 90.7 m x 346.9 m at 0.42 m per unit). The old Venice plaza stays
  at z -234..-126 (`riviera.oldZ0`). New pools: `serpentine` ("Chromatide
  serpentine", 11 points from x -38, z -262 to x -2, z -412, half-widths 9-11,
  depths 9.4-10.2, wall 14) and `pearl` ("Pearl drop pool", 2 points at
  x -84..-86, z -414..-428, depths 9.5-10, wall 13). New hills: west giant
  hill x -104..-66, z -340..-250, height 23; east giant hill x 64..106,
  z -334..-250, height 21; west dune x -104..-64, z -478..-438, height 4.6;
  east dune x 64..102, z -484..-440, height 4.4. `beach` is x -106..106,
  z -518..-432; below `shoreZ` -500 the sand drops gently to -0.42.
  `checker` is the Lido terrace x -36..36, z -474..-446.
- **Roofs, ramp, rails, routes.** Solid roofs: `motel` (Motel Nacre rooftop,
  x 52..88, z -392..-348, height 7), `pavilion` (Lido opal pavilion, x 42..80,
  z -504..-478, height 6.2) and `lifeguard` (Lido lifeguard tower, x 16..28,
  z -488..-476, height 4.8). Pads: Motel Nacre pad (y 7), Lido pavilion pad
  (y 6.2). Ramp `lido` (x 58..82, z -422..-400, height 5.6, lip 5.5, launch
  +Z toward the motel roof). Rails: `motel-drop` ("Motel Nacre drop-in", roof
  x 80 down to x -6 at z -402, dropping 7.38 -> 3.2 into the serpentine),
  `lido-tide` (x -40..10, z -474..-478) and `serpentine-rail` (east rim at
  half-width + .9, y about 0.95). `railBoxes` now use min/max z, so rails that
  run along X or -Z still latch. Routes: `riviera` ("Nacre Riviera", start
  x 8, z -246) and `lido` ("Lido Nacre beach", start x 0, z -450).
- **Guide lines at bends.** Each bowl guide now walks out along the rim normal
  until the ground returns to deck level, so the climb line ends and the flight
  starts on the real rim at bends (44 guides: 18 Venice, 22 serpentine, 4
  pearl). Serpentine and pearl guide arcs land about 4.5-8 m below the rim
  inside their own pool. `paint()` skips idle guide arcs more than 78 m from the board
  and twinkle stars more than 140 m away. The south fine ground grid uses a
  2.4 z-step below z -238 (1.5 elsewhere) to keep the larger district light.
- **Decor (`decorateRiviera`).** Pale sand overlay with wet sand below the
  shore, a sand skirt down to the sea and three pastel foam lines; checkered
  18 x 7 Lido terrace with a sunburst medallion and LIDO NACRE sign; NACRE
  RIVIERA gateway (columns x -8 and 24 at z -244.5); Motel Nacre tile body,
  lit windows, awning, neon signs and forecourt; opal pavilion plinth,
  colonnade, roof-clear floating dome and OPAL PAVILION sign; lifeguard tower;
  pastel rim lights along the serpentine and pearl pools; four crystal spires;
  a tide path of stepping tiles and a glowing seam on the deck and sand from
  the serpentine tail rim (z -425.5) to the Lido terrace edge (z -445.8);
  checker and medallion tiles sit 0.05 above the sand overlay so they do not
  z-fight; sixteen pastel palms. Motel, pavilion and lifeguard bodies are derived
  from the `riviera` roof rects. Three dynamic opal sun ring groups
  (seven pastel bands over the sea at z -556), six water glints on the sea
  surface and six spinning prism crystals answer time and the ride mood
  (grow, swirl, hue); reduced motion holds them still with fixed colour.
- **Tests.** `tests/rc24-controls-unit.cjs` sections 2h, 2i and the new 2n
  check the bounds, 5 pools, 44 guides, Riviera terrain, roofs, ramp + Q onto
  Motel Nacre, motel drop-in rail latch and Q vault into the serpentine, rim
  rail latch, lido beach run, decor counts, animation and reduced-motion hold.

All checks ran in Node only, except the sky and moon checks. An earlier check
(when the effects were shared by every exterior room) used headless Chrome
(SwiftShader WebGL, 480 render lines) in the quay and the Freeride Pier at rest,
at speed and during a Q air lift and flip: the procedural sky was visible, the
park moons showed no far clipping, `skyGrow` rose with the ride, and reduced
motion returned it to 1.000, with no page errors. Screenshots confirmed the
swirl rings and moon colour changes. The growth weights were then raised
slightly (energy .46 -> .58, kick .68 -> .78, cap 2.4). The moon effects are now
limited to the Freeride Pier: Coastal Alley and the roof pass neutral `live:false`
mood, restore the original static untinted moons, keep `skyGrow` at 1.000 and
send an empty moon list so the sky shader draws no swirl, aurora or star
twinkle there. `tests/rc24-controls-unit.cjs` checks this rule in Node, and a
browser pass checked both rooms after the change. The steering feel, the mix by ear, a
hand-played ride and GPU performance on the owner's hardware were not checked.
The later hover drive change (faster W, 5 s free glide, five air bursts and the
Moonloop) was checked by `npm test` in Node only. Its ride feel, the updated HUD
in a real browser and the new burst/Moonloop sounds were not checked by hand.
The magnet wall fix, hover glow, lavender plasma, camera pull-back and bowl
dive arrows were also checked by `npm test` in Node only, with physics probes
for both walls; the new HUD cue, the look of the glow, plasma and arrows in a
real browser, the wall ride feel and the dive arrow steering feel were not
checked by hand or by a browser screenshot. Nacre Riviera was also checked by
`npm test` in Node only, with physics probes for the ramp-to-roof jump, the
motel drop-in rail, the rim rail and both new pools; the look of the district
in a browser, the hill bombing feel and the rail lines were not checked by
hand or by a browser screenshot.

## Trick lab: Moonball carve, Seraph Sling, Ophanim Retrospin, 1–6 and fusions

- **S single tap: Moonball carve.** One tap starts a 0.72 s powerslide and quick
  body spin in place (`carve-enter`, HUD `S TAP · MOONBALL CARVE`, flow tag
  `Moonball carve`). It is not the 180° Nacre Reversal and does not create a
  `groundSpin`; yaw is not turned by half a circle. It applies no brake force,
  keeps full lateral momentum recovery and zero drag, so ground speed stays
  about 100% (and W may still accelerate). The pose eases into a placeholder
  ball tuck (`ballPose` reaches about 0.5 m torso height, legs and arms tucked).
  A tap below 6 m/s (`tapCarveMinSpeed`) does nothing: no carve state, no ball
  pose and no flow tag. With W held, a short S hold queues the carve to start
  on S release, so W+S still becomes polarity lock only after 0.18 s of holding S.
- **S double tap: magnetic brake, then reverse.** Two S presses within 0.32 s
  set `sBrake` while S stays held: the 875 N magnetic brake engages
  (`brake-engage`, HUD `S HELD · MAGNETIC BRAKE`), cancels the glide hold and
  drives the board to a stop before reverse after 0.08 s. Single S taps never
  brake or cancel the glide hold. S+A/D only brake-slides after a double tap.
- **G grab and forward tilt.** Grab names, direction rules and points are
  unchanged (Indy and rail grabs), including after a flip has already finished:
  G then still does a normal grab, and only a live flip (progress under 0.97)
  is upgraded. `grabPitch` is 0.42 rad, so holding G pitches the board forward to
  about −0.42 rad; before this change G did not pitch the board forward.
  `grabMinHold` is 0.14 s so a quick tap still registers. Both arms reach forward
  toward the board in the ride pose.
- **F + G: Seraph Sling flip grab (380 points).** In the air, press F and G
  together, press G while a flip is live, or press F while grabbing; the move
  upgrades the active flip without losing its progress. It flips on the current
  axis (backflip by default, 0.78 s) with the pivot pulled behind her by up to
  0.62 m (`flipGrabBack`) and the board tilted 0.24 rad (`flipGrabPitch`); both
  arms sweep back in the pose. It emits `flip-grab` and scores 380 on a clean
  landing. On the ground F+G hops with full carry first.
- **R: Ophanim Retrospin (260 air).** On the ground R starts a 0.62 s visual
  720° spin (`retroYaw`) with zero drag and no brake; it is a free style move
  with no points and no clean-trick buff, so it cannot farm score, and it never
  resets the route. It still needs 9 m/s and the 1 s cooldown. In the air R
  fires counterpropulsion: horizontal velocity is cut to 38%
  (`retroAirCancel` 0.62), vertical speed gains 1.8 m/s (cap 8), and a 22 m/s²
  retro-thrust pushes against horizontal velocity for 0.26 s. The retro spin
  turns the board twice in 0.62 s and enters the combo as a 260-point trick;
  it lands clean if the spin finishes. In the Serpentine bowl a 20 m/s launch
  from the center line lands near the rim at x −1.1 m without R and is pulled
  back to x −15.1 m with R, staying inside the pool. Gates: no wall/rail, no
  other trick active, no brake/reverse, 1 s cooldown; ground needs 9 m/s; air
  needs 0.06 s air time, 8 m/s, 0.9 m clearance and 0.67 s of remaining air.
  Denials emit `trick-denied` and show the reason on the HUD.
- **Numbered tricks 1–6.** Each has a clearance gate, speed gate, air-time gate
  and remaining-air gate, plus a 0.16 s input buffer so a press just before
  clearance opens still fires; a press that never meets its gate shows `TRICK
  DENIED`. 1 Seraph Wingover (yaw 360°, 1.2 m, 0.58 s, 170), 2 Mecha Corkscrew
  (yaw + roll 360°, 1.6 m, 0.68 s, 230), 3 Vapor Moon Drift (float 0.55, sway,
  must be descending, 1.8 m, 0.74 s, 190), 4 Saucer Tractor Spin (yaw 720°,
  +1.2 lift, 2.1 m, 0.74 s, 280), 5 Chrome Sunset Double (pitch 720°, 2.7 m,
  0.82 s, 340), 6 Nephilim Skyhook (pitch −360°, +3.2 lift, 2.2 m, 0.74 s,
  290). On the ground a digit press hops with full carry and holds the buffer
  long enough to reach the gate.
- **Fusions.** Press two numbers together or press the second within 0.20 s of
  the first. The fused trick sums rotations and points, takes the larger float,
  adds the lift, adds 0.35 m clearance and 0.10 s duration, requires 84% of its
  time in remaining air and scores the two tricks plus the fusion bonus. The 15
  pairs are 12 Archangel Overdrive, 13 Lunar Halo Glide, 14 Ophanim Tractor
  Lock, 15 Seraph Sunset 1080, 16 Nephilim Ascension, 23 Mallsoft Corkscrew,
  24 Roswell Gearspin, 25 Mecha Sunset Overdrive, 26 Nephilim Gearshift, 34
  Mallsoft Abduction, 35 Endless Summer Drift,
  36 Moonlit Nephilim, 45 Chrome Saucer Sunset, 46 Roswell Skyhook and 56
  Chrome Nephilim. Fused moves emit `fusion`, show `FUSION · name`, and spark
  gold/violet bursts; an out-of-window digit reports `FUSION WINDOW`.
- **Halo and buffering guardrails.** Halo now also requires no maneuver, flip
  grab, retro, grab or live flip, and reports the exact reason (`CLEARANCE 2.4
  m`, `FINISH CURRENT TRICK`, `HALO USED`, `NEED MORE AIR`). F, G and number
  presses use a 0.16 s buffer; an expired buffered press emits `trick-denied`.
- **J reset, R ride.** The route reset moved from R to J in Freeride Pier; R is
  now a ride key in `interface.js` (`rideKeys` adds `r` and `1`–`6`). The corner
  button reads `Reset route · J`; touch adds R Retro and six numbered trick
  buttons (20 ride buttons total).
- **Presentation and audio.** Integration adds pose pivot `grabBack`
  (`flipGrabBack` 0.62), `retroYaw` to base heading, wake, plasma, glow and
  overlay; new FX bursts and notices for `carve-enter`, `brake-engage`,
  `flip-grab`, `maneuver`, `fusion`, `retro-enter`, `retro-exit` and
  `trick-denied`. `models.js` adds the placeholder ball tuck, both-arm grab, swept
  back flip-grab arms, wing-out arms for Wingover/Skyhook and tuck for spin and
  retro moves. `cinematic-audio.js` adds tones for each new event and
  `explorer.js` pulses the sky mood for maneuvers, fusions, flip grabs and
  retrospins.
- **Tests.** Section 2o of `tests/rc24-controls-unit.cjs` checks S tap/double
  tap, W+S timing, G tilt and arm pose, F+G Seraph Sling, R ground and air with
  points, the bowl pull-back, all R and halo guardrails, all 6 numbered tricks,
  a buffered ground hop, all 15 fusions, sequential fusion and window expiry,
  host keys, J reset wiring, HUD/manual/README/doc strings and 20 touch buttons.
- **Checks and limits.** All of the above was checked in Node only (`npm test`,
  physics probes and static source checks). The new tricks, poses, HUD rows,
  touch buttons, FX and audio were not checked by hand, in a browser or by ear;
  the ball pose is a placeholder before Fiji's new model and rig.

## Request pass: standstill reverse, landing sync, latch combos, bowl camera, Venice rails and halo fit

- **S at a standstill and fast double-tap reverse.** On flat ground at a stop,
  press and hold S: after the 0.08 s reverse delay she engages normal reverse
  (6.5 m/s, 0.55× thrust) and `reverse-engage` carries `double:false`. Double-tap
  S at a stop (`reverse-double` event) sets `reverseDouble` and `reverseLatch`;
  she then engages fast reverse automatically at 13 m/s and 0.8× thrust
  (`reverseDoubleSpeed`, `reverseDoubleThrust`) without holding S, and W cancels
  it. Holding S after the double-tap works the same way. A double-tap while
  moving still brakes first, then reverses after a stop while S is held. A
  single S tap at speed still starts the Moonball carve;
  a single tap at rest does neither carve nor reverse. The HUD shows
  `S · REVERSE`, `S · REVERSE · DOUBLE SPEED` or the hold-to-reverse fast cue,
  and the telemetry carries `reverseDouble` and `reverseTopSpeed`. Single W
  cancels reverse as before.
- **Z/X perfect landing spin sync.** A Z (180°) or X (360°) press in the air no
  longer starts an immediate ground spin; it queues `airSpin` until touchdown
  (event `spin-buffer`, HUD `Z/X 180° · SPACE PERFECT LANDING` and `SPACE + Z/X ·
  SPIN ON LANDING` at LAND NOW), so an early press at the jump apex is not lost. When Space at LAND
  NOW gives a PERFECT landing, `endAir` starts the queued spin on touchdown with
  `landingSync:true`; the `spin-enter` and `spin-exit` events and HUD notice carry
  the landing-sync flag. A non-perfect landing drops the request with no spin.
  The spin still needs the normal 10.5 m/s spin speed; if speed is too low the
  game reports `spin-denied` with `landing:true` and the HUD shows `SPIN SYNC ·
  reason`. Direction memory (A/D) and the active spin side are unchanged.
- **Latch-only rail and magnet combos.** These only run inside `stepRail` or
  `stepWall` while E is held; on flat ground E + Z/X stays the normal ground
  spin. Names, points and times: **Seraph Rail Whip** (rail 180°, 220, 0.20 s,
  reverses travel along the rail), **Mecha Rail Rotor** (rail 360°, 320, 0.34 s,
  keeps rail direction), **Ophanim Magnet Whip** (magnet wall 180°, 240, 0.24 s,
  reverses along the wall), **Roswell Magnet Rotor** (magnet wall 360°, 340,
  0.38 s). They enter the combo as `latchspin`, score on a clean landing, emit
  `latch-spin` and `latch-spin-exit` (clean or cancelled), and use a 0.55 s
  cooldown (`latchSpinCooldown`) and 7 m/s minimum speed (`latchSpinMinSpeed`).
  The 180° reversal flips `rail.v` or `wall.vz`/`wall.vu` at completion. The HUD
  shows the combo name and progress; the pose adds a tuck (`latchSpin`) and the
  visual yaw uses `latchSpinYaw`; integration adds FX/notices and the audio
  engine adds tones for `latch-spin`, `latch-spin-exit`, `spin-buffer` and
  `reverse-double`. Exits, releases, tricks or falling cancel the combo without
  points.
- **Bowl camera (superseded 21 Dec 2026 by the deeper-bowl camera in the Moonwheel section below).** The Venice-pool camera terms in `mobility/integration.js`
  are raised from `0.6 / 0.55 / 0.3` to `deep*1.15` back, `deep*1.0` up and
  `deep*.68` aim. At full pool depth the camera sits about 7.20 m back and
  4.46 m up (flat deck about 6.57 / 3.76 m) and aims higher. This only changes
  the ride camera in bowls.
- **Venice bowl rails (reworked 21 Dec 2026).** The five flat-deck rails were
  replaced by flowing rails with hills, banked curves and pool drop-in tails:
  `venice-main-rim` (main pool sunset roller), `venice-clover-rim` (cloverleaf
  wave rail), `venice-square-rim` (skyline hill rail), `venice-south-rim`
  (south shore double-hump rail) and `venice-square-south` (south drop-in
  rail). Each stays at least 3 units inside the park edge, rises 2.1-2.6 units
  with rolling hills, sweeps through a chord-curved line and ends over the
  main, clover or square pool; a released grind falls into a pool, not off the
  park. They are created before `railBoxes` so they grind, latch and render
  like the other rails. `buildCourse` sets posts on the deck under a rail from
  the local terrain height and skips posts over pool water, so elevated and
  pool-tail spans read cleanly. Section 2p rides every rail from deck latch to
  a clean landing in a pool and checks the hills, curves, edge margin and
  tail direction; the rail and magnet latch combos still use `venice-main-rim`.
- **Halo fits available clearance and air.** The old gate required
  `remaining >= overheadTime + .09` (1.39 s), so a normal Q jump that reached
  about 3.4 m clearance and had about 0.95 s left was denied `NEED MORE AIR`.
  `trickReady` now requires 2.4 m clearance, 0.2 s air time and 0.18 s
  remaining air, and the halo duration is `min(overheadTime, max(0.14,
  remaining - 0.04))`. Progress uses the stored duration. On a normal Q jump at
  2.4 m clearance the halo now lasts about 0.91 s and lands clean for 500 points
  (400 halo + 100 perfect landing); low clearance still reports `CLEARANCE 2.4 m`.
- **Tests and limits.** Section 2p of `tests/rc24-controls-unit.cjs` covers S at
  rest (normal hold, fast double-tap held, quick double-tap without S held and W
  cancel), the real Q-jump halo, Z/X pressed early in the air (more than 0.55 s
  before touchdown) with perfect versus non-perfect landing sync, all four
  rail/magnet latch combos, the flat-ground guardrail, five reworked flowing Venice bowl rails with hill, curve and drop-in checks and
  the stronger bowl camera; the 2j/2e camera assertions were raised to match. All of this was checked in Node only.
  The camera framing, rail look and placement, HUD rows, pose, FX and new audio
  tones were not checked in a browser, by eye or by ear, and no hand-played ride
  was done.

## Moonloop discoverability and chrome gothic trick titles

- **Moonloop was hard to find.** It was already a backflip (`axis:'pitch'`,
  `angle:-TAU`, 320 points) triggered by F while `airBurst > 0`, but the HUD
  showed `SHIFT + F · HALO READY` ahead of the Moonloop cue, and an air burst
  only accepted F for 0.18 s. The player also has to release W before the jump,
  tap W again in the air and then press F.
- **Window and cues.** `hoverboard-physics.js` adds `moonloopWindow` 0.65 s
  (default and `labTuning`), state `moonloopUntil`, and telemetry
  `moonloopReady` / `moonloopWindow`; `moonloopUntil` clears on landing, wall
  entry, rail entry and latch/spin resets. F during the burst or window starts
  the Moonloop. The telemetry predicate mirrors the F gate: it excludes an
  active grab, overhead, retro, an unfinished maneuver or flip grab, and an
  active flip (until progress reaches .97); starting the Moonloop clears ready
  at once even while the burst is still burning. In `interface.js`, the air cue
  reads only `tele.moonloopReady`, showing `F · MOONLOOP READY` while the window
  is open. Otherwise it shows `TAP W THEN F · MOONLOOP`, or `RELEASE W, TAP W,
  THEN F · MOONLOOP` while W is still held, with `SHIFT+F HALO READY` when both
  are available. The move tip, manual and touch aria labels explain the
  release-W, tap-W, then-F sequence.
- **Trick title animation (redesigned 21 Dec 2026).** `mobility/integration.js`
  draws a screen-space title on the `#ride-trail` overlay for `moonloop`,
  `overhead` and `luxury-enter` events. It shows only the lowercase blackletter
  name with no caption: the old keyboard key line (`TAP W IN AIR · THEN F`,
  `SHIFT + F`) and the clean-chain hands-behind-back line are gone, and there
  is no dark outline or navy backdrop. The name sits in the upper fifth of the
  view (up to 176 px, 0.166 of height or 0.112 of width) with wide tracking
  (0.44 em) and slight horizontal narrowing (0.88x). One copy is fitted to 94%
  of the safe width beside the top-left HUD. A looping marquee strip repeats the
  word with a clear gap and a twinkling separator star, scrolling 0.85 of a tile
  over the 3.2 s life so copies enter from the right edge, cross the whole screen
  and exit left. Off-screen copies and glyphs are culled. A slight arch,
  per-letter bob, sway and scale pulse make the letters feel like separate 3D
  objects; at the centred hold moment the copy clears the HUD.
  Each glyph is drawn from its own lazily cached offscreen canvas sprite
  (`titleSheenSet` / `titleGlyph`, with a vector fallback when no document
  exists): the bold blackletter is eroded to a thin stem with a round
  `destination-out` stroke (`TITLE_THIN = 0.060 em`), then dilated in a 12-step
  circle (`TITLE_PUFF = 0.020 em`) so every edge puffs into a rounded tube while
  sharp points stay only where the gothic font forms a point. The face uses
  hard-stop chrome bands mapped top-to-bottom across the letter height, a
  rounded inner bevel, a radial gloss and dark lower bounce, and one of three
  per-letter variants of mirror bands, diagonal gloss and a crisp diagonal
  mirror streak; the rounded metal side wall uses a steel gradient. The faces
  draw over three shallow side layers (ten round side layers plus the squashed
  face for a turning letter), with only a soft blue glow shadow.
  One or two letters per copy (two when the name has seven or more letters) are
  chosen from the glyph centres and turn slowly right about the vertical axis
  (ease-out to `TITLE_SPIN_TURN = 1.3 rad` over 2.4 s, the second letter
  delayed 0.12 s, so both finish near the end of the hold), so the viewer sees
  the rounded side wall and the face narrowing. Every letter carries a moving bright glint driven by its own
  phase (`age * 1.55`) that passes from letter to letter, plus a white-light
  reflection sweep crossing the marquee and four baked sheen frames composited
  in `lighter` mode; a soft blue glow, slightly desaturated ice palettes (moon,
  halo, luxury), an exposure wash and lo-fi grain at 24 fps stay.
  Y2K sparkles (2D) are doubled: each glyph gets four corner stars, secondary
  corner stars on most corners, dust dots and one extra big star (about 20 per
  glyph). Every sparkle blinks in and out quickly on its own short cycle and
  duty window, and each long sparkle ray is a very skinny line locked to one
  fixed diagonal direction (`TITLE_RAY_ANGLE = -Math.PI/4`) with a soft
  companion stroke; gap stars shoot rays 4.7 times their radius and the corner
  rays reach farther (1.5–6.4 times radius, animated). Sparkle corners follow
  each glyph's ascender or descender height.
  The title eases in over 0.34 s, holds and eases out over 0.68 s for a 3.2 s
  total; it stays in the upper band clear of the rider. The looping marquee may
  cross behind the top-left HUD while scrolling, but the centred hold copy is
  fitted beside it. Reduced motion skips the title and clears it.
- **Font.** The title packages UnifrakturCook Bold (42,688 bytes) at
  `assets/fonts/UnifrakturCook-Bold.ttf` under the SIL Open Font License
  (`assets/fonts/UnifrakturCook-OFL.txt`). `mobility/mobility.css` declares it
  as `Angel Gothic` and `index.html` preloads it; the integration also asks
  `document.fonts.load` to warm it (with a rejected-promise catch), with
  serif/blackletter fallbacks.
- **Tests and limits.** Section 2q of `tests/rc24-controls-unit.cjs` covers the
  0.65 s window (late F is still a Moonloop, after the window it is a Kickflip),
  the backflip axis/angle, ready clearing when the Moonloop starts during burst
  burn, grab exclusion and flip-grab routing, host key sequences for both
  tricks, and a fake canvas document that drives the real sprite path (baked
  gradients, eroded/dilated masks, side walls, sheen frames and `drawImage`
  face sprites): no caption or key text, thin round per-letter chrome sprites,
  the slow rightward turn of one or two letters (projected width narrows and
  keeps turning between frames), per-letter glint and sheen draws, doubled
  quick 2D sparkles and longer fixed-direction rays, grain speckles, low-sat
  sparkle colours, smooth fade-in/hold/fade-out alpha and removal,
  reduced-motion clearing, valid colours, real-advance mock layout at 1000×640
  and 640×360 (wide gaps, eight glyph clusters, centred HUD clearance,
  continuous leftward marquee and upper-band framing), source checks for wide
  tracking, thin/round masks, no outline, no key caption, fixed ray angle,
  sheen transfer and palettes, font asset/license, CSS `@font-face`, preload and
  README/doc strings including no caption. Section 2q also checks the 0.12 s
  stagger between the two turning letters and a portrait 360×640 layout where
  all eight glyphs stay on screen. `tests/mobility-ui-unit.cjs` checks the
  Moonloop cue priority over Halo, the W-held release hint, the burning-burst
  ready rule and the Luxury Combo mode/cue/flow HUD. All checks ran in Node only
  (`npm test`). The redesigned titles were also viewed as still frames in a
  local Chromium preview harness at 1280×720: moonloop and halo spin on a sky
  background, and luxury combo on a dark background. The moonloop and halo spin
  lettering was re-checked after the final thinness, variant and side-wall
  tweaks; the luxury combo still frame was captured before those last tweaks.
  They were not viewed in the full game, motion was not watched continuously,
  and no hand-played ride or audio check was done.

## Luxury Combo and thin round chrome marquee title (21 Dec 2026)

- **Intentional arms-behind-back mode.** The loose G-grab arms-behind quirk is
  now **Luxury Combo**. In `hoverboard-physics.js` `updateFlow` counts clean
  completed style moves while the flow ledger is active: clean carve exits
  (`carve-exit` retention ≥ .72), clean slide exits (`slide-exit` retention
  ≥ .72 and duration ≥ .25 s), clean 180°/360° spin exits, clean
  retrospin/latch/rim finishes and clean trick landings. Starting a carve or
  slide does not count until it exits cleanly, and a rough landing cannot be
  farmed for a stage. Each move counts at most once per 0.12 s, so a carve that
  emits both `carve-exit` and `slide-exit` close together adds one stage, and
  duplicate 180°/360° spins still build the chain. Four moves activate
  `luxuryCombo`, increment `luxuryCount`, and emit `luxury-enter`
  (`name:'Luxury Combo'`, `chain`). State fields are `luxuryCombo`,
  `luxuryChain`, `luxuryBest`, `luxuryCount`, `luxuryAt`, `luxuryLastAt` and
  `luxuryResetAt`; telemetry adds `luxuryCombo`, `luxuryChain`, `luxuryNeed`,
  `luxuryProgress`, `luxuryCount` and `luxuryBest`. Hard or rough landings clear
  the chain, emit `luxury-exit` with the landing reason and block re-counting
  for 0.35 s; the flow ledger stopping or timing out also ends the mode with
  reason `flow ended`. Active G grabs and trick poses still override the pose.
- **Pose.** `models.js` adds `luxBackMix`, smoothed toward `luxuryCombo` with a
  5.5/s time constant. When no override (halo, cartwheel, flip grab, Moonball,
  wings, tuck, G grab) is active, both arms blend to `[-1.55, 0, ±0.30]`, the
  relaxed arms-behind-back pose, and blend back to the normal arm pose when the
  mode ends. `override` starts as `halo` so halo arms always beat Luxury Combo,
  and all other active trick poses set it too. `resetRidePose` clears the blend,
  and the flip-grab `backMix` now has a 0.06 threshold so tiny decay tails no
  longer block later arm poses.
- **Chromatic FX boost.** While Luxury Combo is active, `mobility/integration.js`
  emits wake segments faster (0.022 s instead of 0.035 s), keeps them 1.45x
  longer with a 120-segment cap, widens the ribbons, adds two more hue layers
  plus a brighter inner line per side, raises friction spark spawn by 1.65x and
  plasma emission by 1.55x, lifts the spark/plasma caps (260 / 165), adds a
  continuous orbiting chromatic spark swirl, scales all bursts by 1.35x, fires
  a 56-spark entry burst and a smaller exit burst, and paints an extra low-sat
  hover-glow ring. `luxury-enter` also shows the `luxury combo` thin rounded
  chrome marquee title with no caption (the HUD notice keeps `LUXURY COMBO ·
  ARMS BEHIND BACK`). The HUD mode reads
  `LUXURY COMBO`, the new last cue shows `LUXURY COMBO · ARMS BEHIND BACK · N
  CLEAN CHAIN` or progress `N/4 CLEAN MOVES`, and the flow line prefixes the
  clean chain. RC24 `mobility/cinematic-audio.js` adds `luxury-enter` and
  `luxury-exit` tones. Root `cinematic-audio.js` is unchanged.
- **Tests.** Section 2r of `tests/rc24-controls-unit.cjs` drives completed
  carves and clean 180°/360° spins through physics and host keys, checks that
  an unfinished second carve does not unlock the mode, the chain counts,
  `luxury-enter`/`luxury-exit`, telemetry, rough-landing reset, flow timeout,
  notice, FX source, HUD/audio wiring; section 2o checks the blended
  arms-behind-back pose, grab override, halo override, return and release;
  section 2q covers the new looping title; `tests/mobility-ui-unit.cjs` checks
  the Luxury Combo HUD states. All checks ran in Node only (`npm test`); the arm pose blend, extra
  trails, sparks, title look, motion and audio tones were not viewed or heard
  in a browser, and no hand-played chain was done.

## Moonwheel (was Rim Cartwheel), bowl camera, Moonloop flip, landing sync and Nacre Heights (21 Dec 2026)

- **Bowl-rim geometry.** `mobility/rooftop-course.js` traces the real top edge
  of every bowl (main, clover, square, serpentine, pearl) by walking each bowl
  outward along its normal until the wall height reaches the deck, adding cap
  arcs as well. The 302 segments are exported as `rims` (`bowl`, `bowlName`,
  `edge`, endpoints, inward normal, bounds and tangent) and returned by
  `terrain().rims` only near bowls; the rim lookup margins are widened
  (segment AABB ±9, bowl boxes ±10) so early and airborne presses can find the
  rim. `hoverboard-physics.js` forwards `rims` in `terrainAt`;
  `rimCartwheelCheck` now accepts a rim within 6.5 m, speed at least 4 m/s,
  board height from 4 m below to 7.5 m above hover, with no active
  wall/rail/trick/combo and no cooldown.
- **Moonwheel (E + R).** The move is named **Moonwheel** (`MOONWHEEL_NAME` in
  physics, notices, HUD and touch labels); the internal event types
  `rim-cartwheel-enter` / `rim-cartwheel-exit` and the `rimCartwheel*` state
  fields keep their names for compatibility, and the new `rim-cartwheel-arm`
  event marks an early press. In `simulateStep`, the chord is accepted in
  either order: `(rEdge && i.e) || (eEdge && i.r)`. E then R, R then E one frame
  later (the fresh ground Retrospin is interrupted and cancelled), and both keys
  in the same fixed step all start `rimCartwheel` before rail and wall capture;
  away from a rim, or with R alone, normal Ophanim Retrospin runs unchanged. The
  board is snapped level to the anchor point on the rim (`hoverHeight`),
  horizontal and vertical speeds are zeroed and outward flight is cancelled.
  If E + R is pressed while the rim is out of the catch window (below or above
  the rim, or anywhere over the pool even beyond catch reach; `terrainAt` now
  forwards `terrain().bowl` and the far-rim reason is shown as `CLIMB TO RIM`),
  the press is stored for `rimCartwheelArmTime` 0.55 s and fires automatically
  when the rim enters the window. While armed it keeps the request instead of
  starting a normal Retrospin; it is cleared on wall/rail contact, an active
  trick, cooldown, leaving the bowl or expiry. The HUD shows
  `E + R · MOONWHEEL · ARMED · CLIMB TO RIM` for a far press. Duration is
  `clamp(.95 * (8 / speed)^.85, .24, 1.05)` s (1.05 s at
  6 m/s, 0.67 s at 12 m/s, 0.37 s at 24 m/s, 0.27 s at 36 m/s), so the rate
  scales with entry speed (`spinRate` = 2π / duration); a clean finish scores
  `260 + clamp((speed - 8) * 6, 0, 140)` directly, records `Moonwheel` in flow
  and emits `rim-cartwheel-exit`. Cooldown is 0.45 s; slow attempts report
  `NEED SPEED 4`, cooldown attempts `COOLDOWN`. Telemetry exposes
  `rimCartwheel`, ready, near, reason, progress, rate, entry speed, `armed` and
  an active telemetry object. Slow/blocked attempts near a rim do not fall
  through to normal Retrospin.
- **Moonwheel Dive.** The exit no longer stays at the rim or slides along the
  tangent. It turns the spin momentum back into the bowl: direction is the
  anchor inward normal (`nx, nz`) with 35% of the entry tangent carried, speed
  is `max(entry × rimCartwheelDiveBoost, rimCartwheelDiveMinSpeed)` (1.15× with
  a 24 m/s minimum, so a 24 m/s entry leaves at 27.6 m/s, a 36 m/s entry at
  41.4 m/s and any 4–20 m/s entry launches at 24 m/s), vertical speed is
  `-speed × rimCartwheelDiveDrop` (−0.24), yaw faces the dive direction, and
  she is airborne with `airLock` and a `moonwheelDive` timer (0.5 s, lock
  0.28 s). While airborne, smoothed `moonwheelDivePose` adds extra nose-down
  pitch (`rimCartwheelDivePitch` 1.05 rad) and diagonal roll
  (`rimCartwheelDiveRoll` 0.38 rad), so the board turns diagonally (pitch
  0.72–0.97 rad and roll up to 0.38 rad). The dive queues a `rimdive` combo
  entry named **Moonwheel Dive**; its landing is exempt from the hard-landing
  impact rule through the `s.moonwheelDiveLand` state flag (not via combo
  lookup) and scores 60 points as a clean landing. Node probes: inward dot
  0.98; 6/8/12/16 m/s entries on the clover rim leave at 24 m/s and land clean
  0.73 s later at 9.2 m deep (pitch 0.97, roll 0.38); 24 m/s lands at 8.4 m
  deep in 0.67 s and 36 m/s at 7.0 m deep in 0.47 s; a 12 m/s entry on the
  main-pool deep left rim lands clean at 13.6 m deep in 0.94 s, a main-pool
  end rim at 11.7 m deep in 0.85 s, and a square-pool rim at 11.0 m deep in
  0.82 s. A sweep of all 302 rim segments at 6/12/24/36 m/s (1,208 dives)
  lands every dive clean in the same bowl with no hard landing and at least
  0.72 rad pitch; 7 main-pool end dives land 1.8–2.3 m deep and all other
  dives land 7 m or deeper.
- **Moonwheel body motion.** `mobility/integration.js` `pose` keeps the board
  level at the rim and orbits the rider root around an orbit centre 1.055 m above
  the board on a .98 m radius (the rest root is .075 m above the board), rolling
  about the board-forward axis through a full 2π with eased progress. The wider
  orbit keeps the real Fiji head, hair and body clear of the magnetized board at
  inversion; the transform is checked in section 2r. `models.js` adds wide arms,
  torso/head tilt and scissoring legs. Gold/cyan orbiting sparks follow the feet
  and head arc (radii .98 m / .66 m around the 1.055 m centre) in `updateFX`; the
  HUD shows `E + R · MOONWHEEL READY`, near-rim reasons (`NEED SPEED 4`,
  `COOLDOWN`, etc.), `E + R · MOONWHEEL · ARMED · <reason>` while an early
  press is stored and active `E + R · MOONWHEEL · n% · deg/s` progress. Move
  tip, manual, touch aria labels and the RC24 audio copy add
  `rim-cartwheel-enter` / `rim-cartwheel-exit` tones.
- **Camera in the bowls.** `mobility/integration.js` `camera` keeps the base
  pullback and lift, but scales bowl depth as `deep = clamp(depth / 17.25, 0,
  1)` and adds `deep*2.8` to the pullback (was 1.15). The eye height is
  `max(y + lift, floorY)` where `floorY = deck + 1.6 + deep*3.4` and `deck` is
  the local terrain height at the camera's XZ clamped at 0 (0 on the quay), so
  the eye stays above ground level even while Fiji is below ground in the bowl;
  the aim stays `y + 1.08 + deep*.68`. At full pool depth (`deep = 1`) the
  pullback is 8.4–9.5 m depending on speed and the eye floor is 5.0 m above
  the deck. Node probes: flat route eye 6.57 m back / 3.76 m up at 0.51 rad
  downward; 5 s bowl carve reaches 13.9 m deep with the eye 4.38 m above the
  deck and 0.87 rad downward, and the smallest eye clearance above the deck
  while Fiji is underground is 2.39 m. This is a height floor and angle change
  only; it adds no camera collision with terrain walls or objects.
- **Moonloop body flip and ball tuck.** `integration.pose` now reads a
  `moonloop` flip and orbits the rider root in pitch around `[.055, .715]` with
  radius `mL = .64` by eased progress `ma = TAU*mp²(3-2mp)`, so at mid flip the
  rider root is at `r[0] = π` (upside down) and `y = 1.355`. `models.js` adds
  `smooth01`, detects `sim.flip.kind === 'moonloop'` and computes `moonTuck`
  (ramped over the first/last 16% of the flip) which feeds `ballWant`;
  `ball = max(ballMix, moonTuck)` reuses the Moonball carve tuck pose for the
  whole ride, then eases out; the arm override uses a .06 gate (`ballArm`) so
  her arms leave the ball pose instead of sticking after the tuck. Node model
  probes at mid flip: root `r[0] 3.14`
  at `y 1.355`, torso y 0.50, torso tuck pitch −0.72, legs 1.67, arms 0.88;
  the real Fiji model's lowest point stays 0.10 m above the board at inversion
  (overall 0.022 m), and the pose returns upright after the flip.
- **Landing spin sync after R or any trick.** `startRetro` no longer clears
  `s.airSpin`; Z/X in the air now queue during any trick (retro, overhead
  halo, flips, numbered tricks, grabs) unless on a wall or rail. At a perfect
  landing the queued spin calls `spinReady(s, p, 0, 0)`, so no minimum speed
  is required and a speed-cutting trick or halo hop cannot block the
  landing-synced 180°/360°. Node probes and section 2p tests: Z-then-R,
  R-then-Z, R-then-X, numbered-trick-then-Z and halo-then-X all start the
  queued spin at touchdown with `landingSync: true`, finish clean and score
  the landing bonus.
- **Both magnetic walls preserved; Moon Basin becomes apartments.** The wall
  physics (`vesper-arc` and `moon-basin` geometry, both lane/behind blocking
  faces, A/D wall climbing in +Z and −Z, wall routes and latch combos) is
  unchanged. `moon-basin` gains a `building` record for the **Moon Basin Apartments**
  tower (`x −134..−110`, `z 174..292`, top 38), 10 units behind the facade and
  2 units outside the playable west edge (`x = −108`), so the existing
  behind-facade and lane tests stay valid. Its deepest balconies/overhangs reach
  x = −108.465, still outside the playable edge. `decorateHeights` in
  `mobility/integration.js` builds the tall rectangular pastel tower (tile
  bands, pilasters, lit windows, awnings, balconies, lobby band, neon seams,
  rooftop water tower, a giant `MOON BASIN APARTMENTS` lane-facing billboard
  `moon-basin-apartments`) and a pastel
  podium skin (about 6 cm proud at world scale) over the original curved facade.
- **NACRE HEIGHTS city entrance.** `nacreHeights` metadata in
  `mobility/rooftop-course.js` defines the checkered avenue (x −80..−48,
  z 262..430, 4 × 21 tiles, glowing seams, studs), gateway at z 309 (15 high,
  beyond the playable north edge so its columns cannot be clipped; a giant
  glowing `NACRE HEIGHTS` gate marquee `nacre-heights-gate` facing south,
  stepped columns, beams, lanterns, beacons) and
  city slab (x ±112, z 304..432, overlapping the park edge at z 306 to close the
  seam) with six pastel skyline towers beyond the north playable edge: Opal
  Arms (46), Angelwing (38), Nacre Tower (60), Moon Row (50), Tide Court (54),
  Pearl Spire (64) (the fourth tower was renamed Angelwing in this pass), each
  with windows, neon seams,
  crowns, beacons and a giant lit south-face billboard from
  `mobility/sign-art.js`. `decorateHeights` also adds
  12 animated avenue lamps, planters with flowers and 44 pastel palms
  (`nacreHeights.palms`: 25 from the Heights pass around the apartment
  forecourt, avenue edges and city blocks, plus 19 edge palms added with the
  Dream District pass). Palms are validated on flat open deck, off the
  avenue road and clear of bowls, roofs, walls and rails. All heights decor is
  visual only, returns `{dyn, animate, palms, apartment, towers}` from
  `buildCourse`, animates lanterns/beacons unless reduced motion, and adds no
  collision or new route blockers.
- **Tests and limits.** Sections 2h/2j of `tests/rc24-controls-unit.cjs`
  check the pullback, rise, aim, the eye floor above the deck while Fiji is
  underground, the steeper angle at depth and the camera source. Section 2k
  checks the Moonloop window, flip kind/axis/angle, body inversion, ball tuck,
  transform clearance and return to upright. Section 2r covers rim geometry on
  all five bowls, E + R catch at a real clover rim, board pin (zero drift,
  constant deck height), 360° body orbit, outward-first feet arc, 24 m/s vs
  6 m/s duration/rate,   speed-bonus score, the inward nose-down dive faster
  than entry, diagonal pitch/roll, clean Moonwheel Dive landing inside the
  bowl and 60-point score at 6/12/18/36 m/s plus a slow 12 m/s main-pool rim
  and a wide rim sweep at 6/12/24/36 m/s,
  wider 4.5 m out / 4.5 m up airborne catch, a 0.55 s arm buffer that fires
  on natural travel and expires on the pool floor, caught airborne outward launch, slow denial,
  either chord order, normal R and flat E + R preservation, cooldown, wide-arm
  and orbit pose at .98 m / 1.055 m, real Fiji model-transform clearance at
  cartwheel and Moonloop inversion, valid spark colours, host events/audio
  wiring, wall2 building metadata and unchanged wall physics, housing and
  overhangs outside the playable edge, avenue/gate (z 309 beyond bounds)/six
  towers, city slab overlap, 25 palm terrain/road/wall/gate/rail checks,
  buildCourse heights/decor animation/reduced-motion, source wiring and
  data-driven tower/gate/slab doc checks. Section 2p adds landing-sync after
  an air R spin, halo and numbered tricks. The reworked rail block in 2p checks
  hills, banked curves, edge margins, pool tails, clean landings and latch
  combos on `venice-main-rim`. `tests/mobility-ui-unit.cjs`
  checks the Moonwheel HUD ready, armed, near-rim reason and active
  progress/rate cues. All checks ran in Node only (`npm test`); the camera
  framing in deep bowls, Moonwheel body roll, dive tilt and landing, dive
  feel, rim pin feel, Moonloop inversion and ball tuck look, sparks,
  landing-sync feel, wall routes, apartment/city look, palm and planter
  placement, HUD framing and new audio tones were not viewed or heard in a
  browser, and no hand-played ride, Moonwheel, dive, landing sync or audio
  check was done.

## Dream District: signalwave, slushwave and dreampunk edge pass (21 Dec 2026)

- **Four tall magnetic climb walls and sky-deck roofs.** `mobility/rooftop-course.js`
  adds `skyClimbs` and four wall records to `walls` (six walls in the park):
  - **Signal Spire (20.6)** - east edge, wall `signal-spire` (x0 94, z -124..-44,
    radius 6, verticalHeight 16, side 1, wall top 22), building x 100..108,
    solid roof `signal-spire` at 20.6, pad `Signal Spire sky pad`.
  - **Pirate TV (18.6)** - east edge, wall `pirate-tv` (x0 94, z -40..32,
    radius 6, verticalHeight 14, side 1, wall top 20), building x 100..108,
    solid roof `pirate-tv` at 18.6, pad `Pirate TV roof pad`.
  - **Slush House (18.6)** - west edge, wall `slush-house` (x0 -90, z 16..88,
    radius 6, verticalHeight 14, side -1, wall top 20), building x -108..-96,
    solid roof `slush-house` at 18.6, pad `Slush House sky pad`.
  - **Dreampunk Relay (18.6)** - north-east edge, wall `dream-relay` (x0 78,
    z 224..300, radius 8, verticalHeight 12, side 1, wall top 20), building
    x 86..108, solid roof `dream-relay` at 18.6, pad `Dream Relay roof pad`.
  Each roof sits 1.4 units below its wall top, spans the wall z range, starts at
  the wall base on the lane side (so no open deck is blocked) and covers the
  wall-top hover point. Holding E and steering toward the wall climbs the full
  facade to the top; when the field depletes or the wall ends, the release is
  airborne over the solid roof and lands on the sky deck. Existing walls
  `vesper-arc` and `moon-basin` keep their exact geometry and shared wall physics.
  Each tall wall carries its own tuning: `wallFieldG: 12`, `wallClimbAccel: 30`,
  `wallHoldTime: 1.9`, `wallAutoClimb: 1`, `wallMinSpeed: 9`, `maxClimbSpeed: 22`,
  `facadeSpeed: 16`, `facadeThrust: .36`, `facadeBrake: 1.8` and `topDrag: 2.4`.
  `hoverboard-physics.js` reads these optional fields in `airWallCandidate`,
  `wallReady`, `leaveWall` and `stepWall`. The stronger field prevents overload
  on a fast run-up, the capped climb speed and facade cruise keep her from
  sailing past the roof, W + E with steering toward the wall latches and climbs
  from 13.5 to 40 m/s, and a soft release near the top caps the climb-out speed
  so she settles onto the sky deck inside the park; Q still vaults. At the top
  the low-momentum exit is ignored until the field drains or she releases.
  `skyClimbs` keeps the
  sign text for each tower as metadata. Each tower now shows a giant painted
  billboard on the roof edge facing its lane (`signalwave-spire-billboard`,
  `pirate-tv-billboard`, `slush-house-billboard`, `dream-relay-billboard`),
  and the small facade signs `PIRATE\nFM 88.8`, `NO SIGNAL\nAFTER 3AM` and
  `DREAMPUNK` remain on the towers and kiosk.
- **Decor (`decorateDreams`).** Each tower gets a pastel tiled body, lobby band,
  lit windows, awnings, a cornice, a glowing tile skin and neon seams flush on
  the vertical magnetic facade, a cantilevered terrace edge with brackets and
  neon underside, and a giant lit billboard on roof posts facing the lane.
  Rooftop art: Signal
  Spire has a broadcast mast with three pulsing pastel signal halos and a
  beacon; Pirate TV has a giant CRT television with five flickering colour
  bars, V antennae and knobs; Slush House has floating slush clouds, a halo and
  melt domes; Dreampunk Relay has a sweeping satellite dish, three drifting
  dream cubes and a wide halo. Three ground installations sit on the park
  edges: the SIGNALWAVE 88.8 FM CRT monolith on the north-west edge (x -93,
  z 296, stacked screens, dipole mast, signal halos, sign facing the park), the
  SLUSHWAVE MELT GARDEN on the west edge (three melt domes and puddles, two
  floating cloud clusters, a 12-bead halo portal, a raised pool-water
  Slushwave side sign, two vertical SLUSH/WAVE blades and a giant SLUSHWAVE
  MELT GARDEN billboard over the hill), and the DREAM LINE NIGHT CALL
  listening kiosk on the east edge (x 102, z 143, lit panels, dish, spire,
  dream cubes, a NIGHTCALL marquee, a giant NIGHTCALL billboard, two vertical
  Night call blades and a DREAMPUNK plate). All geometry multiplies `SCALE` inside the 1.5x park
  wrapper, matching the Riviera and Heights decor.
- **Bowl graffiti murals.** `decorateDreams` samples `bowlHeight` and its
  gradient to project painted strips 0.08 units above the inner wall surface:
  main pool `main-sunset-tide` (retro sunburst, ring and rays over three wavy
  pastel tide bands plus sparkle rings), clover pool
  `clover-signal-chevrons` (three zigzag chevrons) and square pool
  `square-signal-bars` (five equalizer signal bars). Murals are static visual
  geometry only and store their triangle counts in `dreams.dyn.murals`.
- **Low-poly dolphin pod.** Twenty-five dolphins are single faceted triangle
  meshes (214 flat-shaded triangles per body with per-face vertex colours:
  slate blue-grey back, pale teal-white belly, swept dorsal fin, pectoral fins,
  swept V tail flukes, pointed beak with mouth line, eyes with glints and a
  blowhole). Leap sites scatter over the whole park (north 6, Midtown 6, Venice
  bowl zone 5, Riviera/Lido 8), each with its own heading, travel distance,
  launch and landing surface heights (`startY` / `landY` from `C.terrain`,
  including negative pool floors) and a sine arc whose apex sits at the site
  height above deck level y = 0. Each dolphin follows an irregular
  deterministic 25-44 s cycle with 3-7 leap start times and 1.7-2.15 s arcs,
  nose-up on the rise, level at the apex and nose-down on the fall; the body
  path blends linearly between launch and landing surfaces while the arc lifts
  it clear of terrain (mid-arc apexes 7.5-12.5 units above the deck). Between
  leaps the dolphin is hidden (scale 0) below its launch point. About one leap
  in sixteen (PINK_RATE 0.06) uses a pink body and matching pink splash tint;
  blue dolphins keep the neutral tint. Two splash groups per dolphin (takeoff
  and landing) sit on the launch and landing surfaces (pool floors for pool
  launches) and swell and fade to zero with the leap. Reduced motion holds one
  fixed mid-arc pose with fixed foam and neutral blue tint.
- **Extra palms.** Nineteen edge palms join `nacreHeights.palms` (25 -> 44):
  west and east edges, north edge, Venice plaza corners and Lido terrace edges.
  They pass the same terrain, avenue, wall, gate and rail clearance checks.
  Six more pastel palms join `decorateRiviera` around the Lido beach (ten ->
  sixteen).
- **Reduced motion and tests.** All dynamic pieces (halos, beacons, bars,
  clouds, dishes, cubes, dolphins, splashes) freeze to fixed transforms and
  neutral tints under reduced motion. Section 2s of
  `tests/rc24-controls-unit.cjs` checks the four walls, roofs, pads, full climb
  to the wall top and roof landing, W + E climbs to each roof from 13.5-40 m/s
  at 3.5 and 6 units away, soft top release, old walls without tower tuning,
  decor counts, mural probes on the real pool wall surface, dolphin site
  scatter, endpoint and mid-arc terrain clearance, low-poly mesh, leap/hidden
  cycle, smooth splash fade to zero on real surfaces, pink frequency and tint,
  installation animation, reduced-motion hold, sign source
  strings and README/doc coverage; sections 2h, 2l, 2n, 2p and 2r continue to
  cover bowls, all six walls, Riviera, rails and Heights. All checks ran in
  Node only; the new towers, signs, graffiti, palettes, halo/beacon look, splash
  rings, Riviera palm bases and roof landing feel were not viewed or played in
  a browser. (The low-poly dolphin pass below was later viewed in a local
  headless Chrome harness.)

## Skatepark menu toggles and CRT style (21 Dec 2026)

- `index.html`, `interface.js`, `mobility/mobility.css`: the ride panel (`#mobility-hud`) now starts closed. A small sliders button (`#mob-hud-toggle`) at the upper left opens and closes it while riding. The long control guide at the bottom (`#move-tip` in ride mode) also starts closed. A small `Controls` button (`#mob-tip-toggle`) at the lower left opens and closes it. Opening one closes the other so the two panels never stack on a short viewport. Both toggles set `aria-expanded` and `aria-controls`, and both panels reset to closed on a new ride or after dismount. The panel is also narrower and shorter than before and scrolls above the bottom button if the viewport is low. Space and Enter activate a focused toggle without hopping, keyboard activation keeps focus on the button, and pointer clicks return focus to the ride. The short-height breakpoint no longer moves the toggle onto the player plate.
- Both ride toggles, the ride panel and the bottom guide use a hot pastel pink-orange gradient with CSS scanlines and a phosphor grille, dark plum text for contrast and plum controls. The walking hint keeps its original style. The bottom guide and its `Controls` button stay hidden on coarse pointers and narrow screens where the touch ride pad is used; the ride panel button stays at the upper left.
- `tests/mobility-ui-unit.cjs` and `tests/rc24-controls-unit.cjs`: cover the toggle markup, closed start state, open/close behavior across HUD updates, switching between the two panels, reset on dismount, new ride start and the pastel CRT gradient rules. All logic checks ran in Node. The closed, panel-open and guide-open states and the Space/Enter focus path were checked in headless Chrome at 1262 x 648, 1262 x 568 and 504 x 748.

## Low-poly park dolphins (21 Dec 2026)

- `mobility/integration.js`: replaced the six-ball Lido-sea dolphins with 25
  faceted low-poly dolphins modeled after the supplied reference image (slate
  blue-grey faceted back, pale faceted belly, swept dorsal fin, two pectoral
  fins, swept V tail flukes, pointed beak with mouth line, eyes with glints and
  a blowhole; 214 flat-shaded triangles per body in one `vertexColors` mesh).
- 25 leap sites spread across the park: north lanes (6), Midtown (6), the
  Venice bowl plaza and three pools (5), and the Riviera serpentine/pearl pools,
  lanes, Lido beach and surf (8). Each site has a deterministic irregular
  25-44 s cycle with 3-7 leap starts and 1.7-2.15 s arcs; launch and landing
  heights come from `C.terrain` (`startY` / `landY`, including negative pool
  floors), the body path blends between them plus a sine arc whose mid-arc
  apex sits 7.5-12.5 units above the deck, with smooth emerge/retract scale,
  pitch and lateral sway; each dolphin hides (scale 0) between leaps. About one
  leap in sixteen turns a dolphin pink (`PINK_RATE` 0.06), with matching pink
  splash tint.
- Takeoff and landing foam bursts sit on the real launch and landing surfaces
  (pool floors for pool launches), follow the dolphin's arc phase and fade
  smoothly to zero. Reduced motion keeps a fixed mid-leap pose, fixed foam and
  neutral blue tint. `tests/rc24-controls-unit.cjs` section 2s covers site
  scatter across all four park zones, endpoint terrain heights, mid-arc
  terrain clearance, the 214-triangle vertex-coloured mesh, nose-up/apex/
  nose-down pitch, cycle repeat, hidden rest, splash surface heights and fade,
  pink frequency and tint, and reduced motion. Headless Chrome still-frame
  checks in WebGL mode covered blue and pink side and three-quarter views, a
  pool launch and a gameplay-distance view; no hand-played ride was done for
  this pass.

## Broadcast billboards: vaporwave, slushwave, signalwave, chrome goth and Nightcall (21 Dec 2026)

- **Engine support.** `engine.js` adds `G.art(p,x,y,z,w,h,id,draw,opt)`, which
  paints an opaque Canvas 2D board through a registered painter and registers it
  as texture `"sign|art-" + id` (default 1024 x 512, or `opt.width/height`).
  WebGL textures for `sign|art-` keys use LINEAR filtering and clamp to edge so
  lettering stays crisp at an angle. The software fallback draws the same
  canvas textures. `art` is exported on `window.Tuesday3D`.
- **Art library.** New `mobility/sign-art.js` (`window.NacreSignArt`, loaded in
  `index.html` before `mobility/integration.js`) draws all 28 billboards and
  signs locally with Canvas 2D: gradients, star fields, neon tubes, chrome
  lettering, brush script, scanlines, interlacing, a striped retro sun, palms,
  grid, opal orb, pool water, angel statue, lotus, dolphins, slushie cups, a
  CRT tuner, speed-tunnel streaks, red brush smears and hand-drawn katakana for
  スラッシュウェイブ. No remote assets or image files are added. The Dreampunk
  Relay chrome-goth wordmarks (`DREAM RELAY`, `DREAMPUNK` on
  `dream-relay-billboard` and `dream-relay-facade`) use the bundled
  `Angel Gothic` font (UnifrakturCook) with a pink/purple chrome gradient;
  Riviera and Heights chrome titles use Bahnschrift with system sans fallbacks,
  and the Nightcall boards use `Brush Script MT` (with script fallbacks). Wide
  boards are 1024 x 512, the Riviera and Heights gates are 1024 x 256, the
  Motel pylon is 512 x 1024, the side plaques and Slushwave signs are 512 x
  256, and the vertical blades are 256 x 512. Every painter fits its main
  display word (titles, brush script, serif names, gate and tower names) to the
  canvas width; small tracked captions use fixed sizes.
- **Nacre Riviera.** Motel Nacre gets a giant double-sided 80s retro-wave roof
  billboard (`motel-nacre-retrowave`: orange brush `Motel` over chrome `NACRE`,
  neon triangles, striped sunset, mountains, palms, grid and roof tubes), a
  double-sided forecourt pylon (`motel-nacre-pylon`, lit VACANCY panel) and an
  east-wall plaque (`motel-nacre-side`). The gateway gets a giant chrome
  `NACRE RIVIERA` sunset board (`nacre-riviera-gate`), the pavilion a giant
  `OPAL PAVILION` opal-dome board, and the Lido terrace a `Lido NACRE` sunset
  marquee. Pink and amber tubes line the motel roof and the forecourt, with
  animated beacons on every board and street post (11 beacons, still under
  reduced motion).
- **Nacre Heights and Angelwing.** The fourth tower is renamed **Angelwing**
  (`id: 'angelwing'`, height 38, renamed in `mobility/rooftop-course.js`) to
  keep the Angelmech brand; the old name is removed from the course data, tests,
  README and docs. The apartment roof
  carries a giant `MOON BASIN APARTMENTS` moon-and-sunset billboard, the gate a
  giant glowing `NACRE HEIGHTS` marquee (`nacre-heights-gate`), and each of the
  six skyline towers a giant lit south-face billboard on a frame cabinet with
  neon edge tubes and two corner beacons: `tower-opal-arms` (vaporwave chrome
  with opal orb), `tower-angelwing` (deep-blue angel statue, city skyline and
  spaced `ANGELWING` / `days of blue` type on the `GLOBAL PATTERN days of blue`
  mood), `tower-nacre-tower` (sunset chrome), `tower-moon-row` (italic serif
  `Moon Row` over rippling pool water with sun glints, from the Slushwave pool
  moodboard), `tower-tide-court` (neon tide waves and striped sun) and
  `tower-pearl-spire` (interlaced scanline `PEARL SPIRE`, hand-drawn
  スラッシュウェイブ katakana, blue planet, sea-fort silhouettes and orb, from
  the SLUSHWAVE 3 moodboard).
- **Signalwave 88.8 FM radio boards.** Signal Spire gets `signalwave-spire-billboard`
  (pink/cyan chrome `SIGNAL` / `WAVE`, neon radio dial with 88.8 and a needle,
  `88.8 FM` in gold). The CRT monolith keeps a `SIGNALWAVE 88.8 FM` tag
  (`signalwave-tag`) and gains a giant retro-radio billboard above it
  (`signalwave-monolith-billboard`: chrome `SIGNALWAVE`, gold `88.8 FM`, an ON
  AIR badge, dipole antenna, scanning CRT lines and a full FM tuner scale).
- **Slushwave.** Slush House gets a giant `slush-house-billboard` (pastel
  slushie cups, neon `SLUSHWAVE` with pink glow from the slushwave moodboard,
  and wavy blue `SLUSH HOUSE` display type), plus a pool-water italic serif
  `Slushwave` facade plaque (`slush-house-facade`, from the pool-water
  moodboard). The Signal Spire / Pirate TV / Slush House / Relay roofs all carry
  24 x 12 painted boards with frame cabinets, neon tubes and corner beacons.
- **Slushie Melt Garden.** On the west edge the garden gets a raised pool-water
  `Slushwave` side sign with `MELT GARDEN` neon (`melt-garden-neon`, 11 x 5.5)
  on posts with pink and cyan tubes, two vertical `SLUSH` / `WAVE` blades
  (`melt-garden-blade`, 5 x 10, facing north and south), and a giant 34 x 17
  `SLUSHWAVE MELT GARDEN` billboard (`melt-garden-billboard`) hung over the
  breakwater hill: interlaced scanline `SLUSHWAVE`, hand-drawn スラッシュウェイブ,
  pink lotus, orbs, Earth limb, dolphins, neon `MELT GARDEN`, tubes and four
  beacons. The board faces east over the hill and hangs at y 23.5..40.5 from
  two lattice towers on the flat garden deck (x -100.2, terrain 0) with
  overhead booms behind the cabinet; the ridge peak at the hill is 17.0, so
  normal hill hops pass under the board and no support mast stands on the
  rideable hill. The Motel Nacre roof board likewise hangs just outside the
  north roof edge (roof z1 = -348, cabinet z -347.9..-347.0) on short struts so
  its cabinet does not sit inside the playable roof deck.
- **Dreampunk Relay (chrome goth).** The relay roof board
  (`dream-relay-billboard`) is a purple/pink chrome-goth `DREAM RELAY` wordmark
  over a lotus, Earth limb, orbs, dolphins, vertical side captions and sparkle
  stars, matching the lotus/Earth moodboard; its facade carries
  `dream-relay-facade` (`DREAMPUNK` in chrome goth, 10 x 5).
- **Nightcall Dream Line kiosk.** The kiosk front carries a `NIGHTCALL` brush-script
  marquee (`nightcall-marquee`, 8.8 x 4.4), a giant 24 x 12
  `NIGHTCALL` billboard (`nightcall-billboard`) with a blue/green speed-tunnel,
  red brush smears and `LATE NIGHT DRIVE` lettering, two vertical `Night` /
  `call` blades (`nightcall-blade`, 5 x 10) flanking the kiosk lane, and the
  small `DREAMPUNK` plate. Every NIGHTCALL script uses the pink brush font,
  fitted to the board width and centered.
- **Tests and limits.** Section 2t of `tests/rc24-controls-unit.cjs` checks all
  28 registered boards, 32 placed planes (the Motel roof board, Motel pylon and
  both pairs of vertical blades are double-sided), each board's painter, canvas
  size, aspect ratio and cardinal facing, that every registered board is used,
  that each art plane sits in front of a matching tile cabinet box on its
  facing side (and that east/west cabinets are thin in X while north/south
  cabinets are thin in Z), the Angelwing rename (old name removed from all
  files), `G.art` and the
  `sign|art-` LINEAR filter in `engine.js`, the `index.html` script order and
  README/doc coverage. Sections 2l, 2r and 2s check the Riviera billboard
  beacons and the new gate/tower art hooks. All browser checks for this pass
  were still-frame renders in a local headless Chrome WebGL harness: the 28
  canvases were viewed individually, plus 3D views of the Motel roof billboard
  and pylon, Riviera gateway, Lido marquee, opal pavilion, Nacre Heights gate
  and towers (including Angelwing and Pearl Spire), Moon Basin billboard,
  Signal Spire, Pirate TV, Slush House, Dreampunk Relay, the CRT monolith
  billboard, the Melt Garden hill billboard and blades, the Nightcall kiosk,
  billboard and lane blades. No hand-played ride, reduced-motion run, live
  beacon animation or FPS check was done, and the software (non-WebGL)
  renderer was not viewed with the new art.
