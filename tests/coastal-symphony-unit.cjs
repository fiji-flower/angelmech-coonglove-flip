/* Source-level tests for the Coastal Symphony recorded-stem transport, zones,
   glass debounce, clock alignment, rail/latch asset content and natural tails.
   Uses a minimal synchronous Web Audio mock and the real WAV assets; this is
   not a listening or browser claim. */
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const dir = path.resolve(__dirname, '..');
const assets = path.join(dir, 'assets', 'coastal');
let hidden = false, timerFn = null, now = 0;
const param = (v = 0) => ({ value: v, setValueAtTime(x) { this.value = x; return this; }, exponentialRampToValueAtTime(x) { this.value = x; return this; }, linearRampToValueAtTime(x) { this.value = x; return this; }, setTargetAtTime(x) { this.value = x; return this; }, cancelScheduledValues() { return this; } });
const started = [], stopped = [];
class Node {
  constructor(kind) { this.kind = kind; this.targets = []; this.gain = param(1); this.frequency = param(440); this.detune = param(0); this.Q = param(1); this.pan = param(0); this.loop = false; this.buffer = null; this.type = 'sine'; this.onended = null; }
  connect(target) { this.targets.push(target); return target; }
  disconnect() { this.disconnected = true; this.targets = []; }
  start(when, offset) {
    this.startedAt = when === undefined ? now : when; this.startOffset = offset;
    started.push({ node: this, kind: this.kind, when: this.startedAt, offset, buffer: this.buffer?.name || null, loop: this.loop });
  }
  stop(when) { this.stopAt = when === undefined ? now : when; stopped.push({ node: this, when: this.stopAt }); }
}
const ctx = {
  sampleRate: 24000, get currentTime() { return now; }, state: 'running', destination: new Node('out'),
  createGain: () => new Node('gain'), createOscillator: () => new Node('osc'), createStereoPanner: () => new Node('panner'),
  createBiquadFilter: () => new Node('filter'), createBufferSource: () => new Node('buffer'),
  createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
  decodeAudioData: (data, ok, bad) => setImmediate(() => {
    try {
      const dv = new DataView(data);
      const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
      // The skatepark tracks are MP3s; the passage stems stay WAV.
      if (/\.mp3$/.test(data.__name || '')) { ok({ name: data.__name || '', duration: /thorn/.test(data.__name || '') ? 114.3 : /pirate/.test(data.__name || '') ? 50.2 : /illegal/.test(data.__name || '') ? 168.05 : 144, sampleRate: 44100, channels: 2 }); return; }
      if (magic !== 'RIFF') throw new Error('not a WAV or MP3 file');
      const sr = dv.getUint32(24, true), ch = dv.getUint16(22, true), bits = dv.getUint16(34, true);
      ok({ name: data.__name || '', duration: (dv.byteLength - 44) / (sr * ch * (bits / 8)), sampleRate: sr, channels: ch });
    } catch (e) { bad(e); }
  })
};
global.window = global;
global.document = { get hidden() { return hidden; } };
global.setInterval = fn => { timerFn = fn; return 1; };
global.clearInterval = () => {};
const fetched = [];
global.fetch = async url => {
  fetched.push(String(url));
  const name = String(url).split('/').pop(), file = String(url).includes('/skatepark/') ? path.join(dir, 'assets', 'skatepark', name) : String(url).includes('/echo-ddt/') ? path.join(dir, 'assets', 'echo-ddt', name) : path.join(assets, name);
  if (!fs.existsSync(file)) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
  const buf = fs.readFileSync(file), ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  ab.__name = name;
  return { ok: true, status: 200, arrayBuffer: async () => ab };
};
vm.runInThisContext(fs.readFileSync(path.join(dir, 'coastal-symphony.js'), 'utf8'), { filename: 'coastal-symphony.js' });
const C = TuesdayCoastal;
const flush = () => new Promise(resolve => setImmediate(resolve));

function readWav(file) {
  const buf = fs.readFileSync(file), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  assert.equal(magic, 'RIFF', path.basename(file) + ' is RIFF');
  const ch = dv.getUint16(22, true), sr = dv.getUint32(24, true), bits = dv.getUint16(34, true), frames = (dv.byteLength - 44) / (ch * (bits / 8));
  const pcm = new Float32Array(frames * ch);
  for (let i = 0; i < pcm.length; i++) pcm[i] = buf.readInt16LE(44 + i * 2) / 32768;
  return { ch, sr, bits, frames, pcm };
}
const windowStats = (w, a, b) => {
  let sum = 0, peak = 0, n = 0;
  const i0 = Math.floor(a * w.sr), i1 = Math.min(w.frames, Math.floor(b * w.sr));
  for (let i = i0; i < i1; i++) for (let c = 0; c < w.ch; c++) { const v = w.pcm[i * w.ch + c]; sum += v * v; peak = Math.max(peak, Math.abs(v)); n++; }
  return { rms: Math.sqrt(sum / Math.max(1, n)), peak };
};

