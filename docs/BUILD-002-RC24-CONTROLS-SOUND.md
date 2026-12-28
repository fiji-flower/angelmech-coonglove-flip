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
- `index.html`: `#mob-touch` has A, W, S, D, F, G, Hop, Q, Halo, E, C and X
  (the old Slide (Shift) button was removed on 22 Dec 2026 when carving moved to S + A/D).
- `interface.js`: the ride HUD now shows 8 cue slots (Q vault/thrust, F/G trick,
  Shift+F halo, E latch with release hint, C/X spin with direction and LOCK NOW,
  Space hop/landing brace, S hold magnetic brake / S + A/D Moonball carve / reverse /
  W+S polarity lock at any speed, brake slide and countersteer, and
  W propulsion or clean-trick drive buff). The F/G and W slots also show the air
  hover burst count, GLIDE time left, burning burst and F · MOONLOOP READY. The
  flow line shows the stage count and every label. The instruction list and move
  tip list the full RC1B control set plus the hover bursts, Moonloop and the trick-lab
  additions (S hold magnetic brake, S + A/D Moonball carve and double-tap fast reverse, G forward tilt, F+G Seraph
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
  through the host keys (W, S hold brake, S + A/D carve, W+S polarity lock, A/D and arrows, Q, F/G with
  direction, Shift+F and touch Halo, double-tap S + D brake slide, C/X direction memory and order, new ride starts RIGHT, Space/Hop
  perfect lock), the W+E wall → rail → rooftop flow, all 19 touch buttons in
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
  rise in prizes starts a win; the overlay stays open while the prize reveal shows
  and while the count keeps rising. When the last reveal closes (Continue, or its
  own ~10 s timer; 6 s fallback if the reveal never appears), the game waits
  `CLAW_RETURN_QUIET` (1500 ms) of quiet so a double win can show both reveals,
  then if this memory card has not returned yet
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
  overlay, no new tab, quiet arcade score, reveal kept open, quiet wait before
  the first-win return, first-win return to the claw machine with saved flag and
  hologram invite, double win showing both reveals with no return in between, a
  late prize restarting the quiet wait, later win staying open, manual return,
  and the 6 s fallback. It also checks the game's prize settle window, the storm
  sync calls, the markup and styles, `clawUrl()` on public/local/file hosts, and
  the local-only test start. `npm test` in the repository root includes it.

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
  `lido-tide` (x -40..10, z -474..-478), `serpentine-rail` (east rim at
  half-width + .9, y about 0.95) and `riviera-gate-coaster` (from the top edge
  of the NACRE RIVIERA billboard at x -85, y 43.8, z -344.85, four switchbacks
  down to the serpentine at (-28, 2.4, -367.5)). `railBoxes` now use min/max z, so rails that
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
  RIVIERA gateway board moved to the left behind the west Breakwater hill
  (x -85, z -345.2, on the same pastel towers grown to 46 blocks); Motel Nacre tile body,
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

- **S: clean magnetic brake; S + A or S + D: Moonball carve at 18 km/h and over.**
  S is the brake: holding S at speed applies the 875 N magnetic field with no
  carve and no Luxury credit, and under 5 m/s (18 km/h, `reverseTapMaxSpeed`) an
  S tap latches normal reverse instead. S + A or S + D at 5 m/s or more starts
  the 0.72 s Moonball carve (`carve-enter`, HUD `S + A/D · MOONBALL CARVE`, flow
  tag `Moonball carve`): a powerslide and quick body spin in place, not the 180°
  Nacre Reversal (no `groundSpin`, yaw not turned by half a circle). During the
  ball spin it applies no brake force, keeps full lateral momentum recovery and
  zero drag, so ground speed stays about 100%. S pressed first and A or D added
  while it is held starts the same single carve (`sCarveUsed` blocks a second
  one until S is released); keeping S and the steer held after the carve applies
  the brake and brake slide. A completed carve exits with
  `carve-exit {clean:true, retention>=.72}`; a carve interrupted by W+S polarity
  lock, a spin, retro, wall, rail, Moonwheel or the fast-reverse double tap
  exits with `clean:false, canceled:true` and a reason. The pose eases into a
  placeholder ball tuck (`ballPose` reaches about 0.5 m torso height, legs and
  arms tucked). W+S is polarity lock from the first grounded step at any speed:
  the 0.18 s hold and the carve block were removed, and Shift + A/D no longer
  powerslides.
- **S double tap: brake to a stop, then fast reverse.** Two S presses within
  0.32 s on the ground latch `reverseDouble` and `reverseLatch` at any speed:
  the 875 N magnetic brake engages (`latchBrake`, HUD `S · REVERSE FAST ·
  BRAKING`), cancels the glide hold and drives the board to a stop before fast
  reverse after 0.08 s (up to 100 km/h). A double tap on a wall, rail or in the
  air keeps the old `sBrake` / `brake-engage` magnetic brake. A single S
  hold with A/D starts the Moonball carve; a double tap goes straight to fast
  reverse.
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

- **S at a standstill and fast double-tap reverse.** On flat ground under
  18 km/h (5 m/s), a single S tap or holding S latches normal reverse: after
  the 0.08 s reverse delay she engages normal reverse (6.5 m/s, 0.55× thrust)
  and `reverse-engage` carries `double:false`. Double-tap S on the ground at
  any speed (`reverse-double` event) sets `reverseDouble` and `reverseLatch`;
  she brakes to a stop, then engages fast reverse automatically at up to
  100 km/h (27.8 m/s, `reverseDoubleSpeed`) and 0.8× thrust
  (`reverseDoubleThrust`) without holding S, and W cancels it. Holding S after
  the double-tap works the same way. A single S tap at 18 km/h or more still
  starts the Moonball carve. The HUD shows `S · REVERSE`, `S · REVERSE ·
  DOUBLE SPEED`, `S · REVERSE FAST · BRAKING` or the hold-to-reverse fast cue,
  and the telemetry carries `reverseDouble` and `reverseTopSpeed`. Single W
  cancels reverse as before.
- **C/X perfect landing spin sync.** A C (180°) or X (360°) press in the air no
  longer starts an immediate ground spin; it queues `airSpin` until touchdown
  (event `spin-buffer`, HUD `C/X 180° · SPACE PERFECT LANDING` and `SPACE + C/X ·
  SPIN ON LANDING` at LAND NOW), so an early press at the jump apex is not lost. When Space at LAND
  NOW gives a PERFECT landing, `endAir` starts the queued spin on touchdown with
  `landingSync:true`; the `spin-enter` and `spin-exit` events and HUD notice carry
  the landing-sync flag. A non-perfect landing drops the request with no spin.
  The spin still needs the normal 10.5 m/s spin speed; if speed is too low the
  game reports `spin-denied` with `landing:true` and the HUD shows `SPIN SYNC ·
  reason`. Direction memory (A/D) and the active spin side are unchanged.
- **Latch-only rail and magnet combos.** These only run inside `stepRail` or
  `stepWall` while E is held; on flat ground E + C/X stays the normal ground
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
- **Venice left rails linked at a west hub (23 Dec 2026).** The two left rails of
  the Venice bowls no longer end at the west end of the pier. `venice-south-rim`
  (south shore double-hump rail) now starts at the same west hub point as
  `venice-main-rim` (main pool sunset roller), (-100, 1, -170), so both rails
  share `points[0]`. From the hub the south shore rail sweeps down the west side
  of the main pool at x about -104 over a 2.6-unit hill, bends east inside the
  west-side palm at (-102, -220) (about x -99, at least 2.7 units clear of the
  trunk), banks round a hairpin turn at the south-west corner of the pier (z
  about -230) and runs east along
  the south rim to its unchanged drop-in tail over the clover pool at
  (16, 1.3, -206). The main pool sunset roller is unchanged: from the hub it
  rolls east along the north rim to its tail over the main pool at (-26, 1.3,
  -174). Because the two paths meet at the hub with almost the same tangent, a
  grind that reaches the hub rail end keeps E held, latches the other rail
  within the 0.12 s transfer window and carries on, so every ride down either
  left rail finishes clean in the main pool or the clover pool instead of
  flying off the west edge. All south shore points stay at least 1.1 units
  inside the west park edge and 3.5 units inside the plaza south edge. Section
  2p of `tests/rc24-controls-unit.cjs` checks the shared hub point and rides
  both transfers (main pool sunset roller west into the hub onto the south
  shore rail into the clover pool, and the south shore rail west into the hub
  onto the main pool sunset roller into the main pool). Checked in Node only;
  the rail look and the ride were not viewed in a browser.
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
  cancel), the real Q-jump halo, C/X pressed early in the air (more than 0.55 s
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

- **Intentional arms-behind-back mode, now with three pieces (updated 22 Dec
  2026).** The loose G-grab arms-behind quirk is **Luxury Combo**. In
  `hoverboard-physics.js` `updateFlow` now requires three different clean
  pieces while the flow ledger is active: **AIR** — a `landing` with grade
  `PERFECT` or `PRECISION` whose tricks include `Halo spin`, `Moonloop` or
  `Moonwheel Dive` (the Moonwheel cartwheel dive); **CARVE** — a `carve-exit`
  with `clean:true` and retention ≥ .72 (only S + A/S + D starts a carve, and
  polarity lock, spins, retro, walls, rails, Moonwheel or the fast-reverse
  double tap cancel one with `clean:false`); **C/X LOCK** — a `spin-exit` with
  `clean:true`, `landingSync:true` and `perfect:true` (C/X queued in the air,
  Space at LAND NOW for the perfect landing, Space at LOCK NOW for the spin
  lock). Each new piece marks `luxuryAir`/`luxuryCarve`/`luxuryTurn`, adds one
  to `luxuryChain` and emits `luxury-step {part,label,chain,need}` (need = 3).
  The third piece activates `luxuryCombo`, increments `luxuryCount`, and emits
  `luxury-enter {name:'Luxury Combo',chain:3,need:3,parts}`. Plain braking,
  other spins, other trick landings and retro/latch/rim finishes add no Luxury
  credit. State fields are `luxuryCombo`, `luxuryChain`, `luxuryBest`,
  `luxuryCount`, `luxuryAt`, `luxuryLastAt`, `luxuryResetAt` and the three
  piece flags; telemetry adds `luxuryCombo`, `luxuryChain`, `luxuryNeed` (3),
  `luxuryProgress`, `luxuryCount`, `luxuryBest` and `luxuryParts` (three
  booleans). Hard or rough landings clear the pieces and chain, emit
  `luxury-exit` with the landing reason and block re-counting for 0.35 s; the
  flow ledger stopping or timing out also ends the mode with reason
  `flow ended`. Active G grabs and trick poses still override the pose.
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
  chrome marquee title with no caption (the HUD notice reads `LUXURY COMBO ·
  3/3 · ARMS BEHIND BACK`). The HUD mode reads `LUXURY COMBO`; the last cue
  shows `LUXURY COMBO · ARMS BEHIND BACK · 3 CLEAN CHAIN` when active, or
  progress with the piece labels, e.g. `LUXURY COMBO · 1/3 · [AIR] · CARVE ·
  C/X LOCK` (done pieces in brackets); the flow line prefixes the same
  progress; each piece shows a notice `LUXURY COMBO · <piece> · N/3` and a
  small spark burst. RC24 `mobility/cinematic-audio.js` adds `luxury-enter`
  and `luxury-exit` tones. Root `cinematic-audio.js` is unchanged.
- **Tests.** Section 2r of `tests/rc24-controls-unit.cjs` (rewritten 22 Dec
  2026) drives a PERFECT Halo spin landing, a clean S + D carve and a locked
  C/X landing spin through physics and host keys; checks the per-piece steps,
  `luxury-enter`/`luxury-exit`, telemetry, rough-landing reset, flow timeout,
  braking-only taps and holds giving no credit, rejection of clean (not
  perfect) halos, unlocked landing spins and locked ground spins, S + A carve,
  S-first-then-steer carve, W+S cancelling a carve, polarity lock at 0-46 m/s
  and after S first, PERFECT Moonloop and Moonwheel Dive landings, notice, FX
  source, HUD/audio wiring; section 2o checks the blended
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
  `s.airSpin`; C/X in the air now queue during any trick (retro, overhead
  halo, flips, numbered tricks, grabs) unless on a wall or rail. At a perfect
  landing the queued spin calls `spinReady(s, p, 0, 0)`, so no minimum speed
  is required and a speed-cutting trick or halo hop cannot block the
  landing-synced 180°/360°. Node probes and section 2p tests: C-then-R,
  R-then-C, R-then-X, numbered-trick-then-C and halo-then-X all start the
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
  and the small `DREAMPUNK` facade sign remains on the kiosk; the old
  `PIRATE\nFM 88.8` plate on the Signal Spire is replaced by the live
  `spire-channel-screen` (mostly the same `NO SIGNAL AFTER 3AM` cycle with the
  Pirate TV Princess ad), and the Pirate TV `NO SIGNAL AFTER 3AM` side sign is
  the live `pirate-tv-side-sign` screen on the north wall (see the 22 Dec 2026
  side screen notes).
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
  dream cubes, a giant NIGHTCALL billboard, two vertical Night call blades and
  a DREAMPUNK plate). All geometry multiplies `SCALE` inside the 1.5x park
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
  east-wall plaque (`motel-nacre-side`). The gateway behind the west hill gets
  the giant live `NACRE RIVIERA` board (`nacre-riviera-gate`, the calm Nacre
  Heights sun-cycle screen with its own title), the pavilion a giant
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
- **Pirate TV live signalwave screen (22 Dec 2026).** The Pirate TV roof board
  (`pirate-tv-billboard`, 24 x 12) is now a living screen in a restrained
  blue / white / black palette. The `PIRATE TV PRINCESS` ad uses a new
  liquid-chrome blackletter painter (`tvPrincess`): UnifrakturCook / Angel
  Gothic glyphs with black outlines, glossy blue chrome bands, specular
  slashes and hanging chrome drips. The old copy stays (`24H`,
  `NO SIGNAL AFTER 3AM`, `PIRATE TV · BROADCAST FROM THE BREAKWATER` and
  スラッシュウェイブ). A 16 s loop (`TV_PERIOD`) holds the ad for 7.4 s, then
  tears the picture with scanline slices and noise (`tvGlitch`), shows a
  bright blue screen with CRT butterflies, a dark blue code-rain scene where
  a glowing light silhouette of an angel (no face or body detail) forms behind
  the falling hex code over old CRT monitors and wires, and a blue
  `code breaking` screen with ad fragments bleeding through, then glitches
  back to the ad. `engine.js` adds `G.paintArt(id,t,still)`: it redraws the
  cached `sign|art-` canvas with an optional time and still flag, bumps
  `_nacreRevision`, and the WebGL paint loop re-uploads `sign|art-` textures
  when the revision changes (the software renderer draws the same canvas).
  `decorateDreams.animate` redraws `pirate-tv-billboard` at up to 14 Hz and
  holds the fixed ad frame under reduced motion. Still frames at t = 0, 2,
  7.7, 8.8, 10.05, 11.2, 13.5 and reduced-motion were viewed in a local
  headless Chrome canvas harness; the 3D billboard in the park and the
  continuous motion were not viewed.
- **Pirate TV side sign and silhouette angel (22 Dec 2026).** The Pirate TV
  north-wall `NO SIGNAL AFTER 3AM` sign (7.2 x 2.3) is replaced by the live
  painted board `pirate-tv-side-sign` (1152 x 368, mounted on a tile cabinet
  at z 32.12) and redrawn with the billboard at up to 14 Hz. Its 12 s loop
  (`SIDE_PERIOD`) switches between three tilted blue error screens
  (`sideBsodLayer`: BSOD copy with 0% complete, stop codes and memory-dump
  lines), a close-up halftone butterfly wing (`sideHalftoneLayer`: white
  line art over a blue dot grid), CRT butterflies (`sideCrtBase` +
  `sideDrawCrt`: small blue butterflies over dark scanlines), and falling
  letters and code (`sideDrawRain`) with `NO SIGNAL AFTER 3AM` drawn over
  them by `scifiText`, a built-in geometric sci-fi stroke face. `tvGlitch`
  tears between each screen; reduced motion holds the blue error-screen
  frame at t = 0. The billboard angel in `tvAngelFig` is now only a soft
  silhouette of light (wings, halo, head and dress, no face, hair, hands or
  outline detail); the hex code columns are drawn over her in
  `tvAngelLayer` with extra falling code in `tvAngelCode`, so she reads as
  light taking form behind the code. Deployed preview frames were rendered
  in headless Chrome from the live preview files; the in-park 3D camera
  view was not walked up to.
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
- **Nightcall Dream Line kiosk.** Above the kiosk stands a giant 24 x 12
  `NIGHTCALL` billboard (`nightcall-billboard`) with a blue/green speed-tunnel,
  red brush smears and `LATE NIGHT DRIVE` lettering, with two vertical `Night` /
  `call` blades (`nightcall-blade`, 5 x 10) flanking the kiosk lane and the
  small `DREAMPUNK` plate. Every NIGHTCALL script uses the pink brush font,
  fitted to the board width and centered. The smaller brush-script marquee that
  used to hang on the kiosk front under the giant billboard was removed on
  22 Dec 2026 (see the last section).
- **Tests and limits.** Section 2t of `tests/rc24-controls-unit.cjs` checks all
  29 registered boards, 35 placed planes (the Motel roof board, Motel pylon and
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

## Moon Basin lobby and forecourt palm fix (21 Dec 2026)

- **Colliders shared by decor and physics.** `mobility/rooftop-course.js` now
  exports `lobby` and `hotelColliders` (also `C.lobby`, `C.hotelColliders`,
  `H.lobby`, `H.colliders`). The Moon Basin Apartments shell has 3-unit walls,
  a hollow ground floor (x −131..−113, z 181..283, ceiling 13.2), a solid tower
  slab above the ceiling, a front-entrance door on the east face (z 263..273,
  y 0..5.4, north of the magnet wall end) and three open high fly-in windows
  (z 196..203, 217.5..224.5, 239..246, y 10.6..13.2) whose sills start at 10.6,
  just below the wall top at 11.0. The rest of the east wall is solid, with no
  low opening. A rider in the strip between wall and hotel can reach a high
  window by riding north along the strip to build speed, holding Q to air-lift
  and adding air bursts, then steering in at window height (y ≈ 12.5).
  Furniture (reception desk 1.41, sofa lounge and sofa nook 1.67, coffee table
  0.70, side table 1.30, bench and console bench 1.45, vending machine 2.72,
  luggage cart 1.90; tops match the drawn heights), four lobby pillars, three
  corner plants, two porch pillars, the forecourt planter and the four
  forecourt palms (`Forecourt palm`, visual radius 0.52, collider top at trunk
  height 12..14) are colliders too. Round posts store the drawn radius; physics
  adds the 0.42 rider radius, so a lobby pillar (r 0.72) stops her at 1.14 and
  a palm (r 0.52) at 0.94. The palm at (−86, 292) moved to (−87, 297) to widen
  the forecourt gap. The four forecourt palms are the only palm colliders; the
  `hotelColliders` set (23 solids, 13 rounds) attaches in `terrain()` for x
  −138..−78, z 170..302 only, so the rest of the park (including the Moon
  Basin ramp lane, Vesper Arc and all other walls, roofs, rails and bowls) has
  no new blockers.
- **Physics.** `mobility/hoverboard-physics.js` forwards `solids` and `rounds`
  through `terrainAt()` and resolves them in `step()` with `resolveBlockers()`:
  rider radius 0.42, circle-vs-AABB push-out and circle-vs-post push-out,
  vertical overlap tested against the board height (`s.y − 0.38 .. s.y + 0.30`)
  so the ground furniture, pillars, palm trunks and walls stop a ground rider
  and a fly-through, while the open window band and the space above the desk
  stay flyable. When the board centre is inside a solid, or grazing its top or
  underside, the push is vertical: she lands on furniture tops and the tower
  roof, and the lobby ceiling stops a Q lift at y ≈ 12.9 instead of snapping
  her sideways out of the building. Otherwise she is pushed out along the
  side normal: normal velocity is removed and tangential speed kept, so she
  slides along walls; a near head-on hit on a round post adds a sideways kick
  (0.72 × speed cap) so she rolls around the forecourt palms and lobby pillars
  instead of stopping dead. Head-on into a flat wall or the desk still stops
  her.
- **Host bay.** `mobility/integration.js` opens the west park clamp only inside
  the hotel bay (`ez0 = 170, ez1 = 302`, `inBay = sim.z > ez0 && sim.z < ez1`,
  west limit −131.5, matching the collider attach zone) so the lobby can be
  entered; outside the bay the clamp is unchanged (x −107). West of the park
  edge the bay's north and south edges clamp her back inside the bay with a
  0.35 speed bleed, so leaving the bay never snaps her across to x = −107.
- **Lobby interior and facade.** `decorateHeights()` rebuilds the ground floor
  of the Moon Basin Apartments as a finished hotel: checker-tile floor, red
  carpet runner through the door and out over the forecourt, reception desk
  with bell, terminal, key rack and `CHECK-IN` wall sign, brass elevator doors
  and call button, lounge sofa with a glowing pastel moon-screen, coffee table
  with candle, waiting-nook sofa with side table and lamp, benches, glowing
  snack machine, brass luggage cart, four wooden pillars with brass rings and
  hanging lamps, potted plants, pendant lamps, a moon chandelier, framed wall
  art, `MOON BASIN` crest and `LOBBY · EXIT →` sign, inside and outside `EXIT`
  signs, glazed lit windows along the facade, wood porch pillars, a wood
  marquee canopy with `MOON BASIN` and warm bulbs, and three open high fly-in
  windows with white trim and tied-back curtains. There are no floor guide
  arrows and no lobby HUD hint. The upper floors keep their 7 rows of windows,
  awnings and balconies, pilasters, roof cornice, water tower, billboard and
  podium skin. The lanterns and beacons freeze under reduced motion.
- **Forecourt palms and open space.** The four pastel palm trunks in front of
  the hotel deflect the board, the lobby's furniture sits along the west wall
  and the pillars sit on x = −124, leaving a 9.5-unit open lane on the east
  side and 4+ unit gaps around the furniture. A 0.25-step flood fill with
  rider radius 0.42 from the forecourt reaches every open cell of the lobby,
  window landings, the strip behind the wall and the forecourt (0 unreachable
  cells in the test).
- **Tests.** `tests/rc24-controls-unit.cjs` section 2v checks the collider
  data and attachment region, wall blocking (including the closed south end
  where the removed low opening used to be), door entry/exit, three fly-in
  windows at window height and blocking below the sill and into the tower,
  palm and pillar deflection (ground and air height), palm fly-through
  blocking at y 9 and 11, desk stop, desk-top landing without a sideways
  snap, ceiling Q-lift without a sideways snap, full connectivity flood fill,
  the host bay clamp and its soft north edge, lobby signs, the removed LED
  kit, guide arrows, lobby hint and cybercore signs, and the README/doc text.

## Hoverboard 180 key moved from Z to C (22 Dec 2026)

- C was unused on the hoverboard and everywhere in the game key map, so the
  180 degree control now uses C. `mobility/integration.js` `KEYMAP` drops
  `z:'turn180'` and adds `c:'turn180'`; Z no longer starts any hoverboard
  action. Because every 180 path reads the same `turn180` input, the ground
  180 (Nacre Reversal), the air-queued landing-synced 180, the latch-only
  Seraph Rail Whip (E + C on a rail) and the Ophanim Magnet Whip (E + C on a
  magnet wall) all move to C with the same timing, points and behaviour.
- `interface.js` `rideKeys` replaces `"z"` with `"c"`, and the HUD and help
  copy now reads `C/X`, `E+C/X rail/magnet spin`, `C WHIP / X ROTOR`,
  `SPACE + C/X · SPIN ON LANDING` and `before C (180°) or X (360°)`.
  `index.html` touch button `data-ride="z"` is now `data-ride="c"` with the
  label `C 180°`. The spin-buffer notice reads `SPIN SYNC · LAND WITH
  SPACE + C/X`.
- X (360) and every other key and combo are unchanged. `hoverboard-physics.js`
  logic is unchanged; only its comments now say C. Tests updated: host-key
  mapping, C/X direction memory, the live ride probe, the 180 landing-sync
  probes, the touch pad list and the interface copy in
  `tests/rc24-controls-unit.cjs`, plus `tests/mobility-unit.cjs`.

## Open deck boardwalks: ride under, only the posts stop her (22 Dec 2026)

- The open sky decks in `mobility/rooftop-course.js` are flat slabs on support
  posts, not buildings: the Rooftop deck (`origin`), Moonspire terrace
  (`north`), Pearl seam shortcut (`bridge`), Moonspire overlook (`high`),
  Lantern balcony (`east`), Tideglass annex (`annex`) and Tideglass passage
  shortcut (`annex-pass`) now carry `open: true`. `terrain()` sets
  `solidRoof` false for them, so `mobility/hoverboard-physics.js` no longer
  treats the whole deck rectangle as a wall below roof height: she rides under
  the boardwalk instead of stopping at its edge.
- Each open deck's drawn support posts (x = x0 + .7 / x1 - .7, z from z0 + 2
  every 13 units, radius .36 in course units; physics adds the .42 rider
  radius) are round colliders in `terrain().rounds`, so she stops or deflects
  only when she hits a post. The deck slab itself (`y0` roof - .86 to `y1`
  roof) is a ceiling solid, so a Q lift under the deck bumps its underside
  instead of passing through. Landing on top, roof pads and both roof-to-roof
  shortcuts are unchanged.
- Building roofs keep `solidRoof: true` and still block entry at ground level:
  Motel Nacre (`motel`), Lido opal pavilion (`pavilion`), Lido lifeguard tower
  (`lifeguard`) and the four edge-tower sky decks (`signal-spire`, `pirate-tv`,
  `slush-house`, `dream-relay`).
- Tests: `tests/rc24-controls-unit.cjs` section 2x checks the seven open decks
  (roof id, non-solid roof, ceiling slab, post colliders, centre-lane
  underpass ride, post deflection distance .70-.95, deck underside ceiling),
  the seven solid building roofs, and the README/doc text.

## S reverse taps: under 18 km/h reverses, double-tap reverses up to 100 km/h (22 Dec 2026)

- A single S tap on the ground while going under 18 km/h (5 m/s,
  `reverseTapMaxSpeed: 18/3.6`) now latches normal reverse (`reverseLatch`,
  `reverseDouble:false`) instead of doing nothing or starting a carve. If she
  is still rolling forward, the board brakes with the 875 N magnetic brake
  (`latchBrake`) until it stops, then engages reverse after the 0.08 s delay
  and accelerates to the normal reverse speed of 6.5 m/s (23.4 km/h). S does
  not need to stay held. `tapCarveMinSpeed` is changed from 6 to 5 m/s so
  there is no gap between reverse and carving; at or above 18 km/h S is the
  magnetic brake and carving needs S + A or S + D (see the braking and Luxury
  Combo note at the end of this file).
- Tapping S twice within the 0.32 s window on the ground now latches fast
  reverse at any speed, not only at a stop. If she is moving, the same brake
  brings her to a stop (with S held or released), then fast reverse engages
  and accelerates up to 100 km/h (`reverseDoubleSpeed: 100/3.6` = 27.78 m/s,
  `reverseDoubleThrust: .8`; was 50 km/h when the tap rules were first added,
  and 46.8 km/h before that). The reverse thrust taper is now a 12th power
  (`1 - (v / reverseMax)^12`) so drag no longer stalls fast reverse near
  96 km/h; the HUD reads 100 km/h after about 2.5 s. A double tap on a wall,
  rail or in the air still uses `sBrake` / `brake-engage`. The reverse
  telemetry (`reverseDouble`, `reverseTopSpeed`) is unchanged; the HUD adds
  `S · REVERSE · BRAKING` / `S · REVERSE FAST · BRAKING` while the latch
  brakes, and the idle cue reads `S · TAP REVERSE < 18 KM/H · DOUBLE-TAP 100 KM/H`.
- The move tip, in-game manual, S touch button label, README and the two
  earlier S sections above are updated to the same rules. Tests:
  `tests/rc24-controls-unit.cjs` sections 2d, 2o and 2p check the new lab
  values (`reverseTapMaxSpeed`, `tapCarveMinSpeed` 5, `reverseDoubleSpeed`
  50/3.6), a single S tap under 18 km/h reversing at normal speed, S alone at
  or above 18 km/h braking without carving, S + A/D carving, a double tap while moving braking to
  a stop then reversing fast at up to 100 km/h (HUD 100) without holding S, and the HUD,
  README and doc copy.

## Pirate TV live screens: redraw fix and BSOD title (22 Dec 2026)

- Both live screens (the Pirate TV billboard and its north-wall side sign) did
  not animate in play. The 14 Hz repaint check read `t - dyn.tvLast` before
  `tvLast` had ever been set: `t - undefined` is NaN, the comparison was
  always false, and `paintArt` was never called. Both stayed on the first
  canvas painted inside `G.art` at t = 0. `dyn.tvLast` now starts at -100, so
  the first live frame paints and the 14 Hz redraw runs. The repaint block also
  moved from `decorateRiviera.animate` to `decorateDreams.animate`, next to the
  billboards and side sign it paints. `engine.js` already re-uploads live art
  canvases in WebGL (`gl.texSubImage2D` when `_nacreRevision` changes) and
  redraws the sign canvas each frame in the software renderer, so no engine
  change was needed.
- The side sign blue error screens keep their three tilted panels, alignment and
  palette. A dark-blue broadcast override strip is now stamped across the
  lower part of the error wall: it carries `NO SIGNAL AFTER 3AM` in the same
  `scifiText` stroke face (fitted to 80% of the board width), with small
  `SIGNALWAVE 88.8 FM` and `NO CARRIER` tags in `MONO`. The strip is part of
  `sideBsodLayer`, so it shows during the 3.1 s error-screen phase, the
  glitches into and out of it, and the reduced-motion still frame.
- Tests: section 2w of `tests/rc24-controls-unit.cjs` checks the title strip in
  `sideBsodLayer`, and builds the Freeride Pier with a recording `paintArt`
  stub to confirm `animate(..., false, ...)` paints both `pirate-tv-billboard`
  and `pirate-tv-side-sign` on its first live frame and throttles the next
  repaint to 14 Hz, while `animate(..., true, ...)` holds the fixed frame.
## Signalwave 88.8 FM live screens: outline type, glitch girl and cyberspace (22 Dec 2026)

The two 88.8 FM radio boards are now live painted screens in the Cyberworld /
Planet Kosmos moodboard style, and the old pink/cyan chrome, gold `88.8 FM` and
radio-dial palette is gone.

- Boards: `signalwave-spire-billboard` on the Signal Spire roof beside the
  Pirate TV princess board, and `signalwave-monolith-billboard` on the giant
  monolith above the Signalwave CRT tag at the corner of Moon Basin and Nacre
  Heights. A third, smaller static `signalwave-tag` (11 x 5.5) sits on the
  monolith body; it keeps its place and now uses the same new palette, outline
  title and thin spaced `88.8 FM`. The tiny `PIRATE FM 88.8` wall sign on the
  spire stayed at this point; it is replaced by the live `spire-channel-screen`
  in the 22 Dec 2026 both-side screens pass below.
- Type: `sigOutlineText` draws `SIGNALWAVE` and `88.8 FM` from a built-in
  angular techno outline face (`SIGF`): thick royal-blue outer outline, clean
  periwinkle ring, white core and a hard extruded shadow, in the Cyberworld /
  Planet Kosmos spirit. `sigThin` sets the numbers and second headers in a thin
  (300 weight), widely tracked style from the "2000" reference, including a
  sideways `88.8` along the right edge and the tuner scale digits. `sigFit`
  and `sigThinFit` fit both faces to their boxes.
- Palette (`SIGC`): deep ink navy, electric royal blue and sky blue, periwinkle
  and white from the Cyberworld sheet, plus violet, purple, magenta and pink
  from the glitch girl photo and the metallic cyberspace shot.
- 18 s loop (`SIG_PERIOD`), shared by both boards through `sigCompose`:
  `0-6.5 s` the title screen (`sigTitleLayer`: blueprint grid, pixel dither
  bars, arc glints, magenta `ON AIR` badge, outline `SIGNALWAVE` / `88.8 FM`,
  thin tuner and wireframe globes). `6.5-7.0 s` `tvGlitch` tears to the girl.
  `7.0-11.4 s` `sigDrawGirl`: a black-filled anime girl bust with long hair and
  bangs (`sigGirlFigure` / `sigGirlLayer`) and only a thin purple line outline
  on black, on a blue / violet / pink pixel-glitch background
  (`sigGirlBgLayer`); time-driven RGB-split outline copies, horizontal slice
  tears, purple and pink outline shards and pixel bands glitch all around her
  and across her outline. `11.4-11.9 s` glitch to `sigDrawSpace`: the metallic
  rush through cyberspace (`sigSpaceLayer` + `sigDrawSpace`), a deep-blue
  perspective tunnel of chrome beams radiating from a bright vanishing point
  at upper right, with moving light streaks, flying chrome blocks, a pulsing
  core and a chrome pillar strip. `16.4-17.3 s` glitch back to the title,
  which holds to 18 s.
- Reduced motion holds the title frame at t = 0. `decorateDreams.animate` now
  repaints `signalwave-spire-billboard` and `signalwave-monolith-billboard`
  with the Pirate TV boards at up to 14 Hz through `G.paintArt`.
- Tests: section 2w now expects four live boards (both Pirate TV screens and
  both Signalwave boards), and the new Signalwave section (2w-sig) checks the
  fonts, palette, black girl with purple outline, cyberspace rush, board
  definitions and repaint hook. The title, girl and cyberspace frames were
  viewed in the local headless Chrome canvas harness; the in-park 3D boards
  were not walked up to.
## Japanese translation lines on the 88.8 FM title ad (22 Dec 2026)

- **What changed.** The title screen of both live Signalwave 88.8 FM boards
  (`signalwave-spire-billboard`, `signalwave-monolith-billboard`) now has
  Japanese translations of the ad copy in its empty bands. The English lines,
  the outline `SIGNALWAVE` / `88.8 FM` type, the tuner, the sideways `88.8`,
  the globes and the neon bar are unchanged; the girl, cyberspace and glitch
  layers, the 18 s loop and the reduced-motion hold frame are unchanged, and
  the small static `signalwave-tag` on the monolith body is unchanged.
- **Copy (`SIG_JP`).**
  - Top tagline (spire): `NACRE HEIGHTS · PIRATE RADIO · 24H` becomes
    「ネイクル・ハイツ・海賊ラジオ・24時間」, placed under the English tagline at
    `W x 0.42, H x 0.215`, between it and the `SIGNALWAVE` outline title.
  - Top tagline (monolith): `NACRE HEIGHTS · ALL NIGHT BROADCAST` becomes
    「ネイクル・ハイツ・オールナイト放送」 in the same place.
  - Bottom line: `ALL NIGHT BROADCAST · NACRE HEIGHTS · 88.8 FM` becomes
    「オールナイト放送・ネイクル・ハイツ・88.8 FM」, placed at `W x 0.42,
    H x 0.79` in the empty band between the big `88.8 FM` outline / the tuner
    and the English bottom line.
  - `ON AIR` badge: 「放送中」 in pink sits under the badge, centred on it
    (`W x 0.81 + 62, H x 0.19`).
- **Even spacing (`sigJpLine` `width` option).** Both wide lines are justified
  across `W x 0.76` centred at `W x 0.42` (the width of the English bottom line
  and the neon bar). The gaps between glyphs are all equal:
  `sp = (width - sum(glyph widths)) / (chars - 1)`. Without `width`, the line
  uses `px x spacing` like `sigThin`. `sigJpFit` shrinks the pixel size until
  the naturally spaced line fits, and `SIG_JPFONT` is the Japanese fallback
  stack (`Yu Gothic`, `Meiryo`, `Hiragino Kaku Gothic ProN`, `Yu Gothic UI`,
  `Noto Sans JP`, `Noto Sans CJK JP`, `sans-serif`) at weight 400.
- **Tests.** Section 2w-sig of `tests/rc24-controls-unit.cjs` checks the
  Japanese copy, `sigJpLine` / `sigJpFit` and the justified `width: W*.76`
  lines, plus the README and doc notes. The old 2w-sig checks still pass.
- **Viewed / not viewed.** Both title frames (spire and monolith) were
  rendered at 1024 x 512 in the local headless Chrome canvas harness and
  viewed: the Japanese lines sit in the empty bands with even spacing and do
  not overlap the English text, the outline title, the tuner or the badge. The
  boards were not viewed live in the 3D park scene.

## Nacre Heights billboard calm cycle (22 Dec 2026)

The giant `NACRE HEIGHTS` gate billboard (`nacre-heights-gate`, 1024 x 256, 34
x 8.5 at the city entrance) is now a live painted screen. The art on the board
changes; the gateway frame, posts, tubes and beacons are unchanged.

- Palette and cycle: `HG_PALETTE` holds the five pastel colours from the
  reference image (`#cbffe6` mint, `#afe9ff` sky blue, `#bfb9ff` periwinkle,
  `#ffcfea` pink, `#feffbe` pale yellow). `HG_PHASES` lists six sun/sky/ground
  states: the original sunset first (sun `#ffe9a0`, `#ff8f68`, `#ff3f92`; sky
  `#0b0530`, `#32125f`, `#8a2c8a`) so the current colour stays in the cycle,
  then mint, sky blue, periwinkle, pink and pale yellow. One full loop is
  `HG_PERIOD = 54` s (9 s per colour). `hgState(t)` blends each colour channel
  between neighbouring phases with a smooth `u*u*(3-2*u)` fade.
- Contrast: each phase pairs its sun with a dark sky and ground: deep teal for
  mint, deep violet for sky blue, deep plum for periwinkle, deep navy for pink
  and deep indigo for pale yellow. Every sun phase is clearly brighter than its
  sky and ground (checked in tests).
- Marquee: `hgLayers` builds a cached tile of `NACRE HEIGHTS` drawn with
  `chrome()` in chrome-metal letters striped with the five pastel colours.
  `hgDrawMarquee` scrolls the tile across the board at `HG_SPEED = 26` px/s
  (one tile about every 47 s), adds a slow moving diagonal gloss band and a top
  glass highlight clipped to the letters (`source-atop`), and glows with the
  current phase accent. A faint mirrored copy is drawn on the grid ground
  below the horizon.
- Live paint: `decorateHeights.animate` repaints `nacre-heights-gate` through
  `G.paintArt` at up to 14 Hz (`dyn.hgLast` starts at -100, `dyn.hgStill` holds
  one frame). Reduced motion keeps the t = 0 sunset frame with the word
  centred. No glitch effects are used.
- Tests: section 2w now expects eight live boards on the first frame (the
  Nacre Heights gate, the two Pirate TV, two Signalwave and three Melt Garden
  boards), and
  section 2w-gate checks the palette, the six phases, sun/sky/ground contrast,
  the fade, the reflective marquee and the repaint hook. The cycle frames were
  viewed in the local headless Chrome canvas harness; the 3D gate in the park
  was not walked up to.

## Moon Basin Apartments billboard: 5x size on the Nacre Heights design (22 Dec 2026)

- The Moon Basin Apartments rooftop billboard (`moon-basin-apartments`) is now
  five times larger: the plane is 120 x 60 course units (it was 24 x 12) at
  `ax1 + 1.85, ah + 32.4, acz` (x -108.15, y 70.4, z 233), still facing the park
  (+X) on the same 1024 x 512 canvas. Its frame cabinet grew to 2.5 x 63.1 x 124
  (tile, 0.38 from the plane centre), four back struts stand on the roof at
  height 38, four strobes sit on the top edge, neon tubes run along the top,
  bottom and both sides, and the two east roof corner lamps moved to the
  cabinet's bottom front corners so the cabinet no longer hides them.
- The board now uses the Nacre Heights billboard design (`hgCompose`, `hgLayers`,
  `HG_PHASES`, `hgState`, `hgDrawMarquee`) with its own title `MOON BASIN
  APARTMENTS`: same 54 s calm fade through the five pastel sun colours plus the
  original sunset, same dark sky and ground per phase, same mountains, palms,
  grid, `WELCOME TO` line, neon bar and frame, and the same reflective chrome
  marquee at `HG_SPEED = 26` px/s with gloss sweep, top glass light and the faint
  mirrored word on the ground. `hgLayers(W, H, title)` caches one tile per size
  and title (default `NACRE HEIGHTS`), and `hgCompose(c, W, H, t, still, title)`
  passes the title through, so the gate (`nacre-heights-gate`, 1024 x 256) and
  the apartments board share one design and speed. The old static Moon Basin
  painter (crescent, `MOON BASIN` chrome, `APARTMENTS` neon, `MOON BASIN
  FORECOURT` line) is removed.
- `decorateHeights.animate` repaints `moon-basin-apartments` with
  `nacre-heights-gate` through `G.paintArt` at up to 14 Hz; reduced motion calls
  both with t = 0, still = true so the t = 0 sunset frame holds.
- Tests: section 2w-gate of `tests/rc24-controls-unit.cjs` checks the title
  parameter, both `hgCompose` definitions, the removed old painter, the
  120 x 60 plane and cabinet, the repaint hook and the README/doc notes; section
  2w now expects 11 live boards on the first frame, with
  `moon-basin-apartments` right after `nacre-heights-gate`.
- **Viewed / not viewed.** The `moon-basin-apartments` canvas was viewed at
  t = 0, 9 and 27 s and the `nacre-heights-gate` canvas at t = 0 in the local
  headless Chrome canvas harness: same design, colours, marquee and sweep, with
  the `MOON BASIN APARTMENTS` lettering. The board and cabinet were also viewed
  in a plain z-sorted raster of the `buildCourse` boxes near the tower (the
  board sits on the roof above the pastel tower). The boards were not viewed
  live in the 3D park scene.

## Melt Garden billboards (22 Dec 2026)

The three Slushwave Melt Garden boards are reskinned with the VIP Package type
reference, lotus symbolism and an added blue crystal lotus. The Slush House
billboard keeps the wavy striped tote-bag face with wider letter gaps, equal
margins and vertical CRT lines, runs two pool-water framings behind the text,
then fades the text and warps through cyberspace into an astral-meditation
face. The light-blue water Slushwave wall plaque (`slush-house-facade`) is kept
as it was.

- **Three layers on the giant hill board (`melt-garden-billboard`, 1024 x 512,
  12 s loop).** Layer one, under the text, is the buddha night scene: a deep
  night-blue sky, a distant blue city skyline, vertical light threads, dark
  corner foliage, a glowing cyan horizon line (`mgHorizon`) and soft
  perspective gesture lines (`mgRays`) fanning out from the horizon. Two
  meditating buddha silhouettes sit on the horizon: a large close-up one at
  centre-left (56% of the board height) and a small distant one at the left,
  both with a breathing blue glow. The original pink lotus and both dolphins
  stay. Layer two is the text, changed from SLUSHWAVE / MELT GARDEN to `MELT`
  in huge stretched pixel-block letters across the top: the word now stretches
  long across almost the whole board (91% width target, 42% height, `mgFit`
  with `wide=1.3` and `gapR=.42`), so each glyph is 30% wider and the gaps
  between the four letters are much larger (`mgSprite`, `mgGhost`,
  `mgGlowSprite` and `mgWave` take `wide` and `gapR`). `GARDEN` is now much
  smaller underneath in the same block face (60% width target, 26% start size,
  20% board height), with the katakana `スラッシュウェイブ` set much bigger
  below them: `kanaFit` sets it at 16% of board height (about twice the old
  size, 66 px tall) and scales it to span 88% of the board with even gaps and
  equal side margins (weight 0.115, spacing 0.22, `sx` about 1.12). Both words are
  drawn in horizontal slices whose top slices wave and glitch in brief
  pink/cyan bursts every 4 s (MELT uses a smaller wave amplitude so the
  stretched word stays inside the frame). Layer three sits over the text: a pink lotus in
  the bottom-left corner, a giant blue crystal lotus (`mgCrystalLotus`, 80% of
  the board height, water ripple and reflection) covering about a third of the
  board in the bottom right, a small white lotus top right, a small pink lotus
  top left, and shiny glossy spheres (`mgOrb`) floating above the lotuses.
  `mgLotusAlpha` (8-13 s periods) peaks the pink corner lotus near 0.75 s and
  the giant blue lotus near 5 s so they fade at different moments; the still
  frame uses a separate hold time for the blue lotus so both show at t = 0.
- **Side boards.** `melt-garden-blade` (256 x 512) still stacks stretched
  `SLUSH` and `WAVE` over `MELT GARDEN`, with a close-up buddha, horizon,
  gesture lines, spheres, pink lotus corner, big blue crystal lotus and small
  white lotus; its katakana is larger (4.8% of board height). `melt-garden-neon`
  (512 x 256) keeps pool water under a deep blue wash with stretched `SLUSHWAVE`
  over `MELT GARDEN`, a buddha, horizon, gesture lines, spheres and the pink and
  blue lotuses.
- **Cached layers for speed.** Every static piece is baked once per size into
  a cache and blitted with `drawImage` on each frame: `mgBgLayer` (sky, stars,
  blooms, city, haze, foliage, horizon, water wash; kinds `main`, `blade`,
  `neon`), `mgThreadsLayer` (light threads), `mgBuddhaSprite` (silhouette and
  halo), `mgCrystalSprite` (crystal lotus, with only the ripple strokes
  animated), `mgOrb` sprite, `mgRays` screen layer, `mgFrame` border and
  `mgGlowSprite` text glow. The main billboard paint dropped from about
  1.2 ms/frame to well under 1 ms/frame in a headless software-canvas
  benchmark; `decorateDreams.animate` still repaints the three boards at up
  to 14 Hz, and the controls are not blocked.
- **Slush House billboard (`slush-house-billboard`, 1024 x 512, 40 s pool,
  slushies, astral and held-star loop).** `SL_LOOP=40`; `slushMix` returns the
  astral weight (`ast`), the held-star weight (`st`), the slushies screen
  weight (`sli`), the text alpha (`txt`) and the warp strength (`warp`), and
  reduced motion returns `{ast:0,st:0,sli:0,txt:1,warp:0}`. While the text
  shows, `slushDrawPool` cycles between two local framings of the pool-water
  painting (`assets/slushwave/pool-1.webp` with the swimmer and `pool-2.webp`, a
  closer top crop, both 1024 x 512): `slushPoolB` fades pool-2 in from 3.2 s to
  4.6 s and back from 7.2 s to 8.6 s, and a cached `slushCaustic` layer adds one
  moving screen-blended light shimmer pass. The text fades out from 8.4 s to
  9.8 s. From 9.8 s to 11.2 s the slushies screen fades in over the pool and
  then holds until 18.4 s (`slushDrawSli`): `slushSliLayer` bakes the stage
  once (violet-blue gradient, soft blooms, 70 static stars, a wavy glossy
  slush band at 77.5% height with shadows under the cups, the pink `SLUSHWAVE`
  overline, the big `SLUSHIES` word in the wavy striped tote face with
  `mgFit('SLUSHIES',W*.64,220,56,.42,1.08)` and a stretch so the letters are
  23% of the board height, and the `MELT INTO THE NIGHT · SLUSHWAVE` tagline).
  Each frame the two cached cup sprites (`slushCupSprite`, pink-straw cup
  `H*.19` at 33% width, orange-straw cup `H*.18` at 67%) bob and sway apart,
  then swing in and tap rims together at the centre like a "cheers" clink:
  `slushCheers` returns the together weight `k` (1 at contact, 0 apart) with a
  tap every `SL_CHEER=2.4` s, the first at `SL_CHEER_AT=.9` s after the screen
  settles (12.1, 14.5 and 16.9 s on the loop), so the cups lean inward
  (`-.15+k*.47` and `.15-k*.47`), move in by `k*W*.085` and lift by
  `k*H*.012`, and at the contact a cached star burst and six short rays flash
  at `W*.5, H*.5`, with two small pulsing pink/cyan radial glows, 8 twinkling
  cached star sprites and 14 rising bubbles. From 17 s to 18.4 s
  `assets/slushwave/astral.webp` fades in over the slushies screen and holds
  until 26.8 s; from 26.8 s to 28.4 s `assets/slushwave/held-star.webp` fades
  in over the astral picture, holds until 36.4 s, and fades back to pool water
  by 38.2 s; the text fades in again from 38.2 s to 40 s. `slushWarp` draws 46
  cached particle streaks that rush outward from the centre with `lighter`
  blending: big bursts peaking at 10.5 s, 17.7 s, 27.6 s and 37.3 s, and a
  steady cruise in the slushies (`warp` 0.30) and picture (`warp` 0.42) holds
  while the pictures push in slowly; the pool pictures zoom only with the warp.
  `slushDrawStar` holds the held-star picture on a 1.04-1.09 push-in over 8 s
  with a warm pulsing glow (`bloom` radial gradient). `slushFgLayer` bakes one
  foreground canvas that starts with the readable blue wash and carries
  `SLUSH HOUSE` in the wavy striped tote-bag face (`mgTote` /
  `mgSprite(..., true, wide, gapR)`) with wider letter gaps (`gapR=.42`,
  `wide=1.08`), even side margins (rows fit 80% of the board), dense vertical
  CRT lines cut into the white bars (`source-atop`), a soft dark navy halo
  behind each word, big warm-cream katakana with a dark outline (`kanaFit`, 30%
  of board height), the small pink `SLUSHWAVE` overline, the tagline, and the
  two slushie cups flanking the rows in the side margins; the text phase is one
  alpha blit of that canvas. The pink frame border is stroked per frame with
  `frameBorder`. The four images load as local `Image` objects;
  `NacreSignArt.imgRev()` counts finished loads, and `decorateDreams.animate`
  repaints the board at 14 Hz (`slLast:-100`, `t-dyn.slLast>=1/14`) so it is on
  the same beat as the Pirate TV and Melt Garden screens and refreshes once the
  images arrive. Reduced motion (`still`) holds the first pool frame with the
  text on (t = 0) and repaints once when the images finish loading. The
  light-blue water `Slushwave` wall plaque (`slush-house-facade`) is unchanged.
- **Speed pass on the Slush House billboard.** Every static piece is cached in
  `MG_LAYERS`: the tote foreground with the blue wash and text, the slushies
  stage, two slushie cup sprites, the star sprite, the caustic shimmer and the
  pool fallback. `slushHouseCompose` no longer fills a background gradient
  (the acts cover the board), skips the pool while the slushies screen or a
  picture fully covers the board, and blits the pool pictures 1:1 (no
  scaling) outside the warp bursts, so the calm text frames only blit the pool
  picture, the caustic shimmer, the foreground and stroke the frame. Glows use
  `bloom` radial gradient fills over small radii. The choices were guided by
  micro-timings of single canvas operations in the local headless Chrome
  harness (software SwiftShader): a 1:1 opaque `drawImage` of a 1024 x 512
  image cost about 0.01 ms against about 2.0 ms for the same image scaled to
  1.07 and about 4.4 ms for a scaled half-alpha blit; a full-screen alpha blit
  or `screen` composite cost about 4-5 ms; a stroked frame with shadow blur
  cost about 0.07 ms against about 4.3 ms for blitting a cached transparent
  frame layer; small radial gradient fills cost about 1.5-2.5 ms against
  about 4 ms for a large scaled glow sprite. Whole-frame timings in that
  headless harness were not stable (the same scene varied several-fold between
  runs), so no end-to-end speedup figure is claimed and the motion was not
  measured in play.
- **Tests.** Section 2w-melt checks the stretched MELT with wide letter gaps
  and the smaller GARDEN and much bigger `kanaFit` katakana, the buddha,
  horizon, spheres, gesture lines, lotus sizes and fade timing, the cache
  helpers, the Slush House 40 s timings, the `slushMix` weights (pool,
  slushies, astral, held-star), the `slushCheers` cup taps, the slushies
  screen stage, cup sprites and sparkles, the cached foreground with the blue
  wash, the 1:1 pool blit and skipped pool, the CRT-lined tote lettering with
  wider gaps and even margins, the slushies in the side margins, and that the
  facade is unchanged. Section 2w checks the live paint order and the 14 Hz
  Slush House refresh.

## Both-side Slushwave screens and the Signal Spire side screen (22 Dec 2026)

- **Slushwave wall screen on both sides of Slush House.** `slush-house-facade`
  is still the same 512 x 256 pool-water `Slushwave` / `SLUSH HOUSE` board
  (art unchanged). It now sits on both end walls: the original tile cabinet and
  plane on the south wall (cabinet at z 15.78, plane at (-102.1, 10.2, 15.5) at
  rot PI) and a matching cabinet and plane on the north wall (cabinet at
  z 88.22, plane at (-102.1, 10.2, 88.5) at rot 0), each with the pink top and
  cyan bottom neon tubes. Both planes use the same board id, so both sides
  show the same picture.
- **Slushwave billboard on both faces.** The giant `slush-house-billboard`
  above the Slush House sky terrace now also has a plane on the back of its
  cabinet (at `sx+side*.68`, rot `rot-Math.PI`, facing west over the sky
  terrace). It uses the same board id and canvas, so the lane face and the
  roof face show the same pool -> cyberspace warp -> astral face cycle.
- **NO SIGNAL AFTER 3AM side screen stays on the north wall only.**
  `pirate-tv-side-sign` is only on its original north-wall cabinet and plane
  (plane at (104, 9.2, 32.3), rot 0). The south-wall copy that was added at
  z -40.3 (cabinet at z -40.12) faced the narrow alley gap between Signal
  Spire and Pirate TV and was removed again.
- **Pirate FM plate replaced by `spire-channel-screen`.** The static
  `PIRATE\nFM 88.8` text plate on the Signal Spire south wall is gone from
  `decorateDreams`. In its place sits a 6.4 x 3.2 plane on a new tile cabinet
  (centre z -123.78, plane at (104, 8.2, -124.06), rot PI) with pink and cyan
  tubes. The new `spire-channel-screen` board (1024 x 512) mostly looks like
  the `NO SIGNAL AFTER 3AM` side screen: one 18 s loop (`channelCompose`,
  `CH_SIDE_END=SIDE_PERIOD`, `CH_AD_HOLD=6`,
  `CH_PERIOD=SIDE_PERIOD+CH_AD_HOLD`) shows the side-sign cycle for 0-12 s
  (`sideCompose`: BSOD panels, halftone wing, CRT butterflies, code rain,
  painted at its native 1152 x 368 on a scratch canvas and letterboxed into
  the board so `SIDE_CACHE` never thrashes between board sizes) and then the
  single `PIRATE TV PRINCESS` ad screen for 12-18 s (`tvAdOnly`: the
  liquid-chrome blackletter ad frame from the `pirate-tv-billboard` layers,
  with its two small ad glitches, scan lines and bezel, drawn at 1024 x 512 so
  the TV layer cache is shared; the CRT butterflies, light-silhouette angel
  and blue code screen are not shown). The Slushwave cycle and the Pirate TV
  billboard cycle are no longer on this screen. Reduced motion holds the same
  blue error-screen frame as the side sign (t = 0). `decorateDreams.animate`
  repaints `spire-channel-screen` in the Pirate TV block at 14 Hz (`tvLast`),
  on the same tick as `pirate-tv-side-sign` and in the same still-mode block,
  so the two screens show the same `NO SIGNAL AFTER 3AM` frame at the same
  time.
- **Tests.** Section 2t expects 30 boards on 36 planes: the four original
  north/south double-sided pairs plus `slush-house-facade` as a north/south
  pair, the east/west double-faced `slush-house-billboard`, and
  `pirate-tv-side-sign` and `spire-channel-screen` each placed once. Section
  2w updates the live paint order (the channel screen follows the Pirate TV
  side sign in the 14 Hz block) and checks that the south-wall alley copy is
  gone, the Slush House north twin and billboard back plane stay, and the
  removed `PIRATE\nFM 88.8` plate stays gone. The 2w-flip section checks
  `channelCompose` and `tvAdOnly` (18 s loop, native 1152 x 368 scratch, no
  Slushwave or Pirate TV cycle calls, reduced-motion hold at t = 0), the new
  cabinet/plane strings and README/doc coverage.
- **Viewed / not viewed.** Frames of `spire-channel-screen` at t = 1.5, 5, 7.5,
  10.5, 12.5 and 15 and of `slush-house-facade` were rendered in a local
  headless Chrome canvas harness. Still 3D renders (headless Chrome WebGL,
  SwiftShader) of the Slush House south wall, Slush House north wall, Slush
  House terrace and billboard back, Pirate TV north wall, Pirate TV terrace and
  billboard back, the Pirate TV south wall (now without the side sign), and the
  Signal Spire south wall were viewed. The screens were not watched animating
  in play, and no hand-played ride was done.

## Slush House slushies screen, reflected astral photo and speed pass (22 Dec 2026)

- **Slushies screen added to the cycle.** The Slush House billboard cycle is
  now 40 s (`SL_LOOP=40`): 0-8.4 s pool water and tote text, 8.4-9.8 s text
  fade out, 9.8-11.2 s slushies screen fade in, 11.2-17 s slushies hold,
  17-18.4 s astral picture fades in over the slushies screen, 18.4-26.8 s
  astral hold, 26.8-28.4 s held-star picture fades in over the astral picture,
  28.4-36.4 s held-star hold, 36.4-38.2 s held-star fade back to pool,
  38.2-40 s text fade in (pool from 38.2 s). The slushies screen
  (`slushSliLayer` + `slushDrawSli`) gives the two cups their own moment: a
  cached violet-blue stage with stars, a glossy wavy slush band, soft glows,
  the pink `SLUSHWAVE` overline, the big striped `SLUSHIES` word and the
  tagline. The pink-straw and orange-straw cups bob, sway and tilt apart, then
  swing in and tap rims together at the centre like a "cheers" clink
  (`slushCheers`, a tap every 2.4 s, the first 0.9 s after the screen
  settles: 12.1, 14.5 and 16.9 s) with inward lean, a cached star burst and
  six short rays at the contact, then swing apart again, over pulsing colour
  glows, twinkling star sparkles and rising bubbles.
- **Astral picture swapped to the reflected space photo.**
  `assets/slushwave/astral.webp` (1024 x 512, used on both faces of
  `slush-house-billboard`) is now built from the attached 500 x 500 space
  photo reflected horizontally across the y axis: the girl with the glowing
  star on her brow and closed eyes sits on the left, her hands and the blue
  earth on the right. The reflected picture is upscaled to 512 x 512 (Lanczos
  with a light unsharp mask) and extended 256 px on each side with mirrored
  wings of 512 px (so the join has no seam) to fill the 1024 x 512 board. The
  earlier generated astral image and its README and doc mentions are removed
  (the file is deleted). `slushDrawAstral` holds the picture on a 1.04-1.09
  push-in over 8.4 s with a soft pulsing glow (`bloom` radial gradient); the
  astral picture stays up under the held-star fade-in and is cleared only when
  the held-star picture fully covers it.
- **Held-star picture added after the astral picture.**
  `assets/slushwave/held-star.webp` (1024 x 512, used on both faces of
  `slush-house-billboard`) is built from the attached hand-holding-star photo
  (a glowing hand holding a bright star burst under a crescent moon over
  water), reflected horizontally across the y axis (the hand enters from the
  lower right, the crescent moon sits top left), scaled to 512 px high
  (425 px wide, Lanczos with a light unsharp mask) and extended to the
  1024 x 512 board with mirrored wings (299 px on the left, 300 px on the
  right) so every join mirrors exactly with no break. `slushDrawStar` holds it
  on the same 1.04-1.09 push-in over 8 s with a warm pulsing glow, and it sits
  in the cycle after the astral picture (fade in 26.8-28.4 s, hold to 36.4 s,
  fade back to pool by 38.2 s) before the tote text returns. Nothing on the
  board is removed or replaced: the pool, slushies, astral and tote acts stay.
- **Speed pass.** The Slush House billboard now caches its static pieces in
  `MG_LAYERS` (tote foreground with the blue wash and text, slushies stage,
  two cup sprites, star sprite, caustic shimmer, pool fallback), skips the
  pool while the slushies screen or a picture fully covers the board, blits
  the pool pictures 1:1 outside the warp bursts, strokes the pink frame with
  `frameBorder` instead of blitting a cached layer, and uses small radial
  gradient fills for glows. `decorateDreams.animate` repaints the board at
  14 Hz (`t-dyn.slLast>=1/14`, the same beat as the Pirate TV and Melt Garden
  screens). Micro-timings of single canvas operations in the local headless
  Chrome harness (SwiftShader) guided the choices: 1:1 opaque `drawImage`
  0.01 ms, scaled 1.07 blit 2.0 ms, scaled half-alpha blit 4.4 ms,
  full-screen alpha or `screen` blit 4-5 ms, shadow-blur frame stroke 0.07 ms,
  cached frame layer blit 4.3 ms, 614 px radial bloom 2.3 ms, scaled 860 px
  glow sprite 4.0 ms. Whole-frame timings in that harness were not stable
  (the same scene varied several-fold between runs), so no end-to-end speedup
  figure is claimed and the motion was not measured in play.
- **Tests.** The rewritten 2w-astral section checks that `astral.webp` and
  `held-star.webp` are 1024 x 512 WebP files, that the old generated astral
  file is gone and that neither README nor doc mentions it, and that the
  sign-art comment, README and doc describe the reflected photos, the
  512 x 512 astral upscale with the 256 px side extension and the mirrored
  held-star wings. Section 2w-melt checks the 40 s loop, the `slushMix`
  weights (pool, slushies, astral, held-star), the `slushCheers` cup taps,
  the slushies stage, cup sprites and sparkles, the cached foreground with the
  blue wash, the 1:1 pool blit, the 14 Hz repaint and the updated README/doc
  notes.
- **Viewed / not viewed.** The reflected 1024 x 512 `astral.webp` and
  `held-star.webp` were viewed as flat images, and still `slushHouseCompose`
  frames across the cycle (still t = 0, 4, 9.2, 10.6, 12.1, 12.6, 13.6, 14.5,
  17.8, 22, 27.6, 32 and 37.3 s) were viewed in a local headless Chrome canvas
  harness. The board was not watched animating in play, and no hand-played
  ride was done.

## Dream District tower roof fix and Lantern pier stair handrail (22 Dec 2026)

- **The magnet wall on the tall edge towers now puts her on the roof over the
  tower, not off its front strip.** Before this change, a soft release at the top
  of the Signal Spire, Pirate TV, Slush House and Dreampunk Relay walls pushed
  her away from the facade with `vx = -2.7` and a landing yaw facing the lane, so
  W drove her off the narrow front strip (roof width 6 on Signal Spire, Pirate TV
  and Slush House, 8 on Dream Relay) within about one second and she fell to the
  ground. On top of that, while she was on the sky deck the wall-solid collision
  in `simulateStep` (`nt.wall && s.y < wall.radius + verticalHeight + .15`) still
  treated the facade as a wall on the roof: she was stopped at the facade line
  (x 99.82 on Signal Spire and Pirate TV, 85.82 on Dreampunk Relay, -94.18 on
  Slush House) and could never ride onto the part of the roof over the tower,
  where the roof pads sit (Signal Spire pad x 98..106, Dream Relay pad x 88..102).
  Two changes in `mobility/hoverboard-physics.js` fix this:
  - `leaveWall`: the soft top release on a tall facade (`settle`, facades with
    `facadeSpeed > 0`, no Q vault) now sets `vx = side * .9` (toward the roof over
    the tower), keeps the travel direction along the facade at a settling speed
    (`|vz| <= 12`), never a negative `vy`, and the landing yaw is that along-roof
    direction. A Q vault still pops, and every other wall and mid-wall release
    still moves away from the face as before.
  - The wall-solid block is skipped while `nt.roofActive` is true (she is on or
    above a roof plane). The roof deck carries her over the tower top, so W + steer
    toward the tower rides her past the old facade line to the roof pad and the
    far side of the deck. The block is unchanged at ground level: a rider on the
    lane still stops at the tower face.
- **Lantern balcony pier ends at z 207 with the Lantern pier stairs.** The
  Lantern balcony open deck (`east`, x 60..91, height 8.2) used to run to z 224
  against the Dreampunk Relay tower. It now ends at z 207 (the Lantern precision
  pad z 179..199 and the `balcony` start stay on the deck) and the freed strip
  carries `pierStairs` (`C.stairs`, id `lantern-stairs`): x 85.25..89.25, z 207
  to 220, 12 steps, rise 8.2 / 12 = .683, run 13 / 12 = 1.083, from the deck
  (8.2) to the ground (0). Eleven solid tread boxes (`y0: 0`, top from 7.52 down
  to .68) are attached by `terrain()` inside the stair region, so a board riding
  into the flight from the lane stops at z about 206.6 instead of passing through.
  The foot landing south of the flight (z 220..222) is flat ground.
- **The `balcony` rail is now the Lantern pier railing.** It is a real handrail
  `.95` above the walking surface: y 9.15 along the pier at x 85 (z 158..204),
  then down the stair flight at the stair slope (8.2 rise over 13 run) to y .95
  at z 220, a left turn along the foot landing and an end at
  (78.2, .95, 220.8). Grinding it from the Lantern deck with E + W latches the
  rail, follows the descent and releases at the end
  (`Rail end`), and she lands on the ground (y about .78) beside the foot landing
  west of the stairs, clear of the Dreampunk Relay wall zone (z < 224).
  `mobility/integration.js` no longer draws the generic rail posts for `balcony`;
  it draws the tile steps with glow nosings, the two side stringers, an east stair
  handrail (top bar, lower bar, a post on every tread), the lower rail under the
  grind rail, posts every about 2.6 units and balusters every about .62 units
  from the deck, the stair nosing line or the landing up to the rail.
- Tests: `tests/rc24-controls-unit.cjs` section 2y climbs all four towers, checks
  the top release landing, the ride over the tower top past the facade line
  (x over 102.5 / -98.5 / 88.5), pad reach, the ground block, the stairs, the
  tread colliders and the railing ride to the ground landing. Section 2s and 2x
  keep passing unchanged.
- **Viewed / not viewed.** The physics was checked with headless Node probes and
  the unit suite. The stair and railing geometry was viewed in a plain z-sorted
  rasterization of the triangles `buildCourse` draws near the Lantern pier (iso
  view and side elevation), not in the real WebGL scene; no hand-played ride was
  done.

## Polarity lock at any speed, S brake / S+A/D carve split, Luxury Combo three pieces (22 Dec 2026)

- **Polarity lock is the emergency brake at any speed.** In
  `mobility/hoverboard-physics.js` `fieldLock` is now `i.w && i.s && s.grounded
  && !s.airborne`: the 0.18 s `tapHoldTime` hold, the `!s.sBrake` condition and
  the carve block are gone. W + S engages on the first grounded step from 0 to
  46 m/s and up, applies the full 2200 N `lockForce` (through `brakeRequest`),
  cancels an active carve (`cancelCarve`, `carve-exit {clean:false,
  canceled:true, reason:'lock'}`), finishes a ground spin as interrupted,
  cancels reverse and never carves. Releasing W while S stays held continues as
  the 875 N magnetic brake; releasing S ends it. Walls and rails keep their
  existing `w && s` lock. Polarity lock at any speed is covered for 0, 3, 5, 10,
  20, 30 and 46 m/s, after S started first, and during an active carve.
- **S alone brakes; carving is only S + A or S + D.** An S press on the ground
  sets `sBrake` and holds the clean magnetic brake at 5 m/s and over, with no
  carve event and no Luxury credit; under 5 m/s (`reverseTapMaxSpeed`) it still
  latches normal reverse, and a double tap still latches fast reverse (100
  km/h). A held S with A or D at 18 km/h and over starts the 0.72 s Moonball
  carve (once per S hold, tracked by `sCarveUsed`); S pressed first and A/D
  added while held starts the same single carve. During the carve `moonball`
  suppresses the brake (`brake` requires `!moonball`), so the carve keeps about
  100% speed; when the carve ends with S still held the brake and brake slide
  take over. `carve-exit` now carries `clean` (retention ≥ .72) and
  `canceled`. `Shift + A/D` no longer enters `slideIntent`: there is no Shift
  powerslide and no `Powerslide` slide phase. HUD cues updated: `S + A/D ·
  MOONBALL CARVE`, `S HELD · MAGNETIC BRAKE`, `W + S · POLARITY LOCK AT ANY
  SPEED`, `S · HOLD BRAKE · S+A/D CARVE · TAP REVERSE < 18 KM/H · DOUBLE-TAP
  100 KM/H`, slide cue `S + A/D · CARVE / BRAKE SLIDE`; notice `S + A/D ·
  MOONBALL CARVE`. The touch pad S button aria-label describes hold-to-brake
  and S + A/D carving, and the old 20th `Slide` (Shift) touch button was
  removed (19 buttons; the dedicated Halo button still fires the halo, and
  Shift + F still works on a keyboard). The move tip, in-game manual, README
  and the earlier S sections above are updated to the same rules.
- **Luxury Combo needs Halo spin, Moonloop or Moonwheel (cartwheel) landed
  perfectly, a clean carve, and a C or X landing spin locked at LOCK NOW.**
  `updateFlow` no longer counts generic style moves. It keeps three piece
  flags (`luxuryAir`, `luxuryCarve`, `luxuryTurn`), target 3
  (`luxuryNeed`), new `luxury-step` events with labels `AIR`, `CARVE` and
  `C/X LOCK`, and a `luxuryParts` telemetry array. AIR needs `landing.grade`
  `PERFECT`/`PRECISION` with `Halo spin`, `Moonloop` or `Moonwheel Dive` in
  `landing.tricks`; CARVE needs `carve-exit` `clean && retention >= .72`;
  C/X LOCK needs `spin-exit` `clean && perfect && landingSync`. Braking with S
  (single hold or repeated taps) fires no carve and no step, so it can never
  build the combo. Rough/hard landings and the end of the flow clear all three
  pieces. HUD, notices, FX step burst and tests are described in the Luxury
  section above; `tests/mobility-ui-unit.cjs` checks the 3-piece cue text
  (`LUXURY COMBO · 1/3 · [AIR] · CARVE · C/X LOCK`) and the `3 CLEAN CHAIN`
  flow line.
- **Checked in Node only.** `node tests/rc24-controls-unit.cjs` (all sections),
  the other seven root suites and `../angelboard-protolab` `npm test` pass.
  Lock timing and feel, carve braking, HUD text and the reduced-motion still
  frames were not viewed in a browser or hand-played; no audio was heard.

## Nacre Riviera gateway board moved, live calm cycle and gateway coaster (22 Dec 2026)

- The giant `NACRE RIVIERA` gateway board (`nacre-riviera-gate`) is no longer in
  the middle of the route at z -244.5 (columns x -8 and 24, column top 4.75). It
  now stands on the left (west) side behind the giant Breakwater hill, centred
  at x -85, z -345.2 (plane at z -344.48, facing north toward the park). The two
  pastel block columns keep their five-colour block pattern (`#f7c9e3`,
  `#ffd9b0`, `#c9b6ff`, `#a9f1f4`, `#b8ffd9`) were rebuilt on 22 Dec 2026 as two 46-block pastel towers (column top 43.7)
  at x -107.5 and -62.5 flanking a 2x board (44 x 11, tile cabinet 44.6 x 11.4
  x 0.5) clamped between them: frame top 43.55, art top 43.35, centre y 37.85,
  and the two beacons sit at the top corners (plus two at the launch horn tips),
  so it still shows over the 23-high hill from the park. The height is set to Moonmilk's real ride physics (gravity 18,
  thrust 1500, top speed 46): a flat-out run on the hill crest reaches y 43-44
  at z -345. The floating prism crystal that hovered over the old gate spot
  moved above the new board (x -85, y 47.4, z -345.2).
- The board is now a live screen like the Nacre Heights gate and the Moon Basin
  Apartments billboard: `def('nacre-riviera-gate', ...)` calls
  `hgCompose(c, W, H, t, still, 'NACRE RIVIERA')`, so it runs the same 54 s sun
  fade through the five pastel colours and the original sunset, the same dark
  sky and ground, mountains, palms, grid, `WELCOME TO` line, neon bar and
  frame, and the same reflective chrome marquee at `HG_SPEED = 26` px/s with
  gloss sweep, glass top light and the mirrored word on the ground, with
  `NACRE RIVIERA` as its title. The old static chrome painter (`SOUTH BEACH ·
  OPAL COAST · LIDO NACRE`) is removed. `decorateRiviera.animate` repaints the
  board at up to 14 Hz through `G.paintArt` (`dyn.hgLast` starts at -100) and
  holds the t = 0 frame under reduced motion.
- New rail `riviera-gate-coaster` ("Nacre Riviera gateway coaster") in
  `mobility/rooftop-course.js`: it starts on the top edge of the billboard at
  (-85, 43.8, -344.85), drops behind the board and folds four times
  (south -> west -> east -> south-west -> east) before ending over the
  Chromatide serpentine at (-28, 2.4, -367.5). The hill crest is 23 high, so a
  flat-out run up the crest at about 36 m/s or more at the hill base (Moonmilk,
  full thrust, y 41.3-44.3 at z -345) latches at the top; slower runs (34 m/s or
  less, y 37.9) fall short, and so does the best standing start along the crest
  (from z -204, y about 40.3 at z -345). Riding the rail to the end drops the rider cleanly into the
  serpentine bowl (clean landing, grade HARD). The rail is drawn with the other
  rails (dark tube, posts down to the deck); its core was recoloured to the Sky
  Rail pastel blue-green `#bdf8e8` on 22 Dec 2026 (see the Sky Rail section at
  the end of this doc).
- Tests: section 2n of `tests/rc24-controls-unit.cjs` checks the rail start, the
  drop, the four direction changes, that it stays inside the park, that it ends
  over the serpentine, that 36, 38 and 40 m/s runs catch it and land in the bowl,
  and that 24, 30 and 34 m/s runs and a standing start at z -204 never latch. Section 2w now expects 12 live
  boards with `nacre-riviera-gate` first, and 2w-gate checks the new
  definition, the taller columns and the repaint hook. README and this doc are
  updated.
- Not viewed in the 3D park scene. The `nacre-riviera-gate` canvas at t = 0 was
  viewed in the headless Chrome canvas harness (same pastel sunset design and
  `NACRE RIVIERA` chrome title). The ride was checked in Node physics only.

## Japanese-only Signalwave 88.8 FM title screen (22 Dec 2026)

- The title screen of both Signalwave 88.8 FM boards (`signalwave-spire-billboard`
  and `signalwave-monolith-billboard`) is now Japanese-only: the English top
  tagline, the `ON AIR` badge text and the English bottom line are removed.
  `SIG_JP` now holds `top: '24時間放送'` (24 hour broadcast), `bot:
  'オールナイト放送'` (all-night broadcast) and `onair: '放送中'` (now on air).
  The earlier small spread-out Japanese lines are gone.
- Layout in `sigTitleLayer`: 「24時間放送」 sits large at `H x 0.195` (font up to
  `H x 0.25`, about 128 px on the 1024 x 512 board) above the `SIGNALWAVE`
  header, spread across `W x 0.76` with even gaps; the outlined `SIGNALWAVE`
  header moved to `H x 0.453`, `88.8 FM` to `H x 0.678` and the tuner to
  `H x 0.59`; 「放送中」 fills the pink badge at the top right (`W x 0.81`,
  `H x 0.072`, 134 x 48, 30 px bold Japanese); 「オールナイト放送」 fills the
  bottom band at `H x 0.855` (font up to `H x 0.14`, about 71 px) above the
  neon bar at `H x 0.935`. The sideways `88.8`, the tuner numbers, the globes
  and the header `SIGNALWAVE` / `88.8 FM` (brand and frequency) stay.
- Tests: section 2w-sig now checks `SIG_JP`, that no English copy lines remain
  in `sigTitleLayer`, and the large justified Japanese lines; README and this
  doc are updated.
- Viewed at t = 0 in the local headless Chrome canvas harness (1024 x 512).

## Asphalt Aquarium Radio ad on the Signalwave screens (22 Dec 2026)

- Both live 88.8 FM boards (`signalwave-spire-billboard` and
  `signalwave-monolith-billboard`) now play a new radio ad in their shared
  `sigCompose` loop. The attached dolphin photo is saved as
  `assets/signalwave/asphalt-aquarium.jpg` (1024 x 743 JPEG) and fills the
  1024 x 512 board, cropped top and bottom only (25 px off the top so the orb
  clears the frame; both dolphins stay in view), with a soft navy bottom
  gradient. Over the photo, the lowercase copy `asphalt aquarium FM` is set at
  the bottom in the heavy condensed sans of the "depression" reference: bold
  Arial/Helvetica (`SIG_AD_FONT`), weight 700, 0.80 horizontal scale
  (`SIG_AD_SX`), tight tracking, white with a navy shadow, fitted to 74% of the
  board width (`sigAdFit`, `sigAdText`).
- Copy change and Japanese top line (22 Dec 2026): the English ad copy is now
  `asphalt aquarium FM`, replacing the earlier `radio` copy. The Japanese
  translation 「アスファルト水族館 FM」 sits at the top of the board in the same
  heavy condensed face and style: bold Japanese gothic (`SIG_AD_JPFONT`, the
  same stack as `SIG_JPFONT`: Yu Gothic, Meiryo, Hiragino Kaku Gothic ProN,
  Yu Gothic UI, Noto Sans JP, Noto Sans CJK JP), weight 700, 0.80 horizontal
  scale, white with the same navy shadow, baseline at `H * 0.066 + jpx * 0.84`.
  `sigAdFit(c, SIG_AD_JP, W * 0.90, 150, px, SIG_AD_JPFONT)` uses the English
  size `px` as its minimum, so the top line is the same size or larger than the
  English line (about 104 px against 94 px on the 1024 x 512 board in the local Chrome harness).
  `sigAdFit` and `sigAdText` now take an optional font argument; the photo,
  loop timings, cached layer, glow and micro-glitch are unchanged.
- Japanese line thickness (second pass, 22 Dec 2026): the Japanese line
  「アスファルト水族館 FM」 was still hard to read on the screens, so `sigAdText`
  takes an optional seventh argument `outline` (default 0). When it is above
  0, after the navy shadow fill the function strokes the text in white at
  `lineWidth = outline*2` (`lineJoin = 'round'`, `miterLimit = 2`) before the
  white fill, which fattens every stroke of the glyph by `outline` px on each
  side. The Japanese line is drawn with `sigAdText(c, SIG_AD_JP, W*.5,
  H*.066+jpx*.84, jpx, SIG_AD_JPFONT, jpx*.04)`: about 4.2 px thicker on each
  side at jpx = 104 px on the 1024 x 512 board. Size, fit (90% of the width,
  minimum the English size), font stack, 0.80 horizontal scale, the navy
  shadow and the English bottom line are unchanged (the English call keeps
  `outline` 0). Section 2w-sigad of `tests/rc24-controls-unit.cjs` checks the
  `outline` argument, the white stroke step and the `jpx*.04` call. README and
  this doc are updated. Viewed in the local headless Chrome canvas harness at
  t = 18.5 s (1024 x 512); not viewed in the 3D park.
- Loop: `SIG_PERIOD` is now 24 s. The title (0-6.5 s), glitch to the girl
  (6.5-7.0 s), girl (7.0-11.4 s), glitch to cyberspace (11.4-11.9 s) and
  cyberspace (11.9-16.4 s) keep their timings. Then a 0.5 s glitch
  (16.4-16.9 s) leads to the ad (`SIG_AD_START` 16.9 s to `SIG_AD_END` 22.4 s,
  5.5 s hold), then a 0.9 s glitch (22.4-23.3 s) back to the title, which holds
  to 24 s. Nothing else on the screens is removed or replaced.
- `sigAdLayer` bakes the photo, gradient and copy once into a cached canvas
  (`SIG_AD_CACHE`); live frames blit it with a soft breathing glow and one
  brief CRT micro-glitch near the end (`sigDrawAd`). `sigAdFull` keeps the
  glitch source frame in step with the image load. The image load bumps
  `imgRev` (`SL_LOADED+NN_LOADED+SIG_AD_LOADED`). Reduced motion still holds
  the title frame at t = 0.
- Tests: section 2w-sig now checks the 24 s loop and the ad segment; the new
  section 2w-sigad checks the 1024 x 743 photo file, the lowercase `FM` copy,
  the Japanese top line, the depression face, the cover crop, the cached layer,
  the glitch timings and the README/doc text. README and this doc are updated.
  Checked in Node and in the local headless Chrome canvas harness; the boards
  were not viewed in the
  3D park scene.

## Small NIGHTCALL kiosk marquee removed (22 Dec 2026)

- The small NIGHTCALL marquee (`nightcall-marquee`, 8.8 x 4.4) that hung on
  the front of the DREAM LINE NIGHT CALL kiosk under the giant `NIGHTCALL`
  billboard was removed. It was redundant with the giant billboard above it and
  it covered the kiosk front. Its tile cabinet (0.5 x 4.7 x 9.2), the two
  support posts at x 99.9 and the pink/cyan neon tubes and two beacons that
  framed it are removed too. The kiosk, the giant 24 x 12 `NIGHTCALL` billboard
  above it, the two vertical `nightcall-blade` boards and the `DREAMPUNK` plate
  are unchanged.
- `mobility/sign-art.js` no longer registers the `nightcall-marquee` painter:
  sign-art now has 29 painted boards and `buildCourse` places 35 planes (6
  double-sided).
- Tests: section 2t of `tests/rc24-controls-unit.cjs` now expects 29 registered
  boards and 35 planes, and checks that `nightcall-marquee` is gone from
  `mobility/sign-art.js`, `mobility/integration.js`, the sign-art registry and
  the placed planes, and that README and this doc note the removal.
- Not viewed in the 3D park scene; checked in Node tests only.

## Nightcall billboard Dream Line slideshow (22 Dec 2026)

- The giant `NIGHTCALL` billboard over the DREAM LINE NIGHT CALL kiosk
  (`nightcall-billboard`, 24 x 12 on the east edge) is no longer static. Its
  definition is now
  `def('nightcall-billboard',1024,512,(c,W,H,t,still)=>{nightcallCompose(c||1024,H||512,t||0,!!still);});`
  and `decorateDreams.animate` repaints it at 14 Hz (`G.paintArt` in the same
  `slLast` throttle block as the Slush House billboard) and holds the tunnel
  frame under reduced motion. The image load bumps `NacreSignArt.imgRev()`
  (`SL_LOADED+NN_LOADED`), so the held frame repaints when the photo arrives
  (`ncRev` starts at -1).
- Photo: `assets/nightcall/dreamline.jpg` is the attached photo, copied exact
  (516 x 387 JPEG, the woman on the purple background with `1-900-680-5000` and
  `$4.95 Per Min. Adults only`). One 16 s loop (`NN_LOOP=16`): 0-1.6 s the
  tunnel, 1.6-3.0 s the photo fades in (smoothstep) over a soft dark wash,
  3.0-9.8 s it holds, 9.8-11.2 s it fades back out. The photo is drawn exact:
  scaled by board height only (`pw=H*516/387`), centred, no crop, stretch or
  filter, with the live rays and red smears still visible in the 171 px side
  margins and pink neon tubes along the top and bottom edge of the card. A dark
  violet card fallback shows while the image loads.
- Over the photo, `Dream` and `Line` use the pink brush script (`brush()`,
  `#ff5cb6` with `#ff3fa8` glow) that matches the `Hot Line` lettering on the
  style sheet, with two long curved underline swooshes and a pink kiss lips mark
  (`kissLips`: cupid's-bow upper lip, lower lip, dark mouth line, gloss
  highlights, a small spark) to the right of the text. The lockup flashes on a
  fast pulse (`fl=.30+.70*|sin(4.6t)|^.65`, about 1.5 flashes per second) and
  breathes in scale (+/-3.5 %).
- Background rays: `nightTunnel` now takes `t` and `still`. When live, each ray
  turns around the focal point (`spin=t*.55`, with a per-ray wobble) and
  stretches and thins in a pulse (`1+.34 sin(1.9t+...)` length, `1+.24 sin(...)`
  width). With `still` (the static `nightcall-blade` passes `0, true`) the rays
  stay exactly as before.
- Tests: new section 2w-nightcall in `tests/rc24-controls-unit.cjs` checks the
  exact JPEG size, the loop timings, the Dream Line brush calls and kiss lips,
  the uncropped height-only draw, the spin and stretch terms, the live board
  definition, the repaint hooks and the README and doc text. Section 2w's live
  paint list now ends with `nightcall-billboard` after `slush-house-billboard`.
- Viewed in a local headless Chrome canvas harness (1024 x 512):
  `nightcall-billboard` at t = 0.5 (tunnel), 2.4 (mid fade-in), 5.0 (photo
  held, bright flash), 8.2 (dim flash) and 10.6 (mid fade-out), and the
  unchanged `nightcall-blade`. Not viewed in the 3D park scene.
## Magnet wall fall fix (22 Dec 2026)

- Bug: on the Slush House magnetic wall (x -90, z 16..88) and the Pirate TV wall
  across from it (x 94, z -40..32), a rider who fell off the side of the wall
  below roof height got stuck and had to respawn. Cause: the tower sky-deck roof
  footprints (`slushRoof` x -102..-90, `pirateRoof` / `spireRoof` x 94..108,
  `relayRoof` x 78..108) include the cantilevered strip over the magnetic ramp
  (wall base to the top of the curve). The solid-roof side block in
  `mobility/hoverboard-physics.js` applied to that whole footprint, so a rider
  inside the ramp strip below the roof (y < roof + .12) had her x/z frozen
  (`nextX = oldX`, `vx *= .2`) and the wall block's push-out was cancelled: she
  dropped straight down inside the ramp solid to the deck (x stayed fixed, vx 0)
  and could not move.
- Fix: `RooftopCourse.terrain` now returns `roofBody` = the part of a solid roof
  that has the building below it (not the strip over a tower's own magnetic ramp:
  `(x - w.x0) * side >= w.radius` for the tower whose building id matches the
  roof). `terrainAt` passes `roofBody`, and the roof side block now requires
  `nt.solidRoof && nt.roofBody`. The strip still catches a rider from above
  (landing on the sky deck works as before); a rider who falls off the facade is
  handled by the curved wall solid (`wallLimit`): she is pushed to the lane-side
  face at her height, slides down the curve to the deck outside the wall and can
  ride away. The ground face of each tower still stops a deck rider, now at the
  curved face at her hover height (2.78 units in for the 6-radius towers, 6.06
  for the 8-radius Dreampunk Relay, then held .18 outside the face) instead of
  at the wall base line; she can roll straight back out of the ramp dish.
- Roof: `slushRoof` now spans x -108..-90 (the full Slush House tower top plus
  the terrace strip) instead of -102..-90, so a rider on the roof can stay up
  there across the whole top and cannot drop into the tower body along its west
  side. A rider set down on the roof at 10 %, 50 % or 90 % of the roof holds
  still at `roof.height + hoverHeight`, a Space hop on the roof lands back on the
  roof, the top release still lands on the sky deck, and riding off the terrace
  edge drops her onto the deck outside the wall.
- Tests: new section 2z in `tests/rc24-controls-unit.cjs` (roofBody flags, drop
  cases at five spots/heights on all four towers with a ride-away check, ground
  block and roll-out, roof hold at three points, hop, top release then ride-off,
  and the original pinned-strip case on Slush House and Pirate TV). Section 2y's
  "wall still blocks her at ground level" check now measures against the curved
  face at her height and adds the roll-out check. README and this doc are
  updated. Checked in Node physics only; not viewed in the 3D park scene.

## Sky Rail: Slush House roof rail, Melt Garden sky bridge and pastel blue-green (22 Dec 2026)

- New constant `SKY_RAIL = '#bdf8e8'` in `mobility/rooftop-course.js`: the pastel
  blue-green of the tube along the top of the Slush House magnetic wall (the
  walls loop in `mobility/integration.js`). Every Sky Rail rail uses it.
- `riviera-gate-coaster` (top edge of the `NACRE RIVIERA` billboard) changes
  from pink `#ffd0e4` to `SKY_RAIL`, and its kind is now `Sky Rail billboard
  coaster into the serpentine`. Name, points, catch speeds and ride are
  unchanged (section 2n still passes).
- New rail `slush-house-roof` ("Slush House roof rail", kind `Sky Rail roof
  rail`): the light blue-green rail on top of Slush House is now magnetic. It
  runs north along x -99 (roof centre line, y 19.6, .9 above the deck, 2.6 in
  from the wall-top tube on the facade line x -96, clear of the slush mist pole
  at (-96, 24)), from (-99, 19.6, 18) on the south end of the roof to the north
  edge at z 88, then drops off the north side of the roof (y 19.3 at z 88 down
  to y .95) and ends at (-99, .95, 122) just above the open deck. A rider on
  the roof latches it with E; the rail end sets her down clean on the deck
  (landing CLEAN, about 98 % momentum) instead of throwing her off the roof.
  It is far enough from the wall top that a wall climb with W and E held still
  lands on the roof first (the 2s and 2y checks pass unchanged).
- New rail `melt-garden-link` ("Melt Garden sky bridge", kind `Sky Rail
  billboard link`): it starts across the bottom of the giant `SLUSHWAVE MELT
  GARDEN` billboard (board face x -82.5, bottom edge y 23.5, z -83.4..-48.6)
  at x -82, y 24.55 (in front of the board face, 1.05 above the bottom edge),
  runs south along the whole bottom edge, U-turns round the south end
  (z -87.6) and rides back north at x -86, dropping gently from 24.55 to the
  roof rail start at (-99, 19.6, 18), the same point as the end of
  `slush-house-roof`. The two rails are therefore linked end to start: a rider
  who catches the bridge transfers onto the roof rail at its end, rides the
  roof north and takes the drop-off; riding the roof rail south carries her
  round the billboard on the bridge.
- Catch envelope (Moonmilk params, measured on the Node physics): the bridge is
  out of reach of a plain hill jump at any speed (the hill launch peaks at
  y 20.4, 3 or more below the catch reach), and a Q press on the ground only
  hops, so the boost must be saved for the air. With a Q tap (Q pressed once
  when the air tops out, held 2 frames) and W and E held, the rider must come
  south out of the north lane on the west line (x -79.5 to -81, about -80):
  a standing start at the hill foot (z 24, 19.5 m/s at the foot) misses, a run
  from z 44 (31.8 m/s) or further north (z 70: 39.3, z 110: 43.8) catches, the
  east line (x -81.5) misses, and the cable line (x -79) latches the Pearl
  current cable first. Holding Q longer (mid or hold) gives more lift and also
  catches from the hill foot.
- Drawing: both new rails are drawn by the shared rails loop in
  `mobility/integration.js` (dark tube, pastel blue-green core, glow .95).
  `melt-garden-link` is skipped in the post loop because it is a suspended
  bridge (the same as `overlook-link` and `balcony`); `slush-house-roof` gets
  support posts on the roof and on the deck under its drop-off.
- Tests: new section 2aa in `tests/rc24-controls-unit.cjs` (colour and kind of
  the three rails, roof rail path and drop-off, bridge path and link point,
  catch from z 44/70/110 with a Q tap, miss without Q and from the hill foot,
  miss on the x -81.5 and x -79 lines, full chain landing clean on the deck,
  roof rail latch from the roof and drop-off landing, and the wall climb with
  E held landing on the roof before any rail latches). README and this doc are
  updated. Checked in Node physics only; not viewed in the 3D park scene.

## Pastel pink dolphin (22 Dec 2026)

- `mobility/integration.js`: the low-poly pod keeps its 26 sites (the original
  25 plus the Lido shore leap `[-30,-498,185,28,9.5,1.15]` from (-30, -498) to
  (-58, -500)), and no dolphin is always pink. Every dolphin carries two
  low-poly bodies of the same triangle mesh, built once from one vertex list:
  the slate body and the pastel pink body (`roseBody`). The rose body maps each
  slate facet by luminance onto a pastel rose ramp (deep rose back `#f08fb8` to
  blush belly `#fff1f6`); the dark eye stays dark. Both bodies have no tint
  (`tint` 1, 1, 1) because the colour is in their vertex colours, and only one
  is visible at a time (`body.visible` / `roseBody.visible`).
- Two shades of pink: on each leap, `hash(d.idx, cycIdx*97+leap+3, 11) < PINK_RATE`
  (0.06, about one leap in sixteen) picks the pastel pink body for that leap on
  any of the 26 dolphins, with pastel pink foam (`ROSE_TINT` 1.5, 0.62, 0.82)
  at takeoff and landing. A separate roll, `hash(d.idx, cycIdx*97+leap+3, 23) <
  PINK_RATE` (0.06) when the leap is not pastel pink, keeps the original pink
  dolphin: the slate body wears the hot pink tint (`PINK_TINT` 2.1, 0.5, 1.2)
  with matching pink foam. Every other leap shows the slate body with neutral
  foam. No leap shows both shades, and both shades are mixed into the pod at
  random, not fixed to one dolphin or site.
- Efficiency: hidden dolphins (`outer.visible = false` between leaps) and
  inactive foam bursts (`g.visible = false`) are now skipped instead of drawn
  at zero scale, the tint arrays are shared constants instead of new arrays
  every frame, only the active body mesh of a leaping dolphin is drawn, and
  `engine.js` skips zero-scale joints in both the WebGL and software renderers.
- Under reduced motion the fixed mid-leap pose still shows the 26th dolphin as
  the pastel pink one, with fixed pink foam, and the other 25 in slate.
- Tests: the Dream District check in `tests/rc24-controls-unit.cjs` now
  expects 26 dolphins and 52 splashes, 52 vertex-coloured bodies (26 slate with
  blue-grey backs, 26 pastel rose), and a 3-minute sweep where both pink shades
  (pastel pink body and hot pink tint) show on random leaps across several
  different dolphins, with no dolphin always pink and the 26th site leaping in
  slate too. README and this doc are updated. Checked in Node only; not viewed
  in the 3D park scene.

**Vanity Split (22 Dec 2026).** New air-only hold trick in `mobility/hoverboard-physics.js`, `models.js`, `mobility/integration.js`, `interface.js`, `index.html` and `mobility/cinematic-audio.js`.
- Eligibility: only in the air (`AIR ONLY` on the ground) inside the 0.55 s `flexWindow` that opens when a clean air Ophanim Retrospin (`retro-exit` with `air: true, clean: true`), a Halo spin (`overhead` progress reaches 1) or a Moonloop (`flip.kind === 'moonloop'` progress reaches 1) finishes in the air. A V press with no window is denied with `AFTER R SPIN, HALO OR MOONLOOP`; a press under `flexDangerGap + 0.12` is denied with `TOO CLOSE TO THE GROUND`; an active trick or grab denies with `FINISH CURRENT TRICK`.
- Hold: `flex-enter` pushes a `flex` combo entry and sets `s.flex = { t, entry }`; while V is held all other ride input is locked off, the field lift adds `flexFloat` 0.72 of gravity to the lift, horizontal drag adds `flexDrag` 1.1, `s.flex.t` runs, `flexPose` blends to 1 and `telemetry.mode` is `Vanity Split`. Telemetry carries `flexActive`, `flexTime`, `flexReady`, `flexWindow`, `flexLast` and `fallen`.
- Release in time: `flex-exit` with `clean: true`, `t` (seconds), `ms` (milliseconds) and `points` = `flexPoints` 220 + `flexRate` 720 per second; `s.flexLast` stores the result, the entry is scored with the rest of the air combo at a clean landing (`endAir` reads `kind === 'flex'` points) and the flow gets a `Vanity Split` stage.
- Too low: when `s.y - ground <= flexDangerGap` 1.3 m while V is still held, `bailFlex` emits `flex-fall`, clears the combo, stops her on the deck and sets `fallen = { time, duration: flexGetUp 1.3 }`. While fallen she cannot drive; then `get-up` fires and normal riding resumes.
- Rider model (`models.js` `ridePose`): flex adds a straight side splits (`leg.r[2]` to ±1.42 rad) with both arms behind her back (`arm.r[0]` -1.46 rad); the fall blend slumps her back on the deck until she gets up.
- Board pose (`mobility/integration.js` `pose`): `flexPose` lifts the board (`pivot.p` to y 0.98, z 0.42) and turns it flat behind her back (`pivot.r[1]` to π/2).
- Overlay (`mobility/integration.js` `chromeTime`, `drawFlexReadout`): a live timer during the hold, then the frozen total as seconds and milliseconds (`1.284`) for 4 s after a clean release, drawn as italic condensed bold chrome "2000" numerals (Arial Narrow/Helvetica stack, 9-stop white to royal-blue gradient face, 10-step navy extrusion, ice rim, white gloss band, moving glint, halftone underline bar, two four-point sparkles and a small italic caption `SECONDS`), with the lowercase chrome `vanity split` trick title above.
- Host wiring: `KEYMAP.v` is `v`, `rideKeys` adds `v`, the HUD adds a `V` cue (ready window, hold time, fall) and the move-tip and help text describe the trick; `index.html` adds the `V Splits` touch button (`data-ride="v"`); `cinematic-audio.js` adds `flex-enter`, `flex-exit`, `flex-fall` and `get-up` tones.
- Tests: new section 2ab in `tests/rc24-controls-unit.cjs` covers the denials, the Halo spin, air Retrospin and Moonloop windows, the hold timer, the clean release (ms, points, landing), the fall and get-up recovery, the host V key, the live timer and chrome `SECONDS` total on the overlay, and the static wiring. README and this doc are updated. Checked in Node only; the 3D pose and overlay were not viewed in the park.

## Claw machine double wins (22 Dec 2026)

- **Problem.** Two ghosts can drop into the chute from one grab. The claw game
  paused physics on the first prize to show its reveal, so a second ghost still
  falling in the same drop stopped in mid-air. When the first reveal closed,
  `checkClaw()` returned Fiji to the arcade floor before the second ghost landed,
  so the second prize was not counted or shown.
- **Claw game batching.** `heaven-with-a-coin-slot/index.html` adds a prize settle
  window (`prizeSettle`, used in `step()`, `loop()` and `clearPrizeReveal()`).
  When a prize is awarded while another non-held body is above the chute
  (`x > divider + .15`, `y >= .85`), physics keeps running for 1.2 s so that body
  also crosses the chute line; each further prize adds at least 0.6 s. Every body
  in the chute gets `wins[b.i]++`, a place in `prizeQueue` and its own reveal, so
  a double catch shows both reveals in turn and the counter reads `PRIZES 02`.
  A single catch with no body over the chute opens its reveal at once as before.
  `clawLab.snapshot()` reports `queue` and `settle`.
- **Park return.** `interface.js` adds `CLAW_RETURN_QUIET` (1500 ms).
  `checkClaw()` restarts `clawWinAt` on every prize rise and every visible reveal,
  then returns after the first win only when the reveal is closed and the prize
  count has been quiet for 1.5 s. A second reveal or a late prize inside that
  window keeps the overlay open. Later wins (with `clawReturned` true) still never
  close the overlay.
- **Tests.** `tests/arcade-claw-unit.cjs` checks the game's settle code and drives
  `checkClaw()` through the quiet wait, the double win (prizes 00 to 02 with two
  reveals and no return in between), a late prize restarting the wait, and the
  bridge path. The bundled game page was also run in headless Chrome with two
  bodies dropped into the chute 0.2 s apart: the counter read
  `ATTEMPTS 00 / PRIZES 02`, `prizeQueue` held 2, the first reveal showed with one
  prize waiting, and Finish opened the second reveal. The park overlay was not
  played by hand.

## Arcade music through the merch room and listening lounge (22 Dec 2026)

- `coastal-symphony.js` `updateWeights()`: the recorded Arcade stem layer
  (`arcadeLayer`, `arcade-loop.wav`) opens to 1 when the room is `shop`, `merch`
  or `upstairs` (was `shop` only). `presence()` returns 1 in the same three
  rooms, so `sound.js` keeps the legacy synth score quiet there.
- `sound.js`: the music scheduler treats `shop`, `upstairs` and `merch` as
  arcade rooms (`arcadeRoom`). While `coastal.presence() > .015` the old synth
  score returns early for all three; before the arcade loop is ready the old
  tune still plays. `tune()` gives the `merch` room the same `levels.music` gain
  as the arcade and lounge.
- Tests: `tests/coastal-symphony-unit.cjs` checks the arcade loop stays open
  and `presence()` is 1 in `merch` and `upstairs`, and closes on the roof and in
  Coonglove & Glass. `tests/rhythm-audio-unit.cjs` checks the old synth is
  silent in the arcade, merch room and lounge once the loop is ready and plays
  in them before it is ready. Checked in Node only; not listened to in a browser
  or played in the park.

## Storm lightning over the sea from Coonglove & Glass (22 Dec 2026)

- `explorer.js`: the room check that passes the active storm to the
  environment animation now includes `coonglove`
  (`(state.room==="quay"||state.room==="roof"||state.room==="coonglove")&&storm`).
  Inside Coonglove & Glass the 15 world-space offshore bolts in `seaBolts` now
  flash on their usual 12.7 s cycle during the storm, and the palm crowns sway.
  The renderer already received `storm`, `exterior` and the coastal view for
  `coonglove`; the storm glass melt and puddles are unchanged. No screen-fixed
  lightning is added. Reduced motion still hides the bolts and a cleared storm
  still stops them.
- Tests: `tests/expansion-unit.cjs` now drives the real explorer into
  `coonglove` with a stub renderer and checks that a sea bolt shows in the
  storm, that `storm`/`exterior`/`coast` reach the renderer, that reduced motion
  hides the bolts and that they stay off after the storm clears. Its document
  stub now has `getElementById` so the file runs on this Node version.
- Seen in a local headless Chrome WebGL harness at the south window of
  Coonglove & Glass (position 70.5, 33, facing south, clock about 9 s): bolt 11
  at (67.6, 42.5) is visible as a bright magenta bolt over the sea through the
  glazing; the harness reported bolts 1 and 11 visible at that frame. Not played
  by hand.

## Nacre Riviera billboard 2x, blue-green top rail and Melt Garden billboard trim (22 Dec 2026)

- `mobility/integration.js` (`decorateRiviera`): the `NACRE RIVIERA` gateway
  board is twice as large. Art `bb(gx0,by,gz+.72,BW,BH,'nacre-riviera-gate',0)`
  with `BW=44, BH=11` (was 22 x 5.5), tile cabinet `bx(gx0,by,gz+.4,BW+.6,BH+.4,
  .5,'#241640',...)` 44.6 x 11.4 x 0.5 (was 22.6 x 5.9 x 0.5). The two pastel
  block columns are now 46 blocks each (column top 43.7) and moved out to
  x -107.5 and -62.5 (`gx0±22.5`) so they flank the board ends. Frame top 43.55
  and art top 43.35 (centre y 37.85) are the same top edge as before, so the
  board still clears the 23-high Breakwater hill and the `riviera-gate-coaster`
  rail start (-85, 43.8, -344.85) and its catch speeds are unchanged.
- Top rail colour: the old pink `#ff7ad9` top tube is replaced by a Sky Rail
  blue-green `#bdf8e8` track (the colour of `slush-house-roof`, the rail along
  the middle of the Slush House roof): a dark `#3a2a66` tube (radius .21) with a
  bright `#bdf8e8` core (radius .085, glow .95). It runs across the full 44-wide
  top edge at y 43.75, z -344.34 and extends past both top corners as two
  upturned launch horns (`gx0±22` out to `gx0±25.4`, rising 1.9), ending in two
  small `#bdf8e8` beacons. The two corner beacons moved to the board corners
  (x gx0±22.6, y 44.1). The bottom tube is still cyan `#63e9ff`.
- Melt Garden billboard (`SLUSHWAVE MELT GARDEN`, face x -82.5, bottom edge
  y 23.5): the bottom tube at y 23.15 and both vertical end tubes (pink
  `#ff9be0`) changed to `#bdf8e8`, the same blue-green as the Melt Garden sky
  bridge (`melt-garden-link`) that runs across the bottom edge; the cyan
  `#63e9ff` top tube stays. The `melt-garden-link` and `slush-house-roof` rails
  keep `SKY_RAIL = '#bdf8e8'`; no rail path, physics, catch speed or control
  changed.
- Tests: section 2aa of `tests/rc24-controls-unit.cjs` now also checks the
  44 x 11 board, the 46-block towers, the `#bdf8e8` top track and launch horns
  on the gateway board (no `#ff7ad9` left there), and the `#bdf8e8` bottom and
  side tubes on the Melt Garden billboard (no `#ff9be0` left there). Section
  2w-gate checks the 2x geometry strings. README and this doc are updated.
  Checked in Node physics only and with headless Chrome canvas captures of the
  `nacre-riviera-gate` art; the 3D billboards and rails were not viewed in the
  park.

## Lido Nacre live marquee: moved west, 3 attractions, marquee ticker, glitch images and melt (22 Dec 2026)

- Placement (`mobility/integration.js`, `decorateRiviera`): the `lido-nacre`
  board and its two posts, tile cabinet, top and bottom neon tubes and two
  beacons moved from the north edge of the checkered terrace at (0, 5.8,
  -444.9), facing north, to the west (left) side of the terrace at x -45.5,
  z -460, y 5.8, facing east (`rot = Math.PI / 2`) across the sunburst medallion
  toward the Opal Pavilion. Posts at z -466.6 and -453.4 (x -45.85), cabinet
  0.55 x 7.4 x 14.4, art plane 14 x 7 at x -45.5, neon tubes at x -45.4 along
  z -467.2..-452.8 (top 9.36 pink `#ffb9df`, bottom 2.24 `#a9f1f4`), beacons at
  the two top corners. The ground there is flat sand (height 0); nothing in
  physics changed.
- Live screen (`mobility/sign-art.js`, `lido-nacre`, 1024 x 512): the static
  painter is replaced by `lidoCompose`, which shares the engine `paintArt`
  path. `decorateRiviera.animate` now paints `lido-nacre` on the same 14 Hz
  clock as `nacre-riviera-gate` (`G.paintArt('lido-nacre', 0, true)` on the
  first reduced-motion frame, then `G.paintArt('lido-nacre', t, false)`), so the
  live boards behaviour test now lists 14 live boards with `lido-nacre` right
  after `nacre-riviera-gate`. Reduced motion holds the Lido sign frame (t = 0)
  and never shows the images.
- The Lido sign (`lidoSignBg` + `lidoDrawSign`): sunset sky, sun behind the
  cards, sea, mountains and two palms; three rounded attraction cards with neon
  borders and icons: 01 `LIDO BEACH` (sun over waves, "SURF & SHORE"), 02
  `SUNSET TERRACE` (sunburst over a checkerboard, "SUNBURST DECK"), 03
  `OPAL PAVILION` (dome on columns, "OPAL DOME"); a dark ticker band below the
  cards with the scrolling marquee text `LIDO BEACH ★ SUNSET TERRACE ★ OPAL
  PAVILION ★ LIDO NACRE ★ OPEN DAILY ★` at 72 px/s; chasing marquee bulbs
  round the frame (two of every three lit, 6 steps a second); and the header
  `Lido NACRE` at the bottom: script `Lido` (neon, amber, x W*0.20, y H*0.842,
  106 px) and chrome `NACRE` (x W*0.59, y H*0.836, 136 px) on a dark bottom
  plate with the pink `frameBorder`.
- The 34 s loop (`LD_PERIOD = 34`, `LD_T`): 0-5.6 s the Lido sign; 5.6-5.95 s
  `tvGlitch` to image 1; 5.95-8.65 s image 1 `assets/lido/angel-dark.jpg` (the
  attached white "angel!" on dark, 736 x 736); 8.65-9.0 s glitch to image 2;
  9.0-11.7 s image 2 `assets/lido/angel-light.jpg` (the attached dark "angel!"
  on white); 11.7-12.05 s glitch to image 3; 12.05-14.05 s image 3 (last)
  `assets/lido/still-here.jpg` ("still here?"); 14.05-15.25 s `lidoMelt`:
  "still here?" glitches and melts away over the Lido sign (rows slide down,
  smear and fade, 14 drip columns stretch downward, 14 glitch bars and a white
  wash), revealing the sign underneath; 15.25-34.0 s the Lido sign stays for
  18.75 s, far longer than the images (2.7 s each, 3.2 s for "still here?" with
  its melt), and the next loop starts with the sign again (5.6 s), so the sign
  holds 24.35 s across the loop point. Each image is stretched edge to edge
  over the whole 1024 x 512 canvas, with no letterbox and no side smear (the
  stretch is on purpose for the distorted signal look), CRT scanlines and a
  vignette (`lidoImgLayer`); `lidoDrawImage` adds a distorted-signal pass at
  the same 12 Hz step: a tracking skew on two frame bands, a bright rolling
  tracking bar, red and cyan chroma ghosts at the edges, wider tear bursts,
  static strips and micro glitches. The images load as
  local `Image` objects and bump `imgRev()` (`LD_LOADED`), and the cached layers
  rebuild when the board size or load count changes. All frames sit inside a
  rounded panel with a dark outer bezel, moving sweep bar and scanlines.
- Assets: the three attached JPEGs are copied unchanged to `assets/lido/`:
  `angel-dark.jpg` (45321 bytes, sha256 prefix 64245ffd7eec43f9, originally
  `799ec11a9535c90bb50241cd5b76838a.jpg`), `angel-light.jpg` (33692 bytes,
  b24e4a49534f53b7, originally `0db6571a38b08262dd1cab86472dc886.jpg`) and
  `still-here.jpg` (25251 bytes, fb83a8c30e71241f, originally
  `983be04c953e7372600375352477ccc6.jpg`); all 736 x 736.
- Tests: new section 2w-lido in `tests/rc24-controls-unit.cjs` checks the move
  and east-facing placement, the 14 Hz live repaint with the reduced-motion
  hold, the loop timing (2.7 s per angel image, 2 s hold + 1.2 s melt for
  "still here?", 18.75 s sign hold after the melt and 24.35 s across the loop
  point), the three attraction cards, the scrolling ticker and bulbs, the header
  at the bottom, the image order with "still here?" last, the melt drawing, the
  unchanged 736 x 736 JPEGs and README/doc text. The 2w live-board behaviour
  test now expects 14 live boards (LIVE list gains `lido-nacre` after
  `nacre-riviera-gate`), and the Nacre heights face check now expects
  `lido-nacre` facing east. README and this doc are updated. Viewed in the
  local headless Chrome canvas harness at t = 1.2, 5.75, 7.2, 8.8, 10.2, 11.85,
  13, 14.12, 14.3, 14.5, 14.7, 14.9, 15.2 and 20 s; the 3D park and the new
  west-side stand were not viewed.

## Opal Pavilion sign moved off the pavilion to the pier edge (22 Dec 2026)

- Pavilion (`mobility/integration.js`, `decorateRiviera`, pavilion block): the
  20 x 10 `opal-pavilion` board on the north face at (61, 11.9, -478.35), its
  20.6 x 10.4 x 0.6 tile cabinet, the two 6.0-high posts at x 53.8 and 68.2,
  the pink and cyan neon tubes and the two corner beacons are removed. The
  tile plinth (42 x 3 x 26), the colonnade columns, the roof deck (walkable
  roof at 6.2) and the floating opal dome (two flattened opal balls at y 13.8
  and 13.9 and the gold orb at y 17.15) are unchanged, so the pavilion stands
  uncovered again from the terrace, the medallion and the sand.
- Pier-edge sign (same block, new `// --- Opal Pavilion sign: moved off the
  pavilion to the seaward edge of the pier ---` section): the same `opal-pavilion`
  art is now a 16 x 8 board at centre (28, 6.1, -518.2), bottom 2.1 and top
  10.1, 1.7 south of the sand overlay edge (-516.5) and 1.8 north of the park's
  south rim at z -520, west of the pavilion (x 42..80). It stands on two 0.36
  posts at (21.8, -516.6) and (34.2, -519.8) that reach down to y -1.2 into the
  wet sand and sand skirt, with an under-brace 0.42 behind the plane at y 1.65,
  a 0.55 x 8.4 x 16.4 tile cabinet 0.3 behind the plane, the art plane, a pink
  top tube (#ff7ad9) and a cyan bottom tube (#8fe6ff) 0.16 in front of the
  plane, and two corner beacons (#ffe9a8 and #ffd0e4) at y 10.6. The cabinet,
  under-brace and posts are turned with the board (`r[1]`).
- Facing: the board is turned 0.25 rad (about 14 degrees) east of north
  (`orot = .25`), so its face looks toward the pavilion across the beach. From
  the board the pavilion's north-west corner (42, -478) is about 18 degrees
  east of north and its facade runs to about 50 degrees. From the terrace and
  the medallion the face is readable (about 40 degrees off the view line);
  from the open sand west and south of the terrace and from the shore next to
  the pavilion it is close to square on. The lifeguard tower (x 16..28,
  z -488..-476) partly covers the sign from the east end of the terrace.
- Physics and roofs are untouched: the sign is decor only and the pavilion
  roof rect, pad and colliders stay as they were.
- Tests: new section 2w-opalsign in `tests/rc24-controls-unit.cjs` checks the
  removed pavilion-face assembly (board, cabinet, posts, tubes, beacons), the
  kept plinth, colonnade, dome and orb, the new placement and angle, the
  cabinet, posts, tubes and beacons, the ART plane at (28, 6.1, -518.2) sized
  16 x 8 with r[1] 0.25, the turned cabinet box, the absence of a sign cabinet
  on the pavilion north face, that the sign sits at the shore edge west of the
  pavilion, and the README and doc text. In the broadcast billboard section
  `opal-pavilion` is the one turned board (0.25 rad) and the cabinet check
  follows the cabinet's own rotation; the Riviera face check now expects
  `opal-pavilion` at 0.25 rad. README and this doc are updated. Checked with a
  local top-down and perspective box and plane preview built from the real
  terrain, roof and decor records; the 3D park was not viewed.

## Motel Nacre billboards raised (22 Dec 2026)

- Retro-wave roof billboard (`mobility/integration.js`, `decorateRiviera`,
  Motel Nacre block): the double-sided 24 x 12 `motel-nacre-retrowave` board
  moved from y 13.9 (bottom 7.9, top 19.9) to y 24.9 (bottom 18.9, top 30.9)
  with its 24.8 x 12.6 x 0.9 tile cabinet, at the same z (cabinet centre
  mz + 22.55 = -347.45; north face z mz + 23.05 = -346.95, south face z
  mz + 21.95 = -348.05). Its 6.2-high posts at x 60.4 and 79.6 became 17.9-high
  posts (y 7.0 to 24.9, 0.34 square) that rise from the roof slab; the roof tie
  arms at y 7.15 stay, and each post gains a long diagonal back brace from the
  roof at (px, 7.1, mz + 19.3) up to the post at (px, 19.4, mz + 22.35), with a
  thin amber neon line on the same run. A crossbar joins the posts at y 14.6
  and a narrow catwalk (23.4 x 0.12 x 1.1 at y 18.62, z mz + 22.1) sits under
  the board with an amber rail at y 19.6. The pink top tubes, amber bottom
  tubes and two corner beacons moved up with the board: tubes at y 30.95 and
  18.85 on both faces (z mz + 23.12 and mz + 21.88), beacons at y 31.25, and
  the pink post tubes run y 7.2 to 18.6. The board leaves 11.9 of open air above the 7-high
  roof deck, so the motel body, roofline, lit windows, awning, forecourt and
  its silhouette with the beach stay clear, and the board still reads from the
  bowls (north face) and the Lido launch ramp (south face). Roofs, pads and
  physics are unchanged.
- Forecourt VACANCY pylon (`motel-nacre-pylon`): moved 5.6 further in front of
  the motel as one piece, from z mz + 28.6 = -341.4 to z mz + 34.2 = -335.8
  (`const pz = mz + 34.2`, a new local block): base box (54.6, 1.05), two
  15.2-high poles at pz +/- 2.2, a 7.3 x 13.6 x 0.5 tile cabinet at y 12.6,
  north art face at pz + 0.3 and south art face at pz - 0.3 (7 x 14, y 12.6),
  two amber tubes at x 50.85 and 58.35 (y 5.6..19.6) and the beacon at y 19.85.
  It stands on the flat Standard deck at the foot of the Lantern hill (terrain
  height 0 at 54.6, -335.8), 12.2 in front of the motel roof edge, so the
  forecourt and the motel front get breathing room without moving the sign far
  away. The four street posts around the motel are unchanged.
- Tests: new section 2w-motelroom in `tests/rc24-controls-unit.cjs` checks the
  old low board and pylon positions are gone, the raised board (cabinet, both
  faces, posts, braces, crossbar, catwalk), the ART planes at y 24.9 and their z
  on both faces, the 11.9 air gap above the roof, the two roof posts, the pylon
  block and its moved z (-335.8) with every part following `pz`, the ART planes
  and the flat deck under the pylon, and the README and doc text. README and
  this doc are updated. Checked with a local box and plane preview from the
  beach, the bowls, the launch ramp and above; the 3D park was not viewed.

## Retro pink lifeguard tower (22 Dec 2026)

- Reference: the pink retro beach lifeguard tower drawing (pink stilted tower
  with X-braced legs, railed deck, pink cabin with a big painted 60, wide
  overhanging roof, tall mast and open stairs with pink railings).
- Placement (`mobility/integration.js`, `decorateRiviera`, lifeguard block): the
  same `lifeguard` roof rect (x 16..28, z -488..-476) and the same solid 4.8
  roof, so physics, the roof pad list, the `LIDO LIFEGUARD TOWER` plaque and
  the solid-roof tests are unchanged. The restyle stays inside the 12 x 12
  footprint except the staircase, which runs down the west side (x 16.25..10.85,
  z -483.4..-480.6) onto open flat sand (terrain height 0) between the tower
  and the medallion / Lido marquee.
- Parts: four pink legs (`#f29dbe`, 0.5 square, 4.8 high) at x 17.2 and 26.8,
  z -486.8 and -477.2, with X cross-braces (`#ffc4da`, r 0.13) on all four
  faces; a tiled pink deck slab (11.8 x 0.22 x 11.6 at y 4.69, top 4.8) with a
  pale rim (`#ffc4da`); deck railings 1.05 high all round (posts 0.13 square
  with pink ball caps, top rail `#ff9cc4` at y 5.8, mid rail at y 5.32) with a
  2.8-wide stair opening on the west side (z -483.4..-480.6); a pink cabin
  (`#f29dbe`, 7.0 x 1.7 x 8.4, centre 22 / 5.65 / -482, y 4.8..6.5) with pale
  corner trim and roof band (`#ffc4da`), a cyan window strip (`#a9f4ff`,
  2.9 x 0.62, centred x 20.15) and sill on the north wall's west half, three
  dark-pink panel grooves on the west wall (z -481.8, -480.4, -479.0), and two
  `60` numeral plates (`#3d3552` on `#f29dbe`, 3.4 x 0.85 at y 5.6, sized for
  the engine's 4:1 sign textures so the digits keep their shape): one facing
  north on the cabin's east half (x 23.5, z -477.71, span x 21.8..25.2; on the
  right when seen from the plaza) with two thin vent lines above it (y 6.15 and
  6.28, 3.0 wide), one facing west on the south half of the west wall
  (x 18.41, z -484.3, span z -486.0..-482.6, turned -PI/2) beside the stairs; a wide pink shade roof
  (`#e77fa8`, 8.6 x 0.2 x 9.6 at y 6.78, top 6.88) with a pale fascia (`#ffc4da`)
  and bright pink rim tubes (`#ff9cc4`) at y 6.84; a tall mast (`#e07ea6`,
  r 0.06..0.09, y 4.8..9.7) at the west-front edge of the roof (x 18.1,
  z -479.6) with a small yard arm at y 9.05, a warm lamp ball at y 9.77 and a
  beacon (`#ffe9a8`) at y 9.83; an open staircase of 10 treads (`#ffc4da`,
  run 0.54, rise 0.48, 2.84 wide) on two stringers (`#e07ea6`) from the deck
  edge at x 16.25 down to the sand at y 0 (x 10.85), with pink railings on
  both sides (posts every second step, top and mid rails, newel posts with
  ball caps at the foot).
- Removed: the old purple legs (`#8b79a8`), the tiled pink box with cyan
  strip, the `#b8f2e8` roof slab, the dark `LIDO` top sign plate and the pink
  top ball. The glazed strip is now the cabin's cyan window and the tower
  carries the painted `60` numerals like the reference.
- Tests: new section 2w-lifeguard in `tests/rc24-controls-unit.cjs` checks the
  old look is gone, the new legs, braces, deck, rails, stairs, 60 plates
  (both found in SIGNS with their facing), roof, mast and beacon, that the
  4.8 solid roof, the 12 x 12 footprint and physics are unchanged, that the
  stair foot lands on flat open sand west of the tower, and the README and doc
  text. README and this doc are updated. Checked with a local box and plane
  preview from the plaza and the beach; the 3D park was not viewed.

## Carry the board on foot: hold K + L for two seconds (22 Dec 2026)

- Keys: K and L were unused (not in rideKeys, the walk keys, Mob.KEYMAP, the
  manual keys or the inspector keys), so both are free for the new hold.
- Hold: press and hold K and L together on the coast (quay room) for 2000 ms
  (`stepOff.ms` in `interface.js`). The readout `#step-off` shows the progress
  ("Step off · hold K + L · 1.2 / 2.0 s" while riding, "Mount" on foot, with a
  thin bar on `--p`). Releasing either key cancels the hold, and the hold must
  be pressed again after it fires. While riding the hold steps her off the
  board (`rideToggle` → `explorer.endQuayRide`). On foot on the quay the hold
  mounts the board again when the normal mount rules pass (x 25.20 and over,
  not blocked); otherwise the usual "Mount on the wide eastern coast" hint
  shows. B still mounts and dismounts. In the Freeride Pier ride the same
  K + L hold leaves the ride and returns her to the atelier (same as B).
- Carried board (`makeCarry` in `mobility/integration.js`): the low-detail
  board of the selected hoverboard (scale 0.47) is a dynamic child of Fiji's
  actor root at x 0.27, y 0.79, z 0.07 with rotation [-0.11, PI, PI/2]: the
  board stands on its edge along her right side (about y 0.50..1.08), the deck
  faces out and the nose points forward and tilts up a little. `update(t,
  speed, still)` adds a small walk bob and swing (none in reduced motion);
  `dispose()` removes it from the actor.
- Pose (`models.js` `fiji().animate(t, speed, still, carry)`): a carry mix
  blends in the hold. The right arm rotates out 0.56 rad and forward -0.06
  with a small hold wobble over the board, the torso leans -0.055 rad and the
  head tips 0.03 rad; the left arm, legs, head sway and torso bob keep the
  normal walk cycle. `resetRidePose()` clears the carry mix and the torso roll.
- Explorer (`explorer.js`): `liftCarry()` in `endQuayRide()` puts the board
  under her arm right after `ride.dispose()` and `resetRidePose()`, before
  `hooks.ride(null)`; `dropCarry()` in `startQuayRide()` puts it back under
  her feet; `isCarrying()` reports the state; `setRoom` clears it, so the
  board goes back to its workstation when she leaves the room. She walks,
  turns, drags the camera, interacts and uses E normally while carrying. The
  frame loop calls `actor.animate(clock, walkSpeed, reduced(), !!carry)` and
  `carry.update(clock, walkSpeed, reduced())`.
- Interface (`interface.js`, `index.html`, `mobility/mobility.css`): the
  collapsible ride panel (`mob-hud-toggle` icon → `#mobility-hud`) gets
  `#mob-help`: "Hold K + L for 2 seconds to step off the board: Fiji walks
  normally with it under her arm at her side. Hold K + L for 2 seconds on the
  eastern coast to mount again." The ride controls guide (`mob-tip-toggle`)
  ends with the same K + L note, the quay walking hint reads "W A S D / scroll
  to walk · B ride on eastern coast · hold K + L for 2 seconds to mount" (plus
  "· board carried at her side" while carrying), the dismount toast reads
  "Stepped off · <board> carried under her arm", and the Instruction Manual
  explains the bind. `#step-off` uses the same pink CRT panel style. The main
  key handlers call `stepOffKey(k, true)` on keydown and `stepOffKey(k, false)`
  on keyup; blur clears the hold.
- Tests: section 2w-carry in `tests/rc24-controls-unit.cjs` checks K and L
  are free and never reach the ride or walk key maps, the 2000 ms hold, the
  carried board model (Moonmilk and Thornscript), the arm hold pose, the
  explorer lift and drop hooks, the panel and guide text, the CSS and the
  README and doc text. `tests/mobility-ui-unit.cjs` checks the guide and
  walking hint text. Checked with a local triangle preview from the front, the
  side and behind; the 3D park was not viewed.

## Secret rooms inside the four magnet wall hotels (22 Dec 2026)

The freeride camera sits about 13 park units behind and 8 above the board, so
a magnet wall climb can swing the lens through a solid tower shell. Instead
of an empty tile box, the inside of the four Dream District climb towers is
now a finished secret room to find. Moon Basin Apartments keeps its walkable
lobby and is not changed; Vesper Arc has no building.

- **Decor (`decorateDreams`).** A new `towerInterior(cl,w,bld,pal)` helper,
  called at the end of each `C.skyClimbs` iteration, builds the inside of
  Signal Spire, Pirate TV, Slush House and Dreampunk Relay in park units.
  Each room gets four wall linings (0.16 thick, inner faces 0.18 inside the
  shell), a floor slab at y 3.12 over the lobby band, a ceiling slab at
  y `h - .98` under the roof trim, baseboards and a neon seam along the long
  inner walls. The outer tile shell, base band, roof trim, windows, roofs,
  magnetic walls, colliders and routes are unchanged. No `texture:'tile'`
  box and no `G.art` plane is added, so the billboard cabinet checks and the
  35 painted planes stay as they were.
- **Signal Spire (pirate radio attic).** Transmitter coil with three neon
  rings and a `TRANSMITTER · DO NOT TOUCH` plate; on-air booth desk with
  three CRTs, microphone, a sleeping station cat with a `z Z z` sign, DJ
  chair, `ON AIR` lamp and `SIGNALWAVE 88.8 FM · PIRATE RADIO · ON AIR`;
  mixtape vault shelf (5 rows of tapes), a big vinyl disc and
  `MIXTAPE VAULT · 88.8`; DJ nap bed, pillow, blanket and lava lamp with
  `NO SLEEP TILL SEND-OFF · RADIO OR BUST`; giant retro radio
  (`KEEP THE SIGNAL ALIVE · REQUEST LINE 88.8`), boombox and tape stack;
  coffee counter, coffee machine and five mugs (`COFFEE = SIGNAL · FUEL THE
  FREQUENCY`); pendant lamps and end plates `STUDIO B` and `NO ENTRY`.
- **Pirate TV (tiny TV studio).** News desk with a small CRT, mugs and cue
  cards, tripod camera with a red tally light, `ON AIR` lamp and
  `PIRATE TV 24H · THE BREAKWATER BROADCAST`; a back-wall rack of 12 CRT
  screens (3 rows of 4) with `PLEASE STAND BY · WE WILL BE RIGHT BACK`; the
  `PRINCESS · LIVE ON PIRATE TV` poster; green room couch, cushions, rug,
  popcorn bowl and a small TV facing it (`QUIET ON SET · (UNLESS IT IS
  FUNNY)`); prop crates, a giant TV remote with 12 buttons and
  `LOST & FOUND · PROPS · WIGS · ALIENS`; three master control racks with
  LEDs, a stool and a `24H` neon; end plates `STUDIO A` and `EXIT →`.
- **Slush House (Slushwave melt bar).** Counter with three slushie machines
  (tanks, domes, taps), four cups with straws, a giant slushie mascot cup
  and `SLUSHWAVE MELT BAR · PINK · ORANGE · MINT`; a flamingo float in a
  small pool, a rubber ring and three pastel pool rings on the wall
  (`NO DIVING · (NO WATER EITHER)`); two loungers, a side table with a
  slushie cup and a striped parasol (`MELT GARDEN CAFE · TAKE A SIP · STAY
  A WHILE`); a popsicle chest with five popsicles and snowflake crosses
  (`BRAIN FREEZE CLUB · MEMBERS ONLY`); a `WET FLOOR` A-frame, mop, bucket
  and slush puddles (`CAUTION: SLUSH ZONE · WATCH YOUR STEP`); a cup pyramid
  and `SLUSH HOUSE · SLUSHWAVE FOREVER`; end plates `EMPLOYEES ONLY · (SHHH
  · IT IS A SECRET)` and `EXIT → · MIND THE PUDDLES`; pendant lamps and
  pastel slush clouds under the ceiling.
- **Dreampunk Relay (dream sorting station).** Three dream pods with
  pillows, sleepers, canopies and `z Z z` signs
  (`DREAMPUNK RELAY · ALL DREAMS FORWARDED · 24H`); a big switchboard
  panel with 32 jacks and 7 patch cables, a console desk with three CRTs and
  an operator chair (`DREAM LINE · OPERATOR ON DUTY`); dream mail
  pigeonholes (4 rows of 5 parcels), a sorting cart and
  `DREAMS IN → DREAMS OUT · SORTED WHILE YOU SLEEP`; the `NIGHTCALL LOUNGE`
  with sofa, phone table, a giant hourglass and a floor lamp
  (`PLEASE HOLD THE LINE`); a staff canteen with a glowing vending machine,
  table, cup and two stools (`RELAY STAFF ONLY · (AND LOST DREAMERS)`); end
  plates `DREAM RELAY · NO DAYDREAMING ON DUTY` and `END OF THE LINE
  · ...OR IS IT?`; pendant lamps and four hanging dream orbs.
- **Signs.** Every room sign is a plain `G.sign` plate with string colours
  and a cardinal turn: facade-wall plates use `+PI/2` on the east towers and
  `-PI/2` on Slush House, back-wall plates the opposite way, end plates 0
  (south) or `PI` (north), and the `WET FLOOR` board faces the room. Sign
  text is two lines of at most 24 characters so it fits the 256 x 64 sign
  canvas.
- **Coverage.** Section 2w-rooms of `tests/rc24-controls-unit.cjs` builds the
  park with the recording `G` stub and checks, for each of the four towers,
  at least 60 non-tile boxes inside the tower interior, tall and floor-level
  pieces, at least 12 glowing signs with cardinal turns, at least 4 signs on
  the inner facade wall at the correct rotation, every expected text, and
  the README and doc text. The rooms were checked with a local triangle
  preview rendered from inside each tower (painter's algorithm, the game
  uses a depth buffer); the 3D park was not viewed.

## Board underglow, float lift, slope tilt and GARDEN gaps (22 Dec 2026)

- **Underglow (`boardUnderglow` in `mobility/integration.js`).** Every ride now
  has a light under the board. The pieces are emissive meshes with `glow: 1`
  in a dynamic group under the board pivot, scaled 0.47 like the shell: two
  flat halo ovals (opacity .26 and .40, radius 1 scaled to .86 x 1.84 and
  .62 x 1.56 local units) that spill past the deck edges, two thin rail strips
  along the underside edges (x +-0.36, length 2.1) and five oval pods along
  the centre line at z -1.10, -0.55, 0, 0.55 and 1.10. Each piece is its own
  dynamic joint with a `tint`, so the light follows flips, spins, grabs and
  the new slope tilt. Physics, `hoverHeight` values and the foundry meshes are
  unchanged.
- **Moonmilk: pastel rainbow cycle.** Every piece tint is
  `clamp(s + .18 * cos(TAU * (h + o)), .50, .98)` for the red, green and blue
  offsets `o = 0, 1/3, 2/3`, so every channel stays between 0.50 and 0.98 and
  the colours stay pastel and never go dark. The base hue is
  `h = t * MOON_CYCLE` with `MOON_CYCLE = .13` (one full rainbow in about
  7.7 s). The two halos use s .52 and .56, the strips .74 and the five pods
  .78 with hue offsets `i * .15`, so several pastel colours show at once and
  flow along the board. Reduced motion holds `h = 0`.
- **Thornscript: static phosphorescent green.** Every piece shares the fixed
  tint `THORN_GLOW = [.56, 1, .34]` (bright acid green, close to the board's
  own `#d7ff9c` glow and `#d8ffa2` trail) and never changes with time.
- **Higher float.** `RIDE_HOVER_LIFT = .15` park units (about 0.06 m in the
  park) raises the ride board and rider in `pose()`:
  `base.p[1] = (sim.y + RIDE_HOVER_LIFT) * S`. Physics keys, `hoverHeight`
  values and the lab tuning are unchanged.
- **Slope tilt.** In `pose()` the deck now follows the ground. On a grounded,
  non-wall, non-rail run in the park the forward slope is
  `sin(sim.yaw) * tr.slopeX + cos(sim.yaw) * tr.slopeZ` from
  `C.terrain(sim.x, sim.z)`; the target tilt is `atan(clamp(slope, -.85, .85))`
  and the pivot pitch becomes `-(sim.spin + sim.pitch + boardTilt)`, so the
  nose goes up on a climb and down on a decline. In the air the target is
  `atan2(sim.vy, horizontal speed + 1.5)` clamped to +-0.6, so the nose follows
  the flight path. Walls and rails keep their own pose (the rail already
  pitches from velocity), the quay stays level, and the tilt is eased with
  `1 - exp(-6 * dt)` (snapped in reduced motion).
- **GARDEN on the large Melt Garden billboard.** In `mgCompose`
  (`mobility/sign-art.js`) the word keeps its letter height (`pxG` and `stG`
  are computed as before) but the gap is now `gapG = .72` (was .16) and the
  width budget is `W * .90` (was `W * .60`), with `gapR: gapG` passed to
  `mgWave`. The word spans about 839 of 1024 px instead of 465, so the pink
  lotus on the left and the crystal lotus on the right close over the outer
  letters. Nothing else on the board is changed.
- **Coverage.** Section 2w-glow of `tests/rc24-controls-unit.cjs` checks the
  billboard source, the glow pieces on both boards, the pastel range, the
  colour cycle, the still frame, the static green, the lift and the up and
  down tilt on a real slope. The 3D park was not viewed.

## Lido Sunwheel launch, untimed wheel split and the Vanity Split high score (22 Dec 2026)

- **The wheel.** The spinning wheel on the checkered Lido dance floor at Lido Nacre beach (park x 0, z -460, outer ring radius 4.8) now launches the rider. `parkTerrain` in `mobility/integration.js` marks the disc (radius 4.4) with `wheel:true`, and `terrainAt` in `mobility/hoverboard-physics.js` keeps the flag. A new transparent group `dyn.spinner` (eight spokes, a hub and eight tip balls) sits on the sunburst medallion and whirls while a rider is launched (`sunwheelHeat`).
- **The launch.** `beginWheel` in `mobility/hoverboard-physics.js` fires when a grounded rider is on the wheel, not in a flex, with `airLock <= 0` and past `wheelCool`. It sets `vy = sqrt(2 * gravity * wheelHeight)` (`wheelHeight: 7`), lifts `airLock` to 0.2 s and pushes `wheel-launch`. While `s.wheel` is set the spin runs at `wheelSpinRate` (13 rad/s) into `wheelYaw` (added to the ride pose), and holding W adds forward thrust along her heading (24 m/s^2, cap `wheelThrustMax` 30 m/s) without spending hover bursts. Landing pushes `wheel-land` and sets a 1.2 s `wheelCooldown`. Walls, rails, rim cartwheels and a fall end the wheel spin.
- **The one untimed Vanity Split.** V is allowed during `s.wheel` with no trick window. `finishFlex` marks that split `wheel: true` with 0 points, does not change `flexClean` or `flexBest`, and does not add a scoring combo entry; `bailFlex` does not change `flexBest` on the wheel either. The host skips the live countdown in `drawFlexReadout` while `sim.wheel` is set, adds no frozen readout on a wheel `flex-exit`, shows `VANITY SPLIT · WHEEL SPLIT · NO TIMER · NO RECORD` and never opens the chrome 2000 readout. Normal splits keep every timer and the `SECONDS` readout.
- **High scores panel.** `index.html` has a native collapsible `<details id="mob-scores">` inside `#mobility-hud` with `<summary>High scores</summary>` and **Vanity Split · longest hold** (`#mob-flex-best`). `noteFlexBest` / `rideHUD` in `interface.js` record only a clean, non-wheel split whose `ms` beats the stored best; the value is saved under `angelmech.mobility.flexBest`. `mobility/mobility.css` styles the section.
- **Coverage.** Section 2w-sunwheel of `tests/rc24-controls-unit.cjs` checks the launch, the spin rate, the W propulsion and cap, the untimed wheel split (no points, no best time, no clean count), the cooldown, host notices, the missing live and frozen countdown on the ride overlay, and the panel markup. `tests/mobility-ui-unit.cjs` checks the High scores value, that a wheel split and a fallen split never replace it. The 3D park was not viewed.

## Readable Pirate TV ad, stretched Lido images on both faces, flipped Opal Pavilion sign (22 Dec 2026)

- **Pirate TV ad text (`tvAdLayer`, `mobility/sign-art.js`).** The billboard is 24 x 12 in the park, so the small ad lines were unreadable. The ad now keeps only large elements: `PIRATE TV` and `PRINCESS` in the same liquid-chrome blackletter at the same positions, `NO SIGNAL AFTER 3AM` fitted with `fitTracked(c,'NO SIGNAL AFTER 3AM',SANS,700,W*.90,70,.10,44)` at about 70 px on the 1024-wide board (was 30 px) on the wider `neonBar`, and a larger `24H` badge (box 15% x 12.5% of the board, `800` mono text at 8.6% of the board height, about 44 px; was 27 px). The tiny `PIRATE TV  ·  BROADCAST FROM THE BREAKWATER` (18 px) and `スラッシュウェイブ` (21 px) lines are removed from the ad layer; the blue error screen (`tvBlueLayer`) and the 16 s `TV_PERIOD` loop are unchanged.
- **Lido images stretched edge to edge (`lidoImgLayer` / `lidoDrawImage`, `mobility/sign-art.js`).** The three 736 x 736 images now draw as `c.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,0,0,W,H)`: full screen, no letterbox and no side smear, deliberately distorted. `lidoDrawImage` runs a distorted-signal pass on the same 12 Hz step and the same loop timing (`LD_PERIOD = 34`, `LD_T` unchanged): two frame bands skew sideways (tracking skew), a bright tracking bar rolls down the frame at `t * .23`, red and cyan chroma ghosts and tinted edge gradients split off the sides, up to six wider tear rows per step replace the old three thin ones, occasional static strips and `tvMicro` dust the frame. `lidoMelt` and the sign underlay are unchanged.
- **Both faces of the Lido board (`mobility/integration.js`, `decorateRiviera`).** Next to the east-facing plane `bb(lx0,ly0,lz0,14,7,'lido-nacre',Math.PI/2)` the board now has a west back face `bb(lx0-.7,ly0,lz0,14,7,'lido-nacre',-Math.PI/2)` at x -46.2, with the existing 0.55 x 7.4 x 14.4 tile cabinet at x -45.85 between the two planes. The west face gets its own pink top and cyan bottom tubes at x -46.3 and its own two corner beacons (phases 1.3 and 2.6). `buildCourse` now places 36 painted planes (29 boards, 7 double-sided).
- **Opal Pavilion sign flipped (`mobility/integration.js`, `decorateRiviera`).** Same style, size and parts as the pier-edge sign: 16 x 8 board on two posts, turned tile cabinet, under-brace, pink and cyan tubes, two corner beacons, all turned with `orot`. It moves from the west seaward corner (x 28, z -518.2) to the east side of the pavilion at the seaward corner of the pier: `const ox=94,oz=-510.8,oy=6.1,orot=-Math.PI/2+.25,ow=16,oh=8`. The 0.25 rad turn is kept: the face looks west and 0.25 rad north (about 14 degrees), toward the pavilion from the corner of the pier. The board corners stay inside the beach and park (`x 92.0..96.0`, `z -518.55..-503.05`), the posts reach y -1.2 into the wet sand (terrain height about -0.11 and -0.40 there), and the older west-side placement and the pavilion north-face assembly stay removed. Physics is unchanged.
- **Coverage.** The new section 2w-lido2 of `tests/rc24-controls-unit.cjs` checks the stretched draw call (no letterbox, no side smear), the distorted-signal pass strings, the unchanged loop timing, both planes and the back-face tubes and beacons, and README/doc text. The updated 2w broadcast billboard, 2w-lido and 2w-opalsign sections check the readable ad copy (no tiny lines in `tvAdLayer`), the 36 planes and the new corner placement, rotation, footprint and cabinet. The 3D park and the 3D signs were not viewed; the canvas art runs in the local headless Chrome harness only where noted before.

## Taller lifeguard tower, ground light bloom and K + L in the Freeride Pier (22 Dec 2026)

- **Taller lifeguard tower.** `lifeguardRoof.height` in
  `mobility/rooftop-course.js` rises from 4.8 to 6.8 on the same x 16..28,
  z -488..-476 rect, so `RooftopCourse.terrain(17, -487)` reports a 6.8 solid
  roof. The retro pink tower block in `decorateRiviera`
  (`mobility/integration.js`) keeps every part but re-proportions it with
  `dy = lg.height`: two tiers of X cross-braces on all four leg faces (lower
  tier y 0.45..mid - 0.12, upper tier mid + 0.12..dy - 0.55, mid = dy / 2),
  the railed deck slab at y 6.8, a cabin 7.0 x 2.0 x 8.4 (cyan window strip at
  y dy + 1.26, sill at dy + 0.88, both `60` plates at dy + 0.95 = 7.75, vent
  lines at dy + 1.66 and dy + 1.80), the shade roof at dy + 2.28 with rim
  tubes at dy + 2.34, a mast 5.7 long from the deck to y 12.5 with the yard
  arm at dy + 4.95, lamp at dy + 5.77 and beacon at dy + 5.83, and a longer,
  gentler open west staircase: 10 treads, run 7.0 (x 16.25 to 9.25), rise
  0.68 per step, still landing on flat open sand. Sections 2w-lifeguard and
  the Dream District roof-height list of `tests/rc24-controls-unit.cjs` check
  the 6.8 solid roof and the new parts.
- **Board light: bloom, dispersion, inner glow.** In 3D (`boardUnderglow`)
  three extra wide, faint stacked bloom ovals (opacity .055, .085, .12, radius
  x 1.24 / 1.06 / .92 and z 2.46 / 2.18 / 1.98 local units), a two-disc
  dispersion fringe (pink-shifted at +.085 x and cyan-shifted at -.085 x,
  opacity .15 / .17) and two hot inner-glow discs (radius .30 x .62 and
  .17 x .36, opacity .5 / .66) sit at local y -0.258 to -0.206, at or below
  the -0.19 line under the deck, so no glow piece ever sits on top of the
  board. Moonmilk tints every piece with the pastel rainbow cycle and pulses
  the outer bloom and inner core; Thornscript stays static phosphorescent
  green.
- **Ground reflection pool, dispersion and UFO beam (`paint`, 2D overlay).**
  The ground pool is still drawn at the terrain height under the board. It is
  now a stack: six low-alpha bloom rings (radii 3.3 to 1.72, alpha .022 to
  .06, lavender and cyan), three dispersion-fringe rings (cyan, pink and
  lilac, shifted sideways and down by 0.06 / 0.03 of the pool width), core
  rings (lavender, cyan, pink, warm and two bright inner-glow cores) and the
  two lateral pink/cyan smear blobs, each drawn twice for a softer edge. The
  pool fades by `fade = 1 - .36 * alt` as she rises. In the air (`alt > .02`)
  a subtle three-layer cone (lavender .05, cyan .075, white-pink .095 alpha,
  scaled by altitude) runs from under the board (`y + RIDE_HOVER_LIFT - .14`)
  down to the ground pool, like a soft UFO beam. `boardHull()` projects the
  board box (`x +-0.21`, `y -0.26..0.15`, `z +-0.62` in the pivot frame, with
  the base yaw, wall tilt, pivot spin / trick yaw / roll, overhead lift, grab
  back and flex pose) to screen space, and `clipBoardLight()` clips the whole
  ground pass with `clip("evenodd")` against the viewport and that hull, so
  the light never paints on top of the board.
- **K + L in the Freeride Pier.** `stepOffReady()` now accepts
  `state.room === "quay"` or (`state.room === "freeride"` while
  `explorer.isRiding()`), so holding K + L for two seconds while riding in the
  Freeride Pier leaves the ride: `rideToggle()` returns to Coonglove & Glass
  with the toast "Stepped off · <board> back at Coonglove & Glass" (the same
  place B goes there). On the coast nothing changes: step off, walk with the
  board under her arm, hold again on the eastern coast to mount. The
  collapsible ride panel `#mob-help` and the Instruction Manual explain the
  Freeride Pier hold.
- **Coverage.** Section 2w-carry of `tests/rc24-controls-unit.cjs` now runs
  the real step-off closure with stub timers, readout and toggle: one key
  alone does nothing, the hold fires after 2 s on the coast, releasing a key
  cancels it, the hold mounts on foot in the quay, fires in the Freeride Pier
  ride and stays idle there when she is not riding. Section 2m checks the new
  ground-light layers, the board silhouette clip and the beam in the air. The
  3D park and the light were not viewed; the work was checked with the node
  tests and source review only.

## Dolphins leap from a new spot each time (22 Dec 2026)

- **Hashed leap spots (`leapAt` in `mobility/integration.js`).** Each dolphin
  keeps its 26 base sites as anchors (`d.base`). Every new leap calls
  `leapAt(d, cycIdx, leap)` once, keyed by dolphin, cycle and leap number, and
  hashes six values from those three numbers: the heading turns up to 1.1 rad
  (about 31 degrees) around the base heading, the takeoff shifts up to 4.2
  units along and 4.8 across the base direction, the jump length varies by
  +-17 percent, the apex by +-14 percent and the body size by +-9 percent.
  `startY`, `landY` and `peak` are recomputed from the real terrain at the new
  takeoff and landing, with `peak` at least 3.6.
- **Safety and splashes.** `leapClear` rejects a candidate that leaves the park
  bounds (half a unit margin) or scrapes the terrain (clearance below 1.0
  unit along the arc). Up to five smaller variations are tried, then the base
  leap is used. When a leap is accepted, the two splash groups
  (`splashIn`, `splashOut`) move to the new takeoff and landing at the real
  surface height, and the dolphin fields (`x`, `z`, `dx`, `dz`, `travel`,
  `apex`, `size`, `startY`, `landY`, `peak`) hold that leap until the next
  one. The pink hashes, the pastel pink body and the hot pink tint are
  unchanged, and reduced motion still holds one fixed pose per dolphin.
- **Tests.** Section 2w-dreams of `tests/rc24-controls-unit.cjs` checks that
  the next cycle of the same dolphin is a new hashed spot (not the old repeat
  assertion), that each dolphin leaps from at least 4 different takeoff spots,
  headings and landings over three minutes, and that every varied leap stays
  in the park, clears the terrain by 0.9 or more, starts and lands on real
  terrain and keeps its foam on the water surface. README and this doc are
  updated. The 3D park was not viewed.
## Opal Pavilion sign animation and opal ball aura (23 Dec 2026)

- **OPAL PAVILION sign animation.** The corner sign at (94, 6.1, -510.8) keeps
  its 16 x 8 board, turned tile cabinet, posts, pink and cyan tubes and two
  corner beacons. A new dynamic group (`dyn.opalSign` in `decorateRiviera`,
  turned by the same `orot = -Math.PI/2 + .25`) adds two soft pastel bloom bars
  behind the tubes (`#ff9fe3` top, `#8fe6ff` bottom), a faint `#e7d2ff` glow
  halo behind the board and a warm `#ffe9a8` gem above the top centre. The
  bars fade in and out, the gem pulses in size and the bars, halo and gem cycle
  pastel tint with time and mood.
- **Opal ball aura.** The little warm opal ball on top of the floating pavilion
  dome (`pcx, 17.15, pcz`, centre of `riv.pavilion`) now gives off a pastel
  aura in its own dynamic group (`dyn.opal`): three faint halo shells (radii
  1.15, 1.7 and 2.25) breathe, fade and cycle pastel tint; two tilted orbits of
  glow beads (10 beads at radius 1.9 and 6 beads at radius 2.45) circle the
  ball in opposite directions; and seven small rising wisps lift off the
  ball in a slow swirl, growing, fading and changing pastel tint as they climb. All aura
  pieces are translucent glow nodes and sit inside the pavilion bounds.
- **Reduced motion.** With `still` set, the sign bloom bars, halo and gem and
  the opal ball shells, wisps and bead orbits hold one fixed pose and colour.
- **Tests.** The Riviera section of `tests/rc24-controls-unit.cjs` checks the
  new nodes, that the sign animation and the aura move with time, and that
  reduced motion holds them still. README and this doc are updated. The 3D
  park was not viewed.
## Board tilt refinement and ground reflection (23 Dec 2026)

- **Slope tilt (`mobility/integration.js`, `pose`).** The deck follows the ground
  with nose pitch and side roll. On steep hills the nose pitch clamp rose from
  0.85 to 1.15, so the steepest hills pitch further than the old 0.70 rad limit.
  A new `boardRoll` banks the deck into the cross slope (clamp 0.62). The tilt
  rate is now `7 + 11 * steepness + 6 * driftBlend` (was a flat 6), so on steep
  ground and while carving the deck reaches the new angle faster. In the air it
  eases toward the flight path at rate 9 with a 0.78 clamp.
- **Carving lean (`mobility/hoverboard-physics.js`).** The lean target adds up
  to 0.14 * steepness * speed on steep ground and 0.12 in a Moonball carve (cap
  0.96), and the lean rate is now `8 + 11 * driftBlend + 7 * steepness * speed +
  5` for a Moonball carve. A carve therefore banks harder and reacts faster than
  a plain turn.
- **Faded board glow (`boardUnderglow`).** The board keeps only a small faint
  gradient around its underside: five stacked ovals that fade out to translucent
  at the rim (opacity 0.014 to 0.06) and two tiny inner discs (0.09 and 0.13).
  The old rail strips, pods, fringe, halo and bright core discs are gone, so no
  rectangular piece sits under the deck.
- **Ground reflection (ride overlay).** The rectangular UFO beam and the hard
  ring around the board are gone. The reflection pool is anchored on the ground
  and smoothed in time (`Math.exp(-pdt/.17)`), so it trails the board and does
  not move rigidly with it. It is drawn as a ground-plane ellipse (`ctx.ellipse`)
  from four projected ground points around the anchor, so it follows the real
  ground surface on hills and never follows the board tilt or roll. Colours are
  full saturation and deeper than before, with alpha up to 0.4 at the core,
  fading out to translucent low-alpha rings at the rim.
- **Tests.** Section 2m of `tests/rc24-controls-unit.cjs` checks the saturated
  reflection, its translucent rim, its presence while airborne and the removed
  beam. Section 2w-glow checks the 7 faint underglow pieces, the steeper pitch on
  the steepest hill, the faster response, the cross-slope roll and the stronger,
  faster carving lean. README and this doc are updated. The 3D park was not
  viewed.
## Living Spectrum board light, tall lifeguard tower and cleaner Opal Pavilion sign (23 Dec 2026)

- **Living Spectrum palette.** From the Chromatic Resonance note, the board light
  uses the Living Spectrum (arcade / high energy): ROSE #FF83B9, PEACH #FFB77B,
  CUSTARD #FFF3A0, MINT #8BF5BD, SKY #7CDBFF, LILAC #A6A0FF and ORCHID #E4A1FF.
  In `mobility/integration.js` the `LIVING` table holds these seven colours and
  `living(u)` blends between neighbours.
- **Board underglow.** The Moonmilk pieces keep their count (5 soft ovals and 2
  inner discs), positions below local y -0.19, low opacities and outline; only
  the colours change: they cycle through the seven Living Spectrum colours.
  Thornscript keeps its static phosphorescent green.
- **Ground reflection rings.** The ring stack, opacities, ground-plane ellipse
  and time lag are unchanged. The ring colours now come from the Living Spectrum
  table (`LS`, hues 334, 27, 52, 148, 196, 244 and 283) and cycle with time
  around the pool, so several spectrum colours glow on the ground at once.
- **Opal Pavilion sign.** The three little balls on top of the corner sign (the
  two corner beacons and the warm gem) are removed. The board, cabinet, posts,
  pink and cyan tubes, bloom bars and glow halo stay.
- **Lifeguard tower.** `lifeguardRoof.height` rose from 6.8 to 21.0 (about 3.1
  times as tall). The tower now has thicker pink legs with four tiers of X
  cross-braces on each face, cyan light bars on the legs, a tiled mid landing
  at 10.5 with a cyan light belt, a cyan light belt under the deck, a taller
  pink cabin with two cyan window strips, a taller mast (8.0) with a lamp and
  beacon, and a longer west staircase (run 11.0, 16 steps) onto the sand. The
  solid roof keeps the same 12 x 12 rect.
- **Tests.** Sections 2m, 2w-glow, 2w-opalsign and 2w-lifeguard of
  `tests/rc24-controls-unit.cjs` check the palette, the cycling rings, the
  removed sign balls and the 21.0 tower. README and this doc are updated. The
  3D park was not viewed.
## Ground spin through a hard landing, ride check and board light clip (23 Dec 2026)

- **Ride check against the pre-tilt snapshot.** I compared the current build with
  `angelboard-protolab/AngelMech-Fiji-Build-0.002-RC24`. In `labTuning` only the
  new flex, wheel and rim keys were added, `tapCarveMinSpeed` went 6 to 5,
  `reverseDoubleSpeed` 13 to 27.78 and `reverseTapMaxSpeed` (new) 5; every turn,
  grip, drift, spin, landing and buff value is the same, and section 2d pins all
  of them. Test drives on `P.flat` (straight coast, plain W+A and W+D turns,
  ground C 180, Q hop landing, Q jump with air C 180 and Space brace) and on the
  park terrain give the same numbers in both builds. Two inputs differ by design:
  S+A carve keeps more speed now and W+S polarity lock scrubs more.
- **Why it felt slower on the park.** Both effects also happen in the snapshot.
  A turn held in the air lands the board at an angle to the flight path (up to
  1.05 rad is still a clean landing), and grip then pulls the velocity round to
  the new heading; from the freestyle start this drops 33.0 to 23.1 m/s in 0.3 s
  in both builds. On flat ground the same turn only loses about 1.5 m/s in 0.5 s.
  A hard landing also bounced off the hover spring on the up-ramp: on the real
  park from the freestyle start (W 2.5 s, Q, air C 180, Space brace) the landing
  is PERFECT and the 180 starts landing-synced, then 0.15 s later the spring hit
  the floor clamp and threw her off the deck; the old `!s.grounded` cancel in the
  ground spin released the spin at that moment, so she got no trick buff and her
  speed stayed at about 30 m/s.
- **Ground spin through a bounce (`mobility/hoverboard-physics.js`).** A ground
  spin is no longer ended by `!s.grounded`; it runs until its progress reaches 1.
  During a ground spin the board is held at `nt.height + hoverHeight` with the
  surface velocity when it would sink below hover height, so a hard landing is
  caught softly instead of sinking to the floor clamp and rebounding. The spin
  still ends on a deliberate input: S, Q, F, G, a digit trick, overhead, R,
  E/latch, a carve, a retro or a wall guide, and an early Space hop on the
  ground. Space in the air only braces a landing, and a lock (`spin-lock`) needs
  the board on the ground. Result on the same park run: PERFECT landing, spin
  enters landing-synced, one bounce at the ramp lip while the spin keeps going,
  spin exits clean with retention 0.90 and the trick buff, and speed goes 30.3 to
  38.1 m/s after 0.5 s and 49.2 m/s after 1.5 s. A soft hop landing
  (33.2 to 50.3 m/s) is unchanged.
- **Board light clip (`mobility/integration.js`).** The 2D ground pool is cut
  out of the board with `clipBoardLight()` / `boardHull()`. The old hull was a
  fixed box (`x ±.21, y -.26...15, z ±.62`) with a different rotation order and
  no wheel yaw: it was narrower and shorter than the real deck (so the pool drew
  over the nose, tail and rails) and about twice as thick, so when the deck
  pitched or rolled it cut a rotated rectangular slab in the pool. `hullPts` in
  `create()` now holds every vertex of `F.mesh(id,'low')` at shell scale .47.
  `boardHull()` projects all of them through the same chain as `pose()` (pivot:
  spin, pitch, board tilt, trick and overhead yaw, roll, lift, grab back;
  Vanity Split move and rotation; tilt: wall tilt plus board roll; base: yaw
  with ground spin, retro, latch and wheel yaw, then the lift position), takes
  the screen convex hull and pads it one pixel outward, so the pool never bleeds
  onto the board edge. Checked on Moonmilk from the ride camera: the clip hole
  is 1.05 to 1.06 times the board silhouette area at level, pitched and rolled,
  mid-180 with grab, wall tilt with wheel yaw and Vanity Split poses; all mesh
  vertices are inside it. The old slab left 21 to 786 of 786 mesh points
  outside the hole and its exposed dark area on the ground was 1500 to 4700 px2
  against about 200 px2 now. The 3D underglow discs stay under the deck (local
  y -0.19 or lower) behind the opaque board in the depth-tested WebGL pass.
- **Tests.** Sections 2w-pool and 2w-hull of `tests/rc24-controls-unit.cjs`
  check the landing-synced 180 through the ridge bounce, the buff and the speed
  pickup, the early Space cancel, the clip hull against every mesh vertex, the
  tight hull area and the removed box clip. README and this doc are updated. The
  3D park was not viewed.

## Efficiency pass: renderer, board outline clip and live billboards (23 Dec 2026)

Profiled the running park two ways: a Node harness with a mock WebGL context
(`course.animate`, `renderer.draw`, ride overlay paint, physics step) and the real
page in headless Chrome (ANGLE D3D11 on an NVIDIA GTX 1660 Ti, 960 x 540, 15 s
ride from the Moonmilk freestyle pad at `motion: 'full'`). The 26 dolphins, the
52 splash rings, the 14 Hz repaint beat, the physics and the tuning values are
unchanged.

- **`engine.js` WebGL draw.** The paint pass called `multiply`, `multiply(local)`
  and a fresh sky matrix for every part (`local()` also built a rotation array),
  and the coast depth sort rebuilt those matrices inside every comparison.
  `multiplyInto` and `localInto` now write the same float values into one stored
  `part.world` matrix per part and two scratch matrices; the sort uses one
  scratch matrix and one view direction per frame; the sky matrix is a constant
  with only its translation column updated. `art()` stores its 2D context
  (`cv._g`) and `paintArt` reuses it instead of calling `getContext` on every
  repaint. Draw order, uniforms and matrix values are identical to the old pass.
- **`mobility/integration.js` board hull.** `boardHull()` called `r3` three
  times and `toView` / `toScreen` for every hull vertex (about 786 vertices and
  about 6,000 small arrays per frame). The pivot rotation, the roll, the yaw and
  the camera rows are now multiplied once per frame into one 3 x 3 matrix and
  one offset; each vertex is a scalar product that writes into a reused point
  (`hullPool`). The new chain matches the old one to 3.5e-11 px over 50,000
  random poses. The convex hull, the one pixel outward pad and the clip call are
  the same.
- **`mobility/sign-art.js` live boards.** `SIG_CACHE` kept a single entry; the
  two Signalwave boards (`signalwave-spire-billboard`, `signalwave-monolith-billboard`)
  alternate variants on every beat, so each call rebuilt all seven static
  layers (title, girl background, girl, space, the two full frames, ad layers)
  for the other variant: 8.50 / 8.44 ms per repaint, about 17 ms per beat. It is
  now a small Map keyed by size and variant (at most four entries), built once
  per variant: 0.18 / 0.16 ms per repaint, about 0.4 ms per beat. Nightcall's
  static lettering (neon, brush, bar, tracked) and frame border are baked once
  per board size in `ncLayers()` as two transparent canvases and blitted each
  frame; the tunnel rays, the two red smears and the Dream Line photo slide stay
  live. Painted canvas compared before/after at eight times: 99.9 % of the
  differing pixels are within 1 to 3 / 255, at most 21 / 255 on 31 pixels (alpha
  rounding of the glows).
- **Numbers (before -> after).** Headless Chrome, clean page without counters,
  15 s ride, two runs each: render-frame avg 12.08 / 10.65 -> 6.30 / 6.91 ms; p50
  13.40 / 12.70 -> 3.00 / 3.90 ms; p90 25.20 / 19.90 -> 14.40 / 14.20 ms; p95
  29.60 / 23.10 -> 18.10 / 18.70 ms; frames over 8 ms 165 / 171 -> 110 / 135
  (mean 20.7 / 18.2 -> 14.4 / 13.5 ms). Node mock: `renderer.draw` 1.46-1.51 ->
  0.91-0.95 ms per frame, V8 scavenges over 4000 draws 338 -> 180, ride overlay
  heap churn 88.9 -> 46.9 kB per frame. Billboard repaint (Chrome, 14 Hz):
  Signalwave 8.50 / 8.44 -> 0.18 / 0.16 ms, Nightcall 3.39 -> 1.92 ms (median
  2.70 -> 1.20 ms). Still frame before vs after: 8 pixels differ (max 6 / 255,
  the overlay text).
- **Tests.** `tests/rc24-controls-unit.cjs` 52 PASS; arcade-claw (3),
  coastal-symphony (5), mobility-ui (1), rhythm-audio (1), rc22-geometry (4),
  cg-view (3), cg001 (2), expansion (23) all exit 0; `angelboard-protolab`
  `npm test` exits 0. README and this doc are updated. Verified headless only;
  the 3D park was not viewed in an interactive window.
- **Cursorus Internetics cursor (23 Dec 2026).** The default pointer is the
  exact Cursorus Internetics arrow from the supplied "Micro-Organisms of the
  2000s" poster. The cutout is `assets/ui/cursorus-interneticus.png` (63 × 89
  RGBA, trimmed with a 1 px clear margin): the poster pixels keep their blue
  gradient, stepped outline and pale bubbly interior; the white paper and label
  are removed with a flood-filled silhouette, edge alpha ramp and white-matte
  removal, and the pale interior stays opaque. `assets/ui/cursorus-cursor-20.png`
  is the 20 × 20 native fallback with hotspot (2, 0). `cursor.js` draws the
  63 × 89 sprite with `imageSmoothingEnabled=false` at the original 20 px pointer
  height (tip at local 6.5, 1, scaled with the pointer) and adds a bounded trail
  of at most 64 glossy icy-blue bubbles (24% with a pale pink-violet rim) that
  wobble, rise, fade and pop, with a small idle bubble every 200–360 ms. The old
  chromatic microterminal arrow, CRT fill, stars and sparkle afterglow remain in
  `chromatic` mode and scale and fade with the same cursor settings. `memory.js`
  adds `cursor:"cursorus"`, `cursorSize:100` and `cursorTransparency:0` to the
  defaults, accepts saved `chromatic`, and clamps saved size to 50–150% and
  transparency to 0–50% in steps of 5. `interface.js` writes
  `frame.dataset.cursor`, `frame.dataset.cursorSize` and
  `frame.dataset.cursorTransparency`; Settings → Cursor has the select plus a
  live preview image with options "Cursorus Internetics · bubble trail" and
  "Chromatic microterminal · old", then a Cursor size slider (50–150%, default
  100%) and a Cursor transparency slider (0–50%, default 0%) with percent value
  text. The sliders update the preview size and opacity, the live pointer and
  the saved preferences; the pointer opacity floor is 50%. `disc.css` uses
  `cursorus-cursor-20.png 2 0` for the native pointer by default and switches to
  `chromatic-cursor.svg 2 2` under `[data-cursor=chromatic]`; the active canvas
  pointer still sets `cursor:none`, and reduced motion still disables the custom
  pointer and trail. Checked in the local Chromium browser at 526 × 730 (WebGL
  renderer): the cutout PNG on a dark plate, Settings row, preview image and both
  sliders, saved preference values, new cursor and bubble trail in the playable
  scene, old arrow and sparkles after switching, modal dialog top-layer canvas,
  reduced-motion native fallback and blur cleanup. Measured on the canvas at
  1.25× device scale: Cursorus at 100% size and 0% transparency was 24 canvas
  pixels tall (16 wide, max alpha 255); at 150% size and 50% transparency it was
  36 tall (25 wide, max alpha 128); at 50% size and 50% transparency it was 12
  tall (9 wide, max alpha 128). The old chromatic arrow measured 22 × 22 canvas
  pixels at 100% size and 0% transparency. Not checked: other screen sizes, full
  story play and pointer capture by hand.

- **Motel Nacre roof billboard neon flicker (23 Dec 2026).** The yellow
  brush-script `Motel` neon on the Motel Nacre roof billboard
  (`motel-nacre-retrowave`, both faces on one shared canvas) now flickers every
  so often, as asked. `sign-art.js` adds an optional `power` value (default 1)
  to `neon()`: it scales each glow, stroke and core layer by `power` and scales
  the glow blur by `.25 + .75 * power`, so `power = 1` is byte-for-byte the old
  look and lower values dim the tube and its halo. `MOTEL_STEPS` is an 11-step
  sputter of 1.10 s total: `.09 s @ .4`, `.09 s @ 1`, `.08 s @ .16`,
  `.10 s @ .9`, `.08 s @ .25`, `.14 s @ .1`, `.09 s @ .85`, `.08 s @ .3`,
  `.11 s @ .95`, `.08 s @ .18`, `.16 s @ 1`. `MOTEL_FLICKER` places one burst
  in each cycle of 5.6, 6.9, 6.1, 7.8, 6.4, 8.3, 5.9 and 7.2 s (54.2 s loop),
  so the bursts start at 3.80, 10.09, 15.58, 24.27, 30.06, 39.25, 44.54 and
  51.13 s. `motelPower(t, still)` returns 1 outside a burst and when `still` is
  true, so the reduced-motion frame is fully lit. Only the `Motel` call on the
  roof board passes `power`; the chrome `NACRE`, cyan bar, title copy, frame,
  forecourt pylon and east-wall plaque keep their static look. In
  `mobility/integration.js`, `decorateRiviera.animate` now calls
  `G.paintArt('motel-nacre-retrowave', 0, true)` in the still branch and
  `G.paintArt('motel-nacre-retrowave', t, false)` inside the 14 Hz repaint
  block; `dyn.motelLast` starts at -100 so the first live frame paints.
  `tests/rc24-controls-unit.cjs` adds the roof board to the live-board order and
  checks the flicker schedule, call site, paint hooks and docs. Frames at
  t = 1.0, 3.83, 4.03, 4.28 and 4.78 s were rendered through
  `NacreSignArt.paint` into a local Chromium canvas at 1024 × 512 and viewed;
  the lit, dipping, nearly out, dim and recovered states differ only in the
  yellow `Motel` neon and its glow. The board was not viewed in the 3D park or
  played in the full game. All nine project tests and `angelboard-protolab`
  `npm test` pass.

- **Raccoon pet reaction (23 Dec 2026).** Greeting either raccoon or clicking
  its head now pets it, as asked: the eyes become a white `^ . ^` anime happy
  face and rainbow CRT sparkles twinkle around the raccoon for 3.4 s.
  `models.js` builds the shared raccoon with two dynamic eye joints: `eyes`
  holds the original round white highlights (`G.ball(eyes, k*.10, .478, .495,
  .014, .016, .011, "#fff2ed", 5, 3, light)`) and starts visible; `eyesHappy`
  starts hidden and holds two angled white lashes per eye (`G.box(eyesHappy,
  k*.10 + side*.0115, .482, .506, .033, .0075, .011, "#fff2ed", {glow:.7})`,
  `lash.r[2] = -side*.73`) so each eye reads as a small upward `^` on the dark
  mask. The sparkles are back on the first cyan-glow version, as preferred:
  `raccoonStarTexture()` builds one 96 × 96 alpha canvas shared by all nine
  dynamic planes. It is a four-point star with a pale cyan shadow and outer glow
  (`shadowColor = "rgba(124,219,255,.95)"`, `shadowBlur = 11`, fill `#7cdbff`),
  a scrolling-style rainbow gradient fill from the old cursor palette
  (`#ff83b9`, `#ffb77b`, `#fff3a0`, `#8bf5bd`, `#7cdbff`, `#a6a0ff`, `#e4a1ff`),
  fine dark scanlines (`rgba(25,34,64,.24)`), pale scanlines
  (`rgba(235,255,255,.22)`), a white sweep (`#efffff99`) and a thin white edge
  (`rgba(241,255,255,.72)`). Nine `G.neonPlane(p, x, y, z, size, size,
  "raccoon-crt-star", tex)` planes sit around the head and tail, hidden at
  first, and are listed on `p.sparkles`. In `explorer.js`, `focus(o)` sets
  `petAt = clock` for `raccoon` and `roofRaccoon`, and `PET_TIME = 3.4`; each
  frame while `clock - petAt` is in `[0, 3.4)` it swaps `animal.eyes.visible`
  and `animal.eyesHappy.visible`, sets `canvas.dataset.raccoonPet` to `happy`
  or `calm`, turns the sparkles toward the camera with yaw/pitch billboarding,
  and twinkles each one on its own 0.95–1.50 s cycle using a
  `sin(pi*cycle)^.65` envelope for scale `.3 + .85*tw`, opacity `.1 + .9*tw`
  and a small drift. `hitRaccoonHead(clientX, clientY)` projects the raccoon's
  head center (local `[0, .465, .29]` under the animal's yaw and scale) and a
  point one head radius `.25*s` to its right; a pointerdown within `1.06`
  screen radii of the center, on a `pointerdown` that would already start a
  world drag, sets `petAt = clock` and `data-raccoon-pet = "happy"` without
  opening dialogue. Reduced motion (`still`) shows the same happy eyes and nine
  sparkles at fixed `.8` scale and `.95` opacity with no twinkle; after 3.4 s
  the round eyes and quiet state return. `tests/rc24-controls-unit.cjs` checks
  the model joints, lash geometry, single cyan-glow sparkle sprite and planes,
  explorer timer, eye swap, reduced-motion hold, head hit test and docs.
  Viewed in the local browser at 526 × 730 (saved card near the Coastal Alley
  raccoon): clicking the raccoon head and using Greet both set
  `data-raccoon-pet="happy"` and showed the `^ . ^` eyes and sparkles in the
  scene. A local Chromium model harness rendered calm round eyes, the petting
  face with the cyan-glow rainbow CRT sparkles, and the reduced-motion still
  face and sparkles. The rooftop raccoon, other screen sizes and full story
  play were not viewed. All nine project tests and `angelboard-protolab`
  `npm test` pass.

## Q tap hop, rail magnet reach, walk-in lifeguard house and Venice bowls sign (23 Dec 2026)

- **Quick Q tap jumps a little lower; holding Q keeps the height.** In
  `mobility/integration.js` `labTuning` (Moonmilk) gets `boostTapSpeed: 10.35`
  and `boostTapHold: .12` next to `boostSpeed: 10.9`. In
  `mobility/hoverboard-physics.js`, the Q press applies `boostTapSpeed` (plus the
  corner bonus when ready) and stores `qRestore = boostSpeed - boostTapSpeed`
  (0.55 m/s) and `qHold = 0`. While Q stays held in the air, `qHold` adds `dt`;
  at 0.12 s the 0.55 m/s is added to `vy` and `qRestore` clears. Releasing Q
  before 0.12 s clears `qRestore`, so a very quick tap keeps only the lower
  launch. `qRestore` and `qHold` reset on landing and on state creation. Q burn,
  sustained lift, air-lift conversion and corrections are unchanged. Measured on
  flat ground: one-frame Q tap rises 3.02 m (old 3.35 m); 0.2 s Q hold rises
  5.51 m (old 5.58 m), within 7 cm of the current height.
- **Wider rail magnetism.** `railReach` in `labTuning` goes from 1.18 to 1.30 m
  for Moonmilk, and Thornscript's override from 1.28 to 1.42 m. Moonmilk's
  `transferReach` (airborne rail transfer after a wall/rail exit or over 0.1 s
  of air) goes from 2.7 to 3.0 m, so a jump still catches rails more easily. The
  Sky Rail Q-tap catches from z 44, 70 and 110 still reach the Melt Garden sky
  bridge and transfer onto the Slush House roof rail; the misses from the hill
  foot and the east and cable lines stay misses. No rail geometry, rail
  speed/drag, latch combo or wall capture value changed.
- **Hollow, taller pink lifeguard cabin.** `lifeguardRoof` in
  `mobility/rooftop-course.js` keeps the same 12 × 12 rect and 21.0 solid roof
  height and adds `cabin: {w: 8.0, d: 8.2, h: 5.7, wall: .32, floor: .18,
  doorW: 2.1, doorH: 4.75, doorX: -1.8, bench: .78}` in course units. At park
  scale (.42 m per course unit) the inside is 7.36 × 7.56 × 5.52, about
  3.1 × 3.2 × 2.3 m clear height, and the open doorway is 2.1 × 4.75, about
  0.9 × 2.0 m, so Fiji (about 1.9 m tall) fits. In `decorateRiviera` the old
  solid 7.2 × 8.6 × 2.4 box is replaced by a tiled floor, four hollow walls with
  a split north wall and a real open doorway on its west half, a header above
  it, pale corner trims, panel grooves and waist rails, a door frame with a cyan
  transom light, and two pink door leaves swung open against the wall. Inside,
  a bench (0.78 deep) sits along the back wall, a small ceiling lamp hangs in the
  front-right, and a cyan strip lights the inside back wall; the middle floor
  stays clear. Two cyan framed windows sit on the east wall, one wide cyan window
  on the south wall, and the `60` plates move up with the taller walls: north
  right side at (cx + 1.75, dy + 2.82, nz + .03) and west at (wx - .09,
  dy + 2.82, cz - 2.3), still 3.4 × .85 for the 4:1 sign textures, with two vent
  slots above the north plate. The flat slab roof and rim tubes are replaced by
  a shallow hipped roof: a wide overhanging soffit (cw/2 + 1.1 by cd/2 + 1.0,
  about 10.2 × 10.2), eave at dy + ch + .17, ridge at dy + ch + 1.08, ridge half
  length `ez - ex * .55`, four sloped pink faces, pink hip ribs and eave beams,
  with pale fascia underneath. The mast moves up with the roof: its base stays
  at the west-front deck edge, its top reaches dy + 10.5 (31.5 course units from
  the ground), with the yard arm at dy + 9.1, lamp ball at dy + 10.35 and beacon
  at dy + 10.42. Legs, cross-braces, mid landing, deck, railing and the long west
  staircase are unchanged. Viewed in a local WebGL overlay of the actual course
  from the plaza side and closer straight-on: the taller pink cabin, open double
  doorway with visible tiled floor and interior cyan light, 60 plates, windows,
  hipped roof and mast all showed. Walking inside was checked by dimensions and
  source only, because there is no on-foot mode in the Riviera yet.
- **Venice bowls sign restyled like the Venice Beach Skate Park photo.** The old
  tiny purple `VENICE BOWLS` pole plate at z −132.5 in `buildCourse` is replaced
  by two gray metal posts with concrete feet and a tall weathered white metal
  panel (2.2 × 4.4 course units, 0.14 thick) with pale top and bottom trim. The
  panel face is a new `venice-bowls-sign` painter in `mobility/sign-art.js`
  (512 × 1024, opaque canvas) shown on a `G.art` plane turned Math.PI to face the
  pools, with a plain `G.sign` fallback if art is missing. The painted sign keeps
  the text VENICE BOWLS as two large green lines, plus green `SKATE PARK`,
  `FUNDED BY QUIMBY FUNDS` with double rules, a city seal ring with shield, dark
  green `269`, a green wave mark with `We make LA a better place`, and rows of
  green park print (Mayor, Council Member, Department of Recreation and Parks,
  City of Los Angeles, commissioners and general manager). On top it adds the
  photo's graffiti and stickers: weathered metal streaks, edge shading and bolts;
  a blue spray loop with overspray and drips on the middle-left; black marker
  tags, zigzags, loops and crossed slashes over the middle and lower half; a
  red-orange spray block at bottom right with a black tag over it; a large black
  bubble `V` with pale outline and `VENICE`; a black `SK8 PARK` sticker; and
  stickers including red `GULF DOOM`, white `DTLA 81`, black `NO AGE`, yellow
  `SK8`, black `NOPE 269`, `VENICE LOCALS`, orange `SEKA SKATE`, `LA 96`, a pale
  skull, black `DONT · BLINK / AND DRIVE`, `VNC`, green `SK8 LA`, and `LOCAL ONLY`.
  The text VENICE BOWLS stays readable at the top. Viewed in a painted sign
  preview in the local browser; the 3D placement of the sign was checked by tests
  only, not viewed in the park ride.
- **Tests and docs.** `tests/rc24-controls-unit.cjs` checks the new Q tap/hold
  parameters and measured heights, the wider rail and transfer reaches, the Sky
  Rail catches, the hollow cabin dimensions and doorway fit, the hipped roof and
  mast, the painted sign registration/plane/panel/art text, and the README/doc
  text. All nine project tests and `angelboard-protolab` `npm test` pass.
- **Reverse spins (23 Dec 2026).** Ground C 180 and X 360 now also start while
  she is reversing when reverse speed is at least `spinMinSpeed` (10.5 m/s for
  Moonmilk, 7.5 m/s default), so a fast double-tap reverse can spin. C 180
  rotates velocity by 180° and leaves reverse, so she rides forward along the
  new heading. X 360 keeps the reverse direction, keeps her facing backward
  relative to motion, restores fast reverse and continues at reverse speed.
  Holding S through a reverse spin does not cancel it; pressing S after release,
  or W, Q, a trick, carve, latch or hop, still cancels the spin. Slow reverse
  is denied with `REVERSE SPEED <spinMinSpeed>`. `tests/rc24-controls-unit.cjs`
  checks fast and slow reverse starts, C 180 and X 360 exits, held S and
  restored fast reverse. All nine project tests and `angelboard-protolab`
  `npm test` pass.
- **Floor screen looks (23 Dec 2026).** Visual-only terrain aesthetic for the Freeride Pier deck. `mobility/terrain-screen.js` registers `window.TerrainScreen` with nine looks: Original deck, Black Water, Static Choir, Prism Tear, Chroma Ripple, Bitrot Tide, Blue Hour, Angelwire and Velvet Static. `mobility/integration.js` maps one live, seamless 1024 x 1024 canvas over the deck triangles (`floor|terrain`, `TERRAIN_SCREEN_UV {s:1/160,ou:.5,ov:1.37}`, `glow:.22`, white vertices); terrain physics, pools, ramps, pads and rails are unchanged. `engine.js` adds `floorTexture(id,draw,opt)` and `paintFloor(id,t,still)`, `worldUV` batching, LINEAR / REPEAT upload and live re-upload for `floor|` keys, shader kind 7 with authored colours (no lighting or interior tint), and 32 x 32 grid sampling from the live canvas in the software renderer. `Mob.init` stores `state.mobility.terrainLook` (default `black-water`; unknown values fall back), and `Mob.terrainLooks`, `Mob.setTerrainLook` and `Mob.terrainLook` expose the display names and the live look. The corner panel has a `Floor screen` select (`#mob-floor`, hidden on the quay) and riding on the pier with `T cycles` looks, with a `Floor screen - <name>` toast; both save the memory card. `animate()` repaints at about 9 Hz (`.11 s`), repaints on the next frame after a look change, and holds one frame for `educed motion` (reduced motion) or Original deck. The looks: Original deck (pastel pavers restated as a still tile), Black Water (navy black, blue and violet currents with rare green, swell every 74 s), Static Choir (blue-grey static, huge pixel lettering, wingding-like glyph rows and poetic captions changing about every 20 s), Prism Tear (rainbow CRT bands warped into waves and weave, ~100 s colour cycle, tear every 63 s), Chroma Ripple (black field, green / hot magenta / lavender glow bands, contour ripples and chevron moire, surge every 79 s), Bitrot Tide (steel-blue block mosaic, pale data bays and black corruption holes, ~96 s tide, surge every 71 s), Blue Hour (bonus cobalt CRT with dark cloud distortion and VCR-style pixel words REWIND, DREAM, ANGEL, MEMORY, STILL, LOSS and SIGNAL), Angelwire (indigo black with electric filament wires, hot cores, halo arcs and green threads) and Velvet Static (violet velvet currents, magenta / lavender edges, ripple contours and green traces). No look prints the words CRT TV EFFECT. `tests/rc24-controls-unit.cjs` checks the registry and names, the Black Water default and fallback, engine and deck wiring, the 9 Hz throttle, look-change and still frames, the selector and T key, and these notes.

## Riviera sign tweaks, floor screen on ramps and walls, CRT HUD skin (24 Dec 2026)

- **Motel Nacre east plaque.** The east wall plaque (`motel-nacre-side`) is
  smaller: 7.6 × 3.8 course units instead of 9.6 × 4.8, on an 8.1 × 4.1 × 0.6
  tile cabinet at `x m.x1 − 1.2`, `y 3.82`, `z mz + 12.3`, still turned
  `Math.PI / 2` to face east from the park. The art plane is at `x m.x1 − .85`
  just proud of the cabinet. On the 6.5-high tile body (east face
  `m.x1 − 1.5`, wall z `−389..−351`): art top 5.72, bottom 1.92, cabinet 5.87
  to 1.77; 2.9 from the north wall end, 0.78 below the tile wall top and 1.16
  below the 6.88 roof underside. On the east wall the view from the park has
  north (+z) on the left, so moving the centre from `mz + 10` to `mz + 12.3`
  and lowering it from 5.4 to 3.82 moves the plaque down and to the left.
  Checked by `tests/rc24-controls-unit.cjs` and a preview screenshot.
- **Venice bowls: two matching signs hung in front of their posts.** A helper
  `buildBowlSign(sx, sz, facing)` in `buildCourse` builds both signs with a
  board of `sw 2.9`, `sh 5.8` course units (0.812 × 1.624 m, a tiny bit larger
  than the 2.7 × 5.4 pair) on the same 512 × 1024 `venice-bowls-sign` art, and
  two gray posts at `sx ± 2.7 * .32` (= ±.864) that have not moved: `postZ = sz − facing * .19`,
  `postH = 3.46` m, 14 cm thick, on the same 52 cm feet. The white panel, the
  top and bottom rails and the painted design plane now hang just in front of
  the post faces (`postFace = postZ * SCALE + facing * .07`): the panel centre
  is `postFace + facing * (.02 + .0196)` m, the design plane sits 30.4 mm in
  front of the panel centre (7 cm in front of the post faces), and the board
  centre is at `syM = 3.50` m, 4 cm above the post tops (3.46 m). So the board
  spans y 2.688..4.312 m, the posts reach about the centre height of the sign,
  never touch the painted side, and their upper part is only seen from behind
  the board. The north sign at the bowls entry (`z −132.5`) faces north (0)
  toward arriving riders; the second matching south sign (`z −252`) faces south
  (`Math.PI`) the other way and straddles the lane centre. The `G.sign`
  fallback is turned the same way. Checked from both sides in the preview.
- **Floor screen on ramps and magnet walls.** `TERRAIN_CURVE_UV`
  (`s 1/160, ou .5, ov 1.37, u 'x', v 'z'`) maps the curved magnet wall strips
  with the same world X/Z canvas as the deck, continuous at the wall foot.
  `TERRAIN_WALL_UV` (`s 1/32, ou .5, ov 1.37, u 'z', v 'y'`) maps the vertical
  wall facade and the ramp side triangles, and `TERRAIN_RAMP_UV`
  (`s 1/32, ou .5, ov 1.37, u 'x', v 'y'`) maps the ramp risers; ramp slopes
  keep `TERRAIN_SCREEN_UV`. All use `#ffffff`, the `floor|terrain` texture and
  glow .22 while the screen is on. Engine `batch()` now resolves `uAxis` and
  `vAxis` from `worldUV.u` / `worldUV.v` (default X and Z) with `uS` / `vS`
  (`su` / `sv` fall back to `s`), so one live canvas covers floor, ramps and
  walls. The ramp lip (`#ffe0a7`) and four guide lines (`#d7beea`), the curved
  wall rib beams (`#9ff1e2`) and the wall top tube (`#bdf8e8`) are unchanged
  separate beams; the test compares their counts with the screen paint on and
  off. `tests/rc24-controls-unit.cjs` checks 2048 curved wall triangles, 22
  facade and ramp-side triangles, 10 ramp riser triangles, the deck UVs and
  the four beam colours; preview screenshots show the screen paint on the
  Moonspire ramp and Signal Spire wall.
- **CRT HUD, title, panels and field map skin.** `disc.css` gets one appended
  section (ride panel CSS in `mobility/mobility.css` is untouched) with tokens
  shared with the ride panels: `--crt-ink #33102e`, `--crt-deep #240d28`,
  `--crt-edge #ffe8da`, `--crt-bar #4a1638`, `--crt-tint` (the 140deg pink →
  orange → yellow gradient), `--crt-glass` (scanlines, glare and the tint),
  `--crt-glow`, `--crt-sheen`, `@keyframes crtSheen` (8 s sweep) and
  `@keyframes crtGlow`. The Fiji player card (`.idplate`) and location plate
  (`.placeplate`) use CRT glass with dark plum ink, a dark zone chip and a
  cream avatar edge; the Inventory / Journal / Ⅱ buttons (`.menu-tools`),
  walk hint (`.move-tip`), interaction prompt (`.interact`), cycle button
  (`#cycle`), gate hint (`#gate-control-hint`) and minimap bezel (`#minimap`)
  use the same glass, with dark ink kept on hover and focus. The floor screen
  toast (`#toast:not(.friendship-toast)`) is a dark plum CRT strip with a gold
  border and a `▸` marker. On the title screen the cover shade adds scanlines
  and a warm glow, the disc chip (`.disc-label`) and subtitle strip are CRT
  glass, the brand title gets a glow plus pink / gold offset shadows, and the
  menu (`.title-menu`) is a dark CRT frame with a `▸ SELECT` label whose
  highlighted row uses the gradient. Side panels are dark plum CRT screens
  with a tinted gradient head card (journal gold→pink, map orange→pink→gold,
  pause yellow→orange→pink, settings gold→pink→orange, archive and manual
  yellow→orange, inventory orange→pink→gold; inspect and new use the default
  pink→orange→yellow), dark tiles with pink top borders, gradient hover and
  pressed buttons, dark plum fields and selects, warm sliders, and a framed map
  canvas with a gold readout bar and gold ◆ key diamonds. Every panel rule is
  scoped with `#panel:not([data-view=frequency404])` (or
  `#panel[data-view=…]:not([data-view=frequency404])`), so the Frequency 404
  receiver keeps its own look. All new animations hold under `.still` and
  `prefers-reduced-motion: reduce`, and a compact touch layout keeps the
  buttons small on narrow screens.
- **Field map and radar (`fieldmap.js`).** Same API (`layers`, `known`,
  `draw(canvas, state, layer, small)`). CRT pin colours are gold `#ffd36e`
  (visible), mint `#8ff5d2` (hidden), hot orange `#ff9b6e` (buried) and pink
  `#ff8fd0` (remembered). The screen is a deep plum radial glass (`#4a1a3f` →
  `#2a1130` → `#150a20`), with a warm orange minor grid and pink major lines
  every 4 world units, teal `#1d3557` quay water, plum `#3a163c` rooms with
  glowing `#ff7ab5` outlines, orange `#ffb27a` walls, decks `#43214a` /
  `#ff9e8f`, shore `#3a1a34` / `#ffcf9a`, shell `#1f3a55` / `#8fd0ff`, pools
  `#3b5d86`, gold portals, plum roofs `#4a2050` / `#ff9bd0`, the existing rail
  colours, blue bowls, a mint dock, layer-coloured diamonds with cream numbers
  and dark outlines, and a gold Fiji arrow with a pulsing ring. The overlay
  adds scanlines, a glass glare, a slow rolling phosphor bar, a vignette,
  orange / pink corner brackets, a `FIELD MAP · CRT LINK` chip and a `LIVE`
  dot. The big map canvas is drawn once when the panel opens, so its bar and
  `LIVE` dot show the phase captured at that draw; the radar is redrawn as Fiji
  moves, so its bar, pulse, ring and `LIVE` dot animate between frames. The
  pulse, bar, ring and live dot hold still via the `.still` class or
  `prefers-reduced-motion: reduce`. Checked in
  `tests/rc24-controls-unit.cjs` (source checks plus a Node smoke draw of all
  seven rooms × four layers × two sizes) and in preview screenshots of the
  title screen, HUD, toast, minimap, inventory, field map, pause, settings and
  archive panels. README and this doc cover these notes.


## Ride camera bank, far view, Q plasma / W helix tail effects and Level 1 / Level 2 cue panels (24 Dec 2026)

- **Camera bank (lab recreation).** The finished chase camera banks toward the turn
  direction like `angelboard-protolab/lab.js`: `bank = CAMERA_MOTION × clamp(lean, −.65, .65) × .14`
  with `CAMERA_MOTION = .9` (lab: `cam.bank = mix(0, motion*clamp(s.lean,-.65,.65)*.14, ease)`).
  `engine.js` `camera(eye, aim, aspect, fov, roll)` rotates the right and up axes around the
  view axis (`x' = x·cos + y·sin`, `y' = y·cos − x·sin`); both the WebGL and Software `draw`
  paths pass `opt.roll || 0` and `project()` takes an optional roll. `explorer.js` reads the
  third value from `ride.camera()`, eases it (`dt*12`), and passes `roll` to `render.draw` and
  `ride.paint`. `paint()` rotates its `x` / `y` basis the same way, so the wake, ambient
  plasma, sparks, bowl guides, dive arrows, tail effects and speed veil stay aligned with the
  world while the view banks.
- **Far camera toggle.** A separate switch panel sits at the far left next to the bottom
  Controls panel: `.mob-bottom-tools` holds `#mob-tip-toggle` and the new `#mob-cam-toggle`
  (`Camera` / `Camera · Far`, `aria-pressed`, saved as `state.mobility.camera` `'near'` |
  `'far'`). In far mode `camera()` multiplies the chase distance by 2.1, the lift by 1.85,
  the lead by 1.7, the lean side shift by 1.55, and deep bowls pull back 1 + deep·.35 more
  and lift 1.6×. The near view is unchanged.
- **Q plasma burst.** `emitQPlasma()` fires from the board tail on every `boost` event (Q
  thrust, Q at the lit lip, and Q vaults off a wall or rail): 26 particles (36 on a corner
  launch or vault, 1.3× power). Moonmilk palette `qHues [186, 326, 52, 138]` (cyan, pink,
  yellow, neon green); Thornscript `[84, 104, 124, 142, 156]` (phosphorescent chartreuse
  green of Lance's board). Particles start 0.32 × S behind the tail, fan sideways, rise and slow (speed 1.0–3.1 × S, sideways ±2.3 × S, life 0.32–0.74 s). Drawn in `paint()` as a wide soft streak plus a thin bright core streak, a small head glow and a hot core dot; the layers keep the mixed hues vivid instead of washing out to white.
- **W helix sparkles.** `emitHelix()` streams two interleaved strands of lavender four-point
  sparkles from the tail while W drives (deck, wall, rail or air burst); the phase follows
  distance travelled (pitch 2.05 m from the tail axis), each particle drifts back and swirls
  with the ring tangent. Moonmilk `helixHues [262, 282, 298]`; Thornscript `[92, 112, 132]`.
  Each sparkle is a small four-point star with a soft halo and a bright dot core (size 0.034–0.068 m, radius 0.13 × S, emitted 0.16 × S behind the tail) so the spiral stays above the bottom cue panels in the close view.
  Both tail effects clear under reduced motion (`clearFX` / `still`).
- **Level 1 · LEARN (beginner cues).** `integration.js` `tutNow()` returns `{id, tag, text,
  sub}` in `status().cue`; `interface.js` `renderRideCues()` shows it in `#cue-tutorial`
  (cool-hue CRT glass). Cues appear only at the right moment: `lip` (`Press Q at the lit
  lip`), `halo` (`Shift + F · Halo spin`), clearance latch from a `CLEARANCE` denial
  (`Press Q for more air`, sub `Halo needs 2.4 m · then Shift + F`), `wait` from an early
  Shift + F (`Wait 0.2 s of air, then Shift + F`), `wall-ready` (`Press E to ride the
  magnetic wall`), `wall-guide` (`Keep E held`), `wall` (climb / descend keys computed from
  the wall side and travel direction; on the Vesper flow wall A climbs and D descends),
  `rail-ready` (`Press E to ride the rail`), `rail` (`E holds the grind · Q vaults`),
  `ramp` (`Hold W to launch speed` when a ramp approach is below `cornerMinSpeed` 14.5 m/s),
  `moonloop` (`Press F · Moonloop`) and `deck` (`S + A/D carves · C for 180°`, sub `S + A/D holds the deck · C 180 needs 10.5 m/s`, for 3.6 s
  after a roof landing). Tested in Node on the finished course: a 6-frame Space hop reaches
  1.79 m clearance and the halo is denied with `CLEARANCE 2.4 m` → clearance cue; Shift + F
  before 0.2 s of air gives `AIR TIME` → wait cue; W alone on the freestyle ramp reaches
  halo clearance (3.9 m), so the halo cue follows without Q; a Q tap at the lip adds the
  corner bonus; a low-speed Moonspire ramp approach shows the W cue. After 600 s of total
  riding (`state.mobility.rideTime`, saved in the memory card) the panel asks `End tutorial?`
  with `End tutorial` (turns off `prefs.rideTutorial`, saved in the memory card) and
  `Not now` (session snooze); Settings has `Ride tutorial · Level 1 beginner cues`.
- **Level 2 · JUDGE (persistent feed).** `judgeEvent()` pushes feed entries in
  `status().feed` for landing (grade word, CLEAN shown as GOOD, trick names with repeats as
  `×2`, momentum %, points, `COMBO ×N`, multiplier `1.15×`), spin exits, trick drive buff,
  Moonloop, Halo spin, Seraph Sling, numbered tricks and fusions, latch combos, air
  Retrospin, Moonwheel enter / clean exit, Vanity Split enter / clean exit (seconds and
  milliseconds, `ms` and `wheel: false` for the record check) / fall, wall and rail events,
  carve slide / clean exit / countersteer / grip recovery %, flow links, Luxury Combo steps,
  hover bursts and get-up. `status().live` describes the trick or gauge running now (Vanity
  Split timer, Halo / Seraph / air trick percent, spin angle, latch spin, Retrospin,
  Moonwheel, wall / rail distance, countersteer and grip, drive buff, hover bursts).
  `#cue-judge` stays from the start, sits in the same cool-hue glass under `#cue-tutorial`,
  shows an idle line when empty, and its small × (`#cue-judge-close`) hides it for the rest
  of that ride. The clean Vanity Split row gets a gold `NEW RECORD` tag when its `ms`
  equals the stored best (`flexBestMs` / `flexRecordMs`). The feed also carries the rest of the lab judge cards and the finished-only moments: `BOOST` (`CORNER IMPULSE` / `VERTICAL THRUST` with vertical momentum in m/s), `DENIED` (trick name and reason such as `CLEARANCE 2.4 m`, `FUSION WINDOW`, `FINISH CURRENT TRICK`), `SPIN` denials (`NEED SPEED 10.5`, `COOLDOWN`, `LANDING BLOCKED`, so a denied C 180 now explains itself), `ROOFTOP` (`ROOFTOP REACHED · Brake or carve to stay on the deck`), `REVERSE` (`DOUBLE-TAP REVERSE · FAST`), `BRAKE` (`MAGNETIC BRAKE`), `SUNWHEEL` (`SUNWHEEL LAUNCH`), `MOONWHEEL` arming; a fall on the Sunwheel shows `Sunwheel split · no timer` instead of a time. `status().live` adds an airborne `COMBO` line with the trick names, rotation or halo percent and air time in seconds. The open Controls guide is narrowed to the space left of the cue column (`width: min(700px, max(220px, 100vw − 2 · (side margin + 248px)))`) so the two never overlap.
- **Lab comparison.** Moves in the finished ride that are missing from
  `angelboard-protolab`: Moonloop, numbered air tricks 1–6 and 15 fusions, Seraph Sling
  (F + G), Ophanim Retrospin (R), Moonball carve (S + A/D), double-tap fast reverse to
  100 km/h, Magnetic Brake (double-tap S), Polarity lock (W + S), Moonwheel rim spin (E + R)
  and dive, Latch combos (E + C / E + X rail and magnet spins), Vanity Split (V) and the
  untimed Lido Sunwheel wheel split, Luxury Combo, the Riviera / Lido / Seam routes, bowl
  dive arrows and guides. Lab moves changed or gone in the finished ride: Shift + A/D
  powerslide is replaced by the S + A/D Moonball carve, the lab's Z 180 is C for 180 (X is
  360), the lab's HBL-007 names Nacre Reversal / Pearl Pirouette are not shown, and E + Q
  vault is Q vaults off the wall / rail. The lab's wall card keyed climb from
  `surface.side` only; the finished cue uses the finished physics (side and travel), which
  is A climbs on the Vesper flow wall.
- **Checks.** Section 2ac in `tests/rc24-controls-unit.cjs` (camera bank formula and axes,
  far view 2.1× / 1.85×, saved camera and ride time, Q cyan / pink / yellow / green plasma
  and lavender W helix vs Thornscript green, cue timing for lip / halo / clearance /
  air-time / wall / rail / deck / ramp, judge feed rows, live Vanity Split timer, README
  and doc). New checks in `tests/mobility-ui-unit.cjs` cover the Level 1 and Level 2 panels,
  NEW RECORD, the × close and reset, End tutorial? after ten minutes, Not now snooze, the
  tutorial preference, the camera toggle, the cool-hue CSS and the narrowed Controls guide. Section 2ac also checks the Q boost line, a denied C 180 reason, the denied-trick, rooftop, reverse, brake, Sunwheel, Moonwheel-arming, Sunwheel-fall and airborne COMBO rows.

## VACANCY pylon clear of its poles and a duplicate sign at the bowls entry (24 Dec 2026)

- **Forecourt VACANCY pylon (`motel-nacre-pylon`, x 54.6, z −335.8).** The base
  box (1.5 × 2.1 × 1.5) and the two grey poles (`cy(cx, 8.2, pz ± 2.2, .16, .22,
  15.2, 6)`, tops at y 15.8) stay exactly where they were. In the old build one
  pole stood 1.9 units in front of each art face and crossed the middle of the
  sign. Both faces are now separate display units built by the local helper
  `vacancyPylon(cx, pz)` in `decorateRiviera`: a 7.8 × 15.3 × 0.5 tile cabinet
  at `bz = pz ± 2.75` (2.2 pole offset + 0.22 pole foot radius + 0.08 gap +
  0.25 half cabinet), a 7.5 × 15 board (`motel-nacre-pylon`, the same 512 × 1024
  art, a little taller than the old 7 × 14) on the outer face (`bz ± 0.3`),
  amber side tubes at `cx ± 4.0` and a beacon at `sy + 7.75` (y 23.75). The
  unit centre is `sy = 16.0`, 0.2 above the 15.8 pole tops (the poles reach
  48.7% up the board, about its centre), the poles sit inside the board width
  (x = cx, ±0.22 against ±3.75) and the cabinet back face stays 0.08 clear of
  the pole foot. From the north the north unit hides both poles above its
  bottom edge (y 8.35); from the south the south unit does the same. The poles
  show only below the boards (y 0.6..8.35) and from the side. The pylon stays
  12.2 in front of the motel roof edge (`mz + 34.2`); its placement is
  unchanged.
- **Duplicate VACANCY sign at the bowls entry approach.** The same helper
  builds a second, identical double-sided VACANCY pylon at `(24, -128)` on the
  flat Standard deck east of the north Venice bowls sign (0, -132.5): 24 units
  east and 4.5 north of it, on the right of the lane for riders coming south
  from the park. It is 207.8 course units (about 87 m at 0.42 m per course unit)
  in front of the motel pylon — the best-fit spot on the way in, at the gateway
  to the south district and clear of the freestyle kicker lane to the north,
  since the whole park is only about 0.35 km long. Its footprint (x 20..28,
  z -130.75..-125.25) is clear of pools, hills, roofs, ramps, rails, rims and
  posts, and it faces north (rot 0) toward arriving riders. Both faces carry the
  same art; the two amber tubes and beacon per unit add 3 beacons to the
  Riviera set (16 -> 19).
- **Tests.** `tests/rc24-controls-unit.cjs` now expects 40 painted planes (30
  boards; the pylon has 4 planes), checks the 7.5 × 15 faces at y 16.0 on both
  the forecourt pylon and the duplicate, each cabinet at ±2.75, the 15.8 pole
  tops against the 16.0 board centre, the pole-to-board clearance, both flat
  deck footings, the clear duplicate footprint, and the README and doc text.
  README and this doc are updated. Both signs were viewed in local diagnostic
  WebGL renders from the north and south (the boards are fully readable and the
  poles only show below them); the full game ride-through was not played.

## Opal Pavilion colonnade taller, roof higher and sign dome check (24 Dec 2026)

- **Taller pastel colonnade (`mobility/integration.js`, `decorateRiviera`, pavilion
  block).** The 18 pastel columns (14 along the long sides, x 44..77.6 at z -480.5
  and -501.5, and 4 inner ones at x 43.6 and 78.4, z -485 and -497) rose from 8.74
  to 11.14 high and from centre y 6.03 to 7.23. They still stand on the plinth top
  (1.66) and their tops now reach 12.8 (was 10.4). Radii (.42 top, .52 base,
  8 sides), colours and glow are unchanged.
- **Higher walkable roof deck (`mobility/rooftop-course.js`).** `pavilionRoof.height`
  rose from 6.2 to 8.6 and the `Lido pavilion pad` y from 6.2 to 8.6 (same x 42..80,
  z -504..-478 roof rect and x 50..72, z -498..-484 pad), so the solid roof, the
  pad, the roof slab, rim, plaque and support posts drawn from the roof rect in
  `mobility/integration.js`, and a landing on the pavilion all follow the new
  height. No rail or route lands on the pavilion roof. These figures supersede
  the 6.2 roof deck and pad y 6.2 in the dated Nacre Riviera district block
  above; that block stays as a dated log.
- **Floating dome raised (`mobility/integration.js`).** The pastel opal dome roof,
  the inner dome and the gold orb each rose 2.4: wide dome y 13.8 -> 16.2
  (14.6..17.8), inner dome y 13.9 -> 16.3 (14.0..18.6) and gold orb y 17.15 ->
  19.55 (18.75..20.35). The gaps stay as before: 1.2 between the column tops (12.8)
  and the inner dome bottom (14.0), and 0.15 between the inner dome top (18.6) and
  the orb bottom (18.75). The opal ball aura group (`dyn.opal`: 3 halo shells, 7
  wisps, two bead orbits) moved from 17.15 to 19.55, and the pastel prism crystal
  above the pavilion moved from [61, 20.0, -491] to [61, 22.4, -491]. Aura sizes,
  colours and motion are unchanged; reduced motion still holds them still.
- **`OPAL PAVILION` sign dome check (`mobility/sign-art.js`, `opal-pavilion`).** The
  art was always meant to show the opal dome of the pavilion, not a full orb cut
  off: a half-ellipse closed by a flat base. It could read as a cut orb, so the art
  now makes the dome clear. The half-ellipse (dx .76W, dy .46H, dr .24H, rx 1.15 dr,
  flat base at dy + .18 dr) keeps its opal gradient. A bright base rim ring
  (`rgba(255,238,250,.94)` ellipse at the base) seats it. A soft inner lens arc
  (rx * .6 by dr * .6) gives the second opal layer. Five pastel columns under the
  dome (pink, cyan, lavender and cream) carry it down to the horizon behind the sea
  and mountain silhouettes. A full gold finial orb (radius 14, radial gradient
  #fffdf0 to #ffe9a8 to #f0a35c, glow #ffe9a8) floats above its crown, as on the
  real pavilion roof. The old seven tiny columns at the left under the title are
  removed. The title, neon bar, caption, sea, glints, mountains and frame are
  unchanged.
- **Tests.** The Riviera terrain check now expects the pavilion roof at 8.6, the
  2w-opalsign section expects the new pavilion source strings, and the new
  2w-opalraise section in `tests/rc24-controls-unit.cjs` checks the column height
  and centre, the 1.66 stand and 12.8 top, the old dome gaps, the raised dome,
  inner dome and orb, the aura group and prism positions, the 8.6 roof rect and
  pad, a rider dropped over the pavilion (lands on the 8.6 roof) and a ground
  rider at the north face (still blocked), the art source (base rim, inner lens,
  five columns, full gold orb, no old left columns) and the README and doc text.
  README and this doc are updated.
  Checked with local diagnostic WebGL renders of the built course (north-west, east
  and terrace views of the pavilion) and the painted `opal-pavilion` art only; no
  full ride-through and the real game page was not played.

## Brighter movement lines and lighter trick titles (24 Dec 2026)

- Edge wind/speed lines in `paint()` (`mobility/integration.js`, this updates
  the earlier "Ride camera, rumble and edge speed lines" section): the veil
  starts at 2.5 m/s (was 7 m/s) and widens over 20 m/s, with the speed term
  times `FX.intensity` times `CAMERA_MOTION`, rumble 0.55 (was 0.35), boost
  0.4 (was 0.35) and landing pulse 0.25. While `veil > 0.012` the 18 radial
  lines draw in two layers: a wide pale streak (`rgba(190,235,255,...)`, alpha
  0.32 x veil, width (1.5 + 1.3 x veil) x scale, length 0.075 + 0.11 x veil)
  and a bright thin core (`rgba(236,248,255,...)`, alpha 0.20 x veil + 0.5 x
  veil squared, width (0.75 + 0.75 x veil) x scale, length 0.05 + 0.085 x
  veil). Both layers shudder with `tremble = rumble x min(1, speed / 8)` along
  `sin(time x 61.3 + j x 2.3)` and `cos(time x 53.1 + j x 1.7)` by up to
  0.0045 of the canvas, so the shake reads as wind buffeting. No lines draw at
  rest (veil 0).
- Trick title draw (`drawTrickTitle`): the same chrome look with much less work
  per frame.
  - `titleGlyph` builds one baked body sprite per letter variant (300 × 300):
    the three depth layers and the chrome face, drawn with the soft blue glow
    (`em x 0.15` blur) at build time. A normal letter is one `drawImage` with
    no runtime `shadowBlur`. The separate face and side sprites (`titleFace`,
    `titleSide`, built on demand and cached under `set.spin` by
    `titleSpinGlyph`) exist only for the one or two letters that turn in 3D.
  - Turning letters draw a baked glow canvas (from `titleSheenSet`), five side
    layers (was ten) and the squashed face. `titleSheenSet` keeps the four
    gloss panels at half resolution, builds the three tints once and drops
    the mask canvas.
  - `drawTitleSheen` draws only the two strongest of the four gloss panels.
  - Sparkles: `makeTitleSparkles` makes about 14 per letter (was 20). Big
    sparkles glow through a 64 × 64 baked radial sprite (`titleSparkGlow`) and
    small stars cast one core ray, so no sparkle uses `shadowBlur`.
    `titleAnchors` groups the glyphs once per frame instead of a
    `glyphs.filter` for every sparkle.
  - Grain fills in two batched paths (dark speckles `source-over`, light
    speckles `lighter`) instead of one arc fill per speckle. Letter widths are
    measured once per pixel size (the base size and the fitted size) and cached
    on the title. `titleSlots(chars)` is the one spin-slot rule shared by
    `showTrickTitle`, the draw loop and the prewarm queue. Glyphs that turn keep
    their face and side sprites from the same build pass, and once all three
    variants of a `theme|ch` exist `titleSheenSet` releases its shape and tint
    canvases (`base.shape=null;base.tints=null`).
  - Prewarm: `titleWarmStep()` runs from `paint()` while no title is on screen
    and builds the letter sprites for Moonloop, Halo spin, Luxury Combo and
    Vanity Split (plus the turning letters) with a 1.1 ms per-frame budget
    checked after each glyph, so the first trick title does not build dozens of
    canvases in one frame. One new letter build can still take 5-10 ms, so a
    few frames in the first seconds of riding spike; the 1 ms figure is an
    average.
- Measured in the local Chromium 2D canvas harness with Angel Gothic loaded at
  1000 × 700, title frames at 60 Hz. Moonloop title: 2.94 to 1.55-1.82 ms per
  frame average across runs (first frame 45.9 to 5.6-13.7 ms after prewarm
  across runs; 18-38 ms on demand when no prewarm frame ran). Halo title: 2.86
  to 1.34-1.78 ms average across runs, worst frame 3.6-14.7 ms. Luxury Combo
  title on the quay ride (about 12 visible letter sprites per frame): overlay
  3.3-3.7 ms per frame including the luxury ride effects, which alone measure
  2.19 ms per frame without the title, so the title adds about 1.1-1.5 ms per
  frame. Overlay without a title: 1.07 to 0.83-1.17 ms per frame on the
  freestyle ride.
  Per frame with the Moonloop title: `drawImage` 65 to 58, `fill` 229 to 120,
  `stroke` 224 to 171, and no runtime `shadowBlur`. Prewarm itself averaged
  about 1 ms per idle frame with 7-10 frames spiking to 5-10 ms. The Moonloop
  and Halo title frames (early fade-in, mid hold and 1920 × 1080) and
  speed-line frames at 27.8 m/s, 9.8 m/s and at rest were viewed as rendered
  PNGs (early Moonloop fade-in, mid hold and 1920 × 1080, mid Halo spin and mid
  Luxury Combo). The real game page was not played.
- Tests: 2j in `tests/rc24-controls-unit.cjs` now checks the two-layer speed
  lines (pale alpha above 0.16, core alpha above 0.12, 36 or more streaks whose
  moves use the veil stroke colours, none at rest) and the new veil source. The
  chrome title block checks the baked body sprite draws, turning side layers,
  sheen and sparkles, plus source guards: no `shadowBlur` assignment inside
  `drawTrickTitle`, grouped `titleAnchors`, the two-pass grain loop,
  `titleSpinGlyph`, `titleSparkGlow`, `titleWarmStep`, `titleSlots` and the
  released shape and tints. A new block replays the Halo spin, carve and locked
  landing spin chain on the flat quay terrain through the ride's own step and
  draws the full 11-letter Luxury Combo title with the mock canvas. README and
  this doc are updated.

## Pastel orange open decks and gradient pillars (24 Dec 2026)

- Deck slabs (`for(const r of C.roofs)` in `mobility/integration.js`): the seven open
  sky decks (`r.open`: Rooftop deck, Moonspire terrace, Pearl seam shortcut, Moonspire
  overlook, Lantern balcony, Tideglass annex and Tideglass passage shortcut) now pass
  `deckOrange` `#ffe285` as the slab colour instead of `#927b9d`. The slab is one box,
  so its top, edges and underside share the fill. The colour compensates the park's
  exterior grade in `engine.js` (`c*=vec3(1.01,.90,1.11)`), so the top face reads on
  screen as pastel orange (about `#eaba85`) with the `metal` texture and lighting. The
  slab keeps its `{texture:'metal',repeat:[3,5]}`, its grain and panel seam marks, the
  pale rim (`#d8b8cb`, hidden decks `#bc9be6`), the name plaque and the precision pads
  drawn over it.
- Support pillars: on the open decks the old plain `#51495d` posts are replaced by
  `gradPost(x,z,y0,y1)`, one vertex-coloured `G.tri` per post at the same position and
  size (x0 + .7 / x1 - .7, z from z0 + 2 every 13, .20 x .20, y -0.025 to h - 0.275).
  The post is `postBands = 8` stacked rings of four side quads plus a bottom and a top
  cap (204 vertices): lower corners take `deckFoot` `#7dffc8` (pastel teal, about
  `#68a89c` on screen), upper corners take `deckOrange` `#ffe285`, and the ring colours
  step linearly between them. WebGL blends the vertex colours along each band; the
  Canvas 2D fallback, which averages vertex colours per triangle, shows eight smooth
  steps instead of two flat triangle bands. Physics, post colliders and the `SLAB_T`
  ceiling are untouched.
- Kept as before: the Nacre Motel roof, the other building roofs (Lido lifeguard tower,
  Signal Spire, Pirate TV, Slush House, Dreampunk Relay) and the opal pavilion deck are
  not `open`, so they keep the old purple slab `#927b9d` and plain dark posts
  `#51495d` (`roofPost`).
- Tests: section 2x of `tests/rc24-controls-unit.cjs` collects the roof boxes and
  vertex-coloured post triangles during `buildCourse` and checks every roof slab
  colour (open decks `#ffe285`, all seven closed roofs `#927b9d`), the rim colours, the
  gradient post count, positions, height and the interpolated colour of every vertex,
  that each closed roof keeps its plain posts and no gradient post, the plaque and pad
  counts, and the source lines and README and doc text.
- Viewed: local diagnostic WebGL renders of the Rooftop deck (above and from below),
  Moonspire terrace and overlook, Lantern balcony, Tideglass annex, Motel Nacre roof,
  opal pavilion, Slush House terrace and Signal Spire sky deck. The real game page was
  not played.

## Blue floor screen notice and panel opacity (24 Dec 2026)

- **Blue CRT floor screen notice.** `toast(text, kind)` in `interface.js` clears
  `friendship-toast`, `friendship-burst` and `crt-blue`, then adds the kind
  class. `setFloorLook(id)` calls `toast("Floor screen · " + hit[1], "crt-blue")`,
  so the notice shown when Fiji presses T at the park wears the blue CRT glass
  of the ride cue panels (the `#hud` `--cue-*` tokens in `mobility/mobility.css`):
  scanlines, glare, the cyan-to-violet gradient, navy ink `#0c1233`, edge
  `#d8f4ff`, bar `#1b2a78`, the blue glow and a navy `▸` marker. Other notices
  keep the amber strip.
- **Panel opacity.** `:root` in `disc.css` sets `--panel-alpha:.75` (75%).
  `memory.js` adds `panelOpacity:75` to the defaults and clamps the saved value
  to 25..100 in steps of 5. `applyPrefs` writes `--panel-alpha =
  panelOpacity / 100` on `#frame`. The disc skin's opacity rule and a new rule
  at the end of `mobility/mobility.css` (`#mobility-hud`, `#mob-hud-toggle`,
  `#mob-tip-toggle`, `#mob-cam-toggle`, the ride guide and `#step-off`) set
  `opacity:var(--panel-alpha,.75)` on the pink / orange / yellow CRT panels:
  HUD cards, menu and touch pad buttons, hints, prompts, minimap bezel, title
  chips and title menu, side menu panels and the other amber notices. Button
  selectors keep `:not(:disabled)` so `button:disabled{opacity:.43}` still
  applies, and `.title-choice:disabled` keeps `opacity:.5`. The blue floor
  screen notice and the Frequency 404 receiver do not fade; the blue ride cue
  panels joined the same rule in the next pass.
- **Cursor and panels section.** The Settings view puts the Cursor select,
  Cursor size, Cursor transparency and the Panel opacity slider
  (`#opt-panelOpacity`, 25% to 100% in steps of 5, default 75%) in one
  `section.settings-section` with the heading "Cursor and panels" and two help
  lines. `.settings-section` is drawn as a CRT tile with a pink top edge.
- Section "Blue floor screen notice and panel opacity" of
  `tests/rc24-controls-unit.cjs` checks the toast kind call and class reset, the
  blue CSS tokens, the marker, both opacity rules, the disabled-button
  exclusions, `--panel-alpha:.75`, the pref default and clamp, the section
  markup, the slider and the README and doc text.
- Viewed in the local preview page (Chromium, 480-line frame): the Settings panel
  showed the framed "Cursor and panels" section with the four controls and the
  Panel opacity slider reading 75%. Dragging the slider to 25, 50, 100 and back
  to 75 changed the inline `--panel-alpha`, the readout and the computed opacity
  of the panel, the Fiji card and `#mobility-hud`, while the blue cue panel stayed
  at 1. The #toast element with the `crt-blue` class showed the blue glass and
  navy marker; without the class the amber strip stayed at 0.75. The T-key press
  in a live ride was not played.

## Level 2 judge panel two-line cap (24 Dec 2026)

- **Two lines at once.** The Level 2 judge panel shows no more than two lines at
  once. `renderRideCues` in `interface.js` builds two `#cue-feed .cue-feed-row`
  rows (not four), takes `(info.feed||[]).slice(-2).reverse()` and sets
  `slots=live?1:2`: row `i` only fills when `i < slots`. While `#cue-live` runs
  it takes one line and only the newest judge row shows beside it; with no live
  line the two newest judge rows show. The idle line, opacity steps, tone
  colours and the gold `NEW RECORD` tag are unchanged.
- **One layout on all screens.** The `cue-old` class in `setCueRow` and the
  narrow-screen rule `#ride-cues .cue-feed-row.cue-old{display:none}` in
  `mobility/mobility.css` are removed, so phones and wide screens show the same
  two lines at most.
- **Checks.** The "Level 2 judge panel two-line cap" block of
  `tests/rc24-controls-unit.cjs` pins the two-row pool, the `slots` line, the
  removed `cue-old` rules and the README and doc text; `tests/mobility-ui-unit.cjs`
  checks the two rows, the live line sharing the cap, both rows with no live line
  and a three-entry feed that keeps only the two newest lines.
- Viewed in the local preview page (Chromium) with the judge panel filled the
  way `renderRideCues` fills it: the live line plus the newest row showed two
  clean lines (panel 77 px high: 14 px row and 18 px live line); with no live
  line both judge rows showed (panel 71 px high: rows 14 and 13 px). At a 390 px
  viewport both rows stayed visible (the old hide rule is gone), the detail
  text was ellipsized and the page did not scroll sideways. The real ride and
  the frame-by-frame live toggle were not played.

## Level 1 and Level 2 performance panels use panel opacity (24 Dec 2026)

- **Cue panels fade with the slider.** The `.cue-panel` rule in
  `mobility/mobility.css` (the class on `#cue-tutorial`, Level 1 learn cues,
  and `#cue-judge`, Level 2 judge feed) now sets
  `opacity:var(--panel-alpha,.75)`, so both performance panels draw at 75% by
  default and follow the Panel opacity slider (`panelOpacity`, 25..100). Rows,
  buttons and the close × inside the panels fade with them.
- **Entrance animation.** `@keyframes cue-in` now ends at
  `opacity:var(--panel-alpha,.75)` instead of `1`, so the Level 1 panel does not
  jump to full strength at the end of its 0.22 s slide-in. Under reduced motion
  the animation is off and the base opacity applies.
- **What stays solid.** The blue floor screen notice (`#toast.crt-blue`) and the
  Frequency 404 receiver keep full opacity. The Settings help line now names
  the Level 1 and Level 2 ride cue panels.
- **Checks.** The "Blue floor screen notice and panel opacity" block of
  `tests/rc24-controls-unit.cjs` checks the `.cue-panel` opacity, the `cue-in`
  end value, the help line and the README and doc text.
- Viewed in the local preview page (Chromium) with the two panels filled the
  way `renderRideCues` fills them and the world behind them: both computed
  `opacity: 0.75` at the default `--panel-alpha` and followed it to 0.25 and 1,
  the blue floor toast stayed at 1, and the cue text, the Level 2 rows and the
  close × stayed readable over the scene. The 0.22 s `cue-in` slide-in and a
  real ride were not watched.

## VACANCY pylon poles 2.5x taller and second sign at the Signalwave corner (24 Dec 2026)

- **Display a little larger, supports 2.5x taller.** `vacancyPylon(cx, pz)` in
  `decorateRiviera` (`mobility/integration.js`) keeps the display unit hung in
  front of its pole on both faces. The board (`motel-nacre-pylon`, same
  512 x 1024 art) grows from 7.5 x 15 to 8 x 16 (cabinet 8.3 x 16.3 x 0.5) and
  stays at its old height: centre y 16.0, board y 8.0..24.0. The two grey poles
  grow from 15.2 tall (centre y 8.2, tops 15.8) to 38 tall (centre y 19.6,
  bottom 0.6, tops 38.6, 2.5x), so they rise 14.6 behind and above the board
  and never cross the painted face. The base box is unchanged. Keeping the
  display at y 16.0 keeps the board in the ride camera's frame as before (the
  ride camera eye sits at y 3.35 and looks down).
- **Second sign moved to the Signalwave corner.** The forecourt pylon stays at
  `(54.6, -335.8)`. The second sign moves from `(24, -128)` to `(98, -132)`:
  flat Standard deck x 94..102, z -135..-129, at the Signal Spire tower's
  south-west corner (tower x 100..108, z -124..-44). Its north display face is
  at z -128.95, 4.95 clear of the south wall. It is almost level with the
  north Venice bowls sign at (0, -132.5) and far east of it, 5.75 short of the
  east edge rail at x 108 with the water just beyond.
- **Tests.** Section 2w-motelroom of `tests/rc24-controls-unit.cjs` checks the
  built 8 x 16 faces at y 16.0, cabinets at ±2.75, the 38-tall poles, the
  (98, -132) footprint and corner, the Signal Spire and east edge clearances
  and the README and doc text. Earlier dated notes above still give the old
  (24, -128) spot and the 7.5 x 15 / 15.8 figures.
- Viewed in local diagnostic WebGL renders: free views from the bowls, the
  plaza, the west side and the motel approach, and the ride camera pose from
  the bowls and the plaza (the board reads at the top of the frame as before);
  no full game ride-through was played.

## Opal pavilion hollow deck, roof spin pad and crown rail (24 Dec 2026)

- Hollow roof at 8.6: the Lido opal pavilion keeps the walkable roof deck at 8.6
  and becomes a hollow two-storey colonnade (pavilionRoof.hollow = true in
  mobility/rooftop-course.js). The roof slab still catches a rider from above and
  is a ceiling from below: `solidRoof=!r.open&&!r.hollow`, `if(r.open||r.hollow)t.solids=[r.slab]`
  and `roofBody=!r.open&&!r.hollow`, with `pavilionRoof.slab` at y 7.74..8.6
  (`SLAB_T` .86) and no auto posts.
- Ridable floor at 1.0: `pavilionFloor={x0:41,x1:81,z0:-504,z1:-478,h:1.0}`; the
  tile plinth top drops from 1.66 to 1.0 so Fiji fits under the deck and can hop
  there. `terrain()` is split into `terrainBase(x,z)` (the old ground, no dais) and
  a wrapper `terrain(x,z)` that raises the floor to 1.0, zeroes the slopes and names
  the zone 'Opal pavilion floor'; the beach sand overlay in integration.js now uses
  `C.terrainBase` so no sand covers the plinth. Both `terrainBase`, `pavilionFloor`
  and `pavilionColumns` are exported.
- 18 round column colliders: `pavilionColumns` are radius .5, y 1.0..16.8, at
  x 44 + i*5.6 (i 0..6), z -480.5 and -501.5 (outer rows), plus x 44 and 78, z -485
  and -497 (inner pair). terrainBase adds them when x is 39.8..82.2 and z is
  -505.2..-476.8 (the floor rect + 1.2).
- Taller pastel colonnade and crown ring: the 18 columns are 15.8 tall (centre 8.9,
  1.0..16.8; were 11.14 tall from 1.66 to 12.8), the inner pair moved from
  pv.x0+1.6 / pv.x1-1.6 to pv.x0+2 / pv.x1-2 to clear the crown rail, and a pastel
  crown ring joins the column tops at 16.8 (lilac beam .17 and a thin pink glow tube
  at 17.0 on all four sides).
- Floating dome 4.0 higher: outer dome centre 20.2 (bottom 17.0, top 23.4), inner
  dome centre 20.3 (bottom 18.0, top 22.6), gold orb 23.55 (aura group moved with it
  to 23.55) and the prism crystal to 26.4 (was 16.2, 16.3, 19.55 and 22.4). The deck
  has 8.4 under the dome (was 4.4); her head on the deck sits near 14.2 and under
  the deck near 6.6.
- Under-deck dressing: a pastel mosaic medallion on the floor at (61, 1.0, -491)
  (rings 5.5, 4.3, 3.1 and 1.8, each a hair higher than the last) and opal dew
  lights (stems and glow orbs) hung under the slab between the outer columns.
- Opal deck spin pad: `OPALWHEEL={x:46.8,z:-482.75,r:2.5}` in integration.js and a
  sunburst medallion drawn at (46.8, 8.6, -482.75) with four pastel rings, eight
  glow beads, eight turning spokes and a cyan hub (`dyn.opalSpinner`, animated with
  `sunwheelHeat` next to `dyn.spinner`). parkTerrain sets `t.wheel=true` and
  `t.roofWheel=true` on the disc only inside `t.roofId==='pavilion'`. In
  hoverboard-physics.js `const OPAL_WHEEL_NAME='Opal deck spin'`, terrainAt gives
  `wheel:!!t.wheel&&(t.roofWheel?elevated:!elevated)` and
  `wheelName:t.roofWheel?OPAL_WHEEL_NAME:null`; `beginWheel` takes the terrain name
  into `s.wheel.name`, `lastBoost`, the wheel-launch event, the wheel-land event,
  the flex-exit event (`spin`), the flex-fall event, the W-thrust boost label and the
  telemetry mode. bailFlex captures `s.wheel.name` before `endWheel`, so a Vanity Split
  held into the landing off a wheel reports `spin` ('Opal deck spin' or 'Sunwheel spin')
  and the judge detail says 'Opal deck spin split · no timer'.
  Judge and HUD notices use OPAL DECK / OPAL SPIN PAD / OPAL SPIN PAD LANDING for
  the roof pad and keep the ground Sunwheel texts for the Lido Sunwheel.
- Opal-crown rail ('Dune rise and pavilion roof ring', colour #ffc6ea): starts on the
  east Lido dune at (83.5, 1.4, -444.5), climbs its east flank, crosses the roof
  edge at the north-east corner (about 9.05), rings the deck edge at 9.15 (.55 above
  the deck, .55 in from the edge) along the north, west, south and east edges, then
  bends west across the deck to end at (72.4, 9.15, -493.2) over the east part of
  the landing pad. It stays clear of the 18 columns (min 1.47 to a column centre,
  .97 to the round collider surface).
  integration.js skips generic posts for `r.id!=='opal-crown'` and draws its own:
  dark posts every 2.6 from the dune or deck up to the rail and pale lilac
  balusters every .62 on the roof parts.
- Single sources: integration.js draws the 18 columns from `C.pavilionColumns`
  (`cy(c.x,(c.y0+c.y1)/2,c.z,.42,.52,c.y1-c.y0,8,...)`), draws the opal spin medallion
  at `OPALWHEEL.x/z` (the same disc parkTerrain uses), and turns both spinner
  overlays in one loop (`for(const spin of [dyn.spinner,dyn.opalSpinner])`).
- Choice and flow: the deck stays at 8.6 because the Lido pavilion pad, its landing
  flow and the roof line over the terrace already read at 8.6; the new room comes from
  raising the pastel colonnade and dome instead. That keeps the walkable roof and its
  pad, turns the ground floor into a ride-through shortcut under the colonnade, and
  gives the dune-to-roof crown rail and the north-west roof spin pad a clear place in
  the park flow: climb from the dune, land on the pad, roll to the spin pad, fly off
  west over the open beach. A rider who holds E and W through the pad landing can
  transfer-latch the crown ring and loop it again (player-driven, like other rail
  transfers).
- Roof loop: hollow roofs draw no generic dark posts (`else if(!r.hollow)`).
- Tests: rc24-controls-unit 2w-opalraise updated, new 2w-opalroof block (terrain,
  physics under-deck ride, column deflection, hop, roof drop, roof wheel launch and
  names, a bailed wheel split, floor no-launch, rail climb and crown loop), riviera
  roofs loop, open-deck/building-roof list and deck colours test updated.
- Checked with node probes and local diagnostic WebGL renders (terrace, roof deck,
  under-deck hall, dune rail, aerial); the full game ride-through was not played.

## Moon Basin lip rail and wall entry arrows (24 Dec 2026)

- Longer wall: `wall2` (`moon-basin`) in `mobility/rooftop-course.js` now spans z
  178..260 (was 190..260): 12 extra units at the south end, same line x -92,
  radius 8, `verticalHeight` 3 and `side` -1. The tile skin, floor screen quads
  and the terrain wall test all follow `w.z0/z1`.
- New rail `moon-basin-lip` ("Moon Basin lip rail", kind `Sky Rail wall railing`,
  colour `SKY_RAIL` `#bdf8e8`). It is one arch over the wall: deck foot
  (-90.8, 1.0, 176.2), a 2.8-unit flat run-in, the south shoulder climb over the
  extended strip, a sharp turn north at the lip (-98.5, 11.35, 187.4), the lip
  along the wall top at x -98.5 (1.5 in front of the top tube at x -100, 0.72
  out from the wall-top rider line) to z 259.7, a sharp turn down the north
  shoulder beside the wall's north end (z 260) and the north deck foot
  (-90.8, 1.0, 270.3). Both feet latch from the deck with E and W; the full arch
  rides at 15.5 m/s or more with Moonmilk (16.2 north, 15.5 south) and leaves at
  the far foot with a CLEAN landing (98 %). The rail stays in front of the wall
  rider line at every height: 0.72 at the lip and the top, more on both
  shoulders (minimum measured 0.72).
- Wall <-> rail flow: the lip sits 0.72 east and 0.35 above the wall-top rider
  position. On the wall top a Q vault with E held latches the lip rail
  (`transfer: true`, `flow-link`); on the lip rail a Q vault with E held
  air-catches the wall top (`transfer: true`, `flow-link`, `u 14.34`) and W then
  drives along the top. Because the lip now runs to the wall's north end, a
  rider who jumps rail -> wall and keeps holding W + E is handed onto the lip
  rail when the wall top ends at z 260 (`Facade end`, then `rail-enter` with
  transfer) and rides the north shoulder down to a CLEAN 98 % landing instead
  of dropping from the top. `stepRail` now refills `wallCharge` at the grounded
  rate (0.65/s), and `railCooldown` / `wallCooldown` tick at the top of
  `simulateStep` in every state (before, they froze while on the other
  surface), so 0.72 s after landing on the wall a second Q vault catches the
  rail again. All of these flows were checked in Node.
- Wall entry arrows: `wallGuide(s,p,w,railBlocked)` in
  `mobility/hoverboard-physics.js` returns `{id,x,z,dx,dz,dir}` only when the
  ground latch is ready (`wallReady`, grounded, not in the air, not on a wall or
  rail) and no rail is in reach (the telemetry call passes `!!railPick`, so the
  one rule lives in `wallGuide` and the arrows hide where E takes a rail: at the
  Moon Basin south foot that is the last 3 units of the wall, z 178..181). The
  spot is on the wall foot line (`x0 + side*.15`) 1 unit ahead along her travel
  (clamped inside the wall), and the direction is diagonal: toward the wall and
  along her travel (`dx = side*.7071`, `dz = dir*.7071`), so the line flips with
  her side. Telemetry field `wallGuide` (null in `baseTelemetry`). It works on
  every magnetic wall; the Moon Basin wall is the one with the start route
  `moonwall`. `paint()` in `mobility/integration.js` draws five chevrons on the
  ground from the tip back along the diagonal (0.70 spacing, half length 0.46,
  half width 0.40), pulsing at 7.4 rad/s with a ripple toward the wall. Each
  chevron is drawn in passes. The overlay blends with `screen`, so first the dark
  navy underlay (`rgba(3,8,38,..)`) is drawn with `source-over`: it cuts the bright
  black-water floor lines under the chevron so the blue reads. Then back to
  `screen`: a wide deep blue glow (`hsla(224,100%,50%)`), the blue stroke
  (`hsla(212,100%,52%)`), a light blue heart (`hsla(204,100%,66%)`) and a tip
  spark (`hsla(200,100%,80%)`) on the bright half of the pulse. They never draw in
  the air, on the wall or rail, or away from the E spot.
- Decor: the generic rail post loop skips `moon-basin-lip`; a custom block
  draws short dark posts from the curved wall face up to the rail on both
  shoulders and at the deck feet (height cap 4.2, so the lip floats like the
  other magnetic links). The block reads `mw.x0`, `mw.radius`, `mw.side` and
  `mw.verticalHeight` from the `moon-basin` wall record.
- Tests: `tests/rc24-controls-unit.cjs` 2r wall pin, the wall floor-screen quad
  count (1056 quads = 2112 triangles) and the new 2ad block (wall and rail data,
  shoulder clearance, guide telemetry north/south/off-spot/air/rail mouth, the
  painted chevron count and hidings, E latch, both arch directions, wall->rail
  and rail->wall vaults with cooldown and field recharge, the rail -> wall ->
  hold W + E hand-off at the wall north end, wiring strings, README and doc).
  README and this doc end as before.
- Checked with node physics probes and local diagnostic WebGL renders (arrows in
  the E spot heading north and south, top view, side and oblique views of the
  arch, wall top to lip vault); the full game ride-through was not played.

## Speed lines follow speed, draggable cue panels and judge line setting (24 Dec 2026)

- Speed lines (movement lines): `mobility/integration.js` `paint()` now uses
  `speedRamp = clamp((sim.speed - 3.5) / 32, 0, 1)` and
  `veil = clamp(speedRamp² × (0.5 + 0.5 × speedRamp) × FX.intensity × CAMERA_MOTION + rumble × 0.5 × speedRamp + boostPulse × 0.4 + impactPulse × 0.25, 0, 1)`.
  They start less pronounced (almost invisible below 9 m/s: outer alpha 0.005 at
  6.7 m/s and 0.079 at 16 m/s, against the old full 0.32) and reach the old
  maximum (outer 0.32, core 0.70) near top speed (about 30 m/s); the maximum is
  not raised. `tremble = rumble × (0.2 + 0.8 × speedRamp)`.
- Rumble: `updateFX` scales the want value by `clamp((t.speed - 2) / 22, 0.12, 1)`:
  12% at a crawl, full from 24 m/s on.
- Cue panel drag and resize: `interface.js` adds `CUE_LAYOUT_KEY = "angelmech.cueLayout"`,
  `cueClamp`, `applyCueLayout`, `resetCueLayout` and `initCuePanel`. Each panel
  (`#cue-tutorial`, `#cue-judge`) takes pointer events on its body (a press on a
  button, link, input, select, textarea or label starts no drag; the corner grip
  `.cue-grip` button resizes instead), uses pointer capture, stays inside the
  window with a 220 × 56 px minimum, and saves `{x, y, w, h}` per panel in local
  storage. `renderRideCues` applies the saved layout on every update; a window
  resize reclamps it. `mobility.css` adds `.cue-panel{position:relative}`,
  `.cue-can-move` (`cursor: move; touch-action: none`, so touch drags are not taken
  by the column scroller), `.cue-placed` (flex column, `overflow: hidden`,
  `box-sizing: border-box`), `.cue-placed .cue-feed` (`padding-right: 10px` keeps
  the last row clear of the grip), `.cue-dragging` and `.cue-grip`. `#ride-cues` is centred with
  `left: 0; right: 0; margin: 0 auto` and has no `transform` any more (a transform
  would make it the containing block for fixed children and offset a dropped
  panel by the column position). On the first drag every visible panel is pinned
  at its current screen rect, so the other panel does not jump and the dropped
  panel lands exactly under the pointer. A press on the scrollbar of a scrollable
  `.cue-feed` or `.cue-end` (`ev.offsetX >= sc.clientWidth`) only scrolls; a move
  with `buttons === 0` (not touch) or `lostpointercapture` ends the drag; a move
  keeps the saved `w`/`h` when the window is smaller than the panel and only a
  resize saves the clamped size.
- Customize setting: Settings > Customize ride panels has "Tricks in the Level 2
  judge panel" (1 to 6 lines: "1 line" to "6 lines", 2 is the default; preference `cueRows`; `memory.js`
  defaults `cueRows: 2` and clamps 1..6) and a "Reset panel positions and sizes"
  button. `renderRideCues` rebuilds the `#cue-feed` rows to the chosen count,
  slices the feed to the newest `rows`, and gives the live line one slot
  (`slots = live ? max(0, rows - 1) : rows`).
- Tests: `tests/rc24-controls-unit.cjs` 2j veil/rumble strings and the new speed
  response checks (`veilAt` at 40, 100 and 330 frames), the memory pin for
  `cueRows:2`, and the rewritten judge block (source pins, README and doc keys, and
  a DOM stub that drags, resizes, clamps, saves and resets both panels);
  `tests/mobility-ui-unit.cjs` adds `cueRows` = 4, 1 and back to 2 row checks.
  README and this doc end as before.
- Checked with node unit tests (all nine suites and the Angelboard lab tests) and a
  local diagnostic page in the local browser (real `mobility.css` plus the real
  cue layout code from `interface.js`): win 1280 x 800, default panels at the
  bottom centre, drag the Level 2 panel by the header (+250, -300) lands it
  exactly there, grip resize +120, +90 with the right edge clamped to 1274,
  reset returns both to the default rects, and a dropped Level 1 panel at
  (160, 120) is restored there after a reload. The full game ride-through was
  not played.

## CRT sync glitch and 90% translucent homescreen menu (24 Dec 2026)

- Homescreen menu: `.title-menu` in `disc.css` swaps its dark plum gradient for
  `--crt-ghost` (90% translucent glass: 10% tint, scanlines `#3f123330`, grid
  `#ffffff14`, radial `#ffe3d617`, tint alphas `21`/`17`/`17`/`1f`); the selected /
  hover row uses the lighter `--crt-ghost-on` (grid `#ffffff1f`, radial `#ffe3d61f`,
  tint alphas `2e`/`24`/`24`/`29`, about 15% tint) with light text `#fff8ef`, a
  `#fff3e6` edge, a gold left bar and arrow. Every row gets a dark halo
  (`.title-menu .title-choice{text-shadow:0 1px 2px #120716,0 0 9px #120716d9,0 0 2px #0b040f}`)
  for legibility over the picture. The menu keeps `opacity: var(--panel-alpha, .75)`
  and the CRT glow.
- Glitch: `crtSheen` and `--crt-sheen` are removed. `--crt-roll` is a repeating
  72 px strip of horizontal bars (white retrace band `#fffdf2c4`, dark blanking
  bar `#0d1033bd`, pink tear `#ffc9e559`); `@keyframes crtRoll` scrolls
  `background-position` from -96 px to 560 px with ±1.5–2 px `translateX`
  tearing and opacity bursts across 84%–89.4% of a 7.4 s linear cycle, plus one
  quick faint bar pass at 44% (opacity .45);
  `@keyframes crtJitter` nudges `translate` / `scale` (≤ 2 px, ≤ 0.6%) over
  84.4%–89.6%, so a panel jitters like a TV that cannot lock onto its sync pulse.
  Each panel sets `--crt-d` (negative delay) so the bursts are staggered.
- disc.css hosts (bars on `::after` at `z-index: 3`, jitter on the host with
  `overflow: clip`): `.idplate`, `.placeplate`, `.menu-tools button`,
  `.interact-row:not(.deck-prompt) .interact`, `#cycle`, `.title-menu`,
  `.title-brand p`, `.disc-label`, `#minimap`, `#gate-control-hint`, `.move-tip`,
  `.touchpad button`, `#toast:not(.friendship-toast)`,
  `#panel:not([data-view=frequency404]) .panel-wrap` (whole window, not just
  `.panel-head`; the old `.title-choice::after` and `.panel-head::after` sweeps
  are removed). `.title-brand p`, `.disc-label`, `.touchpad button` and
  `.panel-wrap` get `position: relative`; `#gate-control-hint:not([hidden])`
  keeps its `gateHintIn` slide and adds `crtJitter` after it.
- mobility.css hosts: `#mobility-hud`, `#mob-hud-toggle`, `#mob-tip-toggle`,
  `#mob-cam-toggle`, `.mob-riding .move-tip`, `#step-off` (bars on `::before`,
  its `::after` stays the step-off bar) and `.cue-panel` / `#cue-judge` (jitter
  too; `#cue-tutorial:not([hidden])` runs `cue-in` and then `crtJitter`).
  `#mob-hud-toggle`, `#mob-tip-toggle`, `#mob-cam-toggle`, `#step-off` and
  `.cue-panel` clip the bar layer (`overflow: clip`); `#mobility-hud` and the
  open controls guide keep their own scroll (`overflow: auto`).
- `.still` and `prefers-reduced-motion: reduce` set `animation: none` on the
  hosts and bars and hide the bars; mobility.css still ends with the panel
  opacity rule.
- Tests: `tests/rc24-controls-unit.cjs` CRT skin pins updated (crtRoll /
  crtJitter tokens, title menu ghost glass, highlight row, still and reduced
  motion lists) and a new block for the glitch and the 90% translucent menu;
  README and this doc end as before.
- Checked with node unit tests and a local diagnostic page in the local browser;
  the full game was not played.

## Under-deck camera and Thornscript phosphor light (24 Dec 2026)

- **Under-deck camera.** `mobility/integration.js` adds `underDeck()` and the
  under-deck `low` branch in `camera()`. While the board is beneath a ceiling slab
  (`C.roofs[].slab`: Rooftop deck, Moonspire terrace, Pearl seam shortcut,
  Moonspire overlook, Lantern balcony, Tideglass annex, Tideglass passage
  shortcut and the hollow Lido opal pavilion deck, with `sim.y < sl.y0 - .15`),
  the eye drops to a low, almost level chase angle just under the slab: lift
  1.34 m plus 0.22 m at speed, clamped by the ceiling (`sl.y0*S - .32`) and by
  the ground under the eye (`deck + .9`), and the aim sits 0.20 m below the eye
  straight ahead. Open ground, deck tops, the quay and the bowls keep the normal
  camera (`d=5.6+m*sp*1.25+deep*2.8`, `lift=3.35+...`,
  `floorY = deck + 1.6 + deep*3.4`, aim `y + 1.08 + deep*.68`). In the far toggle
  the eye keeps its 2.1x pull back and glides down to the same low straight
  angle under a deck; away from decks the far view is unchanged. The explorer
  eye and aim easing (12/s) turns each change into a smooth glide.
- **Thornscript ring palette.** In `paint()` the ground pool picks its ring table
  by board: `ringTab=id==='thornscript'?TS:LS`. `TS` is the phosphor table (acid
  lime 82, chartreuse 100, phosphor green 122, spring green 142, sea-glass mint
  156, aqua 172, blue-green 188; 100% saturation, lightness 64-74%). Moonmilk and
  the other boards keep the seven-colour Living Spectrum `LS`. The chromatic
  trail, plasma, W helix, magnetic sparks and tail colours are unchanged.
- **Thornscript underside.** `mobility/nacre-board-foundry.js` changes the
  Thornscript `under` material from the dark `#303642` recessed plate to
  sea-glass green `#5cc4a2` (metal .5, pearl .2), so no black rectangle sits
  under the deck. The obsidian core, silver edge, armor, chartreuse glow, grip
  pads and the bottom mandorla are unchanged; the other boards are untouched.
- **Tests.** `tests/rc24-controls-unit.cjs` adds block 2w-deck: all 8 slabs put
  the eye below the ceiling and aim almost level, open ground, deck tops and
  bowls keep their old angles, the far toggle keeps its 2.1x distance and stays
  under the slab, all 16 Thornscript rings are green or blue-green with 5+
  lightness shades and no Living Spectrum hue, Moonmilk keeps the Living
  Spectrum, and the Thornscript under batch is sea-glass. README and this doc
  end as before.
- Checked with node unit tests and a local diagnostic page in the local browser;
  the full game was not played.

## VACANCY pylon 44-tall poles, the Signalwave sign with 1 MILE AHEAD and the forecourt retro arrow (24 Dec 2026)

- **Taller pylons.** In `mobility/integration.js` `vacancyPylon(cx, pz, art)`
  now takes the art id. The two grey poles are 44 tall (was 38; centre y 22.6,
  bottom 0.6, tops at 44.6) and the display centres rose from y 16.0 to y 22.0
  (8 x 16 boards, y 14.0..30.0), so the poles still rise 14.6 above the board
  and stay behind the display, never crossing the painted face. The base box
  (1.5 x 2.1 x 1.5), the cabinet offsets (bz = pz ± 2.75), the amber side tubes
  and the face beacons are unchanged.
- **Signalwave sign.** The second pylon now uses the new `motel-nacre-pylon-ahead`
  board art in `mobility/sign-art.js` (512 x 1024): the same retro-wave VACANCY
  art with an amber-rimmed dark pill and "1 MILE AHEAD" in bold yellow neon in
  the empty sky above the sun. It moved from (98, -132) to (96, -129.3): 2 in
  from the east edge and the water (edge gap 7.75 instead of 5.75) and 2.7 north
  toward the Signalwave Signal Spire front, 4 west of its facade line (x 100) and
  5.3 south of its south wall (z -124), beside the lane in front of the building
  on the left of riders heading south to Motel Nacre. The forecourt pylon keeps
  `motel-nacre-pylon`.
- **Forecourt retro arrow.** Between the forecourt board top (30.0) and the
  pole tops (44.6), a group at (57.6, 37.3, mz + 37.1 = -332.9) tilted
  r[2] = -0.3 holds a Googie arrow pointing right (+x): indigo tile shaft box
  (12.6 x 2.7 x 0.5), indigo arrowhead prism (base x 3.0, half height 3.0, tip
  x 8.4), a pink tail tube, amber shaft outline tubes and pink arrowhead tubes
  on the front and
  the back, six shaft marquee bulbs and three head bulbs, and two beacons at
  the tip and the tail placed with the same tilt trig. The group sits at
  z = pz + 2.9 so the back tubes (pz + 2.44) clear the north pole face
  (pz + 2.42), and the shared `nacrePylonArt(c, W, H, ahead)` painter draws
  both pylon boards. Its tip at (65.62, 34.82) lands over the motel front
  (x 52..88, centre 70).
- **Tests.** Section 2t counts 31 sign-art boards and 40 planes, with
  `motel-nacre-pylon` on the 2 forecourt faces and `motel-nacre-pylon-ahead` on
  the 2 Signalwave faces. Section 2w-motelroom checks the 44-tall poles, the
  y 22.0 boards, the (96, -129.3) spot and clearances, the arrow source and
  geometry bounds, and the README and doc text.
- Checked with node unit tests and a local diagnostic render of both signs;
  the full game ride-through was not played.

## Moon Basin lip rail removed, Slush House roof rail wraps round the palm to the Moon Basin wall (24 Dec 2026)

- **Lip rail removed.** The lip rail is removed: `moon-basin-lip` ("Moon Basin lip
  rail", `Sky Rail wall railing`) is deleted from the `rails` list in
  `mobility/rooftop-course.js`; the
  list is back to 18 entries (was 19 with the lip rail). In
  `mobility/integration.js` the generic rail post loop no longer skips
  `moon-basin-lip` and the Moon Basin lip rail supports block (shoulder and foot
  posts) is deleted. Nothing is drawn over the Moon Basin wall any more.
- **Kept from the wall work.** The Moon Basin wall extension stays: `wall2` starts
  at z 178 (was 190), z 178..260, x0 -92, radius 8, 3-unit facade, side -1, with
  the tile skin on the new end. The blue wall entry arrows stay:
  `wallGuide(s,p,w,railBlocked)` in `mobility/hoverboard-physics.js` still sets
  `telemetry.wallGuide` only while the grounded wall latch is ready (at the foot
  of the wall, in the E spot, never in the air), with the diagonal flipping with
  her side, and `integration.js` still paints the five flashing blue chevrons
  from it. A rail in reach still hides the guide, because E takes the rail there.
  `starts.moonwall` (-88.8, 192) is unchanged. A magnetic rail still refills the
  wall field reserve (`s.wallCharge = C(s.wallCharge + dt * .65, 0, 1)` in
  `stepRail`) and the wall and rail cooldowns still tick in every state; only the
  comments changed, because the lip rail they named is gone.
- **Slush House roof rail wraps round the palm at (-103, 128).** `slush-house-roof`
  keeps its roof run (x -99, y 19.6, z 18..88, 2.6 in from the wall-top tube at
  x -96) and its drop off the north side, but it no longer ends at (-99, .95,
  122). New control points in `mobility/rooftop-course.js` (rounded, 4 steps): the
  rail sweeps left off the drop, wraps round the palm at (-103, 128) at 2.6 from
  the trunk centre (south side, west side, north side: a half circle round the
  tree; closest rounded point 2.55, clear of the 0.52 trunk), then curves
  north-east onto the lane at x -91.9. It runs straight north at handrail height
  (.95) along x -91.9, .1 off the wall foot line (x -92), and ends at (-91.9,
  .95, 178): right at the south foot of the Moon Basin magnetic wall where the
  wall begins (z 178). The rail is 157 points and about 176 units long (was 62
  points). A new deck-post block in `integration.js` draws even dark posts every
  2.6 units along the deck leg and round the wrap, from the drop-off toe to the
  wall tip; the generic rail post loop skips that part and keeps the tall posts
  under the roof drop.
- **Flow: rail to wall.** Holding W + E from the roof, she rides the rail along
  the roof, down the drop, round the palm and along the lane, leaves the end at
  (-91.9, 1.27, 178) (`rail-exit`, Rail end) and the wall air-catch takes her
  straight onto the Moon Basin wall at its bottom (`wall-enter`, transfer,
  `flow-link`); the same happens from the deck at (-99, 124). If she releases E
  at the end she lands clean on the deck at the wall foot around z 186, right in
  front of the blue arrows: the guide shows on the wall foot line 1 unit ahead,
  and holding E then latches the wall from the deck (`wall-enter`, no transfer)
  and carries her up. At the rail tip by the wall foot (-91.0, 178.3) E takes
  the rail first, so the arrows stay hidden there.
- **Tests.** Section 2ad of `tests/rc24-controls-unit.cjs` is now the Moon Basin
  wall extension and blue wall entry arrows: it checks the wall, the missing lip
  rail, the guide telemetry, the blue chevrons, the wrap, the lane, the wall end
  and both rail-to-wall flows. The Sky Rail block checks the new end (-91.9, .95,
  178), the wrap round the palm, the lane and the landing at the wall foot with E
  released. README and this doc carry the new notes.
- Checked with node unit tests and a local diagnostic render of the rail, the
  palm and the wall; the full game was not played.

## One-time End tutorial offer, clean display mounts and lower W helix sparkles (24 Dec 2026)

- **One-time End tutorial offer.** `interface.js` drops the in-memory `tutorialSnooze`
  and adds `finishTutOffer()`. The offer state lives in the saved game state as
  `state.mobility.tutOffer` (0 not offered, 1 pending, 2 removed); `mobility/integration.js`
  `init()` restores it from the memory card next to `rideTime` (only 1 or 2 are kept,
  anything else becomes 0). In `renderRideCues()` the first ride that reaches 600 s of
  total riding with the tutorial on sets `tutOffer = 1` and saves. From then on
  `prompt = on && offer === 1`: the offer stays in the tutorial panel, on every ride and
  after every reload, until the player removes it. **End tutorial** turns the Level 1
  preference off, **Keep tutorial** (the old Not now button, relabelled since it now
  removes the offer for good) keeps it, and turning the Ride tutorial setting off in the
  menu also ends it: all three reach `finishTutOffer()`, which sets `tutOffer = 2` and
  saves, so the offer never comes back. Turning the tutorial back on later shows the
  learn cues again but never offers End tutorial a second time.
- **Clean display mounts.** In `mobility/integration.js` `makeMounts()` the rear plate was
  an H of three dark boxes: a 0.13 x 1.64 x 0.14 post and two 0.25 x 0.12 x 0.70 crossbars
  at y +-0.81. The crossbars reached past the narrow crown and tail of Thornscript's
  profile and read as a dark rectangle behind the board, flat behind the forked talons
  and the glow. The crossbars and the tall post are gone; a single slim spine in the mount
  metal (0.10 x 1.24 x 0.10, `#828894`, or `#e7d1af` for Moonmilk) stays at the old rear
  anchor: hidden behind the deck from the front, only a slim post from the side. The claw
  frames, glow beads, hold balls and the LANCE / THORNSCRIPT plates are unchanged.
- **Lower W helix sparkles.** `emitHelix()` now emits each sparkle at
  `y: (t.y - .20) * S + sn * rad` instead of `(t.y - .02) * S + sn * rad`, and its upward
  drift drops from `(.22 + rnd() * .3 + cs * .35) * S` to `(.07 + rnd() * .18 + cs * .18) * S`.
  The sparkles hug the tail below the deck and no longer rise over the board; the star
  shapes, colours, count and the Q plasma burst are unchanged.
- **Tests.** `tests/mobility-ui-unit.cjs` walks the new offer flow (no offer before ten
  minutes, the first offer saved as pending, still there on later cues and after a reload,
  Keep tutorial removes it for good, no offer at 599 s or while the tutorial is off, the
  Settings toggle removes a pending offer, End tutorial removes it and turns the cues off,
  re-enabling the preference never offers it again). Section 2w-offer-mount-helix of
  `tests/rc24-controls-unit.cjs` checks the memory-card states, the interface and
  integration source pins, the mount boxes (no 0.70-wide crossbar and no 1.64-tall post,
  one spine per mount) and the helix emission. README and this doc carry the new notes.
- Checked with node unit tests and a local diagnostic render of the atelier display mounts
  and the ride tail effects; the full game was not played.

## EchoDDT TV stack hologram and park radio station (24 Dec 2026)

- **Cover on the three light-blue screens.** `echo-holo.js` mounts three dynamic art
  planes (`echoddt-cover-0..2`) 4 mm in front of the three CRT screens under the
  Signalwave 88.8 FM billboard (world x -39.06, z 124.106, y 1.575 / 2.562 / 0.588),
  each 3 cm wider and taller than its light-blue plate and painted at the plate's
  aspect: the full square cover fitted to the screen height over a dim wide crop of
  the same cover, with fine CRT scanlines. The covers show only inside the cover
  zone (x -44.3..-33.8, z 116.6..123.6: the ground under the billboards in front of
  the Moon Basin Apartments exit) and are hidden everywhere else. The billboards and
  their boards are unchanged.
- **Big claw-style hologram prompt.** Inside the smaller prompt zone right at the
  stack (x -40.9..-37.2, z 121.2..123.6, fully inside the cover zone and within
  +-1.85 m of the stack centre so the chase camera keeps both buttons on screen)
  one dynamic neon plane (`echo-holo`) opens in front of the TVs: the claw
  machine's 840 x 480 phosphor surface doubled to
  1680 x 960 on a 5.8 x 3.314 m plane at (-39.06, 2.40, 122.35), 0.74 m to 4.06 m
  high, turned to face south. It uses the same paint as `claw-holo.js` (cut-corner
  rim, scanlines, sweep line, corner brackets, tracked letters with the dark
  contrast stroke and the mint YES button) with the header ECHODDT / ULTRA ZONE
  SKATE PLEX, the 196 px question "Play EchoDDT?" and two large buttons, YES and
  NO. `explorer.js` passes the live Freeride chase camera through `hooks.echoHolo`;
  `interface.js` (`echoAuto`, `echoYes`, `echoNo`), `echoIn` runs the zone logic:
  the covers turn on when the rider enters the cover zone, the prompt opens in the
  prompt zone unless the station is already `echoddt` or the rider chose NO there,
  and NO stays dismissed until the rider leaves the prompt zone. Pointer events on
  the world canvas are hit-tested against the projected plane (`inverseBilinear`)
  in the capture phase, so a click on YES or NO is consumed before the game
  controls see it; hover highlights the button under the pointer.
- **YES / NO and the station.** YES writes `state.mobility.station = "echoddt"`
  and saves; NO leaves the station alone. `Mob.init` stores `station` in the
  memory card (`echoddt` or `aquarium`; existing saves default to `aquarium`).
- **Park radio: the EchoDDT list.** `coastal-symphony.js` reads
  `state.mobility.station` in `setListener`. On `echoddt` the skatepark layer drops
  the Aquarium list and plays only the ten tracks in `assets/echo-ddt/` in album
  order (01 Leather Fucking Pants ... 10 As Perfect as a Locked Door): no station
  identity sits between them, no Aquarium track plays, and track 10 ends into
  track 01. Only the current track is decoded (the last buffer is dropped before
  the next load); each track's gain is `.7 * .0988 / RMS` of the decoded track so
  the station sits at After Dark's level; a file that fails to load is skipped and
  after ten failures the station stands down. Switching back to `aquarium`
  restarts the old list. A request token (`echoReq`) keeps a stale load or failure
  from an earlier station choice out of the current one, and `debug()` names no
  track once all ten files have failed. `debug()` adds `station`, `echoIndex`,
  `echoTrack`, `echoReady`, `echoBufferIndex`, `echoWant`, `echoError`, `echoBad`,
  `echoCount`.
- **Assets and tools.** `assets/echo-ddt/` holds the ten MP3s (48 kHz 320 kb/s),
  `skate-plex-cover.png` and `cover.js` (900 px JPEG data URL, 225,290 chars,
  rebuilt by `tools/make-echo-cover.py`) so the cover draws into a canvas on a
  file:// page. `tools/build-local-audio.cjs` packs the ten tracks into their own
  `assets/local-audio-echo.js` (10 files, 112,957,137 chars), a second script that
  `local-audio-loader.js` injects only when an `assets/echo-ddt/` key is read; the
  main `assets/local-audio.js` pack stays at 21 files (46,278,228 chars).
  `index.html` loads `assets/echo-ddt/cover.js` and `echo-holo.js` after
  `claw-holo.js`.
- **Tests.** Section 2x-echo-ddt-tv-holo of `tests/rc24-controls-unit.cjs` checks
  the memory-card station, the source pins, the `decorateDreams` mount, the zones,
  the plane and cover placement in world metres, the canvas aspects, the
  hit-test maths, `zone()` toggling all three covers, the YES / NO handlers, the
  real module framed with the live ride camera at every prompt-zone corner (16:9:
  all eight button corners on screen, a click on YES or NO reaches its handler;
  4:3 and 844 x 390 at the centre; an empty-screen click passes through), the
  file:// pack split (main pack without Echo keys, lazy Echo pack injected once
  for an Echo key) and the `echoAuto` / `echoYes` / `echoNo` flow (cover on under the billboards, prompt
  at the stack, NO dismissed until leaving, YES saving the station, no prompt once
  the station is on). `tests/coastal-symphony-unit.cjs` checks the ten files (album
  order, ID3, 48 kHz 320 kb/s, gains), that nothing from `assets/echo-ddt/` loads
  before the switch, the in-order playback of all ten tracks, the loop back to
  track 01, no identity or Aquarium track on the station, one voice at a time,
  mute / unmute, the Aquarium list after switching back, and a skipped missing file.
- Checked with node unit tests and local diagnostic renders of the hologram, the
  covers on the three screens and the hover / hit test at the stack (the renders
  and the browser probes used the final prompt zone); the full game was not played.

## Rooftop deck roadside sign with LED amenity boards and ball finial, Signalwave corner bench (24 Dec 2026)

- **Second pylon moved to the Rooftop deck.** In `mobility/integration.js`
  (`decorateRiviera`, the Motel Nacre block) `vacancyPylon(cx, pz, art, ph=44)`
  takes the pole height (`cy(cx,.6+ph/2,pz+dz,.16,.22,ph,6,'#6f608c')`). The
  forecourt pylon keeps 44-tall poles (centre 22.6, top 44.6) and
  `motel-nacre-pylon`, with the retro Googie arrow unchanged. The second pylon
  (`motel-nacre-pylon-ahead`, "1 MILE AHEAD" at the top of the art) moved from
  (96, -129.3) to (4, 112): on the flat Standard deck plaza just north of the
  Rooftop deck (roof x -12..12, z 36..102, 7.2 high), 10 north of the deck
  edge, 4 east of the centre dashed lane line, between the Magnetic rail lane
  (x -24..-12) and the Drift deck lane (x 12..24) and 38 south of the
  Moonspire launch ramp (z 150). Its poles are 29.4 tall (centre 15.3, top
  30.0) so they end hidden behind the top of its VACANCY board (cabinet top
  30.15). It gets no arrow.
- **Ball finial (El Camino Motel style).** A slim grey mast
  `cy(rx,36.85,rz,.16,.2,13.7,8,'#6f608c')` rises from the board top (30.0) to
  43.7 inside the top ball. Five balls sit on it, each with a small white glint
  `bl(rx-.14*br,by+.8*br,rz,br*.2,br*.07,br*.2,'#ffffff',8,5,gl(.9))` and a gold
  cup collar `cy(rx,sy0,rz,sr,sr*.34,.16,14,'#ffe0a7',gl(.5))`: lime (.45,
  y 33.2), violet (.62, y 34.7), pink (.88, y 36.75), cyan (1.15, y 39.45) and
  the big gold ball on top (1.75, y 43.45, top 45.2). The gold ball is the
  biggest, sits at the very top and stays inside the pole line (inner face
  2.04). Because the poles stop at 30.0, no pole crosses the stack from either
  face.
- **LED amenity mini boards (Lincoln Motel style).** Under the VACANCY board
  three mini boards hang on both faces at pz +- 2.75, each with its own tile
  cabinet (w + .3, h + .3, 0.5 deep), an art plane 0.3 in front of the cabinet
  and pink side tubes: KITCHENETTE (7.0 wide, centre y 12.55, h 1.4), FREE TV
  (5.4 wide, y 10.25, h 1.35) and AIR CONDITIONING (7.8 wide, y 8.1, h 1.3).
  `mobility/sign-art.js` adds `ledDots`, `ledBoard` and three 128-px high
  boards: `motel-nacre-mini-kitchenette` 640 x 128, `motel-nacre-mini-tv`
  512 x 128 and `motel-nacre-mini-ac` 768 x 128. `ledBoard` paints a dark navy
  enamel panel with faint row lines, fits the lettering to the panel and calls
  `ledDots`, which draws the text to an offscreen mask, samples it on a 6-px
  grid and paints dim unlit LED dots across the panel, then the lit dots in a
  red halo pass, a bright red pass and a hot core pass. A pink LED tube rim
  (halo, tube and pale core) and four corner bolts finish each board.
- **Signalwave corner bench.** The old pylon spot at (96, -129.3), in front of
  the Signal Spire side screen, gets a chill bench at (96.2, -130.6) turned .9
  rad (north-east) toward the screen: a round rug (lilac 4.3, pale pink 3.4,
  cyan centre disc 1.3), four chrome feet, a tiled lilac plinth (5.1 x 0.36 x
  1.7, tile repeat [3,1]) with a cyan rim and one pink and one cyan neon tube,
  puffy rose seat (rx 2.1) and back (rx 2.1, ry .6) cushions with three cyan
  tufting buttons, a gold backrest tube, tiled armrests with cyan pads, two
  throw pillows (cyan and cream) and a round side table (stem, lilac top, cyan
  disc, gold orb lamp radius .23). The bench group sits at y .02. Its footprint
  and rug (x 92.1..100.7, z -134.7..-126.1) clear the spire south wall
  (z -124) and the palms at (102, -136) and (102, -142).
- **Tests.** Section 2t of `tests/rc24-controls-unit.cjs` now counts 34
  sign-art boards on 46 planes (31 + 3 new LED boards, 40 + 6 new planes) and
  checks each LED board on both faces at x 4 with its strip size. Section
  2w-motelroom checks the 44-tall forecourt poles and the 29.4-tall moved-sign
  poles, the vacancyPylon source, the (4, 112) spot on the Standard deck
  between the two lanes, north of the Rooftop deck and south of the Moonspire
  ramp, the old spot free of faces, the mast, the five balls (sizes, heights,
  top 45.2, inside the pole line, no overlap, collars, glints), the three LED
  boards (faces, sizes, gaps, above the base), the bench (group, rug, parts,
  footprint clear of wall and palms) and the README and doc text. The forecourt
  arrow checks are unchanged.
- Viewed in local diagnostic WebGL renders: the moved sign from the Rooftop
  deck, the north plaza and the west lane; the finial and LED boards close up;
  the bench and rug at the Signalwave corner with the side screen; the
  forecourt pylon with its arrow. The full game ride-through was not played.

## Moon Basin lip rail back and extended to the Slush House front wall-top tube; EchoDDT hologram folds out early (24 Dec 2026)

- **Lip rail back, 19 rails.** `moon-basin-lip` ("Moon Basin lip rail", kind
  `Sky Rail wall railing`, colour `SKY_RAIL` `#bdf8e8`) is restored in the `rails`
  list of `mobility/rooftop-course.js` (rails list 19 entries) and extended to
  482 points, 220.5 units long, one rail from the Moon Basin north exit to the
  Slush House front. It keeps the old arch: deck foot (-90.8, 1.0, 270.3), a
  2.7-unit flat run-in at handrail height along x -90.8 (level to z 268.1), the
  north shoulder climb to the lip at
  (-98.5, 11.35, 259.7), the lip south along the wall top at x -98.5 (1.5 in
  front of the wall-top tube at x -100; 0.72 east of the wall-top rider line) to
  (-98.5, 11.35, 187.4), and the south shoulder down. New after the south
  shoulder: the rail lands on the Cable landing pad (x -91..-65, z 165..183),
  runs into a full counter-clockwise circle round the palm at (-82, 171) (2.6
  from the trunk; closest point 2.547, farthest 2.655; 130 points inside 2.75;
  372 degrees of wrap within 3.0 of the trunk), enters and leaves on the west
  side of the tree heading south, then climbs south up the west lane and ends at
  (-96, 20, 88): the north end of the pastel blue-green wall-top tube on the
  front of the Slush House (x -96, y 20, z 16..88). That tube is the rail that
  runs higher from the front of the Slush House: 0.4 above the Slush House roof
  rail (x -99, y 19.6) and 3 units in front of it (the end is 3.03 from the roof
  rail line). The last 4.3 units run level at y 20 along x -96.8..-96. Clearances:
  0.72 or more in front of the Moon Basin wall rider line at every height beside
  the wall, 1.52 from the Slush House roof rail, 10.55 from the Pearl current
  cable. The north foot hands her north into the forecourt; the south end sits
  on the tube end, so the rail rolls off onto the Slush House sky terrace roof
  (18.6) by the roof rail.
- **Posts.** `mobility/integration.js`: the generic rail post loop skips
  `moon-basin-lip`; a new block ("Moon Basin lip rail supports") draws dark posts
  (`#615368`) every 2.6 units along the rail: beside the Moon Basin wall they
  rise from the curved wall face (height capped at 4.2, so the lip floats like
  the other magnetic links), and on the pad, the palm loop and the climb they
  stand on the deck up to the rail. It reads `mw.x0`, `mw.radius`, `mw.side` and
  `mw.z0/z1` from the `moon-basin` wall record.
- **Rides (Node, Moonmilk, W + E held).** North foot heading south: latches at
  the foot, rides the arch, the pad loop and the climb, never below 10.6 m/s on
  the rail, stays 2.51 from the palm trunk, leaves the end at (-96, 20.32, 88)
  at 40.8 m/s and lands CLEAN at (-94.05, 19.7, 76.64) on the Slush House sky
  terrace roof (`roof-landing slush-house`, `flow-link`). From the roof at
  (-96, z 72) heading north: catches the rail at the roof edge (one rail-enter),
  comes down the climb, round the palm (2.51 from the trunk), over the wall top
  and off the north foot at (-90.8, 1.32, 270.3) at 46.6 m/s, landing CLEAN at
  (-90.8, 1.01, 278.83) on the forecourt deck. Holding only E from the foot
  stalls on the north shoulder (`Low momentum`) and drops to the deck clean: the
  shoulders need W.
- **Lane latch round the palm.** Riding the west lane along x -80 past the palm
  at (-82, 171) with E held latches the palm loop from the lane: the loop's east
  arc reaches x -79.4, inside the rail reach of the lane line, and the latch
  works both ways (tested at 14 m/s). Southbound from z 180 she takes the loop in
  reverse, rides the pad run and the lip north, leaves the north foot at
  (-90.8, 1.32, 270.3) at 43.8 m/s and lands CLEAN at (-90.8, 1.01, 278.5) in the
  forecourt in front of the TV stack. Northbound from z 150 she takes the loop
  forward, circles the palm, climbs the west lane and lands CLEAN on the Slush
  House sky terrace roof at (-94.2, 19.7, 77.5). With W alone the lane passes
  clean both ways.
- **Wall <-> lip flows.** Unchanged on the arch: on the lip a Q vault with E held
  air-catches the Moon Basin wall top (wall-enter transfer, `flow-link`, u up to
  14.34 at the catch)
  and the wall carries her on. A Q vault off the lip at z 250 lands her on the
  wall top; a second Q vault 0.79 s later catches the lip again (rail-enter
  transfer, `flow-link`) and W carries her along the lip, round the palm and up
  the climb to (-96, 20, 88) with a CLEAN roof landing. Holding W + E off the
  wall north end (`Facade end`) still hands her onto the lip rail (rail-enter
  transfer, `flow-link`) and the north shoulder runs her down to the north foot.
  The Slush House roof rail -> wall -> lip -> north foot chain with W + E held
  ends CLEAN as before.
- **EchoDDT hologram folds out early.** `echo-holo.js` adds
  `EARLY = {x0:-50, x1:-31, z0:99, z1:125.6}` (world metres) and exports it on
  `window.EchoHolo`. It holds the Moon Basin Apartments exit and forecourt, the
  north end of the Moon Basin magnetic wall and the lip rail from z 99 north (the
  lip top over the wall, the north shoulder and the deck foot at (-38.14,
  113.53)); `ZONE` (the TV screen covers) sits inside it. `interface.js`
  `echoAuto` now opens and closes the prompt on `EARLY`
  (`const approach=echoIn(h.EARLY)`). So the prompt unfolds as soon as a rider
  enters the approach: it opens on the Moon Basin wall top and on the lip rail
  over it at world z 99 (24 rail units before the lip north turn at 109.1), on
  the north shoulder, at the deck foot, in the forecourt from world z 99, at the
  north end of the wall and as she rides out of the Moon Basin exit. NO still
  closes the prompt and keeps it closed until she leaves `EARLY` and comes back;
  YES still sets `state.mobility.station = "echoddt"` and saves; the covers still
  follow `ZONE`; the prompt closes outside Freeride. The old `NEAR` strip is
  removed. On the ride camera (16:9) the early prompt is revealed with both
  buttons fully on screen and clickable on the lip rail over the wall (world
  z 101..107 heading north), at the EARLY edge on the lip, riding out of the
  Moon Basin exit and in the forecourt south of the stack; right at the stack
  (x -40.9..-37.2, z 121.2..123.6, inside ZONE) every button corner stays on
  screen at 16:9 and the centres hold at 4:3 and on a phone in landscape.
- **Tests.** `tests/rc24-controls-unit.cjs`: the Sky Rail block pins
  `moon-basin-lip` as a Sky Rail wall railing in `#bdf8e8`; the 2ad block is
  rewritten: wall pin, lip rail data (foot and run-in, flat lip at x -98.5,
  y 11.35, end (-96, 20, 88) on the tube end, wall clearance, palm loop at
  (-82, 171), clearances, rail candidates), guide telemetry, painted chevrons,
  wall latch, Slush House roof rail wrap and its end at the wall foot, roof rail
  -> wall -> lip hand-off, E released landing in the arrows, both full lip rides
  with CLEAN landings, the lip <-> wall vaults, the lane latch both ways (E
  held, W alone clean), and integration/physics/README/doc pins. The
  2x-echo-ddt-tv-holo block pins `EARLY` (geometry, the real lip rail points and
  the wall top line inside it, export, no `NEAR` left), checks the early open at
  z 110, the cover still turning on only under the billboards, NO re-arming only
  after leaving `EARLY`, YES at the stack, and projects the hologram on the ride
  camera on the lip rail over the wall, at the EARLY edge on the lip, at the
  Moon Basin exit and in the forecourt: the plane is revealed and both buttons
  stay fully on screen and clickable.
- **Checked** with node physics probes (rides, vaults, hand-offs, clearances,
  palm loop) and local diagnostic WebGL renders (aerial, palm loop close-up,
  wall top north, Slush House roof junction, forecourt view to the TV stack);
  the full game ride-through was not played.

## Lido sand clean-up: brick Opal Pavilion floor and plain sand dunes (24 Dec 2026)

The bottom floor of the Lido opal pavilion is all brick now, and the two little Lido beach dunes are plain dry sand. Both changes are visual only: the physics terrain (`mobility/rooftop-course.js`) stays the same.

- Opal Pavilion brick floor (`mobility/integration.js`, `decorateRiviera`): the pale tile plinth box (`#ead5ea`, texture `tile`, repeat [8,5], top 1.0) is replaced by a brick plinth base (box `#dfa9a4`, texture `brick`, repeat [21, 1.25], centre y -0.1775, height 2.325: from -1.34 to 0.985) and a thin brick floor slab on top (same colour, repeat [21, 14], centre y 0.9925, height 0.015: from 0.985 to 1.0). Both boxes take their footprint from `C.pavilionFloor`: 40 x 26 at x 41..81, z -504..-478. The top of the floor is exactly 1.0, so a rider still rides the brick floor at 1.0; the mosaic rings and the warm centre bead stay on top of the brick.
- South plaza ground mesh (`buildCourse`, the fine 1.5-unit loop): the cells that touch the plinth footprint (`X>=PF.x0&&x<=PF.x1&&Z>=PF.z0&&z<=PF.z1`, 336 cells: x 40.5..82.5, z -505.6..-476.8) are skipped, so the live floor screen (`floor|terrain`) and the pastel pavers no longer draw under the brick floor, on its rim or as sloped skirt triangles at the plinth edge; the sand overlay already covers that rim.
- Lido dunes (`buildCourse`): a plaza cell whose centre lies inside the `Lido Nacre beach` rect and on a `Lido dunes` hill (`C.hill(mx,mz).height > 0`) is drawn as plain dry sand with the same palette and hash as the sand overlay: both use the one `LIDO_SAND` recipe (`#f7e7d4`, `#f5ddd9`, `#f3d6e1`, `#efe2ca`, wet `#e4cee9`, `#dcc4e3`, `#ead4e6`); 830 cells (416 west dune, 414 east dune) = 1,660 triangles. The coarse 4.5-unit sand overlay pokes through on the dune crests (by up to 0.21 on the west dune and 0.95 on the east dune); with the dune cells sand, those pokes read as sand instead of screen paint.
- Pools, the old course grid, the checkered Lido terrace, the lane dashes and the other hill colours do not change. The floor screen still covers the rest of the deck in every look.

Changed files: `mobility/integration.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## Lido shore slope longer: purple sand before the waves (24 Dec 2026)

The purple sand slope past the Lido beach edge is 8 units longer, so the sand right before the waves has more room. The change is visual only: the physics terrain (`mobility/rooftop-course.js`), the park bounds (z0 -520) and the boundary rail stay the same.

- Sand skirt (`mobility/integration.js`, `decorateRiviera`): the skirt that runs from the beach edge (`zEdge = beach.z0 + 1.5 = -516.5`; top vertices at bank height plus 0.05 = y -0.335) down to the water line now ends at `zEdge - 14 - LIDO_SHORE_EXTRA` = z -538.5, 22 units long instead of 14 (was z -530.5). Its tip stays at park-group y -0.925, 0.01 above the water box top at -0.935, so the fall (0.83 park-group units) is spread over 22 units instead of 14. It keeps 36 quads 6 units wide (x -106 .. 106) and the two wet-sand colours (`#dcc6e6` top, `#c9b6df` tip).
- One constant, `LIDO_SHORE_EXTRA = 8` (next to `LIDO_SAND`): it lengthens the skirt and moves everything that sits at the water line or on the sea out by the same 8 units, so the LED sun, the waves and the reflection keep their exact look and spacing:
  - three pastel foam wave lines (`#fff7fb`, `#c8f7ff`, `#ffd9f0`; radius 0.085, y -0.89 + i * 0.02, wave `1.1 * sin(x * 0.11 + i * 1.9)`): `zFar + 1.4 - i * 2` (was `zEdge - 12.6 - i * 2`), centres at z -537.1, -539.1 and -541.1 with the wave spanning about z -538.2 .. -542.2, so the first line still laps at the sand edge: its centre sits 1.4 units before (north of) the skirt tip at -538.5 and its furthest wave reaches -538.2;
  - six water glints (y -0.905, widths 17 - i * 2.2, depth 1.1 - i * 0.08, sun band colours): `gz = -534 - 8 - i * 2.8`, z -542 .. -556 (was -534 .. -548);
  - three opal sun ring groups: `sunZ = -556 - 8`, z -564 (was -556); the seven pastel bands (radii 7 .. 30.1), 44 steps each, base y 1.2 and the sway, breathe and tint animation do not change.
- The 4.5-unit sand overlay (dry and wet palettes, wet below z -503), the checkered terrace, the palms, the prism crystals, the water boxes (south box z -520 .. -589.1, top y -0.935) and the route physics do not change. The south water box still covers the sun rings at z -564.

Changed files: `mobility/integration.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## EchoDDT TV stack prompt switches back to Asphalt Aquarium FM, shuffled EchoDDT tracks, EchoDDT spelling (25 Dec 2026)

The park radio can now go back from EchoDDT to Asphalt Aquarium FM after the player chose YES at the Signalwave TV stack, and the ten EchoDDT tracks play on shuffle. The station is still `state.mobility.station` in the memory card (`"echoddt"` or `"aquarium"`, default `"aquarium"`); the save format and the zones do not change.

- **Two-way prompt copy (`echo-holo.js`).** The same 1680 x 960 surface, the same plane at (-39.06, 2.40, 122.35), the same ZONE and EARLY boxes, the same YES / NO buttons at `BOUNDS` and the same cover planes carry two prompt copies:
  - `PLAY` = the existing question: header `✧  ECHODDT  /  ULTRA ZONE SKATE PLEX`, title `Play EchoDDT?` at 196 px (1335 px wide with its 1 px tracking, measured in Chromium), subtitle `ウルトラ ゾーン スケート プレックス`. `TITLE`, `HEAD` and `SUB` stay exported with these values.
  - `BACK` = the reverse question, shown when the station is already EchoDDT: header `✧  ASPHALT AQUARIUM FM  /  SIGNALWAVE 88.8` (1271 px wide at 46 px monospace with 4.8 px tracking), title `Back to Asphalt Aquarium FM?` at 100 px (1423 px wide, inside the 86..1594 frame; the 196 px size is too wide for 28 letters), subtitle `アスファルト アクアリウム FM` (969 px wide). The YES and NO labels do not change.
  - `TITLES = { play: PLAY, back: BACK }` is exported. `ask(kind)` selects `"play"` or `"back"` (an unknown kind falls back to `PLAY`), returns true only when the copy changed, and resets `force`, `paintedRaw` and `paintedHover` so the next open frame repaints the surface. While the prompt folds away (`closing`, about 558 ms = 900 ms x .62 after `close()`) `ask()` returns false and leaves the copy alone, so the closing frame keeps the question that was answered; `echoAuto` calls `ask()` every frame and the copy switches after the fold-away ends, before the next open. `draw()` reads `copy.head`, `copy.title`, `copy.size` and `copy.sub`. `debug()` adds `ask` (`"play"` or `"back"`).
- **Running the prompt both ways (`interface.js`).** `echoAuto(cam)` keeps the cover zone and EARLY logic, calls `h.ask(on ? "back" : "play")` every frame with the live station (`on = state.mobility?.station === "echoddt"`), and opens the prompt on the approach whenever the rider is in EARLY and has not dismissed it: on Asphalt Aquarium FM it asks "Play EchoDDT?", on EchoDDT it asks "Back to Asphalt Aquarium FM?". The old `approach && !on && !echoDismissed` guard is gone. NO still dismisses the prompt until the rider leaves EARLY and comes back; YES sets `echoDismissed` too, so after a YES the prompt stays closed until the rider leaves EARLY (z 99) and comes back, and the reverse question then opens on the next approach. `echoYes()` reads `back = state.mobility?.station === "echoddt"`: from `aquarium` it sets `state.mobility.station = "echoddt"` and toasts "Park radio switched to EchoDDT · Ultra Zone Skate Plex"; from `echoddt` it sets `state.mobility.station = "aquarium"`, saves the memory card, and toasts "Park radio switched back to Asphalt Aquarium FM". The prompt closes and focus returns to the game in both cases.
- **The Aquarium tracklist resumes (`coastal-symphony.js`).** No new engine path was needed for the switch back: the next `S.setListener(state)` frame reads `state.mobility.station` and calls `setStation("aquarium")`, which stops the EchoDDT voice (`stopSkate()`), drops the EchoDDT buffers and request token, and calls `startSkate()`. `startSkate()` starts the Asphalt Aquarium FM list again at the stored `skateIndex` (the track that was interrupted starts from its beginning), and the Pirate Frequency FM ident follows it as before. `tests/coastal-symphony-unit.cjs` checks the forward switch, the reverse switch and a second round trip where the interrupted Aquarium track starts again from offset 0; the sandbox flow in `tests/rc24-controls-unit.cjs` checks the forward switch, the reverse switch and the station saved after each YES.
- **EchoDDT shuffle (`coastal-symphony.js`).** The ten tracks no longer play in album order. `echoShuffle(prev)` builds a Fisher-Yates permutation of 0..9 in `echoOrder`, sets `echoPos` to -1 and counts up in `echoShuffles`; when `prev` is a track index and the shuffle starts with it, it swaps position 0 with a random later position, so a new cycle never begins with the track that just ended (no track plays twice in a row). `echoNext(fresh)` is the only track picker: `fresh` (a switch to `echoddt` in `setStation`) starts a new shuffle; otherwise it takes the next good index after `echoPos`, and when the cycle is used up it calls `echoShuffle(echoLast)` and scans the new order from position 0. `echoLast` is the track that really started last (set in `startEcho` just before its source starts, reset to -1 in `setStation`), so the no-repeat rule also holds when a missing track is only tried after the last good track of a cycle has ended (the failed index is never used as `prev`). Bad (missing) indices in `echoBad` are skipped wherever they sit, inside the same cycle (`echoShuffles` does not change); `-1` means every track has failed and the station stands down as before. `setStation` resets `echoOrder` / `echoPos` and starts the first track with `echoNext(true)`; the `onended` handler and the `wantEcho` catch use `echoNext(false)`; the old album-order `while (echoBad.has(echoIndex)) echoIndex = (echoIndex + 1) % ECHO_TRACKS.length` loop and the old ring `echoNext(from)` are gone. Lazy one-track decode, the `.7 * .0988 / RMS` gains, the request token `echoReq`, and the "no identity, no Aquarium track" rule do not change. `debug()` adds `echoOrder` (a copy of the current shuffled cycle), `echoPos` and `echoShuffles`.
- **EchoDDT spelling.** All player-facing text, comments, console warnings, test messages, README and doc text use `EchoDDT` (no space) and `ECHODDT` in the all-caps header instead of the old spaced spelling: `echo-holo.js` (header comment, `PLAY`, `BACK`), `interface.js` (comments, `echoYes` toasts), `coastal-symphony.js` (comments, `console.warn("EchoDDT track unavailable:", ...)`), `explorer.js` and `mobility/integration.js` (comments), `local-audio-loader.js` (comments and error messages "Local EchoDDT audio data is empty" / "unavailable"), `tools/build-local-audio.cjs` (comments and the generated pack header), `tools/make-echo-cover.py` (comment). File names and keys do not change: `assets/echo-ddt/` (the ten MP3s, `skate-plex-cover.png`, `cover.js`), `assets/local-audio-echo.js`, `window.__COONGLOVE_ECHO_AUDIO__`, `window.ECHO_DDT_COVER` and `state.mobility.station = "echoddt"` keep their names. `assets/local-audio-echo.js` was regenerated with `node tools/build-local-audio.cjs`: its header now reads "Generated local-file EchoDDT audio pack for TuesdayLocalAudio (file:// only)." and it holds the same ten tracks (112,957,136 chars, was 112,957,137: one character shorter for the header); `assets/local-audio.js` (21 files, 46,278,228 chars) is byte-identical (same SHA-256).
- **Tests.** `tests/coastal-symphony-unit.cjs` section 12 now checks the shuffle: a fresh switch starts one shuffle, `echoOrder` is a permutation of 0..9, the first track and every next track follow the order with no repeat inside the cycle, one full cycle plays all ten tracks once, the tenth track starts a second shuffle whose order is a new permutation and does not begin with the track that just ended, mute / unmute restarts the same shuffled track, the Aquarium station still resumes its own list without an identity, and with track 03 unavailable the shuffle steps over it without starting a source (nine good tracks in the cycle, `echoBad` has 2, the next cycle is a full permutation again and still skips 03; `Math.random` is pinned in that part so the order is known: 0 gives [1,2,3,4,5,6,7,8,9,0], and .999999 after a cycle that ended on track 01 gives [9,1,2,3,4,5,6,7,8,0], which checks the swap that keeps a new cycle from starting with the track that just ended). A second pinned case makes track 01 unavailable: with the order [1..9, 0] the bad track sits last and is only tried after 09 ends; the scripted next shuffle [9, 1..8, 0] would open with 09, so it swaps to [1, 9, 2..8, 0] and the new cycle starts at 02 (with the failed track as `prev` the swap would not happen and 09 would play twice in a row). A second Aquarium round trip checks that the interrupted Aquarium track starts again from offset 0. `tests/rc24-controls-unit.cjs` section 2x-echo-ddt-tv-holo adds `TITLES`, `ask()`, the frozen copy while closing (`open()`, `close()`, `ask("back")` returns false, `_snap` ends the fold-away, then `ask("back")` switches), the `PLAY` / `BACK` source pins, the reverse prompt in the interface sandbox (prompt returns on EchoDDT, `ask("back")`, NO keeps EchoDDT, YES stores `"aquarium"` and toasts "Park radio switched back to Asphalt Aquarium FM", the next approach asks "Play EchoDDT?" again), source pins for `h.ask?.(on?"back":"play")` and the shuffle functions, README / doc coverage and the EchoDDT spelling (no spaced spelling left in README or doc). PASS lines stay at 67 in `tests/rc24-controls-unit.cjs` and 6 in `tests/coastal-symphony-unit.cjs`. The full game was not played; the prompt copy widths were measured in the local Chromium with the game fonts (system-ui, monospace, the CJK fallback stack).

Changed files: `echo-holo.js`, `interface.js`, `coastal-symphony.js`, `local-audio-loader.js`, `tools/build-local-audio.cjs`, `tools/make-echo-cover.py`, `assets/local-audio-echo.js`, `explorer.js` (comment only), `mobility/integration.js` (comment only), `tests/coastal-symphony-unit.cjs`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## Nacre Riviera gateway coaster front lift down the sign and a palm on the Breakwater hill (25 Dec 2026)

- **Front lift.** `riviera-gate-coaster` in `mobility/rooftop-course.js` now has 15
  control points (132 rounded points, was 8 control points and 62 rounded points).
  The new front section starts at a catch lip right at the south foot of the west
  Breakwater hill, (-85, 36.5, -339.5): 5.35 closer to the hill than the old start
  (-85, 43.8, -344.85; the hill spans z -340..-250) and 7.3 lower. From the lip it
  runs level for 1.4 (to z -341), then climbs in front of the board face through
  (-85, 36.9, -342.1), (-85, 38.6, -343.05), (-85, 41, -343.65) and
  (-85, 43.1, -344.05), passes over the top edge at (-85, 44.15, -344.35) and joins
  the old top start (-85, 43.8, -344.85); the eight behind-board control points are
  unchanged. Every front point is at x -85, so the path keeps 4 folds (south -> west
  -> east -> south-west -> east) and the end at (-28, 2.4, -367.5) over the
  Chromatide serpentine. Every front point below the 43.55 frame top stays at least
  0.37 in front of the art plane (z -344.48) and 0.44 in front of the cabinet front
  face (z -344.55); the deepest below-frame point is (-85, 43.29, -344.10). The
  rounded hump tops out at y 44.10 (z -344.38..-344.42), above the 43.55 frame top
  and just over the blue-green top track tube (y 43.75, z -344.34; the rail tube
  touches the top of that tube at x -85), and the rail crosses z -344.55..-345.05
  at y 43.79..43.86.
- **Catch speeds (Node physics).** Moonmilk, W + E held, rolling start at x -85,
  z -246: runs of 28, 30, 32 and 34 m/s at the hill base now latch the lip at about
  (-85, 36.8, -339.8) with 32.2, 32.9, 33.7 and 31.7 m/s (lowest rail speed 30.7,
  31.3, 32.0 and 30.2 m/s), exit `Rail end` and land clean (HARD) in the serpentine.
  35, 36, 38, 40, 44 and 46 m/s still latch at the top edge (about y 44.1, z -345.1
  or y 44.3, z -344.6) and land the same way; 20, 24 and 26 m/s still miss, and a
  standing start at the hill north foot (z -250) still misses.
- **Rail posts.** The generic rail post loop in `mobility/integration.js` (a post
  every fourth segment) now keeps only the lip post (j 1) and the old tall posts
  behind the board for the coaster
  (`!(r.id==='riviera-gate-coaster'&&j>1&&r.points[j-1][2]>-345.05)`): one slim dark
  post (0.08 wide) carries the lip (-85, 36.5, -339.5) from the deck (36.5 high),
  the old post behind the board at z -345.68 stays, and no post stands on the front
  lift in front of the art. No separate post block is added.
- **Hill palm.** One more pastel vaporwave palm is added to the palm list in
  `decorateRiviera` (`mobility/integration.js`): [-77, -287, 14, -.9, 17]. It stands
  on the park-facing shoulder of the Breakwater hill where the hill is 13.23 high,
  8 east of the hill riding line (x -85) and clear of every rail, leaning 1.44
  toward the park; its trunk base is at y 13.23 and its crown at about y 27.2,
  against the lower edge of the sign (art bottom 32.35). Like the other Riviera
  palms it is visual only.
- **Tests.** The gateway coaster block in section 2n of
  `tests/rc24-controls-unit.cjs` now asserts the lip start (-85, 36.5, -339.5), the
  level lip run (y 36.37..36.50 over z -339.5..-341.12), that every front point
  below the frame top stays in front of the art (deepest -344.10), the over-the-top
  pass, the 15 control points and 4 folds, catches at 28, 30, 32, 34, 35, 36, 38 and
  40 m/s with clean serpentine landings, misses at 20, 24 and 26 m/s and from a
  standing start at z -250, the new palm on the Breakwater hill and the post-loop
  condition.
  PASS lines stay at 67 in `tests/rc24-controls-unit.cjs`. All nine root suites and
  `../angelboard-protolab` `npm test` pass. Checked in Node only: the extended rail,
  its lip post and the hill palm were not viewed in the 3D park, and the game was
  not played.

Changed files: `mobility/rooftop-course.js`, `mobility/integration.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## EchoDDT audio bleed hint (25 Dec 2026)

- **Hint riff.** `mobility/cinematic-audio.js` adds a quiet synth EchoDDT riff to
  the ride engine (`HoverboardAudio.Engine`), on its own gain bus (`echoGain`,
  0 by default) and low-pass (`echoFilter`, 2400 Hz) connected to the same output
  as the wind (`out`), so the Settings audio toggle, Master volume, pan, reverb
  and compressor all apply. `ECHO_RIFF` is one 3.6 s loop of a plucked A-minor
  arpeggio (A4 440, E5 659.25, D5 587.33, C5 523.25, A4 440, G4 392, A4 440,
  C5 523.25 Hz, every 0.4 s, triangle oscillator, 0.42 s gate, peak 0.5) with a
  dotted echo repeat 0.3 s later on every note (0.5 s gate, peak 0.17).
  `ECHO_LEVEL` is 0.09, under the wind level at riding speed (about 0.19 at
  34 m/s with thrust and boost). `setEchoHint(level)` clamps 0..1 and is the
  only writer of the bus gain: target level x 0.09 (fade 0.18 s in, 0.10 s out),
  guarded when a failed `build()` left no `echoGain`; a hint set before unlock
  is applied when `build()` runs. 0 stops scheduling notes. `echoStep()` runs
  from `update()` with a 0.22 s look-ahead, so it only schedules while the
  engine is enabled, active and the context is running. It never touches the wind, UFO, magnetic or rail layers, and the wind
  keeps playing after the riff stops.
- **Hint curve.** `echo-holo.js` exports `HINT={z0:108,z1:118,low:.35,high:1}`
  and `hint(x, z)`: flat 0.35 from the EARLY south edge (z 99) through the lip
  over the Moon Basin wall and the wall top to z 108 (the lip north turn at 109
  and the lip rail run stay quiet), then smoothstep from z 108 to z 118: 0.37 at
  z 109, 0.42 at z 110, 0.72 at the deck foot z 113.5, 0.86 at z 115 and 0.98 at
  z 117, holding at 1 in the forecourt from z 118 north and at the TV stack
  (z 122.35).
- **Wiring.** `interface.js` `echoAuto(cam)` calls
  `Mob?.echoHint?.(approach&&h.invite()?(h.hint?.(state.x,state.z)||0):0)` each
  frame, and `echoYes()` and `echoNo()` call `Mob?.echoHint?.(0)` the moment the
  prompt closes; leaving Freeride or a null camera also clears it.
  `mobility/integration.js` adds
  `echoHint(level){if(drive)drive.setEchoHint?.(level);}` (exported on `Mob`,
  never creates the engine) and the engine stays silent when the audio toggle is
  off or the ride audio is inactive.
- **Tests.** Section 2x-echo-ddt-tv-holo of `tests/rc24-controls-unit.cjs`
  checks the hint curve (quiet on the lip, monotonic, 1 in the forecourt), the
  sandbox flow (hint follows the open prompt, grows toward the forecourt, 0 after
  NO, YES, leaving, dismissal and outside Freeride) and the source pins; the UFO
  drive audio block checks the riff loop, the bus under the wind output, the
  level scaling, clamping, looping notes, that 0 stops new notes while the wind
  keeps playing, a hint set before unlock, a half-built engine that does not
  throw on a hint, and `Mob.echoHint` forwarding to the ride engine. PASS lines
  stay at 67. All nine root suites and
  `../angelboard-protolab` `npm test` pass. Checked in Node only: the riff and
  the prompt were not heard or viewed in the browser, and the game was not
  played.

Changed files: `mobility/cinematic-audio.js`, `echo-holo.js`, `interface.js`, `mobility/integration.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## EchoDDT TV screen hint (25 Dec 2026)

- **Timeline.** `echo-holo.js` adds
  `TV={turn:.45,turnMs:560,cardMs:440,swivelMs:340,staggerMs:55,flashMs:60,stepMs:40,clear:.003}`.
  `zone(on, x, z)` on entry (the same ZONE box as the cover: x -44.3..-33.8,
  z 116.6..123.6) starts the hint and keeps Fiji's own position from
  `interface.js` `echoAuto` (`h.zone(echoIn(h.ZONE), state.x, state.z)`).
  `frame(cam)` calls `tvUpdate(now, cam.eye)` before the prompt check, so the
  hint runs whether the prompt is open, closed or dismissed; it turns the
  screens toward her x/z and falls back to the chase camera eye when `zone()`
  got no position. `tvPhase(ms)` gives `turn` for 0..559 ms, `card` for
  560..999 ms and `cover` from 1000 ms.
- **Turn.** `tvFace(i, x, z)` returns the yaw that turns screen i toward the
  point (Fiji's x/z): the rest yaw is PI (south) and the offset from south is
  clamped to +-0.45 rad (about 26 degrees). `tvSwivel(i, ms)` is an
  ease-out-back swivel with a 55 ms stagger per screen in SCREENS order: the
  middle screen (index 0, y 1.575) first, then the top (index 1, y 2.562), then
  the bottom (index 2, y 0.588); 340 ms each, all settled by 450 ms, overshoot
  about 10%. During the turn phase each screen's yaw is
  `PI + (target - PI) * tvSwivel(i, ms)`; from the card phase on it is the
  target yaw, so the screens follow her while she stays in the zone.
  `tvPlace(i, yaw)` also pushes the plane forward: the cover planes sit 4 mm in
  front of the light-blue plates (z 124.106 against plate front 124.110), so
  the centre moves to `rest z - half width * |sin(yaw - PI)| - clear` (local
  units, `clear = .003` m) and the rear edge of a turned screen stays at
  z 124.103, in front of its plate instead of sinking into the TV body.
  Leaving the zone resets `r[1]` to PI, puts `p[2]` back on the rest plane and
  hides the planes, so the next entry plays the hint again.
- **Flicker and card.** While the hint animates, `repaintCovers()` repaints the
  three art canvases every 40 ms and `paintScreen` dispatches on the module
  state: `paintFlicker` opens the picture from a bright line over 70 ms, rolls
  it (wrapped drawImage), strobes brightness with a deterministic hash
  (`tvRand`), and draws a rolling bright bar and static bands; `paintCard`
  draws the EchoDDT station card (pastel colour bars, mint frame, SIGNALWAVE
  88.8, a tracked ECHODDT title, ULTRA ZONE SKATE PLEX and the header, each
  fitted to 86% of the canvas width by `tvTracked`, CRT scanlines) with a
  60 ms white flash at the snap. After the card beat one
  more repaint draws the plain Skate Plex cover again. With reduced motion
  `tvUpdate` keeps the screens straight and shows the cover at once.
- **Tests.** Section 2x-echo-ddt-tv-holo of `tests/rc24-controls-unit.cjs`
  checks `TV`, `tvPhase`, `tvFace` (centre and the clamped west and east zone
  edges), `tvSwivel` (stagger and overshoot) and the source pins for the
  position argument and `tvPlace`; in the mount stub it checks the entry
  frame, the swivel order at 120 ms (middle, top, bottom), the middle-screen
  overshoot at 200 ms, that a turned screen pushes forward and keeps its rear
  edge at z 124.103, the settled yaw, the card phase, the painter output on the
  real canvas sizes (flicker fills with no card text, the card title and
  subtitles during the beat, no card text after it), the screens facing her
  own position and following her to the east side, and the reset of yaw and
  plane on leaving. PASS lines stay at 67. All nine root suites and
  `../angelboard-protolab` `npm test` pass. Checked in Node only: the TV
  screens were not viewed in the 3D park and the game was not played.

Changed files: `echo-holo.js`, `interface.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## No dark slab and no riding shadow under the board (25 Dec 2026)

The 2D ground light pool no longer clips a hole in the shape of the screen convex
hull of the board mesh vertices. On Thornscript that hull is wider than the narrow
waist and forked tail, so it cut a dark rectangular slab out of the green pool
around the deck. Now the pool is drawn in full and erased behind the exact board
silhouette (erased behind the exact board silhouette at every pose, not a hull slab): `holeTris` projects every low-mesh triangle, `boardSilhouette()` winds
them to positive area, and `eraseBoardLight()` fills them with
`destination-out`, so the pool light glows right up to the deck with no gap and no
light sits on the board. The old hull code (`hullPts`, `boardHull`,
`clipBoardLight`, `clip('evenodd')`) is gone.

Fiji's round ground shadow (`actorShadow`) is hidden while she rides
(`ride.attach(actor);if(actorShadow)actorShadow.visible=false;`) and shown again
when she steps off, so no black circle sits on the deck.

`tests/rc24-controls-unit.cjs` samples the erased shape against the true projected
mesh over level, pitched and rolled, mid 180 and Vanity Split poses on Moonmilk
and Thornscript (IoU above .93, hull ratio above 1.25 for Thornscript), checks
the source and explorer pins, and PASS lines stay at 67. All nine root suites and
`../angelboard-protolab` `npm test` pass. Checked in the local preview at
Thornscript freeride start only: the dark slab and the shadow disc are gone there.
The board was not viewed in the 3D park on a phone.

Changed files: `mobility/integration.js`, `explorer.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## Off-screen culling, lighter live boards and a faster ride overlay (25 Dec 2026)

Each WebGL renderer keeps its own view and extracts the six camera frustum
planes on every draw
(`updateFrustum` in `engine.js`), gives each batched group a padded bounding
sphere (`groupBound`, `groupCulled`), and skips the draw call and the live
texture upload for any group that is fully off screen. The sky group, the
software renderer and scenes without a frustum are untouched: `setRoot` clears
the view so the first frame after a room change paints and draws everything.
Each renderer owns its frustum and art bounds, so preview renderers (board and
item inspection, loading ghost) never hide park art; a live board repaints when
any view that draws it can see it.

Live painted canvases (`paintArt`) skip their 14 Hz repaint while their billboard
is outside the frustum. The test uses the previous frame's planes with a 30 % + 3
unit pad, because `env.animate` runs before `draw`; a skipped board keeps its
last texture and repaints from the current time as soon as it comes back into
view. Art planes on dynamic nodes (the EchoDDT cover screens) have no static
bounds and keep repainting as before.

`eraseBoardLight()` no longer calls `closePath()` per triangle: one `fill()`
closes each open subpath implicitly, so the union and every pixel are the same.
`explorer.js` caches the reduced-motion `MediaQueryList` instead of calling
`matchMedia` on every `reduced()` call.

Headless Chrome bench (1280×720, WebGL, 8-10 s pier rides, old and new builds on
the same bench, including a 10 s run with the per-renderer views): JS busy time
per second 337-364 → 180-263 ms, `texSubImage2D` 337-381 → 72-104 ms per run,
billboard canvas paint 798-885 → 238-305 ms, `drawImage` 309-372 → 122-201 ms,
main-thread busy per game frame 16.1-17.0 → 6.2-13.1 ms. Still-mode freeride
screenshots of the old and new builds differ in fewer than 100 pixels above
8/255 (max 11) out of 921,600. `index.html` now sets `og:image`
and `twitter:image` to
`https://fiji-flower.github.io/angelmech-coonglove-flip/assets/share.jpg` for the
GitHub Pages release. All nine root suites keep their PASS counts (rc24 67) and
`../angelboard-protolab` `npm test` passes 61. Not viewed on a real GPU or a
phone.

Changed files: `engine.js`, `explorer.js`, `mobility/integration.js`, `index.html`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## Moon Basin Apartments wall TV: NOW PLAYING screen that follows the park radio (25 Dec 2026)

A new `mobility/sign-art.js` board, `moon-basin-tv` (768 x 1536, painted by
`mbTvCompose`), hangs on a very tall 17 x 34 plane on the south side wall of the
Moon Basin Apartments tower (park x -122, z 172.43, y 19, facing south toward
the park and the pier). It covers 17 x 34 of the 24 x 38 wall and sits on a tile
cabinet 1.5 out from the wall
(`bx(acx,tvY,az0-.72,tvW+4,tvH+2.4,1.5,'#120b26',{texture:'tile',repeat:[4,8],glow:.08})`),
with cyan side tubes, pink top and amber bottom tubes and four static corner
beacons.

The top bezel reads `NOW PLAYING` over a pulsing red `ON AIR` badge, and the
bottom strip names the station (`ASPHALT AQUARIUM FM  ·  88.8` or
`ECHODDT  ·  ULTRA ZONE SKATE PLEX`). The screen shows the station that is on
the park radio (`TuesdayMobility.station()`):

- `aquarium`: the Asphalt Aquarium FM screen. The shared Signalwave ad photo
  (`assets/signalwave/asphalt-aquarium.jpg`, `SIG_AD_IMG`) sits behind a dark
  vignette, with アスファルト水族館 FM above it, the photo in a rounded frame,
  `asphalt aquarium FM` and the neon bar below it, live blue equalizer bars and
  rising bubbles.
- `echoddt`: the EchoDDT screen. The `ECHO_DDT_COVER` Skate Plex cover in a
  mint frame, ✧ SIGNALWAVE 88.8 ✧, `ECHODDT`, `ULTRA ZONE SKATE PLEX`,
  ウルトラ ゾーン スケート プレックス, pastel equalizer bars and a short CRT
  slice glitch every 10 s.

A slow roll band, the live equalizer, the bubbles or the glitch and the
breathing glow keep the screen alive; with reduced motion it holds one frame.
Static layers are cached per station and image load (`mbTvLayer`), and live
frames blit the cache. `tvRev()` returns `MBTV_COVER_LOADED+SIG_AD_LOADED` so
the board repaints when a station image finishes loading.

The station lives in `mobility/integration.js`: module-level `radioStation`,
read by `init()` from the memory card (`m.station==='echoddt'?'echoddt':'aquarium'`),
with exported `setStation(id)` and `station()`. `interface.js` `echoYes()`
calls `Mob?.setStation?.(state.mobility?.station)` after it stores the station,
so the wall TV switches when the TV stack prompt switches the radio.
`decorateHeights.animate` repaints the board at 14 Hz in live frames and at once
when the station or a station image changes
(`radioStation!==dyn.mbTvStation`, `tvRev()`), also on a held reduced-motion
frame.

The TV fits and draws its letters with `fitTracked` and `tracked`, the shared
sign-art helpers. Section 2w-gate of `tests/rc24-controls-unit.cjs` checks the
board, the plane and cabinet, the station API and the animate conditions;
section 2t counts 35 sign-art boards on 47 planes and its live-screen block
switches the station between frames and checks that only `moon-basin-tv`
repaints at once, live and on a held still frame; the echo sandbox checks that
YES sends `echoddt` then `aquarium` to `Mob.setStation` while NO sends nothing.
All nine root suites keep their PASS counts (rc24 67) and
`../angelboard-protolab` `npm test` passes 61. Checked in local in-scene WebGL
renders of the freeride room from the pier, near, low and ride camera poses and
in the live game from a local server (Freeride memory card at the Moon Basin
wall start, headless Chrome at 1280 x 720): the wall TV shows the Asphalt
Aquarium FM screen on the south wall, switches to the EchoDDT screen at the
same spot when `setStation('echoddt')` runs and switches back on
`setStation('aquarium')`, with no console errors. The switch through a click on
the EchoDDT TV stack prompt in the live game and the full ride-through were not
played.

Changed files: `mobility/sign-art.js`, `mobility/integration.js`, `interface.js`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.

## The Lido Mile — city floor plan (25 Dec 2026)

A new plan document, `docs/LIDO-MILE-CITY-PLAN.md`, lays out a 345 m pier
town east of the Freeride Pier. It joins Black Sand Cove behind Coonglove &
Glass (Cove Gate at world x 77, z 21.5) to the Lido Nacre beach (park
x 102..108, z -506..-516), so the hoverboard shore becomes a far shore
reached on the board, by the Sig or on foot. The document is the single
source for the frame (`u` south from the Hinge, `v` east from the park edge
line, `park z = 306 - u / 0.42`), the panels, the 42 lots, the seven gates,
the 19 ride features, the three race formats, the 21 walk anchors, the 18
sign boards, the build notes and the open questions.

Plan only: no game code, data, test or asset changed. Changed files:
`docs/LIDO-MILE-CITY-PLAN.md` (new), `README.md`,
`docs/BUILD-002-RC24-CONTROLS-SOUND.md`. `coonglove-flip.zip` was rebuilt
with the new doc. All nine root suites keep their PASS counts (rc24 67);
the plan was read, not built, so there is nothing to see in a browser.

## The Lido Mile — drawn map, names and sound notes (25 Dec 2026)

`docs/lido-mile-map.png` is the drawn map of `docs/LIDO-MILE-CITY-PLAN.md`:
two panels at 10 px per metre, joined at u 204, with every street, lot,
gate, hill, wall and rail labeled, a key, a cross-section and race notes.

The plan gains section 12 (naming layers, theme directions, name
alternatives, and the lore direction: a recently deserted town kept
flickering by ghosts, raccoons, renewable power and a secret group of
underground ravers who are the last survivors) and section 13 (the sound
plan: bands and point emitters, the flicker layer, the `TuesdayLidoSound`
wiring and the proposed checks). Section 9's short sound list and section
11's lore question point to the new sections.

Plan only: no game code, data or test changed. Changed files:
`docs/lido-mile-map.png` (new), `docs/LIDO-MILE-CITY-PLAN.md`, `README.md`,
`docs/BUILD-002-RC24-CONTROLS-SOUND.md`. `coonglove-flip.zip` was rebuilt.
All nine root suites keep their PASS counts (rc24 67).

## The Lido Mile — map generator tool (25 Dec 2026)

`tools/make-lido-map.py` is the map generator for `docs/lido-mile-map.png`.
It reads the tables in `docs/LIDO-MILE-CITY-PLAN.md` (park ribbon,
cross-section, cross streets, gates, lots, sightseeing, ride features, races,
sign boards, walk anchors) with Pillow and draws the two-panel map at 10 px
per metre (2240 x 2760, RGB), so a change to a plan number redraws the map.
Run `python tools/make-lido-map.py` from the `coonglove-flip` folder; it needs
Pillow and the Georgia, Calibri and Consolas fonts in `C:/Windows/Fonts`.
The plan's drawn-map paragraph names the command. The key of the redrawn map
keeps the same counts (42 lots, 40 shopfronts, 7 gates, 19 ride features,
3 race formats, 21 walk anchors, 18 sign boards, 5 live).

Plan only: no game code, data or test changed. Changed files:
`tools/make-lido-map.py` (new), `docs/lido-mile-map.png` (redrawn),
`docs/LIDO-MILE-CITY-PLAN.md`, `README.md`,
`docs/BUILD-002-RC24-CONTROLS-SOUND.md`. `coonglove-flip.zip` was rebuilt.
All nine root suites keep their PASS counts (rc24 67).

**Board in the world, under-arm carry and the K / K + L holds (25 Dec 2026).**
Fiji can walk with the selected hoverboard under her right arm at her side in
every room. The board keeps the same look and the same .47 scale as the ride
board. `makeCarry` in `mobility/integration.js` keeps the under-arm rig, and
`makeParked` builds the same `board(G,q,id,'low')` mesh at the parked spot in
its room, resting on the room floor or on the park terrain height (`parkY`).
Board state is saved in the memory card as `state.mobility.parked`
(`{room,x,z,yaw}`) or `state.mobility.carrying`; `Mob.init` validates the
parked spot against the room bounds through `parkedFields` and never allows
both at once.

Taking a board off its wall mount in Coonglove & Glass (the inspect panel
button, or hold K beside it) now selects it and puts it under her arm; she
does not mount from the wall. Hold **K** for two seconds to pick up the board
from its wall mount or a parked spot, or to set a carried board down
(`carryToggle` in `interface.js`; `pickUpWallBoard`, `pickUpParked`,
`parkCarried` in `explorer.js`). Hold **K + L** for two seconds to park the
board in the world or mount it again (`mountToggle`): beside a parked board
(within 1.8 m, no facing check) or while carrying it, outside in the Coastal
Alley room or the Freeride Pier. Inside the other rooms she walks with the
board under her arm and does not ride. On the quay she can now ride anywhere
the walk geometry allows, not only east of x 25.20. To step off she must be
at a full stop with polarity lock on (W + S): `rideStopReady` in `explorer.js`
checks `speed <= 0.08`, grounded and `telemetry.mode === "Polarity lock"`;
`stepOffBoard` then parks the board at her spot and `syncBoard` shows the
parked board there. A parked board stays in the world when she leaves the
room, on return and after a reload.

The Freeride Pier now opens on foot with the parked board at the pad (from the
dock, the launch panel or the launch sign). B still returns to Coonglove &
Glass, and parks the board at her spot first if she was riding. On foot in the
pier `Mob.freerideWalk` allows the hills and slopes inside the park bounds and
blocks the bowls; she walks on the terrain surface height with her own camera.
`explorer.js` no longer auto-rides in the pier. The step-off readout shows K
or K + L and the action; releasing a key cancels the hold and starts a new one
for the remaining key (`stepOffKey`). The ride panel help in `index.html`, the
walking hint, ride guide and instruction manual in `interface.js` are updated.
Section 2w of `tests/rc24-controls-unit.cjs` is rewritten for the parked board,
the wall mount carry, the K and K + L holds, the saved parked state, the stop
rule and the pier walking rules; `tests/mobility-ui-unit.cjs` and
`tests/mobility-unit.cjs` are updated. Checked in Node unit tests and source
checks only; not viewed in the browser. Changed files: `explorer.js`,
`interface.js`, `mobility/integration.js`, `index.html`, `tests/rc24-controls-unit.cjs`,
`tests/mobility-ui-unit.cjs`, `tests/mobility-unit.cjs`, `README.md`,
`docs/BUILD-002-RC24-CONTROLS-SOUND.md`. `coonglove-flip.zip` was rebuilt.
All nine root suites keep their PASS counts (rc24 67).

**Playtest fixes for the board carry, parked board and pier launch (25 Dec 2026).**
A browser playtest of the new controls found and fixed four things.
`pickUpWallBoard` in `explorer.js` no longer needs a selected board: holding
K at a wall mount works from a fresh card and selects the nearest wall board
(Moonmilk or Thornscript). `syncBoard` now calls `render.setRoot(sceneRoot)`,
so the under-arm board and the parked board are batched and visible when they
appear or disappear at runtime (before this they were never drawn). Stepping
off (`parkRide`) moves Fiji 0.68 m to her right (or left, then forward, when
blocked) and parks the board at the spot she stopped, so she stands beside it;
setting a carried board down (`parkCarried`) places it 0.8 m in front of her
(or right, left, back when blocked) instead of under her feet; `launchPier` in
`interface.js` parks the board 0.85 m to the side of the pad spawn (or the
other side, then in front) so she does not arrive on top of it. The walking
hint now updates right after a carry, set-down or pick-up (`rideHUD(null)` in
`carryToggle` and the mount panel button); the indoor hint says "set down the
board"; the K + L readout says "Mount" indoors and the toast explains that
riding is for outside; the K readout says "Pick up" only near a mount or a
parked board; the B toast in the pier says whether she was riding, carrying or
leaving the board. The `parkRide` and `launchPier` source pins in
`tests/rc24-controls-unit.cjs` match the new code. Playtested in headless
Chrome (GPU WebGL) with real key holds and screenshots: wall take-off with both
boards, under-arm carry in Coonglove & Glass and across the door, indoor and
coast set-down, coast mount, step-off with and without polarity lock, remount
beside the parked board, pier hill walking, hill set-down, pier mount and
step-off, launch pad arrival, B back to the atelier and parked board
persistence after reload. rc24 67 PASS and mobility-ui 2 PASS;
`coonglove-flip.zip` is rebuilt.

## The Lido Mile — philosophy and lore connections (26 Dec 2026)

A new design-bible note, `docs/LIDO-MILE-PHILOSOPHY.md`, connects the Lido
Mile shops, jokes, signs and lore to nine AngelMech philosophical
archives: The Afterlife of Rhythm, Recorded Truth and Retained Truth,
Semantic Patina, The Inheritance of Motion, Chromatic Resonance, The
Persistence of Connection, The Right to Remain Unfinished, The Tenderness
of Finite Things and The Two Cats. The note has 16 sections: the ground
rules (the ordinary anchor, no new answers, nothing collected, show by
use, the town never winks, one frequency per ghost, slow light,
everything optional), one section per archive, the town's own story, the
directions for the next map pass, a shop index for all 42 lots and 13 open
questions with recommended answers. Its additive ideas include the
turbine sign "TIDE TURBINE — OUTPUT: ENOUGH — INVOICE: NONE.", the
stencil "NO INVOICE. NO ACHIEVEMENT. NO PROOF OF AUTHORSHIP.", an optional
Listen prompt at the Hairpin Pier, the Unfinished Archive shelf at C3, the
"OBSERVED — NOT CONFIRMED" stamp at A4, "NEXT TRAM: WHENEVER." on the
far shelter, rider glyphs for the shortcuts, a polished rail grip at the
Finish, a blank top record line at the Grandstand, two wordless
jetpack-culture hints, one hue per district, 2–3 LED wall panels, a
営業中 "STILL PLAYING" lamp, the ghost keeper table (each ghost has one
channel and at most one plain line; the arcade ghost at C2 listens through
the GHOST MODE cabinet) and the far light at the Hairpin Pier.

`docs/LIDO-MILE-CITY-PLAN.md` gains the creator's changes: the town
emptied on Tuesday 22 December when the harbour ferry crashed in the bay
(cause open: an earthquake or an underwater or underground mystery)
instead of a plague; the town runs on tideglow, a living glow-algae
liquid; the Second Breakfast sign reads "BACK IN 15 MINUTES — DEC 22,
TUESDAY"; the counters add 22 December; ghost keepers have individual
channels; the note is named in the header, section 11.6, section 12 and
the footnote.

Plan only: no game code, data, map or test changed, and
`docs/lido-mile-map.png` is unchanged. Changed files:
`docs/LIDO-MILE-PHILOSOPHY.md` (new), `docs/LIDO-MILE-CITY-PLAN.md`,
`README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`. `coonglove-flip.zip`
was rebuilt. All nine root suites keep their PASS counts (rc24 67).

## The Lido Mile — four more philosophical archives (26 Dec 2026)

`docs/LIDO-MILE-PHILOSOPHY.md` now connects thirteen AngelMech archives
to the town. Four chapters are new: Reciprocal Recognition (section 13:
the arcade GHOST MODE cabinet answers Fiji's last moves after a
three-second interval; the shelter and Slot benches allow sitting with no
scripted exchange; "Still there?" / "Still yours." stay private), The
Remembered Grid (section 14: the plan's visible, hidden, buried and
remembered map layers already follow the codex; one optional small
luminous seam is the town's only Grid clue; the tideglow is not the
Grid; nothing is unlocked and care matters even if the Grid never
responds), The Meridian (section 15: one return sill at Bowl Lane's
town-side strip, three silver frames at 2.7 m centres with seafoam,
violet and champagne bands, a flush sealed lid, three quiet ceramic
clicks, a bypass-cover line drawing of the town's doors, and the run
time kept apart from the delivery time) and The Chemical Wedding
(section 16: small metal details readable by wear — gold tide-gauge
line, silvered cinema ticket hatch, copper cinema awning, iron vane and
rust stain at the Depot, tin and bronze star tags at the Pit Stop, lead
weight behind the Hinge buffer's inspection pane, the glove outline on
B1's warm stone and the A6 wedding spot of moving light; mercury stays
sealed).

The note now has 20 sections: the new chapters are 13 to 16, the town's
story (the ferry crash, the dated sign, tideglow) is section 17, the
map-pass directions are 18, the shop index is 19 and the 18 open
questions are 20. The shop index gains the new echoes, two ground rules
are added (the answer is not owed; the material carries the sign), and
`docs/LIDO-MILE-CITY-PLAN.md` pointers to the note now name sections 17
and 17.2.

Design note only: no game code, data, map or test changed, and
`docs/lido-mile-map.png` is unchanged. Changed files:
`docs/LIDO-MILE-PHILOSOPHY.md`, `docs/LIDO-MILE-CITY-PLAN.md`,
`README.md`, `docs/BUILD-002-RC24-CONTROLS-SOUND.md`.
`coonglove-flip.zip` was rebuilt. All nine root suites keep their PASS
counts (rc24 67).

**Final codex archives and the lido/ page (26 Dec 2026).** Design notes
only. Fiji — EntityProfile, Lance — EntityProfile, Mercurial
Architecture and Mirror of the Deep were added to
`docs/LIDO-MILE-PHILOSOPHY.md` as chapters 17 to 20: Fiji's four habits,
saltwater mornings, everywhere kit, pattern mind, Artist's Edition
palette and motion identity; Lance's repair rule (a crack is damage, a
flaw is a face), the tanks and their ALL CAPS labels, the white cat, the
music corner, stargazing, the ledger in objects, plainly spoken love,
the one Drop, the voice archive and the hard boundaries (no Lance ghost,
no cause or date of absence, no second Drop, no completion of the tide
sentence); Mercurial Architecture's five structures (Tidal Harps,
Sulfuric Wells, The Meridian, Mirror of the Deep, Acoustic Chamber),
Resonance Cartography, the colour key, Minamata and stewardship, and the
one-silhouette rule; and Mirror of the Deep's liquid-mirror section,
footstep timing, the Chamber's shared-clock question, the sketchbook
page and the first playable booth. The town's story, map pass, shop
index and open questions moved to sections 21 to 24. Section 3 now links
all seventeen archives to their chapters, and four open questions are
added (19 to 22). `docs/LIDO-MILE-CITY-PLAN.md` pointers now name
sections 21 and 21.2. `docs/lido-mile-map.png` (version 1, 25 Dec 2026)
is committed and pushed to GitHub, and a small GitHub Pages page under
`lido/` lists the map, the documents and the archives; version 1 stays
for side-by-side review against later layouts. No game code, data, map
or test changed; `coonglove-flip.zip` was rebuilt.

## Nacre Promenade two-level map plans (26 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN.md` (new) holds the two-level Lido Mile proposal built from the creator's Nacre Promenade notes: the bottom floor with eight larger shops (Second Bloom, Soft Circuit, Common Frequency, Afterimage, Little Ritual, Unfinished Things, The Molting Room, Pelagic Commons), the ten principles as street systems, the four quarter palettes, the black-to-pink-to-pale sand line, the Coastal Symphony storefront table, the shared vertical rules, plans A, B and C, name ideas and open questions N1 to N12.
- New maps: `docs/lido-mile-map-v2a.png` (A The Long Stair), `docs/lido-mile-map-v2b.png` (B Twin Stairs & Crescent) and `docs/lido-mile-map-v2c.png` (C The Undercroft), each 2920 x 3040 with the top-floor version 1 city strip, the bottom floor, a section, the eight shops, the four palettes and the sand line. Drawn by `tools/make-promenade-plans.py` (helpers in `tools/promenade_kit.py`, `promenade_city.py`, `promenade_plans.py` and `promenade_panels.py`), which reads `docs/LIDO-MILE-CITY-PLAN.md` for the city strip. The plans are proposals only and none is chosen; `docs/lido-mile-map.png` (version 1) is unchanged.
- `lido/index.html` shows version 1 next to the three proposals and links the new plan. `docs/LIDO-MILE-PHILOSOPHY.md` section 22 ("Map versions") and `docs/LIDO-MILE-CITY-PLAN.md` section 4 point to the new plans. `README.md` is updated. `coonglove-flip.zip` is rebuilt. The maps were checked as PNG previews; the shelf page was checked as HTML and local file links, not viewed in a browser.

## Nacre Promenade version 3 plans (26 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN-V3.md` (new) holds the second-pass two-level plan built on the real coordinates: coast room from `coast-geometry.js` (Coastal Alley, East Pier arcade pier x 3.435–26, z 10.375–17.045; Eastern Pier decks x 26–53.39, z 11.74–24.40; Black Sand Cove; Coonglove & Glass x 58–74, z 13.71–33.71; the Sig 55.65, 25.85) and Freeride Pier from `mobility/rooftop-course.js` at 0.42 m per unit (90.72 × 346.92 m; Moon Basin Apartments x −134..−110, z 174..292, roof +16.0 m; tile avenue x −80..−48, 13.44 m wide; Lido Beach z −518..−432; checker terrace, opal pavilion, lifeguard tower, Motel Nacre, bowls, hills).
- New bottom floor: Nacre Promenade deck X 54–110 m, Y 36.74–510; eight shops doubled (fronts 44–56 m, depth 32 m; Little Ritual, Unfinished Things, The Molting Room and Pelagic Commons have 2 rooms and an upstairs at +4.2 to +8.4 m); Lido Beach west with a bending shore; Nacre Heights block X 114–163.56 (Y 250–358.36 in plan A, Y 396–504.36 in plan B); stair 6.72 m wide (half the 13.44 m tile walkway) rising +12.0 m to the first floor (Lido Mile city, version 1 layout); alien botanical hill framing the stair; Freeride Pier turned 90° at X 30–376.92, Y 520–610.72 with gates G2..G7 on its north edge; The Tidal Lido (tide pools, floating stage, night market) replaces the v2 sports-park plot.
- New maps: `docs/lido-mile-map-v3a.png` (A · The Stair at Nacre Heights) and `docs/lido-mile-map-v3b.png` (B · Nacre Heights beside the park), 2920 × 3980 px, drawn by `tools/make-promenade-v3.py`. `lido/index.html` shows v1, v2 and v3 side by side. Version 1 and the v2 maps are unchanged. `README.md` is updated; `coonglove-flip.zip` is rebuilt. The maps were checked as PNG previews; the shelf page was checked as HTML and local file links, not viewed in a browser.

## Nacre Promenade version 4 plan (26 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN-V4.md` (new) and `docs/lido-mile-map-v4.png` (2920 × 6340 px; bottom floor y 0 and top floor +12.0 m, north up, 5 px = 1 m, frame X 0–380 m, Y 0–640 m) follow v3b with the creator's third brief. Drawn by `tools/make-promenade-v4.py`.
- Bottom floor: coast room in true coordinates; Nacre Promenade deck X 54–110, Y 36.74–510 with the shop row X 70–102 as open under-croft deck; Lido Beach (sand −0.45 m) plus Nacre Riviera, a 7 m terrace ribbon at the shore Y 150–400; Nacre Heights block X 114–163.56, Y 396–504.36 with Moon Basin Apartments X 114–124.08, Y 454.9–504.36; stair X 140.04–146.76, Y 446.4–468.0 rising +12.0 m, alien botanical hill around it; Freeride Pier turned 180° from v3b: X 30–376.92, Y 520–610.72 (old Lido shore west, old east edge and gates on the south edge; G2 X 335.9–341.9, G3 273.9–277.9, G4 166.4–171.4, G5 143.5–146.4, G6 79.4–84.4, G7 31.7–35.9); Dreampunk Relay, new zone X 182–368, Y 404–514.
- Top floor (+12.0 m): plate X 46–170, Y 36.74–510; Nacre Riviera terrace X 46–70; eight doubled shops X 70–102 (fronts 44–56 m, 32 m deep; four with 2 rooms + upstairs); back lane X 102–110; landing plaza X 110–170, Y 381.94–510 with the stair head and the Moon Basin roof; Lido Mile city X 114–169, Y 36.74–381.94 (version 1 layout, 42 lots, rotated to run north–south, gates on the west edge); open air east of X 170. The Tidal Lido is dropped.
- `lido/index.html` shows v4 beside v1, v2 and v3; `README.md` is updated; `coonglove-flip.zip` is rebuilt. The map was checked as PNG previews; the shelf page was checked as HTML and local file links, not viewed in a browser.

## Nacre Promenade version 5 plan (27 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN-V5.md` (new) and `docs/lido-mile-map-v5.png` (3280 × 5840 px; bottom floor y 0 and first floor +16.0 m, north up, 4 px = 1 m, frame X −100…460 m, Y 0…660 m) follow v4 with the creator's fourth brief. Drawn by `tools/make-promenade-v5.py`.
- Bottom floor: coast room in true coordinates; Lido Beach widened west–east (shore out to X −80, sand up to ~135 m wide); The Tidal Lido back on the sand at X −62…−14, Y 362–448 (tide pools, floating stage, night market); Sunset Courts (the v2 sports park) back on the sand at X −4…44, Y 366–446 (full + half basketball, roller rink, bleachers); Freeride Pier keeps the v4 180° turn with nothing inside changed (X 30–376.92, Y 520–610.72; gates G2 X 335.9–341.9, G3 273.9–277.9, G4 166.4–171.4, G5 143.5–146.4, G6 79.4–84.4, G7 31.7–35.9) and sits on a sand peninsula (sand X 0–458, Y 497–650); Nacre Heights attached at the park east end, rotated with the park (city X 376.1–429.8, Y 518.3–612.4; Moon Basin Apartments X 321.5–371.0, Y 509.1–519.2, roof +16.0 m); the separate Nacre Heights block X 114–163.56, Y 396–504.36 is removed; the new Dreampunk Relay zone X 182–368, Y 404–514 is deleted and the existing park building (x 86–108, z 224–300, +18.6 m → X 342.5–374.4, Y 601.5–610.7) is marked; Nacre Riviera is marked as part of Freeride Pier (west district, z −520…−234 → X 30–150.1).
- First floor (+16.0 m): plate X 46–170, Y 36.74–510; west balcony X 46–70 (24 m) over the beach; eight doubled shops X 70–102 (fronts 44–56 m, 32 m deep; four with 2 rooms + upstairs at +20.2 m proposed); back lane X 102–110; the stair in the Nacre Plaza lane X 70–102, Y 260.64–267.36 (ground y 0 → first floor +16.0 m, head at X 102); south terrace X 110–170, Y 381.94–510; Lido Mile city X 114–169, Y 36.74–381.94 (version 1 layout, 42 lots, rotated to run north–south); ground floor drawn faint below; open air east of X 170.
- `lido/index.html` shows v5 beside v1, v2, v3 and v4; `README.md` is updated; `coonglove-flip.zip` is rebuilt. The map was checked as PNG previews; the shelf page was checked as HTML and local file links, not viewed in a browser.

## Nacre Promenade version 6 plan (27 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN-V6.md` (new) and `docs/lido-mile-map-v6.png` (3950 × 5872 px; bottom floor y 0 and first floor +16.0 m, north up, 4 px = 1 m, frame X −340…380 m, Y 0…664 m) follow v5 with the creator's fifth brief. Drawn by `tools/make-promenade-v6.py`.
- Bottom floor: the real park data (`mobility/rooftop-course.js`, `riviera.z0 = bounds.z0`) confirms Nacre Riviera is Freeride Pier's own south district (z −520…−234). Freeride Pier is reflected on the X axis from v5 and moved west: X −292.08…54.84, Y 520–610.72 (reflection only; X = −292.08 + (z + 520) × 0.42, Y = 610.72 − (x + 108) × 0.42); gates G2..G7 on the north edge Y 520 (G2 X 14.7–19.1, G3 −48.1…−44.2, G4 −134.3…−129.3, G5 −159.3…−156.4, G6 −221.3…−216.3, G7 −290.4…−286.2); Nacre Riviera at the west tip (X −292…−172), its Lido Beach X −291.2…−255.1 with the shore bank (z −500) at X −283.7 dropping to the ocean; Dreampunk Relay building (x 86–108, z 224–300, +18.6 m) at X 20.4–52.3, Y 520–529.2.
- Nacre Heights meets the promenade south end: X 54–107.8, Y 518.3–612.4, steps X 54–107.8, Y 510–518.3; tile walkway X 54–106.9, Y 585.5–599.0; gate z 309 at X 56.1; six towers. Moon Basin Apartments at the south: X −0.6…49.0, Y 611.6–621.6, roof +16.0 m.
- Curved shoreline sand peninsula X −302…112, Y 510–651; Lido Beach shore out to X −106 (sand up to ~160 m wide); The Tidal Lido X −78…−30, Y 366–452 (48 × 86 m); Sunset Courts X −18…30, Y 368–448 (48 × 80 m); palapas along the shore; bonfire rings by the courts.
- Cove Bridge (N29): 18 m footbridge, 4 m wide, from Black Sand Cove at G1 (77, 21.5) over the bay to the promenade north deck at X 94–98, Y 36.74. The free observation deck X 44–54, Y 462–498 now looks south and west over the skatepark.
- First floor (+16.0 m): unchanged plate, west balcony, eight doubled shops, back lane, stair in the Nacre Plaza lane and Lido Mile city; new communal waterfront pool on the south terrace X 120–148, Y 452–490 (28 × 38 m) beside Pelagic Commons (Y 444–500) and the park (N28).
- `lido/index.html` shows v6 beside v1–v5, and puts v6 next to v1 (the original) in two zoomable scrollboxes; `README.md` is updated; `coonglove-flip.zip` is rebuilt. The map was checked as PNG previews; the shelf page was checked as HTML and local file links, not viewed in a browser.

## Nacre Promenade version 7 plan (27 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN-V7.md` (new) and `docs/lido-mile-map-v7.png` (3950 × 7080 px; three panels: bottom floor y 0, first floor +16.0 m, vertical view; north up, 4 px = 1 m, frame X −340…380 m, Y 0…664 m) follow v6 with the creator's sixth brief and six reference photos. Drawn by `tools/make-promenade-v7.py`.
- Tidal Lido rebuilt: a curling wave on the sand, X −99…47, Y 300–480 (1.58 ha, ≈ 3.8× the v6 48 × 86 m stage), wrapping the Sunset Courts (unchanged, X −18…30, Y 368–448) and opening to the promenade; entry steps X 46–54, Y 340–348.
- Flow Yard: Flow Track pump loop (3.6 m ribbon, X −90…−32, Y 354–403, ≈ 163 m), V-ramp duo (X −92…−72, Y 336–348, 4.6 m), ocean ledge (X −95…−93, Y 409–437), Barrel Bowl (2.8 m deep, centre 17.5, 319). Boost Run: 5 m hoverboard track, ≈ 267 m, (47, 342.5) → (39, 463), 9 boost pads.
- Tide Lagoon: Kelp Pool, Glass Pool and the stage pool with the floating stage (centre −55, 446; pool r 8 m, stage r 5 m, top +0.5 m). Xenoflora Garden: 3 beds in the south arm (X −34…30, Y 465–478) and 3 patches on the open sand at (40, 256), (30, 214), (15, 172).
- Shell pavilions: Kelp House glasshouse (X −23…5, Y 303–333, 8.8 m), Barrel Shell (X 7…27.5, Y 305…332, 9.0 m), Tidegate shade fan (X 26…45, Y 320–339, 7.5 m). Palapas: 6 along the shore north of the Lido (Y 96–262) and 2 south (Y 470, 486); bonfire rings stay.
- Vertical view (panel 3): section A–A′ west → east at Y 330 (X −116…193 m; along 9.2 px = 1 m, heights ×1.85) and section B–B′ north → south at X −58 (Y 278–502 m; along 12.5 px = 1 m, heights ×2.4), with a heights panel and questions N30–N33.
- Unchanged from v6: Freeride Pier reflected, Nacre Heights, Moon Basin Apartments, curved shoreline and peninsula, Cove Bridge, observation deck, stair, eight doubled shops, back lane, Lido Mile city, communal waterfront pool. `lido/index.html` shows v7 at the top and puts v7 next to v1 in the two zoomable scrollboxes; `README.md` is updated; `coonglove-flip.zip` is rebuilt. The map was checked as PNG previews; the shelf page was checked as HTML, local file links and a browser preview.

## Nacre Promenade version 8 plan (27 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN-V8.md` (new) and `docs/lido-mile-map-v8.png` (3950 × 8340 px; four panels: bottom floor y 0, first floor +16.0 m, vertical view, clearance view; north up, 4 px = 1 m, frame X −340…380 m, Y 0…664 m) follow v7 with the creator's seventh brief. Drawn by `tools/make-promenade-v8.py`.
- Real park metres: park unit × 0.42 m (`PARK_SCALE` in `mobility/rooftop-course.js`). v6 and v7 printed park heights in park units as metres. Corrected: Signal Spire 20.6 u = 8.65 m · Pirate TV, Slush House, Dreampunk Relay 18.6 u = 7.81 m · Lido lifeguard tower 21.0 u = 8.82 m · opal pavilion 8.6 u = 3.61 m, colonnade 16.8 u = 7.06 m · Motel Nacre 7 u = 2.94 m · rooftop deck 7.2 u = 3.02 m · Moonspire terrace, bridge, overlook 9 u = 3.78 m · Lantern balcony, Tideglass annex 8.2 u = 3.44 m · Slush House sky rail 19.6 u = 8.23 m · hills: Tidal ridge 11 u = 4.62 m, Breakwater descent 17 u = 7.14 m, Lantern rolling street 6 u = 2.52 m, Nacre Riviera west hill 23 u = 9.66 m, east hill 21 u = 8.82 m, Lido dunes 1.93 / 1.85 m · Nacre Heights gate 15 u = 6.30 m · Moon Basin Apartments roof 38 u = 15.96 m ≈ +16.0 m, lobby ceiling 13.2 u = 5.54 m. Nacre Heights towers stay 15.96–26.88 m. Bowls and ramps were already in metres.
- Clearance view (panel 4, y 7028–8208 px): north-looking elevation, plan X −300…180 m (5.79 px = 1 m), 18 px = 1 m high, ground at y 0, +16.0 m gold dashed datum, first-floor plate X 46–170 dashed at 15.2–16.0 m, shapes far → near, clearance arrows and tags, and a ladder of 18 real pieces with a gold tick at 16.0 m; notes column with the correction and questions N34–N35.
- Clearance result: nothing in Freeride Pier reaches +16.0 m. Tallest: Nacre Riviera west hill 9.66 m (X −216.5…−178.7, Y 593.1–609.0) → 6.34 m clear; east hill and Lido lifeguard tower 8.82 m → 7.18 m; Signal Spire 8.65 m → 7.35 m; Slush House sky rail 8.23 m → 7.77 m; Slush House, Pirate TV and Dreampunk Relay roofs 7.81 m → 8.19 m; Breakwater descent 7.14 m → 8.86 m; opal pavilion colonnade 7.06 m → 8.94 m; Nacre Heights gate 6.30 m → 9.70 m.
- Where the first floor sits: plate X 46–170 ends at Y 510; park gates G2..G7 at Y 520 (10 m south of the plate); nearest piece Dreampunk Relay (X 20.4–52.3, Y 520.0–529.2) overlaps the plate in X (46–52.3) but not in Y; Nacre Heights towers are the only real pieces above +16.0 m.
- Unchanged from v7: the curling Tidal Lido, Flow Track, Boost Run, Tide Lagoon, Xenoflora beds, Kelp House glasshouse and the other shell pavilions, vertical view, Freeride Pier reflected, Nacre Heights, Moon Basin Apartments, shops, pool, Lido Mile city. `lido/index.html` shows v8 at the top and puts v8 next to v1 in the two zoomable scrollboxes; `README.md` is updated; `coonglove-flip.zip` is rebuilt. The map was checked as PNG previews; the shelf page was checked as HTML and a browser preview.

---

## Angel City build 1 — Nacre Heights opens (27 Dec 2026)

**Scope and creator answers.** The creator approved the v8 Nacre Promenade plan and answered its two open questions. **N34** — keep the park open above +16.0 m; no balcony and no skybridge over the park now. **N35** — the skybridge from the south terrace (Y 510, +16.0 m) to the Moon Basin Apartments roof is deferred to a later pass. Angel City build 1 is the first piece of the plan in the game: the Nacre Heights slab is real playable ground for the ride and on foot, and the retrofuturist angel quarter stands on it. The full v8 two-floor town (the +16.0 m first floor, shops, pool and the towers behind) is **not built yet**. Full notes and measurement tables: `docs/ANGEL-CITY-BUILD-1.md`.

**The invisible wall at the park north edge is gone.** The static park record stays `C.bounds = {x: 108, z0: -520, z1: 306}`. A new play bay `nacreHeights.play = {x0: -111, x1: 111, z0: 304, z1: 431}` (`mobility/rooftop-course.js`) opens the slab. In `mobility/integration.js` the ride clamp uses the bay north of z 304 (x ±110, z 430, one unit inside the bay edges) and keeps the park limits and the Moon Basin hotel bay south of z 304; `freerideWalk` allows the bay with a 0.5-unit margin and blocks the Nacre solids (0.6 expanded) and round posts (radius + 0.6) there; the Freeride Pier room in `TuesdayDisc.rooms.freeride` takes bounds x ±111, z 304..431 (scaled by `PARK_SCALE`) with the sub label `Coastal mobility court · Angel City`. `terrainBase()` attaches `nacreColliders` and names the ground `Nacre Heights avenue` (x −80..−48) or `Angel City plaza` for x −113..113, z 304..433. A new route **Angel City avenue** (`heights`, start x −64, z 320, yaw 0; `Mob.pad('moonmilk', 'heights')` faces north) joins `Mob.routes`.

**Colliders (`nacreColliders`, 17 solids, 33 round posts).** Solids: the six skyline towers 0..h, the two Nacre Heights gate columns at z 309 (px ±1.7, z ±1.7, y 0..12), four avenue planters at z 320.5 and 376.5 (x −85.2..−83.2 and −46..−44, y 0..1.16), the Seraph plinth (x 42..54, z 360..372, y 0..0.9) and four Sky Circle benches (y 0..0.85). Round posts: 8 avenue lamp poles north of z 304 at x −82.6 and −45.4, z 326/354/382/410 (r 0.22, y 0..4.2), 14 Nacre palms (r 0.52, full trunk; the ten avenue palms and the four new Sky Circle corner palms), the two ANGEL CITY arch columns at x −82.4 and −45.6, z 428.4 (r 1.25, y 0..21), the Seraph spire at (48, 366) (r 1.9, y 0.9..40.6) and the 8 halo ring lamps at radius 10.4 around the Sky Circle (angles k × π/4 + .39, r 0.24, y 0..4.8). `nacreHeights.colliders` stays the Moon Basin lobby list (`hotelColliders`); the new list is also `nacreHeights.angelColliders` and `RooftopCourse.nacreColliders`.

**Angel City decor (all in `decorateHeights()`).** Six gold halos (`dyn.halos`, flat, tilt 0.16, spin 0.5 + ti × 0.09) sit over the skyline crowns at y = h + 4.55, radius 2.9, each with a hot inner ring and two orbiting pearl lights. The **ANGEL CITY** arch stands over the avenue at z 428.4: two 8-block pastel and chrome-tile pylons at x −82.4 and −45.6 (blocks 3.4 × 2.52 × 2.6, centres y 1.3..19.5, top 20.8), pink and cyan seam tubes, chrome capitals, diamond beacons and two pearl lights each; a tile cabinet (29.7 × 7.9 × 0.7 at z 428.75) with the live painted board `angel-city-arch` (28.8 × 7.2 centred y 16.6, art at z 428.37, rotation π, facing south toward the park); pink pilaster tubes, a cyan top tube and a gold bottom tube; a seven-ray gold sunburst crown around a pearl sun at y 21.4 (ray length 2.6); a tilted gold halo at y 28.0, radius 4.9 (tube 0.3, hot inner ring 4.35, pink outer ring 5.6, four orbiting pearls, spin 0.34); and twin 8-feather wings rooted at x −80.9 and −47.1, y 20.3, z 426.95 in front of the pylon faces (angles 82..12°, lengths 5.6..10.0..6.2). The **Halo Court** floor medallion sits under the arch at (−64, 418.5): indigo discs 8.2 / 5.3 / 1.7, a gold ring at radius 7.95 and 16 alternating gold and cyan rays. The **Sky Circle** plaza at (48, 366) has indigo discs 12.7 / 8.5 / 4.4, a cyan ring at 12.45 and a pink ring at 6.7, 32 sunburst rays (inner radius 6.9, outer 12.2 / 10.2 / 8.9 / 10.2), a gold dome and 12 floating sparkles. The **Seraph** stands at its heart: a stepped plinth of three drums (radius 6.0 / 5.2 / 4.4, top 0.91) with a chrome cap; a four-segment octagonal spire from y 0.9 to 39.8 (radii 1.9 → 1.7 → 1.45 → 1.15 → 0.5) with chrome bands at 0.98 / 12.4 / 22.9 / 32.4, lit windows on four faces, pink and cyan neon seams and a gold ball crown at 40.05 / 40.62; twin 8-feather wings rooted at x 46.9 and 49.1, y 15.6 (angles 80..10°, lengths 5.4..9.8..6.0); and an upright halo at y 33.6, radius 7.4 (tube 0.3, hot inner ring 6.7, pink outer ring 8.12, four orbiting pearls, spin 0.42, tilt 0.16, axis z). Eight **halo ring lamps** stand at radius 10.4 around the Sky Circle: a 4.1-tall pole, a 4.6-long cross arm along z and three pearl globes (top at y 4.55, ends at y 3.62, z ±2.3) that bob as `dyn.lanterns`. Four **benches** at (48, 352.2), (48, 379.8), (34.2, 366) and (61.8, 366). A **north balustrade** at z 431.25 (37 posts from x −108 to 108 every 6 units, pearl caps, gold top tube, lilac mid tube) and **side balustrades** at x ±111.25 (posts z 306..430 every 6.2 units, corner posts at z 431.25). A pastel 12-unit **plot grid** on the east half (x −12..108, z 308..428, beams at y 0.045) and a **north sea strip** (928 × 145 park units = 389.8 m × 60.9 m, park z 375..520, top y −0.6233 at the Freeride sea level) that closes the water at the slab edge. Four new **palms** join `H.palms` at the Sky Circle corners (32, 350), (64, 350), (32, 382) and (64, 382) (seeds 65–68; 46 palms in all). The twelve dark **horizon blocks** that used to stand at park z ≈ 352 moved north across the water to park z ≈ 470..499 (`(z1 + 150) * SCALE + 8`), because their old row now stands inside Angel City.

**Animation and live boards.** `dyn.halos` drives all eight halos in `decorateHeights.animate`: flat halos ('y') turn `g.r[1] = base + t * spin` and their pearls orbit at `s.r[1] = −t * (spin × 1.7 + 0.35)`; the upright Seraph halo ('z') turns in its own plane at `s.r[2] = t * spin`; reduced motion holds `g.r = [tilt, base, 0]`, `s.r[1] = 0`, `s.r[2] = 0`. `halos: 8` is added to the `decorateHeights` return. `angel-city-arch` (1024 × 256) is defined in `mobility/sign-art.js` with `hgCompose(..., 'ANGEL CITY')`, so it shares the calm 54 s sun cycle and reflective chrome marquee with the Nacre Heights gate and the Moon Basin Apartments board. `decorateHeights.animate` paints it with the same 14 Hz throttle (`G.paintArt('angel-city-arch', 0, true)` when still, `G.paintArt('angel-city-arch', t, false)` live); there are now 36 painted boards on 48 planes.

**Field map.** `fieldmap.js` draws the Angel City avenue tint, the six skyline tower footprints, the Sky Circle ring (radius `seraph.r` × `PARK_SCALE`) and the arch marker in the Freeride Pier map. The room bounds change also widens the pier map and radar to the Nacre Heights bay.

**Tests.** `node tests/rc24-controls-unit.cjs` now runs 68 PASS lines: the new block 2r-angel checks the play bay, the room bounds and sub label, terrain names and both collider lists, `freerideWalk` inside and around the bay, the ride from z 250 through the gateway at 309 and up the avenue to the bay clamp at z 430, the return ride south, stops at a gate column, Opal Arms and the Seraph plinth, the east bay clamp at x 110, the route, start and pad, the halos live and still, the `angel-city-arch` board and its `hgCompose` definition, the field map and the docs. Earlier checks keep their meaning; 2g uses the new room bounds, 2r/2t/2w use the new counts (36 boards, 48 planes) and paint order, and the old 2r message about the gate columns says the park record stays at z 306 while the play bay opens the slab. The map, docs and zip (`coonglove-flip.zip`) are rebuilt.

## Nacre Promenade version 9 plan (27 Dec 2026)

- Design only; no game code, data or test changed. `docs/LIDO-MILE-PROMENADE-PLAN-V9.md` (new) and `docs/lido-mile-map-v9.png` (3950 × 9100 px; four panels: bottom floor y 0, first floor +16.0 m, vertical view with section A–A′ at Y 330 and section C–C′ along the walkway at Y 592.24, and the East Extension zoom at 12 px = 1 m; north up, 4 px = 1 m, frame X −340…380 m, Y 0…664 m) follow v8 after Angel City build 1 with the creator's eighth brief. Drawn by `tools/make-promenade-v9.py`, which imports the unchanged `tools/make-promenade-v8.py` as its base.
- Nacre Promenade at grade (y 0): X 54–110, Y 36.74–510; boardwalk X 54–70 (16 m), eight doubled shops X 70–102 (32 m) at grade, single storey now (+6.0 m roofs), back lane X 102–110 (8 m), open to the sky; Nacre Plaza lane stays wide with no stair; forecourt X 54–107.76, Y 510–518.32 level with Nacre Heights. The v8 west balcony (X 46–70), the shops on the first floor and the Nacre Plaza stair are gone. Some shops may get a second storey later, designed one by one (N36).
- First floor (+16.0 m) begins at X 110: plate X 110–170, Y 36.74–612.085 (60 × 575.35 m = 34,521 m², 3.45 ha) on piles over the bay — east gallery X 110–114, Lido Mile city X 114–169 / Y 36.74–381.94 (unchanged), south terrace X 110–170 / Y 381.94–518.635 with the communal pool X 120–148 / Y 452–490, Nacre East Terrace Y 518.635–612.085; open air east of X 170.
- Grand Stair: foot X 107.34 (bay end, park z 431; east of the ANGEL CITY arch at X 106.65), centred on the walkway axis Y 592.24, 16.8 m wide (Y 583.84–600.64, park x −84..−44), 80 risers × 0.2 m = 16.0 m, tread 0.42 m, flights 30 / 25 / 25 risers, landings 3.2 m at X 119.94–123.14 (+6.0 m) and X 133.64–136.84 (+11.0 m), head X 147.34 (+16.0 m), run 40.0 m. Stair well X 110–147.34 open in the plate; stair head X 147.34–170.
- East Extension: bay ends z 431 → X 107.34; side balustrades x ±111.25 → Y 518.635 and 612.085 continued east to X 170 with an end balustrade. Ground slab X 107.34–170, Y 518.635–612.085 (62.66 × 93.45 m, 5,855.6 m²; park x ±111.25, z 431.0–580.2) at y 0 on piles over the bay. East Court under the plate: columns on the X 110 / 140 / 170 lines, 6 future plots 17 × 26 m (X 112–129, 131.5–148.5, 151–168; Y 521–547 and 551–577), south gallery Y 600.64–612.085. Nacre East Terrace above: halo medallion r 11 m at (136, 546), 8 ring lamps r 13 m, 3 benches, 4 palms, 2 future pavilion plots X 152–168 (Y 523–546 and 550–573).
- Unchanged from v8: Tidal Lido, Flow Track, V-ramp duo, Barrel Bowl, Kelp House, Barrel Shell, Tidegate fan, Tide Lagoon, Xenoflora, Sunset Courts, Lido Beach, reflected Freeride Pier, Nacre Heights & Angel City build 1, Moon Basin Apartments, Lido Mile city, the pool, Cove Bridge, observation deck, N34 (park open above +16.0 m) and N35 (skybridge deferred). Questions N36–N40 are new. `lido/index.html` shows v9 at the top and puts v9 next to v1 in the zoomable scrollboxes; `README.md` is updated; `coonglove-flip.zip` is rebuilt. Tests: `node tests/rc24-controls-unit.cjs` stays at 68 PASS (no game code changed). The map was checked as PNG previews; the shelf page was checked as HTML and the preview site was redeployed.

## File:// image pack for the sign photos (27 Dec 2026)

- **Symptom and cause.** Opened from disk (`file://`, as in the downloadable `coonglove-flip.zip`), the Freeride Pier and Angel City showed only the sky. A 2D canvas that draws an `<img>` loaded from `file://` is tainted; `engine.js` uploads the sign canvases as WebGL textures, and `texImage2D` threw `SecurityError: Failed to execute 'texImage2D' on 'WebGLRenderingContext': Tainted canvases may not be loaded.` inside `setRoot` (`syncBoard` in `explorer.js`), so the scene never rendered. The tainted boards were the LIDO NACRE marquee (`assets/lido/angel-dark.jpg`, `assets/lido/angel-light.jpg`, `assets/lido/still-here.jpg`), the Slush House billboards (`assets/slushwave/pool-1.webp`, `assets/slushwave/pool-2.webp`, `assets/slushwave/astral.webp`, `assets/slushwave/held-star.webp`), the Nightcall Dream Line (`assets/nightcall/dreamline.jpg`) and the Asphalt Aquarium FM ad (`assets/signalwave/asphalt-aquarium.jpg`). The EchoDDT cover (`assets/echo-ddt/cover.js`) and the Nacre side B wall (`nacre-side-b.js`) already use data URLs and were never tainted; the Moon Basin wall TV (`moon-basin-tv`) paints the Asphalt Aquarium FM photo through `SIG_AD_IMG`, so it was tainted by the same image and is fixed with the pack. Web builds (`http` and `https`) never had the fault.
- **Fix.** `tools/build-local-images.cjs` (new) reads the nine photo paths from the `LD_SRCS`, `SL_SRCS`, `NN_SRCS` and `SIG_AD_SRC` lists in `mobility/sign-art.js` and writes `assets/local-images.js`: the photos as `data:image/...;base64` URLs in `window.__COONGLOVE_LOCAL_IMAGES__`, keyed by their normal `assets/...` path (run `node tools/build-local-images.cjs` after changing a photo). `local-image-loader.js` (new) is a blocking script in the head of `index.html`, before the deferred game scripts: on `file://` pages only it writes `assets/local-images.js` into the page with `document.write`, so the pack exists before `mobility/sign-art.js` runs; web builds never load it. `imgSrc()` in `mobility/sign-art.js` returns the pack's data URL when it exists and the plain path otherwise; the four photo groups (LD, SL, NN, SIG_AD) use it. The EchoDDT cover and Nacre side B are unchanged. `engine.js` `texture()` now wraps the first `texImage2D` upload in a try/catch and falls back to one fog-coloured pixel (`103, 81, 134, 255`), and the live `texSubImage2D` refresh skips a failing update, so a tainted canvas in a future build blanks one board instead of the whole room.
- **Files changed.** `local-image-loader.js` (new), `tools/build-local-images.cjs` (new), `assets/local-images.js` (new, generated), `mobility/sign-art.js`, `engine.js`, `index.html`, `tests/rc24-controls-unit.cjs`, `README.md`, and this document. No other game code or data changed.
- **Checks (27 Dec 2026).** `node tests/rc24-controls-unit.cjs` passes all 69 PASS lines. The rebuilt `coonglove-flip.zip` was extracted and opened from `file://` in headless Chrome (still frames): the title, the Coastal Alley start, the Freeride Pier at the Angel City avenue start and the Sky Circle by the Seraph all render with WebGL and no page errors; the two `file://` audio packs still load. Over `http` the pack is not requested and the park renders as before.

## Board saved while riding (27 Dec 2026, synced from the second dashboard)

- **Symptom and cause.** A save made while Fiji was riding at the Freeride Pier (or on the quay) loaded her on foot at her last spot with no board, and the board sat on its wall mount in Coonglove & Glass again. The saved board state in `state.mobility` had only `parked` and `carrying`; a ride cleared both, so a riding card kept no board at all. The fix comes from the other dashboard's build (`coonglove-flip (2).zip` against `coonglove-flip.zip`); only `explorer.js`, `interface.js`, `mobility/integration.js` and its README entry differ there. It is ported here onto the Angel City build: `explorer.js` and `interface.js` were unchanged since that base, and the two `mobility/integration.js` hunks were merged by hand around the Nacre Heights and Angel City code.
- **Fix.** `state.mobility.riding` is saved next to `parked` and `carrying`. `parkedFields` in `mobility/integration.js` keeps `riding` only when no valid board is parked, and `riding` wins over `carrying`; `mountBoard` in `explorer.js` sets it, and `parkRide`, `parkCarried`, `setRoom` (indoors) and `launchPier` in `interface.js` clear it. On a room load `setRoom` calls `restoreRide`, which runs the shared `beginRide` (the code taken out of `mountBoard`) for a selected board outside, so a loaded card puts her back on the board at the saved spot and heading with the saved route and board. `Mob.init` clears `riding` in indoor rooms and heals old pier or quay saves that lost their board (selected board, not parked, not carried, not riding, saved x and z) by parking the board at her feet, where K + L mounts it. A fresh card still starts with the board on its wall mount in Coonglove & Glass. In the pier the heal checks `freerideWalk`: when her saved spot is not walkable (inside a bowl, or a clamped room edge), the board waits at the route pad (`pad(board, route)`) instead of a blocked spot, so K + L can still mount it; this one hardening is added on top of the other dashboard's copy, which always parks at her feet. The v9 plan, the Lido shelf and the `file://` image pack are unchanged.
- **Files changed.** `explorer.js`, `interface.js`, `mobility/integration.js`, `tests/rc24-controls-unit.cjs`, `README.md`, and this document.
- **Checks (27 Dec 2026).** `node tests/rc24-controls-unit.cjs` passes all 70 PASS lines; the new board-saved-while-riding section runs the real `Mob.init` for the saved riding flag, the indoor clear, the parked-board priority, the old-save heal for the pier (at her feet, and at the route pad for a bowl spot) and the quay, the carried and unselected cards and the fresh card, and pins the new `explorer.js` and `interface.js` code. `node tests/mobility-ui-unit.cjs` passes 2 PASS. The rebuilt `coonglove-flip.zip` was extracted and opened from `file://` in headless Chrome: a card saved riding at the Freeride Pier and a card saved riding on the quay load with Fiji on the board and the riding HUD at the saved spot, an old pier card without a board loads with the board parked at her feet and K + L mounts it, the riding flag survives an unload save and the next load, K + L at polarity lock steps off and parks the board, an indoor card with a stale riding flag loads on foot with no board parked, and the only page errors are the known `file://` font CORS logs. Riding by hand in a normal browser was not checked.
## Wall mounts go empty while the board is off the mount (27 Dec 2026)

- **Symptom and cause.** When Fiji took Moonmilk or Thornscript off its wall mount in Coonglove & Glass, the board stayed on the wall mount while it also showed under her arm, on the floor where she set it down, or under her on the board, so the same board appeared in two places. `makeMounts` in `mobility/integration.js` built both display mounts, and its update function always kept the floating board group visible (`q.visible=true`).
- **Fix.** The mount update now sets `floating.visible=false` for the mount whose board is off the mount: `state.mobility.board === mount.id` and `carrying`, `riding` or `parked` is set. Only the board mesh is hidden; the mount group `q` and its structure (slim spine, Moonmilk ring beams and glow strip, Thornscript arms and `tri` plate, and the glow `field`), the name plate and the other board stay visible. A board that is only selected (no carry, park or ride) stays on its mount, and an update without a state shows both boards.
- **Files changed.** `mobility/integration.js`, `tests/rc24-controls-unit.cjs`, `README.md`, and this document. The Angel City, Nacre Heights, v9 and board-save files are unchanged.
- **Checks (27 Dec 2026).** `node tests/rc24-controls-unit.cjs` passes all 71 PASS lines; the new wall-mount section builds both mounts with the real `makeMounts` and checks `floating.visible` for a fresh card, carrying, parking and riding each of the two boards, selection only and no state. `node tests/mobility-ui-unit.cjs` passes 2 PASS. The rebuilt `coonglove-flip.zip` was extracted and opened from `file://` in headless Chrome at both atelier workstations: both boards show on their mounts at load; taking Moonmilk off the mount leaves its wall ring empty with the glass and ocean visible inside it while the board hangs under her right arm, and holding K sets it on the floor by her feet with the mount still empty; taking Thornscript off leaves its wall frame empty while Moonmilk is back on its mount and Thornscript hangs under her right arm. Riding in the atelier is not possible (riding is outside only), so the riding case is checked in Node only.
## Board back on its mount, Put board back, the Coonglove button and the open ride panel (28 Dec 2026)

- **Symptom and cause.** While Fiji carried a board, the Coonglove & Glass workstation panel still showed `Take Moonmilk off the mount` and a `Leave on mount` button that only closed the panel, so there was no way to put the board back. Pressing B in the Freeride Pier parked the board on the pier and returned Fiji to the atelier; with the wall mounts now empty while a board is off the mount, the atelier showed an empty mount and no board in reach. The Freeride Pier return was only on the B key and on the `Return to atelier · B` button inside the ride panel. The ride panel (`#mobility-hud`) started closed on every ride.
- **Fix.** `boardPanel` in `interface.js` checks whether its board is off the mount (`state.mobility.board === id` and `carrying`, `riding` or `parked`). When it is, the panel shows `Put board back` (primary) and `Ride at Freeride Pier` instead of `Take … off the mount`, `Ride at Freeride Pier` and `Leave on mount`. `Put board back` calls `Mob.homeBoard(state)` (which keeps the board selected and clears `carrying`, `parked` and `riding`), saves, syncs the board mesh and closes the panel with the toast `Moonmilk · back on her wall mount`. The off-mount test is one exported helper, `Mob.offMount(state, id)`, shared by `makeMounts` and the panel. `homeBoard(s)` in `mobility/integration.js` clears `carrying`, `parked` and `riding` for the selected board and returns true when it moved the board. `changeRoom` in `interface.js` calls it when Fiji enters Coonglove & Glass (by the B key from the Freeride Pier, the atelier door, or any other route) and toasts `Back at Coonglove & Glass · Moonmilk back on its wall mount`; `Mob.init` calls it for a card loaded in the atelier, so an old atelier save with the board parked at the pier loads with the board on its mount. `rideToggle` no longer parks the board on the pier or shows its own toast when B or the new button returns; `changeRoom` gives the one return toast. A new `#back-coonglove` button (`Coonglove`) in `#hud` sits at the top centre of the screen, wears the same pink-orange CRT glass as the `.menu-tools` buttons (`disc.css`), shows only in the Freeride Pier (`syncBackButton`) and calls `rideToggle()`. The ride panel help and the instruction manual mention it. `rideHUD` opens the ride panel (`mobPanel="hud"`) at the start of each ride; the three-line toggle closes it and it stays closed until the next ride.
- **Files changed.** `interface.js`, `mobility/integration.js`, `index.html`, `disc.css`, `tests/rc24-controls-unit.cjs`, `tests/mobility-ui-unit.cjs`, `README.md`, and this document. The movement, physics, course and audio files are unchanged.
- **Checks (28 Dec 2026).** `node tests/rc24-controls-unit.cjs` passes all 72 PASS lines; the new `2w-home` section checks `Mob.homeBoard` for a mounted, carried, parked, ridden and missing board, `Mob.init` in the atelier, at the pier and on the quay, and the source lines for the panel, the return toast, the button and the open ride panel. `node tests/mobility-ui-unit.cjs` passes 2 PASS (`Put board back` while carried and parked, and the ride panel open at ride start and closing on the toggle). `node tests/coastal-symphony-unit.cjs` passes 6 PASS. The rebuilt `coonglove-flip.zip` was extracted and opened from `file://` in headless Chrome: taking Moonmilk off the mount and opening the workstation panel shows `Put board back` and `Ride at Freeride Pier` with no `Leave on mount`, and clicking it puts the board back on its wall mount; the same works for a board set down with K; in the Freeride Pier the `Coonglove` button shows at the top of the screen, B returns to the atelier with the board on its wall mount, the `Coonglove` button does the same, and B while riding returns with the board on its wall mount; a ride starts with the ride panel open and the three-line toggle closes it; no page errors.


## Nacre Promenade build 1 (28 Dec 2026)

The version 9 promenade is built in the Freeride Pier room from the Angel City bay north to Black Sand Cove (see `docs/PROMENADE-BUILD-1.md`). New module `promenade.js` (`window.TuesdayPromenade`), loaded before `mobility/integration.js`.

- **Shop plots only**: 8 plots (Second Bloom, Soft Circuit, Common Frequency, Afterimage, Little Ritual, Unfinished Things, The Molting Room, Pelagic Commons) on plan X 70..102, 32 m deep, with measured pads, quarter palette swatches and a two-faced name sign at the boardwalk edge. No shop design is built.
- **At grade**: boardwalk, lanes, back lane with 6 graffiti murals, Nacre Plaza with the Angelmecha statue (upright halo), NACRE PROMENADE and BLACK SAND COVE gateway arches, forecourt, Lido Beach, Tidal Lido (Sunset Courts, Flow Track, Boost Run with 9 pads, Tide Lagoon and floating stage, xenoflora, Kelp House, Barrel Shell, Barrel Bowl, Tidegate fan), observation deck.
- **Grand Stair**: 80 risers, 0.42 m tread, 0.2 m rise, 40 m run, +16 m, landings at +6 m and +11 m, stair-head overlook.
- **East Extension**: East Court with six 17 x 26 m plots, 18 columns, edge piles, balustrades; the East Court board.
- **First-floor plate at +16 m**: East Gallery, stylised Lido Mile city, South Terrace with the communal pool, Nacre East Terrace (medallion, 8 ring lamps, 3 benches, 4 palms, 2 pavilion plots), South Gallery.
- **Ride, walk and gates**: `PR.rideClamp` (bay, East Extension, Grand Stair, overlook, promenade, forecourt; beach and Tidal Lido on foot only), `PR.walk`/`PR.blocked` with promenade colliders, `promenadeGate` on the quay and `coveGate` on the Freeride Pier, and `interface.js` parks a ridden board beside her on the far side.
- **Checks**: `tests/promenade-unit.cjs` passes; `tests/rc24-controls-unit.cjs` 72 PASS (2g bounds follow `promenade.js`; 2r-angel rides up the Grand Stair to the overlook and east onto the promenade; 81 painted planes; 36 + 19 registered boards); `tests/mobility-ui-unit.cjs` 2 PASS; `tests/coastal-symphony-unit.cjs` 6 PASS; `tests/expansion-unit.cjs` 23 PASS. `mobility/integration.js` registers the Freeride Pier bounds in room metres (park units × 0.42: x −46.725..528.62, z −218.4..243.68) and the promenade signs use the `NacreSignArt` registry map. The rebuilt `coonglove-flip.zip` was extracted and opened from `file://` in headless Chrome across 20 promenade spots with no page errors.

## Coonglove button under the field map and the tutorial panel stays up (28 Dec 2026)

- **Coonglove button.** The `#back-coonglove` button moved from the top centre of the screen to under the field map on the right (`disc.css`: `right:clamp(12px,2.5vw,48px)`, `top:calc(clamp(12px,3.4vh,48px) + clamp(92px,10vw,152px)*0.65 + 28px)` so it follows the map top and width). Its text is smaller (`font:700 9.5px var(--mono)`; 8.5px on small screens) and reads `B Back to Coonglove`, with `B` in the same `<kbd>` chip and pink-orange CRT glass as the Inventory and Journal buttons. It still shows only in the Freeride Pier and calls `rideToggle()` like the B key. The ride panel help (`index.html`) and the manual (`interface.js`) now name the button under the field map.
- **Tutorial panel stays up.** `renderRideCues` in `interface.js` now sets `showTut = on && !tutHidden`, so `#cue-tutorial` stays on screen the whole ride while the tutorial is on, even with no cue and no offer. With no message the panel gets the `cue-mini` class: the head shows `TUTORIAL`, the pips hide, the main line, sub-line and offer hide, and the unplaced panel shrinks to a small strip (`align-self:center;width:auto;min-width:170px`). The head has its own × (`#cue-tut-close`, the same style as `#cue-judge-close`), which sets `tutHidden` for that ride; `rideHUD(null)` clears `tutHidden` with `judgeHidden`, so the next ride shows the panel again. A timed cue restores the full panel (`LEVEL 1 · <tag>`, pips, message, sub-line), and the End tutorial? offer still shows in the panel after ten minutes. The panel keeps the existing drag, corner-grip resize and `angelmech.cueLayout` save. `index.html` starts the panel with tag `TUTORIAL` and the new `#cue-tut-close` button.
- **Files changed.** `interface.js`, `index.html`, `disc.css`, `mobility/mobility.css`, `tests/mobility-ui-unit.cjs`, `tests/rc24-controls-unit.cjs`, `README.md`, and this document.
- **Checks (28 Dec 2026).** `node tests/mobility-ui-unit.cjs` passes 2 PASS (button markup and CSS; idle TUTORIAL strip; full panel on a timed cue; tutorial × hides it for the ride and the next ride shows it again; panel stays up with the End tutorial offer and after Keep tutorial; tutorial off hides it). `node tests/rc24-controls-unit.cjs` passes all 72 PASS lines. Headless Chrome geometry check of `disc.css` with the field map and the button only: the button sits 6 px under the map, right-aligned to the map edge, at 1262 px and 504 px window widths. The full ride screen was not viewed in a browser.

## Ride panel order, Q Air and tutorial carve, air and bowl cues (28 Dec 2026)

- **Ride panel order and titles.** In `index.html` the `<details id="mob-scores">` High scores block moved above `#mob-cues`, so it sits at the top of `#mobility-hud` above the first cue row. In `interface.js` the Q cue title changed from `Q · THRUST` to `Q · AIR` (the Vault and Air Lift variants stay), and a new cue row was inserted directly under it: `W + S · POLARITY LOCK · EMERGENCY STOP`, lit as `W + S · POLARITY LOCK AT ANY SPEED` while `tele.mode === "Polarity lock"`. The S row keeps brake, reverse, carve and reverse-hold text and no longer carries the polarity lock line. The touch button reads `Q Air`; the ride panel help says `Q air`.
- **Tutorial carve, air and bowl cues.** `tutNow()` in `mobility/integration.js` returns new Level 1 cues after the existing lip, ramp, halo and Moonloop cues: `moonwheel` (`BOWL CORNER`, `Press E + R to cartwheel the rim`, `Moonwheel · E + R at the corner of the bowl`) when `tele.rimCartwheelReady`; `moonwheel-near` (`BOWL CORNER`, `E + R at the bowl corner cartwheels`, `Moonwheel · <reason>`) while `tele.rimCartwheelNear` and not already cartwheeling or on the Sunwheel; `bowl-air` (`BOWL AIR`, `R in the air · Q to jump high`, `R changes momentum when flying forward`) in a bowl or on the dive line while airborne; `air` (same text and sub) anywhere else while airborne with forward speed above 4 m/s; `bowl-carve` (`BOWL CARVE`, `Hold S + A/D to carve the bowl wall`, `Carve the curves · keep your speed`) in a bowl or on the dive line on the wall; and `carve` (`CARVE`, `Hold S + A/D to carve`, `Carve hard turns · ease off to get grip back`) once per ride for five seconds when the board passes 8 m/s on the deck. A bowl means `C.bowlAt(sim.x, sim.z)` with `sim.z < C.coreZ0`; the dive line is `tele.bowlGuide.active`. `learn.carve` and `learn.carveUntil` are reset in `reset()`. No reverse, brake, active carve, slide, wall or rail state shows these low-priority cues.
- **Files changed.** `interface.js`, `mobility/integration.js`, `index.html`, `tests/mobility-ui-unit.cjs`, `tests/rc24-controls-unit.cjs`, `README.md`, and this document.
- **Checks (28 Dec 2026).** `node tests/mobility-ui-unit.cjs` passes 2 PASS (Q row `Q · AIR`, `W + S · POLARITY LOCK` row under it and its lit state, High scores above the cue list, touch button `Q Air`). `node tests/rc24-controls-unit.cjs` passes all 72 PASS lines, including the carve cue at speed, the air cue after a hop at speed, and a 720-step `bowl` route run that sees `bowl-carve`, `bowl-air` and a bowl corner cartwheel cue. The ride screen was not viewed in a browser.

## Tutorial cue rotation and Freeride Pier gate board (28 Dec 2026)

- **Level 1 cue rotation.** `tutNow()` in `mobility/integration.js` now rotates the low-priority cues and keeps every trick name. On a rail (`sim.rail`) it cycles three cues: `rail` (`RAIL`, `E holds the grind · Q to vault`, `Rail Vault · A / D balance · W thrusts`), `rail-180` (`NACRE REVERSAL`, `Press C for a 180 on the rail`, `Seraph Rail Whip · reverses the grind`) and `rail-360` (`PEARL PIROUETTE`, `Press X for a 360 Pearl Pirouette`, `Mecha Rail Rotor · X 360 on the rail`). The index moves on at each new rail latch (`learn.railEver`) and every 3.2 s on a long rail (`learn.railUntil`). On the deck, after the first carve cue ends, it cycles five cues every 4 s while speed stays at 5 m/s or more: `land-lock` (`POLARITY LOCK`, `Hold W + S to lock polarity`, `Emergency stop · W + S at any speed`), `land-180` (`NACRE REVERSAL`, `Press C for a 180 Nacre Reversal`, `Space locks the landing · needs speed`), `land-360` (`PEARL PIROUETTE`, `Press X for a 360 Pearl Pirouette`, same sub), `land-moonball` (`MOONBALL CURVE`, `Hold S + A/D to carve a Moonball Curve`, `Moonball carve · ease off to get grip back`) and `land-retro` (`OPHANIM RETROSPIN`, `Press R for an Ophanim Retrospin`, `R turns momentum back · on deck or in the air`). The E + R cartwheel cue (`moonwheel`, `moonwheel-near`) shows for at most 2.2 s in every 8 s (`learn.cartOn`, `learn.cartNext`), so the R and Q air and carve cues show at least as often. `learn` holds the rotation state; `reset()` clears it.
- **Freeride Pier gate board.** The south gateway arch at plan Y 505.5 now carries two different boards. The north face (plan Y 505.28, facing north up the boardwalk) is the new `promenade-pier` board: `FREERIDE PIER` with `SKATEPARK · VENICE BOWLS · ANGEL CITY · AT GRADE`. Riders going south toward the Freeride Pier see it. The south face (plan Y 505.72, facing south to the forecourt) keeps `promenade-gate`: `NACRE PROMENADE` with `EIGHT SHOP PLOTS`, seen only when leaving the Freeride Pier for the promenade. `promenade.js` `ART_IDS` now lists 20 boards; `arch(...)` takes an optional north-face board id. 33 painted planes stay.
- **Files changed.** `mobility/integration.js`, `promenade.js`, `tests/promenade-unit.cjs`, `tests/rc24-controls-unit.cjs`, `README.md`, `docs/PROMENADE-BUILD-1.md`, and this document.
- **Checks (28 Dec 2026).** `node tests/promenade-unit.cjs` passes (20 registered boards; the gate south face is `promenade-gate` facing south and the north face is `promenade-pier` facing north; the `FREERIDE PIER` painter text). `node tests/rc24-controls-unit.cjs` passes all 72 PASS lines, including the deck rotation on the `reversal` route (carve, then W + S, C 180 and X 360), the `Q to vault` rail cue and the cartwheel throttle. The ride screen and the boards were not viewed in a browser.

## Q Air cue, walking camera pitch and fixed panel header (28 Dec 2026)

- **Q cue.** In `interface.js` the Q row reads `Q · AIR` (was `Q · COMMAND`; the Vault and Air Lift variants stay). The ride guide says `Q air, hold in air to lift`, and the touch Q button in `index.html` reads `Q Air`.
- **Walking camera pitch.** In `explorer.js` the drag camera keeps `state.yaw` at .008 rad per pixel, and the old small `vertical` offset is replaced by `walkPitch` at the same .008 rad per pixel, so drag up tilts the view up (the lens lowers around her) and drag down tilts the view down (the lens rises). `orbitPitch()` orbits the lens around the aim at radius `hypot(h, eye[1]-aim[1])` with the orbit angle clamped to -0.22 to 1.05 rad, keeps the horizontal distance no larger than the room allows, and lifts the lens to the floor + 0.30 m if needed. The aim stays on Fiji, so she stays in frame. `walkPitch` resets to 0 on a room change and on `recenter()`; cinematic, focus, jelly and guided alley shots keep their authored camera.
- **Panel header.** In `disc.css` `#panel:not([data-view=frequency404])[open]` is a flex column with `overflow:hidden`, `.panel-wrap` shrinks, `.panel-head` does not shrink, and `#panel-body` scrolls (`overflow:auto`). `page()` and `journal()` reset both `panel.scrollTop` and `body.scrollTop`. The frequency404 view keeps its own layout.
- **Checks.** `node tests/mobility-ui-unit.cjs` and `node tests/rc24-controls-unit.cjs` pass with the new `Q · AIR` text, the `orbitPitch` camera check and the fixed header / scrolling body check. The ride panel, the walking camera and the settings window were not viewed in a browser.

## Settings folders, reverse camera axes (28 Dec 2026)

- **Folders.** `settings()` in `interface.js` sets a `target` (the `#panel-body` or the open folder body) and every row helper appends to it. `folder(title,open=true)` creates `<details class="settings-section settings-folder"><summary class="section-title">…</summary><div class="settings-folder-body">…</div></details>`. Order: Audio output, Master volume, Music / tape, Ambient sound, Notification chime; **Voices** (open): Dialogue typography, Dialogue sounds, Dialogue volume, Signal ghost voice (device speech), Individual character & emotion voices, Dialogue sound texture / audition, the voices note, Preview dialogue sound and its status; **Camera** (open): Camera sensitivity, Reverse X axis, Reverse Y axis, the mirror note; **Hoverboard tutorial** (open): Ride tutorial · Level 1 beginner cues; **Cursor and panels** (closed): Cursor select and preview, Cursor size, Cursor transparency, Panel opacity, the two notes, Tricks in the Level 2 judge panel, Reset panel positions and sizes and the ride panel note; then Render resolution, Display frame, CRT scanlines, Motion and the renderer line. `disc.css` adds `.settings-folder` summary and body styles.
- **Reverse axes.** `memory.js` defaults `invertX` and `invertY` to false and validates both as booleans. In `explorer.js` the walking drag multiplies the yaw change by `(prefs.invertX?-1:1)` and the pitch change by `(prefs.invertY?-1:1)`.
- **Checks.** `node tests/mobility-ui-unit.cjs` and `node tests/rc24-controls-unit.cjs` pass with the folder checks, the saved reverse axes and the explorer drag factors. The settings folders were not viewed in a browser.

## Walking camera Y direction fix (28 Dec 2026)

- In `explorer.js` the pointer drag now does `walkPitch=clamp(walkPitch+(e.clientY-drag.y)*.008*prefs.sensitivity*(prefs.invertY?-1:1),PITCH_MIN,PITCH_MAX)`. Drag up gives a smaller `clientY`, so `walkPitch` drops and the view tilts up (the lens lowers around Fiji); drag down raises `walkPitch` and the view tilts down (the lens rises). `PITCH_MIN` is -0.8, `PITCH_MAX` is 1.15, and `orbitPitch()` clamps the orbit angle to -0.22 to 1.05 rad. The Reverse Y axis switch multiplies by -1 and keeps the mirror.
- Checks: `node tests/mobility-ui-unit.cjs` and `node tests/rc24-controls-unit.cjs` pass.
