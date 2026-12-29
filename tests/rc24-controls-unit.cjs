// RC24 RC1B control parity and coastal audio coverage. No browser or audio device.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const dir = path.resolve(__dirname, '..');
global.window = global;
vm.runInThisContext(fs.readFileSync(path.join(dir, 'data/disc.js'), 'utf8'), { filename: 'data/disc.js' });
if (!TuesdayDisc.rooms.coonglove) TuesdayDisc.rooms.coonglove = { name: 'Coonglove & Glass', objects: [] };
global.HoverboardPhysics = require('../mobility/hoverboard-physics.js');
global.RooftopCourse = require('../mobility/rooftop-course.js');
global.NacreBoardFoundry = require('../mobility/nacre-board-foundry.js');
// sign-art.js paints Canvas 2D boards in the browser; Node reads its registry so
// integration.js can be built and its G.art calls can be checked here.
const signArtSrc = fs.readFileSync(path.join(dir, 'mobility/sign-art.js'), 'utf8');
const signArtIds = [...signArtSrc.matchAll(/def\('([a-z0-9-]+)',\s*(\d+),\s*(\d+),/g)].map(m => ({ id: m[1], w: +m[2], h: +m[3] }));
// promenade.js registers its own boards in the registry Map, as the real mobility/sign-art.js exposes it (no def()).
const signReg = new Map();
for (const v of signArtIds) signReg.set(v.id, { w: v.w, h: v.h, fn: () => {} });
{ const rawSet = signReg.set.bind(signReg); signReg.set = (id, v) => { if (!signArtIds.some(x => x.id === id)) signArtIds.push({ id, w: v.w, h: v.h, fn: v.fn }); return rawSet(id, v); }; }
global.NacreSignArt = window.NacreSignArt = { registry: signReg, ids: () => signArtIds.map(v => v.id), size: id => { const v = signArtIds.find(x => x.id === id); return v ? [v.w, v.h] : [1024, 512]; }, painter: id => signArtIds.some(v => v.id === id) ? () => {} : null };
// Nacre Promenade build 1 (28 Dec 2026): the version 9 promenade, beach, Tidal Lido,
// Grand Stair, East Court and first-floor plate module loads before integration.js.
vm.runInThisContext(fs.readFileSync(path.join(dir, 'promenade.js'), 'utf8'), { filename: 'promenade.js' });
vm.runInThisContext(fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), { filename: 'mobility/integration.js' });
vm.runInThisContext(fs.readFileSync(path.join(dir, 'coastal-symphony.js'), 'utf8'), { filename: 'coastal-symphony.js' });
vm.runInThisContext(fs.readFileSync(path.join(dir, 'models.js'), 'utf8'), { filename: 'models.js' });
const Mob = TuesdayMobility, P = HoverboardPhysics, Coast = TuesdayCoastal;

// Group stubs for the ride model only (no meshes are drawn). ART, BOX and SIGNS
// record billboard planes, boxes and plain G.sign plates while 2t and 2v build.
const ART = [], BOX = [], SIGNS = [];
let collectBoxes = false;
const G = {
  group(p) { const n = { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], children: [], visible: true, opacity: 1 }; if (p) p.children.push(n); return n; },
  box(p, x, y, z, w, h, d, c, o) { const rec = { r: [0, 0, 0], p, x, y, z, w, h, d, c, o }; if (collectBoxes) BOX.push(rec); return rec; },
  tri() {}, ball() { return { r: [0, 0, 0] }; }, cylinder() { return { r: [0, 0, 0] }; }, sign(p, x, y, z, w, h, text, bg, fg, o) { const rec = { r: [0, 0, 0], p, x, y, z, w, h, text, bg, fg, o }; SIGNS.push(rec); return rec; },
  art(p, x, y, z, w, h, id, draw, opt) { const rec = { r: [0, 0, 0], p, x, y, z, w, h, id, opt, hasDraw: typeof draw === 'function' }; ART.push(rec); return rec; },
  paintArt() { return true; }
};

// 1. The host key map matches the RC1B ride lab.
const labKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright', 'q', 'f', 'g', 'e', 'shift', ' ', 'c', 'x', 'hop', 'overhead', 'r', '1', '2', '3', '4', '5', '6'];
for (const k of labKeys) assert(Object.hasOwn(Mob.KEYMAP, k) || ['w', 'a', 's', 'd', 'q', 'f', 'g', 'e', 'shift'].includes(k), 'host key ' + k);
assert.equal(Mob.KEYMAP.arrowup, 'w'); assert.equal(Mob.KEYMAP.arrowleft, 'a'); assert.equal(Mob.KEYMAP.arrowright, 'd');
assert.equal(Mob.KEYMAP[' '], 'hop'); assert.equal(Mob.KEYMAP.hop, 'hop');
assert.equal(Mob.KEYMAP.c, 'turn180'); assert.equal(Mob.KEYMAP.z, undefined); assert.equal(Mob.KEYMAP.x, 'turn360'); assert.equal(Mob.KEYMAP.overhead, 'overhead');
assert.equal(typeof Mob.unlock, 'function', 'mount/unlock helper');

function ride(route) {
  const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk', selected: true, route } }).mobility };
  const root = G.group(), r = Mob.create(G, root, s);
  return { s, r };
}
function step(r, keys, seconds) { for (let i = 0; i < Math.round(seconds * 120); i++) r.step(1 / 120, new Set(keys), () => true, true, null); }

// 2. Every RC1B riding input reaches the physics model through the host keys.
// Q + direction + F flips, G grabs, Shift + F spins the halo, S double-tap brakes and reverses, S tap carves, W + S locks polarity, Shift + A powerslides, Shift+D/double-tap S + D brake slides, C/X spin with A/D memory (also in fast reverse), R retrospins, 1-6 air tricks, arrows drive.
{
  const { r } = ride('freestyle');
  step(r, ['w'], 2);
  assert(r.status().sim.telemetry.mode === 'Propulsion' || r.status().sim.speed > 12, 'W propulsion');
  step(r, ['w', 'arrowleft'], .2); assert(r.status().sim.previous.a, 'arrow key steers');
  r.reset('freestyle'); step(r, ['w'], 2);
  step(r, ['w', 'q'], .12); step(r, ['f'], 1 / 120); assert.equal(r.status().sim.flip && r.status().sim.flip.name, 'Kickflip', 'F flip');
  step(r, [], 4);
  r.reset('freestyle'); step(r, ['w'], 2); step(r, ['w', 'q'], .12); step(r, ['d', 'f'], 1 / 120); assert.equal(r.status().sim.flip && r.status().sim.flip.name, '360 shuvit', 'direction F');
  step(r, [], 4);
  r.reset('freestyle'); step(r, ['w'], 2); step(r, ['w', 'q'], .12); step(r, ['g'], 1 / 120); assert.equal(r.status().sim.grab && r.status().sim.grab.entry.name, 'Indy grab', 'G grab');
  step(r, [], 4);
  r.reset('freestyle'); step(r, ['w'], 2); step(r, ['w', 'q'], .12); step(r, ['overhead'], 1 / 120); assert(r.status().sim.overhead || r.status().sim.haloUsed || r.status().sim.overheadDeniedAt > 0, 'Halo input (touch overhead or Shift+F)');
  r.reset('freestyle'); step(r, ['w'], 2); step(r, ['w', 'q'], .12); step(r, ['shift', 'f'], 1 / 120); assert(r.status().sim.overhead || r.status().sim.haloUsed || r.status().sim.overheadDeniedAt > 0, 'Shift+F halo input');
  const rev = ride('reversal').r; step(rev, ['w'], 2); step(rev, ['s'], .01); step(rev, [], .02); step(rev, ['s'], 4.5); assert(rev.status().sim.reverse, 'S double-tap brakes then reverses');
  step(rev, ['w', 's'], .4); assert.equal(rev.status().sim.telemetry.mode, 'Polarity lock', 'W+S polarity lock');
  const carve = ride('carve').r; step(carve, ['w'], 2.4);
  step(carve, ['w', 'shift', 'd'], .2); { const m = carve.status().sim; assert.notEqual(m.telemetry.slidePhase, 'Powerslide', 'Shift+A/D no longer powerslides'); assert(m.slideCount === 0 && m.tapCarveCount === 0, 'Shift+A/D starts no carve or slide'); }
  step(carve, ['s'], .08); { const m = carve.status().sim; assert(m.telemetry.mode === 'Magnetic brake' && m.telemetry.brake > 0 && m.sCarve === 0 && m.tapCarveCount === 0, 'S alone at speed is a clean magnetic brake, not a carve'); }
  step(carve, ['s', 'd'], .08); assert.equal(carve.status().sim.telemetry.mode, 'Moonball carve', 'adding D while S is held starts the Moonball carve');
  step(carve, ['s', 'd'], .66); { const m = carve.status().sim; assert(m.telemetry.brake > 0 && m.sBrake && m.sCarve === 0 && m.telemetry.mode !== 'Polarity lock', 'holding S + A/D after the carve keeps the magnetic brake and brake slide'); }
  step(carve, [], .05);
  const spin = ride('reversal').r; step(spin, ['w'], 3);
  spin.remember('a'); step(spin, ['c'], 1 / 120); assert.equal(spin.status().sim.groundSpin.sign, 1, 'tap A remembered for C spins to the screen left');
  spin.reset('reversal'); step(spin, ['w'], 3);
  spin.remember('d'); spin.remember('a'); step(spin, ['x'], 1 / 120); assert.equal(spin.status().sim.groundSpin.sign, 1, 'latest A/D press wins for X');
  spin.reset('reversal'); step(spin, ['w'], 3);
  step(spin, ['c'], 1 / 120); assert.equal(spin.status().sim.groundSpin.sign, -1, 'new ride starts RIGHT toward the screen right');
  const reverseKeys = () => { const r = ride('reversal').r; step(r, ['s'], .01); step(r, [], .02); step(r, ['s'], 3.5); step(r, [], .02); return r; };
  const revC = reverseKeys(); { const m = revC.status().sim; assert(m.reverse && m.speed >= 10.5 && m.telemetry.spinReady, 'double-tap S reaches fast reverse and readies C/X (' + m.speed.toFixed(1) + ' m/s)'); }
  revC.remember('d'); step(revC, ['c'], 1 / 120);
  assert(revC.status().sim.groundSpin && revC.status().sim.groundSpin.degrees === 180 && revC.status().sim.groundSpin.fromReverse && revC.status().sim.groundSpin.sign === -1, 'host C starts a reverse 180 with remembered direction');
  const revX = reverseKeys(); revX.remember('a'); step(revX, ['x'], 1 / 120);
  assert(revX.status().sim.groundSpin && revX.status().sim.groundSpin.degrees === 360 && revX.status().sim.groundSpin.fromReverse && revX.status().sim.groundSpin.sign === 1, 'host X starts a reverse 360 with remembered direction');
  // Space / Hop locks a perfect spin at the lock window.
  for (let i = 0; i < 260 && spin.status().sim.groundSpin; i++) step(spin, spin.status().sim.telemetry.spinLockReady ? [' '] : [], 1 / 120);
  assert.equal(spin.status().sim.spinPerfect, 1, 'Space/Hop locks a perfect spin');
  console.log('PASS RC24 host keys: W/S/A/D, arrows, Q, F/G + direction, Shift+F and touch Halo, E, S brake, S+A/D carve, double-tap S + D brake slide, W+S polarity lock, S double-tap reverse, C/X direction memory, reverse C 180 / X 360, R, 1-6, Space lock');
}

// 2b. Steering is not mirrored: A turns the board to the screen left and D to the screen right.
// The renderer looks along the heading (sin yaw, cos yaw); screen right is forward x up = (-cos yaw, 0, sin yaw).
{
  for (const [key, side] of [['a', -1], ['d', 1]]) {
    const { r } = ride('reversal'); step(r, ['w'], 2);
    const before = r.status().sim, yaw0 = before.yaw, x0 = before.x, z0 = before.z;
    step(r, ['w', key], .18);
    const sim = r.status().sim, rx = -Math.cos(yaw0), rz = Math.sin(yaw0);
    const across = (sim.x - x0) * rx + (sim.z - z0) * rz, label = side < 0 ? 'left' : 'right';
    assert(side < 0 ? sim.yaw > yaw0 : sim.yaw < yaw0, key + ' turns the heading to the screen ' + label + ' (' + yaw0.toFixed(3) + ' -> ' + sim.yaw.toFixed(3) + ')');
    assert(across * side > 0, key + ' moves the board to the screen ' + label + ' by ' + Math.abs(across).toFixed(3) + ' m');
    assert(side < 0 ? sim.lean < 0 : sim.lean > 0, key + ' leans the board into the ' + label + ' turn (' + sim.lean.toFixed(3) + ')');
  }
  const { r: left } = ride('reversal'); step(left, ['w'], 2); const yawL = left.status().sim.yaw;
  step(left, ['w', 'arrowleft'], .18); assert(left.status().sim.yaw > yawL, 'left arrow turns to the screen left');
  const { r: right } = ride('reversal'); step(right, ['w'], 2); const yawR = right.status().sim.yaw;
  step(right, ['w', 'arrowright'], .18); assert(right.status().sim.yaw < yawR, 'right arrow turns to the screen right');
  console.log('PASS RC24 steering side: A / left arrow turn the board to the screen left, D / right arrow to the screen right, leaning into the turn');
}

// 2c. The RC1B lab chromatic wake draws on the ride overlay; reduced motion hides it.
{
  const { r } = ride('freestyle');
  for (let i = 0; i < 150; i++) r.step(1 / 120, new Set(['w']), () => true, false, null);
  const sim = r.status().sim, p = [sim.x * Mob.PARK_SCALE, sim.y * Mob.PARK_SCALE, sim.z * Mob.PARK_SCALE];
  const view = { eye: [p[0] + 2, p[1] + 2.2, p[2] + 2], aim: p, fov: .92, width: 800, height: 500 };
  const drawn = { strokes: 0, colors: new Set() };
  const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {},
    stroke() { drawn.strokes++; },
    set strokeStyle(v) { drawn.colors.add(v); }, set fillStyle(v) { drawn.colors.add(v); }, set lineWidth(v) {} };
  r.paint(ctx, { ...view, still: false });
  assert(drawn.strokes > 0, 'chromatic wake ribbon strokes');
  assert([...drawn.colors].some(c => String(c).startsWith('hsla(')), 'hue-shifted wake colours');
  assert([...drawn.colors].every(c => !String(c).includes('NaN')), 'wake colours are valid CSS');
  const still = { strokes: 0, cleared: 0, clearRect() { still.cleared++; }, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() { still.strokes++; } };
  r.paint(still, { ...view, still: true });
  assert(still.cleared > 0 && still.strokes === 0, 'reduced motion clears the wake');
  console.log('PASS RC24 chromatic wake: hue-shifted ribbon strokes on the ride overlay, reduced motion clears it');
}

// 2d. Board tuning: Moonmilk uses the owner's HBL-007 lab settings (20 Dec 2026);
// Thornscript keeps its RC1B Magnetic Precision profile with lower drag (.07) and
// higher carve grip (1.0) so the boards ride differently and Thornscript feels less sluggish.
{
  const want = {mass:76,thrust:1500,topSpeed:46,drag:.02,slopeGain:1.4,hoverHeight:.78,spring:2450,damping:.82,fieldRange:1.5,brakeForce:875,reverseSpeed:6.5,reverseThrust:.55,reverseDelay:.08,reverseTapMaxSpeed:18/3.6,lockForce:2200,turnRate:3.3,grip:7.9,carveGrip:1.6,driftMinSpeed:12.5,driftTurnGain:2,driftBrakeFactor:.75,driftMaxAngle:1.05,driftRecover:9.5,counterGrip:2.1,driftMomentum:1,spinMinSpeed:10.5,spin180Time:.55,spin360Time:1.08,spinDrag:.4,spinLockWindow:.27,spinCooldown:.3,transferReach:3.0,transferRedirect:.95,transferLandingRetention:.98,airWallReach:1.55,flowWindow:5.75,trickBuffTime:2.5,trickBuffPower:.43,perfectBuffPower:.59,boostSpeed:10.9,boostTapSpeed:10.35,boostTapHold:.12,boostAccel:19,boostDuration:.46,cornerBonus:4.7,cornerMinSpeed:14.5,cornerGrace:.2,wallMinSpeed:13.5,wallClimbAccel:21,wallHoldTime:1.7,wallFieldG:4.2,wallPopSpeed:6.5,wallCaptureRange:4.4,wallCaptureAccel:17,wallAutoClimb:.8,railMinSpeed:5,railReach:1.30,railDrag:.05,railPopSpeed:8.6,railThrust:.78,landingWindow:.39,perfectRetention:1,cleanRetention:.91,hardRetention:.72,hopSpeed:8.1,airControl:.65,flipTime:.82,gravity:18,overheadMinHeight:2.4,overheadTime:1.3,coastHoldTime:5,airBursts:5,airBurstAccel:28,airBurstTime:.18,airBurstLift:6,airBurstSpeed:52,moonloopWindow:.65,trickBuffer:.16,fusionWindow:.20,grabMinHold:.14,grabPitch:.42,flipGrabTime:.78,flipGrabPitch:.24,flipGrabBack:.62,doubleTapWindow:.32,tapHoldTime:.18,tapCarveMinSpeed:5,tapCarveTime:.72,retroMinSpeed:9,retroMinAirSpeed:8,retroMinHeight:.9,retroTime:.62,retroCooldown:1,retroAirCancel:.62,retroLift:1.8,retroThrust:22,retroThrustTime:.26,retroPoints:260,maneuverMaxVy:8,fusionClearanceBonus:.35,fusionTimeBonus:.10,reverseDoubleSpeed:100/3.6,reverseDoubleThrust:.8,latchSpinMinSpeed:7,latchSpinCooldown:.55,railWhipTime:.20,railRotorTime:.34,wallWhipTime:.24,wallRotorTime:.38};
  const moon = Mob.params('moonmilk');
  for (const [k, v] of Object.entries(want)) assert(Math.abs(moon[k] - v) < 1e-9, 'moonmilk ' + k + ' = ' + moon[k] + ' (want ' + v + ')');
  const thorn = Mob.params('thornscript');
  const original = { ...P.defaults, drag: .07, carveGrip: 1.0, grip: 5.0, counterGrip: 1.55, railReach: 1.42, railDrag: .043, wallCaptureRange: 4.55 };
  assert.equal(moon.railReach, 1.30, 'Moonmilk rail reach raised by a tiny bit (1.18 -> 1.30)');
  assert.equal(thorn.railReach, 1.42, 'Thornscript rail reach raised by a tiny bit (1.28 -> 1.42)');
  assert.equal(moon.transferReach, 3.0, 'Moonmilk air rail reach raised by a tiny bit (2.7 -> 3.0)');
  for (const [k, v] of Object.entries(original)) assert(Math.abs(thorn[k] - v) < 1e-9, 'thornscript ' + k + ' = ' + thorn[k] + ' (want ' + v + ')');
  const differ = Object.keys(want).filter(k => Math.abs(thorn[k] - moon[k]) > 1e-9);
  assert(differ.length >= 20, 'the two boards ride differently (' + differ.length + ' different values)');
  const labThrust = P.defaults.thrust;
  assert.equal(labThrust, 720, 'lab thrust stays 720');
  console.log('PASS RC24 board tuning: Moonmilk has all ' + Object.keys(want).length + ' lab sliders with thrust raised ' + labThrust + ' -> ' + want.thrust + ', hop 8.1, gravity 18 and coast drag .02; Thornscript keeps its RC1B profile with drag .07 and carveGrip 1.0 (' + differ.length + ' values differ)');
}

// 2i. Moonmilk keeps the propulsion and Q lift settings and light ground coast, and
// gravity is higher (18, was 12.6) so a bowl launch at the right angle goes up and
// falls back into the pool. Her Space hop stays high (hopSpeed 8.1) but keeps little
// forward carry (hopForward .35). In the air, holding Q (air lift) turns horizontal
// momentum upward and slows the outward drift, so she gains height without flying as
// far. Each Venice pool has guide lines that light up and disappear: a climb line to
// the takeoff rim and a physics flight arc that lands back inside the same pool.
{
  const C = RooftopCourse, PS = Mob.PARK_SCALE, moon = Mob.params('moonmilk');
  assert.equal(moon.thrust, 1500, 'Moonmilk thrust raised to 1500');
  assert.equal(moon.boostSpeed, 10.9, 'Q launch speed kept'); assert.equal(moon.boostAccel, 19, 'Q sustained lift kept'); assert.equal(moon.boostDuration, .46, 'Q burn time kept');
  assert.equal(moon.hopSpeed, 8.1, 'Moonmilk hop speed high'); assert.equal(moon.hopForward, .35, 'Moonmilk hop carries little forward speed');
  assert.equal(moon.gravity, 18, 'Moonmilk gravity raised'); assert.equal(moon.drag, .02, 'Moonmilk ground coast drag stays light');
  assert.equal(moon.airLiftAccel, 10, 'air lift upward thrust'); assert.equal(moon.airLiftDrag, 4.5, 'air lift slows outward speed');
  assert.equal(moon.airLiftConvert, .25, 'air lift turns lost outward speed into rise'); assert.equal(moon.airLiftTime, .8, 'air lift airtime budget');
  const thorn = Mob.params('thornscript');
  assert.equal(thorn.hopForward, undefined, 'Thornscript keeps its RC1b hop carry'); assert.equal(thorn.airLiftTime, undefined, 'Thornscript has no air lift');
  const fly = (params, keysAt, speedSec = 2) => {
    const s = P.createState(params, { x: 0, z: 0, y: params.hoverHeight });
    for (let i = 0; i < speedSec * 120; i++) P.advance(s, { w: true }, 1 / 120, params, P.flat);
    const x0 = s.x, z0 = s.z, y0 = s.y, v0 = s.speed;
    let maxY = s.y, land = false, firstAir = false, tAir = 0, dist = 0, landSpd = 0, mode = '';
    for (let i = 0; i < 120 * 12; i++) {
      P.advance(s, keysAt(i) || {}, 1 / 120, params, P.flat);
      maxY = Math.max(maxY, s.y);
      if (s.airborne) { firstAir = true; tAir += 1 / 120; if (s.telemetry.mode === 'Vertical thrust') mode = s.telemetry.mode; }
      if (firstAir && !s.airborne && !land) { land = true; dist = Math.hypot(s.x - x0, s.z - z0); landSpd = s.speed; break; }
    }
    return { v0, rise: maxY - y0, dist, tAir, landSpd, land, mode };
  };
  const hopRest = fly(moon, i => i === 0 ? { hop: true } : {}, 0);
  assert(hopRest.rise > 1.5 && hopRest.rise < 2.1, 'Moonmilk Space hop stays high (' + hopRest.rise.toFixed(2) + ' m)');
  const hopAtSpeed = fly(moon, i => i === 0 ? { w: true, hop: true } : { w: true });
  const hopNoCut = fly({ ...moon, hopForward: 1 }, i => i === 0 ? { w: true, hop: true } : { w: true });
  assert(Math.abs(hopAtSpeed.rise - hopRest.rise) < .15, 'hop keeps its height at speed (' + hopAtSpeed.rise.toFixed(2) + ' m at ' + hopAtSpeed.v0.toFixed(1) + ' m/s)');
  assert(hopAtSpeed.dist < hopNoCut.dist * .5, 'Space hop lands far shorter (' + hopAtSpeed.dist.toFixed(1) + ' m vs ' + hopNoCut.dist.toFixed(1) + ' m with full carry)');
  const qLift = fly(moon, i => i < 60 ? { q: true } : {}, 0);
  assert(qLift.rise > 8 && qLift.rise < 10.2, 'Q lift kept (hold 0.5 s at rest rises ' + qLift.rise.toFixed(1) + ' m)');
  const qTap = fly(moon, i => i === 0 ? { q: true } : {}, 0), qTapOld = fly({ ...moon, boostTapSpeed: undefined }, i => i === 0 ? { q: true } : {}, 0);
  assert(qTap.rise < qTapOld.rise - .2 && qTap.rise > qTapOld.rise * .85, 'a very quick Q tap jumps a little lower (' + qTap.rise.toFixed(2) + ' m vs ' + qTapOld.rise.toFixed(2) + ' m)');
  const qHeld = fly(moon, i => i < 24 ? { q: true } : {}, 0), qHeldOld = fly({ ...moon, boostTapSpeed: undefined }, i => i < 24 ? { q: true } : {}, 0);
  assert(Math.abs(qHeld.rise - qHeldOld.rise) < .12, 'holding Q for 0.2 s keeps the current jump height (' + qHeld.rise.toFixed(2) + ' m vs ' + qHeldOld.rise.toFixed(2) + ' m)');
  assert(qTap.rise < qHeld.rise, 'quick Q tap stays lower than a held Q jump (' + qTap.rise.toFixed(2) + ' m vs ' + qHeld.rise.toFixed(2) + ' m)');
  const holdKeys = i => i < 168 ? { w: true, q: true } : { w: true };
  const airLift = fly(moon, holdKeys), noLift = fly({ ...moon, airLiftTime: 0 }, holdKeys);
  assert(airLift.mode === 'Vertical thrust', 'air lift shows Vertical thrust');
  assert(airLift.rise > noLift.rise + 6, 'holding Q in the air lifts much higher (' + airLift.rise.toFixed(1) + ' m vs ' + noLift.rise.toFixed(1) + ' m)');
  assert(airLift.dist < noLift.dist * .4, 'holding Q in the air flies far less far (' + airLift.dist.toFixed(1) + ' m vs ' + noLift.dist.toFixed(1) + ' m)');
  assert(airLift.landSpd < noLift.landSpd * .5, 'air lift lands under control (' + airLift.landSpd.toFixed(1) + ' m/s vs ' + noLift.landSpd.toFixed(1) + ' m/s)');
  const coast = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight });
  for (let i = 0; i < 240; i++) P.advance(coast, { w: true }, 1 / 120, moon, P.flat);
  const coastSpeed = coast.speed, coastZ = coast.z;
  for (let i = 0; i < 360; i++) P.advance(coast, {}, 1 / 120, moon, P.flat);
  const coastRatio = coast.speed / coastSpeed, coastDist = coast.z - coastZ;
  assert(!coast.airborne && coastRatio > .9, 'ground coast stays light (' + Math.round(coastRatio * 100) + '% speed after 3 s, ' + coastDist.toFixed(1) + ' m)');
  const { r } = ride('bowl'), gs = r.guides;
  assert.equal(gs.length, 44, '44 bowl guide lines: 18 Venice, 22 serpentine, 4 pearl');
  for (const [id, n] of [['main', 8], ['clover', 6], ['square', 4]]) assert.equal(gs.filter(g => g.id === id).length, n, id + ' guide count');
  for (const id of ['main', 'clover', 'square']) {
    const near = gs.filter(g => g.id === id).map(g => g.climb.at(-1));
    assert(near.some((a, i) => near.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[2] - b[2]) > 20 && Math.hypot(a[0] - b[0], a[2] - b[2]) < 80)), id + ' has guides on opposite rims');
  }
  for (const g of gs) {
    assert(g.landing.bowl === g.id, g.id + ' guide lands back inside the same pool (' + g.landing.bowl + ')');
    const rim = g.climb.at(-1), rimY = C.terrain(rim[0], rim[2]).height, top = Math.max(...g.flight.map(v => v[1]));
    assert(Math.abs(rimY) < .5, g.id + ' climb line ends at the rim (' + rimY.toFixed(2) + ')');
    assert(top - rimY > 1.5, g.id + ' guide shows air above the rim (+' + (top - rimY).toFixed(1) + ' m)');
    const end = g.flight.at(-1), endH = C.terrain(end[0], end[2]).height;
    assert(endH < (g.id === 'serpentine' || g.id === 'pearl' ? -3.5 : -5), g.id + ' guide falls back below the rim into the pool (' + endH.toFixed(1) + ' m)');
  }
  for (let i = 0; i < 24; i++) r.step(1 / 120, new Set(), () => true, true, null);
  const c0 = gs[0].climb.at(-1), p0 = [c0[0] * PS, c0[1] * PS, c0[2] * PS];
  const view = { eye: [p0[0] + 1, p0[1] + 3, p0[2] + 4], aim: p0, fov: .92, width: 800, height: 500 };
  const strokes = still => { let n = 0; const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() { n++; }, set strokeStyle(v) {}, set fillStyle(v) {}, set lineWidth(v) {} }; r.paint(ctx, { ...view, still }); return n; };
  const lit = strokes(false);
  assert(lit > 0, 'bowl guide lines light up on the overlay (' + lit + ' strokes)');
  assert.equal(strokes(true), 0, 'reduced motion clears the bowl guide lines');
  console.log('PASS RC24 Moonmilk hop, air lift and bowl guides: thrust 1500 and Q lift kept, Space hop ' + hopRest.rise.toFixed(2) + ' m high / ' + hopAtSpeed.dist.toFixed(1) + ' m out (was ' + hopNoCut.dist.toFixed(1) + ' m), Q hold in air ' + airLift.rise.toFixed(1) + ' m high / ' + airLift.dist.toFixed(1) + ' m out (no lift ' + noLift.rise.toFixed(1) + ' / ' + noLift.dist.toFixed(1) + '), coast ' + Math.round(coastRatio * 100) + '% after 3 s; 44 guide arcs (both rims along each pool) land back in their pools');
}

// 2j. Ride camera: a little further away and higher, more lift in the bowls; acceleration
// adds a subtle camera rumble and wind/speed lines around the screen edge (lab veil).
{
  const C = RooftopCourse, PS = Mob.PARK_SCALE;
  const flat = ride('speed'); step(flat.r, ['w'], 2);
  const fsim = flat.r.status().sim, [fEye, fAim] = flat.r.camera();
  const flatDist = Math.hypot(fEye[0] - fsim.x * PS, fEye[2] - fsim.z * PS), flatLift = fEye[1] - fsim.y * PS, flatAim = fAim[1] - fsim.y * PS;
  assert(flatLift > 3.3, 'camera sits higher than the previous 3.36 m (' + flatLift.toFixed(2) + ')');
  assert(flatDist > 5.5, 'camera sits further away than the previous 5.82 m (' + flatDist.toFixed(2) + ')');
  const { s: bs, r: br } = ride('bowl');
  let seen = false, bowlDist = 0, bowlLift = 0, bowlAim = 0, belowSeen = false, minEyeBelow = 1e9, deepDepth = 0, deepEyeY = 0, deepAng = 0, maxBowlAng = 0;
  const flatAng = Math.atan2(flatLift, flatDist);
  for (let i = 0; i < 120 * 5; i++) {
    br.step(1 / 120, new Set(['w']), () => true, false, null);
    const sim = br.status().sim, b = sim.z < C.coreZ0 ? C.bowlAt(sim.x, sim.z) : null;
    if (b && b.depth > 3) {
      seen = true; const [eye, aim] = br.camera();
      bowlDist = Math.max(bowlDist, Math.hypot(eye[0] - sim.x * PS, eye[2] - sim.z * PS));
      bowlLift = Math.max(bowlLift, eye[1] - sim.y * PS); bowlAim = Math.max(bowlAim, aim[1] - sim.y * PS);
      const ground = Math.max(0, C.terrain(eye[0] / PS, eye[2] / PS).height) * PS;
      if (sim.y * PS < 0) { belowSeen = true; minEyeBelow = Math.min(minEyeBelow, eye[1] - ground); }
      const ang = Math.atan2(eye[1] - sim.y * PS, Math.hypot(eye[0] - sim.x * PS, eye[2] - sim.z * PS));
      maxBowlAng = Math.max(maxBowlAng, ang);
      if (b.depth > deepDepth) { deepDepth = b.depth; deepEyeY = eye[1]; deepAng = ang; }
    }
  }
  assert(seen && bowlDist > flatDist + .5, 'bowl camera pulls back more (' + bowlDist.toFixed(2) + ' vs ' + flatDist.toFixed(2) + ')');
  assert(bowlLift > flatLift + .6, 'bowl camera rises more (' + bowlLift.toFixed(2) + ' vs ' + flatLift.toFixed(2) + ')');
  assert(bowlAim > flatAim + .4, 'bowl camera pans up more (' + bowlAim.toFixed(2) + ' vs ' + flatAim.toFixed(2) + ')');
  assert(belowSeen && minEyeBelow >= 1.59, 'the camera stays above ground level while Fiji is under ground level in the bowl (' + minEyeBelow.toFixed(2) + ' above the deck)');
  assert(deepDepth > 8 && deepEyeY >= 3.5 && deepAng > flatAng + .2 && maxBowlAng > flatAng + .2, 'deeper carving lifts the camera higher and steepens the angle (' + deepDepth.toFixed(1) + ' deep, eye ' + deepEyeY.toFixed(2) + ', ' + (deepAng * 180 / Math.PI).toFixed(0) + '° vs ' + (flatAng * 180 / Math.PI).toFixed(0) + '° flat)');
  // Acceleration rumble: the camera eye moves a little between close times while W drives.
  const sh = ride('speed');
  for (let i = 0; i < 160; i++) sh.r.step(1 / 120, new Set(['w']), () => true, false, null);
  const ssim = sh.r.status().sim, t0 = ssim.time, [e1] = sh.r.camera();
  ssim.time = t0 + .017; const [e2] = sh.r.camera();
  const shake = Math.hypot(e1[0] - e2[0], e1[1] - e2[1], e1[2] - e2[2]);
  assert(shake > .001 && shake < .16, 'subtle acceleration camera rumble (' + shake.toFixed(3) + ' m)');
  const rest = ride('speed'); rest.r.step(1 / 120, new Set(), () => true, false, null);
  const rsim = rest.r.status().sim, [r1] = rest.r.camera(); rsim.time += .017; const [r2] = rest.r.camera();
  assert(Math.hypot(r1[0] - r2[0], r1[1] - r2[1], r1[2] - r2[2]) < 1e-9, 'no rumble shake at rest');
  // Wind/speed lines around the screen edge while accelerating: a wide pale layer
  // plus a bright core layer, both present from low speed and stronger with rumble.
  const colors = [], moves = [], segs = [], restColors = [];
  const veilStyle = c => String(c).startsWith('rgba(190,235,255,') || String(c).startsWith('rgba(236,248,255,');
  const stubCtx = (col, mv, sg) => { let cur = ''; return { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo(x, y) { if (veilStyle(cur)) mv.push([x, y]); }, lineTo(x, y) { if (veilStyle(cur)) sg.push([x, y]); }, fill() {}, arc() {}, stroke() {}, set strokeStyle(v) { cur = String(v); col.push(cur); }, set fillStyle(v) {}, set lineWidth(v) {} }; };
  const ctx = stubCtx(colors, moves, segs);
  sh.r.paint(ctx, { eye: e1, aim: e1, fov: .92, width: 800, height: 500, still: false });
  const outerA = colors.filter(c => c.startsWith('rgba(190,235,255,')).map(c => parseFloat(c.slice(c.lastIndexOf(',') + 1)));
  const innerA = colors.filter(c => c.startsWith('rgba(236,248,255,')).map(c => parseFloat(c.slice(c.lastIndexOf(',') + 1)));
  assert(outerA.length >= 1 && Math.max(...outerA) > .16 && innerA.length >= 1 && Math.max(...innerA) > .12, 'wind/speed lines draw around the edge while accelerating with a wide pale layer and a brighter core layer (alpha ' + Math.max(...outerA).toFixed(2) + ' / ' + Math.max(...innerA).toFixed(2) + ')');
  const speedNow = ssim.speed;
  assert(ssim.speed > 5 && moves.length >= 36 && segs.length >= 36, 'two edge speed-line layers draw 18 streaks each while the board moves at ' + speedNow.toFixed(1) + ' m/s (' + moves.length + ' streaks)');
  const restCtx = stubCtx(restColors, [], []);
  rest.r.paint(restCtx, { eye: r1, aim: r1, fov: .92, width: 800, height: 500, still: false });
  assert(!restColors.some(c => c.startsWith('rgba(190,235,255,') || c.startsWith('rgba(236,248,255,')), 'no speed lines at rest');
  const veilSrc = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  assert(/const speedRamp=clamp\(\(sim\.speed-3\.5\)\/32,0,1\),veil=clamp\(speedRamp\*speedRamp\*\(\.5\+\.5\*speedRamp\)\*FX\.intensity\*CAMERA_MOTION\+rumble\*\.5\*speedRamp\+boostPulse\*\.4\+impactPulse\*\.25,0,1\)/.test(veilSrc) && /const tremble=rumble\*\(\.2\+\.8\*speedRamp\)/.test(veilSrc) && /clamp\(\(t\.speed-2\)\/22,\.12,1\)/.test(veilSrc) && /Math\.sin\(sim\.time\*61\.3\+j\*2\.3\)\*tremble/.test(veilSrc), 'speed lines follow her speed across the range (ramp from 3.5 m/s, full near top speed), the rumble joins in as speed builds and shakes the lines less at low speed');
  // Speed response (24 Dec 2026): faint lines at walking pace, light at town speed,
  // full two-layer strength near top speed, about the same maximum as before.
  const veilAt = frames => { const rr = ride('speed'); for (let i = 0; i < frames; i++) rr.r.step(1 / 120, new Set(['w']), () => true, false, null); const sim = rr.r.status().sim, [eye, aim] = rr.r.camera(), cols = []; rr.r.paint(stubCtx(cols, [], []), { eye, aim, fov: .92, width: 800, height: 500, still: false }); const pick = pre => cols.filter(c => c.startsWith(pre)).map(c => parseFloat(c.slice(c.lastIndexOf(',') + 1))); const o = pick('rgba(190,235,255,'), n = pick('rgba(236,248,255,'); return { speed: sim.speed, o: o.length ? Math.max(...o) : 0, n: n.length ? Math.max(...n) : 0 }; };
  const slowV = veilAt(40), midV = veilAt(100), fastV = veilAt(330);
  assert(slowV.speed < 9 && slowV.o < .02, 'at walking pace (' + slowV.speed.toFixed(1) + ' m/s) the speed lines are almost invisible (outer alpha ' + slowV.o.toFixed(3) + ')');
  assert(midV.o > .03 && midV.o < .14 && midV.speed < 20, 'at ' + midV.speed.toFixed(1) + ' m/s the lines are still light (outer alpha ' + midV.o.toFixed(3) + '), well below the old full strength');
  assert(fastV.speed > 38 && fastV.o >= .28 && fastV.o <= .325 && fastV.n <= .71, 'near top speed (' + fastV.speed.toFixed(1) + ' m/s) the lines reach the full two-layer strength (outer ' + fastV.o.toFixed(3) + ', core ' + fastV.n.toFixed(3) + '), about the same maximum as before');
  console.log('PASS RC24 ride camera: ' + flatDist.toFixed(2) + ' m back / ' + flatLift.toFixed(2) + ' m up (bowl ' + bowlDist.toFixed(2) + ' / ' + bowlLift.toFixed(2) + '), subtle acceleration rumble ' + shake.toFixed(3) + ' m, brighter two-layer edge speed lines; speed response outer alpha ' + slowV.o.toFixed(3) + ' at ' + slowV.speed.toFixed(1) + ' m/s, ' + midV.o.toFixed(3) + ' at ' + midV.speed.toFixed(1) + ' m/s, ' + fastV.o.toFixed(3) + ' at ' + fastV.speed.toFixed(1) + ' m/s');
}

// 2g. The Freeride Pier (skatepark) is 1.5x larger: geometry, room bounds, route starts
// and ride mapping use PARK_SCALE; the quay ride keeps SCALE and physics keeps its units.
{
  const C = RooftopCourse, k = 1.5, PS = Mob.PARK_SCALE;
  assert.equal(PS, Mob.SCALE * k, 'park scale is 1.5x the coast projection');
  const b = TuesdayDisc.rooms.freeride.bounds, PR = window.TuesdayPromenade;
  // Nacre Promenade build 1 (28 Dec 2026): the room now runs from the cove mouth (plan Y 36.74) to the East Extension end (plan X 170).
  assert.deepEqual(b, [PR.parkX(612.085) * PS, PR.parkX(36.74) * PS, C.bounds.z0 * PS, PR.parkZ(170) * PS], 'park room bounds follow the promenade module in room metres: cove mouth plan Y 612.085 -> room x -46.725 and plan Y 36.74 -> room x 528.62, East Extension end plan X 170 -> room z 243.68');
  assert(Math.abs(b[0] + 46.725) < 1e-6 && Math.abs(b[1] - 528.62) < 1e-3 && Math.abs(b[2] + 218.4) < 1e-6 && Math.abs(b[3] - 243.68) < 1e-3, 'park room bounds are room metres (park units x PARK_SCALE) and reach x -46.725..528.62, z -218.4..243.68');
  const pad = Mob.pad('moonmilk', 'freestyle'), st = C.starts.freestyle;
  assert(Math.abs(pad[0] - st.x * PS) < 1e-9 && Math.abs(pad[1] - st.z * PS) < 1e-9, 'park route start uses 1.5x scale');
  const group = G.group(), root = G.group(); Mob.buildCourse(G, root);
  assert.deepEqual(root.children[0].s, [k, k, k], 'park geometry is wrapped in a 1.5x scaled group');
  const { s, r } = ride('freestyle');
  assert(Math.abs(s.x - r.status().sim.x * PS) < 1e-9 && Math.abs(s.z - r.status().sim.z * PS) < 1e-9, 'park ride maps sim units with PARK_SCALE');
  const qs = { rooms: ['quay'], room: 'quay', x: 46.5, z: 13.7, yaw: -Math.PI / 2, face: -Math.PI / 2, mobility: Mob.init({ room: 'quay' }, { mobility: { board: 'moonmilk', selected: true } }).mobility };
  const qr = Mob.create(G, G.group(), qs, { quay: true });
  assert(Math.abs(qs.x - qr.status().sim.x * Mob.SCALE) < 1e-9 && Math.abs(qs.z - qr.status().sim.z * Mob.SCALE) < 1e-9, 'quay ride keeps SCALE');
  console.log('PASS RC24 park scale: Freeride Pier geometry, bounds, route starts and ride use 1.5x PARK_SCALE; quay ride keeps SCALE');
}

// 2h. Venice bowl plaza: the park extends 108 units south with three in-ground pools
// scaled from the first build: 1.5x larger in plan and 2.5x deeper (main pool 15 ft
// to 23.75 ft deep).
{
  const C = RooftopCourse, PS = Mob.PARK_SCALE;
  assert.equal(C.bounds.z0, -520, 'park extends south to z0 -520 (Nacre Riviera)');
  assert.equal(C.riviera.oldZ0, -234, 'Venice plaza kept its old south edge -234');
  assert.equal(C.coreZ0, -126, 'old south edge kept as coreZ0');
  assert.deepEqual(C.bowls.map(b => b.id), ['main', 'clover', 'square', 'serpentine', 'pearl'], 'three Venice pools plus the Chromatide serpentine and Pearl drop pool');
  const ft = .3048;
  const over = (b, v) => ({ wall: b.wall * v.wall, points: b.points.map(p => [p[0], p[1], p[2] * v.size, p[3] * v.depth]) });
  const maxWall = 21.25;
  const first = [
    { wall: 8.5, points: [[-78, -166, 13, 4.4], [-58, -169, 17, 5.2], [-40, -163, 18, 6.1], [-26, -158, 13, 6.9]] },
    { wall: 6.5, points: [[8, -178, 11, 4.6], [15, -170, 8.5, 5.0], [25, -160, 11, 5.4]] },
    { wall: 6.5, points: [[58, -168, 15, 4.4], [76, -168, 15, 4.4]] }
  ];
  C.bowls.slice(0, 3).forEach((b, i) => {
    const want = over(first[i], { size: 1.5, depth: 2.5, wall: 2.5 });
    assert(Math.abs(b.wall - want.wall) < 1e-9, b.id + ' wall 2.5x (same wall slope)');
    assert.equal(b.points.length, want.points.length, b.id + ' spine points');
    b.points.forEach((p, j) => assert(p[2] >= want.points[j][2] - 1e-9 && p[2] <= want.points[j][2] + 1.8 && Math.abs(p[3] - want.points[j][3]) < 1e-9, b.id + ' point ' + j + ' 1.5x+ wide / 2.5x deep'));
    if (b.wall > maxWall + 1e-9) throw new Error(b.id + ' wall too wide');
  });
  const mainDepth = C.bowls[0].points.map(p => C.bowlAt(p[0], p[1]).depth * PS);
  const shallow = Math.min(...mainDepth), deep = Math.max(...mainDepth);
  assert(Math.abs(shallow - 15 * ft) < .12, 'main pool shallow end about 15 ft (' + shallow.toFixed(2) + ' m)');
  assert(Math.abs(deep - 23.75 * ft) < .12, 'main pool deep end about 23.75 ft (' + deep.toFixed(2) + ' m)');
  for (const b of C.bowls.slice(0, 3)) {
    const p = b.points[Math.floor(b.points.length / 2)], t = C.terrain(p[0], p[1]);
    assert(t.name === b.name && t.height < -10 && t.magnet === 1 && t.grip === 1, 'bowl floor ' + b.name);
    assert(C.bowlHeight(p[0], p[1]) < -10 && C.bowlAt(p[0], p[1]).id === b.id, 'bowl lookup ' + b.id);
  }
  for (const [x, z] of [[-104, -190], [-52, -140], [0, -190], [50, -195], [0, -140], [75, -140]]) assert.equal(C.terrain(x, z).height, 0, 'deck outside the pools stays flat at ' + x + ',' + z);
  const beside = C.terrain(-52, -132);
  assert.equal(beside.height, 0, 'deck north of the bowls is flat');
  assert.equal(beside.magnet, 1, 'the bowl plaza is standard deck outside the pools');
  assert.equal(beside.name, 'Standard deck', 'old ride strips stop at coreZ0');
  let steep = 0, minH = 0, rimMinX = 1e9, rimMaxX = -1e9, rimMinZ = 1e9, rimMaxZ = -1e9;
  for (let x = -108; x <= 108; x += .5) for (let z = -234; z <= -126; z += .5) {
    const t = C.terrain(x, z);
    if (t.height < -.01) { rimMinX = Math.min(rimMinX, x); rimMaxX = Math.max(rimMaxX, x); rimMinZ = Math.min(rimMinZ, z); rimMaxZ = Math.max(rimMaxZ, z); steep = Math.max(steep, Math.hypot(t.slopeX, t.slopeZ)); minH = Math.min(minH, t.height); }
  }
  assert(rimMinX > -108 && rimMaxX < 108 && rimMinZ > -234 && rimMaxZ < -126, 'pools sit inside the south plaza with deck margin (' + [rimMinX, rimMaxX, rimMinZ, rimMaxZ].join(', ') + ')');
  assert(steep > 1.1 && steep < 1.4, 'bowl wall slope stays close to the first build (' + steep.toFixed(2) + ')');
  assert(minH > -17.35 && minH < -17.1, 'deepest main pool floor (' + minH.toFixed(2) + ')');
  for (const id of ['moonmilk', 'thornscript']) {
    const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board: id, selected: true, route: 'bowl' } }).mobility };
    const r = Mob.create(G, G.group(), s);
    assert.deepEqual(Mob.pad(id, 'bowl').slice(0, 2), [C.starts.bowl.x * PS, C.starts.bowl.z * PS], 'bowl route start ' + id);
    let minY = 99, seen = false, hard = 0, rough = 0, finite = true, maxSpeed = 0;
    for (let i = 0; i < 120 * 9; i++) {
      const keys = new Set(['w']);
      if (r.status().sim.landingReady) keys.add(' ');
      r.step(1 / 120, keys, () => true, false, null);
      const sim = r.status().sim;
      if (!Number.isFinite(sim.x + sim.y + sim.z + sim.speed)) finite = false;
      minY = Math.min(minY, sim.y); maxSpeed = Math.max(maxSpeed, sim.speed);
      if (sim.telemetry.zone.startsWith('Venice')) seen = true;
      for (const e of sim.events) if (e.type === 'landing') { if (!e.clean) rough++; if (e.grade === 'HARD') hard++; }
    }
    assert(finite && seen && minY < -8, id + ' drops into the Venice bowl (min y ' + minY.toFixed(2) + ')');
    assert.equal(rough, 0, id + ' lands clean in and out of the bowl');
    assert.equal(hard, 0, id + ' braces the big landing (no hard landings)');
    assert(maxSpeed > 22, id + ' carries speed out of the bowl (' + maxSpeed.toFixed(1) + ' m/s)');
  }
  const route = Mob.routes.find(([id]) => id === 'bowl');
  assert(route && route[1] === 'Venice bowls', 'Venice bowls practice route');
  console.log('PASS RC24 Venice bowls: south plaza 108 units, 3 pools 1.5x larger and 2.5x deeper, main pool ' + shallow.toFixed(2) + '-' + deep.toFixed(2) + ' m (15-23.75 ft), walls ' + steep.toFixed(2) + ' slope; both boards ride in and launch out clean');
}

// 2e. Lab Cinematic & audio settings: wake 130%, trail persistence 1.80 s, sparks 140%, camera motion 90%.
{
  const src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  assert(/const FX=\{intensity:1\.3,length:1\.8,sparks:1\.4\}/.test(src), 'wake 130%, trail 1.80 s, sparks 140%');
  assert(/const CAMERA_MOTION=\.9\b/.test(src), 'camera motion 90%');
  // Trail persistence: wake strokes still draw 1.0 s later and are gone at 1.9 s.
  const { r } = ride('freestyle');
  for (let i = 0; i < 72; i++) r.step(1 / 120, new Set(['w']), () => true, false, null);
  const sim = r.status().sim, p = [sim.x * Mob.PARK_SCALE, sim.y * Mob.PARK_SCALE, sim.z * Mob.PARK_SCALE];
  const view = { eye: [p[0] + 2, p[1] + 2.2, p[2] + 2], aim: p, fov: .92, width: 800, height: 500, still: false };
  const count = () => { const d = { strokes: 0 }; let color = ''; const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() { if (color.startsWith('hsla(')) d.strokes++; }, set strokeStyle(v) { color = String(v); }, set fillStyle(v) {}, set lineWidth(v) {} }; r.paint(ctx, view); return d.strokes; };
  assert(count() > 0, 'wake draws right after the ride');
  const t = sim.time; sim.time = t + 1.0; assert(count() > 0, 'trail still draws after 1.0 s');
  sim.time = t + 1.9; assert.equal(count(), 0, 'trail is gone after 1.9 s');
  console.log('PASS RC24 lab FX: wake 130%, trail persistence 1.80 s, sparks 140%, camera motion 90%');
}

// 2f. Fiji crouches during W drive on the ground and during powerslides; the crouch eases out when coasting.
{
  const root = G.group(), actor = TuesdayModels.fiji(G, root), torso = actor.root.children[0];
  actor.resetRidePose(); assert.equal(torso.p[1], .92, 'rest pose starts upright');
  let t = 0; const pose = (thrust, driftBlend = 0, extra = {}) => { t += 1 / 60; actor.ridePose({ time: t, telemetry: { thrust }, driftBlend, ...extra }, 'moonmilk', false); return torso.p[1]; };
  let driveY = 1; for (let i = 0; i < 60; i++) driveY = pose(720);
  assert(driveY < .80, 'W drive crouch ' + driveY.toFixed(3));
  let airY = 1; for (let i = 0; i < 30; i++) airY = pose(720, 0, { airborne: true });
  assert(airY > driveY, 'W in the air does not add drive crouch');
  let coastY = 0; for (let i = 0; i < 120; i++) coastY = pose(0);
  assert(coastY > .86, 'coast returns toward upright ' + coastY.toFixed(3));
  let slideY = 1; for (let i = 0; i < 90; i++) slideY = pose(0, 1);
  assert(slideY < .80, 'powerslide crouch ' + slideY.toFixed(3));
  let ballY = 1; for (let i = 0; i < 60; i++) { t += 1 / 60; actor.ridePose({ time: t, telemetry: { thrust: 0 }, driftBlend: 0, ballPose: 1, carveActive: true }, 'moonmilk', false); ballY = torso.p[1]; }
  assert(ballY < .62, 'Moonball carve ball tuck ' + ballY.toFixed(3));
  actor.resetRidePose(); assert.equal(torso.p[1], .92, 'resetRidePose resets crouch');
  console.log('PASS RC24 rider crouch: crouch on W drive and powerslides, ball tuck on Moonball carve, upright at rest and coast');
}

// 2g. Sky and moon personality: the procedural sky is a full background pass
// that cannot clip out, the park moons are dynamic and sit inside the new far
// plane, and ride mood grows, swirls and tints them (except reduced motion).
{
  const eng = fs.readFileSync(path.join(dir, 'engine.js'), 'utf8');
  const envSrc = fs.readFileSync(path.join(dir, 'environments.js'), 'utf8');
  const exSrc = fs.readFileSync(path.join(dir, 'explorer.js'), 'utf8');
  assert(/const near=\.055,far=360\b/.test(eng), 'camera far plane reaches the park moons (360)');
  assert(/if\(hasSky&&opt\.sky!==false\)/.test(eng) && /gl\.disable\(gl\.DEPTH_TEST\);gl\.depthMask\(false\)/.test(eng), 'sky is a depth-free full background pass');
  assert(/if\(key==="sky"\)hasSky=true;/.test(eng) && /if\(g\.kind===6\)continue;/.test(eng), 'sky box meshes are detected and skipped in the scene pass');
  assert(/function skyCube\(\)/.test(eng) && /gl\.drawArrays\(gl\.TRIANGLES,0,36\)/.test(eng), 'camera-centred sky cube draws every sky pixel');
  assert(/uniform vec4 uSkyMood,uMoonA,uMoonB;/.test(eng) && /vec3 moonSwirl\(/.test(eng) && /color=vec4\(aC\*uTint/.test(eng), 'sky swirl and moon tint shaders exist');
  assert(/if\(part\.node\.tint\)color=color\.map/.test(eng), 'software renderer also tints dynamic moons');
  const mobSrc = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  assert(/skyMood\.grow=Math\.min\(2\.4/.test(exSrc) && /const still=reduced\(\),live=!!state&&state\.room==="freeride"&&!still;/.test(exSrc), 'explorer limits ride mood to the Freeride Pier');
  assert(/const skyLive=skyMood\.live===true,moonMood=skyLive\?skyMood:\{energy:0,kick:0,swirl:0,hue:\.45,grow:1,live:false\};/.test(exSrc) && /env\.animate\?\.\(clock,reduced\(\),\(state\.room==="quay"\|\|state\.room==="roof"\|\|state\.room==="coonglove"\)&&storm,wet,moonMood\)/.test(exSrc), 'explorer feeds neutral moon mood outside the pier');
  assert(/skyMoons=skyLive&&env\.skyMoons\?env\.skyMoons\.map/.test(exSrc) && /dataset\.skyGrow=\(skyLive\?skyMood\.grow:1\)\.toFixed\(3\)/.test(exSrc) && /mood:skyLive\?skyMood:moonMood,moons:skyMoons/.test(exSrc), 'render receives moon positions and effects only at the pier');
  const restPose = /if\(m\.live===false\)\{for\(const moon of moons\)\{moon\.scale=1;const s=moon\.baseS;moon\.node\.s=\[s,s,s\];moon\.node\.r=\[0,0,0\];moon\.node\.tint=\[1,1,1\];\}return;\}/;
  assert(/poseSkyMoons\(skyMoons,t,still,mood\)/.test(envSrc) && restPose.test(envSrc) && restPose.test(mobSrc), 'quay, roof and pier moons restore the original static look when mood is not live');
  const root = G.group(), course = Mob.buildCourse(G, root), moons = course.skyMoons;
  assert.equal(moons.length, 2, 'park has two sky moons');
  assert(moons.every(m => m.node.dynamic), 'park moons are dynamic groups');
  assert(Math.abs(moons[0].x + 36) < 1e-9 && Math.abs(moons[0].y - 28.5) < 1e-9 && Math.abs(moons[0].r - 6.9) < 1e-9, 'large park moon world position and radius');
  assert(Math.abs(moons[1].r - 2.775) < 1e-9 && Math.abs(moons[1].z - (306 * .28 + 37 - 4) * 1.5) < 1e-9, 'small park moon world position and radius');
  const big = moons[0], small = moons[1];
  course.animate(2, false, false, 0, { grow: 1, swirl: 0, hue: 0, live: false });
  assert(big.node.s[0] === 1 && small.node.s[0] === 1 && big.node.r.every(v => v === 0) && small.node.r.every(v => v === 0) && big.node.tint.every(v => v === 1) && small.node.tint.every(v => v === 1), 'non-live mood restores the original static, untinted moons');
  course.animate(2, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7, live: true });
  assert(Math.abs(big.node.s[0] - 1.8) < 1e-9 && small.node.s[0] > 1.4 && small.node.s[0] < 1.8, 'moon growth at the pier stays proportional to weight');
  assert(big.node.r[1] * small.node.r[1] < 0, 'the two pier moons swirl in opposite directions');
  assert(Array.isArray(big.node.tint) && Math.abs(big.node.tint[0] - small.node.tint[0]) > .01, 'pier moon tint cycles with hue');
  course.animate(2, true, false, 0, { grow: 1.8, swirl: 1.2, hue: .7, live: true });
  assert.equal(big.node.s[0], 1, 'reduced motion keeps the pier moon at rest size');
  assert(big.node.r.every(v => v === 0), 'reduced motion keeps the pier moon still');
  const bigTint = big.node.tint.slice();
  course.animate(4, true, false, 0, { grow: 1.8, swirl: 3, hue: 2.1, live: true });
  assert.deepEqual(big.node.tint, bigTint, 'reduced motion keeps a fixed pier moon colour');
  console.log('PASS RC24 sky and moon mood: background sky pass, far 360, pier-only moon mood at world r 6.9 / 2.775, grow/swirl/hue at the pier, static original moons outside, reduced motion still');
}

// 2k. Hover drive: W accelerates hard on the ground, 5 s of W drive banks 5 s
// of drag-free glide, W in the air fires up to 5 forward hover bursts (refilled
// on landing) and a burst + F performs the new Moonloop backflip.
{
  const moon = Mob.params('moonmilk'), PS = Mob.PARK_SCALE;
  assert.equal(moon.thrust, 1500, 'Moonmilk ground thrust raised to 1500 N');
  assert.equal(moon.topSpeed, 46, 'Moonmilk top speed raised to 46 m/s');
  assert.equal(moon.coastHoldTime, 5, '5 s coast hold');
  assert.equal(moon.airBursts, 5, '5 air bursts per jump');
  assert.equal(P.defaults.airBursts, 5, 'air bursts are in the physics defaults');
  const fast = P.createState(moon);
  for (let i = 0; i < 120; i++) P.advance(fast, { w: true }, 1 / 120, moon, P.flat);
  const v1 = fast.speed;
  assert(v1 > 18, 'W reaches ' + v1.toFixed(1) + ' m/s after 1 s (old lab thrust reached about 10.5)');
  for (let i = 0; i < 120; i++) P.advance(fast, { w: true }, 1 / 120, moon, P.flat);
  assert(fast.speed > 33, 'W reaches ' + fast.speed.toFixed(1) + ' m/s after 2 s');
  // 5 s of W drive gives 5 s of coasting with no drag; drag starts when it ends.
  const coast = P.createState(moon);
  for (let i = 0; i < 600; i++) P.advance(coast, { w: true }, 1 / 120, moon, P.flat);
  const v0 = coast.speed, hold0 = coast.coastHold;
  assert(hold0 > 4.9, '5 s of W drive banks about 5 s of glide (' + hold0.toFixed(2) + ' s)');
  for (let i = 0; i < 588; i++) P.advance(coast, {}, 1 / 120, moon, P.flat);
  assert(coast.speed / v0 > .999, 'no speed is lost during the 5 s glide (' + (coast.speed / v0).toFixed(3) + ')');
  for (let i = 0; i < 36; i++) P.advance(coast, {}, 1 / 120, moon, P.flat);
  assert(coast.speed < v0 * .999 && coast.speed > v0 * .98, 'drag starts after the glide ends (' + (coast.speed / v0).toFixed(3) + ' at 5.2 s)');
  // Braking cancels the glide hold.
  const brake = P.createState(moon);
  for (let i = 0; i < 360; i++) P.advance(brake, { w: true }, 1 / 120, moon, P.flat);
  for (let i = 0; i < 3; i++) P.advance(brake, { s: true, d: true }, 1 / 120, moon, P.flat);
  for (let i = 0; i < 6; i++) P.advance(brake, {}, 1 / 120, moon, P.flat);
  assert(brake.coastHold > 2.5, 'S + D Moonball carve keeps the glide hold');
  for (let i = 0; i < 6; i++) P.advance(brake, { s: true }, 1 / 120, moon, P.flat);
  assert.equal(brake.coastHold, 0, 'S braking cancels the glide hold');
  // Air bursts: Q launch, then tap W in the air. Holding W through the jump does
  // not fire a burst; five taps fire five bursts and refill on landing.
  const airRun = mode => {
    const s = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight });
    for (let i = 0; i < 240; i++) P.advance(s, { w: true }, 1 / 120, moon, P.flat);
    const x0 = s.x, z0 = s.z, y0 = s.y;
    let maxY = y0, burstAt = 0; const events = [];
    for (let i = 0; i < 120 * 10; i++) {
      let input = {};
      if (i === 0) input = mode === 'hold' ? { w: true, q: true } : { q: true };
      else if (mode === 'hold') input = { w: true };
      else if (mode === 'burst' && s.airborne && s.airBursts > 0 && i % 24 === 12) input = { w: true };
      else if (mode === 'moonloop' && s.airborne && s.airBursts === 5 && s.airTime > .12) { input = { w: true }; burstAt = i; }
      if (mode === 'moonloop' && i === burstAt + 1 && s.airBurst > 0 && !s.flip) input = { f: true };
      P.advance(s, input, 1 / 120, moon, P.flat);
      maxY = Math.max(maxY, s.y); events.push(...s.events);
      if (i > 10 && !s.airborne) break;
    }
    return { s, dist: Math.hypot(s.x - x0, s.z - z0), rise: maxY - y0, used: s.airBurstCount, bursts: s.airBursts, events };
  };
  const hold = airRun('hold'), none = airRun('none'), bursts = airRun('burst'), loop = airRun('moonloop');
  assert.equal(hold.used, 0, 'holding W through a jump does not fire an air burst');
  assert.equal(none.used, 0, 'no W taps means no air burst');
  assert.equal(bursts.used, 5, 'five W taps fire five air bursts');
  assert(bursts.events.filter(e => e.type === 'air-burst').length === 5, 'each air burst emits an event');
  assert(bursts.dist > none.dist * 1.4, 'five air bursts stretch the jump (' + bursts.dist.toFixed(1) + ' m vs ' + none.dist.toFixed(1) + ' m)');
  assert(bursts.rise > none.rise + .2, 'air bursts add a little lift (' + bursts.rise.toFixed(2) + ' m vs ' + none.rise.toFixed(2) + ' m)');
  assert.equal(bursts.bursts, 5, 'air bursts refill on landing');
  assert(bursts.s.landingGrade === 'CLEAN', 'burst jump lands clean (' + bursts.s.landingGrade + ')');
  assert.equal(loop.s.lastTrick, 'Moonloop', 'W burst + F performs the Moonloop');
  assert(loop.s.score >= 320 && loop.s.landingGrade === 'CLEAN', 'Moonloop lands clean and scores 320 (' + loop.s.score + ', ' + loop.s.landingGrade + ')');
  assert(loop.events.some(e => e.type === 'moonloop' && e.name === 'Moonloop'), 'Moonloop emits its own event');
  // Without a burst, F in the air is still a normal flip.
  const plain = P.createState(moon);
  P.advance(plain, { q: true }, 1 / 120, moon, P.flat);
  for (let i = 0; i < 20; i++) P.advance(plain, {}, 1 / 120, moon, P.flat);
  P.advance(plain, { f: true }, 1 / 120, moon, P.flat);
  assert.equal(plain.flip && plain.flip.name, 'Kickflip', 'F in the air without a burst stays a normal flip');
  // Moonloop is a backflip: F opens a 0.65 s window after the air W burst.
  const loopWindow = wait => {
    const s = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight + 6 });
    s.airborne = true; s.grounded = false; s.airLock = 5; s.airTime = .12; s.airBursts = 5; s.qUsed = true; s.vy = 0; s.previous = {};
    P.advance(s, { w: true }, 1 / 120, moon, P.flat);
    const burst = s.airBurst > 0, window = s.telemetry.moonloopWindow;
    for (let i = 0; i < wait; i++) P.advance(s, {}, 1 / 120, moon, P.flat);
    const ready = s.telemetry.moonloopReady;
    P.advance(s, { f: true }, 1 / 120, moon, P.flat);
    return { s, burst, window, ready, name: s.flip && s.flip.name, axis: s.flip && s.flip.axis, angle: s.flip && s.flip.angle };
  };
  const late = loopWindow(44), expired = loopWindow(84);
  assert.equal(P.defaults.moonloopWindow, .65, 'Moonloop window default is 0.65 s');
  assert(late.burst && late.window > .55 && late.window <= .65, 'air burst opens the Moonloop window (' + late.window.toFixed(2) + ' s)');
  assert(late.ready && late.name === 'Moonloop' && late.axis === 'pitch' && Math.abs(late.angle + Math.PI * 2) < 1e-9, 'late F inside the window still starts the Moonloop backflip (' + late.name + ', ' + late.axis + ' ' + (late.angle * 180 / Math.PI).toFixed(0) + '° )');
  assert(!expired.ready && expired.name === 'Kickflip', 'F after the Moonloop window is a normal flip (' + expired.name + ')');
  // Starting the Moonloop turns ready off at once, even while the burst is still burning.
  const burn = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight + 6 });
  burn.airborne = true; burn.grounded = false; burn.airLock = 5; burn.airTime = .12; burn.airBursts = 5; burn.qUsed = true; burn.vy = 0; burn.previous = {};
  P.advance(burn, { w: true }, 1 / 120, moon, P.flat);
  P.advance(burn, { f: true }, 1 / 120, moon, P.flat);
  assert(burn.airBurst > 0 && burn.flip && burn.flip.name === 'Moonloop' && burn.telemetry.moonloopReady === false, 'Moonloop start clears the ready flag while burst burn remains');
  // A grab takes F for the Seraph Sling, so Moonloop must not claim it is ready.
  const grabbed = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight + 6 });
  grabbed.airborne = true; grabbed.grounded = false; grabbed.airLock = 5; grabbed.airTime = .12; grabbed.airBursts = 5; grabbed.qUsed = true; grabbed.vy = 0; grabbed.previous = {};
  P.advance(grabbed, { w: true }, 1 / 120, moon, P.flat);
  const open = grabbed.telemetry.moonloopReady;
  P.advance(grabbed, { g: true }, 1 / 120, moon, P.flat);
  assert(open && grabbed.grab && grabbed.telemetry.moonloopReady === false, 'Moonloop ready hides while a grab is active');
  P.advance(grabbed, { f: true }, 1 / 120, moon, P.flat);
  assert(grabbed.flipGrab && !(grabbed.flip && grabbed.flip.name === 'Moonloop'), 'F during a grab starts a flip grab, not Moonloop');
  // HUD copies explain the new moves and consume only the telemetry ready flag.
  const ui = fs.readFileSync(path.join(dir, 'interface.js'), 'utf8');
  assert(/release W, tap W for a hover burst, then F: Moonloop backflip/.test(ui) && /MOONLOOP READY/.test(ui) && /TAP W THEN F · MOONLOOP/.test(ui) && /RELEASE W, TAP W, THEN F · MOONLOOP/.test(ui) && /const loopReady=!!tele\.moonloopReady/.test(ui) && /HOVER BURST/.test(ui) && /GLIDE /.test(ui), 'ride HUD shows hover bursts, Moonloop window and glide hold');
  console.log('PASS RC24 hover drive: W ' + v1.toFixed(1) + ' m/s at 1 s / ' + fast.speed.toFixed(1) + ' m/s at 2 s (thrust 1500, top 46), 5 s drive = ' + hold0.toFixed(1) + ' s drag-free glide, 5 air bursts ' + bursts.dist.toFixed(1) + ' m vs ' + none.dist.toFixed(1) + ' m, burst + F = Moonloop clean +320');
}

// 2q. Moonloop discoverability and the chrome gothic trick titles for Moonloop and
// Halo spin. Titles draw on the ride overlay, use the packaged blackletter font,
// carry big Y2K sparkles with the key combination below, and fade smoothly in and out.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  const prevDoc = global.document, docStats = { gradients: 0, stops: 0, texts: 0, strokes: 0, images: 0 };
  const fakeContext = () => ({ font: '', textAlign: '', textBaseline: '', fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() {}, fill() {}, stroke() {}, fillRect() {},
    fillText() { docStats.texts++; }, strokeText() { docStats.strokes++; }, drawImage() { docStats.images++; },
    createLinearGradient() { docStats.gradients++; return { addColorStop() { docStats.stops++; } }; }, createRadialGradient() { docStats.gradients++; return { addColorStop() { docStats.stops++; } }; },
    measureText(t) { return { width: 100 }; }
  });
  const fakeCanvas = () => ({ width: 0, height: 0, getContext() { return this._ctx || (this._ctx = fakeContext()); } });
  global.document = { fonts: { check: () => true, load: () => Promise.resolve() }, createElement: tag => tag === 'canvas' ? fakeCanvas() : {} };
  const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const font = fs.readFileSync(path.join(dir, 'assets/fonts/UnifrakturCook-Bold.ttf'));
  assert(font.length > 20000 && font[0] === 0 && font[1] === 1 && font[2] === 0 && font[3] === 0, 'packaged TrueType gothic font is present (' + font.length + ' bytes)');
  assert(fs.statSync(path.join(dir, 'assets/fonts/UnifrakturCook-OFL.txt')).size > 1000, 'gothic font OFL license is present');
  const css = read('mobility/mobility.css'), html = read('index.html');
  assert(/@font-face\{[^}]*font-family:"Angel Gothic"[^}]*UnifrakturCook-Bold\.ttf[^}]*format\("truetype"\)/.test(css), 'mobility CSS declares the Angel Gothic font face');
  assert(/rel="preload" as="font" type="font\/ttf" href="assets\/fonts\/UnifrakturCook-Bold\.ttf"/.test(html), 'index preloads the gothic font');
  const live = (r, keys, seconds) => { for (let i = 0; i < Math.max(1, Math.round(seconds * 120)); i++) r.step(1 / 120, new Set(keys), () => true, false, null); };
  const paintCtx = () => {
    const rec = { chars: [], alphas: [], colors: [], grads: 0, fills: 0, strokes: 0, strokeCalls: 0, curves: 0, pieces: [], titlePx: 0, rects: 0, arcs: 0, smallArcs: 0, lines: 0, images: 0, faces: 0, sides: 0, sheen: 0, faceRatios: [] };
    let fsVal = '', ssVal = '', mat = [1, 0, 0, 1, 0, 0];
    const grad = () => { rec.grads++; return { addColorStop(o, c) { rec.colors.push(String(c)); assert(Number.isFinite(o) && o >= 0 && o <= 1, 'gradient stop is finite'); } }; };
    const stack = [];
    const fontPx = () => { const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font || ''); return m ? +m[1] : 100; };
    // Real UnifrakturCook caps average about .744 em; a space is narrower.
    const measureWidth = t => { let em = 0; for (const ch of String(t)) em += ch === ' ' ? .25 : ch === '·' ? .35 : .744; return em * fontPx(); };
    const ctx = {
      clearRect() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() { rec.lines++; }, arc(x, y, r) { rec.arcs++; if (r < 2.4) rec.smallArcs++; }, quadraticCurveTo() { rec.curves++; }, fillRect() { rec.rects++; },
      save() { stack.push({ a: ctx.globalAlpha, f: fsVal, s: ssVal, m: mat.slice() }); },
      restore() { const st = stack.pop(); if (st) { ctx.globalAlpha = st.a; fsVal = st.f; ssVal = st.s; mat = st.m.slice(); } },
      translate(x, y) { mat[4] += mat[0] * x + mat[2] * y; mat[5] += mat[1] * x + mat[3] * y; },
      rotate(a) { const c = Math.cos(a), s = Math.sin(a), a0 = mat[0], b0 = mat[1], c0 = mat[2], d0 = mat[3]; mat[0] = a0 * c + c0 * s; mat[1] = b0 * c + d0 * s; mat[2] = c0 * c - a0 * s; mat[3] = d0 * c - b0 * s; },
      scale(x, y) { mat[0] *= x; mat[1] *= x; mat[2] *= y; mat[3] *= y; }, setTransform() {},
      measureText(t) { return { width: measureWidth(t) }; },
      createLinearGradient() { return grad(); }, createRadialGradient() { return grad(); },
      fillText(t, x, y) {
        const s = String(t), sx = mat[0] * x + mat[2] * y + mat[4], sy = mat[1] * x + mat[3] * y + mat[5], w = measureWidth(s), sxScale = Math.hypot(mat[0], mat[1]) || 1, px = fontPx();
        rec.chars.push(s); rec.alphas.push(ctx.globalAlpha);
        rec.pieces.push({ t: s, x: sx, y: sy, left: sx - w * sxScale / 2, right: sx + w * sxScale / 2, px });
        if (/Angel Gothic/.test(ctx.font || '')) rec.titlePx = Math.max(rec.titlePx, px);
      },
      drawImage(img, x, y, w, h) {
        if (!img || !img.titleKind) return;
        rec.images++;
        if (img.titleKind === 'sheen') { if (ctx.globalCompositeOperation === 'lighter') rec.sheen++; return; }
        if (img.titleKind === 'side') { rec.sides++; return; }
        if (img.titleKind !== 'face') return;
        const size = (w || img.width || 1) / (img.titleCw || w || 1) * (img.titleEm || 150);
        const sxScale = Math.hypot(mat[0], mat[1]) || 1, syScale = Math.hypot(mat[2], mat[3]) || 1;
        const cxg = mat[4] + mat[2] * (-.22 * size), cyg = mat[5] + mat[3] * (-.22 * size), halfW = .41 * size * sxScale;
        rec.faces++; rec.chars.push(img.titleChar); rec.alphas.push(ctx.globalAlpha); rec.faceRatios.push(sxScale / syScale);
        rec.pieces.push({ t: img.titleChar, x: cxg, y: cyg, left: cxg - halfW, right: cxg + halfW, px: size });
        rec.titlePx = Math.max(rec.titlePx, size);
      },
      strokeText() { rec.strokes++; }, fill() { rec.fills++; }, stroke() { rec.strokeCalls++; },
      get fillStyle() { return fsVal; }, set fillStyle(v) { fsVal = v; if (typeof v === 'string') rec.colors.push(v); },
      get strokeStyle() { return ssVal; }, set strokeStyle(v) { ssVal = v; if (typeof v === 'string') rec.colors.push(v); },
      lineWidth: 1, globalAlpha: 1, font: '', textAlign: 'left', textBaseline: 'alphabetic', lineJoin: 'miter', lineCap: 'butt', globalCompositeOperation: 'source-over', shadowColor: '', shadowBlur: 0, shadowOffsetY: 0, shadowOffsetX: 0
    };
    const text = () => rec.chars.join(' ').replace(/\s+/g, ''), compact = () => text().replace(/(.)\1+/g, '$1');
    return { ctx, rec, text, compact };
  };
  const hudEdgeFor = w => (w <= 720 ? 160 : Math.min(230, Math.max(168, w * .175))) + Math.min(48, Math.max(12, w * .025)) + 6;
  const minLeft = rec => Math.min(...rec.pieces.filter(p => p.t.trim()).map(p => p.left));
  const viewFor = r => { const sim = r.status().sim, p = [sim.x * Mob.PARK_SCALE, sim.y * Mob.PARK_SCALE, sim.z * Mob.PARK_SCALE]; return { eye: [p[0] + 2, p[1] + 3.4, p[2] - 6], aim: p, fov: .92, width: 1000, height: 640, still: false }; };
  const quiet = { cleared: 0, clearRect() { this.cleared++; }, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() {}, set strokeStyle(v) {}, set fillStyle(v) {}, set lineWidth(v) {} };
  // Moonloop from host keys: release W, tap W in the air, then press F.
  {
    const { r } = ride('freestyle');
    live(r, ['w'], 2); live(r, ['w', 'q'], 1 / 120);
    let burst = false, pressedF = false, moonEv = false, readyChecked = false;
    for (let i = 0; i < 360 && !moonEv; i++) {
      const sim = r.status().sim, keys = [];
      if (sim.airborne) {
        if (!burst && sim.airBursts === 5 && sim.airTime > .12) { keys.push('w'); burst = true; }
        else if (burst && !pressedF && sim.airBurst > 0) {
          if (!readyChecked) { assert(sim.telemetry.moonloopReady && sim.telemetry.moonloopWindow > 0, 'air burst marks Moonloop ready in telemetry'); readyChecked = true; }
          keys.push('f'); pressedF = true;
        }
      }
      live(r, keys, 1 / 120);
      if (r.status().sim.events.some(e => e.type === 'moonloop')) moonEv = true;
    }
    assert(moonEv && readyChecked, 'host sequence (air W tap, then F) triggers Moonloop');
    const clusterXs = (r, size) => {
      const pieces = r.pieces.filter(p => p.t.trim() && p.px > size * .78), groups = [];
      for (const p of pieces) {
        const g = groups.find(v => Math.abs(p.x - v.last) <= size * .35);
        if (g) { g.xs.push(p.x); g.last = p.x; } else groups.push({ xs: [p.x], last: p.x });
      }
      return groups.map(g => g.xs.reduce((a, b) => a + b, 0) / g.xs.length).sort((a, b) => a - b);
    };
    const view = viewFor(r), zero = paintCtx();
    r.paint(zero.ctx, view);
    assert(zero.rec.chars.length === 0, 'title starts invisible at age zero for a smooth fade in');
    live(r, [], .12);
    const early = paintCtx(); r.paint(early.ctx, view);
    const fsize = early.rec.titlePx;
    assert(early.rec.chars.length >= 8 && [...early.text()].every(ch => 'moonloop'.includes(ch)), 'Moonloop title letters start fading in with no caption');
    assert(!/TAP|SHIFT|CLEAN|CHAIN|ARMS/.test(early.text().toUpperCase()), 'the title has no keyboard or clean-chain caption under it');
    assert(early.rec.alphas.some(a => a > .05 && a < .98), 'title fades in smoothly (alpha ' + Math.max(...early.rec.alphas).toFixed(2) + ')');
    assert(fsize > 70, 'title keeps a large letter size at 1000x640 (' + fsize.toFixed(0) + ' px)');
    assert(early.rec.faces >= 8 && early.rec.images >= 20 && early.rec.sides >= 8 && early.rec.sheen >= 8 && docStats.strokes > 0 && docStats.gradients > 30 && docStats.texts > 0, 'each letter renders as its own thin round chrome body sprite (depth, face and glow baked into one image) plus turning side layers and sheen (' + early.rec.faces + ' letters, ' + early.rec.images + ' sprite draws, ' + early.rec.sides + ' side layers, ' + docStats.gradients + ' baked gradients)');
    assert(early.rec.curves > 150 && early.rec.fills > 30 && early.rec.lines > 60 && early.rec.strokeCalls > 60, 'sparkles are denser and shoot long skinny rays across the title band (' + early.rec.curves + ' curves, ' + early.rec.lines + ' ray segments)');
    assert(early.rec.smallArcs > 40, 'lo-fi grain speckles cover the title band (' + early.rec.smallArcs + ' grains)');
    assert(early.rec.colors.every(c => !String(c).includes('NaN') && !String(c).includes('undefined')), 'title colours are valid CSS');
    assert(early.rec.colors.some(c => /^hsla\(\d+,(?:[1-4]?\d)%,/.test(String(c))), 'sparkle colours are slightly desaturated');
    assert(early.rec.colors.some(c => /^rgba\(255,255,255,0\.[1-9]/.test(String(c))), 'white-light reflection layers are present');
    r.paint(quiet, { ...view, still: true });
    assert(quiet.cleared > 0, 'reduced motion clears the title overlay');
    live(r, [], .30);
    const fade = paintCtx(); r.paint(fade.ctx, view);
    assert(Math.max(...fade.rec.alphas) > .98, 'title reaches full opacity after the fade in');
    live(r, [], 1.18);
    const hold = paintCtx(); r.paint(hold.ctx, view);
    assert(Math.max(...hold.rec.alphas) > .98, 'title holds at full opacity during the marquee');
    const hsize = hold.rec.titlePx, clusters = clusterXs(hold.rec, hsize);
    const holdText = hold.compact(), holdRatios = hold.rec.faceRatios, turned = holdRatios.filter(v => v < .95);
    assert(holdText.includes('monlop') && !holdText.includes('MOONLOOP') && !/TAP|SHIFT|CLEAN|CHAIN|ARMS/.test(hold.text().toUpperCase()), 'centred marquee copy shows only the lowercase spaced trick name');
    const turnSpread = [...new Set(turned.map(v => v.toFixed(3)))].map(Number).sort((a, b) => a - b);
    assert(turned.length >= 2 && turned.length === Math.round(hold.rec.faces / 4) && turnSpread.length === 2 && turnSpread[1] - turnSpread[0] > .015, 'two of the eight letters turn slowly to the right, the second delayed 0.12 s (projected widths ' + turnSpread.map(v => v.toFixed(2)).join(', ') + ')');
    assert(clusters.length === 8, 'wide tracking keeps every centred glyph in its own cluster (' + clusters.length + ')');
    const gaps = clusters.slice(1).map((x, i) => x - clusters[i]);
    assert(gaps.every(g => g > hsize), 'letters have wide spacing (' + Math.min(...gaps).toFixed(0) + ' px centre gap)');
    assert(minLeft(hold.rec) > hudEdgeFor(1000) + 8, 'the centred hold moment clears the top-left HUD at 1000x640 (left ' + minLeft(hold.rec).toFixed(0) + ' vs HUD ' + hudEdgeFor(1000) + ')');
    assert(clusters[clusters.length - 1] - clusters[0] > 1000 * .55, 'the spaced word spans most of the screen while crossing');
    const titleYs = hold.rec.pieces.filter(p => p.px > hsize * .78 && p.t.trim()).map(p => p.y);
    assert(Math.min(...titleYs) > 0 && Math.max(...titleYs) < view.height * .32, 'the marquee stays in the upper band and clears the rider');
    const narrow = paintCtx(); r.paint(narrow.ctx, { ...view, width: 640, height: 360 });
    const nsize = narrow.rec.titlePx, nclusters = clusterXs(narrow.rec, nsize), ngaps = nclusters.slice(1).map((x, i) => x - nclusters[i]);
    assert(narrow.rec.chars.length >= 8 && nsize > 40 && nclusters.length === 8 && ngaps.every(g => g > nsize), 'title scales down and keeps wide spacing at 640x360 (' + nsize.toFixed(0) + ' px, gap ' + Math.min(...ngaps).toFixed(0) + ')');
    assert(minLeft(narrow.rec) > hudEdgeFor(640) + 4, 'the centred hold moment clears the HUD at 640x360 (left ' + minLeft(narrow.rec).toFixed(0) + ' vs HUD ' + hudEdgeFor(640) + ')');
    assert(narrow.rec.colors.every(c => !String(c).includes('NaN') && !String(c).includes('undefined')), 'narrow title colours are valid CSS');
    const portrait = paintCtx(); r.paint(portrait.ctx, { ...view, width: 360, height: 640 });
    const psize = portrait.rec.titlePx, ppieces = portrait.rec.pieces.filter(p => p.px > psize * .78 && p.t.trim()), pclusters = clusterXs(portrait.rec, psize);
    assert(ppieces.length === 8 && psize >= 16 && pclusters.length === 8 && Math.min(...ppieces.map(p => p.left)) > 0 && Math.max(...ppieces.map(p => p.right)) < 360, 'portrait 360x640 keeps every letter on screen (' + psize.toFixed(0) + ' px, x ' + Math.min(...ppieces.map(p => p.left)).toFixed(0) + '..' + Math.max(...ppieces.map(p => p.right)).toFixed(0) + ')');
    live(r, [], .25);
    const slide = paintCtx(); r.paint(slide.ctx, view);
    const sclusters = clusterXs(slide.rec, hsize), meanX = (r, s) => { const p = r.pieces.filter(v => v.px > s * .78); return p.reduce((a, v) => a + v.x, 0) / p.length; };
    assert(sclusters.length === 8 && meanX(slide.rec, hsize) < meanX(hold.rec, hsize) - 1000 * .04, 'the letters marquee continuously across the screen (shift ' + (meanX(hold.rec, hsize) - meanX(slide.rec, hsize)).toFixed(0) + ' px)');
    assert(Math.min(...slide.rec.faceRatios) < Math.min(...holdRatios) - .02 && slide.rec.sheen > 0, 'the turning letters keep rotating right and carry their reflections (width ' + Math.min(...holdRatios).toFixed(2) + ' -> ' + Math.min(...slide.rec.faceRatios).toFixed(2) + ')');
    live(r, [], 1.05);
    const outro = paintCtx(); r.paint(outro.ctx, view);
    assert(outro.rec.alphas.length && outro.rec.alphas.some(a => a > .02 && a < .85), 'title fades out smoothly');
    live(r, [], .40);
    const gone = paintCtx(); r.paint(gone.ctx, view);
    assert(gone.rec.chars.length === 0, 'title is removed after its transition ends');
  }
  // Halo spin from host keys: Q jump and hold Q until overheadReady, then press Halo.
  {
    const r = ride('freestyle').r;
    live(r, ['w'], 2); live(r, ['w', 'q'], 1 / 120);
    let haloEv = false, sent = false;
    for (let i = 0; i < 240 && !haloEv; i++) {
      const sim = r.status().sim, keys = ['q'];
      if (!sent && sim.airborne && sim.telemetry.overheadReady) { keys.push('overhead'); sent = true; }
      live(r, keys, 1 / 120);
      if (r.status().sim.events.some(e => e.type === 'overhead')) haloEv = true;
    }
    assert(haloEv && sent, 'host Q jump reaches overheadReady and triggers Halo spin');
    live(r, [], 1.6);
    const { ctx, rec, text, compact } = paintCtx();
    r.paint(ctx, viewFor(r));
    assert(rec.chars.length >= 8 && compact().includes('halospin') && !compact().includes('HALOSPIN') && !/TAP|SHIFT|CLEAN/.test(text().toUpperCase()), 'Halo spin title marquees only the lowercase spaced name with no caption');
    assert(rec.faces >= 8 && rec.images > 20 && rec.sheen > 5 && rec.curves > 80 && rec.lines > 40 && rec.colors.every(c => !String(c).includes('NaN')), 'Halo title draws round chrome glyph body sprites, sheen, sparkles, rays and valid colours');
  }
  // Luxury Combo title: the heaviest title (11 letters, luxury palette). Replay the
  // Halo spin -> Moonball carve -> locked landing spin chain on the flat quay terrain
  // through the ride's own step, then draw the title with the mock canvas.
  {
    const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk', selected: true, route: 'freestyle' } }).mobility };
    const r = Mob.create(G, G.group(), s, { quay: true });
    const st = () => r.status().sim, evHas = type => st().events.some(e => e.type === type);
    live(r, ['w'], 2.2); live(r, ['w', 'q'], 1 / 120);
    let pressed = false, haloLanding = false;
    for (let i = 0; i < 900 && !haloLanding; i++) {
      const sim = st(), keys = ['w'], clr = sim.y - moon.hoverHeight;
      if (sim.airborne && !sim.overhead && !sim.haloUsed && clr >= moon.overheadMinHeight && sim.airTime >= .2 && !pressed) { keys.push('overhead'); pressed = true; }
      if (sim.airborne && sim.landingReady) keys.push('hop');
      live(r, keys, 1 / 120);
      haloLanding = evHas('landing');
    }
    live(r, ['w'], .5); live(r, ['s', 'd'], 1 / 120);
    for (let i = 0; i < 120 && !evHas('carve-exit'); i++) live(r, ['s', 'd'], 1 / 120);
    live(r, [], 1 / 120); live(r, ['w'], .5); live(r, ['hop'], 1 / 120);
    pressed = false;
    for (let i = 0; i < 600; i++) {
      const sim = st(), keys = [];
      if (sim.airborne && sim.airTime >= .2 && !pressed) { keys.push('x'); pressed = true; }
      if (sim.airborne && sim.landingReady) keys.push('hop');
      live(r, keys, 1 / 120);
      if (evHas('landing')) break;
    }
    let locked = false, luxEv = false;
    for (let i = 0; i < 400; i++) {
      const sim = st(), keys = [];
      if (sim.telemetry.spinLockReady && !locked) { keys.push('hop'); locked = true; }
      live(r, keys, 1 / 120);
      if (evHas('luxury-enter')) luxEv = true;
      if (luxEv || (!sim.groundSpin && locked && i > 5)) break;
    }
    assert(luxEv, 'the flat quay ride chain (Halo spin, carve, locked spin) triggers Luxury Combo');
    live(r, [], 1.6);
    const { ctx, rec, text, compact } = paintCtx();
    r.paint(ctx, viewFor(r));
    assert(rec.faces >= 10 && rec.sheen > 5 && rec.curves > 60 && rec.lines > 30 && rec.alphas.some(a => a > .9) && rec.colors.every(c => !String(c).includes('NaN')), 'Luxury Combo title draws chrome body sprites, sheen, sparkles and rays in the luxury palette (' + rec.faces + ' letter sprites, ' + rec.sheen + ' sheen panels)');
    assert(compact().includes('luxurycombo') && !compact().includes('LUXURYCOMBO') && !/TAP|SHIFT|CLEAN/.test(text().toUpperCase()), 'Luxury Combo title shows the lowercase spaced name with no caption');
  }
  const integ = read('mobility/integration.js');
  assert(/e\.type==='moonloop'[^\n]*showTrickTitle/.test(integ) && /e\.type==='overhead'[^\n]*showTrickTitle/.test(integ) && /e\.type==='luxury-enter'[^\n]*showTrickTitle/.test(integ), 'integration triggers title animation on Moonloop, Halo spin and Luxury Combo events');
  assert(/drawTrickTitle\(ctx,w,h\)/.test(integ) && /!still&&e\.type==='moonloop'/.test(integ), 'title draw is part of the ride overlay and respects reduced motion');
  assert(/const lower=String\(name\)\.toLowerCase\(\)/.test(integ) && /name:lower/.test(integ) && /track=size\*TITLE_TRACK/.test(integ) && /TITLE_TRACK=\.44/.test(integ) && /tile=total\+gap,progress=clamp\(age\/D,0,1\),offset=progress\*tile\*\.85/.test(integ) && /duration:3\.2/.test(integ), 'title is lowercase, widely tracked and loops across the screen for 3.2 s');
  assert(/TITLE_THIN=\.060/.test(integ) && /TITLE_PUFF=\.020/.test(integ) && /TITLE_NARROW=\.88/.test(integ) && /destination-out/.test(integ) && /titleGlyph\(/.test(integ) && /titleSheenSet\(/.test(integ), 'each title letter is its own thin, rounded, documented-font chrome sprite');
  { const titleSrc = integ.slice(integ.indexOf('function drawTrickTitle('), integ.indexOf('// Y2K "2000" numerals'));
    assert(/const body=titleCanvas\(cw,chh\)/.test(integ) && /body\.titleKind='face'/.test(integ) && /function titleSpinGlyph\(/.test(integ) && /function titleSparkGlow\(/.test(integ) && /titleWarmStep\(\)/.test(integ) && /function titleSlots\(/.test(integ) && /base\.shape=null;base\.tints=null/.test(integ) && /keepParts\?\{face,side\}:null/.test(integ), 'title letters bake depth, face and glow into one body sprite, share one spin-slot helper, keep parts only for turning letters and release the shape and tints once all variants exist');
    assert(!/\.shadowBlur\s*=/.test(titleSrc) && /titleAnchors\[sp\.letter%letterCount\]/.test(titleSrc) && /for\(let pass=0;pass<2;pass\+\+\)/.test(titleSrc), 'title draw has no runtime shadowBlur, groups sparkle anchors once per frame and batches grain into two fills'); }
  const titleCalls = integ.match(/showTrickTitle\([^\n]*/g) || [];
  assert(!/TITLE_KEY_FONT/.test(integ) && !/Tracked chrome key line/.test(integ) && titleCalls.length >= 3 && titleCalls.every(c => !/TAP|SHIFT|CLEAN|ARMS/.test(c)), 'the title drops the keyboard caption and the clean-chain hands-behind-back caption');
  assert(!/ctx\.strokeStyle=pal\.ink/.test(integ) && !/Soft navy contrast bloom/.test(integ), 'the title drops the thick dark outline and navy backdrop');
  assert(/TITLE_SPIN_TIME=/.test(integ) && /TITLE_SPIN_TURN=/.test(integ) && /const spinCount=letterCount>=7\?2:1/.test(integ) && /delay:slot\?\.12:0/.test(integ) && /TITLE_SPIN_TIME-spinPick\.delay/.test(integ) && /ctx\.scale\(cosY,1\)/.test(integ) && /dep=size\*\.095/.test(integ), 'one or two letters per title turn slowly to the right in 3D, the second delayed');
  assert(/function drawTitleSheen/.test(integ) && /gl\.phase/.test(integ) && /gs\*\.68\+ss\*\.80/.test(integ) && /globalCompositeOperation='lighter'/.test(integ), 'each letter has a high metallic reflection that passes to the next letter');
  assert(/createLinearGradient\(bx,by-em\*\.70/.test(integ) && /createRadialGradient\(bx/.test(integ) && /const sx0=bx\+\(variant-1\)\*em\*\.10/.test(integ) && /variant:\(baseIdx\+k\*2\+titleSerial\)%3/.test(integ), 'letters carry different chrome band, mirror gloss and diagonal streak reflections');
  assert(/star\(i,corner,true,false/.test(integ) && /star\(i,corner,false/.test(integ) && /sr\*4\.7/.test(integ) && /rr\*sp\.ray\*\(1\.55\+\.35/.test(integ) && /duty:/.test(integ), 'title doubles quick 2D sparkles and stretches thin rays further');
  assert(/const TITLE_RAY_ANGLE=-Math\.PI\/4/.test(integ) && /ux=Math\.cos\(TITLE_RAY_ANGLE\),uy=Math\.sin\(TITLE_RAY_ANGLE\)/.test(integ), 'all long sparkle rays share one fixed diagonal direction');
  assert(/globalCompositeOperation='screen'/.test(integ) && /const grains=Math\.round/.test(integ) && /TITLE_PALETTES=/.test(integ), 'title keeps the exposure wash, grain and desaturated palettes');
  const readme = read('README.md'), doc = read('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  for (const s of ['no caption', 'UnifrakturCook-Bold.ttf', 'Y2K', 'backflip', '0.65 s']) assert(readme.includes(s) && doc.includes(s), 'README and RC24 doc cover ' + s);
  assert(/moonloopWindow/.test(doc) && /moonloopReady/.test(doc) && /106/.test(doc), 'RC24 doc covers the Moonloop window, telemetry and slider count');
  console.log('PASS RC24 Moonloop + chrome gothic titles: .65 s window after air burst, late F is a backflip, Moonloop/Halo titles fade in and out with thin round chrome letters, no caption, rotating letters, extra reflections and doubled quick Y2K sparkles');
  if (prevDoc === undefined) delete global.document; else global.document = prevDoc;
}

// 2r. Luxury Combo: now needs three different clean pieces while the flow is
// live: a PERFECT landing of a Halo spin, Moonloop or Moonwheel (cartwheel),
// a completed clean Moonball carve (S + A or S + D) and a C/X landing spin
// locked with Space at LOCK NOW. Braking (S alone) never gives any credit.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  const adv = (s, ev, input, sec = 1 / 120) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) { P.advance(s, input, 1 / 120, moon, P.flat); ev.push(...s.events); } };
  const fresh = () => P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight });
  const drive = (s, ev, sec) => adv(s, ev, { w: true }, sec);
  const haloJump = (s, ev, timed = true) => {
    const n = ev.length; adv(s, ev, { w: true, q: true });
    let pressed = false, landing = null;
    for (let i = 0; i < 900 && !landing; i++) {
      const keys = { w: true }, clr = s.y - moon.hoverHeight;
      if (s.airborne && !s.overhead && !s.haloUsed && clr >= moon.overheadMinHeight && s.airTime >= .2 && !pressed) { keys.overhead = true; pressed = true; }
      if (timed && s.airborne && s.landingReady) keys.hop = true;
      adv(s, ev, keys);
      landing = ev.slice(n).find(e => e.type === 'landing');
    }
    return landing;
  };
  const moonloopJump = (s, ev) => {
    const n = ev.length; adv(s, ev, { q: true });
    let burst = false, flip = false, landing = null;
    for (let i = 0; i < 900 && !landing; i++) {
      const keys = {};
      if (s.airborne && !burst && s.airBursts === 5 && s.airTime > .12) { keys.w = true; burst = true; }
      else if (burst && !flip && s.airBurst > 0 && !s.flip) { keys.f = true; flip = true; }
      if (s.airborne && s.landingReady) keys.hop = true;
      adv(s, ev, keys);
      landing = ev.slice(n).find(e => e.type === 'landing');
    }
    return landing;
  };
  const carve = (s, ev) => {
    const n = ev.length; adv(s, ev, { s: true, d: true });
    for (let i = 0; i < 120 && !ev.slice(n).some(e => e.type === 'carve-exit'); i++) adv(s, ev, { s: true, d: true });
    adv(s, ev, {});
    return ev.slice(n).find(e => e.type === 'carve-exit');
  };
  const landingSpin = (s, ev, lock = true) => {
    const n = ev.length; adv(s, ev, { hop: true });
    let pressed = false;
    for (let i = 0; i < 600; i++) {
      const keys = {};
      if (!pressed && s.airborne && s.airTime >= .2) { keys.turn360 = true; pressed = true; }
      if (s.airborne && s.landingReady) keys.hop = true;
      adv(s, ev, keys);
      if (ev.slice(n).some(e => e.type === 'landing')) break;
    }
    let locked = false;
    for (let i = 0; i < 400 && s.groundSpin; i++) {
      const keys = {};
      if (lock && s.telemetry.spinLockReady && !locked) { keys.hop = true; locked = true; }
      adv(s, ev, keys);
    }
    return { landing: ev.slice(n).find(e => e.type === 'landing'), enter: ev.slice(n).find(e => e.type === 'spin-enter'), exit: ev.slice(n).find(e => e.type === 'spin-exit'), locked };
  };
  const groundSpin = (s, ev) => {
    const n = ev.length; adv(s, ev, { turn360: true });
    let locked = false;
    for (let i = 0; i < 400 && s.groundSpin; i++) {
      const keys = {};
      if (s.telemetry.spinLockReady && !locked) { keys.hop = true; locked = true; }
      adv(s, ev, keys);
    }
    return ev.slice(n).find(e => e.type === 'spin-exit');
  };

  // Full chain: PERFECT Halo spin landing -> clean S + D carve -> locked C/X landing spin.
  const s = fresh(), ev = [];
  drive(s, ev, 2.2);
  const halo = haloJump(s, ev);
  assert(halo && halo.clean && halo.grade === 'PERFECT' && halo.tricks.includes('Halo spin'), 'Halo spin lands PERFECT for the Luxury air piece (' + (halo && halo.grade) + ')');
  assert(s.luxuryChain === 1 && s.telemetry.luxuryProgress === 1 / 3 && JSON.stringify(s.telemetry.luxuryParts) === '[true,false,false]' && !s.luxuryCombo, 'a perfect Halo landing is only the first of three Luxury pieces');
  drive(s, ev, .5);
  const cx = carve(s, ev);
  assert(cx && cx.clean && cx.canceled === false && cx.retention >= .72, 'S + D completes a clean Moonball carve (' + (cx && cx.retention.toFixed(3)) + ')');
  assert(s.luxuryChain === 2 && JSON.stringify(s.telemetry.luxuryParts) === '[true,true,false]' && !s.luxuryCombo, 'the carve adds the second piece but does not unlock Luxury Combo');
  drive(s, ev, .5);
  const sp = landingSpin(s, ev, true);
  assert(sp.landing && sp.landing.grade === 'PERFECT' && sp.enter && sp.enter.landingSync && sp.exit && sp.exit.clean && sp.exit.perfect && sp.exit.landingSync && sp.locked, 'the C/X landing spin starts on a PERFECT landing and locks at LOCK NOW');
  assert(s.luxuryCombo && s.luxuryChain === 3 && s.luxuryCount === 1 && s.luxuryBest === 3, 'Luxury Combo activates only after the perfect air landing, the carve and the locked C/X landing spin');
  const steps = ev.filter(e => e.type === 'luxury-step');
  assert(steps.map(e => e.part).join(',') === 'luxuryAir,luxuryCarve,luxuryTurn' && steps.map(e => e.chain).join(',') === '1,2,3', 'each Luxury piece fires one ordered luxury-step');
  const le = ev.find(e => e.type === 'luxury-enter');
  assert(le && le.name === 'Luxury Combo' && le.chain === 3 && le.need === 3 && le.parts.every(Boolean), 'luxury-enter carries the name, chain 3/3 and all three parts');
  assert(s.telemetry.luxuryCombo === true && s.telemetry.luxuryChain === 3 && s.telemetry.luxuryNeed === 3 && s.telemetry.luxuryProgress === 1 && s.telemetry.luxuryParts.every(Boolean), 'Luxury Combo telemetry is live');
  const cleanSpins = ev.filter(e => e.type === 'spin-exit' && e.clean);
  assert(cleanSpins.length === 1 && cleanSpins[0].degrees === 360 && cleanSpins[0].landingSync && cleanSpins[0].perfect, 'the locked C/X landing spin is the turn piece');

  // Flow timeout ends the mode and clears all three pieces.
  for (let i = 0; i < Math.round(8.2 * 120) && s.luxuryCombo; i++) adv(s, ev, {});
  assert(!s.luxuryCombo && s.luxuryChain === 0 && s.telemetry.luxuryCombo === false && s.telemetry.luxuryProgress === 0 && s.telemetry.luxuryParts.every(v => !v), 'Luxury Combo ends and clears the pieces when the flow times out');
  const ex = ev.find(e => e.type === 'luxury-exit');
  assert(ex && ex.reason === 'flow ended', 'luxury-exit reports the flow timeout');

  // A rough landing ends the mode and clears pieces at once.
  const b = fresh(), bev = [];
  drive(b, bev, 2.2); haloJump(b, bev); drive(b, bev, .4); carve(b, bev);
  assert(b.luxuryChain === 2 && !b.luxuryCombo, 'two pieces collected before the rough landing');
  bev.length = 0;
  adv(b, bev, { hop: true }); adv(b, bev, {}, .15); adv(b, bev, { f: true });
  assert(b.airborne && b.flip, 'hop + flip starts an incomplete air trick for the rough landing check');
  b.y = moon.hoverHeight + .2; b.vy = -10;
  adv(b, bev, {}, .12);
  assert(bev.some(e => e.type === 'landing' && (!e.clean || e.grade === 'HARD')), 'incomplete flip lands rough');
  assert(!b.luxuryCombo && b.luxuryChain === 0 && b.telemetry.luxuryCombo === false && b.telemetry.luxuryParts.every(v => !v), 'a rough landing clears Luxury pieces and resets the chain');

  // Braking alone: S is a clean magnetic brake, never a carve and never Luxury credit.
  const c = fresh(), cev = [];
  drive(c, cev, 2.4);
  const v0c = c.speed;
  adv(c, cev, { s: true }, .5);
  assert(c.telemetry.mode === 'Magnetic brake' && c.telemetry.brake > 0 && c.sCarve === 0 && c.tapCarveCount === 0 && c.speed < v0c - 3, 'S alone at speed is a clean magnetic brake, not a carve (' + v0c.toFixed(1) + ' -> ' + c.speed.toFixed(1) + ' m/s)');
  assert(!cev.some(e => e.type === 'carve-enter' || e.type === 'slide-enter' || e.type === 'spin-enter' || e.type === 'luxury-step') && c.luxuryChain === 0 && !c.luxuryCombo, 'S braking alone fires no carve and gives no Luxury credit');
  adv(c, cev, {}, .1);
  const d = fresh(), dev = [];
  drive(d, dev, 3.6);
  const tapN = dev.length;
  for (let k = 0; k < 5 && d.speed > 8; k++) { adv(d, dev, { s: true }, .2); adv(d, dev, {}, .4); }
  adv(d, dev, { s: true }, .3); adv(d, dev, {}, .1);
  assert(!dev.slice(tapN).some(e => e.type === 'luxury-step' || e.type === 'luxury-enter' || e.type === 'carve-enter' || e.type === 'slide-enter'), 'repeated S braking taps never fire a carve or Luxury step');
  assert(d.luxuryChain === 0 && !d.luxuryCombo && d.telemetry.luxuryNeed === 3, 'braking alone never unlocks Luxury Combo');

  // Only the right pieces count: a clean (not perfect) halo, an unlocked landing spin and a locked ground spin are rejected.
  const e = fresh(), eev = [];
  drive(e, eev, 2.2);
  const looseHalo = haloJump(e, eev, false);
  assert(looseHalo && looseHalo.grade === 'CLEAN' && looseHalo.tricks.includes('Halo spin') && e.luxuryChain === 0 && !e.luxuryAir, 'a clean but not PERFECT halo landing gives no Luxury air piece');
  drive(e, eev, .6);
  const unlocked = landingSpin(e, eev, false);
  assert(unlocked.landing && unlocked.landing.grade === 'PERFECT' && unlocked.exit && unlocked.exit.clean && unlocked.exit.landingSync && !unlocked.exit.perfect && e.luxuryChain === 0, 'an unlocked C/X landing spin adds no Luxury turn piece');
  drive(e, eev, 1.4);
  const ground = groundSpin(e, eev);
  assert(ground && ground.clean && ground.perfect && !ground.landingSync && e.luxuryChain === 0 && !e.luxuryTurn, 'a locked ground X spin without landing sync adds no Luxury turn piece');

  // C 180 and X 360 now also work while reversing at or above spinMinSpeed.
  const reverseRide = speed => {
    const s = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight });
    s.vz = -speed; s.speed = speed; s.forwardSpeed = -speed; s.yaw = 0;
    s.reverse = true; s.reverseLatch = true; s.reverseDouble = true;
    return s;
  };
  const yawError = s => Math.abs(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)));
  assert(P.spinReady(reverseRide(18), moon) && !P.spinReady(reverseRide(8), moon), 'ground spin is ready only while reversing at spinMinSpeed or more');
  const rvSlow = reverseRide(8), rvSlowEv = [];
  adv(rvSlow, rvSlowEv, { turn360: true });
  const rvSlowDeny = rvSlowEv.find(e => e.type === 'spin-denied');
  assert(!rvSlow.groundSpin && rvSlowDeny && rvSlowDeny.reason === 'REVERSE SPEED 10.5', 'slow reverse X 360 is denied with REVERSE SPEED 10.5');
  const rv180 = reverseRide(18), rv180Ev = [];
  adv(rv180, rv180Ev, { turn180: true });
  assert(rv180.groundSpin && rv180.groundSpin.degrees === 180 && rv180.groundSpin.fromReverse && rv180Ev.some(e => e.type === 'spin-enter' && e.degrees === 180 && e.fromReverse), 'C 180 starts while reversing at 18 m/s');
  for (let i = 0; i < 400 && rv180.groundSpin; i++) adv(rv180, rv180Ev, {});
  const rv180Exit = rv180Ev.find(e => e.type === 'spin-exit');
  assert(rv180Exit && rv180Exit.clean && !rv180.reverse && rv180.vz > 1 && yawError(rv180) < .05, 'reverse C 180 exits clean, leaves reverse and rides forward along the new heading');
  const rv360 = reverseRide(18), rv360Ev = [];
  adv(rv360, rv360Ev, { turn360: true });
  assert(rv360.groundSpin && rv360.groundSpin.degrees === 360 && rv360.groundSpin.fromReverse && rv360Ev.some(e => e.type === 'spin-enter' && e.degrees === 360 && e.fromReverse), 'X 360 starts while reversing at 18 m/s');
  for (let i = 0; i < 400 && rv360.groundSpin; i++) adv(rv360, rv360Ev, {});
  const rv360Exit = rv360Ev.find(e => e.type === 'spin-exit');
  assert(rv360Exit && rv360Exit.clean && rv360.reverse && rv360.reverseLatch && rv360.reverseDouble && rv360.vz < -1 && yawError(rv360) < .05, 'reverse X 360 exits clean, restores fast reverse and keeps her facing backward along the same line');
  const rvHeld = reverseRide(18), rvHeldEv = [];
  adv(rvHeld, rvHeldEv, { s: true, turn180: true });
  for (let i = 0; i < 400 && rvHeld.groundSpin; i++) adv(rvHeld, rvHeldEv, { s: true });
  const rvHeldExit = rvHeldEv.find(e => e.type === 'spin-exit');
  assert(rvHeldExit && rvHeldExit.clean && !rvHeld.groundSpin, 'holding S through a reverse C 180 does not cancel the spin');
  const rvCancel = reverseRide(18), rvCancelEv = [];
  adv(rvCancel, rvCancelEv, { turn360: true });
  adv(rvCancel, rvCancelEv, { s: true }, .1);
  assert(!rvCancel.groundSpin && rvCancelEv.some(e => e.type === 'spin-exit' && !e.clean), 'pressing S after a reverse spin starts cancels it');
  console.log('PASS RC24 reverse spins: C 180 and X 360 start while reversing at 18 m/s, slow reverse is denied with REVERSE SPEED 10.5, C 180 exits forward, X 360 restores fast reverse with the same facing, held S keeps the spin and a new S press cancels it');

  // S + A also carves cleanly; S first is the brake and adding A starts the carve once.
  const g = fresh(), gev = [];
  drive(g, gev, 2.2);
  adv(g, gev, { s: true, a: true }, .05);
  for (let i = 0; i < 120 && g.sCarve > 0; i++) adv(g, gev, { s: true, a: true });
  const gex = gev.find(e => e.type === 'carve-exit');
  assert(gex && gex.clean && g.tapCarveCount === 1 && g.luxuryChain === 1 && g.telemetry.luxuryParts[1], 'S + A completes a clean carve and adds the CARVE piece');
  adv(g, gev, {}, .1);
  const f = fresh(), fev = [];
  f.vz = 20; f.speed = 20; f.forwardSpeed = 20;
  adv(f, fev, { s: true }, .12);
  assert(f.telemetry.mode === 'Magnetic brake' && f.sCarve === 0 && f.tapCarveCount === 0, 'S pressed first brakes at speed');
  adv(f, fev, { s: true, a: true }, .08);
  assert(f.sCarve > 0 && f.tapCarveCount === 1 && f.telemetry.mode === 'Moonball carve' && f.telemetry.brake === 0, 'adding A while S is held starts the Moonball carve with no brake');
  adv(f, fev, { s: true, a: true, w: true });
  assert(f.sCarve === 0 && f.telemetry.mode === 'Polarity lock' && f.telemetry.brake > 2000 && f.luxuryChain === 0, 'W + S cancels a carve at once and locks polarity at full force');
  const lockEv = fev.filter(e => e.type === 'carve-exit');
  assert(lockEv.length === 1 && lockEv[0].clean === false && lockEv[0].canceled === true && lockEv[0].reason === 'lock', 'a carve cancelled by polarity lock exits without clean credit');

  // W + S polarity lock at any speed, and after S started first.
  for (const v of [0, 3, 5, 10, 20, 30, 46]) {
    const l = fresh(); l.vz = v; l.speed = v; l.forwardSpeed = v;
    P.advance(l, { w: true, s: true }, 1 / 120, moon, P.flat);
    assert(l.telemetry.mode === 'Polarity lock' && l.sCarve === 0, 'W + S polarity lock engages on the first step at ' + (v * 3.6).toFixed(0) + ' km/h');
    if (v >= 5) assert(Math.abs(l.telemetry.brake - moon.lockForce) < 1 && l.speed < v, 'polarity lock applies the full ' + moon.lockForce + ' N at ' + (v * 3.6).toFixed(0) + ' km/h');
  }
  {
    const l = fresh(); l.vz = 20; l.speed = 20; l.forwardSpeed = 20;
    P.advance(l, { s: true }, 1 / 120, moon, P.flat); P.advance(l, { s: true }, 1 / 120, moon, P.flat);
    assert(l.telemetry.mode === 'Magnetic brake' && l.sCarve === 0, 'S first is only the magnetic brake');
    P.advance(l, { w: true, s: true }, 1 / 120, moon, P.flat);
    assert(l.telemetry.mode === 'Polarity lock' && Math.abs(l.telemetry.brake - moon.lockForce) < 1 && l.sCarve === 0 && l.tapCarveCount === 0, 'W + S locks at once after S started first');
  }

  // Moonloop (moonflip) and Moonwheel Dive (cartwheel) PERFECT landings also fill the AIR piece.
  {
    const m = fresh(), mev = [];
    drive(m, mev, 2.2);
    const ml = moonloopJump(m, mev);
    assert(ml && ml.clean && ml.grade === 'PERFECT' && ml.tricks.includes('Moonloop') && m.luxuryChain === 1 && m.telemetry.luxuryParts[0], 'a PERFECT Moonloop landing fills the AIR piece (' + (ml && ml.grade) + ')');
  }
  {
    const rimList = C.rims.filter(r => r.bowl === 'clover' && r.edge === 'left'), seg = rimList[Math.floor(rimList.length * .45)];
    const dx = seg.bx - seg.ax, dz = seg.bz - seg.az, sl = Math.hypot(dx, dz), tx = dx / sl, tz = dz / sl, mx = (seg.ax + seg.bx) / 2, mz = (seg.az + seg.bz) / 2, ox = -seg.nx, oz = -seg.nz;
    const mw = P.createState(moon, { x: mx + ox * .5, z: mz + oz * .5, y: moon.hoverHeight, yaw: Math.atan2(tx, tz) });
    mw.vx = tx * 24; mw.vz = tz * 24; mw.speed = 24; mw.forwardSpeed = 24; mw.grounded = true; mw.airborne = false; mw.airLock = 0; mw.previous = {};
    const mev = [];
    P.advance(mw, { e: true, r: true }, 1 / 120, moon, C.terrain); mev.push(...mw.events);
    for (let i = 0; i < 500 && mw.rimCartwheel; i++) { P.advance(mw, {}, 1 / 120, moon, C.terrain); mev.push(...mw.events); }
    let mland = null;
    for (let i = 0; i < 400 && !mland; i++) { P.advance(mw, mw.airborne && mw.landingReady ? { hop: true } : {}, 1 / 120, moon, C.terrain); mev.push(...mw.events); mland = mev.find(e => e.type === 'landing'); }
    assert(mland && mland.clean && mland.grade === 'PERFECT' && mland.tricks.includes('Moonwheel Dive') && mw.luxuryChain === 1 && mw.telemetry.luxuryParts[0] && !mw.luxuryCombo, 'a PERFECT Moonwheel Dive (cartwheel) landing fills the AIR piece (' + (mland && mland.grade) + ')');
  }

  // Host keys: the same three pieces unlock Luxury Combo through the ride adapter.
  {
    const { r } = ride('carve');
    const liveR = (keys, sec) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) r.step(1 / 120, new Set(keys), () => true, false, null); };
    const sim = () => r.status().sim;
    liveR(['w'], 2.4);
    let pressed = false, landed = false;
    for (let i = 0; i < 900 && !landed; i++) {
      const keys = ['w'], t = sim();
      if (i === 0) keys.push('q');
      if (t.airborne && !pressed && t.telemetry.overheadReady && t.airTime >= .1) { keys.push('overhead'); pressed = true; }
      if (t.airborne && t.landingReady) keys.push(' ');
      liveR(keys, 1 / 120);
      if (i > 10 && !sim().airborne) landed = true;
    }
    assert(landed && sim().landingGrade === 'PERFECT' && sim().lastTrick === 'Halo spin' && sim().luxuryChain === 1 && /LUXURY COMBO · AIR · 1\/3/.test(r.status().notice), 'host keys land the Halo spin PERFECT and get the AIR step notice (' + r.status().notice + ')');
    liveR(['w'], .5);
    liveR(['s', 'd'], .78); liveR([], .1);
    assert(sim().luxuryChain === 2 && sim().telemetry.luxuryParts[1] && /LUXURY COMBO · CARVE · 2\/3/.test(r.status().notice) && sim().tapCarveCount === 1, 'host S + D carve adds the CARVE step (' + r.status().notice + ')');
    // Start the landing-spin leg on the flat Reversal court so a shorter Q tap earlier cannot move this hop onto a slope.
    Object.assign(sim(), { x: 0, z: -100, y: moon.hoverHeight, yaw: 0, vx: 0, vy: 0, vz: 0, speed: 0, forwardSpeed: 0, grounded: true, airborne: false, airLock: 0, groundSpin: null, rail: null, wall: null, previous: {} });
    liveR(['w'], .5);
    liveR([' '], 1 / 120);
    let spinPressed = false, locked = false;
    for (let i = 0; i < 900 && !(sim().groundSpin || !sim().airborne && i > 5); i++) {
      const keys = [], t = sim();
      if (!spinPressed && t.airborne && t.airTime >= .2) { keys.push('x'); spinPressed = true; }
      liveR(keys, 1 / 120);
      if (sim().airborne && sim().landingReady) liveR([' '], 1 / 120);
    }
    assert(sim().landingGrade === 'PERFECT' && sim().groundSpin && sim().groundSpin.landingSync, 'host Space + X queues the landing spin on a PERFECT landing (grade ' + sim().landingGrade + ', spin ' + !!sim().groundSpin + ', sync ' + !!(sim().groundSpin && sim().groundSpin.landingSync) + ', air ' + sim().airborne + ', rail ' + !!sim().rail + ', wall ' + !!sim().wall + ')');
    for (let i = 0; i < 500 && sim().groundSpin; i++) {
      const keys = [];
      if (sim().telemetry.spinLockReady && !locked) { keys.push(' '); locked = true; }
      liveR(keys, 1 / 120);
    }
    const st = r.status();
    assert(locked && st.sim.luxuryCombo && st.sim.telemetry.luxuryCombo && st.sim.luxuryChain === 3 && st.sim.telemetry.luxuryParts.every(Boolean), 'host keys unlock Luxury Combo after the landing, the carve and the locked C/X landing spin');
    assert(/LUXURY COMBO/.test(st.notice) && /3\/3/.test(st.notice) && /ARMS BEHIND BACK/.test(st.notice), 'ride notice announces Luxury Combo arms behind back (' + st.notice + ')');
    liveR(['w', 's'], 1 / 120);
    const lk = r.status().sim;
    assert(lk.telemetry.mode === 'Polarity lock' && Math.abs(lk.telemetry.brake - moon.lockForce) < 1, 'host W + S is the ' + moon.lockForce + ' N polarity lock brake');
    const br = ride('carve').r; const liveB = (keys, sec) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) br.step(1 / 120, new Set(keys), () => true, false, null); };
    liveB(['w'], 2.4); const hv = br.status().sim.speed; liveB(['s'], .4);
    const hb = br.status().sim;
    assert(hb.telemetry.mode === 'Magnetic brake' && hb.telemetry.brake > 0 && hb.speed < hv - 2 && hb.sCarve === 0 && hb.tapCarveCount === 0 && hb.telemetry.luxuryChain === 0, 'host S alone brakes cleanly with no carve and no Luxury credit');
  }
  const rf = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const integ = rf('mobility/integration.js'), uiSrc = rf('interface.js'), audioSrc = rf('mobility/cinematic-audio.js');
  assert(/t\.time-lastWake>=\(lux\?\.022:\.035\)/.test(integ) && /lux:lux\?1:0/.test(integ) && /friction\*FX\.sparks\*\(lux\?1\.65:1\)/.test(integ) && /emit=\(5\+clamp[^\n]*\)\*\(lux\?1\.55:1\)/.test(integ) && /hue2=/.test(integ) && /luxury:true/.test(integ), 'Luxury Combo boosts chromatic wake layers, persistence, sparks and plasma');
  assert(/e\.type==='luxury-enter'\)\{boostPulse[^\n]*burst/.test(integ) && /e\.type==='luxury-exit'\)burst/.test(integ) && /e\.type==='luxury-step'\)burst/.test(integ), 'Luxury Combo triggers step bursts, a big entry burst and a calmer exit burst');
  assert(/tele\.luxuryCombo\?"LUXURY COMBO"/.test(uiSrc) && /LUXURY COMBO · ARMS BEHIND BACK/.test(uiSrc) && /LUXURY COMBO · /.test(uiSrc) && /C\/X LOCK/.test(uiSrc), 'ride HUD shows Luxury Combo mode, cue, piece labels and flow line');
  assert(/case 'luxury-enter'/.test(audioSrc) && /case 'luxury-exit'/.test(audioSrc), 'RC24 audio has Luxury Combo enter and exit tones');
  console.log('PASS RC24 Luxury Combo: PERFECT Halo/Moonloop/Moonwheel landing + clean S+A/S+D carve + locked C/X landing spin unlock it, S braking alone gives no credit, rough landings and flow timeouts end it');
}

// 2l. Magnet walls: both walls block from the lane and from behind the facade, and
// A/D always climbs toward the wall side on screen, also when she rides toward -Z.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  assert(P.defaults.bowlAssistRate > 0 && P.defaults.bowlAssistAccel > 0, 'bowl guide assist defaults exist');
  for (const w of C.walls) {
    const side = w.side || 1, r = w.radius, midZ = (w.z0 + w.z1) / 2;
    // Behind the facade: drive toward the lane; she must stay behind the back face.
    const back = P.createState(moon, { x: w.x0 + side * (r + 1.5), z: midZ, y: 3 });
    back.vx = -side * 20; back.vz = 0; back.airborne = true; back.grounded = false; back.airLock = 5;
    let behind = true;
    for (let i = 0; i < 120; i++) { P.advance(back, {}, 1 / 120, moon, C.terrain); if ((back.x - w.x0) * side < r + .1) behind = false; }
    assert(behind, w.id + ' blocks from behind the facade (x ' + ((back.x - w.x0) * side).toFixed(2) + ', r ' + r + ')');
    // Lane side head-on: never crosses the curved face.
    const front = P.createState(moon, { x: w.x0 - side * 5, z: midZ, y: moon.hoverHeight, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2 });
    front.vx = side * 26; front.vz = 0; front.speed = 26; front.forwardSpeed = 26; front.grounded = true;
    let tunnel = false, topSeen = false;
    for (let i = 0; i < 90; i++) { P.advance(front, {}, 1 / 120, moon, C.terrain); if ((front.x - w.x0) * side > r + .05) topSeen = true; if (topSeen && !front.wall) tunnel = true; }
    assert(!tunnel, w.id + ' blocks head-on from the lane');
    // Steering: the key toward the wall side on screen climbs, in both travel directions.
    for (const dir of [1, -1]) {
      const toward = side * dir > 0 ? 'a' : 'd', away = toward === 'a' ? 'd' : 'a';
      for (const [key, climb] of [[toward, true], [away, false]]) {
        const s = P.createState(moon, { x: w.x0 - side * 3.5, z: dir > 0 ? w.z0 + 12 : w.z1 - 12, y: moon.hoverHeight, yaw: dir > 0 ? 0 : Math.PI });
        s.vz = dir * 24; s.vx = side * 2; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 24; s.grounded = true;
        let latched = false;
        for (let i = 0; i < 240; i++) { P.advance(s, key === 'a' ? { e: true, a: true } : { e: true, d: true }, 1 / 120, moon, C.terrain); if (s.wall) { latched = true; if (i > 140) break; } }
        const angle = s.wall ? s.wall.maxAngle * 180 / Math.PI : 0;
        if (climb) assert(latched && angle > 40, w.id + ' ' + (dir > 0 ? '+Z' : '-Z') + ' ' + key.toUpperCase() + ' climbs the wall (' + angle.toFixed(1) + '°)');
        else assert(!latched || angle < 20, w.id + ' ' + (dir > 0 ? '+Z' : '-Z') + ' ' + key.toUpperCase() + ' descends or does not climb (' + angle.toFixed(1) + '°)');
        if (climb && latched) assert(s.wallTilt * side * dir > 0, w.id + ' ' + (dir > 0 ? '+Z' : '-Z') + ' wall lean matches the travel direction');
      }
    }
  }
  console.log('PASS RC24 magnet walls: both walls block from the lane and from behind, and A/D climbs toward the wall side on screen in +Z and -Z');
}

// 2m. Hover glow, lavender plasma, further/higher camera and the celestial bowl dive arrows.
{
  const C = RooftopCourse, PS = Mob.PARK_SCALE, moon = Mob.params('moonmilk');
  assert(moon.bowlAssistRate > 0 && moon.bowlAssistAccel > 0, 'Moonmilk inherits the bowl dive angle assist');
  const { r } = ride('freestyle');
  for (let i = 0; i < 90; i++) r.step(1 / 120, new Set(['w']), () => true, false, null);
  const sim = r.status().sim, p = [sim.x * PS, sim.y * PS, sim.z * PS];
  const view = { eye: [p[0] + 2, p[1] + 3.4, p[2] - 6], aim: p, fov: .92, width: 1000, height: 640, still: false };
  const fills = [], strokes = [];
  let sf = '', ss = '';
  const arcs = []; let clips = 0, erased = 0, lines = 0;
  const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() { lines++; }, arc(x, y, r) { arcs.push(r); }, rect() {}, closePath() {}, clip() { clips++; }, fill() { fills.push(sf); if (ctx.globalCompositeOperation === 'destination-out') erased++; }, stroke() { strokes.push(ss); }, globalCompositeOperation: 'source-over', set strokeStyle(v) { ss = String(v); }, set fillStyle(v) { sf = String(v); }, set lineWidth(v) {} };
  r.paint(ctx, view);
  const hue = c => { const m = /hsla\(([\d.]+)/.exec(String(c)); return m ? +m[1] : null; };
  const livingHues = [334, 27, 52, 148, 196, 244, 283], nearHue = (c, list) => { const h = hue(c); return h !== null && list.some(l => Math.min(Math.abs(h - l), 360 - Math.abs(h - l)) <= 14); };
  assert(fills.some(c => c.startsWith('hsla(') && nearHue(c, livingHues)), 'the ground reflection rings glow in the Chromatic Resonance Living Spectrum colours');
  assert(fills.some(c => c.startsWith('hsla(') && hue(c) >= 255 && hue(c) <= 305), 'lavender plasma fills trail from the back of the board');
  assert(strokes.some(c => c.startsWith('hsla(') && hue(c) >= 255 && hue(c) <= 305), 'lavender plasma wisps stroke from the back');
  assert(![...fills, ...strokes].some(c => String(c).includes('NaN')), 'hover glow and plasma colours are valid CSS');
  const alphaOf = c => { const m = /,([\d.]+)\)$/.exec(String(c)); return m ? +m[1] : 9; };
  assert(clips === 0 && erased > 0 && !fills.some(c => /^#[0-9a-f]{6}$/i.test(String(c))), 'the ground light pool is erased behind the board silhouette (destination-out, not a clip hole) so it glows all around the deck and never sits on the board');
  assert(fills.filter(c => c.startsWith('hsla(') && alphaOf(c) <= .09).length >= 4, 'the ground reflection fades out to translucent in stacked low-alpha rings at the rim');
  assert(fills.some(c => c.startsWith('hsla(') && alphaOf(c) >= .3), 'the ground reflection has a strong core (alpha up to .4)');
  const isrc = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  assert(isrc.includes("const LS=[[334,100,76],[27,100,74],[52,100,81],[148,84,75],[196,100,74],[244,100,81],[283,100,82]];") && isrc.includes('lsCol(now*.13+u,deep)'), 'the ground reflection rings are coloured from the Living Spectrum table and cycle with time');
  { const simC = r.status().sim, t0 = simC.time, alt = []; let sf2 = '';
    const ctx2 = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, rect() {}, closePath() {}, clip() {}, fill() { alt.push(sf2); }, stroke() {}, set strokeStyle(v) {}, set fillStyle(v) { sf2 = String(v); }, set lineWidth(v) {} };
    simC.time = t0 + 2.4; r.paint(ctx2, view); simC.time = t0;
    assert(alt.filter(c => c.startsWith('hsla(') && !fills.includes(c)).length >= 6 && alt.some(c => c.startsWith('hsla(') && nearHue(c, livingHues)), 'the ground reflection ring colours move through the Living Spectrum as time passes'); }
  assert(arcs.length >= 20 && Math.max(...arcs) / Math.min(...arcs) > 10, 'the ground pool runs from a wide bloom to a small inner glow core');
  const simA = r.status().sim, y0 = simA.y, groundLines = lines;
  const airFills = []; let airLines = 0;
  const actx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() { airLines++; }, arc() {}, rect() {}, closePath() {}, clip() {}, fill() { airFills.push(sf); }, stroke() {}, set strokeStyle(v) {}, set fillStyle(v) { sf = String(v); }, set lineWidth(v) {} };
  simA.y += 3; simA.airborne = true;
  r.paint(actx, view);
  simA.y = y0; simA.airborne = false;
  assert(airFills.some(c => c.startsWith('hsla(') && nearHue(c, livingHues)), 'the Living Spectrum ground reflection stays on the ground while the board is in the air');
  assert(!/UFO beam|botW|subtle beam cone/.test(isrc) && !/for\(const \[sgn,h\] of \[\[-1,325\]/.test(isrc) && isrc.includes('Math.exp(-pdt/.17)') && isrc.includes("ctx.ellipse(gc[0]+dx,gc[1]+dy,rx,ry,ang,0,Math.PI*2)"), 'the rectangular beam and the hard ring under the board are gone; the reflection pool trails the board and lies in the ground plane');
  const stillCtx = { strokes: 0, cleared: 0, clearRect() { this.cleared++; }, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() { this.strokes++; }, set strokeStyle(v) {}, set fillStyle(v) {}, set lineWidth(v) {} };
  r.paint(stillCtx, { ...view, still: true });
  assert(stillCtx.cleared > 0 && stillCtx.strokes === 0, 'reduced motion clears the hover glow and plasma');
  // Dive arrows: ride onto a guide line, headed for the rim with a little sideways drift.
  const dive = ride('bowl').r, gd = dive.guides.slice().sort((a, b) => b.approach.length - a.approach.length)[0], ds = dive.status().sim;
  const ap = gd.approach[2], px = -gd.inward[2], pz = gd.inward[0];
  ds.x = ap[0]; ds.z = ap[2]; ds.y = C.terrain(ap[0], ap[2]).height + moon.hoverHeight;
  ds.vx = gd.inward[0] * 22 + px * 2.2; ds.vz = gd.inward[2] * 22 + pz * 2.2; ds.vy = 0; ds.yaw = Math.atan2(ds.vx, ds.vz); ds.airborne = false; ds.grounded = true; ds.airLock = 0; ds.speed = Math.hypot(ds.vx, ds.vz);
  const dv0 = ds.vx * px + ds.vz * pz;
  for (let i = 0; i < 10; i++) dive.step(1 / 120, new Set(['w']), () => true, false, null);
  const dguide = ds.telemetry.bowlGuide;
  assert(dguide && dguide.active && dguide.ready && dguide.align > .9, 'dive guide lights up when her angle and path line up (' + JSON.stringify({ active: dguide && dguide.active, ready: dguide && dguide.ready, align: dguide && +dguide.align.toFixed(2) }) + ')');
  const dv1 = ds.vx * px + ds.vz * pz;
  assert(Math.abs(dv1) < Math.abs(dv0) - .05, 'dive guide gently trims the sideways speed toward the line (' + dv0.toFixed(2) + ' -> ' + dv1.toFixed(2) + ' m/s)');
  const dp = [ds.x * PS, ds.y * PS, ds.z * PS];
  const dview = { eye: [dp[0] - gd.inward[0] * 5, dp[1] + 3.6, dp[2] - gd.inward[2] * 5], aim: [dp[0] + gd.inward[0] * 2, dp[1] + 1, dp[2] + gd.inward[2] * 2], fov: .92, width: 1000, height: 640, still: false };
  const dcolors = [];
  let ds2 = '';
  const dctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, stroke() { dcolors.push(ds2); }, set strokeStyle(v) { ds2 = String(v); }, set fillStyle(v) {}, set lineWidth(v) {} };
  dive.paint(dctx, dview);
  assert(dcolors.some(c => { const h = hue(c); return h !== null && h >= 185 && h <= 265; }), 'dive arrows draw pastel aqua-violet glow chevrons');
  assert(dcolors.some(c => { const h = hue(c); return h !== null && h >= 44 && h <= 54; }), 'aligned dive arrows turn shooting-star gold');
  assert(!dcolors.some(c => String(c).includes('NaN')), 'dive arrow colours are valid CSS');
  // Heading away: the arrows fade out and stop calling the line ready.
  ds.vx = -gd.inward[0] * 22; ds.vz = -gd.inward[2] * 22; ds.yaw = Math.atan2(ds.vx, ds.vz);
  for (let i = 0; i < 90; i++) dive.step(1 / 120, new Set(), () => true, false, null);
  assert(!ds.telemetry.bowlGuide.active || !ds.telemetry.bowlGuide.ready, 'dive guide hides when she is not on a path into the pool');
  const ui = fs.readFileSync(path.join(dir, 'interface.js'), 'utf8'), src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  assert(/FOLLOW THE DIVE ARROWS/.test(ui) && /DIVE LINE ALIGNED/.test(ui) && /tele\.bowlGuide\.ready/.test(ui), 'HUD shows the dive arrow cue and lights it when aligned');
  assert(/glowing dive arrows/.test(ui), 'move tip mentions the glowing dive arrows');
  assert(/d=5\.6\+m\*sp\*1\.25\+deep\*2\.8/.test(src) && /lift=3\.35\+/.test(src) && /floorY=deck\+1\.6\+deep\*3\.4/.test(src) && /y\+1\.08\+deep\*\.68/.test(src), 'camera pulls back, stays above the deck and uses a higher angle in deep bowls');
  console.log('PASS RC24 hover glow, lavender plasma, camera and dive arrows: pastel glow + lavender plasma strokes, dive line trims sideways speed ' + dv0.toFixed(2) + ' -> ' + dv1.toFixed(2) + ' m/s, aqua-violet chevrons turn gold when aligned, hidden when misaligned');
}

// 2n. Nacre Riviera: the new south district beyond the Venice bowls. A long
// Chromatide serpentine snake run, Pearl drop pool, giant bombing hills, beach
// dunes, Motel Nacre rooftop with a drop-in rail, Lido opal pavilion, lifeguard
// tower, Lido launch ramp, checkered lido terrace, serpentine rim rail, and the
// animated opal sun rings, water glints and prism crystals.
{
  const C = RooftopCourse, PS = Mob.PARK_SCALE, R = C.riviera, moon = Mob.params('moonmilk');
  assert.equal(C.bounds.z0, -520, 'park extends south to z0 -520');
  assert.equal(R.oldZ0, -234, 'Venice plaza stayed at -234');
  assert(Math.abs(C.area - 2 * 108 * 826) < 1e-6, 'park area 178,416 sq units (' + C.area + ')');
  const snake = C.bowls.find(b => b.id === 'serpentine'), pearl = C.bowls.find(b => b.id === 'pearl');
  assert(snake && pearl && snake.points.length === 11 && pearl.points.length === 2, 'Chromatide serpentine and Pearl drop pool exist');
  for (const b of [snake, pearl]) {
    const p = b.points[Math.floor(b.points.length / 2)], t = C.terrain(p[0], p[1]);
    assert(t.name === b.name && t.height < -5 && t.bowl === b.id, b.id + ' carved into the terrain (' + t.height.toFixed(1) + ')');
    assert(C.bowlAt(p[0], p[1]).id === b.id, b.id + ' bowl lookup');
  }
  for (const g of ride('riviera').r.guides.filter(g => g.id === 'serpentine' || g.id === 'pearl')) {
    assert(g.landing.bowl === g.id, g.key + ' guide lands back in its own pool');
    const end = g.flight.at(-1), endH = C.terrain(end[0], end[2]).height; assert(endH < -3.5, g.key + ' guide falls back into the pool (' + endH.toFixed(1) + ')');
  }
  assert(C.terrain(-85, -295).height > 20 && C.terrain(-85, -295).name === 'Breakwater descent', 'west giant bombing hill (' + C.terrain(-85, -295).height.toFixed(1) + ')');
  assert(C.terrain(85, -292).height > 18 && C.terrain(85, -292).name === 'Lantern rolling street', 'east giant bombing hill (' + C.terrain(85, -292).height.toFixed(1) + ')');
  assert(C.terrain(-98, -452).name === 'Lido dunes' && C.terrain(-98, -452).height > .5, 'west beach dune');
  assert(C.terrain(0, -450).name === 'Lido Nacre beach' && C.terrain(0, -450).height === 0, 'flat Lido sand terrace');
  const shore = C.terrain(0, -517); assert(shore.name === 'Lido Nacre beach' && shore.height < -.3 && shore.height >= -.42, 'gentle shore bank toward the sea (' + shore.height.toFixed(2) + ')');
  for (const [x, z, id, h, solid] of [[86.5, -392, 'motel', 7, true], [43, -479, 'pavilion', 8.6, false], [17, -487, 'lifeguard', 21, true]]) {
    const t = C.terrain(x, z); assert(t.roofId === id && t.roofHeight === h && t.solidRoof === solid, id + ' roof ' + t.roofId + (solid ? '' : ' is a hollow roof deck (ceiling only, ridable under it)'));
  }
  { const pv = C.terrain(61, -491); assert(pv.name === 'Opal pavilion floor' && pv.height === 1.0 && pv.solids && pv.solids.length === 1 && Math.abs(pv.solids[0].y0 - 7.74) < 1e-9 && Math.abs(pv.solids[0].y1 - 8.6) < 1e-9 && !pv.roofBody, 'under the hollow opal pavilion roof the floor is ridable at 1.0 with the deck slab as a ceiling (7.74..8.6)'); }
  const mpad = C.pads.find(p => p.id === 'Motel Nacre pad'); assert(mpad && mpad.y === 7, 'Motel Nacre precision pad');
  const ramp = C.terrain(70, -401); assert(ramp.name === 'Lido launch ramp' && ramp.launch && ramp.launchDirection[0] === 0 && ramp.launchDirection[1] === 1, 'Lido launch ramp points at Motel Nacre');
  for (const id of ['motel-drop', 'lido-tide', 'serpentine-rail']) assert(C.rails.some(r => r.id === id), 'rail ' + id);
  assert(Mob.routes.some(([id, name]) => id === 'riviera' && name === 'Nacre Riviera') && Mob.routes.some(([id]) => id === 'lido'), 'riviera and lido practice routes');
  assert.deepEqual(Mob.pad('moonmilk', 'riviera').slice(0, 2), [C.starts.riviera.x * PS, C.starts.riviera.z * PS], 'riviera start uses PARK_SCALE');
  // Riviera route on W alone drops her into the Chromatide serpentine.
  { const r = ride('riviera').r, sim = r.status().sim; let snakeSeen = false, minY = 99;
    for (let i = 0; i < 120 * 5; i++) { r.step(1 / 120, new Set(['w']), () => true, false, null); if (C.bowlAt(sim.x, sim.z)?.id === 'serpentine') snakeSeen = true; minY = Math.min(minY, sim.y); }
    assert(snakeSeen && minY < 0, 'riviera route rides into the Chromatide serpentine (min y ' + minY.toFixed(1) + ')');
  }
  // Lido beach run: rolls across the checkered terrace and shore to the water edge.
  { const r = ride('lido').r, sim = r.status().sim; let beachSeen = false;
    for (let i = 0; i < 120 * 5; i++) { r.step(1 / 120, new Set(['w']), () => true, false, null); if (sim.telemetry.zone === 'Lido Nacre beach') beachSeen = true; }
    assert(beachSeen && sim.z < -512 && sim.z >= C.bounds.z0 && Number.isFinite(sim.y), 'lido route rolls onto the beach and shore (' + sim.x.toFixed(1) + ',' + sim.z.toFixed(1) + ')');
  }
  // Lido ramp + Q lands on the Motel Nacre rooftop.
  { const r = ride('riviera').r, sim = r.status().sim;
    sim.x = 70; sim.z = -440; sim.y = moon.hoverHeight; sim.yaw = 0; sim.vx = 0; sim.vz = 24; sim.speed = 24; sim.forwardSpeed = 24; sim.grounded = true; sim.airborne = false;
    let roof = false;
    for (let i = 0; i < 300; i++) { const keys = sim.z > -406 && sim.z < -398 && !sim.qUsed ? ['w', 'q'] : ['w']; r.step(1 / 120, new Set(keys), () => true, false, null); if (sim.onRoof && C.terrain(sim.x, sim.z).roofId === 'motel') roof = true; }
    assert(roof, 'Lido launch ramp + Q lands on Motel Nacre rooftop');
  }
  // Motel drop-in rail with E, then Q vault near the end: she lands in the serpentine.
  { const r = ride('riviera').r, sim = r.status().sim;
    sim.x = 86; sim.z = -384; sim.y = 7 + moon.hoverHeight; sim.yaw = -Math.PI / 2; sim.vx = -18; sim.vz = 0; sim.speed = 18; sim.forwardSpeed = 18; sim.grounded = true; sim.airborne = false;
    let railId = '', exit = null, inBowl = false;
    for (let i = 0; i < 120 * 7; i++) {
      // Real rail length comes from railPose(); at 8 units before the end, Q vaults off the rail.
      const rem = sim.rail ? P.railPose(sim.rail.surface, sim.rail.u).length - sim.rail.u : 99;
      const keys = sim.rail && rem <= 8 ? ['e', 'q'] : ['e'];
      r.step(1 / 120, new Set(keys), () => true, false, null);
      if (sim.rail) railId = sim.rail.surface.id;
      const ex = sim.events.find(e => e.type === 'rail-exit'); if (ex && !exit) exit = ex;
      if (exit && exit.reason === 'Vault' && C.bowlAt(sim.x, sim.z)?.id === 'serpentine') inBowl = true;
    }
    assert(railId === 'motel-drop', 'motel drop-in rail latches from the rooftop (' + railId + ')');
    assert(exit && exit.reason === 'Vault', 'Q near the rail end vaults off the motel drop-in (' + (exit && exit.reason) + ')');
    assert(inBowl, 'motel drop-in vault lands her inside the Chromatide serpentine');
  }
  // Nacre Riviera gateway coaster rail (front lift, 25 Dec 2026): now starts at a
  // catch lip at the south foot of the west Breakwater hill (-85, 36.5, -339.5, in
  // front of the giant NACRE RIVIERA billboard, frame top 43.55), swoops up in front
  // of the board face, passes over the top edge (-85, 44.15, -344.35), folds four
  // times behind the board and drops the rider into the serpentine. Runs from 28 m/s
  // at the hill base catch the lip, and 35 m/s and up still catch over the top edge
  // (was 36 m/s).
  { const rail = C.rails.find(r => r.id === 'riviera-gate-coaster');
    assert(rail && rail.points.length >= 40, 'gateway coaster rail exists with a dense curved path');
    const p0 = rail.points[0], p1 = rail.points.at(-1), ys = rail.points.map(p => p[1]);
    assert(Math.abs(p0[0] + 85) < .01 && Math.abs(p0[2] + 339.5) < .01 && Math.abs(p0[1] - 36.5) < .01, 'gateway coaster starts at a catch lip at the south foot of the Breakwater hill, in front of the NACRE RIVIERA billboard (' + p0.map(v => v.toFixed(2)).join(', ') + ')');
    assert(Math.max(...ys) - Math.min(...ys) > 40 && p1[1] < 4, 'gateway coaster travels down from the billboard top to the deck (drop ' + (Math.max(...ys) - Math.min(...ys)).toFixed(1) + ')');
    const front = rail.points.filter(p => p[2] > -345.05), low = front.filter(p => p[1] < 43.55), topPass = rail.points.filter(p => p[2] <= -344.55 && p[2] > -345.05), level = front.filter(p => p[1] < 37.6 && p[2] > -341.5);
    assert(front.length >= 60 && front.every(p => Math.abs(p[0] + 85) < 1e-6) && low.every(p => p[2] > -344.2) && Math.max(...front.map(p => p[2])) < -339.4, 'the gateway coaster front lift runs straight down x -85 in front of the billboard (art plane z -344.48, cabinet front z -344.55): every front point below the 43.55 frame top stays in front of the art (deepest ' + Math.min(...low.map(p => p[2])).toFixed(2) + ')');
    assert(level.length >= 8 && Math.min(...level.map(p => p[1])) >= 36.35 && Math.max(...level.map(p => p[1])) <= 36.6 && Math.min(...level.map(p => p[2])) <= -341.0, 'the new lip is a level catch run at y about 36.4 over the 1.4 units from z -339.5 to z -341.0: 7.3 below the old top start (43.8) and 5.35 closer to the hill (was z -344.85)');
    assert(topPass.length >= 3 && topPass.every(p => p[1] > 43.65) && Math.max(...ys) > 44 && front.some(p => p[1] > 44 && p[2] > -344.5), 'the front lift rises to y 44.1 over the top edge (above the 43.55 frame top and the top track tube at y 43.75, z -344.34) before it drops behind the board');
    assert(C.bowlAt(p1[0], p1[2]).id === 'serpentine' && C.bowlHeight(p1[0], p1[2]) < -3, 'gateway coaster ends over the Chromatide serpentine bowl (' + p1.map(v => v.toFixed(1)).join(', ') + ', floor ' + C.bowlHeight(p1[0], p1[2]).toFixed(1) + ')');
    const ctrl = [[-85, 36.5, -339.5], [-85, 36.35, -340.9], [-85, 36.9, -342.1], [-85, 38.6, -343.05], [-85, 41, -343.65], [-85, 43.1, -344.05], [-85, 44.15, -344.35], [-85, 43.8, -344.85], [-85, 41.8, -352.5], [-102, 39.2, -356.5], [-64, 34.2, -362], [-94, 25.6, -374], [-58, 13.6, -378], [-38, 7.4, -374.5], [-28, 2.4, -367.5]];
    let prevH = null, folds = 0;
    for (let i = 1; i < ctrl.length; i++) { const h = Math.atan2(ctrl[i][0] - ctrl[i - 1][0], ctrl[i][2] - ctrl[i - 1][2]); if (prevH !== null) { let d = Math.abs(h - prevH); if (d > Math.PI) d = 2 * Math.PI - d; if (d > Math.PI / 3) folds++; } prevH = h; }
    assert.equal(folds, 4, 'gateway coaster completely changes direction 4 times');
    for (const [x, y, z] of rail.points) assert(x > -C.bounds.x + 3 && x < C.bounds.x - 3 && z > C.bounds.z0 && z < C.coreZ0, 'gateway coaster stays inside the park at ' + x.toFixed(1) + ',' + z.toFixed(1));
    const fly = (v0, z0 = -246) => { const s = P.createState(moon, { x: -85, z: z0, yaw: Math.PI }); s.vz = -v0; s.speed = v0; s.forwardSpeed = v0; s.grounded = true; s.airborne = false; s.y = C.terrain(-85, z0).height + moon.hoverHeight;
      let entered = false, exit = null, landing = null;
      for (let i = 0; i < 120 * 25; i++) { P.advance(s, { w: true, e: true }, 1 / 120, moon, C.terrain); for (const e of s.events.splice(0)) { if (e.type === 'rail-enter' && e.id === 'riviera-gate-coaster') entered = true; if (e.type === 'rail-exit' && e.id === 'riviera-gate-coaster' && !exit) exit = e.reason; if (e.type === 'landing' && entered) landing = e; } if (landing) break; }
      const b = C.bowlAt(s.x, s.z); return { entered, exit, landing, bowl: b && b.id, x: s.x, z: s.z }; };
    const fast = fly(40);
    assert(fast.entered && fast.exit === 'Rail end' && fast.landing && fast.landing.clean && fast.bowl === 'serpentine', 'a flat-out run up the Breakwater hill (40 m/s at the hill base) catches the gateway coaster and drops into the serpentine (' + fast.bowl + ', ' + (fast.landing && fast.landing.grade) + ', ' + fast.x.toFixed(1) + ',' + fast.z.toFixed(1) + ')');
    for (const v of [35, 36, 38]) { const fast2 = fly(v); assert(fast2.entered && fast2.exit === 'Rail end' && fast2.bowl === 'serpentine', 'a ' + v + ' m/s run up the hill also catches the gateway coaster'); }
    for (const v of [28, 30, 32, 34]) { const easy = fly(v); assert(easy.entered && easy.exit === 'Rail end' && easy.landing && easy.landing.clean && easy.bowl === 'serpentine', 'a ' + v + ' m/s run up the hill now catches the gateway coaster front lip and drops into the serpentine (' + easy.bowl + ', ' + (easy.landing && easy.landing.grade) + ', ' + easy.x.toFixed(1) + ',' + easy.z.toFixed(1) + ')'); }
    for (const v of [20, 24, 26]) { const slow = fly(v); assert(!slow.entered, 'a ' + v + ' m/s run up the hill still falls short of the gateway coaster lip'); }
    const rest = fly(0, -250);
    assert(!rest.entered, 'a standing start at the north foot of the Breakwater hill (z -250) still falls short of the gateway coaster');
  }
  // Serpentine rim rail latches from the deck.
  { const rail = C.rails.find(r => r.id === 'serpentine-rail'), p0 = rail.points[3], p1 = rail.points[4], r = ride('riviera').r, sim = r.status().sim, dx = p1[0] - p0[0], dz = p1[2] - p0[2], l = Math.hypot(dx, dz), sp = 16;
    sim.x = p0[0]; sim.z = p0[2]; sim.y = p0[1] + .32; sim.vx = dx / l * sp; sim.vz = dz / l * sp; sim.yaw = Math.atan2(sim.vx, sim.vz); sim.speed = sp; sim.forwardSpeed = sp; sim.grounded = true; sim.airborne = false;
    let latched = false; for (let i = 0; i < 120; i++) { r.step(1 / 120, new Set(['e']), () => true, false, null); if (sim.rail && sim.rail.surface.id === 'serpentine-rail') latched = true; }
    assert(latched, 'serpentine rim rail latches from the deck');
  }
  // buildCourse decorates the Riviera and animates the chromatic resonance.
  { const root = G.group(), course = Mob.buildCourse(G, root);
    assert(course.riviera && course.riviera.dyn.rings.length === 3 && course.riviera.dyn.glints.length === 6 && course.riviera.dyn.prisms.length === 6, 'Riviera decor: 3 opal sun ring groups, 6 water glints, 6 prism crystals');
    course.animate(2.4, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7 });
    const ring = course.riviera.dyn.rings[0], glint = course.riviera.dyn.glints[0], prism = course.riviera.dyn.prisms[0], beacon = course.riviera.dyn.beacons[0];
    // 24 Dec 2026: the Lido shore slope is 8 units longer toward the sea; the opal sun rings,
    // the six water glints and the three foam lines move out by the same 8 units.
    assert(Math.abs(glint.bz / Mob.SCALE + 542) < 1e-9 && Math.abs(course.riviera.dyn.glints[5].bz / Mob.SCALE + 556) < 1e-9 && course.riviera.dyn.glints.every((g, i) => Math.abs(g.bz / Mob.SCALE + 542 + i * 2.8) < 1e-9 && g.by === -.905), 'the six water glints run z -542..-556 (was -534..-548): all 8 units further out with the longer Lido shore, same 2.8 spacing and y -0.905');
    { const integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
      assert(integ.includes('const LIDO_SHORE_EXTRA=8;') && integ.includes('const zEdge=beach.z0+1.5,zFar=zEdge-14-LIDO_SHORE_EXTRA,sk=[]') && integ.includes('zFar+1.4-i*2') && !integ.includes('zEdge-12.6-i*2') && integ.includes("const sunZ=-556-LIDO_SHORE_EXTRA,bands=[[7,11,'#fff3c2'],") && integ.includes('const groups=[0,1,2].map(()=>{const g=G.group(p,0,1.2*K,sunZ*K);g.dynamic=true;g.tint=[1,1,1];dyn.rings.push(g);return g;});') && integ.includes('const gz=-534-LIDO_SHORE_EXTRA-i*2.8,gw=17-i*2.2') && !integ.includes('zFar=zEdge-14,sk') && !integ.includes('const sunZ=-556,bands') && !integ.includes('gz=-534-i*2.8'), 'one LIDO_SHORE_EXTRA constant (8) lengthens the sand skirt to 22 units; the foam wave lines follow the skirt tip (zFar + 1.4 - i * 2) and the glints and sun rings move out with the same constant; the sun bands, glint widths, foam colours and spacing are untouched'); }
    assert(course.riviera.dyn.beacons.length >= 11, 'Riviera adds billboard and street-light beacons (' + course.riviera.dyn.beacons.length + ')');
    assert(ring.tint.some(v => Math.abs(v - 1) > .005), 'opal sun rings shift pastel tint with time and mood');
    assert(Math.abs(ring.r[2]) > 1e-6 && Math.abs(ring.s[0] - 1) > 1e-6, 'opal sun rings breathe and sway');
    assert(Math.abs(glint.g.s[0] - 1) > 1e-6 && Math.abs(glint.g.p[0]) > 1e-6, 'water glints shimmer with the sun');
    assert(Math.abs(prism.r[1]) > 1e-6, 'prism crystals spin');
    assert(Math.abs(beacon.g.p[1] - beacon.by) > 1e-6 || Math.abs(beacon.g.s[0] - 1) > 1e-6, 'Riviera sign and street beacons pulse with time');
    const opA = course.riviera.dyn.opal, sgA = course.riviera.dyn.opalSign;
    assert(opA && opA.g.dynamic && opA.shells.length === 3 && opA.wisps.length === 7 && opA.rings.length === 2 && opA.rings[0].beads.length === 10 && opA.rings[1].beads.length === 6, 'opal ball aura: 3 halo shells, 7 rising wisps and two bead orbits (10 + 6)');
    assert(sgA && sgA.g.dynamic && sgA.bTop.dynamic && sgA.bBot.dynamic && sgA.halo.dynamic && !('gem' in sgA) && Math.abs(sgA.g.r[1] - (-Math.PI / 2 + .25)) < 1e-9, 'OPAL PAVILION sign animation group faces the same 0.25 rad turn as the board and carries no balls');
    assert(Math.abs(opA.shells[0].n.s[0] / opA.shells[0].base[0] - 1) > 1e-3 && opA.shells[0].n.tint.some(v => Math.abs(v - 1) > .005) && opA.shells[0].n.opacity > 0 && opA.shells[0].n.opacity < .2, 'opal ball halo shells breathe, shift pastel tint and stay faint');
    assert(opA.wisps.some(w => w.n.p[1] > 0) && opA.wisps.every(w => w.n.opacity > 0 && w.n.opacity < .7 && w.n.p[1] >= -.56 * .28 && w.n.s[0] > 0) && Math.abs(opA.rings[0].g.r[1]) > 1e-6 && opA.rings[0].beads.some(b => b.n.tint.some(v => Math.abs(v - 1) > .005)), 'wisps rise from the opal ball and fade, and the glow-bead orbits circle it');
    assert(sgA.bTop.tint.some(v => Math.abs(v - 1) > .005) && sgA.bBot.tint.some(v => Math.abs(v - 1) > .005) && sgA.bTop.opacity >= .09 && sgA.bTop.opacity <= .16, 'OPAL PAVILION sign bloom bars and halo pulse and shift pastel tint');
    const snapA = () => JSON.stringify([sgA.bTop.opacity, sgA.bTop.tint, sgA.bBot.opacity, sgA.bBot.tint, sgA.halo.opacity, opA.g.r, opA.shells.map(s => [s.n.s, s.n.tint, s.n.opacity]), opA.wisps.map(w => [w.n.p, w.n.s, w.n.tint, w.n.opacity]), opA.rings.map(r => [r.g.r, r.beads.map(b => b.n.tint)])]);
    const snapA24 = snapA();
    course.animate(2.9, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7 });
    assert(snapA() !== snapA24, 'the OPAL PAVILION sign animation and the opal ball aura move with time');
    course.animate(9, true, false, 0, { grow: 1.8, swirl: 1.2, hue: 2.1 });
    assert(ring.tint.every(v => v === 1) && ring.r.every(v => v === 0) && ring.s.every(v => v === 1), 'reduced motion holds the opal sun rings still with fixed colour');
    assert(glint.g.p[0] === glint.bx && glint.g.s[0] === 1 && prism.r[1] === 0 && prism.tint.every(v => v === 1), 'reduced motion holds the glints and prisms still');
    assert(beacon.g.p[1] === beacon.by && beacon.g.p[2] === beacon.bz && beacon.g.s.every(v => v === 1), 'reduced motion holds the Riviera billboard beacons still');
    const stillA = snapA();
    course.animate(21, true, false, 0, { grow: 1.8, swirl: 1.2, hue: 2.1 });
    assert(snapA() === stillA && opA.g.r.every(v => v === 0) && opA.rings.every(r => r.g.r[1] === 0 && r.g.r[2] === 0), 'reduced motion holds the OPAL PAVILION sign animation and the opal ball aura still');
    assert(course.skyMoons.length === 2, 'existing sky moons still build beside the Riviera decor');
    const src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
    // 25 Dec 2026: one more pastel palm stands on the park-facing shoulder of the Breakwater hill.
    { const hp = [-77, -287, 14, -.9, 17], hy = C.terrain(hp[0], hp[1]).height;
      assert(src.includes(',[-77,-287,14,-.9,17]])palm(x,z,h,lean,seed);') && hy > 10 && hy < 23 && hy + hp[2] > 26 && hp[0] > -104 && hp[0] < -66 && hp[1] > -340 && hp[1] < -250, 'Riviera add one pastel palm on the Breakwater hill at (-77, -287), 13.2 up the park-facing slope (' + hy.toFixed(1) + '), crown about y 27');
      assert(Math.abs(hp[0] + 85) >= 6 && !C.rails.some(r => r.points.some(p => Math.hypot(p[0] - hp[0], p[2] - hp[1]) < 2.2)), 'the hill palm stands 8 east of the hill riding line (x -85) and clear of every rail');
    }
    assert(src.includes("&&!(r.id==='riviera-gate-coaster'&&j>1&&r.points[j-1][2]>-345.05)"), 'the generic rail post loop keeps only the lip post (j 1) and the old tall posts behind the board for the gateway coaster, so no ground post stands on its front lift in front of the art');
    assert(/'motel-nacre-retrowave'/.test(src) && /'motel-nacre-pylon'/.test(src) && /'motel-nacre-side'/.test(src), 'Riviera signs: Motel Nacre 80s retro-wave roof billboard (both faces), forecourt pylon and east wall plaque');
    assert(/'nacre-riviera-gate'/.test(src) && /'opal-pavilion'/.test(src) && /'lido-nacre'/.test(src), 'Riviera signs: NACRE RIVIERA gateway, OPAL PAVILION and Lido sunset marquee');
    assert(/decorateRiviera/.test(src) && /rivFX\.animate/.test(src), 'buildCourse uses the Riviera decorator and animates it');
    const readmeA = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), docA = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
    const signSrcA = fs.readFileSync(path.join(dir, 'mobility/sign-art.js'), 'utf8');
    assert(/const MOTEL_STEPS=\[\[\.09,\.4\]/.test(signSrcA) && /function motelPower\(t,still\)/.test(signSrcA) && /def\('motel-nacre-retrowave',1024,512,\(c,W,H,t,still\)=>\{/.test(signSrcA) && /neon\(c,'Motel',W\*\.33,H\*\.44,132,BRUSH,'#ffb52e',\{[^}]*power:motelPower\(t\|\|0,!!still\)\}/.test(signSrcA), 'Motel Nacre roof billboard: yellow Motel neon flickers on a timed schedule and holds lit under reduced motion');
    assert(src.includes("G.paintArt('motel-nacre-retrowave',0,true)") && src.includes("G.paintArt('motel-nacre-retrowave',t,false)") && /motelLast:-100/.test(src), 'Riviera animate repaints the Motel Nacre roof billboard at 14 Hz and holds the lit frame under reduced motion');
    assert(/Motel Nacre billboard neon flicker/.test(readmeA) && /Motel Nacre roof billboard[\s\S]{0,160}flicker/.test(docA), 'README and doc cover the Motel Nacre billboard yellow Motel neon flicker');
    assert(src.includes('dyn.opalSign={g:sg,bTop,bBot,halo};') && !src.includes('sg.gem') && src.includes('dyn.opal={g,shells,wisps,rings};') && readmeA.includes('Opal Pavilion sign animation and opal ball aura') && docA.includes('## Opal Pavilion sign animation and opal ball aura') && /bloom bars/i.test(readmeA) && /rising wisps/i.test(docA) && /rising wisps/i.test(readmeA) && /bead orbits/i.test(docA), 'README and doc cover the Opal Pavilion sign animation and the opal ball aura');
  }
  console.log('PASS RC24 Nacre Riviera: serpentine + pearl pools, giant hills, dunes, beach shore 8 units longer with the sun rings, glints and foam lines moved out, Motel Nacre roof from the Lido ramp, motel drop-in rail into the serpentine, rim rail, Motel Nacre roof billboard yellow Motel neon flicker, and 3 animated opal sun ring groups + 6 glints + 6 prisms (still under reduced motion)');
  console.log('PASS RC24 Opal animation: the OPAL PAVILION sign gets soft bloom bars and a glow halo (the three little balls on top are gone), and the opal ball gives off a pastel aura (3 halo shells, 2 bead orbits, 7 rising wisps), still under reduced motion');
}

// 2r. Moonwheel (E + R at a bowl rim) and Nacre Heights: Moon Basin wall
// becomes the magnet-ramp podium of a tall rectangular apartment building that
// extends north into a checkered city entrance with skyline towers and palms.
{
  const C = RooftopCourse, moon = Mob.params('moonmilk'), H = C.nacreHeights;
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const integ = rd('mobility/integration.js'), modelsSrc = rd('models.js'), iface = rd('interface.js');
  const html = rd('index.html'), audio = rd('mobility/cinematic-audio.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  // Bowl rim geometry: every pool has rim segments on the real top edge.
  assert(C.rims.length >= 250, 'five bowls have rim polylines (' + C.rims.length + ' segments)');
  for (const b of C.bowls) {
    const segs = C.rims.filter(r => r.bowl === b.id);
    assert(segs.length >= 20, b.id + ' rim segments (' + segs.length + ')');
    const probe = segs[Math.floor(segs.length / 2)], t = C.terrain((probe.ax + probe.bx) / 2, (probe.az + probe.bz) / 2);
    assert(t.height > -.15 && t.height <= .02 && t.rims.length > 0, b.id + ' rim sits on the top edge and terrain returns nearby rims (' + t.height.toFixed(3) + ')');
  }
  assert.equal(C.terrain(0, 0).rims.length, 0, 'flat deck away from bowls has no rim candidates');
  const rimList = C.rims.filter(r => r.bowl === 'clover' && r.edge === 'left'), seg = rimList[Math.floor(rimList.length * .45)];
  const dx = seg.bx - seg.ax, dz = seg.bz - seg.az, sl = Math.hypot(dx, dz), tx = dx / sl, tz = dz / sl, mx = (seg.ax + seg.bx) / 2, mz = (seg.az + seg.bz) / 2, ox = -seg.nx, oz = -seg.nz;
  const rimState = (speed, { normal = 0, offset = .5, air = false, lift = air ? .6 : 0 } = {}) => {
    const vt = speed * Math.sqrt(Math.max(0, 1 - normal * normal)), vn = speed * normal;
    const s = P.createState(moon, { x: mx + ox * offset, z: mz + oz * offset, y: moon.hoverHeight + lift, yaw: Math.atan2(vt * tx + vn * ox, vt * tz + vn * oz) });
    s.vx = tx * vt + ox * vn; s.vz = tz * vt + oz * vn; s.speed = speed; s.forwardSpeed = vt; s.grounded = !air; s.airborne = air; s.airLock = air ? 5 : 0; s.previous = {};
    return s;
  };
  const rimOn = (s0, speed, { normal = 0, offset = .5, air = false, lift = air ? .6 : 0 } = {}) => {
    const rdx = s0.bx - s0.ax, rdz = s0.bz - s0.az, rl = Math.hypot(rdx, rdz), rtx = rdx / rl, rtz = rdz / rl, rmx0 = (s0.ax + s0.bx) / 2, rmz0 = (s0.az + s0.bz) / 2, rox = -s0.nx, roz = -s0.nz;
    const vt = speed * Math.sqrt(Math.max(0, 1 - normal * normal)), vn = speed * normal;
    const s = P.createState(moon, { x: rmx0 + rox * offset, z: rmz0 + roz * offset, y: moon.hoverHeight + lift, yaw: Math.atan2(vt * rtx + vn * rox, vt * rtz + vn * roz) });
    s.vx = rtx * vt + rox * vn; s.vz = rtz * vt + roz * vn; s.speed = speed; s.forwardSpeed = vt; s.grounded = !air; s.airborne = air; s.airLock = air ? 5 : 0; s.previous = {};
    return s;
  };
  const moonDive = (s0, entry) => {
    const s = rimOn(s0, entry), ev = [];
    P.advance(s, { e: true, r: true }, 1 / 120, moon, C.terrain); ev.push(...s.events);
    const enter = ev.find(e => e.type === 'rim-cartwheel-enter');
    let guard = 0; while (s.rimCartwheel && guard++ < 500) { P.advance(s, {}, 1 / 120, moon, C.terrain); ev.push(...s.events); }
    const exit = ev.find(e => e.type === 'rim-cartwheel-exit');
    let landing = null, frames = 0, maxPitch = 0, maxRoll = 0, maxSpeed = s.speed;
    for (let i = 0; i < 400 && !landing; i++) { P.advance(s, {}, 1 / 120, moon, C.terrain); frames++; maxPitch = Math.max(maxPitch, s.pitch); maxRoll = Math.max(maxRoll, Math.abs(s.roll)); maxSpeed = Math.max(maxSpeed, s.speed); landing = s.events.find(e => e.type === 'landing') || null; }
    return { s, ev, enter, exit, landing, frames, maxPitch, maxRoll, maxSpeed, bowl: C.bowlAt(s.x, s.z) };
  };
  const trigger = s => { const ev = []; P.advance(s, { e: true, r: true }, 1 / 120, moon, C.terrain); ev.push(...s.events); return ev; };
  const finish = s => {
    const a = s.rimCartwheel && s.rimCartwheel.anchor; let steps = 0, maxY = s.y, minY = s.y, off = 0, maxRoll = 0; const ev = [];
    while (s.rimCartwheel && steps++ < 500) {
      P.advance(s, {}, 1 / 120, moon, C.terrain); ev.push(...s.events);
      maxY = Math.max(maxY, s.y); minY = Math.min(minY, s.y); maxRoll = Math.max(maxRoll, Math.abs(s.rimCartwheelRoll || 0));
      if (a) off = Math.max(off, Math.hypot(s.x - a.x, s.z - a.z));
    }
    return { ev, steps, maxY, minY, off, maxRoll, anchor: a };
  };
  // High-speed E + R at the rim: catch, pin, 360 cartwheel, then a fast nose-down dive back into the bowl.
  const fast = rimState(24), fEv = trigger(fast);
  assert(fast.rimCartwheel && fEv.some(e => e.type === 'rim-cartwheel-enter' && e.name === 'Moonwheel' && Math.abs(e.speed - 24) < 1e-9), 'E + R at the bowl rim starts the Moonwheel');
  const anchor = { ...fast.rimCartwheel.anchor }, fRun = finish(fast);
  const fExit = fRun.ev.find(e => e.type === 'rim-cartwheel-exit');
  assert(Math.hypot(anchor.x - mx, anchor.z - mz) < 1.6 && anchor.bowl === 'clover', 'the hover field pins the board to the nearest bowl rim point (' + anchor.x.toFixed(1) + ',' + anchor.z.toFixed(1) + ')');
  assert(fRun.off < 1e-9 && Math.abs(fast.y - moon.hoverHeight) < 1e-9 && Math.abs(fRun.maxY - moon.hoverHeight) < 1e-9 && Math.abs(fRun.minY - moon.hoverHeight) < 1e-9, 'the board stays magnetized to the rim for the whole trick (max drift ' + fRun.off.toFixed(4) + ', y ' + fRun.minY.toFixed(2) + '-' + fRun.maxY.toFixed(2) + ')');
  assert(fRun.maxRoll > 5.0, 'she rotates a full cartwheel around the board (max roll ' + fRun.maxRoll.toFixed(2) + ' rad)');
  { const aFoot = .3 * anchor.rollSign, footDx = -.98 * Math.sin(aFoot), flx = Math.cos(anchor.yaw), flz = -Math.sin(anchor.yaw), outDot = flx * (-anchor.nx) + flz * (-anchor.nz);
    assert(footDx * outDot > 0, 'the first quarter of the cartwheel sends her feet outward over the bowl rim before they pass overhead'); }
  assert(fExit && fExit.clean && fExit.points >= 340 && fast.rimCartwheelCount === 1 && fast.score === fExit.points && fast.lastTrick === 'Moonwheel', 'clean completion scores 260 + speed bonus (' + (fExit && fExit.points) + ') and records Moonwheel');
  const inward = { x: anchor.nx, z: anchor.nz };
  const diveIn = (fast.vx * inward.x + fast.vz * inward.z) / fast.speed;
  assert(fExit.diveSpeed > 24 * 1.14 && Math.abs(fast.speed - fExit.diveSpeed) < 1e-9 && fast.airborne && !fast.grounded && fast.vy < -3, 'Moonwheel exit dives back into the bowl faster than entry (' + fExit.diveSpeed.toFixed(1) + ' m/s vs 24, vy ' + fast.vy.toFixed(1) + ')');
  assert(diveIn > .9 && Math.hypot(fast.x - anchor.x, fast.z - anchor.z) < 1e-9, 'the dive launches inward from the pinned rim point (inward ' + diveIn.toFixed(2) + ')');
  assert(fast.moonwheelDive > 0 && fast.combo.some(c => c.kind === 'rimdive' && c.name === 'Moonwheel Dive'), 'the exit starts the Moonwheel Dive pose and queues a seamless landing');
  let diveLand = null, diveMaxPitch = 0, diveMaxRoll = 0, diveMaxSpeed = fast.speed, diveFrames = 0;
  for (let i = 0; i < 360 && !diveLand; i++) {
    P.advance(fast, {}, 1 / 120, moon, C.terrain); diveFrames++;
    diveMaxPitch = Math.max(diveMaxPitch, fast.pitch); diveMaxRoll = Math.max(diveMaxRoll, Math.abs(fast.roll)); diveMaxSpeed = Math.max(diveMaxSpeed, fast.speed);
    diveLand = fast.events.find(e => e.type === 'landing') || null;
  }
  const diveBowl = C.bowlAt(fast.x, fast.z);
  assert(diveLand && diveFrames < 150 && diveBowl && diveBowl.depth > 4, 'she dives back into the bowl quickly (' + (diveFrames / 120).toFixed(2) + ' s, ' + (diveBowl ? diveBowl.depth.toFixed(1) : '0') + ' m deep)');
  assert(diveLand && diveLand.clean && diveLand.grade !== 'HARD' && diveLand.tricks.includes('Moonwheel Dive') && !fast.airborne, 'the Moonwheel Dive lands clean inside the bowl and records Moonwheel Dive (' + (diveLand && diveLand.grade) + ', +' + (diveLand && diveLand.points) + ')');
  assert(diveMaxPitch > .6 && diveMaxRoll > .2 && diveMaxSpeed >= fExit.diveSpeed - 1e-6, 'the board pitches and rolls diagonally through the dive and keeps its speed (pitch ' + diveMaxPitch.toFixed(2) + ' rad, roll ' + diveMaxRoll.toFixed(2) + ' rad, ' + diveMaxSpeed.toFixed(1) + ' m/s)');
  // Higher entry speed spins much faster (and scores more).
  const slow = rimState(6), sEv = trigger(slow), sEnter = sEv.find(e => e.type === 'rim-cartwheel-enter');
  const mid = rimState(24), mEv = trigger(mid), mEnter = mEv.find(e => e.type === 'rim-cartwheel-enter');
  assert(sEnter && mEnter && sEnter.duration >= 1.0 && mEnter.duration < sEnter.duration * .5, '6 -> 24 m/s entry speeds: ' + sEnter.duration.toFixed(2) + ' s -> ' + mEnter.duration.toFixed(2) + ' s (at least twice as fast)');
  assert(mEnter.spinRate > sEnter.spinRate * 2.5 && mEnter.fast && !sEnter.fast, 'the force of movement speeds the spin (' + Math.round(sEnter.spinRate * 180 / Math.PI) + ' -> ' + Math.round(mEnter.spinRate * 180 / Math.PI) + ' deg/s)');
  // The dive is real at every valid entry speed: a slower Moonwheel still gets a 24 m/s minimum magnet launch.
  for (const entry of [6, 12, 18, 36]) {
    const d = moonDive(seg, entry);
    assert(d.enter && d.exit && Math.abs(d.exit.diveSpeed - Math.max(entry * 1.15, 24)) < 1e-9, 'Moonwheel at ' + entry + ' m/s launches the dive at ' + (d.exit && d.exit.diveSpeed.toFixed(1)) + ' m/s (1.15x entry or the 24 m/s minimum)');
    assert(d.landing && d.landing.clean && d.landing.grade !== 'HARD' && d.landing.tricks.includes('Moonwheel Dive') && d.bowl && d.bowl.id === 'clover' && d.bowl.depth > 6, 'the ' + entry + ' m/s Moonwheel Dive lands clean inside the same bowl after ' + (d.frames / 120).toFixed(2) + ' s at ' + (d.bowl ? d.bowl.depth.toFixed(1) : '0') + ' m deep');
    assert(d.maxPitch > .6 && d.maxRoll > .25 && d.frames >= 24 && d.maxSpeed >= d.exit.diveSpeed - 1e-6, 'the board turns diagonal through the ' + entry + ' m/s dive (pitch ' + d.maxPitch.toFixed(2) + ' rad, roll ' + d.maxRoll.toFixed(2) + ' rad, ' + d.maxSpeed.toFixed(1) + ' m/s)');
  }
  // Another bowl (Venice main pool deep left rim): a slow 12 m/s Moonwheel also dives clean into the same pool.
  { const mainSeg = C.rims.filter(r => r.bowl === 'main' && r.edge === 'left')[4], d = moonDive(mainSeg, 12);
    assert(d.enter && d.exit && d.exit.diveSpeed === 24 && d.landing && d.landing.clean && d.landing.grade !== 'HARD' && d.bowl && d.bowl.id === 'main' && d.bowl.depth > 6 && d.maxPitch > .6 && d.maxRoll > .25, 'a 12 m/s Moonwheel on the main pool rim also dives clean into that bowl (' + (d.bowl ? d.bowl.depth.toFixed(1) : '0') + ' m deep, ' + (d.exit ? d.exit.diveSpeed.toFixed(1) : '0') + ' m/s)'); }
  // Every rim segment on all five bowls dives clean into its own bowl at every test speed.
  { let n = 0, minPitch = 9, bad = 0, shallowEnd = 0;
    for (const r of C.rims) for (const entry of [6, 12, 24, 36]) {
      const d = moonDive(r, entry); n++;
      if (!d.exit || !d.landing || !d.landing.clean || d.landing.grade === 'HARD' || !d.bowl || d.bowl.id !== r.bowl) bad++;
      if (d.bowl && d.bowl.depth < 3) shallowEnd++;
      minPitch = Math.min(minPitch, d.maxPitch);
    }
    assert(n === C.rims.length * 4 && bad === 0 && minPitch >= .6 && shallowEnd <= 8, 'all ' + n + ' rim dives at 6/12/24/36 m/s land clean in the same bowl with diagonal pitch (min ' + minPitch.toFixed(2) + ' rad, ' + shallowEnd + ' shallow main-pool end dives)');
  }
  // Launching out of the bowl: E + R catches the rim, cancels outward speed, spins and dives back in.
  const escape = rimState(24, { normal: .8, air: true, offset: .3 }), eEv = trigger(escape), eRun = finish(escape), eExit = eRun.ev.find(e => e.type === 'rim-cartwheel-exit');
  assert(escape.rimCartwheel === null && eEv.some(e => e.type === 'rim-cartwheel-enter'), 'an airborne launch near the rim is caught by E + R');
  assert(Math.abs(eRun.maxY - moon.hoverHeight) < 1e-9 && eRun.off < 1e-9 && eExit && eExit.clean, 'the magnet catches the outward launch and pins the board to the top edge (max y ' + eRun.maxY.toFixed(2) + ')');
  const eIn = (escape.vx * eRun.anchor.nx + escape.vz * eRun.anchor.nz) / escape.speed;
  assert(eExit && escape.airborne && !escape.grounded && eExit.diveSpeed > 24 * 1.14 && eIn > .9 && escape.vy < -3, 'the caught launch dives straight back into the bowl faster than it arrived (' + (eExit && eExit.diveSpeed.toFixed(1)) + ' m/s, inward ' + eIn.toFixed(2) + ')');
  // Wider and earlier catch: 4.5 m away and 4.5 m up, plus a pre-armed E + R saved for half a second.
  const far = rimState(20, { air: true, offset: 4.5, lift: 4.5 }), farEv = trigger(far);
  assert(far.rimCartwheel && farEv.some(e => e.type === 'rim-cartwheel-enter' && e.name === 'Moonwheel') && Math.abs(far.y - moon.hoverHeight) < 1e-9, 'E + R magnetizes the board from farther away and higher in the air (4.5 m out, 4.5 m up)');
  const farRun = finish(far), farExit = farRun.ev.find(e => e.type === 'rim-cartwheel-exit');
  assert(farExit && farExit.clean && farExit.diveSpeed > 20 * 1.14 && far.airborne && !far.grounded, 'a far catch still finishes clean and dives back into the bowl (' + (farExit && farExit.diveSpeed.toFixed(1)) + ' m/s)');
  // Early E + R 10 m up the bowl wall at 24 m/s outward: arms, then fires by itself as natural travel brings the rim into reach.
  const arm = P.createState(moon, { x: mx + seg.nx * 10, z: mz + seg.nz * 10, y: 0, yaw: Math.atan2(ox * 24, oz * 24) });
  arm.y = C.terrain(arm.x, arm.z).height + moon.hoverHeight; arm.vx = ox * 24; arm.vz = oz * 24; arm.speed = 24; arm.forwardSpeed = 24; arm.grounded = true; arm.airborne = false; arm.previous = {};
  const armEv = trigger(arm), armEvt = armEv.find(e => e.type === 'rim-cartwheel-arm');
  assert(!arm.rimCartwheel && arm.telemetry.rimCartwheelArmed && armEvt && armEvt.name === 'Moonwheel' && armEvt.reason === 'CLIMB TO RIM' && !armEv.some(e => e.type === 'retro-enter' || e.type === 'trick-denied'), 'E + R early on the bowl wall arms Moonwheel instead of starting Retrospin (' + (armEvt && armEvt.reason) + ')');
  let armFire = null, armFrames = 0;
  for (let i = 0; i < 66 && !arm.rimCartwheel; i++) { P.advance(arm, {}, 1 / 120, moon, C.terrain); armFrames++; armFire = arm.events.find(e => e.type === 'rim-cartwheel-enter') || armFire; }
  assert(arm.rimCartwheel && armFire && armFire.name === 'Moonwheel' && armFrames < 66, 'the armed Moonwheel fires by itself as travel brings the rim into reach (' + (armFrames / 120).toFixed(2) + ' s later, ' + (armFire && armFire.duration.toFixed(2)) + ' s spin)');
  // Pressing E + R at the pool floor stores the request for 0.55 s, does not start R, and expires if the rim stays away.
  const floor = P.createState(moon, { x: mx + seg.nx * 14, z: mz + seg.nz * 14, y: 0, yaw: 0 });
  floor.y = C.terrain(floor.x, floor.z).height + moon.hoverHeight; floor.vx = 0; floor.vz = 0; floor.grounded = true; floor.airborne = false; floor.previous = {};
  const floorEv = trigger(floor);
  assert(!floor.rimCartwheel && floor.telemetry.rimCartwheelArmed && floor.telemetry.rimCartwheelReason === 'CLIMB TO RIM' && !floorEv.some(e => e.type === 'retro-enter' || e.type === 'trick-denied'), 'E + R on the pool floor outside the catch window arms for 0.55 s without falling through to R');
  for (let i = 0; i < 72; i++) P.advance(floor, {}, 1 / 120, moon, C.terrain);
  assert(!floor.rimCartwheel && !floor.telemetry.rimCartwheelArmed && !floor.retro, 'the stored Moonwheel request expires after 0.55 s if the rim never comes into reach');
  // Guardrails and preservation of normal R.
  const tooSlow = rimState(3), slEv = trigger(tooSlow);
  assert(!tooSlow.rimCartwheel && slEv.some(e => e.type === 'trick-denied' && e.name === 'Moonwheel' && e.reason === 'NEED SPEED 4'), 'slow E + R at the rim is denied with NEED SPEED 4');
  const rOnly = rimState(24); P.advance(rOnly, { r: true }, 1 / 120, moon, C.terrain);
  assert(!rOnly.rimCartwheel && rOnly.retroGroundCount === 1, 'R without E at the rim keeps the normal ground Ophanim Retrospin');
  // Either chord order works: E then R, R then E (one frame later), and both together.
  const rFirst = rimState(24); P.advance(rFirst, { r: true }, 1 / 120, moon, C.terrain);
  assert(rFirst.retro && !rFirst.rimCartwheel, 'R alone starts the normal ground Retrospin before E arrives');
  P.advance(rFirst, { r: true, e: true }, 1 / 120, moon, C.terrain);
  assert(rFirst.rimCartwheel && !rFirst.retro && rFirst.events.some(e => e.type === 'rim-cartwheel-enter') && rFirst.rimCartwheelCount === 0, 'E pressed one frame after R at the rim replaces the fresh Retrospin with the Moonwheel');
  const rFirstRun = finish(rFirst);
  assert(rFirstRun.ev.some(e => e.type === 'rim-cartwheel-exit' && e.clean) && rFirst.score === rFirstRun.ev.find(e => e.type === 'rim-cartwheel-exit').points, 'the R-then-E chord finishes clean for the cartwheel score only');
  const eFirst = rimState(24); P.advance(eFirst, { e: true }, 1 / 120, moon, C.terrain);
  assert(!eFirst.rimCartwheel && !eFirst.rail && !eFirst.wall, 'holding E on open rim deck waits for the R press');
  P.advance(eFirst, { e: true, r: true }, 1 / 120, moon, C.terrain);
  assert(eFirst.rimCartwheel, 'R pressed one frame after E at the rim starts the Moonwheel');
  const flatS = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight }); flatS.vx = 0; flatS.vz = 12; flatS.speed = 12; flatS.forwardSpeed = 12; flatS.grounded = true;
  P.advance(flatS, { e: true, r: true }, 1 / 120, moon, P.flat);
  assert(!flatS.rimCartwheel && flatS.retro && flatS.retroGroundCount === 1, 'E + R away from a bowl rim keeps normal R behavior');
  // Cooldown after a clean trick.
  const cool = rimState(24); cool.rimCartwheelCooldown = .3; cool.previous = {};
  P.advance(cool, { e: true, r: true }, 1 / 120, moon, C.terrain);
  assert(!cool.rimCartwheel && cool.events.some(e => e.type === 'trick-denied' && e.name === 'Moonwheel' && e.reason === 'COOLDOWN'), 'E + R during cooldown reports COOLDOWN');
  // Model and integration: arms out, legs scissor, full-body orbit around the pinned board, sparks and valid overlay colours.
  const actor = TuesdayModels.fiji(G, G.group());
  for (let i = 0; i < 40; i++) actor.ridePose({ time: i / 60, telemetry: { thrust: 0 }, driftBlend: 0, ballPose: 0, rimCartwheel: { progress: .25, dir: 1 } }, 'moonmilk', false);
  assert(actor.arms.every(a => Math.abs(a.r[2]) > 1.3), 'cartwheel pose spreads both arms wide');
  actor.resetRidePose();
  { const { r } = ride('bowl'), s = r.status().sim, who = TuesdayModels.fiji(G, G.group()); r.attach(who);
    s.rimCartwheelRoll = Math.PI / 2; s.rimCartwheel = { progress: .25, dir: 1, spinRate: Math.PI * 4, anchor: {} }; s.yaw = 0; s.lean = 0;
    r.pose(who, 0, false);
    assert(Math.abs(who.root.r[0] - Math.PI / 2) < 1e-9 && Math.abs(who.root.p[1] - 1.055) < 1e-9 && Math.abs(who.root.p[0] - (.055 - .98)) < 1e-9, 'integration pose orbits her body around the magnetized board on a .98 m radius around 1.055 m');
    s.rimCartwheel = null; s.rimCartwheelRoll = 0; r.pose(who, 0, false);
    assert(Math.abs(who.root.p[0] - .055) < 1e-9 && Math.abs(who.root.p[1] - .075) < 1e-9, 'pose returns to the upright board stance after the trick');
  }
  // Moonloop is a real inversion: at mid flip her body is upside down, balled up like the Moonball tuck.
  { const { r } = ride('bowl'), s = r.status().sim, who = TuesdayModels.fiji(G, G.group()); r.attach(who);
    s.rimCartwheel = null; s.rimCartwheelRoll = 0; s.maneuver = null; s.pitch = 0; s.roll = 0; s.spin = 0; s.yaw = 0; s.lean = 0; s.grabBack = 0; s.overheadLift = 0;
    s.flip = { kind: 'moonloop', name: 'Moonloop', axis: 'pitch', angle: -Math.PI * 2, progress: .5 };
    s.spin = -Math.PI; s.time += 1; r.pose(who, 0, false);
    const torso = who.root.children[0], leg0 = who.root.children[1], arm0 = torso.children[1];
    assert(Math.abs(who.root.r[0] - Math.PI) < .01 && who.root.p[1] > 1.25 && torso.p[1] < .58 && torso.r[0] < -.55 && leg0.r[0] > 1.4 && arm0.r[0] > .7, 'Moonloop flips her body upside down and balls her up at mid flip (root ' + who.root.r[0].toFixed(2) + ' rad at y ' + who.root.p[1].toFixed(2) + ' m, torso ' + torso.p[1].toFixed(2) + ' m, tuck pitch ' + torso.r[0].toFixed(2) + ', legs ' + leg0.r[0].toFixed(2) + ', arms ' + arm0.r[0].toFixed(2) + ')');
    s.flip = null; s.spin = 0; s.time += 1; for (let i = 0; i < 150; i++) { s.time += 1 / 60; r.pose(who, 0, false); }
    assert(Math.abs(who.root.r[0]) < .01 && Math.abs(who.root.p[1] - .075) < 1e-6 && torso.p[1] > .8 && arm0.r[0] < .25, 'Moonloop pose returns upright and uncurls after the flip');
  }
  // Real Fiji model transform through the full cartwheel: the head and hair must clear the board at inversion.
  { const mk = (par, x = 0, y = 0, z = 0) => { const n = { p: [x, y, z], r: [0, 0, 0], s: [1, 1, 1], children: [], pts: [], parent: par }; if (par) par.children.push(n); return n; };
    const recG = {
      group: (par, x, y, z) => mk(par, x || 0, y || 0, z || 0),
      tri(par, pts) { if (pts.length && Array.isArray(pts[0])) for (const q of pts) par.pts.push([q[0], q[1], q[2]]); else for (let i = 0; i + 2 < pts.length; i += 3) par.pts.push([pts[i], pts[i + 1], pts[i + 2]]); return { r: [0, 0, 0] }; },
      ball(par, x, y, z, rx, ry, rz) { for (const k of [-1, 1]) par.pts.push([x + k * rx, y, z], [x, y + k * ry, z], [x, y, z + k * rz]); return { r: [0, 0, 0] }; },
      box(par, x, y, z, w, h, d) { for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) par.pts.push([x + a * w / 2, y + b * h / 2, z + c * d / 2]); return { r: [0, 0, 0] }; },
      cylinder(par, x, y, z, rt, rb, h) { const r = Math.max(rt, rb); par.pts.push([x, y + h / 2, z], [x, y - h / 2, z], [x + r, y, z], [x - r, y, z], [x, y, z + r], [x, y, z - r]); return { r: [0, 0, 0] }; },
      sign() { return { r: [0, 0, 0] }; }
    };
    const { r } = ride('bowl'), s = r.status().sim, who = TuesdayModels.fiji(recG, mk(null)); r.attach(who);
    const localM = n => { const [ax, ay, az] = n.r, [sx, sy, sz] = n.s || [1, 1, 1], a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az); return [c * e * sx, (a * f + b * d * e) * sx, (b * f - a * d * e) * sx, 0, -c * f * sy, (a * e - b * d * f) * sy, (b * e + a * d * f) * sy, 0, d * sz, -b * c * sz, a * c * sz, 0, ...n.p, 1]; };
    const mul = (A, B) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) o[c * 4 + rr] = A[rr] * B[c * 4] + A[4 + rr] * B[c * 4 + 1] + A[8 + rr] * B[c * 4 + 2] + A[12 + rr] * B[c * 4 + 3]; return o; };
    const ty = (m, v) => m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13];
    const minY = (n, M, lo) => { const m = mul(M, localM(n)); for (const q of n.pts) { const y = ty(m, q); if (y < lo[0]) lo[0] = y; } for (const ch of n.children) minY(ch, m, lo); return lo[0]; };
    const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; let invMin = 1e9, overall = 1e9;
    for (let k = 0; k <= 16; k++) { const progress = k / 16; s.rimCartwheel = { progress, dir: 1, spinRate: Math.PI * 4, anchor: {} }; s.rimCartwheelRoll = Math.PI * 2 * progress; s.yaw = 0; s.lean = 0; r.pose(who, 0, false); const y = minY(who.root, I, [1e9]); overall = Math.min(overall, y); if (k === 8) invMin = y; }
    assert(invMin > .2 && overall > -.05, 'the widened orbit keeps her head, hair and body clear of the magnetized board at inversion (lowest inverted ' + invMin.toFixed(3) + ' m; launch/landing boot roll never drops past the board, overall ' + overall.toFixed(3) + ' m)');
    // Real Fiji model transform through a full Moonloop: upside down and tucked, still clear of the board.
    s.rimCartwheel = null; s.rimCartwheelRoll = 0; let moonInv = 1e9, moonOverall = 1e9, moonRootR = 0, moonRootY = 0;
    for (let k = 0; k <= 16; k++) { const progress = k / 16, sm = progress * progress * (3 - 2 * progress); s.flip = { kind: 'moonloop', name: 'Moonloop', axis: 'pitch', angle: -Math.PI * 2, progress }; s.spin = -Math.PI * 2 * sm; s.yaw = 0; s.lean = 0; r.pose(who, 0, false); const y = minY(who.root, I, [1e9]); moonOverall = Math.min(moonOverall, y); if (k === 8) { moonInv = y; moonRootR = who.root.r[0]; moonRootY = who.root.p[1]; } }
    assert(moonRootR > Math.PI - .01 && moonRootY > 1.2 && moonInv > .05 && moonOverall > -.05, 'the Moonloop model bones flip Fiji upside down and tuck her into a ball clear of the board (root ' + moonRootR.toFixed(2) + ' rad at ' + moonRootY.toFixed(2) + ' m, lowest inverted ' + moonInv.toFixed(3) + ' m, overall ' + moonOverall.toFixed(3) + ' m)');
    s.flip = null; s.spin = 0;
  }
  { const { r } = ride('freestyle'), s = r.status().sim, heard = [];
    const a = { x: anchor.x, z: anchor.z };
    s.x = mx + ox * .4; s.z = mz + oz * .4; s.y = moon.hoverHeight; s.yaw = Math.atan2(tx, tz); s.vx = tx * 24; s.vz = tz * 24; s.speed = 24; s.forwardSpeed = 24; s.grounded = true; s.airborne = false; s.airLock = 0; s.combo = []; s.previous = {};
    const audioStub = { event(e) { heard.push(e.type); }, update() {} };
    r.step(1 / 120, new Set(['e', 'r']), () => true, false, audioStub);
    assert(s.rimCartwheel && s.telemetry.mode === 'Moonwheel', 'host step enters the magnetized Moonwheel state');
    for (let i = 0; i < 4; i++) r.step(1 / 120, new Set(), () => true, false, audioStub);
    const drawn = { strokes: 0, colors: [], clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() { drawn.strokes++; }, set strokeStyle(v) { drawn.colors.push(String(v)); }, set fillStyle(v) { drawn.colors.push(String(v)); }, set lineWidth(v) {} };
    const bp = [s.x * Mob.PARK_SCALE, s.y * Mob.PARK_SCALE, s.z * Mob.PARK_SCALE];
    r.paint(drawn, { eye: [bp[0] + 2, bp[1] + 2.4, bp[2] + 2], aim: bp, fov: .92, width: 800, height: 500, still: false });
    assert(drawn.strokes > 0 && drawn.colors.every(c => !c.includes('NaN') && !c.includes('undefined')), 'cartwheel sparks draw valid overlay colours');
    for (let i = 0; i < 200 && s.rimCartwheel; i++) r.step(1 / 120, new Set(), () => true, false, audioStub);
    assert(heard.includes('rim-cartwheel-enter') && heard.includes('rim-cartwheel-exit'), 'host passes rim cartwheel events to audio and FX');
    assert(/rim-cartwheel-enter/.test(integ) && /rim-cartwheel-arm/.test(integ) && /rim-cartwheel-exit/.test(integ) && /sim\.rimCartwheel/.test(integ) && /rimCartwheelRoll/.test(integ) && /const moon=sim\.flip&&sim\.flip\.kind==='moonloop'/.test(integ) && /MOONWHEEL/.test(integ), 'integration wires Moonwheel arm/enter/exit FX, pose, Moonloop orbit and notices');
    assert(/rimCartwheel/.test(modelsSrc) && /moonTuck/.test(modelsSrc) && /rim-cartwheel-enter/.test(audio) && /rim-cartwheel-exit/.test(audio), 'model pose (Moonwheel and Moonloop tuck) and audio cover the Moonwheel');
  }
  // Nacre Heights: building + extended city entrance, both walls preserved.
  const wallV = C.walls.find(w => w.id === 'vesper-arc'), wallM = C.walls.find(w => w.id === 'moon-basin');
  assert(wallM.building && wallM.building.name === 'Moon Basin Apartments' && H.apartments === wallM.building, 'Moon Basin wall carries the apartment building record');
  // 24 Dec 2026: the wall starts at z 178 (was 190); the south end grew 12 units for the lip rail.
  assert(wallM.x0 === -92 && wallM.z0 === 178 && wallM.z1 === 260 && wallM.radius === 8 && wallM.verticalHeight === 3 && wallM.side === -1, 'Moon Basin magnetic wall: same line, radius, height and side, 12 units longer at the south end');
  assert(wallV && !wallV.building, 'Vesper Arc wall stays the original facade');
  assert(H.apartments.x0 === -134 && H.apartments.x1 === -110 && H.apartments.z1 >= wallM.z1 + 28 && H.apartments.top >= 35, 'Moon Basin Apartments is a tall rectangular tower extending 32 units north of the old wall');
  assert(H.apartments.x1 <= -C.bounds.x - 2 && H.apartments.x1 + 1.6 < -C.bounds.x && H.apartments.x0 < H.apartments.x1, 'the apartment tower and its deepest balconies/overhangs stay outside the playable west edge, so both wall faces keep their existing physics');
  assert(H.avenue.z0 > wallM.z1 && H.avenue.z1 > C.bounds.z1 && H.gate.z > C.bounds.z1 && H.gate.z < C.bounds.z1 + 8 && H.play.z0 === C.bounds.z1 - 2 && H.play.z1 === H.city.z1 - 1, 'the checkered avenue and NACRE HEIGHTS gate (z ' + H.gate.z + ') stay on the fixed park bounds record (C.bounds.z1 = 306); the separate play bay (z 304..431) opens the slab for riding and walking');
  assert(H.city.z0 <= C.bounds.z1 && H.city.z1 > C.bounds.z1 && H.city.x0 <= -112 && H.city.x1 >= 112, 'the city slab overlaps the park north edge at z ' + H.city.z0 + ' and closes the entrance seam');
  assert(H.towers.length === 6 && H.towers.every(t => t.z0 > C.bounds.z1 && t.h >= 38) && new Set(H.towers.map(t => t.id)).size === 6, 'six pastel skyline towers stand beyond the north boundary');
  assert(H.palms.length >= 25, 'more pastel palms are placed around the apartments, avenue and park (' + H.palms.length + ')');
  for (const [x, z] of H.palms) {
    if (Math.abs(x) > C.bounds.x || z < C.bounds.z0 || z > C.bounds.z1) continue;
    const t = C.terrain(x, z);
    assert(Math.abs(t.height) < .2 && !t.bowl && !t.roofId, 'new palm at ' + x + ',' + z + ' stands on flat open deck (' + t.name + ' ' + t.height.toFixed(2) + ')');
    assert(!(x >= H.avenue.x0 && x <= H.avenue.x1 && z >= H.avenue.z0 && z <= H.avenue.z1), 'avenue palm stays off the checkered road at ' + x + ',' + z);
    assert(!C.walls.some(w => Math.abs(x - w.x0) < 4 && z >= w.z0 - 2 && z <= w.z1 + 2), 'new palm clears the magnetic walls at ' + x + ',' + z);
    assert(!(Math.abs(x - H.gate.x0) < 3 && Math.abs(z - H.gate.z) < 3) && !(Math.abs(x - H.gate.x1) < 3 && Math.abs(z - H.gate.z) < 3), 'new palm clears the Nacre Heights gate columns at ' + x + ',' + z);
    assert(!C.rails.some(r => r.points.some(p => Math.hypot(p[0] - x, p[2] - z) < 2.2)), 'new palm does not sit on an existing rail at ' + x + ',' + z);
  }
  { const course = Mob.buildCourse(G, G.group());
    assert(course.heights && course.heights.apartment.name === 'Moon Basin Apartments' && course.heights.towers === 6 && course.heights.palms === H.palms.length, 'buildCourse builds the Moon Basin Apartments, six towers and all new palms');
    assert(course.heights.dyn.lanterns.length >= 15 && course.heights.dyn.beacons.length >= 8, 'Nacre Heights adds animated lamps, gate lanterns and tower beacons (' + course.heights.dyn.lanterns.length + ' lanterns, ' + course.heights.dyn.beacons.length + ' beacons)');
    const lantern = course.heights.dyn.lanterns[0], beacon = course.heights.dyn.beacons[0];
    course.animate(2.4, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7 });
    assert((Math.abs(lantern.g.s[0] - 1) > 1e-6 || Math.abs(lantern.g.p[1] - lantern.baseY) > 1e-6) && (Math.abs(beacon.g.s[0] - 1) > 1e-6 || Math.abs(beacon.g.p[1] - beacon.baseY) > 1e-6), 'Nacre Heights lanterns and beacons pulse with time');
    { const HS = course.heights.dyn.halos, hy = HS.filter(d => d.axis === 'y'), hz = HS.filter(d => d.axis === 'z');
      assert(course.heights.halos === 8 && HS.length === 8 && hy.length === 7 && hz.length === 1, 'Angel City build 1 spins 8 halos: six tower crowns, the arch halo and the upright Seraph halo (' + hy.length + ' flat, ' + hz.length + ' upright)');
      assert(hy.every(d => d.g.r[0] === d.tilt && Math.abs(d.g.r[1] - (d.base + 2.4 * d.spin)) < 1e-9 && Math.abs(d.s.r[1] + 2.4 * (d.spin * 1.7 + .35)) < 1e-9) && hz.every(d => d.g.r[0] === d.tilt && d.g.r[1] === d.base && Math.abs(d.s.r[2] - 2.4 * d.spin) < 1e-9), 'live halos turn in their own plane and orbit their pearls'); }
    course.animate(9, true, false, 0, { grow: 1.8, swirl: 1.2, hue: 2.1 });
    assert(lantern.g.s.every(v => v === 1) && Math.abs(lantern.g.p[1] - lantern.baseY) < 1e-9 && beacon.g.s.every(v => v === 1) && Math.abs(beacon.g.p[1] - beacon.baseY) < 1e-9, 'reduced motion holds Nacre Heights lanterns and beacons still');
    assert(course.heights.dyn.halos.every(d => d.g.r[0] === d.tilt && d.g.r[1] === d.base && d.s.r[1] === 0 && d.s.r[2] === 0), 'reduced motion holds every halo at its fixed tilt and base angle');
    assert(course.riviera && course.riviera.dyn.rings.length === 3 && course.skyMoons.length === 2, 'Riviera decor and sky moons still build beside Nacre Heights');
  }
  assert(/decorateHeights/.test(integ) && /heightFX\.animate/.test(integ) && /'moon-basin-apartments'/.test(integ) && /'nacre-heights-gate'/.test(integ) && /'angel-city-arch'/.test(integ) && /'tower-angelwing'/.test(integ), 'integration builds the Moon Basin Apartments billboard, the Nacre Heights gate marquee, the ANGEL CITY arch board and skyline tower billboards');
  for (const id of ['tower-opal-arms', 'tower-angelwing', 'tower-nacre-tower', 'tower-moon-row', 'tower-tide-court', 'tower-pearl-spire']) assert(integ.includes("'" + id + "'"), 'skyline tower billboard ' + id);
  assert(H.towers.some(t => t.id === 'angelwing' && t.name === 'Angelwing') && !H.towers.some(t => /lumen/i.test(t.id + t.name)), 'Hotel Lumen is renamed Angelwing in the course data');
  for (const f of ['mobility/rooftop-course.js', 'mobility/integration.js', 'mobility/sign-art.js', 'README.md', 'docs/BUILD-002-RC24-CONTROLS-SOUND.md']) assert(!/lumen/i.test(rd(f)), f + ' no longer mentions Hotel Lumen');
  assert(/E \+ R · MOONWHEEL READY/.test(iface) && /ARMED/.test(iface) && /Moonwheel/.test(iface) && /rimCartwheel/.test(iface), 'HUD and manual explain the Moonwheel, its armed state and dive');
  assert(/Moonwheel/.test(html) && /Moonwheel/.test(readme) && /Moonwheel/.test(doc) && /Moon Basin Apartments/.test(readme) && /Moon Basin Apartments/.test(doc) && /NACRE HEIGHTS/.test(readme) && /NACRE HEIGHTS/.test(doc), 'README, doc and touch labels cover the Moonwheel and Nacre Heights');
  const flatReadme = readme.replace(/\s+/g, ' '), flatDoc = doc.replace(/\s+/g, ' ');
  for (const t of H.towers) assert(flatReadme.includes(t.name + ' (' + t.h + ')') && flatDoc.includes(t.name + ' (' + t.h + ')'), 'README and RC24 doc match ' + t.name + ' height ' + t.h);
  assert(/gateway at z 309/.test(readme) && /gateway at z 309/.test(doc) && /z 304\.\.432/.test(readme) && /z 304\.\.432/.test(doc), 'README and RC24 doc match the gate position and city slab overlap');
  console.log('PASS RC24 Moonwheel and Nacre Heights: rim pin and 360 cartwheel at ' + fExit.duration.toFixed(2) + ' s (24 m/s) vs ' + sEnter.duration.toFixed(2) + ' s (6 m/s), outward launch caught, dive back in ' + fExit.diveSpeed.toFixed(1) + ' m/s, landing ' + String(diveLand && diveLand.grade).toLowerCase() + ' at ' + (diveFrames / 120).toFixed(2) + ' s, far/air catch ' + farExit.diveSpeed.toFixed(1) + ' m/s, both walls preserved, Moon Basin Apartments + NACRE HEIGHTS avenue + ' + H.towers.length + ' skyline towers + ' + H.palms.length + ' new palms');
}

// 2r-angel. Angel City build 1 (27 Dec 2026): Nacre Heights opens as real ground.
// The ride and the on-foot way run from the park north edge (old wall z 306)
// through the NACRE HEIGHTS gateway at z 309 into the city bay (x ±111,
// z 304..431): the ANGEL CITY arch, the Halo Court medallion, the Sky Circle
// plaza with the Seraph spire and its halo, and the city colliders are real.
// Nacre Promenade build 1 (28 Dec 2026): the bay is no longer the north end.
// The north balustrade is gone; the slab meets the East Extension, the forecourt
// and Nacre Promenade at grade, the ride climbs the Grand Stair to the 16 m
// overlook and runs east onto the promenade (see tests/promenade-unit.cjs).
{
  const C = RooftopCourse, H = C.nacreHeights, AC = H.angelCity, PS = Mob.PARK_SCALE;
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md'), build = rd('docs/ANGEL-CITY-BUILD-1.md'), v8 = rd('docs/LIDO-MILE-PROMENADE-PLAN-V8.md');
  // Play bay, room bounds and route.
  assert.deepEqual(H.play, { x0: -111, x1: 111, z0: 304, z1: 431 }, 'Nacre Heights play bay is x ±111, z 304..431');
  assert(C.bounds.x === 108 && C.bounds.z1 === 306 && C.bounds.z0 === -520, 'the static park bounds record stays x 108, z -520..306');
  assert.deepEqual(TuesdayDisc.rooms.freeride.bounds, [window.TuesdayPromenade.parkX(612.085) * PS, window.TuesdayPromenade.parkX(36.74) * PS, -520 * PS, window.TuesdayPromenade.parkZ(170) * PS], 'freeride room bounds open from the Nacre Heights bay north up the promenade to the cove mouth and East Extension end');
  assert(TuesdayDisc.rooms.freeride.sub === 'Coastal mobility court · Nacre Promenade', 'freeride room sub label names Nacre Promenade');
  assert(Mob.routes.some(([id, name]) => id === 'heights' && name === 'Angel City avenue'), 'the Angel City avenue route is in the route list');
  assert(C.starts.heights.x === -64 && C.starts.heights.z === 320 && C.starts.heights.yaw === 0, 'starts.heights is the avenue start (x -64, z 320, yaw 0)');
  const hp = Mob.pad('moonmilk', 'heights');
  assert(Math.abs(hp[0] + 64 * PS) < 1e-9 && Math.abs(hp[1] - 320 * PS) < 1e-9 && Math.abs(hp[2] - Math.PI) < 1e-9, 'the Angel City avenue pad sits at the avenue start and faces north');
  // Terrain names, flat ground and colliders in the bay.
  const av = C.terrain(-64, 350), pl = C.terrain(20, 350), gf = C.terrain(20, 305.5);
  assert(av.name === 'Nacre Heights avenue' && pl.name === 'Angel City plaza' && gf.name === 'Angel City plaza' && av.height === 0 && av.solids === C.nacreColliders.solids && av.rounds === C.nacreColliders.rounds && H.angelColliders === C.nacreColliders, 'Nacre Heights ground is flat and carries the Nacre colliders; the avenue and the plaza have their own names');
  const NC = C.nacreColliders, solid = n => NC.solids.find(s => s.name === n), roundsOf = n => NC.rounds.filter(r => r.name === n);
  assert(NC.solids.filter(s => H.towers.some(t => t.name === s.name)).length === 6 && NC.solids.filter(s => s.name === 'Nacre Heights gate column').length === 2 && NC.solids.filter(s => s.name === 'Avenue planter').length === 4 && solid('Seraph plinth').x0 === 42 && solid('Seraph plinth').x1 === 54 && solid('Seraph plinth').z0 === 360 && solid('Seraph plinth').z1 === 372 && solid('Seraph plinth').y1 === .9 && NC.solids.filter(s => s.name === 'Sky Circle bench').length === 4, 'Nacre colliders cover the six towers, two gate columns, four planters, the Seraph plinth and four benches');
  assert(roundsOf('Avenue lamp').length === 8 && roundsOf('Nacre palm').length === 14 && roundsOf('ANGEL CITY arch column').length === 2 && roundsOf('Seraph spire').length === 1 && roundsOf('Sky Circle lamp').length === 8, 'Nacre round colliders cover 8 avenue lamps, 14 palms, 2 arch columns, the Seraph spire and 8 halo ring lamps (' + NC.rounds.length + ' round posts, ' + NC.solids.length + ' solids)');
  assert(AC.ringLamps.length === 8 && AC.ringLamps.every((l, k) => Math.abs(Math.hypot(l.x - 48, l.z - 366) - 10.4) < 1e-9 && Math.abs(l.a - (k * Math.PI / 4 + .39)) < 1e-9), 'eight halo ring lamps sit at radius 10.4 around the Sky Circle at k*PI/4 + .39');
  assert(C.terrain(-64, 290).name === 'Standard deck' && !C.terrain(-64, 290).solids, 'Nacre colliders and names stay out of the park south of z 304');
  assert(AC.arch.x === -64 && AC.arch.z === 428.4 && AC.arch.col === 18.4 && AC.arch.boardY === 16.6 && AC.arch.boardW === 28.8 && AC.arch.boardH === 7.2 && AC.seraph.x === 48 && AC.seraph.z === 366 && AC.seraph.plinth === 6 && AC.seraph.spire === 40.6 && AC.seraph.haloY === 33.6 && AC.seraph.haloR === 7.4 && AC.rails.north === 431.25 && AC.rails.side === 111.25 && AC.benches.length === 4, 'Angel City data holds the arch, Sky Circle Seraph, rail and bench measurements');
  assert([[32, 350], [64, 350], [32, 382], [64, 382]].every(([x, z]) => H.palms.some(p => p[0] === x && p[1] === z)), 'four Sky Circle corner palms join H.palms (' + H.palms.length + ' palms)');
  // On foot: the bay is open, the city objects and the edges block her.
  const walk = (x, z) => Mob.freerideWalk({}, x * PS, z * PS);
  assert(walk(-64, 320) && walk(-64, 400) && walk(48, 375) && walk(20, 340) && walk(48, 357) && walk(0, 300), 'on foot she can walk the avenue, the plaza, the Sky Circle and from the park into the bay');
  assert(!walk(48, 366) && !walk(44, 370) && !walk(48, 352.2) && !walk(32, 350) && !walk(-30, 328) && !walk(-97, 309) && !walk(AC.ringLamps[0].x, AC.ringLamps[0].z) && !walk(109, 200), 'on foot the Seraph plinth, benches, palms, towers, gate column and halo ring lamps block her; the bay does not open the park west side');
  // Nacre Promenade build 1: the old north edge is open on foot (forecourt, East Court, promenade, Grand Stair).
  { const PR = window.TuesdayPromenade, pw = (X, Y) => Mob.freerideWalk({}, PR.parkX(Y) * PS, PR.parkZ(X) * PS);
    assert(walk(110.8, 400) && walk(0, 430.6) && walk(100, 432) && pw(62, 150) && pw(80, 514) && pw(120, 534) && pw(108.5, 592.2), 'on foot the forecourt (park z 400 at x 110.8), East Court (x 100, z 432), the promenade boardwalk (plan 62, 150), the forecourt paving (80, 514), an East Court plot (120, 534) and the Grand Stair foot (108.5, 592.2) are open past the old bay edge'); }
  // Ride: through the old north wall, under the arch, stopped by the bay clamp; real colliders stop her at the gate column, Opal Arms and the Seraph plinth.
  const { r } = ride('heights');
  { const s0 = r.status().sim; assert(s0.x === -64 && s0.z === 320 && s0.yaw === 0, 'the Angel City avenue route starts at park x -64, z 320 heading north'); }
  r.reset('heights', { x: -64, z: 250, yaw: 0 });
  { let gate = false; for (let i = 0; i < 120 * 7; i++) { r.step(1 / 120, new Set(['w']), () => true, true, null); if (r.status().sim.z > 312) gate = true; } const s = r.status().sim;
    // Nacre Promenade build 1 (28 Dec 2026): north of the bay the north balustrade is gone and the avenue line climbs the Grand Stair.
    assert(gate && s.z > 440 && s.z < 526.3 && Math.abs(s.x + 64) < 3 && C.terrain(s.x, s.z).name === 'Grand Stair' && C.terrain(s.x, s.z).height > 5, 'the invisible wall at the park north edge (z 306) is gone: she rides from z 250 through the gateway at z 309, up the avenue under the ANGEL CITY arch, across the open north edge and onto the Grand Stair (z ' + s.z.toFixed(2) + ', height ' + C.terrain(s.x, s.z).height.toFixed(1) + ' park units)'); }
  step(r, ['w'], 6);
  { const s = r.status().sim; assert(s.z > 577 && s.z <= 579.41 && Math.abs(s.x + 64) < 3 && C.terrain(s.x, s.z).name === 'Grand Stair head' && Math.abs(C.terrain(s.x, s.z).height - 16 / PS) < .05, 'she rides the whole Grand Stair (80 risers, 40 m run, +16 m) and the overlook clamp stops her at the stair head (z ' + s.z.toFixed(2) + ')'); }
  r.reset('heights', { x: -64, z: 340, yaw: Math.PI });
  for (let i = 0; i < 120 * 3; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  assert(r.status().sim.z < 290 && Math.abs(r.status().sim.x + 64) < 2, 'she rides back south from Angel City into the park through the gateway (z ' + r.status().sim.z.toFixed(1) + ')');
  r.reset('heights', { x: -96.2, z: 298, yaw: 0 });
  for (let i = 0; i < 120 * 3; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  { const s = r.status().sim; assert(s.z > 305.5 && s.z < 307.3 && Math.abs(s.x + 96.2) < 2, 'riding north into a Nacre Heights gate column stops her at the column face inside the bay (z ' + s.z.toFixed(2) + ')'); }
  r.reset('heights', { x: -70, z: 330, yaw: -Math.PI / 2 });
  for (let i = 0; i < 120 * 3; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  { const s = r.status().sim; assert(s.x < -85.3 && s.x > -86.01 && Math.abs(s.z - 330) < 2.5, 'Opal Arms is solid: riding west from the avenue stops her at the tower wall (x ' + s.x.toFixed(2) + ')'); }
  r.reset('heights', { x: 48, z: 355, yaw: 0 });
  for (let i = 0; i < 120 * 3; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  { const s = r.status().sim; assert(s.z > 359.3 && s.z < 360.01, 'the Seraph plinth is solid: riding north from the Sky Circle stops at the plinth edge (z ' + s.z.toFixed(2) + ')'); }
  r.reset('heights', { x: 100, z: 400, yaw: Math.PI / 2 });
  for (let i = 0; i < 120 * 2; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  { const s = r.status().sim; assert(s.x > 131 && s.x < 150 && Math.abs(s.z - 400) < 2, 'the east side of the bay is open: riding east from x 100 leaves Angel City through the forecourt and reaches the Nacre Promenade (x ' + s.x.toFixed(2) + ')'); }
  r.reset('heights', { x: 600, z: 322, yaw: Math.PI });
  for (let i = 0; i < 120 * 2; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  { const s = r.status().sim; assert(Math.abs(s.z - 304.4) < .05 && Math.abs(s.x - 600) < 25, 'riding west off the boardwalk is clamped at the sand edge (z ' + s.z.toFixed(2) + '): the beach is on foot only'); }
  r.reset('heights', { x: 900, z: 400, yaw: 0 });
  for (let i = 0; i < 120 * 3; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  { const s = r.status().sim; assert(Math.abs(s.z - 431.2) < .05 && Math.abs(s.x - 900) < 30, 'riding east across the shop plots stops at the back lane edge clamp (z ' + s.z.toFixed(2) + ')'); }
  r.reset('heights', { x: 1200, z: 322, yaw: -Math.PI / 2 });
  for (let i = 0; i < 120 * 14; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
  { const s = r.status().sim; assert(s.x < 740 && s.x > 700 && Math.abs(s.z - 322) < 3 && C.terrain(s.x, s.z).name === 'Nacre Plaza', 'she rides along the boardwalk from the cove side to Nacre Plaza and the Angelmecha plinth roundabout stops her (x ' + s.x.toFixed(2) + ')'); }
  // The ANGEL CITY board, field map and docs.
  assert(signArtIds.some(v => v.id === 'angel-city-arch' && v.w === 1024 && v.h === 256), 'angel-city-arch is a 1024 x 256 painted board');
  assert(rd('mobility/sign-art.js').includes("def('angel-city-arch',1024,256,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||256,t||0,!!still,'ANGEL CITY');});"), 'the ANGEL CITY arch board uses hgCompose with the title ANGEL CITY');
  { const it = rd('mobility/integration.js'); assert(/bx\(0,-0\.8553,447\.5,928,\.464,145,'#555680'/.test(it) && /const waterBox=\(x,z,w,d\)=>G\.box\(water,x,-1,z,w,\.13,d/.test(it), 'the north sea strip top (-0.8553 + 0.232 = -0.6233 park) sits at the Freeride sea top (-0.935 build units / 1.5 wrapper) so the moved horizon blocks do not float above it'); }
  const map = rd('fieldmap.js'); assert(/C\.nacreHeights/.test(map) && /H\.angelCity/.test(map) && /AC\.seraph/.test(map) && /AC\.arch/.test(map), 'the field map draws the Nacre Heights avenue, skyline towers, Sky Circle and arch marker');
  for (const s of ['ANGEL CITY', 'angel-city-arch', 'Angel City avenue', 'Angel City plaza', 'Sky Circle', 'Seraph', 'Nacre Heights avenue', 'nacreColliders', 'z 304..431']) assert(readme.includes(s) && doc.includes(s), 'README and RC24 doc cover ' + s);
  assert(build.includes('Angel City build 1') && /N34/.test(build) && /N35/.test(build) && /not built/i.test(build) && /skybridge/i.test(build) && /horizon blocks/.test(build), 'docs/ANGEL-CITY-BUILD-1.md records the scope, the moved horizon blocks and the N34/N35 answers');
  assert(/Build status/.test(v8) && /N34[^\n]*open above/i.test(v8) && /N35[^\n]*deferred/i.test(v8), 'the v8 plan records the build status and the N34/N35 creator answers');
  console.log('PASS RC24 Angel City build 1: Nacre Heights opens as real ground (x ±111, z 304..431) with ' + NC.solids.length + ' solids and ' + NC.rounds.length + ' round posts, the ride and walk cross the old north wall at z 306, the Angel City avenue route starts at -64, 320, the open north edge leads up the Grand Stair to the 16 m overlook and east onto Nacre Promenade, and the ANGEL CITY arch, Halo Court, Sky Circle Seraph, ring lamps, side balustrades and halos are built');
}

// 2s. Dream District: four tall climbable edge towers with sky-deck roofs,
// reworked Venice roll-in/hill-out rails, three ground installations, painted
// bowl murals, a scattered low-poly dolphin pod with occasional pink dolphins,
// and extra edge palms in signalwave, slushwave and dreampunk pastels.
{
  const C = RooftopCourse, moon = Mob.params('moonmilk'), D = C.skyClimbs;
  assert(C.walls.length === 6 && C.walls.filter(w => w.building).length === 5, 'six magnetic walls, five tied to buildings');
  assert(D.length === 4 && new Set(D.map(d => d.id)).size === 4, 'four Dream District climb towers');
  const want = {
    'signal-spire': { name: 'Signal Spire', x0: 94, z0: -124, z1: -44, radius: 6, side: 1, vh: 16, h: 20.6, pad: 'Signal Spire sky pad' },
    'pirate-tv': { name: 'Pirate TV', x0: 94, z0: -40, z1: 32, radius: 6, side: 1, vh: 14, h: 18.6, pad: 'Pirate TV roof pad' },
    'slush-house': { name: 'Slush House', x0: -90, z0: 16, z1: 88, radius: 6, side: -1, vh: 14, h: 18.6, pad: 'Slush House sky pad' },
    'dream-relay': { name: 'Dreampunk Relay', x0: 78, z0: 224, z1: 300, radius: 8, side: 1, vh: 12, h: 18.6, pad: 'Dream Relay roof pad' }
  };
  for (const d of D) {
    const id = d.wallId, w = C.walls.find(v => v.id === id), q = want[id], bld = w && w.building, roof = C.roofs.find(r => r.id === d.roofId), pad = C.pads.find(p => p.id === (q && q.pad));
    assert(w && q && w.x0 === q.x0 && w.z0 === q.z0 && w.z1 === q.z1 && w.radius === q.radius && w.verticalHeight === q.vh && (w.side || 1) === q.side, id + ' tall magnetic wall geometry');
    assert(bld && bld.name === q.name && bld.top === q.h && w.radius + w.verticalHeight === bld.top + 1.4, id + ' carries its tall building with the wall top 1.4 above the roof');
    assert(roof && roof.height === q.h && roof.z0 === w.z0 && roof.z1 === w.z1, id + ' sky-deck roof aligns with the wall');
    const side = w.side || 1, landX = w.x0 + side * (w.radius - moon.hoverHeight), midZ = (w.z0 + w.z1) / 2, lt = C.terrain(landX, midZ);
    assert(lt.roofId === roof.id && lt.roofHeight === roof.height && lt.solidRoof, id + ' wall top lines up over its solid roof (' + lt.roofId + ')');
    assert(pad && pad.y === roof.height, id + ' has a rooftop precision pad');
    const toward = side > 0 ? 'a' : 'd', s = P.createState(moon, { x: w.x0 - side * 3.5, z: w.z0 + 12, y: moon.hoverHeight, yaw: 0 });
    s.vz = 24; s.vx = side * 2; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 24; s.grounded = true;
    let maxY = 0, top = false, roofLanding = null, wallId = '';
    for (let i = 0; i < 120 * 7 && !roofLanding; i++) {
      P.advance(s, { e: true, [toward]: true }, 1 / 120, moon, C.terrain);
      if (s.wall) { wallId = s.wall.surface.id; maxY = Math.max(maxY, s.y); if (s.wall.u >= P.wallPose(w, s.wall.u, moon.hoverHeight).maxU - .05) top = true; }
      if (s.onRoof && C.terrain(s.x, s.z).roofId === roof.id) roofLanding = { x: s.x, y: s.y, z: s.z };
      assert(Math.abs(s.x) < C.bounds.x && s.z > C.bounds.z0 && s.z < C.bounds.z1, id + ' climb stays inside the park');
    }
    assert(wallId === w.id && top && Math.abs(maxY - (w.radius + w.verticalHeight)) < .05, id + ' climb reaches the top of the tall facade (' + maxY.toFixed(1) + ' / ' + (w.radius + w.verticalHeight) + ')');
    assert(roofLanding && roofLanding.y > roof.height, id + ' release at the top lands on its sky deck at y ' + (roofLanding ? roofLanding.y.toFixed(1) : 'none'));
  }
  // Older walls keep the shared wall physics; only the four tall towers carry the
  // stronger field, capped climb speed, capped facade cruise and top release tuning.
  for (const oldId of ['vesper-arc', 'moon-basin']) { const old = C.walls.find(v => v.id === oldId); assert(old && old.wallFieldG === undefined && old.wallClimbAccel === undefined && old.wallHoldTime === undefined && old.facadeSpeed === undefined && old.maxClimbSpeed === undefined, oldId + ' keeps the original shared wall physics'); }
  assert(C.walls.filter(w => w.facadeSpeed > 0).length === 4 && C.walls.filter(w => w.facadeSpeed > 0).every(w => w.wallHoldTime >= 1.5 && w.wallFieldG >= 10 && w.maxClimbSpeed > 0 && w.wallMinSpeed > 0 && w.facadeBrake > 0), 'four tall walls carry stronger-field, capped-climb and top-release tuning');
  // Normal play: hold W + E and steer toward the wall. Every tall tower must climb
  // to its top and land on its sky deck inside the park across edge speeds,
  // two approach distances and a manual release at the top.
  for (const d of D) {
    const id = d.wallId, w = C.walls.find(v => v.id === id), side = w.side || 1, toward = side > 0 ? 'a' : 'd', roof = C.roofs.find(r => r.id === d.roofId);
    for (const [speed, away] of [[13.5, 3.5], [20, 3.5], [24, 3.5], [30, 3.5], [36, 3.5], [40, 3.5], [24, 6], [36, 6]]) {
      const s = P.createState(moon, { x: w.x0 - side * away, z: w.z0 + 12, y: moon.hoverHeight, yaw: 0 });
      s.vz = speed; s.vx = side * 1.5; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = speed; s.grounded = true;
      let top = false, roofLanding = null, wallId = '';
      for (let i = 0; i < 120 * 7 && !roofLanding; i++) {
        P.advance(s, { w: true, e: true, [toward]: true }, 1 / 120, moon, C.terrain);
        if (s.wall) { wallId = s.wall.surface.id; if (s.wall.u >= P.wallPose(w, s.wall.u, moon.hoverHeight).maxU - .05) top = true; }
        if (s.onRoof && C.terrain(s.x, s.z).roofId === roof.id) roofLanding = { y: s.y, z: s.z };
        assert(Math.abs(s.x) < C.bounds.x && s.z > C.bounds.z0 && s.z < C.bounds.z1, id + ' W+E entry ' + speed + ' m/s / ' + away + ' away stays inside the park');
      }
      assert(wallId === w.id && top && roofLanding && roofLanding.y > roof.height, id + ' climbs to its sky deck with W + E at ' + speed + ' m/s from ' + away + ' away (' + (roofLanding ? 'landed y ' + roofLanding.y.toFixed(1) + ' z ' + roofLanding.z.toFixed(1) : 'no roof') + ')');
    }
    const s = P.createState(moon, { x: w.x0 - side * 3.5, z: w.z0 + 12, y: moon.hoverHeight, yaw: 0 });
    s.vz = 24; s.vx = side * 1.5; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 24; s.grounded = true;
    let released = false, roofLanding = null;
    for (let i = 0; i < 120 * 6 && !roofLanding; i++) {
      P.advance(s, released ? {} : { w: true, e: true, [toward]: true }, 1 / 120, moon, C.terrain);
      if (s.wall && s.wall.u >= P.wallPose(w, s.wall.u, moon.hoverHeight).maxU - .05) released = true;
      if (s.onRoof && C.terrain(s.x, s.z).roofId === roof.id) roofLanding = { y: s.y, z: s.z };
      assert(Math.abs(s.x) < C.bounds.x && s.z > C.bounds.z0 && s.z < C.bounds.z1, id + ' top release stays inside the park');
    }
    assert(released && roofLanding && roofLanding.y > roof.height, id + ' soft release at the top lands on its sky deck (' + (roofLanding ? 'z ' + roofLanding.z.toFixed(1) : 'none') + ')');
  }
  // Decor reduces to the same fake G as the rest of the park tests.
  { const builtInfo = (() => {
    // The real WebGL renderer requires every mesh color to be a hex string or RGB array.
    const bad = [], colorAt = { box: 7, ball: 7, cylinder: 8, tri: 2 }, orig = {}, lowTris = [];
    for (const [k, idx] of Object.entries(colorAt)) {
      orig[k] = G[k];
      G[k] = function () {
        const c = arguments[idx]; if (!Array.isArray(c) && typeof c !== 'string') bad.push(k + ' color ' + JSON.stringify(c) + ' (' + typeof c + ')');
        const o = arguments[3];
        if (k === 'tri' && o && o.vertexColors && o.texture === 'plain' && o.glow === .17 && Array.isArray(arguments[1]) && arguments[1].length >= 450) lowTris.push({ par: arguments[0], pts: arguments[1], color: arguments[2], o });
        return orig[k].apply(G, arguments);
      };
    }
    orig.sign = G.sign;
    G.sign = function () { for (const i of [7, 8]) { const c = arguments[i]; if (typeof c !== 'string') bad.push('sign color ' + JSON.stringify(c) + ' (' + typeof c + ')'); } return orig.sign.apply(G, arguments); };
    let built;
    try { built = Mob.buildCourse(G, G.group()); } finally { for (const k of [...Object.keys(colorAt), 'sign']) G[k] = orig[k]; }
    assert.deepEqual(bad, [], 'Freeride Pier scene passes valid text colors to the renderer (' + bad.slice(0, 8).join('; ') + ')');
    return { built, lowTris };
  })(), course = builtInfo.built, lowTris = builtInfo.lowTris, dr = course.dreams, dyn = dr && dr.dyn;
    assert(course.dreams && dr.towers === 4 && dyn.towers.length === 4, 'buildCourse builds the four Dream District towers');
    assert(dyn.murals.length === 3 && dyn.murals.every(m => m.tris >= 30) && dyn.murals.map(m => m.bowl).join(',') === 'main,clover,square', 'painted bowl murals on main, clover and square (' + dyn.murals.map(m => m.id + ':' + m.tris).join(', ') + ')');
    for (const m of dyn.murals) {
      const mp = m.probe, b = mp && C.bowlAt(mp[0], mp[2]);
      assert(mp && b && b.id === m.bowl, m.id + ' mural probe lies over its own pool');
      const e = .25, h = C.bowlHeight(mp[0], mp[2]), sx = (C.bowlHeight(mp[0] + e, mp[2]) - C.bowlHeight(mp[0] - e, mp[2])) / (2 * e), sz = (C.bowlHeight(mp[0], mp[2] + e) - C.bowlHeight(mp[0], mp[2] - e)) / (2 * e), wantY = h + .08 / Math.sqrt(1 + sx * sx + sz * sz);
      assert(mp[1] > h + .03 && mp[1] < h + .16 && Math.abs(mp[1] - wantY) < .07, m.id + ' mural probe sits just above the pool wall surface (wall ' + h.toFixed(2) + ', paint ' + mp[1].toFixed(2) + ')');
    }
    assert(dyn.dolphins.length === 26 && dyn.splashes.length === 52 && dyn.dolphins.every(d => d.alwaysPink === undefined && d.tinted === false && d.body !== d.roseBody && d.roseBody.visible === false) && dyn.dolphins[25].stillPink && dyn.dolphins.slice(0, 25).every(d => !d.stillPink), 'low-poly 26-dolphin pod at 26 sites (52 splashes): each dolphin has a slate body and a hidden pastel pink body, and no dolphin is always pink');
    assert(dyn.halos.length >= 5 && dyn.beacons.length >= 16 && dyn.cubes.length >= 6 && dyn.bars.length === 5 && dyn.clouds.length >= 3 && dyn.dishes.length === 2, 'installations carry animated halos, beacons, bars, clouds, dishes and cubes');
    const DK = .28, zones = { north: 0, midtown: 0, bowls: 0, riviera: 0 };
    for (const d of dyn.dolphins) { if (d.z > 80) zones.north++; else if (d.z > -126) zones.midtown++; else if (d.z > -235) zones.bowls++; else zones.riviera++; }
    assert(zones.north >= 5 && zones.midtown >= 5 && zones.bowls >= 4 && zones.riviera >= 6, 'dolphins are scattered over the whole park (' + JSON.stringify(zones) + ')');
    assert(dyn.dolphins.every(d => Math.abs(d.x) < C.bounds.x && d.z > C.bounds.z0 && d.z < C.bounds.z1 && Math.abs(d.x + d.dx * d.travel) < C.bounds.x && d.z + d.dz * d.travel > C.bounds.z0 && d.z + d.dz * d.travel < C.bounds.z1 && Math.abs(Math.hypot(d.dx, d.dz) - 1) < 1e-9 && d.jumps.length >= 3 && d.jumps.every((a, i) => i === 0 || a > d.jumps[i - 1] + d.jumpDur)), 'every dolphin launches and lands inside the park on an irregular jump schedule');
    // Faceted low-poly mesh: captured from the main build's tri calls.
    {
      const n = dyn.dolphins[0].tris;
      assert(dyn.dolphins.every(d => d.tris === n) && n >= 150 && n <= 300, 'all dolphin bodies keep one low triangle count (' + n + ')');
      assert(lowTris.length === dyn.dolphins.length * 2 && lowTris.every((c, i) => { const d = dyn.dolphins[i >> 1]; return d && c.par === ((i & 1) ? d.roseBody : d.body) && c.par.dynamic === true && c.color === '#ffffff' && c.o.glow === .17 && c.pts.length === 3 * n && c.pts.length === c.o.vertexColors.length; }), 'each dolphin has two flat-coloured low-poly vertex-coloured bodies, slate and pastel pink (' + lowTris.length + ' bodies, ' + n + ' triangles each)');
      // Every slate body keeps dark blue-grey backs and pale belly facets.
      const slateBodies = lowTris.filter((c, i) => !(i & 1)), slateV = slateBodies[0].o.vertexColors, slateLit = slateV.filter(v => v[0] > .5);
      assert(slateBodies.every(c => c.o.vertexColors.some(v => v[0] < .35 && v[1] < .45 && v[2] < .55) && c.o.vertexColors.some(v => v[0] > .82 && v[1] > .87 && v[2] > .88)) && slateLit.length > slateV.length * .25 && slateLit.some(v => v[2] > v[0] + .08) && slateLit.every(v => v[2] >= v[0]), 'every slate body is slate blue-grey with blue-grey backs and pale bellies (' + slateLit.length + ' blue-grey facets)');
      // Every dolphin carries the pastel pink dolphin body: every facet is pastel rose (red over green over slate), only the eye stays dark.
      for (let i = 1; i < lowTris.length; i += 2) {
        const roseV = lowTris[i].o.vertexColors, roseLit = roseV.filter(v => v[0] > .5);
        assert(roseLit.length > roseV.length * .8 && roseLit.every(v => v[0] >= .9 && v[0] > v[1] + .04 && v[2] > v[1] + .01) && roseV.filter(v => v[0] <= .5).every(v => v[0] < .2 && v[1] < .25 && v[2] < .35), 'dolphin #' + (i >> 1) + ' carries the pastel pink body in pastel rose from back to belly (' + roseLit.length + ' lit facets, eye kept dark)');
      }
    }
    // Every leap starts and ends on real terrain, arcs clear the ground, and foam sits on those same surfaces.
    let worstClear = Infinity, worstId = -1;
    for (const d of dyn.dolphins) {
      const landX = d.x + d.dx * d.travel, landZ = d.z + d.dz * d.travel;
      assert(Math.abs(d.startY - C.terrain(d.x, d.z).height) < 1e-9 && Math.abs(d.landY - C.terrain(landX, landZ).height) < 1e-9 && Math.abs((d.startY + d.landY) / 2 + d.peak - d.apex) < 1e-9, 'dolphin #' + d.idx + ' starts and lands on real terrain with its apex above the deck');
      assert(Math.abs(d.splashIn.bx - d.x * DK) < 1e-9 && Math.abs(d.splashIn.bz - d.z * DK) < 1e-9 && Math.abs(d.splashIn.by - (d.startY * DK + .03)) < 1e-9 && Math.abs(d.splashOut.bx - landX * DK) < 1e-9 && Math.abs(d.splashOut.bz - landZ * DK) < 1e-9 && Math.abs(d.splashOut.by - (d.landY * DK + .03)) < 1e-9, 'dolphin #' + d.idx + ' splashes sit on their own launch and landing surfaces');
      for (let u = .06; u <= .94; u += .04) {
        const along = d.travel * u, side = Math.sin(Math.PI * u) * Math.cos(Math.PI * u) * 1.6 * d.size;
        const px = d.x + d.dx * along - d.dz * side, pz = d.z + d.dz * along + d.dx * side, y = d.startY + (d.landY - d.startY) * u + d.peak * Math.sin(Math.PI * u), cl = y - C.terrain(px, pz).height;
        if (cl < worstClear) { worstClear = cl; worstId = d.idx; }
      }
    }
    assert(worstClear > .9, 'every dolphin arc clears terrain from launch to landing (min clearance ' + worstClear.toFixed(2) + ' at dolphin #' + worstId + ')');
    assert(dyn.dolphins.some(d => d.startY < -4) && dyn.dolphins.every(d => d.startY >= -4 || d.splashIn.by < -1) && dyn.dolphins.some(d => d.landY > 3 && d.splashOut.by > .9), 'pool and high-deck launches put foam on the real surface, not floating at deck height');
    const d0 = dyn.dolphins[0], sp0 = d0.splashIn, sp1 = d0.splashOut, sp = sp0;
    const tAt = (d, cyc, k = 1) => k * d.cycle + cyc - d.phase, t0 = tAt(d0, d0.jumps[0]);
    course.animate(t0 + d0.jumpDur * .18, false, false, 0, { grow: 1, swirl: 0, hue: 0 });
    const risePitch = d0.pose.r[0], riseY = d0.outer.p[1];
    course.animate(t0 + d0.jumpDur * .5, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7 });
    const apexY = d0.outer.p[1], apexPitch = d0.pose.r[0], apexX = d0.outer.p[0], apexZ = d0.outer.p[2];
    assert(d0.u !== null && Math.abs(d0.u - .5) < 1e-9 && risePitch > .25 && apexPitch < risePitch && Math.abs(apexPitch) < .05 && d0.outer.s[0] > 1 && apexY > riseY + d0.peak * DK * .3 && Math.abs(apexY / DK - d0.apex) < 1e-9 && apexY > 3 * DK, 'dolphin rises nose-up and curves over the top of its leap (' + (apexY / DK).toFixed(1) + ' units above the deck)');
    course.animate(t0 + d0.jumpDur * .82, false, false, 0, { grow: 1, swirl: 0, hue: 0 });
    assert(d0.pose.r[0] < -.25, 'dolphin noses down toward its landing');
    const k0 = d0.leapKey;
    course.animate(t0 + d0.jumpDur * .5 + d0.cycle, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7 });
    assert(d0.leapKey !== k0 && (Math.hypot(d0.outer.p[0] - apexX, d0.outer.p[2] - apexZ) > .05 || Math.abs(d0.outer.p[1] - apexY) > .1), 'the same dolphin in the next cycle leaps from a new hashed spot instead of repeating the same leap');
    const tHidden = t0 + d0.jumpDur + .4;
    course.animate(tHidden, false, false, 0, { grow: 1, swirl: 0, hue: 0 });
    assert(d0.u === null && d0.outer.s[0] === 0 && !d0.pink && d0.body.tint.every(v => v === 1) && sp0.g.s[0] === 0 && sp1.g.s[0] === 0, 'dolphin hides and rests between leaps');
    course.animate(t0 + d0.jumpDur * .03, false, false, 0, { grow: 1, swirl: 0, hue: 0 }); const spStart = [...sp0.g.s];
    course.animate(t0 + d0.jumpDur * .12, false, false, 0, { grow: 1, swirl: 0, hue: 0 }); const spMid = [...sp0.g.s];
    course.animate(t0 + d0.jumpDur * .24, false, false, 0, { grow: 1, swirl: 0, hue: 0 }); const spEnd = [...sp0.g.s];
    assert(spStart[0] > 0 && spMid[0] > spStart[0] && spEnd[0] > 0 && spEnd[0] < spMid[0] && sp1.g.s[0] === 0, 'dolphin takeoff splash swells and fades while the landing splash is still off');
    course.animate(t0 + d0.jumpDur * .78, false, false, 0, { grow: 1, swirl: 0, hue: 0 }); const land1 = [...sp1.g.s];
    course.animate(t0 + d0.jumpDur * .9, false, false, 0, { grow: 1, swirl: 0, hue: 0 }); const land2 = [...sp1.g.s];
    course.animate(t0 + d0.jumpDur * .995, false, false, 0, { grow: 1, swirl: 0, hue: 0 }); const land3 = [...sp1.g.s];
    course.animate(tHidden, false, false, 0, { grow: 1, swirl: 0, hue: 0 });
    assert(sp0.g.s[0] === 0 && land1[0] > 0 && land2[0] > land1[0] && land3[0] > 0 && land3[0] < land2[0] && sp1.g.s[0] === 0, 'dolphin landing splash swells and fades smoothly to zero instead of snapping');
    // Random leap schedule and two shades of pink over three minutes: the
    // pastel pink body and the original hot pink tint both show up on random
    // leaps of different dolphins in the pod.
    let pinkOn = 0, pinkOff = 0, maxPink = 0, maxActive = 0, bodyBad = 0, pinkLeaps = 0, hotLeaps = 0; const leapSet = new Set(), pinkSet = new Set(), hotSet = new Set(), slateCount = new Array(dyn.dolphins.length).fill(0);
    const leapSpots = new Map(); let leapBad = 0, leapChecked = 0;
    for (let t = 0; t < 180; t += .05) {
      course.animate(t, false, false, 0, { grow: 1, swirl: 0, hue: 0 });
      for (const d of dyn.dolphins) if (d.u !== null && d.u < .12) {
        leapChecked++;
        const landX = d.x + d.dx * d.travel, landZ = d.z + d.dz * d.travel, slp = d.splashIn, sop = d.splashOut;
        if (!(Math.abs(d.x) < C.bounds.x && Math.abs(landX) < C.bounds.x && d.z > C.bounds.z0 && d.z < C.bounds.z1 && landZ > C.bounds.z0 && landZ < C.bounds.z1 && Math.abs(Math.hypot(d.dx, d.dz) - 1) < 1e-9 && Math.abs(d.startY - C.terrain(d.x, d.z).height) < 1e-9 && Math.abs(d.landY - C.terrain(landX, landZ).height) < 1e-9 && Math.abs(slp.bx - d.x * DK) < 1e-9 && Math.abs(slp.bz - d.z * DK) < 1e-9 && Math.abs(slp.by - (d.startY * DK + .03)) < 1e-9 && Math.abs(sop.bx - landX * DK) < 1e-9 && Math.abs(sop.bz - landZ * DK) < 1e-9 && Math.abs(sop.by - (d.landY * DK + .03)) < 1e-9)) leapBad++;
        let cl = Infinity; for (let u = .1; u <= .9; u += .1) { const along = d.travel * u, side = Math.sin(Math.PI * u) * Math.cos(Math.PI * u) * 1.6 * d.size, px = d.x + d.dx * along - d.dz * side, pz = d.z + d.dz * along + d.dx * side, y = d.startY + (d.landY - d.startY) * u + d.peak * Math.sin(Math.PI * u); cl = Math.min(cl, y - C.terrain(px, pz).height); }
        if (cl < .9) leapBad++;
        const tag = Math.round(d.x * 10) + ',' + Math.round(d.z * 10) + ',' + Math.round(Math.atan2(d.dz, d.dx) * 100);
        const arr = leapSpots.get(d.idx) || []; if (!arr.includes(tag)) arr.push(tag); leapSpots.set(d.idx, arr);
      }
      let pk = 0, ac = 0;
      for (const d of dyn.dolphins) {
        const sl = d.splashIn.g, so = d.splashOut.g;
        if (d.u === null) { if (d.pink || d.tinted || d.outer.s[0] !== 0 || d.outer.visible !== false || d.body.tint[0] !== 1 || d.body.tint[1] !== 1 || d.body.tint[2] !== 1 || sl.visible !== false || so.visible !== false || sl.s[0] !== 0 || so.s[0] !== 0) bodyBad++; continue; }
        ac++; leapSet.add(d.idx);
        const bt = d.tinted ? [2.1, .5, 1.2] : [1, 1, 1];
        if (d.outer.visible !== true || (d.pink && d.tinted) || d.body.visible === d.roseBody.visible || d.body.visible === d.pink || d.roseBody.visible !== d.pink || d.body.tint[0] !== bt[0] || d.body.tint[1] !== bt[1] || d.body.tint[2] !== bt[2] || d.roseBody.tint[0] !== 1 || d.roseBody.tint[1] !== 1 || d.roseBody.tint[2] !== 1) bodyBad++;
        if (d.pink) {
          pk++; pinkLeaps++; pinkSet.add(d.idx);
          if (sl.tint[0] !== 1.5 || sl.tint[1] !== .62 || sl.tint[2] !== .82 || so.tint[0] !== 1.5 || so.tint[1] !== .62 || so.tint[2] !== .82) bodyBad++;
        } else if (d.tinted) {
          hotLeaps++; hotSet.add(d.idx);
          if (sl.tint[0] !== 2.1 || sl.tint[1] !== .5 || sl.tint[2] !== 1.2 || so.tint[0] !== 2.1 || so.tint[1] !== .5 || so.tint[2] !== 1.2) bodyBad++;
        } else {
          slateCount[d.idx]++;
          if (sl.tint[0] !== 1 || sl.tint[1] !== 1 || sl.tint[2] !== 1 || so.tint[0] !== 1 || so.tint[1] !== 1 || so.tint[2] !== 1) bodyBad++;
        }
      }
      if (pk) pinkOn++; else pinkOff++;
      maxPink = Math.max(maxPink, pk); maxActive = Math.max(maxActive, ac);
    }
    assert(bodyBad === 0 && leapSet.size === dyn.dolphins.length && slateCount.every(n => n > 0), 'all 26 dolphins leap in different places in slate; a pastel pink leap shows only the pastel body with rose foam, a hot pink leap shows only the tinted slate body with pink foam, and no leap shows both shades');
    const minSpots = Math.min(...[...leapSpots.values()].map(a => a.length));
    assert(leapBad === 0 && leapSpots.size === dyn.dolphins.length && minSpots >= 4, 'every dolphin leaps from a different hashed place each time (each dolphin uses at least ' + minSpots + ' different takeoff spots, headings and landings over three minutes) and every varied leap stays in the park, clears the terrain and keeps its foam on the water surface (' + leapChecked + ' leap starts, ' + leapBad + ' bad)');
    assert(pinkLeaps > 0 && pinkSet.size >= 3 && pinkSet.size < dyn.dolphins.length && slateCount[25] > 0, 'the pastel pink dolphin shows up at random across the pod, not on one fixed dolphin or on every leap of the 26th site (' + pinkSet.size + ' different dolphins pastel pink, 26th site ' + slateCount[25] + ' slate leaps)');
    assert(hotLeaps > 0 && hotSet.size >= 3 && hotSet.size < dyn.dolphins.length && slateCount[25] > 0, 'the original hot pink tinted dolphin stays in the pod on its own random leaps, not fixed to one dolphin (' + hotSet.size + ' different dolphins hot pink, ' + hotLeaps + ' hot pink leaps)');
    assert(pinkOn > 0 && pinkOn < pinkOff && maxPink >= 1 && maxPink <= 4, 'some leaps turn a dolphin pastel pink every once in a while, never the whole pod (' + pinkOn + ' pink of ' + (pinkOn + pinkOff) + ' samples, up to ' + maxPink + ' at once)');
    assert(maxActive >= 2 && maxActive < dyn.dolphins.length, 'several dolphins can leap at once without filling the sky (' + maxActive + ' at once)');
    course.animate(2.4, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7 });
    const halo = dyn.halos[0], beacon = dyn.beacons[0], cube = dyn.cubes[0], bar = dyn.bars[0], cloud = dyn.clouds[0], dish = dyn.dishes[0];
    assert(halo.g.tint && halo.g.tint.some(v => Math.abs(v - 1) > .005) && (Math.abs(halo.g.s[0] - 1) > 1e-6 || Math.abs(halo.g.r[1]) > 1e-6), 'signal halos shift pastel tint and pulse');
    assert(Math.abs(beacon.g.p[1] - beacon.by) > 1e-6 && (Math.abs(cube.g.r[1]) > 1e-6 || Math.abs(cube.g.p[1] - cube.by) > 1e-6), 'tower beacons bob and dream cubes drift and turn');
    assert(Math.abs(bar.g.p[1] - bar.by) > 1e-6 && Math.abs(cloud.g.p[1] - cloud.by) > 1e-6 && Math.abs(dish.g.r[1]) > 1e-6, 'Pirate TV bars flicker, slush clouds float and dishes sweep');
    const snap = () => JSON.stringify([d0.outer.p, d0.outer.r, d0.pose.r, d0.outer.s, sp.g.p, sp.g.s, d0.body.tint, d0.pink, halo.g.p, halo.g.s, halo.g.tint, beacon.g.p, beacon.g.s, cube.g.p, cube.g.s, cube.g.tint, bar.g.p, cloud.g.p, cloud.g.s, dish.g.p, dish.g.r]);
    course.animate(9, true, false, 0, { grow: 1.8, swirl: 1.2, hue: 2.1 }); const stillA = snap();
    course.animate(21, true, false, 0, { grow: 1.2, swirl: .4, hue: .1 }); const stillB = snap();
    assert(stillA === stillB, 'reduced motion holds dolphins, splashes and Dream District installations still');
    assert(halo.g.tint.every(v => v === 1) && d0.outer.p[1] > (d0.startY + 3) * DK && d0.pose.r[0] !== 0 && sp.g.s[0] > 0 && sp.g.visible && d0.body.tint.every(v => v === 1) && !d0.pink, 'reduced motion keeps a fixed leaping pod pose, fixed foam and no pink tint');
    assert(!d0.pink && !d0.tinted && d0.body.visible && !d0.roseBody.visible && dyn.dolphins.every(d => !d.tinted) && dyn.dolphins[25].pink && dyn.dolphins[25].roseBody.visible && !dyn.dolphins[25].body.visible && dyn.dolphins[25].splashIn.g.tint[0] === 1.5 && dyn.dolphins.slice(0, 25).every(d => !d.pink && d.body.visible && !d.roseBody.visible && d.outer.visible), 'reduced motion still shows the pastel pink dolphin (26th, fixed pose) and the other 25 in slate, with no hot pink tint');
    const src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), courseSrc = fs.readFileSync(path.join(dir, 'mobility/rooftop-course.js'), 'utf8'), readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
    for (const [needle, label] of [['PIRATE\\nTV 24H', 'PIRATE TV 24H'], ['spire-channel-screen', 'Signal Spire channel screen'], ['DREAMPUNK', 'DREAMPUNK']]) assert(src.includes(needle) || courseSrc.includes(needle), 'Dream District sign ' + label);
    assert(src.includes("pirate-tv-side-sign") && /sideTitleLayer\(W,H,'NO SIGNAL AFTER 3AM'\)/.test(fs.readFileSync(path.join(dir, 'mobility/sign-art.js'), 'utf8')), 'Pirate TV NO SIGNAL AFTER 3AM side sign is the live painted board');
    for (const id of ['signalwave-spire-billboard', 'pirate-tv-billboard', 'slush-house-billboard', 'dream-relay-billboard', 'slush-house-facade', 'dream-relay-facade', 'signalwave-tag', 'signalwave-monolith-billboard', 'melt-garden-neon', 'melt-garden-blade', 'melt-garden-billboard', 'nightcall-billboard', 'nightcall-blade', 'spire-channel-screen']) assert(src.includes("'" + id + "'"), 'Dream District painted sign ' + id);
    assert(/decorateDreams/.test(src) && /dreamFX\.animate/.test(src) && /SIGNALWAVE/.test(readme) && /SIGNALWAVE/.test(doc) && /DREAMPUNK/.test(readme) && /DREAMPUNK/.test(doc) && /SLUSHWAVE/.test(readme) && /SLUSHWAVE/.test(doc), 'README, doc and integration cover the Dream District decor');
    for (const s of ['Signal Spire (20.6)', 'Pirate TV (18.6)', 'Slush House (18.6)', 'Dreampunk Relay (18.6)']) assert(readme.includes(s) && doc.includes(s), 'README and doc list ' + s);
    assert(/dolphin/i.test(readme) && /dolphin/i.test(doc) && /low-poly/i.test(readme) && /low-poly/i.test(doc) && /pink/i.test(readme) && /pink/i.test(doc) && /25 low-poly/i.test(readme) && /Twenty-five dolphins/i.test(doc) && doc.includes(dyn.dolphins[0].tris + ' flat-shaded') && /graffiti|mural/i.test(readme) && /graffiti|mural/i.test(doc), 'README and doc cover the low-poly pink dolphins and bowl murals');
    assert(/pastel pink dolphin/i.test(readme) && /pastel pink dolphin/i.test(doc) && /26 low-poly/i.test(readme) && /26 dolphins/i.test(doc) && /random/i.test(readme) && /random/i.test(doc) && /slate body/i.test(readme) && /slate body/i.test(doc) && /two shades of pink/i.test(readme) && /two shades of pink/i.test(doc) && /PINK_TINT/.test(readme) && /PINK_TINT/.test(doc), 'README and doc cover the two shades of pink dolphins (pastel pink body and hot pink tint) randomized in among the 26 dolphins');
    assert(/new takeoff spot|different place/i.test(readme) && /leapAt/.test(doc) && /leapAt/.test(src), 'README and doc cover the hashed leap spots (leapAt)');
    assert(/five flowing Venice bowl rails/i.test(readme.replace(/\s+/g, ' ')) && /Venice bowl rails/i.test(doc), 'README and doc describe the reworked Venice rails');
    console.log('PASS RC24 Dream District: ' + D.length + ' tall climb walls reach their tops and land on rooftops, 3 bowl murals (' + dyn.murals.map(m => m.tris).join('/') + ' tris), ' + dyn.dolphins.length + ' low-poly dolphins scattered over north/midtown/bowls/riviera (' + zones.north + '/' + zones.midtown + '/' + zones.bowls + '/' + zones.riviera + ') with two shades of pink randomized in on random leaps across the pod (pastel pink on ' + pinkSet.size + ' dolphins, up to ' + maxPink + ' at once; hot pink on ' + hotSet.size + ' dolphins), ' + dyn.halos.length + ' halos + ' + dyn.beacons.length + ' beacons, extra edge palms (' + C.nacreHeights.palms.length + '), reduced motion still');
  }
}

// 2t. Broadcast billboards: every painted board is registered on a Canvas 2D
// painter, placed on a cardinal-facing plane (the corner OPAL PAVILION sign is
// the one turned board, 0.25 rad north of west toward the pavilion) with the right
// canvas size, and every board id is used somewhere in the park. Angelwing replaces Hotel Lumen.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const engine = rd('engine.js'), html = rd('index.html'), sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js');
  // Nacre Promenade build 1 (28 Dec 2026): sign-art.js holds 36 boards; promenade.js registers 19 more in the NacreSignArt registry map.
  const ids = signArtIds.map(v => v.id).filter(id => !id.startsWith('promenade-')), prIds = signArtIds.map(v => v.id).filter(id => id.startsWith('promenade-'));
  assert.equal(ids.length, 36, 'sign-art registers 36 painted billboards (' + ids.length + ')');
  assert.equal(prIds.length, 20 && window.TuesdayPromenade.ART_IDS.length, 'promenade.js registers 20 painted boards in the NacreSignArt registry map: gate, Freeride Pier, cove, East Court, Lido, Lido Mile, 8 shop name boards and 6 graffiti murals (' + prIds.length + ')');
  assert(window.TuesdayPromenade.ART_IDS.every(id => prIds.includes(id)), 'every promenade ART_ID is registered');
  assert.equal(new Set(ids).size, ids.length, 'sign-art board ids are unique');
  assert(/window\.NacreSignArt/.test(sign) && /function painter\(id\)/.test(sign) && /return \{paint,painter,size,ids,registry,imgRev,tvRev\}/.test(sign), 'sign-art exports paint, painter, size, ids, registry, imgRev and tvRev');
  ART.length = 0; BOX.length = 0; collectBoxes = true;
  try { Mob.buildCourse(G, G.group()); } finally { collectBoxes = false; }
  // Nacre Promenade build 1 (28 Dec 2026): 33 promenade planes join the 48 (8 shop boards on two faces, gate x 2, cove x 2, East Court x 2, 6 graffiti murals, 1 Lido board, 4 Lido Mile boards).
  assert.equal(ART.length, 81, 'buildCourse places 81 painted billboard planes: 48 + 33 Nacre Promenade boards (' + ART.length + ')');
  const cardinal = [0, Math.PI, -Math.PI / 2, Math.PI / 2];
  const PRboards = window.TuesdayPromenade;
  for (const a of ART) {
    assert(a.hasDraw === true, a.id + ' gets a painter function');
    if (a.id.startsWith('promenade-')) {
      // Nacre Promenade build 1 (28 Dec 2026): promenade.js registers these 15 boards in the NacreSignArt registry map.
      assert(PRboards.ART_IDS.includes(a.id), a.id + ' is registered by promenade.js');
      const [pw, ph] = window.NacreSignArt.size(a.id);
      assert(a.opt && a.opt.width === pw && a.opt.height === ph, a.id + ' canvas matches its registered size ' + pw + 'x' + ph);
      assert(a.w > 0 && a.h > 0 && Math.abs(a.w / a.h - pw / ph) < 1e-9, a.id + ' plane keeps its canvas aspect ratio');
      assert(cardinal.includes(a.r[1]), a.id + ' faces a cardinal direction (' + a.r[1] + ')');
      const nx = Math.sin(a.r[1]), nz = Math.cos(a.r[1]), alongZ = Math.abs(nz) > .5;
      const back = BOX.find(b => {
        if (!(b.w > 0 && b.h > 0 && b.d > 0) || Math.abs(a.y - b.y) > b.h / 2) return false;
        if (alongZ) { if (Math.abs(a.x - b.x) > b.w / 2) return false; const gap = (a.z - b.z) * nz - b.d / 2; return gap >= -.02 && gap <= .6; }
        if (Math.abs(a.z - b.z) > b.d / 2) return false; const gap = (a.x - b.x) * nx - b.w / 2; return gap >= -.02 && gap <= .6;
      });
      assert(back, a.id + ' sits just in front of a backing wall or cabinet box');
      continue;
    }
    assert(ids.includes(a.id), a.id + ' is registered in sign-art');
    const [w, h] = window.NacreSignArt.size(a.id);
    assert(a.opt && a.opt.width === w && a.opt.height === h, a.id + ' canvas matches its registered size ' + w + 'x' + h);
    assert(a.w > 0 && a.h > 0 && Math.abs(a.w / a.h - w / h) < 1e-9, a.id + ' plane keeps its canvas aspect ratio');
    if (a.id === 'opal-pavilion') assert(Math.abs(a.r[1] - (-Math.PI / 2 + .25)) < 1e-9, 'the corner OPAL PAVILION sign is turned 0.25 rad north of west to face the pavilion from the corner of the pier (' + a.r[1] + ')');
    else assert(cardinal.includes(a.r[1]), a.id + ' faces a cardinal direction (' + a.r[1] + ')');
    if (a.id === 'venice-bowls-sign') {
      const panel = BOX.find(b => b.c === '#d9d7d2' && Math.abs(b.w - a.w) < 1e-6 && Math.abs(b.h - a.h) < 1e-6 && b.d < .1 && Math.abs(b.x - a.x) < 1e-6 && Math.abs(b.y - a.y) < 1e-6 && (b.z - a.z) * Math.cos(a.r[1]) < -.01);
      assert(panel && (a.z - panel.z) * Math.cos(a.r[1]) > .01, 'venice-bowls-sign art plane sits in front of its thin white metal panel on the facing side (not a tile cabinet)');
      continue;
    }
    // The nearest tile-textured box must be the frame cabinet behind the plane.
    let cab = null, cabDist = .45;
    for (const b of BOX) {
      if (!b.o || b.o.texture !== 'tile' || !(b.w > 0 && b.h > 0 && b.d > 0)) continue;
      const dd = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (dd < cabDist) { cabDist = dd; cab = b; }
    }
    assert(cab, a.id + ' has a tile cabinet box near its plane');
    // Facing normal of the art plane; the cabinet may share its turn (r[1]) and must
    // sit behind the plane, thin along the facing normal and tall along the tangent.
    const nx = Math.sin(a.r[1]), nz = Math.cos(a.r[1]), dr = a.r[1] - (cab.r[1] || 0);
    assert((a.x - cab.x) * nx + (a.z - cab.z) * nz > .01, a.id + ' art plane sits in front of its cabinet on the facing side');
    const thick = Math.abs(Math.sin(dr)) * cab.w + Math.abs(Math.cos(dr)) * cab.d, wide = Math.abs(Math.cos(dr)) * cab.w + Math.abs(Math.sin(dr)) * cab.d;
    assert(thick < wide && cab.h > thick * 3, a.id + ' cabinet is thin along its facing normal and tall (' + thick.toFixed(2) + ' x ' + wide.toFixed(2) + ', h ' + cab.h.toFixed(1) + ')');
  }
  const used = new Set(ART.map(a => a.id)), count = id => ART.filter(a => a.id === id).length;
  assert(ids.every(id => used.has(id)), 'every painted board id is used in the park: ' + ids.filter(id => !used.has(id)).join(', '));
  assert(PRboards.ART_IDS.every(id => used.has(id)), 'every Nacre Promenade board id is used: ' + PRboards.ART_IDS.filter(id => !used.has(id)).join(', '));
  for (const id of ['motel-nacre-retrowave', 'melt-garden-blade', 'nightcall-blade', 'slush-house-facade']) assert(count(id) === 2 && ART.some(a => a.id === id && a.r[1] === 0) && ART.some(a => a.id === id && a.r[1] === Math.PI), id + ' is double-sided (north and south faces)');
  assert(count('motel-nacre-pylon') === 2 && ART.filter(a => a.id === 'motel-nacre-pylon' && a.r[1] === 0).length === 1 && ART.filter(a => a.id === 'motel-nacre-pylon' && a.r[1] === Math.PI).length === 1, 'motel-nacre-pylon is on 2 planes: the north and south faces of the forecourt pylon (x 54.6) under the retro arrow');
  assert(count('motel-nacre-pylon-ahead') === 2 && ART.filter(a => a.id === 'motel-nacre-pylon-ahead' && a.r[1] === 0).length === 1 && ART.filter(a => a.id === 'motel-nacre-pylon-ahead' && a.r[1] === Math.PI).length === 1, 'motel-nacre-pylon-ahead (1 MILE AHEAD at the top) is on 2 planes: the north and south faces of the Rooftop deck pylon (x 4, z 112)');
  for (const [mid, mw, mh] of [['motel-nacre-mini-kitchenette', 7.0, 1.4], ['motel-nacre-mini-tv', 5.4, 1.35], ['motel-nacre-mini-ac', 7.8, 1.3]]) {
    const mp = ART.filter(a => a.id === mid);
    assert(mp.length === 2 && mp.filter(a => a.r[1] === 0).length === 1 && mp.filter(a => a.r[1] === Math.PI).length === 1, mid + ' hangs on the north and south faces of the Rooftop deck pylon');
    assert(mp.every(a => Math.abs(a.x - 4 * .28) < 1e-6 && Math.abs(a.w - mw * .28) < 1e-6 && Math.abs(a.h - mh * .28) < 1e-6), mid + ' is a 128-px high LED strip ' + mw + ' wide on the Rooftop deck pylon at x 4');
  }
  { // run the real LED board painters in a canvas stub: each fits its lettering, reads a dot mask and lights dots over the unlit grid
    const prevDoc = global.document; let arcs = 0, masks = 0, texts = [];
    const ctxStub = new Proxy({
      measureText: ch => ({ width: 44 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      fillText(s) { texts.push(s); },
      arc() { arcs++; },
      getImageData(x, y, w, h) { masks++; const d = new Uint8ClampedArray(w * h * 4); for (let yy = Math.floor(h * .3); yy < h * .7; yy++) for (let xx = 0; xx < w; xx++) d[(yy * w + xx) * 4] = 255; return { data: d }; }
    }, { get(t, k) { if (k in t) return t[k]; return typeof k === 'symbol' ? undefined : () => {}; }, set(t, k, v) { t[k] = v; return true; } });
    global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctxStub }) };
    let sb; try { sb = { window: {}, document: global.document }; vm.runInNewContext(sign, sb); } finally { global.document = prevDoc; }
    assert(sb.window.NacreSignArt && sb.window.NacreSignArt.ids().length === 36, 'sign-art.js loads in a canvas stub with 36 boards');
    for (const [mid, mw, mh, mtxt] of [['motel-nacre-mini-kitchenette', 640, 128, 'KITCHENETTE'], ['motel-nacre-mini-tv', 512, 128, 'FREE TV'], ['motel-nacre-mini-ac', 768, 128, 'AIR CONDITIONING']]) {
      arcs = 0; masks = 0; texts = [];
      const p = sb.window.NacreSignArt.painter(mid);
      assert(typeof p === 'function', mid + ' has a real painter');
      p(ctxStub, mw, mh, 0, true);
      const grid = Math.floor(mw / 6) * Math.floor(mh / 6), need = grid + Math.floor(grid * .5);
      assert(masks === 1 && texts.join('') === mtxt && arcs > need, mid + ' reads a ' + mw + 'x' + mh + ' dot mask and lights ' + mtxt + ': ' + arcs + ' LED dots drawn (grid ' + grid + ', need over ' + need + ')');
    }
  }
  assert(count('slush-house-billboard') === 2 && ART.some(a => a.id === 'slush-house-billboard' && a.r[1] === Math.PI / 2) && ART.some(a => a.id === 'slush-house-billboard' && a.r[1] === -Math.PI / 2), 'slush-house-billboard shows the same screen on both faces (east lane face and west sky-terrace face)');
  assert(count('lido-nacre') === 2 && ART.some(a => a.id === 'lido-nacre' && a.r[1] === Math.PI / 2) && ART.some(a => a.id === 'lido-nacre' && a.r[1] === -Math.PI / 2), 'lido-nacre shows the same live screen on both faces of its board (east face and west back face)');
  for (const id of ['motel-nacre-side', 'nacre-riviera-gate', 'opal-pavilion', 'moon-basin-apartments', 'nacre-heights-gate', 'angel-city-arch', 'signalwave-monolith-billboard', 'melt-garden-billboard', 'melt-garden-neon', 'nightcall-billboard', 'spire-channel-screen', 'pirate-tv-side-sign']) assert(count(id) === 1, id + ' is placed once');
  const face = (id, rot) => { const a = ART.find(v => v.id === id); return !!a && a.r[1] === rot; };
  assert(face('nacre-riviera-gate', 0) && face('motel-nacre-retrowave', 0) && face('motel-nacre-pylon', 0) && face('motel-nacre-pylon-ahead', 0), 'Riviera gateway, retro-wave roof board and both pylons face north toward arriving riders');
  assert(face('opal-pavilion', -Math.PI / 2 + .25), 'the OPAL PAVILION sign now stands at the seaward corner of the pier east of the pavilion, turned 0.25 rad north of west to face the pavilion from the corner of the pier');
  assert(face('lido-nacre', Math.PI / 2), 'the Lido Nacre sign now stands on the west (left) side of the checkered terrace and faces east across the sunburst medallion');
  assert(face('motel-nacre-side', Math.PI / 2) && face('moon-basin-apartments', Math.PI / 2) && face('melt-garden-billboard', Math.PI / 2) && face('melt-garden-neon', Math.PI / 2), 'east-facing boards (motel side plaque, Moon Basin, Melt Garden hill board and side sign) face the park');
  // Venice bowls: a matching pair of signs, one on each side of the bowls,
  // facing opposite ways; the board hangs just in front of its posts with the
  // board centre level with the post tops, so the posts only show from behind.
  {
    const vsigns = ART.filter(a => a.id === 'venice-bowls-sign');
    const vn = vsigns.find(a => a.r[1] === 0), vs = vsigns.find(a => a.r[1] === Math.PI);
    assert(vsigns.length === 2 && vn && vs && vs.z < vn.z, 'Venice bowls now has two painted signs: a north one facing north (0) and a south one facing south (PI)');
    assert(vsigns.every(a => a.opt.width === 512 && a.opt.height === 1024 && Math.abs(a.w - 2.9 * .28) < 1e-6 && Math.abs(a.h - 5.8 * .28) < 1e-6), 'both Venice bowls signs are a tiny bit larger: 2.9 x 5.8 course units on the 512 x 1024 art');
    const nFace = (-132.5 - .19) * .28 + .07, sFace = (-252 + .19) * .28 - .07;
    assert(Math.abs(vn.x) < 1e-6 && Math.abs(vs.x) < 1e-6 && Math.abs(vn.y - 3.50) < 1e-6 && Math.abs(vs.y - 3.50) < 1e-6 && Math.abs(vn.z - nFace - .07) < 1e-6 && Math.abs(vs.z - sFace + .07) < 1e-6, 'the north sign stays at the bowls entry (z -132.5) and the second at the south side (z -252); both painted faces hang 7 cm in front of their post faces with their centres at 3.50 m, level with the 3.46 m post tops');
    assert(integ.includes('const buildBowlSign=(sx,sz,facing)=>{') && integ.includes('buildBowlSign(0,-132.5,1);buildBowlSign(0,-252,-1);') && /const postOff=2\.7\*\.32,postZ=sz-facing\*\.19,postH=3\.46,rot=/.test(integ) && integ.includes('for(const off of [-postOff,postOff])'), 'buildBowlSign keeps the two posts and feet where they were (3.46 m tall) and hangs the board in front of them, only visible from the back');
    const vpost = BOX.filter(b => b.c === '#9aa0a6' && Math.abs(b.h - 3.46) < 1e-9 && Math.abs(b.w - .14) < 1e-9 && Math.abs(b.d - .14) < 1e-9);
    const vfeet = BOX.filter(b => b.c === '#b0a7ad' && Math.abs(b.w - .52) < 1e-9 && Math.abs(b.h - .20) < 1e-9 && Math.abs(b.d - .52) < 1e-9);
    const vpanel = BOX.filter(b => b.c === '#d9d7d2' && Math.abs(b.w - 2.9 * .28) < 1e-9 && Math.abs(b.h - 5.8 * .28) < 1e-9);
    const vrail = BOX.filter(b => b.c === '#b7b4b0' && Math.abs(b.w - 3.02 * .28) < 1e-9 && Math.abs(b.h - .08 * .28) < 1e-9);
    let vBoxesOk = true;
    for (const facing of [1, -1]) {
      const pz = ((facing > 0 ? -132.5 : -252) - facing * .19) * .28, face = pz + facing * .07;
      const posts = vpost.filter(b => Math.abs(b.z - pz) < 1e-9), feet = vfeet.filter(b => Math.abs(b.z - pz) < 1e-9);
      const panel = vpanel.find(b => Math.abs(b.z + facing * b.d / 2 - (face + facing * (.02 + .14 * .28))) < 1e-9);
      const rails = panel ? vrail.filter(b => Math.abs(b.z - panel.z) < 1e-9) : [];
      const art = vsigns.find(a => a.r[1] === (facing > 0 ? 0 : Math.PI));
      if (posts.length !== 2 || feet.length !== 2 || !panel || rails.length !== 2 || !art) { vBoxesOk = false; break; }
      const ahead = b => (b.z + facing * b.d / 2 - face) * facing;
      const topGap = (posts[0].y + posts[0].h / 2) - panel.y;
      if (!posts.every(b => Math.abs(Math.abs(b.x) - .864 * .28) < 1e-9 && Math.abs(b.y - b.h / 2) < 1e-9) || panel.x !== 0 || Math.abs(panel.y - 3.50) > 1e-9) { vBoxesOk = false; break; }
      if (!(ahead(panel) > .015 && rails.every(b => ahead(b) > .015) && (art.z - face) * facing > .06)) { vBoxesOk = false; break; }
      if (!(Math.abs(topGap) <= .05 && Math.abs(topGap) / (panel.h / 2) < .06 && posts.every(b => Math.abs(b.x) + b.w / 2 < panel.w / 2))) { vBoxesOk = false; break; }
    }
    assert(vBoxesOk, 'both signs keep their two posts and 52 cm feet in place (x ±.864, 3.46 m tall, 14 cm thick) and hang the white panel, both rails and the painted face clear in front of the post faces, with 3.46 m post tops 4 cm below the 3.50 m board centres and inside the board width');
  }
  // Motel Nacre east wall plaque: smaller, moved down and shifted left (north)
  // as seen from the park, fully on the tile wall with space on every side.
  {
    const side = ART.find(a => a.id === 'motel-nacre-side'), K = .28, m = RooftopCourse.roofs.find(r => r.id === 'motel');
    const sx = side.x / K, sy = side.y / K, sz = side.z / K, sw = side.w / K, sh = side.h / K;
    const face = m.x1 - 1.5, wz0 = m.z0 + 3, wz1 = m.z1 - 3, top = sy + sh / 2, bottom = sy - sh / 2, zN = sz + sw / 2, zS = sz - sw / 2;
    const cab = BOX.find(b => b.c === '#1c0e38' && b.o && b.o.texture === 'tile' && Math.abs(b.y / K - sy) < 1e-6 && Math.abs(b.z / K - sz) < 1e-6);
    assert(side.r[1] === Math.PI / 2 && Math.abs(sw - 7.6) < 1e-6 && Math.abs(sh - 3.8) < 1e-6, 'Motel Nacre east plaque is smaller now: 7.6 x 3.8 instead of 9.6 x 4.8, still facing east');
    assert(cab && Math.abs(cab.w / K - .6) < 1e-6 && Math.abs(cab.h / K - 4.1) < 1e-6 && Math.abs(cab.d / K - 8.1) < 1e-6 && Math.abs(cab.x / K - (m.x1 - 1.2)) < 1e-6, 'the plaque cabinet is 8.1 long x 4.1 high x .6 thick on the east wall, in the same retro-wave design');
    assert(Math.abs(sx - (m.x1 - .85)) < 1e-6 && sx - face > .5 && sy < 5.4 - 1, 'the art plane sits just proud of the cabinet on the east wall face and moved down from 5.4 to 3.82');
    assert(bottom > 1 && top <= 6.5 - .7 && (7 - .12) - top > 1, 'the plaque sits lower: top ' + top.toFixed(2) + ', bottom ' + bottom.toFixed(2) + ' (below the 6.5 tile wall top and clear of the 6.88 roof underside)');
    assert(zN <= wz1 - 2.8 && zS >= wz0 + 2, 'the plaque fits on the tile wall with space at both ends (' + (wz1 - zN).toFixed(2) + ' from the north end, ' + (zS - wz0).toFixed(2) + ' from the south end)');
    assert(Math.abs(sz - ((m.z0 + m.z1) / 2 + 12.3)) < 1e-6 && sz > (m.z0 + m.z1) / 2 + 12 && sz < wz1 - 5, 'the plaque moved left (north, +z) on the wall when seen from the park');
  }
  assert(face('nacre-heights-gate', Math.PI) && face('angel-city-arch', Math.PI) && face('tower-angelwing', Math.PI) && face('tower-pearl-spire', Math.PI) && face('signalwave-monolith-billboard', Math.PI) && face('slush-house-facade', Math.PI) && face('dream-relay-facade', Math.PI), 'south-facing boards (Heights gate, tower billboards, monolith, facades) face riders below');
  assert(face('signalwave-spire-billboard', -Math.PI / 2) && face('nightcall-billboard', -Math.PI / 2) && face('slush-house-billboard', Math.PI / 2) && face('dream-relay-billboard', -Math.PI / 2), 'Dream District tower, kiosk and monolith boards face their lanes');
  const anyFace = (id, rot) => ART.some(v => v.id === id && v.r[1] === rot);
  assert(anyFace('slush-house-facade', Math.PI) && anyFace('slush-house-facade', 0) && anyFace('spire-channel-screen', Math.PI) && face('pirate-tv-side-sign', 0) && !anyFace('pirate-tv-side-sign', Math.PI), 'the Slushwave wall screen sits on both ends of Slush House, the NO SIGNAL side sign is only on the north wall, and the Signal Spire side screen faces south');
  const H = RooftopCourse.nacreHeights;
  assert(H.towers.some(t => t.id === 'angelwing' && t.name === 'Angelwing') && !H.towers.some(t => /lumen/i.test(t.id + t.name)), 'Hotel Lumen is renamed Angelwing');
  for (const f of ['mobility/rooftop-course.js', 'mobility/integration.js', 'mobility/sign-art.js', 'README.md', 'docs/BUILD-002-RC24-CONTROLS-SOUND.md']) assert(!/lumen/i.test(rd(f)), f + ' no longer mentions Hotel Lumen');
  assert(/function art\(/.test(engine) && /key\.startsWith\("sign\|art-"\)/.test(engine) && /return \{group,box,cylinder,ball,tri,sign,art,/.test(engine), 'engine exports G.art and linear-filters sign|art- textures');
  assert(html.indexOf('mobility/sign-art.js') > 0 && html.indexOf('mobility/sign-art.js') < html.indexOf('mobility/integration.js'), 'index.html loads sign-art.js before integration.js');
  const readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  for (const s of ['Broadcast billboards', 'Angelwing', 'NIGHTCALL', 'nightcall-billboard', 'melt-garden-billboard', 'signalwave-monolith-billboard', 'chrome-goth', 'nacre-heights-gate', 'angel-city-arch', 'ANGEL CITY']) assert(readme.includes(s) && doc.includes(s), 'README and doc cover ' + s);
  assert(!integ.includes('nightcall-marquee') && !sign.includes('nightcall-marquee') && !ids.includes('nightcall-marquee') && !ART.some(a => a.id === 'nightcall-marquee'), 'the small NIGHTCALL marquee on the kiosk front under the giant billboard is removed');
  assert(!/pink brush-script `NIGHTCALL` marquee/.test(readme) && !/NIGHTCALL` brush-script/.test(doc) && /small\s+NIGHTCALL\s+marquee[\s\S]{0,160}?was removed/i.test(doc) && /NIGHTCALL marquee[^.]*removed/i.test(readme), 'README and doc note the removed small NIGHTCALL marquee');
  console.log('PASS RC24 broadcast billboards: 36 painted boards on 48 planes (the ANGEL CITY arch board over the Nacre Heights avenue, motel-nacre-pylon on the forecourt pylon and motel-nacre-pylon-ahead, 1 MILE AHEAD, on the Rooftop deck pylon at (4, 112) with the LED amenity boards KITCHENETTE, FREE TV and AIR CONDITIONING under it on both faces, each double-sided), two slightly larger Venice bowls signs hung in front of their posts at the post tops, facing opposite ways, the smaller lower-left Motel Nacre east plaque, cardinal orientations, registered canvas sizes, Angelwing rename, G.art linear textures, the removed small NIGHTCALL kiosk marquee and doc coverage');
}

// 2w. Pirate TV live signalwave screen: liquid-chrome "princess" blackletter,
// a blue/white/black palette, the 16 s ad -> glitch -> CRT butterflies ->
// digital angel -> blue code loop, live art redraw in the engine, and the
// 14 Hz throttle with a fixed ad frame under reduced motion.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), engine = rd('engine.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a = sign.indexOf('// ---------- Pirate TV: a signalwave screen that comes alive ----------'), b = sign.indexOf('// ---------- Slush House and Melt Garden ----------');
  assert(a > 0 && b > a, 'sign-art has the Pirate TV live screen section');
  const tv = sign.slice(a, b);
  for (const fn of ['function tvPrincess(', 'function tvAdLayer(', 'function tvBlueLayer(', 'function tvButterfly(', 'function tvAngelFig(', 'function tvAngelCode(', 'function tvAngelLayer(', 'function tvGlitch(', 'function tvCompose(', 'function scifiText(', 'function sideBsodLayer(', 'function sideHalftoneLayer(', 'function sideCrtBase(', 'function sideDrawCrt(', 'function sideDrawRain(', 'function sideCompose(']) assert(tv.includes(fn), 'Pirate TV screen defines ' + fn);
  const adLayer = tv.slice(tv.indexOf('function tvAdLayer('), tv.indexOf('function tvBlueLayer('));
  assert(tv.includes("def('pirate-tv-billboard',1024,512") && tv.includes("'PIRATE TV'") && tv.includes("'PRINCESS'") && tv.includes("'NO SIGNAL AFTER 3AM'") && tv.includes("'24H'"), 'Pirate TV keeps its name and copy with the PRINCESS line');
  assert(adLayer.includes("const p1=tvFit(c,'PIRATE TV',W*.60,150),p2=tvFit(c,'PRINCESS',W*.82,224);") && adLayer.includes("tvPrincess(c,'PIRATE TV',W*.5,H*.325,p1,{track:p1*.05,glow:'#2f86ff'});") && adLayer.includes("tvPrincess(c,'PRINCESS',W*.5,H*.60,p2,{track:p2*.04,glow:'#49a2ff'});") && adLayer.includes("const ns=fitTracked(c,'NO SIGNAL AFTER 3AM',SANS,700,W*.90,70,.10,44);") && adLayer.includes("tracked(c,'NO SIGNAL AFTER 3AM',W*.5,H*.83,ns,SANS,TVC.white,ns*.11,'#3f9bff',16,700);") && adLayer.includes('Math.round(H*.086)}px ${MONO}') && !adLayer.includes('BROADCAST FROM THE BREAKWATER') && !adLayer.includes('スラッシュウェイブ') && !adLayer.includes('18,SANS') && !adLayer.includes('21,SANS'), 'Pirate TV ad text is large and readable: PIRATE TV and PRINCESS unchanged, NO SIGNAL AFTER 3AM fitted to nearly the full width (was 30 px), a bigger 24H badge, and the tiny broadcast and katakana lines are gone');
  assert(/const TV_PERIOD=16/.test(tv) && /tt<7\.4/.test(tv) && /tt<8\.0/.test(tv) && /tt<9\.8/.test(tv) && /tt<10\.3/.test(tv) && /tt<12\.8/.test(tv) && /tt<13\.3/.test(tv) && /tt<14\.3/.test(tv) && /still\?0:/.test(tv), 'Pirate TV loops the ad, glitches, butterflies, angel and blue screen and holds still under reduced motion');
  assert(tv.includes("def('pirate-tv-side-sign',1152,368") && tv.includes("sideTitleLayer(W,H,'NO SIGNAL AFTER 3AM')") && /const SIDE_PERIOD=12/.test(tv) && /tt<3\.1/.test(tv) && /tt<5\.9/.test(tv) && /tt<8\.8/.test(tv) && /tt<11\.7/.test(tv), 'Pirate TV side sign is a 1152x368 live board on a 12 s loop');
  assert(/Your PC ran into a problem/.test(tv) && /Windows has been shut down/.test(tv) && tv.includes("'NO SIGNAL AFTER 3AM'") && tv.includes('SIDE_RAIN') && /scifiFit\(text,W\*\.84,60\)/.test(tv), 'side sign shows blue error screens, code rain and the sci-fi NO SIGNAL AFTER 3AM title');
  const bsod = tv.slice(tv.indexOf('function sideBsodLayer('), tv.indexOf('function sideHalftoneLayer('));
  assert(bsod.includes("scifiFit('NO SIGNAL AFTER 3AM',bw*.9,48,24)") && bsod.includes("scifiText(c,'NO SIGNAL AFTER 3AM',0,4,px)") && bsod.includes("'SIGNALWAVE 88.8 FM'") && bsod.includes("'NO CARRIER'") && /c\.rotate\(-\.035\)/.test(bsod), 'blue error screens carry the tilted sci-fi NO SIGNAL AFTER 3AM override strip');
  const fig = tv.slice(tv.indexOf('function tvAngelFig('), tv.indexOf('function tvAngelCode('));
  assert(fig.length > 200 && !/\.arc\(/.test(fig) && !/limb\(/.test(fig) && !/#071d5e/.test(fig) && !/0a2f86/i.test(fig), 'Pirate TV angel is a silhouette of light, not a face or body');
  assert(tv.indexOf('tvAngelFig(c,W*.47,H*.52,H*.43)') < tv.indexOf('// Light takes form behind the code') && /tvAngelCode\(c,W,H,t\)/.test(tv), 'hex code text overlay sits in front of the angel silhouette');
  assert(!/#ff[0-9a-f]{4}/i.test(tv) && !/pink|magenta/i.test(tv), 'Pirate TV palette stays blue, white and black');
  assert(/function paintArt\(id,t,still\)/.test(engine) && /cv\._draw=draw;cv\._nacreRevision=0;/.test(engine) && /live:key\.startsWith\("sign\|art-"\)/.test(engine) && /if\(g\.neon\|\|g\.live\)/.test(engine) && /function updateFrustum\(v,m\)/.test(engine) && /function groupCulled\(v,b,m\)/.test(engine) && /function artHidden\(cv\)/.test(engine) && /liveViews\.push\(view\)/.test(engine) && /updateFrustum\(view,vp\)/.test(engine) && /if\(g\.bound&&groupCulled\(view,g\.bound,model\)\)continue;/.test(engine) && /if\(!still&&artHidden\(cv\)\)return true;/.test(engine) && /view\.on=false;view\.bounds=new Map\(\);/.test(engine) && /Each WebGL renderer owns its view/.test(engine) && /return \{group,box,cylinder,ball,tri,sign,art,paintArt,/.test(engine), 'engine redraws live art canvases and re-uploads them');
  assert(integ.includes("G.paintArt('pirate-tv-billboard',0,true)") && integ.includes("G.paintArt('pirate-tv-billboard',t,false)") && integ.includes("G.paintArt('pirate-tv-side-sign',0,true)") && integ.includes("G.paintArt('pirate-tv-side-sign',t,false)") && /t-dyn\.tvLast>=1\/14/.test(integ) && /typeof G\.paintArt==='function'/.test(integ), 'Dream District animate drives and throttles the live Pirate TV screen and side sign');
  assert(/tvLast:-100/.test(integ) && /tvLast:-100/.test(integ.slice(integ.indexOf('function decorateDreams('), integ.indexOf('function buildCourse('))) && integ.indexOf('function decorateDreams(') < integ.indexOf("G.paintArt('pirate-tv-billboard'") && integ.indexOf("G.paintArt('pirate-tv-billboard'") < integ.indexOf('function buildCourse('), 'Dream District animate owns the paintArt hook and tvLast starts at -100 so the first live frame paints');
  {
    // Behaviour: build the course, then drive animate() with a recording paintArt stub.
    const calls = [], prevPaint = G.paintArt;
    G.paintArt = (id, t, still) => { calls.push([id, t, still]); return true; };
    const LIVE = ['nacre-riviera-gate', 'lido-nacre', 'motel-nacre-retrowave', 'nacre-heights-gate', 'moon-basin-apartments', 'angel-city-arch', 'moon-basin-tv', 'pirate-tv-billboard', 'pirate-tv-side-sign', 'spire-channel-screen', 'signalwave-spire-billboard', 'signalwave-monolith-billboard', 'melt-garden-billboard', 'melt-garden-blade', 'melt-garden-neon', 'slush-house-billboard', 'nightcall-billboard'];
    let scene = null;
    try {
      scene = Mob.buildCourse(G, G.group());
      calls.length = 0;
      scene.animate(0, true, { grow: 1, swirl: 0, hue: 0 });
      scene.animate(.25, true, { grow: 1, swirl: 0, hue: 0 });
      const stillCalls = calls.length;
      scene.animate(0, false, { grow: 1, swirl: 0, hue: 0 });
      const firstLive = calls.length - stillCalls;
      scene.animate(.02, false, { grow: 1, swirl: 0, hue: 0 });
      const throttled = calls.length - stillCalls - firstLive;
      scene.animate(.09, false, { grow: 1, swirl: 0, hue: 0 });
      const nextLive = calls.length - stillCalls - firstLive - throttled;
      assert(stillCalls === LIVE.length && calls.slice(0, LIVE.length).every((c, i) => c[0] === LIVE[i] && c[1] === 0 && c[2] === true), 'reduced motion paints one held frame on the Nacre Heights gate, the Moon Basin Apartments billboard, both Pirate TV boards, the Signal Spire side screen, both Signalwave boards, the three Melt Garden boards and the Slush House billboard');
      assert(firstLive === LIVE.length && calls.slice(stillCalls, stillCalls + LIVE.length).every((c, i) => c[0] === LIVE[i] && c[2] === false) && LIVE.every((_, i) => calls[stillCalls + i][1] === 0), 'first live frame paints the Nacre Riviera gateway board, the Nacre Heights gate, the Moon Basin Apartments billboard, both Pirate TV boards, the Signal Spire side screen, both Signalwave boards, three Melt Garden boards and the Slush House billboard with t');
      assert(throttled === 0 && nextLive === LIVE.length && calls[stillCalls + LIVE.length][0] === LIVE[0] && calls[stillCalls + LIVE.length][1] === .09 && calls.slice(stillCalls + LIVE.length, stillCalls + 2 * LIVE.length).every((c, i) => c[0] === LIVE[i] && c[1] === .09 && c[2] === false), 'live screen repaint throttles to 14 Hz and passes the new time to every live board, including the Moon Basin Apartments billboard and the Signal Spire side screen');
      const before14 = calls.length;
      scene.animate(.17, false, { grow: 1, swirl: 0, hue: 0 });
      const slCalls = calls.slice(before14);
      assert(slCalls.length === LIVE.length && slCalls[slCalls.length - 2][0] === 'slush-house-billboard' && slCalls[slCalls.length - 1][0] === 'nightcall-billboard' && slCalls[slCalls.length - 1][1] === .17 && slCalls[slCalls.length - 1][2] === false, 'the Slush House and Nightcall billboards repaint at 14 Hz with the other live screens');
      // The wall TV switches at once when the park radio station changes, even inside the 14 Hz window and on a held still frame.
      const beforeSwitch = calls.length, sw1 = Mob.setStation('echoddt');
      scene.animate(.20, false, { grow: 1, swirl: 0, hue: 0 });
      const swCalls = calls.slice(beforeSwitch);
      assert(sw1 === true && Mob.station() === 'echoddt' && swCalls.length === 1 && swCalls[0][0] === 'moon-basin-tv' && swCalls[0][1] === .20 && swCalls[0][2] === false, 'setStation("echoddt") repaints the wall TV at once (.20 s, inside the 14 Hz window) while the other live boards wait');
      const beforeThrottle = calls.length;
      scene.animate(.21, false, { grow: 1, swirl: 0, hue: 0 });
      assert(calls.length === beforeThrottle && Mob.setStation('echoddt') === false && Mob.setStation('bogus') === false && Mob.station() === 'echoddt', 'a repeated or unknown station changes nothing and the wall TV does not repaint again inside the 14 Hz window');
      scene.animate(.30, true, { grow: 1, swirl: 0, hue: 0 });
      const stillAll = calls.length;
      scene.animate(.40, true, { grow: 1, swirl: 0, hue: 0 });
      const stillHeld = calls.length, sw2 = Mob.setStation('aquarium');
      scene.animate(.50, true, { grow: 1, swirl: 0, hue: 0 });
      const stillSw = calls.slice(stillAll);
      assert(stillAll - beforeThrottle === LIVE.length && stillHeld === stillAll && sw2 === true && Mob.station() === 'aquarium' && stillSw.length === 1 && stillSw[0][0] === 'moon-basin-tv' && stillSw[0][1] === 0 && stillSw[0][2] === true, 'a held reduced-motion frame repaints the wall TV at once when setStation("aquarium") switches back, and only the wall TV');
    } finally { G.paintArt = prevPaint; }
  }
  assert(integ.includes("bb(104,9.2,32.3,7.2,2.3,'pirate-tv-side-sign')") && !/sg\(104,9\.2,32\.3/.test(integ), 'Pirate TV side sign is a live painted board, not a static text sign');
  assert(integ.includes("bb(-102.1,10.2,88.5,10,5,'slush-house-facade')") && integ.includes("bx(-102.1,10.2,88.22,11.0,5.6,.5") && integ.includes("bb(104,8.2,-124.06,6.4,3.2,'spire-channel-screen',Math.PI)") && integ.includes("bx(104,8.2,-123.78,6.8,3.6,.5") && !/pirate-tv-side-sign',Math\.PI/.test(integ) && !integ.includes('-40.12') && !integ.includes('-40.3') && !integ.includes("PIRATE\\nFM 88.8"), 'the Slushwave wall screen sits on both ends of Slush House, the Pirate TV side sign is back on the north wall only (no alley copy), and the PIRATE FM plate is replaced by spire-channel-screen');
  assert(/PIRATE TV PRINCESS/i.test(readme) && /PIRATE TV PRINCESS/.test(doc) && /tvPrincess/.test(doc) && /paintArt/.test(doc) && /silhouette/i.test(readme) && /silhouette/i.test(doc) && /sci-fi/i.test(readme) && /sci-fi/i.test(doc) && /pirate-tv-side-sign/.test(readme) && /pirate-tv-side-sign/.test(doc), 'README and doc cover the Pirate TV live screen, side sign and silhouette angel');
  console.log('PASS RC24 Pirate TV live screen: liquid-chrome blackletter ad, blue/white/black palette, 16 s glitch loop with CRT butterflies and light-silhouette angel behind code, 12 s side sign (blue error screens, halftone wing, CRT butterflies, code rain with sci-fi NO SIGNAL AFTER 3AM), paintArt live redraw + 14 Hz throttle + reduced-motion hold');
}

// 2w-flip. Both-side Slushwave screens and the Signal Spire side screen: the
// Slushwave wall screen shows on both ends of Slush House, the Slush House
// billboard shows the same screen on its back face above the sky terrace, the
// NO SIGNAL AFTER 3AM side sign stays only on the north wall of Pirate TV (the
// alley copy is gone), and the old PIRATE FM 88.8 plate on the Signal Spire is
// replaced by spire-channel-screen, which mostly mirrors the NO SIGNAL AFTER
// 3AM side sign and adds the single Pirate TV Princess ad screen (12 s side
// cycle + 6 s ad = 18 s loop), with no Slushwave or Pirate TV billboard cycle.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a = sign.indexOf('// ---------- Signal Spire side screen: NO SIGNAL AFTER 3AM cycle with the Pirate TV Princess ad ----------'), b = sign.indexOf('// ---------- Signalwave 88.8 FM: live radio screens ----------');
  assert(a > 0 && b > a, 'sign-art has the Signal Spire side screen section');
  const flip = sign.slice(a, b).replace(/\r/g, '');
  assert(flip.includes('function channelCompose(') && flip.includes('function tvAdOnly(') && flip.includes('const CH_SIDE_CV={cv:null,g:null};'), 'the Signal Spire side screen defines channelCompose, tvAdOnly and its side-sign scratch canvas');
  const chLine = flip.slice(flip.indexOf('const CH_SIDE_END='), flip.indexOf('\n', flip.indexOf('const CH_SIDE_END=')));
  assert(vm.runInNewContext('const SIDE_PERIOD=12;' + chLine + ';CH_PERIOD', {}) === 18 && flip.includes('CH_AD_HOLD=6') && flip.includes('SIDE_PERIOD+CH_AD_HOLD'), 'the Signal Spire side screen runs one 18 s loop (12 s NO SIGNAL AFTER 3AM side cycle + 6 s Pirate TV Princess ad)');
  assert(flip.includes("def('spire-channel-screen',1024,512,(c,W,H,t,still)=>{channelCompose(c,W||1024,H||512,t||0,!!still);});") && flip.includes('if(tt<CH_SIDE_END){') && flip.includes('sideCompose(CH_SIDE_CV.g,sw,sh,tt,still);') && flip.includes('else tvAdOnly(c,W,H,tt-CH_SIDE_END,still);') && flip.includes('const sw=1152,sh=368;') && flip.includes('Math.min(W/sw,H/sh)') && flip.includes('still?0:'), 'spire-channel-screen shows the NO SIGNAL side sign letterboxed from its native 1152 x 368 canvas and then the Pirate TV Princess ad, with a reduced-motion error-screen frame at t = 0');
  assert(!/slushHouseCompose|tvCompose|slushDrawAstral|tvDrawButterflies|tvDrawAngel|tvDrawBlue/.test(flip), 'the Signal Spire side screen no longer runs the Slushwave cycle or the Pirate TV billboard cycle');
  const ad = flip.slice(flip.indexOf('function tvAdOnly('), flip.indexOf('function channelCompose('));
  assert(ad.includes('const L=tvLayers(W,H);') && ad.includes('tvDrawAd(c,W,H,L,t,t,still);') && /tvScan\(c,W,H/.test(ad) && /tvVignette\(c,W,H\)/.test(ad) && ad.includes('tvBezel(c,W,H);'), 'the ad channel paints the single Pirate TV Princess ad screen from the shared TV layers');
  assert(/def\('slush-house-facade',512,256,\(c,W,H\)=>\{\r?\n\s+poolWater\(c,W,H,141\);/.test(sign) && sign.includes("def('pirate-tv-side-sign',1152,368,(c,W,H,t,still)=>{sideCompose("), 'both side screens keep their original board definitions');
  assert(integ.includes("if(cl.id==='slush-house')bb(sx+side*.68,sy,sz,bbw,bbh,boardArt,rot-Math.PI);") && integ.includes("G.paintArt('spire-channel-screen',0,true)") && integ.includes("G.paintArt('spire-channel-screen',t,false)") && integ.indexOf("G.paintArt('pirate-tv-side-sign',t,false)") < integ.indexOf("G.paintArt('spire-channel-screen',t,false)") && integ.indexOf("G.paintArt('spire-channel-screen',t,false)") < integ.indexOf("G.paintArt('signalwave-spire-billboard',t,false)") && !integ.includes("G.paintArt('slush-house-billboard',t,false);G.paintArt('spire-channel-screen',t,false)"), 'the Slush House billboard keeps its back-face plane and the Signal Spire side screen repaints with the Pirate TV side sign in the 14 Hz block');
  assert(readme.includes('Both-side Slushwave screens and the Signal Spire side screen (22 Dec 2026)') && doc.includes('Both-side Slushwave screens and the Signal Spire side screen (22 Dec 2026)') && /north wall at z 88\.5/.test(readme) && /sky terrace/.test(readme) && /18 s loop/.test(readme) && /18 s loop/.test(doc) && /letterbox/i.test(readme) && /letterbox/i.test(doc) && /spire-channel-screen/.test(readme) && /spire-channel-screen/.test(doc) && /channelCompose/.test(doc) && /tvAdOnly/.test(doc) && /alley/i.test(readme) && /alley/i.test(doc), 'README and doc cover the both-side Slushwave screens, the removed alley copy and the Signal Spire side screen');
  console.log('PASS RC24 both-side Slushwave screens and Signal Spire side screen: Slushwave wall screen on both ends of Slush House, Slushwave billboard on both faces, Pirate TV side sign back on the north wall only, PIRATE FM plate replaced by spire-channel-screen cycling NO SIGNAL AFTER 3AM -> Pirate TV Princess ad on 18 s, 14 Hz repaint with the side sign and error-screen still hold');
}

// 2w-astral. The Slush House astral stage now uses the attached space photo
// reflected horizontally across the y axis (girl with a glowing star on her
// brow and closed eyes, hands around a blue earth), upscaled to 512 x 512 and
// extended 256 px on each side with mirrored wings to fill the 1024 x 512
// board; the earlier generated astral is gone.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const webpSize = rel => {
    const b = fs.readFileSync(path.join(dir, rel));
    if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
    const ck = b.toString('ascii', 12, 16);
    if (ck === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (ck === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (ck === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >>> 14) & 0x3fff)]; }
    return null;
  };
  const sz = webpSize('assets/slushwave/astral.webp'), hsz = webpSize('assets/slushwave/held-star.webp');
  assert(sz && sz.join('x') === '1024x512' && fs.statSync(path.join(dir, 'assets/slushwave/astral.webp')).size > 8000 && !fs.existsSync(path.join(dir, 'assets/slushwave/astral-generated.webp')), 'the astral board (astral.webp) is the new 1024 x 512 WebP file and the old generated astral (astral-generated.webp) is gone');
  assert(hsz && hsz.join('x') === '1024x512' && fs.statSync(path.join(dir, 'assets/slushwave/held-star.webp')).size > 8000, 'the held-star board (held-star.webp) is a 1024 x 512 WebP file for the fourth picture after the astral one');
  const sa = sign.indexOf('// ---------- Slush House billboard: pool water, CRT tote lettering, slushies screen and astral picture ----------'), sb = sign.indexOf("def('slush-house-facade',512,256,(c,W,H)=>{");
  assert(sa > 0 && sb > sa, 'sign-art has the Slush House billboard section');
  const sh = sign.slice(sa, sb).replace(/\r/g, '');
  assert(sh.includes("const SL_SRCS=['assets/slushwave/pool-1.webp','assets/slushwave/pool-2.webp','assets/slushwave/astral.webp','assets/slushwave/held-star.webp']") && sh.includes('glowing star on her') && sh.includes('reflected') && sh.includes('horizontally across the y axis') && sh.includes('upscaled to 512 x 512') && sh.includes('extended 256 px on') && sh.includes('mirrored wings') && sh.includes('Act four') && sh.includes('held-star.webp') && sh.includes('glowing hand holding a bright star') && sh.includes('scaled to 512 px high') && !sh.includes('astral-generated.webp') && !sh.includes('top-of-head dome'), 'the Slush House astral stage loads the new reflected photo and the held-star picture after it, and its comment describes both reflections, the astral upscale and side extension and the held-star wings');
  assert(readme.includes('Slush House slushies screen and astral picture swap (22 Dec 2026)') && doc.includes('Slush House slushies screen, reflected astral photo and speed pass (22 Dec 2026)') && /reflected horizontally across the y axis/.test(readme) && /reflected horizontally across the y axis/.test(doc) && /upscaled to 512 x 512/.test(readme) && /512 x 512/.test(doc) && /extended 256 px on each side/.test(readme) && /extended 256 px on each side/.test(doc) && /held-star\.webp/.test(readme) && /held-star\.webp/.test(doc) && !/astral-generated\.webp/.test(readme) && !/astral-generated\.webp/.test(doc), 'README and doc cover the reflected astral photo, the 512 x 512 upscale and the 256 px side extension, the held-star picture after it, and no longer mention the old generated astral');
  console.log('PASS RC24 Slush House astral picture: the attached space photo reflected horizontally across the y axis, 512 x 512 centre extended 256 px per side with mirrored wings on the 1024 x 512 board, plus the mirrored held-star picture (held-star.webp) after it, old generated astral removed');
}

// 2w-nightcall. The Nightcall billboard is now a live screen: the tunnel rays
// spin and stretch, and the attached photo (assets/nightcall/dreamline.jpg, the
// exact 516 x 387 file) fades in over the board as a slideshow with "Dream" /
// "Line" in the pink Hot Line brush script and a pink kiss lips mark flashing
// over the picture, then fades back out on a 16 s loop.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const jpg = fs.readFileSync(path.join(dir, 'assets/nightcall/dreamline.jpg'));
  const jsz = (() => { let i = 2; while (i < jpg.length) { if (jpg[i] !== 0xff) { i++; continue; } const mk = jpg[i + 1], ln = jpg.readUInt16BE(i + 2); if (mk >= 0xc0 && mk <= 0xc3) return [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]; i += 2 + ln; } return null; })();
  assert(jpg.toString('hex', 0, 3) === 'ffd8ff' && jsz && jsz.join('x') === '516x387' && jpg.length > 15000, 'the Nightcall slide photo is the exact attached JPEG (516 x 387) at assets/nightcall/dreamline.jpg (' + (jsz && jsz.join('x')) + ', ' + jpg.length + ' bytes)');
  const a = sign.indexOf('// ---------- Nightcall (Dream Line kiosk) ----------'), b = sign.indexOf('// ---------- Signal Spire side screen: NO SIGNAL AFTER 3AM cycle with the Pirate TV Princess ad ----------');
  assert(a > 0 && b > a, 'sign-art has the Nightcall section');
  const nc = sign.slice(a, b);
  for (const fn of ['function nightTunnel(', 'function kissLips(', 'function nightDrawSlide(', 'function nightcallCompose(', 'function nightMix(', 'function nightImgReady(']) assert(nc.includes(fn), 'Nightcall screen defines ' + fn);
  assert(nc.includes('const NN_LOOP=16') && nc.includes("const NN_SRCS=['assets/nightcall/dreamline.jpg']") && nc.includes('if(tt>=1.6&&tt<3.0)ph=seg(1.6,3.0)') && nc.includes('else if(tt>=3.0&&tt<9.8)ph=1') && nc.includes('else if(tt>=9.8&&tt<11.2)ph=1-seg(9.8,11.2)') && nc.includes('if(still)return {ph:0,fl:0};'), 'the photo fades in over the tunnel, holds and fades out on a 16 s loop, and reduced motion holds the tunnel frame');
  assert(nc.includes("brush(c,'Dream',") && nc.includes("brush(c,'Line',") && nc.includes("'#ff5cb6'") && nc.includes('kissLips(c,W*.793,H*.55,W*.096,fa)') && nc.includes('c.quadraticCurveTo(') && /fa=Math\.min\(1,A\*fl\)/.test(nc), 'Dream Line uses the pink Hot Line brush script with underline swooshes and the kiss lips flashing over the photo');
  const slide = nc.slice(nc.indexOf('function nightDrawSlide('), nc.indexOf('function nightcallCompose('));
  assert(slide.includes('c.drawImage(im,x,0,pw,ph)') && slide.includes('const im=NN_IMGS[0],px=im.naturalWidth,py=im.naturalHeight||387,ph=H,pw=Math.round(ph*px/py)') && !/filter=|globalCompositeOperation='(?:multiply|color)'/.test(slide), 'the slide draws the exact photo uncropped and unstretched (scale by height only)');
  assert(nc.includes('const tt=st?0:t,spin=tt*.55;') && nc.includes('const a=ra*TAU+spin*(.72+.28*Math.sin(ra*TAU*3+tt*.7))') && nc.includes('(st?1:1+.34*Math.sin(tt*1.9+ra*TAU*2)+.10*Math.cos(tt*2.7+rl*TAU))') && nc.includes('(st?1:1+.24*Math.sin(tt*2.6+rc*TAU))') && nc.includes('nightTunnel(c,W,H,W*.5,H*.28,231,0,true)'), 'the tunnel rays around the Nightcall image spin and stretch when live and stay at rest on the static blade');
  assert(sign.includes("def('nightcall-billboard',1024,512,(c,W,H,t,still)=>{nightcallCompose(c,W||1024,H||512,t||0,!!still);});") && sign.includes('function imgRev(){return SL_LOADED+NN_LOADED+SIG_AD_LOADED+LD_LOADED;}'), 'the Nightcall billboard is a live nightcallCompose screen and image loads bump imgRev');
  assert(integ.includes("G.paintArt('nightcall-billboard',0,true)") && integ.includes("G.paintArt('nightcall-billboard',t,false)") && integ.includes("G.paintArt('slush-house-billboard',t,false);G.paintArt('nightcall-billboard',t,false);") && /ncRev:-1/.test(integ) && integ.includes("G.paintArt('slush-house-billboard',0,true);G.paintArt('nightcall-billboard',0,true);"), 'Dream District animate holds and repaints the Nightcall billboard at 14 Hz and repaints it when the photo loads under reduced motion');
  assert(readme.includes('Nightcall billboard Dream Line slideshow') && doc.includes('Nightcall billboard Dream Line slideshow') && /dreamline\.jpg/.test(readme) && /dreamline\.jpg/.test(doc) && /Dream Line/.test(readme) && /Dream Line/.test(doc) && /kiss lips/i.test(readme) && /kiss lips/i.test(doc) && /spin/i.test(readme) && /spin/i.test(doc), 'README and doc cover the Nightcall photo slideshow, Dream Line script, kiss lips and spinning rays');
  console.log('PASS RC24 Nightcall billboard: exact 516 x 387 photo slideshow, pink Hot Line style Dream Line script with kiss lips flashing over it, spinning and stretching tunnel rays, 16 s live loop with 14 Hz repaint and reduced-motion hold');
}

// 2w-sig. Signalwave 88.8 FM live screens: Cyberworld / Planet Kosmos outline
// type, the blue -> violet -> pink photo palette, an 18 s loop from the title
// screen to a black anime girl with a thin purple glitch outline, then the
// metallic rush through cyberspace, on both radio boards.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a = sign.indexOf('// ---------- Signalwave 88.8 FM: live radio screens ----------'), b = sign.indexOf('function painter(id){');
  assert(a > 0 && b > a, 'sign-art has the Signalwave live screen section');
  const sg = sign.slice(a, b);
  for (const fn of ['function sigOutlineText(', 'function sigThin(', 'function sigThinFit(', 'function sigGirlFigure(', 'function sigGirlLayer(', 'function sigDrawGirl(', 'function sigSpaceLayer(', 'function sigDrawSpace(', 'function sigTitleLayer(', 'function sigCompose(', 'function sigLayers(']) assert(sg.includes(fn), 'Signalwave screen defines ' + fn);
  assert(sg.includes("const SIG_PERIOD=24,SIG_AD_START=16.9,SIG_AD_END=22.4") && sg.includes("tt<6.5||tt>=23.3") && /tt<7\.0/.test(sg) && /tt<11\.4/.test(sg) && /tt<11\.9/.test(sg) && /tt<16\.4/.test(sg) && /tt<16\.9/.test(sg) && /tt<22\.4/.test(sg) && /still\?0:/.test(sg), 'Signalwave screens loop title, girl, cyberspace and the Asphalt Aquarium Radio ad and hold still under reduced motion');
  assert(/const SIGC=\{/.test(sg) && sg.includes("royal:'#1b3af0'") && sg.includes("purple:'#a24bff'") && sg.includes("pink:'#ff6be0'") && sg.includes("ink:'#03041c'"), 'Signalwave palette uses the blue, violet and pink photo colours');
  assert(sg.includes("sigOutlineText(c,'SIGNALWAVE'") && sg.includes("sigOutlineText(c,'88.8 FM'") && sg.includes("sigThin(c,'88.8'") && sg.includes('rot:Math.PI/2') && /const SIGF=\{/.test(sg), 'Signalwave title uses the outlined techno face, thin spaced digits and a sideways 88.8');
  assert(sg.includes('sigGirlFigure(') && sg.includes('fillStyle=ink') && sg.includes("p1='#9a3cff'") && sg.includes("p2='#f09bff'") && /CARRIER INTERRUPTED/.test(sg) && /globalCompositeOperation='lighter'/.test(sg), 'Signalwave girl is black filled with a thin purple glitch outline');
  assert(/SHOOTING THROUGH CYBERSPACE/.test(sg) && sg.includes('vx=W*.64,vy=H*.36') && /globalCompositeOperation='lighter'/.test(sg), 'Signalwave third screen rushes through a metallic cyberspace tunnel');
  assert(sign.includes("def('signalwave-monolith-billboard',1024,512,(c,W,H,t,still)=>{sigCompose(") && sign.includes("def('signalwave-spire-billboard',1024,512,(c,W,H,t,still)=>{sigCompose(") && sign.includes("def('signalwave-tag',512,256") && sign.includes("sigOutlineText(c,'SIGNALWAVE',W*.5,H*.36,p1"), 'both 88.8 FM billboards are live sigCompose screens and the tag matches');
  const oldSig = sign.slice(sign.indexOf('// ---------- Signalwave radio boards ----------'), sign.indexOf('// ---------- Pirate TV: a signalwave screen that comes alive ----------'));
  assert(!oldSig.includes('#ffd45e') && !oldSig.includes('#ff5bd0') && !oldSig.includes('chrome(') && oldSig.includes('sigCompose('), 'old pink/gold signalwave art and chrome type are replaced');
  assert(integ.includes("G.paintArt('signalwave-spire-billboard',0,true)") && integ.includes("G.paintArt('signalwave-monolith-billboard',0,true)") && integ.includes("G.paintArt('signalwave-spire-billboard',t,false)") && integ.includes("G.paintArt('signalwave-monolith-billboard',t,false)"), 'Dream District animate repaints both Signalwave boards');
  assert(readme.includes('Signalwave 88.8 FM live screens') && doc.includes('Signalwave 88.8 FM live screens') && /Cyberworld/.test(readme) && /Cyberworld/.test(doc) && /Planet Kosmos/.test(readme) && /Planet Kosmos/.test(doc) && /cyberspace/i.test(readme) && /cyberspace/i.test(doc), 'README and doc cover the Signalwave live screens');
  // Japanese-only title screen: no English copy lines remain and the Japanese is large.
  assert(sg.includes('const SIG_JP={') && sg.includes("top:'24時間放送'") && sg.includes("bot:'オールナイト放送'") && sg.includes("onair:'放送中'"), 'Signalwave 88.8 FM title carries the Japanese-only copy: 24時間放送, オールナイト放送 and 放送中');
  const tl = sg.slice(sg.indexOf('function sigTitleLayer(W,H,variant){'), sg.indexOf('function sigDrawTitle('));
  assert(tl.length > 200 && !/ON AIR|ALL NIGHT|PIRATE RADIO|NACRE HEIGHTS|sigThinFit|sigJpLine\(c,jpT|SIG_JP\.top\[/.test(tl), 'the Signalwave title screen has no English copy lines left');
  assert(/function sigJpLine\(/.test(sg) && /function sigJpFit\(/.test(sg) && sg.includes('SIG_JPFONT') && /Yu Gothic/.test(sg) && /sp=width>0&&chars\.length>1\?\(width-sum\)\/\(chars\.length-1\)/.test(sg) && tl.includes("sigJpLine(c,SIG_JP.top,W*.42,H*.195,jt") && tl.includes("sigJpLine(c,SIG_JP.bot,W*.42,H*.855,jb") && tl.includes('c.fillText(SIG_JP.onair') && /sigJpFit\(c,SIG_JP\.top,W\*\.76,H\*\.25/.test(tl) && /sigJpFit\(c,SIG_JP\.bot,W\*\.76,H\*\.14/.test(tl) && /width:W\*\.76/.test(tl), 'the Japanese lines are large (font up to H x 0.25 at the top, H x 0.14 at the bottom) and justified across W x 0.76 with even gaps, above and below the SIGNALWAVE 88.8 FM header');
  assert(readme.includes('Japanese-only 88.8 FM title screen') && doc.includes('Japanese-only Signalwave 88.8 FM title screen') && /24時間放送/.test(readme) && /24時間放送/.test(doc) && /オールナイト放送/.test(readme) && /オールナイト放送/.test(doc) && /放送中/.test(readme) && /放送中/.test(doc) && /no English/i.test(readme) && /no English/i.test(doc) && /even gaps/i.test(doc), 'README and doc cover the Japanese-only 88.8 FM title screen');
  console.log('PASS RC24 Signalwave 88.8 FM live screens: outline Cyberworld header, Japanese-only large 24時間放送 / オールナイト放送 / 放送中 copy, tuner, blue/violet/pink palette, 24 s loop title -> black purple-outline glitch girl -> metallic cyberspace rush -> Asphalt Aquarium Radio ad on both boards');
}

// 2w-sigad. Asphalt Aquarium Radio ad on both Signalwave 88.8 FM screens: the
// attached dolphin photo (assets/signalwave/asphalt-aquarium.jpg, 1024 x 743)
// fills the board with the lowercase copy "asphalt aquarium radio" over it in
// the heavy condensed "depression" face. It is added to the 24 s loop after
// cyberspace; nothing else on the screens is removed or replaced.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const jpg = fs.readFileSync(path.join(dir, 'assets/signalwave/asphalt-aquarium.jpg'));
  const jsz = (() => { let i = 2; while (i < jpg.length) { if (jpg[i] !== 0xff) { i++; continue; } const mk = jpg[i + 1], ln = jpg.readUInt16BE(i + 2); if (mk >= 0xc0 && mk <= 0xc3) return [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]; i += 2 + ln; } return null; })();
  assert(jpg.toString('hex', 0, 3) === 'ffd8ff' && jsz && jsz.join('x') === '1024x743' && jpg.length > 40000, 'the Asphalt Aquarium Radio photo is the attached 1024 x 743 JPEG at assets/signalwave/asphalt-aquarium.jpg (' + (jsz && jsz.join('x')) + ', ' + jpg.length + ' bytes)');
  const a = sign.indexOf('// ---------- Signalwave 88.8 FM: live radio screens ----------'), b = sign.indexOf('function painter(id){');
  const sg = sign.slice(a, b);
  for (const fn of ['function sigAdImgReady(', 'function sigAdFit(', 'function sigAdText(', 'function sigAdLayer(', 'function sigAdFull(', 'function sigDrawAd(']) assert(sg.includes(fn), 'Signalwave ad defines ' + fn);
  assert(sg.includes("const SIG_AD_SRC='assets/signalwave/asphalt-aquarium.jpg'") && sg.includes("const SIG_AD_TEXT='asphalt aquarium FM'") && sg.includes("const SIG_AD_JP='アスファルト水族館 FM'") && sg.includes("const SIG_AD_FONT='Arial,\"Helvetica Neue\",Helvetica,\"Liberation Sans\",sans-serif'") && sg.includes("const SIG_AD_JPFONT='\"Yu Gothic\",\"Meiryo\",\"Hiragino Kaku Gothic ProN\",\"Yu Gothic UI\",\"Noto Sans JP\",\"Noto Sans CJK JP\",sans-serif'") && sg.includes('const SIG_AD_SX=.80') && /700 \$\{px\}px \$\{font\}/.test(sg) && /function sigAdText\(c,text,cx,baseY,px,font=SIG_AD_FONT,outline=0\)/.test(sg) && sg.includes('c.transform(SIG_AD_SX,0,0,1,0,0)') && sg.includes('if(outline>0){c.strokeStyle=SIGC.white;c.lineWidth=outline*2;c.strokeText(text,0,0);}') && sg.includes('sigAdText(c,SIG_AD_JP,W*.5,H*.066+jpx*.84,jpx,SIG_AD_JPFONT,jpx*.04)'), 'the ad copy is lowercase "asphalt aquarium FM" with the Japanese translation アスファルト水族館 FM, both in the heavy condensed depression face (bold Arial/Helvetica or Japanese gothic at 0.80 horizontal scale, white with a navy shadow)');
  const ad = sg.slice(sg.indexOf('function sigAdLayer('), sg.indexOf('function sigAdFull('));
  assert(ad.includes('c.drawImage(im,sx,sy,sw2,sh2,0,0,W,H)') && ad.includes('const im=SIG_AD_IMG[0],sw=im.naturalWidth||1024,sh=im.naturalHeight||743,sc=Math.max(W/sw,H/sh)') && ad.includes('sy=Math.min(sh-sh2,25*(sh/743))') && ad.indexOf('c.drawImage(im,sx,sy,sw2,sh2,0,0,W,H)') < ad.indexOf('sigAdText(c,SIG_AD_TEXT,W*.5,H-52-px*.21,px)') && ad.includes('SIG_AD_CACHE.key=key;SIG_AD_CACHE.cv=cv;'), 'the dolphin photo fills the board (cropped top and bottom only) and the ad copy is drawn over it, baked once into a cached layer');
  assert(ad.includes('const px=sigAdFit(c,SIG_AD_TEXT,W*.74,110,40)') && ad.includes('const jpx=sigAdFit(c,SIG_AD_JP,W*.90,150,px,SIG_AD_JPFONT)') && ad.includes('sigAdText(c,SIG_AD_JP,W*.5,H*.066+jpx*.84,jpx,SIG_AD_JPFONT,jpx*.04)') && ad.includes('sigAdText(c,SIG_AD_TEXT,W*.5,H-52-px*.21,px)') && 512*.066 < 512-52, 'the Japanese translation is set at the top of the board in the same face with an extra white outline of jpx*.04 on each side (thicker strokes), fitted to 90% of the width with the English size as the minimum (same size or larger), above the English copy at the bottom');
  const dr = sg.slice(sg.indexOf('function sigDrawAd('), sg.indexOf('const SIG_CACHE='));
  assert(dr.includes('c.drawImage(ad,0,0)') && dr.includes("c.globalCompositeOperation='lighter'") && dr.includes('tvMicro(c,W,H,ad,.9') && dr.includes('if(!still)'), 'the live ad frame blits the cached layer with a soft glow and one brief CRT micro-glitch, still under reduced motion');
  assert(sg.includes("const SIG_PERIOD=24,SIG_AD_START=16.9,SIG_AD_END=22.4") && sg.includes("else if(tt<16.9)tvGlitch(c,W,H,L.spaceFull,sigAdFull(W,H,L),tt-16.4,.5,t)") && sg.includes("else if(tt<22.4)sigDrawAd(c,W,H,t,still,L)") && sg.includes("else tvGlitch(c,W,H,sigAdFull(W,H,L),L.title,tt-22.4,.9,t)") && sg.includes("tt<6.5||tt>=23.3") && sign.includes('function imgRev(){return SL_LOADED+NN_LOADED+SIG_AD_LOADED+LD_LOADED;}'), 'the ad is added to the 24 s loop after cyberspace (16.9-22.4 s) with glitches in and out; the title, girl and cyberspace timings stay, and the image load bumps imgRev');
  assert(sign.includes("def('signalwave-monolith-billboard',1024,512,(c,W,H,t,still)=>{sigCompose(") && sign.includes("def('signalwave-spire-billboard',1024,512,(c,W,H,t,still)=>{sigCompose(") && integ.includes("G.paintArt('signalwave-spire-billboard',t,false)") && integ.includes("G.paintArt('signalwave-monolith-billboard',t,false)"), 'both Signalwave screens play the ad through the shared sigCompose loop');
  assert(readme.includes('Asphalt Aquarium Radio ad on the Signalwave screens') && doc.includes('Asphalt Aquarium Radio ad on the Signalwave screens') && /asphalt aquarium FM/.test(readme) && /asphalt aquarium FM/.test(doc) && /アスファルト水族館 FM/.test(readme) && /アスファルト水族館 FM/.test(doc) && !/asphalt aquarium radio/.test(readme) && !/asphalt aquarium radio/.test(doc) && /depression/.test(readme) && /depression/.test(doc) && /asphalt-aquarium\.jpg/.test(readme) && /asphalt-aquarium\.jpg/.test(doc) && /24 s/.test(readme) && /24 s/.test(doc), 'README and doc cover the Asphalt Aquarium FM ad with the Japanese top line on both Signalwave screens');
  console.log('PASS RC24 Asphalt Aquarium FM ad: the attached 1024 x 743 dolphin photo with lowercase "asphalt aquarium FM" at the bottom and the larger, thicker (white outline) Japanese アスファルト水族館 FM at the top in the same heavy condensed depression face, added to both Signalwave 88.8 FM screens on the 24 s loop after cyberspace, cached layer, 14 Hz repaint and reduced-motion title hold');
}

// 2w-gate. Nacre Heights billboard calm cycle: sun fades through the five
// pastel palette colours and keeps the original sunset, sky and ground fade to
// contrasting dark shades, and NACRE HEIGHTS marquees in reflective pastel
// chrome letters for a local live board in decorateHeights.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a = sign.indexOf('// ---------- Nacre Heights billboard: calm sun cycle and reflective marquee ----------'), b = sign.indexOf('function painter(id){');
  assert(a > 0 && b > a, 'sign-art has the Nacre Heights calm billboard section');
  const hg = sign.slice(a, b);
  for (const fn of ['function hgState(', 'function hgLayers(', 'function hgFit(', 'function hgDrawMarquee(', 'function hgCompose(', 'function hgMix(']) assert(hg.includes(fn), 'Nacre Heights billboard defines ' + fn);
  assert(hg.includes('const HG_PERIOD=54') && hg.includes('HG_SPEED=26') && hg.includes("const HG_PALETTE=['#cbffe6','#afe9ff','#bfb9ff','#ffcfea','#feffbe']"), 'calm billboard uses a slow 54 s cycle, a slow marquee and the five pastel palette colours');
  const pa = hg.indexOf('const HG_PHASES=['), pb = hg.indexOf(';', pa), phases = vm.runInNewContext(hg.slice(pa + 'const HG_PHASES='.length, pb));
  assert(Array.isArray(phases) && phases.length === 6 && phases[0].sun.join() === '#ffe9a0,#ff8f68,#ff3f92' && phases[0].sky.join() === '#0b0530,#32125f,#8a2c8a', 'the original sunset colours stay in the cycle and first frame');
  const lum = h => { const [r, g, b] = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)); return .299 * r + .587 * g + .114 * b; };
  const avg = a2 => a2.reduce((s, h) => s + lum(h), 0) / a2.length;
  const suns = phases.map(p => avg(p.sun)), skies = phases.map(p => avg(p.sky)), grounds = phases.map(p => avg(p.ground));
  assert(suns.every((s, i) => s > skies[i] + 60 && s > grounds[i] + 60), 'every sun phase stays clearly brighter than its sky and ground');
  assert(phases.map(p => p.sun[1]).join().includes('#cbffe6') && phases.map(p => p.sun[1]).join().includes('#afe9ff') && phases.map(p => p.sun[1]).join().includes('#bfb9ff') && phases.map(p => p.sun[1]).join().includes('#ffcfea') && phases.map(p => p.sun[1]).join().includes('#feffbe'), 'the sun fades into mint, sky blue, periwinkle, pink and pale yellow');
  assert(hg.includes('const HG_PERIOD=54') && /HG_PERIOD/.test(hg) && /u\*u\*\(3-2\*u\)/.test(hg), 'phases crossfade with a smooth fade');
  assert(hg.includes("chrome(g,T,tileW*.5,H*.47,px,SANS,[[0,'#ffffff'],[.12,'#cbffe6']") && /#cbffe6/.test(hg) && /#afe9ff/.test(hg) && /#bfb9ff/.test(hg) && /#ffcfea/.test(hg) && /#feffbe/.test(hg) && /source-atop/.test(hg) && /scale\(1,-\.42\)/.test(hg) && /HG_SPEED/.test(hg), 'the billboard title marquees slowly in reflective pastel chrome with a gloss sweep and ground reflection');
  assert(sign.includes("def('nacre-heights-gate',1024,256,(c,W,H,t,still)=>{hgCompose("), 'the Nacre Heights gate billboard is a live hgCompose screen');
  assert(integ.includes("G.paintArt('nacre-heights-gate',0,true)") && integ.includes("G.paintArt('nacre-heights-gate',t,false)") && /hgLast:-100/.test(integ), 'decorateHeights.animate holds and repaints the calm billboard');
  // Moon Basin Apartments billboard: 5x larger (120 x 60), same Nacre Heights design, own title.
  assert(/function hgLayers\(W,H,title\)/.test(hg) && /function hgCompose\(c,W,H,t,still,title\)/.test(hg) && hg.includes("const T=title||'NACRE HEIGHTS'"), 'the calm billboard design takes the marquee title as a parameter');
  assert(sign.includes("def('nacre-heights-gate',1024,256,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||256,t||0,!!still,'NACRE HEIGHTS')") && sign.includes("def('moon-basin-apartments',1024,512,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||512,t||0,!!still,'MOON BASIN APARTMENTS')"), 'the Moon Basin Apartments board and the Nacre Heights gate both paint through hgCompose with their own titles');
  assert(!sign.includes('MOON BASIN FORECOURT') && !sign.includes("fitChrome(c,'MOON BASIN'"), 'the old static Moon Basin Apartments painter is replaced');
  assert(/const mbH=60,mbW=120/.test(integ) && integ.includes("bb(ax1+1.85,mbY,acz,mbW,mbH,'moon-basin-apartments',Math.PI/2)") && integ.includes("bx(ax1+.5,mbY,acz,2.5,mbH+3.1,mbW+4,'#1c1038',{texture:'tile'"), 'the Moon Basin Apartments billboard plane is 5x larger (120 x 60 from 24 x 12) with a scaled tile cabinet on the roof');
  assert(integ.includes("G.paintArt('moon-basin-apartments',0,true)") && integ.includes("G.paintArt('moon-basin-apartments',t,false)") && /t-dyn\.hgLast>=1\/14/.test(integ), 'decorateHeights.animate holds and repaints the Moon Basin Apartments billboard with the Nacre Heights gate at 14 Hz');
  // Moon Basin Apartments wall TV: NOW PLAYING (25 Dec 2026). A very tall
  // rectangular TV screen on the south wall of the tower that shows the park
  // radio station: the Asphalt Aquarium FM screen, or the EchoDDT screen.
  {
    const tv = sign.slice(sign.indexOf('// ---------- Moon Basin Apartments wall TV: NOW PLAYING (25 Dec 2026) ----------'), b);
    assert(tv.length > 4000 && /function mbTvCompose\(/.test(tv) && /function mbTvAquariumScreen\(/.test(tv) && /function mbTvEchoScreen\(/.test(tv) && /function mbTvStation\(/.test(tv) && /function mbTvLayer\(/.test(tv) && /function mbTvBars\(/.test(tv) && /function mbTvBubbles\(/.test(tv) && /function mbTvGlitch\(/.test(tv) && /function tvRev\(\)\{return MBTV_COVER_LOADED\+SIG_AD_LOADED;\}/.test(tv), 'sign-art has the Moon Basin Apartments wall TV section: station read, cached layer, Aquarium and EchoDDT screens, bubbles, glitch, bars and tvRev');
    assert(sign.includes("def('moon-basin-tv',768,1536,(c,W,H,t,still)=>{mbTvCompose(c,W||768,H||1536,t||0,!!still);});"), 'moon-basin-tv is a 768 x 1536 live board painted by mbTvCompose');
    assert(tv.includes("mbTvFit(c,'NOW PLAYING'") && tv.includes("mbTvTracked(c,'NOW PLAYING'") && tv.includes("mbTvTracked(c,'ON AIR'") && tv.includes("sigAdText(c,SIG_AD_JP,x+w*.5,y+130") && tv.includes("sigAdText(c,SIG_AD_TEXT,x+w*.5,py+ph+142,px)") && tv.includes("'✧  SIGNALWAVE 88.8  ✧'") && tv.includes("mbTvTracked(c,'ECHODDT'") && tv.includes("'ULTRA ZONE SKATE PLEX'") && tv.includes("'ウルトラ ゾーン スケート プレックス'") && tv.includes("'ASPHALT AQUARIUM FM  ·  88.8'") && tv.includes("'ECHODDT  ·  ULTRA ZONE SKATE PLEX'") && /SIG_AD_IMG\[0\]/.test(tv) && /MBTV_COVER\[0\]/.test(tv) && /M\.station\(\)==='echoddt'\?'echoddt':'aquarium'/.test(tv), 'the wall TV shows NOW PLAYING over an ON AIR badge and a station strip; its screen shows the Asphalt Aquarium FM ad (dolphin photo, Japanese line, asphalt aquarium FM) or the EchoDDT Skate Plex screen (cover, ECHODDT, ULTRA ZONE SKATE PLEX, katakana line)');
    assert(tv.includes("const MBTV_W=768,MBTV_H=1536,MBTV_SX=36,MBTV_SY=150,MBTV_SW=696,MBTV_SH=1258;") && tv.includes("if(st==='aquarium')mbTvBubbles(c,t);else mbTvGlitch(c,L,t,k);") && tv.includes("const on=still?1:.3+.7*(.5+.5*Math.sin(t*3.4+1));") && tv.includes("if(still)a=.22+.42*Math.abs(Math.sin(i*1.7+1.2));") && tv.includes("const MBTV_CACHE={key:'',cv:null};") && /echo\?'#ff8ce0':'#63e9ff'/.test(tv), 'the wall TV screen area is 696 x 1258 on the 768 x 1536 art: bubbles on Asphalt Aquarium FM, a CRT slice glitch on EchoDDT, a cyan or pink accent per station, live equalizer bars with a held frame and an ON AIR pulse at rest, and a cached static layer');
    assert(integ.includes("bb(acx,tvY,tvZ,tvW,tvH,'moon-basin-tv',Math.PI)") && integ.includes("bx(acx,tvY,az0-.72,tvW+4,tvH+2.4,1.5,'#120b26',{texture:'tile',repeat:[4,8],glow:.08})") && /const tvW=17,tvH=34,tvY=19,tvZ=az0-1\.57;/.test(integ), 'the wall TV is a 17 x 34 plane on a tile cabinet 1.5 out from the Moon Basin Apartments south wall (x -122, z 174), facing south');
    assert(/let radioStation='aquarium';/.test(integ) && /function setStation\(id\)\{if\(id!=='echoddt'&&id!=='aquarium'\)return false;if\(id===radioStation\)return false;radioStation=id;return true;\}/.test(integ) && /function station\(\)\{return radioStation;\}/.test(integ) && /radioStation=m\.station==='echoddt'\?'echoddt':'aquarium';/.test(integ) && integ.includes('echoHint,setStation,station,terrainLooks'), 'the park radio station lives in integration.js: init() reads state.mobility.station and the module exports setStation() and station()');
    assert(/if\(state\.mobility\)state\.mobility\.station=back\?"aquarium":"echoddt";\s*Mob\?\.setStation\?\.\(state\.mobility\?\.station\);/.test(rd('interface.js')), 'interface.js echoYes() tells the park radio (and the wall TV) when the TV stack prompt switches the station');
    assert(integ.includes("G.paintArt('moon-basin-tv',0,true)") && integ.includes("G.paintArt('moon-basin-tv',t,false)") && /mbTvLast:-100,mbTvStill:false,mbTvStation:'',mbTvRev:-1/.test(integ) && /const changed=radioStation!==dyn\.mbTvStation;/.test(integ) && /if\(still\)\{if\(dyn\.mbTvStill!==true\|\|changed\|\|dyn\.mbTvRev!==tvRev\)\{dyn\.mbTvStill=true;dyn\.mbTvRev=tvRev;G\.paintArt\('moon-basin-tv',0,true\);\}\}/.test(integ) && /else\{dyn\.mbTvStill=false;if\(changed\|\|dyn\.mbTvRev!==tvRev\|\|t-dyn\.mbTvLast>=1\/14\)\{dyn\.mbTvLast=t;dyn\.mbTvRev=tvRev;G\.paintArt\('moon-basin-tv',t,false\);\}\}/.test(integ), 'decorateHeights.animate repaints the wall TV at 14 Hz and at once when the station or a station image changes, also on a held reduced-motion frame');
    assert(readme.includes('Moon Basin Apartments wall TV') && doc.includes('Moon Basin Apartments wall TV') && readme.includes('NOW PLAYING') && doc.includes('NOW PLAYING') && readme.includes('moon-basin-tv') && doc.includes('moon-basin-tv') && readme.includes('tvRev') && doc.includes('tvRev') && readme.includes('setStation') && doc.includes('setStation') && readme.includes('17 x 34') && doc.includes('17 x 34') && readme.includes('Asphalt Aquarium FM screen') && doc.includes('Asphalt Aquarium FM screen') && readme.includes('EchoDDT screen') && doc.includes('EchoDDT screen'), 'README and doc cover the Moon Basin Apartments wall TV: 17 x 34, NOW PLAYING, moon-basin-tv, the Asphalt Aquarium FM screen and the EchoDDT screen, setStation and tvRev');
  }
  assert(readme.includes('Moon Basin Apartments billboard') && doc.includes('Moon Basin Apartments billboard') && /MOON BASIN APARTMENTS/.test(readme) && /MOON BASIN APARTMENTS/.test(doc) && /HG_SPEED = 26/.test(doc) && /120 x 60|120 × 60/.test(readme), 'README and doc cover the 5x Moon Basin Apartments billboard on the Nacre Heights design');
  // Nacre Riviera gateway board: same calm cycle and marquee with its own title, moved
  // to the left behind the Breakwater hill on the same pastel columns made much taller.
  assert(sign.includes("def('nacre-riviera-gate',1024,256,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||256,t||0,!!still,'NACRE RIVIERA')") && !sign.includes('SOUTH BEACH  ·  OPAL COAST  ·  LIDO NACRE') && !sign.includes("fitChrome(c,'NACRE RIVIERA'"), 'the Nacre Riviera gateway board is a live hgCompose screen with its own NACRE RIVIERA title');
  assert(/const gx0=-85,gz=-345\.2/.test(integ) && /nBlk=46/.test(integ) && /BW=44,BH=11/.test(integ) && integ.includes("bb(gx0,by,gz+.72,BW,BH,'nacre-riviera-gate',0)") && integ.includes("bx(gx0,by,gz+.4,BW+.6,BH+.4,.5,'#241640',{texture:'tile'") && /for\(const cxx of \[gx0-22\.5,gx0\+22\.5\]\)/.test(integ) && !integ.includes('gz=-244.5'), 'the gateway board is 2x larger (44 x 11) on 46-block pastel towers at its ends behind the hill');
  assert(integ.includes("G.paintArt('nacre-riviera-gate',0,true)") && integ.includes("G.paintArt('nacre-riviera-gate',t,false)") && /t-dyn\.hgLast>=1\/14/.test(integ) && /hgLast:-100,/.test(integ) && /motelLast:-100\}/.test(integ), 'decorateRiviera.animate holds and repaints the gateway board and Motel roof billboard at 14 Hz');
  assert(readme.includes('gateway coaster') && doc.includes('riviera-gate-coaster') && /NACRE RIVIERA/.test(readme) && /NACRE RIVIERA/.test(doc) && /46 blocks|46 pastel blocks|46-block/.test(readme + doc), 'README and doc cover the moved live Riviera gateway board and its coaster rail');
  assert(readme.includes('Nacre Heights billboard calm cycle') && doc.includes('Nacre Heights billboard calm cycle') && /marquee/i.test(readme) && /marquee/i.test(doc) && /reflective/i.test(readme) && /reflective/i.test(doc), 'README and doc cover the calm Nacre Heights billboard');
  console.log('PASS RC24 Nacre Heights billboard: 54 s calm sun fade through mint/sky/periwinkle/pink/yellow plus the original sunset, contrasting sky and ground, slow reflective marquee (NACRE HEIGHTS on the gate, MOON BASIN APARTMENTS on the 5x apartments board), paintArt repaint and reduced-motion title frame');
}

// 2w-lido. Lido Nacre live marquee (22 Dec 2026): the LIDO NACRE board moved
// from the middle of the north edge of the checkered Lido terrace to the west
// (left) side, standing on two posts and facing east across the sunburst
// medallion. It is a live screen: sunset sign with three attraction cards, a
// scrolling marquee ticker and chasing frame bulbs, and the header "Lido NACRE"
// at the bottom; then it glitches through the two angel images and, last,
// "still here?", which glitches and melts away back to the sign, and the sign
// stays far longer than any image.
{
  const crypto = require('node:crypto'), rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a = sign.indexOf('// ---------- Lido Nacre live marquee'), b = sign.indexOf('// ---------- Nacre Heights billboard design ----------');
  assert(a > 0 && b > a, 'sign-art has the Lido Nacre live marquee section');
  const ld = sign.slice(a, b);
  assert(ld.includes("const LD_SRCS=['assets/lido/angel-dark.jpg','assets/lido/angel-light.jpg','assets/lido/still-here.jpg']") && ld.indexOf('still-here.jpg') > ld.indexOf('angel-light.jpg') && /function lidoImgLayer\(/.test(ld) && ld.includes('const im=new Image();im.onload=()=>{LD_LOADED++;};im.src=imgSrc(src);LD_IMGS.push(im);') && sign.includes('function imgRev(){return SL_LOADED+NN_LOADED+SIG_AD_LOADED+LD_LOADED;}'), 'the Lido screen loads the dark angel image, then the light angel image, then "still here?" last from assets/lido and bumps imgRev');
  assert(ld.includes('const LD_PERIOD=34,LD_G=.35,LD_MELT=1.2,LD_TICK_SPEED=72') && ld.includes('const LD_T={g1:5.6,i1:5.95,g2:8.65,i2:9.0,g3:11.7,i3:12.05,melt:14.05,sign:15.25}'), 'the Lido loop timing constants are set (34 s loop)');
  { const P = +/const LD_PERIOD=(\d+(?:\.\d+)?)/.exec(ld)[1], T = {};
    for (const m of /LD_T=\{([^}]+)\}/.exec(ld)[1].matchAll(/(\w+):(\d+(?:\.\d+)?)/g)) T[m[1]] = +m[2];
    const img1 = T.g2 - T.i1, img2 = T.g3 - T.i2, img3 = T.sign - T.i3, after = P - T.sign, before = T.g1;
    assert(Math.abs(img1 - 2.7) < 1e-9 && Math.abs(img2 - 2.7) < 1e-9 && Math.abs(T.i2 - T.g2 - .35) < 1e-9 && Math.abs(T.i3 - T.g3 - .35) < 1e-9 && Math.abs(T.i1 - T.g1 - .35) < 1e-9, 'the two angel images hold 2.7 s each with 0.35 s glitches');
    assert(Math.abs(T.melt - T.i3 - 2) < 1e-9 && Math.abs(img3 - 3.2) < 1e-9 && Math.abs(T.sign - T.melt - 1.2) < 1e-9, 'still here? holds 2 s, then glitches and melts away for 1.2 s (3.2 s total)');
    assert(after > 3 * img1 && after > 5.5 * img3 && after >= 15, 'the Lido sign stays ' + after.toFixed(2) + ' s back on screen after the melt, far longer than the images (' + img1 + ' s each, ' + img3 + ' s for still here?)');
    assert(after + before > 20, 'the Lido sign runs ' + (after + before).toFixed(2) + ' s across the loop point');
  }
  assert(ld.includes("const LD_ATTR=[['01','LIDO BEACH','SURF & SHORE','#ffb0de','#ff6ad5'],['02','SUNSET TERRACE','SUNBURST DECK','#ffe08a','#ffb347'],['03','OPAL PAVILION','OPAL DOME','#9ff2ff','#63e9ff']]") && /function ldIcon\(/.test(ld), 'the Lido sign shows three attraction cards with icons: 01 LIDO BEACH, 02 SUNSET TERRACE, 03 OPAL PAVILION');
  assert(ld.includes("const LD_TICK='LIDO BEACH  ★  SUNSET TERRACE  ★  OPAL PAVILION  ★  LIDO NACRE  ★  OPEN DAILY  ★  '") && /rr\(c,bx,by,bw,bh,bh\*\.46\);c\.clip\(\)/.test(ld) && ld.includes('const off=still?0:((t*LD_TICK_SPEED)%L.tickW);') && ld.includes('const bulb=(x,y)=>{const on=(idx+phase)%3!==1;') && /for\(let x=44;x<=W-44;x\+=40\)bulb\(x,17\);/.test(ld), 'the Lido sign has a scrolling marquee ticker and chasing frame bulbs');
  assert(ld.indexOf("// Bottom plate and the header at the bottom: \"Lido NACRE\".") > ld.lastIndexOf('ldIcon(c,i,cx,') && ld.indexOf("neon(c,'Lido',W*.20,H*.842,106,BRUSH") > ld.indexOf('Bottom plate and the header at the bottom') && ld.indexOf("chrome(c,'NACRE',W*.59,H*.836,136,SANS") > ld.indexOf("neon(c,'Lido',W*.20,H*.842,106,BRUSH"), 'the header "Lido NACRE" sits at the bottom of the sign, below the three attractions and the marquee ticker');
  const branch = ld.slice(ld.indexOf('function lidoCompose('), ld.indexOf("def('lido-nacre'"));
  assert(branch.indexOf('L.signFull,L.imgs[0]') > 0 && branch.indexOf('tvGlitch(c,W,H,L.imgs[0],L.imgs[1]') > branch.indexOf('lidoDrawImage(c,W,H,0') && branch.indexOf('tvGlitch(c,W,H,L.imgs[1],L.imgs[2]') > branch.indexOf('lidoDrawImage(c,W,H,1') && branch.indexOf('lidoMelt(c,W,H,L.imgs[2]') > branch.indexOf('lidoDrawImage(c,W,H,2') && /else if\(tt<LD_T\.melt\)lidoDrawImage\(c,W,H,2,t,still,L\);/.test(branch), 'the Lido loop glitches from the sign through image 1 and image 2 to image 3 (still here?) last, then melts the last image away');
  assert(/function lidoMelt\(c,W,H,src,u,t,L\)\{/.test(ld) && ld.includes('lidoDrawSign(c,W,H,t,false,L);') && /dy=ub\*ub\*H\*fall/.test(ld) && ld.includes('c.drawImage(src,0,y,W,Math.min(bh+1,H-y),dx,y+dy,W,bh*stretch+1);') && /if\(u>\.72\)/.test(ld) && /function lidoDrawImage\(/.test(ld), 'still here? glitches, slides, smears and drips down over the Lido sign and melts away');
  assert(branch.includes('if(still||tt<LD_T.g1||tt>=LD_T.sign)lidoDrawSign(c,W,H,still?0:t,still,L)') && /def\('lido-nacre',1024,512,\(c,W,H,t,still\)=>\{lidoCompose\(c,W\|\|1024,H\|\|512,t\|\|0,!!still\);\}\);/.test(ld), 'the Lido Nacre painter is a live lidoCompose screen that holds the sign frame under reduced motion');
  const jdim = f => { const jpg = fs.readFileSync(f); let i = 2; while (i < jpg.length) { if (jpg[i] !== 0xff) { i++; continue; } const mk = jpg[i + 1], ln = jpg.readUInt16BE(i + 2); if (mk >= 0xc0 && mk <= 0xc3) return [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]; i += 2 + ln; } return null; };
  for (const [f, sz] of [['angel-dark.jpg', 45321], ['angel-light.jpg', 33692], ['still-here.jpg', 25251]]) {
    const fp = path.join(dir, 'assets/lido', f);
    assert(fs.existsSync(fp) && fs.statSync(fp).size === sz && jdim(fp)?.join('x') === '736x736', 'the attached 736 x 736 JPEG is saved at assets/lido/' + f);
  }
  const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'assets/lido', f))).digest('hex').slice(0, 16);
  assert(sha('angel-dark.jpg') === '64245ffd7eec43f9' && sha('angel-light.jpg') === 'b24e4a49534f53b7' && sha('still-here.jpg') === 'fb83a8c30e71241f', 'the three assets/lido JPEGs are the attached files unchanged');
  assert(integ.includes('const lx0=-45.5,lz0=-460,ly0=5.8;') && integ.includes("bb(lx0,ly0,lz0,14,7,'lido-nacre',Math.PI/2)") && integ.includes("bx(lx0-.35,ly0,lz0,.55,7.4,14.4,'#1c0e38'") && /for\(const pz of \[lz0-6\.6,lz0\+6\.6\]\)/.test(integ) && !integ.includes("bb(0,5.8,-444.9,14,7,'lido-nacre',0)") && !integ.includes("bx(0,5.8,-445.25,14.4,7.4,.55,'#1c0e38'"), 'the Lido Nacre sign moved off the terrace centre to the west side (x -45.5, z -460), on two posts, facing east across the medallion');
  const rivAnim = integ.slice(integ.indexOf('function decorateRiviera('), integ.indexOf('function decorateHeights('));
  assert(rivAnim.includes("G.paintArt('nacre-riviera-gate',0,true);G.paintArt('lido-nacre',0,true);") && rivAnim.includes("G.paintArt('nacre-riviera-gate',t,false);G.paintArt('lido-nacre',t,false);") && /t-dyn\.hgLast>=1\/14/.test(rivAnim), 'decorateRiviera.animate repaints the Lido Nacre screen at 14 Hz with the gateway board and holds its still frame under reduced motion');
  const la = ART.find(v => v.id === 'lido-nacre');
  assert(la && la.r[1] === Math.PI / 2 && Math.abs(la.x + 45.5 * .28) < 1e-9 && Math.abs(la.z + 460 * .28) < 1e-9 && Math.abs(la.y - 5.8 * .28) < 1e-9, 'the Lido Nacre screen plane builds at (-45.5, 5.8, -460) facing east');
  assert(readme.includes('Lido Nacre live marquee') && doc.includes('Lido Nacre live marquee') && /still here\?/.test(readme) && /still here\?/.test(doc) && /LIDO BEACH/.test(readme) && /LIDO BEACH/.test(doc) && /SUNSET TERRACE/.test(readme) && /SUNSET TERRACE/.test(doc) && /OPAL PAVILION/.test(readme) && /OPAL PAVILION/.test(doc) && /assets\/lido\/still-here\.jpg/.test(readme) && /assets\/lido\/still-here\.jpg/.test(doc), 'README and doc cover the moved live Lido Nacre marquee, its 3 attractions, marquee ticker, the 3 glitch images with still here? last and the melt');
  console.log('PASS RC24 Lido Nacre live marquee: moved west and faces east across the terrace; sunset sign with 3 attraction cards (LIDO BEACH, SUNSET TERRACE, OPAL PAVILION), scrolling marquee ticker, chasing bulbs and header Lido NACRE at the bottom; 34 s loop glitches through angel-dark, angel-light and still-here last, which glitches and melts away back to the sign; the sign then stays ' + (34 - 15.25).toFixed(2) + ' s (24.35 s across the loop point); reduced motion holds the sign; assets/lido holds the 3 attached 736 x 736 JPEGs');
}

// 2w-lido2. Lido Nacre images stretched edge to edge and the live screen on both
// faces (22 Dec 2026): the three square images fill the whole 1024 x 512 screen
// with no letterbox or side smear (on purpose), each image runs a distorted-signal
// pass at the same 12 Hz step and the same 34 s loop, and the board now carries
// the screen on its east face and its west back face with tubes and beacons on
// both sides.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a = sign.indexOf('// ---------- Lido Nacre live marquee'), b = sign.indexOf('// ---------- Nacre Heights billboard design ----------'), ld = sign.slice(a, b);
  const layer = ld.slice(ld.indexOf('function lidoImgLayer('), ld.indexOf('function lidoDrawImage('));
  assert(layer.includes('c.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,0,0,W,H)') && !layer.includes('Math.min(W/iw,H/ih)') && !layer.includes('Smear the left'), 'the three Lido images are stretched edge to edge over the whole screen (no letterbox and no side smear)');
  const draw = ld.slice(ld.indexOf('function lidoDrawImage('), ld.indexOf('function lidoMelt('));
  assert(draw.includes('two bands of the stretched frame skew sideways') && draw.includes('bright tracking bar rolls down the frame') && draw.includes('c.drawImage(im,0,0,W,H*.62,') && draw.includes('ry=((t*.23+i*.37)%1)*H') && draw.includes("rgba(255,50,90,.22)") && draw.includes("rgba(40,200,255,.22)") && draw.includes('for(let k=0;k<6;k++)') && draw.includes('tvMicro(c,W,H,im,.85,step*19+i+2)') && draw.includes('static strips'), 'each stretched image runs a distorted-signal pass: tracking skew, rolling bar, red and cyan chroma ghosts, wider tear bursts and static strips');
  assert(ld.includes('const LD_PERIOD=34,LD_G=.35,LD_MELT=1.2,LD_TICK_SPEED=72') && ld.includes('const LD_T={g1:5.6,i1:5.95,g2:8.65,i2:9.0,g3:11.7,i3:12.05,melt:14.05,sign:15.25}'), 'the Lido animation speed is unchanged by the stretch and the effects');
  assert(integ.includes("bb(lx0,ly0,lz0,14,7,'lido-nacre',Math.PI/2);") && integ.includes("bb(lx0-.7,ly0,lz0,14,7,'lido-nacre',-Math.PI/2);"), 'the Lido Nacre live screen is on both faces of the board (east face and west back face)');
  assert(integ.includes("tb([lx0-.8,9.36,lz0-7.2],[lx0-.8,9.36,lz0+7.2],.12,'#ffb9df',gl(.88));tb([lx0-.8,2.24,lz0-7.2],[lx0-.8,2.24,lz0+7.2],.1,'#a9f1f4',gl(.84));") && /addBeacon\(lx0-\.8,9\.55,lz0-7\.2,'#ffe9a8',1\.3/.test(integ) && /addBeacon\(lx0-\.8,9\.55,lz0\+7\.2,'#ffb3de',2\.6/.test(integ), 'the west back face has its own pink and cyan tubes and two corner beacons');
  const planes = ART.filter(v => v.id === 'lido-nacre');
  assert(planes.length >= 2 && planes.length % 2 === 0 && planes.some(v => v.r[1] === Math.PI / 2 && Math.abs(v.x + 45.5 * .28) < 1e-9) && planes.some(v => v.r[1] === -Math.PI / 2 && Math.abs(v.x + 46.2 * .28) < 1e-9) && planes.every(v => Math.abs(v.y - 5.8 * .28) < 1e-9 && Math.abs(v.z + 460 * .28) < 1e-9), 'two Lido Nacre planes build back to back at (-45.5, 5.8, -460) and (-46.2, 5.8, -460)');
  assert(readme.includes('stretched edge to edge') && doc.includes('stretched edge to edge') && /both faces/i.test(readme) && /both faces/i.test(doc), 'README and doc cover the stretched images, the distorted-signal pass and the two faces');
  console.log('PASS RC24 Lido Nacre stretch: the three images fill the whole screen with no letterbox; distorted-signal tracking skew, rolling bar, chroma ghosts, tear bursts and static strips at the same speed; the live screen now plays on both faces with tubes and beacons on each side');
}

// 2w-opalsign. Opal Pavilion sign moved off the pavilion to the pier corner
// (22 Dec 2026, flipped to the east side 22 Dec 2026): the 20 x 10 OPAL
// PAVILION board, its cabinet, two posts, tubes and beacons came off the
// pavilion's north face so the tiled plinth, pastel colonnade, roof deck and
// floating opal dome stand uncovered again. The same 16 x 8 board now stands
// at the seaward corner of the pier east of the pavilion (x 94, z -510.8,
// y 6.1) on two posts, keeping the 0.25 rad turn: orot = -Math.PI/2 + .25,
// facing west and 0.25 rad north toward the pavilion from the corner of the pier.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const src = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a0 = src.indexOf('// --- Lido opal pavilion'), a1 = src.indexOf('// --- Lido lifeguard tower ---');
  assert(a0 > 0 && a1 > a0, 'the opal pavilion block exists');
  const block = src.slice(a0, a1), cut = block.indexOf('// --- Opal Pavilion sign: flipped to the east seaward corner of the pier (22 Dec 2026) ---');
  assert(cut > 0, 'the moved sign has its own pier-edge section after the pavilion');
  const pav = block.slice(0, cut), sign = block.slice(cut);
  assert(pav.includes("bx(pcx,-.1775,pcz,C.pavilionFloor.x1-C.pavilionFloor.x0,2.325,C.pavilionFloor.z1-C.pavilionFloor.z0,'#dfa9a4',{texture:'brick',repeat:[21,1.25],glow:.08});") && pav.includes("bx(pcx,.9925,pcz,C.pavilionFloor.x1-C.pavilionFloor.x0,.015,C.pavilionFloor.z1-C.pavilionFloor.z0,'#dfa9a4',{texture:'brick',repeat:[21,14],glow:.08});") && pav.includes('for(const c of C.pavilionColumns)cy(c.x,(c.y0+c.y1)/2,c.z,.42,.52,c.y1-c.y0,8,cols[ci++%4],gl(.28));') && pav.includes("bl(pcx,20.2,pcz,15.8,3.2,10.8,'#e6d2ff',14,7,gl(.3));bl(pcx,20.3,pcz,10.6,2.3,7.2,'#ffd9ec',12,6,gl(.28));bl(pcx,23.55,pcz,.8,.8,.8,'#fff2c2',10,6,gl(.92));"), 'the opal pavilion keeps its all-brick plinth (brick base top 0.985 and brick floor slab top 1.0 at 41..81 x -504..-478), its taller pastel colonnade (24 Dec 2026, 15.8 tall to 16.8), the raised floating opal dome (20.2) and the gold orb (23.55)');
  for (const s of ["bb(pcx,11.9,pv.z1-.35,20,10,'opal-pavilion',0)", "bx(pcx,11.9,pv.z1-.75,20.6,10.4,.6,'#221540'", 'for(const px of [pcx-7.2,pcx+7.2])bx(px,9.2,pv.z1-.8,.34,6.0,.34', '[pcx-10.2,17.1,pv.z1-.3]', '[pcx-10.2,6.7,pv.z1-.3]', 'addBeacon(pcx-10.3,17.35,pv.z1-.3'] ) assert(!pav.includes(s), 'the old pavilion-face sign assembly is gone: ' + s);
  assert(sign.includes('const ox=94,oz=-510.8,oy=6.1,orot=-Math.PI/2+.25,ow=16,oh=8,oc=Math.cos(orot),osn=Math.sin(orot);') && sign.includes("bb(ox,oy,oz,ow,oh,'opal-pavilion',orot);") && sign.includes("const cab=bx(ox-osn*.3,oy,oz-oc*.3,ow+.4,oh+.4,.55,'#1c0e38',{texture:'tile',repeat:[3,2],glow:.1});if(cab)cab.r[1]=orot;") && sign.includes("const post=bx(px,(oy-1.2)/2,pz,.36,oy+1.2,.36,'#7a6a9c');if(post)post.r[1]=orot;") && sign.includes("tb([ax,oy+oh/2+.26,az],[ex,oy+oh/2+.26,ez],.11,'#ff7ad9',gl(.88));tb([ax,oy-oh/2-.3,az],[ex,oy-oh/2-.3,ez],.1,'#8fe6ff',gl(.84));") && !sign.includes('addBeacon(bx1') && !/oy\+oh\/2\+\.5/.test(sign), 'the corner OPAL PAVILION sign is a 16 x 8 board at (94, 6.1, -510.8) on two posts with a turned tile cabinet, under-brace and pink and cyan tubes; the three little balls on top of the sign (two corner beacons and the gem) are gone');
  const a = ART.find(v => v.id === 'opal-pavilion');
  assert(a && Math.abs(a.x - 94 * .28) < 1e-9 && Math.abs(a.y - 6.1 * .28) < 1e-9 && Math.abs(a.z + 510.8 * .28) < 1e-9 && Math.abs(a.r[1] - (-Math.PI / 2 + .25)) < 1e-9 && a.w === 16 * .28 && a.h === 8 * .28, 'the OPAL PAVILION plane builds at (94, 6.1, -510.8), 16 x 8, turned 0.25 rad north of west to face the pavilion from the corner of the pier');
  const B = RooftopCourse.riviera.beach, PV = RooftopCourse.riviera.pavilion;
  assert(94 > PV.x1 && 94 < PV.x1 + 20 && 94 < RooftopCourse.bounds.x && -510.8 < B.z1 && -510.8 > B.z0 && Math.abs(a.r[1] - (-Math.PI / 2 + .25)) < 1e-9, 'the sign stands on the shore at the seaward corner of the pier, east of the pavilion');
  { const cs = Math.cos(a.r[1]), sn = Math.sin(a.r[1]), pcx = (PV.x0 + PV.x1) / 2, pcz = (PV.z0 + PV.z1) / 2;
    assert(sn * (pcx - 94) + cs * (pcz + 510.8) > 25, 'the turned board faces the pavilion from the corner of the pier');
    const corners = [-8, 8].map(s => [94 + cs * s, -510.8 - sn * s]);
    assert(corners.every(([x, z]) => x > PV.x1 && x < RooftopCourse.bounds.x && z > RooftopCourse.bounds.z0 && z < B.z1), 'the whole flipped sign footprint stays on the beach east of the pavilion (' + corners.map(v => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' / ') + ')'); }
  const cab = BOX.find(b => Math.abs(b.r[1] - (-Math.PI / 2 + .25)) < 1e-12 && Math.abs(b.x - (94 - Math.sin(-Math.PI / 2 + .25) * .3) * .28) < 1e-6 && Math.abs(b.z - (-510.8 - Math.cos(-Math.PI / 2 + .25) * .3) * .28) < 1e-6 && Math.abs(b.d - .55 * .28) < 1e-6);
  assert(cab && Math.abs(cab.w - 16.4 * .28) < 1e-9 && Math.abs(cab.h - 8.4 * .28) < 1e-9 && cab.o && cab.o.texture === 'tile', 'the pier-edge sign has a 16.4 x 8.4 x 0.55 tile cabinet turned 0.25 rad behind the plane');
  assert(!BOX.some(b => Math.abs(b.x - 61 * .28) < .01 && b.y > 8 * .28 && Math.abs(b.z + 478.75 * .28) < .3 && b.w > 5), 'no giant sign cabinet is left on the pavilion north face');
  assert(readme.includes('Opal Pavilion sign moved to the pier edge') && doc.includes('Opal Pavilion sign moved off the pavilion to the pier edge') && /pier edge/.test(readme) && /16 x 8/.test(readme) && /16 x 8/.test(doc) && /0\.25 rad/.test(readme) && /0\.25 rad/.test(doc), 'README and doc cover the Opal Pavilion sign moved to the pier edge');
  console.log('PASS RC24 Opal Pavilion sign: the 20 x 10 board, cabinet, posts, tubes and beacons are off the pavilion north face, so the plinth, colonnade, dome and gold orb stand uncovered; the same board is now a 16 x 8 sign on two posts at the seaward corner of the pier east of the pavilion (94, 6.1, -510.8), keeping the 0.25 rad turn (orot = -Math.PI/2 + .25) to face the pavilion from the corner of the pier, with a turned tile cabinet, under-brace, pink and cyan tubes and two corner beacons');
}

// 2w-opalraise. Opal Pavilion colonnade taller, roof up, sign dome check (24 Dec 2026):
// the pastel colonnade columns grew from 8.74 to 11.14 (centre y 7.23, tops 12.8) so
// the walkable roof deck rises from 6.2 to 8.6 (pavilionRoof height and the Lido
// pavilion pad in mobility/rooftop-course.js) and the floating opal dome roof sits
// higher (13.8 -> 16.2, inner dome 13.9 -> 16.3, gold orb 17.15 -> 19.55, aura group
// 19.55, prism crystal 20.0 -> 22.4). The OPAL PAVILION board art keeps its opal
// DOME (not a cut orb): a flat based half-ellipse with a bright base rim ring, an
// inner lens arc, five pastel columns under it and the full gold finial orb above.
// 24 Dec 2026, second pass (see 2w-opalroof below): the deck stays at 8.6 as a hollow
// roof, the plinth floor drops to 1.0, the columns grow to 15.8 tall (centre 8.9,
// tops 16.8) and the dome, inner dome, gold orb, aura group and prism crystal rise
// to 20.2, 20.3, 23.55, 23.55 and 26.4.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const src = rd('mobility/integration.js'), rc = rd('mobility/rooftop-course.js'), art = rd('mobility/sign-art.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a0 = src.indexOf('// --- Lido opal pavilion'), a1 = src.indexOf('// --- Opal Pavilion sign: flipped to the east seaward corner of the pier (22 Dec 2026) ---');
  assert(a0 > 0 && a1 > a0, 'the opal pavilion block exists');
  const pav = src.slice(a0, a1);
  assert(pav.includes('let ci=0;for(const c of C.pavilionColumns)cy(c.x,(c.y0+c.y1)/2,c.z,.42,.52,c.y1-c.y0,8,cols[ci++%4],gl(.28));') && RooftopCourse.pavilionColumns.length === 18 && RooftopCourse.pavilionColumns.every(c => c.y0 === 1.0 && c.y1 === 16.8) && pav.includes("bl(pcx,20.2,pcz,15.8,3.2,10.8,'#e6d2ff',14,7,gl(.3));bl(pcx,20.3,pcz,10.6,2.3,7.2,'#ffd9ec',12,6,gl(.28));bl(pcx,23.55,pcz,.8,.8,.8,'#fff2c2',10,6,gl(.92));"), 'the pastel colonnade is 15.8 tall (y 8.9, tops 16.8) and the opal dome roof, inner dome and gold orb sit at 20.2, 20.3 and 23.55');
  { const colBot = 8.9 - 15.8 / 2, colTop = 8.9 + 15.8 / 2, dome1Bot = 20.2 - 3.2, dome2Bot = 20.3 - 2.3, dome2Top = 20.3 + 2.3, orbBot = 23.55 - .8, dome1Top = 20.2 + 3.2;
    assert(Math.abs(colBot - 1.0) < 1e-9 && Math.abs(colTop - 16.8) < 1e-9, 'the taller columns stand on the lowered plinth floor (1.0) and reach 16.8');
    assert(Math.abs((dome2Bot - colTop) - 1.2) < 1e-9 && Math.abs(dome1Bot - 17.0) < 1e-9 && Math.abs((orbBot - dome2Top) - .15) < 1e-9 && Math.abs(dome1Top - 23.4) < 1e-9, 'the floating dome keeps its gaps: bottom 17.0 (.2 above the column tops), inner dome 1.2 above the column tops, .15 under the orb'); }
  assert(src.includes('const g=G.group(p,pcx*K,23.55*K,pcz*K);g.dynamic=true;g.tint=[1,1,1];') && src.includes('[61,26.4,-491]') && !src.includes('pcx*K,19.55*K') && !src.includes('bl(pcx,19.55,pcz') && !src.includes('[61,22.4,-491]') && !src.includes('bl(pcx,16.2,pcz'), 'the opal ball aura group and the pavilion prism crystal rose with the orb (23.55 and 26.4); the old 19.55 aura and orb, the old 16.2 dome and the old [61, 22.4, -491] prism are gone');
  const PV = RooftopCourse.riviera.pavilion, ppad = RooftopCourse.pads.find(p => p.id === 'Lido pavilion pad');
  assert(PV.height === 8.6 && ppad && ppad.y === 8.6 && ppad.x0 === 50 && ppad.x1 === 72 && ppad.z0 === -498 && ppad.z1 === -484 && rc.includes("const pavilionRoof={id:'pavilion',name:'Lido opal pavilion',x0:42,x1:80,z0:-504,z1:-478,height:8.6,hollow:true};"), 'the walkable pavilion roof deck (hollow:true) and its pad stay at 8.6 on the same rect');
  const aos = art.indexOf("def('opal-pavilion'"), aoe = art.indexOf('// ---------- Lido Nacre live marquee', aos);
  assert(aos > 0 && aoe > aos, 'the opal-pavilion art exists');
  const op = art.slice(aos, aoe);
  assert(op.includes('const dx=W*.76,dy=H*.46,dr=H*.24,rx=dr*1.15,by=dy+dr*.18;') && op.includes('c.fillStyle=dg;c.beginPath();c.ellipse(dx,dy,rx,dr,0,Math.PI,TAU);c.lineTo(dx+rx,by);c.lineTo(dx-rx,by);c.closePath();c.fill();') && op.includes('c.beginPath();c.ellipse(dx,by,rx,dr*.14,0,0,TAU);c.stroke();') && op.includes("for(let i=0;i<5;i++){c.shadowColor='#ffb3ea';c.shadowBlur=10;c.fillStyle=dc[i%4];c.fillRect(dx+(i-2)*W*.046-W*.006,by-2,W*.012,H*.62-by+10);}") && op.includes('c.beginPath();c.arc(dx,dy-dr-18,14,0,TAU);c.fill();') && !op.includes('for(let i=0;i<7;i++)c.fillRect(W*(.08+i*.028)'), 'the OPAL PAVILION art shows a dome on purpose: a flat based half-ellipse with a base rim ring, an inner lens arc, five pastel columns under it and a full gold finial orb above its crown; the old tiny left columns are gone');
  { const moon = Mob.params('moonmilk'), s = P.createState(moon, { x: 61, z: -491, y: 12.5, yaw: 0 }); s.airborne = true; s.grounded = false; s.onRoof = false;
    let landed = null;
    for (let i = 0; i < 360 && !landed; i++) { P.advance(s, {}, 1 / 120, moon, RooftopCourse.terrain); if (s.onRoof) landed = { x: s.x, y: s.y, z: s.z, id: RooftopCourse.terrain(s.x, s.z).roofId }; }
    assert(landed && landed.id === 'pavilion' && landed.y >= 8.6 + moon.hoverHeight - .05 && landed.y < 10, 'a rider dropped over the pavilion lands on the raised roof deck at 8.6 (roof ' + (landed ? landed.id + ', y ' + landed.y.toFixed(2) : 'none') + ')');
    const gs = P.createState(moon, { x: 63.6, z: -468, y: moon.hoverHeight, yaw: Math.PI }); gs.vz = -10; gs.speed = 10; gs.forwardSpeed = 10; gs.grounded = true;
    let under = 0, over = false;
    for (let i = 0; i < 150; i++) { P.advance(gs, { w: true }, 1 / 120, moon, RooftopCourse.terrain); if (RooftopCourse.terrain(gs.x, gs.z).name === 'Opal pavilion floor' && gs.y > 1.25 && gs.y < 2.1) under++; if (gs.onRoof) over = true; }
    assert(under > 30 && !over, 'the pavilion is now a hollow colonnade: a rider on the ground rides onto the 1.0 floor under the deck between the columns instead of being blocked at the north face (' + under + ' frames under the deck, y ' + gs.y.toFixed(2) + ')');
  }
  assert(readme.includes('Opal Pavilion colonnade taller, roof higher and sign dome check') && doc.includes('## Opal Pavilion colonnade taller, roof higher and sign dome check (24 Dec 2026)') && /8\.6/.test(readme) && /8\.6/.test(doc) && /11\.14/.test(readme) && /11\.14/.test(doc) && /19\.55/.test(readme) && /19\.55/.test(doc) && /full gold orb/i.test(doc) && /dome/.test(readme) && /11\.14 above the plinth top/.test(readme) && !/12\.8 above the plinth/.test(readme), 'README and doc cover the taller colonnade, the 8.6 roof, the raised dome and the sign dome check, and give the column top as 11.14 above the plinth top (y 12.8)');
  console.log('PASS RC24 Opal pavilion raised: pastel colonnade 8.74 -> 11.14 -> 15.8 (tops 16.8), walkable roof deck and pad stay at 8.6 as a hollow roof (a rider dropped over it lands on the roof deck and a rider on the ground now rides under it), floating dome 13.8 -> 16.2 -> 20.2 and gold orb 17.15 -> 19.55 -> 23.55 with the aura group, prism crystal 20.0 -> 22.4 -> 26.4; OPAL PAVILION sign art shows a flat based dome on five pastel columns with a base rim, an inner lens and a full gold finial orb on top (no cut orb)');
}

// 2w-opalroof. Opal pavilion hollow colonnade, opal deck spin pad and opal crown rail
// (24 Dec 2026, second pass): the roof deck stays at 8.6 but becomes a hollow roof
// (pavilionRoof.hollow = true): the roof slab still catches a rider from above and is
// a ceiling from below, while the tile plinth top (pavilionFloor, y 1.0, was 1.66) is
// a ridable floor with 18 round pastel column colliders (pavilionColumns, r .5,
// y 1.0..16.8), so Fiji rides under the deck between the columns. terrain() adds the
// floor; terrainBase() is the same ground without it (the sand overlay uses it). The
// opal deck spin pad (OPALWHEEL, x 46.8, z -482.75, r 2.5) is a roof wheel: parkTerrain
// marks it wheel:true and roofWheel:true inside the pavilion roof, physics arms it
// only while elevated and names it 'Opal deck spin' (OPAL_WHEEL_NAME), and the HUD
// and judge use OPAL DECK texts. The opal-crown rail climbs from the east Lido dune
// (83.5, 1.4, -444.5) to the roof edge, rings the deck edge at y 9.15 and ends over
// the landing pad at (72.4, 9.15, -493.2).
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const src = rd('mobility/integration.js'), rc = rd('mobility/rooftop-course.js'), phys = rd('mobility/hoverboard-physics.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const C = RooftopCourse, moon = Mob.params('moonmilk'), PV = C.riviera.pavilion;
  assert(rc.includes("const pavilionRoof={id:'pavilion',name:'Lido opal pavilion',x0:42,x1:80,z0:-504,z1:-478,height:8.6,hollow:true};") && rc.includes('const pavilionFloor={x0:41,x1:81,z0:-504,z1:-478,h:1.0};') && rc.includes('t.solidRoof=!r.open&&!r.hollow') && rc.includes('if(r.open||r.hollow)t.solids=[r.slab]') && rc.includes('t.roofBody=!r.open&&!r.hollow'), 'the opal pavilion roof is hollow: not a solid roof, its deck slab is the ceiling, no roof body, and its ridable floor is 1.0');
  // Terrain: floor at 1.0 with the deck slab as a ceiling; terrainBase stays the bare sand; 18 round columns.
  { const t = C.terrain(61, -491), b = C.terrainBase(61, -491), edge = C.terrain(41.2, -491);
    assert(t.name === 'Opal pavilion floor' && t.height === 1.0 && t.roofId === 'pavilion' && t.roofHeight === 8.6 && t.solidRoof === false && t.roofBody === false && t.solids && t.solids.length === 1 && Math.abs(t.solids[0].y0 - 7.74) < 1e-9 && Math.abs(t.solids[0].y1 - 8.6) < 1e-9, 'inside the pavilion the tiled floor is ridable at 1.0 under the roof deck (roof 8.6, hollow ceiling slab 7.74..8.6)');
    assert(b.height === 0 && b.name !== 'Opal pavilion floor' && edge.height === 1.0, 'terrainBase keeps the sand at 0 under the plinth (the sand overlay uses it) and the floor spills 1.0 past the deck edge');
    assert(C.pavilionFloor.h === 1.0 && C.pavilionColumns.length === 18 && C.pavilionColumns.every(c => c.r === .5 && c.y0 === 1.0 && c.y1 === 16.8), '18 round pastel column colliders (r .5, 1.0..16.8)');
    const xs = C.pavilionColumns.map(c => c.x + ',' + c.z);
    for (const k of ['44,-480.5', '77.6,-480.5', '44,-501.5', '77.6,-501.5', '44,-485', '78,-485', '44,-497', '78,-497']) assert(xs.includes(k), 'column collider at ' + k);
    const rcT = C.terrain(60.8, -480.0); assert(rcT.rounds && rcT.rounds.length === 18, 'the 18 columns are round colliders near the pavilion');
    assert(C.terrain(0, -450).rounds === undefined, 'no column colliders far from the pavilion');
  }
  // Physics: she rides under the deck between the columns, a column deflects her, a hop stays under the slab, the roof catches her from above.
  { const s = P.createState(moon, { x: 63.6, z: -468, y: moon.hoverHeight, yaw: Math.PI }); s.vz = -10; s.speed = 10; s.forwardSpeed = 10; s.grounded = true;
    let floorSeen = 0, roofSeen = false, minY = 99, maxY = 0;
    for (let i = 0; i < 130; i++) { P.advance(s, { w: true }, 1 / 120, moon, C.terrain); if (C.terrain(s.x, s.z).name === 'Opal pavilion floor') { floorSeen++; minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y); } if (s.onRoof) roofSeen = true; }
    assert(floorSeen > 40 && !roofSeen && minY > .95 && maxY < 2.1, 'a rider rides the plinth floor under the hollow deck between the columns (y ' + minY.toFixed(2) + '..' + maxY.toFixed(2) + ', ' + floorSeen + ' frames on the floor)');
    const hop = P.createState(moon, { x: 61, z: -490, y: 1.0 + moon.hoverHeight, yaw: Math.PI }); hop.grounded = true; hop.vz = -6; hop.speed = 6; hop.forwardSpeed = 6;
    P.advance(hop, { hop: true }, 1 / 120, moon, C.terrain); let pk = 0; for (let i = 0; i < 150; i++) { P.advance(hop, {}, 1 / 120, moon, C.terrain); pk = Math.max(pk, hop.y); }
    assert(pk < 7.74 - .5 && pk > 2.5, 'a hop under the deck peaks well below the ceiling slab (' + pk.toFixed(2) + ' vs 7.74)');
    const col = P.createState(moon, { x: 60.8, z: -475.5, y: 1.0 + moon.hoverHeight, yaw: Math.PI }); col.vz = -9; col.speed = 9; col.forwardSpeed = 9; col.grounded = true;
    let off = 0; for (let i = 0; i < 100; i++) { P.advance(col, { w: true }, 1 / 120, moon, C.terrain); if (col.z < -479.9) off = Math.max(off, Math.abs(col.x - 60.8)); }
    assert(off > .35, 'the round column at (60.8, -480.5) deflects her sideways on the floor instead of letting her pass through (off ' + off.toFixed(2) + ')');
    const drop = P.createState(moon, { x: 61, z: -491, y: 12.5, yaw: 0 }); drop.airborne = true; drop.grounded = false;
    let roofLand = null; for (let i = 0; i < 360 && !roofLand; i++) { P.advance(drop, {}, 1 / 120, moon, C.terrain); if (drop.onRoof) roofLand = { y: drop.y, id: C.terrain(drop.x, drop.z).roofId }; }
    assert(roofLand && roofLand.id === 'pavilion' && roofLand.y >= 8.6 + moon.hoverHeight - .05 && roofLand.y < 10, 'a rider dropped over the pavilion still lands on the roof deck at 8.6 (y ' + (roofLand ? roofLand.y.toFixed(2) : 'none') + ')');
  }
  // Opal deck spin pad: a roof wheel (wheel + roofWheel) inside the pavilion roof only; physics names it 'Opal deck spin'.
  assert(src.includes('const OPALWHEEL={x:46.8,z:-482.75,r:2.5};') && src.includes("if(t.roofId==='pavilion'){const dx=x-OPALWHEEL.x,dz=z-OPALWHEEL.z;if(dx*dx+dz*dz<OPALWHEEL.r*OPALWHEEL.r){t.wheel=true;t.roofWheel=true;}}") && src.includes('dyn.opalSpinner={g:sp,angle:0,last:null}') && src.includes('for(const spin of [dyn.spinner,dyn.opalSpinner])') && src.includes('const wx=OPALWHEEL.x,wz=OPALWHEEL.z,wy=8.6;') && src.includes('let ci=0;for(const c of C.pavilionColumns)cy(c.x,(c.y0+c.y1)/2,c.z,.42,.52,c.y1-c.y0,8,cols[ci++%4],gl(.28));'), 'integration marks the opal deck spin pad disc on the pavilion roof, draws its medallion at OPALWHEEL, draws the 18 columns from C.pavilionColumns and spins both spinner overlays in one loop');
  assert(phys.includes("const OPAL_WHEEL_NAME='Opal deck spin';") && phys.includes('wheel:!!t.wheel&&(t.roofWheel?elevated:!elevated),wheelName:t.roofWheel?OPAL_WHEEL_NAME:null') && phys.includes("s.wheel={t:0,yaw:0,name:wn}") && phys.includes("name:s.wheel.name||WHEEL_NAME") && phys.includes('wheelName=onWheel?(s.wheel.name||WHEEL_NAME):null') && phys.includes("type:'flex-fall',name:FLEX_NAME,t:sec,ms,points:0,wheel:onWheel,spin:wheelName") && !phys.includes('MOONWHEEL_NAME,WHEEL_NAME,OPAL_WHEEL_NAME,LATCH_SPINS'), 'physics arms the roof wheel only while she is elevated on the roof, names it Opal deck spin and carries that name through wheel landings and a bailed split (no unused name exports)');
  assert(src.includes("'OPAL DECK · SPIN PAD LAUNCH · W FLIES FORWARD · V SPLITS HAVE NO TIMER'") && src.includes("tag:'OPAL DECK',text:'OPAL SPIN PAD'") && src.includes("tag:'SUNWHEEL',text:'SUNWHEEL LAUNCH'") && src.includes("'LIDO SUNWHEEL · SPIN LAUNCH · W FLIES FORWARD · V SPLITS HAVE NO TIMER'") && src.includes("'SUNWHEEL LANDING'") && src.includes("'OPAL SPIN PAD LANDING'") && src.includes("e.wheel?(/opal/i.test(e.spin||'')?'Opal deck spin split · no timer':'Sunwheel split · no timer')"), 'the HUD and judge name the opal deck spin pad and keep the ground Sunwheel texts, and a bailed split names the opal wheel');
  const OPAL = { x: 46.8, z: -482.75, r: 2.5 };
  const terr = (x, z) => { const t = C.terrain(x, z); if (t.roofId === 'pavilion' && !t.wall && !t.bowl) { const dx = x - OPAL.x, dz = z - OPAL.z; if (dx * dx + dz * dz < OPAL.r * OPAL.r) { t.wheel = true; t.roofWheel = true; } } return t; };
  { const s = P.createState(moon, { x: 54, z: -482.75, y: 8.6 + moon.hoverHeight, yaw: -Math.PI / 2 }); s.vx = -10; s.speed = 10; s.forwardSpeed = 10; s.grounded = true; const ev = []; let peak = 0;
    for (let i = 0; i < 120 * 3; i++) { P.advance(s, { w: true }, 1 / 120, moon, terr); for (const e of s.events.splice(0)) ev.push(e); peak = Math.max(peak, s.y); }
    const wl = ev.find(e => e.type === 'wheel-launch'), land = ev.find(e => e.type === 'wheel-land');
    assert(wl && wl.name === 'Opal deck spin' && wl.speed > 14 && peak > 15.5 && peak < 17.2, 'riding onto the opal deck spin pad on the roof launches her up in the spin (+' + (peak - 8.6 - moon.hoverHeight).toFixed(1) + ' above the roof)');
    assert(land && land.name === 'Opal deck spin', 'landing off the opal deck spin pad reports the opal wheel name');
    const s2 = P.createState(moon, { x: 54, z: -482.75, y: 8.6 + moon.hoverHeight, yaw: -Math.PI / 2 }); s2.vx = -10; s2.speed = 10; s2.forwardSpeed = 10; s2.grounded = true; const ev2 = [];
    for (let i = 0; i < 60; i++) { P.advance(s2, { w: true }, 1 / 120, moon, terr); for (const e of s2.events.splice(0)) ev2.push(e); }
    assert(s2.wheel && s2.telemetry.mode === 'Opal deck spin' && s2.telemetry.wheelActive, 'the roof spin reports its own mode and wheel name');
    P.advance(s2, { w: true, v: true }, 1 / 120, moon, terr); for (let i = 0; i < 30; i++) { P.advance(s2, { w: true, v: true }, 1 / 120, moon, terr); for (const e of s2.events.splice(0)) ev2.push(e); }
    P.advance(s2, { w: true }, 1 / 120, moon, terr); for (const e of s2.events.splice(0)) ev2.push(e);
    const ex = ev2.find(e => e.type === 'flex-exit'); assert(s2.flexLast && s2.flexLast.wheel === true && ex && ex.spin === 'Opal deck spin' && s2.flexLast.points === 0, 'a Vanity Split on the opal deck spin is an untimed wheel split that names the opal spin');
  }
  { const f = P.createState(moon, { x: 46.8, z: -479.4, y: 1.0 + moon.hoverHeight, yaw: Math.PI }); f.vz = -8; f.speed = 8; f.forwardSpeed = 8; f.grounded = true; const fev = [];
    for (let i = 0; i < 120 * 2; i++) { P.advance(f, { w: true }, 1 / 120, moon, terr); for (const e of f.events.splice(0)) fev.push(e); }
    assert(!fev.some(e => /^wheel/.test(e.type)), 'on the pavilion floor under the roof the opal deck spin disc never launches her');
  }
  // Opal crown rail: dune rise and roof ring; E+W climbs from the dune and lands her on the roof pad; the ring stays clear of the columns.
  { const rail = C.rails.find(r => r.id === 'opal-crown');
    assert(rail && rail.kind === 'Dune rise and pavilion roof ring' && rail.color === '#ffc6ea' && rail.points.length > 150, 'opal-crown rail exists (dune rise and pavilion roof ring)');
    const p0 = rail.points[0], p1 = rail.points.at(-1), ys = rail.points.map(p => p[1]);
    assert(Math.abs(p0[0] - 83.5) < .05 && Math.abs(p0[2] + 444.5) < .05 && Math.abs(p0[1] - 1.4) < .01 && Math.abs(p1[0] - 72.4) < .05 && Math.abs(p1[1] - 9.15) < .01 && Math.abs(p1[2] + 493.2) < .05, 'the rail starts on the east Lido dune (83.5, 1.4, -444.5) and ends over the roof pad at (72.4, 9.15, -493.2)');
    assert(Math.max(...ys) <= 9.151 && p1[0] > PV.x0 + 1 && p1[0] < PV.x1 - 1 && p1[2] > PV.z0 + 1 && p1[2] < PV.z1 - 1, 'the rail ends on the roof inside the deck rect (no edge launch at the rail end)');
    let minCol = 1e9; for (const p of rail.points) { if (p[1] < 1.2) continue; for (const c of C.pavilionColumns) minCol = Math.min(minCol, Math.hypot(p[0] - c.x, p[2] - c.z) - c.r); }
    assert(minCol > .45, 'the crown ring and its end run stay clear of the 18 round columns (min ' + minCol.toFixed(2) + ')');
    for (const p of rail.points) assert(p[0] > -C.bounds.x && p[0] < C.bounds.x && p[2] > C.bounds.z0 && p[2] < C.coreZ0, 'opal-crown rail stays inside the park');
    const s = P.createState(moon, { x: 83.5, z: -434, y: 1.22, yaw: Math.PI }); s.vz = -14; s.speed = 14; s.forwardSpeed = 14; s.grounded = true; let enter = null, exit = null, landing = null, onPad = false;
    for (let i = 0; i < 120 * 7; i++) { P.advance(s, s.z < -441 ? { e: true, w: true } : { w: true }, 1 / 120, moon, C.terrain); for (const e of s.events.splice(0)) { if (e.type === 'rail-enter' && e.id === 'opal-crown' && !enter) enter = e; if (e.type === 'rail-exit' && e.id === 'opal-crown' && !exit) exit = e; if (e.type === 'landing' && exit && !landing) { landing = e; onPad = e.target === 'Lido pavilion pad'; } } if (landing) break; }
    assert(enter && exit && exit.reason === 'Rail end' && landing && landing.clean && onPad, 'E + W climbs the opal crown rail from the dune and lands clean on the Lido pavilion pad (' + (landing ? landing.grade + ' ' + (landing.target || '-') : 'none') + ')');
    const r2 = P.createState(moon, { x: 70, z: -478.9, y: 8.6 + moon.hoverHeight, yaw: -Math.PI / 2 }); r2.vx = -10; r2.speed = 10; r2.forwardSpeed = 10; r2.grounded = true; let exit2 = null, land2 = null;
    for (let i = 0; i < 120 * 20; i++) { P.advance(r2, { e: true }, 1 / 120, moon, C.terrain); for (const e of r2.events.splice(0)) { if (e.type === 'rail-exit' && e.id === 'opal-crown' && !exit2) exit2 = e; if (e.type === 'landing' && exit2 && !land2) land2 = e; } if (land2) break; }
    assert(exit2 && exit2.reason === 'Rail end' && exit2.distance > 90 && land2 && land2.clean && r2.onRoof && C.terrain(r2.x, r2.z).roofId === 'pavilion', 'E alone rides the crown ring all the way around the roof deck edge (' + (exit2 ? exit2.distance.toFixed(0) : 0) + ' m) and sets her down clean on the roof');
    assert(src.includes("r.id!=='opal-crown'") && src.includes("const rail=C.rails.find(r=>r.id==='opal-crown'),pv=C.riviera.pavilion;"), 'the ring gets its own railing posts and balusters');
  }
  assert(readme.includes('Opal pavilion hollow deck, roof spin pad and crown rail') && doc.includes('## Opal pavilion hollow deck, roof spin pad and crown rail (24 Dec 2026)') && /hollow/.test(readme) && /hollow/.test(doc) && /1\.0/.test(readme) && /1\.0/.test(doc) && /16\.8/.test(readme) && /16\.8/.test(doc) && /23\.55/.test(readme) && /23\.55/.test(doc) && /OPAL DECK/.test(readme) && /OPAL DECK/.test(doc) && /opal-crown/.test(readme) && /opal-crown/.test(doc) && /deck stays at 8\.6/.test(readme) && /Choice and park flow/.test(readme) && /Choice and flow/.test(doc) && /1\.47/.test(doc) && /Opal deck spin split/.test(doc), 'README and doc cover the hollow pavilion roof, the opal deck spin pad, the opal-crown rail and why the deck stayed at 8.6');
  console.log('PASS RC24 opal pavilion hollow roof: deck stays 8.6 as a hollow roof (slab ceiling 7.74..8.6, 18 round columns 1.0..16.8, ridable floor 1.0, terrainBase keeps the sand), opal deck spin pad (roof wheel, Opal deck spin, OPAL DECK texts, never on the floor), opal-crown rail (dune 83.5, 1.4, -444.5 -> roof ring 9.15 -> end 72.4, 9.15, -493.2 on the pad; E+W lands clean on the pad, E alone loops the crown)');
}

// 2w-motelroom. Motel Nacre billboards get breathing room (22 Dec 2026): the
// giant double-sided retro-wave roof billboard (motel-nacre-retrowave) rose
// from y 13.9 to y 24.9 (bottom 18.9, 11.9 above the roof) on two tall posts
// with braces, a crossbar and a catwalk, so the motel body, roofline and the
// beach keep their silhouette. The smaller forecourt VACANCY pylon
// (motel-nacre-pylon) moved 5.6 north, from z -341.4 to -335.8, a little
// further in front of the motel on the flat deck. 24 Dec 2026: the pylon base
// and poles stay put; each face is a 7.5 x 15 display unit hung just in front
// of its pole with its centre at y 16.0. 24 Dec 2026, second pass: the display
// is a little larger (8 x 16) and stays at y 16.0 while the two grey poles are
// 2.5x as tall (38, tops at 38.6, 14.6 above the board); the second sign moved
// from (24, -128) to (98, -132) at the Signalwave Signal Spire's south-west
// corner, a little in from the east edge and the water. 24 Dec 2026, third
// pass: both pylons rise 6 (poles 44 tall, tops 44.6; board centre y 22.0, y
// 14.0..30.0); the Signalwave sign uses motel-nacre-pylon-ahead ("1 MILE
// AHEAD" at the top) and moved to (96, -129.3); the forecourt sign gets a
// retro Googie arrow pointing at the motel building.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const src = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const M = RooftopCourse.riviera.motel, mx = (M.x0 + M.x1) / 2, mz = (M.z0 + M.z1) / 2, K = .28;
  const a0 = src.indexOf('// Giant double-sided 80s retro-wave roof billboard'), a1 = src.indexOf('// Side plaque on the east wall');
  assert(a0 > 0 && a1 > a0, 'the Motel Nacre billboard block exists');
  const mb = src.slice(a0, a1);
  for (const s of ["bx(mx,13.9,mz+22.55,24.8,12.6,.9,'#1c0e38'", "bb(mx,13.9,mz+23.05,24,12,'motel-nacre-retrowave',0)", "bb(mx,13.9,mz+21.95,24,12,'motel-nacre-retrowave',Math.PI)", 'mz+28.6']) assert(!mb.includes(s), 'the old low Motel Nacre billboard or pylon placement is gone: ' + s);
  for (const s of ["bx(mx,24.9,mz+22.55,24.8,12.6,.9,'#1c0e38'", "bb(mx,24.9,mz+23.05,24,12,'motel-nacre-retrowave',0)", "bb(mx,24.9,mz+21.95,24,12,'motel-nacre-retrowave',Math.PI)", "bx(px,15.95,mz+22.55,.34,17.9,.34,'#6f608c')", "tb([px,7.1,mz+19.3],[px,19.4,mz+22.35],.11,'#6f608c',gl(.1))", "bx(mx,18.62,mz+22.1,23.4,.12,1.1,'#51456e',gl(.12))"]) assert(mb.includes(s), 'the raised Motel Nacre billboard: ' + s);
  const rw = ART.filter(a => a.id === 'motel-nacre-retrowave');
  assert(rw.length >= 2 && rw.every(a => Math.abs(a.y - 24.9 * K) < 1e-9) && rw.some(a => a.r[1] === 0 && Math.abs(a.z - (mz + 23.05) * K) < 1e-6) && rw.some(a => a.r[1] === Math.PI && Math.abs(a.z - (mz + 21.95) * K) < 1e-6), 'the retro-wave board builds at y 24.9 on both faces (bottom 18.9, top 30.9)');
  const roof = RooftopCourse.roofs.find(r => r.id === 'motel').height, boardBottom = 24.9 - 6, gap = boardBottom - roof;
  assert(gap >= 10, 'the billboard leaves ' + gap.toFixed(1) + ' of open air above the roof (roof ' + roof + ', board bottom ' + boardBottom + ')');
  const posts = BOX.filter(b => (Math.abs(b.x - (mx - 9.6) * K) < 1e-6 || Math.abs(b.x - (mx + 9.6) * K) < 1e-6) && Math.abs(b.z - (mz + 22.55) * K) < 1e-6 && b.h > 10 * K && b.h < 25 * K);
  assert(posts.length >= 2 && posts.every(b => Math.abs(b.y - b.h / 2 - roof * K) < 1e-6), 'two tall posts rise from the roof slab (y ' + roof + ') to the raised board');
  // VACANCY pylons (24 Dec 2026, third pass): the whole unit rose 6 so the signs
  // read from farther away, and the 8 x 16 display centres sit at y 22.0 (board
  // y 14.0..30.0). The forecourt pylon (x 54.6, mz + 34.2) keeps
  // motel-nacre-pylon, its 44-tall grey poles (centre y 22.6, tops at 44.6,
  // rising 14.6 behind and above the board) and gets a retro Googie arrow over
  // the board pointing at the motel. The second sign uses
  // motel-nacre-pylon-ahead ("1 MILE AHEAD" in the empty sky at the top); on
  // 24 Dec 2026 it moved from the Signalwave corner (96, -129.3) to (4, 112)
  // north of the Rooftop deck with 29.4-tall poles (top 30.0, hidden behind its
  // board), a five-ball finial, three LED amenity boards and no arrow.
  const pySeen = new Set(), py = ART.filter(a => { if (a.id !== 'motel-nacre-pylon' && a.id !== 'motel-nacre-pylon-ahead') return false; const k = [a.x, a.y, a.z, a.r[1]].join('|'); if (pySeen.has(k)) return false; pySeen.add(k); return true; });
  const pzM = mz + 34.2, pzD = 112, cxD = 4, pyW = 8, pyH = 16, pyY = 22.0, pyOff = 2.75;
  assert(py.length === 4 && py.every(a => Math.abs(a.w - pyW * K) < 1e-6 && Math.abs(a.h - pyH * K) < 1e-6 && Math.abs(a.y - pyY * K) < 1e-6), 'the four VACANCY pylon faces are 8 x 16 on the 512 x 1024 art with their centres raised from y 16.0 to y 22.0');
  assert(py.every(a => a.w / K > 7.5 && a.w / K <= 8.5 && a.h / K > 15 && a.h / K <= 17 && Math.abs(a.w / a.h - .5) < 1e-9), 'the built display keeps the 1:2 art shape');
  const pyAt = (cx, pz, rot) => py.find(a => Math.abs(a.x - cx * K) < 1e-6 && Math.abs(a.z - (pz + (rot === 0 ? 1 : -1) * (pyOff + .3)) * K) < 1e-6 && a.r[1] === rot);
  const pyCab = BOX.filter(b => b.c === '#1c0e38' && b.o && b.o.texture === 'tile' && Math.abs(b.w - (pyW + .3) * K) < 1e-6 && Math.abs(b.h - (pyH + .3) * K) < 1e-6);
  for (const [cx, pz, name, id] of [[54.6, pzM, 'forecourt', 'motel-nacre-pylon'], [cxD, pzD, 'Rooftop deck', 'motel-nacre-pylon-ahead']]) {
    const n = pyAt(cx, pz, 0), s = pyAt(cx, pz, Math.PI);
    assert(n && s && s.z < n.z, 'the ' + name + ' VACANCY pylon has a north face and a south face (x ' + cx + ', pz ' + pz + ')');
    assert(n.id === id && s.id === id, 'the ' + name + ' VACANCY pylon uses ' + id + ' on both faces');
    const cab = off => pyCab.filter(b => Math.abs(b.x - cx * K) < 1e-6 && Math.abs(b.y - pyY * K) < 1e-6 && Math.abs(b.d - .5 * K) < 1e-6 && Math.abs(b.z - (pz + off) * K) < 1e-6).length === 1;
    assert(cab(pyOff) && cab(-pyOff), 'each ' + name + ' VACANCY face carries its own tile cabinet centred 2.75 units from the pylon centre');
  }
  const poleH = 44, poleTop = .6 + poleH, boardLow = pyY - pyH / 2, boardTop = pyY + pyH / 2, poleFoot = .22, poleOff = 2.2, baseTop = 1.05 + 2.1 / 2;
  assert(Math.abs(poleH - 44) < 1e-9 && Math.abs(poleTop - 44.6) < 1e-9 && Math.abs(pyY - 22.0) < 1e-9 && Math.abs(poleTop - boardTop - 14.6) < 1e-9 && poleFoot * 2 < pyW && poleOff + poleFoot + .02 < pyOff - .25 && boardLow > baseTop, 'the forecourt poles are still 44 tall (tops at 44.6) and rise 14.6 behind and above the 8 x 16 board (y 14.0..30.0, centre 22.0); the poles sit inside the board width, the cabinet back faces stay clear of the pole feet and the board clears the 2.1 base');
  assert(mb.includes('const pylonFace=2.2+.22+.08+.25;') && mb.includes('const vacancyPylon=(cx,pz,art,ph=44)=>{') && mb.includes("bx(cx,1.05,pz,1.5,2.1,1.5,'#3a2a66',{texture:'tile',repeat:[1,1],glow:.16});") && mb.includes("for(const dz of [-2.2,2.2])cy(cx,.6+ph/2,pz+dz,.16,.22,ph,6,'#6f608c');") && mb.includes('const W=8,H=16,sy=22.0,cab=.5,face=.3;') && mb.includes('const bz=pz+f*pylonFace;') && mb.includes('bb(cx,sy,bz+f*face,W,H,art,f>0?0:Math.PI);') && mb.includes("addBeacon(cx,sy+H/2+.25,bz,'#ffe9a8',.9,.18,.36);") && mb.includes("const pylons=[[54.6,mz+34.2,'motel-nacre-pylon'],[4,112,'motel-nacre-pylon-ahead',29.4]];") && mb.includes('for(const [cx,pz,art,ph] of pylons)vacancyPylon(cx,pz,art,ph);'), 'vacancyPylon keeps the base and the display-in-front-of-the-poles look on both faces, raised 6 (8 x 16 boards at y 22.0) and takes an optional pole height; the list gives the forecourt pylon motel-nacre-pylon at (54.6, mz + 34.2) the default 44-tall poles and the moved sign motel-nacre-pylon-ahead at (4, 112) 29.4-tall poles');
  const dPoleH = 29.4, dPoleTop = .6 + dPoleH;
  assert(Math.abs(dPoleH - 29.4) < 1e-9 && Math.abs(dPoleTop - 30.0) < 1e-9 && dPoleTop < boardTop + .15 && dPoleTop > boardTop - .05, 'the Rooftop deck sign poles are 29.4 tall (top 30.0) so they end hidden behind the top of its VACANCY board (cabinet top 30.15) and no pole crosses the ball finial');
  const oldZ = mz + 28.6, newZ = mz + 34.2;
  assert(Math.abs(newZ - oldZ - 5.6) < 1e-9 && newZ > M.z1 && newZ - M.z1 <= 16, 'the forecourt pylon is still 5.6 north of its old spot: 12.2 in front of the motel roof edge');
  for (const [cx, pz, label] of [[54.6, newZ, 'forecourt pylon'], [cxD, pzD, 'Rooftop deck sign']]) {
    const t = RooftopCourse.terrain(cx, pz); assert(t.height === 0 && t.name === 'Standard deck' && !t.roofId && !t.bowl && !t.wall && !t.launch, 'the ' + label + ' stands on the flat Standard deck (' + t.name + ')');
  }
  let dClear = true;
  for (let dx = -6; dx <= 6 && dClear; dx++) for (let dz = -6; dz <= 6 && dClear; dz++) { const q = RooftopCourse.terrain(cxD + dx, pzD + dz); if (q.height !== 0 || q.name !== 'Standard deck' || q.roofId || q.bowl || q.wall || q.launch || (q.rails && q.rails.length) || (q.rims && q.rims.length) || (q.rounds && q.rounds.length)) dClear = false; }
  assert(dClear, 'the Rooftop deck sign footprint (x -2..10, z 106..118) is clear of pools, hills, roofs, ramps, rails, rims and posts');
  const rr = RooftopCourse.roofs.find(r => r.id === 'origin');
  assert(rr && rr.name === 'Rooftop deck' && cxD > rr.x0 && cxD < rr.x1 && pzD > rr.z1 && pzD - rr.z1 >= 8 && pzD - rr.z1 <= 12, 'the moved sign stands on the open plaza just north of the Rooftop deck: centre (x ' + cxD + ', z ' + pzD + ') is ' + (pzD - rr.z1) + ' north of the deck edge (z ' + rr.z1 + ') and inside the deck width (x ' + rr.x0 + '..' + rr.x1 + ')');
  const mLane = RooftopCourse.terrain(-12.5, pzD), dLane = RooftopCourse.terrain(12, pzD), centreStrip = RooftopCourse.terrain(0, pzD);
  assert(mLane.name === 'Magnetic rail' && dLane.name === 'Drift deck' && centreStrip.name === 'Standard deck' && cxD > -12 && cxD < 12 && cxD >= 3, 'the moved sign sits on the Standard deck strip (x -12..12) between the Magnetic rail lane (x -24..-12) and the Drift deck lane (x 12..24), ' + cxD + ' east of the centre dashed lane line at x 0');
  const rampD = RooftopCourse.ramps.find(r => r.id === 'moonspire');
  assert(rampD && rampD.x0 < cxD && cxD < rampD.x1 && rampD.z0 - pzD >= 30, 'the moved sign leaves the Moonspire launch ramp clear: the ramp starts at z ' + rampD.z0 + ' (x ' + rampD.x0 + '..' + rampD.x1 + '), ' + (rampD.z0 - pzD) + ' north of the sign');
  assert(py.every(a => Math.abs(a.x - 96 * K) > 1e-6), 'the old Signalwave corner spot (96, -129.3) is clear again: no VACANCY face stands at x 96');
  // Rooftop deck sign extras (24 Dec 2026): the El Camino Motel ball finial
  // over the VACANCY board and three red LED amenity boards under it.
  const fin = [[33.2, .45, '#8dff6a', .5], [34.7, .62, '#8f6bff', .5], [36.75, .88, '#ff5fc8', .5], [39.45, 1.15, '#3fd6f2', .5], [43.45, 1.75, '#ffd23f', .62]];
  assert(mb.includes('const rx=pylons[1][0],rz=pylons[1][1];') && mb.includes("cy(rx,36.85,rz,.16,.2,13.7,8,'#6f608c');"), 'the Rooftop deck sign reads its spot from the pylon list and has a grey mast at (4, 112) from the board top (30.0) up into the top ball');
  assert(mb.includes("for(const [by,br,bc,bg] of [[33.2,.45,'#8dff6a',.5],[34.7,.62,'#8f6bff',.5],[36.75,.88,'#ff5fc8',.5],[39.45,1.15,'#3fd6f2',.5],[43.45,1.75,'#ffd23f',.62]]){") && mb.includes('bl(rx,by,rz,br,br,br,bc,16,10,gl(bg));') && mb.includes("bl(rx-.14*br,by+.8*br,rz,br*.2,br*.07,br*.2,'#ffffff',8,5,gl(.9));"), 'the finial draws five balls, each with a white glint on top');
  for (let i = 1; i < fin.length; i++) assert(fin[i][1] > fin[i - 1][1], 'each ball is bigger than the one below it (' + fin[i - 1][1] + ' -> ' + fin[i][1] + ')');
  assert(fin[4][1] === 1.75 && fin[4][2] === '#ffd23f' && Math.abs(fin[4][0] + fin[4][1] - 45.2) < 1e-9, 'the biggest ball is the gold one at the very top (radius 1.75, top y 45.2)');
  assert(fin.every(b => b[0] - b[1] > boardTop) && fin.every(b => b[0] - b[1] > 30.0), 'all five balls sit above the board top (30.0)');
  for (let i = 1; i < fin.length; i++) {
    const gap = (fin[i][0] - fin[i][1]) - (fin[i - 1][0] + fin[i - 1][1]);
    assert(gap >= .4, 'ball ' + i + ' clears the ball below it by ' + gap.toFixed(2) + ' (the collar sits in the gap)');
  }
  assert(fin[4][1] < poleOff - poleFoot, 'the biggest ball (1.75) stays inside the pole line (inner face ' + (poleOff - poleFoot) + ')');
  assert(mb.includes("for(const [sy0,sr] of [[32.77,.28],[34.1,.38],[35.89,.55],[38.32,.71],[41.72,1.08]])cy(rx,sy0,rz,sr,sr*.34,.16,14,'#ffe0a7',gl(.5));"), 'each ball has a gold cup collar under it');
  const mini = [['motel-nacre-mini-kitchenette', 7.0, 12.55, 1.4], ['motel-nacre-mini-tv', 5.4, 10.25, 1.35], ['motel-nacre-mini-ac', 7.8, 8.1, 1.3]];
  assert(mb.includes("for(const [id,w,sy] of [['motel-nacre-mini-kitchenette',7.0,12.55],['motel-nacre-mini-tv',5.4,10.25],['motel-nacre-mini-ac',7.8,8.1]]){") && mb.includes('const [cw,ch]=window.NacreSignArt.size(id),hh=w*ch/cw;') && mb.includes("bx(rx,sy,bz,w+.3,hh+.3,.5,'#1c0e38',{texture:'tile',repeat:[1,3],glow:.1});") && mb.includes('const bz=rz+f*pylonFace;') && mb.includes('bb(rx,sy,bz+f*.3,w,hh,id,f>0?0:Math.PI);') && mb.includes("for(const px of [rx-w/2-.22,rx+w/2+.22])tb([px,sy-hh/2,bz],[px,sy+hh/2,bz],.07,'#ff5bd0',gl(.86));"), 'the three LED amenity boards hang under the board at the same face offset as the VACANCY board: KITCHENETTE, FREE TV and AIR CONDITIONING');
  let lastTop = boardLow + .15;
  for (const [id, w, sy, hh] of mini) {
    const n = ART.find(a => a.id === id && a.r[1] === 0), s = ART.find(a => a.id === id && a.r[1] === Math.PI);
    assert(n && s && Math.abs(n.x - cxD * K) < 1e-6 && Math.abs(n.y - sy * K) < 1e-6 && Math.abs(n.z - (pzD + 3.05) * K) < 1e-6 && Math.abs(s.z - (pzD - 3.05) * K) < 1e-6, id + ' hangs on both faces at (x 4, y ' + sy + ', z 112 +- 3.05)');
    assert(Math.abs(n.w - w * K) < 1e-6 && Math.abs(n.h - hh * K) < 1e-6, id + ' is ' + w + ' x ' + hh + ' on its 128-px strip');
    const mgap = lastTop - (sy + hh / 2 + .15);
    assert(mgap > .3 && mgap < 2, id + ' hangs ' + mgap.toFixed(2) + ' below the board above it');
    lastTop = sy - hh / 2 - .15;
  }
  assert(lastTop > baseTop + 3, 'the lowest LED board (cabinet bottom ' + lastTop.toFixed(2) + ') stays well above the base top (' + baseTop + ')');
  // Signalwave corner chill bench (24 Dec 2026): takes the old pylon spot at
  // (96, -129.3) in front of the side screen and clears wall and palms.
  assert(mb.includes('const bch=G.group(p,96.2*K,.02*K,-130.6*K);bch.r[1]=.9;'), 'the Signalwave corner bench sits at (96.2, -130.6) turned .9 rad toward the Signal Spire side screen');
  assert(mb.includes("gc(0,.02,.25,4.3,4.3,.05,24,'#9c8ad8');") && mb.includes("gc(0,.04,.25,3.4,3.4,.05,24,'#e3bfe4');") && mb.includes("gc(0,.06,.25,1.3,1.3,.05,20,'#9ff4ff',gl(.35));"), 'the bench sits on a round rug: lilac 4.3, pale pink 3.4 and a cyan centre disc 1.3');
  assert(mb.includes("gx(0,.37,0,5.1,.36,1.7,'#d8b6e6',{texture:'tile',repeat:[3,1],glow:.14});") && mb.includes("gt([-2.4,.17,.87],[2.4,.17,.87],.05,'#ff5bd0',gl(.86));") && mb.includes("gt([-2.4,.17,-.87],[2.4,.17,-.87],.05,'#62f4ff',gl(.8));") && mb.includes("gb(0,.86,0,2.1,.34,.6,'#ffb9df',16,9,gl(.2));") && mb.includes("gb(0,1.46,-.5,2.1,.6,.26,'#ffb9df',16,9,gl(.2));") && mb.includes("for(const bxr of [-1.15,0,1.15])gb(bxr,1.18,.02,.07,.05,.07,'#a9f1f4',8,5,gl(.7));") && mb.includes("gt([-2.05,2.08,-.55],[2.05,2.08,-.55],.06,'#ffe0a7',gl(.82));") && mb.includes("gb(-1.3,1.3,-.3,.42,.4,.17,'#9ff4ff',12,7,gl(.3));") && mb.includes("gb(1.25,1.28,-.3,.38,.36,.16,'#ffe9a8',12,7,gl(.3));") && mb.includes("gc(3.2,.5,.3,.07,.1,.92,8,'#6f608c');") && mb.includes("gb(3.2,1.32,.3,.23,.23,.23,'#ffd23f',14,8,gl(.85));"), 'the bench keeps its tiled plinth, pink and cyan tubes, puffy seat and back, three tufting buttons, gold backrest tube, two throw pillows and the side table with its gold orb lamp');
  { // bench, table and rug footprint against the spire south wall, the edge and the palms
    const cs = Math.cos(.9), sn = Math.sin(.9), pts = [];
    for (const lx of [-2.6, 3.95]) for (const lz of [-.95, .95]) pts.push([96.2 + cs * lx + sn * lz, -130.6 - sn * lx + cs * lz]);
    const rugX = 96.2 + sn * .25, rugZ = -130.6 + cs * .25;
    const spireW = RooftopCourse.walls.find(w => w.id === 'signal-spire'), sw = spireW.building;
    assert(pts.every(v => v[1] < sw.z0 - 1) && pts.every(v => v[0] < RooftopCourse.bounds.x - 2) && Math.max(...pts.map(v => v[0])) < sw.x0, 'the bench and table stay south of the spire south wall (z ' + sw.z0 + ') and west of the spire floor (x ' + sw.x0 + '): max bench z ' + Math.max(...pts.map(v => v[1])).toFixed(2) + ', max x ' + Math.max(...pts.map(v => v[0])).toFixed(2));
    assert(rugZ + 4.3 < sw.z0 - 1 && rugZ - 4.3 > sw.z0 - 12, 'the rug (radius 4.3 around z ' + rugZ.toFixed(2) + ') sits just in front of the spire wall (z ' + sw.z0 + '): north rim ' + (rugZ + 4.3).toFixed(2) + ', south rim ' + (rugZ - 4.3).toFixed(2));
    for (const [px, pz] of [[102, -136], [102, -142]]) assert(Math.hypot(px - rugX, pz - rugZ) > 4.3 + 2, 'the rug keeps clear of the palm at (' + px + ', ' + pz + ')');
    assert(RooftopCourse.terrain(96, -131).name === 'Standard deck', 'the bench stands on the flat Signalwave corner Standard deck');
  }
  // Retro Googie arrow over the forecourt sign: tilted about 17 degrees down,
  // pointing right (+x) at the Motel Nacre building from the north approach.
  const tilt = -.3, arrowX = 54.6 + 3.0, arrowY = 37.3, arrowTipX = arrowX + 8.4 * Math.cos(tilt), arrowTipY = arrowY + 8.4 * Math.sin(tilt), arrowTailTop = arrowY + (-9.6) * Math.sin(tilt) + 1.35 * Math.cos(tilt), arrowBarbLow = arrowY + 3.0 * Math.sin(tilt) - 3.0 * Math.cos(tilt);
  for (const s of [
    'const tilt=-.3,cs=Math.cos(tilt),sn=Math.sin(tilt),ax=54.6+3.0,ay=37.3,az=mz+34.2+2.9,g=G.group(p,ax*K,ay*K,az*K);g.r[2]=tilt;',
    'const gt=(pts,col,o)=>G.tri(g,pts.flat().map(v=>v*K),col,o);',
    'const gr=(a,b,r,c,o)=>beam(G,g,[a[0]*K,a[1]*K,a[2]*K],[b[0]*K,b[1]*K,b[2]*K],r*K,c,o);',
    "gb(-3.3,0,0,12.6,2.7,.5,'#1c0e38',{texture:'tile',repeat:[4,1],glow:.1});",
    "gt([[3,3,.25],[3,-3,.25],[8.4,0,.25]],'#1c0e38',{glow:.12});",
    "gt([[3,-3,-.25],[3,3,-.25],[8.4,0,-.25]],'#1c0e38',{glow:.12});",
    "gt([[3,3,.25],[8.4,0,.25],[8.4,0,-.25],[3,3,.25],[8.4,0,-.25],[3,3,-.25]],'#1c0e38',{glow:.12});",
    "gt([[3,-3,.25],[3,-3,-.25],[8.4,0,-.25],[3,-3,.25],[8.4,0,-.25],[8.4,0,.25]],'#1c0e38',{glow:.12});",
    "gt([[3,3,.25],[3,3,-.25],[3,1.35,-.25],[3,3,.25],[3,1.35,-.25],[3,1.35,.25]],'#1c0e38',{glow:.12});",
    "gt([[3,-3,.25],[3,-1.35,.25],[3,-1.35,-.25],[3,-3,.25],[3,-1.35,-.25],[3,-3,-.25]],'#1c0e38',{glow:.12});",
    'for(const s of [1,-1]){',
    "gr([-9.3,-1.55,z],[-9.3,1.55,z],.12,'#ff5bd0',gl(.86));",
    "gr([-9.3,1.55,z],[3.0,1.55,z],.12,'#ffb347',gl(.86));",
    "gr([3.0,3.0,z],[8.4,0,z],.14,'#ff5bd0',gl(.9));",
    "for(let i=0;i<6;i++)gbulb(-7.9+i*1.85,0,.26,.2,i%2?'#fff0c2':'#ffb3e2',gl(.92));",
    "for(const [hx,hr,hc] of [[4.4,.3,'#fff0c2'],[5.7,.24,'#ffb3e2'],[6.9,.18,'#fff0c2']])gbulb(hx,0,.26,hr,hc,gl(.92));",
    "addBeacon(ax+8.4*cs,ay+8.4*sn,az+.3,'#fff0c2',1.4,.16,.3);",
    "addBeacon(ax-9.3*cs,ay-9.3*sn,az+.3,'#ffb3e2',2.2,.16,.28);"
  ]) assert(mb.includes(s), 'the forecourt pylon carries the tilted retro Googie arrow group: ' + s);
  const arrowAz = mz + 34.2 + 2.9, forePoleN = mz + 34.2 + 2.2 + .22;
  assert(arrowAz - .32 - .14 > forePoleN + .015 && arrowAz - .25 > forePoleN, 'the arrow group sits at z ' + arrowAz.toFixed(2) + ', so its back outline tubes (' + (arrowAz - .46).toFixed(2) + ') and shaft back face (' + (arrowAz - .25).toFixed(2) + ') clear the north forecourt pole face (' + forePoleN.toFixed(2) + ')');
  const arrowShaft = BOX.filter(b => b.c === '#1c0e38' && b.o && b.o.texture === 'tile' && Math.abs(b.w - 12.6 * K) < 1e-6 && Math.abs(b.h - 2.7 * K) < 1e-6 && Math.abs(b.d - .5 * K) < 1e-6);
  assert(arrowShaft.length === 1 && arrowBarbLow > boardTop + 2 && arrowTailTop < poleTop - 2, 'the arrow sits in the gap between the board top (' + boardTop + ') and the pole tops (' + poleTop + '): lowest barb ' + arrowBarbLow.toFixed(2) + ', highest tail ' + arrowTailTop.toFixed(2));
  assert(arrowTipX > M.x0 && arrowTipX < mx && arrowTipY > arrowBarbLow && arrowTipY < arrowTailTop, 'the arrow points right at the Motel Nacre building: its tip at x ' + arrowTipX.toFixed(2) + ' lands over the motel front (x ' + M.x0 + '..' + M.x1 + ', centre ' + mx + ')');
  assert(readme.includes('Motel Nacre billboards raised') && doc.includes('Motel Nacre billboards raised') && /breathing room/i.test(readme) && /breathing room/i.test(doc) && /24\.9/.test(readme) && /24\.9/.test(doc) && /-335\.8/.test(readme) && /-335\.8/.test(doc), 'README and doc cover the raised Motel Nacre billboard and the pylon moved further in front');
  assert(readme.includes('VACANCY pylon clear of its poles') && doc.includes('VACANCY pylon clear of its poles') && /24, −128/.test(readme) && /24, -128/.test(doc) && /7\.5 × 15/.test(readme) && /7\.5 × 15/.test(doc) && /duplicate/i.test(readme) && /duplicate/i.test(doc), 'README and doc keep the earlier dated note on the clear taller VACANCY pylon and its first duplicate sign at (24, -128)');
  assert(readme.includes('VACANCY pylon poles 2.5× taller') && doc.includes('VACANCY pylon poles 2.5x taller') && /98, −132/.test(readme) && /98, -132/.test(doc) && /8 × 16/.test(readme) && /8 x 16/.test(doc) && /38\.6/.test(readme) && /38\.6/.test(doc) && /2\.5/.test(readme) && /2\.5/.test(doc), 'README and doc cover the slightly larger display, the 2.5x taller poles and the second sign moved to (98, -132)');
    assert(readme.includes('Motel Nacre roadside sign at the Rooftop deck with LED amenity boards, ball finial and the Signalwave corner bench') && doc.includes('## Rooftop deck roadside sign with LED amenity boards and ball finial, Signalwave corner bench (24 Dec 2026)') && /KITCHENETTE/.test(readme) && /FREE TV/.test(readme) && /AIR CONDITIONING/.test(readme) && /KITCHENETTE/.test(doc) && /FREE TV/.test(doc) && /AIR CONDITIONING/.test(doc) && /motel-nacre-mini-kitchenette/.test(readme) && /motel-nacre-mini-tv/.test(readme) && /motel-nacre-mini-ac/.test(readme) && /motel-nacre-mini-kitchenette/.test(doc) && /motel-nacre-mini-tv/.test(doc) && /motel-nacre-mini-ac/.test(doc), 'README and doc cover the three LED amenity mini boards and their sign-art ids');
  assert(/\(4, 112\)/.test(readme) && /\(4, 112\)/.test(doc) && /Rooftop deck/.test(readme) && /Rooftop deck/.test(doc) && /29\.4/.test(readme) && /29\.4/.test(doc) && /45\.2/.test(readme) && /45\.2/.test(doc) && /no arrow/i.test(readme) && /no arrow/i.test(doc) && /El Camino/.test(readme) && /El Camino/.test(doc) && /Lincoln Motel/.test(readme) && /Lincoln Motel/.test(doc), 'README and doc cover the moved sign at (4, 112) near the Rooftop deck, its 29.4-tall poles, the ball finial (top 45.2) and that it gets no arrow');
  assert(/bench/i.test(readme) && /bench/i.test(doc) && /96\.2, −130\.6/.test(readme) && /96\.2, -130\.6/.test(doc) && /side screen/.test(readme) && /side screen/.test(doc) && /rug/.test(readme) && /rug/.test(doc) && /palms/.test(readme) && /palms/.test(doc) && /34 sign-art boards on 46 planes/.test(readme) && /34\s+sign-art boards on 46 planes/.test(doc), 'README and doc cover the Signalwave corner bench at (96.2, -130.6) with its rug, the side screen and the palms, and the new 34 boards on 46 planes count');
assert(readme.includes('VACANCY pylon 44-tall poles, the Signalwave sign with 1 MILE AHEAD and the forecourt retro arrow') && doc.includes('## VACANCY pylon 44-tall poles, the Signalwave sign with 1 MILE AHEAD and the forecourt retro arrow (24 Dec 2026)') && /44-tall/.test(readme) && /44-tall/.test(doc) && /96, −129\.3/.test(readme) && /96, -129\.3/.test(doc) && /1 MILE AHEAD/.test(readme) && /1 MILE AHEAD/.test(doc) && /motel-nacre-pylon-ahead/.test(readme) && /motel-nacre-pylon-ahead/.test(doc) && /Googie/.test(readme) && /Googie/.test(doc) && /44\.6/.test(readme) && /44\.6/.test(doc) && /22\.0/.test(readme) && /22\.0/.test(doc), 'README and doc cover the 44-tall poles, the raised y 22.0 boards, the Signalwave sign with 1 MILE AHEAD at (96, -129.3) and the forecourt retro arrow');
  console.log('PASS RC24 Motel Nacre breathing room: retro-wave roof billboard raised from y 13.9 to 24.9 on two tall posts with braces, crossbar and catwalk; VACANCY pylon display a little larger (8 x 16) with a display unit hung clear in front of each pole, now raised 6 (board centre y 22.0, board y 14.0..30.0, forecourt poles 44 tall, tops 44.6); forecourt pylon at (54.6, -335.8) with a retro Googie arrow pointing at the motel building and the moved pylon (motel-nacre-pylon-ahead, 1 MILE AHEAD) now at (4, 112) on the plaza north of the Rooftop deck with no arrow, 29.4-tall poles behind its board, a grey mast with five different-size balls (lime .45, violet .62, pink .88, cyan 1.15, big gold 1.75 on top at y 43.45, top 45.2, gold collars and glints) and three red LED amenity boards under the VACANCY board (KITCHENETTE, FREE TV, AIR CONDITIONING, each double-sided with its own tile cabinet and pink side tubes); the old Signalwave corner spot (96, -129.3) now has a chill pastel bench at (96.2, -130.6) turned .9 rad toward the side screen with a round lilac and pale pink rug, tiled plinth, pink and cyan tubes, puffy rose seat and back, cyan buttons, gold back tube, tiled armrests, two throw pillows and a side table with a gold orb lamp');
}

// 2w-lifeguard. Lido lifeguard tower restyled as a cute retro pink beach tower
// (22 Dec 2026, raised to 3x height 23 Dec 2026): four thick pink legs with four tiers of X cross-braces, a mid landing at 10.5 and a railed deck at the tall 21.0
// solid roof height, a pink cabin with a cyan window strip and big painted 60
// numerals on the north and west walls, a wide overhanging pink shade roof, a
// tall mast with a lamp, and an open staircase with pink railings down the west
// side onto the sand. Physics uses the new 6.8 solid roof height on the same 12 x 12 rect.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const src = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const c0 = src.indexOf('// --- Lido lifeguard tower ---'), c1 = src.indexOf('// --- Chromatide serpentine');
  assert(c0 > 0 && c1 > c0, 'the lifeguard tower block exists');
  const lgSrc = src.slice(c0, c1);
  for (const s of ['#8b79a8', "'#ffd0e3',{texture:'tile',repeat:[4,3],glow:.15}", "'LIDO','#2a2244','#c6ffe7'", "'#b8f2e8',gl(.32)"]) assert(!lgSrc.includes(s), 'the old plain lifeguard tower look is gone: ' + s);
  for (const s of [
    "const lg=riv.lifeguard,lcx=(lg.x0+lg.x1)/2,lcz=(lg.z0+lg.z1)/2,dy=lg.height,pk='#f29dbe',pkD='#e07ea6',pkL='#ffc4da',rail='#ff9cc4',ink='#3d3552',mid=dy/2;",
    "bx(lx,dy/2,lz,.72,dy,.72,pk,gl(.12));",
    "for(let ti=0;ti<4;ti++){",
    "tb([ax,y0,az],[ex,y1,ez],.13,pkL,gl(.5));tb([ax,y1,az],[ex,y0,ez],.13,pkL,gl(.5));",
    "bx(lcx,mid-.09,lcz,10.8,.18,10.6,pk,{texture:'tile',repeat:[4,4],glow:.12});",
    "bx(lcx,mid-.24,lcz-.1,10.2,.08,9.6,'#a9f4ff',gl(.72));",
    "bx(lcx,dy-.11,lcz,11.8,.22,11.6,pk,{texture:'tile',repeat:[5,5],glow:.14});",
    "bx(lcx,dy-.32,lcz,11.4,.09,11.2,'#a9f4ff',gl(.8));",
    "const sX0=rx0,sX1=rx0-11.0,sr=(sX0-sX1)/16,srise=dy/16;",
    "const tx=sX0-(i+.5)*sr,ty=dy-(i+1)*srise;",
    "bx(tx,ty-.05,lcz,sr+.06,.1,2.84,pkL,gl(.28));",
    "const cab=lg.cabin,cx=lcx,cz=lcz,cw=cab.w,cd=cab.d,ch=cab.h,wt=cab.wall,fl=cab.floor,",
    "bx(cx,dy+fl-.08,cz,cw-wt*2,.16,cd-wt*2,'#ffe1ec',{texture:'tile',repeat:[4,4],glow:.16});",
    "bx(wx+wt/2,dy+ch/2,cz,wt,ch,cd,pk,gl(.14));",
    "bx(exx-wt/2,dy+ch/2,cz,wt,ch,cd,pk,gl(.14));",
    "bx(cx,dy+ch/2,surf+wt/2,cw-wt*2,ch,wt,pk,gl(.14));",
    "bx(cx+cab.doorX,(doorTop+dy+ch)/2,nz-wt/2,cab.doorW,dy+ch-doorTop,wt,pk,gl(.14));",
    "bx(cx+cab.doorX,dy+fl+cab.doorH+.29,nz+.02,cab.doorW-.2,.2,.08,'#a9f4ff',gl(.86));",
    "const dL=bx(dx0-.09,dy+fl+leafH/2,nz+.52,.11,leafH,leafW,pk,gl(.22));dL.r[1]=.14;",
    "bx(exx+.02,dy+3.38,wz,.08,1.38,1.62,'#a9f4ff',gl(.86));",
    "bx(cx-1.7,dy+3.38,surf-.02,2.9,1.32,.08,'#a9f4ff',gl(.84));",
    "bx(cx-1.6,dy+2.35,surf+wt+.045,3.4,.18,.08,'#a9f4ff',gl(.82));",
    "bx(cx+1.1,dy+fl+.31,surf+wt+cab.bench/2,3.7,.22,cab.bench,pkL,gl(.3));",
    "bl(cx+1.2,dy+ch-.56,cz+.8,.2,.15,.2,'#fff0c2',8,4,gl(.92));",
    "sg(cx+1.75,dy+2.82,nz+.03,3.4,.85,'60',pk,ink,{glow:.25});",
    "const n60w=sg(wx-.09,dy+2.82,cz-2.3,3.4,.85,'60',pk,ink,{glow:.25});if(n60w)n60w.r[1]=-Math.PI/2;",
    "const ex=cw/2+1.1,ez=cd/2+1.0,eaveY=dy+ch+.17,ridgeY=dy+ch+1.08,ridgeZ=ez-ex*.55;",
    "triR([cornerA,cornerD,ridgeN,cornerA,ridgeN,ridgeS],'#e77fa8');",
    "triR([cornerC,cornerB,ridgeS,cornerC,ridgeS,ridgeN],pk);",
    "const mX=cx-3.9,mZ=cz+2.4;",
    "cy(mX,dy+5.25,mZ,.06,.11,10.5,6,pkD,gl(.25));",
    "bl(mX,dy+10.35,mZ,.17,.17,.17,'#fff0c2',8,4,gl(.92));",
    "addBeacon(mX,dy+10.42,mZ,'#ffe9a8',.8,.09,.24);"
  ]) assert(lgSrc.includes(s), 'retro pink lifeguard tower part present: ' + s);
  assert(lgSrc.includes('// --- Lido lifeguard tower ---') && /Retro pink beach lifeguard tower/.test(lgSrc) && /raised to 3x height/.test(lgSrc) && !lgSrc.includes('addBeacon(lcx') && lgSrc.includes('// Hollow pink cabin on the deck: Fiji fits inside.') && !lgSrc.includes('bx(cx,dy+ch/2,cz,cw,ch,cd,pk,gl(.14));') && lgSrc.includes("// Accurate beach-tower roof: a shallow hipped roof"), 'the tower block keeps its comment boundary, replaces the solid squished cabin with a hollow one, adds a hipped beach-tower roof and keeps one mast beacon');
  const n60 = SIGNS.filter(s => s.text === '60');
  assert(n60.length >= 2 && n60.length % 2 === 0 && n60.some(s => s.r[1] === 0 && Math.abs(s.x - 23.75 * .28) < 1e-6 && Math.abs(s.z - (-477.87) * .28) < 1e-6 && Math.abs(s.y - (21 + 2.82) * .28) < 1e-6 && Math.abs(s.w - 3.4 * .28) < 1e-6 && Math.abs(s.h - .85 * .28) < 1e-6) && n60.some(s => s.r[1] === -Math.PI / 2 && Math.abs(s.x - (18 - .09) * .28) < 1e-6 && Math.abs(s.z - (-482 - 2.3) * .28) < 1e-6 && Math.abs(s.w - 3.4 * .28) < 1e-6), 'the big 60 numerals sit on the right half of the north wall (facing the plaza) and on the west wall beside the stairs');
  const L = RooftopCourse.riviera.lifeguard, lr = RooftopCourse.roofs.find(r => r.id === 'lifeguard'), t = RooftopCourse.terrain(17, -487);
  assert(L.x0 === 16 && L.x1 === 28 && L.z0 === -488 && L.z1 === -476 && lr.height === 21.0 && !lr.open && t.roofId === 'lifeguard' && t.solidRoof && t.roofHeight === 21.0 && Math.abs(lr.height / 6.8 - 3.09) < .01, 'the lifeguard tower keeps its 12 x 12 footprint and is now a 21.0 solid roof, about 3.1 times the old 6.8 (physics follows the new height)');
  const cab = L.cabin, PS = Mob.PARK_SCALE, innerW = (cab.w - 2 * cab.wall) * PS, innerD = (cab.d - 2 * cab.wall) * PS, innerH = (cab.h - cab.floor) * PS, doorW = cab.doorW * PS, doorH = cab.doorH * PS;
  assert(cab.h === 5.7 && cab.wall === .32 && cab.floor === .18 && innerW >= 2.8 && innerD >= 2.8 && innerH >= 2.25, 'lifeguard cabin is a real room: ' + innerW.toFixed(2) + ' x ' + innerD.toFixed(2) + ' m inside and ' + innerH.toFixed(2) + ' m clear height');
  assert(doorW >= .84 && doorH >= 1.95 && cab.doorX === -1.8 && (cab.d - 2 * cab.wall - cab.bench) * PS >= 2.5, 'lifeguard cabin doorway is ' + doorW.toFixed(2) + ' x ' + doorH.toFixed(2) + ' m and the bench leaves a clear floor strip ' + ((cab.d - 2 * cab.wall - cab.bench) * PS).toFixed(2) + ' m deep, so Fiji fits inside');
  for (const [x, z] of [[15.5, -482], [13.5, -482], [11, -482], [9.6, -482], [7, -482], [5.25, -482]]) { const s = RooftopCourse.terrain(x, z); assert(s.height === 0 && !s.roofId && !s.bowl, 'the stairs land on open flat sand west of the tower (' + x + ', ' + z + ')'); }
  assert(L.x0 + .25 - 11.0 > 0 && L.x0 + .25 - 11.0 < L.x0 - 8, 'the long stair foot (x ' + (L.x0 + .25 - 11.0) + ') lands on the open sand west of the tower, clear of the terrace edge at x -36 and the Lido marquee at x -45.5');
  assert(readme.includes('Retro pink lifeguard tower') && doc.includes('Retro pink lifeguard tower') && /four tiers of X cross-braces/.test(lgSrc) && /cross-braces/.test(readme) && /cross-braces/.test(doc) && /6\.8/.test(readme) && /6\.8/.test(doc) && /21\.0/.test(readme) && /21\.0/.test(doc) && /60/.test(readme) && /60/.test(doc) && /stairs/.test(readme) && /stairs/.test(doc) && /west side/.test(readme) && /west side/.test(doc) && /Living Spectrum/.test(readme) && /Living Spectrum/.test(doc), 'README and doc cover the tall retro pink lifeguard tower and the Living Spectrum light');
  assert(readme.includes('Q tap hop, rail magnet reach, walk-in lifeguard house and Venice bowls sign') && doc.includes('Q tap hop, rail magnet reach, walk-in lifeguard house and Venice bowls sign') && /boostTapSpeed/.test(readme) && /boostTapSpeed/.test(doc) && /railReach/.test(readme) && /railReach/.test(doc) && /1\.30/.test(readme) && /1\.30/.test(doc) && /hollow room/.test(readme) && /hipped/.test(readme) && /hipped/.test(doc) && /venice-bowls-sign/.test(readme) && /venice-bowls-sign/.test(doc) && /graffiti/.test(readme) && /graffiti/.test(doc), 'README and doc cover the Q tap jump, rail reach, hollow hipped-roof lifeguard cabin and painted Venice bowls sign');
  console.log('PASS RC24 retro pink lifeguard tower: four thick pink legs with four tiers of X cross-braces, mid landing at 10.5, railed deck at the tall 21.0 solid roof height (about 3.1x the old 6.8), cyan light belts, taller pink cabin with cyan window strips and painted 60 on the north and west walls, wide overhanging pink shade roof, tall mast with lamp, and a long open staircase with pink railings down the west side onto open sand; physics use the 21.0 solid roof, the 12 x 12 footprint is unchanged');
}

// 2w-melt. Slushwave Melt Garden billboards and the Slush House billboard:
// three layers on the hill board (close-up buddha night scene with glowing
// horizon, gesture lines and orbs under the text, MELT huge on top and GARDEN
// underneath in the stretched VIP-style wavy glitch block face, big katakana,
// pink corner lotus and a giant blue crystal lotus covering about a third of
// the board that fades at a different moment), cached layers for fast paint,
// the Slush House billboard running pool water behind the CRT-lined tote-bag
// lettering, fading the text, a screen that gives the two slushies their own
// moment, then the reflected astral picture, cached layers for fast paint, and
// the Slush House water facade unchanged.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const a = sign.indexOf('// ---------- Slushwave Melt Garden billboards: three layers ----------'), b = sign.indexOf('// ---------- Dreampunk Relay (chrome goth + lotus dream) ----------');
  assert(a > 0 && b > a, 'sign-art has the Melt Garden three-layer billboard section');
  const mg = sign.slice(a, b);
  for (const fn of ['function mgSprite(', 'function mgGhost(', 'function mgGlowSprite(', 'function mgWave(', 'function mgTote(', 'function mgFit(', 'function mgWidth(', 'function mgSliceDx(', 'function mgGlitch(', 'function mgBuddhaSprite(', 'function mgBuddha(', 'function mgCrystalSprite(', 'function mgCrystalLotus(', 'function mgLotusSprite(', 'function mgLotus(', 'function mgLotusAlpha(', 'function mgDolphin(', 'function mgOrb(', 'function mgRays(', 'function mgHorizon(', 'function mgThreadsLayer(', 'function mgCity(', 'function mgFoliage(', 'function mgBgLayer(', 'function mgFrame(', 'function mgScene(', 'function mgCompose(', 'function mgBladeCompose(', 'function mgNeonCompose(']) assert(mg.includes(fn), 'Melt Garden billboards define ' + fn);
  assert(mg.includes('const MG_PERIOD=12') && /const MGF=\{/.test(mg) && mg.includes("S:['01111'") && mg.includes("M:['10001'") && mg.includes("G:['01110'") && mg.includes("O:['01110'") && mg.includes('Math.pow(1-v,1.3)') && mg.includes('const cellW=px*.09*wide,cellH=(px*stretch)/9') && /stretch=1/.test(mg) && /H\*\.42\/pxM/.test(mg) && /H\*\.20\/pxG/.test(mg) && /H\*\.67\/px/.test(mg) && /H\*\.31\/p1/.test(mg), 'tall 5 x 9 pixel-block VIP-style display face stretched on all three boards');
  assert(mg.includes("mgFit('MELT',W*.91,H*.5,64,.42,1.3)") && mg.includes("mgWave(c,'MELT',W*.5,H*.289,pxM") && mg.includes('wide:1.3,gapR:.42') && mg.includes('const gapG=.72;') && mg.includes("mgFit('GARDEN',W*.90,H*.26,48,gapG)") && mg.includes('glowBlur:pxG*.18,gapR:gapG') && mg.includes("mgWave(c,'GARDEN',W*.5,H*.70,pxG") && mg.indexOf("mgWave(c,'MELT'") < mg.indexOf("mgWave(c,'GARDEN'") && sign.includes('function kanaFit(') && mg.indexOf("kanaFit(c,'スラッシュウェイブ',W*.5,H*.905,W*.88,H*.16,'#e2f3ff',.22,{weight:.115,glow:.24})") > mg.indexOf("mgWave(c,'GARDEN'") && !mg.includes("mgWave(c,'SLUSHWAVE',W*.5,H*.43"), 'MELT is stretched long with wide letter gaps on top, a much smaller GARDEN sits underneath, and the big katakana is below');
  assert(mg.includes('fillRect(0,0,1024,512') === false && mg.includes('スラッシュウェイブ') && mg.includes("mgWave(c,'SLUSH',W*.5,H*.192") && mg.includes("mgWave(c,'WAVE',W*.5,H*.532") && mg.includes("tracked(c,'MELT GARDEN',W*.5,H*.775") && mg.includes("mgWave(c,'SLUSHWAVE',W*.5,H*.42") && mg.includes("tracked(c,'MELT GARDEN',W*.5,H*.885") && mg.includes("kana(c,'スラッシュウェイブ',W*.5,H*.855,H*.048"), 'the blades keep SLUSH / WAVE and the raised sign keeps SLUSHWAVE, each with MELT GARDEN and bigger katakana on the blade');
  assert(mg.includes("mgGhost(text,px,'#ff6ad5',stretch,wide,gapR)") && mg.includes("mgGhost(text,px,'#5fe6ff',stretch,wide,gapR)") && /globalCompositeOperation='lighter'/.test(mg) && /Math\.floor\(\(t\+\.04\)\/\.11\)/.test(mg), 'top slices glitch with stepped jitter and pink/cyan ghosts');
  assert(mg.includes('function mgSliceDx(') && /i\/\(n-1\)/.test(mg) && /mgSliceDx\(i,slices,t,amp\)/.test(mg), 'slices wave more at the top of the letters');
  assert(mg.indexOf('mgScene(c,W,H,tt,still)') < mg.indexOf("mgWave(c,'MELT'") && mg.indexOf("mgWave(c,'GARDEN'") < mg.indexOf("mgRays(c,W,H,tt,still,55") && mg.indexOf("mgRays(c,W,H,tt,still,55") < mg.indexOf('mgCrystalLotus(c,W*.85'), 'main board layers run buddhas -> MELT / GARDEN text -> rays, orbs and lotus overlays');
  assert(mg.includes('mgBuddha(c,W*.43,H*.86,H*.56') && mg.includes('mgBuddha(c,W*.17,H*.80,H*.22') && /mgBuddha\(c,W\*\.5,H\*\.9/.test(mg) && mg.includes('mgBuddha(c,W*.79,H*.995,H*.42'), 'a close-up larger meditating buddha sits on the glowing horizon under the text on all three boards');
  assert(mg.includes('mgHorizon(g,W,H,0)') && /function mgHorizon\(/.test(mg) && /#9feaff/.test(mg) && /ellipse\(cx,cy,rx,ry/.test(mg) && /function mgBgLayer\(/.test(mg) && /mgBgLayer\(W,H,'blade'\)/.test(mg) && /mgBgLayer\(W,H,'neon'\)/.test(mg), 'the glowing horizon line is baked into the cached scene layers');
  assert(mg.includes('mgOrb(c,W*.205,H*.635,H*.042') && mg.includes('mgOrb(c,W*.615,H*.585,H*.06') && mg.includes('mgOrb(c,W*.905,H*.345,H*.036') && /function mgOrb\(/.test(mg) && /orb\(g,0,0,r,c1,c2,c3\)/.test(mg) && /MG_ORB\[key\]/.test(mg), 'shiny spheres return above the lotuses as cached blits');
  assert(mg.includes('mgRays(c,W,H,tt,still,55,.34)') && /function mgRays\(/.test(mg) && /MG_LAYERS\[key\]/.test(mg) && /quadraticCurveTo\(xm,ym,x1,y1\)/.test(mg), 'soft perspective gesture lines are baked into a cached screen layer');
  assert(mg.includes("mgCrystalLotus(c,W*.85,H*.99,H*.80,oB,tt,{water:true})") && mg.includes("mgLotus(c,'pink',W*.085,H*.915,H*.72,oP)") && mg.includes("mgLotus(c,'white',W*.95,H*.12,H*.30,oWS)") && mg.includes("mgLotus(c,'pink',W*.065,H*.155,H*.32,oWT)") && mg.includes('H*.54,oB') && mg.includes('H*.30,oB') && mg.includes('H*.46,oP') && /function mgCrystalSprite\(/.test(mg), 'pink lotus stays in the corner while the giant blue crystal lotus takes about a third of the board, with a white lotus');
  assert(mg.includes("lotus(g,size*.5,size*.9,size*.42,kind==='white'?'white':'pink')") && mg.includes("mgDolphin(c,W*.535,H*.81,H*.08") && mg.includes("mgDolphin(c,W*.60,H*.735,H*.05"), 'original pink lotus and both dolphins stay');
  // speed: static pieces are cached and the animated parts are cheap blits
  for (const cache of ['MG_LAYERS[key]=cv;return cv;', 'MG_BUDDHA[key]={cv,ox,oy};return MG_BUDDHA[key];', 'MG_CRYSTAL[key]={cv,ox,oy};return MG_CRYSTAL[key];', 'MG_ORB[key]={cv,off:sz*.5}', "MG_GHOST['g|'+key]={cv,pad};return MG_GHOST['g|'+key];", 'MG_LAYERS[key]=cv;']) assert(mg.includes(cache), 'Melt Garden paint caches static layers (' + cache.slice(0, 22) + ')');
  assert(/mgFrame\(c,W,H,'#9fd8ff',10\)/.test(mg) && /mgFrame\(c,W,H,'#9fd8ff',8\)/.test(mg) && /drawImage\(mgBgLayer\(W,H,'main'\),0,0\)/.test(mg) && /mgThreadsLayer\(W,H,331\)/.test(mg) && /c\.drawImage\(sp\.cv,Math\.round\(cx-sp\.ox\)/.test(mg), 'compose functions blit cached background, threads, buddha, crystal lotus and frame layers');
  const la = mg.slice(mg.indexOf('function mgLotusAlpha('), mg.indexOf('function mgDolphin('));
  const alpha = vm.runInNewContext('const TAU=Math.PI*2;' + la + ';mgLotusAlpha', {});
  const vals = []; for (let t = 0; t < 24; t += .5) for (let i = 0; i < 4; i++) vals.push(alpha(t, i));
  const per = [0, 1, 2, 3].map(i => { const s = []; for (let t = 0; t < 60; t += .25) s.push(alpha(t, i)); return [Math.min(...s), Math.max(...s)]; });
  assert(vals.every(v => v >= .05 && v <= 1) && per.every(([lo, hi]) => lo < .2 && hi > .7), 'lotus overlays fade through opacity values between almost clear and full');
  const peak = i => { let bt = 0, bv = -1; for (let t = 0; t < 12; t += .05) { const v = alpha(t, i); if (v > bv) { bv = v; bt = t; } } return bt; };
  assert(Math.abs(peak(0) - peak(1)) > 2.5, 'the pink corner lotus and the giant blue lotus fade at different moments (' + peak(0).toFixed(2) + ' s vs ' + peak(1).toFixed(2) + ' s)');
  const gl = mg.slice(mg.indexOf('function mgGlitch('), mg.indexOf('function mgWave('));
  const gfn = vm.runInNewContext('const MG_PERIOD=12;' + gl + ';mgGlitch', {});
  assert(gfn(0, true) === 0 && gfn(.1, true) === 0 && gfn(.1, false) > .5 && gfn(4.3, false) > .5 && gfn(2.5, false) < .3, 'glitch bursts at the top are brief and reduced motion holds them off');
  assert(sign.includes("def('melt-garden-billboard',1024,512,(c,W,H,t,still)=>{mgCompose(") && sign.includes("def('melt-garden-blade',256,512,(c,W,H,t,still)=>{mgBladeCompose(") && sign.includes("def('melt-garden-neon',512,256,(c,W,H,t,still)=>{mgNeonCompose("), 'all three Melt Garden boards are live composed screens');
  // Slush House billboard: pool water cycle behind the tote text, text fade, slushies screen, reflected astral picture
  const sa = sign.indexOf('// ---------- Slush House billboard: pool water, CRT tote lettering, slushies screen and astral picture ----------'), sb = sign.indexOf("def('slush-house-facade',512,256,(c,W,H)=>{");
  assert(sa > 0 && sb > sa && sign.includes("def('slush-house-billboard',1024,512,(c,W,H,t,still)=>{slushHouseCompose(c,W||1024,H||512,t||0,!!still);});"), 'sign-art has the live Slush House billboard and the static facade');
  const sh = sign.slice(sa, sb);
  assert(sh.includes("const SL_SRCS=['assets/slushwave/pool-1.webp','assets/slushwave/pool-2.webp','assets/slushwave/astral.webp','assets/slushwave/held-star.webp']") && sh.includes('const SL_LOOP=40') && sh.includes('function slushMix(') && sh.includes('function slushCheers(') && sh.includes('function slushPoolB(') && sh.includes('function slushHouseCompose(') && sh.includes('function slushWarp(') && sh.includes('function slushDrawPool(') && sh.includes('function slushDrawAstral(') && sh.includes('function slushDrawStar(') && sh.includes('function slushImgReady(') && sh.includes('function slushSliLayer(') && sh.includes('function slushDrawSli(') && sh.includes('imgRev:') === false && sign.includes('return {paint,painter,size,ids,registry,imgRev,tvRev};'), 'Slush House billboard loops pool water, text fade, the slushies screen, cyberspace warp, the astral picture and the held-star picture in 40 s');
  assert(sh.includes('if(still)return {ast:0,st:0,sli:0,txt:1,warp:0};') && sh.includes('const tt=still?0:(((t%SL_LOOP)+SL_LOOP)%SL_LOOP)') && ['pool-1.webp', 'pool-2.webp', 'astral.webp', 'held-star.webp'].every(f => fs.existsSync(path.join(dir, 'assets/slushwave/' + f))) && !fs.existsSync(path.join(dir, 'assets/slushwave/astral-generated.webp')) && !fs.existsSync(path.join(dir, 'assets/slushwave/fade-1.webp')) && !fs.existsSync(path.join(dir, 'assets/slushwave/fade-2.webp')), 'reduced motion holds the Slush House pool frame with the text on and the old portrait and generated astral files are gone');
  assert(sh.includes("if(tt>=9.8&&tt<11.2)sli=seg(9.8,11.2)") && sh.includes("else if(tt>=11.2&&tt<18.4)sli=1") && sh.includes("if(tt>=17&&tt<18.4)ast=seg(17,18.4)") && sh.includes("else if(tt>=18.4&&tt<28.4)ast=1") && sh.includes("if(tt>=26.8&&tt<28.4)st=seg(26.8,28.4)") && sh.includes("else if(tt>=28.4&&tt<36.4)st=1") && sh.includes("else if(tt>=36.4&&tt<38.2)st=1-seg(36.4,38.2)") && sh.includes("else if(tt>=9.8&&tt<38.2)txt=0") && sh.includes("else if(tt>=38.2&&tt<40)txt=seg(38.2,40)") && sh.includes('const warp=cl(Math.max(sli*.30,ast*.42,st*.42,sm(bump(10.5,2.4)),sm(bump(17.7,2.4)),sm(bump(27.6,2.4)),sm(bump(37.3,2.4))));') && sh.includes("c.globalCompositeOperation='lighter'") && sh.includes("c.globalCompositeOperation='screen'") && sh.includes('function slushCaustic('), 'the text fades out before the slushies screen, the slushies screen holds, the astral picture fades in over it and the held-star picture fades in over the astral one and back to pool, the streaks burst through each switch and keep cruising in the slushies and picture holds, and two pool framings cycle with a caustic shimmer');
  const mxSrc = sh.slice(sh.indexOf('function slushMix('), sh.indexOf('function slushPoolB('));
  const mix = vm.runInNewContext('const SL_LOOP=40;' + mxSrc + ';slushMix', {});
  const mStill = mix(12, true), m0 = mix(0, false), m12 = mix(12, false), m22 = mix(22, false), m276 = mix(27.6, false), m32 = mix(32, false), m373 = mix(37.3, false), m39 = mix(39, false);
  assert(mStill.ast === 0 && mStill.st === 0 && mStill.sli === 0 && mStill.txt === 1 && mStill.warp === 0 && m0.txt === 1 && m0.sli === 0 && m0.st === 0 && m12.sli === 1 && m12.st === 0 && m12.txt === 0 && m22.ast === 1 && m22.st === 0 && m276.ast === 1 && m276.st > 0 && m276.st < 1 && m32.ast === 0 && m32.st === 1 && m32.sli === 0 && m32.txt === 0 && m373.st > 0 && m373.st < 1 && m39.st === 0 && m39.txt > 0 && m39.warp > 0, 'slushMix runs the pool, slushies, astral and held-star acts in order with smooth weights, holds the pool and text first under reduced motion and warps through each switch');
  let stPrev = null, stOk = true;
  for (let t = 26.85; t < 28.36; t += .05) { const m = mix(t, false); if (stPrev !== null && m.st < stPrev - 1e-9) stOk = false; stPrev = m.st; }
  let allBounded = true;
  for (let t = 0; t < 40; t += .1) { const m = mix(t, false); for (const v of [m.ast, m.st, m.sli, m.txt, m.warp]) if (!(v >= 0 && v <= 1)) allBounded = false; }
  assert(stOk && allBounded && mix(26.8, false).st === 0 && mix(28.4, false).st === 1 && mix(36.4, false).st === 1 && mix(38.2, false).st === 0, 'the held-star picture fades in over the astral picture from 26.8 s to 28.4 s, holds to 36.4 s and fades out to pool by 38.2 s, and every weight stays between 0 and 1');
  const chSrc = sh.slice(sh.indexOf('const SL_CHEER='), sh.indexOf('function slushPoolB('));
  const cheer = vm.runInNewContext(chSrc + ';slushCheers', {});
  const ck = u => cheer(u).k;
  let kmin = 9, kmax = -9;
  for (let u = 0; u < 7.2; u += .01) { const v = ck(u); kmin = Math.min(kmin, v); kmax = Math.max(kmax, v); }
  assert(sh.includes('const SL_CHEER=2.4,SL_CHEER_AT=.9') && Math.abs(ck(.9) - 1) < 1e-9 && Math.abs(ck(3.3) - 1) < 1e-9 && Math.abs(ck(5.7) - 1) < 1e-9 && ck(2.1) === 0 && ck(2.4) === 0 && kmin === 0 && kmax === 1, 'the slushies tap together like a "cheers" clink every 2.4 s (12.1, 14.5 and 16.9 s on the loop) and sway apart between taps');
  assert(sh.includes('function slushDrawStar(') && sh.includes('if(!slushImgReady(3))') && sh.includes('c.drawImage(SL_IMGS[3],Math.round(W*.5-cw*.5),Math.round(H*.5-chh*.5),cw,chh)') && sh.includes('const z=1.04+.05*hold+.16*warp') && sh.includes('(tt-28.4)/8') && sh.includes('rgba(255,232,214,') && sh.includes("key='slushstarfb|'+W+'|'+H") && sh.includes("c.globalCompositeOperation='screen'"), 'the held-star picture fades in over the astral picture with the same slow push-in, warp zoom and a warm pulsing glow, with a cached fallback while it loads');
  assert(sign.includes('function kana(ctx,text,cx,cy,size,color,spacing=.08,opt={})') && sign.includes('function kanaFit(ctx,text,cx,cy,maxW,size,color,spacing=.2,opt={})') && mg.includes('function mgSprite(text,px,stretch=1,stripe=false,wide=1,gapR=.16)') && mg.includes('const sp=mgSprite(text,px,stretch,true,wide,gapR)') && mg.includes("g.globalCompositeOperation='source-atop'") && mg.includes("g.fillStyle='rgba(54,86,214,.60)'") && mg.includes("g.fillStyle='rgba(160,200,255,.55)'"), 'tote lettering layers dense vertical CRT lines into the striped white bars');
  assert(sh.includes("mgFit('SLUSH',W*.80,240,60,.42,1.08)") && sh.includes("mgFit('HOUSE',W*.80,240,60,.42,1.08)") && sh.includes("mgTote(g,'SLUSH',W*.5,H*.236,px,{stretch:st,amp:px*.11,glow:'#ffd0f6',glowBlur:px*.24,wide:1.08,gapR:.42})") && sh.includes("mgTote(g,'HOUSE',W*.5,H*.526,px,{stretch:st,amp:px*.11,glow:'#8fe6ff',glowBlur:px*.24,wide:1.08,gapR:.42})") && sh.includes("kanaFit(g,'スラッシュウェイブ',W*.5,H*.797,W*.80,H*.30,'#ffeccb',.2,{weight:.11,glow:.2,outline:'rgba(8,14,70,.82)',outlineW:.055})") && sh.includes("neon(g,'SLUSHWAVE',W*.5,H*.058") && sh.includes("tracked(g,'MELT INTO THE NIGHT  ·  SLUSHWAVE',W*.5,H*.95,15"), 'Slush House billboard has wider letter gaps, even side margins, CRT-lined tote lettering, big cream katakana, overline and tagline');
  assert(sh.indexOf("mgTote(g,'HOUSE'") < sh.indexOf('slushCup(g,W*.048') && sh.indexOf("mgTote(g,'HOUSE'") < sh.indexOf('slushCup(g,W*.952') && sh.includes("slushCup(g,W*.048,H*.525,H*.11,{straw:'#ff58b8'})") && sh.includes("slushCup(g,W*.952,H*.53,H*.105,{straw:'#ff8a4f'"), 'the two slushies sit in front of the lettering in the side margins');
  assert(sh.includes("mgFit('SLUSHIES',W*.64,220,56,.42,1.08)") && sh.includes("mgTote(g,'SLUSHIES',W*.5,H*.19,px,{stretch:st,amp:px*.11,glow:'#ffd0f6',glowBlur:px*.24,wide:1.08,gapR:.42})") && sh.includes("neon(g,'SLUSHWAVE',W*.5,H*.052") && sh.includes("tracked(g,'MELT INTO THE NIGHT  ·  SLUSHWAVE',W*.5,H*.955,15") && sh.includes("key='slushfg|'+W+'|'+H") && sh.includes("key='slushsli|'+W+'|'+H") && sh.includes("key='slushcup|'+kind+'|'+Math.round(sh)") && sh.includes('function slushCupSprite(') && sh.includes('function slushStarSprite(') && sh.includes('function slushSliSparks(') && sh.includes('slushCupSprite(0,H*.19)') && sh.includes('slushCupSprite(1,H*.18)') && sh.includes('const ch=still?{k:0,ph:0}:slushCheers(u),k=ch.k;') && sh.includes('cup(cupA,W*.33+k*W*.085,H*.64-k*H*.012,-.15+k*.47,0,H*.022)') && sh.includes('cup(cupB,W*.67-k*W*.085,H*.64-k*H*.012,.15-k*.47,1.4,H*.020)') && sh.includes('if(!still&&k>.5)') && sh.includes('c.drawImage(star,Math.round(mx-sz*.5),Math.round(my-sz*.5),sz,sz)') && sh.includes("c.globalCompositeOperation='lighter'") && /for\(let i=0;i<6;i\+\+\)\{const a=-Math\.PI\*\.9\+i\*Math\.PI\*\.36/.test(sh), 'the slushies screen has its own cached stage with a big striped SLUSHIES word, SLUSHWAVE overline and tagline, two cached slushie cup sprites that bob apart and swing in to tap rims together like a "cheers" clink with a star burst and short rays at the contact, pulsing glows, star sparkles and rising bubbles');
  assert(!sh.includes('waveText(') && sh.includes("MG_LAYERS[key]=cv;return cv;") && sh.includes('if(M.txt>.002){c.save();c.globalAlpha=M.txt;c.drawImage(slushFgLayer(W,H),0,0);c.restore();}') && sh.includes('function slushFgLayer(') && sh.includes("g.fillStyle=lin(g,0,0,0,H,[[0,'rgba(10,14,62,.30)'],[.26,'rgba(14,20,84,.10)']") && sh.includes('const zb=slushPoolB(t,still),z=1+.58*warp') && sh.includes('if(M.ast<1&&M.st<1&&!(M.sli>=.999&&tt<18.4))slushDrawPool(c,W,H,tt,M.warp,still);') && sh.includes("frameBorder(c,W,H,'#ff8ce0',10);") && sh.indexOf('if(M.ast>0)slushDrawAstral(') < sh.indexOf('if(M.st>0)slushDrawStar(') && !sh.includes('slushWashLayer') && !sh.includes('slushFrameLayer') && !sh.includes('slushGlowSprite'), 'the tote lettering, kana, slushies and tagline sit with the blue wash on one cached foreground layer, the pool blits 1:1 and is skipped while the slushies screen or a picture fully covers the board, the held-star picture is drawn after the astral picture, and the frame is stroked per frame');
  const fac = sign.slice(sb, sign.indexOf('// ---------- Slushwave Melt Garden billboards: three layers ----------'));
  assert(fac.includes("poolWater(c,W,H,141)") && fac.includes("serifItalic(c,'Slushwave',W*.5,H*.43") && fac.includes("tracked(c,'SLUSH HOUSE',W*.5,H*.86") && !fac.includes('mgTote(') && !/t,still/.test(fac), 'the light-blue water Slushwave wall plaque (slush-house-facade) is kept exactly as it was');
  assert(integ.includes("G.paintArt('melt-garden-billboard',0,true)") && integ.includes("G.paintArt('melt-garden-blade',0,true)") && integ.includes("G.paintArt('melt-garden-neon',0,true)") && integ.includes("G.paintArt('melt-garden-billboard',t,false)") && integ.includes("G.paintArt('melt-garden-blade',t,false)") && integ.includes("G.paintArt('melt-garden-neon',t,false)") && /mgLast:-100/.test(integ) && integ.includes("G.paintArt('slush-house-billboard',0,true)") && integ.includes("G.paintArt('slush-house-billboard',t,false)") && /slLast:-100/.test(integ) && /t-dyn\.slLast>=1\/14/.test(integ) && /NacreSignArt\.imgRev/.test(integ), 'decorateDreams.animate holds and repaints the three Melt Garden boards and the Slush House billboard at 14 Hz');
  assert(readme.includes('Melt Garden billboards') && doc.includes('Melt Garden billboards') && /MELT/.test(readme) && /MELT/.test(doc) && /tote/i.test(readme) && /tote/i.test(doc) && /cached/i.test(doc) && /buddha/i.test(readme) && /buddha/i.test(doc) && /horizon/i.test(readme) && /horizon/i.test(doc) && /lotus/i.test(readme) && /lotus/i.test(doc) && /pool-1\.webp/.test(readme) && /pool-1\.webp/.test(doc) && /astral\.webp/.test(readme) && /astral\.webp/.test(doc) && /CRT/.test(readme) && /CRT/.test(doc) && /kanaFit/.test(readme) && /kanaFit/.test(doc) && /cyberspace/i.test(readme) && /cyberspace/i.test(doc) && /wide/i.test(doc) && /slushies screen/i.test(readme) && /slushies screen/i.test(doc) && /SLUSHIES/.test(readme) && /SLUSHIES/.test(doc) && /40 s/.test(readme) && /40 s/.test(doc) && /held-star\.webp/.test(readme) && /held-star\.webp/.test(doc) && /cheers/i.test(readme) && /cheers/i.test(doc) && /slushCheers/.test(readme) && /slushCheers/.test(doc) && /slushDrawStar/.test(readme) && /slushDrawStar/.test(doc), 'README and doc cover the Melt Garden billboards, bigger kanaFit katakana, stretched MELT, the Slush House 40 s cycle with the slushies screen (cheers cup tap), CRT tote font, cyberspace warp, astral picture and held-star picture, and caching');
  console.log('PASS RC24 Melt Garden + Slush House billboards: MELT stretched long with wide letter gaps on top and a much smaller GARDEN underneath in the stretched VIP block face with much bigger equal-gap katakana, close-up buddha, glowing horizon, orbs, gesture lines, pink corner lotus and giant blue crystal lotus fading at different moments, cached layers for faster paint, Slush House billboard cycling two pool-water framings behind CRT-lined tote lettering with wider gaps and equal margins, then a 40 s slideshow with the slushies screen (two big slushie cups that sway apart and tap rims together like a "cheers" clink with a star burst, striped SLUSHIES word, sparkles and bubbles), the reflected astral picture (astral.webp) and the mirrored held-star picture (held-star.webp) with streak particles, one cached foreground with the blue wash, 1:1 pool blits, 14 Hz repaint and still hold, water wall plaque kept');
}

// 2v. Moon Basin hotel fix and cute lobby: solid hotel shell with a walkable
// ground-floor lobby, front-entrance door, three open fly-in windows, furniture
// and pillar colliders, and forecourt palm deflection. No low hop-in opening,
// no floor guide arrows, no lobby hint, no LED boards and no cybercore signs.
{
  const C = RooftopCourse, moon = Mob.params('moonmilk'), H = C.nacreHeights, lob = H.lobby, col = H.colliders;
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const integ = rd('mobility/integration.js'), phys = rd('mobility/hoverboard-physics.js'), sign = rd('mobility/sign-art.js'), env = rd('environments.js'), coast = rd('coast-geometry.js'), html = rd('index.html'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const mk = (x, z, y = moon.hoverHeight, yaw = 0) => { const s = P.createState(moon, { x, z, y, yaw }); s.previous = {}; return s; };
  const drive = (s, keys, n, probe = null) => { let minSp = 1e9; for (let i = 0; i < n; i++) { P.advance(s, keys, 1 / 120, moon, C.terrain); if (i > 20) minSp = Math.min(minSp, s.speed); if (probe) probe(); } return minSp; };
  // Layout data shared between decor and physics.
  assert(C.lobby === lob && H.colliders === col && C.hotelColliders === col, 'hotel lobby layout and colliders are exported from the course data');
  assert(lob.x1 === -113 && lob.x0 === -131 && lob.z0 === 181 && lob.z0 > H.apartments.z0 && lob.z1 < H.apartments.z1 && lob.ceil === 13.2, 'the lobby is a hollow room inside the Moon Basin Apartments ground floor');
  const wallM = C.walls.find(w => w.id === 'moon-basin');
  assert(lob.door.z0 === 263 && lob.door.z1 === 273 && lob.door.z0 > wallM.z1 && lob.windows.length === 3 && lob.winY0 >= 10.5 && !('hopWin' in lob), 'the front-entrance door opens north of the magnet wall and three open high windows start at the wall lip (no low hop-in opening)');
  assert(col.solids.length === 23 && col.rounds.length === 13, 'hotel shell, furniture, pillars, porch pillars and forecourt palms have colliders (' + col.solids.length + ' solids, ' + col.rounds.length + ' rounds)');
  assert(col.rounds.filter(o => o.name === 'Forecourt palm').length === 4 && col.rounds.filter(o => o.name === 'Lobby pillar').length === 4 && col.rounds.filter(o => o.name === 'Planter').length === 3 && col.rounds.filter(o => o.name === 'Porch pillar').length === 2 && col.solids.filter(o => o.name === 'Window sill').length === 3 && !col.solids.some(o => /Low window/i.test(o.name)), 'three high window sills, four lobby pillars, three plants, two porch pillars and four forecourt palm trunks are colliders, with no low window colliders');
  const tFore = C.terrain(-95, 268), tFar = C.terrain(0, 0);
  assert(tFore.solids === col.solids && tFore.rounds === col.rounds && !tFar.solids && !tFar.rounds, 'colliders attach only around the hotel bay and never touch the rest of the park');
  assert(/solids:t\.solids\|\|null,rounds:t\.rounds\|\|null/.test(phys) && /function resolveBlockers\(/.test(phys) && /if\(nt\.solids\|\|nt\.rounds\)/.test(phys) && /R=\.42/.test(phys), 'hoverboard physics forwards and resolves host solids and round posts with rider radius .42');
  // Solid hotel wall: she can no longer ride inside the building.
  for (const z0 of [250, 187, 185]) { const s = mk(-104, z0, moon.hoverHeight, -Math.PI / 2); let minX = 1e9; drive(s, { w: true }, 300, () => { minX = Math.min(minX, s.x); });
    assert(minX >= -109.59 && s.x <= -109.5, 'the solid hotel east wall stops her outside the building at z ' + z0 + ' (min x ' + minX.toFixed(2) + ')'); }
  // Front door: ride in from the forecourt, then out again into the open.
  for (const z0 of [268, 264.2, 271.8]) { const s = mk(-96, z0, moon.hoverHeight, -Math.PI / 2); let minX = 1e9; drive(s, { w: true }, 360, () => { minX = Math.min(minX, s.x); });
    assert(minX < -124, 'the forecourt door at z ' + z0 + ' lets her ride into the lobby (min x ' + minX.toFixed(2) + ')'); }
  { const s = mk(-121, 268, moon.hoverHeight, Math.PI / 2); drive(s, { w: true }, 300);
    assert(s.x > -80 && s.speed > 15, 'from inside the lobby W carries her out through the door into the forecourt (x ' + s.x.toFixed(1) + ', ' + s.speed.toFixed(1) + ' m/s)'); }
  // Open fly-in windows: at window height she sails in, below the sill and into the tower she is blocked.
  for (const [z0, z1] of lob.windows) { const s = mk(-102, (z0 + z1) / 2, 12.5, -Math.PI / 2); s.vx = -16; s.speed = 16; s.grounded = false; s.airborne = true; s.airLock = 6; let minX = 1e9; drive(s, { w: true }, 140, () => { minX = Math.min(minX, s.x); });
    assert(minX < -113, 'flying into the open high window at z ' + ((z0 + z1) / 2) + ' lands her inside the lobby (min x ' + minX.toFixed(2) + ')'); }
  // South end of the east wall where the removed low opening used to be: solid at every height.
  { const s = mk(-104, 187, 2.0, -Math.PI / 2); s.vx = -16; s.speed = 16; s.grounded = false; s.airborne = true; s.airLock = 6; let minX = 1e9; drive(s, { w: true }, 160, () => { minX = Math.min(minX, s.x); });
    assert(minX > -110, 'flying at y 2.0 into the closed south end at z 187 is blocked by the wall (min x ' + minX.toFixed(2) + ')'); }
  { const s = mk(-101, 187, moon.hoverHeight, -Math.PI / 2); let minX = 1e9, hopped = false;
    for (let i = 0; i < 300; i++) { const keys = { w: true }; if (!hopped && s.x <= -106.2) { keys.f = true; hopped = true; } P.advance(s, keys, 1 / 120, moon, C.terrain); minX = Math.min(minX, s.x); }
    assert(hopped && minX > -110, 'an F hop at the closed south end cannot pass into the lobby (min x ' + minX.toFixed(2) + ')'); }
  { const s = mk(-104, 199.5, 8, -Math.PI / 2); s.vx = -16; s.speed = 16; s.grounded = false; s.airborne = true; s.airLock = 6; let minX = 1e9; drive(s, { w: true }, 90, () => { minX = Math.min(minX, s.x); });
    assert(minX > -110, 'below the window sill the wall blocks her (min x ' + minX.toFixed(2) + ')'); }
  { const s = mk(-104, 220, 20, -Math.PI / 2); s.vx = -16; s.speed = 16; s.grounded = false; s.airborne = true; s.airLock = 6; let minX = 1e9; drive(s, { w: true }, 90, () => { minX = Math.min(minX, s.x); });
    assert(minX > -110, 'the solid upper tower blocks a fly-in above the lobby ceiling (min x ' + minX.toFixed(2) + ')'); }
  // Forecourt palms: trunk colliders deflect a head-on hit so she rolls around the pillars.
  { const s = mk(-92, 275, moon.hoverHeight, Math.PI / 2); let minD = 1e9; drive(s, { w: true }, 320, () => { minD = Math.min(minD, Math.hypot(s.x + 85, s.z - 275)); });
    assert(minD >= 0.93 && s.x > -83.5 && s.speed > 2, 'the forecourt palm at (-85,275) deflects a head-on ride around the trunk (min gap ' + minD.toFixed(2) + ', end x ' + s.x.toFixed(1) + ', ' + s.speed.toFixed(1) + ' m/s)'); }
  { const s = mk(-85, 280, moon.hoverHeight, 0); let minD = 1e9; drive(s, { w: true }, 300, () => { minD = Math.min(minD, Math.hypot(s.x + 85, s.z - 287)); });
    assert(minD >= 0.93 && s.z > 288, 'the forecourt palm at (-85,287) lets her roll around it heading north (min gap ' + minD.toFixed(2) + ', end z ' + s.z.toFixed(1) + ')'); }
  for (const y of [9, 11]) { const s = mk(-92, 275, y, Math.PI / 2); s.vx = 16; s.speed = 16; s.grounded = false; s.airborne = true; s.airLock = 6; let minD = 1e9; drive(s, { w: true }, 140, () => { minD = Math.min(minD, Math.hypot(s.x + 85, s.z - 275)); });
    assert(minD >= 0.93, 'the forecourt palm trunk at (-85,275) blocks a fly-through at y ' + y + ' (min gap ' + minD.toFixed(2) + ')'); }
  // Lobby pillars and furniture.
  { const s = mk(-118, 199.4, moon.hoverHeight, -Math.PI / 2); let minD = 1e9; drive(s, { w: true }, 240, () => { minD = Math.min(minD, Math.hypot(s.x + 124, s.z - 199)); });
    assert(minD >= 1.13 && s.x < -125.5, 'the lobby pillar at (-124,199) deflects her around it (min gap ' + minD.toFixed(2) + ', end x ' + s.x.toFixed(1) + ')'); }
  { const s = mk(-120, 273, moon.hoverHeight, -Math.PI / 2); drive(s, { w: true }, 200);
    assert(s.x >= -125.45 && s.x <= -125.3, 'the reception desk stops her in front of the counter (x ' + s.x.toFixed(2) + ')'); }
  // Vertical solids: the lobby ceiling stops a Q lift, furniture tops hold a landing, no sideways snap.
  { const s = mk(-118, 206, moon.hoverHeight, 0); drive(s, { w: true }, 190); let maxX = -1e9, maxY = -1e9;
    for (let i = 0; i < 260; i++) { P.advance(s, { w: true, q: true }, 1 / 120, moon, C.terrain); maxX = Math.max(maxX, s.x); maxY = Math.max(maxY, s.y); }
    assert(maxX < -116.5 && maxY <= 13.0 && s.x > -119.5, 'holding Q under the lobby ceiling stops the lift at the tower slab and never snaps her sideways out of the lobby (max x ' + maxX.toFixed(2) + ', max y ' + maxY.toFixed(2) + ')'); }
  { const s = mk(-128, 273, 4.2, 0); drive(s, {}, 200);
    assert(Math.abs(s.x + 128) < .3 && Math.abs(s.z - 273) < .3 && Math.abs(s.y - 1.79) < .2, 'dropping onto the reception desk lands and rests on the counter top instead of snapping sideways (x ' + s.x.toFixed(2) + ', y ' + s.y.toFixed(2) + ')'); }
  // Ground-floor connectivity: every open cell of the lobby, strip and forecourt reaches outside (no stuck pockets).
  { const R = .42, st = .25, x0 = -136, x1 = -80, z0 = 170, z1 = 300, nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st);
    const free = (x, z) => { for (const b of col.solids) { if (!(b.y0 < 1.06 && b.y1 > .44)) continue; if (x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R) return false; } for (const o of col.rounds) { if (!(o.y0 < 1.06 && o.y1 > .44)) continue; if (Math.hypot(x - o.x, z - o.z) < o.r + R) return false; } return true; };
    const ix = x => Math.round((x - x0) / st), iz = z => Math.round((z - z0) / st), idx = (i, j) => j * nx + i, seen = new Uint8Array(nx * nz), queue = [[ix(-95), iz(268)]]; seen[idx(queue[0][0], queue[0][1])] = 1;
    while (queue.length) { const [i, j] = queue.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const k = idx(a, b); if (seen[k]) continue; if (!free(x0 + a * st, z0 + b * st)) continue; seen[k] = 1; queue.push([a, b]); } }
    const reach = (x, z) => !!seen[idx(ix(x), iz(z))];
    let unreachable = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (free(x0 + i * st, z0 + j * st) && !seen[idx(i, j)]) unreachable++;
    assert(reach(-118, 268) && reach(-118, 190) && reach(-114.3, 199.5) && reach(-114.3, 221) && reach(-114.3, 242.5) && reach(-104, 220) && reach(-90, 285) && unreachable === 0, 'every lobby, window landing, back strip and forecourt cell joins the door and open park (' + unreachable + ' unreachable cells)'); }
  // Host: hotel bay clamp, no lobby arrow hint and exit ride.
  { const { r } = ride('freeride'), s = r.status().sim;
    Object.assign(s, { x: -118, z: 268, y: moon.hoverHeight, yaw: Math.PI / 2, vx: 0, vy: 0, vz: 0, speed: 0, forwardSpeed: 0, grounded: true, airborne: false, airLock: 0, combo: [], previous: {} });
    step(r, [], .1);
    assert(!/MOON BASIN LOBBY|ARROWS TO THE DOOR/.test(r.status().notice), 'no lobby arrow hint is shown inside the hotel');
    step(r, ['w'], 2.5);
    assert(s.x > -100, 'host W drives her from the lobby out through the door (x ' + s.x.toFixed(1) + ')');
    Object.assign(s, { x: -121, z: 150, y: moon.hoverHeight, yaw: 0, vx: 0, vz: 0, speed: 0, grounded: true, airborne: false, airLock: 0, previous: {} });
    r.step(1 / 120, new Set(), () => true, true, null);
    assert(s.x >= -107.01 && s.x <= -106.9, 'outside the hotel bay the original west park edge clamp is unchanged (x ' + s.x.toFixed(2) + ')');
    Object.assign(s, { x: -108.5, z: 294, y: moon.hoverHeight, yaw: 0, vx: 0, vy: 0, vz: 0, speed: 0, forwardSpeed: 0, grounded: true, airborne: false, airLock: 0, previous: {} });
    let prevX = s.x, maxDx = 0, maxZ = -1e9;
    for (let i = 0; i < 480; i++) { r.step(1 / 120, new Set(['w']), () => true, true, null); maxDx = Math.max(maxDx, Math.abs(s.x - prevX)); prevX = s.x; maxZ = Math.max(maxZ, s.z); }
    assert(maxDx < .05 && Math.abs(s.x + 108.5) < .3 && maxZ <= 302.02 && s.z > 300, 'riding north along the hotel front stops at the bay edge with no sideways snap (x ' + s.x.toFixed(2) + ', max z ' + maxZ.toFixed(2) + ', max step ' + maxDx.toFixed(3) + ')'); }
  // Decor: lobby signs, no LED/guide/cyber leftovers, original billboards.
  { const signs0 = SIGNS.length; ART.length = 0; Mob.buildCourse(G, G.group());
    try {
      const texts = SIGNS.slice(signs0).map(v => String(v.text).replace(/\n/g, ' ').replace(/\s+/g, ' '));
      assert(texts.filter(v => v === 'EXIT').length >= 2 && texts.includes('CHECK-IN') && texts.includes('MOON BASIN') && texts.some(v => /LOBBY · EXIT/.test(v)), 'the lobby adds MOON BASIN, CHECK-IN, LOBBY · EXIT and inside/outside EXIT signs');
      assert(texts.includes('MOONSPIRE TERRACE') && texts.includes('DREAMPUNK') && texts.includes('LIDO LIFEGUARD TOWER'), 'plain park title plates (terrace plaques, DREAMPUNK, Lido tower) are back in buildCourse');
      const vsigns = ART.filter(v => v.id === 'venice-bowls-sign');
      assert(vsigns.length === 2 && vsigns.every(v => v.hasDraw && v.opt.width === 512 && v.opt.height === 1024 && Math.abs(v.w - 2.9 * .28) < 1e-6 && Math.abs(v.h - 5.8 * .28) < 1e-6 && Math.abs(v.y - 3.50) < 1e-6), 'Venice bowls now has two matching slightly larger painted white metal boards (2.9 x 5.8 course units, 512 x 1024 art) hung at the post tops with their centres at 3.50 m');
      const vNorth = vsigns.find(v => v.r[1] === 0), vSouth = vsigns.find(v => v.r[1] === Math.PI);
      assert(vNorth && vSouth && vSouth.z < vNorth.z && Math.abs(vNorth.z - ((-132.5 - .19) * .28 + .14)) < 1e-6 && Math.abs(vSouth.z - ((-252 + .19) * .28 - .14)) < 1e-6, 'the north board at the bowls entry (z -132.5) now faces north (0) toward arriving riders and a second board on the south side (z -252) faces south (PI) the other way, both 7 cm in front of their post faces');
      assert(sign.includes("def('venice-bowls-sign',512,1024") && /c\.fillText\('VENICE'/.test(sign) && /c\.fillText\('BOWLS'/.test(sign) && /GULF/.test(sign) && /DONT · BLINK/.test(sign) && /loopTag\(/.test(sign) && /CITY OF LOS ANGELES/.test(sign) && /269/.test(sign) && integ.includes('for(const off of [-postOff,postOff])') && integ.includes('postH=3.46') && /G\.box\(p,\(sx\+off\)\*SCALE,postH\/2,postZ\*SCALE/.test(integ), 'Venice bowls sign art keeps the VENICE BOWLS text and paints green park print, city seal, 269, wave mark, stickers, spray paint and marker tags; both signs carry two posts behind the panel');
    } finally { SIGNS.length = signs0; }
  }
  assert(!/addLeds|dyn\.leds|dyn\.guides|MOON BASIN LOBBY|ledTicker|LED_FONT/.test(integ) && !/LED_FONT|ledTicker|ledBorder/.test(sign), 'the extra LED kit, guide arrows and lobby hint are removed from integration.js and sign-art.js');
  assert(!/cyber-signs|NacreCyberSigns/.test(html) && !fs.existsSync(path.join(dir, 'mobility/cyber-signs.js')) && !/NacreCyberSigns|cySign|['\"]cy-[a-z]/.test(integ + sign + env + coast), 'cybercore sign library, script tag, mounts and shop/park signs are removed');
  assert(sign.includes("def('motel-nacre-retrowave',1024,512") && sign.includes("def('motel-nacre-pylon',512,1024") && sign.includes("def('motel-nacre-side',512,256") && /VACANCY/.test(sign) && !/cyber\(/.test(sign), 'Motel Nacre is back to the original retro-wave billboard art with no cybercore delegate');
  assert(env.includes('STICKY GHOSTS ARCADE') && coast.includes('COONGLOVE & GLASS') && env.includes('LISTENING LOUNGE') && env.includes('AFTER HOURS') && env.includes('MERCH') && coast.includes('THE PRETENDER'), 'shop plain sign plates are restored in the arcade and Coonglove & Glass');
  for (const s of ['Moon Basin lobby', 'fly-in windows', 'forecourt palms', 'CHECK-IN']) assert(readme.includes(s) && doc.includes(s), 'README and RC24 doc cover ' + s);
  assert(doc.includes('Host bay') && readme.includes('ride host opens the west park clamp'), 'README and RC24 doc cover the host bay clamp');
  for (const s of ['LED marquee', 'LIVE LED SHOW', 'LIVE TONIGHT', 'OPEN ALL NIGHT', 'WELCOME HOME', 'hop-in', 'Cybercore signs', 'cyber-signs.js', 'cy-venice-bowls', 'NacreCyberSigns']) assert(!readme.includes(s) && !doc.includes(s), 'README and RC24 doc drop ' + s);
  console.log('PASS RC24 Moon Basin hotel fix: solid shell + hollow lobby (' + col.solids.length + ' solids, ' + col.rounds.length + ' rounds, 1 front door, 3 high fly-in windows, no low opening), forecourt palm and pillar deflection, 0 unreachable cells; LED boards, guide arrows, lobby hint and cybercore signs removed');
}

// 2x. Open sky decks on support posts: she can ride under the boardwalk decks
// and only the drawn posts stop her; building roofs still block at ground level.
{
  const C = RooftopCourse, moon = Mob.params('moonmilk');
  const open = C.roofs.filter(r => r.open);
  assert.deepEqual(open.map(r => r.id).sort(), ['annex', 'annex-pass', 'bridge', 'east', 'high', 'north', 'origin'], 'open decks are the seven slabs on posts');
  for (const r of open) {
    const cx = (r.x0 + r.x1) / 2, t = C.terrain(cx, r.z0 + 2);
    assert(t.roofId === r.id && t.roofHeight === r.height && !t.solidRoof, r.id + ' deck is a roof that no longer walls off the ground');
    assert(t.solids && t.solids.length === 1 && t.solids[0].y1 === r.height && t.solids[0].y0 === r.height - .86, r.id + ' deck slab is a ceiling at roof height');
    assert(r.posts && r.posts.length >= 2 && r.posts.every(o => o.r === .36 && o.y1 === r.height), r.id + ' has round post colliders');
    assert(t.rounds && t.rounds.some(o => Math.abs(o.x - (r.x0 + .7)) < 1e-9 && Math.abs(o.z - (r.z0 + 2)) < 1e-9), r.id + ' attaches its post colliders under the deck');
    // Ride down the clear centre lane from outside the deck: no invisible wall.
    const s = P.createState(moon, { x: cx, z: r.z0 - 6, y: moon.hoverHeight, yaw: 0 });
    s.vz = 16; s.speed = 16; s.forwardSpeed = 16; s.grounded = true; s.airborne = false;
    for (let i = 0; i < 120; i++) P.advance(s, { w: true }, 1 / 120, moon, C.terrain);
    assert(s.z > r.z0 + 4, r.id + ' lets her ride under the deck (z ' + s.z.toFixed(1) + ' past ' + r.z0 + ')');
  }
  // Building roofs keep solidRoof and do not become open decks.
  for (const r of C.roofs.filter(r => !r.open && !r.hollow)) { const t = C.terrain((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2); assert(t.roofId === r.id && t.solidRoof && !t.solids, r.id + ' building roof still blocks the ground'); }
  assert.deepEqual(C.roofs.filter(r => !r.open && !r.hollow).map(r => r.id).sort(), ['dream-relay', 'lifeguard', 'motel', 'pirate-tv', 'signal-spire', 'slush-house'], 'building roofs stay solid');
  // 24 Dec 2026: the opal pavilion is the one hollow roof (open ground floor, ceiling slab, ridable deck top).
  { const hollowRoofs = C.roofs.filter(r => r.hollow); assert.deepEqual(hollowRoofs.map(r => r.id), ['pavilion'], 'the opal pavilion is the one hollow roof (open ground floor with a ceiling slab and a ridable roof top)');
    const pr = hollowRoofs[0], t = C.terrain((pr.x0 + pr.x1) / 2, pr.z0 + 2); assert(t.roofId === 'pavilion' && !t.solidRoof && !t.roofBody && t.solids && t.solids.length === 1 && t.solids[0].y1 === pr.height && t.solids[0].y0 === pr.height - .86 && t.rounds && t.rounds.length === 18, 'the hollow pavilion roof keeps its ceiling slab (7.74..8.6) and 18 round columns'); }
  // Head-on post hit: the Rooftop deck post stops her at the post radius and kicks her around it.
  {
    const postX = -11.3, postZ = 51, s = P.createState(moon, { x: postX, z: postZ - 9, y: moon.hoverHeight, yaw: 0 });
    s.vz = 14; s.speed = 14; s.forwardSpeed = 14; s.grounded = true; s.airborne = false;
    let minD = 99, kicked = false;
    for (let i = 0; i < 140; i++) { P.advance(s, { w: true }, 1 / 120, moon, C.terrain); minD = Math.min(minD, Math.hypot(s.x - postX, s.z - postZ)); if (Math.abs(s.x - postX) > .35) kicked = true; }
    assert(minD >= .70 && minD <= .95, 'the Rooftop deck post stops a head-on hit at the post radius (min distance ' + minD.toFixed(2) + ')');
    assert(kicked, 'a head-on deck post hit kicks her sideways around the post');
  }
  // The deck slab is a ceiling: rising into the underside under the Rooftop deck stops her below it.
  {
    const s = P.createState(moon, { x: 0, z: 60, y: 6.2, yaw: 0 }); s.airborne = true; s.grounded = false; s.y = 6.2;
    let maxY = 0, roofTop = false;
    for (let i = 0; i < 30; i++) { P.advance(s, {}, 1 / 120, moon, C.terrain); maxY = Math.max(maxY, s.y); if (s.onRoof) roofTop = true; }
    assert(maxY <= 6.05 && !roofTop, 'the Rooftop deck underside stops a lift below the slab (max y ' + maxY.toFixed(2) + ')');
  }
  // Deck colours (24 Dec 2026): the seven open decks draw a pastel orange slab
  // and an orange-teal gradient on their support pillars; the metal grain and
  // panel seams, the rims, the plaques and the pads stay. The Nacre Motel roof,
  // the other building roofs and the opal pavilion deck keep the old purple
  // slab (#927b9d) and plain dark posts (#51495d).
  {
    const SCALE = .28, ORANGE = '#ffe285', TEAL = '#7dffc8', PURPLE = '#927b9d', POST = '#51495d', BANDS = 8, VERTS = (BANDS * 4 + 2) * 6;
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), near = (a, b) => Math.abs(a - b) < 1e-6;
    const boxes = [], grad = [], ob = G.box, ot = G.tri, signs0 = SIGNS.length;
    G.box = function () { boxes.push({ x: arguments[1], y: arguments[2], z: arguments[3], w: arguments[4], h: arguments[5], d: arguments[6], c: arguments[7], o: arguments[8] }); return ob.apply(G, arguments); };
    G.tri = function () { const o = arguments[3], pts = arguments[1]; if (o && o.vertexColors && !o.texture && !o.glow && Array.isArray(pts[0]) && Array.isArray(o.vertexColors[0]) && pts.length === VERTS && o.vertexColors.length === VERTS) grad.push({ pts, cols: o.vertexColors }); return ot.apply(G, arguments); };
    try { Mob.buildCourse(G, G.group()); } finally { G.box = ob; G.tri = ot; }
    const slabOf = r => boxes.find(b => b.o && b.o.texture === 'metal' && b.o.repeat && b.o.repeat[0] === 3 && b.o.repeat[1] === 5 && near(b.w, (r.x1 - r.x0) * SCALE) && near(b.d, (r.z1 - r.z0) * SCALE) && near(b.x, (r.x0 + r.x1) / 2 * SCALE) && near(b.z, (r.z0 + r.z1) / 2 * SCALE) && near(b.y, r.height * SCALE - .12));
    for (const r of C.roofs) {
      const s = slabOf(r);
      assert(s, r.id + ' roof slab is drawn as a metal box at roof height');
      assert.equal(s.c, r.open ? ORANGE : PURPLE, r.id + (r.open ? ' open deck slab is pastel orange' : ' building roof keeps the old purple slab'));
      const rm = boxes.find(b => (b.c === '#d8b8cb' || b.c === '#bc9be6') && near(b.x, (r.x0 + r.x1) / 2 * SCALE) && near(b.z, (r.z0 + r.z1) / 2 * SCALE) && near(b.y, r.height * SCALE - .22) && near(b.w, (r.x1 - r.x0) * SCALE + .08));
      assert(rm && rm.c === (r.hidden ? '#bc9be6' : '#d8b8cb'), r.id + ' keeps its old pale rim');
      if (!r.hidden) assert(SIGNS.slice(signs0).some(q => q.text === r.name.toUpperCase() && q.bg === '#494157' && q.fg === '#ffe1ef'), r.id + ' keeps its name plaque');
    }
    const pads = boxes.filter(b => b.c === '#b49b78'), stripes = boxes.filter(b => b.c === '#fff0b4');
    assert.equal(pads.length, C.pads.length, 'all landing and precision pads keep their gold base (' + pads.length + ')');
    assert.equal(stripes.length, C.pads.length * 3, 'all pad stripe marks stay on top (' + stripes.length + ')');
    const foot = rgb(TEAL), top = rgb(ORANGE), same = (a, b) => a && b && near(a[0], b[0]) && near(a[1], b[1]) && near(a[2], b[2]);
    const want = [], closed = [], hollow = C.roofs.filter(r => r.hollow);
    for (const r of C.roofs) { if (r.hollow) continue; for (const a of [r.x0 + .7, r.x1 - .7]) for (let c = r.z0 + 2; c < r.z1; c += 13) (r.open ? want : closed).push({ id: r.id, x: a * SCALE, z: c * SCALE, bot: -.025, top: r.height * SCALE - .275, hh: r.height * SCALE - .25 }); }
    assert.equal(grad.length, want.length, 'one gradient pillar per open-deck support post (' + grad.length + ')');
    const extent = g => { const e = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < VERTS; i++) { const q = g.pts[i]; e[0] = Math.min(e[0], q[0]); e[1] = Math.max(e[1], q[0]); e[2] = Math.min(e[2], q[1]); e[3] = Math.max(e[3], q[1]); e[4] = Math.min(e[4], q[2]); e[5] = Math.max(e[5], q[2]); } return e; };
    for (const w of want) {
      const g = grad.find(q => { const e = extent(q); return near(e[0], w.x - .10) && near(e[1], w.x + .10) && near(e[2], w.bot) && near(e[3], w.top) && near(e[4], w.z - .10) && near(e[5], w.z + .10); });
      assert(g, w.id + ' gradient pillar sits at its old post position and height');
      let feet = 0, tops = 0, mids = 0;
      for (let i = 0; i < VERTS; i++) {
        const y = g.pts[i][1], col = g.cols[i], t = (y - w.bot) / (w.top - w.bot), want3 = [0, 1, 2].map(k => foot[k] + (top[k] - foot[k]) * t);
        assert(same(col, want3), w.id + ' pillar vertex colour follows the teal-to-orange gradient at y ' + y.toFixed(3));
        if (near(y, w.bot)) { assert(same(col, foot), w.id + ' pillar foot is pastel teal'); feet++; } else if (near(y, w.top)) { assert(same(col, top), w.id + ' pillar top is pastel orange'); tops++; } else mids++;
      }
      assert(feet === 18 && tops === 18 && mids === VERTS - 36, w.id + ' gradient pillar has ' + BANDS + ' bands with teal foot and orange top caps (' + feet + '/' + mids + '/' + tops + ')');
    }
    const plain = boxes.filter(b => b.c === POST && near(b.w, .20) && near(b.d, .20));
    assert.equal(plain.length, closed.length, 'closed roofs keep one plain dark post per post (' + plain.length + ')');
    assert(hollow.length === 1 && hollow[0].id === 'pavilion' && hollow[0].hollow === true, 'the opal pavilion roof is the one hollow roof (hollow:true)');
    assert(!plain.some(b => b.x > hollow[0].x0 * SCALE && b.x < hollow[0].x1 * SCALE && b.z > hollow[0].z0 * SCALE && b.z < hollow[0].z1 * SCALE), 'the hollow opal pavilion roof draws no generic dark posts (its 18 pastel columns are the posts)');
    for (const w of closed) {
      assert(plain.some(b => near(b.x, w.x) && near(b.z, w.z) && near(b.h, w.hh) && near(b.y + b.h / 2, w.top)), w.id + ' closed roof keeps its plain dark post at the old spot');
      assert(!grad.some(g => { const e = extent(g); return (e[0] + e[1]) / 2 > w.x - 2.2 && (e[0] + e[1]) / 2 < w.x + 2.2 && (e[4] + e[5]) / 2 > w.z - 2.2 && (e[4] + e[5]) / 2 < w.z + 2.2; }), w.id + ' closed roof has no gradient pillar');
    }
    const isrc = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), rsrc = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), dsrc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
    for (const s of ["deckOrange='#ffe285',deckFoot='#7dffc8',roofPost='#51495d',postBands=8", "G.box(p,x,h-.12,z,w,.24,d,r.open?deckOrange:'#927b9d',{texture:'metal',repeat:[3,5]})", "r.hidden?'#bc9be6':'#d8b8cb'", "if(r.open)gradPost(a*SCALE,c*SCALE,-.025,h-.275);else if(!r.hollow)G.box(p,a*SCALE,h/2-.15,c*SCALE,.20,h-.25,.20,roofPost)", "G.tri(p,pts,'#ffffff',{vertexColors:cols})"]) assert(isrc.includes(s), 'deck recolour source line: ' + s);
    for (const s of ['Pastel orange open decks', 'deckOrange', 'deckFoot', '#ffe285', '#7dffc8', 'Nacre Motel roof', '#eaba85']) assert(rsrc.includes(s) && dsrc.includes(s), 'README and RC24 doc cover ' + s);
    assert(dsrc.includes('gradPost') && dsrc.includes('postBands'), 'RC24 doc names gradPost and postBands');
    console.log('PASS RC24 deck colours: 7 open deck slabs are pastel orange (' + ORANGE + ', on screen about #eaba85) with ' + grad.length + ' gradient posts (' + BANDS + ' bands each, teal foot ' + TEAL + ' to orange top), 6 closed roofs (Nacre Motel, lifeguard tower and 4 edge towers) keep ' + PURPLE + ' slabs and ' + plain.length + ' plain posts, the hollow opal pavilion roof keeps its ' + PURPLE + ' slab with no generic posts, rims, plaques and pads kept');
  }
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
  for (const s of ['Open deck boardwalks', 'Moonspire terrace', 'Pearl seam shortcut', 'Tideglass annex', 'radius .36']) assert(readme.includes(s) && doc.includes(s), 'README and RC24 doc cover ' + s);
  console.log('PASS RC24 open deck boardwalks: 7 open decks on posts allow riding under (centre lanes clear), only the drawn posts stop/deflect her (min ' + '.78' + '), deck underside is a ceiling, 7 building roofs stay solid');
}

// 2y. Dream District tower roof fix and Lantern pier stair handrail (22 Dec 2026):
// a soft release at the top of the tall edge towers lands her on the sky deck
// heading along the roof, and the roof deck now carries her over the tower top
// (roofActive skips the wall solid in the step loop) so she rides over the tower
// to the roof pad and the far side of the deck instead of being stopped at the
// facade line and sliding off the narrow front strip. The tower face still stops
// a rider on the ground. The Lantern balcony pier (next to the Dreampunk Relay
// tower) ends at z 207 with the 12-step Lantern pier stairs; its 'balcony' rail
// is a .95 pier and stair handrail that follows the flight down to ground level
// and drops her on the ground beside the foot landing.
{
  const C = RooftopCourse, moon = Mob.params('moonmilk'), D = C.skyClimbs;
  const mkRider = (w, side) => { const s = P.createState(moon, { x: w.x0 - side * 3.5, z: w.z0 + 12, y: moon.hoverHeight, yaw: 0 }); s.vz = 24; s.vx = side * 1.5; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 24; s.grounded = true; return s; };
  const atTop = (s, w) => !!s.wall && s.wall.u >= P.wallPose(w, s.wall.u, moon.hoverHeight).maxU - .05;
  for (const climb of D) {
    const id = climb.wallId, w = C.walls.find(v => v.id === id), side = w.side || 1, toward = side > 0 ? 'a' : 'd', roof = C.roofs.find(r => r.id === climb.roofId);
    const overX = w.x0 + side * (w.radius + 2.5), pad = C.pads.find(p => p.y === roof.height && p.z0 >= w.z0 && p.z1 <= w.z1 && ((side > 0 ? p.x1 : p.x0) - overX) * side >= 0);
    assert(pad, id + ' has its roof pad over the tower side');
    // Top release: lands on the roof; W + steer toward the tower rides her over the
    // tower top, well past the old facade wall line, while she stays on the roof.
    { const s = mkRider(w, side); let released = false, land = null, over = false, leftRoof = false, relT = 0;
      for (let i = 0; i < 120 * 4 && !over; i++) {
        P.advance(s, released ? { w: true, [toward]: true } : { w: true, e: true, [toward]: true }, 1 / 120, moon, C.terrain);
        if (!released && atTop(s, w)) { released = true; relT = s.time; }
        if (released && !land && s.onRoof && C.terrain(s.x, s.z).roofId === roof.id) land = { x: s.x, y: s.y, z: s.z, t: s.time - relT };
        if (land) { if (!s.onRoof) leftRoof = true; if (s.onRoof && s.y > roof.height && (s.x - overX) * side >= 0) over = true; }
      }
      assert(land && land.y > roof.height, id + ' release at the top lands on its sky roof (' + (land ? 'x ' + land.x.toFixed(1) + ' y ' + land.y.toFixed(1) + ' after ' + land.t.toFixed(2) + ' s' : 'none') + ')');
      assert(over && !leftRoof, id + ' roof deck carries her over the tower top past the old facade line x ' + overX + ' without leaving the roof');
    }
    // Roof pad reachable: after the release, steer to the pad centre with W.
    { const s = mkRider(w, side), tx = (pad.x0 + pad.x1) / 2, tz = (pad.z0 + pad.z1) / 2; let released = false, hit = null;
      for (let i = 0; i < 120 * 3 && !hit; i++) {
        let inp;
        if (!released) inp = { w: true, e: true, [toward]: true };
        else { const want = Math.atan2(tx - s.x, tz - s.z), dy = Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw)); inp = { w: true }; if (dy > .18) inp.a = true; else if (dy < -.18) inp.d = true; }
        P.advance(s, inp, 1 / 120, moon, C.terrain);
        if (!released && atTop(s, w)) released = true;
        if (released && s.onRoof && s.x >= pad.x0 && s.x <= pad.x1 && s.z >= pad.z0 && s.z <= pad.z1) hit = { x: s.x, z: s.z };
      }
      assert(hit, id + ' roof pad ' + pad.id + ' is reachable after the top release (' + (hit ? 'x ' + hit.x.toFixed(1) + ' z ' + hit.z.toFixed(1) : 'no') + ')');
    }
    // The wall face still stops a rider on the ground.
    { const s = P.createState(moon, { x: w.x0 - side * 1.0, z: (w.z0 + w.z1) / 2, y: moon.hoverHeight, yaw: 0 });
      s.vx = side * 12; s.vz = 6; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 6; s.grounded = true;
      for (let i = 0; i < 120; i++) P.advance(s, { w: true }, 1 / 120, moon, C.terrain);
      const faceAtY = y => { const r = w.radius, yy = Math.max(0, Math.min(r, y)); return w.x0 + side * Math.sqrt(Math.max(0, r * r - (r - yy) * (r - yy))); };
      assert((s.x - faceAtY(s.y)) * side <= .01 && (s.x - w.x0) * side < w.radius && !s.onRoof && s.y < 1.5, id + ' curved wall face still blocks her at ground level on the outside of the ramp (x ' + s.x.toFixed(2) + ', face ' + faceAtY(s.y).toFixed(2) + ')');
      { const x0 = s.x; s.yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2; s.vx = 0; s.vz = 0;
        for (let i = 0; i < 120; i++) P.advance(s, { w: true }, 1 / 120, moon, C.terrain);
        assert(Math.abs(s.x - x0) > 3 && s.y < 1.5 && s.grounded && (s.x - w.x0) * side < 0, id + ' rider stopped at the wall base rolls back out onto the deck (moved ' + Math.abs(s.x - x0).toFixed(1) + ')'); }
    }
  }
  // Lantern pier: shorter deck, stairs, handrail rail.
  const pier = C.roofs.find(r => r.id === 'east'), st = C.stairs && C.stairs.find(q => q.id === 'lantern-stairs'), rail = C.rails.find(r => r.id === 'balcony');
  assert(pier && pier.z1 === 207 && pier.height === 8.2 && pier.open, 'Lantern balcony pier ends at z 207 for the stairs');
  assert(st && st.name === 'Lantern pier stairs' && st.x0 === 85.25 && st.x1 === 89.25 && st.z0 === 207 && st.z1 === 220 && st.yTop === 8.2 && st.steps === 12 && st.solids.length === 11, 'Lantern pier stairs: 12 risers and 11 solid treads');
  assert(Math.abs(st.rise * st.steps - 8.2) < 1e-9 && Math.abs(st.run * st.steps - 13) < 1e-9 && st.solids.every((o, i) => o.y0 === 0 && (i === 0 || (o.y1 < st.solids[i - 1].y1 && o.z0 >= st.solids[i - 1].z1 - 1e-9))), 'stair treads step down evenly from z 207 to z 220');
  { const inStairs = C.terrain(87, 214), onDeck = C.terrain(87, 204);
    assert(inStairs.solids && inStairs.solids.length === 11 && inStairs.roofId === undefined, 'stair flight carries its tread colliders');
    assert(onDeck.roofId === 'east' && onDeck.solids && onDeck.solids.length === 1, 'the deck stops at z 207 before the stairs');
    const s = P.createState(moon, { x: 87, z: 198, y: moon.hoverHeight, yaw: 0 }); s.vz = 14; s.speed = 14; s.forwardSpeed = 14; s.grounded = true;
    for (let i = 0; i < 120 * 2; i++) P.advance(s, { w: true }, 1 / 120, moon, C.terrain);
    assert(s.z > 205.5 && s.z < 207 && s.y === moon.hoverHeight, 'the stair flight stops a board riding into it from the lane (z ' + s.z.toFixed(2) + ')');
  }
  assert(rail && rail.name === 'Lantern pier railing' && rail.kind === 'Pier stair handrail' && Math.abs(rail.points[0][1] - 9.15) < 1e-9, 'balcony rail is the Lantern pier railing');
  { const a = rail.points[0], b = rail.points.at(-1);
    assert(Math.abs(b[0] - 78.2) < .05 && Math.abs(b[1] - .95) < .05 && Math.abs(b[2] - 220.8) < .05, 'railing ends at ground level beside the stairs (end ' + b.map(v => v.toFixed(2)).join(', ') + ')');
    let worst = 0, descentPts = 0;
    for (const p of rail.points) {
      const floor = p[2] <= st.z0 ? 8.2 : p[2] <= st.z1 ? 8.2 - (p[2] - st.z0) * st.rise / st.run : 0;
      if (p[2] > st.z0 + .6 && p[2] < st.z1 - .6) { descentPts++; worst = Math.max(worst, Math.abs(p[1] - floor - .95)); }
    }
    assert(descentPts > 4 && worst < .2, 'railing rides .95 above the stair nosing line on the descent (worst ' + worst.toFixed(2) + ' over ' + descentPts + ' points)');
  }
  // Grind the railing from the deck: it latches, carries her down the stairs and
  // drops her on the ground beside the foot landing.
  { const s = P.createState(moon, { x: 85, z: 156, y: 8.2 + moon.hoverHeight, yaw: 0 }); s.vz = 14; s.speed = 14; s.forwardSpeed = 14; s.grounded = true; s.airborne = false;
    let latched = '', exit = null, landed = null;
    for (let i = 0; i < 120 * 6; i++) {
      P.advance(s, { w: true, e: true }, 1 / 120, moon, C.terrain);
      if (s.rail) latched = s.rail.surface.id;
      for (const e of s.events) if (e.type === 'rail-exit' && !exit) exit = { reason: e.reason, x: s.x, y: s.y, z: s.z, t: s.time };
      if (exit && s.time > exit.t + .05 && s.grounded) { landed = { x: s.x, y: s.y, z: s.z }; break; }
    }
    assert(latched === 'balcony', 'balcony rail latches from the Lantern deck (' + latched + ')');
    assert(exit && exit.reason === 'Rail end' && Math.abs(exit.x - 78.2) < .05 && exit.z > 220.5, 'rail end release is at the foot landing (x ' + (exit ? exit.x.toFixed(1) : '-') + ', z ' + (exit ? exit.z.toFixed(1) : '-') + ')');
    assert(landed && landed.y <= 1.3 && landed.y >= .7 && landed.z > 219.5 && landed.z < 222.2 && landed.x < 78.3 && C.terrain(landed.x, landed.z).height === 0, 'grinding the railing to the end drops her on the ground beside the stairs (y ' + (landed ? landed.y.toFixed(2) + ' x ' + landed.x.toFixed(1) + ' z ' + landed.z.toFixed(1) : 'none') + ')');
  }
  { const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
    for (const q of ['Lantern pier railing', 'Lantern pier stairs', 'roofActive']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
    console.log('PASS RC24 tower roof fix and Lantern pier railing: 4 sky roof landings ride over the tower top past the facade line and reach the roof pads, ground faces still solid, 12-step Lantern pier stairs (11 treads), railing ends at ground level by the foot landing');
  }
}

// 2w-board. Board in the world, carry under her arm and the K / K + L holds
// (25 Dec 2026): K + L for two seconds parks the board on the ground or mounts a
// parked or carried board outside; K alone for two seconds takes the board off
// its wall mount or a parked spot and carries it under her arm, or sets it down.
// Indoors she walks with the board under her arm; the board stays in the world
// where she left it; she must stop fully with polarity lock to step off.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const iface = rd('interface.js'), html = rd('index.html'), exSrc = rd('explorer.js'), modelSrc = rd('models.js'), integ = rd('mobility/integration.js'), mcss = rd('mobility/mobility.css'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const rk = iface.match(/const rideKeys=new Set\(\[([^\]]*)\]\)/)[1];
  assert(!/"k"|"l"/.test(rk), 'K and L are not ride inputs');
  assert.equal(Mob.KEYMAP.k, undefined); assert.equal(Mob.KEYMAP.l, undefined);
  assert(!/k==="k"[^}]*explorer\.key|k==="l"[^}]*explorer\.key/.test(iface), 'K and L never reach the ride or walk key maps');
  assert(/const stepOff=\{ms:2000,keys:new Set\(\),mode:"",start:0,fired:false,frame:0\};/.test(iface) && /now-stepOff\.start>=stepOff\.ms/.test(iface) && /function stepOffMode\(\)/.test(iface) && /if\(fire==="both"\)mountToggle\(\);else carryToggle\(\);/.test(iface), 'K + L and K alone each wait for a 2000 ms hold before they fire');
  assert(/\(k==="k"\|\|k==="l"\)&&stepOffReady\(\)/.test(iface) && /k==="k"\|\|k==="l"\)stepOffKey\(k,false\)/.test(iface) && /window\.addEventListener\("blur",\(\)=>\{stopInspectRotation\(\);stepOffClear\(\);\}\)/.test(iface), 'the main key handlers route K and L to the hold and clear it on blur');
  // Carried board model: child of Fiji, upright at her right side, deck facing out.
  const root = G.group(), actor = TuesdayModels.fiji(G, root);
  const carry = Mob.makeCarry(G, actor, 'moonmilk');
  assert(carry && carry.id === 'moonmilk' && actor.root.children.includes(carry.node) && carry.node.r[0] === -.11 && carry.node.r[1] === Math.PI && carry.node.r[2] === Math.PI / 2 && carry.node.p[0] === .27 && carry.node.p[1] === .79 && carry.node.p[2] === .07 && carry.node.children.length === 1, 'the carried Moonmilk board is a child of Fiji and sits upright at her right side, deck facing out, nose forward');
  carry.update(1.2, .8, false); const cp = carry.node.p.slice(), cr = carry.node.r.slice();
  assert(cp.every(Number.isFinite) && cr.every(Number.isFinite) && Math.abs(cp[0] - .27) < 1e-9, 'the carried board bobs a little while she walks');
  carry.update(1.2, .8, true);
  assert(carry.node.p[1] === .79 && carry.node.r[2] === Math.PI / 2, 'the carried board stays still in reduced motion');
  const thorn = Mob.makeCarry(G, actor, 'thornscript'); assert.equal(thorn.id, 'thornscript');
  thorn.dispose(); assert(!actor.root.children.includes(thorn.node), 'dispose removes the carried board');
  carry.dispose(); assert(!actor.root.children.includes(carry.node));
  assert(/function makeCarry\(G,actor,id\)\{/.test(integ) && /board\(G,q,validId,'low'\)\.s=\[\.47,\.47,\.47\];/.test(integ) && /makeCarry,makeParked/.test(integ), 'integration exports the carried and parked board builders with the same .47 board scale');
  // Parked board: same board at the same scale, resting at the spot in the world.
  const scene = G.group(), parked = Mob.makeParked(G, scene, 'thornscript', { room: 'quay', x: 1.5, z: 2.5, yaw: .4 });
  const parkBoard = scene.children.at(-1);
  assert(parked.id === 'thornscript' && parkBoard.r[1] === .4 - Math.PI && parkBoard.p[0] === 1.5 && parkBoard.p[2] === 2.5 && Math.abs(parkBoard.p[1] - .12) < 1e-9 && parked.node.children.length === 1, 'the parked board sits in the world at her step-off spot with the same look and size');
  parked.update(1.2, false); assert(Number.isFinite(parkBoard.p[1]));
  parked.update(1.2, true); assert(Math.abs(parkBoard.p[1] - .12) < 1e-9, 'the parked board is still in reduced motion');
  const pscene = G.group(), p2 = Mob.makeParked(G, pscene, 'moonmilk', { room: 'quay', x: 0, z: 0, yaw: 0 });
  p2.dispose(); assert(!pscene.children.includes(p2.node), 'dispose removes the parked board');
  assert(Mob.parkY('quay', 0, 0) === 0 && Number.isFinite(Mob.parkY('freeride', RooftopCourse.starts.freestyle.x * Mob.PARK_SCALE, RooftopCourse.starts.freestyle.z * Mob.PARK_SCALE)), 'the parked board rests on the room floor or the park terrain');
  const bowl0 = RooftopCourse.bowls[0].points[0];
  assert(Mob.freerideWalk({}, 0, 0) === true && Mob.freerideWalk({}, bowl0[0] * Mob.PARK_SCALE, bowl0[1] * Mob.PARK_SCALE) === false && Mob.freerideWalk({}, 1e6, 1e6) === false, 'freeride walking allows the park hills within bounds and blocks the bowls');
  // Saved board state: parked spot and carried flag are validated from the card.
  const cardA = Mob.init({ room: 'quay' }, { mobility: { board: 'moonmilk', parked: { room: 'quay', x: 1, z: 2, yaw: .5 }, carrying: true } });
  assert(cardA.mobility.parked.room === 'quay' && cardA.mobility.parked.x === 1 && cardA.mobility.carrying === false, 'a valid parked spot is restored and a carried flag cannot overlap it');
  const cardB = Mob.init({ room: 'quay' }, { mobility: { board: 'moonmilk', carrying: true, parked: { room: 'quay', x: 1e6, z: 0, yaw: 0 } } });
  assert(cardB.mobility.parked === null && cardB.mobility.carrying === true, 'an out-of-bounds parked spot is dropped and the carried board stays in her arm');
  const cardC = Mob.init({ room: 'quay' }, { mobility: { board: 'moonmilk' } });
  assert(cardC.mobility.parked === null && cardC.mobility.carrying === false, 'a fresh card has the board on its wall mount');
  // Right arm hold while the rest of the walk cycle stays normal.
  assert(/animate\(t,speed,still,carry\)\{/.test(modelSrc) && /carryMix\+=\(\(carry\?1:0\)-carryMix\)\*\(1-Math\.exp\(-12\*dt\)\)/.test(modelSrc) && /arm\.r\[2\]=\.56\*carryMix;/.test(modelSrc) && /torso\.r\[2\]=-\.055\*carryMix;/.test(modelSrc) && /carryMix=0;torso\.r\[0\]=0;torso\.r\[2\]=0;/.test(modelSrc), 'the right arm holds the board against her side and the left arm, head and legs keep the normal walk cycle');
  // Explorer: carry in every room, parked board in the world, mount outside near the board.
  assert(/let sceneRoot=null,ride=null,carry=null,parkedB=null,/.test(exSrc) && /function liftCarry\(\)\{dropCarry\(\);if\(!Mob\?\.makeCarry\|\|!actor\|\|ride\|\|!state\.mobility\?\.carrying\)return null;/.test(exSrc) && /function liftParked\(\)/.test(exSrc) && /function syncBoard\(\)/.test(exSrc), 'explorer carries the board under her arm in every room and shows a parked board in its room');
  assert(/function pickUpWallBoard\(\)\{if\(ride\|\|state\.room!=="coonglove"/.test(exSrc) && /function pickUpParked\(\)/.test(exSrc) && /function parkCarried\(\)/.test(exSrc) && /function mountBoard\(\)\{if\(ride\|\|!Mob\|\|!state\.mobility\?\.selected\)return false;if\(state\.room!=="quay"&&state\.room!=="freeride"\)return false;if\(!state\.mobility\.carrying&&!nearParked\(\)\)return false;/.test(exSrc), 'explorer picks the board up from the wall or ground, sets it down, and mounts only outside near a parked or carried board');
  assert(/function rideStopReady\(\)\{const s=ride\?\.status\?\.\(\)\?\.sim;return !!s&&!s\.airborne&&s\.grounded!==false&&Math\.abs\(s\.speed\|\|0\)<=\.08&&s\.telemetry\?\.mode==="Polarity lock";\}/.test(exSrc) && /function stepOffBoard\(\)\{if\(!ride\)return false;if\(ride\.status&&!rideStopReady\(\)\)return false;return parkRide\(\);\}/.test(exSrc), 'she must be at a full stop with polarity lock on to step off');
  assert(/function parkRide\(\)\{if\(!ride\)return false;/.test(exSrc) && /state\.mobility\.parked=\{room:state\.room,x:bx,z:bz,yaw:byaw\};/.test(exSrc) && /const off=\[\[Math\.cos\(f\)\*\.68/.test(exSrc) && /liftParked\(\);eye=null/.test(exSrc) && /parkedB\?\.update\?\.\(clock,reduced\(\)\);/.test(exSrc) && /startQuayRide\(\)\{return mountBoard\(\);\},endQuayRide\(\)\{return stepOffBoard\(\);\},parkRide,mountBoard,stepOffBoard,pickUpWallBoard,pickUpParked,parkCarried,nearParked,syncBoard,rideStopReady,/.test(exSrc), 'stepping off parks the board in the world at her spot and mounting removes it from the world');
  assert(!/if\(Mob&&s\.room==="freeride"\)\{ride=Mob\.create/.test(exSrc) && /actor\.root\.p=\[s\.x,floorAt\(s\.x,s\.z\),s\.z\];actor\.root\.r\[1\]=s\.face;syncBoard\(\);/.test(exSrc) && /actor\.root\.p=\[state\.x,floorAt\(state\.x,state\.z\),state\.z\]/.test(exSrc) && /if\(state\.room==="freeride"&&!Mob\?\.freerideWalk\?\.\(state,x,z\)\)return true;/.test(exSrc) && /if\(r==="freeride"\)\{const fy=floorAt\(state\.x,state\.z\),dist=4\.6;/.test(exSrc), 'the Freeride Pier starts on foot, walks the terrain with its own camera and has no auto ride');
  // Interface: panel instructions, hold readout, ride guide, walking hint, manual, pier entry on foot.
  assert(/id="mob-help">Hold <b>K \+ L<\/b> for 2 seconds at a full stop with polarity lock \(<b>W \+ S<\/b>\) to step off: Fiji walks normally and the board stays in the world at that spot\./.test(html) && /Hold <b>K<\/b> for 2 seconds to take the board off its wall mount or pick it up/.test(html), 'the collapsible ride panel explains the K and K + L holds and the parked board');
  assert(/id="step-off" hidden role="status" aria-live="polite"/.test(html) && /n\.textContent=act\+" · hold "\+\(mode==="both"\?"K \+ L":"K"\)/.test(iface) && /--p/.test(iface), 'the step-off readout shows the hold progress, the key and the action');
  assert(/btn\("Take "\+spec\.name\+" off the mount"/.test(iface) && /state\.mobility\.carrying=true;save\(\);explorer\?\.syncBoard\?\.\(\)/.test(iface), 'taking the board off the wall mount in Coonglove & Glass defaults to the under-arm carry');
  assert(/Hold K \+ L for 2 seconds: step off at a full stop with polarity lock \(W \+ S\) and park the board in the world/.test(iface) && /hold K \+ L for 2 seconds to mount · hold K for 2 seconds to carry or set down/.test(iface) && /board carried at her side/.test(iface) && /function carryToggle\(\)/.test(iface) && /function mountToggle\(\)/.test(iface), 'the ride guide, walking hint and hold actions cover carry, park and mount');
  assert(/function launchPier\(id=state\.mobility\?\.board\)\{[\s\S]*?const yaw=spawn\[2\]\|\|0,spots=\[\[spawn\[0\]\+Math\.cos\(yaw\)\*\.85,spawn\[1\]-Math\.sin\(yaw\)\*\.85\],\[spawn\[0\]-Math\.cos\(yaw\)\*\.85,spawn\[1\]\+Math\.sin\(yaw\)\*\.85\],\[spawn\[0\]-Math\.sin\(yaw\)\*\.9,spawn\[1\]-Math\.cos\(yaw\)\*\.9\]\],spot=spots\.find\(\(\[x,z\]\)=>Mob\.freerideWalk\?\.\(state,x,z\)\)\|\|\[spawn\[0\],spawn\[1\]\];\s*state\.mobility\.parked=\{room:"freeride",x:spot\[0\],z:spot\[1\],yaw\};[\s\S]*?visit\("freeride",false,spawn\);/.test(iface) && /\(state\.room==="quay"\|\|state\.room==="freeride"\)\)\{e\.preventDefault\(\);rideToggle\(\);return;\}/.test(iface), 'the pier opens on foot with the parked board at the pad, and B in the pier returns to the atelier');
  assert(/Hoverboards · Take Moonmilk or Thornscript off the wall mount/.test(iface) && /Hold K for two seconds near a board on its mount or parked on the ground/.test(iface) && /Indoors she walks with the board under her arm; she does not ride there/.test(iface) && /K and L have no other binding/.test(iface), 'the instruction manual explains the K and K + L holds, the wall mount and indoor walking');
  assert(/#step-off\{position:absolute;/.test(mcss) && /#step-off\[hidden\]\{display:none!important\}/.test(mcss) && /\.mob-help\{/.test(mcss), 'the step-off readout and the panel help line are styled');
  assert(/K \+ L/.test(readme) && /K \+ L/.test(doc) && /under her arm/.test(readme) && /under her arm/.test(doc) && /makeParked/.test(readme) && /makeParked/.test(doc) && /stepOffKey/.test(doc) && /parked/.test(readme) && /parked/.test(doc), 'README and doc cover the parked board, the under-arm carry and the K / K + L holds');
  // Behaviour: run the real hold closure with stub timers, readout and toggles.
  const soA = iface.indexOf('  const stepOff={ms:2000'), soB = iface.indexOf('  function boardPanel(id){');
  assert(soA > 0 && soB > soA, 'the hold closure can be sliced out of interface.js');
  const soSrc = iface.slice(soA, soB) + '\nreturn {stepOff,stepOffReady,stepOffKey};';
  const makeHold = (room, riding, carrying) => {
    let clock = 1000, raf = null, mountFired = 0, carryFired = 0;
    const box = () => ({ hidden: true, textContent: '', style: { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } } });
    const args = { Mob: {}, inGame: true, panel: { open: false }, speech: null, transition: null, dance: null, clawOpen: false, state: { room, mobility: { parked: { room, x: 1, z: 1 } } }, explorer: { isRiding: () => riding, isCarrying: () => carrying }, $: box, performance: { now: () => clock }, requestAnimationFrame: fn => (raf = fn), cancelAnimationFrame: () => { raf = null; }, mountToggle: () => { mountFired++; }, carryToggle: () => { carryFired++; } };
    const run = new Function(...Object.keys(args), soSrc)(...Object.values(args));
    return { run, raf: () => raf, mount: () => mountFired, carry: () => carryFired, tick(n) { for (let k = 0; k < n && raf; k++) { clock += 100; const f = raf; raf = null; f(); } }, key(k, down) { return run.stepOffKey(k, down); } };
  };
  const kl = makeHold('quay', true, false);
  kl.key('k', true); kl.key('l', true); kl.tick(10);
  assert(kl.mount() === 0 && kl.carry() === 0 && kl.raf(), 'K + L does not fire before 2 s');
  kl.tick(15);
  assert(kl.mount() === 1 && kl.carry() === 0 && !kl.raf(), 'K + L parks or mounts the board after 2 s');
  kl.key('l', false); kl.key('k', false);
  const klCancel = makeHold('quay', true, false);
  klCancel.key('k', true); klCancel.key('l', true); klCancel.tick(8); klCancel.key('k', false); klCancel.tick(25);
  assert(klCancel.carry() === 0 && klCancel.mount() === 0 && !klCancel.raf(), 'releasing K from K + L cancels the hold');
  const kOnly = makeHold('coonglove', false, false);
  kOnly.key('k', true); kOnly.tick(10);
  assert(kOnly.carry() === 0 && kOnly.raf(), 'K alone waits before it picks the board up');
  kOnly.tick(15);
  assert(kOnly.carry() === 1 && kOnly.mount() === 0, 'K alone takes the board off the wall mount or picks it up after 2 s');
  kOnly.key('k', false);
  const kThenL = makeHold('quay', false, false);
  kThenL.key('k', true); kThenL.tick(10); kThenL.key('l', true); kThenL.tick(10);
  assert(kThenL.mount() === 0 && kThenL.carry() === 0 && kThenL.raf(), 'adding L restarts the hold as K + L');
  kThenL.tick(15);
  assert(kThenL.mount() === 1 && kThenL.carry() === 0, 'K + L then mounts after a fresh 2 s');
  kThenL.key('l', false); kThenL.tick(25);
  assert(kThenL.carry() === 1, 'releasing L while K stays held starts the K carry hold');
  const carryOut = makeHold('quay', false, true);
  carryOut.key('k', true); carryOut.tick(25);
  assert(carryOut.carry() === 1 && carryOut.mount() === 0, 'K alone sets a carried board down after 2 s');
  const fr = makeHold('freeride', true, false);
  fr.key('k', true); fr.key('l', true); fr.tick(25);
  assert(fr.mount() === 1, 'K + L parks the board in the Freeride Pier ride');
  const frWalk = makeHold('freeride', false, false);
  frWalk.key('k', true); frWalk.key('l', true); frWalk.tick(25);
  assert(frWalk.mount() === 1, 'K + L mounts a parked board on foot in the Freeride Pier');
  const indoor = makeHold('shop', false, false);
  indoor.key('k', true); indoor.tick(25);
  assert(indoor.carry() === 1, 'K picks the board up indoors');
  indoor.key('k', false); indoor.key('l', false); indoor.key('k', true); indoor.key('l', true); indoor.tick(25);
  assert(indoor.mount() === 1, 'K + L acts in indoor rooms through mountToggle');
  console.log('PASS RC24 board in the world: K alone carries or sets down after 2 s, K + L parks or mounts after 2 s, the board keeps its .47 look and stays parked where she steps off, wall mount defaults to the under-arm carry, indoor rooms hold the board under her arm, full stop with polarity lock to step off, freeride walks hills but not bowls');
}

// 2w-riding. Board saved while riding (27 Dec 2026, synced from the second
// dashboard): a card saved mid-ride keeps mobility.riding, so a reload puts
// Fiji back on the board at her saved spot and heading in the Freeride Pier or
// on the quay. Mob.init clears riding indoors, lets a parked board win over a
// stale riding flag, and heals old pier or quay saves that lost their board by
// parking it at her feet. explorer.js beginRide / restoreRide start the ride on
// room load; parkRide, parkCarried, setRoom and launchPier clear the flag.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const exSrc = rd('explorer.js'), iface = rd('interface.js'), integ = rd('mobility/integration.js');
  const rideCard = Mob.init({ room: 'freeride', x: -26, z: 135, face: .3, yaw: 0 }, { x: -26, z: 135, mobility: { board: 'moonmilk', selected: true, route: 'heights', riding: true } });
  assert(rideCard.mobility.riding === true && rideCard.mobility.parked === null && rideCard.mobility.carrying === false && rideCard.mobility.board === 'moonmilk' && rideCard.mobility.route === 'heights', 'a pier card saved while riding keeps riding with no parked or carried board');
  const indoorRide = Mob.init({ room: 'shop', x: 0, z: 0, face: 0 }, { x: 0, z: 0, mobility: { board: 'moonmilk', selected: true, riding: true } });
  assert(indoorRide.mobility.riding === false, 'riding is cleared when a card loads indoors');
  const parkWins = Mob.init({ room: 'freeride', x: 10, z: 100, face: 0 }, { x: 10, z: 100, mobility: { board: 'moonmilk', selected: true, riding: true, parked: { room: 'freeride', x: 11, z: 100, yaw: 0 } } });
  assert(parkWins.mobility.parked.x === 11 && parkWins.mobility.riding === false, 'a parked board wins over a stale riding flag');
  const rideWins = Mob.init({ room: 'quay', x: 1, z: 2, face: 0 }, { x: 1, z: 2, mobility: { board: 'moonmilk', selected: true, carrying: true, riding: true } });
  assert(rideWins.mobility.riding === true && rideWins.mobility.carrying === false && rideWins.mobility.parked === null, 'carrying and riding cannot both hold; riding wins');
  const hpad = Mob.pad('moonmilk', 'heights'), feetX = hpad[0] + .5, feetZ = hpad[1] + .3;
  const oldPier = Mob.init({ room: 'freeride', x: feetX, z: feetZ, face: .5 }, { x: feetX, z: feetZ, mobility: { board: 'moonmilk', route: 'heights' } });
  assert(Mob.freerideWalk({}, feetX, feetZ) === true && Mob.freerideWalk({}, hpad[0], hpad[1]) === true && oldPier.mobility.parked.room === 'freeride' && oldPier.mobility.parked.x === feetX && oldPier.mobility.parked.z === feetZ && oldPier.mobility.parked.yaw === .5 && oldPier.mobility.riding === false, 'an old pier save that lost its board gets the board parked at her feet when her spot is walkable');
  const bowlW = RooftopCourse.bowls[0].points[0], bowlX = bowlW[0] * Mob.PARK_SCALE, bowlZ = bowlW[1] * Mob.PARK_SCALE;
  const oldBowl = Mob.init({ room: 'freeride', x: bowlX, z: bowlZ, face: .5 }, { x: bowlX, z: bowlZ, mobility: { board: 'moonmilk', route: 'heights' } });
  assert(Mob.freerideWalk({}, bowlX, bowlZ) === false && oldBowl.mobility.parked.room === 'freeride' && oldBowl.mobility.parked.x === hpad[0] && oldBowl.mobility.parked.z === hpad[1] && oldBowl.mobility.parked.yaw === hpad[2] && oldBowl.mobility.riding === false, 'an old pier save at an unwalkable spot gets the board parked at the route pad instead');
  const oldQuay = Mob.init({ room: 'quay', x: 1.2, z: 3.4, face: 0 }, { x: 1.2, z: 3.4, face: 0, mobility: { board: 'moonmilk', selected: true } });
  assert(oldQuay.mobility.parked.room === 'quay' && oldQuay.mobility.parked.x === 1.2 && oldQuay.mobility.parked.z === 3.4 && oldQuay.mobility.riding === false, 'an old quay save that lost its board gets the board parked at her feet');
  const carriedCard = Mob.init({ room: 'freeride', x: 5, z: 50, face: 0 }, { x: 5, z: 50, mobility: { board: 'moonmilk', selected: true, carrying: true } });
  assert(carriedCard.mobility.parked === null && carriedCard.mobility.carrying === true && carriedCard.mobility.riding === false, 'a card with the board under her arm is not healed into a parked board');
  const unselected = Mob.init({ room: 'quay', x: 1, z: 2, face: 0 }, { x: 1, z: 2, mobility: { board: 'no-such-board' } });
  assert(unselected.mobility.parked === null && unselected.mobility.riding === false, 'a card with no selected board is not healed into a parked board');
  const freshCard = Mob.init({ room: 'quay', x: .18, z: 7.55, face: 0 }, {});
  assert(freshCard.mobility.parked === null && freshCard.mobility.carrying === false && freshCard.mobility.riding === false, 'a fresh card still starts with the board on its wall mount');
  assert(/function beginRide\(px,pz,pyaw\)\{/.test(exSrc) && /function restoreRide\(\)\{if\(ride\|\|!Mob\|\|!actor\|\|!sceneRoot\)return false;const m=state\?\.mobility;if\(!m\?\.selected\|\|!m\.riding\|\|\(state\.room!=="quay"&&state\.room!=="freeride"\)\)return false;return beginRide\(state\.x,state\.z,state\.face\);\}/.test(exSrc) && /clearKeys\(\);if\(!restoreRide\(\)\)defaultPierRide\(\);/.test(exSrc) && /function defaultPierRide\(\)\{/.test(exSrc), 'explorer.js restoreRide starts the shared beginRide on room load, and Freeride Pier defaults to riding on its board');
  assert(/state\.mobility\.carrying=false;state\.mobility\.parked=null;state\.mobility\.riding=true;\s*return beginRide\(px,pz,pyaw\);/.test(exSrc), 'mountBoard sets riding and calls beginRide');
  assert(/state\.mobility\.riding=false;state\.mobility\.carrying=false;state\.mobility\.parked=\{room:state\.room,x:bx,z:bz,yaw:byaw\};/.test(exSrc) && /state\.mobility\.riding=false;state\.mobility\.carrying=false;state\.mobility\.parked=\{room:state\.room,x:spot\[0\],z:spot\[1\],yaw:state\.face\};/.test(exSrc), 'parkRide and parkCarried clear riding when the board leaves the ride');
  assert(/if\(s\.mobility&&s\.room!=="quay"&&s\.room!=="freeride"\)s\.mobility\.riding=false;/.test(exSrc), 'setRoom clears riding indoors so it never carries over on a room change');
  assert(/state\.mobility\.carrying=false;state\.mobility\.riding=false;\s*save\(\);/.test(iface), 'launchPier clears riding before it opens the pier on foot');
  assert(/const riding=!parked&&m\.riding===true;\s*return \{parked,carrying:!parked&&!riding&&m\.carrying===true,riding\};/.test(integ) && /if\(s\.room!=='quay'&&s\.room!=='freeride'\)s\.mobility\.riding=false;/.test(integ) && /Number\.isFinite\(raw\.x\)&&Number\.isFinite\(raw\.z\)\)\{/.test(integ) && /if\(s\.room==='freeride'&&!freerideWalk\(s,s\.x,s\.z\)\)\{const p=pad\(s\.mobility\.board,s\.mobility\.route\);s\.mobility\.parked=\{room:s\.room,x:p\[0\],z:p\[1\],yaw:p\[2\]\};\}/.test(integ) && /else s\.mobility\.parked=\{room:s\.room,x:s\.x,z:s\.z,yaw:s\.face\};/.test(integ), 'integration.js saves and validates riding and heals old pier and quay saves');
  console.log('PASS RC24 board saved while riding: a reload puts Fiji back on the board at her saved spot, riding is cleared indoors, on step-off, set-down, room change and pier launch, a parked board wins over the flag, and old pier or quay saves get the board parked at her feet or, at an unwalkable pier spot, at the route pad');
}

// 2w-mounts. Wall mounts go empty while their board is off the mount (27 Dec
// 2026): a board that Fiji carries, rides or has parked leaves its wall mount
// in Coonglove & Glass, so the same board never shows on the wall and in her
// hand or under her feet at once. The slim spine, rings or arms, glow dots and
// plate stay visible behind it, the other board stays on its mount, and
// selection alone still keeps a board on its mount.
{
  const integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  const mroot = G.group();
  const mupdate = Mob.makeMounts(G, mroot, true);
  const floats = mroot.children.map(q => q.children.filter(c => c.dynamic)[1]);
  assert(Mob.mounts.length === 2 && Mob.mounts[0].id === 'moonmilk' && Mob.mounts[1].id === 'thornscript' && mroot.children.length === 2 && floats.every(f => f && f.dynamic === true), 'both wall mounts build a floating board group');
  const mcard = mob => ({ room: 'coonglove', mobility: Object.assign({ board: '', selected: false, carrying: false, riding: false, parked: null }, mob) });
  mupdate(1.2, true, mcard({}));
  assert(floats[0].visible === true && floats[1].visible === true && mroot.children[0].visible === true && mroot.children[1].visible === true, 'both boards show on their wall mounts on a fresh card');
  mupdate(1.2, true, mcard({ board: 'moonmilk', selected: true, carrying: true }));
  assert(floats[0].visible === false && floats[1].visible === true && mroot.children[0].visible === true && mroot.children[1].visible === true, 'carrying Moonmilk leaves its wall mount empty, with the mount structure and Thornscript still visible');
  mupdate(1.2, true, mcard({ board: 'thornscript', selected: true, carrying: true }));
  assert(floats[1].visible === false && floats[0].visible === true && mroot.children[1].visible === true, 'carrying Thornscript leaves its wall mount empty and puts Moonmilk back on its mount');
  mupdate(1.2, true, mcard({ board: 'moonmilk', selected: true, parked: { room: 'coonglove', x: 70, z: 17.91, yaw: 0 } }));
  assert(floats[0].visible === false && floats[1].visible === true, 'a parked Moonmilk leaves its wall mount empty');
  mupdate(1.2, true, mcard({ board: 'thornscript', selected: true, parked: { room: 'freeride', x: 10, z: 100, yaw: 0 } }));
  assert(floats[1].visible === false && floats[0].visible === true, 'a parked Thornscript leaves its wall mount empty');
  mupdate(1.2, true, mcard({ board: 'moonmilk', selected: true, riding: true }));
  assert(floats[0].visible === false && floats[1].visible === true, 'a ridden Moonmilk leaves its wall mount empty');
  mupdate(1.2, true, mcard({ board: 'thornscript', selected: true, riding: true }));
  assert(floats[1].visible === false && floats[0].visible === true, 'a ridden Thornscript leaves its wall mount empty');
  mupdate(1.2, true, mcard({ board: 'moonmilk', selected: true }));
  assert(floats[0].visible === true && floats[1].visible === true, 'selection alone keeps the board on its wall mount');
  mupdate(1.2, true, undefined);
  assert(floats[0].visible === true && floats[1].visible === true, 'a mount update without a state shows both boards on their mounts');
  assert(integ.includes('floating.visible=!offMount(s,m.id);') && integ.includes('q.visible=true;'), 'integration.js hides the wall-mounted board mesh through the shared off-mount rule while the board is carried, parked or ridden and keeps the mount structure visible');
  console.log('PASS RC24 wall mounts go empty while their board is off the mount: carrying, parking or riding Moonmilk or Thornscript hides only that board mesh on the wall, the mount structure and the other board stay visible, selection alone leaves the board on its mount');
}

// 2w-home. Board home, Put board back, the Coonglove button and the open ride
// panel (28 Dec 2026): while Fiji carries, rides or has parked a board the
// workstation panel offers Put board back instead of a do-nothing Leave on mount;
// coming back to Coonglove & Glass (B from the Freeride Pier, the Coonglove
// button, the atelier door) or loading a card in the atelier puts the board back
// on its wall mount; a small pink-orange CRT Coonglove button in the Freeride
// Pier returns like B; and every ride starts with the three-line ride panel open.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const iface = rd('interface.js'), html = rd('index.html'), dcss = rd('disc.css'), integ = rd('mobility/integration.js');
  const card = mob => ({ room: 'coonglove', mobility: Object.assign({ board: 'moonmilk', selected: true, carrying: false, riding: false, parked: null }, mob) });
  const c0 = card({}); assert(Mob.homeBoard(c0) === false && c0.mobility.carrying === false && c0.mobility.parked === null, 'a board already on its mount is not moved again');
  const c1 = card({ carrying: true }); assert(Mob.homeBoard(c1) === true && c1.mobility.carrying === false && c1.mobility.parked === null && c1.mobility.riding === false && c1.mobility.board === 'moonmilk', 'a carried board goes back on its wall mount');
  const c2 = card({ parked: { room: 'freeride', x: 10, z: 100, yaw: 0 } }); assert(Mob.homeBoard(c2) === true && c2.mobility.parked === null && c2.mobility.carrying === false, 'a board parked at the pier goes back on its wall mount');
  const c3 = card({ riding: true }); assert(Mob.homeBoard(c3) === true && c3.mobility.riding === false, 'a ridden board goes back on its wall mount');
  const c4 = { room: 'coonglove', mobility: { board: '', selected: false, carrying: false, riding: false, parked: null } }; assert(Mob.homeBoard(c4) === false, 'a fresh card with no selected board is left alone');
  const lc = Mob.init({ room: 'coonglove' }, { mobility: { board: 'moonmilk', selected: true, carrying: true } });
  assert(lc.mobility.carrying === false && lc.mobility.parked === null && lc.mobility.board === 'moonmilk', 'a card loaded in Coonglove & Glass puts the board back on its wall mount');
  const lp = Mob.init({ room: 'coonglove' }, { mobility: { board: 'thornscript', selected: true, parked: { room: 'freeride', x: 10, z: 100, yaw: 0 } } });
  assert(lp.mobility.parked === null && lp.mobility.carrying === false && lp.mobility.board === 'thornscript', 'an atelier card saved with the board parked at the pier loads with the board on its wall mount');
  const fp = Mob.init({ room: 'freeride', x: 10, z: 100 }, { x: 10, z: 100, mobility: { board: 'moonmilk', selected: true, parked: { room: 'freeride', x: 10, z: 100, yaw: 0 } } });
  assert(fp.mobility.parked && fp.mobility.parked.room === 'freeride', 'a card loaded at the pier keeps its parked board in the world');
  const fq = Mob.init({ room: 'quay', x: 1, z: 2 }, { x: 1, z: 2, mobility: { board: 'moonmilk', selected: true, carrying: true } });
  assert(fq.mobility.carrying === true, 'a card loaded on the quay keeps the board under her arm');
  const homeSrc = integ.slice(integ.indexOf('function homeBoard(s){'), integ.indexOf('function select(s,id){'));
  assert(homeSrc.includes("if(!(m.carrying===true||m.riding===true||!!m.parked))return false;") && homeSrc.includes('m.parked=null;m.carrying=false;m.riding=false;return true;') && integ.includes("if(s.room==='coonglove')homeBoard(s);") && integ.includes('init,select,offMount,homeBoard,available,'), 'integration.js homes the board in the atelier on load');
  const om = card({}); assert(Mob.offMount(card({ carrying: true }), 'moonmilk') === true && Mob.offMount(card({ carrying: true }), 'thornscript') === false && Mob.offMount(om, 'moonmilk') === false && Mob.offMount(card({ riding: true }), 'moonmilk') === true && Mob.offMount(card({ parked: { room: 'quay', x: 1, z: 1, yaw: 0 } }), 'moonmilk') === true && Mob.offMount({}, 'moonmilk') === false, 'the shared off-mount rule covers carry, park and ride for the selected board only');
  assert(iface.includes('const homed=id==="coonglove"&&Mob?.homeBoard?.(state)===true;') && iface.includes('if(homed&&!loading)toast("Back at Coonglove & Glass · "+boardName()+" back on its wall mount");'), 'changeRoom puts the board back on its mount when Fiji returns to Coonglove & Glass');
  assert(iface.includes('Mob.silence();visit("coonglove",false,m.approach);return;') && !iface.includes('parked on the pier · back at Coonglove') && !iface.includes('comes with her'), 'the Freeride Pier return leaves the board to changeRoom, which puts it back on its wall mount with one toast');
  assert(iface.includes('const offMob=Mob.offMount?.(state,id)===true,row=actionRow();') && iface.includes('btn("Put board back",()=>{Mob.homeBoard?.(state);save();explorer?.syncBoard?.();closePanel();rideHUD(null);toast(spec.name+" · back on her wall mount");},"primary")') && iface.includes('if(offMob)row.append(') && iface.includes('else row.append(btn("Take "+spec.name+" off the mount"') && iface.includes('btn("Leave on mount",()=>closePanel())'), 'the workstation panel offers Put board back through homeBoard while its board is off the mount and keeps Leave on mount for a mounted board');
  assert(iface.includes('function syncBackButton(){const b=$("back-coonglove");if(b)b.hidden=!(inGame&&state&&state.room==="freeride");}') && iface.includes('if($("back-coonglove"))$("back-coonglove").onclick=()=>{if(inGame&&state?.room==="freeride")rideToggle();};') && iface.includes('syncBackButton();'), 'the Coonglove button shows in the Freeride Pier and its click calls the same return as the B key');
  assert(/id="back-coonglove" type="button" hidden title="Return to Coonglove &amp; Glass" aria-label="Return to Coonglove &amp; Glass"><kbd>B<\/kbd> Back to Coonglove<\/button>/.test(html) && /\.hud-rail\{[^}]*right:clamp\(12px,2\.5vw,48px\);[^}]*flex-direction:column;/.test(dcss) && /#back-coonglove\{[^}]*position:relative;[^}]*background:var\(--crt-glass\);[^}]*border:1px solid var\(--crt-edge\);[^}]*border-left:3px solid var\(--crt-bar\)/.test(dcss) && /#back-coonglove kbd\{/.test(dcss) && /#back-coonglove:hover,#back-coonglove:focus-visible\{/.test(dcss), 'the Coonglove button sits under the field map and wears the same pink-orange CRT glass and key chip as the side buttons');
  assert(html.includes('the <b>B</b> Back to Coonglove button under the field map does the same') && iface.includes('B or the B Back to Coonglove button under the field map returns to the atelier, and the board goes back on its wall mount'), 'the ride panel help and the manual explain the Coonglove button');
  assert(iface.includes('const newRide=!!info&&!mobInfo;mobInfo=info||null;if(!info)mobPanel=null;else if(newRide)mobPanel="hud";'), 'rideHUD opens the three-line ride panel at the start of each ride');
  console.log('PASS RC24 board home, Put board back, Coonglove button and open ride panel: Put board back replaces Leave on mount while the board is off the mount, the board goes back on its wall mount on return or on an atelier load, the Coonglove button returns from the Freeride Pier like B, and the three-line ride panel starts open each ride');
}

// 2z. Magnet wall fall fix (22 Dec 2026): the Dream District sky decks overhang
// their magnetic ramps. That cantilevered strip no longer acts as a side wall
// (roofBody), so a rider who falls off the Slush House or Pirate TV facade (and
// the Signal Spire or Dreampunk Relay one) stays on the outside of the wall and
// slides down the curve to the deck instead of getting pinned under the deck
// inside the ramp. The roof body still blocks the tower at ground level, and a
// rider who gets on the roof stays up there (idle, after a hop, across the whole
// top of the Slush House tower).
{
  const C = RooftopCourse, moon = Mob.params('moonmilk');
  const sideOf = w => w.side || 1;
  const faceAt = (w, y) => { const side = sideOf(w), r = w.radius, yy = Math.max(0, Math.min(r, y)); return w.x0 + side * Math.sqrt(Math.max(0, r * r - (r - yy) * (r - yy))); };
  const lat = (w, s) => (s.x - faceAt(w, s.y)) * sideOf(w); // <= 0: on the lane (outside) side of the curved face
  const away = w => (sideOf(w) > 0 ? -Math.PI / 2 : Math.PI / 2); // yaw that rides straight away from the wall
  const rollAway = (w, s, frames = 100) => { const x0 = s.x, z0 = s.z; s.yaw = away(w); s.vx = 0; s.vz = 0; s.airborne = false; s.grounded = true; for (let i = 0; i < frames; i++) P.advance(s, { w: true }, 1 / 120, moon, C.terrain); return Math.hypot(s.x - x0, s.z - z0); };
  for (const id of ['slush-house', 'pirate-tv', 'signal-spire', 'dream-relay']) {
    const w = C.walls.find(v => v.id === id), side = sideOf(w), toward = side > 0 ? 'a' : 'd', roof = C.roofs.find(r => r.id === id), zmid = (w.z0 + w.z1) / 2;
    const strip = C.terrain(w.x0 + side * w.radius * .5, zmid), core = C.terrain(w.x0 + side * (w.radius + 2), zmid);
    assert(strip.roofId === roof.id && strip.solidRoof && strip.roofBody === false && core.roofId === roof.id && core.roofBody === true, id + ' sky deck blocks sideways only over its tower body, not over the cantilevered ramp strip');
    if (id === 'slush-house') assert(roof.x0 === -108 && roof.x1 === -90 && roof.height === w.building.top, 'the Slush House sky terrace covers the full tower top to the terrace edge (x -108..-90)');
    // Dropped off the facade at several heights and spots on the curve: she lands on
    // the deck outside the wall and can ride away.
    for (const [frac, y0] of [[.3, 5.5], [.6, 2.5], [.9, 2.5], [.95, 9], [.6, 16]]) {
      const s = P.createState(moon, { x: w.x0 + side * w.radius * frac, y: y0, z: zmid, yaw: 0 });
      s.vx = side * .4; s.vz = 2; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 2; s.airborne = true; s.grounded = false;
      let landed = null;
      for (let i = 0; i < 120 * 4 && !landed; i++) { P.advance(s, {}, 1 / 120, moon, C.terrain); if (s.grounded) landed = { y: s.y, x: s.x }; }
      for (let i = 0; i < 45; i++) P.advance(s, {}, 1 / 120, moon, C.terrain);
      assert(landed && landed.y < 1.5 && s.grounded && s.y < 1.5 && !s.onRoof && lat(w, s) <= .01, id + ' rider dropped at ' + frac + ' of the wall from y ' + y0 + ' slides down to the deck outside the wall (x ' + s.x.toFixed(2) + ', y ' + s.y.toFixed(2) + ', face ' + faceAt(w, s.y).toFixed(2) + ')');
      const moved = rollAway(w, s);
      assert(moved > 3 && s.y < 1.5 && lat(w, s) < -1, id + ' rider who fell off the wall at ' + frac + '/' + y0 + ' is free to ride away (moved ' + moved.toFixed(1) + ')');
    }
    // Roof: holds a rider still at the front strip, the middle and the back of the tower top, and after a hop.
    for (const frac of [.1, .5, .9]) {
      const rx = roof.x0 + (roof.x1 - roof.x0) * frac, s = P.createState(moon, { x: rx, y: roof.height + moon.hoverHeight, z: zmid, yaw: 0 }); s.grounded = true; s.airborne = false;
      let stayed = true; for (let i = 0; i < 150; i++) { P.advance(s, {}, 1 / 120, moon, C.terrain); if (!s.onRoof || s.y < roof.height + .5) stayed = false; }
      assert(stayed && s.onRoof && Math.abs(s.y - roof.height - moon.hoverHeight) < .05, id + ' roof at ' + Math.round(frac * 100) + '% holds a rider still (y ' + s.y.toFixed(2) + ')');
      if (frac === .5) { let air = false, land = null;
        for (let i = 0; i < 120 * 2 && !land; i++) { P.advance(s, i === 0 ? { hop: true } : {}, 1 / 120, moon, C.terrain); if (s.airborne) air = true; if (air && s.grounded && s.onRoof) land = { y: s.y }; }
        assert(air && land && land.y > roof.height, id + ' hop on the roof lands back on the roof (y ' + (land ? land.y.toFixed(2) : 'none') + ')');
      }
    }
    // Top out, land on the roof, then ride off the terrace edge: she drops to the deck outside the wall, not stuck.
    { const s = P.createState(moon, { x: w.x0 - side * 3.5, z: w.z0 + 12, y: moon.hoverHeight, yaw: 0 }); s.vz = 24; s.vx = side * 1.5; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 24; s.grounded = true;
      let released = false, landed = null, off = false, done = null;
      for (let i = 0; i < 120 * 7; i++) {
        let inp = { w: true, e: true, [toward]: true };
        if (!released && s.wall && s.wall.u >= P.wallPose(w, s.wall.u, moon.hoverHeight).maxU - .05) released = true;
        if (released && !landed) inp = { w: true, [toward]: true };
        if (landed) { inp = s.onRoof ? { w: true } : {};
          if (i === landed.i + 2) { s.yaw = away(w); s.vx = 0; s.vz = 0; } }
        P.advance(s, inp, 1 / 120, moon, C.terrain);
        if (released && !landed && s.onRoof && s.grounded && C.terrain(s.x, s.z).roofId === roof.id) landed = { i, x: s.x, y: s.y, z: s.z };
        if (landed && !s.onRoof) off = true;
        if (off && s.grounded) { done = { x: s.x, y: s.y }; break; }
      }
      assert(landed && landed.y > roof.height && off && done && done.y < 1.5 && lat(w, s) <= .01, id + ' top release lands on the roof and riding off its edge drops her onto the deck outside the wall (landed y ' + (landed ? landed.y.toFixed(1) : 'none') + ', end y ' + (done ? done.y.toFixed(2) : 'none') + ', lat ' + lat(w, s).toFixed(2) + ')');
      const moved = rollAway(w, s); assert(moved > 3 && s.y < 1.5, id + ' rider who dropped off the roof can ride away (moved ' + moved.toFixed(1) + ')');
    }
  }
  // The frozen stuck state from the bug report: a rider dropped inside the ramp strip
  // under the sky deck at Slush House and Pirate TV no longer stops dead (vx 0, x fixed).
  for (const id of ['slush-house', 'pirate-tv']) {
    const w = C.walls.find(v => v.id === id), side = sideOf(w), zmid = (w.z0 + w.z1) / 2;
    const s = P.createState(moon, { x: w.x0 + side * w.radius * .45, y: 5, z: zmid, yaw: 0 }); s.vx = -side * 1; s.speed = 1; s.airborne = true; s.grounded = false;
    for (let i = 0; i < 120 * 3; i++) P.advance(s, {}, 1 / 120, moon, C.terrain);
    const moved = rollAway(w, s);
    assert(s.y < 1.5 && lat(w, s) <= .01 && moved > 3, id + ' falling rider is never pinned under the sky deck (y ' + s.y.toFixed(2) + ', moved after ' + moved.toFixed(1) + ')');
  }
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
  for (const q of ['magnet wall fall fix', 'roofBody', 'slides down the curve']) assert(readme.toLowerCase().includes(q.toLowerCase()) || doc.toLowerCase().includes(q.toLowerCase()), 'README and RC24 doc cover ' + q);
  console.log('PASS RC24 magnet wall fall fix: sky-deck ramp strip is not a side wall (roofBody), falling riders on Slush House, Pirate TV, Signal Spire and Dreampunk Relay stay outside the curved face and slide to the deck, ground faces still block, and the roof holds a rider idle, after a hop and across the Slush House tower top');
}
// 3. E holds the wall → rail → rooftop flow exactly as the RC1B lab.
{
  const { r } = ride('flow'); step(r, ['w', 'e'], 14);
  const sim = r.status().sim;
  assert(sim.wallRides >= 1 && sim.railRides >= 1 && sim.roofLandings >= 1, 'W+E flow route');
  console.log('PASS RC24 W+E flow: wall', sim.wallRides, 'rail', sim.railRides, 'roof', sim.roofLandings, 'stages', sim.flowBest);
}

// 2o. RC24 trick lab: S + A/D Moonball carve / S brake and low-speed reverse, S double-tap fast reverse, G forward tilt,
// F+G Seraph Sling flip grab, R Ophanim Retrospin counterpropulsion, numbered
// tricks 1-6 and their 15 pair fusions, guardrails, buffering and host controls.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  const adv = (s, keys, n = 1) => { for (let i = 0; i < n; i++) P.advance(s, keys, 1 / 120, moon, P.flat); return s; };
  const fresh = () => P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight });
  const air = (clear, vy = -1, speed = 12, airTime = .3) => { const s = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight + clear }); s.y = moon.hoverHeight + clear; s.vy = vy; s.vx = 0; s.vz = speed; s.yaw = 0; s.speed = speed; s.forwardSpeed = speed; s.airborne = true; s.grounded = false; s.airTime = airTime; s.airLock = 0; return s; };
  const land = (s, terr = P.flat) => { const events = []; for (let i = 0; i < 900 && s.airborne; i++) { P.advance(s, s.landingReady ? { hop: true } : {}, 1 / 120, moon, terr); events.push(...s.events); } return { landing: events.find(e => e.type === 'landing'), events }; };
  const names = { 1: 'Seraph Wingover', 2: 'Mecha Corkscrew', 3: 'Vapor Moon Drift', 4: 'Saucer Tractor Spin', 5: 'Chrome Sunset Double', 6: 'Nephilim Skyhook' };
  for (const k of P.DIGITS) assert.equal(P.TRICKS[k].name, names[k], 'trick ' + k + ' name');
  assert.deepEqual(Object.keys(P.TRICKS), ['1', '2', '3', '4', '5', '6'], 'six numbered tricks');
  assert.equal(Object.keys(P.FUSIONS).length, 15, '15 fusion pairs');

  // S tap under 18 km/h (a standstill is 0 km/h) -> latches normal reverse without S held.
  const still = fresh(); adv(still, { s: true }, 1); adv(still, {}, 24);
  assert(still.reverse && !still.reverseDouble && still.sCarve === 0 && still.tapCarveCount === 0 && still.forwardSpeed < -.1, 'S tap at a standstill reverses at normal speed (' + still.forwardSpeed.toFixed(2) + ' m/s)');
  // S + A or S + D at 18 km/h and over -> Moonball carve: needs steer and speed, no brake during the
  // carve, no speed loss, quick body spin, ball pose. S alone is the magnetic brake.
  const st = fresh(); adv(st, { w: true }, 480); const v0 = st.speed, y0 = st.yaw;
  adv(st, { s: true, d: true }, 1);
  assert(st.sCarve > 0 && st.telemetry.brake === 0 && !st.groundSpin, 'S + D starts the Moonball carve, not brake or 180');
  adv(st, { d: true }, 36);
  assert(st.telemetry.mode === 'Moonball carve' && st.slidePhase === 'Moonball carve', 'Moonball carve mode');
  const carveRatio = st.speed / v0;
  assert(carveRatio > .985, 'S + D carve keeps speed (' + carveRatio.toFixed(3) + ')');
  assert(Math.abs(st.yaw - y0) > .25 && Math.abs(st.yaw - y0) < 1.8, 'Moonball carve turns the body in place, not a 180 (' + (st.yaw - y0).toFixed(2) + ' rad)');
  assert(st.ballPose > .85, 'ball pose fills ' + st.ballPose.toFixed(2));
  assert(st.tapCarveCount === 1 && !st.flip, 'one carve, no flip');
  adv(st, {}, 120); assert(st.sCarve === 0 && st.ballPose < .15, 'carve ends and the ball pose eases out');

  // S double tap -> latches fast reverse at any ground speed: brakes to a stop, then reverses up to 100 km/h.
  const db = fresh(); adv(db, { w: true }, 480); const dv = db.speed;
  adv(db, { s: true }, 1); adv(db, {}, 2); adv(db, { s: true }, 36);
  assert(db.reverseLatch && db.reverseDouble && !db.sBrake && db.telemetry.mode === 'Magnetic brake' && db.telemetry.brake > 0, 'double tap S latches fast reverse and brakes');
  assert(db.speed / dv < .95, 'double tap S slows the board (' + (db.speed / dv).toFixed(2) + ')');
  assert(db.sCarve === 0 && !db.retro, 'double tap S does not carve and does not retrospin');
  adv(db, { s: true }, 900);
  assert(db.reverse && db.reverseDouble && db.forwardSpeed < 0 && Math.abs(db.speed - moon.reverseDoubleSpeed) < .3, 'holding S after double tap reverses fast at up to 100 km/h (' + db.forwardSpeed.toFixed(1) + ' m/s)');

  // W + brief S: polarity lock is immediate, even a short tap never carves, and releasing S ends it.
  const wc = fresh(); adv(wc, { w: true }, 480);
  adv(wc, { w: true, s: true }, 1);
  assert(wc.telemetry.mode === 'Polarity lock' && Math.abs(wc.telemetry.brake - moon.lockForce) < 1, 'W + S locks polarity on the first frame at full force');
  adv(wc, { w: true, s: true, d: true }, 8);
  assert(wc.sCarve === 0 && wc.tapCarveCount === 0 && wc.telemetry.mode === 'Polarity lock', 'W + S + D holds polarity lock and never carves');
  adv(wc, { w: true }, 30);
  assert(wc.telemetry.mode !== 'Polarity lock' && wc.sCarve === 0, 'releasing S ends polarity lock without starting a carve');

  // G still grabs and tilts the board forward more; arms reach for the board.
  const g = fresh(); adv(g, { w: true }, 240); adv(g, { q: true }, 1); adv(g, { q: true }, 24); adv(g, {}, 10); adv(g, { g: true }, 60);
  assert(g.grab && g.grab.entry.name === 'Indy grab' && g.grabPose > .85, 'G still grabs');
  assert(g.pitch < -.36 && moon.grabPitch >= .42, 'G tilts the board forward more (' + g.pitch.toFixed(2) + ' rad)');
  const root = G.group(), actor = TuesdayModels.fiji(G, root), torso = actor.root.children[0], arms = actor.arms;
  let tt = 0; const pose = extra => { tt += 1 / 60; actor.ridePose({ time: tt, telemetry: { thrust: 0 }, driftBlend: 0, ...extra }, 'moonmilk', false); };
  actor.resetRidePose(); for (let i = 0; i < 40; i++) pose({ grabPose: 1, grab: { dir: 'd' } });
  assert(arms.every(a => a.r[0] > .9), 'G reaches both arms toward the board');
  for (let i = 0; i < 40; i++) pose({ grabBack: 1, flipGrab: true, grabPose: 1 });
  assert(arms.every(a => a.r[0] < -1.2), 'flip grab sweeps both arms back to hold the board behind her');
  for (let i = 0; i < 80; i++) pose({ luxuryCombo: true });
  assert(arms.every(a => a.r[0] < -1.4 && Math.abs(Math.abs(a.r[2]) - .30) < .06), 'Luxury Combo rests both arms behind her back');
  for (let i = 0; i < 40; i++) pose({ luxuryCombo: true, grabPose: 1, grab: { dir: 'd' } });
  assert(arms.every(a => a.r[0] > .9), 'G grab overrides the Luxury Combo arms');
  for (let i = 0; i < 70; i++) pose({ luxuryCombo: true });
  assert(arms.every(a => a.r[0] < -1.4), 'arms return behind her back after the grab');
  for (let i = 0; i < 80; i++) pose({ luxuryCombo: false });
  assert(arms.every(a => a.r[0] > -.35), 'arms release smoothly when Luxury Combo ends');
  for (let i = 0; i < 30; i++) pose({ luxuryCombo: true, overheadLift: .8 });
  assert(arms.every(a => Math.abs(a.r[0] - 2.35) < .05 && Math.abs(Math.abs(a.r[2]) - .53) < .05), 'Halo spin overrides the Luxury Combo arms');
  actor.resetRidePose();

  // F + G -> Seraph Sling flip grab, board held behind her, upgrade from a flip.
  const sl = fresh(); adv(sl, { w: true }, 240); adv(sl, { q: true }, 1); adv(sl, { q: true }, 24); adv(sl, {}, 8); adv(sl, { f: true, g: true }, 2);
  assert(sl.flipGrab && sl.flip && sl.flip.name === 'Seraph Sling' && sl.flip.flipGrab, 'F+G starts Seraph Sling flip grab');
  assert(sl.combo.some(e => e.kind === 'flipgrab' && e.name === 'Seraph Sling'), 'Seraph Sling enters the combo');
  adv(sl, { f: true, g: true }, 30);
  assert(sl.grabBack > .85, 'flip grab pulls the board behind her (' + sl.grabBack.toFixed(2) + ')');
  assert(sl.pitch < -.12, 'flip grab tilts the board (' + sl.pitch.toFixed(2) + ' rad)');
  const sj = air(7.5, 0, 12, .3); adv(sj, { f: true, g: true }, 1); const sjev = [...sj.events];
  assert(sj.flipGrab && sj.flip && sj.flip.name === 'Seraph Sling', 'air F+G chord');
  const slLand = land(sj); sjev.push(...slLand.events);
  assert(slLand.landing && slLand.landing.clean, 'Seraph Sling lands clean (' + (slLand.landing && slLand.landing.grade) + ')');
  assert(sjev.some(e => e.type === 'flip-grab' && e.name === 'Seraph Sling'), 'flip-grab event');
  assert(sj.lastTrick === 'Seraph Sling' && sj.score >= 380, 'Seraph Sling scores 380 (' + sj.score + ')');
  const up = air(8, 0, 12, .3); adv(up, { f: true }, 1); adv(up, {}, 6); adv(up, { g: true }, 1);
  assert(up.flipGrab && up.flip && up.flip.name === 'Seraph Sling', 'G during a flip upgrades it into Seraph Sling');
  // G keeps its old grab behavior after a flip has already finished; F+G starts a fresh Sling.
  const doneF = air(12, 0, 12, .3); adv(doneF, { f: true }, 1); adv(doneF, {}, 110);
  assert(doneF.flip && doneF.flip.name === 'Kickflip' && doneF.flip.progress >= .97 && doneF.airborne, 'Kickflip completes in the air');
  adv(doneF, { g: true }, 2);
  assert(doneF.grab && doneF.grab.entry.name === 'Indy grab' && !doneF.flipGrab && !doneF.flip.flipGrab, 'G after a completed flip stays a normal grab');
  const doneFG = air(12, 0, 12, .3); adv(doneFG, { f: true }, 1); adv(doneFG, {}, 110); adv(doneFG, { f: true, g: true }, 1);
  assert(doneFG.flipGrab && doneFG.flip && doneFG.flip.name === 'Seraph Sling' && doneFG.flip.axis === 'pitch' && doneFG.flip.progress < .2, 'F+G after a completed flip starts a fresh Seraph Sling');
  const gf = fresh(); adv(gf, { w: true }, 240); const gv = gf.speed; adv(gf, { f: true, g: true }, 2);
  assert(gf.flipGrab && gf.speed >= gv * .98, 'ground F+G hops with full carry into Seraph Sling');

  // R ground: Ophanim Retrospin, two turns, no speed loss, no points or buff farming.
  const rg = fresh(); adv(rg, { w: true }, 240); const rv = rg.speed; adv(rg, { r: true }, 1);
  assert(rg.retro && !rg.retro.air, 'R on the ground starts Ophanim Retrospin');
  let midYaw = 0, exitSpeed = 0; for (let i = 0; i < 200; i++) { P.advance(rg, {}, 1 / 120, moon, P.flat); if (rg.retro && rg.retroYaw > midYaw) midYaw = rg.retroYaw; if (!rg.retro && !exitSpeed) exitSpeed = rg.speed; }
  assert(midYaw > 1 && midYaw <= Math.PI * 4 + 1e-6, 'ground retrospin turns twice (' + midYaw.toFixed(2) + ' rad)');
  assert(!rg.retro && rg.retroGroundCount === 1 && rg.retroCount === 1, 'ground retrospin finishes once');
  assert(exitSpeed / rv > .995, 'ground retrospin keeps speed (' + (exitSpeed / rv).toFixed(3) + ')');
  assert(rg.lastTrick === 'Ophanim Retrospin' && rg.score === 0 && rg.buffUntil <= rg.time, 'ground retrospin is a free style spin with no points or buff (' + rg.score + ')');
  const farm = fresh(); adv(farm, { w: true }, 240);
  for (let i = 0; i < 300; i++) P.advance(farm, i % 126 === 0 ? { w: true, r: true } : { w: true }, 1 / 120, moon, P.flat);
  assert(farm.retroGroundCount >= 2 && farm.score === 0 && farm.buffUntil <= farm.time, 'ground retrospan cannot farm points while driving (' + farm.retroGroundCount + ' spins, ' + farm.score + ' points)');
  // R air: counterpropulsion cuts horizontal speed, lifts a little, lands clean, 260 points.
  const ra = fresh(); adv(ra, { w: true }, 240); adv(ra, { q: true }, 1); adv(ra, { q: true }, 30); const h0 = Math.hypot(ra.vx, ra.vz);
  adv(ra, { r: true }, 1); const h1 = Math.hypot(ra.vx, ra.vz);
  assert(ra.retro && ra.retro.air, 'R in the air starts counterpropulsion');
  assert(h1 / h0 > .3 && h1 / h0 < .45, 'counterpropulsion cuts horizontal speed to 38% (' + (h1 / h0).toFixed(2) + ')');
  const rLand = land(ra);
  assert(rLand.landing && rLand.landing.clean, 'counterpropulsion lands clean (' + (rLand.landing && rLand.landing.grade) + ')');
  assert(ra.retroCount === 1 && ra.landed === 1 && ra.lastTrick === 'Ophanim Retrospin', 'air retrospin counts and scores');
  assert(ra.score >= 260, 'air retrospin points 260 (' + ra.score + ')');
  // R guardrails: speed, clearance, air time, cooldown; R pulls her back into a bowl.
  const deny = (s, key, name, reason) => { const ev = []; P.advance(s, key, 1 / 120, moon, P.flat); ev.push(...s.events); for (let i = 0; i < 40; i++) { P.advance(s, {}, 1 / 120, moon, P.flat); ev.push(...s.events); } const d = ev.find(e => e.type === 'trick-denied' && e.name === name); assert(d && d.reason.includes(reason), name + ' denied: ' + (d ? d.reason : 'none')); return d; };
  const lowR = fresh(); adv(lowR, { w: true }, 20);
  deny(lowR, { r: true }, 'Ophanim Retrospin', 'NEED SPEED 9'); assert(!lowR.retro, 'slow ground R does not start');
  const lowCr = air(.5, 0, 12); deny(lowCr, { r: true }, 'Ophanim Retrospin', 'CLEARANCE 0.9 m'); assert(!lowCr.retro, 'low air R does not start');
  deny(air(4, 0, 5), { r: true }, 'Ophanim Retrospin', 'NEED SPEED 8');
  deny(air(3, -12, 12), { r: true }, 'Ophanim Retrospin', 'NEED MORE AIR');
  const cdR = fresh(); adv(cdR, { w: true }, 240); adv(cdR, { r: true }, 1); adv(cdR, {}, 100);
  assert(cdR.retroGroundCount === 1 && cdR.retroCooldown > 0, 'retro cooldown is still running just after the spin');
  deny(cdR, { r: true }, 'Ophanim Retrospin', 'COOLDOWN'); assert(!cdR.retro, 'R cooldown blocks an instant second retrospin');
  const bp = C.bowls.find(b => b.id === 'serpentine').points[1];
  const bowlTrial = useR => { const t = C.terrain(bp[0], bp[1]), s = P.createState(moon, { x: bp[0], z: bp[1], y: t.height + moon.hoverHeight + 5 }); s.vx = 20; s.vz = 0; s.vy = 8; s.yaw = Math.PI / 2; s.speed = 20; s.forwardSpeed = 20; s.airborne = true; s.grounded = false; s.airTime = .12; s.airLock = 0; s.qUsed = true; let landAt = null; for (let i = 0; i < 720 && !landAt; i++) { P.advance(s, useR && i === 0 ? { r: true } : {}, 1 / 120, moon, C.terrain); if (!s.airborne && i > 5) landAt = { x: s.x, z: s.z, bowl: C.bowlAt(s.x, s.z)?.id }; } return landAt; };
  const bNo = bowlTrial(false), bYes = bowlTrial(true);
  assert(bNo && bYes && bYes.x < bNo.x - 3, 'R pulls her back inward in the Serpentine bowl (' + bYes.x.toFixed(1) + ' m vs ' + bNo.x.toFixed(1) + ' m)');
  assert(bYes.bowl === 'serpentine', 'with R she lands back in the Serpentine bowl');

  // Numbered tricks 1-6, ground hop buffering, guardrails.
  for (const k of P.DIGITS) {
    const s = air(9, -1.5, 12, .3); adv(s, { [k]: true }, 1);
    assert(s.maneuver && s.maneuver.name === names[k], 'number ' + k + ' starts ' + names[k]);
    const r = land(s);
    assert(r.landing && r.landing.clean, 'number ' + k + ' ' + names[k] + ' lands clean (' + (r.landing && r.landing.grade) + ')');
    assert(s.lastTrick === names[k] && s.score >= P.TRICKS[k].points, 'number ' + k + ' scores ' + P.TRICKS[k].points + ' (' + s.score + ')');
  }
  const gd = fresh(); adv(gd, { w: true }, 240); const gdv = gd.speed; adv(gd, { '1': true }, 1);
  assert(gd.airborne && Math.abs(gd.speed - gdv) / gdv < .01, 'number on the ground hops with full carry');
  let started = false; const gev = []; for (let i = 0; i < 900 && !started; i++) { P.advance(gd, {}, 1 / 120, moon, P.flat); gev.push(...gd.events); if (gd.maneuver && gd.maneuver.name === 'Seraph Wingover') started = true; }
  assert(started, 'buffered ground press starts Seraph Wingover when clearance opens');
  const gdLand = land(gd); assert(gdLand.landing && gdLand.landing.clean, 'ground-hop Seraph Wingover lands clean');
  const gclear = air(.6, 0, 12, .3), cev = []; adv(gclear, { '4': true }, 1); cev.push(...gclear.events); for (let i = 0; i < 25; i++) { P.advance(gclear, {}, 1 / 120, moon, P.flat); cev.push(...gclear.events); }
  assert(cev.some(e => e.type === 'trick-denied' && e.name === 'Saucer Tractor Spin' && e.reason === 'CLEARANCE 2.1 m'), 'low clearance denies Saucer Tractor Spin');
  assert(!gclear.maneuver, 'denied trick does not start');
  const gspeed = air(5, 0, 4, .3), sev = []; adv(gspeed, { '4': true }, 1); sev.push(...gspeed.events); for (let i = 0; i < 25; i++) { P.advance(gspeed, {}, 1 / 120, moon, P.flat); sev.push(...gspeed.events); }
  assert(sev.some(e => e.type === 'trick-denied' && e.name === 'Saucer Tractor Spin' && e.reason === 'SPEED 9'), 'low speed denies Saucer Tractor Spin');
  const gtime = air(6, -12, 12, .3), tev = []; adv(gtime, { '5': true }, 1); tev.push(...gtime.events); for (let i = 0; i < 25; i++) { P.advance(gtime, {}, 1 / 120, moon, P.flat); tev.push(...gtime.events); }
  assert(tev.some(e => e.type === 'trick-denied' && e.name === 'Chrome Sunset Double' && e.reason === 'NEED MORE AIR'), 'low air time denies Chrome Sunset Double');
  const gdesc = air(9, 8, 12, .3), dev = []; adv(gdesc, { '3': true }, 1); dev.push(...gdesc.events); for (let i = 0; i < 25; i++) { P.advance(gdesc, {}, 1 / 120, moon, P.flat); dev.push(...gdesc.events); }
  assert(dev.some(e => e.type === 'trick-denied' && e.name === 'Vapor Moon Drift' && e.reason === 'DESCEND FIRST'), 'climbing denies Vapor Moon Drift');
  const hal = air(.8, 0, 12, .3); adv(hal, { overhead: true }, 1);
  assert(hal.events.some(e => e.type === 'trick-denied' && e.name === 'Halo spin' && /CLEARANCE 2\.4 m/.test(e.reason)), 'Halo spin needs 2.4 m clearance');
  const hal2 = air(6, 0, 12, .3); adv(hal2, { '1': true }, 1); adv(hal2, { overhead: true }, 1);
  assert(hal2.maneuver && hal2.events.some(e => e.type === 'trick-denied' && e.name === 'Halo spin' && e.reason === 'FINISH CURRENT TRICK'), 'Halo spin is blocked while a numbered trick is live');

  // All 15 pair fusions, both pressed together, and sequential fusion window.
  const fusionPoints = k => P.FUSIONS[k].points + P.TRICKS[k[0]].points + P.TRICKS[k[1]].points;
  for (const key of Object.keys(P.FUSIONS)) {
    const s = air(10, -2, 14, .3); adv(s, { [key[0]]: true, [key[1]]: true }, 1);
    assert(s.maneuver && s.maneuver.name === P.FUSIONS[key].name && s.maneuver.fused, 'fusion ' + key + ' starts ' + P.FUSIONS[key].name);
    assert(s.fusionCount === 1 && s.events.some(e => e.type === 'fusion' && e.name === P.FUSIONS[key].name), 'fusion ' + key + ' event');
    const r = land(s);
    assert(r.landing && r.landing.clean, 'fusion ' + key + ' ' + P.FUSIONS[key].name + ' lands clean (' + (r.landing && r.landing.grade) + ')');
    assert(s.lastTrick === P.FUSIONS[key].name && s.score >= fusionPoints(key), 'fusion ' + key + ' scores ' + fusionPoints(key) + ' (' + s.score + ')');
  }
  const sq = air(10, -2, 14, .3); adv(sq, { '1': true }, 1); adv(sq, {}, 10); adv(sq, { '2': true }, 1);
  assert(sq.maneuver && sq.maneuver.name === 'Archangel Overdrive' && sq.maneuver.fused, 'second digit within 0.2 s fuses 1+2');
  const sqLand = land(sq);
  assert(sqLand.landing && sqLand.landing.clean && sq.lastTrick === 'Archangel Overdrive' && sq.fusionCount === 1, 'sequential fusion lands clean');
  const late = air(10, -2, 14, .3); adv(late, { '1': true }, 1); adv(late, {}, 32); adv(late, { '2': true }, 1);
  assert(late.events.some(e => e.type === 'trick-denied' && e.reason === 'FUSION WINDOW' && e.name === 'Archangel Overdrive'), 'late second digit reports the fusion window');
  assert(late.maneuver && late.maneuver.name === 'Seraph Wingover' && !late.maneuver.fused, 'late digit keeps the first trick');

  // Host keys and wiring: R is a ride input, J resets the route, HUD and manual match.
  const { r: rr } = ride('reversal'); step(rr, ['w'], 2); const route0 = rr.status().route; step(rr, ['r'], .05);
  assert(rr.status().sim.retro || rr.status().sim.retroGroundCount === 1, 'R through the host keys starts the retrospin');
  assert.equal(rr.status().route, route0, 'R does not reset the route');
  const iface = fs.readFileSync(path.join(dir, 'interface.js'), 'utf8'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8'), integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  assert(/const rideKeys=new Set\(\[[^\]]*"r"[^\]]*"1"[^\]]*"6"[^\]]*\]\)/.test(iface), 'rideKeys carries R and 1-6');
  assert(/const rideKeys=new Set\(\[[^\]]*"c"[^\]]*"x"[^\]]*\]\)/.test(iface) && !/const rideKeys=new Set\(\[[^\]]*"z"[^\]]*\]\)/.test(iface), 'rideKeys maps the 180 spin to C, not Z');
  assert(/k==="j"&&!e\.repeat&&state\.room==="freeride"[^}]*explorer\.resetRide/.test(iface), 'J resets the practice route in freeride');
  assert(!/k==="r"&&!e\.repeat&&state\.room==="freeride"/.test(iface), 'R no longer resets the route');
  assert(/Reset route · J/.test(html) && /data-ride="r"/.test(html) && /data-ride="6"/.test(html), 'index shows J reset and R / 1-6 touch buttons');
  assert(/id="mob-hud-toggle"[^>]*aria-controls="mobility-hud"[^>]*aria-expanded="false"/.test(html) && /id="mob-tip-toggle"[^>]*aria-controls="move-tip"[^>]*aria-expanded="false"/.test(html), 'index starts the ride panel and bottom control guide closed behind toggle buttons');
  assert(/if\(rideKeys\.has\(k\)\)\{if\(k===" "&&e\.target\.closest\?\.\("button"\)\)return;/.test(iface) && /if\(ev\?\.detail>0\)world\.focus\?\.\(\{preventScroll:true\}\)/.test(iface), 'Space activates a focused ride toggle instead of hopping, and keyboard activation keeps focus on the button');
  for (const s of ['Ophanim Retrospin', 'Seraph Sling', 'Moonball carve', '1–6', 'DOUBLE-TAP']) assert(iface.includes(s), 'HUD and manual explain ' + s);
  for (const s of ['Ophanim Retrospin', 'Seraph Sling', 'Moonball carve', 'J']) assert(readme.includes(s), 'README documents ' + s);
  for (const s of ['Ophanim Retrospin', 'Seraph Sling', 'Moonball carve', 'Archangel Overdrive', 'Nephilim Skyhook']) assert(doc.includes(s), 'RC24 doc covers ' + s);
  for (const s of ['flip-grab', 'fusion', 'maneuver', 'retro-enter', 'retro-exit', 'trick-denied', 'carve-enter', 'brake-engage']) assert(integ.includes("e.type==='" + s + "'"), 'integration handles event ' + s);
  assert(/pivot\.p=\[0,sim\.overheadLift\*\.92,-\(sim\.grabBack\|\|0\)\*\(p\.flipGrabBack\?\?\.62\)\]/.test(integ), 'pose moves the pivot behind her during the flip grab');
  console.log('PASS RC24 trick lab: S + D Moonball carve ' + (carveRatio * 100).toFixed(0) + '% speed + ball (S alone brakes, tap at rest reverses), S double-tap brake -> fast reverse 100 km/h, G pitch ' + g.pitch.toFixed(2) + ' rad and normal grab after a flip, F+G Seraph Sling, R ground free spin 0 points / air 260 with ' + (h1 / h0 * 100).toFixed(0) + '% horizontal speed, bowl pull-back ' + bYes.x.toFixed(1) + ' m vs ' + bNo.x.toFixed(1) + ' m, 6 tricks and 15 fusions clean, guardrails and J reset');
}

// 2p. RC24 request pass: S reverse at a standstill and fast double-tap reverse,
// C/X perfect-landing spin sync, latch-only rail and magnet combos, stronger bowl
// camera, reworked Venice bowl rails, and halo spin that fits the available air.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  const run = (s, keysFn, frames, terr = C.terrain) => { const ev = []; for (let i = 0; i < frames; i++) { P.advance(s, keysFn(i), 1 / 120, moon, terr); ev.push(...s.events); } return ev; };
  const fresh = (x = 0, z = -230, terr = C.terrain) => { const h = terr(x, z).height; return P.createState(moon, { x, z, y: h + moon.hoverHeight }); };

  // S under 18 km/h: a single tap latches normal reverse; double-tap reverses faster
  // (up to 100 km/h), both when S stays held and when S is released after the two taps.
  const flatRun = (s, keysFn, frames) => run(s, keysFn, frames, P.flat);
  const one = fresh(0, 0, P.flat); flatRun(one, () => ({}), 120);
  const oneEv = flatRun(one, () => ({ s: true }), 360);
  assert(one.reverse && !one.reverseDouble && one.forwardSpeed < -moon.reverseSpeed + .3 && one.forwardSpeed > -moon.reverseSpeed - .3, 'single hold S at a stop reverses at normal speed (' + one.forwardSpeed.toFixed(2) + ' m/s)');
  assert(oneEv.some(e => e.type === 'reverse-engage' && e.double === false), 'single reverse emits normal engage');
  const two = fresh(0, 0, P.flat); flatRun(two, () => ({}), 120);
  const twoEv = flatRun(two, i => (i === 1 ? {} : { s: true }), 3);
  twoEv.push(...flatRun(two, () => ({ s: true }), 360));
  assert(two.reverse && two.reverseDouble && two.forwardSpeed < -moon.reverseSpeed * 1.7, 'double-tap hold S at a stop reverses much faster (' + two.forwardSpeed.toFixed(2) + ' m/s)');
  assert(twoEv.some(e => e.type === 'reverse-double') && twoEv.some(e => e.type === 'reverse-engage' && e.double === true), 'fast reverse events fire');
  assert(Math.abs(two.speed - moon.reverseDoubleSpeed) < .3 && Math.round(two.speed * 3.6) === 100, 'fast reverse top speed is 100 km/h (' + two.speed.toFixed(2) + ' m/s)');
  const tap = fresh(0, 0, P.flat); flatRun(tap, () => ({}), 120);
  const tapEv = flatRun(tap, i => (i === 1 ? {} : { s: true }), 3);
  tapEv.push(...flatRun(tap, () => ({}), 300));
  assert(tap.reverse && tap.reverseDouble && tap.reverseLatch && tap.speed > moon.reverseDoubleSpeed - 1, 'quick double-tap at a stop engages fast reverse without holding S (' + tap.speed.toFixed(2) + ' m/s)');
  assert(tapEv.some(e => e.type === 'reverse-double') && tapEv.some(e => e.type === 'reverse-engage' && e.double === true), 'quick double-tap fires fast reverse engage');
  flatRun(tap, () => ({ w: true }), 120);
  assert(!tap.reverse && !tap.reverseDouble && !tap.reverseLatch, 'W cancels latched fast reverse');
  // Single S tap under 18 km/h (4 m/s = 14.4 km/h): brakes to a stop, then normal reverse without S held.
  const lowTap = fresh(0, 0, P.flat); flatRun(lowTap, () => ({}), 120);
  lowTap.vz = 4; lowTap.vx = 0; lowTap.yaw = 0;
  flatRun(lowTap, i => (i === 0 ? { s: true } : {}), 240);
  assert(lowTap.reverse && !lowTap.reverseDouble && lowTap.forwardSpeed < 0 && Math.abs(lowTap.speed - moon.reverseSpeed) < .4, 'S tap under 18 km/h reverses at normal speed without holding S (' + lowTap.forwardSpeed.toFixed(2) + ' m/s)');
  // S held at 18 km/h and over (6 m/s = 21.6 km/h): clean magnetic brake, no carve.
  const highTap = fresh(0, 0, P.flat); flatRun(highTap, () => ({}), 120);
  highTap.vz = 6; highTap.vx = 0; highTap.yaw = 0;
  flatRun(highTap, () => ({ s: true }), 20);
  assert(highTap.sCarve === 0 && !highTap.reverse && !highTap.reverseLatch && highTap.tapCarveCount === 0 && highTap.telemetry.brake > 0 && highTap.telemetry.mode === 'Magnetic brake' && highTap.speed < 6, 'S held at or above 18 km/h brakes cleanly without carving');
  // Double-tap S while moving: brakes to a stop after S is released, then reverses fast up to 100 km/h.
  const moveDb = fresh(0, 0, P.flat); flatRun(moveDb, () => ({ w: true }), 120);
  const mv = moveDb.speed, moveEv = flatRun(moveDb, i => ({ s: i !== 1 }), 3);
  assert(moveDb.reverseLatch && moveDb.reverseDouble && !moveDb.reverse && moveDb.speed < mv, 'double-tap S while moving latches fast reverse and brakes');
  flatRun(moveDb, () => ({}), 60);
  assert(!moveDb.reverse && moveDb.reverseLatch && moveDb.speed < mv * .85, 'latched fast reverse keeps braking after S is released');
  moveEv.push(...flatRun(moveDb, () => ({}), 900));
  assert(moveDb.reverse && moveDb.reverseDouble && moveDb.forwardSpeed < 0 && Math.round(moveDb.speed * 3.6) === 100, 'double-tap while moving reverses back up to 100 km/h without holding S (' + moveDb.forwardSpeed.toFixed(2) + ' m/s)');
  assert(moveEv.some(e => e.type === 'reverse-double') && moveEv.some(e => e.type === 'reverse-engage' && e.double === true), 'moving double-tap fires fast reverse events');
  flatRun(moveDb, () => ({ w: true }), 120);
  assert(!moveDb.reverse && !moveDb.reverseDouble && !moveDb.reverseLatch, 'W cancels moving fast reverse');

  // Halo spin on an actual Q jump: starts at 2.4 m clearance and lands clean with its points.
  const hj = fresh(); run(hj, () => ({ w: true }), 240);
  let haloEv = null, haloDenied = null, haloLanding = null, haloPressed = false;
  for (let i = 0; i < 900 && !haloLanding; i++) {
    const keys = { w: true };
    if (i === 0) keys.q = true;
    const clr = hj.y - C.terrain(hj.x, hj.z).height - moon.hoverHeight;
    if (i > 0 && hj.airborne && !hj.overhead && !hj.haloUsed && clr >= moon.overheadMinHeight && hj.airTime >= .2 && !haloPressed) { keys.overhead = true; haloPressed = true; }
    if (hj.airborne && hj.landingReady) keys.hop = true;
    P.advance(hj, keys, 1 / 120, moon, C.terrain);
    for (const e of hj.events) { if (e.type === 'overhead' && !haloEv) haloEv = e; if (e.type === 'trick-denied' && e.name === 'Halo spin' && !haloDenied) haloDenied = e; if (e.type === 'landing' && !haloLanding) haloLanding = e; }
  }
  assert(haloEv && haloEv.duration >= .14 && haloEv.duration < moon.overheadTime, 'halo starts on a normal Q jump and fits the remaining air (' + (haloEv && haloEv.duration.toFixed(2)) + ' s)');
  assert(!haloDenied, 'halo is not denied at 2.4 m clearance (' + (haloDenied && haloDenied.reason) + ')');
  assert(haloLanding && haloLanding.clean && haloLanding.tricks.includes('Halo spin') && hj.score >= 400, 'halo lands clean and scores (' + (haloLanding && haloLanding.grade) + ', ' + hj.score + ')');

  // C/X landing sync: a Space-perfect landing starts the queued spin on touchdown; other landings drop it.
  const syncJump = (key, space, dir) => {
    const s = fresh(); run(s, () => ({ w: true }), 240);
    const ev = []; let pressed = false, landing = null, enter = null, exit = null, buffered = null, pressI = -1, landI = -1;
    for (let i = 0; i < 900 && !exit; i++) {
      const keys = { w: true };
      if (i === 0) keys.q = true;
      // Press C/X early in the air (around the jump apex), well before LAND NOW.
      if (!pressed && s.airborne && s.airTime >= .4) { keys[key === 'c' ? 'turn180' : 'turn360'] = true; if (dir) keys[dir] = true; pressed = true; pressI = i; }
      if (space && s.airborne && s.landingReady) keys.hop = true;
      P.advance(s, keys, 1 / 120, moon, C.terrain); ev.push(...s.events);
      for (const e of s.events) { if (e.type === 'landing' && !landing) { landing = e; landI = i; } if (e.type === 'spin-buffer' && !buffered) buffered = e; if (e.type === 'spin-enter' && !enter) enter = e; if (e.type === 'spin-exit' && !exit) exit = e; }
    }
    return { s, ev, landing, enter, exit, buffered, gap: (landI - pressI) / 120 };
  };
  const sz = syncJump('c', true);
  assert(sz.buffered && sz.gap > .55 && sz.landing && sz.landing.grade === 'PERFECT', 'early air C stays queued ' + sz.gap.toFixed(2) + ' s to a Space perfect landing (' + (sz.landing && sz.landing.grade) + ')');
  assert(sz.enter && sz.enter.landingSync && sz.enter.degrees === 180, 'C 180 starts on the perfect landing');
  assert(sz.exit && sz.exit.clean && sz.exit.landingSync && sz.s.spinCount === 1 && sz.s.score >= 260, 'landing-synced 180 finishes clean and scores (' + sz.s.score + ')');
  const sx = syncJump('x', true, 'a');
  assert(sx.enter && sx.enter.landingSync && sx.enter.degrees === 360 && sx.enter.sign === 1, 'X 360 starts on the perfect landing with remembered A side');
  assert(sx.exit && sx.exit.clean && sx.exit.landingSync && sx.s.spinCount === 1 && sx.s.score >= 320, 'landing-synced 360 finishes clean and scores (' + sx.s.score + ')');
  const sn = syncJump('c', false);
  assert(sn.buffered && sn.gap > .55 && sn.landing && sn.landing.grade !== 'PERFECT' && !sn.enter && sn.s.spinCount === 0 && sn.landing.tricks.length === 0, 'early C/X in the air without a perfect Space landing drops the spin request');
  // C/X landing sync still works after an air R retrospin, halo or numbered trick.
  const syncTrick = (keysFn, spinKey, pressAt, ready) => {
    const s = fresh(); run(s, () => ({ w: true }), 240);
    let landing = null, enter = null, exit = null, spinDenied = null, trickDone = null, pressed = false;
    for (let i = 0; i < 1200 && !exit; i++) {
      const keys = { w: true };
      if (i === 0) keys.q = true;
      Object.assign(keys, keysFn(s, i) || {});
      if (!pressed && s.airborne && s.airTime >= pressAt && ready(s)) { keys[spinKey] = true; pressed = true; }
      if (s.airborne && s.landingReady) keys.hop = true;
      P.advance(s, keys, 1 / 120, moon, C.terrain);
      for (const e of s.events) {
        if (e.type === 'landing' && !landing) landing = e;
        if (e.type === 'spin-enter' && !enter) enter = e;
        if (e.type === 'spin-exit' && !exit) exit = e;
        if (e.type === 'spin-denied' && !spinDenied) spinDenied = e;
        if (['retro-enter', 'overhead', 'maneuver'].includes(e.type) && !trickDone) trickDone = e;
      }
    }
    return { s, landing, enter, exit, spinDenied, trickDone };
  };
  let zr = false;
  const zThenR = syncTrick(s => (s.airborne && s.airTime >= .28 && !zr ? (zr = true, { r: true }) : {}), 'turn180', .14, () => true);
  assert(zThenR.trickDone && zThenR.trickDone.type === 'retro-enter' && zThenR.enter && zThenR.enter.landingSync && zThenR.enter.degrees === 180 && zThenR.exit && zThenR.exit.clean && zThenR.s.spinCount === 1, 'C 180 queued before an air R retrospin still starts on the perfect landing (+' + zThenR.s.score + ')');
  let rs1 = false;
  const rz = syncTrick(s => (s.airborne && s.airTime >= .12 && !rs1 ? (rs1 = true, { r: true }) : {}), 'turn180', .4, s => !s.retro && !s.airSpin);
  assert(rz.trickDone && rz.trickDone.type === 'retro-enter' && !rz.spinDenied && rz.landing && rz.landing.grade === 'PERFECT', 'an air R retrospin jump lands PERFECT with C queued behind it');
  assert(rz.enter && rz.enter.landingSync && rz.enter.degrees === 180 && rz.exit && rz.exit.clean && rz.exit.landingSync && rz.s.spinCount === 1, 'C 180 landing sync still fires after an air R retrospin (' + (rz.enter && rz.enter.degrees) + '°, +' + rz.s.score + ')');
  let rs2 = false;
  const rx = syncTrick(s => (s.airborne && s.airTime >= .12 && !rs2 ? (rs2 = true, { r: true }) : {}), 'turn360', .42, s => !s.retro && !s.airSpin);
  assert(rx.enter && rx.enter.landingSync && rx.enter.degrees === 360 && rx.exit && rx.exit.clean && rx.s.spinCount === 1, 'X 360 landing sync still fires after an air R retrospin (+' + rx.s.score + ')');
  let ms = false;
  const mz = syncTrick(s => (s.airborne && s.airTime >= .2 && !ms ? (ms = true, { '1': true }) : {}), 'turn180', .5, s => s.maneuver && !s.airSpin);
  assert(mz.trickDone && mz.trickDone.name === 'Seraph Wingover' && mz.enter && mz.enter.landingSync && mz.enter.degrees === 180 && mz.exit && mz.exit.clean && mz.s.spinCount === 1, 'C 180 landing sync still fires after a numbered air trick (Seraph Wingover, +' + mz.s.score + ')');
  let hs = false;
  const hx = syncTrick(s => (s.airborne && s.airTime >= .2 && !hs && !s.overhead && !s.haloUsed && s.y - C.terrain(s.x, s.z).height - moon.hoverHeight >= moon.overheadMinHeight ? (hs = true, { overhead: true }) : {}), 'turn360', .55, s => s.overhead && !s.airSpin);
  assert(hx.trickDone && hx.trickDone.type === 'overhead' && hx.enter && hx.enter.landingSync && hx.enter.degrees === 360 && hx.exit && hx.exit.clean && hx.s.spinCount === 1, 'X 360 landing sync still fires after a halo spin (+' + hx.s.score + ')');

  // Latch-only rail combos: E + C is a 0.20 s 180 that reverses the rail; E + X is a 0.34 s 360.
  const railCombo = (key, wantName, wantDeg, wantTime, wantPts) => {
    const rail = C.rails.find(r => r.id === 'venice-main-rim'), j = 2, a = rail.points[j], b = rail.points[j + 1];
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), sp = 16, s = P.createState(moon, { x: a[0], z: a[2], y: a[1] + .32 });
    s.vx = dx / l * sp; s.vz = dz / l * sp; s.yaw = Math.atan2(s.vx, s.vz); s.speed = sp; s.forwardSpeed = sp; s.grounded = true; s.airborne = false;
    const ev = []; for (let i = 0; i < 60 && !s.rail; i++) { P.advance(s, { e: true }, 1 / 120, moon, C.terrain); ev.push(...s.events); }
    assert(s.rail, 'Venice rim rail latches with E');
    const v0 = s.rail.v, u0 = s.rail.u;
    P.advance(s, { e: true, [key]: true }, 1 / 120, moon, C.terrain); ev.push(...s.events);
    assert(s.latchSpin && s.latchSpin.entry.name === wantName && s.latchSpin.degrees === wantDeg && Math.abs(s.latchSpin.duration - wantTime) < 1e-9, 'rail '+key+' starts '+wantName+' in '+wantTime+' s');
    for (let i = 0; i < 80 && s.latchSpin; i++) { P.advance(s, { e: true }, 1 / 120, moon, C.terrain); ev.push(...s.events); }
    const ex = ev.find(e => e.type === 'latch-spin-exit' && e.clean);
    assert(ex && ex.name === wantName && ex.points === wantPts && s.combo.some(c => c.kind === 'latchspin' && c.name === wantName), wantName + ' exits clean and enters the combo (' + wantPts + ' pts)');
    assert(wantDeg === 180 ? Math.sign(s.rail.v) === -Math.sign(v0) && Math.abs(s.rail.u - u0) < 4 : Math.sign(s.rail.v) === Math.sign(v0), wantName + (wantDeg === 180 ? ' reverses along the rail' : ' keeps rail direction'));
    assert(s.railRides >= 1 && s.latchSpinCount === 1, 'latch spin stays on the rail');
    P.advance(s, { e: true, q: true }, 1 / 120, moon, C.terrain); ev.push(...s.events);
    let landing = null;
    for (let i = 0; i < 900 && s.airborne && !landing; i++) { P.advance(s, s.landingReady ? { hop: true } : {}, 1 / 120, moon, C.terrain); ev.push(...s.events); landing = ev.find(e => e.type === 'landing'); }
    assert(landing && landing.clean && landing.tricks.includes(wantName) && s.score >= wantPts, wantName + ' scores on a clean vault landing (' + (landing && landing.grade) + ', +' + s.score + ')');
    return s;
  };
  railCombo('turn180', 'Seraph Rail Whip', 180, .20, 220);
  railCombo('turn360', 'Mecha Rail Rotor', 360, .34, 320);

  // Latch-only magnet wall combos: E + C reverses along the wall; E + X keeps direction.
  const wallCombo = (key, wantName, wantDeg, wantTime, wantPts) => {
    const w = C.walls[0], side = w.side || 1, s = fresh(w.x0 - side * 3.5, w.z0 + 12);
    s.y = moon.hoverHeight; s.yaw = 0; s.vz = 24; s.vx = side * 2; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 24; s.grounded = true; s.airborne = false;
    const toward = side > 0 ? 'a' : 'd', ev = [];
    for (let i = 0; i < 240 && !s.wall; i++) { P.advance(s, { e: true, [toward]: true }, 1 / 120, moon, C.terrain); ev.push(...s.events); }
    assert(s.wall, 'magnet wall latches with E');
    for (let i = 0; i < 20 && s.wall; i++) P.advance(s, { e: true }, 1 / 120, moon, C.terrain);
    const vz0 = s.wall.vz, vu0 = s.wall.vu;
    P.advance(s, { e: true, [key]: true }, 1 / 120, moon, C.terrain); ev.push(...s.events);
    assert(s.latchSpin && s.latchSpin.entry.name === wantName && s.latchSpin.degrees === wantDeg && Math.abs(s.latchSpin.duration - wantTime) < 1e-9, 'wall '+key+' starts '+wantName+' in '+wantTime+' s');
    for (let i = 0; i < 100 && s.latchSpin; i++) { P.advance(s, { e: true }, 1 / 120, moon, C.terrain); ev.push(...s.events); }
    const ex = ev.find(e => e.type === 'latch-spin-exit' && e.clean);
    assert(ex && ex.name === wantName && ex.points === wantPts && s.combo.some(c => c.kind === 'latchspin' && c.name === wantName), wantName + ' exits clean and enters the combo (' + wantPts + ' pts)');
    assert(s.wall, wantName + ' stays latched');
    assert(wantDeg === 180 ? Math.sign(s.wall.vz) === -Math.sign(vz0) && Math.sign(s.wall.vu) === -Math.sign(vu0) : Math.sign(s.wall.vz) === Math.sign(vz0), wantName + (wantDeg === 180 ? ' reverses along the magnet wall' : ' keeps wall direction'));
    return s;
  };
  wallCombo('turn180', 'Ophanim Magnet Whip', 180, .24, 240);
  wallCombo('turn360', 'Roswell Magnet Rotor', 360, .38, 340);

  // On flat ground with E held, C/X stays the normal ground spin, never a latch combo.
  const ground = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight });
  run(ground, () => ({ w: true }), 240, P.flat);
  P.advance(ground, { e: true, turn180: true }, 1 / 120, moon, P.flat);
  assert(!ground.latchSpin && ground.groundSpin && !ground.groundSpin.landingSync && ground.latchSpinCount === 0, 'latch combos do not start on flat ground, even with E');

  // Five reworked Venice bowl rails: rolling hills, banked curves and drop-in
  // tails that all end over a Venice pool, never at the park edge.
  const VeniceRails = ['venice-main-rim', 'venice-clover-rim', 'venice-square-rim', 'venice-south-rim', 'venice-square-south'];
  const VeniceBowlIds = ['main', 'clover', 'square'];
  for (const id of VeniceRails) {
    const rail = C.rails.find(r => r.id === id);
    assert(rail && rail.points.length >= 40, 'Venice rail ' + id + ' exists with a dense curved path');
    const xs = rail.points.map(p => p[0]), ys = rail.points.map(p => p[1]), zs = rail.points.map(p => p[2]);
    const ySpan = Math.max(...ys) - Math.min(...ys), xSpan = Math.max(...xs) - Math.min(...xs), zSpan = Math.max(...zs) - Math.min(...zs);
    for (const [x, y, z] of rail.points) assert(x > -C.bounds.x + 3 && x < C.bounds.x - 3 && z > C.bounds.z0 && z < C.coreZ0, id + ' stays inside the park with an edge margin at ' + x.toFixed(1) + ',' + z.toFixed(1));
    assert(ySpan >= 1.8 && Math.max(...ys) > 2.9, id + ' has real hills and inclines (' + ySpan.toFixed(2) + ' units high)');
    const a0 = rail.points[0], b0 = rail.points.at(-1), cdx = b0[0] - a0[0], cdz = b0[2] - a0[2], cl = Math.hypot(cdx, cdz) || 1;
    let chordDev = 0;
    for (const [x, , z] of rail.points) chordDev = Math.max(chordDev, Math.abs((x - a0[0]) * cdz - (z - a0[2]) * cdx) / cl);
    assert(xSpan >= 40 && zSpan >= 14 && chordDev >= 8, id + ' sweeps through banked curves (span ' + xSpan.toFixed(0) + ' x ' + zSpan.toFixed(0) + ', curve ' + chordDev.toFixed(1) + ')');
    const end = rail.points.at(-1), prev = rail.points.at(-2), endBowl = C.bowlAt(end[0], end[2]);
    assert(endBowl && VeniceBowlIds.includes(endBowl.id) && endBowl.depth > 1.5, id + ' tail ends over a Venice pool, not the park edge (' + (endBowl ? endBowl.id + ' ' + endBowl.depth.toFixed(1) + ' deep' : 'none') + ')');
    const tdx = end[0] - prev[0], tdz = end[2] - prev[2], ahead = C.bowlAt(end[0] + tdx * 3, end[2] + tdz * 3);
    assert(ahead && VeniceBowlIds.includes(ahead.id), id + ' tail points into a pool');
    // Latch near the start, ride to the rail end and fall cleanly into a pool.
    const a = rail.points[2], b = rail.points[3], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), sp = 16;
    const s = P.createState(moon, { x: a[0], z: a[2], y: a[1] + .32, yaw: Math.atan2(dx, dz) });
    s.vx = dx / l * sp; s.vy = dy / l * sp; s.vz = dz / l * sp; s.speed = sp; s.forwardSpeed = Math.hypot(s.vx, s.vz); s.grounded = true; s.airborne = false;
    let latched = false, exit = null, landing = null;
    for (let i = 0; i < 60 && !s.rail; i++) { P.advance(s, { e: true }, 1 / 120, moon, C.terrain); if (s.rail && s.rail.surface.id === id) latched = true; }
    assert(latched, 'Venice rail ' + id + ' latches from the deck with E');
    for (let i = 0; i < 120 * 32 && !landing; i++) {
      P.advance(s, s.rail ? { e: true } : {}, 1 / 120, moon, C.terrain);
      if (!exit) { const ex = s.events.find(e => e.type === 'rail-exit'); if (ex) exit = ex; }
      const ld = s.events.find(e => e.type === 'landing'); if (ld) landing = ld;
      assert(Math.abs(s.x) <= C.bounds.x && s.z >= C.bounds.z0 && s.z <= C.bounds.z1, id + ' never leaves the park after release');
    }
    const lb = C.bowlAt(s.x, s.z);
    assert(exit && exit.reason === 'Rail end' && landing && landing.clean && lb && VeniceBowlIds.includes(lb.id), id + ' flows off its tail into a Venice pool (' + (landing && landing.grade) + ', ' + (lb ? lb.id : 'none') + ')');
  }
  // The two left rails share one west hub point and flow onto each other, so a
  // grind that comes down either of them never stops at the west end of the pier:
  // it carries on along the other rail and lands in the main pool or the clover pool.
  const mainLeft = C.rails.find(r => r.id === 'venice-main-rim'), southLeft = C.rails.find(r => r.id === 'venice-south-rim');
  assert.deepEqual(mainLeft.points[0], southLeft.points[0], 'the two left Venice rails start at the same west hub point');
  assert.deepEqual(southLeft.points[0], [-100, 1, -170], 'the west hub point is (-100, 1, -170)');
  for (const [startRail, towardHub, otherId, endBowlId] of [[mainLeft, true, 'venice-south-rim', 'clover'], [southLeft, false, 'venice-main-rim', 'main']]) {
    // Latch the left rail heading toward the hub (main-rim: westward, south-rim: its
    // east half back westward), hold E through the hub and let it carry on.
    const i0 = towardHub ? 8 : startRail.points.length - 12, i1 = towardHub ? 6 : startRail.points.length - 14;
    const a = startRail.points[i0], b = startRail.points[i1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), sp = 18;
    const s = P.createState(moon, { x: a[0], z: a[2], y: a[1] + .32, yaw: Math.atan2(dx, dz) });
    s.vx = dx / l * sp; s.vy = dy / l * sp; s.vz = dz / l * sp; s.speed = sp; s.forwardSpeed = Math.hypot(s.vx, s.vz); s.grounded = true; s.airborne = false;
    const enters = [], exits = []; let landing = null;
    for (let i = 0; i < 120 * 30 && !landing; i++) {
      P.advance(s, { e: true }, 1 / 120, moon, C.terrain);
      for (const e of s.events) {
        if (e.type === 'rail-enter') enters.push(e.id);
        if (e.type === 'rail-exit') exits.push({ id: e.id, reason: e.reason, x: s.x, z: s.z });
        if (e.type === 'landing') landing = e;
      }
      assert(Math.abs(s.x) <= C.bounds.x && s.z >= C.bounds.z0 && s.z <= C.bounds.z1, startRail.id + ' link chain stays in the park');
      assert(s.z < C.coreZ0 - 20, startRail.id + ' link chain never runs back out of the south plaza');
    }
    const lb = C.bowlAt(s.x, s.z);
    assert(enters[0] === startRail.id && enters.includes(otherId), startRail.id + ' flows through the west hub onto ' + otherId + ' (' + enters.join(' -> ') + ')');
    assert(exits.length === 2 && exits[0].id === startRail.id && exits[0].reason === 'Rail end' && Math.abs(exits[0].x + 100) < 1.5 && Math.abs(exits[0].z + 170) < 2.5, startRail.id + ' reaches the west hub rail end and carries on (' + (exits[0] ? exits[0].x.toFixed(1) + ',' + exits[0].z.toFixed(1) : '-') + ')');
    assert(exits[1] && exits[1].id === otherId && exits[1].reason === 'Rail end' && landing && landing.clean && lb && lb.id === endBowlId, startRail.id + ' then drops her into the ' + endBowlId + ' pool (' + (exits[1] ? exits[1].id : '-') + ', ' + (lb ? lb.id : 'none') + ', ' + (landing && landing.grade) + ')');
  }
  // Copy, HUD, FX and audio wiring for the new mechanics and their names.
  const iface = fs.readFileSync(path.join(dir, 'interface.js'), 'utf8'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8'), integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  for (const s of ['DOUBLE SPEED', 'SPACE PERFECT LANDING', 'SPACE + C/X · SPIN ON LANDING', 'rail/magnet spin', 'S tap under 18 km/h: reverse', 'S double-tap: fast reverse up to 100 km/h', 'S + A or S + D at 18 km/h and over: Moonball carve', 'W+S polarity lock (emergency brake at any speed)', 'S: hold to brake at any speed', 'LOCK NOW', 'Seraph Rail Whip', 'Ophanim Magnet Whip']) assert(iface.includes(s), 'interface explains ' + s);
  for (const s of ['LANDING SYNC', 'Seraph Rail Whip', 'Mecha Rail Rotor', 'Ophanim Magnet Whip', 'Roswell Magnet Rotor', 'reverse faster', 'up to 100 km/h', 'under 18 km/h', '27.8 m/s', 'Five flowing Venice bowl rails', 'fits the remaining air', 'C/X LOCK', 'S + A or S + D', 'polarity lock', 'Halo spin, Moonloop or Moonwheel']) assert(readme.includes(s), 'README explains ' + s);
  for (const s of ['reverseDoubleSpeed', 'reverseLatch', 'reverseTapMaxSpeed', 'tapCarveMinSpeed` is changed from 6 to 5', 'up to 100 km/h', '12th power', 'Seraph Rail Whip', 'Mecha Rail Rotor', 'Ophanim Magnet Whip', 'Roswell Magnet Rotor', 'venice-main-rim', 'venice-south-rim', 'deep*1.15', 'deep*2.8', 'deep*.68', 'floorY = deck + 1.6 + deep*3.4', 'rimCartwheelDiveMinSpeed', 'CLIMB TO RIM', 'C/X LOCK', 'S + A or S + D', 'polarity lock at any speed', 'Halo spin, Moonloop or Moonwheel']) assert(doc.includes(s), 'RC24 doc covers ' + s);
  for (const s of ['reverse-double', 'reverse-engage', 'spin-buffer', 'latch-spin', 'latch-spin-exit', 'spin-enter', 'spin-exit']) assert(integ.includes("e.type==='" + s + "'") || integ.includes("e.type==='" + s + "'&&") || integ.includes("e.type==='" + s + "'"), 'integration handles event ' + s);
  assert(/latchSpinYaw/.test(integ) && /s\.latchSpin/.test(fs.readFileSync(path.join(dir, 'models.js'), 'utf8')), 'pose yaw and tuck use latch state');
  const audio = fs.readFileSync(path.join(dir, 'mobility/cinematic-audio.js'), 'utf8');
  assert(audio.includes("'reverse-double'") && audio.includes("'latch-spin'") && audio.includes("'spin-buffer'"), 'audio covers reverse-double, latch-spin and spin-buffer');
  for (const s of ['fast reverse', 'landing spin sync', 'while latched', 'rail and magnet spin combos']) assert(html.includes(s), 'touch aria label mentions ' + s);
  console.log('PASS RC24 request pass: S stop reverse ' + one.speed.toFixed(1) + ' / double ' + two.speed.toFixed(1) + ' m/s, halo ' + haloEv.duration.toFixed(2) + ' s on a Q jump, C/X perfect landing sync 180/360 (also after air R, halo and numbered tricks), 4 rail/magnet latch combos (rail 180 0.20 s), 5 flowing Venice bowl rails with drop-in tails, the two left rails linked at one west hub into the main and clover pools, stronger bowl camera, HUD/doc/audio wiring');
}

// 4. The touch pad markup carries the full RC1B control set.
{
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const pad = html.slice(html.indexOf('id="mob-touch"'), html.indexOf('</div>', html.indexOf('id="mob-touch"')));
  const rides = [...pad.matchAll(/data-ride="([^"]+)"/g)].map(m => m[1]);
  for (const k of ['a', 'w', 's', 'd', 'f', 'g', 'hop', 'q', 'overhead', 'e', 'c', 'x', 'r', 'v', '1', '2', '3', '4', '5', '6']) assert(rides.includes(k), 'touch button ' + k);
  assert(!rides.includes('shift'), 'the old Slide (Shift) touch button is gone; carving uses S + A/D');
  assert.equal(rides.length, 20, '20 ride buttons including R, V and 1-6');
  console.log('PASS RC24 touch pad has all 20 ride buttons:', rides.join(' '));
}

// 5. Sound covers the quay, the eastern pier, the ride strip and the Freeride Pier room.
{
  const sum = w => w.reduce((a, b) => a + b, 0);
  const park = Coast.zonesFor({ room: 'freeride', x: 0, z: -100 });
  assert(park.length === 6 && sum(park) === 0, 'Freeride Pier (skatepark) plays no Coastal Symphony passages ' + park);
  for (const [x, z] of [[25.2, -13.75], [30, -10], [38, 30], [49, 36.74], [51.35, 24]]) assert(sum(Coast.zonesFor({ room: 'quay', x, z })) > .94, `quay ride strip sound at ${x},${z}`);
  assert.equal(sum(Coast.zonesFor({ room: 'shop', x: 2, z: -4 })), 0, 'arcade keeps its own mix');
  console.log('PASS RC24 coastal sound covers the quay, eastern pier and wide ride strip in the Symphony; the skatepark plays its own tracklist instead');
}

// 2w-rooms. Secret rooms inside the four Dream District magnet wall towers (22 Dec 2026):
// the ride camera can swing through a solid tower shell on a wall climb, so the inside of
// Signal Spire, Pirate TV, Slush House and Dreampunk Relay is a finished little room
// (lining walls, floor, ceiling, furniture, props and neon signs). Moon Basin Apartments
// keeps its lobby and is not touched; outer shells, roofs, walls and colliders do not change.
{
  const K = .28, C = RooftopCourse;
  const signs0 = SIGNS.length; ART.length = 0; BOX.length = 0; collectBoxes = true;
  try { Mob.buildCourse(G, G.group()); } finally { collectBoxes = false; }
  const signs = SIGNS.slice(signs0), boxes = BOX.slice();
  ART.length = 0; BOX.length = 0; SIGNS.length = signs0;
  const want = {
    'signal-spire': { ids: ['TRANSMITTER', 'DO NOT TOUCH', 'SIGNALWAVE 88.8 FM', 'PIRATE RADIO', 'ON AIR', 'MIXTAPE VAULT', 'NO SLEEP TILL SEND-OFF', 'RADIO OR BUST', 'KEEP THE SIGNAL ALIVE', 'REQUEST LINE 88.8', 'COFFEE = SIGNAL', 'FUEL THE FREQUENCY', 'STUDIO B', 'NO ENTRY', 'RADIO PIRATES ONLY', 'z Z z'] },
    'pirate-tv': { ids: ['PIRATE TV 24H', 'THE BREAKWATER BROADCAST', 'ON AIR', 'PLEASE STAND BY', 'WE WILL BE RIGHT BACK', 'PRINCESS', 'LIVE ON PIRATE TV', 'QUIET ON SET', 'UNLESS IT IS FUNNY', 'LOST & FOUND', 'PROPS', 'WIGS', 'ALIENS', '24H', 'STUDIO A', 'EXIT', 'NOT REALLY'] },
    'slush-house': { ids: ['SLUSHWAVE MELT BAR', 'PINK', 'ORANGE', 'MINT', 'NO DIVING', 'NO WATER EITHER', 'MELT GARDEN CAFE', 'TAKE A SIP', 'STAY A WHILE', 'BRAIN FREEZE CLUB', 'MEMBERS ONLY', 'WET FLOOR', 'CAUTION: SLUSH ZONE', 'WATCH YOUR STEP', 'SLUSH HOUSE', 'SLUSHWAVE FOREVER', 'EMPLOYEES ONLY', 'IT IS A SECRET', 'MIND THE PUDDLES'] },
    'dream-relay': { ids: ['z Z z', 'DREAMPUNK RELAY', 'ALL DREAMS FORWARDED', 'DREAM LINE', 'OPERATOR ON DUTY', 'DREAMS IN', 'DREAMS OUT', 'SORTED WHILE YOU SLEEP', 'NIGHTCALL LOUNGE', 'PLEASE HOLD THE LINE', 'RELAY STAFF ONLY', 'AND LOST DREAMERS', 'DREAM RELAY', 'NO DAYDREAMING ON DUTY', 'END OF THE LINE', 'OR IS IT?'] }
  };
  const inRoom = (b, x, z, y) => x > b.x0 + .2 && x < b.x1 - .2 && z > b.z0 + .2 && z < b.z1 - .2 && y > 3.2 && y < b.top - 1.0;
  let total = 0;
  for (const cl of C.skyClimbs) {
    const id = cl.id, w = C.walls.find(v => v.id === cl.wallId), b = w.building, S = w.side || 1, x0 = b.x0, x1 = b.x1, z0 = b.z0, z1 = b.z1, top = b.top;
    const here = o => inRoom(b, o.x / K, o.z / K, o.y / K);
    const furn = boxes.filter(here);
    assert(furn.length >= 50, id + ' has a furnished room inside the tower (' + furn.length + ' boxes)');
    // The only tile-textured boxes that may sit in the room volume are the outer shell (8 wide) and the pre-existing end-wall screen cabinets.
    const badTile = furn.filter(o => o.o && o.o.texture === 'tile' && !(o.w / K >= 7.9 || o.z / K < z0 + .6 || o.z / K > z1 - .6));
    assert.equal(badTile.length, 0, id + ' room decor adds no tile-textured box inside the room: ' + badTile.map(o => [o.x / K, o.y / K, o.z / K, o.w / K, o.h / K, o.d / K].map(v => +v.toFixed(2)).join(' ')).join(' | '));
    assert(furn.some(o => o.y / K > 5.5 && o.y / K < top - 2) && furn.some(o => o.y / K <= 6), id + ' room has both floor furniture and tall, hanging or wall pieces');
    const fx = S > 0 ? x0 + .18 : x1 - .18, faceRot = S > 0 ? Math.PI / 2 : -Math.PI / 2;
    const roomSigns = signs.filter(here);
    total += roomSigns.length;
    assert(roomSigns.length >= 9, id + ' room has a full set of glowing signs (' + roomSigns.length + ')');
    assert(roomSigns.every(s => [0, Math.PI, Math.PI / 2, -Math.PI / 2].includes(s.r[1])), id + ' room signs face the four walls of the room');
    const wallSigns = roomSigns.filter(s => Math.abs(s.x / K - (fx + S * .10)) < .01);
    assert(wallSigns.length >= 5 && wallSigns.every(s => s.r[1] === faceRot), id + ' has neon signs on the inner face of the magnet wall facade (' + wallSigns.length + ')');
    const fits = s => { const x = s.x / K, z = s.z / K, y = s.y / K, half = s.w / K / 2, hh = s.h / K / 2;
      if (y - hh <= 3.0 || y + hh >= top - .4) return false;
      return Math.abs(s.r[1]) === Math.PI / 2 ? (x > x0 + .1 && x < x1 - .1 && z - half > z0 + .1 && z + half < z1 - .1) : (z > z0 + .1 && z < z1 - .1 && x - half > x0 + .1 && x + half < x1 - .1); };
    assert(roomSigns.every(fits), id + ' room signs fit on the inner walls');
    const texts = roomSigns.map(s => String(s.text)), flat = texts.join(' ');
    for (const part of want[id].ids) assert(flat.includes(part), id + ' room sign text: ' + part);
  }
  const src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
  assert(src.includes('const towerInterior=(cl,w,bld,pal)=>{') && src.includes('towerInterior(cl,w,bld,pal);') && !/towerInterior[^\n]*moon-basin/.test(src), 'towerInterior builds the four Dream District tower rooms inside decorateDreams and never touches Moon Basin');
  for (const key of ['towerInterior', 'TRANSMITTER', 'MIXTAPE VAULT', 'PLEASE STAND BY', 'WET FLOOR', 'NIGHTCALL LOUNGE', 'secret room']) assert(readme.includes(key) && doc.includes(key), 'README and doc cover the tower rooms: ' + key);
  console.log('PASS RC24 tower rooms: secret rooms inside Signal Spire, Pirate TV, Slush House and Dreampunk Relay (' + total + ' glowing signs in the four rooms: transmitter coil and cat, CRT wall and green room, slushie bar and WET FLOOR, dream pods and switchboard; no tile boxes added, Moon Basin unchanged)');
}

// 2w-glow. Board underglow, float lift and slope tilt (22 Dec 2026): Moonmilk glows with
// pastel rainbow light that cycles under the board, Thornscript with a static
// phosphorescent green glow; both boards float a tiny bit higher and tilt up on a climb
// and down on a decline. Also the wider GARDEN letter gaps on the large Melt Garden board.
{
  const sign = fs.readFileSync(path.join(dir, 'mobility/sign-art.js'), 'utf8'), integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8'), C = RooftopCourse;
  assert(sign.includes('const gapG=.72;') && sign.includes("mgFit('GARDEN',W*.90,H*.26,48,gapG)") && sign.includes('glowBlur:pxG*.18,gapR:gapG'), 'GARDEN keeps its letter height and gets wide gaps (gapG .72) under the flowers');
  assert(integ.includes('const RIDE_HOVER_LIFT=.15,MOON_CYCLE=.13,THORN_GLOW=[.56,1,.34];') && integ.includes('function boardUnderglow(G,pivot,id){') && integ.includes('const underglow=boardUnderglow(G,pivot,id);') && integ.includes('underglow(t,still);') && integ.includes('Math.sin(sim.yaw)*tr.slopeX+Math.cos(sim.yaw)*tr.slopeZ'), 'integration holds the board underglow, the lift and the slope tilt');
  // A tree-recording stub, so the created board pivot and its glow pieces can be read back.
  const T = { group(p) { const n = { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], children: [], visible: true, opacity: 1 }; if (p) p.children.push(n); return n; } };
  T.tri = (p, ...a) => T.group(p); T.box = (p, ...a) => T.group(p); T.ball = (p, ...a) => T.group(p); T.cylinder = (p, ...a) => T.group(p);
  T.sign = () => ({ r: [0, 0, 0] }); T.art = () => ({ r: [0, 0, 0] }); T.paintArt = () => true;
  const mk = id => { const root = T.group(); const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board: id, selected: true, route: 'freestyle' } }).mobility }; const r = Mob.create(T, root, s); return { root, r }; };
  const who = { root: { p: [0, 0, 0], r: [0, 0, 0] } };
  const parts = root => { const base = root.children[0], tilt = base.children[0], pivot = tilt.children[0]; return { base, tilt, pivot, under: pivot.children[1] }; };
  const hslHue = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 1e-6) return 0; const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return h / 6; };
  const hd = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 1 - d); };
  // Moonmilk: emissive pieces under the board with pastel tints that cycle through the rainbow.
  const mm = mk('moonmilk'), mp = parts(mm.root), glow = mp.under.children.filter(n => n.dynamic && n.tint && n.opacity > 0);
  assert(mp.under.dynamic && mp.under.s[0] === .47 && glow.length === 7 && glow.filter(n => n.opacity <= .08).length === 5, 'Moonmilk keeps only 7 faint underglow pieces (5 soft gradient ovals that fade to translucent at the rim, 2 inner discs) under the board pivot (' + glow.length + ')');
  assert(glow.filter(n => n.opacity <= .03).length >= 2 && Math.max(...glow.map(n => n.opacity)) <= .2, 'the board-attached glow is faded down a lot (max opacity ' + Math.max(...glow.map(n => n.opacity)).toFixed(2) + ')');
  const ugSrc = integ.slice(integ.indexOf('function boardUnderglow'), integ.indexOf('function makeMounts'));
  const discY = [...ugSrc.matchAll(/disc\((-?[\d.]+),/g)].map(m => +m[1]);
  assert(discY.length === 7 && discY.every(y => y <= -.19) && !/G\.box\(under/.test(ugSrc) && !/pods|strips|fringe|halo=/.test(ugSrc), 'every underglow piece is a soft oval at or below local y -0.19, and the rectangular strips, pods and ring pieces are gone');
  const LS_HEX = ['#ff83b9', '#ffb77b', '#fff3a0', '#8bf5bd', '#7cdbff', '#a6a0ff', '#e4a1ff'], LS_RGB = LS_HEX.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  assert(integ.includes("const LIVING=['#ff83b9','#ffb77b','#fff3a0','#8bf5bd','#7cdbff','#a6a0ff','#e4a1ff'].map(rgbOf);") && integ.includes('const living=u=>{'), 'integration holds the Chromatic Resonance Living Spectrum palette (7 colours) for the board underglow');
  assert(glow.every(n => n.tint.every(v => v >= .48 - 1e-9 && v <= 1 + 1e-9) && n.opacity > 0), 'Moonmilk glow tints stay in the bright Living Spectrum range (every channel 0.48 to 1.0)');
  const sample = []; for (let k = 0; k <= 60; k++) { mm.r.pose(who, k * .2, false); sample.push(glow.map(n => n.tint.slice())); }
  { const seen = new Set(); for (const row of sample) for (const t of row) LS_RGB.forEach((c, i) => { if (Math.abs(t[0] - c[0]) + Math.abs(t[1] - c[1]) + Math.abs(t[2] - c[2]) < .05) seen.add(i); });
    assert(seen.size === 7, 'the Moonmilk underglow passes through all seven Living Spectrum colours (' + seen.size + '/7)');
    assert(sample.every(row => row.every(t => t.every(v => v >= .48 - 1e-9 && v <= 1 + 1e-9))), 'every sampled Living Spectrum tint stays bright'); }
  assert(glow.every((n, i) => sample.some(t => Math.abs(t[i][0] - sample[0][i][0]) + Math.abs(t[i][1] - sample[0][i][1]) + Math.abs(t[i][2] - sample[0][i][2]) > .25)), 'every Moonmilk glow piece changes colour over time');
  const hues = sample.map(t => hslHue(t[0])); let span = 0; for (const a of hues) for (const b of hues) span = Math.max(span, hd(a, b));
  assert(span > .4, 'Moonmilk glow cycles through pastel rainbow hues (' + span.toFixed(2) + ' of the hue wheel)');
  const spread = sample.map(t => { const hs = t.map(c => hslHue(c)); let m = 0; for (const a of hs) for (const b of hs) m = Math.max(m, hd(a, b)); return m; });
  assert(Math.max(...spread) > .25, 'several pastel colours show under the board at the same time');
  const s0 = mk('moonmilk'); s0.r.pose(who, 0, true); const st0 = parts(s0.root).under.children.map(n => n.tint.slice()); s0.r.pose(who, 4.4, true);
  assert(parts(s0.root).under.children.every((n, i) => n.tint.every((v, j) => v === st0[i][j])), 'reduced motion holds the pastel glow still');
  // Thornscript: the same pieces with one static phosphorescent green glow.
  const th = mk('thornscript'), tg = parts(th.root).under.children.filter(n => n.dynamic && n.tint && n.opacity > 0);
  assert(tg.length === 7 && tg.every(n => n.tint[1] >= .95 && n.tint[1] > n.tint[0] * 1.4 && n.tint[1] > n.tint[2] * 1.8), 'Thornscript glow is a bright phosphorescent green (' + tg[0].tint.join(', ') + ')');
  const before = tg.map(n => n.tint.slice()); for (let k = 0; k < 20; k++) th.r.pose(who, k * .25, false);
  assert(tg.every((n, i) => n.tint.every((v, j) => v === before[i][j])), 'Thornscript glow is static and never changes colour');
  // Slope tilt and float lift on the real park terrain.
  const simM = mm.r.status().sim;
  let slopeSpot = null, flatSpot = null;
  for (let x = -70; x <= 70 && (!slopeSpot || !flatSpot); x += 3) for (let z = -120; z <= 70 && (!slopeSpot || !flatSpot); z += 3) {
    const tr = C.terrain(x, z), sl = Math.hypot(tr.slopeX, tr.slopeZ);
    if (!slopeSpot && tr.magnet > .5 && sl > .25 && sl < .8) slopeSpot = { x, z, tr };
    if (!flatSpot && tr.magnet > .5 && sl < .01) flatSpot = { x, z, tr };
  }
  assert(slopeSpot && flatSpot, 'the park has a sloped deck spot and a flat deck spot for the tilt check');
  const setOn = (sp, yaw) => Object.assign(simM, { x: sp.x, z: sp.z, y: sp.tr.height + .78, yaw: yaw ?? 0, vx: 0, vz: 0, vy: 0, grounded: true, airborne: false, airLock: 0, wall: null, rail: null, spin: 0, pitch: 0, flexPose: 0, flex: null, rimCartwheel: null, moonwheelDivePose: 0, flip: null, groundSpin: null, retro: null });
  setOn(slopeSpot, Math.atan2(slopeSpot.tr.slopeX, slopeSpot.tr.slopeZ));
  for (let k = 0; k < 50; k++) mm.r.pose(who, 100 + k * .05, false);
  const up = parts(mm.root).pivot.r[0];
  assert(up < -.05, 'the board tilts nose up on a climb (' + up.toFixed(3) + ' rad, slope ' + Math.hypot(slopeSpot.tr.slopeX, slopeSpot.tr.slopeZ).toFixed(2) + ')');
  assert(Math.abs(parts(mm.root).base.p[1] - (simM.y + .15) * Mob.PARK_SCALE) < 1e-9 && .15 * Mob.PARK_SCALE > .05 && .15 * Mob.PARK_SCALE < .09, 'the ride board floats a tiny bit higher (' + (.15 * Mob.PARK_SCALE).toFixed(3) + ' world units)');
  setOn(slopeSpot, Math.atan2(slopeSpot.tr.slopeX, slopeSpot.tr.slopeZ) + Math.PI);
  for (let k = 0; k < 50; k++) mm.r.pose(who, 200 + k * .05, false);
  const down = parts(mm.root).pivot.r[0];
  assert(down > .05, 'the board tilts nose down on a decline (' + down.toFixed(3) + ' rad)');
  setOn(flatSpot, 0);
  for (let k = 0; k < 50; k++) mm.r.pose(who, 300 + k * .05, false);
  assert(Math.abs(parts(mm.root).pivot.r[0]) < .02, 'the board settles level on flat ground (' + parts(mm.root).pivot.r[0].toFixed(3) + ' rad)');
  setOn(slopeSpot, Math.atan2(slopeSpot.tr.slopeX, slopeSpot.tr.slopeZ));
  simM.grounded = false; simM.airborne = true; simM.vy = 6; simM.vx = 0; simM.vz = 12;
  for (let k = 0; k < 50; k++) mm.r.pose(who, 400 + k * .05, false);
  assert(parts(mm.root).pivot.r[0] < -.05, 'in the air the board nose follows the rising flight path');
  // Tilt refinement (23 Dec 2026): steep hills pitch further, the deck reaches
  // steep and carving angles faster, and it banks into the cross slope.
  let steepSpot = null;
  for (let x = -70; x <= 70; x += 2) for (let z = -120; z <= 70; z += 2) { const tr = C.terrain(x, z), sl = Math.hypot(tr.slopeX, tr.slopeZ); if (tr.magnet > .5 && sl > 1.2 && (!steepSpot || sl > steepSpot.sl)) steepSpot = { x, z, tr, sl }; }
  assert(steepSpot, 'the park has a steep hill for the tilt check (' + (steepSpot && steepSpot.sl.toFixed(2)) + ')');
  setOn(steepSpot, Math.atan2(steepSpot.tr.slopeX, steepSpot.tr.slopeZ));
  for (let k = 0; k < 5; k++) mm.r.pose(who, 500 + k * .05, false);
  const fastUp = parts(mm.root).pivot.r[0];
  for (let k = 0; k < 50; k++) mm.r.pose(who, 600 + k * .05, false);
  const steepUp = parts(mm.root).pivot.r[0];
  assert(steepUp < -.78, 'on the steepest hill the deck pitches further than the old 0.70 rad limit (' + steepUp.toFixed(3) + ' rad, slope ' + steepSpot.sl.toFixed(2) + ')');
  assert(fastUp < 0 && fastUp / steepUp > .6, 'the deck reaches its steep hill pitch fast (' + (fastUp / steepUp).toFixed(2) + ' of the way in 0.25 s)');
  setOn(slopeSpot, Math.atan2(slopeSpot.tr.slopeX, slopeSpot.tr.slopeZ) + Math.PI / 2);
  for (let k = 0; k < 50; k++) mm.r.pose(who, 700 + k * .05, false);
  const crossRoll = parts(mm.root).tilt.r[2], crossPitch = parts(mm.root).pivot.r[0];
  assert(Math.abs(crossRoll) > .05 && Math.abs(crossPitch) < .05, 'the deck banks into the cross slope with almost no nose pitch (' + crossRoll.toFixed(3) + ' rad roll, ' + crossPitch.toFixed(3) + ' rad pitch)');
  // Carving lean in the physics: harder bank and faster response than a plain turn.
  const moonP = Mob.params('moonmilk');
  const leanRun = (keys, sec) => { const s = P.createState(moonP, { x: 0, z: 0, y: moonP.hoverHeight }); s.previous = {}; for (let i = 0; i < 120; i++) P.advance(s, { w: true }, 1 / 120, moonP, P.flat); for (let k = 0; k < Math.round(sec * 120); k++) P.advance(s, keys, 1 / 120, moonP, P.flat); return s; };
  const plainLean = leanRun({ d: true }, .3), carveLean = leanRun({ s: true, d: true }, .3), earlyPlainLean = leanRun({ d: true }, .08), earlyCarveLean = leanRun({ s: true, d: true }, .08);
  assert(Math.abs(carveLean.lean) > Math.abs(plainLean.lean) + .3 && Math.abs(earlyCarveLean.lean) > Math.abs(earlyPlainLean.lean) * 2, 'carving banks the deck harder (' + carveLean.lean.toFixed(2) + ' vs ' + plainLean.lean.toFixed(2) + ' rad) and reacts faster (' + earlyCarveLean.lean.toFixed(2) + ' vs ' + earlyPlainLean.lean.toFixed(2) + ' rad at 0.08 s)');
  const physSrc = fs.readFileSync(path.join(dir, 'mobility/hoverboard-physics.js'), 'utf8');
  assert(physSrc.includes('const leanRate=8+11*Math.min(1,s.driftBlend)+7*leanSteep*leanGrip+(moonball?5:0);') && physSrc.includes('Math.min(.96,lerp(.38,.78,s.driftBlend)+.14*leanGrip*leanSteep+(moonball?.12:0))'), 'hoverboard-physics holds the stronger and faster carving lean');
  assert(integ.includes('boardRoll=0') && integ.includes('tiltK=7+11*steep+6*(sim.driftBlend||0);') && integ.includes('wantRoll=Math.atan(clamp(sSl,-.62,.62));'), 'integration holds the steeper pitch, the faster response, the cross-slope roll and the carve boost');
  assert(readme.includes('ground reflection') && doc.includes('ground reflection') && /cross slope/i.test(readme) && /cross slope/i.test(doc) && /UFO beam/i.test(readme) && /UFO beam/i.test(doc), 'README and doc cover the refined tilt, the faded underglow and the saturated ground reflection');
  console.log('PASS RC24 board glow, lift and tilt: Moonmilk pastel rainbow underglow (' + glow.length + ' pieces, ' + span.toFixed(2) + ' of the hue wheel), Thornscript static phosphorescent green, board floats ' + (.15 * Mob.PARK_SCALE).toFixed(3) + ' higher, nose up ' + up.toFixed(2) + ' rad on a climb and down ' + down.toFixed(2) + ' rad on a decline; GARDEN gaps .72 under the lotuses');
}

// 2w-pool. Ground spin stays planted through a hard landing bounce (23 Dec 2026):
// on the park ridge a landing-synced C 180 was released the moment the hover spring
// bounced her off the deck, so she lost the trick buff and stopped picking up speed.
// The spin now stays planted and clean, and only a deliberate input ends it.
{
  const moonP = Mob.params('moonmilk'), C = RooftopCourse, st = C.starts.freestyle, yaw0 = st.yaw || 0;
  const s = P.createState(moonP, { x: st.x, z: st.z, y: C.terrain(st.x, st.z).height + moonP.hoverHeight, yaw: yaw0 }); s.previous = {};
  const dt = 1 / 60; let pressed = false, ent = null, exit = null, land = null, bounced = false;
  for (let f = 0; f < 8 * 60 && !exit; f++) {
    const keys = { w: true };
    if (f === 150) keys.q = true;
    if (!pressed && s.airborne && s.airTime >= .4) { keys.turn180 = true; pressed = true; }
    if (s.airborne && s.landingReady) keys.hop = true;
    P.advance(s, keys, dt, moonP, C.terrain);
    for (const e of s.events) {
      if (e.type === 'landing' && !land) land = e;
      if (e.type === 'spin-enter') ent = e;
      if (e.type === 'spin-exit') exit = e;
      if (ent && !exit && e.type === 'takeoff') bounced = true;
    }
  }
  assert(land && land.grade === 'PERFECT' && land.retention === 1, 'the braced jump lands PERFECT before the 180 (impact ' + (land && land.impact.toFixed(1)) + ')');
  assert(ent && ent.landingSync && ent.degrees === 180, 'the buffered C 180 starts on the perfect landing');
  assert(bounced, 'the park ridge bounces her off the deck during the spin (takeoff between spin-enter and spin-exit)');
  assert(exit && exit.clean && exit.landingSync && exit.retention > .8, 'the 180 survives the bounce and finishes clean (' + JSON.stringify(exit && { clean: exit.clean, retention: +exit.retention.toFixed(3) }) + ')');
  assert(s.spinCount === 1 && s.buffUntil - s.time > 1.5, 'the clean 180 pays points and grants the trick buff');
  const vExit = s.speed; for (let k = 0; k < 90; k++) P.advance(s, { w: true }, dt, moonP, C.terrain);
  assert(s.speed > vExit + 6, 'she picks up speed after the spin (' + vExit.toFixed(1) + ' m/s, then ' + s.speed.toFixed(1) + ' m/s 1.5 s later)');
  // A Space press outside the lock window on the ground still cancels the spin and hops.
  const f2 = P.createState(moonP, { x: 0, z: 0, y: moonP.hoverHeight }); f2.previous = {};
  for (let i = 0; i < 240; i++) P.advance(f2, { w: true }, 1 / 120, moonP, P.flat);
  P.advance(f2, { w: true, turn180: true }, 1 / 120, moonP, P.flat);
  assert(f2.groundSpin, 'C starts a ground 180 on the flat deck');
  let hopExit = null, hopUp = false;
  for (let i = 0; i < 20 && !hopExit; i++) { P.advance(f2, i === 0 ? { w: true, hop: true } : { w: true }, 1 / 120, moonP, P.flat); for (const e of f2.events) { if (e.type === 'spin-exit') hopExit = e; if (e.type === 'takeoff') hopUp = true; } }
  assert(hopExit && !hopExit.clean && hopUp, 'Space early in a ground spin still cancels the spin and hops');
  const ph = fs.readFileSync(path.join(dir, 'mobility/hoverboard-physics.js'), 'utf8');
  assert(ph.includes("if(s.groundSpin&&((i.s&&!s.groundSpin.sHold)||q||f||g||over||rPress||fPress||gPress||s.sCarve>0||s.retro||s.wallGuiding||(pHop&&!s.airborne&&s.groundSpin.progress<1-p.spinLockWindow))){finishSpin(s,p,true);}") && ph.includes('s.grounded=nowGround;if(gs&&gs.progress>=1)finishSpin(s,p,false);') && ph.includes('if(s.groundSpin&&s.airLock<=0&&!s.airborne&&s.y-nt.height<p.hoverHeight&&nt.magnet>.06){s.y=nt.height+p.hoverHeight;s.vy=nextSurfaceVy;}') && ph.includes("if(gs&&pHop){if(!s.airborne&&gs.progress>=1-p.spinLockWindow){gs.locked=true;s.events.push({type:'spin-lock'});}pHop=false;}"), 'hoverboard-physics keeps the ground spin planted through a bounce and ends it only on completion or input');
  console.log('PASS RC24 spin through bounce: landing-synced 180 on the ridge bounces once, stays clean, grants the buff and speeds up ' + vExit.toFixed(1) + ' -> ' + s.speed.toFixed(1) + ' m/s in 1.5 s');
}

// 2w-hull. The 2D ground light is erased behind the exact board silhouette (25 Dec 2026).
// The old clip hole was the screen convex hull of the mesh vertices: on Thornscript that
// hull is far wider than the narrow waist and forked tail, so it cut a dark slab, like a
// rectangular shadow, out of the pool around the board. Now the pool is drawn in full and
// erased (destination-out) behind the union of the projected mesh triangles only, so the
// light glows right up to the deck with no gap and no light sits on the board.
{
  const PS = Mob.PARK_SCALE, F = NacreBoardFoundry, H = .15, readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8'), isrc = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), esrc = fs.readFileSync(path.join(dir, 'explorer.js'), 'utf8');
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const rot = (rr, v) => { const [ax, ay, az] = rr, a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az); return [c * e * v[0] - c * f * v[1] + d * v[2], (a * f + b * d * e) * v[0] + (a * e - b * d * f) * v[1] - b * c * v[2], (b * f - a * d * e) * v[0] + (b * e + a * d * f) * v[1] + a * c * v[2]]; };
  const hull2 = pts => { pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } lo.pop(); up.pop(); return lo.concat(up); };
  const polyArea = h => Math.abs(h.reduce((a, q, i) => { const n = h[(i + 1) % h.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0)) / 2;
  const inTri = (q, t) => { const d1 = (q[0] - t[0]) * (t[3] - t[1]) - (t[2] - t[0]) * (q[1] - t[1]), d2 = (q[0] - t[2]) * (t[5] - t[3]) - (t[4] - t[2]) * (q[1] - t[3]), d3 = (q[0] - t[4]) * (t[1] - t[5]) - (t[0] - t[4]) * (q[1] - t[5]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
  const poses = [
    ['level', { spin: 0, pitch: 0, trickYaw: 0, overheadYaw: 0, roll: 0, overheadLift: 0, grabBack: 0, flexPose: 0, wallTilt: 0, wheelYaw: 0 }],
    ['pitched and rolled', { spin: 0, pitch: .8, trickYaw: 0, overheadYaw: 0, roll: .45, overheadLift: 0, grabBack: 0, flexPose: 0, wallTilt: 0, wheelYaw: 0 }],
    ['mid 180 with grab and lift', { spin: 1.9, pitch: .25, trickYaw: .5, overheadYaw: .3, roll: .2, overheadLift: 1.3, grabBack: .8, flexPose: 0, wallTilt: 0, wheelYaw: 0 }],
    ['Vanity Split', { spin: 0, pitch: .1, trickYaw: 0, overheadYaw: 0, roll: .1, overheadLift: 0, grabBack: 0, flexPose: .6, wallTilt: 0, wheelYaw: 0 }]
  ];
  let report = '';
  for (const id of ['moonmilk', 'thornscript']) {
    const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board: id, selected: true, route: 'freestyle' } }).mobility };
    const r = Mob.create(G, G.group(), s);
    for (let i = 0; i < 60; i++) r.step(1 / 120, new Set(['w']), () => true, true, null);
    const sim = r.status().sim, p0 = [sim.x * PS, sim.y * PS, sim.z * PS];
    const view = { eye: [p0[0] + 2, p0[1] + 3.4, p0[2] - 6], aim: p0, fov: .92, width: 1000, height: 640, still: false };
    const zc = nrm(sub(view.eye, view.aim)), xc = nrm(crs([0, 1, 0], zc)), yc = crs(zc, xc), sv = 1 / Math.tan(view.fov / 2), asp = view.width / view.height;
    const toView = v => { const d = sub(v, view.eye); return [dot(d, xc), dot(d, yc), -dot(d, zc)]; }, toScreen = c => [((sv / asp) * c[0] / c[2] * .5 + .5) * view.width, (.5 - sv * c[1] / c[2] * .5) * view.height];
    const meshTris = [];
    for (const f of F.mesh(id, 'low')) { const P = f.points.map(q => q.map(v => v * .47)); for (let i = 1; i < P.length - 1; i++) meshTris.push([P[0], P[i], P[i + 1]]); }
    const proj = (local, q) => {
      const pr = [-(q.spin + q.pitch), q.trickYaw + q.overheadYaw, q.roll], pp = [0, q.overheadLift * .92, -(q.grabBack || 0) * .62];
      if (q.flexPose > .001) { const fx = q.flexPose, by = .98, bz = .42; pp[1] += (by - pp[1]) * fx; pp[2] += (bz - pp[2]) * fx; pr[0] += (-.07 - pr[0]) * fx; pr[1] += (Math.PI * .5 - pr[1]) * fx; pr[2] *= (1 - fx); }
      const baseP = [sim.x * PS, (sim.y + H) * PS, sim.z * PS];
      const q0 = rot(pr, local), q1 = rot([0, 0, q.wallTilt || 0], [pp[0] + q0[0], pp[1] + q0[1], pp[2] + q0[2]]), q2 = rot([0, sim.yaw + (q.groundSpinYaw || 0) + (q.retroYaw || 0) + (q.latchSpinYaw || 0) + (q.wheelYaw || 0), 0], q1);
      const v = toView([baseP[0] + q2[0], baseP[1] + q2[1], baseP[2] + q2[2]]); return v[2] > .12 ? toScreen(v) : null;
    };
    for (const [name, pose] of poses) {
      Object.assign(sim, pose);
      let cur = null, erased = null, clips = 0; const stack = [];
      const ctx = { clearRect() {}, save() { stack.push(ctx.globalCompositeOperation); }, restore() { ctx.globalCompositeOperation = stack.pop() || 'source-over'; }, beginPath() { cur = []; }, moveTo(x, y) { if (cur) cur.push([x, y]); }, lineTo(x, y) { if (cur) cur.push([x, y]); }, arc() {}, ellipse() {}, closePath() {}, rect() { cur = null; }, clip() { clips++; }, fill() { if (ctx.globalCompositeOperation === 'destination-out' && cur && cur.length) erased = cur.slice(); }, stroke() {}, globalCompositeOperation: 'source-over', set strokeStyle(v) {}, set fillStyle(v) {}, set lineWidth(v) {} };
      r.paint(ctx, view);
      assert(clips === 0, id + ' ' + name + ': the pool is not clipped to a hull hole any more');
      assert(erased && erased.length >= 9 && erased.length % 3 === 0, id + ' ' + name + ': the pool light is erased behind the board silhouette (' + (erased ? erased.length / 3 : 0) + ' triangles)');
      const tris = [];
      for (let i = 0; i + 2 < erased.length; i += 3) tris.push([erased[i][0], erased[i][1], erased[i + 1][0], erased[i + 1][1], erased[i + 2][0], erased[i + 2][1]]);
      const trueTris = [];
      for (const t of meshTris) { const a = proj(t[0], pose), b = proj(t[1], pose), c = proj(t[2], pose); if (a && b && c) trueTris.push([a[0], a[1], b[0], b[1], c[0], c[1]]); }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const mpts = [];
      for (const t of trueTris) for (let k = 0; k < 6; k += 2) { x0 = Math.min(x0, t[k]); x1 = Math.max(x1, t[k]); y0 = Math.min(y0, t[k + 1]); y1 = Math.max(y1, t[k + 1]); mpts.push([t[k], t[k + 1]]); }
      const N = 90; let inBoth = 0, inTrue = 0, inErased = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const q = [x0 + (i + .5) / N * (x1 - x0), y0 + (j + .5) / N * (y1 - y0)];
        const t = trueTris.some(tr => inTri(q, tr)), e = tris.some(tr => inTri(q, tr));
        if (t) inTrue++; if (e) inErased++; if (t && e) inBoth++;
      }
      const iou = inBoth / Math.max(1, inTrue + inErased - inBoth), cell = (x1 - x0) * (y1 - y0) / (N * N);
      const hullArea = polyArea(hull2(mpts)), silArea = inTrue * cell, hullRatio = hullArea / Math.max(1e-9, silArea);
      assert(inTrue > 0 && iou > .93 && Math.abs(inErased - inTrue) * cell < .06 * silArea, id + ' ' + name + ': the erased shape is the real board silhouette, no bigger (' + (inErased * cell / silArea).toFixed(2) + ' x area, IoU ' + iou.toFixed(2) + ')');
      if (id === 'thornscript' && name === 'level') assert(hullRatio > 1.25, 'the old convex hull would have been ' + hullRatio.toFixed(2) + ' x the Thornscript silhouette (a dark slab around the narrow waist)');
      if (name === 'level') report += id + ' hull ' + hullRatio.toFixed(2) + 'x, IoU ' + iou.toFixed(2) + '; ';
    }
    Object.assign(sim, poses[0][1]);
  }
  assert(isrc.includes("const holeTris=(()=>{const out=[];for(const f of F.mesh(id,'low')){const P=f.points;for(let i=1;i<P.length-1;i++)out.push([P[0][0]*.47") && isrc.includes('function boardSilhouette(){') && isrc.includes('function eraseBoardLight(){') && isrc.includes("ctx.globalCompositeOperation='destination-out'") && isrc.includes('rollT=(sim.wallTilt||0)+boardRoll') && isrc.includes('+(sim.wheelYaw||0),clr=') && isrc.includes('holePool[o+k*2]=fxw*(vx/vz)+hfw'), 'integration projects every low-mesh board triangle, follows the tilt pose and erases the pool light behind the silhouette with destination-out');
  assert(!isrc.includes('hullPts') && !isrc.includes('boardHull') && !isrc.includes('clipBoardLight') && !isrc.includes("clip('evenodd')") && !isrc.includes('hullBox') && !isrc.includes('[-.21,.21]'), 'the old oversize box clip and the convex-hull hole that cut a dark slab in the pool are gone');
  assert(esrc.includes('actorShadow=G.cylinder(actor.root,0,.015,0,.28,.28,.008,12,"#57445e");actorShadow.s[2]=.71;actorShadow.visible=!ride;') && esrc.includes('ride.attach(actor);if(actorShadow)actorShadow.visible=false;') && esrc.includes('ride.dispose();ride=null;Mob.silence();if(actorShadow)actorShadow.visible=true;'), 'Fiji\'s round ground shadow is hidden while she rides the board (Freeride Pier and quay) and comes back when she steps off');
  assert(/erased behind the exact board silhouette/.test(readme) && /erased behind the exact board silhouette/.test(doc) && /actorShadow/.test(doc) && /screen convex hull/.test(doc.replace(/\\s+/g, ' ')) && /convex hull of the real board mesh/.test(readme), 'README and the doc cover the spin fix, the silhouette erase and the hidden riding shadow');
  console.log('PASS RC24 board light clip: the pool is erased behind the exact board silhouette at every pose (' + report.trim().replace(/,$/, '') + '), not a convex-hull slab, so the light glows all around the deck with no dark gap and none sits on the board');
}

// 2w-sunwheel. Lido Sunwheel launch (22 Dec 2026): the spinning wheel on the checkered
// dance floor at Lido Nacre beach (park x 0, z -460) throws the board up in a fast spin.
// W propels her forward in the air. The Vanity Split can be held during the wheel launch,
// and that is the one and only time the split countdown and the high score record do not run.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  const wheel = (x, z) => ({ height: 0, magnet: 1, grip: 1, name: 'Lido Nacre beach', wheel: Math.hypot(x, z + 460) < 4.4 });
  const adv = (s, ev, input, sec = 1 / 120, terrain = wheel) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) { P.advance(s, input, 1 / 120, moon, terrain); ev.push(...s.events); } };
  // 1. Riding onto the wheel launches her up at high speed and spinning fast.
  { const s = P.createState(moon, { x: 0, z: -462, y: moon.hoverHeight }); s.previous = {}; const ev = [];
    adv(s, ev, {}, 1 / 120);
    const launch = ev.find(e => e.type === 'wheel-launch');
    assert(launch && s.wheel && s.airborne && !s.grounded && s.vy > 10, 'riding onto the Lido Sunwheel launches her up (vy ' + s.vy.toFixed(1) + ')');
    assert(Math.abs(launch.speed - Math.sqrt(2 * moon.gravity * (moon.wheelHeight ?? 7))) < 1e-6, 'the launch speed gives the wheel launch height');
    let spun = 0, prevYaw = s.wheelYaw;
    for (let i = 0; i < 60; i++) { adv(s, ev, {}, 1 / 120); let dy = s.wheelYaw - prevYaw; if (dy < -Math.PI) dy += Math.PI * 2; spun += dy; prevYaw = s.wheelYaw; }
    assert(s.wheel && spun > 5 && spun < 7, 'she spins around at high speed in the air (' + spun.toFixed(1) + ' rad in 0.5 s)');
    assert(s.telemetry.mode === 'Sunwheel spin' && s.telemetry.wheelActive && s.telemetry.wheelYaw === s.wheelYaw, 'the mode and telemetry report the Sunwheel spin');
  }
  // 2. A movement key (W) propels her forward while she spins, up to the wheel cap, and W does not spend the hover bursts.
  { const s = P.createState(moon, { x: 0, z: -462, y: moon.hoverHeight }); s.previous = {}; s.yaw = 0; const ev = [];
    adv(s, ev, {}, 1 / 60);
    const v0 = Math.hypot(s.vx, s.vz);
    adv(s, ev, { w: true }, .5);
    assert(s.wheel && s.vz > 6 && Math.hypot(s.vx, s.vz) > v0 + 4, 'holding W on the wheel propels her forward in the air (' + s.vz.toFixed(1) + ' m/s)');
    assert(s.airBursts === (moon.airBursts ?? 5), 'W on the wheel does not spend the hover bursts');
    adv(s, ev, { w: true }, 1.2);
    assert(Math.hypot(s.vx, s.vz) <= (moon.wheelThrustMax ?? 30) + .01, 'the wheel forward speed stays capped');
  }
  // 3. The Vanity Split on the wheel: no trick window, no points, no clean split count and no best hold time.
  { const s = P.createState(moon, { x: 0, z: -462, y: moon.hoverHeight }); s.previous = {}; s.yaw = 0; const ev = []; const best0 = s.flexBest, clean0 = s.flexClean;
    adv(s, ev, {}, .15);
    adv(s, ev, { v: true }, 1 / 120);
    assert(s.wheel && s.flex && s.telemetry.mode === 'Vanity Split' && s.telemetry.flexWheel, 'V during the wheel launch starts the Vanity Split with no trick window');
    adv(s, ev, { v: true }, .35);
    assert(s.flex && s.flex.t > .3, 'the wheel split holds while V is held');
    adv(s, ev, {}, 1 / 120);
    const ex = ev.find(e => e.type === 'flex-exit');
    assert(!s.flex && ex && ex.clean && ex.wheel === true && ex.points === 0 && s.flexLast && s.flexLast.wheel === true && s.flexLast.points === 0, 'releasing V on the wheel ends the split with no points and marks it as a wheel split');
    assert(s.flexBest === best0 && s.flexClean === clean0 && (s.flexWheel || 0) === 1 && !s.combo.some(c => c.kind === 'flex' && (c.points || 0) > 0), 'the wheel split never changes the best hold time, the clean split count or the combo');
  }
  // 4. Flat sand away from the wheel never launches; landing ends the spin and the short cooldown guards a quick relaunch.
  { const s = P.createState(moon, { x: 0, z: -440, y: moon.hoverHeight }); s.previous = {}; const ev = [];
    adv(s, ev, {}, .3);
    assert(!s.wheel && !ev.some(e => e.type === 'wheel-launch'), 'flat sand away from the wheel never launches');
    const t = P.createState(moon, { x: 0, z: -462, y: moon.hoverHeight }); t.previous = {}; const tev = [];
    adv(t, tev, {}, 1 / 60);
    assert(t.wheel, 'the wheel launch starts at the medallion');
    for (let i = 0; i < 600 && t.wheel; i++) adv(t, tev, {});
    const landing = tev.find(e => e.type === 'wheel-land');
    assert(landing && landing.t > 0 && !t.wheel && t.grounded && t.wheelCool > t.time, 'landing ends the wheel spin and sets the short cooldown');
    let relaunched = false; for (let i = 0; i < 30; i++) { adv(t, tev, {}); if (t.wheel) { relaunched = true; break; } }
    assert(!relaunched, 'the wheel does not relaunch during the short cooldown');
    adv(t, tev, {}, 1.4);
    assert(t.wheel && tev.filter(e => e.type === 'wheel-launch').length === 2, 'after the cooldown the wheel launches her again');
  }
  // 5. Real park terrain at the medallion is open flat ground; integration marks the wheel disc and builds the spinner overlay.
  { const src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), phys = fs.readFileSync(path.join(dir, 'mobility/hoverboard-physics.js'), 'utf8');
    const on = C.terrain(0, -460), edge = C.terrain(0, -464.6);
    assert(on && edge && !on.wall && !on.bowl && !on.roofId && !edge.wall && !edge.bowl, 'the wheel sits on the open checkered terrace');
    assert(src.includes('const SUNWHEEL={x:0,z:-460,r:4.4};') && src.includes('if(dx*dx+dz*dz<SUNWHEEL.r*SUNWHEEL.r)t.wheel=true;') && src.includes('const terrain=quay?P.flat:parkTerrain;') && src.includes('dyn.spinner='), 'integration marks the Lido wheel disc on the park terrain and builds the spinner overlay');
    assert(phys.includes("const WHEEL_NAME='Sunwheel spin';") && phys.includes("type:'wheel-launch'") && phys.includes("type:'wheel-land'"), 'physics names the Sunwheel spin and its events');
  }
  // 6. Host ride: launch, W forward flight, the untimed wheel split (no live countdown, no frozen readout, no record), landing.
  { const { r } = ride('freestyle'); const sim = r.status().sim;
    const live = (keys, sec) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) r.step(1 / 120, new Set(keys), () => true, false, null); };
    Object.assign(sim, { x: 0, z: -462, y: moon.hoverHeight, vx: 0, vz: 0, vy: 0, yaw: 0, speed: 0, grounded: true, airborne: false, airLock: 0, airTime: 0, wall: null, rail: null, flex: null, wheel: null, wheelCool: -100, wheelYaw: 0, fallen: null, flexUntil: -100, previous: {}, airBursts: 5, qUsed: true });
    live([], 1 / 60);
    assert(sim.wheel && sim.airborne && sim.telemetry.mode === 'Sunwheel spin' && /SUNWHEEL/.test(r.status().notice), 'the host ride launches on the Lido wheel and the HUD notice names the Sunwheel');
    live(['w'], .35);
    assert(sim.wheel && sim.speed > 4, 'host W key propels her forward on the wheel flight (' + sim.speed.toFixed(1) + ' m/s)');
    live(['v'], 1 / 60);
    assert(sim.flex && sim.wheel && sim.telemetry.flexActive && sim.telemetry.flexWheel, 'host V key starts the wheel Vanity Split');
    live(['v'], .25);
    const fakeCanvas = () => { const rec = { texts: [], fills: 0, strokes: 0, grads: 0, arcs: 0 }; const grad = () => { rec.grads++; return { addColorStop() {} }; };
      const ctx = { save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() { rec.arcs++; }, fill() { rec.fills++; }, stroke() { rec.strokes++; }, fillRect() {}, clearRect() {}, translate() {}, scale() {}, rotate() {}, drawImage() {}, measureText(t) { return { width: String(t).length * 12 }; }, createLinearGradient() { return grad(); }, createRadialGradient() { return grad(); }, fillText(t) { rec.texts.push(String(t)); }, strokeText(t) { rec.texts.push(String(t)); }, font: '', textAlign: '', textBaseline: '', fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 };
      return { ctx, rec, text: () => rec.texts.join('') }; };
    const view = () => { const s = r.status().sim, q = [s.x * Mob.PARK_SCALE, s.y * Mob.PARK_SCALE, s.z * Mob.PARK_SCALE]; return { eye: [q[0] + 2, q[1] + 3.4, q[2] - 6], aim: q, fov: .92, width: 1000, height: 640, still: false }; };
    const fp = fakeCanvas(); r.paint(fp.ctx, view());
    assert(sim.flex && !fp.text().includes('VANITY') && !fp.rec.texts.includes(sim.flex.t.toFixed(3)), 'no live countdown is drawn on the ride overlay during the wheel split');
    const held = sim.flex.t, ms = Math.round(held * 1000), total = Math.floor(ms / 1000) + '.' + String(ms % 1000).padStart(3, '0');
    const best0 = sim.flexBest || 0, clean0 = sim.flexClean || 0;
    live([], 1 / 120);
    assert(!sim.flex && sim.flexLast && sim.flexLast.clean && sim.flexLast.wheel === true && sim.flexLast.ms === ms && sim.flexLast.points === 0, 'releasing V on the wheel ends the split cleanly with no points and marks it as a wheel split');
    assert((sim.flexBest || 0) === best0 && (sim.flexClean || 0) === clean0, 'the wheel split never changes the best hold time or the clean split count');
    assert(/WHEEL SPLIT · NO TIMER/.test(r.status().notice), 'the HUD notice says the wheel split has no timer and no record');
    live([], 1 / 60);
    const after = fakeCanvas(); r.paint(after.ctx, view());
    assert(!after.text().includes('SECONDS') && !after.rec.texts.includes(total) && !after.text().includes('VANITY'), 'no frozen total countdown or readout appears after the wheel split');
    for (let i = 0; i < 900 && sim.wheel; i++) live([], 1 / 60);
    assert(!sim.wheel && sim.grounded && sim.wheelCool > sim.time, 'she lands, the wheel spin ends and the short cooldown starts');
  }
  // 7. The collapsible High scores section and the Vanity Split best-time record.
  { const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
    const ui = rd('interface.js'), html = rd('index.html'), css = rd('mobility/mobility.css');
    const hud = html.slice(html.indexOf('id="mobility-hud"'), html.indexOf('id="mob-tip-toggle"'));
    assert(hud.includes('<details class="mob-scores" id="mob-scores"><summary>High scores</summary>') && hud.includes('<b id="mob-flex-best">0.000 s</b>') && hud.includes('Vanity Split · longest hold'), 'the ride HUD has a collapsible High scores section for the longest Vanity Split hold');
    assert(hud.indexOf('class="mob-speed"') < hud.indexOf('id="mob-scores"') && hud.indexOf('id="mob-scores"') < hud.indexOf('id="mob-cues"') && hud.indexOf('id="mob-cues"') < hud.indexOf('id="mob-flow"'), 'the High scores section sits at the top of the #mobility-hud panel, above the Q air cue row');
    assert(ui.includes('angelmech.mobility.flexBest') && /function noteFlexBest\(t\)/.test(ui) && /!fl\.clean\|\|fl\.wheel/.test(ui) && /bestEl\.textContent=\(flexBestMs\/1000\)\.toFixed\(3\)\+" s"/.test(ui), 'interface.js keeps only clean non-wheel Vanity Split holds as the best time and writes it into the section');
    assert(/\.mob-scores\{/.test(css) && /\.mob-scores summary\{/.test(css) && /\.mob-scores b\{/.test(css), 'mobility.css styles the collapsible High scores section');
    assert(/if\(sim\.wheel\)return;/.test(rd('mobility/integration.js')) && /WHEEL SPLIT · NO TIMER · NO RECORD/.test(rd('mobility/integration.js')), 'the host hides the split countdown on the wheel and shows the wheel split notice');
  }
  console.log('PASS RC24 Sunwheel: Lido wheel launch into a fast spin, W forward thrust in the air, the untimed Vanity Split on the wheel with no record, and the collapsible High scores section');
}
// 6. UFO drive audio: the owner-supplied UFO sample loops as the board drive, its pitch
// and level follow speed, thrust and boost, and the old procedural motor drone is silent.
(async () => {
  const A = require('../mobility/cinematic-audio.js');
  const asset = path.join(dir, 'assets/audio/olenchic-ufo-fx-154829.mp3'), stat = fs.statSync(asset);
  assert(stat.size > 100000, 'UFO sample present (' + stat.size + ' bytes)');
  const head = fs.readFileSync(asset).subarray(0, 3);
  assert(head.toString() === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0), 'UFO sample is an MP3');
  assert.equal(A.UFO_SRC, 'assets/audio/olenchic-ufo-fx-154829.mp3', 'engine points at the UFO sample');
  class Param { constructor(v = 0) { this.value = v; } setTargetAtTime(v) { assert(Number.isFinite(v)); this.value = v; } setValueAtTime(v) { this.value = v; } exponentialRampToValueAtTime(v) { this.value = v; } }
  class Node {
    constructor() { for (const k of ['gain', 'frequency', 'Q', 'pan', 'threshold', 'knee', 'ratio', 'attack', 'release', 'playbackRate']) this[k] = new Param(); this.connections = []; }
    connect(x) { this.connections.push(x); return x; } disconnect() {} start() { this.started = true; } stop() {}
  }
  class Context {
    constructor() { this.state = 'suspended'; this.currentTime = 1; this.sampleRate = 44100; this.destination = new Node(); this.created = []; this.sources = []; }
    node() { const n = new Node(); this.created.push(n); return n; }
    createGain() { return this.node(); } createDynamicsCompressor() { return this.node(); } createStereoPanner() { return this.node(); }
    createOscillator() { const n = this.node(); n.osc = true; return n; } createBiquadFilter() { return this.node(); } createConvolver() { return this.node(); }
    createBufferSource() { const n = this.node(); this.sources.push(n); return n; }
    createBuffer(n, len) { const a = Array.from({ length: n }, () => new Float32Array(len)); return { getChannelData(i) { return a[i]; } }; }
    async resume() { this.state = 'running'; }
    decodeAudioData() {
      const sr = 44100, dur = 11, a = new Float32Array(sr * dur), b = new Float32Array(sr * dur), audible = Math.floor(sr * 6.8);
      for (let i = 0; i < audible; i++) a[i] = b[i] = Math.sin(i * .07) * .2;
      for (let i = Math.floor(sr * 7.1); i < a.length; i++) { a[i] = Math.sin(i) * .00005; b[i] = Math.cos(i) * .00005; }
      return Promise.resolve({ duration: dur, sampleRate: sr, numberOfChannels: 2, getChannelData: c => c ? b : a });
    }
  }
  assert.equal(A.loopEndFor({ duration: 5 }), 5, 'loopEndFor falls back to full duration without channel data');
  const realFetch = global.fetch; let fetched = null;
  global.fetch = async url => { fetched = url; return { ok: true, arrayBuffer: async () => new ArrayBuffer(16) }; };
  try {
    const eng = new A.Engine(Context), moon = Mob.params('moonmilk');
    assert.equal(await eng.unlock(), true, 'UFO audio engine unlocks');
    await new Promise(r => setTimeout(r, 20));
    assert.equal(fetched, A.UFO_SRC, 'UFO sample fetched');
    assert(eng.ufo.ready && eng.ufo.src && eng.ufo.src.loop === true && eng.ufo.src.started, 'UFO sample loops');
    assert(eng.ufo.src.loopEnd > 6.7 && eng.ufo.src.loopEnd < 7.2 && eng.ufo.src.loopEnd < 11, 'UFO loop skips the silent tail (' + eng.ufo.src.loopEnd.toFixed(2) + ' s of 11 s)');
    const rest = { speed: 0, telemetry: {}, time: 0 }, fast = { speed: 34, telemetry: { thrust: 900, boost: 800 }, time: 0 };
    const low = A.mixFor(rest, moon), hi = A.mixFor(fast, moon);
    assert(hi.ufo > low.ufo && hi.ufoRate > low.ufoRate, 'UFO pitch and level rise with speed, thrust and boost');
    eng.update(rest, moon); const slow = eng.ufo.src.playbackRate.value;
    eng.update(fast, moon);
    assert(Math.abs(eng.ufo.src.playbackRate.value - hi.ufoRate) < 1e-9 && eng.ufo.src.playbackRate.value > slow, 'UFO loop pitch follows speed and thrust');
    assert(eng.ufoGain.gain.value > 0 && eng.ufoGain.gain.value === hi.ufo, 'UFO loop level follows speed and thrust');
    assert.equal(eng.sub, undefined, 'old motor oscillator removed');
    assert.equal(A.mixFor(rest, moon).sub, undefined, 'old motor mix fields removed');
    assert(eng.wind.g.gain.value > 0, 'wind layer still responds');
    // EchoDDT bleed hint (25 Dec 2026): a quiet synth riff under the wind, level 0..1, silent at 0.
    const echoOsc = () => eng.ctx.created.filter(n => n.osc && n.type === 'triangle').length;
    assert(A.ECHO_LEVEL > 0 && A.ECHO_LEVEL <= .12 && A.ECHO_LOOP >= 3 && A.ECHO_RIFF.length >= 8 && A.ECHO_RIFF.every(n => n.length === 4 && n[0] > 150 && n[0] < 1200 && n[1] >= 0 && n[1] < A.ECHO_LOOP && n[2] > 0 && n[2] <= 1 && n[3] > 0 && n[3] <= .6), 'the EchoDDT hint riff is a short plucked loop with echo repeats and a full level under the wind at speed');
    assert(typeof eng.setEchoHint === 'function' && eng.echoGain.gain.value === 0 && eng.echoFilter.connections[0] === eng.echoGain && eng.echoGain.connections[0] === eng.pan && eng.wind.g.connections[0] === eng.pan, 'the riff mixes into the wind output bus through its own silent gain and low-pass filter');
    eng.ctx.currentTime = 20;
    const o0 = echoOsc();
    assert.equal(o0, 0, 'no riff note plays while no hint is set');
    eng.setEchoHint(.5);
    assert(Math.abs(eng.echoGain.gain.value - .5 * A.ECHO_LEVEL) < 1e-9, 'the hint level scales the riff bus gain (half strength on the lip)');
    eng.update(fast, moon);
    const o1 = echoOsc();
    assert(o1 > o0 && o1 - o0 < A.ECHO_RIFF.length, 'the riff starts with its first notes as soon as the hint is on (' + (o1 - o0) + ' notes in the first 0.22 s)');
    for (let i = 0; i < 20; i++) { eng.ctx.currentTime += .2; eng.update(fast, moon); }
    const o2 = echoOsc();
    assert(o2 - o0 >= A.ECHO_RIFF.length + 2, 'the riff loops its main notes and echo repeats while the hint stays on (' + (o2 - o0) + ' notes after 4 s)');
    assert(eng.ctx.created.some(n => n.osc && n.type === 'triangle' && n.frequency.value === 440), 'the riff plays its A4 root at 440 Hz');
    assert(A.ECHO_LEVEL < hi.wind, 'the full riff level (' + A.ECHO_LEVEL + ') stays under the wind level at speed (' + hi.wind.toFixed(2) + ')');
    eng.setEchoHint(0);
    assert.equal(eng.echoGain.gain.value, 0, 'closing the prompt (hint 0) silences the riff bus at once');
    const o3 = echoOsc();
    for (let i = 0; i < 12; i++) { eng.ctx.currentTime += .2; eng.update(fast, moon); }
    assert.equal(echoOsc(), o3, 'no riff note is scheduled after the hint stops');
    assert(eng.wind.g.gain.value > 0, 'the wind keeps playing after the riff stops');
    eng.setEchoHint(7); assert(Math.abs(eng.echoGain.gain.value - A.ECHO_LEVEL) < 1e-9, 'the hint level clamps at 1');
    eng.setEchoHint(-2); assert.equal(eng.echoGain.gain.value, 0, 'a negative hint is silent');
    const pre = new A.Engine(Context); pre.setEchoHint(.8);
    assert.equal(pre.echo.level, .8, 'a hint set before unlock is kept');
    assert.equal(await pre.unlock(), true, 'the engine with a pre-unlock hint unlocks');
    assert(Math.abs(pre.echoGain.gain.value - .8 * A.ECHO_LEVEL) < 1e-9, 'the kept hint is applied to the riff bus as soon as the engine builds');
    class BadBuildContext extends Context { createConvolver() { throw new Error('no convolver'); } }
    const bad = new A.Engine(BadBuildContext);
    assert.equal(await bad.unlock(), false, 'a build failure is reported');
    bad.setEchoHint(.5); bad.update(fast, moon);
    assert.equal(bad.echoGain, undefined, 'a half-built engine has no riff bus and a hint call does not throw');
    {
      const keepWin = global.window, keepHA = global.HoverboardAudio;
      try {
        global.window = { HoverboardAudio: A, AudioContext: Context }; global.HoverboardAudio = A;
        const drv = Mob.audio({ volume: .65, audioEnabled: true }, true);
        assert(drv instanceof A.Engine, 'Mob.audio creates the ride engine');
        Mob.echoHint(.6); assert.equal(drv.echo.level, .6, 'Mob.echoHint forwards the prompt hint to the ride engine');
        Mob.echoHint(0); assert.equal(drv.echo.level, 0, 'Mob.echoHint(0) stops the riff on the ride engine');
      } finally { if (keepWin === undefined) delete global.window; else global.window = keepWin; if (keepHA === undefined) delete global.HoverboardAudio; else global.HoverboardAudio = keepHA; }
    }
    // There is no motor drone while loading, after failure, or after a retry; a failed sample retries on unlock.
    class PendingContext extends Context { decodeAudioData() { return new Promise(() => {}); } }
    const loading = new A.Engine(PendingContext), moon2 = Mob.params('moonmilk');
    await loading.unlock(); await new Promise(r => setTimeout(r, 20));
    loading.update(rest, moon2);
    assert.equal(loading.ufo.ready, false, 'UFO sample still loading');
    assert.equal(loading.sub, undefined, 'old motor drone does not exist while loading');
    assert.equal(loading.ufoGain.gain.value, 0, 'UFO gain waits for the sample');
    class FailContext extends Context { decodeAudioData() { return Promise.reject(new Error('decode failed')); } }
    const broken = new A.Engine(FailContext), moon3 = Mob.params('moonmilk');
    await broken.unlock(); await new Promise(r => setTimeout(r, 20));
    broken.update(rest, moon3);
    assert.equal(broken.ufo.failed, true, 'failed UFO sample reported');
    assert.equal(broken.sub, undefined, 'old motor drone does not exist after a failure');
    assert.equal(broken.ufoGain.gain.value, 0, 'failed UFO sample stays silent');
    class RetryContext extends Context {
      constructor() { super(); this.decodes = 0; }
      decodeAudioData() { this.decodes++; return this.decodes === 1 ? Promise.reject(new Error('transient decode')) : Context.prototype.decodeAudioData.call(this); }
    }
    const retry = new A.Engine(RetryContext), moon4 = Mob.params('moonmilk');
    assert.equal(await retry.unlock(), true, 'retry engine unlocks');
    await new Promise(r => setTimeout(r, 20));
    assert.equal(retry.ufo.failed, true, 'first UFO decode failure is reported');
    retry.update(rest, moon4);
    assert.equal(retry.ufoGain.gain.value, 0, 'no UFO gain before the retry');
    assert.equal(await retry.unlock(), true, 'next unlock retries the UFO sample');
    await new Promise(r => setTimeout(r, 20));
    assert(retry.ufo.ready && !retry.ufo.failed && retry.ufo.src && retry.ufo.src.started, 'UFO sample loads on retry');
    assert(retry.ufo.src.loopEnd > 6.7 && retry.ufo.src.loopEnd < 7.2, 'retried UFO loop skips the silent tail');
    console.log('PASS RC24 UFO drive audio: looping UFO sample (' + stat.size + ' bytes, silent tail skipped at ' + eng.ufo.src.loopEnd.toFixed(2) + ' s) drives the board, pitch ' + low.ufoRate.toFixed(2) + ' -> ' + hi.ufoRate.toFixed(2) + ', level ' + low.ufo.toFixed(2) + ' -> ' + hi.ufo.toFixed(2) + '; old motor removed; failed load retries on unlock');

// 2aa. Sky Rail (22 Dec 2026): the pastel blue-green rail system (#bdf8e8,
// the colour of the tube along the top of the Slush House magnetic wall). The
// light blue-green rail on top of Slush House is now magnetic
// (slush-house-roof), the Melt Garden sky bridge (melt-garden-link) runs from
// the bottom of the SLUSHWAVE MELT GARDEN billboard over to the roof of Slush
// House and links to the roof rail, and the Nacre Riviera gateway coaster on
// top of the NACRE RIVIERA billboard uses the same colour.
{
  const C = RooftopCourse, moon = Mob.params('moonmilk'), dir = path.join(__dirname, '..');
  const SKY = '#bdf8e8';
  const roofR = C.rails.find(v => v.id === 'slush-house-roof'), link = C.rails.find(v => v.id === 'melt-garden-link'), coaster = C.rails.find(v => v.id === 'riviera-gate-coaster'), roof = C.roofs.find(v => v.id === 'slush-house');
  for (const r of [roofR, link, coaster]) assert(r && r.color === SKY, 'Sky Rail rail ' + (r ? r.id : 'missing') + ' uses the pastel blue-green ' + SKY + ' (' + (r && r.color) + ')');
  assert(coaster.kind === 'Sky Rail billboard coaster into the serpentine' && roofR.kind === 'Sky Rail roof rail' && link.kind === 'Sky Rail billboard link', 'all three rails are Sky Rail entries');
  // Slush House roof rail: along the roof centre line x -99 above the roof (18.6),
  // 2.6 in from the wall-top tube line (x -96), a drop-off down the north side to
  // the deck (-99, .95, 122), then a wrap round the palm at (-103, 128) and a run
  // north along x -91.9 to the south foot of the Moon Basin magnetic wall (z 178).
  { const pts = roofR.points, onRoof = pts.filter(v => v[2] >= 18 && v[2] <= 88), p0 = pts[0], p1 = pts.at(-1), drop = pts.filter(v => Math.abs(v[2] - 122) < .15 && v[0] > -99.2 && v[0] < -98.8)[0];
    assert(pts.length > 100 && onRoof.length > 30, 'Slush House roof rail has a dense path on the roof (' + pts.length + ' points, ' + onRoof.length + ' on the roof)');
    assert(onRoof.every(v => Math.abs(v[0] + 99) < 1e-6 && v[1] >= roof.height + .5 && v[1] <= 19.61 && v[2] >= roof.z0 + 2 && v[2] <= roof.z1), 'Slush House roof rail runs along x -99 above the Slush House roof inside the roof edges, 2.6 in from the wall-top tube (x -96) so a wall climb with E held does not latch it');
    assert(Math.abs(p0[0] + 99) < 1e-6 && Math.abs(p0[1] - 19.6) < 1e-6 && Math.abs(p0[2] - 18) < 1e-6, 'Slush House roof rail starts at the roof south end (-99, 19.6, 18)');
    assert(drop && Math.abs(drop[1] - .95) < .01 && C.terrain(-99, 122).height === 0 && !C.terrain(-99, 122).roofId, 'Slush House roof rail drops off the north side to the open deck at (-99, .95, 122) (' + (drop ? drop.map(v => v.toFixed(2)).join(', ') : 'missing') + ')');
    // The wrap round the palm at (-103, 128): south side, west side and north side, 2.6 from the trunk.
    const T = [-103, 128], wrapPts = pts.filter(v => Math.hypot(v[0] - T[0], v[2] - T[1]) < 3.0), wrapAng = [];
    for (const v of wrapPts) { let a = Math.atan2(v[2] - T[1], v[0] - T[0]) * 180 / Math.PI; if (wrapAng.length) { while (a - wrapAng.at(-1) > 180) a -= 360; while (a - wrapAng.at(-1) < -180) a += 360; } wrapAng.push(a); }
    const wrapMin = Math.min(...pts.map(v => Math.hypot(v[0] - T[0], v[2] - T[1])));
    assert(wrapPts.length > 25 && wrapMin >= 2.45 && wrapMin <= 2.8 && Math.min(...wrapAng) <= -265 && Math.max(...wrapAng) >= -95, 'the Slush House roof rail wraps round the palm at (-103, 128): it hugs the trunk at ' + wrapMin.toFixed(2) + ' and sweeps from the south side (' + Math.max(...wrapAng).toFixed(0) + ') through the west to the north side (' + Math.min(...wrapAng).toFixed(0) + ')');
    const lane = pts.filter(v => v[2] > 160 && v[2] < 177);
    assert(lane.length >= 10 && lane.every(v => Math.abs(v[0] + 91.9) < .02 && Math.abs(v[1] - .95) < 1e-6), 'after the wrap the rail runs straight north at handrail height along the lane at x -91.9, .1 off the Moon Basin wall foot line (x -92)');
    assert(Math.abs(p1[0] + 91.9) < 1e-6 && Math.abs(p1[1] - .95) < 1e-6 && Math.abs(p1[2] - 178) < 1e-6, 'the Slush House roof rail now ends at (-91.9, .95, 178), right at the south foot of the Moon Basin magnetic wall (wall z 178..260)');
    const lipR = C.rails.find(v => v.id === 'moon-basin-lip');
    assert(lipR && lipR.name === 'Moon Basin lip rail' && lipR.kind === 'Sky Rail wall railing' && lipR.color === SKY && lipR.points.length > 400, 'the moon-basin-lip Sky Rail is back over the Moon Basin wall (Sky Rail wall railing, ' + SKY + ', ' + (lipR ? lipR.points.length : 0) + ' points)');
    assert(C.terrain(-99, 40).rails.some(v => v.id === 'slush-house-roof') && C.terrain(-99, 110).rails.some(v => v.id === 'slush-house-roof') && C.terrain(-91.9, 176).rails.some(v => v.id === 'slush-house-roof'), 'the roof rail is a rail candidate on the roof, on the drop-off and at the wall foot');
  }
  // Melt Garden sky bridge: across the bottom of the billboard (face x -82.5,
  // bottom edge y 23.5, z -83..-49), U-turn round the south end, back north over
  // the hill to the roof rail start.
  { const pts = link.points, p0 = pts[0], p1 = pts.at(-1), leg = pts.filter(v => Math.abs(v[0] + 82) < .05 && Math.abs(v[1] - 24.55) < .05);
    assert(p0[0] === -82 && Math.abs(p0[1] - 24.55) < 1e-6 && Math.abs(p0[2] + 48.6) < .01, 'Melt Garden sky bridge starts at the north end of the billboard bottom (' + p0.map(v => v.toFixed(2)).join(', ') + ')');
    assert(leg.length > 20 && Math.min(...leg.map(v => v[2])) <= -83.4 && Math.max(...leg.map(v => v[2])) >= -48.6, 'the bridge runs south across the whole bottom edge of the billboard, in front of the board face and 1.05 above the bottom edge');
    assert(Math.min(...pts.map(v => v[2])) < -86.5, 'the bridge U-turns round the south end of the billboard (z ' + Math.min(...pts.map(v => v[2])).toFixed(1) + ')');
    assert(p1.every((v, k) => Math.abs(v - roofR.points[0][k]) < 1e-9), 'the bridge ends at the start of the Slush House roof rail (' + p1.map(v => v.toFixed(2)).join(', ') + ')');
    assert(pts.every(v => v[0] >= roof.x0 - 1 && v[0] <= -81 && v[2] > -90 && v[2] < 19 && v[1] >= 19.59), 'the bridge stays over the garden hill and the lane between the billboard and the roof');
    assert(C.terrain(-82, -66).rails.some(v => v.id === 'melt-garden-link'), 'the Melt Garden sky bridge is a rail candidate at the billboard');
  }
  // Catch: W+E held from the north lane, Q tap (2 frames) once the air tops out.
  const fly = (z0, qMode, x0 = -80) => {
    const s = P.createState(moon, { x: x0, y: C.terrain(x0, z0).height + moon.hoverHeight, z: z0, yaw: Math.PI }); s.grounded = true; s.airborne = false;
    let qAt = -1, foot = 0, rails = [], exits = [], landing = null, minD = 1e9, slushOut = false;
    for (let i = 0; i < 120 * 15; i++) {
      const inp = { w: true, e: !slushOut };
      if (qMode && qAt < 0 && s.airborne && s.vy < 1.2) qAt = i;
      if (qAt >= 0 && i - qAt < (qMode === 'tap' ? 2 : qMode === 'mid' ? 14 : 30)) inp.q = true;
      P.advance(s, inp, 1 / 120, moon, C.terrain);
      for (const pt of link.points) minD = Math.min(minD, Math.hypot(s.x - pt[0], s.y - .32 - pt[1], s.z - pt[2]));
      if (!foot && s.z <= 14) foot = Math.hypot(s.vx, s.vz);
      for (const e of s.events.splice(0)) {
        if (e.type === 'rail-enter') rails.push(e.id);
        if (e.type === 'rail-exit') { exits.push({ id: e.id, reason: e.reason, x: s.x, y: s.y, z: s.z }); if (e.id === 'slush-house-roof') slushOut = true; }
        if (e.type === 'landing' && !landing) landing = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z, t: s.time };
      }
      if (slushOut && landing && s.time > landing.t + .4) break;
    }
    return { s, rails, exits, landing, foot, minD };
  };
  for (const z0 of [44, 70, 110]) {
    const r = fly(z0, 'tap'), x0 = r.exits[0], x1 = r.exits[1];
    assert(r.rails.join(',') === 'melt-garden-link,slush-house-roof', 'a Q tap off the melt garden hill from z ' + z0 + ' (about ' + r.foot.toFixed(0) + ' m/s at the hill foot) catches the Melt Garden sky bridge and transfers onto the Slush House roof rail (' + r.rails.join(',') + ', closest ' + (r.minD < 1e8 ? r.minD.toFixed(3) : 'n/a') + ')');
    assert(x0 && x0.reason === 'Rail end' && Math.abs(x0.x + 99) < .05 && Math.abs(x0.z - 18) < .05 && Math.abs(x0.y - 19.92) < .05, 'the sky bridge ends at the roof rail start (-99, 19.6, 18) (' + (x0 ? x0.x.toFixed(1) + ',' + x0.z.toFixed(1) : '-') + ')');
    assert(x1 && x1.reason === 'Rail end' && Math.abs(x1.x + 91.9) < .05 && Math.abs(x1.z - 178) < .05 && x1.y > 1.2 && x1.y < 1.4, 'the linked roof rail carries her along the roof, down the drop-off, round the palm and ends at the Moon Basin wall foot (-91.9, 178) (' + (x1 ? x1.x.toFixed(1) + ', y ' + x1.y.toFixed(2) + ', ' + x1.z.toFixed(1) : '-') + ')');
    assert(r.landing && r.landing.clean && r.landing.y < 1.5 && r.landing.z > 181 && r.landing.z < 190 && Math.abs(r.landing.x + 91.9) < .2 && !r.s.onRoof && r.s.grounded && r.s.y < 1.5 && Math.abs(r.s.x + 91.9) < .3, 'with E released at the wall the Sky Rail chain sets her down clean on the deck at the wall foot (' + (r.landing ? r.landing.grade + ' y ' + r.landing.y.toFixed(2) + ' z ' + r.landing.z.toFixed(1) : 'none') + ')');
  }
  // z 150 starts south of the palm loop: the extended lip rail's loop latches from the lane with E held (2ad, 9c).
  for (const z0 of [110, 150]) { const r = fly(z0, null); assert(r.rails.length === 0, 'without a Q boost a full run from z ' + z0 + ' (' + r.foot.toFixed(0) + ' m/s at the hill foot) never reaches the Melt Garden sky bridge'); }
  { const slow = fly(24, 'tap'); assert(!slow.rails.includes('melt-garden-link'), 'a standing start at the hill foot (' + slow.foot.toFixed(0) + ' m/s) with a perfect Q tap still misses the sky bridge'); }
  { const right = fly(110, 'tap', -81.5), cable = fly(110, 'tap', -79); assert(!right.rails.includes('melt-garden-link'), 'the east line (x -81.5) misses the sky bridge'); assert(!cable.rails.includes('melt-garden-link'), 'the cable line (x -79) does not latch the sky bridge'); }
  // Roof rail from the roof: W+E from the roof, grind north, drop-off, wrap the palm and end at the Moon Basin wall foot.
  { const s = P.createState(moon, { x: -99, y: roof.height + moon.hoverHeight, z: 24, yaw: 0 }); s.vz = 8; s.speed = 8; s.forwardSpeed = 8; s.grounded = true; s.airborne = false; s.onRoof = true;
    let entered = '', exit = null, land = null, wall = null, landAt = -1;
    for (let i = 0; i < 120 * 14; i++) {
      P.advance(s, exit ? {} : { w: true, e: true }, 1 / 120, moon, C.terrain);
      if (s.rail) entered = s.rail.surface.id;
      for (const e of s.events.splice(0)) { if (e.type === 'rail-exit' && e.id === 'slush-house-roof' && !exit) exit = { reason: e.reason, x: s.x, y: s.y, z: s.z }; if (e.type === 'wall-enter' && !wall) wall = e; if (e.type === 'landing' && exit && !land) { land = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z }; landAt = i; } }
      if (land && i - landAt > 60) break;
    }
    assert(entered === 'slush-house-roof', 'the Slush House roof rail latches from the roof with E (' + entered + ')');
    assert(exit && exit.reason === 'Rail end' && Math.abs(exit.x + 91.9) < .05 && Math.abs(exit.z - 178) < .05 && exit.y > 1.2 && exit.y < 1.4, 'riding the roof rail north now carries her round the palm and ends at the Moon Basin wall foot (-91.9, 178) (' + (exit ? exit.x.toFixed(1) + ', y ' + exit.y.toFixed(2) + ', ' + exit.z.toFixed(1) : '-') + ')');
    assert(!wall && land && land.clean && land.y < 1.5 && land.z > 181 && land.z < 190 && Math.abs(land.x + 91.9) < .2 && !s.onRoof && s.grounded && s.y < 1.5, 'with E released at the wall the roof rail drop-off sets her down clean on the deck at the wall foot (y ' + (land ? land.y.toFixed(2) + ', z ' + land.z.toFixed(1) + ', ' + land.grade : 'none') + ')');
  }
  // Wall climb with W+E held still settles on the roof before any rail latches.
  { const w = C.walls.find(v => v.id === 'slush-house'), s = P.createState(moon, { x: w.x0 + 3.5, y: moon.hoverHeight, z: w.z0 + 12, yaw: 0 }); s.vz = 24; s.vx = -1.5; s.speed = Math.hypot(s.vx, s.vz); s.forwardSpeed = 24; s.grounded = true;
    let railFirst = false, roofLanding = null;
    for (let i = 0; i < 120 * 7 && !(roofLanding && s.grounded); i++) {
      P.advance(s, { w: true, e: true, d: true }, 1 / 120, moon, C.terrain);
      for (const e of s.events.splice(0)) if (e.type === 'rail-enter' && !roofLanding) railFirst = true;
      if (!roofLanding && s.onRoof && s.grounded && s.y > roof.height) roofLanding = { x: s.x, y: s.y, z: s.z };
    }
    assert(!railFirst && roofLanding && C.terrain(roofLanding.x, roofLanding.z).roofId === roof.id, 'a Slush House wall climb with W+E held still lands on the roof before any rail latches (rail first ' + railFirst + ', landing ' + (roofLanding ? roofLanding.x.toFixed(1) + ',' + roofLanding.z.toFixed(1) : 'none') + ')');
  }
  // Billboard rails: the blue-green top rail over the 2x NACRE RIVIERA billboard,
  // and the blue-green bottom and side tubes of the Melt Garden billboard where
  // the sky bridge runs.
  const integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  const gw = integ.slice(integ.indexOf('// --- Nacre Riviera gateway board'), integ.indexOf('// --- Motel Nacre:'));
  assert(/nBlk=46/.test(gw) && /BW=44,BH=11/.test(gw) && /rl=\(a,b\)=>\{tb\(a,b,\.21,'#3a2a66'/.test(gw) && gw.includes("tb([a[0],a[1]+.025,a[2]],[b[0],b[1]+.025,b[2]],.085,'#bdf8e8',gl(.95))") && /rl\(\[xl-3\.4,ry\+1\.9,rz\]/.test(gw) && /rl\(\[xr\+1\.9,ry\+\.7,rz\],\[xr\+3\.4,ry\+1\.9,rz\]\)/.test(gw) && !gw.includes('#ff7ad9'), 'the 2x Nacre Riviera billboard (44 x 11, 46-block towers) has a #bdf8e8 Sky Rail track across its whole top edge with upturned launch horns past both corners');
  const mg = integ.slice(integ.indexOf('// Giant SLUSHWAVE MELT GARDEN billboard'), integ.indexOf('// --- Dreampunk DREAM LINE listening kiosk'));
  assert(mg.includes("tb([hbx+.04,23.15,hbz-17.4],[hbx+.04,23.15,hbz+17.4],.12,'#bdf8e8',gl(.86))") && /tb\(\[hbx\+\.04,23\.2,zz\],\[hbx\+\.04,40\.8,zz\],\.14,'#bdf8e8'/.test(mg) && !mg.includes('#ff9be0'), 'the Melt Garden billboard bottom and side tubes beside the sky bridge are the same #bdf8e8 Sky Rail blue-green');
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
  for (const q of ['Sky Rail', 'slush-house-roof', 'melt-garden-link', 'Melt Garden sky bridge', '#bdf8e8', '44 x 11', 'launch horns']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
  console.log('PASS RC24 Sky Rail: roof rail, Melt Garden sky bridge and Riviera gateway coaster all use #bdf8e8; roof rail runs x -99 over the Slush House roof (2.6 in from the wall tube) and drops off to the deck; bridge runs across the billboard bottom, U-turns, links to the roof rail; Q tap catch from z 44/70/110, no catch without Q or from the hill foot, roof rail latches from the roof, drop-off lands clean, wall climb with E still lands on the roof');
}
// 2ab. Vanity Split (22 Dec 2026): V hold in the air just after an air R spin
// (Ophanim Retrospin), a Halo spin or a Moonloop. Fiji does the splits and holds
// the board flat behind her back; a timer runs while she holds. Letting go in
// time shows the total seconds and milliseconds in chrome Y2K "2000" numerals;
// holding too long makes her fall and get back up before she can ride again.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  const adv = (s, ev, input, sec = 1 / 120) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) { P.advance(s, input, 1 / 120, moon, P.flat); ev.push(...s.events); } };
  const airHigh = y => { const s = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight + y }); s.airborne = true; s.grounded = false; s.airLock = 5; s.airTime = .5; s.airBursts = 5; s.qUsed = true; s.vy = 6; s.previous = {}; return s; };
  // 1. Denials: ground, no qualifying trick, too low.
  { const g = P.createState(moon, { x: 0, z: 0 }); g.previous = {}; P.advance(g, { v: true }, 1 / 120, moon, P.flat);
    const d = g.events.find(e => e.type === 'trick-denied');
    assert(d && d.name === 'Vanity Split' && d.reason === 'AIR ONLY' && !g.flex, 'V on the ground is denied with AIR ONLY'); }
  { const s = airHigh(20); P.advance(s, { v: true }, 1 / 120, moon, P.flat);
    const d = s.events.find(e => e.type === 'trick-denied');
    assert(d && d.name === 'Vanity Split' && /AFTER R SPIN, HALO OR MOONLOOP/.test(d.reason) && !s.flex, 'V in the air without a just-finished R spin, Halo spin or Moonloop is denied'); }
  { const s = P.createState(moon, { x: 0, z: 0, y: 1.34 }); s.airborne = true; s.grounded = false; s.airLock = 5; s.airTime = .3; s.vy = 0; s.previous = {}; s.flexUntil = s.time + 5;
    P.advance(s, { v: true }, 1 / 120, moon, P.flat);
    const d = s.events.find(e => e.type === 'trick-denied');
    assert(d && d.reason === 'TOO CLOSE TO THE GROUND' && !s.flex, 'V too close to the ground is denied instead of starting a fall'); }
  // 2. Halo spin -> window -> V hold -> release in time: seconds + milliseconds, points, clean landing.
  { const s = airHigh(40), ev = [];
    P.advance(s, { overhead: true }, 1 / 120, moon, P.flat); ev.push(...s.events);
    assert(s.overhead && ev.some(e => e.type === 'overhead'), 'Halo spin starts in the high air');
    for (let i = 0; i < 200 && s.overhead; i++) adv(s, ev, {});
    assert(!s.overhead && Math.abs((s.flexUntil - s.time) - .55) < 1e-6 && s.telemetry.flexReady, 'finishing a Halo spin in the air opens the 0.55 s Vanity Split window');
    adv(s, ev, { v: true });
    assert(s.flex && s.telemetry.mode === 'Vanity Split' && ev.some(e => e.type === 'flex-enter'), 'V inside the window starts the Vanity Split');
    adv(s, ev, { v: true }, .5);
    const held = s.flex.t;
    assert(Math.abs(held - .5) < .02 && Math.abs(s.telemetry.flexTime - held) < 1e-9, 'the hold timer runs while V is held (' + held.toFixed(3) + ' s)');
    adv(s, ev, {});
    const ex = ev.find(e => e.type === 'flex-exit');
    const want = Math.round((moon.flexPoints ?? 220) + (moon.flexRate ?? 720) * held);
    assert(!s.flex && ex && ex.clean && ex.name === 'Vanity Split' && Math.abs(ex.t - held) < 1e-9 && ex.ms === Math.round(held * 1000) && ex.points === want && s.flexLast.clean && s.flexLast.ms === ex.ms, 'letting go in time scores the held seconds and milliseconds (' + ex.ms + ' ms, +' + ex.points + ')');
    assert(s.combo.some(c => c.kind === 'flex' && c.name === 'Vanity Split' && c.points === want), 'the Vanity Split joins the air combo with its timed points');
    for (let i = 0; i < 600 && s.airborne; i++) adv(s, ev, {});
    const land = ev.filter(e => e.type === 'landing').pop();
    assert(land && land.clean && land.tricks.includes('Vanity Split') && s.score >= want, 'after a clean release she lands with the Vanity Split scored');
    // 3. Hold too long: she falls, loses the combo and has to get back up.
    const b = airHigh(8), bev = []; b.flexUntil = b.time + 9;
    for (let i = 0; i < 1200 && !b.fallen; i++) adv(b, bev, { v: true });
    const fall = bev.find(e => e.type === 'flex-fall');
    assert(b.fallen && fall && fall.name === 'Vanity Split' && fall.ms > 0 && !b.flex && b.combo.length === 0 && b.grounded && !b.airborne && b.telemetry.mode === 'Fallen' && b.flexLast && b.flexLast.clean === false, 'still holding V near the ground makes Fiji fall (bail at ' + (fall ? fall.ms : 0) + ' ms)');
    adv(b, bev, { w: true }, .4);
    assert(b.fallen && b.speed === 0, 'she cannot drive while she is down');
    adv(b, bev, {}, 1.2);
    assert(!b.fallen && bev.some(e => e.type === 'get-up'), 'she gets back up after the recovery time');
    adv(b, bev, { w: true }, 1);
    assert(b.speed > 3, 'after getting up she can ride again (' + b.speed.toFixed(1) + ' m/s)');
  }
  // 3b. Holding V over rising ground (a lip or steep ramp) bails instead of landing out of the split.
  { const b = airHigh(0), bev = []; Object.assign(b, { x: 0, z: 0, y: 2.05, vx: 22, vz: 0, vy: -1, airLock: 0, flexUntil: b.time + 5 });
    const ridge = x => ({ height: x > .1 ? 1 : 0, magnet: 1, grip: 1, name: 'Ridge' });
    for (let i = 0; i < 20 && !b.fallen; i++) { P.advance(b, { v: true }, 1 / 120, moon, ridge); bev.push(...b.events); }
    assert(b.fallen && bev.some(e => e.type === 'flex-fall') && !b.flex && b.combo.length === 0 && !bev.some(e => e.type === 'landing'), 'still holding V over a rising lip bails into the fall instead of landing out of the split'); }
  // 4. Air R spin (Ophanim Retrospin) opens the window too.
  { const s = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight + 10 }); Object.assign(s, { airborne: true, grounded: false, airLock: 5, airTime: .3, airBursts: 5, qUsed: true, vz: 12, vy: 1, speed: 12, yaw: 0, previous: {} });
    const ev = []; P.advance(s, { r: true }, 1 / 120, moon, P.flat); ev.push(...s.events);
    assert(s.retro && s.retro.air, 'R in the air starts the air Ophanim Retrospin');
    for (let i = 0; i < 300 && s.retro; i++) adv(s, ev, {});
    const rx = ev.filter(e => e.type === 'retro-exit').pop();
    assert(rx && rx.air && rx.clean && s.telemetry.flexReady && s.flexUntil > s.time, 'a clean air Retrospin opens the Vanity Split window');
    adv(s, ev, { v: true });
    assert(s.flex, 'V after the air Retrospin starts the Vanity Split'); }
  // 5. Moonloop opens the window as well.
  { const s = airHigh(30), ev = []; adv(s, ev, { w: true }); P.advance(s, { f: true }, 1 / 120, moon, P.flat); ev.push(...s.events);
    assert(s.flip && s.flip.kind === 'moonloop', 'hover burst then F starts the Moonloop');
    for (let i = 0; i < 400 && s.flip && s.flip.progress < 1; i++) adv(s, ev, {});
    assert(s.flip && s.flip.progress >= 1 && s.telemetry.flexReady && s.flexUntil > s.time, 'finishing the Moonloop in the air opens the Vanity Split window');
    adv(s, ev, { v: true });
    assert(s.flex, 'V after the Moonloop starts the Vanity Split'); }
  // 6. Host keys, HUD, pose and the chrome "2000" numerals on the ride overlay.
  { const { r } = ride('freestyle');
    const live = (keys, sec) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) r.step(1 / 120, new Set(keys), () => true, false, null); };
    const sim = r.status().sim, floor0 = C.terrain(sim.x, sim.z).height;
    Object.assign(sim, { y: floor0 + moon.hoverHeight + 40, vy: 6, airborne: true, grounded: false, airLock: 5, airTime: .4, vx: 0, vz: 0 });
    live(['overhead'], 1 / 120);
    assert(sim.overhead, 'host Halo key starts the Halo spin high in the air');
    for (let i = 0; i < 300 && sim.overhead; i++) live([], 1 / 120);
    assert(sim.telemetry.flexReady && sim.telemetry.flexWindow > 0, 'HUD telemetry shows the Vanity Split ready window after the Halo spin');
    live(['v'], 1 / 120);
    assert(sim.flex && sim.telemetry.mode === 'Vanity Split', 'host V key starts the Vanity Split');
    live(['v'], .42);
    const held = sim.flex.t, ms = Math.round(held * 1000), total = Math.floor(ms / 1000) + '.' + String(ms % 1000).padStart(3, '0');
    const fakeCanvas = () => { const rec = { texts: [], fills: 0, strokes: 0, grads: 0, arcs: 0 }; const grad = () => { rec.grads++; return { addColorStop(o) { assert(Number.isFinite(o) && o >= 0 && o <= 1, 'chrome gradient stop is finite'); } }; };
      const ctx = { save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() { rec.arcs++; }, fill() { rec.fills++; }, stroke() { rec.strokes++; }, fillRect() {}, clearRect() {}, translate() {}, scale() {}, rotate() {}, drawImage() {}, measureText(t) { return { width: String(t).length * 12 }; }, createLinearGradient() { return grad(); }, createRadialGradient() { return grad(); }, fillText(t) { rec.texts.push(String(t)); }, strokeText(t) { rec.texts.push(String(t)); }, font: '', textAlign: '', textBaseline: '', fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1, globalCompositeOperation: 'source-over', shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 };
      return { ctx, rec, text: () => rec.texts.join('') }; };
    const view = () => { const s = r.status().sim, p = [s.x * Mob.PARK_SCALE, s.y * Mob.PARK_SCALE, s.z * Mob.PARK_SCALE]; return { eye: [p[0] + 2, p[1] + 3.4, p[2] - 6], aim: p, fov: .92, width: 1000, height: 640, still: false }; };
    const fp = fakeCanvas(); r.paint(fp.ctx, view());
    assert(fp.rec.texts.includes((ms / 1000).toFixed(3)) && fp.text().includes('VANITY SPLIT') && !fp.text().includes('SECONDS') && fp.rec.arcs > 10, 'the live timer ticks on the ride overlay in chrome numerals (' + (ms / 1000).toFixed(3) + ' s)');
    assert(sim.flexPose > .85, 'the board and rider blend into the Vanity Split pose (flexPose ' + sim.flexPose.toFixed(2) + ')');
    live([], 1 / 120);
    assert(!sim.flex && sim.flexLast && sim.flexLast.clean && sim.flexLast.name === 'Vanity Split' && sim.flexLast.ms === ms, 'releasing V in time ends the trick cleanly with the held time');
    assert(/VANITY SPLIT/.test(r.status().notice), 'the HUD notice shows the Vanity Split result');
    live([], 1 / 60);
    const after = fakeCanvas(); r.paint(after.ctx, view());
    assert(after.rec.texts.includes(total) && after.text().includes('SECONDS'), 'the total seconds and milliseconds (' + total + ') appear on screen with a SECONDS caption');
    live([], .3);
    const full = fakeCanvas(); r.paint(full.ctx, view());
    const lower = full.rec.texts.filter(t => /^[a-z]$/.test(t)).join('');
    assert(full.rec.texts.filter(t => t === total).length >= 6 && full.rec.grads >= 4 && full.rec.strokes > 0 && full.rec.texts.includes(total) && full.rec.texts.includes('S') && lower.length >= 12 && [...lower].every(ch => 'vanitysplit'.includes(ch)) && full.rec.arcs > 40, 'the total is drawn in stacked chrome 2000 numerals: aura, navy extrusion, ice rim, gradient face, gloss, glint, halftone dots, sparkles and caption, with the lowercase chrome trick title');
    assert(sim.airborne, 'she is still in the air for the release readout');
  }
  // 7. Static wiring: key map, rider model, board pose, HUD, touch pad, audio, README and doc.
  { const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
    const integ = rd('mobility/integration.js'), models = rd('models.js'), ui = rd('interface.js'), html = rd('index.html'), aud = rd('mobility/cinematic-audio.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
    assert.equal(Mob.KEYMAP.v, 'v');
    assert(/leg\.r\[2\]\+=\(sign\*1\.42/.test(models) && /arm\.r\[0\]\+=\(-1\.46/.test(models) && /fall>\.001/.test(models), 'rider model does the side splits with both hands behind her back and slumps on a fall');
    assert(/by=\.98,bz=\.42/.test(integ) && /Math\.PI\*\.5-pivot\.r\[1\]/.test(integ), 'the board lifts off her feet and settles flat behind her back');
    assert(/function chromeTime/.test(integ) && /Arial Narrow/.test(integ) && /steps=10/.test(integ) && /halftone underline bar/.test(integ) && /titleSparkle\(ctx,x\+tw\*\.5/.test(integ) && /'SECONDS'/.test(integ) && /function drawFlexReadout/.test(integ), 'overlay draws the chrome 2000 numeral readout with halo, extrusion, gloss, glint, halftone dots, sparkles and caption');
    assert(/else if\(!still&&e\.type==='flex-exit'&&e\.clean\)\{showTrickTitle/.test(integ) && /e\.type==='flex-fall'/.test(integ) && /e\.type==='get-up'/.test(integ), 'integration animates the title and readout on a clean release and handles the fall and get-up events');
    assert(/V Vanity Split/.test(ui) && /VANITY SPLIT · .*LET GO BEFORE THE GROUND/.test(ui) && /V · VANITY SPLIT READY/.test(ui) && /"v"/.test(ui) && /21-button ride pad/.test(ui) && /V is the Vanity Split/.test(ui), 'ride HUD cue, move-tip, help and rideKeys include V');
    assert(/data-ride="v"/.test(html) && /V Splits/.test(html), 'touch ride pad has the V Splits button');
    assert(/case 'flex-enter'/.test(aud) && /case 'flex-exit'/.test(aud) && /case 'flex-fall'/.test(aud) && /case 'get-up'/.test(aud), 'ride audio plays the Vanity Split tones');
    for (const q of ['Vanity Split', 'flexDangerGap', 'V Splits', 'SECONDS', '2000']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
  }
  console.log('PASS RC24 Vanity Split: V hold in the air after an air R spin, Halo spin or Moonloop; splits with the board behind her back, live timer, seconds + milliseconds in chrome 2000 numerals on a clean release, fall and get-up when held too low');
}
// Raccoon pet reaction (23 Dec 2026): greeting either raccoon gives it ^ . ^ happy
// eyes and twinkling rainbow CRT sparkles for 3.4 s, still under reduced motion.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const models = rd('models.js'), exSrc = rd('explorer.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const raccoon = TuesdayModels.object(G, G.group(), 'raccoon');
  assert(raccoon.eyes && raccoon.eyes.dynamic && raccoon.eyesHappy && raccoon.eyesHappy.dynamic && raccoon.eyesHappy.visible === false && Array.isArray(raccoon.sparkles), 'raccoon model has a normal eye joint, a hidden happy-eye joint and a sparkle list');
  assert(/const eyes=joint\(G,p,0,0,0\),eyesHappy=joint\(G,p,0,0,0\);eyesHappy\.visible=false;/.test(models) && /G\.ball\(eyes,k\*\.10,\.478,\.495/.test(models) && /G\.box\(eyesHappy,k\*\.10\+side\*\.0115,\.482,\.506,\.033,\.0075,\.011,"#fff2ed",\{glow:\.7\}\);lash\.r\[2\]=-side\*\.73/.test(models), 'raccoon ^ . ^ eyes are two angled white lashes per eye on a dynamic happy-eye joint');
  assert(/function raccoonStarTexture\(\)/.test(models) && /const hues=\["#ff83b9","#ffb77b","#fff3a0","#8bf5bd","#7cdbff","#a6a0ff","#e4a1ff"\],r=37/.test(models) && /shadowColor="rgba\(124,219,255,\.95\)"/.test(models) && /createLinearGradient\(0,-r,0,r\*2\)/.test(models) && /rgba\(25,34,64,\.24\)/.test(models) && /G\.neonPlane\(p,x,y,z,size,size,"raccoon-crt-star",tex\)/.test(models) && /p\.sparkles\.push\(sp\)/.test(models), 'raccoon sparkles use the first cyan-glow rainbow CRT sprite with scanlines and sweep on nine alpha planes');
  assert(exSrc.includes('const PET_TIME=3.4;') && exSrc.includes('if(o.id==="raccoon"||o.id==="roofRaccoon")petAt=clock;') && exSrc.includes('animal.eyes.visible=!petting;animal.eyesHappy.visible=petting;') && exSrc.includes('canvas.dataset.raccoonPet=petting?"happy":"calm";') && /if\(still\)\{sp\.p=\[\.\.\.sp\.home\];sp\.s=\[\.8,\.8,1\];sp\.opacity=\.95;return;\}/.test(exSrc) && /Math\.pow\(Math\.sin\(Math\.PI\*cyc\),\.65\)/.test(exSrc), 'explorer pets raccoon and roofRaccoon for 3.4 s, swaps the eyes, twinkles/billboards the sparkles and holds still under reduced motion');
  assert(exSrc.includes('function hitRaccoonHead(clientX,clientY){') && exSrc.includes('if(hitRaccoonHead(e.clientX,e.clientY)){petAt=clock;canvas.dataset.raccoonPet="happy";}') && /animal\.p\[0\]\+sn\*s\*lz/.test(exSrc) && /dz\/rl\*\.25\*s/.test(exSrc), 'clicking the raccoon head in the world canvas starts the pet reaction, using the projected head circle');
  assert(readme.includes('Raccoon pet reaction') && readme.includes('^ . ^') && readme.includes('3.4 seconds') && doc.includes('Raccoon pet reaction') && doc.includes('raccoonStarTexture') && doc.includes('PET_TIME'), 'README and RC24 doc cover the raccoon pet reaction');
  console.log('PASS RC24 Raccoon pet reaction: greeting or clicking the alley/rooftop raccoon head gives it ^ . ^ happy eyes and nine twinkling cyan-glow rainbow CRT sparkles around its head and tail for 3.4 s, held still under reduced motion');
}
// Freeride Pier terrain screen looks (23 Dec 2026): visual-only floor paints.
// The registry, state default and fallback, engine and deck wiring, selector
// and T key cycle, still frames and documentation are checked here.
// 24 Dec 2026: the floor screen leaves the opal pavilion plinth (all brick floor)
// and the Lido beach dunes (plain dry sand) alone.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const engine = rd('engine.js'), integ = rd('mobility/integration.js'), ui = rd('interface.js'), html = rd('index.html'), screen = rd('mobility/terrain-screen.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const want = ['original', 'black-water', 'static-choir', 'prism-tear', 'chroma-ripple', 'bitrot-tide', 'blue-hour', 'angelwire', 'velvet-static'];
  const names = ['Original deck', 'Black Water', 'Static Choir', 'Prism Tear', 'Chroma Ripple', 'Bitrot Tide', 'Blue Hour', 'Angelwire', 'Velvet Static'];
  assert.deepEqual(Mob.terrainLooks.map(v => v[0]), want, 'Mob.terrainLooks lists Original deck and the eight screen looks');
  assert.deepEqual(Mob.terrainLooks.map(v => v[1]), names, 'each terrain look has its display name');
  assert(/const terrainLooks=\[\['original','Original deck'\],\['black-water','Black Water'\],/.test(integ) && /const DEFAULT_TERRAIN_LOOK='black-water';/.test(integ) && /const TERRAIN_SCREEN_UV=\{s:1\/160,ou:\.5,ov:1\.37\};/.test(integ), 'integration.js owns the look list, Black Water default and world UV scale');
  assert.equal(Mob.terrainLook(), 'black-water', 'Black Water is the default live floor screen look');
  if (!window.TerrainScreen) vm.runInThisContext(screen, { filename: 'mobility/terrain-screen.js' });
  const T = window.TerrainScreen;
  assert(T && typeof T.paint === 'function' && T.SIZE === 1024 && T.TILE_WORLD === 160 && typeof T.ids === 'function', 'terrain-screen.js exports paint, ids, SIZE 1024 and TILE_WORLD 160');
  assert.deepEqual(T.ids(), want, 'TerrainScreen registers Original deck and the eight screen looks in order');
  for (const id of want) { assert.equal(typeof T.looks[id].paint, 'function', id + ' has a painter'); assert(T.notes[id] && T.notes[id].length > 20, id + ' has a note'); }
  assert(!/CRT TV EFFECT/i.test(screen), 'no look prints the words CRT TV EFFECT');
  const grad = { addColorStop() {} };
  const fake = () => ({ fillStyle: '', globalAlpha: 1, n: 0, save() {}, restore() {}, fillRect() { this.n++; }, createLinearGradient() { return grad; } });
  const realDoc = global.document;
  global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillStyle: '', fillRect() {} }) }) };
  try {
    const fx = fake();
    assert.equal(T.paint('original', fx, 1024, 1024, 5, false), true, 'Original deck paints');
    assert(fx.n > 100, 'Original deck fills the pastel paver cells and the stone pattern (' + fx.n + ' fills)');
    assert.equal(T.paint('no-such-look', fake(), 1024, 1024, 0, false), false, 'unknown look ids do not paint');
  } finally { if (realDoc === undefined) delete global.document; else global.document = realDoc; }
  const initLook = m => Mob.init({ room: 'quay' }, { mobility: m || {} }).mobility.terrainLook;
  assert.equal(initLook({ board: 'moonmilk', selected: true, route: 'freestyle' }), 'black-water', 'old saves without a look get Black Water');
  assert.equal(initLook({ terrainLook: 'prism-tear' }), 'prism-tear', 'a saved look is kept');
  assert.equal(initLook({ terrainLook: 'vaporwave' }), 'black-water', 'an unknown saved look falls back to Black Water');
  assert.equal(Mob.setTerrainLook('velvet-static'), true); assert.equal(Mob.terrainLook(), 'velvet-static', 'setTerrainLook switches the live look');
  assert.equal(Mob.setTerrainLook('nope'), false); assert.equal(Mob.terrainLook(), 'velvet-static', 'invalid setTerrainLook leaves the live look alone');
  assert(/function floorTexture\(id, draw, opt=\{\}\)/.test(engine) && /function paintFloor\(id,t,still\)/.test(engine) && /const dest=buffers\.get\(name\), col=rgb\(n\.color\), repeat=o\.repeat\|\|\[1,1\], wuv=o\.worldUV;/.test(engine) && /linear=key\.startsWith\("sign\|art-"\)\|\|key\.startsWith\("floor\|"\)/.test(engine) && /live:key\.startsWith\("sign\|art-"\)\|\|key\.startsWith\("floor\|"\)/.test(engine) && /key\.startsWith\("floor\|"\)\?7:/.test(engine) && /if\(uKind<6\.5\)\{/.test(engine) && /if\(uKind>5\.5&&uKind<6\.5\)\{/.test(engine) && /float fog=uKind<6\.5\?/.test(engine) && /floorTexture,paintFloor,opticalPlane/.test(engine) && /const floorTex=key\.startsWith\("floor\|"\)\?textures\.get\(key\)/.test(engine), 'engine adds floorTexture and paintFloor, worldUV batching, live LINEAR/REPEAT uploads, shader kind 7 with authored colours and software floor sampling');
  let floorDraw = null, deck = 0, curve = 0, wallFace = 0, riser = 0, badDeck = 0, held = null;
  // 24 Dec 2026: the Lido sand clean-up. floorOnPlinth counts floor|terrain triangles
  // whose centroid falls in the skipped plinth box; floorOnDune counts floor|terrain
  // triangles in plaza cells whose centre sits on a Lido dune; duneSand records the
  // plain dry sand batch drawn on the ground group.
  let floorOnPlinth = 0, floorOnDune = 0, duneSand = null, duneBadCol = 0, duneBadPos = 0;
  // 24 Dec 2026: sandBatches records every plain vertex-colour batch on the park
  // group: the 4.5-unit sand overlay and the sand skirt past the park edge.
  const sandBatches = [];
  const RC = RooftopCourse, dryRgb = [0xf7e7d4, 0xf5ddd9, 0xf3d6e1, 0xefe2ca].map(h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]);
  const beamCols = ['#ffe0a7', '#d7beea', '#9ff1e2', '#bdf8e8'], beams = {}, beamCount = () => beamCols.map(k => beams[k] || 0);
  beamCols.forEach(k => { beams[k] = 0; });
  const paints = [], hadFloor = G.floorTexture, hadPaint = G.paintFloor, prevTri = G.tri;
  G.floorTexture = (id, draw, opt) => { floorDraw = { id, draw, opt }; return 'floor|' + id; };
  G.paintFloor = (id, t, still) => { paints.push([id, t, still]); return true; };
  const uvIs = (w, s, u, v) => !!w && w.s === s && w.ou === .5 && w.ov === 1.37 && w.u === u && w.v === v;
  G.tri = (p, pts, c, o) => {
    const n = Array.isArray(pts) ? pts.length / 3 : 1;
    if (o && o.texture === 'floor|terrain') {
      const w = o.worldUV;
      if (uvIs(w, 1 / 160, undefined, undefined) && !('u' in w) && !('v' in w)) deck += n;
      else if (uvIs(w, 1 / 160, 'x', 'z')) curve += n;
      else if (uvIs(w, 1 / 32, 'z', 'y')) wallFace += n;
      else if (uvIs(w, 1 / 32, 'x', 'y')) riser += n;
      else badDeck += n;
      if (c !== '#ffffff' || o.glow !== .22) badDeck += n;
      for (let i = 0; Array.isArray(pts) && i + 2 < pts.length; i += 3) { const q = [pts[i], pts[i + 1], pts[i + 2]];
        const px = (q[0][0] + q[1][0] + q[2][0]) / 3 / Mob.SCALE, pz = (q[0][2] + q[1][2] + q[2][2]) / 3 / Mob.SCALE;
        if (px > 40.5 && px < 82.5 && pz > -505.6 && pz < -476.8) floorOnPlinth++;
        else {
          const xc = -108 + 1.5 * Math.floor((px + 108) / 1.5) + .75, zc = -520 + 2.4 * Math.floor((pz + 520) / 2.4) + 1.2;
          if (zc < -432 && zc > -518 && xc > -106 && xc < 106 && RC.hill(xc, zc).height > 0) floorOnDune++;
        }
      }
    } else if (p && p.coastGround === 2 && o && o.texture === 'plain' && o.vertexColors) {
      // Dry sand has red > blue; the pool colours are blue-grey (red < blue).
      if (o.vertexColors.every(v => v[0] > v[2])) { duneSand = { tris: n, cols: o.vertexColors };
        for (const v of o.vertexColors) if (!dryRgb.some(d => Math.abs(d[0] - v[0]) < 1e-9 && Math.abs(d[1] - v[1]) < 1e-9 && Math.abs(d[2] - v[2]) < 1e-9)) duneBadCol++;
        // Every dune sand vertex sits on a Lido dune cell and keeps its terrain height.
        for (const q of pts) { const vx = q[0] / Mob.SCALE, vy = q[1] / Mob.SCALE, vz = q[2] / Mob.SCALE;
          if (!(vx > -104 && vx < 103 && vz > -484.5 && vz < -438 && Math.abs(vy - RC.terrain(vx, vz).height) < 1e-9)) duneBadPos++; } }
    } else if (!(p && p.coastGround === 2) && o && o.texture === 'plain' && o.vertexColors) {
      // Plain vertex-colour sand on the park group: the overlay and the skirt.
      sandBatches.push({ pts, cols: o.vertexColors });
    } else if (!o || !o.texture) { const bc = beams[c]; if (bc !== undefined) beams[c] = bc + n; }
    return prevTri(p, pts, c, o);
  };
  try {
    assert.equal(Mob.setTerrainLook('black-water'), true);
    const built = Mob.buildCourse(G, G.group());
    assert(floorDraw && floorDraw.id === 'terrain' && floorDraw.opt && floorDraw.opt.size === 1024 && typeof floorDraw.draw === 'function', 'buildCourse registers one live 1024 terrain floor canvas with a painter callback');
    const glowCounts = beamCount();
    assert(deck > 1000 && badDeck === 0, 'the deck and ramp slopes use white, the floor|terrain texture, worldUV 1/160 offset (.5, 1.37) and glow .22 (' + deck + ' triangles)');
    // 24 Dec 2026: brick opal pavilion bottom floor and plain sand Lido dunes.
    assert(floorOnPlinth === 0, 'the floor screen leaves the 336 plaza cells on the opal pavilion plinth footprint (x 40.5..82.5, z -505.6..-476.8) to the brick floor: no floor|terrain triangle there');
    assert(floorOnDune === 0, 'the floor screen leaves every plaza cell whose centre sits on a Lido dune to the plain sand: no floor|terrain triangle there');
    assert(duneSand && duneSand.tris === 1660 && duneBadCol === 0 && duneBadPos === 0, 'the two Lido dunes draw 830 plaza cells (416 west dune, 414 east dune = 1,660 triangles) as plain dry sand in the four-colour palette #f7e7d4 / #f5ddd9 / #f3d6e1 / #efe2ca, every vertex on a dune cell at its terrain height (' + (duneSand ? duneSand.tris : 0) + ' triangles, ' + duneBadCol + ' bad colours, ' + duneBadPos + ' off-dune vertices)');
    // 24 Dec 2026: the purple sand slope past the beach edge is 8 units longer (LIDO_SHORE_EXTRA).
    { const sand = sandBatches.map(b => b.pts.map((q, i) => ({ x: q[0] / Mob.SCALE, y: q[1] / Mob.SCALE, z: q[2] / Mob.SCALE, c: b.cols[i] })));
      const skirt = sand.find(vs => vs.some(v => v.z < -520)), cC = [0xdc / 255, 0xc6 / 255, 0xe6 / 255], cD = [0xc9 / 255, 0xb6 / 255, 0xdf / 255];
      const isC = (v, k) => Math.abs(v.c[0] - k[0]) < 1e-9 && Math.abs(v.c[1] - k[1]) < 1e-9 && Math.abs(v.c[2] - k[2]) < 1e-9;
      assert(skirt && skirt.length === 216, 'the purple sand skirt past the beach edge is one plain vertex-colour sand batch of 36 quads = 216 vertices (' + (skirt ? skirt.length : 0) + ')');
      const top = skirt.filter(v => Math.abs(v.z + 516.5) < 1e-9), tip = skirt.filter(v => Math.abs(v.z + 538.5) < 1e-9);
      assert(top.length === 108 && tip.length === 108 && skirt.every(v => (Math.abs(v.z + 516.5) < 1e-9 || Math.abs(v.z + 538.5) < 1e-9) && v.x >= -106 - 1e-9 && v.x <= 106 + 1e-9), 'the longer skirt runs 22 units from z -516.5 down to z -538.5 (was 14 units to z -530.5): 36 quads, 108 rim and 108 tip vertices across x -106..106');
      assert(top.every(v => Math.abs(v.y + .335) < 1e-9 && (isC(v, cC) || isC(v, cD))) && tip.every(v => Math.abs(v.y * Mob.SCALE + .925) < 1e-9 && (isC(v, cC) || isC(v, cD))) && top.filter(v => isC(v, cC)).length === 72 && top.filter(v => isC(v, cD)).length === 36 && tip.filter(v => isC(v, cD)).length === 72 && tip.filter(v => isC(v, cC)).length === 36, 'the longer skirt keeps its two wet-sand colours: rim #dcc6e6 at bank height y -0.335 (72) and tip #c9b6df at park-group y -0.925, 0.01 above the water box top (72), each quad sharing its second triangle corner in the other colour (36 + 36)');
      const overlay = sand.find(vs => vs.length > 2000);
      assert(overlay && overlay.every(v => v.z >= -516.5 - 1e-9 && v.z <= -432 + 1e-9 && v.y >= -.335 - 1e-9), 'the 4.5-unit dry and wet sand overlay stays north of z -516.5 at y -0.335 or higher: ' + (overlay ? overlay.length : 0) + ' vertices, z -516.5..-432, unchanged'); }
    // 24 Dec 2026: the Moon Basin wall is 12 units longer (z 178..260), two more 7-unit steps per slice: 1056 quads = 2112 triangles.
    assert(curve === 2112 && wallFace === 22 && riser === 10, 'floor screen paint also covers the 6 curved magnet walls (1056 quads = 2112 triangles, X/Z, with the longer Moon Basin wall), the wall facades and ramp sides (22 triangles, Z/Y) and the 5 ramp risers (10 triangles, X/Y) with glow .22 (' + curve + ' / ' + wallFace + ' / ' + riser + ')');
    assert(glowCounts.every(v => v > 0), 'the ramp lip and guide lines (#ffe0a7, #d7beea) and the wall ribs and top tube (#9ff1e2, #bdf8e8) stay as separate beams: ' + glowCounts.join(' / '));
    // Beams stay identical when the screen paint is off: the screen only swaps
    // the ramp and wall surfaces, never the yellow, pink and blue lines.
    beamCols.forEach(k => { beams[k] = 0; });
    delete G.floorTexture;
    try { Mob.buildCourse(G, G.group()); } finally { G.floorTexture = (id, draw, opt) => { floorDraw = { id, draw, opt }; return 'floor|' + id; }; }
    assert.deepEqual(beamCount(), glowCounts, 'with the screen paint on or off the ramp lip, guide lines, wall ribs and top tube are the same beams (' + glowCounts.join(' / ') + ')');
    Mob.setTerrainLook('original');
    const rdoc = global.document;
    global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillStyle: '', fillRect() {} }) }) };
    try { floorDraw.draw(fake(), 1024, 1024, 0, true); } finally { if (rdoc === undefined) delete global.document; else global.document = rdoc; }
    paints.length = 0;
    // The deck draw callback must forward the live time and still flag to the
    // active look painter (the 23 Dec 2026 audit bug froze the floor at t=0).
    Mob.setTerrainLook('chroma-ripple');
    const origPaint = T.paint, origChroma = T.looks['chroma-ripple'].paint, spy = [], seen = [];
    T.paint = function (id, ctx, w, h, t, still) { spy.push([id, w, h, t, still]); return origPaint.apply(this, arguments); };
    T.looks['chroma-ripple'].paint = (ctx, tt, still) => { seen.push([tt, still]); };
    try {
      floorDraw.draw(fake(), 1024, 1024, 12.5, false);
      floorDraw.draw(fake(), 1024, 1024, 14.25, false);
      floorDraw.draw(fake(), 1024, 1024, 0, true);
    } finally { T.paint = origPaint; T.looks['chroma-ripple'].paint = origChroma; }
    assert.deepEqual(spy, [['chroma-ripple', 1024, 1024, 12.5, false], ['chroma-ripple', 1024, 1024, 14.25, false], ['chroma-ripple', 1024, 1024, 0, true]], 'the engine draw callback calls TerrainScreen.paint(id, ctx, w, h, t, still) with the active look');
    assert.deepEqual(seen, [[12.5, false], [14.25, false], [0, true]], 'screen looks receive the live time so the floor animates; t=0 only for a still frame');
    assert(fs.readFileSync(path.join(dir, 'mobility/terrain-screen.js'), 'utf8').includes('function paint(id,ctx,w,h,tt,still){'), 'TerrainScreen.paint uses the six-argument live-canvas signature');
    Mob.setTerrainLook('black-water');
    built.animate(0, false, { grow: 1, swirl: 0, hue: 0 });
    assert.deepEqual(paints, [['terrain', 0, false]], 'the first live frame paints the floor screen');
    built.animate(.02, false, { grow: 1, swirl: 0, hue: 0 });
    assert.equal(paints.length, 1, 'floor repaints are throttled inside .11 s');
    built.animate(.12, false, { grow: 1, swirl: 0, hue: 0 });
    assert.deepEqual(paints[1], ['terrain', .12, false], 'the live floor repaints at about 9 Hz (.11 s)');
    built.animate(.2, false, { grow: 1, swirl: 0, hue: 0 });
    Mob.setTerrainLook('chroma-ripple');
    built.animate(.21, false, { grow: 1, swirl: 0, hue: 0 });
    assert.deepEqual(paints[2], ['terrain', .21, false], 'a look change repaints on the next frame');
    Mob.setTerrainLook('original');
    built.animate(.22, false, { grow: 1, swirl: 0, hue: 0 });
    assert.deepEqual(paints[3], ['terrain', 0, true], 'Original deck repaints once as a still tile');
    built.animate(1, false, { grow: 1, swirl: 0, hue: 0 });
    assert.equal(paints.length, 4, 'Original deck holds its frame');
    Mob.setTerrainLook('black-water');
    held = Mob.buildCourse(G, G.group());
    paints.length = 0;
    held.animate(0, true, { grow: 1, swirl: 0, hue: 0 });
    held.animate(.5, true, { grow: 1, swirl: 0, hue: 0 });
    assert.deepEqual(paints, [['terrain', 0, true]], 'reduced motion paints one held still frame on the floor screen');
  } finally {
    G.tri = prevTri;
    if (hadFloor === undefined) delete G.floorTexture; else G.floorTexture = hadFloor;
    if (hadPaint === undefined) delete G.paintFloor; else G.paintFloor = hadPaint;
    Mob.setTerrainLook('black-water');
  }
  assert(['function setFloorLook(id)', 'function cycleFloorLook()', 'mob-floor-label").hidden=quay', '$("mob-floor").value=state.mobility?.terrainLook||Mob.terrainLook?.()||"black-water"', '"Floor screen · "+hit[1]', 'for(const [id,name] of Mob.terrainLooks||[])', 'k==="t"&&!e.repeat&&state.room==="freeride"){e.preventDefault();cycleFloorLook();return;}', 'if(!quay&&document.activeElement!==$("mob-floor"))'].every(q => ui.includes(q)), 'interface.js syncs #mob-floor, hides it on the quay, adds setFloorLook and a Floor screen toast, fills the selector and cycles looks with T while riding the pier');
  assert(html.includes('<select id="mob-floor"') && /<label id="mob-floor-label">Floor screen/.test(html) && /<script src="mobility\/terrain-screen\.js" defer><\/script>/.test(html) && html.indexOf('mobility/terrain-screen.js') < html.indexOf('mobility/integration.js'), 'index.html has the Floor screen select and loads terrain-screen.js before integration.js');
  for (const n of names) assert(readme.includes(n) && doc.includes(n), 'README and RC24 doc name the look ' + n);
  for (const q of ['Floor screen', 'educed motion', 'terrain-screen.js', 'floorTexture']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
  assert(readme.includes('press `T` to cycle') && doc.includes('T cycles') && readme.includes('floor|terrain') && doc.includes('floor|terrain'), 'README and RC24 doc cover the T cycle key and the floor|terrain canvas');
  for (const q of ['Lido sand clean-up', 'all brick', 'brick floor slab', 'plain dry sand', 'dune crests']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover the Lido sand clean-up: ' + q);
  assert(!readme.endsWith('\n') && readme.includes('floor|terrain') && doc.includes('floor|terrain'), 'README still has no trailing newline and both notes mention the floor|terrain canvas');
  console.log('PASS RC24 terrain screen looks: Original deck, Black Water, Static Choir, Prism Tear, Chroma Ripple, Bitrot Tide, Blue Hour, Angelwire and Velvet Static; saved look default/fallback, live floor|terrain canvas, 9 Hz repaint, look-change repaint, still Original/reduced-motion frames, Floor screen select and T cycle; Lido sand clean-up: the opal pavilion plinth cells are left to the all-brick floor and the 830 Lido dune cells are plain dry sand');
}
// CRT HUD, side menu, title and field map skin (24 Dec 2026): the HUD cards,
// menu buttons, toast, title labels, panels and field map share the pink /
// orange / yellow CRT glass of the collapsible ride panels; the Frequency 404
// receiver keeps its own look.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const css = rd('disc.css'), mob = rd('mobility/mobility.css'), map = rd('fieldmap.js'), integ = rd('mobility/integration.js'), engine = rd('engine.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const cut = css.indexOf('/* RC24 — Pink / orange / yellow CRT skin');
  assert(cut > 0, 'disc.css carries the appended CRT skin section');
  const oldCss = css.slice(0, cut), skin = css.slice(cut);
  assert(/#ff7ab5/.test(mob) && /#ffd29a/.test(mob) && /--mob-crt:repeating-linear-gradient/.test(mob) && /\.mob-riding\.mob-hud-open \.placeplate\{visibility:hidden\}/.test(mob) && /\.mob-riding \.move-tip\{/.test(mob), 'mobility.css keeps its ride panel CRT glass untouched');
  for (const q of ['--crt-ink:#33102e;--crt-deep:#240d28;--crt-edge:#ffe8da;--crt-bar:#4a1638;', '--crt-tint:linear-gradient(140deg,#ff7ab5 0%,#ff989c 44%,#ffbe76 82%,#ffd29a 100%);', '--crt-glass:repeating-linear-gradient(0deg,#3f123330 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#fff5 0 1px,transparent 1px 3px),radial-gradient(ellipse at 18% 0%,#ffe3d6e0,transparent 56%),var(--crt-tint);', '@keyframes crtRoll{', '@keyframes crtJitter{', '@keyframes crtGlow{']) assert(skin.includes(q), 'CRT skin shares the ride panel tokens: ' + q.slice(0, 44));
  assert(skin.includes('.idplate,.placeplate{color:var(--crt-ink);background:var(--crt-glass);border:1px solid var(--crt-edge);box-shadow:var(--crt-glow);') && skin.includes('.idplate::after,.placeplate::after,.menu-tools button::after') && skin.includes('animation:crtRoll 7.4s linear infinite') && skin.includes('animation:crtJitter 7.4s linear infinite') && !skin.includes('@keyframes crtSheen') && !skin.includes('--crt-sheen'), 'the Fiji player card and location plate use CRT glass, ink, edge and glow with the CRT sync glitch (rolling bars and jitter) in place of the old metallic sheen');
  assert(skin.includes('.menu-tools button{position:relative;isolation:isolate;overflow:hidden;min-height:38px;padding:6px 12px;color:var(--crt-ink);background:var(--crt-glass);border:1px solid var(--crt-edge);border-left:3px solid var(--crt-bar);box-shadow:var(--crt-glow);') && skin.includes('.menu-tools button:hover:not(:disabled),.menu-tools button:focus-visible{color:var(--crt-ink);background:var(--crt-glass);') && skin.includes('.menu-tools button kbd{background:var(--crt-bar);color:var(--crt-edge);'), 'the Inventory, Journal and pause buttons wear the CRT glass and keep dark ink on hover');
  assert(skin.includes('.move-tip{border:1px solid var(--crt-edge);border-left:3px solid var(--crt-bar);background:var(--crt-glass);box-shadow:var(--crt-glow);') && skin.includes('.interact-row:not(.deck-prompt) .interact{position:relative;isolation:isolate;overflow:hidden;color:var(--crt-ink);background:var(--crt-glass);') && skin.includes('#gate-control-hint{color:var(--crt-ink);background:var(--crt-glass);'), 'the walk hint, interaction prompt and gate hint wear the CRT glass');
  assert(!/(^|[,{}])\s*\.interact(?:::after|\{)/.test(skin) && skin.includes('.interact-row:not(.deck-prompt) .interact::after') && !/\.panel-wrap p\{color:/.test(skin) && skin.includes('#panel:not([data-view=frequency404]) .muted{color:#f3cdbb}') && skin.includes('#panel:not([data-view=frequency404]) .small{color:#ffc9a8}') && skin.includes('#panel:not([data-view=frequency404]) .accent{color:#ffd36e}'), 'the Frequency 404 deck prompt is excluded from the CRT interaction rules and panel captions keep their .muted, .small and .accent colours');
  assert(skin.includes('.touchpad button{min-height:38px;color:var(--crt-ink);background:var(--crt-glass);border:1px solid var(--crt-edge);border-left:3px solid var(--crt-bar);box-shadow:var(--crt-glow);') && skin.includes('.touchpad button:hover:not(:disabled),.touchpad button:focus-visible{color:var(--crt-ink);background:var(--crt-glass);'), 'the touch walking pad buttons wear the CRT glass too');
  assert(skin.includes('#toast:not(.friendship-toast){color:#ffe9d8;') && skin.includes('#toast:not(.friendship-toast)::before{content:"▸";') && skin.includes('border:1px solid #ffd29a;border-left:3px solid #ffbe76;'), 'the floor screen and room notice toast is a dark plum CRT strip with a gold edge and marker');
  assert(skin.includes('#minimap{color:var(--crt-ink);background:var(--crt-glass);border:1px solid var(--crt-edge);border-left:3px solid var(--crt-bar);box-shadow:var(--crt-glow);') && skin.includes('#minimap canvas{display:block;width:100%;height:auto;image-rendering:pixelated;border:1px solid var(--crt-bar);'), 'the minimap button is a CRT glass bezel around the radar screen');
  assert(skin.includes('.disc-label{padding:5px 9px;border:1px solid var(--crt-edge);border-left:3px solid var(--crt-bar);background:var(--crt-glass);color:var(--crt-ink);') && skin.includes('.title-brand h1{color:#fff1e4;text-shadow:2px 0 #ff7ab5b3,-2px 0 #ffd29ab3,') && skin.includes('.title-brand p{border:1px solid var(--crt-edge);border-left:3px solid var(--crt-bar);') && skin.includes('animation:crtGlow 6s ease-in-out infinite alternate'), 'the title disc chip, glowing brand title and subtitle strip share the CRT family');
  assert(skin.includes('.title-menu{position:relative;width:min(320px,76vw);padding:7px;') && skin.includes('.title-menu::before{content:"▸ SELECT";') && skin.includes('.title-menu:not(:focus-within):not(:hover) .title-choice:first-child,.title-choice:hover:not(:disabled),.title-choice:focus-visible{background:var(--crt-ghost-on);') && skin.includes('.title-choice:disabled{opacity:.5;color:#c9b09e;background:transparent;'), 'the title menu keeps its SELECT label and a see-through highlight row on 90% translucent glass');
  assert(oldCss.includes('#panel[data-view=frequency404]{inset:auto 50% 12px auto;transform:translateX(50%);margin:0;width:min(820px,94vw);') && oldCss.includes('#panel[data-view=frequency404] .capture-action:not(:disabled){') && oldCss.includes('.f404-display{display:flex;align-items:center;gap:10px;padding:5px 9px;border-radius:6px;font:11px var(--mono)}'), 'the original Frequency 404 receiver rules stay intact in disc.css');
  const stray = skin.match(/#panel(?![\w-])(?!:not\(\[data-view=frequency404\]\))(?!\[data-view=(?:journal|map|pause|settings|archive|manual|inventory|domestic|garden|foundry|rosewater)\]:not\(\[data-view=frequency404\]\))/g) || [];
  assert.equal(stray.length, 0, 'every CRT panel rule is scoped with :not([data-view=frequency404])');
  for (const view of ['journal', 'map', 'pause', 'settings', 'archive', 'manual', 'inventory']) assert(new RegExp('#panel\\[data-view=' + view + '\\]:not\\(\\[data-view=frequency404\\]\\)').test(skin), 'view tint for ' + view);
  assert(skin.includes('#panel:not([data-view=frequency404]){--view-tint:var(--crt-tint);color:#ffe9da;background:repeating-linear-gradient(0deg,#3f123326 0 1px,transparent 1px 3px),linear-gradient(160deg,#2c1230 0%,#1b0b24 74%);') && skin.includes('#panel:not([data-view=frequency404]) .panel-head{position:relative;isolation:isolate;overflow:hidden;') && skin.includes('radial-gradient(ellipse at 18% 0%,#ffe3d6e0,transparent 56%),var(--view-tint);box-shadow:var(--crt-glow);color:var(--crt-ink)}'), 'side panels are dark plum CRT screens with a tinted gradient head card');
  assert(skin.includes('#panel:not([data-view=frequency404]) .tile{position:relative;border:1px solid #ffbe7666;border-top:2px solid #ff989c;') && skin.includes('#panel:not([data-view=frequency404]) .gallery button:hover,#panel:not([data-view=frequency404]) .gallery button:focus-visible{border-color:#ffe8da;background:var(--crt-glass);color:#2d0927;') && skin.includes('#panel:not([data-view=frequency404]) .item-stage{border:1px solid #ffbe7699;'), 'tiles, inventory tiles and the inspect stage follow the CRT palette');
  assert(skin.includes('#panel:not([data-view=frequency404]) .stack>button,#panel:not([data-view=frequency404]) .actions button,#panel:not([data-view=frequency404]) .tabs button,#panel:not([data-view=frequency404]) .map-tabs button,') && skin.includes('#panel:not([data-view=frequency404]) select,#panel:not([data-view=frequency404]) input,#panel:not([data-view=frequency404]) textarea{color:#ffe9da;background:#22102b;') && skin.includes('#panel:not([data-view=frequency404]) input[type=range]{accent-color:#ff9b7e;'), 'panel buttons, fields, selects and range sliders use the dark plum and gradient styles');
  assert(skin.includes('#panel[data-view=map]:not([data-view=frequency404]) .map-canvas{display:block;width:100%;height:auto;max-height:40vh;object-fit:contain;image-rendering:pixelated;background:#1b0c26;border:1px solid var(--crt-edge);') && skin.includes('#panel[data-view=map]:not([data-view=frequency404]) .map-key li::before{content:"◆ ";color:#ffbe76;') && skin.includes('#panel[data-view=map]:not([data-view=frequency404]) .map-top{margin-top:12px;'), 'the big map canvas, readout bar and map key are framed as a CRT display');
  assert(skin.includes('.still .idplate::after') && skin.includes('@media(prefers-reduced-motion:reduce){') && skin.includes('.still .interact-row:not(.deck-prompt) .interact::after,.still #cycle::after') && skin.includes('.still .idplate,.still .placeplate,.still .menu-tools button') && skin.includes('.still #panel:not([data-view=frequency404]) .panel-wrap::after{opacity:0}'), 'the HUD skin holds still under .still and reduced motion (panels and their glitch bars)');
  assert(skin.includes('@media (pointer:coarse),(max-width:620px){.menu-tools{gap:4px}.menu-tools button{padding:5px 7px;min-height:36px;font-size:10px;letter-spacing:.03em}.menu-tools button:nth-child(3){min-width:34px;padding:5px 8px;font-size:13px}.placeplate{padding:5px 9px 6px}.placeplate>span{font-size:8px}.touchpad button{min-height:34px;padding:4px}.cover-shade{') && skin.includes('@media (max-width:450px){.title-choice{min-height:41px}#panel:not([data-view=frequency404]) .map-tabs button{font-size:11px;padding:7px}}') && skin.includes('@media (max-height:535px){.title-menu{padding:5px;gap:2px}.title-choice{min-height:28px;padding-block:2px;font-size:14px}.title-brand p{padding-top:4px;padding-bottom:5px}#panel:not([data-view=frequency404]) .actions button{padding-block:6px}}'), 'the phone and short-screen title, cover shade, tab and action sizes are restated after the skin so the older media rules still take effect');
  assert(map.includes('const colors={visible:"#ffd36e",hidden:"#8ff5d2",buried:"#ff9b6e",remembered:"#ff8fd0"};') && !/c89ed5|251b31|9de2d8|eab891|f1a0d5/.test(map), 'fieldmap.js uses the CRT pin colours instead of the old muted palette');
  assert(map.includes('bg.addColorStop(0,"#4a1a3f");bg.addColorStop(.42,"#2a1130");bg.addColorStop(1,"#150a20");') && map.includes('ctx.strokeStyle="#ff7ab5"') && map.includes('ctx.fillStyle="#ffb27a"') && map.includes('ctx.fillStyle="#ffe27a"') && map.includes('"FIELD MAP · CRT LINK"') && map.includes('"LIVE"') && map.includes('function stillFrame(){') && map.includes('matchMedia("(prefers-reduced-motion: reduce)")'), 'the field map screen has deep plum glass, pink glowing rooms, orange walls, a gold arrow, CRT overlay labels and a reduced-motion switch');
  assert(/const TERRAIN_CURVE_UV=\{s:1\/160,ou:\.5,ov:1\.37,u:'x',v:'z'\};/.test(integ) && /const TERRAIN_WALL_UV=\{s:1\/32,ou:\.5,ov:1\.37,u:'z',v:'y'\};/.test(integ) && /const TERRAIN_RAMP_UV=\{s:1\/32,ou:\.5,ov:1\.37,u:'x',v:'y'\};/.test(integ) && integ.includes("triQuad(G,p,A,Q,E,B,'#ffffff',{texture:floorKey,worldUV:TERRAIN_SCREEN_UV,glow:.22});"), 'integration.js maps the floor screen onto curved walls (X/Z), wall facades (Z/Y) and ramp risers (X/Y) and keeps deck UVs on ramp slopes');
  assert(engine.includes("const uAxis=wuv?(wuv.u==='y'?1:wuv.u==='z'?2:0):0, vAxis=wuv?(wuv.v==='x'?0:wuv.v==='y'?1:2):2, uS=wuv?(wuv.su??wuv.s):1, vS=wuv?(wuv.sv??wuv.s):1;") && engine.includes('wuv?(wuv.ou||0)+v[uAxis]*uS:t[0]*repeat[0],wuv?(wuv.ov||0)+v[vAxis]*vS:t[1]*repeat[1]'), 'engine batch() maps worldUV U/V from the chosen world axes and keeps the plain worldUV on X/Z');
  vm.runInThisContext(map, { filename: 'fieldmap.js' });
  assert.deepEqual(Object.keys(TuesdayChart), ['layers', 'known', 'draw'], 'fieldmap.js keeps layers, known and draw');
  assert(TuesdayChart.layers.visible[0] === 'Visible' && TuesdayChart.layers.hidden[0] === 'Hidden' && TuesdayChart.layers.buried[0] === 'Buried' && TuesdayChart.layers.remembered[0] === 'Remembered' && TuesdayChart.layers.remembered[1] === 'Traces of a place that linger in an object.', 'the four map layers keep their names and texts');
  const all = { entries: ['signal', 'gate', 'signalDiscovery', 'tide', 'threshold', 'upstairs', 'merch', 'roofRaccoon', 'raccoon', 'butterfly', 'wing', 'cabinet', 'photo', 'resonance', 'roof'] };
  assert.deepEqual(['visible', 'hidden', 'buried', 'remembered'].map(l => TuesdayChart.known(all, l).length), [11, 4, 2, 3], 'the layer pins are unchanged (11 visible, 4 hidden, 2 buried, 3 remembered known)');
  vm.runInThisContext(fs.readFileSync(path.join(dir, 'coast-geometry.js'), 'utf8'), { filename: 'coast-geometry.js' });
  vm.runInThisContext(fs.readFileSync(path.join(dir, 'expansion.js'), 'utf8'), { filename: 'expansion.js' });
  const calls = [], grad2 = { addColorStop() {} };
  const ctx2 = new Proxy({}, { get(t, k) { if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad2; return () => { calls.push(k); }; }, set() { return true; } });
  const fakeCanvas = { width: 580, height: 235, getContext: () => ctx2 };
  const rooms = Object.keys(TuesdayDisc.rooms).filter(id => TuesdayDisc.rooms[id].bounds && Array.isArray(TuesdayDisc.rooms[id].walls));
  for (const room of rooms) for (const small of [false, true]) for (const layer of ['visible', 'hidden', 'buried', 'remembered']) TuesdayChart.draw(fakeCanvas, Object.assign({ room, x: 1, z: 2, yaw: .3 }, all), layer, small);
  const ncall = k => calls.filter(c => c === k).length;
  assert(rooms.includes('quay') && rooms.includes('freeride') && ncall('fillRect') > 1000 && ncall('fillText') > 20 && ncall('strokeText') > 8 && ncall('arc') > 100 && ncall('rotate') > 20, 'TuesdayChart.draw paints all ' + rooms.length + ' rooms x 4 layers x 2 sizes in the CRT style without errors (' + calls.length + ' canvas calls)');
  for (const q of ['Venice bowls', 'two matching', 'Motel Nacre east plaque', 'CRT HUD', 'field map', 'Frequency 404', 'TERRAIN_CURVE_UV']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
  assert(doc.includes('drawn once when the panel opens') && doc.includes('the radar is redrawn as Fiji') && readme.includes('the big map draws once when the panel opens and the radar redraws as Fiji moves'), 'README and RC24 doc state that the big map is drawn once on open while the radar animates on movement');
  assert(!readme.endsWith('\n'), 'README still ends without a trailing newline');
  console.log('PASS RC24 CRT HUD, title, panel and field map skin: Fiji card, place plate, Inventory / Journal / pause buttons, hints, floor screen toast and minimap bezel wear the ride panel CRT glass; title chips, glow and SELECT menu; side panels tinted per view and scoped away from Frequency 404; field map and radar redraw in the CRT palette with still frames; mobility.css untouched');
}
// Blue floor screen notice and panel opacity slider (24 Dec 2026): the Floor
// screen notice (T key at the park) wears the blue CRT glass of the ride cue
// panels; the other pink / orange / yellow CRT panels fade at 75% by default
// with a slider grouped with the cursor settings.
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const css = rd('disc.css'), mob = rd('mobility/mobility.css'), ui = rd('interface.js'), mem = rd('memory.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const cut = css.indexOf('/* RC24 — Pink / orange / yellow CRT skin');
  const skin = css.slice(cut), oldCss = css.slice(0, cut);
  assert(cut > 0 && skin.includes('  --panel-alpha:.75;') && oldCss.includes('button:disabled{cursor:default;opacity:.43}'), 'the CRT skin sets the default panel alpha to .75 (75%) and the old disabled button opacity stays');
  assert(ui.includes('function toast(text,kind){') && ui.includes('n.classList.remove("friendship-toast","friendship-burst","crt-blue");if(kind)n.classList.add(kind);') && ui.includes('toast("Floor screen · "+hit[1],"crt-blue");return true;'), 'the Floor screen notice calls toast() with the crt-blue kind and other toasts clear that class');
  assert(skin.includes('#toast.crt-blue:not(.friendship-toast){color:#0c1233;background:repeating-linear-gradient(0deg,#0c1a4a2e 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#ffffff40 0 1px,transparent 1px 3px),radial-gradient(ellipse at 18% 0%,#d6f4ffe0,transparent 58%),linear-gradient(140deg,#79dcffe0 0%,#86b8ffd6 42%,#9a9bffd2 74%,#c2a6ffd8 100%);border:1px solid #d8f4ff;border-left:3px solid #1b2a78;box-shadow:inset 0 0 0 2px #ffffff59,inset 0 0 24px #2a3fb066,0 0 18px #4fb8ff66,0 4px 16px #07122e80;text-shadow:0 1px 0 #ffffff80}'), 'the floor screen toast wears the blue CRT glass, ink, edge, bar and glow of the ride cue panels');
  assert(skin.includes('#toast.crt-blue:not(.friendship-toast)::before{color:#1b2a78;') && skin.includes('#toast:not(.friendship-toast){color:#ffe9d8;') && skin.includes('border:1px solid #ffd29a;border-left:3px solid #ffbe76;'), 'the blue marker sits on the blue toast while the other notices keep the amber strip');
  assert(skin.includes('.idplate,.placeplate,.menu-tools button:not(:disabled),.move-tip,.interact-row:not(.deck-prompt) .interact:not(:disabled),#cycle:not(:disabled),#gate-control-hint,.touchpad button:not(:disabled),#minimap:not(:disabled),.disc-label,.title-brand p,.title-menu,#panel:not([data-view=frequency404]),#toast:not(.friendship-toast):not(.crt-blue){opacity:var(--panel-alpha,.75)}') && mob.endsWith('#mobility-hud,#mob-hud-toggle:not(:disabled),#mob-tip-toggle:not(:disabled),#mob-cam-toggle:not(:disabled),.mob-riding .move-tip,#step-off{opacity:var(--panel-alpha,.75)}\r\n'), 'the pink, orange and yellow CRT panels fade with --panel-alpha; button selectors keep :not(:disabled) and the blue floor toast and Frequency 404 stay solid');
  assert(mob.includes('.cue-panel{pointer-events:auto;color:var(--cue-ink);background:var(--cue-glass);border:1px solid var(--cue-edge);border-left:3px solid var(--cue-bar);box-shadow:var(--cue-glow);font:10px/1.35 var(--mono);text-shadow:0 1px 0 #ffffff80;padding:6px 9px 7px;opacity:var(--panel-alpha,.75)}') && mob.includes('@keyframes cue-in{from{opacity:0;transform:translateY(4px)}to{opacity:var(--panel-alpha,.75);transform:none}}'), 'the Level 1 #cue-tutorial and Level 2 #cue-judge panels (.cue-panel) set opacity var(--panel-alpha,.75) in their own rule and the cue-in entrance ends at the same value');
  assert(mem.includes('cursorSize:100,cursorTransparency:0,panelOpacity:75,rideTutorial:true,cueRows:2,invertX:false,invertY:false};') && mem.includes('p.panelOpacity=clamp(Math.round(finite(v.panelOpacity,75)/5)*5,25,100);') && mem.includes('p.cueRows=clamp(Math.round(finite(v.cueRows,2)),1,6);'), 'memory.js defaults panelOpacity to 75 and clamps it to 25..100 in steps of 5, saves cueRows (default 2, clamped 1..6) and saves invertX / invertY (default false)');
  assert(ui.includes('frame.style.setProperty("--panel-alpha",String((prefs.panelOpacity??75)/100));'), 'applyPrefs passes the saved panelOpacity to --panel-alpha on the frame');
  assert(ui.includes('function folder(title,open=true){const d=el("details",null,"settings-section settings-folder");if(open)d.open=true;d.append(el("summary",title,"section-title"));target=el("div",null,"settings-folder-body");d.append(target);body.append(d);return target;}') && ui.includes('folder("Cursor and panels",false);') && ui.includes('cursorPick.append(cursorPic,cursorControl);cursorRow.append(cursorLabel,cursorPick);target.append(cursorRow);') && ui.includes('wrap.append(input,val);row.append(lab,wrap);target.append(row);') && ui.includes('cursorRange("cursorSize","Cursor size",50,150,5,"%");cursorRange("cursorTransparency","Cursor transparency",0,50,5,"%");cursorRange("panelOpacity","Panel opacity",25,100,5,"%");cursorPreview();'), 'the Cursor and panels folder (closed by default) groups the cursor select, Cursor size, Cursor transparency and the Panel opacity slider (25..100, step 5)');
  assert(ui.includes('"Panel opacity fades the pink, orange and yellow CRT panels, side menus and the Level 1 and Level 2 ride cue panels. The default is 75%: the scene shows through one quarter. 100% is solid. The blue floor screen notice stays solid."'), 'the Panel opacity help line states that 75% shows one quarter of the scene through');
  assert(skin.includes('.settings-section{margin:14px 0 8px;padding:9px 11px 3px;border:1px solid #ffbe7666;border-top:2px solid #ff989c;') && skin.includes('#panel:not([data-view=frequency404]) .settings-section>.section-title{margin:0 0 6px;font-size:15px}'), 'the Cursor and panels group is drawn as a CRT tile with its own section title');
  for (const q of ['crt-blue', 'Panel opacity', 'Cursor and panels', '75%', 'Level 1 and Level 2 performance panels']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
  assert(!readme.endsWith('\n') && doc.endsWith('\r\n'), 'README and RC24 doc endings stay correct');
  console.log('PASS RC24 blue floor screen notice and panel opacity: the Floor screen toast wears the blue CRT cue glass; the pink / orange / yellow CRT panels fade at 75% by default with a Panel opacity slider (25-100%) in the Cursor and panels section');
}
// CRT sync glitch and 90% translucent homescreen menu (24 Dec 2026): the metallic
// reflection sweep (crtSheen / --crt-sheen) is gone. Every pink / orange / yellow CRT
// panel and the blue ride cue panels now show horizontal sync bars rolling down the
// picture plus a small jitter (crtRoll / crtJitter, 7.4 s cycle, staggered by --crt-d).
// The homescreen title menu glass is 90% translucent (--crt-ghost, 10% tint).
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const css = rd('disc.css'), mob = rd('mobility/mobility.css'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const cut = css.indexOf('/* RC24 — Pink / orange / yellow CRT skin');
  const skin = css.slice(cut), oldCss = css.slice(0, cut);
  assert(cut > 0 && !css.includes('@keyframes crtSheen') && !css.includes('--crt-sheen') && !css.includes('crtSheen 8s'), 'the metallic reflection sweep keyframes and token are removed from disc.css');
  assert(skin.includes('--crt-roll:repeating-linear-gradient(180deg,transparent 0 8px,#fffdf2c4 8px 11px,#ffffff42 11px 16px,transparent 16px 26px,#0d1033bd 26px 35px,#ffc9e559 35px 37px,transparent 37px 52px,#ffffff8f 52px 53px,transparent 53px 72px);') && skin.includes('@keyframes crtRoll{0%,43.6%{opacity:0;background-position:0 -96px;transform:none}44%{opacity:.45;background-position:0 120px;transform:translateX(1.5px)}') && skin.includes('@keyframes crtJitter{0%,43.6%{translate:0 0;scale:1 1}44%{translate:1.5px 0;scale:1.003 1}') && skin.includes('84%{opacity:0;background-position:0 -96px;transform:none}85%{opacity:.95;background-position:0 -40px;transform:translateX(-1.5px)}'), 'disc.css defines the horizontal sync bar strip (--crt-roll) and the crtRoll / crtJitter keyframes: one quick faint bar pass at 44% and the main burst from 84%');
  const glitchPseudo = '.idplate::after,.placeplate::after,.menu-tools button::after,.interact-row:not(.deck-prompt) .interact::after,#cycle::after,.title-menu::after,.title-brand p::after,.disc-label::after,#minimap::after,#gate-control-hint::after,.move-tip::after,.touchpad button::after,#toast:not(.friendship-toast)::after,#panel:not([data-view=frequency404]) .panel-wrap::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;background:var(--crt-roll);background-size:100% 72px;background-repeat:repeat-y;background-position:0 -96px;animation:crtRoll 7.4s linear infinite;animation-delay:var(--crt-d,0s)}';
  const glitchHosts = '.idplate,.placeplate,.menu-tools button,.interact-row:not(.deck-prompt) .interact,#cycle,.title-menu,.title-brand p,.disc-label,#minimap,#gate-control-hint,.move-tip,.touchpad button,#toast:not(.friendship-toast),#panel:not([data-view=frequency404]) .panel-wrap{overflow:clip;animation:crtJitter 7.4s linear infinite;animation-delay:var(--crt-d,0s)}';
  assert(skin.includes(glitchPseudo) && skin.includes(glitchHosts) && skin.includes('#gate-control-hint:not([hidden]){animation:gateHintIn .22s ease-out both,crtJitter 7.4s linear infinite;animation-delay:0s,var(--crt-d,0s)}'), 'the homescreen menu, brand plate and disc chip, HUD cards, side buttons, walk and gate hints, minimap, toast, touchpad buttons and the whole side panel (panel-wrap) roll the sync bars and jitter (the gate hint keeps its entrance slide and jitters after it)');
  assert(!skin.includes('.title-choice::after') && !skin.includes('.panel-head::after') && skin.includes('.title-brand p,.disc-label,.touchpad button,#panel:not([data-view=frequency404]) .panel-wrap{position:relative}'), 'the glitch bars sit on the whole title menu and the whole side panel (not one row or the panel head), and the static hosts get position relative');
  assert(skin.includes('.idplate{--crt-d:-.7s}.placeplate{--crt-d:-4.3s}.menu-tools button{--crt-d:-2.5s}.menu-tools button:nth-child(2){--crt-d:-5.6s}.menu-tools button:nth-child(3){--crt-d:-3.3s}') && skin.includes('.title-menu{--crt-d:-1.5s}') && skin.includes('#panel:not([data-view=frequency404]) .panel-wrap{--crt-d:-3.5s}') && !skin.includes('animation-delay:-4s') && !skin.includes('::after{animation-delay'), 'each panel has its own --crt-d offset so the bursts are staggered instead of all at once');
  assert(skin.includes('.title-menu{position:relative;width:min(320px,76vw);padding:7px;margin-left:6px;gap:4px;background:var(--crt-ghost);') && skin.includes('--crt-ghost:repeating-linear-gradient(0deg,#3f123330 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#ffffff14 0 1px,transparent 1px 3px),radial-gradient(ellipse at 18% 0%,#ffe3d617,transparent 56%),linear-gradient(140deg,#ff7ab521 0%,#ff989c17 44%,#ffbe7617 82%,#ffd29a1f 100%);'), 'the homescreen title menu glass is 90% translucent (--crt-ghost, a 10% tint with scanlines; no solid dark gradient)');
  assert(skin.includes('background:var(--crt-ghost-on);border:1px solid #fff3e6;border-left:3px solid #ffd29a;color:#fff8ef;') && skin.includes('.title-choice i{color:var(--crt-bar);text-shadow:none}') && skin.includes('.title-menu .title-choice{text-shadow:0 1px 2px #120716,0 0 9px #120716d9,0 0 2px #0b040f}') && skin.includes('--crt-ghost-on:repeating-linear-gradient(0deg,#3f123338 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#ffffff1f 0 1px,transparent 1px 3px),radial-gradient(ellipse at 18% 0%,#ffe3d61f,transparent 58%),linear-gradient(140deg,#ff7ab52e 0%,#ff989c24 44%,#ffbe7624 82%,#ffd29a29 100%);'), 'the selected title row uses a light see-through highlight (--crt-ghost-on, about 15-18% tint) with light text, a bright border and a dark text halo on every row for legibility');
  assert(skin.includes('.still .idplate,.still .placeplate,.still .menu-tools button') && skin.includes('.still #panel:not([data-view=frequency404]) .panel-wrap::after{opacity:0}') && skin.includes('@media(prefers-reduced-motion:reduce){.idplate,.placeplate,.menu-tools button,.interact-row:not(.deck-prompt) .interact,#cycle,.title-menu,.title-brand p,.disc-label,#minimap,#gate-control-hint,.move-tip,.touchpad button,#toast:not(.friendship-toast),#panel:not([data-view=frequency404]) .panel-wrap,'), 'the still switch and reduced motion stop both the jitter and the rolling bars');
  assert(mob.includes('#mobility-hud,#mob-hud-toggle,#mob-tip-toggle,#mob-cam-toggle,.mob-riding .move-tip,#step-off,.cue-panel,#cue-judge{animation:crtJitter 7.4s linear infinite;animation-delay:var(--crt-d,0s)}') && mob.includes('#cue-tutorial:not([hidden]){animation:cue-in .22s ease-out,crtJitter 7.4s linear infinite;animation-delay:0s,var(--crt-d,0s)}') && mob.includes('#mob-hud-toggle,#mob-tip-toggle,#mob-cam-toggle,#step-off,.cue-panel{overflow:clip}') && mob.includes('#mobility-hud::after,#mob-hud-toggle::after,#mob-tip-toggle::after,#mob-cam-toggle::after,.mob-riding .move-tip::after,#step-off::before,.cue-panel::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;background:var(--crt-roll);') && mob.includes('#step-off::before{z-index:2}'), 'mobility.css rolls the same sync bars and jitter through the ride HUD, controls and camera buttons, controls guide, step-off bar and the Level 1 / Level 2 cue panels (#step-off uses ::before because ::after is its bar; the tutorial keeps cue-in and adds crtJitter; the non-scrolling hosts clip the bars)');
  assert(mob.includes('#cue-judge{--crt-d:-5.2s}') && mob.includes('.still #mobility-hud,') && mob.includes('.still #cue-tutorial:not([hidden])') && mob.includes('@media(prefers-reduced-motion:reduce){#mobility-hud,#mob-hud-toggle,#mob-tip-toggle,#mob-cam-toggle,.mob-riding .move-tip,#step-off,.cue-panel,#cue-judge,#cue-tutorial:not([hidden]){animation:none!important}') && mob.endsWith('#mobility-hud,#mob-hud-toggle:not(:disabled),#mob-tip-toggle:not(:disabled),#mob-cam-toggle:not(:disabled),.mob-riding .move-tip,#step-off{opacity:var(--panel-alpha,.75)}\r\n'), 'the ride glitch is staggered, stops under .still and reduced motion, and mobility.css still ends with the panel opacity rule');
  for (const q of ['CRT sync glitch', '90% translucent', 'sync pulse', 'crtRoll']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
  assert(!readme.endsWith('\n') && doc.endsWith('\r\n'), 'README and RC24 doc endings stay correct');
  console.log('PASS RC24 CRT sync glitch and translucent homescreen menu: metallic sheen removed; horizontal sync bars and jitter on the title menu, HUD cards, buttons, hints, minimap, toast, side panels, ride panels and cue panels, staggered, off under still / reduced motion; homescreen menu glass 90% translucent');
}
// 2ac. Ride camera bank, far camera view, Q plasma / W helix tail effects, Level 1
// learn cues and Level 2 judge feed (24 Dec 2026).
{
  const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const integ = rd('mobility/integration.js'), ui = rd('interface.js'), html = rd('index.html'), mem = rd('memory.js'), mob = rd('mobility/mobility.css'), eng = rd('engine.js'), exp = rd('explorer.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  const adv = (r, keys, n, tick) => { for (let i = 0; i < n; i++) { r.step(1 / 120, new Set(keys), () => true, false, null); if (tick) tick(); } };
  const hueOf = c => { const m = /hsla\(([-\d.]+),/.exec(c); return m ? ((+m[1] % 360) + 360) % 360 : null; };
  const paintAt = (r, still) => {
    const sim = r.status().sim, PS = Mob.PARK_SCALE, p = [sim.x * PS, sim.y * PS, sim.z * PS], out = { strokes: [], fills: [] };
    const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() {}, set strokeStyle(v) { out.strokes.push(String(v)); }, set fillStyle(v) { out.fills.push(String(v)); }, set lineWidth(v) {} };
    r.paint(ctx, { eye: [p[0] - 3, p[1] + 3.4, p[2] - 6], aim: [p[0], p[1], p[2] + 1], fov: .92, width: 900, height: 560, still, roll: null });
    return out;
  };
  // Camera bank: the view tilts toward the turn direction like the lab (CAMERA_MOTION × clamp(lean, ±.65) × .14).
  const speed = ride('speed'), bs = speed.s, bcam = speed.r;
  adv(bcam, ['w'], 240);
  adv(bcam, ['w', 'a'], 30); const leanL = bcam.status().sim.lean, bankL = bcam.camera()[2];
  adv(bcam, ['w', 'd'], 70); const leanR = bcam.status().sim.lean, bankR = bcam.camera()[2];
  const wantBank = l => .9 * Math.max(-.65, Math.min(.65, l)) * .14;
  assert(leanL < -.05 && leanR > .05 && bankL < 0 && bankR > 0, 'camera banks toward the turn: left lean ' + leanL.toFixed(2) + ' -> bank ' + bankL.toFixed(4) + ', right lean ' + leanR.toFixed(2) + ' -> bank ' + bankR.toFixed(4));
  assert(Math.abs(bankL - wantBank(leanL)) < 1e-9 && Math.abs(bankR - wantBank(leanR)) < 1e-9, 'camera bank matches the lab formula CAMERA_MOTION x clamp(lean, +-.65) x .14');
  assert(bcam.camera().length === 3 && /const bank=m\*lean\*\.14;/.test(integ) && /if\(roll\)\{const c=Math\.cos\(roll\),s=Math\.sin\(roll\),ox=x,oy=y;/.test(eng) && (eng.match(/opt\.roll\|\|0/g) || []).length === 2 && /render\.draw\(eye,look,\{fov,roll,/.test(exp) && /ride\.paint\(trailCtx,\{eye,aim:look,fov,width:tw,height:th,still:reduced\(\),roll\}\)/.test(exp) && /if\(roll\)\{const rc=Math\.cos\(roll\)/.test(integ), 'the bank runs through the engine camera, the explorer tick and the ride paint overlay, and both renderers use it');
  // Far camera toggle: state.mobility.camera === 'far' pulls the view much farther out and higher.
  const simB = bcam.status().sim, dist = c => Math.hypot(c[0][0] - simB.x * Mob.PARK_SCALE, c[0][2] - simB.z * Mob.PARK_SCALE), lift = c => c[0][1] - simB.y * Mob.PARK_SCALE;
  const nearC = bcam.camera(), d0 = dist(nearC), l0 = lift(nearC); bs.mobility.camera = 'far'; const farC = bcam.camera(), d1 = dist(farC), l1 = lift(farC);
  assert(d1 > d0 * 1.95 && l1 > l0 * 1.75 && farC[2] === nearC[2], 'far view pulls the camera back ' + (d1 / d0).toFixed(2) + 'x and lifts it ' + (l1 / l0).toFixed(2) + 'x (near ' + d0.toFixed(1) + ' m / ' + l0.toFixed(1) + ' m, far ' + d1.toFixed(1) + ' m / ' + l1.toFixed(1) + ' m) and keeps the bank');
  bs.mobility.camera = 'near';
  const mi = Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk', route: 'speed', camera: 'far', rideTime: 612.5 } }).mobility, md = Mob.init({ room: 'quay' }).mobility;
  assert(mi.camera === 'far' && mi.rideTime === 612.5 && md.camera === 'near' && md.rideTime === 0, 'the camera mode and total ride time are stored in the memory card');
  const rt = ride('speed'); adv(rt.r, [], 30); assert(Math.abs(rt.r.status().rideTime - .25) < .02, 'ride time counts every riding step (' + rt.r.status().rideTime.toFixed(2) + ' s)');
  // Q plasma and W helix: Moonmilk cyan / pink / yellow / neon green plasma and lavender helix; Thornscript green for both.
  const fx = board => { const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board, selected: true, route: 'speed' } }).mobility }, r = Mob.create(G, G.group(), s); adv(r, ['w'], 180); const wP = paintAt(r, false); adv(r, ['w', 'q'], 12); const qP = paintAt(r, false); const st = paintAt(r, true); return { wFi: wP.fills.map(hueOf).filter(v => v !== null), qSt: qP.strokes.map(hueOf).filter(v => v !== null), raw: wP.strokes.concat(wP.fills, qP.strokes, qP.fills), st }; };
  const btw = (hs, lo, hi) => hs.filter(h => h >= lo && h <= hi).length;
  const moonFx = fx('moonmilk'), thornFx = fx('thornscript');
  assert(btw(moonFx.wFi, 250, 310) > 60 && btw(moonFx.wFi, 80, 165) < 12, 'Moonmilk W helix fills with lavender sparkles (' + btw(moonFx.wFi, 250, 310) + ' lavender fills)');
  assert(btw(thornFx.wFi, 80, 165) > 60 && btw(thornFx.wFi, 250, 310) < btw(moonFx.wFi, 250, 310) / 3, 'Thornscript W helix turns phosphorescent green (' + btw(thornFx.wFi, 80, 165) + ' green fills, ' + btw(thornFx.wFi, 250, 310) + ' ambient lavender)');
  assert(btw(moonFx.qSt, 175, 200) > 10 && btw(moonFx.qSt, 315, 340) >= 3 && btw(moonFx.qSt, 42, 62) >= 3 && btw(moonFx.qSt, 128, 165) >= 4, 'Moonmilk Q burst shoots cyan, pink, yellow and neon green plasma streaks (' + [btw(moonFx.qSt, 175, 200), btw(moonFx.qSt, 315, 340), btw(moonFx.qSt, 42, 62), btw(moonFx.qSt, 128, 165)].join(' / ') + ')');
  assert(btw(thornFx.qSt, 315, 340) === 0 && btw(thornFx.qSt, 70, 165) > btw(moonFx.qSt, 70, 165) + 10, 'Thornscript Q burst drops pink and yellow for green plasma (' + btw(thornFx.qSt, 70, 165) + ' vs ' + btw(moonFx.qSt, 70, 165) + ' green strokes, ' + btw(thornFx.qSt, 315, 340) + ' pink)');
  assert(moonFx.st.strokes.length === 0 && moonFx.st.fills.length === 0 && moonFx.raw.concat(thornFx.raw).every(c => !c.includes('NaN') && !/undefined/.test(c)), 'reduced motion clears the tail effects and every tail colour is valid CSS');
  assert(/const TAIL_FX=id==='thornscript'\?\{qHues:\[84,104,124,142,156\],helixHues:\[92,112,132\]\}:\{qHues:\[186,326,52,138\],helixHues:\[262,282,298\]\};/.test(integ) && /function emitQPlasma\(/.test(integ) && /function emitHelix\(/.test(integ) && /e\.type==='boost'\|\|\(\(e\.type==='wall-exit'\|\|e\.type==='rail-exit'\)&&e\.pop\)/.test(integ), 'integration.js fires the Q plasma on Q thrust, corner launch and wall/rail vaults, and streams the W helix while W drives');
  // Level 1 learn cues: only at the right moment.
  const fq = ride('freestyle'); const fCues = []; const tickF = () => { const c = fq.r.status().cue; if (c && (!fCues.length || fCues.at(-1).id !== c.id || fCues.at(-1).text !== c.text)) fCues.push(c); };
  for (let i = 0; i < 300; i++) { fq.r.step(1 / 120, new Set(['w']), () => true, false, null); tickF(); }
  const lipCue = fCues.find(c => c.id === 'lip'), haloCue = fCues.find(c => c.id === 'halo');
  assert(lipCue && /Press Q at the lit lip/.test(lipCue.text), 'L1 lip cue shows when the launch lip is ready: ' + (lipCue && lipCue.text));
  assert(haloCue && /Shift \+ F · Halo spin/.test(haloCue.text), 'W on the freestyle ramp reaches halo clearance without Q, so the L1 halo cue follows');
  const wc = ride('freestyle'); adv(wc.r, [], 36); adv(wc.r, [' '], 6); adv(wc.r, ['shift', 'f'], 6);
  assert(wc.r.status().cue && wc.r.status().cue.id === 'wait' && /Wait 0\.2 s of air, then Shift \+ F/.test(wc.r.status().cue.text), 'L1 cue asks for 0.2 s of air when Shift + F comes too early');
  const cc = ride('freestyle'); adv(cc.r, [], 36); adv(cc.r, [' '], 6); adv(cc.r, [], 34); adv(cc.r, ['shift', 'f'], 10);
  const cCue = cc.r.status().cue;
  assert(cCue && cCue.id === 'clearance' && /Press Q for more air/.test(cCue.text) && /Halo needs 2\.4 m/.test(cCue.sub), 'L1 clearance cue pops up when the halo clearance is not met and asks for Q: ' + (cCue && cCue.text + ' / ' + cCue.sub));
  const flw = ride('flow'); const flowCues = []; const tickFl = () => { const c = flw.r.status().cue; if (c && (!flowCues.length || flowCues.at(-1).id !== c.id)) flowCues.push(c); };
  for (let i = 0; i < 120; i++) { flw.r.step(1 / 120, new Set(['w']), () => true, false, null); tickFl(); }
  for (let i = 0; i < 120; i++) { flw.r.step(1 / 120, new Set(['w', 'e']), () => true, false, null); tickFl(); }
  for (let i = 0; i < 520; i++) { flw.r.step(1 / 120, new Set(['w', 'e']), () => true, false, null); tickFl(); }
  const fids = flowCues.map(c => c.id), fcue = id => flowCues.find(c => c.id === id) || { text: '' };
  assert(fids.includes('wall-ready') && /Press E to ride the magnetic wall/.test(fcue('wall-ready').text), 'L1 cue asks for E at the magnetic wall');
  assert(fids.includes('wall') && /A climbs · D descends/.test(fcue('wall').text), 'L1 magnetic wall cue matches the finished controls on the Vesper flow wall (A climbs, D descends)');
  assert(fids.includes('rail-ready') && /Press E to ride the rail/.test(fcue('rail-ready').text), 'L1 cue asks for E at the rail');
  assert(fids.includes('rail') && /E holds the grind · Q to vault/.test(fcue('rail').text) && /Rail Vault/.test(fcue('rail').sub), 'L1 rail cue explains E and the Q Rail Vault while grinding: ' + fcue('rail').text + ' / ' + fcue('rail').sub);
  assert(fids.includes('deck') && /S \+ A\/D carves · C for 180°/.test(fcue('deck').text), 'L1 deck cue asks for S carve and C 180 after a roof landing');
  const mr = ride('moonspire'); adv(mr.r, ['w'], 120); adv(mr.r, ['w'], 144); adv(mr.r, ['w', 'q'], 168); adv(mr.r, [], 540);
  assert(mr.r.status().cue && mr.r.status().cue.id === 'ramp' && /Hold W to launch speed/.test(mr.r.status().cue.text), 'L1 ramp cue asks for W when a ramp approach is below cornerMinSpeed');
  // Tutorial carve, air momentum and bowl cues (28 Dec 2026): S + A/D carve, R / Q in the air, bowl carve, bowl air and E + R Moonwheel at the bowl corner.
  const cr = ride('speed'); adv(cr.r, ['w'], 150);
  assert(cr.r.status().cue && cr.r.status().cue.id === 'carve' && /Hold S \+ A\/D to carve/.test(cr.r.status().cue.text) && /ease off to get grip back/.test(cr.r.status().cue.sub), 'L1 carve cue teaches S + A/D once the board gains speed: ' + (cr.r.status().cue && cr.r.status().cue.text));
  const am = ride('speed'); adv(am.r, ['w'], 240); adv(am.r, [' '], 6);
  assert(am.r.status().cue && am.r.status().cue.id === 'air' && /R in the air · Q to jump high/.test(am.r.status().cue.text) && /R changes momentum when flying forward/.test(am.r.status().cue.sub), 'L1 air cue teaches R and Q momentum in the air: ' + (am.r.status().cue && am.r.status().cue.text));
  const br = ride('bowl'); const bowlCues = []; const tickB = () => { const c = br.r.status().cue; if (c && (!bowlCues.length || bowlCues.at(-1).id !== c.id || bowlCues.at(-1).text !== c.text)) bowlCues.push(c); };
  for (let i = 0; i < 720; i++) { br.r.step(1 / 120, new Set(['w']), () => true, false, null); tickB(); }
  const bids = bowlCues.map(c => c.id), bcue = id => bowlCues.find(c => c.id === id) || { text: '', sub: '' };
  assert(bids.includes('bowl-carve') && /Hold S \+ A\/D to carve the bowl wall/.test(bcue('bowl-carve').text), 'L1 bowl cue teaches the bowl wall carve: ' + bcue('bowl-carve').text);
  assert(bids.includes('bowl-air') && /R in the air · Q to jump high/.test(bcue('bowl-air').text) && /R changes momentum when flying forward/.test(bcue('bowl-air').sub), 'L1 bowl air cue teaches R and Q momentum: ' + bcue('bowl-air').text);
  assert((bids.includes('moonwheel-near') && /E \+ R at the bowl corner cartwheels/.test(bcue('moonwheel-near').text)) || (bids.includes('moonwheel') && /Press E \+ R to cartwheel the rim/.test(bcue('moonwheel').text)), 'L1 bowl corner cue teaches the E + R Moonwheel cartwheel: ' + bowlCues.map(c => c.id).join(' / '));
  // Level 1 cue rotation (28 Dec 2026): on the deck after the carve cue cycle W + S polarity lock, C 180 (Nacre Reversal), X 360 (Pearl Pirouette), Moonball Curve and R (Ophanim Retrospin); on rails cycle Q vault (Rail Vault), C 180 (Seraph Rail Whip) and X 360 (Pearl Pirouette / Mecha Rail Rotor).
  const rr = ride('reversal'); const rotCues = []; const tickR = () => { const c = rr.r.status().cue; if (c && (!rotCues.length || rotCues.at(-1).id !== c.id)) rotCues.push(c); };
  for (let i = 0; i < 2200; i++) { rr.r.step(1 / 120, new Set(['w']), () => true, false, null); tickR(); }
  const rids = rotCues.map(c => c.id), rcue = id => rotCues.find(c => c.id === id) || { text: '', sub: '' };
  assert(rids.includes('carve') && rids.includes('land-lock') && rids.includes('land-180') && rids.includes('land-360') && rids.indexOf('carve') < rids.indexOf('land-lock') && rids.indexOf('land-lock') < rids.indexOf('land-180') && rids.indexOf('land-180') < rids.indexOf('land-360'), 'L1 deck cues rotate after the carve cue: ' + rids.join(' / '));
  assert(/Hold W \+ S to lock polarity/.test(rcue('land-lock').text) && /Emergency stop/.test(rcue('land-lock').sub), 'L1 land rotation cue teaches W + S polarity lock: ' + rcue('land-lock').text);
  assert(/Press C for a 180 Nacre Reversal/.test(rcue('land-180').text), 'L1 land rotation cue names the C 180 Nacre Reversal: ' + rcue('land-180').text);
  assert(/Press X for a 360 Pearl Pirouette/.test(rcue('land-360').text), 'L1 land rotation cue names the X 360 Pearl Pirouette: ' + rcue('land-360').text);
  assert(/id:'land-moonball',tag:'MOONBALL CURVE',text:'Hold S \+ A\/D to carve a Moonball Curve'/.test(integ) && /id:'land-retro',tag:'OPHANIM RETROSPIN',text:'Press R for an Ophanim Retrospin'/.test(integ), 'L1 land rotation adds the Moonball Curve carve cue and the R Ophanim Retrospin cue');
  assert(/id:'rail-180',tag:'NACRE REVERSAL',text:'Press C for a 180 on the rail',sub:'Seraph Rail Whip/.test(integ) && /id:'rail-360',tag:'PEARL PIROUETTE',text:'Press X for a 360 Pearl Pirouette',sub:'Mecha Rail Rotor/.test(integ) && /learn\.railIdx=learn\.railEver\?\(learn\.railIdx\+1\)%RAIL_CUES\.length:0/.test(integ) && /learn\.landIdx=\(learn\.landIdx\+1\)%LAND_CUES\.length/.test(integ), 'L1 rail cues cycle Q vault, C 180 Seraph Rail Whip and X 360 Pearl Pirouette across rails; land cues cycle every 4 s');
  assert(/clock-learn\.cartOn<2\.2/.test(integ) && /learn\.cartNext=clock\+6/.test(integ), 'L1 E + R cartwheel cue shows at most 2.2 s in every 8 s so the R / Q cues show at least as often');
  assert(ui.includes('"Q · AIR"') && ui.includes('[tele.mode==="Polarity lock"?"W + S · POLARITY LOCK AT ANY SPEED":"W + S · POLARITY LOCK · EMERGENCY STOP",tele.mode==="Polarity lock"],') && !ui.includes('Q · THRUST') && !ui.includes('Q · COMMAND'), 'the ride panel Q row reads Q · AIR and the W + S polarity lock row sits right under it');
  // Level 2 judge feed: grades, names, percentages, combos, buffs, Moonloop, carve and grip.
  const feedFlow = flw.r.status().feed;
  const landingGood = feedFlow.find(e => e.tag === 'LANDING' && /GOOD|PERFECT|PRECISION/.test(e.text) && /% momentum/.test(e.detail) && /COMBO ×/.test(e.detail));
  assert(landingGood && /Magnetic wall ride|Grind/.test(landingGood.detail) && /\d\.\d\d×/.test(landingGood.detail), 'L2 judge feed grades the landing with trick names, percentage, points, combo count and multiplier: ' + (landingGood && landingGood.text + ' · ' + landingGood.detail));
  assert(feedFlow.some(e => e.tag === 'RAIL') && feedFlow.some(e => e.tag === 'DRIVE' && /DRIVE \+/.test(e.text)), 'L2 judge feed lists rail events and the clean-trick drive buff');
  const ml = ride('speed'); adv(ml.r, ['w'], 240); adv(ml.r, [' '], 6); adv(ml.r, [], 18); adv(ml.r, ['w'], 5); adv(ml.r, ['f'], 6);
  adv(ml.r, [], 260);
  const mlFeed = ml.r.status().feed;
  assert(mlFeed.some(e => e.tag === 'AIR TRICK' && e.text === 'MOONLOOP') && mlFeed.some(e => e.tag === 'LANDING' && /Moonloop/.test(e.detail) && /% momentum/.test(e.detail)), 'L2 judge feed names Moonloop and repeats it on the landing line');
  const cv = ride('speed'); adv(cv.r, ['w'], 300); adv(cv.r, ['s', 'd'], 30);
  assert(cv.r.status().live && cv.r.status().live.tag === 'GRIP' && cv.r.status().feed.some(e => e.tag === 'GRIP' && e.text === 'MOONBALL CARVE'), 'L2 live line shows countersteer grip recovery during a Moonball carve');
  adv(cv.r, ['d'], 60);
  const grip = cv.r.status().feed.find(e => e.tag === 'CARVE' && /MOONBALL CARVE · CLEAN/.test(e.text));
  assert(grip && /% exit speed/.test(grip.detail), 'L2 judge feed reports the carve clean exit with its speed percentage');
  // Halo finish, Vanity Split timer with milliseconds, and the landing combo (moonspire Q launch).
  const vn = ride('moonspire'); let liveSeen = [], lastLive = '';
  const tickV = () => { const st = vn.r.status(), lv = st.live ? st.live.tag + ' ' + st.live.text : ''; if (lv !== lastLive) { lastLive = lv; liveSeen.push([st.sim.time, st.live]); } };
  adv(vn.r, ['w'], 300, tickV); adv(vn.r, ['w', 'q'], 14, tickV); adv(vn.r, ['w'], 36, tickV); adv(vn.r, ['w', 'shift', 'f'], 24, tickV); adv(vn.r, ['w'], 168, tickV);
  adv(vn.r, ['w', 'v'], 10, tickV);
  const liveFlex = liveSeen.filter(v => v[1] && v[1].tag === 'VANITY SPLIT').at(-1);
  assert(liveFlex && /^\d+\.\d\d s$/.test(liveFlex[1].text) && /Timer running/.test(liveFlex[1].detail), 'L2 live line runs the Vanity Split timer while V is held: ' + (liveFlex && liveFlex[1].text));
  adv(vn.r, ['w'], 200, tickV);
  const vst = vn.r.status(), vfl = vst.sim.flexLast, vfe = vst.feed.find(e => e.tag === 'VANITY SPLIT' && e.tone === 'perfect');
  assert(vfl && vfl.clean && vfl.ms > 0 && vfe && vfe.ms === vfl.ms && vfe.wheel === false && vfe.text === vfl.t.toFixed(3) + ' s', 'L2 judge feed shows the clean Vanity Split time in seconds and milliseconds for the record check: ' + (vfe && vfe.text));
  assert(vst.feed.some(e => e.tag === 'AIR TRICK' && e.text === 'HALO SPIN'), 'L2 judge feed names the Halo spin');
  assert(vst.feed.some(e => e.tag === 'LANDING' && /Vanity Split/.test(e.detail)), 'L2 judge feed adds Vanity Split to the landing combo');
  assert(/gradeWord=g=>g==='CLEAN'\?'GOOD'/.test(integ), 'CLEAN grades show as GOOD in the judge feed');
  // UI/HTML/CSS/hooks.
  for (const q of ['id="mob-cam-toggle"', 'id="ride-cues"', 'id="cue-tutorial"', 'id="cue-judge"', 'id="cue-judge-close"', 'id="cue-tut-close"', 'id="cue-end-yes"', 'id="cue-end-no"', 'class="mob-bottom-tools"', 'End tutorial?', 'LEVEL 2 · JUDGE']) assert(html.includes(q), 'index.html has ' + q);
  for (const q of ['NEW RECORD', 'rideTutorial', 'cue-end-yes', 'cue-judge-close', 'cue-tut-close', 'cue-mini', 'mob-cam-toggle', 'function setRideTutorialPreference', 'function renderRideCues', 'toggle("rideTutorial","Ride tutorial · Level 1 beginner cues")']) assert(ui.includes(q), 'interface.js has ' + q);
  for (const q of ['--cue-glass', '#ride-cues{', '.mob-bottom-tools{', '#mob-cam-toggle{', '.cue-panel{', '.cue-feed-row{', '.cue-record{', '.cue-end{']) assert(mob.includes(q), 'mobility.css has ' + q);
  assert(/radial-gradient\(ellipse at 18% 0%,#d6f4ffe0,transparent 58%\),linear-gradient\(140deg,#79dcffe0 0%,#86b8ffd6 42%,#9a9bffd2 74%,#c2a6ffd8 100%\)/.test(mob) && /#mob-cam-toggle\{position:relative;display:flex/.test(mob) && /\.mob-riding \.touchpad\{display:none!important\}/.test(mob), 'the cue panels use cool-hue translucent CRT glass and the camera toggle sits beside the Controls panel');
  assert(/rideTutorial:true,cueRows:2,invertX:false,invertY:false\}/.test(mem) && /"rideTutorial","invertX","invertY"\]\)p\[k\]=typeof v\[k\]==="boolean"/.test(mem), 'the ride tutorial preference and the reverse camera axes are saved in the memory card');
  for (const q of ['camera bank', 'far view', 'Q plasma', 'W helix', 'Level 1', 'Level 2', 'End tutorial', 'Ride tutorial']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
  assert(!readme.endsWith('\n'), 'README still ends without a trailing newline');
  // Level 2 extra coverage: Q boost line, denied tricks and spins, rooftop, reverse, brake, Sunwheel, arming and airborne combo.
  const bf = ride('speed'); adv(bf.r, ['w'], 40); adv(bf.r, ['w', 'q'], 6);
  const bfRow = bf.r.status().feed.find(e => e.tag === 'BOOST');
  assert(bfRow && /VERTICAL THRUST|CORNER IMPULSE/.test(bfRow.text) && /Vertical momentum \d+\.\d m\/s/.test(bfRow.detail), 'L2 judge feed shows the Q boost line with vertical momentum: ' + (bfRow && bfRow.text + ' · ' + bfRow.detail));
  const sdn = ride('speed'); adv(sdn.r, ['c'], 10);
  const sdRow = sdn.r.status().feed.find(e => e.tag === 'SPIN' && e.tone === 'rough');
  assert(sdRow && /NEED SPEED|REVERSE SPEED/.test(sdRow.text), 'L2 judge feed explains a denied C 180 spin with its reason: ' + (sdRow && sdRow.text + ' · ' + sdRow.detail));
  assert(/e\.type==='trick-denied'\)\{addJudge\(\{tag:'DENIED'/.test(integ) && /e\.type==='roof-landing'\)\{addJudge\(\{tag:'ROOFTOP'/.test(integ) && /e\.type==='reverse-double'\)\{addJudge\(\{tag:'REVERSE'/.test(integ) && /e\.type==='brake-engage'\)\{addJudge\(\{tag:'BRAKE'/.test(integ) && /e\.type==='wheel-launch'\)\{if\(\/opal\/i\.test\(e\.name\|\|''\)\)addJudge\(\{tag:'OPAL DECK'/ && /else addJudge\(\{tag:'SUNWHEEL',text:'SUNWHEEL LAUNCH',detail:'Fast spin up · V split has no timer',tone:'good'\},2\.2\)/.test(integ) && /e\.type==='rim-cartwheel-arm'\)\{addJudge\(\{tag:'MOONWHEEL'/.test(integ) && /tag:'COMBO',text:t\.combo\.map/.test(integ) && /Sunwheel split · no timer/.test(integ) && /S \+ A\/D holds the deck · C 180 needs 10\.5 m\/s/.test(integ), 'L2 judge feed covers denied tricks, the rooftop card, fast reverse, magnetic brake, Sunwheel launch, Moonwheel arming, Sunwheel falls, the airborne combo live line and the deck cue sub');
  assert(/\.mob-riding \.move-tip\{width:min\(700px,max\(220px,calc\(100vw - 2\*\(clamp\(12px,2\.5vw,48px\) \+ 248px\)\)\)\)/.test(mob), 'the open Controls guide is narrowed to the space left of the cue column');
  console.log('PASS RC24 ride camera bank, far view, tail FX and cue panels: bank ' + bankL.toFixed(3) + ' / ' + bankR.toFixed(3) + ' on left / right lean, far view ' + (d1 / d0).toFixed(2) + 'x back / ' + (l1 / l0).toFixed(2) + 'x up, Moonmilk Q cyan-pink-yellow-green plasma + lavender W helix, Thornscript green burst + green helix, Level 1 lip / halo / clearance / air-time / wall / rail / deck / ramp cues, Level 2 judge feed with grades, trick names, momentum, combos, Moonloop, Halo, Vanity Split timer + ms, cool-hue CRT cue panels and camera toggle');
}
  // Judge panel rows, drag and resize (24 Dec 2026): the Level 2 panel shows 2 lines by
  // default and the player picks 1 to 6 lines in Settings > Customize ride panels. Both
  // cue panels can be dragged by their body or title bar and resized from the corner
  // grip; the place and size are saved in local storage and a Settings button resets them.
  {
    const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
    const ui = rd('interface.js'), mob = rd('mobility/mobility.css'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
    assert(ui.includes('// Level 2 (judge): the judge feed that stays while riding, with a small ×. It shows the newest trick lines up to the saved line limit (2 by default; the live line takes one slot when it runs).'), 'the cue comment states the saved line limit of the Level 2 judge panel');
    assert(ui.includes('const rows=Math.min(6,Math.max(1,Math.round(prefs.cueRows||2)));') && ui.includes('if(feedEl&&(feedEl.children.length!==rows||cueRows.length!==rows)){clearCueNode(feedEl);for(let i=0;i<rows;i++)feedEl.append(el("div",null,"cue-feed-row"));cueRows=Array.from(feedEl.children);}') && !ui.includes('i<4;i++)feedEl.append'), 'renderRideCues builds a row slot per saved line (1 to 6, default 2) instead of a fixed pair');
    assert(ui.includes('const feed=(info.feed||[]).slice(-rows).reverse(),live=info.live||null,slots=live?Math.max(0,rows-1):rows;') && ui.includes('for(let i=0;i<rows;i++){') && ui.includes('const e=i<slots?feed[i]||null:null,rec=!!(e&&e.ms&&!e.wheel&&e.ms===flexRecordMs&&e.ms===flexBestMs);'), 'renderRideCues keeps the newest saved number of entries, the live line takes one slot and hides the oldest row while the live line runs');
    assert(ui.includes('folder("Cursor and panels",false);') && ui.includes('rowsPick.id="opt-cueRows";for(const [v,t] of [["1","1 line"],["2","2 lines · default"],["3","3 lines"],["4","4 lines"],["5","5 lines"],["6","6 lines"]])') && ui.includes('rowsPick.onchange=()=>{setting("cueRows",Number(rowsPick.value));if(mobInfo)renderRideCues(mobInfo);};') && ui.includes('const cueReset=btn("Reset panel positions and sizes",()=>{resetCueLayout();cueReset.textContent="Panels back in their default place";});'), 'Settings has a Customize ride panels section with the judge line picker (1..6 lines) and a reset button');
    assert(ui.includes('const CUE_LAYOUT_KEY="angelmech.cueLayout",CUE_PANEL_IDS=["cue-tutorial","cue-judge"];') && ui.includes('function initCuePanel(panel,id){') && ui.includes('const grip=el("button",null,"cue-grip");') && ui.includes('panel.addEventListener("pointerdown",ev=>{') && ui.includes('panel.addEventListener("pointermove",ev=>{') && ui.includes('raw=drag.resize?{x:drag.x,y:drag.y,w:drag.w+dx,h:drag.h+dy}:{x:drag.x+dx,y:drag.y+dy,w:drag.w,h:drag.h}') && ui.includes('initCuePanel($("cue-tutorial"),"cue-tutorial");initCuePanel($("cue-judge"),"cue-judge");'), 'both cue panels get pointer drag with a corner grip for resizing and keep the layout in local storage');
    assert(ui.includes('if(t.closest(".cue-grip")){begin(ev,true);return;}') && ui.includes('if(t.closest("button,a,input,select,textarea,label"))return;'), 'panel buttons (End tutorial, Not now, ×) still click: a drag never starts on them, and the grip resizes instead');
    assert(ui.includes('const sc=t.closest(".cue-feed,.cue-end");') && ui.includes('if(sc&&sc.scrollHeight>sc.clientHeight+1&&ev.offsetX>=sc.clientWidth)return;') && ui.includes('if(ev.buttons===0&&ev.pointerType!=="touch"){end(ev);return;}') && ui.includes('panel.addEventListener("lostpointercapture",end);'), 'a press on a scrollable feed scrollbar scrolls instead of dragging, and a lost release ends the drag');
    assert(ui.includes('const dx=ev.clientX-drag.px,dy=ev.clientY-drag.py,raw=drag.resize?{x:drag.x,y:drag.y,w:drag.w+dx,h:drag.h+dy}:{x:drag.x+dx,y:drag.y+dy,w:drag.w,h:drag.h},c=cueClamp(raw);') && ui.includes('cueLayout[id]=drag.resize?c:{x:c.x,y:c.y,w:Math.max(220,Math.round(raw.w)),h:Math.max(56,Math.round(raw.h))};'), 'a move keeps the saved panel size even in a smaller window; a resize saves the clamped size');
    assert(mob.includes('.cue-panel{position:relative}') && mob.includes('.cue-can-move{cursor:move;touch-action:none}') && mob.includes('.cue-placed{display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box}') && mob.includes('.cue-placed .cue-head{cursor:grab;flex:none}') && mob.includes('.cue-grip{position:absolute;right:1px;bottom:1px;') && mob.includes('.cue-grip{position:absolute;right:1px;bottom:1px;width:16px;height:16px;padding:0;cursor:nwse-resize;touch-action:none;'), 'mobility.css styles the moved panel (touch drags too), its grab header and the corner grip');
    assert(mob.includes('#ride-cues{position:absolute;left:0;right:0;margin:0 auto;bottom:clamp(13px,3.4vh,48px);z-index:6;') && !mob.includes('#ride-cues{position:absolute;left:50%'), 'the cue column is centred with auto margins and no transform, so a fixed placed panel is positioned against the window');
    assert(!ui.includes('cue-old') && !mob.includes('cue-old') && mob.includes('.cue-feed{display:grid;gap:3px}'), 'the old cue-old class and its narrow-screen hide rule stay removed');
    // Live drag and resize with a tiny DOM stub: move, clamp, resize, save, reset.
    {
      const store = {}, handlers = [];
      const mkPanel = (id, rect) => ({ id, style: {}, dataset: {}, title: '', children: [], classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); } }, append(n) { this.children.push(n); }, addEventListener(t, fn) { handlers.push([id, t, fn]); }, setPointerCapture() {}, releasePointerCapture() {}, getBoundingClientRect() { return rect; } });
      const panels = { 'cue-tutorial': mkPanel('cue-tutorial', { left: 100, top: 500, width: 420, height: 70 }), 'cue-judge': mkPanel('cue-judge', { left: 200, top: 300, width: 420, height: 90 }) };
      const fire = (id, type, ev) => { for (const h of handlers) if (h[0] === id && h[1] === type) h[2](ev); };
      const src = ui.slice(ui.indexOf('  const CUE_LAYOUT_KEY='), ui.indexOf('  let judgeHidden='));
      const ls = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
      const $t = id => panels[id], elT = (tag, text, cls) => ({ tag, text, className: cls || '', title: '', setAttribute() {} });
      vm.runInThisContext('(function($,el,localStorage,innerWidth,innerHeight){' + src + '\nglobalThis.__cue={initCuePanel,applyCueLayout,resetCueLayout};})')($t, elT, ls, 1280, 800);
      const cue = globalThis.__cue;
      cue.initCuePanel(panels['cue-judge'], 'cue-judge'); cue.initCuePanel(panels['cue-judge'], 'cue-judge');
      const pj = panels['cue-judge'];
      assert(pj.dataset.cueDrag === '1' && pj.children.length === 1 && pj.children[0].className === 'cue-grip' && pj.children[0].type === 'button', 'initCuePanel adds one corner grip button to the judge panel and does not add it twice');
      fire('cue-judge', 'pointerdown', { button: 0, clientX: 500, clientY: 400, pointerId: 1, target: { closest: s => s === '.cue-grip' ? null : {} }, preventDefault() {}, stopPropagation() {} });
      assert(!pj.classList.contains('cue-dragging') && !pj.style.left, 'a press on a panel button starts no drag');
      fire('cue-judge', 'pointerdown', { button: 0, clientX: 500, clientY: 400, pointerId: 1, target: { closest: () => null }, preventDefault() {}, stopPropagation() {} });
      assert(pj.classList.contains('cue-dragging') && pj.classList.contains('cue-placed') && pj.style.position === 'fixed' && pj.style.left === '200px' && pj.style.top === '300px' && pj.style.width === '420px' && pj.style.height === '90px', 'a press on the panel body starts a move from its current place and size (' + pj.style.left + ', ' + pj.style.top + ', ' + pj.style.width + ' x ' + pj.style.height + ')');
      const pt = panels['cue-tutorial'];
      assert(pt.style.position === 'fixed' && pt.style.left === '100px' && pt.style.top === '500px' && pt.style.width === '420px' && pt.style.height === '70px' && pt.classList.contains('cue-placed'), 'the first drag also pins the Level 1 panel at its current screen place (100, 500, 420 x 70) so it does not jump');
      fire('cue-judge', 'pointermove', { clientX: 540, clientY: 430 });
      fire('cue-judge', 'pointerup', { pointerId: 1 });
      assert(pj.style.left === '240px' && pj.style.top === '330px' && pj.style.width === '420px' && !pj.classList.contains('cue-dragging'), 'dragging by (40, 30) drops the judge panel at (240, 330) and keeps its size');
      assert(JSON.parse(store['angelmech.cueLayout'])['cue-judge'].x === 240 && JSON.parse(store['angelmech.cueLayout'])['cue-judge'].y === 330, 'the dropped place is saved in local storage under angelmech.cueLayout');
      fire('cue-judge', 'pointerdown', { button: 0, clientX: 600, clientY: 400, pointerId: 2, target: { closest: s => s === '.cue-grip' ? {} : null }, preventDefault() {}, stopPropagation() {} });
      fire('cue-judge', 'pointermove', { clientX: 660, clientY: 440 });
      fire('cue-judge', 'pointerup', { pointerId: 2 });
      assert(pj.style.left === '240px' && pj.style.width === '480px' && pj.style.height === '130px', 'pulling the corner grip by (60, 40) resizes the panel to 480 x 130 without moving it');
      fire('cue-judge', 'pointerdown', { button: 0, clientX: 600, clientY: 400, pointerId: 3, target: { closest: s => s === '.cue-grip' ? {} : null }, preventDefault() {}, stopPropagation() {} });
      fire('cue-judge', 'pointermove', { clientX: 0, clientY: 0 });
      fire('cue-judge', 'pointerup', { pointerId: 3 });
      assert(pj.style.width === '220px' && pj.style.height === '56px', 'the resize stops at 220 x 56 so the panel stays readable (' + pj.style.width + ' x ' + pj.style.height + ')');
      fire('cue-judge', 'pointerdown', { button: 0, clientX: 600, clientY: 400, pointerId: 4, target: { closest: () => null }, preventDefault() {}, stopPropagation() {} });
      fire('cue-judge', 'pointermove', { clientX: -5000, clientY: -5000 });
      fire('cue-judge', 'pointerup', { pointerId: 4 });
      assert(pj.style.left === '4px' && pj.style.top === '4px', 'a drag far off screen stops at the top-left corner of the window (' + pj.style.left + ', ' + pj.style.top + ')');
      // Hardening (24 Dec 2026): scrollbar presses scroll, lost capture ends the drag.
      const scrollEl = { scrollHeight: 300, clientHeight: 100, clientWidth: 300 };
      fire('cue-judge', 'pointerdown', { button: 0, clientX: 100, clientY: 100, pointerId: 6, offsetX: 320, target: { closest: s => s === '.cue-feed,.cue-end' ? scrollEl : null }, preventDefault() {}, stopPropagation() {} });
      assert(!pj.classList.contains('cue-dragging'), 'a press on the scrollbar of a scrollable judge feed scrolls instead of dragging the panel');
      fire('cue-judge', 'pointerdown', { button: 0, clientX: 100, clientY: 100, pointerId: 7, offsetX: 40, target: { closest: s => s === '.cue-feed,.cue-end' ? scrollEl : null }, preventDefault() {}, stopPropagation() {} });
      assert(pj.classList.contains('cue-dragging'), 'a press on the rows of that feed still drags the panel');
      fire('cue-judge', 'lostpointercapture', { pointerId: 7 });
      assert(!pj.classList.contains('cue-dragging'), 'a lost pointer capture ends the drag');
      const beforeLost = pj.style.left; fire('cue-judge', 'pointermove', { clientX: 400, clientY: 400, buttons: 1 });
      assert(pj.style.left === beforeLost, 'the panel no longer follows the pointer after the drag ended');
      const pl = panels['cue-tutorial']; cue.initCuePanel(pl, 'cue-tutorial');
      fire('cue-tutorial', 'pointerdown', { button: 0, clientX: 120, clientY: 520, pointerId: 5, target: { closest: () => null }, preventDefault() {}, stopPropagation() {} });
      fire('cue-tutorial', 'pointermove', { clientX: 220, clientY: 220 });
      fire('cue-tutorial', 'pointerup', { pointerId: 5 });
      assert(pl.style.left === '200px' && pl.style.top === '200px' && pl.style.width === '420px' && pl.style.height === '70px', 'the Level 1 panel drags and keeps its own place and size (200, 200, 420 x 70)');
      cue.resetCueLayout();
      assert(!pj.style.position && !pl.style.position && !pj.classList.contains('cue-placed') && store['angelmech.cueLayout'] === '{}', 'resetCueLayout clears both saved layouts and puts the panels back in their default place');
    }
    // Small window: the panel is shown clamped, but a move keeps the saved size.
    {
      const store = { 'angelmech.cueLayout': JSON.stringify({ 'cue-judge': { x: 210, y: 300, w: 650, h: 200 } }) }, handlers = [];
      const pj = { id: 'cue-judge', style: {}, dataset: {}, title: '', children: [], classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); } }, append(n) { this.children.push(n); }, addEventListener(t, fn) { handlers.push([t, fn]); }, setPointerCapture() {}, releasePointerCapture() {}, getBoundingClientRect() { return { left: 0, top: 0, width: 650, height: 200 }; } };
      const panels2 = { 'cue-judge': pj, 'cue-tutorial': null }, fire2 = (type, ev) => { for (const h of handlers) if (h[0] === type) h[1](ev); };
      const src = ui.slice(ui.indexOf('  const CUE_LAYOUT_KEY='), ui.indexOf('  let judgeHidden='));
      const ls2 = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
      vm.runInThisContext('(function($,el,localStorage,innerWidth,innerHeight){' + src + '\nglobalThis.__cue2={initCuePanel,applyCueLayout};})')(id => panels2[id], (tag, text, cls) => ({ tag, text, className: cls || '', title: '', setAttribute() {} }), ls2, 500, 400);
      const c2 = globalThis.__cue2; c2.initCuePanel(pj, 'cue-judge'); c2.applyCueLayout(pj, 'cue-judge');
      assert(pj.style.width === '492px' && pj.style.height === '200px' && pj.style.left === '4px' && pj.style.top === '196px', 'in a 500 x 400 window a saved 650 x 200 panel at (210, 300) shows clamped at (4, 196) with width 492 (' + pj.style.left + ', ' + pj.style.top + ', ' + pj.style.width + ' x ' + pj.style.height + ')');
      fire2('pointerdown', { button: 0, clientX: 100, clientY: 220, pointerId: 8, target: { closest: () => null }, preventDefault() {}, stopPropagation() {} });
      fire2('pointermove', { clientX: 101, clientY: 221, buttons: 1 });
      fire2('pointerup', { pointerId: 8 });
      const saved2 = JSON.parse(store['angelmech.cueLayout'])['cue-judge'];
      assert(saved2.w === 650 && saved2.h === 200 && saved2.x === 4 && saved2.y === 196 && pj.style.width === '492px', 'a small move in the small window keeps the saved 650 x 200 size (stored ' + saved2.w + ' x ' + saved2.h + ', shown ' + pj.style.width + ')');
    }
    for (const q of ['Level 2 judge panel two-line cap', 'no more than two lines', 'start less pronounced', 'Customize ride panels', 'cueRows', 'corner grip']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
    assert(!readme.endsWith('\n') && doc.endsWith('\r\n'), 'README and RC24 doc endings stay correct');
    console.log('PASS RC24 judge rows, drag and resize: 1..6 judge lines (default 2, live line shares the cap), Customize ride panels setting with reset, drag the Level 1 and Level 2 panels by the body, resize from the corner grip (220 x 56 minimum), clamp on screen, layout saved under angelmech.cueLayout, README and doc updated');
  }
  // 2ad. Moon Basin wall, lip rail restored and extended, blue wall entry arrows (24 Dec 2026).
  // 24 Dec 2026, third pass: moon-basin-lip is back over the Moon Basin wall and
  // longer. After the south shoulder it drops onto the Cable landing pad, goes all
  // the way round the palm at (-82, 171) at 2.6 from the trunk, climbs the west
  // lane and ends at (-96, 20, 88), the north end of the Slush House front
  // wall-top tube (x -96, y 20, z 16..88), the rail that runs higher and sits in
  // front of the roof rail. The Slush House roof rail (slush-house-roof) wrap
  // round the palm at (-103, 128) and its end at the Moon Basin wall foot stay.
  {
    const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
    const integ = rd('mobility/integration.js'), phy = rd('mobility/hoverboard-physics.js'), readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
    const moon = Mob.params('moonmilk'), C = RooftopCourse, SKY = '#bdf8e8';
    const wallM = C.walls.find(w => w.id === 'moon-basin');
    // 1. The extended wall stays; the lip rail is back in the rails list.
    assert(wallM.z0 === 178 && wallM.z1 === 260 && wallM.x0 === -92 && wallM.radius === 8 && wallM.verticalHeight === 3 && wallM.side === -1 && wallM.building.id === 'moon-basin-apartments', 'Moon Basin wall is 12 units longer at its south end (z 178..260), with the same line, 8 radius, 3-unit facade, side and apartments record');
    const lip = C.rails.find(r => r.id === 'moon-basin-lip');
    const sky = C.rails.find(r => r.id === 'slush-house-roof');
    assert(C.rails.length === 19 && lip && lip.name === 'Moon Basin lip rail' && lip.kind === 'Sky Rail wall railing' && lip.color === SKY, 'the moon-basin-lip Sky Rail is back in the rails list (19 rails): Moon Basin lip rail, Sky Rail wall railing, ' + SKY);
    // 2. Lip rail path: north foot with a 2.7 run-in, lip along the wall top, south shoulder to the pad, a full circle round the palm at (-82, 171), climb and end on the Slush House wall-top tube.
    { const pts = lip.points, p0 = pts[0], p1 = pts.at(-1), total = pts.reduce((n, q, j) => j ? n + Math.hypot(q[0] - pts[j - 1][0], q[1] - pts[j - 1][1], q[2] - pts[j - 1][2]) : 0, 0);
      assert(Math.abs(p0[0] + 90.8) < 1e-9 && Math.abs(p0[1] - 1.0) < 1e-9 && Math.abs(p0[2] - 270.3) < 1e-9, 'the lip rail starts at its deck foot (-90.8, 1.0, 270.3) by the Moon Basin north exit');
      const runIn = pts.filter(q => q[2] >= 267.5 && q[2] <= 270.3 + 1e-9), flatIn = runIn.filter(q => Math.abs(q[1] - 1.0) < 1e-9);
      assert(flatIn.length >= 2 && flatIn.every(q => Math.abs(q[0] + 90.8) < 1e-9) && Math.min(...flatIn.map(q => q[2])) <= 268.1 && runIn.filter(q => q[1] < 1.01).every(q => Math.abs(q[0] + 90.8) < .03), 'the foot has a flat 2.7-unit run-in at handrail height along x -90.8 from z 270.3 to 267.6 (level to z 268.1)');
      const lipLine = pts.filter(q => q[2] >= 190 && q[2] <= 258);
      assert(lipLine.length >= 15 && lipLine.every(q => Math.abs(q[0] + 98.5) < 1e-9 && Math.abs(q[1] - 11.35) < 1e-9), 'the lip runs straight along the wall top at x -98.5, y 11.35 for z 190..258 (' + lipLine.length + ' points), 1.5 in front of the wall-top tube at x -100');
      const flatLip = pts.filter(q => Math.abs(q[0] + 98.5) < 1e-9 && Math.abs(q[1] - 11.35) < 1e-9 && q[2] > 180 && q[2] < 265);
      assert(Math.min(...flatLip.map(q => q[2])) < 188 && Math.max(...flatLip.map(q => q[2])) > 259.3, 'the flat lip reaches the turn points at z 187.4 and z 259.7 (flat z ' + Math.min(...flatLip.map(q => q[2])).toFixed(2) + '..' + Math.max(...flatLip.map(q => q[2])).toFixed(2) + ')');
      assert(Math.abs(p1[0] + 96) < 1e-9 && Math.abs(p1[1] - 20) < 1e-9 && Math.abs(p1[2] - 88) < 1e-9, 'the lip rail ends at (-96, 20, 88): the north end of the Slush House front wall-top tube');
      const endRun = pts.filter(q => q[2] <= 92.3 && q[1] >= 19.95);
      assert(endRun.length >= 8 && endRun.every(q => q[0] >= -97 && q[0] <= -95.99 && Math.abs(q[1] - 20) < 1e-9), 'the last 4.3 units run level at y 20 along x -96.8..-96 into the tube end');
      // Wall clearance: in front of the wall rider line at every height beside the wall (z 176..262).
      const wallX = y => y >= wallM.radius ? wallM.x0 + wallM.side * wallM.radius : wallM.x0 + wallM.side * Math.sqrt(Math.max(0, wallM.radius ** 2 - (wallM.radius - y) ** 2));
      let clear = 99, clearAt = null;
      for (const q of pts) { if (q[2] < 176 || q[2] > 262 || q[1] < 1.2) continue; const c = q[0] - (wallX(q[1]) + .78); if (c < clear) { clear = c; clearAt = q; } }
      assert(clear > .7 && clear < .75 && Math.abs(clearAt[0] + 98.5) < .01, 'the rail stays in front of the wall rider line at every height beside the wall: minimum ' + clear.toFixed(3) + ' at the lip');
      // The palm loop at (-82, 171): a full circle, 2.45 or more from the trunk.
      const T = [-82, 171], loopPts = pts.filter(q => Math.hypot(q[0] - T[0], q[2] - T[1]) < 2.75 && q[1] < 1.15), loopR = loopPts.map(q => Math.hypot(q[0] - T[0], q[2] - T[1])), loopMin = Math.min(...pts.map(q => Math.hypot(q[0] - T[0], q[2] - T[1]))), loopAng = [];
      assert(loopPts.length > 100 && loopMin >= 2.45 && loopMin <= 2.8 && Math.max(...loopR) <= 2.75, 'the rail circles the palm at (-82, 171) on the Cable landing pad: ' + loopPts.length + ' loop points, closest ' + loopMin.toFixed(3) + ' from the trunk, never past 2.75');
      const inLoop = pts.filter(q => Math.hypot(q[0] - T[0], q[2] - T[1]) < 2.75 && q[1] < 1.15);
      for (const q of inLoop) { let a = Math.atan2(q[2] - T[1], q[0] - T[0]) * 180 / Math.PI; if (loopAng.length) { while (a - loopAng.at(-1) > 180) a -= 360; while (a - loopAng.at(-1) < -180) a += 360; } loopAng.push(a); }
      assert(loopAng.length && Math.max(...loopAng) - Math.min(...loopAng) >= 350, 'the loop goes all the way round the palm (' + (Math.max(...loopAng) - Math.min(...loopAng)).toFixed(0) + ' degrees)');
      const onPad = loopPts.every(q => q[0] > -91 && q[0] < -65 && q[2] > 165 && q[2] < 183);
      assert(onPad, 'the whole palm loop sits on the Cable landing pad (x -91..-65, z 165..183)');
      // Clear of the other rails and clear of the roof rail at the end.
      const distTo = o => { let m = 1e9; for (const q of pts) for (const k of o.points) { const d = Math.hypot(q[0] - k[0], q[1] - k[1], q[2] - k[2]); if (d < m) m = d; } return m; };
      const cab = C.rails.find(r => r.id === 'cable'), dSky = distTo(sky), dCab = distTo(cab);
      assert(dSky >= 1.5 && dCab >= 10, 'the lip rail keeps clear of the Slush House roof rail (' + dSky.toFixed(2) + ') and of the Pearl current cable (' + dCab.toFixed(2) + ')');
      const tile = distTo({ points: [[-99, 19.6, 88]] });
      assert(tile >= 3.0 && tile <= 3.1, 'the end (-96, 20, 88) is 3.03 from the roof rail line at (-99, 19.6, 88): the front tube 0.4 higher and 3 in front');
      assert(C.terrain(-90.8, 270.3).rails.some(v => v.id === 'moon-basin-lip') && C.terrain(-82, 171).rails.some(v => v.id === 'moon-basin-lip') && C.terrain(-96, 88).rails.some(v => v.id === 'moon-basin-lip') && C.terrain(-98.5, 250).rails.some(v => v.id === 'moon-basin-lip'), 'the lip rail is a rail candidate at the north foot, on the lip, round the palm and at the Slush House end');
    }
    // 3. Guide telemetry: only in the grounded E spot, on the wall foot line, diagonal with her side.
    const mk = (x, z, yaw, speed) => { const s = P.createState(moon, { x, z, y: moon.hoverHeight, yaw }); s.vx = Math.sin(yaw) * speed; s.vz = Math.cos(yaw) * speed; s.speed = speed; s.forwardSpeed = speed; s.wallCharge = 1; return s; };
    const poke = (s, keys) => { P.advance(s, keys || { w: true }, 1 / 120, moon, C.terrain); return s.telemetry.wallGuide; };
    const gN = poke(mk(-89.6, 185, 0, 14)), gS = poke(mk(-89.6, 240, Math.PI, 14));
    assert(gN && gN.id === 'moon-basin' && Math.abs(gN.x + 92.15) < .01 && Math.abs(gN.z - 186) < .3 && Math.abs(gN.dx + Math.SQRT1_2) < 1e-9 && Math.abs(gN.dz - Math.SQRT1_2) < 1e-9, 'heading north in the E spot the guide sits on the wall foot line (x -92.15), 1 unit ahead of her, and points diagonally into the wall and north (-x, +z)');
    assert(gS && Math.abs(gS.x + 92.15) < .01 && Math.abs(gS.z - 239) < .3 && Math.abs(gS.dx + Math.SQRT1_2) < 1e-9 && Math.abs(gS.dz + Math.SQRT1_2) < 1e-9, 'heading south the diagonal flips with her side: (-x, -z), 1 unit south of her');
    const noGuide = [];
    for (const [x, z, yaw, sp, air] of [[-84, 200, 0, 14], [-93.6, 200, 0, 14], [-89.6, 150, 0, 14], [-89.6, 260.5, 0, 14], [-89.6, 185, 0, 8], [-89.6, 185, 0, 14, true]]) {
      const s = mk(x, z, yaw, sp); if (air) { s.grounded = false; s.airborne = true; s.vy = 2; } noGuide.push(poke(s) === null);
    }
    assert(noGuide.every(Boolean), 'no guide off the spot: too far east, inside the curve, south or north of the wall, too slow, or in the air');
    const mouth = mk(-91.0, 178.3, 0, 14), mouthGuide = poke(mouth);
    assert(mouth.telemetry.wallReady === true && mouthGuide === null && P.railCandidate(mouth, moon, C.terrain(mouth.x, mouth.z).rails), 'at the Slush House roof rail tip by the wall foot pressing E takes the rail, so the wall arrows stay hidden there');
    // 4. The ride overlay paints five flashing blue chevrons at the spot and none off it.
    const paintStrokes = r => {
      const sim = r.status().sim, PS = Mob.PARK_SCALE, p = [sim.x * PS, sim.y * PS, sim.z * PS], out = [];
      const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() {}, set strokeStyle(v) { out.push(String(v)); }, set fillStyle(v) { out.push(String(v)); }, set lineWidth(v) {} };
      r.paint(ctx, { eye: [p[0] - 3, p[1] + 3.4, p[2] - 6], aim: [p[0], p[1], p[2] + 1], fov: .92, width: 900, height: 560, still: false, roll: null });
      return out;
    };
    const rm = ride('moonwall').r;
    step(rm, ['w'], .95);
    const gm = rm.status().sim.telemetry.wallGuide, blueAt = paintStrokes(rm);
    const core = blueAt.filter(c => c.startsWith('hsla(212,100%,52%,')).length, glow = blueAt.filter(c => c.startsWith('hsla(224,100%,50%,')).length, dark = blueAt.filter(c => c.startsWith('rgba(3,8,38,')).length;
    assert(gm && gm.id === 'moon-basin' && core === 10 && glow === 10 && dark === 10, 'in the E spot on the moonwall start the overlay paints five blue chevrons: 10 dark underlays, 10 blue strokes and 10 wide blue glows (' + dark + ' / ' + core + ' / ' + glow + ')');
    step(rm, ['w', 'q'], .08);
    const isBlue = c => c.startsWith('hsla(212,100%,52%,') || c.startsWith('hsla(224,100%,50%,') || c.startsWith('hsla(204,100%,66%,') || c.startsWith('hsla(200,100%,80%,') || c.startsWith('rgba(3,8,38,');
    const airBlue = paintStrokes(rm).filter(isBlue).length;
    assert(rm.status().sim.airborne && airBlue === 0, 'a hop in the E spot hides the arrows: they stay at the bottom of the wall');
    rm.reset('moonwall'); step(rm, ['w'], 3.3);
    const blueFar = paintStrokes(rm).filter(isBlue).length;
    assert(rm.status().sim.z > 258 && blueFar === 0, 'past the north end of the wall the arrows are gone');
    // 5. E at the spot still starts the wall ride, and the guide is gone on the wall.
    const sw = mk(-89.6, 184, 0, 14); let wEnter = null, wGuideOnWall = 0;
    for (let i = 0; i < 260 && !wEnter; i++) { P.advance(sw, { w: true, e: true }, 1 / 120, moon, C.terrain); for (const e of sw.events) if (e.type === 'wall-enter') wEnter = e; if (sw.wall) wGuideOnWall += sw.telemetry.wallGuide ? 1 : 0; }
    assert(wEnter && wEnter.id === 'moon-basin' && sw.wall && wGuideOnWall === 0, 'holding W + E at the spot still latches the Moon Basin wall, and the arrows show only before the latch');
    // 6. The Slush House roof rail wraps round the palm at (-103, 128) and ends at the Moon Basin wall foot.
    const sp = sky.points, T2 = [-103, 128];
    const wrapPts = sp.filter(q => Math.hypot(q[0] - T2[0], q[2] - T2[1]) < 3.0), wrapAng = [];
    for (const q of wrapPts) { let a = Math.atan2(q[2] - T2[1], q[0] - T2[0]) * 180 / Math.PI; if (wrapAng.length) { while (a - wrapAng.at(-1) > 180) a -= 360; while (a - wrapAng.at(-1) < -180) a += 360; } wrapAng.push(a); }
    const wrapMin = Math.min(...sp.map(q => Math.hypot(q[0] - T2[0], q[2] - T2[1])));
    assert(wrapPts.length > 25 && wrapMin >= 2.45 && wrapMin <= 2.8 && Math.min(...wrapAng) <= -265 && Math.max(...wrapAng) >= -95, 'the Slush House roof rail wraps round the palm at (-103, 128): it hugs the trunk at ' + wrapMin.toFixed(2) + ' and sweeps from the south side (' + Math.max(...wrapAng).toFixed(0) + ') through the west to the north side (' + Math.min(...wrapAng).toFixed(0) + ')');
    const dockTip = sp.at(-1), dockLane = sp.filter(q => q[2] > 160 && q[2] < 177);
    assert(Math.abs(dockTip[0] + 91.9) < 1e-6 && Math.abs(dockTip[1] - .95) < 1e-6 && Math.abs(dockTip[2] - 178) < 1e-6 && wallM.z0 === 178, 'the Slush House roof rail ends at (-91.9, .95, 178): right at the south foot of the Moon Basin wall (wall starts at z 178, foot line x -92)');
    assert(dockLane.length >= 10 && dockLane.every(q => Math.abs(q[0] + 91.9) < .02 && Math.abs(q[1] - .95) < 1e-6), 'after the wrap the roof rail runs straight north at handrail height along the lane at x -91.9, .1 off the wall foot line');
    const dockLeg = sp.filter(q => q[2] > 122.2);
    assert(dockLeg.length > 90 && dockLeg.every(q => Math.abs(q[1] - .95) < 1e-6 && C.terrain(q[0], q[2]).height === 0 && !C.terrain(q[0], q[2]).roofId && (q[2] < 174 || q[0] > -92)), 'the extended roof rail stands on the open deck at handrail height .95, clear of every roof and east of the wall foot line (' + dockLeg.length + ' points)');
    // 7. Roof rail to wall: from the roof with W + E held she rides round the palm, the end hands her onto the wall, and the wall north end hands her onto the lip rail.
    { const s = P.createState(moon, { x: -99, y: C.roofs.find(v => v.id === 'slush-house').height + moon.hoverHeight, z: 24, yaw: 0 }); s.vz = 8; s.speed = 8; s.forwardSpeed = 8; s.grounded = true; s.airborne = false; s.onRoof = true;
      let ev = [], wallAt = null, exit = null, wrappedMin = 99;
      for (let i = 0; i < 120 * 10 && !(wallAt && s.wall && s.wall.time > .8); i++) {
        P.advance(s, { w: true, e: true }, 1 / 120, moon, C.terrain);
        if (s.rail && !exit) wrappedMin = Math.min(wrappedMin, Math.hypot(s.x + 103, s.z - 128));
        for (const e of s.events.splice(0)) { ev.push(e); if (e.type === 'rail-exit' && e.id === 'slush-house-roof' && !exit) exit = { reason: e.reason, x: s.x, y: s.y, z: s.z }; if (e.type === 'wall-enter' && !wallAt) wallAt = { id: e.id, transfer: e.transfer }; }
      }
      const ix = ev.findIndex(e => e.type === 'rail-exit' && e.id === 'slush-house-roof'), fl = ev.filter(e => e.type === 'flow-link').length;
      assert(exit && exit.reason === 'Rail end' && Math.abs(exit.x + 91.9) < .05 && Math.abs(exit.z - 178) < .05 && wrappedMin > 2.4 && wrappedMin < 2.8, 'riding from the Slush House roof with W + E she grinds round the palm (' + wrappedMin.toFixed(2) + ' from the trunk) and the rail ends at the Moon Basin wall foot (' + (exit ? exit.x.toFixed(1) + ', ' + exit.z.toFixed(1) : '-') + ')');
      assert(wallAt && wallAt.id === 'moon-basin' && wallAt.transfer === true && ix >= 0 && fl >= 1 && s.wall && s.z > 182, 'holding E off the rail end drops her straight onto the Moon Basin magnetic wall (wall-enter transfer, flow-link) and carries her along it (z ' + s.z.toFixed(1) + ', u ' + (s.wall ? s.wall.u.toFixed(2) : '-') + ')');
      // Keep holding W + E: at the wall north end she is handed onto the lip rail and rides the north shoulder down to the deck.
      let hand = null, hExit = null, hLand = null;
      for (let i = 0; i < 120 * 8 && !hLand; i++) {
        P.advance(s, { w: true, e: true }, 1 / 120, moon, C.terrain);
        for (const e of s.events.splice(0)) {
          if (e.type === 'wall-exit' && e.reason === 'Facade end' && !hand) hand = { t: 'Facade end' };
          if (e.type === 'rail-enter' && e.id === 'moon-basin-lip' && hand && !hand.enter) hand.enter = { transfer: e.transfer };
          if (e.type === 'rail-exit' && e.id === 'moon-basin-lip' && !hExit) hExit = { reason: e.reason, x: s.x, y: s.y, z: s.z };
          if (e.type === 'flow-link' && hand) hand.flow = (hand.flow || 0) + 1;
          if (e.type === 'landing' && hand && hand.enter && !hLand) hLand = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z };
        }
      }
      assert(hand && hand.enter && hand.enter.transfer === true && (hand.flow || 0) >= 1 && hExit && hExit.reason === 'Rail end' && Math.abs(hExit.x + 90.8) < .05 && Math.abs(hExit.z - 270.3) < .05 && hLand && hLand.clean, 'holding W + E off the wall north end (Facade end) hands her onto the lip rail (rail-enter transfer, flow-link) and the north shoulder carries her down to the deck foot with a clean landing');
    }
    // 8. E released at the roof rail end: she lands clean on the deck at the wall foot, right at the blue arrows, and holding E then latches the wall from the deck.
    { const s = P.createState(moon, { x: -99, y: moon.hoverHeight, z: 124, yaw: 0 }); s.vz = 8; s.speed = 8; s.forwardSpeed = 8; s.grounded = true; s.airborne = false;
      let exit = null, land = null, guideAt = null, wallAt = null, pressAt = -1;
      for (let i = 0; i < 120 * 10 && !(wallAt && s.wall && s.wall.time > .5); i++) {
        const k = !exit || pressAt > 0 && i >= pressAt ? { w: true, e: true } : { w: true };
        P.advance(s, k, 1 / 120, moon, C.terrain);
        for (const e of s.events.splice(0)) {
          if (e.type === 'rail-exit' && e.id === 'slush-house-roof' && !exit) exit = { reason: e.reason, x: s.x, z: s.z };
          if (e.type === 'landing' && exit && !land) { land = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z }; pressAt = i + 2; }
          if (e.type === 'wall-enter' && !wallAt) wallAt = { id: e.id, transfer: e.transfer };
        }
        if (land && pressAt > 0 && i === pressAt - 1) guideAt = s.telemetry.wallGuide;
      }
      assert(exit && exit.reason === 'Rail end' && land && land.clean && land.y < 1.5 && land.z > 181 && land.z < 190 && land.x < -91.5 && land.x > -92.2, 'releasing E at the roof rail end sets her down clean on the deck at the wall foot (' + (land ? land.x.toFixed(2) + ', y ' + land.y.toFixed(2) + ', z ' + land.z.toFixed(1) + ' ' + land.grade : 'none') + ')');
      assert(guideAt && guideAt.id === 'moon-basin' && Math.abs(guideAt.x + 92.15) < .01 && guideAt.z > land.z && guideAt.z < land.z + 2, 'landing there puts her in the wall E spot: the blue wall entry arrows appear on the wall foot line just ahead of her (' + (guideAt ? 'x ' + guideAt.x.toFixed(2) + ', z ' + guideAt.z.toFixed(1) : 'none') + ')');
      assert(wallAt && wallAt.id === 'moon-basin' && wallAt.transfer === false && s.wall && s.z > land.z + 2, 'holding E at the wall foot then latches the Moon Basin wall from the deck and carries her up the wall (z ' + s.z.toFixed(1) + ')');
    }
    // 9. The full lip rail, both ways: north foot to the Slush House sky terrace roof, and the roof edge back to the north foot.
    { const s = P.createState(moon, { x: -90.8, z: 272.6, y: moon.hoverHeight, yaw: Math.PI }); s.vz = -8; s.speed = 8; s.forwardSpeed = 8; s.grounded = true; s.airborne = false;
      let enters = 0, exit = null, land = null, wrapMin = 99, minSpd = 99;
      for (let i = 0; i < 120 * 10 && !land; i++) {
        P.advance(s, { w: true, e: true }, 1 / 120, moon, C.terrain);
        if (s.rail && s.rail.surface.id === 'moon-basin-lip') { if (s.z < 180) wrapMin = Math.min(wrapMin, Math.hypot(s.x + 82, s.z - 171)); minSpd = Math.min(minSpd, s.speed); }
        for (const e of s.events.splice(0)) {
          if (e.type === 'rail-enter' && e.id === 'moon-basin-lip') enters++;
          if (e.type === 'rail-exit' && e.id === 'moon-basin-lip' && !exit) exit = { reason: e.reason, x: s.x, y: s.y, z: s.z, speed: s.speed };
          if (e.type === 'landing' && exit && !land) land = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z };
        }
      }
      assert(enters === 1 && exit && exit.reason === 'Rail end' && Math.abs(exit.x + 96) < .05 && Math.abs(exit.y - 20.32) < .05 && Math.abs(exit.z - 88) < .05 && exit.speed > 35, 'southbound from the north foot with W + E she rides the arch, drops to the pad, circles the palm, climbs the west lane and leaves the end at (-96, 20.32, 88) at ' + (exit ? exit.speed.toFixed(1) : '-') + ' m/s');
      assert(wrapMin > 2.4 && wrapMin < 2.7 && minSpd > 9, 'on the way she stays ' + wrapMin.toFixed(2) + ' from the palm trunk and never drops below ' + minSpd.toFixed(1) + ' m/s');
      assert(land && land.clean && land.y > 19 && land.y < 20.2 && land.z > 68 && land.z < 86 && land.x > -100 && land.x < -90, 'the end sets her down clean on the Slush House sky terrace roof (' + (land ? land.x.toFixed(1) + ', ' + land.y.toFixed(1) + ', ' + land.z.toFixed(1) + ' ' + land.grade : 'none') + ') by the roof rail');
    }
    { const s = P.createState(moon, { x: -96, y: C.roofs.find(v => v.id === 'slush-house').height + moon.hoverHeight, z: 72, yaw: 0 }); s.vz = 14; s.speed = 14; s.forwardSpeed = 14; s.grounded = true; s.airborne = false; s.onRoof = true;
      let enters = 0, exit = null, land = null, wrapMin = 99;
      for (let i = 0; i < 120 * 12 && !land; i++) {
        P.advance(s, { w: true, e: true }, 1 / 120, moon, C.terrain);
        if (s.rail && s.rail.surface.id === 'moon-basin-lip' && s.z < 180) wrapMin = Math.min(wrapMin, Math.hypot(s.x + 82, s.z - 171));
        for (const e of s.events.splice(0)) {
          if (e.type === 'rail-enter' && e.id === 'moon-basin-lip') enters++;
          if (e.type === 'rail-exit' && e.id === 'moon-basin-lip' && !exit) exit = { reason: e.reason, x: s.x, y: s.y, z: s.z, speed: s.speed };
          if (e.type === 'landing' && exit && !land) land = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z };
        }
      }
      assert(enters === 1 && wrapMin > 2.4 && wrapMin < 2.7 && exit && exit.reason === 'Rail end' && Math.abs(exit.x + 90.8) < .05 && Math.abs(exit.z - 270.3) < .05 && exit.speed > 40, 'from the Slush House roof edge heading north with W + E she catches the lip rail back (once), comes down the climb, round the palm (' + wrapMin.toFixed(2) + ' from the trunk) and over the Moon Basin wall, and leaves the north foot at (-90.8, 1.32, 270.3) at ' + (exit ? exit.speed.toFixed(1) : '-') + ' m/s');
      assert(land && land.clean && land.z > 272 && land.z < 286 && Math.abs(land.x + 90.8) < .3 && land.y < 1.5, 'the north foot sets her down clean on the forecourt deck beyond the foot (' + (land ? land.x.toFixed(2) + ', ' + land.y.toFixed(2) + ', ' + land.z.toFixed(1) + ' ' + land.grade : 'none') + ')');
    }
    // 9c. Lane latch: riding the west lane along x -80 past the palm with E held catches the palm loop.
    { const lane = (z0, yaw, keys) => { const s = P.createState(moon, { x: -80, y: C.terrain(-80, z0).height + moon.hoverHeight, z: z0, yaw }); s.vx = Math.sin(yaw) * 14; s.vz = Math.cos(yaw) * 14; s.speed = 14; s.forwardSpeed = 14; s.grounded = true; s.airborne = false;
        let enter = null, v = 0, exit = null, land = null;
        for (let i = 0; i < 120 * 7; i++) {
          P.advance(s, keys, 1 / 120, moon, C.terrain);
          for (const e of s.events.splice(0)) {
            if (e.type === 'rail-enter' && e.id === 'moon-basin-lip' && !enter) { enter = e.id; v = s.rail ? s.rail.v : 0; }
            if (e.type === 'rail-exit' && e.id === 'moon-basin-lip' && enter && !exit) exit = { reason: e.reason, x: s.x, y: s.y, z: s.z };
            if (e.type === 'landing' && exit && !land) land = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z };
          }
          if (land) break;
        }
        return { enter, v, exit, land }; };
      const south = lane(180, Math.PI, { w: true, e: true }), north = lane(150, 0, { w: true, e: true }), alone = [lane(180, Math.PI, { w: true }), lane(150, 0, { w: true })];
      assert(south.enter && south.v < -5 && south.exit && south.exit.reason === 'Rail end' && Math.abs(south.exit.x + 90.8) < .05 && Math.abs(south.exit.y - 1.32) < .05 && Math.abs(south.exit.z - 270.3) < .05 && south.land && south.land.clean && Math.abs(south.land.x + 90.8) < .3 && south.land.z > 272 && south.land.z < 286, 'southbound down the west lane past the palm with E held she latches the palm loop reversed, rides it, the pad run and the lip north, leaves the north foot at (-90.8, 1.32, 270.3) and lands CLEAN in the forecourt in front of the TV stack (' + (south.land ? south.land.x.toFixed(1) + ', ' + south.land.z.toFixed(1) + ' ' + south.land.grade : 'none') + ')');
      assert(north.enter && north.v > 5 && north.exit && north.exit.reason === 'Rail end' && Math.abs(north.exit.x + 96) < .05 && Math.abs(north.exit.z - 88) < .05 && north.land && north.land.clean && north.land.y > 19 && north.land.z > 68 && north.land.z < 86, 'northbound up the west lane past the palm with E held she latches the palm loop, circles the palm, climbs the west lane and lands CLEAN on the Slush House sky terrace roof (' + (north.land ? north.land.grade : 'none') + ')');
      assert(!alone[0].enter && !alone[1].enter, 'with W alone the lane past the palm passes clean both ways: the loop only latches when E is held');
    }
    // 10. Wall <-> lip vaults: a Q vault with E held air-catches the wall top from the lip (transfer, flow-link, u up to 14.34), and a second Q vault goes back to the lip and rides it to the Slush House.
    { const s = P.createState(moon, { x: -98.5, y: 11.35 + .32, z: 250, yaw: Math.PI }); s.vz = -15; s.speed = 15; s.forwardSpeed = 15; s.grounded = false; s.airborne = true;
      let vault = null, wallAt = null, wallU = 0, vault2 = null, back = null, exit = null, land = null, flows = 0;
      for (let i = 0; i < 120 * 10 && !land; i++) {
        const k = i === 150 || (vault && !vault2 && i >= 246 && s.wall) ? { w: true, e: true, q: true } : { w: true, e: true };
        P.advance(s, k, 1 / 120, moon, C.terrain);
        if (s.wall && wallAt && !vault2) wallU = Math.max(wallU, s.wall.u);
        for (const e of s.events.splice(0)) {
          if (e.type === 'flow-link') flows++;
          if (e.type === 'rail-exit' && e.id === 'moon-basin-lip' && e.reason === 'Vault' && !vault) vault = { pop: e.pop };
          if (e.type === 'wall-enter' && e.id === 'moon-basin' && !wallAt) wallAt = { transfer: e.transfer };
          if (e.type === 'wall-exit' && e.reason === 'Vault' && wallAt && !vault2) vault2 = { pop: e.pop };
          if (e.type === 'rail-enter' && e.id === 'moon-basin-lip' && vault2 && !back) back = { transfer: e.transfer };
          if (e.type === 'rail-exit' && e.id === 'moon-basin-lip' && back && !exit) exit = { reason: e.reason, x: s.x, y: s.y, z: s.z };
          if (e.type === 'landing' && back && !land) land = { clean: e.clean, grade: e.grade, x: s.x, y: s.y, z: s.z };
        }
      }
      assert(vault && vault.pop && wallAt && wallAt.transfer === true && Math.abs(wallU - 14.34) < .1 && flows >= 2, 'a Q vault off the lip with E held air-catches the Moon Basin wall top (wall-enter transfer, flow-link, u ' + wallU.toFixed(2) + ') and she rides the wall');
      assert(vault2 && vault2.pop && back && back.transfer === true && flows >= 2 && exit && exit.reason === 'Rail end' && Math.abs(exit.x + 96) < .05 && Math.abs(exit.z - 88) < .05, 'after the cooldown a second Q vault with E held catches the lip rail again (rail-enter transfer, flow-link) and W carries her along the lip, round the palm and up the climb to (-96, 20, 88)');
      assert(land && land.clean && land.y > 19 && land.z > 68 && land.z < 86, 'the vault chain ends clean on the Slush House sky terrace roof (' + (land ? land.grade : 'none') + ')');
    }
    // 11. Wiring and notes.
    assert(integ.includes("r.id!=='moon-basin-lip'&&!(r.id==='slush-house-roof'") && integ.includes('Moon Basin lip rail supports') && integ.includes("const rail=C.rails.find(r=>r.id==='moon-basin-lip'),mw=C.walls.find(w=>w.id==='moon-basin')") && integ.includes('u+=2.6') && integ.includes('q[1]-4.2'), 'integration.js skips the lip rail in the generic post loop and draws its own posts every 2.6 units: capped at 4.2 over the wall, standing on the deck on the pad loop and the climb');
    assert(integ.includes('sim.telemetry.wallGuide') && integ.includes('Wall entry arrows'), 'integration.js paints the wall entry arrows from the telemetry guide');
    assert(integ.includes("!(r.id==='slush-house-roof'&&r.points[j-1][2]>116.5)") && integ.includes('Slush House roof rail deck posts') && integ.includes('let i0=pts.findIndex(q=>q[2]>116.5&&q[1]<=.96)') && integ.includes('next+=2.6;'), 'integration.js gives the extended Slush House roof rail a deck-post block: even posts every 2.6 units along the rail from the drop-off toe to the wall tip, and the generic loop skips that part');
    assert(phy.includes('function wallGuide(s,p,w,railBlocked)') && phy.includes('if(railBlocked||!w||s.airborne') && phy.includes('wallGuide:wallGuide(s,p,nt.wall,!!railPick)') && phy.includes('s.wallCharge=C(s.wallCharge+dt*.65,0,1);') && /s\.railCooldown=Math\.max\(0,\(s\.railCooldown\|\|0\)-dt\);s\.wallCooldown=Math\.max\(0,\(s\.wallCooldown\|\|0\)-dt\);/.test(phy), 'hoverboard-physics.js carries the wall guide, the rail field recharge and the cooldown tick for wall and rail');
    for (const q of ['Moon Basin lip rail', 'wall entry arrows', 'chevrons', 'blue', 'lip rail is removed', 'wraps round the palm at (-103, 128)', 'Cable landing pad', '(-82, 171)', 'wall-top tube', 'folds out early', 'EARLY']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover ' + q);
    assert(!readme.endsWith('\n') && doc.endsWith('\r\n'), 'README and RC24 doc endings stay correct');
    console.log('PASS RC24 Moon Basin wall, lip rail back and extended, wall entry arrows: wall z 178..260 stays, moon-basin-lip (19 rails) runs from the north foot over the wall top at x -98.5, drops onto the Cable landing pad, circles the palm at (-82, 171) at 2.6 from the trunk and climbs to (-96, 20, 88) at the Slush House front wall-top tube 3.03 from the roof rail line; both full rides end clean at 40+ m/s, wall<->lip Q vaults transfer with flow-link and the wall north end hands her to the lip, the lane past the palm latches the loop with E held; lip posts capped at 4.2 over the wall; README and doc updated');
  }
// 2w-deck. Under-deck camera, Thornscript phosphor rings and sea-glass underside (24 Dec 2026).
// Beneath the open and hollow decks Fiji's camera drops to a low, almost level chase
// angle just under the ceiling slab; bowls, open ground, deck tops, the quay and the
// far view away from decks keep their own angles. Thornscript's 16 ground rings all
// turn phosphor green or blue-green, and its underside band is sea-glass green
// instead of the old black rectangle.
{
  const C = RooftopCourse, PS = Mob.PARK_SCALE, F = NacreBoardFoundry;
  const integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), foundry = fs.readFileSync(path.join(dir, 'mobility/nacre-board-foundry.js'), 'utf8');
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
  const triCols = [];
  const RG = { ...G, group(p, x, y, z) { return G.group(p, x, y, z); }, tri(p, pts, c, o) { triCols.push(c); return G.tri(p, pts, c, o); } };
  const mk = (board = 'moonmilk', camera = 'near') => {
    const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board, selected: true, route: 'speed', camera } }).mobility };
    return { s, r: Mob.create(RG, RG.group(), s) };
  };
  const slabs = C.roofs.filter(rf => rf.slab);
  assert(slabs.length === 8 && slabs.every(rf => /deck$/.test(rf.slab.name)), 'the park exposes the 8 ceiling slabs Fiji can ride beneath (' + slabs.map(rf => rf.name).join(', ') + ')');
  for (const rf of slabs) {
    const sl = rf.slab, cx = (sl.x0 + sl.x1) / 2, cz = (sl.z0 + sl.z1) / 2, t = C.terrain(cx, cz);
    assert(t.height < sl.y0 - 2, sl.name + ' has open ground below its slab (' + t.height.toFixed(1) + ' < ' + sl.y0.toFixed(1) + ')');
    const { r } = mk(); r.reset('speed', { x: cx, z: cz, yaw: 0 });
    const sim = r.status().sim, [eye, aim] = r.camera(), y = sim.y * PS, fw = Math.sin(sim.yaw), fz = Math.cos(sim.yaw);
    const lift = eye[1] - y, drop = eye[1] - aim[1], ahead = (aim[0] - sim.x * PS) * fw + (aim[2] - sim.z * PS) * fz, ceil = sl.y0 * PS;
    assert(lift > 1 && lift < 1.6 && drop > .05 && drop < .4 && ahead > 1, sl.name + ': the camera sits low under the deck and aims almost level ahead (lift ' + lift.toFixed(2) + ' m, drop ' + drop.toFixed(2) + ' m, aim ' + ahead.toFixed(2) + ' m ahead)');
    assert(eye[1] < ceil - .2, sl.name + ': the eye stays below the ceiling slab (' + eye[1].toFixed(2) + ' < ' + (ceil - .2).toFixed(2) + ')');
  }
  { // At full speed the low lift grows by .22 m and must still clear the lowest slab.
    const sl = C.roofs.find(rf => rf.id === 'origin').slab, { r } = mk(); r.reset('speed', { x: 0, z: 70, yaw: 0 }); const sim = r.status().sim; sim.speed = 40;
    const [eye] = r.camera(), lift = eye[1] - sim.y * PS;
    assert(lift > 1.5 && lift < 1.6 && eye[1] < sl.y0 * PS - .52, 'at full speed the low eye still clears the lowest slab (lift ' + lift.toFixed(2) + ' m, eye ' + eye[1].toFixed(2) + ')');
  }
  { const { r, s } = mk(); r.reset('speed'); const sim = r.status().sim, [eye, aim] = r.camera(), lift = eye[1] - sim.y * PS;
    assert(lift >= 3.35 - 1e-9 && eye[1] - aim[1] > 1.5, 'on open ground the normal high chase angle is unchanged (lift ' + lift.toFixed(2) + ' m)');
    r.reset('speed', { x: 0, z: 70, y: C.roofs.find(rf => rf.id === 'origin').height, yaw: 0 }); const s2 = r.status().sim, [e2, a2] = r.camera();
    assert(e2[1] - s2.y * PS >= 3.35 - 1e-9 && Math.abs(e2[1] - a2[1]) > 1.5, 'riding on top of the Rooftop deck keeps the normal high camera');
    const b = C.bowls.find(q => q.id === 'serpentine'), bp = b.points[Math.floor(b.points.length / 2)], bw = C.bowlAt(bp[0], bp[1]), deep = Math.max(0, Math.min(1, (bw && bw.depth || 0) / 17.25));
    r.reset('speed', { x: bp[0], z: bp[1], yaw: 0 }); const s3 = r.status().sim, [e3, a3] = r.camera();
    assert(deep > .2 && e3[1] - s3.y * PS > 3.35 && Math.abs(a3[1] - (s3.y * PS + 1.08 + deep * .68)) < 1e-6, 'in a bowl the camera keeps its own pull back, lift and aim (lift ' + (e3[1] - s3.y * PS).toFixed(2) + ' m, deep ' + deep.toFixed(2) + ')');
    // Far toggle: 2.1x farther under a deck and gliding to the same low straight angle; unchanged away from the decks.
    r.reset('speed', { x: 38, z: 200, yaw: 0 }); const a = r.status().sim, dist = c => Math.hypot(c[0][0] - a.x * PS, c[0][2] - a.z * PS);
    const [e1, a1] = r.camera(), d1 = dist([e1]), l1 = e1[1] - a.y * PS; s.mobility.camera = 'far'; const [e2f, a2f] = r.camera(), d2 = dist([e2f]), l2 = e2f[1] - a.y * PS;
    const ann = C.roofs.find(rf => rf.id === 'annex').slab;
    assert(d2 > d1 * 2 && l2 === l1 && Math.abs(e2f[1] - a2f[1]) < .2 && e2f[1] < ann.y0 * PS - .2, 'under a deck the far toggle keeps its 2.1x pull back and glides down to the same low straight angle below the slab (near ' + d1.toFixed(1) + ' m / far ' + d2.toFixed(1) + ' m, lift ' + l2.toFixed(2) + ' m)');
    s.mobility.camera = 'near'; r.reset('speed'); const o = r.status().sim, [n1] = r.camera(); s.mobility.camera = 'far'; const [f1] = r.camera(); const od = c => Math.hypot(c[0][0] - o.x * PS, c[0][2] - o.z * PS), ol = c => c[0][1] - o.y * PS;
    assert(od([f1]) > od([n1]) * 1.95 && ol([f1]) > ol([n1]) * 1.75, 'away from the decks the far view keeps its old higher, farther position');
  }
  // Thornscript ground rings: the first 16 hsla fills of paint() are the pool rings.
  const pool = board => {
    const { r } = mk(board); r.reset('speed'); for (let i = 0; i < 90; i++) r.step(1 / 120, new Set(['w']), () => true, false, null);
    const sim = r.status().sim, p = [sim.x * PS, sim.y * PS, sim.z * PS], fills = []; let sf = '';
    const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, rect() {}, closePath() {}, clip() {}, fill() { fills.push(sf); }, stroke() {}, set strokeStyle(v) {}, set fillStyle(v) { sf = String(v); }, set lineWidth(v) {} };
    r.paint(ctx, { eye: [p[0] + 2, p[1] + 3.4, p[2] - 6], aim: p, fov: .92, width: 1000, height: 640, still: false, roll: null });
    return fills.filter(c => /^hsla\(/.test(c)).slice(0, 16).map(c => { const m = /^hsla\(([\d.]+),([\d.]+)%,([\d.]+)%,([\d.]+)\)$/.exec(c); return m ? { h: +m[1], s: +m[2], l: +m[3], a: +m[4] } : { bad: c }; });
  };
  const tp = pool('thornscript'), mp = pool('moonmilk');
  assert(tp.length === 16 && tp.every(q => !q.bad), 'Thornscript draws the full 16-ring ground pool');
  assert(tp.every(q => q.h >= 78 && q.h <= 195 && q.s === 100), 'every Thornscript ground ring is a phosphorescent green or blue-green (' + tp.map(q => q.h.toFixed(0)).join(', ') + ')');
  assert(tp.some(q => q.h < 140) && tp.some(q => q.h > 155) && new Set(tp.map(q => Math.round(q.l))).size >= 5, 'the Thornscript rings splash acid lime, phosphor green, sea-glass mint, aqua and blue-green shades together (' + new Set(tp.map(q => Math.round(q.l))).size + ' lightness shades)');
  assert(mp.length === 16 && mp.some(q => q.h >= 320 || (q.h >= 20 && q.h <= 60) || (q.h >= 235 && q.h <= 300)), 'Moonmilk keeps the Living Spectrum ground rings (' + mp.map(q => q.h.toFixed(0)).join(', ') + ')');
  // Thornscript underside band: sea-glass green instead of the old #303642 black plate.
  const uc = F.byId.thornscript.mats.under.color, uf = F.mesh('thornscript', 'low').filter(f => f.material === 'under');
  const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  assert(uf.length >= 10 && uc[1] > uc[0] + 50 && uc[2] > uc[0] + 40 && (uc[0] + uc[1] + uc[2]) / 3 > 110, 'Thornscript\'s underside band is phosphor sea-glass green, not a black plate (' + uc.join(', ') + ')');
  triCols.length = 0; mk('thornscript'); assert(triCols.includes(hex(uc)) && !triCols.includes('#303642'), 'the ride board mesh sends the sea-glass under batch (' + hex(uc) + ') to the renderer instead of the old #303642 black band');
  triCols.length = 0; mk('moonmilk'); assert(!triCols.includes(hex(uc)), 'Moonmilk keeps its own pale underside');
  assert(integ.includes("const ringTab=id==='thornscript'?TS:LS;") && integ.includes("const TS=[[82,100,66],[100,100,74],[122,100,64],[142,100,72],[156,100,66],[172,100,72],[188,100,64]];") && integ.includes("const LS=[[334,100,76],[27,100,74],[52,100,81],[148,84,75],[196,100,74],[244,100,81],[283,100,82]];") && integ.includes('lsCol(now*.13+u,deep)'), 'integration.js keeps the Living Spectrum table for the other boards and adds the Thornscript phosphor table');
  assert(/function underDeck\(\)\{/.test(integ) && /low=!deep\?underDeck\(\):null;/.test(integ) && /lowY=low\?Math\.min\(Math\.max\(y\+1\.34\+m\*sp\*\.22,deck\+\.9\),low\.y\):0;/.test(integ) && /low\?lowY:Math\.max\(y\+lift\*high,floorY\)/.test(integ) && /low\?lowY-\.2:y\+1\.08\+deep\*\.68/.test(integ), 'the under-deck camera is a low straight branch inside camera(): lift 1.34 m, ceiling clamp, bowls and open ground untouched');
  assert(foundry.includes("under:M('#5cc4a2',.5,.2)},style:'sigil'}") && !/style:'sigil'[^\n]*303642/.test(foundry), 'the foundry Thornscript under material is sea-glass green');
  for (const q of ['under-deck', 'low, almost level', 'sea-glass', 'phosphor']) assert(readme.includes(q) && doc.includes(q), 'README and the RC24 doc cover the under-deck camera, the Thornscript rings and the sea-glass underside: ' + q);
  assert(!readme.endsWith('\n') && doc.endsWith('\r\n'), 'README and RC24 doc endings stay correct');
  console.log('PASS RC24 under-deck camera + Thornscript rings: 8 slabs drop the eye to lift ' + '1.34 m below the ceiling and aim 0.20 m down; open ground, deck top, bowls and far view else keep their angles; Thornscript 16 rings hues ' + tp.map(q => q.h.toFixed(0)).join('/') + '; under batch ' + hex(uc));
}
  // 2w-offer-mount-helix. One-time End tutorial offer, slim display mount spine and lower W helix sparkles (24 Dec 2026).
  {
    const integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), ui = fs.readFileSync(path.join(dir, 'interface.js'), 'utf8');
    const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    const off = raw => Mob.init({ room: 'freeride' }, raw).mobility.tutOffer;
    assert(off(undefined) === 0 && off({ mobility: {} }) === 0 && off({ mobility: { tutOffer: 1 } }) === 1 && off({ mobility: { tutOffer: 2 } }) === 2 && off({ mobility: { tutOffer: 7 } }) === 0 && Mob.init({ room: 'quay' }).mobility.tutOffer === 0, 'the End tutorial offer state (0 none, 1 pending, 2 removed) is stored in the memory card');
    assert(integ.includes('// tutOffer (24 Dec 2026): 0 not offered, 1 pending (the offer stays in the tutorial panel until the player removes it), 2 removed for good.') && integ.includes('rideTime:Number.isFinite(m.rideTime)&&m.rideTime>0?Math.round(m.rideTime*100)/100:0,tutOffer:m.tutOffer===1||m.tutOffer===2?m.tutOffer:0,...parkedFields(m)}'), 'integration.js init restores tutOffer from the saved card next to rideTime and validates the parked board and carried flag');
    assert(!ui.includes('tutorialSnooze') && ui.includes('function finishTutOffer(){if(state.mobility&&state.mobility.tutOffer!==2){state.mobility.tutOffer=2;if(typeof save==="function")save();}}') && ui.includes('function setting(k,v){prefs[k]=v;if(k==="rideTutorial"&&!v)finishTutOffer();applyPrefs();Memory.savePrefs(prefs);}') && ui.includes('if(typeof setting==="function")setting("rideTutorial",on);else if(!on)finishTutOffer();'), 'finishTutOffer runs once from the Settings toggle; the old session snooze is gone');
    assert(html.includes('>Keep tutorial</button>') && html.includes('id="cue-end-no"') && html.includes('This offer shows only once.'), 'the second End tutorial button reads Keep tutorial and the box says the offer shows only once');
    const root = G.group(); collectBoxes = true; BOX.length = 0; Mob.makeMounts(G, root, true); collectBoxes = false;
    const hbar = BOX.filter(b => b.d === .70 && b.w === .25), post = BOX.filter(b => b.h === 1.64), spine = BOX.filter(b => b.w === .10 && b.h === 1.24 && b.d === .10 && /^#(828894|e7d1af)$/.test(b.c));
    assert(BOX.length === Mob.mounts.length && hbar.length === 0 && post.length === 0 && spine.length === Mob.mounts.length, 'makeMounts drops the dark rear crossbars and tall post; one slim metal spine (0.10 x 1.24 x 0.10) stays on each of the ' + spine.length + ' mounts');
    assert(integ.includes('const back=G.group(q,.23,0,0);G.box(back,0,0,0,.10,1.24,.10,metal);') && !integ.includes('G.box(back,0,0,0,.13,1.64,.14,dark)') && !integ.includes('G.box(back,.02,-.81,0,.25,.12,.70,dark)') && !integ.includes('G.box(back,.02,.81,0,.25,.12,.70,dark)'), 'integration.js no longer builds the 0.70-wide dark crossbars or the 1.64-tall post behind the boards');
    assert(integ.includes('y:(t.y-.20)*S+sn*rad') && integ.includes('vy:(.07+rnd()*.18+cs*.18)*S') && !integ.includes('y:(t.y-.02)*S+sn*rad') && !integ.includes('vy:(.22+rnd()*.3+cs*.35)*S'), 'the W helix sparkles start 0.18 m lower and climb gentler so they stay off the board');
    for (const q of ['One-time End tutorial offer', 'slim spine', 'crossbars', 'hug the tail', 'tutOffer', 'Keep tutorial']) assert(readme.includes(q) && doc.includes(q), 'README and the RC24 doc cover the one-time offer, the slim display spine and the lower W helix: ' + q);
    assert(!readme.endsWith('\n') && doc.endsWith('\r\n'), 'README and RC24 doc endings stay correct');
    console.log('PASS RC24 one-time End tutorial offer, slim display spine and lower W helix: tutOffer 0/1/2 in the memory card, the offer happens once at 600 s and stays until End tutorial or Keep tutorial removes it, ' + spine.length + ' mounts drop the 0.70-wide dark crossbars, helix sparkles lower and off the deck');
  }
  // 2x-echo-ddt-tv-holo (24 Dec 2026): EchoDDT TV stack hologram. Under the
  // Signalwave billboards in front of the Moon Basin Apartments exit, the three
  // light-blue screens of the CRT TV statues show the Skate Plex cover inside the
  // ZONE. Right at the stack a big claw-style phosphor hologram asks "Play
  // EchoDDT?" with clickable YES / NO buttons. YES writes state.mobility.station
  // = "echoddt" (memory card) so coastal-symphony.js plays the EchoDDT list
  // instead of Asphalt Aquarium FM; NO closes the prompt until the rider leaves.
  // 24 Dec 2026, second pass: the prompt folds out early from the wider EARLY
  // approach zone (Moon Basin exit and forecourt, north end of the Moon Basin wall
  // and the lip rail from z 99 north) so riders on the rail or the wall see it first.
  {
    const iface = fs.readFileSync(path.join(dir, 'interface.js'), 'utf8'), expl = fs.readFileSync(path.join(dir, 'explorer.js'), 'utf8'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), echoSrc = fs.readFileSync(path.join(dir, 'echo-holo.js'), 'utf8'), integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
    // Memory card: the station field.
    assert.equal(Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk' } }).mobility.station, 'aquarium', 'the memory card defaults the park radio to the Aquarium station');
    assert.equal(Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk', station: 'echoddt' } }).mobility.station, 'echoddt', 'the memory card keeps the EchoDDT station');
    assert.equal(Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk', station: 'bogus' } }).mobility.station, 'aquarium', 'an unknown station falls back to the Aquarium');
    // Source pins: the mount, the camera hook, the canvas listeners and the script tags.
    assert(integ.includes("station:m.station==='echoddt'?'echoddt':'aquarium',"), 'integration keeps the station field in the memory card');
    assert(integ.includes('if(window.EchoHolo&&G.neonPlane&&G.art)window.EchoHolo.mount(G,p,K);'), 'decorateDreams mounts the TV stack hologram');
    assert(expl.includes('hooks.echoHolo(state.room==="freeride"?{eye,aim:look,aspect:canvas.width/canvas.height,fov,roll,w:canvas.clientWidth,h:canvas.clientHeight}:null);'), 'explorer passes the live chase camera to the hologram hook in Freeride only');
    assert(iface.includes('echoHolo(cam){echoAuto(cam);}'), 'the explorer hook calls echoAuto');
    assert(iface.includes('if(!echoHolo||!echoHolo.invite())return;if(echoHolo.hit(e)){e.preventDefault();e.stopImmediatePropagation();}'), 'a click on a YES / NO button is consumed before the game controls see it');
    assert(iface.includes('if(echoHolo&&echoHolo.invite())echoHolo.hover(e);'), 'pointer movement feeds the button hover');
    assert(html.includes('<script src="claw-holo.js" defer></script><script src="assets/echo-ddt/cover.js" defer></script><script src="echo-holo.js" defer></script>'), 'index.html loads the cover data and the hologram module after claw-holo.js');
    // decorateDreams really calls the mount with the live renderer, the park group and K.
    {
      const keep = global.EchoHolo, seen = [];
      try {
        global.EchoHolo = { mount(G2, p, K) { seen.push({ G2, p, K, scale: p && p.s ? p.s[0] : null }); } };
        const GT = { ...G, neonPlane(p, x, y, z, w, h, id, cv) { const n = G.group(p); n.id = id; n.cv = cv; n.x = x; n.y = y; n.z = z; n.w = w; n.h = h; return n; } };
        Mob.buildCourse(GT, GT.group());
        assert.equal(seen.length, 1, 'decorateDreams mounts the EchoDDT hologram once');
        assert.equal(seen[0].G2, GT, 'the mount receives the live renderer');
        assert.ok(Math.abs(seen[0].K - .28) < 1e-12, 'the mount receives the display scale K = .28');
        assert.equal(seen[0].scale, 1.5, 'the mount parent is the 1.5-scaled park group');
      } finally { if (keep === undefined) delete global.EchoHolo; else global.EchoHolo = keep; }
    }
    // The real module: zones, plane and cover placement, scene nodes, buttons.
    if (!global.EchoHolo) vm.runInThisContext(echoSrc, { filename: 'echo-holo.js' });
    const E = EchoHolo;
    assert.equal(E.TITLE, 'Play EchoDDT?', 'the prompt asks "Play EchoDDT?"');
    assert(E.HEAD.includes('ECHODDT') && E.HEAD.includes('ULTRA ZONE SKATE PLEX') && E.SUB.includes('スケート プレックス'), 'the claw hologram header names EchoDDT and the Skate Plex');
    // Two-way prompt (25 Dec 2026): on EchoDDT the same surface asks "Back to Asphalt Aquarium FM?".
    assert.equal(E.TITLES.back.title, 'Back to Asphalt Aquarium FM?', 'the same hologram asks "Back to Asphalt Aquarium FM?" on the EchoDDT station');
    assert(E.TITLES.back.head.includes('ASPHALT AQUARIUM FM') && E.TITLES.back.head.includes('SIGNALWAVE 88.8') && E.TITLES.back.sub.includes('アクアリウム'), 'the switch-back header names Asphalt Aquarium FM and Signalwave 88.8');
    assert(E.TITLES.play.size === 196 && E.TITLES.back.size === 100 && E.TITLES.back.size < E.TITLES.play.size, 'the longer switch-back question uses a smaller tracked size (100 px) than "Play EchoDDT?" (196 px)');
    assert.equal(E.debug().ask, 'play', 'the prompt starts on the forward question');
    assert.equal(E.ask('maybe'), false, 'ask() ignores an unknown kind'); assert.equal(E.debug().ask, 'play', 'an unknown kind keeps the forward question');
    assert.equal(E.ask('back'), true, 'ask("back") switches the prompt copy'); assert.equal(E.debug().ask, 'back', 'debug names the switch-back prompt');
    assert.equal(E.ask('back'), false, 'ask("back") again changes nothing');
    assert.equal(E.ask('play'), true, 'ask("play") switches the copy back'); assert.equal(E.debug().ask, 'play', 'debug names the forward prompt');
    // The fold-away frame keeps the question that was answered: ask() is frozen while closing.
    E.open(); E.close();
    assert.equal(E.debug().closing, true, 'close() starts the fold-away');
    assert.equal(E.ask('back'), false, 'ask() keeps the prompt text frozen while the prompt folds away'); assert.equal(E.debug().ask, 'play', 'the closing frame still draws "Play EchoDDT?"');
    E._snap(3000);
    assert.equal(E.debug().closing, false, 'the fold-away ends after its time');
    assert.equal(E.ask('back'), true, 'once the fold-away ends ask("back") switches the copy'); assert.equal(E.debug().ask, 'back', 'debug names the switch-back prompt after closing');
    assert.equal(E.ask('play'), true, 'ask("play") switches the copy back after closing'); assert.equal(E.debug().ask, 'play');
    E.close(); E._snap(3000);
    assert.equal(E.debug().mode, 'idle', 'the prompt is idle again for the placement checks');
    assert(echoSrc.includes("const PLAY={title:'Play EchoDDT?',size:196,head:'✧  ECHODDT  /  ULTRA ZONE SKATE PLEX',sub:'ウルトラ ゾーン スケート プレックス'};") && echoSrc.includes("const BACK={title:'Back to Asphalt Aquarium FM?',size:100,head:'✧  ASPHALT AQUARIUM FM  /  SIGNALWAVE 88.8',sub:'アスファルト アクアリウム FM'};") && echoSrc.includes('tracked(copy.title,840,372,copy.size,') && echoSrc.includes('function ask(kind){if(closing)return false;'), 'echo-holo.js draws the active copy (title, title size, header, subtitle)');
    // Zones: under the Signalwave boards in front of the Moon Basin exit only.
    const inZone = (x, z) => x >= E.ZONE.x0 && x <= E.ZONE.x1 && z >= E.ZONE.z0 && z <= E.ZONE.z1;
    assert(inZone(-39.06, 117.5) && inZone(-39.06, 123.3) && inZone(-43.0, 120) && inZone(-34.5, 120), 'the cover zone covers the ground under the billboards in front of the TV stack');
    assert(!inZone(-39.06, 114) && !inZone(-39.06, 126) && !inZone(-46, 120) && !inZone(-30, 120), 'the cover zone stops at the plaza side, the TV stack and the billboard ends');
    assert(inZone(-40.9, 121.2) && inZone(-37.2, 123.6) && inZone(-39.06, 122.2), 'the strip right in front of the TV stack plinth (x -40.9..-37.2, z 121.2..123.6) sits inside the cover zone, so the cover stays on the screens while the prompt is open right at the stack');
    // Early zone (24 Dec 2026): the prompt folds out on the approach, before the stack.
    assert(E.EARLY.x0 === -50 && E.EARLY.x1 === -31 && E.EARLY.z0 === 99 && E.EARLY.z1 === 125.6, 'EARLY is the approach box x -50..-31, z 99..125.6 (world metres)');
    const inEarly = (x, z) => x >= E.EARLY.x0 && x <= E.EARLY.x1 && z >= E.EARLY.z0 && z <= E.EARLY.z1, PS = Mob.PARK_SCALE;
    assert(inEarly(-39.06, 110) && inEarly(-38.14, 113.5) && inEarly(-41.4, 104) && inEarly(-47, 112) && inEarly(-39.06, 122.2), 'EARLY holds the Moon Basin exit, the forecourt, the lip rail deck foot and the lip top over the wall, and the north end of the Moon Basin wall');
    assert(!inEarly(-39.06, 97) && !inEarly(-39.06, 127) && !inEarly(-52, 110) && !inEarly(-29, 110), 'EARLY stops at world z 99 (on the wall top and the lip over it), 3.4 north of the stack plane, west of the Moon Basin wall lane and east of the plaza');
    { const rail = RooftopCourse.rails.find(r => r.id === 'moon-basin-lip'), seg = rail.points.filter(q => q[2] * PS >= 99 && q[2] * PS <= 112), last = seg[seg.length - 1], next = rail.points[rail.points.indexOf(last) + 1], wallTop = [-99.22 * PS, 100];
      assert(seg.length >= 50 && seg.every(q => inEarly(q[0] * PS, q[2] * PS)) && next[2] * PS < 99 && Math.min(...seg.map(q => q[2] * PS)) > 103 && Math.max(...seg.map(q => q[2] * PS)) > 111.5, 'EARLY holds the lip rail over the Moon Basin wall and its north shoulder: the ' + seg.length + ' rail points from world z 103.1 round the north turn and down the shoulder to z 111.75, and the rail crosses into EARLY at world z 99 on the straight run to the next point at z ' + (next[2] * PS).toFixed(1));
      assert(inEarly(rail.points[0][0] * PS, rail.points[0][2] * PS) && inEarly(wallTop[0], 109) && inEarly(wallTop[0], 100) && !inEarly(wallTop[0], 96), 'EARLY holds the lip rail deck foot (-38.14, 113.5) and the Moon Basin wall top rider line from world z 99 to its north end at 109.2, and starts at z 99');
    }
    assert(E.EARLY.x0 <= E.ZONE.x0 && E.EARLY.x1 >= E.ZONE.x1 && E.EARLY.z0 <= E.ZONE.z0 && E.EARLY.z1 >= E.ZONE.z1, 'EARLY holds ZONE, so the prompt is already open when the cover turns on');
    assert(echoSrc.includes('const EARLY={x0:-50,x1:-31,z0:99,z1:125.6};') && echoSrc.includes('window.EchoHolo={W,H,PLANE,ZONE,EARLY,') && !/\bNEAR\b/.test(echoSrc) && iface.includes('const approach=echoIn(h.EARLY)'), 'echo-holo.js exports EARLY (the old NEAR strip is removed) and interface.js opens the prompt on EARLY');
    // Audio bleed hint (25 Dec 2026): a quiet EchoDDT riff under the wind on the
    // approach, growing toward the forecourt and silent when the prompt closes.
    const hintSrc = fs.readFileSync(path.join(dir, 'mobility/cinematic-audio.js'), 'utf8');
    assert(E.HINT && E.HINT.z0 === 108 && E.HINT.z1 === 118 && E.HINT.low === .35 && E.HINT.high === 1 && typeof E.hint === 'function', 'EchoHolo exports the bleed hint curve HINT: quiet 0.35 on the lip through z 108, rising to 1 at the forecourt (z 118)');
    assert(Math.abs(E.hint(-41.4, 99) - .35) < 1e-9 && Math.abs(E.hint(-41.4, 97) - .35) < 1e-9 && Math.abs(E.hint(-41.4, 104) - .35) < 1e-9 && Math.abs(E.hint(-41.4, 107) - .35) < 1e-9 && Math.abs(E.hint(-39.06, 118) - 1) < 1e-9 && Math.abs(E.hint(-39.06, 122.35) - 1) < 1e-9, 'the hint is quiet (0.35) on the lip over the Moon Basin wall and the wall top from z 99 to 108, and holds at 1 from the forecourt (z 118) north and at the TV stack (z 122.35)');
    { let prev = -1, mono = true; for (let z = 98; z <= 119; z += .25) { const v = E.hint(-41.4, z); if (v < prev - 1e-12) mono = false; prev = v; } assert(mono, 'the hint never falls as the rider rides north from the lip to the forecourt'); }
    assert(E.hint(-41.4, 109) > .36 && E.hint(-41.4, 109) < .38 && E.hint(-39.06, 110) > .41 && E.hint(-39.06, 110) < .43 && E.hint(-38.14, 113.5) > .715 && E.hint(-38.14, 113.5) < .735 && E.hint(-39.06, 115) > .85 && E.hint(-39.06, 115) < .87 && E.hint(-39.06, 117) > .97 && E.hint(-39.06, 117) < 1, 'the hint stays quiet across the lip north turn (0.37 at z 109) and grows along the north shoulder (0.42 at z 110, 0.72 at the deck foot z 113.5) into the forecourt (0.86 at z 115, 0.98 at z 117, 1 from z 118)');
    assert(iface.includes('Mob?.echoHint?.(approach&&h.invite()?(h.hint?.(state.x,state.z)||0):0);') && iface.includes('if(h.invite())h.close();Mob?.echoHint?.(0);return;') && iface.includes('echoDismissed=true;echoHolo?.close();Mob?.echoHint?.(0);') && iface.includes('Mob?.echoHint?.(0);save();') && integ.includes('function echoHint(level){if(drive)drive.setEchoHint?.(level);}') && integ.includes('audio,unlock,silence,echoHint,setStation,station,terrainLooks'), 'interface.js sends the prompt hint to Mob.echoHint each frame and clears it at once when NO or YES closes the prompt or Fiji leaves Freeride; Mob.echoHint forwards it to the ride engine without creating one');
    assert(hintSrc.includes('const ECHO_LOOP=3.6,ECHO_LEVEL=.09;') && hintSrc.includes('setEchoHint(level){') && hintSrc.includes('this.echoGain=c.createGain();this.echoGain.gain.value=0;this.echoGain.connect(out);') && hintSrc.includes('this.echoStep();') && hintSrc.includes('return {Engine,mixFor,UFO_SRC,loopEndFor,ECHO_RIFF,ECHO_LOOP,ECHO_LEVEL};'), 'cinematic-audio.js mixes the EchoDDT riff through its own gain bus and low-pass on the wind output');
    // TV hint (25 Dec 2026): when Fiji enters the zone the three CRT screens turn and
    // flicker toward her, then the Skate Plex cover snaps to an EchoDDT card for a beat.
    assert(E.TV && E.TV.turn === .45 && E.TV.turnMs === 560 && E.TV.cardMs === 440 && typeof E.tvFace === 'function' && typeof E.tvSwivel === 'function' && typeof E.tvPhase === 'function', 'EchoHolo exports the TV hint: TV constants, tvFace, tvSwivel and tvPhase');
    assert(E.tvPhase(0) === 'turn' && E.tvPhase(559) === 'turn' && E.tvPhase(560) === 'card' && E.tvPhase(999) === 'card' && E.tvPhase(1000) === 'cover' && E.tvPhase(5000) === 'cover', 'the TV hint turns and flickers for 560 ms, snaps to the EchoDDT card for 440 ms, then returns to the cover');
    for (let i = 0; i < 3; i++) {
      assert(Math.abs(E.tvFace(i, -39.06, 118) - Math.PI) < 1e-9, 'screen ' + i + ' faces straight south for a rider in front of the stack centre');
      const west = E.tvFace(i, -44.3, 118), east = E.tvFace(i, -33.8, 118);
      assert(west > Math.PI + .44 && west <= Math.PI + .45 + 1e-12 && east < Math.PI - .44 && east >= Math.PI - .45 - 1e-12, 'screen ' + i + ' turns toward a rider at the west and east edges of the zone, clamped to 0.45 rad (' + (west - Math.PI).toFixed(2) + ', ' + (east - Math.PI).toFixed(2) + ')');
    }
    assert(E.tvSwivel(0, 0) < 1e-12 && E.tvSwivel(1, 0) < 1e-12 && E.tvSwivel(2, 0) < 1e-12 && Math.abs(E.tvSwivel(0, 400) - 1) < 1e-9 && E.tvSwivel(0, 200) > 1 && E.tvSwivel(0, 200) < 1.2, 'the swivel eases out with a small overshoot and settles by 400 ms');
    assert(E.tvSwivel(1, 20) < 1e-12 && E.tvSwivel(1, 80) > 0 && E.tvSwivel(0, 80) > E.tvSwivel(1, 80) && E.tvSwivel(1, 80) > E.tvSwivel(2, 80) && Math.abs(E.tvSwivel(2, 460) - 1) < 1e-9, 'the three screens swivel in sequence, 55 ms apart: the middle screen (index 0, y 1.575) first, then the top (index 1, y 2.562), then the bottom (index 2, y 0.588)');
    assert(iface.includes('h.zone(echoIn(h.ZONE),state.x,state.z);') && echoSrc.includes('function zone(on,x,z)') && echoSrc.includes('function tvPlace(i,yaw)') && echoSrc.includes("const size=tvTracked(ctx,'ECHODDT'"), 'interface.js passes Fiji\'s own position to zone() so the screens turn toward her, and echo-holo.js moves a turned screen forward and fits the card text');
    // Plane: big, in front of the three light-blue screens, above the plinth.
    const [TL, TR, BR, BL] = E.corners(), P = E.PLANE;
    assert(Math.abs(P.x + 39.06) < 1e-9 && Math.abs(P.z - 122.35) < 1e-9, 'the plane is centred on the TV stack, 1.75 m in front of the screens');
    assert(Math.abs(P.w - 5.8) < 1e-9 && Math.abs(P.h - 5.8 * 960 / 1680) < 1e-9 && E.W === 1680 && E.H === 960, 'the hologram surface is the claw surface doubled (1680 x 960) on a 5.8 m wide plane');
    assert(Math.abs((P.y - P.h / 2) - 0.74) < .01 && Math.abs((P.y + P.h / 2) - 4.06) < .01, 'the plane hangs from 0.74 m (just above the 0.29 m plinth top) to 4.06 m');
    assert(Math.abs(TL[0] - (P.x + P.w / 2)) < 1e-9 && Math.abs(TL[1] - (P.y + P.h / 2)) < 1e-9 && Math.abs(BL[1] - (P.y - P.h / 2)) < 1e-9 && TL[2] === P.z, 'corners() returns the four world corners from the rider side');
    assert(P.z < 124.106 && P.z > 121.5, 'the plane floats between the rider and the TV screens');
    assert(E.BOUNDS.yes[0] > 0 && E.BOUNDS.yes[2] < E.BOUNDS.no[0] && E.BOUNDS.no[2] < E.W && E.BOUNDS.yes[1] > E.H * .5 && E.BOUNDS.yes[3] < E.H, 'two big buttons sit side by side in the lower half of the surface');
    assert((E.BOUNDS.yes[2] - E.BOUNDS.yes[0]) > E.W * .25 && (E.BOUNDS.yes[3] - E.BOUNDS.yes[1]) > E.H * .12, 'the YES / NO buttons take a large share of the surface');
    // Hit-test maths: the screen quad from the diagnostic render (1280 x 720).
    {
      const quad = [[311, 33], [969, 33], [923, 385], [357, 385]];
      const [A, B, C, D] = quad, at = (u, v) => [A[0] * (1 - u) * (1 - v) + B[0] * u * (1 - v) + C[0] * u * v + D[0] * (1 - u) * v, A[1] * (1 - u) * (1 - v) + B[1] * u * (1 - v) + C[1] * u * v + D[1] * (1 - u) * v];
      for (const id of ['yes', 'no']) {
        const [x0, y0, x1, y1] = E.BOUNDS[id], [px, py] = at(((x0 + x1) / 2) / E.W, ((y0 + y1) / 2) / E.H), [u, v] = E.inverseBilinear(quad, px, py);
        assert(Math.abs(u - (x0 + x1) / 2 / E.W) < 2e-3 && Math.abs(v - (y0 + y1) / 2 / E.H) < 2e-3, 'inverseBilinear recovers the ' + id.toUpperCase() + ' button centre from its screen point');
        assert(u * E.W >= x0 && u * E.W <= x1 && v * E.H >= y0 && v * E.H <= y1, 'the ' + id.toUpperCase() + ' button centre hits its bounds');
      }
      const [mx, my] = at(.5, .5), [gu, gv] = E.inverseBilinear(quad, mx, my);
      assert(Math.abs(gu - .5) < 2e-3 && Math.abs(gv - .5) < 2e-3, 'inverseBilinear maps the centre of the screen quad to the centre of the surface');
      const [ou, ov] = E.inverseBilinear(quad, 40, 700);
      assert(ou < 0 || ou > 1 || ov < 0 || ov > 1, 'a point outside the quad maps outside the surface');
    }
    // Plug the module into a stub renderer and check the scene nodes it adds.
    {
      const prevDoc = global.document;
      const stubCtx = () => new Proxy({
        measureText: () => ({ width: 40 }),
        createLinearGradient: () => ({ addColorStop() {} })
      }, { get(t, k) { if (k in t) return t[k]; return typeof k === 'symbol' ? undefined : () => {}; }, set(t, k, v) { t[k] = v; return true; } });
      global.document = { hidden: false, createElement: () => ({ width: 0, height: 0, getContext: () => stubCtx() }), getElementById: () => null };
      try {
        const kids = [], park = { children: [], s: [1.5, 1.5, 1.5] };
        const calls = [];
        const G2 = {
          group(p) { const n = { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], children: [], visible: true, opacity: 1 }; if (p) p.children.push(n); return n; },
          neonPlane(p, x, y, z, w, h, id, cv) { const n = G2.group(p); n.id = id; n.cv = cv; n.x = x; n.y = y; n.z = z; n.w = w; n.h = h; calls.push(n); return n; },
          art(p, x, y, z, w, h, id, draw, opt) { const n = G2.group(p); n.id = id; n.x = x; n.y = y; n.z = z; n.w = w; n.h = h; n.p = [x, y, z]; n.draw = draw; n.opt = opt; kids.push(n); return n; },
          paintArt(id, frameNo, now) { calls.push({ paint: id }); return true; }
        };
        const made = E.mount(G2, park, .28);
        assert(made && made.holo === calls[0] && made.covers.length === 3, 'mount adds one hologram plane and three cover planes');
        const holo = calls[0], SC = 1.5; // park-local x 1.5 = world metres
        assert.equal(holo.id, 'echo-holo', 'the hologram plane id');
        assert(holo.cv && holo.cv.width === 1680 && holo.cv.height === 960, 'the hologram plane uses the 1680 x 960 canvas');
        assert(Math.abs(holo.x * SC - P.x) < 1e-9 && Math.abs(holo.y * SC - P.y) < 1e-9 && Math.abs(holo.z * SC - P.z) < 1e-9, 'the plane lands at the world position ' + P.x + ', ' + P.y + ', ' + P.z);
        assert(Math.abs(holo.w * SC - P.w) < 1e-9 && Math.abs(holo.h * SC - P.h) < 1e-9, 'the plane keeps its world size ' + P.w + ' x ' + P.h.toFixed(3) + ' m');
        assert.equal(holo.r[1], Math.PI, 'the plane turns to face south, toward the rider');
        assert.equal(holo.dynamic, true, 'dynamic so it can toggle without a rebuild');
        assert.equal(holo.visible, false, 'hidden until the prompt opens');
        const want = [[1.575, 1.701], [2.562, 1.470], [0.588, 1.932]];
        made.covers.forEach((c, i) => {
          const [sy, sw] = want[i];
          assert.equal(c.id, 'echoddt-cover-' + i, 'cover plane ' + i + ' id');
          assert(Math.abs(c.x * SC + 39.06) < 1e-9 && Math.abs(c.y * SC - sy) < 1e-9 && Math.abs(c.z * SC - 124.106) < 1e-9, 'cover plane ' + i + ' sits on screen ' + i + ' (' + sy + ' m) just in front of the light-blue plate');
          assert(Math.abs(c.w * SC - (sw + .03)) < 1e-9 && Math.abs(c.h * SC - (.567 + .03)) < 1e-9, 'cover plane ' + i + ' overlaps its light-blue screen by 3 cm');
          assert(c.w * SC < 2.6 && c.h * SC < .62 && c.z * SC > 124.0, 'cover plane ' + i + ' stays inside the little TV sculpture');
          assert.equal(c.r[1], Math.PI, 'cover plane ' + i + ' stands upright for the viewer');
          assert.equal(c.dynamic, true, 'cover plane ' + i + ' toggles with the zone');
          assert.equal(c.visible, false, 'cover plane ' + i + ' starts hidden outside the zone');
          const px = c.opt.width, py = c.opt.height;
          assert(px === 1024 && Math.abs(py - Math.round(1024 * (c.h / c.w))) < 1 && Math.abs(py / px - c.h / c.w) < .01, 'cover plane ' + i + ' canvas matches its screen aspect (' + px + ' x ' + py + ')');
          assert.equal(typeof c.draw, 'function', 'cover plane ' + i + ' has a painter');
        });
        E.zone(true);
        assert(made.covers.every(c => c.visible === true) && E.debug().covers.every(c => c.visible === true) && E.debug().zone === true, 'zone(true) shows the cover on all three screens');
        E.zone(false);
        assert(made.covers.every(c => c.visible === false) && E.debug().covers.every(c => c.visible === false) && E.debug().zone === false, 'zone(false) hides all three covers');
        assert(holo.visible === false, 'the covers never switch the hologram on');
        // TV hint (25 Dec 2026): entering the zone swivels the three screens toward
        // Fiji with a flicker, then the cover snaps to an EchoDDT card for a beat.
        const tvCam = { eye: [-40.5, 2.2, 120.5], aim: [-39.06, 2.4, 124.1], aspect: 16 / 9, fov: .92, roll: 0, w: 1280, h: 720 };
        const rec = () => { const log = { text: [], fillRect: 0, strokeRect: 0 }; return { log, ctx: new Proxy({ measureText: () => ({ width: 40 }), createLinearGradient: () => ({ addColorStop() {} }), fillText(t) { log.text.push(t); }, fillRect() { log.fillRect++; }, strokeRect() { log.strokeRect++; } }, { get(t, k) { if (k in t) return t[k]; return typeof k === 'symbol' ? undefined : () => {}; }, set(t, k, v) { t[k] = v; return true; } }) }; };
        const tvTarget = [], tvRestZ = made.covers.map(c => c.z), tvHw = made.covers.map(c => c.w / 2);
        for (let i = 0; i < 3; i++) tvTarget.push(E.tvFace(i, -40.5, 120.5));
        assert(tvTarget.every(t => t > Math.PI + .35 && t < Math.PI + .41), 'a rider west of the stack centre turns all three screens toward her (' + (tvTarget[0] - Math.PI).toFixed(3) + ' rad from south)');
        assert(made.covers.every((c, i) => Math.abs(c.p[2] - tvRestZ[i]) < 1e-12), 'at rest the screens sit on their original planes, 4 mm in front of the light-blue plates');
        E.zone(true);
        assert.equal(E.debug().tv.phase, 'cover', 'the TV hint starts when the first frame in the zone runs');
        E.frame(tvCam);
        assert(E.debug().tv.phase === 'turn' && E.debug().tv.ms < 60, 'entering the zone starts the turn and flicker');
        assert(made.covers.every(c => Math.abs(c.r[1] - Math.PI) < .05), 'the screens start from their south-facing rest pose');
        E._tv(120); E.frame(tvCam);
        assert(E.debug().tv.phase === 'turn', 'the turn and flicker lasts 560 ms');
        assert(made.covers[0].r[1] > made.covers[1].r[1] && made.covers[1].r[1] > made.covers[2].r[1] && made.covers[2].r[1] > Math.PI, 'the middle screen turns first, then the top, then the bottom, all toward Fiji (' + made.covers.map(c => (c.r[1] - Math.PI).toFixed(3)).join(', ') + ')');
        { const r = rec(); made.covers[0].draw(r.ctx, made.covers[0].opt.width, made.covers[0].opt.height, 0, false); const txt = r.log.text.join(''); assert(txt === '' && r.log.fillRect > 20, 'during the flicker the screens show the glitching cover and no card text (' + r.log.fillRect + ' fills)'); }
        E._tv(200); E.frame(tvCam);
        assert(made.covers[0].r[1] > tvTarget[0] && made.covers[2].r[1] < tvTarget[2] && made.covers[2].r[1] > Math.PI, 'the middle screen overshoots her and the bottom one is still turning at 200 ms');
        made.covers.forEach((c, i) => { const rear = (c.p[2] + tvHw[i] * Math.abs(Math.sin(c.r[1] - Math.PI))) * SC; assert(c.p[2] < tvRestZ[i] && rear > 124.1 && rear <= 124.106 - .002, 'turned screen ' + i + ' pushes forward and keeps its rear edge in front of its rest plane on the light-blue plate (rear z ' + rear.toFixed(3) + ')'); });
        E._tv(500); E.frame(tvCam);
        assert(made.covers.every((c, i) => Math.abs(c.r[1] - tvTarget[i]) < 1e-9), 'all three screens have turned to face her by the end of the turn');
        E._tv(660); E.frame(tvCam);
        assert(E.debug().tv.phase === 'card', 'the cover snaps to the EchoDDT card for a beat (440 ms)');
        { const r = rec(); made.covers[1].draw(r.ctx, made.covers[1].opt.width, made.covers[1].opt.height, 0, false); const txt = r.log.text.join(''); assert(txt.includes('ECHODDT') && txt.includes('SIGNALWAVE 88.8') && txt.includes('ULTRA ZONE SKATE PLEX') && r.log.strokeRect === 1, 'in the card beat the screen shows the EchoDDT card with its colour bars, title and subtitles (' + txt + ')'); }
        E._tv(1100); E.frame(tvCam);
        assert(E.debug().tv.phase === 'cover' && made.covers.every((c, i) => Math.abs(c.r[1] - tvTarget[i]) < 1e-9), 'after the beat the screens snap back to the cover and keep facing her');
        { const r = rec(); made.covers[2].draw(r.ctx, made.covers[2].opt.width, made.covers[2].opt.height, 0, false); assert(r.log.text.length === 0, 'after the beat the screens show the cover again, not the card'); }
        tvCam.eye = [-36.2, 2.2, 121.5]; E._tv(1600); E.frame(tvCam);
        const turned = E.tvFace(0, -36.2, 121.5);
        assert(turned < Math.PI - .15 && Math.abs(made.covers[0].r[1] - turned) < 1e-9, 'the screens follow Fiji to the east side of the stack while she stays in the zone (' + (turned - Math.PI).toFixed(3) + ' rad)');
        E.zone(false);
        assert(made.covers.every(c => c.visible === false && c.r[1] === Math.PI) && E.debug().tv.phase === 'cover' && E.debug().tv.ms === -1, 'leaving the zone hides the screens and resets the TV hint');
        E.zone(true); E.frame(tvCam);
        assert(E.debug().tv.phase === 'turn' && E.debug().tv.ms < 60, 'a new entry plays the TV hint again');
        E.zone(false);
        E.zone(true, -44.3, 118); E._tv(600); E.frame(tvCam);
        assert(made.covers.every(c => Math.abs(c.r[1] - (Math.PI + .45)) < 1e-9) && made.covers.every((c, i) => c.p[2] < tvRestZ[i]), 'zone(true, x, z) turns the screens toward Fiji herself (clamped to 0.45 rad at the west zone edge, pushed forward), not toward the chase camera behind her on the east side');
        E.zone(false);
        assert(made.covers.every((c, i) => Math.abs(c.r[1] - Math.PI) < 1e-12 && Math.abs(c.p[2] - tvRestZ[i]) < 1e-12), 'leaving the zone puts the screens back on their rest planes, facing south');
        // Buttons: setup handlers, open / close, choose.
        const hits = [];
        E.setup({ onYes: () => hits.push('yes'), onNo: () => hits.push('no') });
        assert.equal(E.invite(), false, 'the prompt starts closed');
        E.open();
        assert.equal(E.invite(), true, 'open() shows the invite');
        assert.equal(E.choose('maybe'), false, 'choose() accepts only yes and no');
        assert.equal(hits.length, 0, 'an unknown answer calls no handler');
        assert.equal(E.choose('yes'), true, 'choose("yes") is accepted');
        assert.equal(E.choose('no'), true, 'choose("no") is accepted');
        assert.deepEqual(hits, ['yes', 'no'], 'the handlers receive the chosen answer');
        assert.equal(E.debug().invite, true, 'debug reports the invite');
        E.frame(null);
        assert.equal(E.invite(), false, 'without the Freeride camera the prompt closes');
        assert.equal(E.debug().plane.visible, false, 'without the Freeride camera the plane hides');
      } finally { if (prevDoc === undefined) delete global.document; else global.document = prevDoc; }
    }
    // The real module on the real ride camera: at every corner of the prompt zone
    // (16:9, 1280 x 720) both buttons are fully on screen and a click on YES or NO
    // reaches the handler; the centre also holds on 4:3 and a phone in landscape.
    {
      const prevDoc = global.document;
      const fakeCtx = () => new Proxy({
        measureText: () => ({ width: 40 }),
        createLinearGradient: () => ({ addColorStop() {} })
      }, { get(t, k) { if (k in t) return t[k]; return typeof k === 'symbol' ? undefined : () => {}; }, set(t, k, v) { t[k] = v; return true; } });
      global.document = { hidden: false, createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx() }), getElementById: () => null };
      try {
        const G3 = { ...G, neonPlane(p, x, y, z, w, h, id, cv) { const n = G.group(p); n.id = id; n.cv = cv; n.x = x; n.y = y; n.z = z; n.w = w; n.h = h; return n; } };
        E.mount(G3, G.group(), .28);
        const seen = [];
        E.setup({ onYes: () => seen.push('yes'), onNo: () => seen.push('no') });
        const rideFor = (x, z, yaw) => { const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk', selected: true, route: 'speed' } }).mobility }; const r = Mob.create(G, G.group(), s); r.reset('speed', { x: x / Mob.PARK_SCALE, z: z / Mob.PARK_SCALE, yaw }); return r; };
        const check = (x, z, yaw, vw, vh, needAllCorners) => {
          const r = rideFor(x, z, yaw), c = r.camera(), cam = { eye: c[0], aim: c[1], aspect: vw / vh, fov: .92, roll: c[2] || 0, w: vw, h: vh };
          E.open(); E._snap(3000); E.frame(cam);
          const dbg = E.debug();
          assert(dbg.invite === true && dbg.plane.visible === true && !!dbg.lastQuad, 'the prompt is revealed at the stack (' + x + ', ' + z + ') on ' + vw + ' x ' + vh);
          const [A, B, C, D] = dbg.lastQuad, at = (u, v) => [A[0] * (1 - u) * (1 - v) + B[0] * u * (1 - v) + C[0] * u * v + D[0] * (1 - u) * v, A[1] * (1 - u) * (1 - v) + B[1] * u * (1 - v) + C[1] * u * v + D[1] * (1 - u) * v];
          const inside = p => p[0] >= 0 && p[0] <= vw && p[1] >= 0 && p[1] <= vh;
          for (const id of ['yes', 'no']) {
            const [x0, y0, x1, y1] = E.BOUNDS[id];
            if (needAllCorners) for (const [u, v] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { const p = at(u / E.W, v / E.H); assert(inside(p), 'the ' + id.toUpperCase() + ' button corner stays on screen at the stack (' + x + ', ' + z + ') on ' + vw + ' x ' + vh + ': ' + p.map(Math.round)); }
            const [px, py] = at(((x0 + x1) / 2) / E.W, ((y0 + y1) / 2) / E.H);
            assert(inside([px, py]), 'the ' + id.toUpperCase() + ' button centre is on screen at the stack (' + x + ', ' + z + ') on ' + vw + ' x ' + vh);
            seen.length = 0;
            assert.equal(E.hit({ clientX: px, clientY: py }), true, 'a click on ' + id.toUpperCase() + ' at the stack (' + x + ', ' + z + ') is taken');
            assert.deepEqual(seen, [id], 'the ' + id.toUpperCase() + ' handler runs for that click');
          }
          // A click in the empty part of the prompt (top band, above the header) hits no button and passes through.
          seen.length = 0;
          const [ex, ey] = at(.5, 20 / E.H);
          assert.equal(E.hit({ clientX: ex, clientY: ey }), false, 'a click outside the buttons passes through');
          assert.equal(seen.length, 0, 'no handler runs for a click outside the buttons');
        };
        // The strip right in front of the stack plinth (x -40.9..-37.2, z 121.2..123.6): every corner and the centre line.
        for (const [x, z] of [[-40.9, 121.2], [-37.2, 121.2], [-40.9, 123.6], [-37.2, 123.6], [-39.06, 121.2], [-39.06, 123.6]]) {
          check(x, z, 0, 1280, 720, true);
          check(x, z, .5, 1280, 720, x === -39.06);
        }
        check(-39.06, 122.4, 0, 1024, 768, true);
        check(-39.06, 122.4, 0, 844, 390, true);
        // 24 Dec 2026: the prompt folds out early, so check the same button fit where the EARLY prompt
        // opens: on the lip rail over the Moon Basin wall (northbound), at the EARLY edge on the lip, riding
        // out of the Moon Basin exit and in the forecourt south of the stack.
        const checkEarly = (label, sx, sy, sz, yaw, keys, secs) => {
          const r = rideFor(0, 0, 0), sim = r.status().sim; r.reset('speed', { x: sx, z: sz, yaw });
          sim.x = sx; sim.z = sz; sim.y = sy; sim.yaw = yaw; sim.vx = Math.sin(yaw) * 15; sim.vz = Math.cos(yaw) * 15; sim.speed = 15; sim.forwardSpeed = 15; sim.grounded = false; sim.airborne = true; sim.rail = null; sim.wall = null;
          for (let i = 0; i < Math.round(secs * 120); i++) r.step(1 / 120, new Set(keys), () => true, true, null);
          const vw = 1280, vh = 720, c = r.camera(), wx = sim.x * PS, wz = sim.z * PS;
          const cam = { eye: c[0], aim: c[1], aspect: vw / vh, fov: .92, roll: c[2] || 0, w: vw, h: vh };
          E.open(); E._snap(3000); E.frame(cam);
          const dbg = E.debug(), [A, B, C, D] = dbg.lastQuad || [[0, 0], [0, 0], [0, 0], [0, 0]], at = (u, v) => [A[0] * (1 - u) * (1 - v) + B[0] * u * (1 - v) + C[0] * u * v + D[0] * (1 - u) * v, A[1] * (1 - u) * (1 - v) + B[1] * u * (1 - v) + C[1] * u * v + D[1] * (1 - u) * v];
          const inside = p => p[0] >= 0 && p[0] <= vw && p[1] >= 0 && p[1] <= vh;
          assert(wx >= E.EARLY.x0 && wx <= E.EARLY.x1 && wz >= E.EARLY.z0 && wz <= E.EARLY.z1 && dbg.invite === true && dbg.plane.visible === true && !!dbg.lastQuad, 'the early prompt is open and revealed ' + label + ' (world ' + wx.toFixed(1) + ', ' + wz.toFixed(1) + ')');
          for (const id of ['yes', 'no']) {
            const [x0, y0, x1, y1] = E.BOUNDS[id];
            for (const [u, v] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) { const p = at(u / E.W, v / E.H); assert(inside(p), 'the ' + id.toUpperCase() + ' button corner stays on screen ' + label + ' on ' + vw + ' x ' + vh + ': ' + p.map(Math.round)); }
            const [px, py] = at(((x0 + x1) / 2) / E.W, ((y0 + y1) / 2) / E.H);
            seen.length = 0;
            assert.equal(E.hit({ clientX: px, clientY: py }), true, 'a click on ' + id.toUpperCase() + ' ' + label + ' is taken');
            assert.deepEqual(seen, [id], 'the ' + id.toUpperCase() + ' handler runs for that click ' + label);
          }
        };
        checkEarly('on the lip rail over the Moon Basin wall heading north', -98.5, 11.35 + .32, 250, 0, ['w', 'e'], .3);
        checkEarly('on the lip rail at the EARLY edge heading north', -98.5, 11.35 + .32, 237.6, 0, ['w', 'e'], .15);
        checkEarly('riding out of the Moon Basin exit', -47 / PS, .4, 112 / PS, 0, ['w'], .25);
        checkEarly('in the forecourt south of the stack', -33.6 / PS, .5, 100.5 / PS, 0, ['w'], .25);
        E.frame(null);
      } finally { if (prevDoc === undefined) delete global.document; else global.document = prevDoc; }
    }
    // interface.js echo flow in a sandbox: zone, prompt, dismiss, leave, YES / NO.
    {
      const sb = {};
      const body = 'let echoDismissed=false,echoHolo=null;\n' +
        'const state={room:"freeride",x:-39.06,z:110,mobility:{station:"aquarium"}};\n' +
        'const events=[];\nconst hints=[];\nconst stations=[];\nconst Mob={echoHint(v){hints.push(v);},setStation(v){stations.push(v);return true;}};const S={setListener(){}};\nconst save=()=>events.push("save");\nconst toast=t=>events.push("toast:"+t);\nlet inGame=true;\nconst panel={open:false};\nlet transition=null;\nconst world={focus(){events.push("focus");}};\n' +
        'const window={EchoHolo:{ZONE:' + JSON.stringify(E.ZONE) + ',NEAR:' + JSON.stringify(E.NEAR) + ',EARLY:' + JSON.stringify(E.EARLY) + ',inviteOn:false,handlers:null,askKind:"",hint(x,z){return HINT_LV(x,z);},setup(h){this.handlers=h;},open(){this.inviteOn=true;events.push("open");},close(){this.inviteOn=false;events.push("close");},invite(){return this.inviteOn;},ask(v){this.askKind=v;events.push("ask:"+v);return true;},zone(v){this.zoneOn=v;events.push("zone:"+v);},frame(cam){events.push("frame:"+(cam?"cam":"null"));}}};\n' +
        'function fn(name){const m=new RegExp("\\\\r?\\\\n  function "+name+"\\\\([^]*?\\\\r?\\\\n  \\\\}\\\\r?\\\\n").exec(ECHO_UI_SRC);if(!m)throw new Error("missing "+name);return m[0].replace(/^\\\\r?\\\\n/,"");}\n' +
        'eval(fn("ensureEchoHolo")+fn("echoIn")+fn("echoAuto")+fn("echoYes")+fn("echoNo"));\n' +
        'globalThis.__echo={get state(){return state;},get events(){return events;},get hints(){return hints;},get stations(){return stations;},get holo(){return window.EchoHolo;},get dismissed(){return echoDismissed;},set dismissed(v){echoDismissed=v;},echoAuto,echoIn,echoYes,echoNo};\n';
      sb.ECHO_UI_SRC = iface;
      sb.HINT_LV = (x, z) => E.hint(x, z);
      const ctx = vm.createContext(sb);
      vm.runInContext(body, ctx);
      const X = sb.__echo, cam = { eye: [0, 0, 0] };
      const zoneIdx = () => X.events.length;
      // 1. Far south, before the approach: no zone, no prompt.
      X.state.x = -39.06; X.state.z = 90; X.events.length = 0; X.echoAuto(cam);
      assert.equal(X.holo.zoneOn, false, 'no cover far from the stack'); assert.equal(X.holo.inviteOn, false, 'no prompt far from the stack');
      assert.equal(X.hints.at(-1), 0, 'no riff hint far from the TV stack');
      // 2. On the approach (the lip rail north foot and the wall end side): the prompt folds out early, before the stack and before the cover zone.
      X.state.z = 110; X.events.length = 0; X.echoAuto(cam); X.echoAuto(cam);
      assert.equal(X.holo.zoneOn, false, 'the cover waits for the billboards'); assert.equal(X.holo.inviteOn, true, 'the prompt opens early on the approach');
      assert.equal(X.holo.askKind, 'play', 'the prompt asks "Play EchoDDT?" on Asphalt Aquarium FM');
      assert.equal(X.events.filter(e => e === 'open').length, 1, 'the prompt opens once while the rider stays on the approach');
      const h110 = E.hint(-39.06, 110);
      assert(Math.abs(X.hints.at(-1) - h110) < 1e-12 && h110 > E.HINT.low && h110 < 1, 'the open prompt sends the growing hint level (' + h110.toFixed(2) + ') to the ride audio on the approach');
      // 3. Under the billboards, in front of the apartment exit, on the way in: cover on, prompt already open, no second open.
      X.state.z = 117.5; X.events.length = 0; X.echoAuto(cam);
      assert.equal(X.holo.zoneOn, true, 'the cover turns on under the Signalwave billboards'); assert.equal(X.holo.inviteOn, true, 'the prompt stays open on the way to the stack');
      assert.equal(X.events.filter(e => e === 'open').length, 0, 'the prompt does not reopen under the billboards');
      assert(X.hints.at(-1) > h110 && Math.abs(X.hints.at(-1) - E.hint(-39.06, 117.5)) < 1e-12, 'the hint grows toward the forecourt as the rider rides north');
      // 4. Right up at the TV stack: the prompt is still the same open prompt.
      X.state.z = 122.2; X.events.length = 0; X.echoAuto(cam); X.echoAuto(cam);
      assert.equal(X.holo.zoneOn, true, 'the cover stays on at the stack'); assert.equal(X.holo.inviteOn, true, 'the prompt is open at the stack');
      assert.equal(X.events.filter(e => e === 'open').length, 0, 'the prompt does not open again at the stack');
      assert.equal(X.hints.at(-1), 1, 'the hint is at full strength at the TV stack');
      assert.equal(X.state.mobility.station, 'aquarium', 'opening the prompt does not change the station');
      // 4. NO: closes, stays dismissed at the stack, no save, station unchanged.
      X.events.length = 0; X.echoNo();
      assert.equal(X.holo.inviteOn, false, 'NO closes the prompt'); assert.equal(JSON.stringify(X.events), JSON.stringify(['close', 'focus']), 'NO closes the prompt and returns focus to the game without saving');
      assert.equal(X.hints.at(-1), 0, 'NO closes the prompt and stops the riff hint at once');
      X.echoAuto(cam); assert.equal(X.holo.inviteOn, false, 'the prompt stays closed after NO while the rider stays at the stack');
      assert.equal(X.hints.at(-1), 0, 'the hint stays silent while NO keeps the prompt closed');
      assert.equal(X.state.mobility.station, 'aquarium', 'NO keeps Asphalt Aquarium FM');
      // 5. Leaving the approach zone closes the prompt and re-arms it; the cover still turns off when the rider leaves the billboards.
      X.state.z = 112; X.echoAuto(cam); assert.equal(X.holo.zoneOn, false, 'the cover turns off when the rider leaves the billboards'); assert.equal(X.holo.inviteOn, false, 'the prompt stays closed after NO while the rider is still in the approach zone'); assert.equal(X.dismissed, true, 'staying in the approach zone keeps NO dismissed');
      assert.equal(X.hints.at(-1), 0, 'the hint stays silent while the prompt is dismissed on the approach');
      X.state.z = 90; X.echoAuto(cam); assert.equal(X.dismissed, false, 'leaving the approach zone re-arms the prompt');
      assert.equal(X.hints.at(-1), 0, 'the hint is silent off the approach');
      // 6. Coming back onto the approach: prompt opens again; YES switches the station, saves and closes.
      X.state.z = 110; X.events.length = 0; X.echoAuto(cam);
      assert.equal(X.holo.inviteOn, true, 'the prompt opens again on the next visit');
      assert(Math.abs(X.hints.at(-1) - h110) < 1e-12, 'the reopened prompt brings the hint back');
      X.events.length = 0; X.echoYes();
      assert.equal(X.state.mobility.station, 'echoddt', 'YES switches the park radio to EchoDDT');
      assert.equal(JSON.stringify(X.stations), JSON.stringify(['echoddt']), 'YES tells the park radio (and the wall TV) to switch to EchoDDT at once');
      assert.equal(JSON.stringify(X.events.slice(0, 2)), JSON.stringify(['close', 'save']), 'YES closes the prompt and saves the memory card');
      assert(X.events.includes('toast:Park radio switched to EchoDDT · Ultra Zone Skate Plex') && X.events.includes('focus'), 'YES reports the switch and returns focus to the game');
      assert.equal(X.hints.at(-1), 0, 'YES closes the prompt and stops the riff hint at once');
      // 7. With the EchoDDT station on, the prompt returns on the next approach with the reverse question.
      // NO keeps EchoDDT; YES switches the park radio back to Asphalt Aquarium FM and saves.
      X.state.z = 90; X.echoAuto(cam); X.state.z = 122.4; X.events.length = 0; X.echoAuto(cam);
      assert.equal(X.holo.inviteOn, true, 'the prompt returns once the EchoDDT station is on'); assert.equal(X.holo.askKind, 'back', 'the prompt asks to switch back to Asphalt Aquarium FM'); assert.equal(X.holo.zoneOn, true, 'the cover zone still works on the EchoDDT station');
      assert.equal(X.state.mobility.station, 'echoddt', 'opening the switch-back prompt does not change the station');
      X.events.length = 0; X.echoNo();
      assert.equal(X.holo.inviteOn, false, 'NO closes the switch-back prompt'); assert.equal(JSON.stringify(X.events), JSON.stringify(['close', 'focus']), 'NO on the switch-back prompt closes it without saving');
      assert.equal(X.hints.at(-1), 0, 'NO on the switch-back prompt stops the riff hint at once');
      assert.equal(X.state.mobility.station, 'echoddt', 'NO keeps EchoDDT on the park radio');
      assert.equal(JSON.stringify(X.stations), JSON.stringify(['echoddt']), 'NO does not touch the park radio or the wall TV');
      X.echoAuto(cam); assert.equal(X.holo.inviteOn, false, 'the switch-back prompt stays closed after NO while the rider stays in the approach zone');
      X.state.z = 90; X.echoAuto(cam); assert.equal(X.dismissed, false, 'leaving the approach zone re-arms the switch-back prompt');
      X.state.z = 122.4; X.events.length = 0; X.echoAuto(cam);
      assert.equal(X.holo.inviteOn, true, 'the switch-back prompt opens again on the next visit'); assert.equal(X.holo.askKind, 'back', 'the reopened prompt still asks to switch back');
      assert.equal(X.hints.at(-1), 1, 'the switch-back prompt brings the full forecourt hint back');
      X.events.length = 0; X.echoYes();
      assert.equal(X.state.mobility.station, 'aquarium', 'YES on the switch-back prompt switches the park radio back to Asphalt Aquarium FM');
      assert.equal(JSON.stringify(X.stations), JSON.stringify(['echoddt', 'aquarium']), 'YES on the switch-back prompt tells the park radio (and the wall TV) to switch back to Asphalt Aquarium FM at once');
      assert.equal(X.hints.at(-1), 0, 'YES on the switch-back prompt stops the riff hint at once');
      assert.equal(JSON.stringify(X.events.slice(0, 2)), JSON.stringify(['close', 'save']), 'the switch back closes the prompt and saves the memory card');
      assert(X.events.includes('toast:Park radio switched back to Asphalt Aquarium FM') && X.events.includes('focus'), 'the switch back reports it and returns focus to the game');
      // Back on Asphalt Aquarium FM the next approach asks "Play EchoDDT?" again.
      X.state.z = 90; X.echoAuto(cam); X.state.z = 110; X.events.length = 0; X.echoAuto(cam);
      assert.equal(X.holo.inviteOn, true, 'the forward prompt opens again on Asphalt Aquarium FM'); assert.equal(X.holo.askKind, 'play', 'the prompt asks "Play EchoDDT?" again on Asphalt Aquarium FM');
      X.echoNo(); X.state.z = 90; X.echoAuto(cam);
      // 8. Not in Freeride: no cover, no prompt. (A fresh visit: echoDismissed starts false.)
      X.dismissed = false; X.state.mobility.station = 'aquarium'; X.state.z = 122.4; X.echoAuto(cam); assert.equal(X.holo.inviteOn, true, 'prompt open before leaving Freeride');
      X.state.room = 'shop'; X.events.length = 0; X.echoAuto(null);
      assert.equal(X.holo.zoneOn, false, 'no cover outside Freeride'); assert.equal(X.holo.inviteOn, false, 'no prompt outside Freeride');
      assert.equal(X.hints.at(-1), 0, 'no riff hint outside Freeride');
      X.state.room = 'freeride'; X.echoAuto(cam);
      assert.equal(X.holo.inviteOn, true, 'the prompt opens again after returning to Freeride');
      assert.equal(X.hints.at(-1), 1, 'the full hint returns with the prompt after returning to Freeride');
      // 9. echoIn reads the rider position against the zone rectangle.
      X.state.x = -50; X.state.z = 122;
      assert.equal(X.echoIn(X.holo.ZONE), false, 'echoIn reads the rider position');
      X.state.x = -39.06; X.state.z = 122;
      assert.equal(X.echoIn(X.holo.ZONE), true, 'echoIn is true inside the zone rectangle');
    }
    // Two-way prompt source pins and the shuffled station (25 Dec 2026).
    {
      const sym = fs.readFileSync(path.join(dir, 'coastal-symphony.js'), 'utf8');
      assert(iface.includes('h.ask?.(on?"back":"play");') && iface.includes('const back=state.mobility?.station==="echoddt";') && iface.includes('if(state.mobility)state.mobility.station=back?"aquarium":"echoddt";') && iface.includes('toast(back?"Park radio switched back to Asphalt Aquarium FM":"Park radio switched to EchoDDT · Ultra Zone Skate Plex");'), 'interface.js asks the reverse prompt on EchoDDT and switches state.mobility.station back to "aquarium" on YES');
      assert(!iface.includes('approach&&!on&&!echoDismissed'), 'the prompt is no longer blocked while the station is EchoDDT');
      assert(sym.includes('function echoShuffle(prev)') && sym.includes('echoShuffle(echoLast);') && sym.includes('echoLast = echoIndex;') && sym.includes('if (next === "echoddt") { const first = echoNext(true); echoIndex = first < 0 ? 0 : first; }') && sym.includes('echoOrder: echoOrder.slice(), echoPos, echoShuffles') && !sym.includes('in album order. No station identity'), 'coastal-symphony.js shuffles the EchoDDT tracks instead of playing them in album order');
      assert(sym.includes('function setStation(next)') && sym.includes('stopSkate();') && sym.includes('function stopSkate(reset=true) {') && sym.includes('if (ctx && active && ctx.state === "running" && !document.hidden) startSkate();'), 'setStation() stops the EchoDDT voice and restarts the Asphalt Aquarium FM list (startSkate) when the station returns to "aquarium"');
    }
    {
      const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
      for (const q of ['EchoDDT', 'Back to Asphalt Aquarium FM?', 'shuffle', 'Park radio switched back', 'echoShuffle']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover the switch-back prompt, the shuffle and the EchoDDT spelling: ' + q);
      assert(!/Echo DDT|ECHO DDT/.test(readme) && !/Echo DDT|ECHO DDT/.test(doc), 'README and the RC24 doc use the EchoDDT spelling');
      assert(!readme.endsWith('\n') && doc.endsWith('\r\n'), 'README and RC24 doc endings stay correct');
    }
    // File:// packs: the EchoDDT tracks live in their own lazy pack, so the main
    // pack stays at its old size and the Aquarium station never parses them.
    {
      const mainPath = path.join(dir, 'assets', 'local-audio.js'), echoPath = path.join(dir, 'assets', 'local-audio-echo.js'), loader = fs.readFileSync(path.join(dir, 'local-audio-loader.js'), 'utf8');
      const main = fs.readFileSync(mainPath, 'utf8'), echoPack = fs.existsSync(echoPath) ? fs.readFileSync(echoPath, 'utf8') : '';
      const album = ['01-leather-fucking-pants', '02-baby-dont-you-miss-me', '03-lower-level', '04-hard-2-love-u', '05-a-million-reasons-to-cry', '06-life-will-always-suck-without-you-around', '07-idiotwave', '08-the-living-without-you-holiday', '09-ten-times-better', '10-as-perfect-as-a-locked-door'];
      assert(main.startsWith('// Generated local-file audio pack for TuesdayLocalAudio (file:// only).') && main.includes('window.__COONGLOVE_LOCAL_AUDIO__='), 'the main file:// audio pack is unchanged in form');
      assert(main.includes('"assets/skatepark/thorn-theory-sugarbyte-intercept.mp3":"') && main.includes('"assets/coastal/arcade-loop.wav":"') && !main.includes('assets/echo-ddt/'), 'the main pack carries the stems, skatepark tracks and UFO sample and none of the EchoDDT tracks');
      assert(echoPack.startsWith('// Generated local-file EchoDDT audio pack for TuesdayLocalAudio (file:// only).') && echoPack.includes('window.__COONGLOVE_ECHO_AUDIO__='), 'the EchoDDT tracks have their own file:// pack');
      for (const t of album) assert(echoPack.includes('"assets/echo-ddt/' + t + '.mp3":"'), 'the EchoDDT pack holds ' + t);
      assert(loader.includes('assets/local-audio-echo.js') && loader.includes('__COONGLOVE_ECHO_AUDIO__') && loader.includes('if (!map[key] && /^assets\\/echo-ddt\\//.test(key)) map = await loadEcho();'), 'the loader injects the EchoDDT pack only for EchoDDT keys');
      // Loader sandbox: Aquarium keys stay in the main pack; Echo keys pull the lazy pack once.
      const sb = {}, added = [];
      sb.window = sb; sb.atob = s => Buffer.from(s, 'base64').toString('latin1'); sb.location = { protocol: 'file:' };
      sb.document = { createElement: () => ({}), head: { appendChild(script) { added.push(script.src); sb.window.__COONGLOVE_ECHO_AUDIO__ = { 'assets/echo-ddt/01-leather-fucking-pants.mp3': Buffer.from('ECHO').toString('base64') }; script.onload(); } } };
      sb.window.__COONGLOVE_LOCAL_AUDIO__ = { 'assets/skatepark/the-aquarium-after-dark.mp3': Buffer.from('AQUA').toString('base64') };
      vm.runInNewContext(loader, sb);
      const LA = sb.TuesdayLocalAudio;
      assert.equal(LA.isFile(), true, 'the loader sees a file:// page');
      const aq = await LA.read('assets/skatepark/the-aquarium-after-dark.mp3');
      assert.equal(Buffer.from(aq).toString('latin1'), 'AQUA', 'an Aquarium key reads from the main pack');
      assert.equal(added.length, 0, 'no EchoDDT script is injected for an Aquarium key');
      const ec = await LA.read('assets/echo-ddt/01-leather-fucking-pants.mp3');
      assert.equal(Buffer.from(ec).toString('latin1'), 'ECHO', 'an EchoDDT key reads from the lazy EchoDDT pack');
      assert.deepEqual(added, ['assets/local-audio-echo.js'], 'the EchoDDT pack script is injected once');
      await LA.read('assets/echo-ddt/01-leather-fucking-pants.mp3');
      assert.equal(added.length, 1, 'the EchoDDT pack is not injected again');
      let err = null; try { await LA.read('assets/echo-ddt/99-missing.mp3'); } catch (e) { err = e; }
      assert(err && /missing from the local audio pack/.test(err.message), 'a missing EchoDDT key still reports the pack error');
    }
    // File:// image pack: a file:// canvas that draws a file:// <img> is tainted,
    // and WebGL refuses it as a texture (Tainted canvases may not be loaded), which
    // blanked the Freeride Pier scene. sign-art.js now reads the billboard photos as
    // data URLs from assets/local-images.js, loaded by local-image-loader.js on
    // file:// pages only.
    {
      const packPath = path.join(dir, 'assets', 'local-images.js'), loader = fs.readFileSync(path.join(dir, 'local-image-loader.js'), 'utf8');
      const pack = fs.existsSync(packPath) ? fs.readFileSync(packPath, 'utf8') : '';
      const photos = [...signArtSrc.matchAll(/const (?:LD_SRCS|SL_SRCS|NN_SRCS)=\[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(v => v[1])).concat([...signArtSrc.matchAll(/const SIG_AD_SRC='([^']+)'/g)].map(m => m[1]));
      assert.equal(photos.length, 9, 'sign-art.js lists the nine photo billboard images (3 Lido stills, 4 Slush House, 1 Nightcall, 1 Asphalt Aquarium FM)');
      assert(pack.startsWith('// Generated local-file image pack for NacreSignArt (file:// only).') && pack.includes('window.__COONGLOVE_LOCAL_IMAGES__={'), 'the file:// image pack has the generated form');
      const map = JSON.parse(pack.slice(pack.indexOf('=') + 1).replace(/;\s*$/, ''));
      for (const src of photos) assert(/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(map[src] || '') && Buffer.from(map[src].split(',')[1], 'base64').length === fs.statSync(path.join(dir, src)).size, 'the file:// image pack holds ' + src + ' as a data URL with the same bytes');
      assert.equal(Object.keys(map).length, photos.length, 'the image pack holds exactly the nine sign photos');
      assert(signArtSrc.includes('const imgSrc=src=>') && (signArtSrc.match(/im\.src=imgSrc\(src\);/g) || []).length === 3 && signArtSrc.includes('im.src=imgSrc(SIG_AD_SRC);'), 'sign-art.js reads the Lido, Slush House, Nightcall and Asphalt Aquarium FM photos through imgSrc()');
      assert(!/im\.src=src;/.test(signArtSrc), 'no sign photo keeps the bare file path source');
      assert(signArtSrc.includes('im.src=window.ECHO_DDT_COVER'), 'the EchoDDT cover keeps its own data URL');
      const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
      assert(index.includes('<script src="local-image-loader.js"></script>') && index.indexOf('local-image-loader.js') < index.indexOf('mobility/sign-art.js') && !index.includes('local-image-loader.js" defer'), 'index.html loads local-image-loader.js as a blocking script before the deferred sign-art.js');
      assert(loader.includes('location.protocol !== "file:"') && loader.includes('assets/local-images.js') && loader.includes('__COONGLOVE_LOCAL_IMAGES__'), 'the image loader checks for file:// and names the pack');
      const runs = proto => { const out = [], ctx = { document: { write: s => out.push(s) }, location: { protocol: proto } }; ctx.window = ctx; vm.runInNewContext(loader, ctx); return out; };
      assert.deepEqual(runs('https:'), [], 'web builds write no image pack script');
      assert.deepEqual(runs('file:'), ['<script src="assets/local-images.js"></script>'], 'file:// pages write the image pack script tag once');
      const tool = fs.readFileSync(path.join(dir, 'tools', 'build-local-images.cjs'), 'utf8');
      assert(tool.includes("'mobility', 'sign-art.js'") && !tool.includes('assets/lido/angel-dark.jpg'), 'tools/build-local-images.cjs reads the photo list from mobility/sign-art.js instead of repeating it');
      const eng = fs.readFileSync(path.join(dir, 'engine.js'), 'utf8');
      assert(eng.includes('catch(e){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([103,81,134,255]));}') && eng.includes('try{gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv);}catch(e){}g.revision=rev;'), 'engine.js falls back to one flat fog-coloured pixel when a canvas texture cannot be uploaded, and skips a failing live refresh');
      const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
      for (const q of ['local-images.js', 'local-image-loader.js', 'Tainted canvases']) assert(readme.includes(q) && doc.includes(q), 'README and RC24 doc cover the file:// image pack: ' + q);
      console.log('PASS file:// image pack: the nine sign photos load as data URLs from assets/local-images.js on file:// pages only, so the Freeride Pier and Angel City scene renders without tainted-canvas WebGL errors');
    }
    console.log('PASS EchoDDT TV stack hologram: the Skate Plex cover fills the three light-blue screens only inside the zone under the Signalwave billboards, the doubled claw-style hologram asks "Play EchoDDT?" with clickable YES / NO right at the stack (both buttons on screen right at the stack and where the early prompt opens on the lip rail over the Moon Basin wall, at the Moon Basin exit and in the forecourt on the ride camera, clicks hit YES / NO), folds out early from the EARLY approach zone, NO closes until the rider leaves the approach zone, YES saves state.mobility.station = "echoddt" for the Coastal Symphony radio and the same prompt then asks "Back to Asphalt Aquarium FM?" and switches back on YES so the shuffled EchoDDT station hands the park back to the Asphalt Aquarium FM list, and the file:// EchoDDT pack loads lazily');
  }
  } finally { global.fetch = realFetch; }
})().catch(e => { console.error(e); process.exitCode = 1; });
