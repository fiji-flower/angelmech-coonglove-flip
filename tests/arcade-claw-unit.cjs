// RC24 arcade unit checks: roof rain sound sync when the storm begins indoors,
// the in-place Ghost Claw overlay, first-win auto-return to the claw machine,
// and the local-only ?arcade=1 test start. No browser or audio device.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const dir = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const ui = read('interface.js'), html = read('index.html'), css = read('disc.css'), expansion = read('expansion.js');

function fnSource(src, name) {
  const m = new RegExp('\\r?\\n  function ' + name + '\\([^]*?\\r?\\n  \\}\\r?\\n').exec(src);
  assert(m, 'missing or unclosed function ' + name);
  return m[0].replace(/^\r?\n/, '');
}

// 1. The storm begins inside the arcade (Tide Tuner win) or with the service key:
//    the roof rain and loud roof drops must start there, not only after leaving.
const victory = fnSource(ui, 'showTideVictory');
assert(victory.includes('S.setStorm?.(E.stormActive(state))'), 'Tide Tuner win syncs the storm sound in the arcade');
assert(ui.includes('record("serviceKey");save();S.setStorm?.(E.stormActive(state));'), 'service key syncs the storm sound in the arcade');
const sound = read('sound.js');
assert(sound.includes('roofTapGain') && sound.includes('roofStorm=storm&&(scene==="shop"||scene==="coonglove")'), 'arcade roof taps stay wired to the storm');
assert(expansion.includes('s.clawReturned=raw.clawReturned===true'), 'clawReturned persists in the memory card');
assert(read('memory.js').includes('best:0,clawReturned:false'), 'a new memory starts with clawReturned false');

