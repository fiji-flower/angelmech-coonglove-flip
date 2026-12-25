// Rebuild the file:// audio packs after changing any Coastal Symphony stem,
// skatepark track, EchoDDT track or the UFO board sample.
// Run from anywhere: node tools/build-local-audio.cjs
const fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..');
const EOL = String.fromCharCode(13, 10);
const list = (sub, ext) => fs.readdirSync(path.join(dir, 'assets', sub)).filter(n => n.endsWith(ext)).sort().map(n => 'assets/' + sub + '/' + n);
function pack(keys, globalName, out, header) {
  const map = {};
  for (const key of keys) {
    const file = path.join(dir, key);
    if (!fs.existsSync(file)) throw new Error('missing audio file ' + key);
    map[key] = fs.readFileSync(file).toString('base64');
  }
  const text = header + 'window.' + globalName + '=' + JSON.stringify(map) + ';' + EOL;
  fs.writeFileSync(path.join(dir, 'assets', out), text);
  console.log('wrote assets/' + out + ':', keys.length, 'files,', text.length, 'chars');
}
// Main pack: loaded at the first audio read.
pack([].concat(list('coastal', '.wav'), list('skatepark', '.mp3'), list('audio', '.mp3')), '__COONGLOVE_LOCAL_AUDIO__', 'local-audio.js',
  '// Generated local-file audio pack for TuesdayLocalAudio (file:// only).' + EOL);
// EchoDDT pack (24 Dec 2026): the ten TV stack hologram tracks. It is a separate
// script so the Aquarium station never parses the extra base64; local-audio-loader.js
// injects it only when an assets/echo-ddt/ key is read.
pack(list('echo-ddt', '.mp3'), '__COONGLOVE_ECHO_AUDIO__', 'local-audio-echo.js',
  '// Generated local-file EchoDDT audio pack for TuesdayLocalAudio (file:// only).' + EOL);
