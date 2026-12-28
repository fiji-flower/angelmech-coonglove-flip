const fs=require('fs'),assert=require('node:assert/strict');
global.window=global;require('../data/disc.js');require('../coast-geometry.js');
const g=TuesdayCoast.garden,a=g.read(),now=Date.now();
assert.equal(a.beds.length,16);assert.equal(a.beds.filter((_,i)=>g.parent(i)<0).length,10);
for(const i of [0,3,6,8,11,14]){
 assert(g.act(a,i,'take',null,now));assert(!g.act(a,i,'take',null,now+59999));assert(!g.act(a,i,'sow',0,now));
}
assert.deepEqual(a.bag,[2,2,2,0,0,0,0,0,0]);
for(const k of [0,1,2]){
 const i=[1,2,4][k];assert(g.act(a,i,'sow',k,now));assert(!g.act(a,i,'sow',k,now));
 assert.equal(g.progress(a.beds[i],now),0);assert(g.act(a,i,'mist',null,now));assert(!g.act(a,i,'mist',null,now));
 assert(!g.act(a,i,'take',null,now+59999));assert(g.act(a,i,'take',null,now+60000));assert(!g.act(a,i,'take',null,now+60001));
}
assert(!g.act(a,1,'move',0));assert(g.act(a,1,'move',2));assert.equal(a.beds[2].kind,0);
assert(g.act(a,2,'move',15));assert(!a.beds[2]);assert.equal(a.beds[15].last,now+60000);
assert.deepEqual(g.read(JSON.parse(JSON.stringify(a)),now+65000),a);
assert(!g.act(a,15,'take',null,now+119999));assert(g.act(a,15,'take',null,now+120000));
assert(g.act(a,15,'return'));assert(!g.act(a,15,'return'));
assert.equal(g.read({bag:[-3,1e6],beds:[{kind:1},{kind:9}]}).beds[1],null);
const state={room:'coonglove',cgSurface:'ground',x:76.55,z:28.03};
assert.equal(g.nearest(state),0);assert.equal(g.nearest({...state,cgSurface:'pool'}),-1);
let gameFrame=0,all=[],section='garden',panel={open:true},count=0;
const save=()=>count++,requestAnimationFrame=()=>1,closePanel=()=>{},page=()=>all=[];
function el(tag,text,cls){const b={text,cls,style:{setProperty(){}},classList:{toggle(){}},append(...nodes){this.lastChild=nodes.at(-1)},setAttribute(){},replaceChildren(){}};all.push(b);return b}
const p=t=>el('p',t),btn=(t,click,cls)=>Object.assign(el('button',t,cls),{click}),body=el('div');
const src=fs.readFileSync(__dirname+'/../interface.js','utf8');
eval(src.slice(src.indexOf('  function openGarden('),src.indexOf('  function cyclePool('))+';openGarden(0)');
function hit(b){assert(b&&!b.disabled&&!b.hidden);b.click()}
const click=t=>hit(all.find(b=>b.text===t)),tray=i=>hit(all.filter(b=>b.cls==='bot-slot')[i]);
click('Collect seed');tray(1);hit(all.find(b=>b.cls==='bot-seed'));click('Mist · 30s boost');click('Move / swap');tray(10);
assert.equal(state.garden.beds[10].kind,0);assert(state.garden.beds[10].mist);assert.equal(count,4);
click('Return to seed');click('Reset growth and recover seed');assert.equal(state.garden.bag[0],1);
console.log('PASS all species, tray actions, progress, cooldown, inventory, swap and recovery');
const legacy=g.read({bag:[1,2,3],beds:[null,{kind:2,start:now-10000,mist:true,last:0}]});
assert.deepEqual(legacy.bag,[1,2,3,0,0,0,0,0,0]);assert.equal(legacy.beds[1].start,now-10000);
for(const [r,[x,y]] of g.pairs.entries()){
 const a=g.read(),light=g.tone[r+3];
 assert.equal(g.cross(a,x,y,light),null);a.bag[x]=a.bag[y]=9;
 assert.equal(g.cross(a,x,x,light),null);
 assert.equal(g.chance(a,r,light),.2);assert.equal(g.chance(a,r,(light+1)%3),.05);
 for(let j=0;j<5;j++)assert.equal(g.cross(a,x,y,light,()=>.2).rare,null);
 const b=g.read(JSON.parse(JSON.stringify(a)));
 assert.equal(g.chance(b,r,light),1);
 assert.equal(g.cross(b,y,x,light,()=>.99).rare,r+6);
 assert.equal(b.bag[r+3],6);assert.equal(b.bag[r+6],1);assert.equal(b.misses[r],0);
 assert.equal(b.bag[x],3);assert.equal(b.bag[y],3);
 for(const k of [r+3,r+6]){
  assert(g.act(b,1,'sow',k,now));assert(g.act(b,1,'take',null,now+90000));assert.equal(b.beds[1].kind,k);
  assert(g.act(b,1,'return'));assert(g.read(b).known[k-3]);
 }
 assert.equal(g.cross(b,x,y,light,()=>.1999).rare,r+6);
 assert.equal(g.cross(b,x,y,(light+1)%3,()=>.05).rare,null);
 assert.equal(g.cross(b,x,y,(light+1)%3,()=>.0499).rare,r+6);
}
state.garden=g.read({bag:[1,1,0]});
const roomButton=()=>{};
eval(src.slice(src.indexOf('  function foundry('),src.indexOf('  function cyclePool('))+';foundry(0)');
click('Light · Tide Mint');click('Cross seeds');assert.equal(state.garden.bag[3],1);assert(state.garden.known[0]);
click('Choose a seed for A2');hit(all.find(b=>b.text?.includes('Pearl Parasol ×')));assert.equal(state.garden.beds[1].kind,3);
console.log('PASS migration, all recipes, bonus rates, guaranteed seed, propagation and foundry controls');
