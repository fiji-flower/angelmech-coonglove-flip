// Nacre Promenade build 1 (28 Dec 2026) unit test. No browser: promenade.js runs
// in a vm sandbox with a NacreSignArt registry stub and a counting 3D stub.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const dir = path.resolve(__dirname, '..'), rd = p => fs.readFileSync(path.join(dir, p), 'utf8');
const U = 1 / .42, BU = 1 / 1.5, OX = 565.36, OZ = 73.68; // BU: build-local units per plan metre (the 1.5x park wrapper)
// Arrays created inside the vm sandbox have another realm's prototype: copy before strict deepEqual.
const J = v => JSON.parse(JSON.stringify(v));

// ---- 1. load promenade.js in a sandbox with a NacreSignArt registry ----------
// Same surface as the real mobility/sign-art.js: { paint, painter, size, ids, registry } - no def().
const reg = new Map();
const win = {
  NacreSignArt: {
    registry: reg,
    painter(id) { return reg.get(id)?.fn || null; },
    size(id) { const r = reg.get(id); return r ? [r.w, r.h] : [1024, 512]; },
    ids() { return [...reg.keys()]; }
  }
};
win.window = win;
win.TuesdayCoast = { portals: { coastWest: { room: 'coonglove', spawn: [59, 19.21, -Math.PI / 2] } } };
const sb = vm.createContext(win);
vm.runInContext(rd('promenade.js'), sb, { filename: 'promenade.js' });
const PR = win.TuesdayPromenade;
assert(PR && typeof PR.build === 'function' && typeof PR.terrain === 'function' && typeof PR.rideClamp === 'function', 'promenade.js exports the Nacre Promenade module');

