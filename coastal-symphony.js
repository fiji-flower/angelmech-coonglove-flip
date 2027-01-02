// The Coastal Symphony: six original recorded stems (Surf, Arcade, Harps,
// Rail & latch, Overtones, Glass) arranged on one shared twelve-second phrase
// clock and mixed by Fiji's position along the coastal walk. Each passage
// loops the real stem material for its twelve-second score section. The glass
// phrase (A, E, higher A at 62.00 / 62.45 / 63.35 in the 72-second score) plays
// once per approach on the shared clock and rings out on a persistent tail bus
// when Fiji walks away.
window.TuesdayCoastal = (() => {
  "use strict";
  const BAR = 12, LOOP = 72, SOFT = 3;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // Route from the arcade door to Coonglove & Glass, in world X/Z metres.
  const ROUTE = [[2.83, -4], [0, 8.5], [0, 13.71], [26, 13.71], [49.44, 13.71], [49.44, 23.21], [53.38, 23.21], [58, 19.21], [59, 19.21]];
  const CUM = [0];
  for (let i = 1; i < ROUTE.length; i++) CUM.push(CUM[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
  const BOUNDS = [11, 29, 46, 76, 82];
  function project(x, z) {
    let best = { s: 0, dist: Infinity };
    for (let i = 1; i < ROUTE.length; i++) {
      const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i], dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1), px = ax + dx * t, pz = az + dz * t, dist = Math.hypot(x - px, z - pz);
      if (dist < best.dist) best = { s: CUM[i - 1] + Math.sqrt(len2) * t, dist };
    }
    return best;
  }
  // Position-driven target weights for the six passages (pure; used by tests).
  function zonesFor(state) {
    const w = [0, 0, 0, 0, 0, 0];
    if (!state) return w;
    if (state.room === "coonglove") { w[5] = 1; return w; }
    // The Freeride Pier (skatepark) plays its own tracklist on a separate
    // layer, not the Symphony's passages: all six weights stay at zero.
    if (state.room === "freeride") return w;
    if (state.room !== "quay") return w;
    const { s, dist } = project(state.x ?? 0, state.z ?? 7.55);
    // The whole walkable quay, the eastern pier and its wide ride strip keep
    // the symphony. Only points far outside the coast route fade to silence.
    const fade = 1 - ss(28, 40, dist);
    const steps = BOUNDS.map(c => ss(c - SOFT, c + SOFT, s));
    w[0] = 1 - steps[0];
    for (let i = 1; i < 5; i++) w[i] = steps[i - 1] - steps[i];
    w[5] = steps[4];
    return w.map(v => Math.max(0, v) * fade);
  }
  // Canonical 72-second score event times (seconds) from The Coastal Symphony.md.
  const SCORE = {
    arcadeDoor: [0, 12], openQuay: [12, 24], silverFrames: [24, 36],
    offshoreVoices: [36, 48], behindHeadland: [48, 60], coongloveGlass: [60, 72],
    taps: [18.00, 18.45, 19.35],
    railTones: [25.50, 26.80, 28.30],
    latch: [39.90, 40.35, 41.25],
    glass: [62.00, 62.45, 63.35]
  };
  // Bar-offset marks tracked for debug and tests (the sounds themselves come
  // from the recorded Rail & latch stem inside each passage loop).
  const MARKS = [
    ...[6.00, 6.45, 7.35].map(off => ({ section: 1, off, key: "tap" })),
    ...[1.50, 2.80, 4.30].map(off => ({ section: 2, off, key: "rail" })),
    ...[7.40, 7.85].map(off => ({ section: 2, off, key: "latch" })),
    ...[3.90, 4.35, 5.25].map(off => ({ section: 3, off, key: "latch" }))
  ].map(m => ({ ...m, last: -Infinity }));

  // The audio files in assets/coastal/ are the six supplied stems mixed into
  // six twelve-second passage loops (music and surf separately) plus the
  // one-shot glass phrase. Levels are placed beside character speech.
  const ASSETS = [
    "passage-0-music.wav", "passage-1-music.wav", "passage-2-music.wav",
    "passage-3-music.wav", "passage-4-music.wav", "passage-5-music.wav",
    "passage-0-surf.wav", "passage-1-surf.wav", "passage-2-surf.wav",
    "passage-3-surf.wav", "passage-4-surf.wav", "passage-5-surf.wav",
    "glass-phrase.wav", "rail-continue.wav", "arcade-loop.wav", "latch-cue.wav"
  ];
  const ASSET_ROOT = "assets/coastal/";
  const MUSIC_GAIN = 5.7, ENV_GAIN = 3.2;
  // Skatepark tracklist: the Freeride Pier plays its own tracks on a separate
  // layer, not the Symphony. Track 1 is "Thorn Theory (Sugarbyte Mix —
  // Intercept)", the MP3 supplied by the owner (320 kb/s, 44.1 kHz stereo,
  // 114.3 s, 0.182 RMS), added as assets/skatepark/thorn-theory-sugarbyte-intercept.mp3.
  // Track 2 is the earlier placeholder "The Aquarium After Dark" (PFL-001-AD01,
  // 144 s, 0.103 RMS; rebuild kit in assets/skatepark/source/). Track 3 is
  // "Illegal Frequencies (Sugarbyte Arrangement)", the owner's 168 s 44.1 kHz
  // stereo 16-bit WAV (Illegal-Frequencies-Sugarbyte-Arrangement.wav, kept
  // outside the repository), encoded at 320 kb/s to
  // assets/skatepark/illegal-frequencies-sugarbyte-arrangement.mp3; decoded in
  // headless Chromium at 168.05 s, 0.198 RMS, 0.672 peak with a soft ending.
  // Each track plays once, the next starts, and the list loops. The
  // owner-supplied "Pirate Frequency FM" station identity plays between tracks:
  // Thorn Theory -> ident -> After Dark -> ident -> Illegal Frequencies -> ident -> Thorn Theory.
  // SKATE_GAIN balances the track against the Symphony passages: measured in Chrome,
  // .30 left the master output at about 0.015 RMS (buried under the board engine);
  // .7 on After Dark gives about 0.12 RMS in the loud middle section and about
  // 0.04 in the soft intro, near the coast walk level (about 0.08 RMS).
  // Thorn Theory is about 1.76x louder than After Dark, so its gain is .40
  // (.7 * .103 / .182) to land at the same level. Illegal Frequencies is 0.198
  // RMS, so its gain is .36 (.7 * .103 / .198) for the same level.
  const SKATE_TRACKS = [
    { file: "assets/skatepark/thorn-theory-sugarbyte-intercept.mp3", title: "Thorn Theory (Sugarbyte Mix — Intercept)", gain: .40 },
    { file: "assets/skatepark/the-aquarium-after-dark.mp3", title: "The Aquarium After Dark", gain: .7 },
    { file: "assets/skatepark/illegal-frequencies-sugarbyte-arrangement.mp3", title: "Illegal Frequencies (Sugarbyte Arrangement)", gain: .36 }
  ];
  // Station identity measured in headless Chrome: 50.15 s, 0.128 RMS, peak 0.867.
  // Gain .56 (.7 * .103 / .128) lands it at the same pre-layer level as the tracks.
  const SKATE_IDENT = { file: "assets/skatepark/pirate-frequency-fm-station-identity-audition-fm-clear-repeat.mp3", title: "Pirate Frequency FM — Station Identity", gain: .56 };
  // .7 is the calibration reference for the per-track gains above. The live
  // park radio layer uses SKATE_GAIN .88: a 26% (+2 dB) default lift so the
  // music stays clear of the pier's board and sound effects.
  const SKATE_BASE = .7;
  const SKATE_GAIN = .88;
  // EchoDDT station (24 Dec 2026): the ten owner-supplied tracks from the album
  // "EchoDDT - Ultra Zone Skate Plex", copied in album order into
  // assets/echo-ddt/ (01 ... 10). When the player answers YES on the Signalwave
  // TV stack hologram, state.mobility.station becomes "echoddt" and the Freeride
  // Pier radio switches from the Asphalt Aquarium FM tracklist to this list: just
  // these ten tracks. No station identity and no aquarium track plays on this
  // station. Gains are .7 * .0988 / measured RMS (decoded whole-track RMS in
  // Chromium; After Dark measures .0988 at gain .7).
  // EchoDDT shuffle (25 Dec 2026): the ten tracks play in a fresh random order
  // each cycle instead of album order. A cycle is a shuffled permutation of all
  // ten tracks; when a cycle is used up a new shuffle starts and never begins
  // with the track that just ended, so no track plays twice in a row. Missing
  // files are skipped. Switching the station back to "aquarium" resumes the
  // Asphalt Aquarium FM list.
  const ECHO_TRACKS = [
    { file: "assets/echo-ddt/01-leather-fucking-pants.mp3", title: "Leather Fucking Pants", gain: .235 },
    { file: "assets/echo-ddt/02-baby-dont-you-miss-me.mp3", title: "Baby Don't You Miss Me", gain: .379 },
    { file: "assets/echo-ddt/03-lower-level.mp3", title: "Lower Level", gain: .218 },
    { file: "assets/echo-ddt/04-hard-2-love-u.mp3", title: "Hard 2 Love U", gain: .259 },
    { file: "assets/echo-ddt/05-a-million-reasons-to-cry.mp3", title: "A Million Reasons to Cry", gain: .219 },
    { file: "assets/echo-ddt/06-life-will-always-suck-without-you-around.mp3", title: "Life Will Always Suck (Without You Around)", gain: .213 },
    { file: "assets/echo-ddt/07-idiotwave.mp3", title: "Idiotwave", gain: .238 },
    { file: "assets/echo-ddt/08-the-living-without-you-holiday.mp3", title: "The Living-Without-You Holiday", gain: .195 },
    { file: "assets/echo-ddt/09-ten-times-better.mp3", title: "Ten Times Better", gain: .203 },
    { file: "assets/echo-ddt/10-as-perfect-as-a-locked-door.mp3", title: "As Perfect as a Locked Door", gain: .200 }
  ];

  let ctx = null, out = null, musicOut = null, envOut = null, tailMusic = null, indoor = null, railLayer = null, arcadeLayer = null, surfRoom = null;
  let skateBuffersLoading=false, skateBuffersLoaded=false, skateLoadEpoch=0;
  let skateBufs = [], skateIndex = 0, skateNextIndex = 0, skateIdentBuf = null, skatePlayingIdent = false, skateLayer = null;
  let skateStation = "aquarium", echoIndex = 0, echoBuf = null, echoBufIndex = -1, echoWant = -1, echoReq = 0, echoError = "", echoBad = new Set();
  let echoOrder = [], echoPos = -1, echoShuffles = 0, echoLast = -1;
  // file:// fetch/decode needs a base64 archive which is not shipped for EchoDDT.
  // A native audio element can read the original bundled MP3 directly and
  // stream only the current track. Never route file media through a CORS-
  // restricted createMediaElementSource. Apply the same gain staging explicitly.
  const localEcho=()=>typeof location!=="undefined"&&location.protocol==="file:"&&typeof Audio==="function";
  let echoMedia=null,echoMediaIndex=-1,echoPlayPending=false,echoNeedsGesture=false,echoMediaPlaying=false,echoEpoch=0;
  let nativeMusic=.45,nativeMaster=.65*.40,journalFocusSource=()=>1;
  const journalFocus=()=>clamp(journalFocusSource(),0,1);
  function nativeCanPlay(){return !!ctx&&ctx.state==="running"&&active&&!document.hidden&&listener.room==="freeride"&&skateStation==="echoddt";}
  function nativeVolume(){
    if(echoMedia&&echoMediaIndex>=0)echoMedia.volume=clamp(ECHO_TRACKS[echoMediaIndex].gain*(SKATE_GAIN/SKATE_BASE)*nativeMusic*MUSIC_GAIN*nativeMaster*(out?.gain?.value??1),0,1)*journalFocus();
  }
  function stopNativeEcho(reset=false){
    const a=echoMedia;if(!a)return;
    ++echoEpoch;echoPlayPending=false;echoMediaPlaying=false;
    try{a.pause()}catch{}
    if(reset){a.onended=a.onerror=a.onplaying=a.onpause=null;try{a.removeAttribute("src");a.load()}catch{}echoMedia=null;echoMediaIndex=-1;echoNeedsGesture=false;}
  }
  function nativeFailure(a,i,error){
    if(a!==echoMedia||skateStation!=="echoddt")return;
    echoError=error||"Local MP3 unavailable";
    echoBad.add(i);stopNativeEcho(true);
    const next=echoNext(false);if(next<0)return;echoIndex=next;
    // The next tick begins the next usable entry without recursion.
  }
  function startNativeEcho(gesture=false){
    if(!nativeCanPlay()){if(echoMedia&&(!echoMedia.paused||echoPlayPending))stopNativeEcho(false);return;}
    if(echoDead())return;
    if(echoBad.has(echoIndex)||!echoOrder.length){const next=echoNext(false);if(next<0)return;echoIndex=next;}
    if(echoMediaIndex!==echoIndex||!echoMedia){
      stopNativeEcho(true);
      const i=echoIndex,a=new Audio();echoMedia=a;echoMediaIndex=i;
      a.preload="auto";a.loop=false;nativeVolume();
      a.onplaying=()=>{if(a!==echoMedia)return;echoLast=i;echoMediaPlaying=true;echoNeedsGesture=false;echoError="";};
      a.onpause=()=>{if(a===echoMedia)echoMediaPlaying=false;};
      a.onerror=()=>nativeFailure(a,i,a.error?.message||"MP3 could not be loaded");
      a.onended=()=>{if(a!==echoMedia||skateStation!=="echoddt")return;echoLast=i;stopNativeEcho(true);const n=echoNext(false);if(n>=0){echoIndex=n;startNativeEcho();}};
      a.src=ECHO_TRACKS[i].file;
    }
    nativeVolume();
    const a=echoMedia;
    if(!a||echoPlayPending||!a.paused||(echoNeedsGesture&&!gesture))return;
    echoNeedsGesture=false;echoPlayPending=true;const token=++echoEpoch;
    let play;try{play=a.play()}catch(error){play=Promise.reject(error);}
    Promise.resolve(play).then(()=>{
      if(a!==echoMedia||token!==echoEpoch)return;echoPlayPending=false;
      if(!nativeCanPlay())stopNativeEcho(false);
    }).catch(error=>{
      if(a!==echoMedia||token!==echoEpoch)return;echoPlayPending=false;
      if(error?.name==="NotAllowedError"){echoNeedsGesture=true;echoError="Tap or press a key to enable local radio.";return;}
      if(error?.name==="AbortError")return;
      nativeFailure(a,echoMediaIndex,error?.message||String(error));
    });
  }
  let musicLayers = [], surfLayers = [], railGoal = 0;
  let active = false, timer = 0, origin = 0, lastHorizon = 0, lastWeight = 0, lastTick = 0;
  let listener = { room: "quay", x: .18, z: 7.55, station: "aquarium" };
  let weights = [0, 0, 0, 0, 0, 0], targets = [0, 0, 0, 0, 0, 0], glassArmed = true, glassPending = false, glassBase = 0, lastGlassAt = -1, lastRoom = "quay";
  const counts = { tap: 0, rail: 0, latch: 0, glass: 0, glassPhrase: 0 };
  let ready = false, loading = false, loadError = "";
  let homeMix=0,homeOpen=0,arcadeFilter=null;
  let musicBuf = [], surfBuf = [], glassBuf = null, railBuf = null, arcadeBuf = null, latchBuf = null;
  let loopNodes = [], loopsRunning = false, glassVoice = null;
  const stemVoices=new Map(), nativeStems=new Map();
  let stemStartedAt=0,nativeStemError="";
  // On file://, a direct media element can access the actual bundled WAV even
  // if the large JS audio archive or a Web Audio decode fails. No substitute music.
  function pauseNativeStem(n){if(!n)return;try{n.audio.volume=0;n.audio.pause()}catch{} n.epoch++;n.pending=false;}
  function pauseNativeStems(){for(const n of nativeStems.values())pauseNativeStem(n);}
  function syncNativeStems(gesture=false){
    if(!ctx||!localEcho()||!active||ctx.state!=="running"||document.hidden||listener.room==="freeride"||listener.room==="title"){
      if(nativeStems.size)pauseNativeStems();return;
    }
    const now=ctx.currentTime;
    // Give ordinary decoded playback a brief opportunity first. On a failed
    // local archive, play the *same* original music through file media.
    if(now-stemStartedAt<2&&!loadError)return;
    for(let i=0;i<7;i++){
      const key=i===6?"arcade":"music"+i,buf=i===6?arcadeBuf:musicBuf[i], layer=i===6?arcadeLayer:musicLayers[i];
      let n=nativeStems.get(key);
      const voice=stemVoices.get(key);
      const handoff=voice&&n&&!n.audio.paused?clamp(1-(now-voice.when)/.18,0,1):0;
      const vol=clamp(layer.gain.value*nativeMusic*MUSIC_GAIN*nativeMaster*(out?.gain?.value??1)*(buf?handoff:1),0,1);
      if(vol<.003||(buf&&!handoff)){if(n&&(!n.audio.paused||n.pending))pauseNativeStem(n);continue;}
      if(!n){
        const a=new Audio();n={audio:a,epoch:0,pending:false,needsGesture:false,failed:false};nativeStems.set(key,n);
        a.preload="auto";a.loop=true;a.volume=0;
        a.onloadedmetadata=()=>{try{a.currentTime=(((ctx.currentTime-origin)%(a.duration||BAR))+(a.duration||BAR))%(a.duration||BAR)}catch{}};
        a.onerror=()=>{n.failed=true;nativeStemError=a.error?.message||"Original local WAV could not play";pauseNativeStem(n)};
        a.src=ASSET_ROOT+(i===6?"arcade-loop.wav":"passage-"+i+"-music.wav");
      }
      n.audio.volume=vol*journalFocus();
      if(buf||n.failed||n.pending||!n.audio.paused||n.needsGesture&&!gesture)continue;
      n.needsGesture=false;n.pending=true;const epoch=++n.epoch;
      if(n.audio.readyState>0)try{const dur=n.audio.duration||(i===6?18:BAR);n.audio.currentTime=(((now-origin)%dur)+dur)%dur}catch{}
      let playing;try{playing=n.audio.play()}catch(e){playing=Promise.reject(e)}
      Promise.resolve(playing).then(()=>{if(epoch!==n.epoch)return;n.pending=false;}).catch(e=>{
        if(epoch!==n.epoch)return;n.pending=false;n.needsGesture=e?.name==="NotAllowedError";
        if(!n.needsGesture&&e?.name!=="AbortError"){n.failed=true;nativeStemError=e?.message||String(e);}
      });
    }
  }
  const nativeStemPlaying=key=>{const n=nativeStems.get(key);return !!n&&!n.audio.paused&&!n.failed;};

  function at(when) { return Math.max(when, ctx.currentTime + .006); }
  function cleanup(...nodes) { for (const n of nodes) { try { n?.disconnect?.(); } catch {} } }

  // ---------- indoor environment bed (zone 5 only) ----------
  function waterfallBed(sec) {
    const sr = ctx.sampleRate, n = Math.floor(sr * sec), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    let mid = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, white = Math.random() * 2 - 1;
      mid = .86 * mid + .14 * white;
      const pulse = 1 + .09 * Math.sin(2 * Math.PI * t / 3.1);
      d[i] = pulse * (mid * 1.15 + (white - mid) * .22);
    }
    return buf;
  }
  function buildIndoorBeds() {
    // Low waterfall, aquarium pump and a hint of greenhouse air under the glass.
    const src = ctx.createBufferSource(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
    src.buffer = waterfallBed(7.4); src.loop = true; flt.type = "lowpass"; flt.frequency.value = 2400; flt.Q.value = .5;
    src.connect(flt); flt.connect(g); g.gain.value = .35; g.connect(indoor); src.start();
    const pumpGain = ctx.createGain(), lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
    pumpGain.gain.value = 1; pumpGain.connect(indoor);
    lfo.type = "sine"; lfo.frequency.value = .21; lfoGain.gain.value = .10; lfo.connect(lfoGain); lfoGain.connect(pumpGain.gain); lfo.start();
    for (const [freq, type, level] of [[58, "sine", .028], [116, "triangle", .009], [174, "sine", .0034]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = type; o.frequency.value = freq; og.gain.value = level; o.connect(og); og.connect(pumpGain); o.start();
    }
  }

  // ---------- stem loading and passage loops ----------
  function decodeBuffer(data) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const ok = b => { if (!settled) { settled = true; resolve(b); } };
      const bad = e => { if (!settled) { settled = true; reject(e); } };
      try {
        const p = ctx.decodeAudioData(data, ok, bad);
        if (p && p.then) p.then(ok, bad);
      } catch (e) { bad(e); }
    });
  }
  // The bundled Coastal WAVs are lossless 16-bit PCM. On local downloads,
  // copy their samples directly rather than queueing many decoder/resampler
  // jobs on the audio driver during the first scene load.
  function localPcmWave(data) {
    const v=new DataView(data);
    if(v.byteLength<44||v.getUint32(0)!==0x52494646||v.getUint32(8)!==0x57415645)return null;
    let fmt=-1,pcm=-1,bytes=0;
    for(let p=12;p+8<=v.byteLength;){
      const id=v.getUint32(p),size=v.getUint32(p+4,true),start=p+8;
      if(size>v.byteLength-start)return null;
      if(id===0x666d7420&&size>=16)fmt=start;
      if(id===0x64617461){pcm=start;bytes=size;}
      p=start+size+(size&1);
    }
    if(fmt<0||pcm<0||v.getUint16(fmt,true)!==1||v.getUint16(fmt+14,true)!==16)return null;
    const channels=v.getUint16(fmt+2,true),rate=v.getUint32(fmt+4,true),stride=v.getUint16(fmt+12,true);
    if(channels<1||channels>2||rate<8000||rate>96000||stride!==channels*2||bytes%stride)return null;
    const frames=bytes/stride;if(!frames)return null;
    const b=ctx.createBuffer(channels,frames,rate);
    for(let c=0;c<channels;c++){
      const dest=b.getChannelData(c);
      for(let j=0,p=pcm+c*2;j<frames;j++,p+=stride)dest[j]=v.getInt16(p,true)/32768;
    }
    return b;
  }
  async function loadBuffer(name, full = false) {
    const key = full ? name : ASSET_ROOT + name;
    // Browsers block fetch() on file:// pages, so the local download reads the
    // base64 audio pack instead. Web builds still fetch the original files.
    const local = typeof window !== "undefined" && window.TuesdayLocalAudio;
    if (local && local.isFile && local.isFile()) {
      const data=await local.read(key);
      if(key.startsWith(ASSET_ROOT)&&key.endsWith(".wav")){
        const pcm=localPcmWave(data);if(pcm)return pcm;
      }
      return decodeBuffer(data);
    }
    if (typeof fetch !== "function") throw new Error("Audio loading is unavailable");
    const res = await fetch(key);
    if (!res.ok) throw new Error(name + " returned " + res.status);
    return decodeBuffer(await res.arrayBuffer());
  }
  async function loadStems() {
    if (loading || ready) return;
    loading = true; loadError = "";stemStartedAt=ctx.currentTime;
    const missing=[];
    // Every original stem can enter the common phrase clock independently.
    // A slow or failed surf/rail asset must never block the harp passage.
    const order=[3,9,0,1,2,4,5,6,7,8,10,11,12,13,14,15];
    const stagger=typeof window!=="undefined"&&window.TuesdayLocalAudio?.isFile?.();
    await Promise.all(order.map(async (i,rank)=>{
      // Priority stems first; the rest are spread across short tasks rather
      // than making a single burst of base64 conversion on the render thread.
      if(stagger&&rank>1)await new Promise(resolve=>setTimeout(resolve,Math.ceil((rank-1)/2)*65));
      try{
        const b=await loadBuffer(ASSETS[i]);
        if(i<6)musicBuf[i]=b;else if(i<12)surfBuf[i-6]=b;else if(i===12)glassBuf=b;
        else if(i===13)railBuf=b;else if(i===14)arcadeBuf=b;else latchBuf=b;
        if(active&&ctx.state==="running"&&!document.hidden)ensureLoops();
      }catch(error){missing.push(ASSETS[i]+": "+(error?.message||error));loadError=missing.join("; ");}
    }));
    loading=false;ready=musicBuf.some(Boolean)||surfBuf.some(Boolean)||!!arcadeBuf||!!railBuf||!!glassBuf||!!latchBuf;
    if(active&&ctx.state==="running"&&!document.hidden)ensureLoops();
  }
  // Skatepark tracklist. Loaded separately so a missing or late track never
  // blocks the Coastal Symphony stems or the other track.
  async function loadSkateTrack() {
    if(skateBuffersLoading||skateBuffersLoaded||listener.room!=="freeride")return;
    skateBuffersLoading=true;
    const epoch=++skateLoadEpoch;
    const [buffers, ident] = await Promise.all([
      Promise.all(SKATE_TRACKS.map(async entry => {
        try { return await loadBuffer(entry.file, true); } catch (error) { try { console.warn("Skatepark track unavailable:", entry.file, error && error.message ? error.message : error); } catch {} return null; }
      })),
      loadBuffer(SKATE_IDENT.file, true).catch(error => { try { console.warn("Skatepark station identity unavailable:", error && error.message ? error.message : error); } catch {} return null; })
    ]);
    if(epoch!==skateLoadEpoch)return;
    skateBuffersLoading=false;skateBuffersLoaded=true;
    skateBufs = buffers; skateIdentBuf = ident;
    // The tracklist is independent of the Symphony stems: it starts even if a
    // stem file failed to load.
    if (ctx && active && ctx.state === "running" && !document.hidden) startSkate();
  }
  // Play one track of the list, or the station identity between tracks. A track
  // with no next track and no identity loops on itself; otherwise the ended
  // event starts the identity, then the next track.
  function startSkate(index, ident) {
    if (!ctx || !skateLayer || !active || listener.room !== "freeride" || document.hidden || ctx.state!=="running") return;
    if (skateStation === "echoddt") { startEcho(); return; }
    if(loopNodes.some(n=>n.__skate))return;
    if(!skateBuffersLoaded){loadSkateTrack();return;}
    const avail = [];
    for (let i = 0; i < skateBufs.length; i++) if (skateBufs[i]) avail.push(i);
    const hasIdent = !!skateIdentBuf;
    if (!avail.length && !(ident && hasIdent)) { skatePlayingIdent = false; return; }
    if (ident && hasIdent) {
      const src = ctx.createBufferSource(), trackGain = ctx.createGain();
      trackGain.gain.value = SKATE_IDENT.gain / SKATE_BASE;
      src.buffer = skateIdentBuf; src.loop = false; src.loopStart = 0; src.loopEnd = skateIdentBuf.duration || 50; src.__skate = true;
      src.connect(trackGain); trackGain.connect(skateLayer);
      src.start(ctx.currentTime + .05, 0);
      skatePlayingIdent = true;
      src.onended = () => {
        try { src.disconnect(); } catch {}
        try { trackGain.disconnect(); } catch {}
        if (src.__stopped) return;
        const at = loopNodes.indexOf(src);
        if (at >= 0) loopNodes.splice(at, 1);
        if (avail.length) startSkate(skateNextIndex);
      };
      loopNodes.push(src);
      return;
    }
    if (!avail.length) return;
    if (index === undefined || !skateBufs[index]) index = avail.includes(skateIndex) ? skateIndex : avail[0];
    skateIndex = index; skateNextIndex = avail[(avail.indexOf(index) + 1) % avail.length]; skatePlayingIdent = false;
    const buf = skateBufs[index], entry = SKATE_TRACKS[index], src = ctx.createBufferSource();
    const trackGain = ctx.createGain();
    trackGain.gain.value = entry.gain / SKATE_BASE;
    const only = avail.length === 1 && !hasIdent;
    src.buffer = buf; src.loop = only; src.loopStart = 0; src.loopEnd = buf.duration || 144; src.__skate = true;
    src.connect(trackGain); trackGain.connect(skateLayer);
    src.start(ctx.currentTime + .05, 0);
    src.onended = () => {
      try { src.disconnect(); } catch {}
      try { trackGain.disconnect(); } catch {}
      if (src.__stopped) return;
      const at = loopNodes.indexOf(src);
      if (at >= 0) loopNodes.splice(at, 1);
      if (hasIdent) startSkate(undefined, true);
      else if (avail.length > 1) startSkate(skateNextIndex);
    };
    loopNodes.push(src);
  }
  // ---------- EchoDDT station: the ten tracks, shuffled, nothing else ----------
  function echoDead() { return echoBad.size >= ECHO_TRACKS.length; }
  // Fisher-Yates shuffle of the ten tracks. `prev` is the track that just ended
  // (or -1 on a station switch): the new order never starts with it when another
  // track exists. Each shuffle sets echoPos to -1 and counts up in echoShuffles.
  function echoShuffle(prev) {
    const n = ECHO_TRACKS.length, order = [];
    for (let i = 0; i < n; i++) order.push(i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    if (n > 1 && order[0] === prev) { const j = 1 + Math.floor(Math.random() * (n - 1)), t = order[0]; order[0] = order[j]; order[j] = t; }
    echoOrder = order; echoPos = -1; echoShuffles++;
  }
  // Next good track in the current shuffled cycle. `fresh` starts a new shuffle
  // at once (station switch to EchoDDT). At the end of a cycle a new shuffle
  // starts that never begins with the track that last started (echoLast), also
  // when a missing track is only tried at the very end of the cycle. A bad
  // (missing) track is skipped without being played; -1 means every track failed.
  function echoNext(fresh) {
    if (fresh) echoShuffle(-1);
    else {
      for (let k = echoPos + 1; k < echoOrder.length; k++) { const j = echoOrder[k]; if (!echoBad.has(j)) { echoPos = k; return j; } }
      echoShuffle(echoLast);
    }
    for (let k = 0; k < echoOrder.length; k++) { const j = echoOrder[k]; if (!echoBad.has(j)) { echoPos = k; return j; } }
    return -1;
  }
  // Only the current EchoDDT track is decoded: ten 3-4 minute 320 kb/s tracks
  // would be about 750 MB of PCM if they were all decoded at attach. The
  // finished track's buffer is dropped before the next track is requested.
  function wantEcho(index) {
    if (echoBufIndex === index && echoBuf) return;
    if (echoWant === index) return;
    echoWant = index;
    const req = ++echoReq;
    loadBuffer(ECHO_TRACKS[index].file, true).then(buf => {
      if (req !== echoReq) return;
      echoWant = -1; echoBuf = buf; echoBufIndex = index;
      if (ctx && active && ctx.state === "running" && !document.hidden && skateStation === "echoddt") startEcho();
    }).catch(error => {
      // Ignore a stale failure (the station changed or the track was requested again).
      if (req !== echoReq) return;
      echoWant = -1;
      echoError = error && error.message ? error.message : String(error);
      try { console.warn("EchoDDT track unavailable:", ECHO_TRACKS[index].file, echoError); } catch {}
      echoBad.add(index);
      if (skateStation !== "echoddt") return;
      // A missing file must not stall the station: the shuffle moves on to the
      // next good track. After ten failures the station stands down and the
      // legacy park sound returns.
      const next = echoNext(false);
      if (next < 0) return;
      echoIndex = next;
      if (ctx && active && ctx.state === "running" && !document.hidden) startEcho();
    });
  }
  // One EchoDDT track at a time, in shuffled order. No station identity sits
  // between them and no aquarium track plays on this station: when a track ends
  // echoNext(false) picks the next track of the shuffled cycle.
  function startEcho() {
    if(localEcho()){startNativeEcho();return;}
    if (!ctx || !skateLayer || !active || listener.room !== "freeride" || document.hidden || ctx.state!=="running" || loopNodes.some(n => n.__echo)) return;
    if (echoDead()) return;
    if (echoBad.has(echoIndex) || !echoOrder.length) { const next = echoNext(false); if (next < 0) return; echoIndex = next; }
    if (echoBufIndex !== echoIndex || !echoBuf) { wantEcho(echoIndex); return; }
    echoLast = echoIndex; // the track that really starts: prev for the next shuffle
    const entry = ECHO_TRACKS[echoIndex], buf = echoBuf, src = ctx.createBufferSource(), trackGain = ctx.createGain();
    trackGain.gain.value = entry.gain / SKATE_BASE;
    src.buffer = buf; src.loop = false; src.loopStart = 0; src.loopEnd = buf.duration || 200; src.__echo = true;
    src.connect(trackGain); trackGain.connect(skateLayer);
    src.start(ctx.currentTime + .05, 0);
    src.onended = () => {
      try { src.disconnect(); } catch {}
      try { trackGain.disconnect(); } catch {}
      if (src.__stopped) return;
      src.__stopped = true;
      const at = loopNodes.indexOf(src);
      if (at >= 0) loopNodes.splice(at, 1);
      if (skateStation !== "echoddt") return;
      const next = echoNext(false);
      if (next >= 0) echoIndex = next;
      echoBuf = null; echoBufIndex = -1;
      startEcho();
    };
    loopNodes.push(src);
  }
  // Stop the aquarium list, its ident or the current EchoDDT track before the
  // other station takes over the same skatepark layer.
  function stopSkate(reset=true) {
    stopNativeEcho(reset);
    if (!ctx) { skatePlayingIdent = false; return; }
    const dead = loopNodes.filter(n => n.__skate || n.__echo);
    for (const src of dead) { src.__stopped = true; try { src.stop(ctx.currentTime + .02); } catch {} }
    loopNodes = loopNodes.filter(n => dead.indexOf(n) < 0);
    skatePlayingIdent = false;
  }
  // state.mobility.station drives the station: "echoddt" switches from Asphalt
  // Aquarium FM to the EchoDDT list, which starts at the first track of a new
  // shuffle; "aquarium" stops the EchoDDT voice and resumes the Aquarium list.
  function setStation(next) {
    if (next === skateStation) return;
    skateStation = next; echoIndex = 0; echoBad = new Set(); echoBuf = null; echoBufIndex = -1; echoWant = -1; echoReq++; echoError = "";
    echoOrder = []; echoPos = -1; echoLast = -1;
    if (next === "echoddt") { const first = echoNext(true); echoIndex = first < 0 ? 0 : first; }
    stopSkate();
    if (ctx && active && ctx.state === "running" && !document.hidden) startSkate();
  }
  function ensureLoops() {
    if(!ctx||!active||ctx.state!=="running"||document.hidden)return;
    const now=ctx.currentTime,startAt=now+.06;
    const startOne=(key,buf,dest,dur=BAR)=>{
      if(!buf||stemVoices.has(key))return;
      const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.loopStart=0;src.loopEnd=dur;
      let fade=null;
      if(nativeStemPlaying(key)){
        fade=ctx.createGain();fade.gain.setValueAtTime(0,startAt);fade.gain.linearRampToValueAtTime(1,startAt+.18);
        src.connect(fade);fade.connect(dest);
      }else src.connect(dest);
      src.start(startAt,(((startAt-origin)%dur)+dur)%dur);
      src.onended=()=>{cleanup(src,fade);};
      stemVoices.set(key,{src,when:startAt});loopNodes.push(src);
    };
    for(let i=0;i<6;i++){startOne("music"+i,musicBuf[i],musicLayers[i]);startOne("surf"+i,surfBuf[i],surfLayers[i]);}
    startOne("rail",railBuf,railLayer);
    startOne("arcade",arcadeBuf,arcadeLayer,arcadeBuf?.duration||18);
    loopsRunning=stemVoices.size>0;
  }
  function stopLoops(when) {
    stopNativeEcho(false);pauseNativeStems();
    if (!ctx) return;
    const t = when ?? (ctx.currentTime + .04);
    for (const src of loopNodes) { src.__stopped = true; try { src.stop(t); } catch {} }
    loopNodes = []; stemVoices.clear(); loopsRunning = false;
  }
  function stopGlass(fade = .12) {
    if (!glassVoice || !ctx) return;
    const voice = glassVoice; glassVoice = null;
    try {
      const t = ctx.currentTime;
      voice.gain.gain.cancelScheduledValues(t);
      voice.gain.gain.setTargetAtTime(0, t, .04);
      voice.src.stop(t + fade);
    } catch {}
  }

  // Recorded latch motif (39.90 / 40.35 / 41.25 s of the score) for the rhythm
  // game's pauses. The caller supplies the destination bus and start time.
  function playLatchCue(when, destination, gain = 1) {
    if (!ctx || !latchBuf || !destination) return null;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = latchBuf; g.gain.value = clamp(gain, 0, 2);
    src.connect(g); g.connect(destination);
    src.start(Math.max(when, ctx.currentTime + .005), 0);
    src.onended = () => { cleanup(src, g); };
    return { src, gain: g };
  }

  // ---------- glass phrase ----------
  // Bar-grid slot for a score offset (62.00 / 62.45 / 63.35 fall at bar offsets
  // 2.00 / 2.45 / 3.35 in the shared phrase clock).
  function nextSlot(off, now) {
    const k = Math.floor((now - origin - off) / BAR) + 1;
    return origin + BAR * k + off;
  }
  // The glass melody is aligned to the shared phrase clock and debounced for a
  // whole approach/entry episode. A, E and the higher A sound at bar offsets
  // 2.00, 2.45 and 3.35 (62.00, 62.45, 63.35 in the 72-second score).
  function fireGlass(when) {
    lastGlassAt = when;
    counts.glass += 3; counts.glassPhrase++;
    if (!glassBuf) return;
    if (glassVoice) stopGlass(.35);
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = glassBuf; g.gain.value = 1;
    src.connect(g); g.connect(tailMusic);
    src.start(at(when), 0);
    glassVoice = { src, gain: g };
    src.onended = () => { cleanup(g); if (glassVoice && glassVoice.src === src) glassVoice = null; };
  }

  // ---------- transport ----------
  function updateWeights(force) {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!force && now - lastWeight < .09) return;
    const dt = clamp(now - (lastWeight || now), .001, .5);
    lastWeight = now;
    const target = zonesFor(listener), room = listener.room;
    targets = target;
    const coastRoom = room === "quay" || room === "coonglove" || room === "freeride";
    const outsideResidence=room==="coonglove"&&(listener.cgSurface==="pool"&&listener.x>84||listener.cgSurface==="stair"||listener.cgSurface==="balcony");
    const insideShop = room === "coonglove"&&!outsideResidence;
    // More muffled ocean inside Coonglove & Glass.
    surfRoom.frequency.setTargetAtTime(insideShop ? 420 : 2400, now, .18);
    // Home borrows the existing Offshore Voices harp passage and surf, not a new score.
    // Crossfade continuously so crossing the threshold never leaves an empty music bus.
    homeMix += ((room==="coonglove"?1:0)-homeMix)*(1-Math.exp(-dt/.48));
    homeOpen += ((outsideResidence?1:0)-homeOpen)*(1-Math.exp(-dt/.32));
    if(homeMix<.0005)homeMix=0;
    if(1-homeMix<.0005)homeMix=1;
    for (let i = 0; i < 6; i++) {
      const goal = target[i], cur = weights[i];
      const tau = goal > cur ? .55 : (coastRoom ? 1.4 : .35);
      weights[i] += (goal - weights[i]) * (1 - Math.exp(-dt / tau));
      if (Math.abs(goal - weights[i]) < .0005) weights[i] = goal;
      const harp=i===3?(homeOpen*.15+.72):0;
      const wave=i===3?(homeOpen*.60+.88):0;
      musicLayers[i].gain.setTargetAtTime(weights[i]*(1-homeMix)+harp*homeMix, now, .07);
      surfLayers[i].gain.setTargetAtTime(weights[i]*(1-homeMix)*(insideShop?.7:1)+wave*homeMix, now, .08);
    }
    indoor.gain.setTargetAtTime(weights[5]*(outsideResidence?.38:1), now, .12);
    // The recorded Arcade stem loops inside the arcade floor, the merch room
    // and the listening lounge, so the arcade music keeps playing in all three.
    const arcadeLevel=room==="shop"?1:room==="merch"?.82:room==="upstairs"?.08:room==="roof"?.12:room==="quay"&&listener.x>3&&listener.z<10.9?.18:0;
    arcadeLayer.gain.setTargetAtTime(arcadeLevel, now, .32);
    arcadeFilter?.frequency.setTargetAtTime(room==="upstairs"?510:room==="shop"?18000:room==="merch"?9000:850,now,.32);
    // Skatepark tracklist: open only at the Freeride Pier. The coastal
    // passage layers above are zero there, so the Symphony is silent at the park.
    skateLayer.gain.setTargetAtTime(room === "freeride" ? SKATE_GAIN : 0, now, room === "freeride" ? .25 : .30);
    // The real Rail & latch motif carries through Behind the Headland and the
    // glasshouse approach, so it keeps playing while Fiji talks to the Jelly
    // Ghost. The same 36-48 s stem slice keeps the shared bar-clock timing as
    // Offshore Voices; it releases inside Coonglove & Glass.
    railGoal = listener.room === "coonglove" ? 0 : clamp(weights[4] + weights[5], 0, 1);
    railLayer.gain.setTargetAtTime(railGoal, now, .04);
    if (!glassArmed && !glassPending && weights[5] < .06 && target[5] < .06) glassArmed = true;
    if (glassArmed && !glassPending && active && ctx.state === "running" && !document.hidden && weights[5] >= .36) {
      glassArmed = false;
      glassPending = true;
      glassBase = nextSlot(2.00, now);
    }
  }
  function tick() {
    if (!ctx) return;
    const now = ctx.currentTime;
    const canPlay = active && ctx.state === "running" && !document.hidden;
    if (!canPlay) {
      if (echoMedia&&(!echoMedia.paused||echoPlayPending))stopNativeEcho(false);
      if (loopsRunning||loopNodes.length) stopLoops();
      else pauseNativeStems();
      lastTick = now; lastHorizon = now; lastWeight = now;
      return;
    }
    ensureLoops();
    startSkate();
    if (now - lastTick > .11) { lastTick = now; updateWeights(false); }
    syncNativeStems();nativeVolume();
    const horizon = now + .42;
    if (lastHorizon < now - .5 || lastHorizon > now + .6) lastHorizon = now;
    if (ready && loopsRunning) {
      for (const m of MARKS) {
        if (weights[m.section] < .14) continue;
        const occ = origin + BAR * Math.floor((now + .001 - origin - m.off) / BAR) + m.off;
        if (occ > now - .07 && occ <= horizon && occ > m.last) { counts[m.key]++; m.last = occ; }
      }
    }
    if (glassPending) {
      // Leaving the shop approach before the clock slot cancels the pending phrase
      // and re-arms it for the next approach episode.
      if (targets[5] < .08) { glassPending = false; glassArmed = true; }
      else {
        if (glassBase < now - .07) glassBase = nextSlot(2.00, now);
        if (glassBase <= horizon) { fireGlass(Math.max(glassBase, now + .006)); glassPending = false; }
      }
    }
    lastHorizon = horizon;
  }
  function presence() {
    // The skatepark tracklist holds the park, so the legacy exterior melody
    // and the recorded-symphony surf balance stay off there, even if a
    // Symphony stem failed to load.
    if (listener.room === "freeride") return skateStation === "echoddt" ? (echoDead() ? 0 : 1) : (skateBufs.some(Boolean) || !!skateIdentBuf ? 1 : 0);
    const audible=i=>stemVoices.has("music"+i)||nativeStemPlaying("music"+i);
    if(listener.room==="coonglove"&&!audible(3))return 0;
    if (listener.room === "shop" || listener.room === "merch" || listener.room === "upstairs" || listener.room === "roof") return stemVoices.has("arcade")||nativeStemPlaying("arcade")?1:0;
    return clamp(weights.reduce((sum,w,i)=>sum+(audible(i)?w*(i===4?.85:i===5?.6:1):0),0),0,1);
  }

  // ---------- public API ----------
  function attach(context, destination) {
    if (ctx) return api;
    ctx = context; out = destination;
    origin = ctx.currentTime; lastHorizon = origin; lastTick = origin; lastWeight = origin;
    musicOut = ctx.createGain(); musicOut.gain.value = 0; musicOut.connect(out);
    envOut = ctx.createGain(); envOut.gain.value = 0; envOut.connect(out);
    tailMusic = ctx.createGain(); tailMusic.gain.value = 1; tailMusic.connect(musicOut);
    surfRoom = ctx.createBiquadFilter(); surfRoom.type = "lowpass"; surfRoom.frequency.value = 2400; surfRoom.Q.value = .5; surfRoom.connect(envOut);
    for (let i = 0; i < 6; i++) {
      musicLayers[i] = ctx.createGain(); musicLayers[i].gain.value = 0; musicLayers[i].connect(musicOut);
      surfLayers[i] = ctx.createGain(); surfLayers[i].gain.value = 0; surfLayers[i].connect(surfRoom);
    }
    railLayer = ctx.createGain(); railLayer.gain.value = 0; railLayer.connect(musicOut);
    arcadeLayer = ctx.createGain(); arcadeLayer.gain.value = 0; arcadeFilter=ctx.createBiquadFilter();arcadeFilter.type="lowpass";arcadeFilter.frequency.value=18000;arcadeLayer.connect(arcadeFilter);arcadeFilter.connect(musicOut);
    skateLayer = ctx.createGain(); skateLayer.gain.value = 0; skateLayer.connect(musicOut);
    indoor = ctx.createGain(); indoor.gain.value = 0; indoor.connect(envOut);
    buildIndoorBeds();
    loadStems(); // Radio PCM is decoded only when the player is at the pier.
    timer = setInterval(tick, 110);
    // If a browser denies automatic playback, retry only on real user input.
    window.addEventListener?.("pointerdown",()=>{if(localEcho()&&echoNeedsGesture)startNativeEcho(true);syncNativeStems(true)});
    window.addEventListener?.("keydown",()=>{if(localEcho()&&echoNeedsGesture)startNativeEcho(true);syncNativeStems(true)});
    document.addEventListener?.("visibilitychange",()=>{if(localEcho())startNativeEcho();syncNativeStems()});
    window.addEventListener?.("pagehide",()=>{stopNativeEcho(false);pauseNativeStems()});
    return api;
  }
  function setLevels(music = .45, environment = .62,masterLevel = .65*.40) {
    nativeMusic=clamp(music,0,1);nativeMaster=clamp(masterLevel,0,1);nativeVolume();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Mixed to sit near the dialogue bus so the melody matches character speech.
    musicOut.gain.setTargetAtTime(clamp(music, 0, 1) * MUSIC_GAIN, t, .08);
    envOut.gain.setTargetAtTime(clamp(environment, 0, 1) * ENV_GAIN, t, .08);
    syncNativeStems();
  }
  function setEnabled(value) {
    const next = !!value;
    if (next && !active && ctx) { lastHorizon = ctx.currentTime; lastTick = ctx.currentTime; lastWeight = 0; }
    active = next;
    if(active&&localEcho()&&skateStation==="echoddt")startNativeEcho();
    if(active){ensureLoops();syncNativeStems();}
    if (!active && ctx) { glassArmed = true; glassPending = false; stopLoops(); stopGlass(); }
  }
  function setListener(state) {
    if (!state) return;
    const previous=listener.room;
    listener = { room: state.room || "quay", x: state.x ?? 0, z: state.z ?? 7.55, cgSurface: state.cgSurface||"ground", station: state.mobility?.station === "echoddt" ? "echoddt" : "aquarium" };
    if(previous==="freeride"&&listener.room!=="freeride"){
      stopSkate(false);
      // Several minutes of stereo PCM are unnecessary on the home coastline.
      // Keep the playlist position, not the decoded tracks. Ignore stale loads.
      skateLoadEpoch++;skateBuffersLoading=false;skateBuffersLoaded=false;skateBufs=[];skateIdentBuf=null;
      echoReq++;echoWant=-1;echoBuf=null;echoBufIndex=-1;
    }
    if (listener.station !== skateStation) setStation(listener.station);
    if(previous!=="freeride"&&listener.room==="freeride")startSkate();
    if(localEcho()&&skateStation==="echoddt")startNativeEcho();
    if (!ctx) return;
    if (listener.room !== lastRoom) { lastRoom = listener.room; updateWeights(true); syncNativeStems(); }
    else updateWeights(false);
  }
  function debug() {
    return {
      clock: ctx ? (ctx.currentTime - origin) % LOOP : 0,
      weights: weights.slice(), zones: zonesFor(listener), listener: { ...listener },
      glassArmed, glassPending, glassBase, lastGlassAt, counts: { ...counts }, active, state: ctx?.state || "none",
      ready, loading, loadError, loadedMusic:musicBuf.map(Boolean), nativeStemError,nativeMusicFiles:[...nativeStems.values()].filter(n=>!n.audio.paused).map(n=>n.audio.src), homeMix, homeOpen, musicGains:musicLayers.map(n=>n.gain.value), surfGains:surfLayers.map(n=>n.gain.value), musicBus:musicOut?.gain.value??0, envBus:envOut?.gain.value??0, loopsRunning, loopNodes: loopNodes.length, glassPlaying: !!glassVoice, railGoal, railGain: railLayer?.gain.value ?? 0,
      arcadeGain: arcadeLayer?.gain.value ?? 0, skateGain: skateLayer?.gain.value ?? 0, skateReady: skateBufs.some(Boolean), skateLoading:skateBuffersLoading, skateIdentReady: !!skateIdentBuf, skateTrack: skatePlayingIdent ? SKATE_IDENT.title : SKATE_TRACKS[skateIndex]?.title || "", surfCutoff: surfRoom?.frequency.value ?? 0,
      station: skateStation, echoIndex, echoTrack: skateStation === "echoddt" && !echoDead() ? ECHO_TRACKS[echoIndex]?.title || "" : "", echoReady: localEcho()?!!echoMedia&&echoMedia.readyState>=2:!!echoBuf, echoNative:localEcho(), echoPlaying:localEcho()?echoMediaPlaying:loopNodes.some(n=>n.__echo), echoMediaPath:echoMediaIndex>=0?ECHO_TRACKS[echoMediaIndex].file:"", echoMediaVolume:echoMedia?.volume??0, echoBufferIndex: echoBufIndex, echoWant, echoError, echoBad: [...echoBad], echoCount: ECHO_TRACKS.length, echoOrder: echoOrder.slice(), echoPos, echoShuffles,
      route: ROUTE.map(p => p.slice()), bounds: BOUNDS.slice(), score: SCORE
    };
  }
  const api = { attach, setJournalFocusSource(fn){journalFocusSource=typeof fn==="function"?fn:()=>1;},setLevels, setEnabled, setListener, presence, playLatchCue, debug, zonesFor, SCORE, LOOP, BAR, ECHO_TRACKS, SKATE_TRACKS, SKATE_IDENT };
  return api;
})();
