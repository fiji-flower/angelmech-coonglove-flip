// Emergency checkpoint: the pause menu offers Travel to Arcade under Resume, and
// the sitting overlay offers a Menu button so a stuck rest can still reach it.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const dir = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const html = read('index.html'), iface = read('interface.js');
const restAt = html.indexOf('id="evening-rest"'), restEnd = html.indexOf('</div></div><div id="speech"', restAt);
const restMarkup = html.slice(restAt, restEnd);
assert(restMarkup.includes('<button id="evening-exit">Get up</button><button id="evening-menu" type="button" title="Open the pause menu · Travel to Arcade if you are stuck in the room">Menu</button>'), 'the sitting overlay has a Menu button for the pause menu');
assert(iface.includes('$("evening-menu").onclick=()=>pause();'), 'the sitting Menu button opens the pause menu');
assert(iface.includes('const resume=btn("Resume",()=>closePanel()),travel=btn("Travel to Arcade",travelToArcade);') && iface.includes('list.append(resume,travel,el("p","Emergency checkpoint · use this if Fiji gets stuck.","small"));'), 'Travel to Arcade sits directly under Resume in the pause menu with a visible emergency hint');
assert(iface.includes('If Fiji gets stuck, open the pause menu and choose Travel to Arcade. It puts her at a safe checkpoint on the arcade floor.'), 'the manual explains the emergency checkpoint');

const start = iface.indexOf('  function travelToArcade(){'), end = iface.indexOf('  function pause(){', start);
assert(start > 0 && end > start, 'travelToArcade function exists');
const src = iface.slice(start, end);
function sandbox(overrides = {}) {
  const calls = [];
  const base = {
    calls, inGame: true, transition: null, panel: { open: true }, eveningRest: { id: 'ocean' }, clawOpen: true,
    deckPending: true, deckTimer: 77, explorer: { isRiding: () => true, parkRide: () => calls.push(['parkRide']) },
    D: { rooms: { shop: { start: [0, 3.87, 0] } } },
    clearTimeout: id => calls.push(['clearTimeout', id]),
    closePanel: restore => { base.panel.open = false; calls.push(['closePanel', restore]); },
    endEveningRest: refocus => { base.eveningRest = null; calls.push(['endEveningRest', refocus]); },
    closeClaw: focus => { base.clawOpen = false; calls.push(['closeClaw', focus]); },
    stopSpeech: focus => calls.push(['stopSpeech', focus]),
    visit: (id, door, spawn) => calls.push(['visit', id, door, spawn]),
  };
  Object.assign(base, overrides);
  return base;
}
function run(sb) { vm.runInNewContext(src + '; travelToArcade();', sb); return sb.calls; }
{
  const sb = sandbox(), calls = run(sb);
  assert.deepEqual(calls, [['closePanel', false], ['endEveningRest', false], ['closeClaw', false], ['stopSpeech', false], ['clearTimeout', 77], ['parkRide'], ['visit', 'shop', false, [0, 3.87, 0]]], 'travel cleans up the panel, rest, claw overlay, speech, receiver timer, ride and then visits the fixed arcade floor checkpoint');
  assert.equal(sb.panel.open, false); assert.equal(sb.eveningRest, null); assert.equal(sb.clawOpen, false); assert.equal(sb.deckPending, false);
}
{
  const sb = sandbox({ transition: {} });
  assert.deepEqual(run(sb), [], 'travel does nothing during a room transition');
}
{
  const sb = sandbox({ inGame: false });
  assert.deepEqual(run(sb), [], 'travel does nothing before a game starts');
}
{
  const calls = [];
  const sb = sandbox({ panel: { open: false }, eveningRest: null, clawOpen: false, explorer: { isRiding: () => false, parkRide: () => calls.push('parkRide') } });
  const out = run(sb);
  assert(!out.some(c => Array.isArray(c) && c[0] === 'parkRide'), 'travel does not touch the board when Fiji is not riding');
  assert.deepEqual(out.at(-1), ['visit', 'shop', false, [0, 3.87, 0]]);
}
console.log('PASS emergency Travel to Arcade: button under Resume, sitting Menu entry, clean recovery from rest, overlay, ride and timer, and safe arcade floor checkpoint');
