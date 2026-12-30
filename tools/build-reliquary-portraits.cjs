/* AM–INV01 — regenerate every Nacre Reliquary portrait from the actual models.
   Usage: NODE_PATH=... node tools/build-reliquary-portraits.cjs */
const fs = require("fs"), vm = require("vm"), path = require("path");
const { createCanvas, Image } = require("@napi-rs/canvas");
const root = path.join(__dirname, "..");
global.window = global; global.Image = Image; global.location = { search: "", hostname: "localhost" };
global.innerWidth = 1280; global.innerHeight = 800;
const stored = {};
global.localStorage = { getItem: k => stored[k] || null, setItem: (k, v) => { stored[k] = v; } };
global.matchMedia = () => ({ matches: false, addEventListener() {} });
global.addEventListener = () => {};
global.requestAnimationFrame = () => 1; global.cancelAnimationFrame = () => {};
global.document = {
  createElement(tag) { const c = createCanvas(1, 1); if (tag !== "canvas") { c.href = ""; c.rel = ""; c.dataset = {}; c.style = {}; c.append = () => {}; c.setAttribute = () => {}; } return c; },
  addEventListener() {}, getElementById: () => null, hidden: false
};
global.GlassMesh = require("../mesh.js");
const load = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), "utf8"), { filename: f });
for (const f of ["data/disc.js", "data/claw-plushies.js", "rosewater.js", "recognition.js", "evening.js", "coast-geometry.js", "expansion.js", "celestial.js", "engine.js", "models.js", "geography.js", "environments.js", "jelly.js", "inhabiting.js", "memory.js", "reliquary.js"]) load(f);

const out = path.join(root, "assets", "ui", "reliquary");
fs.mkdirSync(out, { recursive: true });
const ids = Object.keys(TuesdayReliquary.PORTRAITS).filter(id => id !== "keepsake");
for (const id of ids) {
  const cv = TuesdayReliquary.portraitCanvas(id, { size: 256, supersample: 2 });
  const file = path.join(root, TuesdayReliquary.basePortrait(id));
  fs.writeFileSync(file, cv.toBuffer("image/png"));
  console.log("portrait", path.relative(root, file), fs.statSync(file).size + " bytes");
}