// 2. The arcade cabinet markup and styles exist.
for (const id of ['claw-overlay', 'claw-game', 'claw-return']) assert(html.includes('id="' + id + '"'), 'index.html has #' + id);
assert(css.includes('#claw-overlay{') && css.includes('#claw-game{'), 'claw overlay styles');
assert(!html.includes('type="module"'), 'index.html has no module script blocked on file://');
assert(html.includes('<script src="nhi-p01.js" defer></script><script src="claw-holo.js" defer></script>'), 'claw hologram and host load as classic scripts');
assert(html.includes('<script src="local-audio-loader.js" defer></script>'), 'local-file audio loader is loaded');
assert(!/^\s*(import|export)\s/m.test(read('nhi-p01.js')) && !/^\s*(import|export)\s/m.test(read('claw-holo.js')), 'claw scripts have no ES module statements');
assert(fs.existsSync(path.join(dir, 'assets', 'local-audio.js')), 'local-file audio pack exists');
const pack = read('assets/local-audio.js');
for (const key of [
  'assets/audio/olenchic-ufo-fx-154829.mp3',
  'assets/coastal/arcade-loop.wav', 'assets/coastal/glass-phrase.wav', 'assets/coastal/latch-cue.wav',
  'assets/coastal/passage-0-music.wav', 'assets/coastal/passage-0-surf.wav',
  'assets/coastal/passage-1-music.wav', 'assets/coastal/passage-1-surf.wav',
  'assets/coastal/passage-2-music.wav', 'assets/coastal/passage-2-surf.wav',
  'assets/coastal/passage-3-music.wav', 'assets/coastal/passage-3-surf.wav',
  'assets/coastal/passage-4-music.wav', 'assets/coastal/passage-4-surf.wav',
  'assets/coastal/passage-5-music.wav', 'assets/coastal/passage-5-surf.wav',
  'assets/coastal/rail-continue.wav',
  'assets/skatepark/illegal-frequencies-sugarbyte-arrangement.mp3',
  'assets/skatepark/pirate-frequency-fm-station-identity-audition-fm-clear-repeat.mp3',
  'assets/skatepark/the-aquarium-after-dark.mp3',
  'assets/skatepark/thorn-theory-sugarbyte-intercept.mp3'
]) assert(pack.includes('"' + key + '":"'), 'local audio pack has ' + key);
assert(fs.existsSync(path.join(dir, 'heaven-with-a-coin-slot', 'index.html')), 'bundled Ghost Claw page exists');
const clawPage = read('heaven-with-a-coin-slot/index.html');
assert(clawPage.includes('id="counter"') && clawPage.includes('id="prizeReveal"') && clawPage.includes('ghost-claw-state'), 'bundled Ghost Claw page has prize state and the parent bridge');
// Double wins: every ghost that drops into the chute in one grab is counted and queued,
// and physics keeps running briefly so a second falling prize is not frozen out.
assert(clawPage.includes('let prizeActive=null,prizeCamera=null,prizeFocus=null,prizeSettle=0;'), 'claw page keeps a prize settle window');
assert(clawPage.includes("const queuedBefore=prizeQueue.length;for(let i=bodies.length-1;i>=0;i--){let b=bodies[i];if(!b.held&&b.p[0]>B.divider+.15&&b.p[1]<.85)"), 'claw page counts every prize body in the chute');
assert(clawPage.includes('if(prizeQueue.length>queuedBefore){let more=bodies.some(b=>!b.held&&b.p[0]>B.divider+.15&&b.p[1]>=.85);prizeSettle=queuedBefore===0?(more?1.2:0):Math.max(prizeSettle,.6)}'), 'claw page batches extra chute prizes into the same reveal queue');
assert(clawPage.includes("while(acc>=DT&&n<30&&(!prizeQueue.length||prizeSettle>0)){step(DT);if(prizeQueue.length)prizeSettle=Math.max(0,prizeSettle-DT);"), 'claw page keeps stepping while another prize falls');
assert(clawPage.includes("if(prizeQueue.length&&!prizeActive&&!document.hidden&&prizeSettle<=0){acc=0;openPrizeReveal(now)}"), 'claw page opens the reveal after the settle window');
assert(clawPage.includes('function clearPrizeReveal(){prizeQueue.length=0;prizeSettle=0;'), 'claw page clears the settle window on reset');
assert(clawPage.includes('id="arcadeHelp"') && clawPage.includes('id="arcadeMute"'), 'in-game claw panel has tiny help and mute buttons');
assert(clawPage.includes('Press R to restock the pile') && clawPage.includes('Modules with M') && clawPage.includes('Achievements with H') && clawPage.includes('Field Journal with J'), 'How to play lists the R, M, H and J shortcuts');
const quietConst = /const CLAW_RETURN_QUIET=(\d+);/.exec(ui);
assert(quietConst && quietConst[1] === '1500', 'park claw return quiet window is 1.5 s');
assert(fnSource(ui, 'checkClaw').includes('const quiet=now-clawWinAt;'), 'claw return measures the quiet time');
assert(ui.includes('window.open(CLAW_URL,"_blank","noopener")') && ui.includes('if(!overlay||!game){'), 'fallback opens a tab only when the overlay is missing');

// 3. The local-only test start (?arcade=1) is not active on the public host.
const testStart = fnSource(ui, 'arcadeTestStart');
assert(testStart.includes('127\\.0\\.0\\.1|localhost'), 'test start is limited to local hosts');
assert(testStart.includes('get("arcade")!=="1"'), 'test start needs ?arcade=1');
assert(testStart.includes('s.items.push("serviceKey")') && testStart.includes('s.clawReturned=false'), 'test start is in the arcade storm with a fresh first-win flag');
// 3b. The local-only skatepark test start (?skate=1) starts on the board at the park and stays off the public host.
const skateStart = fnSource(ui, 'skateTestStart');
assert(skateStart.includes('127\\.0\\.0\\.1|localhost'), 'skate test start is limited to local hosts');
assert(skateStart.includes('get("skate")!=="1"'), 'skate test start needs ?skate=1');
assert(skateStart.includes('Mob.select(s,"moonmilk")') && skateStart.includes('s.room="freeride"') && skateStart.includes('Mob.pad("moonmilk","freestyle")'), 'skate test start is in the Freeride Pier on Moonmilk');
assert(ui.includes('arcadeTestStart()||skateTestStart()'), 'New Game uses both local test starts');