// ---- 2. the eight shop plots match tools/promenade_kit.py ---------------------
{
  const kit = rd('tools/promenade_kit.py');
  const hex = (r, g, b) => '#' + [r, g, b].map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const kitShops = [...kit.matchAll(/\{'n': (\d), 'key': '(\w+)', 'name': '([^']+)', 'kind': '([^']+)', 'quarter': '(\w+)',[\s\S]*?'fill': \((\d+), (\d+), (\d+)\), 'accent': \((\d+), (\d+), (\d+)\), 'dark': (True|False)\}/g)]
    .map(m => ({ n: +m[1], key: m[2], name: m[3], kind: m[4], quarter: m[5], fill: hex(m[6], m[7], m[8]), accent: hex(m[9], m[10], m[11]), dark: m[12] === 'True' }));
  assert.equal(kitShops.length, 8, 'promenade_kit.py lists 8 shops');
  assert.equal(PR.SHOPS.length, 8, 'promenade.js lists 8 shop plots');
  PR.SHOPS.forEach((a, i) => {
    const b = kitShops[i];
    assert(a.n === b.n && a.key === b.key && a.name === b.name && a.kind === b.kind && a.quarter === b.quarter && a.fill.toUpperCase() === b.fill && a.accent.toUpperCase() === b.accent && a.dark === b.dark, 'shop ' + b.n + ' ' + b.name + ' matches promenade_kit.py (name, kind, quarter, fill, accent, dark)');
    assert(a.w === a.y1 - a.y0 && a.y1 > a.y0 && a.y0 >= 36.74 && a.y1 <= 510, 'shop ' + a.n + ' ' + a.name + ' is a ' + a.w + ' m north-south plot between the cove and the forecourt');
    assert.equal(a.depth, 32, 'shop ' + a.n + ' plot is 32 m deep (plan X 70..102)');
  });
  assert.deepEqual(J(PR.SHOPS.map(s => [s.name, s.w, s.y0, s.y1])), [
    ['Second Bloom', 52, 44, 96], ['Soft Circuit', 48, 104, 152], ['Common Frequency', 44, 160, 204], ['Afterimage', 44, 212, 256],
    ['Little Ritual', 48, 272, 320], ['Unfinished Things', 48, 328, 376], ['The Molting Room', 52, 384, 436], ['Pelagic Commons', 56, 444, 500]], 'the eight plots keep the v9 measurements: 52, 48, 44, 44 (Artisan), 48, 48, 52, 56 (Pop / Water), all 32 m deep');
  assert.deepEqual(J(PR.LANES), [[96, 104], [152, 160], [204, 212], [320, 328], [376, 384], [436, 444]], 'the six shop lanes sit between the plots (96-104, 152-160, 204-212, 320-328, 376-384, 436-444)');
  for (const key of ['artisan', 'pop', 'water']) {
    const m = kit.match(new RegExp("'" + key + "': \\{[\\s\\S]*?'hex': \\[([^\\]]+)\\]"));
    const khex = m[1].split(',').map(v => v.trim().replace(/'/g, ''));
    assert.deepEqual(J(PR.QUARTERS[key].hex), khex, key + ' quarter palette matches promenade_kit.py: ' + khex.join(' '));
    assert(PR.SHOPS.filter(s => s.quarter === key).every(s => JSON.stringify(s.palette) === JSON.stringify(khex)), 'every ' + key + ' shop plot carries its quarter palette');
  }
  assert.deepEqual(J(PR.SHOPS.map(s => s.quarter)), ['artisan', 'artisan', 'artisan', 'artisan', 'pop', 'pop', 'pop', 'water'], 'plots 1-4 are Artisan Quarter, 5-7 Coastal Pop Quarter and 8 the Communal Waterfront');
}

// ---- 3. v9 plan mapping, Grand Stair, East Court and terrace measurements -----
{
  assert.deepEqual(J(PR.roomOf(62, 150)), [OX - 150, 62 + OZ], 'roomOf maps plan (X 62, Y 150) to room (x 415.36, z 135.68)');
  assert(Math.abs(PR.parkX(36.74) - 1258.6190476190477) < 1e-6 && Math.abs(PR.parkX(612.085) + 111.25) < 1e-6 && Math.abs(PR.parkZ(170) - 580.1904761904761) < 1e-6, 'park mapping: parkX(Y) = (565.36 - Y) / .42, parkZ(X) = (X + 73.68) / .42');
  const q = PR.planOfPark(PR.parkX(150), PR.parkZ(62));
  assert(Math.abs(q.X - 62) < 1e-9 && Math.abs(q.Y - 150) < 1e-9, 'planOfPark inverts parkX/parkZ');
  const r = PR.planOfRoom(...PR.roomOf(86, 70));
  assert(Math.abs(r.X - 86) < 1e-9 && Math.abs(r.Y - 70) < 1e-9, 'planOfRoom inverts roomOf');
  assert(PR.STAIR_RUN === 40 && Math.abs(PR.STAIR.x1 - PR.STAIR.x0 - 40) < 1e-9 && Math.abs(PR.STAIR.y1 - PR.STAIR.y0 - 16.8) < 1e-9, 'Grand Stair runs 40 m (plan X 107.34..147.34) and is 16.8 m wide (Y 583.84..600.64)');
  assert.equal(PR.STAIR_RISE, .2, 'riser 0.2 m; tread 0.42 m');
  assert.equal(PR.STAIR_THREAD, .42, 'tread 0.42 m');
  const flights = PR.STAIR.flights;
  assert.equal(flights.reduce((a, f) => a + f.risers, 0), 80, 'Grand Stair has 80 risers (30 + 25 + 25)');
  assert(Math.abs(flights.reduce((a, f) => a + (f.x1 - f.x0), 0) - 40) < 1e-9, 'flight runs and landings add up to 40 m (12.6 + 3.2 + 10.5 + 3.2 + 10.5)');
  assert.deepEqual(J(flights.map(f => [f.h0, f.h1, f.risers])), [[0, 6, 30], [6, 6, 0], [6, 11, 25], [11, 11, 0], [11, 16, 25]], 'flights climb 0 -> 6 m, landing at 6 m, 6 -> 11 m, landing at 11 m, 11 -> 16 m');
  for (const [X, h] of [[107.34, 0], [113.64, 3], [119.94, 6], [121.54, 6], [123.14, 6], [128.39, 8.5], [133.64, 11], [135.24, 11], [136.84, 11], [142.09, 13.5], [147.34, 16], [160, 16]]) assert(Math.abs(PR.stairH(X) - h) < 1e-9, 'stairH(' + X + ') = ' + h + ' m');
  assert.deepEqual(J(PR.COURT_PLOTS), [[112, 129, 521, 547], [131.5, 148.5, 521, 547], [151, 168, 521, 547], [112, 129, 551, 577], [131.5, 148.5, 551, 577], [151, 168, 551, 577]], 'East Court holds six 17 x 26 m plots in two rows of three');
  assert(PR.COURT_PLOTS.every(([x0, x1, y0, y1]) => x1 - x0 === 17 && y1 - y0 === 26), 'every East Court plot is 17 x 26 m');
  assert.equal(PR.PLATE.h, 16, 'first-floor plate sits at +16 m');
  assert.deepEqual(J(PR.TERRACE.medallion), [136, 546, 11], 'Nacre East Terrace medallion is r 11 at (136, 546)');
  assert.equal(PR.TERRACE.lamps, 8, 'eight ring lamps');
  assert(Math.abs(PR.TERRACE.lampR - 13) < 1e-12 && Math.abs(PR.TERRACE.lampA - .389) < 1e-12, 'ring lamps sit at radius 13 every 45 degrees from 22.3 degrees (.389 rad)');
  assert.deepEqual(J(PR.TERRACE.benches), [[126, 564.6], [136, 564.6], [146, 564.6]], 'three benches at (126 / 136 / 146, 564.6)');
  assert.deepEqual(J(PR.TERRACE.palms), [[116, 556], [116, 579], [148, 556], [148, 580.5]], 'four palms at (116, 556), (116, 579), (148, 556), (148, 580.5)');
  assert.deepEqual(J(PR.PAVILION_PLOTS), [[152, 168, 523, 546], [152, 168, 550, 573]], 'two pavilion plots 16 x 23 m at plan X 152..168');
  assert.deepEqual(J(PR.COLUMNS.map(c => c.slice(0, 2))), [[110, 523], [110, 537], [110, 551], [110, 565], [110, 579], [110, 606.36], [140, 523], [140, 537], [140, 551], [140, 565], [140, 579], [140, 606.36], [170, 523], [170, 537], [170, 551], [170, 565], [170, 579], [170, 606.36]], '18 columns on plan X 110 / 140 / 170 at Y 523, 537, 551, 565, 579, 606.36');
  assert.deepEqual([PR.POOL.x0, PR.POOL.x1, PR.POOL.y0, PR.POOL.y1], [120, 148, 452, 490], 'communal pool is 28 x 38 m at plan X 120..148, Y 452..490 (first-floor plate)');
  assert.deepEqual([PR.WELL.x0, PR.WELL.x1, PR.WELL.y0, PR.WELL.y1], [110, 147.34, 583.84, 600.64], 'stair well opens the plate at plan X 110..147.34, Y 583.84..600.64');
  assert.deepEqual([PR.HEAD.x0, PR.HEAD.x1, PR.HEAD.y0, PR.HEAD.y1], [147.34, 170, 583.84, 600.64], 'stair head overlook spans plan X 147.34..170');
  assert(PR.stage.x === -55 && PR.stage.y === 446 && PR.stage.r === 5 && PR.stage.poolR === 8, 'Tide Lagoon stage: r 5 disc in an r 8 pool at (X -55, Y 446)');
  assert(PR.PAD_FRACS.length === 9 && PR.XENO_PATCHES.length === 3 && PR.XENO_BEDS.length === 3 && PR.COURTS.length === 3, 'Boost Run carries 9 pads, three beach xenoflora patches and three deck beds, and Sunset Courts holds three courts');
  assert(Math.abs(PR.TIDEGATE.x - 45) < 1e-12 && PR.TIDEGATE.r === 19.5 && PR.TIDEGATE.angs.length === 5 && PR.TIDEGATE.angs[0] === 188 && PR.TIDEGATE.angs[4] === 262, 'Tidegate fan: r 19.5 pivoted at (45, 338), ribs from 188 to 262 degrees');
  assert.equal(PR.BOOST.length > 40 && PR.FLOW.length > 20 && PR.LIDO_POLY.length > 100 && PR.shoreX(300) < PR.shoreX(100), true, 'Lido data: smoothed Boost Run, Flow Track loop, Tidal Lido deck polygon and a curving shore');
  assert.equal(PR.shoreX(36.74), 52.5, 'the shore starts at plan X 52.5 at the cove mouth');
}

// ---- 4. terrain: names and heights where the v9 plan says --------------------
{
  const t = (X, Y) => PR.terrain(PR.parkX(Y), PR.parkZ(X));
  const name = (X, Y) => { const q = t(X, Y); return q ? q.name : null; };
  assert.equal(name(62, 150), 'Nacre Promenade boardwalk', 'boardwalk plan 62, 150');
  assert.equal(name(106, 120), 'Nacre Promenade back lane', 'back lane X 102..110');
  assert.equal(name(63, 150), 'Nacre Promenade boardwalk', 'boardwalk at X 63');
  assert.equal(name(86, 70), 'Second Bloom plot', 'shop 1 plot name');
  assert.equal(name(86, 180), 'Common Frequency plot', 'shop 3 plot name');
  assert.equal(name(86, 470), 'Pelagic Commons plot', 'shop 8 plot name');
  assert.equal(name(86, 156), 'Shop lane', 'lane 152-160 is named Shop lane');
  assert.equal(name(60, 264), 'Nacre Plaza', 'Nacre Plaza plan X 54..72, Y 256..272');
  assert.equal(name(80, 514), 'Nacre Promenade forecourt', 'forecourt plan X 54..107.76, Y 510..518.32');
  assert.equal(name(62, 505.5), 'Nacre Promenade boardwalk', 'south gateway sits on the boardwalk');
  assert.equal(name(140, 530), 'East Court', 'East Court ground');
  assert.equal(name(140, 606), 'South gallery · East Extension', 'south gallery strip Y 600.64..612.085');
  assert.equal(name(113.64, 592.24), 'Grand Stair', 'Grand Stair flight 1');
  assert.equal(name(155, 592.24), 'Grand Stair head', 'stair-head overlook');
  for (const [X, m] of [[108.6, .6], [113.64, 3], [121.54, 6], [128.39, 8.5], [135.24, 11], [142.09, 13.5], [155, 16]]) {
    const q = t(X, 592.24);
    assert(Math.abs(q.height * .42 - m) < 1e-9, 'terrain height at plan X ' + X + ' on the stair line is ' + m + ' m (park units ' + q.height.toFixed(3) + ')');
  }
  assert.equal(name(30, 200), 'Lido Beach sand', 'Lido Beach sand west of the boardwalk');
  assert.equal(name(-70, 380), 'Tidal Lido', 'Tidal Lido deck ring inside the curling-wave deck polygon');
  assert.equal(name(-20, 380), 'Lido Beach sand', 'inside the curl of the deck ring the sand stays sand');
  assert.equal(name(-55, 446), 'Tidal Lido', 'Tidal Lido stage');
  assert.equal(name(62, 39.8), 'Nacre Promenade boardwalk', 'cove mouth gate stays on the promenade');
  assert.equal(t(62, 150).height, 0, 'promenade at grade (height 0)');
  assert.equal(PR.terrain(0, 350), null, 'the Angel City bay keeps its own terrain (x 0, z 350)');
  assert.equal(PR.terrain(0, 100), null, 'the old park keeps its own terrain (x 0, z 100)');
  assert.equal(PR.terrain(-200, 500), null, 'the sea west of Tidal Lido is not promenade terrain');
  assert.equal(PR.terrain(300, 600), null, 'outside the room bounds is not promenade terrain');
}

// ---- 5. on foot: zones, blockers and seams ------------------------------------
{
  const w = (X, Y) => PR.walk(PR.parkX(Y), PR.parkZ(X));
  assert(w(62, 150) && w(62, 500) && w(62, 43) && w(62, 39.8), 'boardwalk is walkable from the cove gate to the south gate');
  assert(w(86, 70) && w(86, 296) && w(86, 470) && w(86, 156), 'shop plots and lanes are walkable (plots only, no shop walls yet)');
  assert(w(106, 120) && !w(109.7, 120), 'back lane is walkable; the back wall (X 109.3..110.05) blocks');
  assert(!w(62, 505.5) === false && !w(54.75, 505.5) && !w(69.25, 505.5), 'south gateway centre is open; both pylons block');
  assert(!w(54.75, 41.6) && !w(69.25, 41.6) && w(62, 41.6), 'cove gateway centre is open; both pylons block');
  assert(!w(63, 264) && !w(61.2, 262.2) && w(58, 264) && w(67.5, 264), 'Angelmecha plinth blocks; both sides of the plaza stay open');
  assert(!w(55.6, 257.6) && !w(54.85, 52) && !w(70.95, 66.1) && !w(70.95, 73.9) && w(71.6, 70), 'plaza palm, boardwalk lamp and shop 1 sign posts block; the boardwalk beside the sign stays open');
  assert(w(80, 514) && w(107, 514), 'forecourt is walkable');
  assert(w(120, 534) && w(140, 549.6) && w(120.5, 534) && !w(133, 549) && !w(140, 537), 'East Court plots and aisles are walkable; planter (133, 549) and column (140, 537) block');
  assert(!w(120.5, 548.9) && !w(111.45, 545), 'East Court plot label post and court board post block');
  assert(w(113.0, 592.24) && w(125, 592.24) && w(130, 592.24) && w(140, 592.24) && !w(130, 583.9) && !w(130, 600.6), 'Grand Stair is walkable between the balustrades; rails block');
  assert(w(155, 592.24) && w(168, 592.5) && !w(169.9, 592.24) && !w(155, 584.0) && !w(155, 600.5), 'overlook is walkable up to its balustrades');
  assert(!w(108.4, 581.0) && !w(108.4, 603.6) && w(112, 581.0), 'threshold guardian plinth blocks; East Court beside it stays open');
  assert(w(30, 200) && w(44.6, 436) && w(50.5, 140) && !w(0, 140) && !w(-120, 300), 'beach sand is walkable up to the shoreline at the cove end; deep water blocks');
  assert(w(-70, 380) && w(-55, 440) && w(-30, 340) && w(-85, 400) && w(-60, 360) && !w(-70, 418) && !w(-55, 446) && !w(-80, 440) && w(-20, 380), 'Tidal Lido deck ring is walkable; the Tide Lagoon pools and the stage disc block; the sand inside the curl stays open beach');
  assert(!w(-20, 306), 'Kelp House posts block');
  assert(w(49, 480) && w(53, 464) && !w(44.4, 480) && !w(49, 462.6) && !w(49, 497.4), 'observation deck is walkable; its west, north and south rails block');
  assert(PR.walk(PR.parkX(510.5), PR.parkZ(62)) && PR.walk(PR.parkX(510.5), PR.parkZ(54.5)), 'beach and promenade zones overlap at the boardwalk edge (X 54.4..54.6)');
  assert(PR.walk(PR.parkX(592.24), PR.parkZ(107.3)) && PR.walk(PR.parkX(592.24), PR.parkZ(106.7)) && PR.walk(PR.parkX(592.24), PR.parkZ(106.0)), 'the stair foot joins the East Court at grade through the open bay apron (X 106.0..107.34, Y 592.24)');
  assert(PR.blocked(PR.parkX(150), PR.parkZ(62)) === false && PR.blocked(PR.parkX(264), PR.parkZ(63)) === true && PR.blocked(PR.parkX(264), PR.parkZ(58)) === false, 'blocked() agrees with walk(): boardwalk open, Angelmecha plinth blocked, boardwalk beside it open');
  const st = PR.zone(PR.parkX(592.24), PR.parkZ(130));
  assert(st && st.name === 'stair' && Math.abs(st.h - PR.stairH(130)) < 1e-9, 'zone() reports the stair height at plan X 130');
  // Walk path on foot (0.15 m grid, 4-neighbour steps) with PR.walk alone: the East Court, the bay apron, the stair foot, the
  // Grand Stair, the overlook and the South Gallery must all be reachable from the forecourt, with no gap at the stair foot.
  {
    const step = .15, x0 = 104, y0 = 512, nx = Math.round((170 - x0) / step) + 1, ny = Math.round((612 - y0) / step) + 1;
    const ok = new Uint8Array(nx * ny), seen = new Uint8Array(nx * ny), q = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (w(x0 + i * step, y0 + j * step)) ok[i * ny + j] = 1;
    const push = (i, j) => { const k = i * ny + j; if (ok[k] && !seen[k]) { seen[k] = 1; q.push(k); } };
    push(Math.round((106 - x0) / step), Math.round((515 - y0) / step));
    for (let h = 0; h < q.length; h++) { const k = q[h], i = Math.floor(k / ny), j = k % ny; if (i > 0) push(i - 1, j); if (i < nx - 1) push(i + 1, j); if (j > 0) push(i, j - 1); if (j < ny - 1) push(i, j + 1); }
    const reach = (X, Y) => seen[Math.round((X - x0) / step) * ny + Math.round((Y - y0) / step)] === 1;
    assert(reach(106, 515) && reach(107, 514), 'the walk path starts on the forecourt');
    assert(reach(120, 534) && reach(155, 549) && !reach(133, 549), 'East Court plots are reachable on foot from the forecourt; the planter stays blocked');
    assert(reach(107.34, 592.24) && reach(120, 592.24) && reach(135, 592.24) && reach(147.34, 592.24), 'the Grand Stair foot and the whole flight are reachable on foot from the forecourt and the East Court');
    assert(reach(155, 592.24) && reach(168, 592.5) && reach(150, 606), 'the stair-head overlook and the South Gallery are reachable on foot');
    assert(!reach(155, 583) && !reach(130, 583) && !reach(155, 601) && !reach(104.9, 560) && reach(106.0, 560), 'the stair balustrades block the flank strips; the bay apron (X 105.6..106.65) stays open and the walk stops west of it');
  }
}

// ---- 6. colliders for the ride, nearColliders and rideClamp ---------------------
{
  const names = new Set([...PR.SOLIDS, ...PR.ROUNDS].map(c => c.name));
  for (const n of ['Angelmecha plinth', 'Promenade gate pylon', 'Cove gate pylon', 'Shop sign post', 'East Court column', 'Grand Stair balustrade', 'Stair head end balustrade', 'Plaza bench', 'Threshold angel plinth', 'Kelp House post', 'Tidegate fan post', 'East Court board post']) assert(names.has(n), 'promenade collider ' + n);
  assert.equal(PR.ROUNDS.filter(r => r.name === 'Shop sign post').length, 16, 'two sign posts for each of the 8 shop plots');
  assert.equal(PR.ROUNDS.filter(r => r.name === 'East Court column').length, 18, '18 East Court column rounds');
  const nc = PR.nearColliders(PR.parkX(264), PR.parkZ(63));
  assert(nc && nc.rounds && nc.rounds.some(r => r.name === 'Angelmecha statue'), 'nearColliders finds the Angelmecha statue round at Nacre Plaza');
  assert(nc.rounds.every(r => r.x > 600 && r.z > 300 && r.y1 > 0), 'nearColliders returns park-unit colliders');
  assert.equal(PR.nearColliders(0, 350), null, 'nearColliders stays empty in the Angel City bay');
  assert.equal(PR.nearColliders(0, 0), null, 'nearColliders stays empty in the old park');
  // rideClamp: three riding boxes (park units): bay+East Extension+stair [-110.4,110.4] x [304,579.4], promenade [131,1257.8] x [304.4,431.2], forecourt [108,132] x [304.4,431.4]
  const clamp = (x, z) => { const s = { x, z, vx: 10, vz: 10, speed: 14.14 }; const hit = PR.rideClamp(s); return { hit, x: s.x, z: s.z, speed: s.speed }; };
  assert.equal(clamp(-64, 400).hit, false, 'bay ride is inside the clamp');
  assert.equal(clamp(-64, 560).hit, false, 'overlook ride is inside the clamp');
  assert.equal(clamp(120, 400).hit, false, 'forecourt ride is inside the clamp');
  assert.equal(clamp(800, 322).hit, false, 'promenade ride is inside the clamp');
  assert.deepEqual([clamp(-64, 600).z, clamp(1500, 322).x], [579.4, 1257.8], 'clamp stops at z 579.4 (overlook north edge) and x 1257.8 (cove front)');
  assert.equal(clamp(600, 200).z, 304.4, 'riding west off the boardwalk clamps at the sand edge z 304.4');
  assert.equal(clamp(900, 460).z, 431.2, 'riding east across the plots clamps at the back lane edge z 431.2');
  assert.equal(clamp(-200, 400).x, -110.4, 'bay west edge clamps at x -110.4');
  assert.deepEqual([clamp(125, 436).x, clamp(125, 436).z], [125, 431.4], 'north of the forecourt the clamp pulls back to the forecourt box z 431.4');
  assert.equal(clamp(200, 500).z, 431.2, 'north of the promenade the clamp pulls back to the promenade box z 431.2');
  assert(PR.RIDE_BOXES.length === 3, 'three riding boxes');
}

// ---- 7. register(): gateways, objects and portals -------------------------------
{
  const D = { rooms: { quay: { objects: [{ id: 'coastWest' }] }, freeride: { objects: [] }, coonglove: { objects: [] } } };
  PR.register(D);
  const q = D.rooms.quay.objects.find(o => o.id === 'promenadeGate'), c = D.rooms.freeride.objects.find(o => o.id === 'coveGate');
  assert(q && q.name === 'Step onto the Nacre Promenade' && q.x === 63.5 && q.z === 35.9 && q.reach === 2.6, 'quay gets the promenadeGate object at (63.5, 35.9) reach 2.6');
  assert(c && Math.abs(c.x - (OX - 39.8)) < 1e-9 && Math.abs(c.z - (63.5 + OZ)) < 1e-9 && c.reach === 3, 'freeride gets the coveGate object at room (525.56, 137.18) reach 3');
  PR.register(D);
  assert.equal(D.rooms.quay.objects.filter(o => o.id === 'promenadeGate').length, 1, 'register is idempotent for the gate objects');
  const P = win.TuesdayCoast.portals;
  assert(P.coastWest && P.promenadeGate && P.coveGate, 'portals keep the coast gates and add promenadeGate and coveGate');
  assert(P.promenadeGate.room === 'freeride' && Math.abs(P.promenadeGate.spawn[0] - (OX - 43)) < 1e-9 && Math.abs(P.promenadeGate.spawn[1] - (62.5 + OZ)) < 1e-9 && Math.abs(P.promenadeGate.spawn[2] - Math.PI / 2) < 1e-9, 'promenadeGate spawns on the promenade at plan (62.5, 43.0) facing south along the boardwalk');
  assert(P.coveGate.room === 'quay' && P.coveGate.spawn[0] === 65.5 && P.coveGate.spawn[1] === 35.1 && P.coveGate.spawn[2] === 0, 'coveGate spawns on the quay at (65.5, 35.1)');
  assert(PR.register(null) === undefined && PR.register({}) === undefined, 'register tolerates a missing director');
}

// ---- 8. painted boards: 19 registered, every painter draws, names readable ------
{
  assert.equal(reg.size, 20, 'promenade.js registers 20 boards in the NacreSignArt.registry map that sign-art.js reads (' + [...reg.keys()].join(', ') + ')');
  assert.equal(PR.ART_IDS.length, 20, 'ART_IDS lists 20 boards');
  const mockCtx = () => {
    const rec = { texts: [], arcs: 0, rects: 0 };
    const t = {
      measureText: s => ({ width: String(s).length * 26 }),
      fillText(s) { rec.texts.push(String(s)); },
      strokeText(s) { rec.texts.push(String(s)); },
      arc() { rec.arcs++; },
      fillRect() { rec.rects++; },
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} })
    };
    const ctx = new Proxy(t, { get(o, k) { if (k in o) return o[k]; if (k === 'canvas') return { width: 1024, height: 320 }; return () => {}; }, set(o, k, v) { o[k] = v; return true; } });
    return { ctx, rec };
  };
  for (const id of PR.ART_IDS) {
    const b = reg.get(id);
    assert(b && typeof b.fn === 'function', id + ' has a painter');
    const pr = PR.SHOPS.find(s => id === 'promenade-shop-' + s.key);
    const { ctx, rec } = mockCtx();
    b.fn(ctx, b.w, b.h, 0, true);
    if (pr) {
      assert.equal(b.w, 1024); assert.equal(b.h, 320);
      const up = rec.texts.join(' | ');
      assert(rec.texts.includes(pr.name.toUpperCase()), id + ' board writes the shop name ' + pr.name.toUpperCase());
      assert(rec.texts.includes(pr.kind.toUpperCase()), id + ' board writes the shop kind ' + pr.kind);
      assert(up.includes('PLOT ' + pr.w + ' m × 32 m') && up.includes('AT GRADE'), id + ' board states the plot measurement ' + pr.w + ' m x 32 m at grade');
      assert(up.includes(pr.quarterName.toUpperCase()), id + ' board names its quarter ' + pr.quarterName);
      assert(rec.rects >= 10, id + ' board paints fills and ' + pr.palette.length + ' palette swatches');
    } else {
      assert.equal(b.w, 1024); assert.equal(b.h, 256, id + ' board is 1024 x 256');
      const up = rec.texts.join(' | ').toUpperCase();
      if (id === 'promenade-gate') assert(up.includes('NACRE PROMENADE') && up.includes('EIGHT SHOP PLOTS'));
      else if (id === 'promenade-pier') assert(up.includes('FREERIDE PIER') && up.includes('SKATEPARK') && !up.includes('NACRE PROMENADE'));
      else if (id === 'promenade-cove') assert(up.includes('BLACK SAND COVE') && up.includes('COONGLOVE & GLASS'));
      else if (id === 'promenade-east-court') assert(up.includes('EAST COURT') && up.includes('17 × 26 M'));
      else if (id === 'promenade-lido') assert(up.includes('TIDAL LIDO') && up.includes('FLOW TRACK'));
      else if (id === 'promenade-lido-mile') assert(up.includes('LIDO MILE') && up.includes('EAST GALLERY'));
      else if (id.startsWith('promenade-graffiti-')) { assert(rec.texts.length >= 1 && rec.texts.every(t => t === rec.texts[0] && t.length > 4), id + ' graffiti mural writes its slogan ' + rec.texts[0]); assert(rec.arcs + rec.rects > 8, id + ' mural sprays shapes and bricks'); }
    }
  }
  assert(reg.get('promenade-shop-bloom').fn !== reg.get('promenade-shop-circut')?.fn, 'each shop board has its own painter');
  // Every shop board is registered under its own id and draws its own palette fill and accent.
  for (const s of PR.SHOPS) { const calls = []; const { ctx } = mockCtx(); const spy = new Proxy(ctx, { set(o, k, v) { if (k === 'fillStyle') calls.push(v); o[k] = v; return true; } }); reg.get('promenade-shop-' + s.key).fn(spy, 1024, 320); assert(calls.includes(s.fill) && calls.includes(s.accent), s.key + ' board paints its plot fill ' + s.fill + ' and accent ' + s.accent); }
}

