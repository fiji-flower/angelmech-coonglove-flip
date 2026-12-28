const assert=require("node:assert/strict"),fs=require("fs");
global.window=global;global.matchMedia=()=>({matches:true});
require('../stereo.js');
let duck=false;
const audio={currentTime:0,duration:42,readyState:0,paused:true,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},removeAttribute(){this.src=''},load(){this.readyState=this.src?4:0;this.currentTime=0;this.onloadedmetadata?.()}};
const deck=LanceDeck.create({audio,duck:v=>duck=v}),wait=()=>new Promise(r=>setTimeout(r,6));
(async()=>{
for(let i=0;i<3;i++){
 deck.act('pick',i);deck.act('insert');assert.equal(deck.phase,'insert');await wait();assert(deck.loaded);
 for(let side=0;side<2;side++){
  assert(fs.existsSync(__dirname+'/../'+audio.src));assert.equal(deck.snapshot().side,side);
  deck.act('play');await wait();assert(deck.playing&&duck);deck.act('seek',13);deck.act('play');assert(!deck.playing&&!duck);
  const saved=deck.snapshot();deck.restore(saved);assert.equal(audio.currentTime,13);assert(!deck.playing);
  deck.act('play');await wait();deck.mix(0);assert(!deck.playing);deck.mix(1);deck.act('stop');assert.equal(audio.currentTime,0);
  if(!side){deck.act('flip');await wait()}
 }
 deck.act('eject');await wait();assert(!deck.loaded);assert(!audio.src)
}
console.log('PASS six sources, transport, resume, mute and score switching')
})()