// 4. clawUrl: every host, GitHub Pages included, loads the bundled Ghost Claw page beside the game.
//    The old external page (fiji-flower.github.io/heaven-with-a-coin-slot) had the sidebar, engineering
//    mode and old how-to, so GitHub Pages showed a stale claw machine next to the preview.
{
  assert(ui.includes('const CLAW_URL="heaven-with-a-coin-slot/index.html";'), 'the claw page URL is the bundled copy in this repo');
  assert(!ui.includes('fiji-flower.github.io/heaven-with-a-coin-slot'), 'GitHub Pages no longer loads the old published claw page');
  assert(clawPage.includes('html.arcade-embed .modebar,html.arcade-embed .labjump,html.arcade-embed #rcPlaytest,html.arcade-embed .releaseFoot,html.arcade-embed .footer,html.arcade-embed aside{display:none!important}'), 'the embedded claw page hides the sidebar');
  assert(clawPage.includes('function setMode(on){if(arcadeEmbed)on=false;'), 'engineering mode is blocked in the embedded claw page');
  assert(clawPage.includes("if(arcadeEmbed){document.documentElement.classList.add('arcade-embed');"), 'the arcade=1 parameter turns on the embedded claw layout');
  for (const loc of [
    { protocol: 'https:', hostname: 'fiji-flower.github.io', href: 'https://fiji-flower.github.io/angelmech-coonglove-flip/index.html' },
    { protocol: 'http:', hostname: '127.0.0.1', href: 'http://127.0.0.1:8787/coonglove-flip/index.html' },
    { protocol: 'file:', hostname: '', href: 'file:///C:/game/index.html' }
  ]) {
    const sandbox = { CLAW_URL: 'heaven-with-a-coin-slot/index.html', location: loc, URL };
    vm.runInNewContext(fnSource(ui, 'clawUrl') + '\nresult=clawUrl();', sandbox);
    assert.equal(sandbox.result, 'heaven-with-a-coin-slot/index.html', 'clawUrl loads the bundled page on ' + (loc.hostname || 'file'));
  }
}

// 4b. The 1 s speech hold: character dialogue holds for 1 s; the arcade entry prompt ("door") is an action and has no hold.
{
  const holdM = /const SPEECH_HOLD=(\d+);/.exec(ui);
  assert(holdM && holdM[1] === '1000', 'speech hold is 1 second');
  const listM = /const CONVERSATION_OBJECTS=(\[[^\]]*\]);/.exec(ui);
  assert(listM, 'conversation object list exists');
  const list = JSON.parse(listM[1]);
  const fn = /function speechHold\(q\)\{[^}]*\}/.exec(ui);
  assert(fn, 'speechHold function exists');
  const sandbox = { CONVERSATION_OBJECTS: list, SPEECH_HOLD: 1000 };
  vm.runInNewContext(fn[0] + '\nresult=[speechHold({object:{id:"ghost"}}),speechHold({object:{id:"jelly"}}),speechHold({object:{id:"pearlArrival"}}),speechHold({object:{id:"door"}}),speechHold({object:{id:"serviceGate"}}),speechHold({object:{id:"cup"}}),speechHold({object:null}),speechHold(null)];', sandbox);
  const r = [...sandbox.result];
  assert.deepEqual(r.slice(0, 3), [1000, 1000, 1000], 'ghost, Jelly Ghost and the Little Jelly pearl arrival hold 1 s');
  assert.deepEqual(r.slice(3), [0, 0, 0, 0, 0], 'the arcade entry prompt and other actions have no hold');
  for (const id of ['ghost', 'signalGhost', 'raccoon', 'roofRaccoon', 'jelly', 'pearlArrival']) assert(list.includes(id), 'character dialogue in the hold list: ' + id);
  const spM = /const CONVERSATION_SPEAKERS=(\[[^\]]*\]);/.exec(ui);
  assert(spM, 'conversation speaker list exists');
  const speakers = JSON.parse(spM[1]);
  assert(speakers.includes('Little Jelly') && speakers.includes('Fiji'), 'Little Jelly lines count as character dialogue');
  assert(ui.includes('CONVERSATION_OBJECTS.includes(q.object?.id)&&CONVERSATION_SPEAKERS.includes(speaker)'), 'the thought/speech style uses the same character lists as the hold');
  const lockFn = /function speechLocked\(\)\{[^}]*\}/.exec(ui);
  assert(lockFn, 'speechLocked function exists');
  const lockBox = { CONVERSATION_OBJECTS: list, SPEECH_HOLD: 1000, clock: 1000, speech: { shownAt: 1000, object: { id: 'pearlArrival' } } };
  lockBox.performance = { now: () => lockBox.clock };
  vm.runInNewContext(fn[0] + '\n' + lockFn[0] + '\nconst out=[];clock=1500;out.push(speechLocked());clock=1999;out.push(speechLocked());clock=2000;out.push(speechLocked());speech={shownAt:1000,object:{id:"door"}};clock=1001;out.push(speechLocked());result=out;', lockBox);
  assert.deepEqual([...lockBox.result], [true, true, false, false], 'character dialogue locks for 1 s and the arcade entry prompt responds at once');
  assert(ui.includes('object:{id:"pearlArrival"') && ui.includes('["Little Jelly","For you, my lady.",{pearlCue:"give"}]'), 'the pearl arrival talk is the Little Jelly dialogue');
}