// ---- 9. build(): scene contents, plots, boards, halos and lanterns ---------------
{
  const stats = { box: 0, ball: 0, cyl: 0, tri: 0, sign: 0, art: 0, group: 0 };
  const arts = [], signs = [], boxes = [], batches = [];
  function makeG() {
    return {
      group(p) { stats.group++; const n = { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], children: [], visible: true }; if (p) p.children.push(n); return n; },
      box(p, x, y, z, w, h, d, c, o) { stats.box++; const n = { type: 'box', p: [x, y, z], r: [0, 0, 0], s: [1, 1, 1], w, h, d, c, o }; boxes.push(n); return n; },
      tri(p, pts, c, o) { stats.tri++; const n = { type: 'tri', p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], pts, c, o }; if (o && o.vertexColors) { assert(Array.isArray(o.vertexColors) && o.vertexColors.length * 3 === pts.length && o.vertexColors.every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)), 'batched mesh vertexColors holds one [r, g, b] array per vertex (engine.js collect spreads it)'); batches.push(n); } else assert(!Array.isArray(pts[0]), 'plain tri points are [x, y, z] triples'); return n; },
      ball(p, x, y, z, rx, ry, rz, c) { stats.ball++; return { type: 'ball', p: [x, y, z], r: [0, 0, 0], s: [1, 1, 1], c }; },
      cylinder(p, x, y, z, tr, br, h, seg, c) { stats.cyl++; return { type: 'cyl', p: [x, y, z], r: [0, 0, 0], s: [1, 1, 1], c }; },
      sign(p, x, y, z, w, h, text, bg, fg, o) { stats.sign++; const n = { type: 'sign', p: [x, y, z], r: [0, 0, 0], w, h, text, bg, fg }; signs.push(n); return n; },
      art(p, x, y, z, w, h, id, draw, o) { stats.art++; const n = { type: 'art', p: [x, y, z], r: [0, 0, 0], w, h, id, draw, opt: o }; arts.push(n); return n; }
    };
  }
  const G = makeG(), root = G.group();
  const fx = PR.build(G, root);
  const toPlan = n => ({ X: n.p[2] / BU - OZ, Y: OX - n.p[0] / BU, h: n.p[1] / BU });
  // boards
  assert.equal(arts.length, 33, 'promenade build places 33 painted planes (' + arts.length + ')');
  const count = id => arts.filter(a => a.id === id).length;
  for (const s of PR.SHOPS) {
    const id = 'promenade-shop-' + s.key;
    assert.equal(count(id), 2, id + ' name board hangs on two faces of its plot sign');
    const f = arts.filter(a => a.id === id);
    const front = f.find(a => Math.abs(a.r[1] - Math.PI) < 1e-9), back = f.find(a => Math.abs(a.r[1]) < 1e-9);
    assert(front && back, id + ' faces west to the boardwalk and east to the plots');
    const pf = toPlan(front);
    assert(Math.abs(pf.X - 70.58) < 1e-6 && Math.abs(pf.Y - s.signY) < 1e-6 && Math.abs(pf.h - 2.65) < 1e-6, id + ' front plane stands at the boardwalk edge (X 70.58, Y ' + s.signY + ', 2.65 m centre, top 3.96 m)');
    assert(Math.abs(toPlan(back).X - 70.99) < 1e-6, id + ' back plane faces the plots from X 70.99');
    assert(front.opt.width === 1024 && front.opt.height === 320 && Math.abs(front.w / front.h - 3.2) < 1e-9, id + ' plane keeps the 1024 x 320 canvas aspect ratio');
    assert(typeof front.draw === 'function', id + ' plane carries the painter');
    const pad = boxes.find(b => b.c === s.fill && Math.abs(toPlan(b).X - 86) < 1e-6 && Math.abs(toPlan(b).Y - s.signY) < 1e-6);
    assert(pad && Math.abs(pad.h / BU - .07) < 1e-9 && Math.abs(toPlan(pad).h - .035) < 1e-9 && Math.abs(pad.w - (s.w - 1.4) * BU) < 1e-6 && Math.abs(pad.d - 31 * BU) < 1e-6, id + ' plot pad is a ' + (s.w - 1.4) + ' x 31 m slab 0.07 m high on the 32 m plot in the shop fill colour ' + s.fill);
    const post = boxes.filter(b => b.c === '#F3ECFA' && Math.abs(toPlan(b).X - 70.95) < 1e-6 && Math.abs(toPlan(b).Y - s.signY) > 3 && Math.abs(toPlan(b).Y - s.signY) < 5);
    assert(post.length >= 2, id + ' name sign stands on two posts');
  }
  assert.equal(count('promenade-gate'), 1, 'NACRE PROMENADE hangs only on the south face of the gate arch (riders leaving the Freeride Pier)');
  assert.equal(count('promenade-pier'), 1, 'FREERIDE PIER hangs only on the north face of the gate arch (riders going south to the Pier)');
  for (const id of ['promenade-cove', 'promenade-east-court']) assert.equal(count(id), 2, id + ' hangs on two faces');
  assert.equal(count('promenade-lido'), 1, 'Tidal Lido board faces the boardwalk from the sand');
  assert.equal(count('promenade-lido-mile'), 4, 'four Lido Mile boards: overlook, two skyline boards, pool');
  for (let k = 1; k <= 6; k++) { assert.equal(count('promenade-graffiti-' + k), 1, 'graffiti mural ' + k + ' on the back-lane wall'); const a = arts.find(x => x.id === 'promenade-graffiti-' + k); assert(Math.abs(toPlan(a).X - 109.22) < 1e-6 && a.r[1] === Math.PI, 'mural ' + k + ' faces west down the back lane'); assert(Math.abs(toPlan(a).Y - [66, 134, 232, 352, 414, 474][k - 1]) < 1e-6, 'mural ' + k + ' hangs at its Y station'); }
  // plot palette inlays: every quarter colour appears in the ground batches
  const allVC = batches.flatMap(b => b.o.vertexColors);
  for (const s of PR.SHOPS) for (const hx of s.palette) {
    const c = [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16) / 255), hit = allVC.some(v => Math.abs(v[0] - c[0]) < 1e-6 && Math.abs(v[1] - c[1]) < 1e-6 && Math.abs(v[2] - c[2]) < 1e-6);
    assert(hit, s.name + ' plot paints quarter palette colour ' + hx + ' (swatches and accent inlays)');
  }
  // plain signs: plot labels, pavilion labels, gallery and skyline neon
  const texts = signs.map(s => s.text);
  for (let k = 1; k <= 6; k++) assert(texts.filter(t => t === 'PLOT ' + k + ' · 17 × 26 m').length >= 1, 'East Court label PLOT ' + k + ' · 17 × 26 m');
  for (let k = 1; k <= 2; k++) assert(texts.includes('PAVILION PLOT ' + k + ' · 16 × 23 m'), 'pavilion plot label ' + k);
  for (const t of ['SOUTH GALLERY · 11.4 m', 'PEARL RADIO', 'NOODLES', 'ARCADE', 'TIDE TV', 'SWIM · 24H', 'HALO REPAIR', 'REEF FM 88.4', 'BAO & PEARL']) assert(texts.includes(t), 'sign text ' + t);
  const board = (id) => arts.find(a => a.id === id);
  { const g = toPlan(board('promenade-gate')), p = toPlan(board('promenade-pier')); assert(Math.abs(g.X - 62) < 1e-6 && Math.abs(g.Y - 505.72) < 1e-6 && Math.abs(g.h - 8.925) < 1e-6 && board('promenade-gate').r[1] === -Math.PI / 2, 'NACRE PROMENADE gate board faces south at Y 505.72 to riders leaving the Freeride Pier (8.925 m up)'); assert(Math.abs(p.X - 62) < 1e-6 && Math.abs(p.Y - 505.28) < 1e-6 && Math.abs(p.h - 8.925) < 1e-6 && board('promenade-pier').r[1] === Math.PI / 2, 'FREERIDE PIER gate board faces north at Y 505.28 to riders going south to the Freeride Pier'); }
  { const g = toPlan(board('promenade-cove')); assert(Math.abs(Math.abs(g.Y - 41.6) - .22) < 1e-6 && Math.abs(g.h - 6.425) < 1e-6 && Math.abs(g.X - 62) < 1e-6, 'BLACK SAND COVE gate board sits at Y 41.6 on both marquee faces, 6.425 m up'); }
  assert(Math.abs(toPlan(board('promenade-east-court')).X - 111.26) < 1e-6 && Math.abs(toPlan(board('promenade-east-court')).Y - 549) < 1e-6, 'EAST COURT board stands at the court entry ring (X 111.3, Y 549)');
  assert(Math.abs(toPlan(board('promenade-lido')).X - 44.22) < 1e-6, 'TIDAL LIDO board faces east from the sand edge');
  // halos and lanterns
  assert.equal(fx.dyn.halos.length, 6, 'six animated halos: promenade gate, cove gate, Tide Lagoon stage (flat) and Angelmecha statue plus two threshold guardians (upright)');
  assert.deepEqual(J(fx.dyn.halos.map(h => h.axis).sort()), ['y', 'y', 'y', 'z', 'z', 'z'], 'three flat halos and three upright halos');
  const statHalo = fx.dyn.halos.find(h => h.axis === 'z' && h.g.r[1] === Math.PI);
  assert(statHalo, 'the Angelmecha statue halo is upright at base angle PI (facing the boardwalk)');
  assert(fx.dyn.lanterns.length >= 55, 'promenade adds at least 55 bobbing lanterns and pearls (' + fx.dyn.lanterns.length + ')');
  fx.animate(2.5, false);
  const yh = fx.dyn.halos.find(h => h.axis === 'y'), zh = fx.dyn.halos.find(h => h.axis === 'z');
  assert(Math.abs(yh.g.r[1] - (yh.base + 2.5 * yh.spin)) < 1e-9 && Math.abs(yh.s.r[1] + 2.5 * (yh.spin * 1.7 + .35)) < 1e-9, 'flat halos turn in their own plane and orbit their pearls');
  assert(zh.g.r[1] === zh.base && Math.abs(zh.s.r[2] - 2.5 * zh.spin) < 1e-9, 'upright halos turn their pearl orbit');
  assert(fx.dyn.lanterns.some(l => Math.abs(l.g.p[1] - l.baseY) > 1e-6), 'lanterns bob with time');
  fx.animate(4, true);
  assert(fx.dyn.halos.every(h => h.s.r[1] === 0 && h.s.r[2] === 0 && h.g.r[1] === h.base), 'reduced motion holds every halo at its base angle');
  assert(fx.dyn.lanterns.every(l => Math.abs(l.g.p[1] - l.baseY) < 1e-12), 'reduced motion holds every lantern still');
  // scene size and key set pieces
  assert(stats.art === 33 && stats.box > 1800 && stats.ball > 300 && stats.cyl > 60 && stats.tri >= 4 && stats.sign >= 20, 'promenade build emits ' + stats.box + ' boxes, ' + stats.ball + ' balls, ' + stats.cyl + ' cylinders, ' + stats.sign + ' signs, ' + stats.art + ' painted planes and ' + stats.tri + ' batched meshes');
  assert(fx.water && fx.water.coastGround === 0 && fx.water.dynamic === true, 'north water floor follows the sea level (coastGround 0, dynamic)');
  const cylAt = (X, Y, r) => boxes.concat(boxes, []).length && true;
  const prismIn = batches.some(b => { const v = b.pts; let hit = false; const zt = (140 + OZ) * BU, xt = (OX - 537) * BU; for (let i = 0; i + 2 < v.length; i += 3) { let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (let k = 0; k < 12 && i + k + 2 < v.length; k += 3) { mnx = Math.min(mnx, v[i + k]); mxx = Math.max(mxx, v[i + k]); mnz = Math.min(mnz, v[i + k + 2]); mxz = Math.max(mxz, v[i + k + 2]); } if (zt > mnz - 30 && zt < mxz + 30 && xt > mnx - 30 && xt < mxx + 30) { hit = true; break; } } return hit; });
  assert(prismIn, 'batched meshes cover the East Court column line (X 140, Y 537)');
  // 8 shop plots exist as data and pads; no shop building boxes rise on a plot (plots only)
  for (const s of PR.SHOPS) {
    const tall = boxes.filter(b => { const p = toPlan(b), hx = b.d / BU / 2, hy = b.w / BU / 2; return p.X + hx > 71.6 && p.X - hx < 100.8 && p.Y + hy > s.y0 + .8 && p.Y - hy < s.y1 - .8 && p.h + b.h / BU / 2 > 1.2; });
    assert.equal(tall.length, 0, s.name + ' plot stays empty: no shop building rises above 1.2 m on the 32 m plot (plot only)');
  }
}

