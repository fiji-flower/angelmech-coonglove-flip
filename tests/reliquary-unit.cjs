/* AM–INV01 — Nacre Reliquary unit checks.
   Portraits come from the real models; saved recipes tint once and cache;
   home/carried labels, history and the memory card stay compatible. */
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("node:assert/strict");
const { createCanvas, Image } = require("@napi-rs/canvas");
global.window = global; global.Image = Image; global.location = { search: "" }; global.innerWidth = 1280; global.innerHeight = 800;
const stored = {};
global.localStorage = { getItem: k => stored[k] || null, setItem: (k, v) => { stored[k] = String(v); }, removeItem: k => { delete stored[k]; } };
global.document = { createElement: () => createCanvas(1, 1), addEventListener() {}, getElementById: () => null, hidden: false };
global.addEventListener = () => {}; global.matchMedia = () => ({ matches: false, addEventListener() {} });
global.ResizeObserver = class { observe() {} };
global.requestAnimationFrame = () => 1; global.cancelAnimationFrame = () => {};
const root = path.join(__dirname, "..");
const load = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), "utf8"), { filename: f });
global.GlassMesh = require("../mesh.js");
for (const f of ["data/disc.js", "data/claw-plushies.js", "rosewater.js", "recognition.js", "evening.js", "coast-geometry.js", "expansion.js", "celestial.js", "engine.js", "models.js", "geography.js", "environments.js", "jelly.js", "inhabiting.js", "reliquary.js", "memory.js"]) load(f);
const D = TuesdayDisc, M = TuesdayMemory, R = TuesdayReliquary, G = Tuesday3D;

// Every collectible has a generated portrait asset.
for (const id of ["plushMallowbite", "plushDizzi", "plushTrashAngel", "plushHaloFang", "plushDuck", "token", "charm", "tape", "pinkGlass", "meridianCrystal", "serviceKey", "receiver"]) {
  const file = path.join(root, R.basePortrait(id));
  assert.ok(fs.existsSync(file), "portrait exists: " + id);
  assert.ok(fs.statSync(file).size > 15000, "portrait has rendered content: " + id);
}
assert.equal(R.basePortrait("keepsake"), "assets/ui/counter.webp");

const s = M.fresh();
s.items.push(...Object.keys(D.plushies), "token", "charm", "tape", "pinkGlass", "meridianCrystal", "serviceKey");
s.plushies = { plushMallowbite: { spot: "bed", slot: 0 }, plushDuck: { spot: "bed", slot: 1 } };
s.inhabiting = { held: "plushHaloFang", charmEquipped: false, box: ["token"] };

// Carried versus displayed in Fiji’s home.
assert.equal(R.group(s, "plushMallowbite"), "home");
assert.equal(R.badge(s, "plushMallowbite"), "Home");
assert.equal(R.locationLabel(s, "plushMallowbite"), "Fiji’s home · On the bed");
assert.equal(R.deskLocation(s, "plushMallowbite"), "Displayed · On the bed");
assert.equal(R.group(s, "plushHaloFang"), "carried");
assert.equal(R.badge(s, "plushHaloFang"), "Held");
assert.match(R.locationLabel(s, "plushHaloFang"), /With Fiji · Held/);
assert.equal(R.group(s, "token"), "home");
assert.equal(R.locationLabel(s, "token"), "Fiji’s home · Keepsake box");
assert.equal(R.group(s, "tape"), "carried");
assert.equal(R.deskLocation(s, "tape"), "In pocket");
assert.equal(R.portrait("plushMallowbite", s), "assets/ui/reliquary/plush-mallowbite.png");

