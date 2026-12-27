// Rebuild the file:// image pack after changing any sign or billboard photo.
// The photo lists come from mobility/sign-art.js (LD_SRCS, SL_SRCS, NN_SRCS,
// SIG_AD_SRC): the three LIDO NACRE stills, the four Slush House photos, the
// Nightcall Dream Line photo and the Asphalt Aquarium FM dolphin photo.
// A 2D canvas that draws a file:// <img> is tainted, and WebGL refuses a
// tainted canvas as a texture, so file:// pages read these photos from the
// generated data URLs in assets/local-images.js instead of the image files.
// Run from anywhere: node tools/build-local-images.cjs
const fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..');
const EOL = String.fromCharCode(13, 10);
const art = fs.readFileSync(path.join(dir, 'mobility', 'sign-art.js'), 'utf8');
const keys = [
  ...[...art.matchAll(/const (?:LD_SRCS|SL_SRCS|NN_SRCS)=\[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(v => v[1])),
  ...[...art.matchAll(/const SIG_AD_SRC='([^']+)'/g)].map(m => m[1])
];
if (!keys.length) throw new Error('no sign photo lists found in mobility/sign-art.js');
const mime = { '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const map = {};
for (const key of keys) {
  const file = path.join(dir, key);
  if (!fs.existsSync(file)) throw new Error('missing image file ' + key);
  const type = mime[path.extname(key).toLowerCase()];
  if (!type) throw new Error('unknown image type ' + key);
  map[key] = 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
}
const text = '// Generated local-file image pack for NacreSignArt (file:// only).' + EOL + 'window.__COONGLOVE_LOCAL_IMAGES__=' + JSON.stringify(map) + ';' + EOL;
fs.writeFileSync(path.join(dir, 'assets', 'local-images.js'), text);
console.log('wrote assets/local-images.js:', keys.length, 'files,', text.length, 'chars');
