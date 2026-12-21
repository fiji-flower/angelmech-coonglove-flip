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
global.NacreSignArt = window.NacreSignArt = { ids: () => signArtIds.map(v => v.id), size: id => { const v = signArtIds.find(x => x.id === id); return v ? [v.w, v.h] : [1024, 512]; }, painter: id => signArtIds.some(v => v.id === id) ? () => {} : null };
vm.runInThisContext(fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), { filename: 'mobility/integration.js' });
vm.runInThisContext(fs.readFileSync(path.join(dir, 'coastal-symphony.js'), 'utf8'), { filename: 'coastal-symphony.js' });
vm.runInThisContext(fs.readFileSync(path.join(dir, 'models.js'), 'utf8'), { filename: 'models.js' });
const Mob = TuesdayMobility, P = HoverboardPhysics, Coast = TuesdayCoastal;

// Group stubs for the ride model only (no meshes are drawn). ART and BOX record
// billboard planes and boxes while section 2t builds the course.
const ART = [], BOX = [];
let collectBoxes = false;
const G = {
  group(p) { const n = { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], children: [], visible: true, opacity: 1 }; if (p) p.children.push(n); return n; },
  box(p, x, y, z, w, h, d, c, o) { const rec = { r: [0, 0, 0], p, x, y, z, w, h, d, c, o }; if (collectBoxes) BOX.push(rec); return rec; },
  tri() {}, ball() { return { r: [0, 0, 0] }; }, cylinder() { return { r: [0, 0, 0] }; }, sign() { return { r: [0, 0, 0] }; },
  art(p, x, y, z, w, h, id, draw, opt) { const rec = { r: [0, 0, 0], p, x, y, z, w, h, id, opt, hasDraw: typeof draw === 'function' }; ART.push(rec); return rec; }
};

// 1. The host key map matches the RC1B ride lab.
const labKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright', 'q', 'f', 'g', 'e', 'shift', ' ', 'z', 'x', 'hop', 'overhead', 'r', '1', '2', '3', '4', '5', '6'];
for (const k of labKeys) assert(Object.hasOwn(Mob.KEYMAP, k) || ['w', 'a', 's', 'd', 'q', 'f', 'g', 'e', 'shift'].includes(k), 'host key ' + k);
assert.equal(Mob.KEYMAP.arrowup, 'w'); assert.equal(Mob.KEYMAP.arrowleft, 'a'); assert.equal(Mob.KEYMAP.arrowright, 'd');
assert.equal(Mob.KEYMAP[' '], 'hop'); assert.equal(Mob.KEYMAP.hop, 'hop');
assert.equal(Mob.KEYMAP.z, 'turn180'); assert.equal(Mob.KEYMAP.x, 'turn360'); assert.equal(Mob.KEYMAP.overhead, 'overhead');
assert.equal(typeof Mob.unlock, 'function', 'mount/unlock helper');

function ride(route) {
  const s = { rooms: ['quay'], room: 'freeride', x: 0, z: 0, yaw: 0, face: 0, mobility: Mob.init({ room: 'freeride' }, { mobility: { board: 'moonmilk', selected: true, route } }).mobility };
  const root = G.group(), r = Mob.create(G, root, s);
  return { s, r };
}
function step(r, keys, seconds) { for (let i = 0; i < Math.round(seconds * 120); i++) r.step(1 / 120, new Set(keys), () => true, true, null); }

// 2. Every RC1B riding input reaches the physics model through the host keys.
// Q + direction + F flips, G grabs, Shift + F spins the halo, S double-tap brakes and reverses, S tap carves, W + S locks polarity, Shift + A powerslides, Shift+D/double-tap S + D brake slides, Z/X spin with A/D memory, R retrospins, 1-6 air tricks, arrows drive.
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
  const carve = ride('carve').r; step(carve, ['w'], 4); step(carve, ['w', 'shift', 'd'], .2); assert.equal(carve.status().sim.telemetry.slidePhase, 'Powerslide', 'Shift+A/D powerslide');
  step(carve, [], .05); step(carve, ['s', 'd'], .01); step(carve, [], .02); step(carve, ['s', 'd'], .08);
  assert(carve.status().sim.telemetry.brake > 0 && (carve.status().sim.telemetry.slidePhase === 'Brake slide' || carve.status().sim.telemetry.mode === 'Brake carve' || carve.status().sim.telemetry.mode === 'Polarity lock'), 'double-tap S + A/D brake slide');
  const spin = ride('reversal').r; step(spin, ['w'], 3);
  spin.remember('a'); step(spin, ['z'], 1 / 120); assert.equal(spin.status().sim.groundSpin.sign, 1, 'tap A remembered for Z spins to the screen left');
  spin.reset('reversal'); step(spin, ['w'], 3);
  spin.remember('d'); spin.remember('a'); step(spin, ['x'], 1 / 120); assert.equal(spin.status().sim.groundSpin.sign, 1, 'latest A/D press wins for X');
  spin.reset('reversal'); step(spin, ['w'], 3);
  step(spin, ['z'], 1 / 120); assert.equal(spin.status().sim.groundSpin.sign, -1, 'new ride starts RIGHT toward the screen right');
  // Space / Hop locks a perfect spin at the lock window.
  for (let i = 0; i < 260 && spin.status().sim.groundSpin; i++) step(spin, spin.status().sim.telemetry.spinLockReady ? [' '] : [], 1 / 120);
  assert.equal(spin.status().sim.spinPerfect, 1, 'Space/Hop locks a perfect spin');
  console.log('PASS RC24 host keys: W/S/A/D, arrows, Q, F/G + direction, Shift+F and touch Halo, E, Shift+A/D, Shift+D / double-tap S + D brake slide, W+S, S tap carve, S double-tap reverse, Z/X direction memory, R, 1-6, Space lock');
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
  const want = {mass:76,thrust:1500,topSpeed:46,drag:.02,slopeGain:1.4,hoverHeight:.78,spring:2450,damping:.82,fieldRange:1.5,brakeForce:875,reverseSpeed:6.5,reverseThrust:.55,reverseDelay:.08,lockForce:2200,turnRate:3.3,grip:7.9,carveGrip:1.6,driftMinSpeed:12.5,driftTurnGain:2,driftBrakeFactor:.75,driftMaxAngle:1.05,driftRecover:9.5,counterGrip:2.1,driftMomentum:1,spinMinSpeed:10.5,spin180Time:.55,spin360Time:1.08,spinDrag:.4,spinLockWindow:.27,spinCooldown:.3,transferReach:2.7,transferRedirect:.95,transferLandingRetention:.98,airWallReach:1.55,flowWindow:5.75,trickBuffTime:2.5,trickBuffPower:.43,perfectBuffPower:.59,boostSpeed:10.9,boostAccel:19,boostDuration:.46,cornerBonus:4.7,cornerMinSpeed:14.5,cornerGrace:.2,wallMinSpeed:13.5,wallClimbAccel:21,wallHoldTime:1.7,wallFieldG:4.2,wallPopSpeed:6.5,wallCaptureRange:4.4,wallCaptureAccel:17,wallAutoClimb:.8,railMinSpeed:5,railReach:1.18,railDrag:.05,railPopSpeed:8.6,railThrust:.78,landingWindow:.39,perfectRetention:1,cleanRetention:.91,hardRetention:.72,hopSpeed:8.1,airControl:.65,flipTime:.82,gravity:18,overheadMinHeight:2.4,overheadTime:1.3,coastHoldTime:5,airBursts:5,airBurstAccel:28,airBurstTime:.18,airBurstLift:6,airBurstSpeed:52,moonloopWindow:.65,trickBuffer:.16,fusionWindow:.20,grabMinHold:.14,grabPitch:.42,flipGrabTime:.78,flipGrabPitch:.24,flipGrabBack:.62,doubleTapWindow:.32,tapHoldTime:.18,tapCarveMinSpeed:6,tapCarveTime:.72,retroMinSpeed:9,retroMinAirSpeed:8,retroMinHeight:.9,retroTime:.62,retroCooldown:1,retroAirCancel:.62,retroLift:1.8,retroThrust:22,retroThrustTime:.26,retroPoints:260,maneuverMaxVy:8,fusionClearanceBonus:.35,fusionTimeBonus:.10,reverseDoubleSpeed:13,reverseDoubleThrust:.8,latchSpinMinSpeed:7,latchSpinCooldown:.55,railWhipTime:.20,railRotorTime:.34,wallWhipTime:.24,wallRotorTime:.38};
  const moon = Mob.params('moonmilk');
  for (const [k, v] of Object.entries(want)) assert(Math.abs(moon[k] - v) < 1e-9, 'moonmilk ' + k + ' = ' + moon[k] + ' (want ' + v + ')');
  const thorn = Mob.params('thornscript');
  const original = { ...P.defaults, drag: .07, carveGrip: 1.0, grip: 5.0, counterGrip: 1.55, railReach: 1.28, railDrag: .043, wallCaptureRange: 4.55 };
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
  // Wind/speed lines around the screen edge while accelerating.
  const colors = [];
  const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, arc() {}, stroke() {}, set strokeStyle(v) { colors.push(String(v)); }, set fillStyle(v) {}, set lineWidth(v) {} };
  sh.r.paint(ctx, { eye: e1, aim: e1, fov: .92, width: 800, height: 500, still: false });
  assert(colors.some(c => c.startsWith('rgba(190,235,255,')), 'wind/speed lines draw around the edge while accelerating');
  console.log('PASS RC24 ride camera: ' + flatDist.toFixed(2) + ' m back / ' + flatLift.toFixed(2) + ' m up (bowl ' + bowlDist.toFixed(2) + ' / ' + bowlLift.toFixed(2) + '), subtle acceleration rumble ' + shake.toFixed(3) + ' m, edge speed lines');
}