// Saved Secret Plushie Lab recipe matched by specimen base.
localStorage.setItem(R.LAB_KEY, JSON.stringify([{
  name: "Night Dizzi",
  recipe: { name: "NACREVOID Embroidery Composition 012 · Night Dizzi", baseSpecimen: 1, settings: { fabricOverride: true, fabricCustom: "#ff9bd2", inkOverride: true, inkCustom: "#123a44", fabricFinish: "nacre", pattern: "stars", halo: true, bow: false, fangs: false, claws: false, sigil: true, sigilStyle: "xenospinal", earStyle: "antenna", palette: "dream" } }
}]));
R.clearRecipeCache();
const custom = R.savedCustom(s, "plushDizzi");
assert.ok(custom, "nursery recipe matched Dizzi");
assert.equal(custom.source, "atelier"); assert.equal(custom.name, "Night Dizzi");
assert.equal(custom.fabric, "#ff9bd2"); assert.equal(custom.ink, "#123a44");
assert.equal(R.savedCustom(s, "plushMallowbite"), null, "base specimen 1 does not leak to Mallowbite");
const factMap = Object.fromEntries(R.facts(s, "plushDizzi").map(f => [f.label, f.value]));
assert.equal(factMap.Customization, "Saved Atelier recipe · Night Dizzi");
assert.equal(factMap.Textile, "Custom textile · #ff9bd2");
assert.equal(factMap.Ink, "Custom ink · #123a44");
assert.equal(factMap.Applied, "Tiny constellations pattern · Nacre Velvet finish · Halo · Sigil · Xenospinal · Chest · Ears · Alien antennae");
assert.ok(!factMap["Recipe notes"], "saved recipe options are drawn, not left as notes");
assert.ok(!factMap.Details, "no Details row claims unsupported settings are drawn");
assert.match(factMap.Form, /1,798 triangles · 15 spheres · 0\.5 m/);

// Opening returns at once with the base image, then renders the custom portrait off the open path.
assert.equal(R.portrait("plushDizzi", s), R.basePortrait("plushDizzi"));
const customUrl = R.portraitSync("plushDizzi", s);
assert.ok(customUrl.startsWith("data:image/png;base64,") && customUrl.length > 2000, "custom portrait rendered from the real mesh and applied recipe");
assert.equal(R.portrait("plushDizzi", s), customUrl, "custom portrait cached");
assert.equal(R.dossierCode(s, "plushDizzi"), "Specimen 02 / 05 · Ghost Claw · Saved Recipe");

// Halo and antennae are real added geometry in both the portrait and live inspection copy.
const baseTris = R.collectTriangles("plushDizzi"), customTris = R.collectTriangles("plushDizzi", custom);
assert.ok(customTris.length > baseTris.length + 100, "saved halo and antennae add geometry to the portrait mesh");
assert.ok(customTris.some(t => t.c[0] > .95 && t.c[1] > .72 && t.c[2] > .8), "halo palette is drawn");

// Pattern and finish alone now render a custom portrait and report Applied.
s.plushieCustom = { plushDizzi: { name: "Starry only", settings: { pattern: "stars", fabricFinish: "nacre" } } };
assert.ok(R.portraitSync("plushDizzi", s).startsWith("data:image/png;base64,"));
assert.notEqual(R.portraitSync("plushDizzi", s), R.basePortrait("plushDizzi"));
const starFacts = Object.fromEntries(R.facts(s, "plushDizzi").map(f => [f.label, f.value]));
assert.equal(starFacts.Applied, "Tiny constellations pattern · Nacre Velvet finish");
assert.ok(!("Recipe notes" in starFacts));
assert.ok(customTris.some(t => t.mat && t.mat.tex), "portrait triangles sample the pattern texture");
delete s.plushieCustom;