(async () => {
  // 1. Canonical score times and intervals.
  assert.deepEqual(C.SCORE.taps, [18.00, 18.45, 19.35]);
  assert.deepEqual(C.SCORE.railTones, [25.50, 26.80, 28.30]);
  assert.deepEqual(C.SCORE.latch, [39.90, 40.35, 41.25]);
  assert.deepEqual(C.SCORE.glass, [62.00, 62.45, 63.35]);
  for (const key of ['taps', 'latch', 'glass']) { const t = C.SCORE[key]; assert(Math.abs((t[1] - t[0]) - .45) < 1e-9 && Math.abs((t[2] - t[1]) - .90) < 1e-9, key + ' intervals'); }
  console.log('PASS canonical 72 s score: taps, three rail tones, latch motif and glass melody with 0.45 / 0.90 s intervals');

  // 1b. Recorded stem assets: six passage loops (music + surf) and one glass phrase.
  for (let p = 0; p < 6; p++) {
    for (const kind of ['music', 'surf']) {
      const file = path.join(assets, `passage-${p}-${kind}.wav`), w = readWav(file), s = windowStats(w, 0, 12);
      assert.equal(w.sr, 24000); assert.equal(w.ch, 2); assert.equal(w.bits, 16);
      assert(Math.abs(w.frames / w.sr - 12) < 1e-6, `passage ${p} ${kind} is 12 s`);
      assert(s.peak > .05 && s.peak < .98, `passage ${p} ${kind} level ${s.peak.toFixed(3)}`);
      assert(Math.abs(w.pcm[0]) < .01 && Math.abs(w.pcm[w.pcm.length - 1]) < .01, `passage ${p} ${kind} loops without a click`);
    }
  }
  for (const p of [1, 2, 3]) {
    const w = readWav(path.join(assets, `passage-${p}-music.wav`));
    assert(windowStats(w, 0, 12).rms > .08, `passage ${p} music near speech level`);
  }
  // Rail & latch content sits in the real passage loops at the score marks.
  const railPass = readWav(path.join(assets, 'passage-2-music.wav'));
  for (const [a, b] of [[1.5, 4.4], [7.35, 8.1]]) assert(windowStats(railPass, a, b).peak > .2, `Silver Frames rail/latch energy ${a}-${b} s`);
  const tapsPass = readWav(path.join(assets, 'passage-1-music.wav'));
  assert(windowStats(tapsPass, 5.9, 7.9).peak > .3, 'Open Quay handrail taps present');
  const motifPass = readWav(path.join(assets, 'passage-3-music.wav'));
  assert(windowStats(motifPass, 3.9, 5.5).peak > .25, 'Offshore Voices latch motif present');
  const glassPhrase = readWav(path.join(assets, 'glass-phrase.wav')), gpAll = windowStats(glassPhrase, 0, 10);
  assert.equal(glassPhrase.sr, 24000); assert.equal(glassPhrase.ch, 2);
  assert(Math.abs(glassPhrase.frames / glassPhrase.sr - 10) < 1e-6, 'glass phrase is 10 s (62-72 s of the score)');
  assert(gpAll.rms > .08 && gpAll.peak < .98, 'glass phrase near speech level');
  assert(windowStats(glassPhrase, 0, 3.5).rms > .08, 'glass chord A/E/higher A is present');
  assert(windowStats(glassPhrase, 9.7, 10).peak < .02, 'glass phrase tail fades out cleanly');
  // Rail & latch continuation (the same 36-48 s stem slice as Offshore Voices).
  const railContinue = readWav(path.join(assets, 'rail-continue.wav')), rcAll = windowStats(railContinue, 0, 12);
  assert.equal(railContinue.sr, 24000); assert.equal(railContinue.ch, 2);
  assert(Math.abs(railContinue.frames / railContinue.sr - 12) < 1e-6, 'rail continuation is 12 s');
  assert(rcAll.peak > .2 && rcAll.peak < .98, 'rail continuation level ' + rcAll.peak.toFixed(3));
  assert(Math.abs(railContinue.pcm[0]) < .01 && Math.abs(railContinue.pcm[railContinue.pcm.length - 1]) < .01, 'rail continuation loops without a click');
  for (const off of [3.9, 4.35, 5.25]) assert(windowStats(railContinue, off, off + .4).peak > .2, 'latch motif at bar offset ' + off);
  // Real Arcade stem loop for the arcade room (18 s including its natural tail).
  const arcadeLoop = readWav(path.join(assets, 'arcade-loop.wav')), arAll = windowStats(arcadeLoop, 0, 18);
  assert.equal(arcadeLoop.sr, 24000); assert.equal(arcadeLoop.ch, 2);
  assert(Math.abs(arcadeLoop.frames / arcadeLoop.sr - 18) < 1e-6, 'arcade loop is 18 s');
  assert(arAll.rms > .03 && arAll.peak > .3 && arAll.peak < .98, 'arcade loop level ' + arAll.peak.toFixed(3));
  assert(Math.abs(arcadeLoop.pcm[0]) < .01 && Math.abs(arcadeLoop.pcm[arcadeLoop.pcm.length - 1]) < .01, 'arcade loop starts and ends clean');
  // Recorded rail & latch motif cue for the rhythm game pauses (39.90-43.35 s).
  const latchCueWav = readWav(path.join(assets, 'latch-cue.wav')), lcLen = latchCueWav.frames / latchCueWav.sr;
  assert.equal(latchCueWav.sr, 24000); assert.equal(latchCueWav.ch, 2);
  assert(Math.abs(lcLen - 3.45) < .01, 'latch cue is the 3.45 s motif');
  assert(windowStats(latchCueWav, 0, lcLen).peak > .2 && windowStats(latchCueWav, 0, lcLen).peak < .98);
  for (const off of [0, .45, 1.35]) assert(windowStats(latchCueWav, off, off + .1).peak > .2, 'latch cue hit at ' + off + ' s');
  assert(Math.abs(latchCueWav.pcm[latchCueWav.pcm.length - 1]) < .01, 'latch cue fades out');
  // Skatepark tracklist: Thorn Theory (Sugarbyte Mix — Intercept), 114.3 s 320 kb/s 44.1 kHz stereo MP3, the After Dark placeholder (PFL-001-AD01, 144 s) and its rebuild kit, plus Illegal Frequencies (Sugarbyte Arrangement), 168 s 320 kb/s 44.1 kHz stereo MP3 encoded from the owner's WAV.
  const thornFile = path.join(dir, 'assets', 'skatepark', 'thorn-theory-sugarbyte-intercept.mp3'), thornStat = fs.statSync(thornFile), thornBuf = fs.readFileSync(thornFile);
  assert(thornStat.size > 3000000 && thornStat.size < 6000000, 'skatepark Thorn Theory MP3 present (' + thornStat.size + ' bytes)');
  const thornHead = thornBuf.subarray(0, 200), thornSync = thornHead.indexOf(Buffer.from([0xFF, 0xFB]));
  assert.equal(thornBuf.toString('ascii', 0, 3), 'ID3', 'Thorn Theory MP3 has an ID3 tag');
  assert(thornSync >= 0 && thornHead[thornSync + 2] === 0xE0 && (thornHead[thornSync + 3] >> 6) === 0, 'Thorn Theory MP3 is 44100 Hz 320 kb/s stereo (' + thornSync + ')');
  assert(thornBuf.toString('utf8', 0, 200).includes('Thorn Theory'), 'Thorn Theory title tag');
  const skateFile = path.join(dir, 'assets', 'skatepark', 'the-aquarium-after-dark.mp3'), skateStat = fs.statSync(skateFile);
  assert(skateStat.size > 1500000 && skateStat.size < 6000000, 'skatepark After Dark MP3 present (' + skateStat.size + ' bytes)');
  const illegalFile = path.join(dir, 'assets', 'skatepark', 'illegal-frequencies-sugarbyte-arrangement.mp3'), illegalStat = fs.statSync(illegalFile), illegalBuf = fs.readFileSync(illegalFile);
  assert(illegalStat.size > 6000000 && illegalStat.size < 8000000, 'skatepark Illegal Frequencies MP3 present (' + illegalStat.size + ' bytes)');
  const illegalHead = illegalBuf.subarray(0, 200), illegalSync = illegalHead.indexOf(Buffer.from([0xFF, 0xFB]));
  assert.equal(illegalBuf.toString('ascii', 0, 3), 'ID3', 'Illegal Frequencies MP3 has an ID3 tag');
  assert(illegalSync >= 0 && illegalHead[illegalSync + 2] === 0xE0 && (illegalHead[illegalSync + 3] >> 6) === 0, 'Illegal Frequencies MP3 is 44100 Hz 320 kb/s stereo (' + illegalSync + ')');
  assert(illegalBuf.toString('utf8', 0, 200).includes('Illegal Frequencies'), 'Illegal Frequencies title tag');
  // Station identity between tracks: owner-supplied Pirate Frequency FM MP3 (256 kb/s, 44.1 kHz stereo).
  const identFile = path.join(dir, 'assets', 'skatepark', 'pirate-frequency-fm-station-identity-audition-fm-clear-repeat.mp3'), identStat = fs.statSync(identFile), identBuf = fs.readFileSync(identFile);
  assert(identStat.size > 1000000 && identStat.size < 3000000, 'skatepark station identity MP3 present (' + identStat.size + ' bytes)');
  const identHead = identBuf.subarray(0, 200), identSync = identHead.indexOf(Buffer.from([0xFF, 0xFB]));
  assert.equal(identBuf.toString('ascii', 0, 3), 'ID3', 'station identity MP3 has an ID3 tag');
  assert(identSync >= 0 && identHead[identSync + 2] === 0xD0 && (identHead[identSync + 3] >> 6) === 0, 'station identity MP3 is 44100 Hz 256 kb/s stereo (' + identSync + ')');
  assert(identBuf.toString('utf8', 0, 200).includes('Pirate Frequency FM'), 'station identity title tag');
  for (const kit of ['README.md', 'render-after-dark.cjs', 'PFL-001-engine.cjs', 'PFL-001-asphalt-aquarium.patch.json', 'After-Dark-Arrangement-Parameters.json']) assert(fs.existsSync(path.join(dir, 'assets', 'skatepark', 'source', kit)), 'skatepark source kit ' + kit);
  console.log('PASS recorded stems: six 12 s passage loops (music and surf), real rail/latch/taps in passages, rail continuation loop, 10 s glass phrase, 18 s arcade loop, latch cue');

  // 2. Spatial zones along the coast walk.
  const near = (w, i) => assert(w[i] > .85 && w.reduce((a, b) => a + b, 0) > .85, `zone ${i}: ${w}`);
  const door = C.zonesFor({ room: 'quay', x: 2.83, z: -4 }); near(door, 0); assert.equal(door[5], 0);
  const deck = C.zonesFor({ room: 'quay', x: 6, z: 13.71 }); near(deck, 1);
  const frames = C.zonesFor({ room: 'quay', x: 20, z: 13.71 }); near(frames, 2);
  const offshore = C.zonesFor({ room: 'quay', x: 38, z: 13.71 }); near(offshore, 3);
  const tide = C.zonesFor({ room: 'quay', x: 49.44, z: 19 }); assert(tide[3] > .85, 'Tide Head keeps strongest harps ' + tide);
  const headland = C.zonesFor({ room: 'quay', x: 53, z: 23.2 }); assert(headland[4] > .5, 'Behind the Headland ' + headland);
  const approach = C.zonesFor({ room: 'quay', x: 56, z: 21 }); near(approach, 5);
  const inside = C.zonesFor({ room: 'coonglove', x: 62, z: 21 }); assert.deepEqual(inside, [0, 0, 0, 0, 0, 1]);
  assert.deepEqual(C.zonesFor({ room: 'shop', x: 2, z: -4 }), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(C.zonesFor({ room: 'quay', x: -100, z: -100 }), [0, 0, 0, 0, 0, 0]);
  // The whole quay, the eastern pier and the wide ride strip keep the symphony.
  for (const [x, z] of [[25.2, -13.75], [30, -10], [38, 30], [49, 36.74], [51.35, 24], [60, 20]]) {
    const w = C.zonesFor({ room: 'quay', x, z });
    assert(Math.abs(w.reduce((a, b) => a + b, 0) - 1) < .06, `quay/pier coverage at ${x},${z}: ${w}`);
  }
  // The Freeride Pier (skatepark) plays no Coastal Symphony passages: it has its own tracklist.
  const pier = C.zonesFor({ room: 'freeride', x: 0, z: 0 });
  assert.deepEqual(pier, [0, 0, 0, 0, 0, 0], 'freeride pier (skatepark) asks for no Symphony passages ' + pier);
  assert.equal(C.zonesFor(null).reduce((a, b) => a + b, 0), 0);
  for (const p of [[2.83, -4], [0, 0], [0, 13.71], [15, 13.71], [38, 13.71], [49.44, 19], [53, 23.2], [56, 21], [62, 21]]) {
    const w = C.zonesFor({ room: 'quay', x: p[0], z: p[1] });
    assert(Math.abs(w.reduce((a, b) => a + b, 0) - 1) < .06, `weights normalised at ${p}: ${w}`);
    assert(w.every(v => v >= 0 && v <= 1));
  }
  console.log('PASS position zones: arcade door, open quay, silver frames, offshore/Tide Head, behind headland, Coonglove & Glass, interior, off-route silence');

  // 3. Transport with the mock Web Audio context and real WAV assets.
  const root = new Node('out');
  C.attach(ctx, root); C.setLevels(.45, .62); C.setEnabled(true);
  for (let i = 0; i < 40 && !(C.debug().ready && C.debug().skateReady); i++) await flush();
  assert.equal(C.debug().ready, true, 'stem assets decoded: ' + C.debug().loadError);
  assert.equal(C.debug().skateReady, true, 'skatepark tracklist decoded');
  // Every stem must be requested under assets/coastal/ (ASSETS.map(loadBuffer) once
  // passed the array index as the "full path" flag and broke every stem after the first).
  const stemUrls = fetched.filter(u => /passage-\d|glass-phrase|rail-continue|arcade-loop|latch-cue/.test(u));
  assert.equal(stemUrls.length, 16, 'sixteen stem requests');
  for (const u of stemUrls) assert(u.startsWith('assets/coastal/'), 'stem URL keeps its folder: ' + u);
  assert(fetched.includes('assets/skatepark/thorn-theory-sugarbyte-intercept.mp3'), 'Thorn Theory uses its own folder path');
  assert(fetched.includes('assets/skatepark/the-aquarium-after-dark.mp3'), 'After Dark uses its own folder path');
  assert(fetched.includes('assets/skatepark/illegal-frequencies-sugarbyte-arrangement.mp3'), 'Illegal Frequencies uses its own folder path');
  assert(fetched.includes('assets/skatepark/pirate-frequency-fm-station-identity-audition-fm-clear-repeat.mp3'), 'station identity uses its own folder path');
  let d = C.debug();
  assert.equal(d.loopsRunning, true, 'passage loops start once stems are ready');
  const passageLoops = () => started.filter(s => s.loop && s.buffer && (s.buffer.startsWith('passage-') || s.buffer === 'rail-continue.wav'));
  const loopStarts = passageLoops();
  assert.equal(loopStarts.filter(s => s.buffer.startsWith('passage-')).length, 12, 'six music and six surf passage loops');
  assert.equal(loopStarts.filter(s => s.buffer === 'rail-continue.wav').length, 1, 'Rail & latch continuation loop');
  const loopWhen = loopStarts[0].when, loopOffset = loopStarts[0].offset;
  for (const s of loopStarts) {
    assert(Math.abs(s.when - loopWhen) < 1e-9 && Math.abs(s.offset - loopOffset) < 1e-9, 'all loops share the phrase clock');
    assert(Math.abs(s.offset - ((loopWhen % 12) + 12) % 12) < 1e-9, 'loop offset matches bar phase');
  }
  const arcadeLoops = () => started.filter(s => s.loop && s.buffer === 'arcade-loop.wav');
  assert.equal(arcadeLoops().length, 1, 'Arcade loop source');
  const firstArcade = arcadeLoops()[0];
  assert(Math.abs(firstArcade.offset - (((firstArcade.when % 18) + 18) % 18)) < 1e-9, 'Arcade loop starts on its own phase');
  // Skatepark tracklist: Thorn Theory -> identity -> After Dark -> identity -> Illegal Frequencies -> identity -> Thorn Theory.
  const identName = 'pirate-frequency-fm-station-identity-audition-fm-clear-repeat.mp3', illegalName = 'illegal-frequencies-sugarbyte-arrangement.mp3';
  const skateTracks = () => started.filter(s => s.kind === 'buffer' && (s.buffer === 'thorn-theory-sugarbyte-intercept.mp3' || s.buffer === 'the-aquarium-after-dark.mp3' || s.buffer === illegalName || s.buffer === identName));
  assert.equal(skateTracks().length, 0, 'park transport sleeps while outside the park');
  C.setListener({room:'freeride',x:0,z:0});now+=.12;timerFn();
  assert.equal(skateTracks().length, 1, 'one skatepark track source at a time: ' + JSON.stringify(skateTracks().map(s => s.buffer)));
  assert.equal(skateTracks()[0].buffer, 'thorn-theory-sugarbyte-intercept.mp3', 'the skatepark tracklist starts with Thorn Theory');
  assert.equal(skateTracks()[0].offset, 0, 'the first skatepark track starts at its beginning');
  assert.equal(skateTracks()[0].loop, false, 'each track ends so the next one can start');
  assert.equal(C.debug().skateIdentReady, true, 'station identity decoded');
  const skateLevel = skateTracks()[0].node.targets[0];
  assert.equal(skateLevel.kind, 'gain', 'the track feeds its level node');
  assert(Math.abs(skateLevel.gain.value - (.40 / .7)) < 1e-9, 'Thorn Theory gain .40 rides on a .7 layer (' + skateLevel.gain.value.toFixed(3) + ')');
  assert.equal(skateLevel.targets[0].kind, 'gain', 'the track level node feeds the skatepark layer');
  const skateLayerNode = skateLevel.targets[0];
  assert.equal(C.debug().skateTrack, 'Thorn Theory (Sugarbyte Mix — Intercept)', 'debug names the current track');
  skateTracks()[0].node.onended(); // natural end of Thorn Theory
  assert.equal(skateTracks().length, 2, 'station identity starts when Thorn Theory ends');
  assert.equal(skateTracks()[1].buffer, identName, 'the interlude is the Pirate Frequency FM identity');
  assert.equal(skateTracks()[1].offset, 0, 'the identity starts at its beginning');
  assert.equal(skateTracks()[1].loop, false, 'the identity ends so the next track can start');
  assert.equal(skateTracks()[1].node.targets[0].targets[0], skateLayerNode, 'the identity feeds the same skatepark layer');
  assert(Math.abs(skateTracks()[1].node.targets[0].gain.value - (.56 / .7)) < 1e-9, 'identity gain .56 rides on the .7 layer');
  assert.equal(C.debug().skateTrack, 'Pirate Frequency FM — Station Identity', 'debug names the identity');
  skateTracks()[1].node.onended(); // natural end of the identity
  assert.equal(skateTracks().length, 3, 'After Dark starts when the identity ends');
  assert.equal(skateTracks()[2].buffer, 'the-aquarium-after-dark.mp3', 'the second track is After Dark');
  assert.equal(skateTracks()[2].offset, 0, 'After Dark starts at its beginning');
  assert.equal(skateTracks()[2].loop, false, 'After Dark also advances the list');
  assert.equal(skateTracks()[2].node.targets[0].targets[0], skateLayerNode, 'all tracks feed the same skatepark layer');
  assert(Math.abs(skateTracks()[2].node.targets[0].gain.value - 1) < 1e-9, 'After Dark gain .7 rides on the .7 layer');
  assert.equal(C.debug().skateTrack, 'The Aquarium After Dark');
  skateTracks()[2].node.onended(); // natural end of After Dark
  assert.equal(skateTracks().length, 4, 'station identity plays again after After Dark');
  assert.equal(skateTracks()[3].buffer, identName, 'the interlude repeats between tracks');
  assert.equal(skateTracks()[3].loop, false, 'the second identity ends too');
  skateTracks()[3].node.onended(); // natural end of the second identity
  assert.equal(skateTracks().length, 5, 'Illegal Frequencies starts when the second identity ends');
  assert.equal(skateTracks()[4].buffer, illegalName, 'the third track is Illegal Frequencies');
  assert.equal(skateTracks()[4].offset, 0, 'Illegal Frequencies starts at its beginning');
  assert.equal(skateTracks()[4].loop, false, 'Illegal Frequencies also advances the list');
  assert.equal(skateTracks()[4].node.targets[0].targets[0], skateLayerNode, 'Illegal Frequencies feeds the same skatepark layer');
  assert(Math.abs(skateTracks()[4].node.targets[0].gain.value - (.36 / .7)) < 1e-9, 'Illegal Frequencies gain .36 rides on the .7 layer');
  assert.equal(C.debug().skateTrack, 'Illegal Frequencies (Sugarbyte Arrangement)', 'debug names Illegal Frequencies');
  skateTracks()[4].node.onended(); // natural end of Illegal Frequencies
  assert.equal(skateTracks().length, 6, 'station identity plays again after Illegal Frequencies');
  assert.equal(skateTracks()[5].buffer, identName, 'the third identity follows Illegal Frequencies');
  assert.equal(skateTracks()[5].loop, false, 'the third identity ends too');
  skateTracks()[5].node.onended(); // natural end of the third identity
  assert.equal(skateTracks().length, 7, 'the tracklist loops back after the third identity');
  assert.equal(skateTracks()[6].buffer, 'thorn-theory-sugarbyte-intercept.mp3', 'the tracklist loops to its first track');
  assert.equal(skateTracks()[6].node.targets[0].targets[0], skateLayerNode, 'the looped track feeds the same skatepark layer');
  assert.equal(C.debug().skateTrack, 'Thorn Theory (Sugarbyte Mix — Intercept)');
  const advance = sec => { const steps = Math.max(1, Math.round(sec / .05)); for (let i = 0; i < steps; i++) { now += .05; timerFn(); } };
  const waitPhase = phase => { const target = Math.floor(now / 12) * 12 + phase; advance((target > now + 1e-6 ? target : target + 12) - now); };
  C.setListener({ room: 'quay', x: 20, z: 13.8 }); // silver frames
  assert.equal(C.debug().zones[2], 1);
  advance(13); // bar 0: rails at 1.5/2.8/4.3 and latch at 7.4/7.85
  d = C.debug();
  assert.equal(d.counts.rail, 3, 'three struck rail tones per passage ' + JSON.stringify(d.counts));
  assert.equal(d.counts.latch, 2, 'latch enters beside first long pipe');
  assert.equal(d.counts.glassPhrase, 0);
  const activeLayers = loopStarts.map(s => s.node.targets[0]).filter(g => g.gain.value > .95);
  assert.equal(activeLayers.length, 2, 'only Silver Frames music and surf layers are open');
  assert(C.debug().railGain < .05, 'Rail & latch continuation is closed in Silver Frames');
  // 4. Offshore voices: returning latch motif (three marks per bar), no glass.
  C.setListener({ room: 'quay', x: 38, z: 13.71 });
  advance(12.5);
  d = C.debug();
  assert.equal(d.counts.latch, 5, 'latch motif returns three times in Offshore Voices ' + d.counts.latch);
  assert.equal(d.counts.glassPhrase, 0);
  // 5. Glass melody aligns to the shared phrase clock (62.00 / 62.45 / 63.35 = bar
  // offsets 2.00 / 2.45 / 3.35) and stays debounced for the whole approach episode.
  waitPhase(.10);
  const base1 = Math.floor(now / 12) * 12 + 2.00;
  C.setListener({ room: 'coonglove', x: 62, z: 21 });
  advance(.5);
  d = C.debug();
  assert.equal(d.glassPending, true, 'glass phrase waits for the shared clock slot');
  assert.equal(d.counts.glassPhrase, 0, 'no glass phrase before its clock slot');
  assert(Math.abs(d.glassBase - base1) < 1e-6, `next slot is bar offset 2.00 (${d.glassBase} vs ${base1})`);
  advance(1.7); // crosses the 2.00 slot (scheduler looks 0.42 s ahead)
  assert.equal(C.debug().counts.glassPhrase, 1, 'glass phrase plays at the aligned slot');
  assert.equal(C.debug().counts.glass, 3, 'A, E and higher A');
  const glassStarts = () => started.filter(s => s.buffer === 'glass-phrase.wav');
  let gs = glassStarts();
  assert.equal(gs.length, 1, 'one glass phrase voice');
  assert(Math.abs(gs[0].offset - 0) < 1e-9, 'glass phrase starts at 62.00 s of the score');
  assert.equal(C.debug().glassArmed, false);
  advance(13);
  assert.equal(C.debug().counts.glassPhrase, 1, 'no repeat while still inside');
  // Leaving the shop vicinity re-arms the phrase.
  C.setListener({ room: 'quay', x: 49.44, z: 18 });
  advance(8);
  assert.equal(C.debug().glassArmed, true, 're-arms after leaving the shop vicinity');
  waitPhase(.10);
  const base2 = Math.floor(now / 12) * 12 + 2.00;
  C.setListener({ room: 'coonglove', x: 62, z: 21 });
  advance(.5);
  assert.equal(C.debug().glassPending, true);
  assert.equal(C.debug().counts.glassPhrase, 1);
  advance(3.2);
  assert.equal(C.debug().counts.glassPhrase, 2, 'second approach episode plays once');
  gs = glassStarts();
  assert.equal(gs.length, 2);
  assert(Math.abs(gs[1].when - base2) < 1e-6, 'glass phrase starts on the shared clock');
  assert.equal(gs[1].offset, 0);
  // 6. A ringing glass phrase stays on the persistent tail bus after Fiji walks away.
  const glassNode = gs[1].node;
  C.setListener({ room: 'shop', x: 2, z: -4 });
  advance(3);
  d = C.debug();
  assert.equal(d.weights[5], 0, 'glasshouse layer closed after walking away');
  assert.equal(d.glassPlaying, true, 'glass phrase keeps ringing after Fiji walks away');
  assert(!stopped.some(s => s.node === glassNode), 'glass voice is not stopped by the fading layer');
  const paths = [];
  (function walk(node, gains) {
    if (node === root) { paths.push(gains); return; }
    const next = node.kind === 'gain' ? [...gains, node.gain.value] : gains;
    for (const t of node.targets || []) walk(t, next);
  })(glassNode, []);
  assert(paths.length > 0, 'glass phrase reaches the output');
  for (const gains of paths) {
    assert.equal(gains.length, 3, 'voice gain -> tail bus -> music out: ' + gains.join(', '));
    assert(Math.abs(gains[0] - 1) < 1e-6, 'voice gain stays open');
    assert(Math.abs(gains[1] - 1) < 1e-6, 'ringing phrase uses the persistent tail bus, not a faded passage gain');
    assert(gains[2] > 1, 'master music output level applied');
  }
  // Leaving before the aligned slot cancels the pending phrase and re-arms it.
  C.setListener({ room: 'quay', x: 49.44, z: 18 });
  advance(8);
  waitPhase(.10);
  C.setListener({ room: 'coonglove', x: 62, z: 21 });
  advance(.5);
  assert.equal(C.debug().glassPending, true);
  C.setListener({ room: 'quay', x: 49.44, z: 18 });
  advance(8);
  d = C.debug();
  assert.equal(d.glassPending, false, 'pending phrase cancels when Fiji leaves');
  assert.equal(d.glassArmed, true, 'pending phrase re-arms after cancel');
  assert.equal(d.counts.glassPhrase, 2, 'cancelled approach does not count as played');
  // 7. Arcade interior releases the coast layers.
  C.setListener({ room: 'shop', x: 2, z: -4 });
  advance(4);
  assert.equal(C.debug().weights.reduce((a, b) => a + b, 0), 0, 'coast layers released in the arcade');
  // 8. Mute stops the loops; no replay backlog when re-enabled. Hidden tab stops too.
  C.setListener({ room: 'quay', x: 38, z: 13.71 });
  advance(1);
  C.setEnabled(false);
  assert.equal(C.debug().loopsRunning, false, 'mute stops passage loops');
  assert(C.debug().loopNodes === 0);
  const before = JSON.stringify(C.debug().counts), loopsBefore = passageLoops().length;
  advance(15);
  assert.equal(JSON.stringify(C.debug().counts), before, 'muted scheduler silent');
  assert.equal(passageLoops().length, loopsBefore, 'muted tab starts no loops');
  C.setEnabled(true);
  advance(.25);
  d = C.debug();
  assert.equal(d.loopsRunning, true, 'unmute restarts passage loops');
  const restarted = passageLoops().slice(loopsBefore);
  assert.equal(restarted.length, 13, 'twelve passage loops plus the Rail & latch continuation');
  assert.equal(arcadeLoops().length, 2, 'Arcade loop restarts on unmute');
  for (const s of restarted) assert(Math.abs(s.offset - ((s.when % 12) + 12) % 12) < 1e-9, 'restarted loops return to the shared clock phase');
  hidden = true;
  advance(.25);
  assert.equal(C.debug().loopsRunning, false, 'hidden tab stops passage loops');
  const hiddenBefore = JSON.stringify(C.debug().counts);
  advance(5);
  assert.equal(JSON.stringify(C.debug().counts), hiddenBefore, 'hidden tab scheduler silent');
  hidden = false;
  advance(.25);
  assert.equal(C.debug().loopsRunning, true, 'visible tab resumes passage loops');
  // 9. Rail & latch continues through Behind the Headland and the glasshouse
  // approach (where Fiji talks to the Jelly Ghost), then releases inside the shop.
  C.setListener({ room: 'quay', x: 53, z: 23.2 }); advance(1.5);
  d = C.debug(); assert(d.weights[4] > .5, 'Behind the Headland is active');
  assert(d.railGoal > .9 && d.railGain > .85, 'Rail & latch continues in Behind the Headland (' + d.railGoal + ', ' + d.railGain + ')');
  C.setListener({ room: 'quay', x: 56, z: 21 }); advance(1.5);
  d = C.debug(); assert(d.weights[5] > .8, 'Coonglove & Glass approach is active');
  assert(d.railGoal > .9 && d.railGain > .85, 'Rail & latch continues at the glasshouse approach (' + d.railGoal + ', ' + d.railGain + ')');
  assert(d.surfCutoff > 2000, 'ocean stays open along the approach (' + d.surfCutoff + ' Hz)');
  C.setListener({ room: 'coonglove', x: 62, z: 21 }); advance(1);
  d = C.debug(); assert.equal(d.railGoal, 0); assert(d.railGain < .08, 'Rail & latch releases inside the shop');
  assert(d.surfCutoff < 500, 'ocean is muffled inside Coonglove & Glass (' + d.surfCutoff + ' Hz)');
  // 10. The real Arcade stem loops inside the arcade; recorded latch cue for the rhythm game.
  C.setListener({ room: 'shop', x: 2, z: -4 }); advance(1.2);
  d = C.debug(); assert(d.arcadeGain > .9, 'Arcade loop opens in the arcade (' + d.arcadeGain + ')');
  assert.equal(C.presence(), 1, 'coast presence reports the arcade loop so the legacy synth stays quiet');
  assert(arcadeLoops().slice(-1)[0].node.targets[0].gain.value > .9, 'Arcade loop source feeds its open layer');
  // The arcade loop keeps playing in the merch room and the listening lounge.
  C.setListener({ room: 'merch', x: 0, z: 0 }); advance(1.2);
  d = C.debug(); assert(d.arcadeGain > .9, 'Arcade loop stays open in the merch room (' + d.arcadeGain + ')');
  assert.equal(C.presence(), 1, 'merch room keeps the arcade score presence');
  C.setListener({ room: 'upstairs', x: 0, z: 0 }); advance(1.2);
  d = C.debug(); assert(d.arcadeGain > .9, 'Arcade loop stays open in the listening lounge (' + d.arcadeGain + ')');
  assert.equal(C.presence(), 1, 'listening lounge keeps the arcade score presence');
  C.setListener({ room: 'roof', x: 0, z: 0 }); advance(1.5);
  d = C.debug(); assert(d.arcadeGain < .1, 'Arcade loop closes on the rooftop (' + d.arcadeGain + ')');
  C.setListener({ room: 'quay', x: 20, z: 13.8 }); advance(1.5);
  d = C.debug(); assert(d.arcadeGain < .1, 'Arcade loop closes outside the arcade (' + d.arcadeGain + ')');
  const cueDest = new Node('gain'), cue = C.playLatchCue(now + 1.0, cueDest, .95);
  assert(cue && cue.src, 'playLatchCue returns a voice');
  const cueRec = started.filter(s => s.buffer === 'latch-cue.wav').pop();
  assert(cueRec && Math.abs(cueRec.when - (now + 1.0)) < 1e-6 && cueRec.offset === 0, 'latch cue scheduled at the requested time');
  assert.deepEqual(cue.src.targets, [cue.gain]); assert.deepEqual(cue.gain.targets, [cueDest]);
  // 11. Freeride Pier (skatepark): no Coastal Symphony passages, placeholder track only.
  C.setListener({ room: 'freeride', x: 0, z: 0 });
  advance(12); // the previous passage fades out over its 1.4 s release, then stays shut
  d = C.debug();
  assert.deepEqual(d.zones, [0, 0, 0, 0, 0, 0], 'skatepark asks for no Symphony passages');
  assert.equal(d.weights.reduce((a, b) => a + b, 0), 0, 'no Symphony passage layer opens at the skatepark');
  assert(d.railGain < .05 && d.arcadeGain < .05, 'no rail or arcade stem at the skatepark');
  assert(d.skateGain > .25, 'placeholder track opens at the skatepark (' + d.skateGain.toFixed(3) + ')');
  assert.equal(C.presence(), 1, 'placeholder holds the park so the legacy synth stays quiet');
  assert(skateTracks().slice(-1)[0].node.targets[0].targets[0].gain.value > .25, 'skatepark track source feeds its open layer');
  C.setListener({ room: 'quay', x: 20, z: 13.8 });
  advance(1.5);
  d = C.debug();
  assert(d.skateGain < .02, 'placeholder closes away from the skatepark (' + d.skateGain.toFixed(3) + ')');
  console.log('PASS skatepark: the Coastal Symphony is silent in freeride; the tracklist (Thorn Theory, station identity, After Dark, station identity, Illegal Frequencies, station identity, looping) opens only there');
  console.log('PASS recorded-stem transport: shared clock, rail/latch/taps counts, clock-aligned debounced glass phrase, tail bus, Jelly Ghost rail continuation, muffled indoor ocean, arcade loop, latch cue, arcade release, mute and hidden-tab pause');
  // 12. EchoDDT station (24 Dec 2026; shuffled 25 Dec 2026): YES on the Signalwave
  // TV stack hologram switches the park radio from Asphalt Aquarium FM to the ten
  // EchoDDT tracks, shuffled. Nothing else plays on the station: no station
  // identity and no aquarium track. Each cycle is a shuffled permutation of all
  // ten tracks, a new cycle never begins with the track that last started (also
  // when a missing file is tried at the end of a cycle), a missing file is
  // skipped, and one track is decoded at a time. Switching the station back to
  // "aquarium" resumes the interrupted Asphalt Aquarium FM track from its start.
  {
    const album = ['01-leather-fucking-pants', '02-baby-dont-you-miss-me', '03-lower-level', '04-hard-2-love-u', '05-a-million-reasons-to-cry', '06-life-will-always-suck-without-you-around', '07-idiotwave', '08-the-living-without-you-holiday', '09-ten-times-better', '10-as-perfect-as-a-locked-door'];
    const all = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    assert.equal(C.ECHO_TRACKS.length, 10, 'ten EchoDDT tracks');
    C.ECHO_TRACKS.forEach((t, i) => {
      assert.equal(t.file, 'assets/echo-ddt/' + album[i] + '.mp3', 'EchoDDT track ' + (i + 1) + ' is in album order in assets/echo-ddt');
      const file = path.join(dir, t.file), buf = fs.existsSync(file) ? fs.readFileSync(file) : null;
      assert(buf && buf.length > 6000000 && buf.length < 12000000, 'EchoDDT track ' + (i + 1) + ' MP3 ships (' + (buf ? buf.length : 0) + ' bytes)');
      assert.equal(buf.toString('latin1', 0, 3), 'ID3', 'EchoDDT track ' + (i + 1) + ' has an ID3 tag');
      const tag = buf.subarray(6, 10), tagEnd = 10 + ((tag[0] << 21) | (tag[1] << 14) | (tag[2] << 7) | tag[3]);
      assert.equal(buf[tagEnd], 0xFF, 'EchoDDT track ' + (i + 1) + ' has a frame sync after its ID3 tag');
      assert.equal(buf[tagEnd + 1] & 0xFE, 0xFA, 'EchoDDT track ' + (i + 1) + ' is MPEG1 Layer III');
      assert.equal((buf[tagEnd + 3] >> 6) & 3, 1, 'EchoDDT track ' + (i + 1) + ' is 48 kHz');
      assert.equal(buf[tagEnd + 2] >> 4, 14, 'EchoDDT track ' + (i + 1) + ' is 320 kb/s');
      assert(t.gain > .15 && t.gain < .45, 'EchoDDT track ' + (i + 1) + ' gain sits at park radio level (' + t.gain + ')');
    });
    const cover = path.join(dir, 'assets', 'echo-ddt', 'cover.js');
    assert(fs.existsSync(cover) && fs.readFileSync(cover, 'utf8').includes('window.ECHO_DDT_COVER="data:image/jpeg;base64,'), 'Skate Plex cover data URL ships with the EchoDDT assets');
    assert(!fetched.some(u => u.includes('/echo-ddt/')), 'EchoDDT assets are not requested before the station is chosen');
    const isEcho = name => album.some(a => a + '.mp3' === name);
    const echoStarts = () => started.filter(s => s.kind === 'buffer' && isEcho(s.buffer));
    const aquaEcho = () => started.filter(s => s.kind === 'buffer' && (s.buffer === 'thorn-theory-sugarbyte-intercept.mp3' || s.buffer === 'the-aquarium-after-dark.mp3' || s.buffer === illegalName || s.buffer === identName));
    const settle = async () => { for (let i = 0; i < 80 && C.debug().echoWant >= 0; i++) await flush(); for (let i = 0; i < 6; i++) await flush(); };
    const liveEcho = () => echoStarts().filter(s => !s.node.__stopped).length;
    const idxOf = s => album.indexOf(String(s.buffer || '').replace(/\.mp3$/, ''));
    const base = { echo: echoStarts().length, aqua: aquaEcho().length };
    C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'echoddt' } });
    assert.equal(C.debug().station, 'echoddt', 'the radio station follows state.mobility.station');
    await settle();
    let d = C.debug();
    assert.equal(d.echoShuffles, 1, 'a fresh EchoDDT switch starts one new shuffle');
    let order = d.echoOrder.slice();
    assert.deepEqual(order.slice().sort((a, b) => a - b), all, 'the shuffle order is a permutation of the ten tracks');
    let list = echoStarts();
    assert.equal(list.length - base.echo, 1, 'the EchoDDT station starts one track');
    assert.equal(idxOf(list[0]), order[0], 'the first track is the first track of the shuffled order');
    assert.equal(d.echoIndex, order[0], 'echoIndex names the shuffled track');
    assert.equal(list[0].offset, 0, 'the first shuffled track starts at its beginning');
    assert.equal(list[0].loop, false, 'each EchoDDT track ends so the next one can start');
    assert.equal(list[0].node.targets[0].kind, 'gain', 'the EchoDDT track feeds its level node');
    assert(Math.abs(list[0].node.targets[0].gain.value - (C.ECHO_TRACKS[order[0]].gain / .7)) < 1e-9, 'the shuffled track gain rides on the .7 layer');
    assert.equal(list[0].node.targets[0].targets[0], skateLayerNode, 'EchoDDT feeds the same skatepark layer');
    assert.equal(d.echoTrack, C.ECHO_TRACKS[order[0]].title, 'debug names the current EchoDDT track');
    assert.equal(d.echoReady, true, 'the current EchoDDT track is decoded');
    assert.equal(d.echoBufferIndex, order[0]);
    // Walk the rest of the first shuffled cycle: each track ends and the next track of the order starts.
    const cycle1 = [order[0]];
    for (let i = 1; i < 10; i++) {
      const cur = echoStarts().slice(-1)[0];
      cur.node.onended();
      assert.equal(C.debug().echoBufferIndex, -1, 'the finished EchoDDT buffer is dropped');
      assert.equal(C.debug().echoTrack, C.ECHO_TRACKS[order[i]].title, 'the next shuffled track is queued');
      await settle();
      list = echoStarts();
      assert.equal(list.length - base.echo, i + 1, 'shuffled track ' + (i + 1) + ' starts after shuffled track ' + i);
      assert.equal(idxOf(list[list.length - 1]), order[i], 'shuffled track ' + (i + 1) + ' is ' + album[order[i]]);
      assert.notEqual(order[i], order[i - 1], 'no track plays twice in a row inside the shuffle');
      assert.equal(list[list.length - 1].offset, 0, 'shuffled track ' + (i + 1) + ' starts at its beginning');
      assert.equal(list[list.length - 1].loop, false, 'shuffled track ' + (i + 1) + ' ends so the next one can start');
      assert.equal(list[list.length - 1].node.targets[0].targets[0], skateLayerNode, 'shuffled track ' + (i + 1) + ' feeds the same skatepark layer');
      assert(Math.abs(list[list.length - 1].node.targets[0].gain.value - (C.ECHO_TRACKS[order[i]].gain / .7)) < 1e-9, 'shuffled track ' + (i + 1) + ' gain rides on the .7 layer');
      assert.equal(C.debug().echoTrack, C.ECHO_TRACKS[order[i]].title, 'debug names shuffled track ' + (i + 1));
      assert.equal(C.debug().echoShuffles, 1, 'the shuffle does not reshuffle inside a cycle');
      cycle1.push(idxOf(list[list.length - 1]));
    }
    assert.equal(new Set(cycle1).size, 10, 'one EchoDDT cycle plays all ten tracks once');
    assert.equal(echoStarts().slice(base.echo).filter(s => idxOf(s) === order[0]).length, 1, 'no shuffled track repeats inside the first cycle');
    assert.equal(aquaEcho().length - base.aqua, 0, 'no Aquarium FM track or station identity plays on the EchoDDT station');
    assert.equal(liveEcho(), 1, 'one EchoDDT voice runs at a time');
    // The cycle is used up: a new shuffle starts and never begins with the track that just ended.
    echoStarts().slice(-1)[0].node.onended();
    await settle();
    d = C.debug(); list = echoStarts();
    assert.equal(list.length - base.echo, 11, 'after the tenth shuffled track a new shuffle starts');
    assert.equal(d.echoShuffles, 2, 'the tenth track starts a second shuffle');
    const order2 = d.echoOrder.slice();
    assert.deepEqual(order2.slice().sort((a, b) => a - b), all, 'the second cycle is a fresh permutation of the ten tracks');
    assert.notEqual(order2[0], cycle1[9], 'the new cycle does not start with the track that just ended');
    assert.equal(idxOf(list[10]), order2[0], 'the new cycle starts with the first track of the new shuffle');
    assert.equal(d.echoTrack, C.ECHO_TRACKS[order2[0]].title, 'debug names the first track of the second shuffle');
    assert.equal(aquaEcho().length - base.aqua, 0, 'still no Aquarium FM track or station identity');
    // The tick keeps exactly one EchoDDT voice alive while riding.
    C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'echoddt' } });
    advance(2);
    assert.equal(echoStarts().length - base.echo, 11, 'the tick does not start a second EchoDDT voice');
    assert.equal(liveEcho(), 1, 'one EchoDDT voice runs at a time');
    assert(C.debug().skateGain > .25, 'the skatepark layer opens at the park');
    assert.equal(C.presence(), 1, 'the EchoDDT station holds the park so the legacy synth stays quiet');
    // Mute stops the EchoDDT voice; unmute restarts the current shuffled track from its beginning.
    const mutedTrack = C.debug().echoIndex;
    C.setEnabled(false);
    assert.equal(liveEcho(), 0, 'mute stops the EchoDDT voice');
    C.setEnabled(true);
    advance(.25);
    assert.equal(liveEcho(), 1, 'unmute restarts one EchoDDT voice');
    list = echoStarts();
    assert.equal(list.length - base.echo, 12, 'unmute restarts the current EchoDDT track');
    assert.equal(idxOf(list[11]), mutedTrack, 'unmute restarts the same shuffled track');
    assert.equal(list[11].offset, 0);
    // The Aquarium station is still selectable and plays its own list again.
    const aquaBefore = aquaEcho().length;
    C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'aquarium' } });
    advance(.25);
    assert.equal(C.debug().station, 'aquarium', 'the Aquarium station is still selectable');
    assert.equal(C.debug().echoTrack, '', 'no EchoDDT track is named on the Aquarium station');
    assert.equal(liveEcho(), 0, 'the Aquarium list replaces the EchoDDT voice');
    assert.equal(aquaEcho().slice(aquaBefore).filter(s => !s.node.__stopped).length, 1, 'the Aquarium list runs one track voice');
    assert.equal(aquaEcho().length, aquaBefore + 1, 'the Aquarium list starts a track again');
    assert(!isEcho(aquaEcho().slice(-1)[0].buffer) && aquaEcho().slice(-1)[0].buffer !== identName, 'an Aquarium track (not an identity) follows the EchoDDT station');
    // A second round trip: the track that was interrupted resumes from its beginning.
    const aquaTrack = aquaEcho().slice(-1)[0].buffer, rtMark = aquaEcho().length;
    C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'echoddt' } });
    await settle();
    assert.equal(liveEcho(), 1, 'EchoDDT plays again on the second switch');
    assert.equal(aquaEcho().slice(rtMark).filter(s => !s.node.__stopped).length, 0, 'the Aquarium voice stops again on EchoDDT');
    C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'aquarium' } });
    advance(.25);
    const aquaAgain = aquaEcho().slice(-1)[0];
    assert.equal(liveEcho(), 0, 'the Aquarium voice replaces EchoDDT again');
    assert(aquaAgain && aquaAgain.buffer === aquaTrack && aquaAgain.offset === 0, 'the interrupted Asphalt Aquarium FM track resumes from its beginning');
    assert.equal(aquaEcho().slice(rtMark).filter(s => !s.node.__stopped).length, 1, 'one Aquarium track voice runs after the second switch back');
    // A missing file is skipped: with track 03 unavailable the shuffle steps over it.
    // Math.random is pinned here so the shuffle order is known: with 0 the Fisher-Yates
    // shuffle gives [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], so the bad track 03 sits in the
    // middle of the cycle and is tried, fails once and is stepped over.
    const fallback = global.fetch, realRandom = Math.random;
    global.fetch = async url => String(url).includes('03-lower-level') ? { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } : fallback(url);
    Math.random = () => 0;
    try {
      const mark = echoStarts().length, shufflesBefore = C.debug().echoShuffles;
      C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'echoddt' } });
      await settle();
      let dbg = C.debug();
      assert.equal(dbg.echoShuffles, shufflesBefore + 1, 'a new EchoDDT switch starts a new shuffle');
      const order3 = dbg.echoOrder.slice();
      assert.deepEqual(order3, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], 'the shuffle is a Fisher-Yates permutation of the ten tracks (' + order3.join(',') + ')');
      const expected3 = order3.filter(i => i !== 2);
      assert.equal(echoStarts().length - mark, 1, 'the switch starts one track (the bad track 03 starts no source)');
      assert.equal(idxOf(echoStarts().slice(-1)[0]), expected3[0], 'the first good track of the new shuffle plays');
      for (let k = 1; k < expected3.length; k++) {
        echoStarts().slice(-1)[0].node.onended();
        await settle();
        assert.equal(idxOf(echoStarts().slice(-1)[0]), expected3[k], 'the shuffle steps over the missing track: ' + album[expected3[k]] + ' plays');
      }
      const seq = echoStarts().slice(mark);
      assert.equal(seq.length, 9, 'the bad track starts no source: nine good tracks play in one cycle');
      assert(!seq.some(s => idxOf(s) === 2), 'the missing EchoDDT track 03 never starts a source');
      assert(!seq.some(s => s.buffer === identName || s.buffer === 'the-aquarium-after-dark.mp3'), 'no station identity or Aquarium track slips in');
      dbg = C.debug();
      assert(dbg.echoBad.includes(2), 'debug lists the missing EchoDDT track');
      assert(/404/.test(dbg.echoError), 'debug reports the load error');
      assert.equal(dbg.echoIndex, expected3[8], 'echoIndex names the last good track of the cycle');
      assert.equal(dbg.echoShuffles, shufflesBefore + 1, 'skipping the missing track stays inside the same cycle');
      assert.equal(liveEcho(), 1, 'one EchoDDT voice runs after the skipped track');
      // The cycle with the skipped track still ends in a new shuffle: the last track is 0 and
      // the new order starts at 1, so no swap is needed; track 03 is skipped again.
      echoStarts().slice(-1)[0].node.onended();
      await settle();
      dbg = C.debug();
      const order4 = dbg.echoOrder.slice();
      assert.equal(dbg.echoShuffles, shufflesBefore + 2, 'the cycle with the skipped track still ends in a new shuffle');
      assert.deepEqual(order4, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], 'the next cycle is a full permutation again');
      assert.notEqual(order4[0], expected3[8], 'the next cycle does not start with the track that just ended');
      assert.equal(dbg.echoIndex, 1, 'the missing track 03 is skipped in the next cycle too');
      assert.equal(idxOf(echoStarts().slice(-1)[0]), 1, 'the next good track of the new cycle plays');
      const expected4 = order4.filter(i => i !== 2);
      for (let k = 1; k < expected4.length; k++) {
        echoStarts().slice(-1)[0].node.onended();
        await settle();
        assert.equal(idxOf(echoStarts().slice(-1)[0]), expected4[k], 'second shuffled cycle with the missing track: ' + album[expected4[k]] + ' plays');
        assert.equal(C.debug().echoShuffles, shufflesBefore + 2, 'the second shuffled cycle stays one shuffle');
      }
      // Cycle boundary swap: with Math.random near 1 the shuffle is the album order [0..9],
      // which would start with 0, the track that just ended. The first position swaps with a
      // later one (position 9 here), so the new cycle starts at 09 and never repeats track 01.
      Math.random = () => .999999;
      echoStarts().slice(-1)[0].node.onended();
      await settle();
      dbg = C.debug();
      const order5 = dbg.echoOrder.slice();
      assert.equal(dbg.echoShuffles, shufflesBefore + 3, 'the second cycle ends in a third shuffle');
      assert.deepEqual(order5, [9, 1, 2, 3, 4, 5, 6, 7, 8, 0], 'a new cycle never starts with the track that just ended: position 0 swaps with position 9 (' + order5.join(',') + ')');
      assert.notEqual(order5[0], expected4[8], 'the track that just ended (01) does not open the new cycle');
      assert.equal(dbg.echoIndex, 9, 'the first good track of the swapped cycle is 09');
      assert.equal(idxOf(echoStarts().slice(-1)[0]), 9, 'the first good track of the swapped cycle plays');
      assert.equal(liveEcho(), 1, 'one EchoDDT voice runs after the cycle swap');
      assert(dbg.echoBad.includes(2), 'the missing track is still known after the cycle swap');
    } finally { global.fetch = fallback; Math.random = realRandom; }
    // A missing file at the END of the shuffled cycle: the bad track is only tried
    // after the last good track ends, and the new cycle must not start with the track
    // that actually just played. Track 01 is unavailable; Math.random = 0 gives the
    // order [1..9, 0], so 01 sits last. The second shuffle is scripted as [9, 1..8, 0]:
    // it would open with 09 (the track that just ended), so position 0 swaps with
    // position 1 and the new cycle opens at 02.
    const tailQueue = [.05, 8.5 / 9, 7.5 / 8, 6.5 / 7, 5.5 / 6, 4.5 / 5, 3.5 / 4, 2.5 / 3, 1.5 / 2, 0];
    global.fetch = async url => String(url).includes('01-leather-fucking-pants') ? { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } : fallback(url);
    Math.random = () => 0;
    try {
      const mark = echoStarts().length, shufflesBefore = C.debug().echoShuffles;
      C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'aquarium' } });
      advance(.25);
      C.setListener({ room: 'freeride', x: 0, z: 0, mobility: { station: 'echoddt' } });
      await settle();
      let dbg = C.debug();
      assert.deepEqual(dbg.echoOrder, [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], 'track 01 sits last in the pinned shuffle order (' + dbg.echoOrder.join(',') + '), shuffles ' + dbg.echoShuffles);
      for (let k = 1; k < 9; k++) {
        echoStarts().slice(-1)[0].node.onended();
        await settle();
        assert.equal(idxOf(echoStarts().slice(-1)[0]), k + 1, 'the good tracks 02..09 play before the missing 01 is reached');
        assert.equal(C.debug().echoShuffles, shufflesBefore + 1, 'no new shuffle before the end of the cycle');
      }
      assert.equal(C.debug().echoIndex, 9, '09 is the last good track of the cycle');
      Math.random = () => tailQueue.length ? tailQueue.shift() : 0;
      echoStarts().slice(-1)[0].node.onended();
      await settle();
      dbg = C.debug();
      assert.equal(dbg.echoShuffles, shufflesBefore + 2, 'the cycle ends in a new shuffle after the missing track 01 fails at the end');
      assert.deepEqual(dbg.echoOrder, [1, 9, 2, 3, 4, 5, 6, 7, 8, 0], 'the new shuffle would open with 09 (the track that just ended), so position 0 swaps with position 1 (' + dbg.echoOrder.join(',') + ')');
      assert.notEqual(dbg.echoOrder[0], 9, 'the new cycle does not start with the track that actually just played');
      assert.equal(dbg.echoIndex, 1, 'the new cycle opens at track 02 (position 1), skipping the failed 01');
      assert.deepEqual(dbg.echoBad, [0], 'track 01 is the only failed EchoDDT track');
      assert(!echoStarts().slice(mark).some(s => idxOf(s) === 0), 'the missing track 01 never starts a source');
      assert.equal(echoStarts().length - mark, 10, 'nine good tracks played in the cycle and the new cycle opened at 02');
      assert.equal(liveEcho(), 1, 'the new cycle has one EchoDDT voice');
      assert.equal(idxOf(echoStarts().slice(-1)[0]), 1, 'track 02 starts on the new cycle');
    } finally { global.fetch = fallback; Math.random = realRandom; }
    console.log('PASS EchoDDT station: the Signalwave TV hologram station plays the ten EchoDDT tracks on shuffle (each cycle a shuffled permutation of all ten, no track twice in a row, a new shuffle after the tenth, no identity, no Aquarium track, one-track lazy decode, a missing file skipped, the Aquarium list resumes on switch back)');
  }
})().catch(error => { console.error(error); process.exit(1); });