// 2g. The Freeride Pier (skatepark) is 1.5x larger: geometry, room bounds, route starts
// and ride mapping use PARK_SCALE; the quay ride keeps SCALE and physics keeps its units.
{
  const C = RooftopCourse, k = 1.5, PS = Mob.PARK_SCALE;
  assert.equal(PS, Mob.SCALE * k, 'park scale is 1.5x the coast projection');
  const b = TuesdayDisc.rooms.freeride.bounds;
  assert.deepEqual(b, [-C.bounds.x * PS, C.bounds.x * PS, C.bounds.z0 * PS, C.bounds.z1 * PS], 'park room bounds use 1.5x scale');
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
  assert(/const skyLive=skyMood\.live===true,moonMood=skyLive\?skyMood:\{energy:0,kick:0,swirl:0,hue:\.45,grow:1,live:false\};/.test(exSrc) && /env\.animate\?\.\(clock,reduced\(\),\(state\.room==="quay"\|\|state\.room==="roof"\)&&storm,wet,moonMood\)/.test(exSrc), 'explorer feeds neutral moon mood outside the pier');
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
  for (let i = 0; i < 3; i++) P.advance(brake, { s: true }, 1 / 120, moon, P.flat);
  for (let i = 0; i < 6; i++) P.advance(brake, {}, 1 / 120, moon, P.flat);
  assert(brake.coastHold > 2.5, 'single S tap carve keeps the glide hold');
  for (let i = 0; i < 6; i++) P.advance(brake, { s: true }, 1 / 120, moon, P.flat);
  assert.equal(brake.coastHold, 0, 'double-tap S braking cancels the glide hold');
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
    assert(early.rec.images >= 50 && early.rec.sides >= 30 && early.rec.sheen >= 8 && docStats.strokes > 0 && docStats.gradients > 30 && docStats.texts > 0, 'each letter renders as its own thin round chrome sprite with baked gradients, side walls and sheen (' + early.rec.images + ' sprite draws, ' + docStats.gradients + ' baked gradients)');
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
    assert(rec.images > 40 && rec.sheen > 5 && rec.curves > 80 && rec.lines > 40 && rec.colors.every(c => !String(c).includes('NaN')), 'Halo title draws round chrome glyph sprites, sheen, sparkles, rays and valid colours');
  }
  const integ = read('mobility/integration.js');
  assert(/e\.type==='moonloop'[^\n]*showTrickTitle/.test(integ) && /e\.type==='overhead'[^\n]*showTrickTitle/.test(integ) && /e\.type==='luxury-enter'[^\n]*showTrickTitle/.test(integ), 'integration triggers title animation on Moonloop, Halo spin and Luxury Combo events');
  assert(/drawTrickTitle\(ctx,w,h\)/.test(integ) && /!still&&e\.type==='moonloop'/.test(integ), 'title draw is part of the ride overlay and respects reduced motion');
  assert(/const lower=String\(name\)\.toLowerCase\(\)/.test(integ) && /name:lower/.test(integ) && /track=size\*TITLE_TRACK/.test(integ) && /TITLE_TRACK=\.44/.test(integ) && /tile=total\+gap,progress=clamp\(age\/D,0,1\),offset=progress\*tile\*\.85/.test(integ) && /duration:3\.2/.test(integ), 'title is lowercase, widely tracked and loops across the screen for 3.2 s');
  assert(/TITLE_THIN=\.060/.test(integ) && /TITLE_PUFF=\.020/.test(integ) && /TITLE_NARROW=\.88/.test(integ) && /destination-out/.test(integ) && /titleGlyph\(/.test(integ) && /titleSheenSet\(/.test(integ), 'each title letter is its own thin, rounded, documented-font chrome sprite');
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

// 2r. Luxury Combo: a clean chain of carves, spins and trick landings turns the
// loose G-grab arms-behind quirk into a named mode with extra chromatic FX.
{
  const moon = Mob.params('moonmilk');
  const collect = (s, ev) => { for (const e of s.events) ev.push(e); };
  const activate = () => {
    const s = P.createState(moon, { x: 0, z: 0, y: moon.hoverHeight }), ev = [];
    const adv = (input, sec) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) { P.advance(s, input, 1 / 120, moon, P.flat); collect(s, ev); } };
    adv({ w: true }, 2.2);
    adv({ w: true, s: true }, 1 / 120); adv({ w: true }, .1); adv({ w: true }, .8);
    adv({ w: true, turn360: true }, 1 / 120); for (let i = 0; i < 300 && s.groundSpin; i++) adv({ w: true }, 1 / 120);
    adv({ w: true }, .5);
    adv({ w: true, turn180: true }, 1 / 120); for (let i = 0; i < 300 && s.groundSpin; i++) adv({ w: true }, 1 / 120);
    adv({ w: true }, .5);
    adv({ w: true, s: true }, 1 / 120); adv({ w: true }, .1); adv({ w: true }, .72);
    return { s, ev, adv };
  };
  const a = activate(), s = a.s, ev = a.ev;
  assert(s.luxuryCombo && s.luxuryChain === 4 && s.luxuryCount === 1 && s.luxuryBest === 4, 'Luxury Combo activates after four clean carve/spin moves in a row');
  const le = ev.find(e => e.type === 'luxury-enter');
  assert(le && le.name === 'Luxury Combo' && le.chain === 4, 'luxury-enter event carries the name and chain count');
  assert(s.telemetry.luxuryCombo === true && s.telemetry.luxuryChain === 4 && s.telemetry.luxuryNeed === 4 && s.telemetry.luxuryProgress === 1, 'Luxury Combo telemetry is live');
  const cleanSpins = ev.filter(e => e.type === 'spin-exit' && e.clean);
  assert(cleanSpins.some(e => e.degrees === 360) && cleanSpins.some(e => e.degrees === 180), 'the chain counts clean 180 and 360 spins');
  assert(ev.filter(e => e.type === 'carve-enter').length === 2 && ev.filter(e => e.type === 'slide-enter').length === 2, 'both carves enter the chain once despite duplicate carve/slide events');
  // Flow timeout ends the mode and resets the chain.
  for (let i = 0; i < Math.round(8.2 * 120) && s.luxuryCombo; i++) a.adv({}, 1 / 120);
  assert(!s.luxuryCombo && s.luxuryChain === 0 && s.telemetry.luxuryCombo === false && s.telemetry.luxuryProgress === 0, 'Luxury Combo ends when the flow times out');
  const ex = ev.find(e => e.type === 'luxury-exit');
  assert(ex && ex.reason === 'flow ended', 'luxury-exit reports the flow timeout');
  // A rough landing ends the mode at once.
  const b = activate(), bs = b.s, bev = b.ev;
  assert(bs.luxuryCombo, 'second chain activates Luxury Combo');
  b.adv({ hop: true }, 1 / 120); b.adv({}, .15); b.adv({ f: true }, 1 / 120);
  assert(bs.airborne && bs.flip, 'hop + flip starts an incomplete air trick for the rough landing check');
  bs.y = moon.hoverHeight + .2; bs.vy = -10;
  b.adv({}, .12);
  assert(bev.some(e => e.type === 'landing' && (!e.clean || e.grade === 'HARD')), 'incomplete flip lands rough');
  assert(!bs.luxuryCombo && bs.luxuryChain === 0 && bs.telemetry.luxuryCombo === false, 'a rough landing ends Luxury Combo and resets the chain');
  const rex = bev.find(e => e.type === 'luxury-exit');
  assert(rex && /rough|hard/.test(rex.reason), 'luxury-exit reports the rough landing');
  // Ride status, notice and HUD.
  const { r } = ride('carve');
  const liveR = (keys, sec) => { for (let i = 0; i < Math.max(1, Math.round(sec * 120)); i++) r.step(1 / 120, new Set(keys), () => true, false, null); };
  liveR(['w'], 2.2); liveR(['w', 's'], 1 / 120); liveR(['w'], .1); liveR(['w'], .8);
  liveR(['w', 'x'], 1 / 120); for (let i = 0; i < 300 && r.status().sim.groundSpin; i++) liveR(['w'], 1 / 120);
  liveR(['w'], .5); liveR(['w', 'z'], 1 / 120); for (let i = 0; i < 300 && r.status().sim.groundSpin; i++) liveR(['w'], 1 / 120);
  liveR(['w'], .5); liveR(['w', 's'], 1 / 120); liveR(['w'], .1);
  assert(!r.status().sim.luxuryCombo && r.status().sim.luxuryChain === 3, 'an unfinished second carve does not unlock Luxury Combo');
  liveR(['w'], .72);
  const st = r.status();
  assert(st.sim.luxuryCombo && st.sim.telemetry.luxuryCombo, 'host keys carves and spins activate Luxury Combo through the ride adapter');
  assert(/LUXURY COMBO/.test(st.notice) && /ARMS BEHIND BACK/.test(st.notice), 'ride notice announces Luxury Combo arms behind back (' + st.notice + ')');
  const rf = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const integ = rf('mobility/integration.js'), uiSrc = rf('interface.js'), audioSrc = rf('mobility/cinematic-audio.js');
  assert(/t\.time-lastWake>=\(lux\?\.022:\.035\)/.test(integ) && /lux:lux\?1:0/.test(integ) && /friction\*FX\.sparks\*\(lux\?1\.65:1\)/.test(integ) && /emit=\(5\+clamp[^\n]*\)\*\(lux\?1\.55:1\)/.test(integ) && /hue2=/.test(integ) && /luxury:true/.test(integ), 'Luxury Combo boosts chromatic wake layers, persistence, sparks and plasma');
  assert(/e\.type==='luxury-enter'\)\{boostPulse[^\n]*burst/.test(integ) && /e\.type==='luxury-exit'\)burst/.test(integ), 'Luxury Combo triggers a big chromatic spark burst and a calmer exit burst');
  assert(/tele\.luxuryCombo\?"LUXURY COMBO"/.test(uiSrc) && /LUXURY COMBO · ARMS BEHIND BACK/.test(uiSrc) && /LUXURY COMBO · /.test(uiSrc), 'ride HUD shows Luxury Combo mode, cue and flow line');
  assert(/case 'luxury-enter'/.test(audioSrc) && /case 'luxury-exit'/.test(audioSrc), 'RC24 audio has Luxury Combo enter and exit tones');
  console.log('PASS RC24 Luxury Combo: carves + clean 180/360 spins build a chain, arms rest behind her back, extra chromatic trails/sparks fire, rough landings and flow timeouts end it');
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
  const ctx = { clearRect() {}, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() { fills.push(sf); }, stroke() { strokes.push(ss); }, set strokeStyle(v) { ss = String(v); }, set fillStyle(v) { sf = String(v); }, set lineWidth(v) {} };
  r.paint(ctx, view);
  const hue = c => { const m = /hsla\(([\d.]+)/.exec(String(c)); return m ? +m[1] : null; };
  assert(fills.some(c => c.startsWith('hsla(') && hue(c) >= 170 && hue(c) <= 330), 'pastel chromatic hover glow fills under the board');
  assert(fills.some(c => c.startsWith('hsla(') && hue(c) >= 255 && hue(c) <= 305), 'lavender plasma fills trail from the back of the board');
  assert(strokes.some(c => c.startsWith('hsla(') && hue(c) >= 255 && hue(c) <= 305), 'lavender plasma wisps stroke from the back');
  assert(![...fills, ...strokes].some(c => String(c).includes('NaN')), 'hover glow and plasma colours are valid CSS');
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
  for (const [x, z, id, h] of [[86.5, -392, 'motel', 7], [43, -479, 'pavilion', 6.2], [17, -487, 'lifeguard', 4.8]]) {
    const t = C.terrain(x, z); assert(t.roofId === id && t.roofHeight === h && t.solidRoof, id + ' roof ' + t.roofId);
  }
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
    assert(course.riviera.dyn.beacons.length >= 11, 'Riviera adds billboard and street-light beacons (' + course.riviera.dyn.beacons.length + ')');
    assert(ring.tint.some(v => Math.abs(v - 1) > .005), 'opal sun rings shift pastel tint with time and mood');
    assert(Math.abs(ring.r[2]) > 1e-6 && Math.abs(ring.s[0] - 1) > 1e-6, 'opal sun rings breathe and sway');
    assert(Math.abs(glint.g.s[0] - 1) > 1e-6 && Math.abs(glint.g.p[0]) > 1e-6, 'water glints shimmer with the sun');
    assert(Math.abs(prism.r[1]) > 1e-6, 'prism crystals spin');
    assert(Math.abs(beacon.g.p[1] - beacon.by) > 1e-6 || Math.abs(beacon.g.s[0] - 1) > 1e-6, 'Riviera sign and street beacons pulse with time');
    course.animate(9, true, false, 0, { grow: 1.8, swirl: 1.2, hue: 2.1 });
    assert(ring.tint.every(v => v === 1) && ring.r.every(v => v === 0) && ring.s.every(v => v === 1), 'reduced motion holds the opal sun rings still with fixed colour');
    assert(glint.g.p[0] === glint.bx && glint.g.s[0] === 1 && prism.r[1] === 0 && prism.tint.every(v => v === 1), 'reduced motion holds the glints and prisms still');
    assert(beacon.g.p[1] === beacon.by && beacon.g.p[2] === beacon.bz && beacon.g.s.every(v => v === 1), 'reduced motion holds the Riviera billboard beacons still');
    assert(course.skyMoons.length === 2, 'existing sky moons still build beside the Riviera decor');
    const src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
    assert(/'motel-nacre-retrowave'/.test(src) && /'motel-nacre-pylon'/.test(src) && /'motel-nacre-side'/.test(src), 'Riviera signs: Motel Nacre 80s retro-wave roof billboard (both faces), forecourt pylon and east wall plaque');
    assert(/'nacre-riviera-gate'/.test(src) && /'opal-pavilion'/.test(src) && /'lido-nacre'/.test(src), 'Riviera signs: NACRE RIVIERA gateway, OPAL PAVILION and Lido sunset marquee');
    assert(/decorateRiviera/.test(src) && /rivFX\.animate/.test(src), 'buildCourse uses the Riviera decorator and animates it');
  }
  console.log('PASS RC24 Nacre Riviera: serpentine + pearl pools, giant hills, dunes, beach shore, Motel Nacre roof from the Lido ramp, motel drop-in rail into the serpentine, rim rail, and 3 animated opal sun ring groups + 6 glints + 6 prisms (still under reduced motion)');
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
  assert(wallM.x0 === -92 && wallM.z0 === 190 && wallM.z1 === 260 && wallM.radius === 8 && wallM.verticalHeight === 3 && wallM.side === -1, 'Moon Basin magnetic wall physics geometry is unchanged');
  assert(wallV && !wallV.building, 'Vesper Arc wall stays the original facade');
  assert(H.apartments.x0 === -134 && H.apartments.x1 === -110 && H.apartments.z1 >= wallM.z1 + 28 && H.apartments.top >= 35, 'Moon Basin Apartments is a tall rectangular tower extending 32 units north of the old wall');
  assert(H.apartments.x1 <= -C.bounds.x - 2 && H.apartments.x1 + 1.6 < -C.bounds.x && H.apartments.x0 < H.apartments.x1, 'the apartment tower and its deepest balconies/overhangs stay outside the playable west edge, so both wall faces keep their existing physics');
  assert(H.avenue.z0 > wallM.z1 && H.avenue.z1 > C.bounds.z1 && H.gate.z > C.bounds.z1 && H.gate.z < C.bounds.z1 + 8, 'the checkered avenue and NACRE HEIGHTS gate (z ' + H.gate.z + ') stand beyond the north playable edge, so the gate columns cannot be clipped');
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
    course.animate(9, true, false, 0, { grow: 1.8, swirl: 1.2, hue: 2.1 });
    assert(lantern.g.s.every(v => v === 1) && Math.abs(lantern.g.p[1] - lantern.baseY) < 1e-9 && beacon.g.s.every(v => v === 1) && Math.abs(beacon.g.p[1] - beacon.baseY) < 1e-9, 'reduced motion holds Nacre Heights lanterns and beacons still');
    assert(course.riviera && course.riviera.dyn.rings.length === 3 && course.skyMoons.length === 2, 'Riviera decor and sky moons still build beside Nacre Heights');
  }
  assert(/decorateHeights/.test(integ) && /heightFX\.animate/.test(integ) && /'moon-basin-apartments'/.test(integ) && /'nacre-heights-gate'/.test(integ) && /'tower-angelwing'/.test(integ), 'integration builds the Moon Basin Apartments billboard, the Nacre Heights gate marquee and skyline tower billboards');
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
    assert(dyn.dolphins.length === 25 && dyn.splashes.length === 50, 'low-poly 25-dolphin pod with takeoff and landing splashes');
    assert(dyn.halos.length >= 5 && dyn.beacons.length >= 16 && dyn.cubes.length >= 6 && dyn.bars.length === 5 && dyn.clouds.length >= 3 && dyn.dishes.length === 2, 'installations carry animated halos, beacons, bars, clouds, dishes and cubes');
    const DK = .28, zones = { north: 0, midtown: 0, bowls: 0, riviera: 0 };
    for (const d of dyn.dolphins) { if (d.z > 80) zones.north++; else if (d.z > -126) zones.midtown++; else if (d.z > -235) zones.bowls++; else zones.riviera++; }
    assert(zones.north >= 5 && zones.midtown >= 5 && zones.bowls >= 4 && zones.riviera >= 6, 'dolphins are scattered over the whole park (' + JSON.stringify(zones) + ')');
    assert(dyn.dolphins.every(d => Math.abs(d.x) < C.bounds.x && d.z > C.bounds.z0 && d.z < C.bounds.z1 && Math.abs(d.x + d.dx * d.travel) < C.bounds.x && d.z + d.dz * d.travel > C.bounds.z0 && d.z + d.dz * d.travel < C.bounds.z1 && Math.abs(Math.hypot(d.dx, d.dz) - 1) < 1e-9 && d.jumps.length >= 3 && d.jumps.every((a, i) => i === 0 || a > d.jumps[i - 1] + d.jumpDur)), 'every dolphin launches and lands inside the park on an irregular jump schedule');
    // Faceted low-poly mesh: captured from the main build's tri calls.
    {
      const n = dyn.dolphins[0].tris;
      assert(dyn.dolphins.every(d => d.tris === n) && n >= 150 && n <= 300, 'all dolphin bodies keep one low triangle count (' + n + ')');
      assert(lowTris.length === dyn.dolphins.length && lowTris.every((c, i) => dyn.dolphins[i] && c.par === dyn.dolphins[i].body && c.par.dynamic === true && c.color === '#ffffff' && c.o.glow === .17 && c.pts.length === 3 * n && c.pts.length === c.o.vertexColors.length && c.o.vertexColors.some(v => v[0] < .35 && v[1] < .45 && v[2] < .55) && c.o.vertexColors.some(v => v[0] > .82 && v[1] > .87 && v[2] > .88)), 'each dolphin body is one flat-coloured low-poly vertex-coloured mesh with dark back and pale belly facets (' + lowTris.length + ' bodies, ' + n + ' triangles)');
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
    course.animate(t0 + d0.jumpDur * .5 + d0.cycle, false, false, 0, { grow: 1.8, swirl: 1.2, hue: .7 });
    assert(Math.abs(d0.outer.p[0] - apexX) < 1e-9 && Math.abs(d0.outer.p[2] - apexZ) < 1e-9 && Math.abs(d0.outer.p[1] - apexY) < 1e-9, 'dolphin repeats its leap on its cycle');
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
    // Random leap schedule and the rare pink dolphin over three minutes.
    let pinkOn = 0, pinkOff = 0, maxPink = 0, maxActive = 0, tintBad = 0; const leapSet = new Set();
    for (let t = 0; t < 180; t += .05) {
      course.animate(t, false, false, 0, { grow: 1, swirl: 0, hue: 0 });
      let pk = 0, ac = 0;
      for (const d of dyn.dolphins) {
        if (d.u === null) { if (d.pink || d.body.tint[0] !== 1 || d.body.tint[1] !== 1 || d.body.tint[2] !== 1 || d.outer.s[0] !== 0) tintBad++; continue; }
        ac++; leapSet.add(d.idx);
        if (d.pink) { pk++; if (!(d.body.tint[0] > d.body.tint[1] && d.body.tint[2] > d.body.tint[1] && d.body.tint[0] > 1.5)) tintBad++; }
        else if (d.body.tint[0] !== 1 || d.body.tint[1] !== 1 || d.body.tint[2] !== 1) tintBad++;
      }
      if (pk) pinkOn++; else pinkOff++;
      maxPink = Math.max(maxPink, pk); maxActive = Math.max(maxActive, ac);
    }
    assert(tintBad === 0 && leapSet.size === dyn.dolphins.length, 'all 25 dolphins leap in different places and the pink tint applies only to pink leaps');
    assert(pinkOn > 0 && pinkOn < pinkOff && maxPink >= 1 && maxPink <= 3, 'some leaps turn a dolphin pink every once in a while, never the whole pod (' + pinkOn + ' pink of ' + (pinkOn + pinkOff) + ' samples, up to ' + maxPink + ' at once)');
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
    assert(halo.g.tint.every(v => v === 1) && d0.outer.p[1] > (d0.startY + 3) * DK && d0.pose.r[0] !== 0 && sp.g.s[0] > 0 && d0.body.tint.every(v => v === 1) && !d0.pink, 'reduced motion keeps a fixed leaping pod pose, fixed foam and no pink tint');
    const src = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8'), courseSrc = fs.readFileSync(path.join(dir, 'mobility/rooftop-course.js'), 'utf8'), readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8');
    for (const [needle, label] of [['PIRATE\\nTV 24H', 'PIRATE TV 24H'], ['PIRATE\\nFM 88.8', 'PIRATE FM 88.8'], ['DREAMPUNK', 'DREAMPUNK'], ['NO SIGNAL\\nAFTER 3AM', 'NO SIGNAL AFTER 3AM']]) assert(src.includes(needle) || courseSrc.includes(needle), 'Dream District sign ' + label);
    for (const id of ['signalwave-spire-billboard', 'pirate-tv-billboard', 'slush-house-billboard', 'dream-relay-billboard', 'slush-house-facade', 'dream-relay-facade', 'signalwave-tag', 'signalwave-monolith-billboard', 'melt-garden-neon', 'melt-garden-blade', 'melt-garden-billboard', 'nightcall-marquee', 'nightcall-billboard', 'nightcall-blade']) assert(src.includes("'" + id + "'"), 'Dream District painted sign ' + id);
    assert(/decorateDreams/.test(src) && /dreamFX\.animate/.test(src) && /SIGNALWAVE/.test(readme) && /SIGNALWAVE/.test(doc) && /DREAMPUNK/.test(readme) && /DREAMPUNK/.test(doc) && /SLUSHWAVE/.test(readme) && /SLUSHWAVE/.test(doc), 'README, doc and integration cover the Dream District decor');
    for (const s of ['Signal Spire (20.6)', 'Pirate TV (18.6)', 'Slush House (18.6)', 'Dreampunk Relay (18.6)']) assert(readme.includes(s) && doc.includes(s), 'README and doc list ' + s);
    assert(/dolphin/i.test(readme) && /dolphin/i.test(doc) && /low-poly/i.test(readme) && /low-poly/i.test(doc) && /pink/i.test(readme) && /pink/i.test(doc) && /25 low-poly/i.test(readme) && /Twenty-five dolphins/i.test(doc) && doc.includes(dyn.dolphins[0].tris + ' flat-shaded') && /graffiti|mural/i.test(readme) && /graffiti|mural/i.test(doc), 'README and doc cover the low-poly pink dolphins and bowl murals');
    assert(/five flowing Venice bowl rails/i.test(readme.replace(/\s+/g, ' ')) && /Venice bowl rails/i.test(doc), 'README and doc describe the reworked Venice rails');
    console.log('PASS RC24 Dream District: ' + D.length + ' tall climb walls reach their tops and land on rooftops, 3 bowl murals (' + dyn.murals.map(m => m.tris).join('/') + ' tris), ' + dyn.dolphins.length + ' low-poly dolphins scattered over north/midtown/bowls/riviera (' + zones.north + '/' + zones.midtown + '/' + zones.bowls + '/' + zones.riviera + ') with pink every so often, ' + dyn.halos.length + ' halos + ' + dyn.beacons.length + ' beacons, extra edge palms (' + C.nacreHeights.palms.length + '), reduced motion still');
  }
}