// Every geometry option and ear style adds real portrait geometry.
const allState = { items: Object.keys(D.plushies), plushies: {}, plushieCustom: {} };
for (const [id, earStyle, sigilStyle, sigilRegion] of [["plushMallowbite", "ribbon", "bloom", "wrap"], ["plushDizzi", "antenna", "butterfly", "wrap"], ["plushTrashAngel", "fin", "signal", "wrap"], ["plushHaloFang", "horn", "seraphic", "forehead"]]) {
  allState.plushieCustom[id] = { settings: { pattern: "leopard", fabricFinish: "holo", overlayFinish: "vinyl", bow: true, halo: true, haloColor: "custom", haloCustom: "#8ff0ff", fangs: true, claws: true, chain: true, sigil: true, sigilStyle, sigilRegion, sigilScale: 1.2, sigilBranch: .5, earStyle } };
  const c = R.savedCustom(allState, id), t = R.collectTriangles(id, c), base = R.collectTriangles(id);
  assert.ok(t.length > base.length + 60, id + " receives pattern/finish and added geometry");
  const facts = Object.fromEntries(R.facts(allState, id).map(f => [f.label, f.value]));
  assert.match(facts.Applied, /Bow/); assert.match(facts.Applied, /Fangs/); assert.match(facts.Applied, /Claws/);
  assert.match(facts.Applied, /Chain/); assert.match(facts.Applied, /Sigil/); assert.match(facts.Applied, /Ears/);
  assert.ok(R.portraitSync(id, allState).startsWith("data:image/png;base64,"));
}
assert.equal(R.savedCustom(allState, "plushDizzi").earStyle, "antenna");
assert.equal(R.savedCustom(allState, "plushHaloFang").earStyle, "horn");
// A sigil alone must emit real thread geometry on the sampled plush surface.
s.plushieCustom = { plushDizzi: { settings: { sigil: true, sigilStyle: "butterfly", sigilRegion: "wrap", sigilBranch: .4 } } };
const sigilOnly = R.collectTriangles("plushDizzi", R.savedCustom(s, "plushDizzi"));
assert.ok(sigilOnly.length > baseTris.length + 500, "full-body sigil lays stitched ribbon geometry over the plush");
delete s.plushieCustom;
// Halo Fang keeps its native halo, claws and chain instead of stacking duplicates.
s.plushieCustom = { plushHaloFang: { settings: { halo: true, haloColor: "pink", claws: true, chain: true } } };
assert.equal(R.collectTriangles("plushHaloFang", R.savedCustom(s, "plushHaloFang")).length, R.collectTriangles("plushHaloFang").length, "native Halo Fang parts are not duplicated");
delete s.plushieCustom;
// Saved visual controls must change the drawing and the portrait cache key.
const mk = (settings, id = "plushDizzi") => ({ items: Object.keys(D.plushies), plushies: {}, plushieCustom: { [id]: { settings } } });
const sig = (settings, id = "plushDizzi") => { const st = mk(settings, id); return R.collectTriangles(id, R.savedCustom(st, id)); };
// Ear-region sigils land on every specimen, including short-eared ones.
assert.ok(sig({ sigil: true, sigilRegion: "earLeft" }, "plushDuck").length > R.collectTriangles("plushDuck").length + 40, "ear sigils draw on Duck");
assert.ok(sig({ sigil: true, sigilRegion: "earRight" }, "plushHaloFang").length > R.collectTriangles("plushHaloFang").length + 40, "ear sigils draw on Halo Fang");
// Sigil scale enlarges the stitched glyph instead of normalising it to one box.
const smallSig = sig({ sigil: true, sigilStyle: "butterfly", sigilRegion: "chest", sigilScale: 1 });
const bigSig = sig({ sigil: true, sigilStyle: "butterfly", sigilRegion: "chest", sigilScale: 2 });
assert.notEqual(JSON.stringify(bigSig), JSON.stringify(smallSig), "sigil scale changes the drawn glyph");
// Outer parts of a larger glyph are cropped at the plush silhouette, so measure how far the stitched area grows.
const sigilReach = tris => { let lo = 9, hi = -9; for (const t of tris.slice(baseTris.length)) for (const p of t.p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } return hi - lo; };
assert.ok(sigilReach(bigSig) > sigilReach(smallSig) + .05, "larger sigil scale covers more of the plush body");
// Every sigil ribbon vertex must lie within a few millimetres of the plush body in 3D:
// painted on like a tattoo, never floating off or bridging across gaps.
function triDistSq(p, tri) {
  const [a, b, c] = tri, sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return dot(ap, ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return dot(bp, bp);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return dot(sub(p, [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v]), sub(p, [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v])); }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return dot(cp, cp);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6), q = sub(p, [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w]); return dot(q, q); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)), q = sub(p, [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w]); return dot(q, q); }
  const denom = 1 / (va + vb + vc), v = vb * denom, w = vc * denom, q = sub(p, [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]); return dot(q, q);
}
const wrapSig = sig({ sigil: true, sigilStyle: "butterfly", sigilRegion: "wrap", sigilBranch: .4 }), body = baseTris.map(t => t.p);
let floaters = 0, sigilVerts = 0, worstSigil = 0;
for (const t of wrapSig.slice(baseTris.length)) for (const p of t.p) {
  sigilVerts++; let best = Infinity;
  for (const tri of body) { const d = triDistSq(p, tri); if (d < best) best = d; }
  const dist = Math.sqrt(best); if (dist > worstSigil) worstSigil = dist; if (dist > .006) floaters++;
}
assert.ok(sigilVerts > 0 && floaters === 0, "sigil ribbons stay flush on the plush surface (worst " + worstSigil.toFixed(4) + " m, " + floaters + "/" + sigilVerts + " off surface)");
// Surface flip and branch spacing both redraw and invalidate the portrait cache.
const flipA = mk({ sigil: true, sigilStyle: "signal", sigilRegion: "chest", surfaceFlip: "none" });
const flipB = mk({ sigil: true, sigilStyle: "signal", sigilRegion: "chest", surfaceFlip: "x" });
assert.notEqual(R.savedCustom(flipA, "plushDizzi").visualKey, R.savedCustom(flipB, "plushDizzi").visualKey, "surface flip changes the cache key");
assert.notEqual(R.portraitSync("plushDizzi", flipA), R.portraitSync("plushDizzi", flipB), "surface flip renders a new portrait");
const spaceA = mk({ sigil: true, sigilBranch: .8, growthSpacing: 1 }), spaceB = mk({ sigil: true, sigilBranch: .8, growthSpacing: 1.6 });
assert.notEqual(R.savedCustom(spaceA, "plushDizzi").visualKey, R.savedCustom(spaceB, "plushDizzi").visualKey, "growth spacing changes the cache key");
assert.notEqual(JSON.stringify(R.collectTriangles("plushDizzi", R.savedCustom(spaceA, "plushDizzi"))), JSON.stringify(R.collectTriangles("plushDizzi", R.savedCustom(spaceB, "plushDizzi"))), "growth spacing changes branch geometry");
// Ear angle changes every added ear style.
for (const earStyle of ["ribbon", "fin", "antenna", "horn"]) {
  assert.notEqual(JSON.stringify(sig({ earStyle, earAngle: 0 })), JSON.stringify(sig({ earStyle, earAngle: 60 })), earStyle + " ears react to ear angle");
}
// Ink override still paints dark fabric when fabric override and plain pattern are also set.
const plainA = sig({ fabricOverride: true, fabricCustom: "#ff9bd2", pattern: "plain" });
const plainB = sig({ fabricOverride: true, fabricCustom: "#ff9bd2", inkOverride: true, inkCustom: "#123a44", pattern: "plain" });
assert.notEqual(JSON.stringify(plainA), JSON.stringify(plainB), "plain fabric override keeps the custom ink");
assert.ok(plainB.some(t => t.c[0] < .35 && t.c[1] > .15 && t.c[1] < .45 && t.c[2] > .15 && t.c[2] < .5), "dark fabric takes the custom ink colour");

