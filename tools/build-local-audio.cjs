// Rebuild assets/local-audio.js (the file:// audio pack) after changing any
// Coastal Symphony stem, skatepark track or the UFO board sample.
// Run from anywhere: node tools/build-local-audio.cjs
const fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..');
const keys = [];
for (const name of fs.readdirSync(path.join(dir, 'assets', 'coastal')).filter(n => n.endsWith('.wav')).sort()) keys.push('assets/coastal/' + name);
for (const name of fs.readdirSync(path.join(dir, 'assets', 'skatepark')).filter(n => n.endsWith('.mp3')).sort()) keys.push('assets/skatepark/' + name);
for (const name of fs.readdirSync(path.join(dir, 'assets', 'audio')).filter(n => n.endsWith('.mp3')).sort()) keys.push('assets/audio/' + name);
const map = {};
for (const key of keys) {
  const file = path.join(dir, key);
  if (!fs.existsSync(file)) throw new Error('missing audio file ' + key);
  map[key] = fs.readFileSync(file).toString('base64');
}
const out = '// Generated local-file audio pack for TuesdayLocalAudio (file:// only).\r\nwindow.__COONGLOVE_LOCAL_AUDIO__=' + JSON.stringify(map) + ';\r\n';
fs.writeFileSync(path.join(dir, 'assets', 'local-audio.js'), out);
console.log('wrote assets/local-audio.js:', keys.length, 'files,', out.length, 'chars');