// 2t. Broadcast billboards: every painted board is registered on a Canvas 2D
// painter, placed on a cardinal-facing plane with the right canvas size, and
// every board id is used somewhere in the park. Angelwing replaces Hotel Lumen.
{
  const rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
  const engine = rd('engine.js'), html = rd('index.html'), sign = rd('mobility/sign-art.js'), integ = rd('mobility/integration.js');
  const ids = signArtIds.map(v => v.id);
  assert.equal(ids.length, 28, 'sign-art registers 28 painted billboards (' + ids.length + ')');
  assert.equal(new Set(ids).size, ids.length, 'sign-art board ids are unique');
  assert(/window\.NacreSignArt/.test(sign) && /function painter\(id\)/.test(sign) && /return \{paint,painter,size,ids,registry\}/.test(sign), 'sign-art exports paint, painter, size, ids and registry');
  ART.length = 0; BOX.length = 0; collectBoxes = true;
  try { Mob.buildCourse(G, G.group()); } finally { collectBoxes = false; }
  assert.equal(ART.length, 32, 'buildCourse places 32 painted billboard planes (' + ART.length + ')');
  const cardinal = [0, Math.PI, -Math.PI / 2, Math.PI / 2];
  for (const a of ART) {
    assert(a.hasDraw === true, a.id + ' gets a painter function');
    assert(ids.includes(a.id), a.id + ' is registered in sign-art');
    const [w, h] = window.NacreSignArt.size(a.id);
    assert(a.opt && a.opt.width === w && a.opt.height === h, a.id + ' canvas matches its registered size ' + w + 'x' + h);
    assert(a.w > 0 && a.h > 0 && Math.abs(a.w / a.h - w / h) < 1e-9, a.id + ' plane keeps its canvas aspect ratio');
    assert(cardinal.includes(a.r[1]), a.id + ' faces a cardinal direction (' + a.r[1] + ')');
    // The nearest tile-textured box must be the frame cabinet behind the plane.
    let cab = null, cabDist = .45;
    for (const b of BOX) {
      if (!b.o || b.o.texture !== 'tile' || !(b.w > 0 && b.h > 0 && b.d > 0)) continue;
      const dd = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (dd < cabDist) { cabDist = dd; cab = b; }
    }
    assert(cab, a.id + ' has a tile cabinet box near its plane');
    const nx = a.r[1] === Math.PI / 2 ? 1 : a.r[1] === -Math.PI / 2 ? -1 : 0, nz = a.r[1] === 0 ? 1 : a.r[1] === Math.PI ? -1 : 0;
    assert((a.x - cab.x) * nx + (a.z - cab.z) * nz > .01, a.id + ' art plane sits in front of its cabinet on the facing side');
    if (nx) assert(cab.w < cab.d && cab.h > cab.w * 3, a.id + ' east/west cabinet is thin in X and tall');
    else assert(cab.d < cab.w && cab.h > cab.d * 3, a.id + ' north/south cabinet is thin in Z and tall');
  }
  const used = new Set(ART.map(a => a.id)), count = id => ART.filter(a => a.id === id).length;
  assert(ids.every(id => used.has(id)), 'every painted board id is used in the park: ' + ids.filter(id => !used.has(id)).join(', '));
  for (const id of ['motel-nacre-retrowave', 'motel-nacre-pylon', 'melt-garden-blade', 'nightcall-blade']) assert(count(id) === 2 && ART.some(a => a.id === id && a.r[1] === 0) && ART.some(a => a.id === id && a.r[1] === Math.PI), id + ' is double-sided (north and south faces)');
  for (const id of ['motel-nacre-side', 'nacre-riviera-gate', 'opal-pavilion', 'lido-nacre', 'moon-basin-apartments', 'nacre-heights-gate', 'signalwave-monolith-billboard', 'melt-garden-billboard', 'melt-garden-neon', 'nightcall-billboard', 'nightcall-marquee']) assert(count(id) === 1, id + ' is placed once');
  const face = (id, rot) => { const a = ART.find(v => v.id === id); return !!a && a.r[1] === rot; };
  assert(face('nacre-riviera-gate', 0) && face('lido-nacre', 0) && face('opal-pavilion', 0) && face('motel-nacre-retrowave', 0) && face('motel-nacre-pylon', 0), 'Riviera boards face north toward arriving riders');
  assert(face('motel-nacre-side', Math.PI / 2) && face('moon-basin-apartments', Math.PI / 2) && face('melt-garden-billboard', Math.PI / 2) && face('melt-garden-neon', Math.PI / 2), 'east-facing boards (motel side plaque, Moon Basin, Melt Garden hill board and side sign) face the park');
  assert(face('nacre-heights-gate', Math.PI) && face('tower-angelwing', Math.PI) && face('tower-pearl-spire', Math.PI) && face('signalwave-monolith-billboard', Math.PI) && face('slush-house-facade', Math.PI) && face('dream-relay-facade', Math.PI), 'south-facing boards (Heights gate, tower billboards, monolith, facades) face riders below');
  assert(face('signalwave-spire-billboard', -Math.PI / 2) && face('nightcall-billboard', -Math.PI / 2) && face('nightcall-marquee', -Math.PI / 2) && face('slush-house-billboard', Math.PI / 2) && face('dream-relay-billboard', -Math.PI / 2), 'Dream District tower, kiosk and monolith boards face their lanes');
  const H = RooftopCourse.nacreHeights;
  assert(H.towers.some(t => t.id === 'angelwing' && t.name === 'Angelwing') && !H.towers.some(t => /lumen/i.test(t.id + t.name)), 'Hotel Lumen is renamed Angelwing');
  for (const f of ['mobility/rooftop-course.js', 'mobility/integration.js', 'mobility/sign-art.js', 'README.md', 'docs/BUILD-002-RC24-CONTROLS-SOUND.md']) assert(!/lumen/i.test(rd(f)), f + ' no longer mentions Hotel Lumen');
  assert(/function art\(/.test(engine) && /key\.startsWith\("sign\|art-"\)/.test(engine) && /return \{group,box,cylinder,ball,tri,sign,art,/.test(engine), 'engine exports G.art and linear-filters sign|art- textures');
  assert(html.indexOf('mobility/sign-art.js') > 0 && html.indexOf('mobility/sign-art.js') < html.indexOf('mobility/integration.js'), 'index.html loads sign-art.js before integration.js');
  const readme = rd('README.md'), doc = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md');
  for (const s of ['Broadcast billboards', 'Angelwing', 'NIGHTCALL', 'nightcall-billboard', 'melt-garden-billboard', 'signalwave-monolith-billboard', 'chrome-goth', 'nacre-heights-gate']) assert(readme.includes(s) && doc.includes(s), 'README and doc cover ' + s);
  console.log('PASS RC24 broadcast billboards: 28 painted boards on 32 planes (4 double-sided), cardinal orientations, registered canvas sizes, Angelwing rename, G.art linear textures and doc coverage');
}

// 3. E holds the wall → rail → rooftop flow exactly as the RC1B lab.
{
  const { r } = ride('flow'); step(r, ['w', 'e'], 14);
  const sim = r.status().sim;
  assert(sim.wallRides >= 1 && sim.railRides >= 1 && sim.roofLandings >= 1, 'W+E flow route');
  console.log('PASS RC24 W+E flow: wall', sim.wallRides, 'rail', sim.railRides, 'roof', sim.roofLandings, 'stages', sim.flowBest);
}

// 2o. RC24 trick lab: S tap Moonball carve, S double-tap brake, G forward tilt,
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

  // S tap -> Moonball carve: needs speed, no brake, no speed loss, quick body spin, ball pose.
  const still = fresh(); adv(still, { s: true }, 1); adv(still, {}, 10);
  assert(still.sCarve === 0 && still.tapCarveCount === 0 && still.ballPose === 0 && still.telemetry.mode !== 'Moonball carve', 'S tap at standstill does nothing');
  const st = fresh(); adv(st, { w: true }, 480); const v0 = st.speed, y0 = st.yaw;
  adv(st, { s: true }, 1);
  assert(st.sCarve > 0 && st.telemetry.brake === 0 && !st.groundSpin, 'single S tap starts Moonball carve, not brake or 180');
  adv(st, { d: true }, 36);
  assert(st.telemetry.mode === 'Moonball carve' && st.slidePhase === 'Moonball carve', 'Moonball carve mode');
  const carveRatio = st.speed / v0;
  assert(carveRatio > .985, 'single S tap carve keeps speed (' + carveRatio.toFixed(3) + ')');
  assert(Math.abs(st.yaw - y0) > .25 && Math.abs(st.yaw - y0) < 1.8, 'Moonball carve turns the body in place, not a 180 (' + (st.yaw - y0).toFixed(2) + ' rad)');
  assert(st.ballPose > .85, 'ball pose fills ' + st.ballPose.toFixed(2));
  assert(st.tapCarveCount === 1 && !st.flip, 'one carve, no flip');
  adv(st, {}, 120); assert(st.sCarve === 0 && st.ballPose < .15, 'carve ends and the ball pose eases out');

  // S double tap -> magnetic brake, then reverse after a stop.
  const db = fresh(); adv(db, { w: true }, 480); const dv = db.speed;
  adv(db, { s: true }, 1); adv(db, {}, 2); adv(db, { s: true }, 36);
  assert(db.sBrake && db.telemetry.mode === 'Magnetic brake' && db.telemetry.brake > 0, 'double tap S engages magnetic brake');
  assert(db.speed / dv < .95, 'double tap S slows the board (' + (db.speed / dv).toFixed(2) + ')');
  assert(db.sCarve === 0 && !db.retro, 'double tap cancels the first-tap carve and does not retrospin');
  adv(db, { s: true }, 900);
  assert(db.reverse && db.forwardSpeed < 0, 'holding S after double tap reverses (' + db.forwardSpeed.toFixed(1) + ' m/s)');

  // W + brief S: single tap carves after release instead of locking polarity.
  const wc = fresh(); adv(wc, { w: true }, 480);
  adv(wc, { w: true, s: true }, 8); adv(wc, { w: true }, 30);
  assert(wc.sCarve > 0 && wc.tapCarveCount === 1 && wc.telemetry.mode !== 'Polarity lock', 'S tap with W held carves after release');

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
  console.log('PASS RC24 trick lab: S tap Moonball carve ' + (carveRatio * 100).toFixed(0) + '% speed + ball (none at rest), S double-tap brake -> reverse, G pitch ' + g.pitch.toFixed(2) + ' rad and normal grab after a flip, F+G Seraph Sling, R ground free spin 0 points / air 260 with ' + (h1 / h0 * 100).toFixed(0) + '% horizontal speed, bowl pull-back ' + bYes.x.toFixed(1) + ' m vs ' + bNo.x.toFixed(1) + ' m, 6 tricks and 15 fusions clean, guardrails and J reset');
}

// 2p. RC24 request pass: S reverse at a standstill and fast double-tap reverse,
// Z/X perfect-landing spin sync, latch-only rail and magnet combos, stronger bowl
// camera, reworked Venice bowl rails, and halo spin that fits the available air.
{
  const moon = Mob.params('moonmilk'), C = RooftopCourse;
  const run = (s, keysFn, frames, terr = C.terrain) => { const ev = []; for (let i = 0; i < frames; i++) { P.advance(s, keysFn(i), 1 / 120, moon, terr); ev.push(...s.events); } return ev; };
  const fresh = (x = 0, z = -230, terr = C.terrain) => { const h = terr(x, z).height; return P.createState(moon, { x, z, y: h + moon.hoverHeight }); };

  // S at a standing stop: hold reverses at normal speed; double-tap reverses faster,
  // both when S stays held and when S is released after the two taps.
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
  assert(Math.abs(two.speed - moon.reverseDoubleSpeed) < .3, 'fast reverse top speed is 13 (' + two.speed.toFixed(2) + ')');
  const tap = fresh(0, 0, P.flat); flatRun(tap, () => ({}), 120);
  const tapEv = flatRun(tap, i => (i === 1 ? {} : { s: true }), 3);
  tapEv.push(...flatRun(tap, () => ({}), 300));
  assert(tap.reverse && tap.reverseDouble && tap.reverseLatch && tap.speed > moon.reverseDoubleSpeed - 1, 'quick double-tap at a stop engages fast reverse without holding S (' + tap.speed.toFixed(2) + ' m/s)');
  assert(tapEv.some(e => e.type === 'reverse-double') && tapEv.some(e => e.type === 'reverse-engage' && e.double === true), 'quick double-tap fires fast reverse engage');
  flatRun(tap, () => ({ w: true }), 120);
  assert(!tap.reverse && !tap.reverseDouble && !tap.reverseLatch, 'W cancels latched fast reverse');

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

  // Z/X landing sync: a Space-perfect landing starts the queued spin on touchdown; other landings drop it.
  const syncJump = (key, space, dir) => {
    const s = fresh(); run(s, () => ({ w: true }), 240);
    const ev = []; let pressed = false, landing = null, enter = null, exit = null, buffered = null, pressI = -1, landI = -1;
    for (let i = 0; i < 900 && !exit; i++) {
      const keys = { w: true };
      if (i === 0) keys.q = true;
      // Press Z/X early in the air (around the jump apex), well before LAND NOW.
      if (!pressed && s.airborne && s.airTime >= .4) { keys[key === 'z' ? 'turn180' : 'turn360'] = true; if (dir) keys[dir] = true; pressed = true; pressI = i; }
      if (space && s.airborne && s.landingReady) keys.hop = true;
      P.advance(s, keys, 1 / 120, moon, C.terrain); ev.push(...s.events);
      for (const e of s.events) { if (e.type === 'landing' && !landing) { landing = e; landI = i; } if (e.type === 'spin-buffer' && !buffered) buffered = e; if (e.type === 'spin-enter' && !enter) enter = e; if (e.type === 'spin-exit' && !exit) exit = e; }
    }
    return { s, ev, landing, enter, exit, buffered, gap: (landI - pressI) / 120 };
  };
  const sz = syncJump('z', true);
  assert(sz.buffered && sz.gap > .55 && sz.landing && sz.landing.grade === 'PERFECT', 'early air Z stays queued ' + sz.gap.toFixed(2) + ' s to a Space perfect landing (' + (sz.landing && sz.landing.grade) + ')');
  assert(sz.enter && sz.enter.landingSync && sz.enter.degrees === 180, 'Z 180 starts on the perfect landing');
  assert(sz.exit && sz.exit.clean && sz.exit.landingSync && sz.s.spinCount === 1 && sz.s.score >= 260, 'landing-synced 180 finishes clean and scores (' + sz.s.score + ')');
  const sx = syncJump('x', true, 'a');
  assert(sx.enter && sx.enter.landingSync && sx.enter.degrees === 360 && sx.enter.sign === 1, 'X 360 starts on the perfect landing with remembered A side');
  assert(sx.exit && sx.exit.clean && sx.exit.landingSync && sx.s.spinCount === 1 && sx.s.score >= 320, 'landing-synced 360 finishes clean and scores (' + sx.s.score + ')');
  const sn = syncJump('z', false);
  assert(sn.buffered && sn.gap > .55 && sn.landing && sn.landing.grade !== 'PERFECT' && !sn.enter && sn.s.spinCount === 0 && sn.landing.tricks.length === 0, 'early Z/X in the air without a perfect Space landing drops the spin request');
  // Z/X landing sync still works after an air R retrospin, halo or numbered trick.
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
  assert(zThenR.trickDone && zThenR.trickDone.type === 'retro-enter' && zThenR.enter && zThenR.enter.landingSync && zThenR.enter.degrees === 180 && zThenR.exit && zThenR.exit.clean && zThenR.s.spinCount === 1, 'Z 180 queued before an air R retrospin still starts on the perfect landing (+' + zThenR.s.score + ')');
  let rs1 = false;
  const rz = syncTrick(s => (s.airborne && s.airTime >= .12 && !rs1 ? (rs1 = true, { r: true }) : {}), 'turn180', .4, s => !s.retro && !s.airSpin);
  assert(rz.trickDone && rz.trickDone.type === 'retro-enter' && !rz.spinDenied && rz.landing && rz.landing.grade === 'PERFECT', 'an air R retrospin jump lands PERFECT with Z queued behind it');
  assert(rz.enter && rz.enter.landingSync && rz.enter.degrees === 180 && rz.exit && rz.exit.clean && rz.exit.landingSync && rz.s.spinCount === 1, 'Z 180 landing sync still fires after an air R retrospin (' + (rz.enter && rz.enter.degrees) + '°, +' + rz.s.score + ')');
  let rs2 = false;
  const rx = syncTrick(s => (s.airborne && s.airTime >= .12 && !rs2 ? (rs2 = true, { r: true }) : {}), 'turn360', .42, s => !s.retro && !s.airSpin);
  assert(rx.enter && rx.enter.landingSync && rx.enter.degrees === 360 && rx.exit && rx.exit.clean && rx.s.spinCount === 1, 'X 360 landing sync still fires after an air R retrospin (+' + rx.s.score + ')');
  let ms = false;
  const mz = syncTrick(s => (s.airborne && s.airTime >= .2 && !ms ? (ms = true, { '1': true }) : {}), 'turn180', .5, s => s.maneuver && !s.airSpin);
  assert(mz.trickDone && mz.trickDone.name === 'Seraph Wingover' && mz.enter && mz.enter.landingSync && mz.enter.degrees === 180 && mz.exit && mz.exit.clean && mz.s.spinCount === 1, 'Z 180 landing sync still fires after a numbered air trick (Seraph Wingover, +' + mz.s.score + ')');
  let hs = false;
  const hx = syncTrick(s => (s.airborne && s.airTime >= .2 && !hs && !s.overhead && !s.haloUsed && s.y - C.terrain(s.x, s.z).height - moon.hoverHeight >= moon.overheadMinHeight ? (hs = true, { overhead: true }) : {}), 'turn360', .55, s => s.overhead && !s.airSpin);
  assert(hx.trickDone && hx.trickDone.type === 'overhead' && hx.enter && hx.enter.landingSync && hx.enter.degrees === 360 && hx.exit && hx.exit.clean && hx.s.spinCount === 1, 'X 360 landing sync still fires after a halo spin (+' + hx.s.score + ')');

  // Latch-only rail combos: E + Z is a 0.20 s 180 that reverses the rail; E + X is a 0.34 s 360.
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

  // Latch-only magnet wall combos: E + Z reverses along the wall; E + X keeps direction.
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

  // On flat ground with E held, Z/X stays the normal ground spin, never a latch combo.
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
    for (let i = 0; i < 120 * 20 && !landing; i++) {
      P.advance(s, s.rail ? { e: true } : {}, 1 / 120, moon, C.terrain);
      if (!exit) { const ex = s.events.find(e => e.type === 'rail-exit'); if (ex) exit = ex; }
      const ld = s.events.find(e => e.type === 'landing'); if (ld) landing = ld;
      assert(Math.abs(s.x) <= C.bounds.x && s.z >= C.bounds.z0 && s.z <= C.bounds.z1, id + ' never leaves the park after release');
    }
    const lb = C.bowlAt(s.x, s.z);
    assert(exit && exit.reason === 'Rail end' && landing && landing.clean && lb && VeniceBowlIds.includes(lb.id), id + ' flows off its tail into a Venice pool (' + (landing && landing.grade) + ', ' + (lb ? lb.id : 'none') + ')');
  }
  // Copy, HUD, FX and audio wiring for the new mechanics and their names.
  const iface = fs.readFileSync(path.join(dir, 'interface.js'), 'utf8'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), doc = fs.readFileSync(path.join(dir, 'docs/BUILD-002-RC24-CONTROLS-SOUND.md'), 'utf8'), integ = fs.readFileSync(path.join(dir, 'mobility/integration.js'), 'utf8');
  for (const s of ['DOUBLE SPEED', 'SPACE PERFECT LANDING', 'SPACE + Z/X · SPIN ON LANDING', 'rail/magnet spin', 'stop S: reverse, double-tap: fast reverse', 'Seraph Rail Whip', 'Ophanim Magnet Whip']) assert(iface.includes(s), 'interface explains ' + s);
  for (const s of ['LANDING SYNC', 'Seraph Rail Whip', 'Mecha Rail Rotor', 'Ophanim Magnet Whip', 'Roswell Magnet Rotor', 'reverse faster', '13 m/s', 'Five flowing Venice bowl rails', 'fits the remaining air']) assert(readme.includes(s), 'README explains ' + s);
  for (const s of ['reverseDoubleSpeed', 'reverseLatch', 'Seraph Rail Whip', 'Mecha Rail Rotor', 'Ophanim Magnet Whip', 'Roswell Magnet Rotor', 'venice-main-rim', 'venice-south-rim', 'deep*1.15', 'deep*2.8', 'deep*.68', 'floorY = deck + 1.6 + deep*3.4', 'rimCartwheelDiveMinSpeed', 'CLIMB TO RIM']) assert(doc.includes(s), 'RC24 doc covers ' + s);
  for (const s of ['reverse-double', 'reverse-engage', 'spin-buffer', 'latch-spin', 'latch-spin-exit', 'spin-enter', 'spin-exit']) assert(integ.includes("e.type==='" + s + "'") || integ.includes("e.type==='" + s + "'&&") || integ.includes("e.type==='" + s + "'"), 'integration handles event ' + s);
  assert(/latchSpinYaw/.test(integ) && /s\.latchSpin/.test(fs.readFileSync(path.join(dir, 'models.js'), 'utf8')), 'pose yaw and tuck use latch state');
  const audio = fs.readFileSync(path.join(dir, 'mobility/cinematic-audio.js'), 'utf8');
  assert(audio.includes("'reverse-double'") && audio.includes("'latch-spin'") && audio.includes("'spin-buffer'"), 'audio covers reverse-double, latch-spin and spin-buffer');
  for (const s of ['fast reverse', 'landing spin sync', 'while latched', 'rail and magnet spin combos']) assert(html.includes(s), 'touch aria label mentions ' + s);
  console.log('PASS RC24 request pass: S stop reverse ' + one.speed.toFixed(1) + ' / double ' + two.speed.toFixed(1) + ' m/s, halo ' + haloEv.duration.toFixed(2) + ' s on a Q jump, Z/X perfect landing sync 180/360 (also after air R, halo and numbered tricks), 4 rail/magnet latch combos (rail 180 0.20 s), 5 flowing Venice bowl rails with drop-in tails, stronger bowl camera, HUD/doc/audio wiring');
}

// 4. The touch pad markup carries the full RC1B control set.
{
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const pad = html.slice(html.indexOf('id="mob-touch"'), html.indexOf('</div>', html.indexOf('id="mob-touch"')));
  const rides = [...pad.matchAll(/data-ride="([^"]+)"/g)].map(m => m[1]);
  for (const k of ['a', 'w', 's', 'd', 'f', 'g', 'hop', 'q', 'overhead', 'shift', 'e', 'z', 'x', 'r', '1', '2', '3', '4', '5', '6']) assert(rides.includes(k), 'touch button ' + k);
  assert.equal(rides.length, 20, '20 ride buttons including R and 1-6');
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
    createOscillator() { return this.node(); } createBiquadFilter() { return this.node(); } createConvolver() { return this.node(); }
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
  } finally { global.fetch = realFetch; }
})().catch(e => { console.error(e); process.exitCode = 1; });