// Direct saved recipe in the memory card also works and takes priority.
localStorage.setItem(R.LAB_KEY, "[]"); R.clearRecipeCache();
assert.equal(R.portraitSync("plushDizzi", s), R.basePortrait("plushDizzi"));
s.plushieCustom = { plushDizzi: { name: "Night Dizzi", settings: { fabricOverride: true, fabricCustom: "#ff9bd2", inkOverride: true, inkCustom: "#123a44" } } };
assert.ok(R.portraitSync("plushDizzi", s).startsWith("data:image/png;base64,"));

// Live inspection recolours cloned nodes and adds decor without changing the cached world mesh.
const live = G.group(); const liveObj = TuesdayModels.object(G, live, "plushDizzi"); R.customizeRoot(live, "plushDizzi", s, liveObj);
let recoloured = 0;
(function walk(n) { if (Array.isArray(n.color) && n.color[0] > .8 && n.color[1] < .8) recoloured++; for (const c of n.children || []) walk(c); })(live);
assert.ok(recoloured > 0, "live model receives saved fabric colour");
const fresh = R.collectTriangles("plushDizzi");
assert.ok(fresh.some(t => Math.abs(t.c[0] - 119 / 255) < .02 && Math.abs(t.c[2] - 128 / 255) < .02), "cached world plush mesh keeps original colour");
assert.equal(liveObj.children.filter(c => c.recipeDecor).length, 0, "colour-only direct recipe adds no extra decorations");
s.plushieCustom = { plushDizzi: { name: "Full decor", settings: { pattern: "stars", fabricFinish: "nacre", overlayFinish: "holo", halo: true, haloColor: "custom", haloCustom: "#8ff0ff", bow: true, earStyle: "antenna", fangs: true, claws: true, chain: true, sigil: true, sigilStyle: "butterfly", sigilRegion: "wrap", fabricOverride: true, fabricCustom: "#ff9bd2" } } };
const live2 = G.group(); const liveObj2 = TuesdayModels.object(G, live2, "plushDizzi"); R.customizeRoot(live2, "plushDizzi", s, liveObj2);
assert.equal(liveObj2.children.filter(c => c.recipeDecor).length, 1, "live inspection receives halo, bow, fangs, claws, chain, sigil and antenna decor");
let baked = 0, bakedVerts = 0;
(function walk(n) { if (n.color === "#ffffff" && Array.isArray(n.options?.vertexColors) && n.options.vertexColors.length) { baked++; bakedVerts += n.options.vertexColors.length; } for (const c of n.children || []) walk(c); })(liveObj2);
assert.ok(baked > 0 && bakedVerts > 100, "live fabric nodes bake pattern and finish into vertex colours");
const liveCustom = R.savedCustom(s, "plushDizzi");
assert.ok(R.collectTriangles("plushDizzi", liveCustom).some(t => !t.mat && t.c && Math.abs(t.c[0] - t.c[1]) > .02), "added geometry carries real colours");
const freshAfter = R.collectTriangles("plushDizzi");
assert.ok(freshAfter.some(t => Math.abs(t.c[0] - 119 / 255) < .02 && Math.abs(t.c[2] - 128 / 255) < .02), "baking the live copy leaves the cached world mesh unchanged");
delete s.plushieCustom;