// 5. Drive the real overlay functions from interface.js with a small stub page.
{
  const names = ['playClaw', 'clawDoc', 'clawProgress', 'checkClaw', 'closeClaw', 'awardPlush'];
  const code = `
const CLAW_URL="heaven-with-a-coin-slot/index.html";
const CLAW_FRONT={x:2.81,z:2.09,face:-1.0108};
const CLAW_RETURN_QUIET=${quietConst[1]};
let clawOpen=false,clawWatch=0,clawPrizes=0,clawWinSeen=false,clawRevealSeen=false,clawWinAt=0,clawSoundWasOn=false,clawBridgeState=null,clawAwardSeq=0,clawRevealOpen=false,clawAwarded=false;
let clawDismissed=false,soundOn=true,inGame=true,noteTimer=0;
const state={room:"shop",x:0,z:0,yaw:0,face:0,items:[]};
const PLUSH_NAMES={mallowbite:"plushMallowbite",duck:"plushDuck"};
const D={plushies:{plushMallowbite:{name:"Mallowbite"},plushDuck:{name:"Duck"}}};
const E={firstPlush:s=>s.items.find(id=>D.plushies[id])||"",argentReady:s=>!s.argentNameRevealed&&!!E.firstPlush(s)};
const Inhabiting={hold(s,id){s.inhabiting={...s.inhabiting,held:id};return true;}};
function argentFirstWin(){events.push("argent.introduction");state.argentNameRevealed=true;}
const Reliquary={recordAcquired(){}};
const panel={open:false},transition=null;
const events=[];
const clearEvents=()=>{events.length=0;};
const nodes={
  "claw-overlay":{hidden:true},
  "claw-game":{src:"",focus(){events.push("game.focus");},contentDocument:null},
  "toast":{hidden:true,textContent:""},
  "world":{focus(){events.push("world.focus");}}
};
const $=id=>nodes[id];
const S={enable(v){events.push("sound."+v);return Promise.resolve(v);},chime(){events.push("chime");}};
const world=nodes.world;
const toast=t=>{events.push("toast:"+t);nodes.toast.textContent=t;};
const syncLock=()=>events.push("syncLock");
const save=()=>events.push("save");
const holo={inviteOn:false,open(){this.inviteOn=true;events.push("holo.open");},close(){this.inviteOn=false;events.push("holo.close");},invite(){return this.inviteOn;}};
const clawHolo=holo;
const ensureClawHolo=()=>holo;
const explorer={setRoom(s){events.push("setRoom:"+s.x+","+s.z+","+s.face);}};
const clawUrl=()=>"http://test.local/heaven-with-a-coin-slot/";
const window={open(u){events.push("window.open:"+u);}};
const intervals=[];
const setInterval=(fn,ms)=>{intervals.push(fn);return intervals.length;};
const clearInterval=()=>{};
const clearTimeout=()=>{};
const requestAnimationFrame=cb=>cb();
` + names.map(n => fnSource(ui, n)).join('\n') + `
// A. Play opens in place, quietens the arcade score and blocks walking.
holo.inviteOn=true;
playClaw();
assert.equal(nodes["claw-overlay"].hidden,false,"overlay shown");
assert.equal(clawOpen,true,"clawOpen");
assert(nodes["claw-game"].src.startsWith("http://test.local/heaven-with-a-coin-slot/?arcade=1&t="),"same-origin iframe url " + nodes["claw-game"].src);
assert(!events.includes("window.open"),"no new tab");
assert(events.includes("sound.false"),"arcade score quiet while the claw game sounds");
assert(events.includes("syncLock"),"explorer blocked");
assert.equal(holo.invite(),false,"hologram invite closed");
const srcBefore=nodes["claw-game"].src;clearEvents();playClaw();
assert.equal(nodes["claw-game"].src,srcBefore,"a second play call is ignored");

// B. A win while the prize reveal shows does not cut the reveal short.
const counter={textContent:"ATTEMPTS 03 / PRIZES 00"},reveal={hidden:true};
nodes["claw-game"].contentDocument={getElementById:id=>id==="counter"?counter:id==="prizeReveal"?reveal:null};
intervals[0]();
assert(!state.clawReturned,"nothing yet");
counter.textContent="ATTEMPTS 04 / PRIZES 01";reveal.hidden=false;
intervals[0]();
assert.equal(nodes["claw-overlay"].hidden,false,"reveal open keeps the game");
assert(!state.clawReturned,"no return during the reveal");

// C. When the first prize reveal closes, Fiji waits out the quiet time, then returns to the arcade floor in front of the claw machine.
reveal.hidden=true;clearEvents();intervals[0]();
assert.equal(nodes["claw-overlay"].hidden,false,"overlay stays open just after the reveal closes");
assert(!state.clawReturned,"no return before the quiet time");
clock+=1600;intervals[0]();
assert.equal(nodes["claw-overlay"].hidden,true,"overlay closed after first win");
assert.equal(clawOpen,false,"clawOpen false");
assert.equal(state.clawReturned,true,"first win flag saved");
assert.equal(state.x,CLAW_FRONT.x,"front x");assert.equal(state.z,CLAW_FRONT.z,"front z");
assert.equal(state.yaw,CLAW_FRONT.face,"faces the cabinet");assert.equal(state.face,CLAW_FRONT.face,"face set");
assert(events.includes("setRoom:"+CLAW_FRONT.x+","+CLAW_FRONT.z+","+CLAW_FRONT.face),"room rebuilt at the claw machine");
assert.equal(holo.invite(),true,"hologram invite ready to play again");
assert(events.includes("toast:Prize recovered · Sticky Ghosts Arcade"),"return toast");
assert(events.includes("sound.true"),"arcade score restored");
assert(events.includes("save"),"memory card saved");
assert.equal(nodes["claw-game"].src,"about:blank","claw frame unloaded");

// D. Every later win returns too, after the reveal closes and the quiet wait, even while Fiji holds a plushie.
state.inhabiting={held:"plushMallowbite"};
playClaw();
assert.equal(clawOpen,true,"second play opens");
const counter2={textContent:"ATTEMPTS 01 / PRIZES 00"},reveal2={hidden:true};
nodes["claw-game"].contentDocument={getElementById:id=>id==="counter"?counter2:id==="prizeReveal"?reveal2:null};
intervals[1]();
counter2.textContent="ATTEMPTS 02 / PRIZES 01";reveal2.hidden=false;intervals[1]();
assert.equal(nodes["claw-overlay"].hidden,false,"reveal open keeps a later win");
reveal2.hidden=true;clearEvents();intervals[1]();
assert.equal(nodes["claw-overlay"].hidden,false,"later win waits out the quiet time");
assert(!events.some(e=>e.startsWith("setRoom")),"no early return on a later win");
clock+=1600;intervals[1]();
assert.equal(nodes["claw-overlay"].hidden,true,"later win returns after the quiet time");
assert.equal(clawOpen,false,"later win closes the claw game");
assert(events.includes("setRoom:"+CLAW_FRONT.x+","+CLAW_FRONT.z+","+CLAW_FRONT.face),"later win rebuilds the room at the claw machine");
assert.equal(state.inhabiting.held,"plushMallowbite","held plushie stays in Fiji's arms");
assert.equal(nodes["claw-game"].src,"about:blank","later win frame cleared");

// E. If the reveal never shows, the first win still returns after the 6 s fallback.
state.clawReturned=false;playClaw();
const counter3={textContent:"ATTEMPTS 01 / PRIZES 00"},reveal3={hidden:true};
nodes["claw-game"].contentDocument={getElementById:id=>id==="counter"?counter3:id==="prizeReveal"?reveal3:null};
intervals[2]();counter3.textContent="ATTEMPTS 02 / PRIZES 01";clock=2000;intervals[2]();
assert.equal(nodes["claw-overlay"].hidden,false,"waits for the reveal");
clock=9000;intervals[2]();
assert.equal(nodes["claw-overlay"].hidden,true,"fallback returns after 6 s");
assert.equal(state.clawReturned,true,"flag set on fallback");
assert.equal(clawOpen,false,"closed");

// F. Cross-origin local-file bridge: prize state arrives by postMessage.
state.clawReturned=false;playClaw();
const tickF=intervals[intervals.length-1];
nodes["claw-game"].contentDocument=null;
clawBridgeState={prizesText:"ATTEMPTS 01 / PRIZES 00",reveal:false};tickF();
clawBridgeState={prizesText:"ATTEMPTS 02 / PRIZES 01",reveal:true};tickF();
assert.equal(nodes["claw-overlay"].hidden,false,"bridge reveal open keeps the game");
clawBridgeState={prizesText:"ATTEMPTS 02 / PRIZES 01",reveal:false};clearEvents();tickF();
assert.equal(nodes["claw-overlay"].hidden,false,"bridge waits out the quiet time");
clock+=1600;tickF();
assert.equal(nodes["claw-overlay"].hidden,true,"bridge first win returns after reveal");
assert.equal(state.clawReturned,true,"bridge flag saved");
assert.equal(clawBridgeState,null,"bridge state cleared on close");

// G. A double win: two prizes in one grab show both reveals before the first-win return.
state.clawReturned=false;playClaw();
const counter4={textContent:"ATTEMPTS 01 / PRIZES 00"},reveal4={hidden:true};
nodes["claw-game"].contentDocument={getElementById:id=>id==="counter"?counter4:id==="prizeReveal"?reveal4:null};
const tickG=intervals[intervals.length-1];
tickG();
counter4.textContent="ATTEMPTS 02 / PRIZES 02";reveal4.hidden=false;clock+=300;tickG();
assert.equal(nodes["claw-overlay"].hidden,false,"double win opens the first reveal");
reveal4.hidden=false;clock+=300;tickG();
assert.equal(nodes["claw-overlay"].hidden,false,"second reveal stays open");
reveal4.hidden=true;clock+=300;tickG();
assert.equal(nodes["claw-overlay"].hidden,false,"no return between double-win reveals");
assert(!state.clawReturned,"double win has not returned yet");
// A late prize that extends the win keeps the overlay open.
counter4.textContent="ATTEMPTS 02 / PRIZES 03";reveal4.hidden=false;clock+=300;tickG();
assert.equal(nodes["claw-overlay"].hidden,false,"late prize keeps the overlay open");
reveal4.hidden=true;clock+=300;tickG();
assert.equal(nodes["claw-overlay"].hidden,false,"quiet wait restarts after a late prize");
assert(!state.clawReturned,"late prize has not returned yet");
clearEvents();clock+=1500;tickG();
assert.equal(nodes["claw-overlay"].hidden,true,"double win returns after all reveals close");
assert.equal(state.clawReturned,true,"double win flag saved");
assert(events.includes("setRoom:"+CLAW_FRONT.x+","+CLAW_FRONT.z+","+CLAW_FRONT.face),"double win rebuilds the room at the claw machine");
assert(events.includes("toast:Prize recovered \u00b7 Sticky Ghosts Arcade"),"double win return toast");

// H. Several checks while one reveal stays open store exactly one copy.
state.clawReturned=false;state.items.length=0;playClaw();
const tickH=intervals[intervals.length-1];
const cH={textContent:"ATTEMPTS 01 / PRIZES 00"},rH={hidden:true,dataset:{}},nH={textContent:""};
nodes["claw-game"].contentDocument={getElementById:id=>id==="counter"?cH:id==="prizeReveal"?rH:id==="prizeName"?nH:null};
tickH();cH.textContent="ATTEMPTS 02 / PRIZES 01";rH.hidden=false;rH.dataset.revealSeq="1";nH.textContent="Mallowbite";
for(let i=0;i<6;i++)tickH();
assert.deepEqual(state.items,["plushMallowbite"],"one open reveal stores one copy across repeated ticks, got "+JSON.stringify(state.items));
assert.equal(state.firstPlushId,"plushMallowbite","first exact prize recorded");
rH.hidden=true;clearEvents();tickH();clock+=1600;tickH();
assert.equal(nodes["claw-overlay"].hidden,true,"single prize returns after the quiet wait");
assert(events.includes("argent.introduction"),"first confirmed prize triggers introduction");
assert.equal(state.inhabiting.held,"plushMallowbite","first prize equipped before room rebuild");
assert.equal(state.argentNameRevealed,true,"sample introduction revealed name");

// I. A two-in-one win that shows the same plushie in two reveals stores exactly two copies.
state.clawReturned=false;state.items.length=0;playClaw();
const tickI=intervals[intervals.length-1];
const cI={textContent:"ATTEMPTS 01 / PRIZES 00"},rI={hidden:true,dataset:{}},nI={textContent:""};
nodes["claw-game"].contentDocument={getElementById:id=>id==="counter"?cI:id==="prizeReveal"?rI:id==="prizeName"?nI:null};
tickI();cI.textContent="ATTEMPTS 02 / PRIZES 02";rI.hidden=false;rI.dataset.revealSeq="1";nI.textContent="Mallowbite";
for(let i=0;i<5;i++)tickI();
assert.deepEqual(state.items,["plushMallowbite"],"first reveal of the double win stores one copy");
// The second queued reveal opens back to back with no hidden gap and the same plushie name.
rI.dataset.revealSeq="2";nI.textContent="Mallowbite";
for(let i=0;i<5;i++)tickI();
assert.deepEqual(state.items,["plushMallowbite","plushMallowbite"],"double win with the same plushie stores exactly two copies, got "+JSON.stringify(state.items));
rI.hidden=true;clearEvents();tickI();
assert.equal(nodes["claw-overlay"].hidden,false,"double win waits out the quiet time after both reveals");
clock+=1600;tickI();
assert.equal(nodes["claw-overlay"].hidden,true,"double win with duplicate plushies returns to the arcade");
assert(!events.includes("argent.introduction"),"later prize never restarts Argent's introduction");

console.log("PASS arcade claw: in-place overlay, muted arcade score, prize reveal kept, quiet wait, every win returns to the claw machine, double win shows both reveals, held plushie kept, fallback return, local-file bridge");
`;
  const sandbox = { assert, console, clock: 1000 };
  sandbox.performance = { now: () => sandbox.clock };
  vm.runInNewContext(code, sandbox);
}

