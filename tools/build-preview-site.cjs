// Rebuilds the static bundle for the plushie bedroom preview site in _preview_site/assets.
// Usage: node tools/build-preview-site.cjs
// Then deploy _preview_site/freebuff-site.json to the preview environment.
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, ".."), out = path.join(root, "_preview_site", "assets");
const skipRoot = new Set(["local-audio.js", "local-audio-echo.js", "local-images.js"]);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "assets", "echo-ddt"), { recursive: true });
for (const name of fs.readdirSync(root)) {
  if (name.endsWith(".js") && !skipRoot.has(name)) fs.copyFileSync(path.join(root, name), path.join(out, name));
}
for (const name of ["index.html", "disc.css", "stereo.css", "START-HERE.html", "Chalk-CG-FEL01C.html", "CG-EXP01A-START.html", "AM-GEO01-Horizon-Laboratory.html"]) fs.copyFileSync(path.join(root, name), path.join(out, name));
for (const dir of ["data", "mobility", "heaven-with-a-coin-slot", "lido"]) {
  fs.cpSync(path.join(root, dir), path.join(out, dir), { recursive: true });
}
fs.copyFileSync(path.join(root, "assets/echo-ddt/cover.js"), path.join(out, "assets/echo-ddt/cover.js"));
for (const dir of ["audio", "bedroom", "coastal", "fonts", "lido", "nightcall", "signalwave", "slushwave", "ui", "skatepark"]) {
  fs.cpSync(path.join(root, "assets", dir), path.join(out, "assets", dir), { recursive: true });
}
fs.copyFileSync(path.join(root, "assets/share.jpg"), path.join(out, "assets/share.jpg"));
console.log("Built plushie preview bundle:", out);