// Acquisition history: real dates when recorded, honest fallback for old saves.
assert.equal(R.history(s, "plushMallowbite")[0].date, "Date not recorded");
s.acquired = { plushMallowbite: { at: Date.UTC(2026, 11, 28), source: "Won from the Ghost Claw machine · Sticky Ghosts Arcade" } };
const hist = R.history(s, "plushMallowbite");
assert.notEqual(hist[0].date, "Date not recorded");
assert.match(hist[0].text, /Ghost Claw/);
assert.match(hist[1].text, /Placed on the bed in Fiji’s home/);
const rec = R.recordAcquired(s, "tape", "Bought in the Merch Room at Sticky Ghosts Arcade", 1700000000000);
assert.equal(rec.at, 1700000000000);
assert.equal(R.recordAcquired(s, "tape", "Later source", 1800000000000).at, 1700000000000, "first acquisition record is kept");

// Memory card round-trip preserves acquired dates and explicit recipes for old and new cards.
s.plushieCustom = { plushDizzi: { name: "Night Dizzi", settings: { fabricOverride: true, fabricCustom: "#ff9bd2", inkOverride: true, inkCustom: "#123a44" } } };
s.room = "quay"; s.x = .18; s.z = 7.55; M.save(s);
const read = M.readCard();
assert.equal(read.acquired.plushMallowbite.source, "Won from the Ghost Claw machine · Sticky Ghosts Arcade");
assert.equal(read.acquired.tape.at, 1700000000000);
assert.equal(read.plushieCustom.plushDizzi.settings.fabricCustom, "#ff9bd2");
assert.deepEqual(read.plushies, s.plushies);
console.log("PASS AM–INV01 portraits, saved recipe tinting/cache, home/carried labels, acquisition history, memory round-trip and model-cache isolation");