// 6. Winning the same plushie twice stores both copies in Fiji's pocket.
{
  const sandbox={assert,console,state:{items:[]},clawAwarded:false,E:{firstPlush:s=>s.items[0]||""},D:{plushies:{plushMallowbite:{name:"Mallowbite"},plushDuck:{name:"Duck"}}},PLUSH_NAMES:{mallowbite:"plushMallowbite",duck:"plushDuck"},toasts:[],toast(t){sandbox.toasts.push(t);},save(){},S:{chime(){}},Reliquary:{recordAcquired(){}}};
  vm.runInNewContext(fnSource(ui,'awardPlush')+'\nassert.equal(awardPlush("Mallowbite"),true);assert.equal(awardPlush("Duck"),true);assert.equal(awardPlush("Mallowbite"),true);',sandbox);
  assert.deepEqual(sandbox.state.items,["plushMallowbite","plushDuck","plushMallowbite"],"a plushie won twice is stored twice");
  assert.equal(sandbox.toasts.length,3,"each win shows a toast");
  assert(sandbox.toasts[2].includes("2 in Fiji’s pocket"),"second copy reports two in the pocket: "+sandbox.toasts[2]);
}

console.log('PASS arcade storm sync: Tide Tuner win and service key start the roof rain and loud roof drops in the arcade');
console.log('PASS arcade claw markup, same-origin URL, persistent flag and local-only ?arcade=1 test start');