// ---- 10. runtime wiring: index.html, terrain hook, movement, rider clamp, map ----
{
  const html = rd('index.html'), roof = rd('mobility/rooftop-course.js'), integ = rd('mobility/integration.js'), iface = rd('interface.js'), map = rd('fieldmap.js');
  assert(html.includes('<script src="promenade.js" defer></script>') && html.indexOf('mobility/sign-art.js') < html.indexOf('promenade.js') && html.indexOf('promenade.js') < html.indexOf('mobility/integration.js'), 'index.html loads promenade.js after sign-art.js and before integration.js');
  assert(/const PR=window\.TuesdayPromenade;\s*\n\s*if\(PR&&typeof PR\.terrain==='function'&&\(x>100\|\|z>420\)\)\{const q=PR\.terrain\(x,z\);if\(q\)\{t\.height=q\.height;t\.slopeX=0;t\.slopeZ=0;t\.name=q\.name;/.test(roof) && /PR\.nearColliders\(x,z\)/.test(roof), 'rooftop-course terrainBase takes promenade heights, names and colliders');
  assert(/D\.rooms\.freeride=\{name:'Nacre Freeride Pier',sub:'Coastal mobility court · Nacre Promenade'/.test(integ) && /PR\?PR\.parkX\(612\.085\)/.test(integ) && /PR\.register\(D\)/.test(integ), 'integration register extends the Freeride Pier room to the promenade and registers the gates');
  assert(/PR&&PR\.rideClamp&&\(sim\.z>304\.2\|\|sim\.x>108\)/.test(integ) && /PR\.rideClamp\(sim\)/.test(integ), 'integration ride step uses PR.rideClamp north of Angel City');
  assert(/if\(PR&&PR\.zone\(lx,lz\)\)return !PR\.blocked\(lx,lz\);/.test(integ), 'freerideWalk uses the promenade walk rules first');
  assert(/window\.TuesdayPromenade\.build\(G,p\)/.test(integ) && /promenade:promFX/.test(integ) && /promFX\.animate\(t,still\)/.test(integ), 'buildCourse builds and animates the promenade');
  assert(!/for\(let x=-108;x<=108\.01;x\+=6\)\{bx\(x,1\.0,nr/.test(integ), 'the Angel City north balustrade at z 431.25 is removed (open to the East Extension and forecourt)');
  assert(/id==="coveGate"\|\|id==="promenadeGate"/.test(iface) && /Mob\.parkBeside\(state,portal\.room,portal\.spawn\)/.test(iface) && /function parkBeside\(s,room,spawn\)\{const m=s\?\.mobility;if\(!m\|\|!spawn\)return false;m\.parked=\{room:room,x:spawn\[0\]\+\.85,z:spawn\[1\],yaw:spawn\[2\]\};return true;\}/.test(integ) && /terrainLook,parkBeside\}/.test(integ) && /offMount,homeBoard,available,/.test(integ), 'interface.js parks a ridden board beside her on the far side of the cove gates through Mob.parkBeside');
  assert(/window\.TuesdayPromenade\)\{const P=window\.TuesdayPromenade/.test(map) && /P\.SHOPS/.test(map) && /P\.WELL/.test(map), 'fieldmap.js draws the promenade, shop plots, stair and forecourt');
  assert(!/lumen/i.test(rd('promenade.js') + rd('mobility/rooftop-course.js') + rd('mobility/integration.js')), 'changed files do not use the old hotel name');
}

// ---- 11. docs mention the build -------------------------------------------------
{
  const readme = rd('README.md'), doc = rd('docs/PROMENADE-BUILD-1.md'), rc24 = rd('docs/BUILD-002-RC24-CONTROLS-SOUND.md'), v9 = rd('docs/LIDO-MILE-PROMENADE-PLAN-V9.md');
  assert(/Nacre Promenade build 1/.test(readme) && /PROMENADE-BUILD-1\.md/.test(readme), 'README lists the Nacre Promenade build 1 entry and doc');
  for (const s of ['Second Bloom', 'Soft Circuit', 'Common Frequency', 'Afterimage', 'Little Ritual', 'Unfinished Things', 'The Molting Room', 'Pelagic Commons']) assert(readme.includes(s) && doc.includes(s), 'README and PROMENADE-BUILD-1 document shop plot ' + s);
  for (const s of ['32 m', '80 risers', '40 m', '16 m', 'Grand Stair', 'East Court', 'Tidal Lido', 'Sunset Courts', 'Angelmecha', 'Tidegate', 'not built']) assert(doc.includes(s), 'docs/PROMENADE-BUILD-1.md covers ' + s);
  assert(/Nacre Promenade build 1/.test(rc24) && /Nacre Promenade build 1|Build 1/.test(v9), 'the RC24 doc and the v9 plan record the build status');
}

console.log('PASS Nacre Promenade build 1: 8 shop plots with measured pads, quarter palettes and name signs (plots only), 20 registered boards, 33 painted planes, Grand Stair 80 risers / 40 m / +16 m, overlook, East Court, first-floor plate with terraces, Tidal Lido and beach, 6 halos, ride clamp and on-foot zones');