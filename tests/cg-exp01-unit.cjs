/* CG-EXP01A integrated movement/geometry/save regression; drives the actual explorer's WASD loop with a deterministic RAF clock. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
const dir=path.resolve(__dirname,'..'),src=f=>fs.readFileSync(path.join(dir,f),'utf8'),load=f=>vm.runInThisContext(src(f),{filename:f});
global.window=global;global.Image=Image;global.innerWidth=1280;let next,now=2000;
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};
global.document={createElement:()=>createCanvas(256,128),addEventListener(){},getElementById:()=>null,hidden:false};
global.addEventListener=()=>{};global.matchMedia=()=>({matches:false});global.ResizeObserver=class{observe(){}};
global.requestAnimationFrame=f=>{next=f;return 1;};global.cancelAnimationFrame=()=>{};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','recognition.js','evening.js','coast-geometry.js','expansion.js','engine.js','models.js','environments.js','jelly.js'])load(f);
global.HoverboardPhysics=require('../mobility/hoverboard-physics.js');global.RooftopCourse=require('../mobility/rooftop-course.js');global.NacreBoardFoundry=require('../mobility/nacre-board-foundry.js');
for(const f of ['mobility/sign-art.js','promenade.js','mobility/integration.js','memory.js','explorer.js'])load(f);
const C=TuesdayCoast,A=C.A,M=TuesdayMemory,G=Tuesday3D,Mob=TuesdayMobility;
assert.equal(A.angle,26);assert(Math.abs(Math.atan((A.high-A.low)/10)*180/Math.PI-26)<1e-9);
assert.equal(A.bed[1]-A.bed[0],14);assert.equal(A.bed[3]-A.bed[2],10);
assert(!C.dry(68,29.71),'moonpool must actually open to ocean');
for(let x=68;x<=90;x+=.20)assert(!C.dry(x,29.71),'continuous wet inlet at '+x);
assert(C.dry(63.5,35.9));assert(TuesdayExpansion.walkable(63.5,35.9,M.fresh()));assert(!TuesdayExpansion.walkable(85.0,23.5,M.fresh()));
assert(C.support('ground',77,21)===0&&C.support('residence',77,21)===A.floor,'overlapping supports distinct');
assert(!C.moveSurface({cgSurface:'ground',x:83.6,z:18},84.25,18),'no sideloading onto stair');
assert(!C.moveSurface({cgSurface:'residence',x:74,z:15.96},74,15.5),'glass wall cannot exit');
assert(!C.moveSurface({cgSurface:'balcony',x:77,z:12.66},77,12.55),'balcony rail blocks edge');
assert(C.support('ground',68,29.71)===null);
assert(!C.objectReach({room:'coonglove',cgSurface:'residence'},{id:'cgPool'}));
function follow(s,pts){for(const [tx,tz] of pts){const n=Math.ceil(Math.hypot(tx-s.x,tz-s.z)/.035),x0=s.x,z0=s.z;
  for(let i=1;i<=n;i++){const x=x0+(tx-x0)*i/n,z=z0+(tz-z0)*i/n,m=C.moveSurface(s,x,z);assert(m,'blocked '+[s.cgSurface,x,z]);assert(Math.abs(m.y-C.height(s.cgSurface,s.x,s.z))<.06,'sudden height change');s.x=x;s.z=z;s.cgSurface=m.surface;}}}
const way=[[82,23.5],[85.1,23.5],[85.1,13.25],[77,13.25],[77,19.8]];
let route={room:'coonglove',cgSurface:'ground',x:82,z:23.5};
for(let i=0;i<10;i++){follow(route,way.slice(1));assert.equal(route.cgSurface,'residence');follow(route,way.slice(0,-1).reverse());assert.equal(route.cgSurface,'ground');}
console.log('PASS exact 26° slope, 14×10 residence, true water inlet, protected gate, ten continuous up/down traversals, hazard/rail/glass/floor isolation');
// Real engine builds the actual world, but test renderer is instrumented to keep hundreds of movement frames fast.
let draws=0,root=null,lastCamera=null;
G.renderer=()=>({mode:'WebGL',setRoot(r){root=r;},draw(eye,aim){assert([...eye,...aim].every(Number.isFinite));lastCamera=[eye.slice(),aim.slice()];draws++;}});
const input={};const canvas={clientWidth:1280,clientHeight:820,width:1280,height:820,dataset:{},addEventListener(n,fn){input[n]=fn},setPointerCapture(){},getContext(){return null}};
let near=[],moved=0;
const explorer=TuesdayExplorer.create(canvas,{near(v){near=v;},moved(){moved++;},signal(){},ride(){},covered(){return false;}});
const s=M.fresh();s.room='coonglove';s.x=82;s.z=23.5;s.yaw=s.face=0;s.coonglove.accessUnlocked=true;s.cg001.stage='complete';s.coonglove.firstVisitComplete=true;s.weatherCleared=true;
Mob.select(s,'moonmilk');
explorer.preferences({...M.readPrefs(),motion:'still',resolution:480,audioEnabled:false});explorer.setRoom(s);explorer.setActive(true);
function tick(){now+=32;next(now);}
function towards(k,axis,target){const dir=(target-s[axis])>0?1:-1;explorer.key(k,true);for(let n=0;n<190&&(target-s[axis])*dir>.08;n++)tick();explorer.key(k,false);tick();assert(Math.abs(s[axis]-target)<.16,'WASD '+k+' '+axis+' '+s[axis]+' target '+target);}
tick();towards('d','x',85.1);towards('w','z',18.55);assert.equal(s.cgSurface,'stair');assert(+canvas.dataset.floorY>1&&+canvas.dataset.floorY<4);
M.save(s);let saved=M.readCard();assert.equal(saved.cgSurface,'stair');assert(Math.abs(saved.z-s.z)<.01);
towards('w','z',13.25);assert.equal(s.cgSurface,'balcony');assert.equal(+canvas.dataset.floorY,A.floor);
towards('a','x',77);towards('s','z',19.8);assert.equal(s.cgSurface,'residence');assert.equal(+canvas.dataset.floorY,A.floor);assert(!near.some(o=>!o.cgSurface));assert(!explorer.pickUpWallBoard());assert(!explorer.parkCarried());
M.save(s);saved=M.readCard();assert.equal(saved.cgSurface,'residence');assert.equal(saved.mobility.board,'moonmilk');assert.equal(saved.cg001.stage,'complete');assert.equal(saved.coonglove.firstVisitComplete,true);
towards('w','z',13.25);assert.equal(s.cgSurface,'balcony');M.save(s);assert.equal(M.readCard().cgSurface,'balcony');
towards('d','x',85.1);towards('s','z',23.5);assert.equal(s.cgSurface,'ground');assert(+canvas.dataset.floorY<.01);towards('a','x',82);
assert(draws>200&&moved>200&&root.children.length>0);M.save(s);assert.equal(M.readCard().cgSurface,'ground');
// Old save missing vertical field stays on its original ground floor and retains items / story.
const raw=M.fresh();raw.room='coonglove';raw.x=60;raw.z=19.21;raw.coonglove.accessUnlocked=true;raw.cg001.stage='complete';delete raw.cgSurface;M.save(raw);saved=M.readCard();assert.equal(saved.cgSurface,'ground');assert.equal(saved.x,60);assert.equal(saved.z,19.21);
console.log('PASS actual explorer keyboard walk, camera finite, live floor heights, no upstairs ground interactions, board and narrative retained, stair/residence/balcony/ground reload and old-card migration');
const room=C.domestic,baseLayout=room.defaultLayout();
assert.equal(room.issue(baseLayout),'');assert.equal(room.furniture.length,9);
const movedLayout=structuredClone(baseLayout);movedLayout[4]=[10.5,4.5,90];
assert.equal(room.issue(movedLayout),'');
assert.equal(C.support('residence',77.65,22.89),null);
room.arrange(movedLayout);assert.equal(C.support('residence',77.65,22.89),A.floor);assert.equal(C.support('residence',80.5,20.21),null);
s.room='coonglove';s.cgSurface='residence';s.x=77;s.z=20.3;s.bedroomLayout=movedLayout;M.save(s);room.arrange();assert.deepEqual(M.readCard().bedroomLayout,movedLayout);assert.deepEqual(room.current(),movedLayout);
for(const bad of [[7,1,0],[7,5,0],[0,0,0],[2.65,6.1,0],[1,1,45],[NaN,0,0]]){
  const test=structuredClone(baseLayout);test[4]=bad;assert(room.issue(test));room.arrange(test);assert.deepEqual(room.current(),baseLayout)
}
console.log('PASS nine furniture groups, move, rotation, obstacles, collision relocation, persisted layout and fallback');
load('stereo.js');
s.room='coonglove';s.cgSurface='residence';s.x=81.5;s.z=20.14;s.stereo={id:1,side:0,loaded:true,pos:[0,0,17,0,0,0],vol:.6};s.bedroomLayout=room.current();
M.save(s);assert.deepEqual(M.readCard().stereo,s.stereo);
explorer.setRoom(s);assert(near.some(o=>o.id==='lanceStereo'));
const shifted=room.defaultLayout();shifted[5]=[9.9,1,180];assert.equal(room.issue(shifted),'');room.arrange(shifted);
explorer.setRoom(s);assert(!near.some(o=>o.id==='lanceStereo'));
s.x=79.9;s.z=18.2;explorer.setRoom(s);assert(near.some(o=>o.id==='lanceStereo'));
s.cgSurface='ground';explorer.setRoom(s);assert(!near.some(o=>o.id==='lanceStereo'));
console.log('PASS movable stereo, floor separation and game save')
s.cgSurface='ground';s.x=64.85;s.z=29.71;s.yaw=s.face=-Math.PI/2;
explorer.preferences({...M.readPrefs(),motion:'full',resolution:480,audioEnabled:false});explorer.setRoom(s);tick();
assert(near.some(o=>o.id==="poolSwitch"));for(const tone of [1,2,0,42]){s.poolTone=tone;M.save(s);assert.equal(M.readCard().poolTone,tone===42?0:tone)}s.poolTone=0;
towards('w','x',68);assert.equal(s.cgSurface,'pool');
towards('w','x',75);towards('w','x',81);assert(!s.aquaOpen);
towards('w','x',84);assert.equal(s.aquaOpen,1);M.save(s);saved=M.readCard();assert.equal(saved.cgSurface,'pool');assert.equal(saved.aquaOpen,1);
towards('w','x',91.2);assert(s.aquaOpen<.01);assert(!C.moveSurface(s,91.5,29.71));assert(!C.moveSurface(s,90,32.4));
towards('s','x',84);towards('s','x',76);towards('s','x',68);towards('s','x',64.85);assert.equal(s.cgSurface,'ground');assert.equal(+canvas.dataset.floorY,0);
assert(!C.moveSurface({cgSurface:'pool',x:83.7,z:29.71,aquaOpen:.4},83.76,29.71));
console.log('PASS west steps, outward swim, automatic opening, threshold reload, infinity bounds, return swim, climb out and closed glass');
s.x=76.55;s.z=28.03;s.cgSurface='ground';s.yaw=s.face=0;explorer.setRoom(s);tick();
assert.equal(near[0].id,'botTray0');
const nursery=C.garden.data(s);
assert(C.garden.act(nursery,0,'take'));assert(C.garden.act(nursery,1,'sow',0));M.save(s);
assert.deepEqual(M.readCard().garden,nursery);
delete s.garden;M.save(s);assert.deepEqual(M.readCard().garden,C.garden.read());
console.log('PASS greenhouse spawn, tray prompt, saves and legacy card');
s.garden=C.garden.read({bag:[3,4,5]});C.garden.cross(s.garden,0,2,1,()=>0);C.garden.act(s.garden,1,"sow",8);
C.garden.cross(s.garden,1,2,1,()=>.98);
M.save(s);assert.deepEqual(M.readCard().garden,s.garden);console.log('PASS discovery journal, rare tray and chance counter persist');
s.x=76.55;s.z=28.03;s.poolTone=1;explorer.setRoom(s);
for(let n=0;n<160;n++)tick();
assert.equal(C.garden.phase(s.garden.roots[0]),1);
assert.equal(s.garden.roots[0].light,1);
assert.equal(s.garden.roots[3].seconds,0);
explorer.setBlocked(true);for(let n=0;n<70;n++)tick();
assert.equal(s.garden.roots[0].seconds,5);explorer.setBlocked(false);
M.save(s);assert.deepEqual(M.readCard().garden,s.garden);
console.log("PASS active proximity, root recognition, menu pause and light memory");

const roseState=M.fresh();roseState.room="coonglove";roseState.cgSurface="residence";roseState.coonglove.firstVisitComplete=true;roseState.x=71.55;roseState.z=22.05;assert(!Rosewater.near(roseState));roseState.rooms.push("freeride");assert(Rosewater.near(roseState));assert(!Rosewater.discovered(roseState));roseState.entries.push("rosewater");assert(Rosewater.discovered(roseState));assert.deepEqual(Rosewater.params,GlassMesh.sanitize(JSON.parse(src("data/CG-MEM01A-Rosewater.json")).parameters,GlassMesh.presets[0]));console.log("Rosewater selection and return gate passed");

const R=RosewaterRecognition,F=Rosewater.location;
assert.equal(R.sample("notice",1.2).eye<.2,true);
assert.equal(R.sample("recognition",3).breath,0);
assert.equal(R.sample("tender",3).smile,1);
assert.deepEqual(R.target({x:72,z:22.05},F,()=>false),[72,22.05]);
roseState.entries=[];const spot=Rosewater.approach((x,z)=>C.support("residence",x,z)!==null);assert(spot);
[roseState.x,roseState.z]=spot;explorer.setRoom(roseState);assert(Rosewater.near(roseState));
explorer.setBlocked(true);
for(const stage of ["notice","wonder","recognition","tender"]){
 assert(explorer.recognition(stage));for(let n=0;n<30;n++)tick();
 assert.equal(canvas.dataset.rosewaterBeat,stage);assert.equal(roseState.cgSurface,"residence");
 assert(C.support("residence",roseState.x,roseState.z)!==null);
}
explorer.clearRecognition();assert.equal(canvas.dataset.rosewaterBeat,"");
roseState.entries.push("rosewater");roseState.rosewaterRecognition=true;M.save(roseState);assert(M.readCard().rosewaterRecognition);roseState.rosewaterRecognition=false;M.save(roseState);assert(!M.readCard().rosewaterRecognition);
console.log("PASS recognition beats, collision, cancel, journal migration");

const def=C.domestic.current(),legacy=def.map(a=>a.slice());legacy[0][0]=2.65;C.domestic.arrange(legacy);const oldSpot=Rosewater.approach((x,z)=>C.support("residence",x,z)!==null);assert(oldSpot&&C.support("residence",...oldSpot)!==null);assert.deepEqual(C.domestic.current(),legacy);C.domestic.arrange(def);console.log("PASS legacy bedroom layout not moved; accessible shelf approach");

const gate=M.fresh();gate.room="coonglove";gate.cgSurface="residence";gate.coonglove.firstVisitComplete=true;[gate.x,gate.z]=Rosewater.approach((x,z)=>C.support("residence",x,z)!==null);
const model=Rosewater.make(G,G.group());
assert.equal(model.artifact.visible,false);assert.equal(model.artifact.children.length,2,"both sculpture and stand under same visibility gate");
Rosewater.update(model,0,true,gate);assert(!Rosewater.appeared(gate));assert(!model.artifact.visible);assert(!Rosewater.near(gate));
explorer.setBlocked(false);explorer.setRoom(gate);assert(!near.some(o=>o.id==="rosewater"));
gate.rooms.push("freeride");Rosewater.update(model,0,true,gate);assert(model.artifact.visible);explorer.setRoom(gate);assert(near.some(o=>o.id==="rosewater"));
M.save(gate);assert(Rosewater.appeared(M.readCard()));gate.rooms=gate.rooms.filter(r=>r!=="freeride");Rosewater.update(model,0,true,gate);assert(!model.artifact.visible);
assert.equal(M.readPrefs().dialogueFont,"serif");M.savePrefs({...M.readPrefs(),dialogueFont:"terminal"});assert.equal(M.readPrefs().dialogueFont,"terminal");
console.log("PASS physical Rosewater + stand absent before park, present after park, saved visit, shared serif default");

const ev=OrdinaryEvening,es=M.fresh();es.room="coonglove";es.cgSurface="residence";es.coonglove.firstVisitComplete=true;es.rooms.push("freeride");
const plans=ev.plans(C);assert.equal(plans.length,4,JSON.stringify(plans));
const planLog=plans.map(p=>[p.id,p.level,p.approaches[0],p.pos]);console.log("Evening locations:",JSON.stringify(planLog));
for(const p of plans){
 es.cgSurface=p.level;[es.x,es.z]=p.approaches[0];
 assert(!ev.near(es,C).length,"No scene before Rosewater");
}
es.entries.push("rosewater");es.rosewaterRecognition=true;
for(const p of plans){
 es.cgSurface=p.level;[es.x,es.z]=p.approaches[0];let before=[es.x,es.z];
 explorer.setRoom(es);assert(ev.near(es,C).some(q=>q.id===p.id));assert(near.some(o=>o.id==="evening:"+p.id));
 explorer.setBlocked(true);assert(explorer.eveningMoment(p));for(let i=0;i<30;i++)tick();
 assert.equal(canvas.dataset.eveningMoment,p.id);assert.deepEqual([es.x,es.z],before);
 assert(C.support(p.level,...before)!==null);
 const camera=JSON.stringify(lastCamera);explorer.eveningFace();for(let i=0;i<30;i++)tick();assert.notEqual(JSON.stringify(lastCamera),camera,"Face Fiji changes shot");
 const faceShot=JSON.stringify(lastCamera);input.pointerdown({button:0,pointerId:1,clientX:100,clientY:100});input.pointermove({pointerId:1,clientX:230,clientY:125});input.pointerup({pointerId:1});for(let i=0;i<30;i++)tick();assert.notEqual(JSON.stringify(lastCamera),faceShot,"drag works while blocked");
 const orbit=JSON.stringify(lastCamera);input.wheel({deltaY:-180,preventDefault(){},deltaMode:0});for(let i=0;i<30;i++)tick();assert.notEqual(JSON.stringify(lastCamera),orbit,"zoom works while blocked");
 explorer.recenter();for(let i=0;i<30;i++)tick();assert.deepEqual([es.x,es.z],before,"camera never moves Fiji");

 assert(ev.remember(es,p.id));assert(!ev.remember(es,p.id));
 explorer.clearEveningMoment();explorer.setBlocked(false);assert.equal(canvas.dataset.eveningMoment,"");
}
assert(ev.close(es));assert(!ev.close(es));es.entries.push("ordinaryEvening");M.save(es);assert.deepEqual(M.readCard().evening,{moments:ev.IDS,closed:true});
const old=ev.clean({moments:["bed","garbage","bed"],closed:false});assert.deepEqual(old,{moments:["bed"],closed:false});
// Standing on the right side of the bed still offers the right-edge bed seat.
{
 es.cgSurface="residence";const frame=ev.bedFrame(C,C.domestic.current()),a=frame.a;let right=null;
 for(let v=-1.2;v<=1.3;v+=.2){
   const x=frame.x+2.08*Math.cos(a)+v*Math.sin(a),z=frame.z-2.08*Math.sin(a)+v*Math.cos(a);
   if(C.support("residence",x,z)===null)continue;
   es.x=x;es.z=z;const plan=ev.near(es,C).find(q=>q.id==="bed");
   if(plan&&plan.edge==="right"){right={x,z,plan};break;}
 }
 assert(right,"right side of the bed offers a seat");
 assert(right.plan.local.x>1.3&&right.plan.edge==="right","seat is on the right edge");
 const al=ev.bedLocal(frame,right.plan.approach[0],right.plan.approach[1]);assert(al[0]>1.6,"approach point is beside the right edge");
 assert(Math.hypot(right.plan.approach[0]-right.x,right.plan.approach[1]-right.z)<.9,"approach is close to Fiji");
 const up=ev.bedApproachForSeat(right.plan.local.x,right.plan.local.z,C);assert(up&&C.support("residence",up[0],up[1])!==null,"getting up from the right seat lands on a standable point");
}
// The headboard side under the flower shelf is not a bed seat approach, so the glass-flower beats keep priority.
{
 const frame=ev.bedFrame(C,C.domestic.current()),bedPlan=ev.plans(C).find(p=>p.id==="bed");
 const localApproaches=bedPlan.approaches.map(a=>ev.bedLocal(frame,a[0],a[1]));
 assert(localApproaches.every(([u,v])=>v>-1.7),"no bed seat approach on the headboard/shelf side");
 assert(localApproaches.some(([u,v])=>v>1.8),"foot side still offers a seat");
 assert(localApproaches.some(([u,v])=>u>1.8&&v<1.6)&&localApproaches.some(([u,v])=>u<-1.8&&v<1.6),"left and right sides still offer seats");
 es.cgSurface="residence";const spot=Rosewater.approach((x,z)=>C.support("residence",x,z)!==null);[es.x,es.z]=spot;
 assert(!ev.near(es,C).some(p=>p.id==="bed"),"flower approach has no bed prompt");
 for(const [u,v] of [[0,-2.12],[-1,-2.12],[1,-2.12]]){
   const a=frame.a,x=frame.x+u*Math.cos(a)+v*Math.sin(a),z=frame.z-u*Math.sin(a)+v*Math.cos(a);es.x=x;es.z=z;
   assert(!ev.near(es,C).some(p=>p.id==="bed"),"shelf-side floor stays empty of bed prompts");
 }
 es.x=spot[0];es.z=spot[1];explorer.setRoom(es);assert(near.some(o=>o.id==="rosewater"),"flower prompt is available at its approach");assert(!near.some(o=>o.id==="evening:bed"),"bed prompt does not overtake the flower");assert.equal(near[0].id,"rosewater","flower prompt is first at its approach");
 for(const [lx,lz] of [[0,-.6],[0,0],[.8,-.8]]){
   const up=ev.bedApproachForSeat(lx,lz,C);assert(up&&C.support("residence",up[0],up[1])!==null,"getting up from a top seat lands on a standable point");
   assert(ev.bedLocal(frame,up[0],up[1])[1]>-1.7,"getting up from a top seat avoids the shelf side");
 }
 // A moved and rotated bed still leaves the floor around the fixed flower shelf clear.
 const shiftedLayout=C.domestic.defaultLayout();shiftedLayout[0]=[2.8,6.09,0];C.domestic.arrange(shiftedLayout);
 const movedBed=ev.plans(C).find(p=>p.id==="bed");assert(movedBed&&movedBed.approaches.length,"moved bed keeps its open-side seats");
 assert(movedBed.approaches.every(([x,z])=>!(x<71.78&&z>20.72&&z<23.38)&&Math.hypot(x-70.39,z-22.05)>1.8),"moved bed never offers a seat in the flower-shelf zone");
 for(const [lx,lz] of [[0,0],[-.8,.6]]){const up=ev.bedApproachForSeat(lx,lz,C);if(up)assert(!(up[0]<71.78&&up[1]>20.72&&up[1]<23.38)&&Math.hypot(up[0]-70.39,up[1]-22.05)>1.8,"moved bed get-up avoids the flower-shelf zone");}
 C.domestic.arrange(C.domestic.defaultLayout());
}
console.log("PASS optional evening anchors, safe state while posing, visit/close persistence, no duplicate, reset, right-side bed seat, three-side bed command and clear flower shelf");

// New unlocked sensors on every sliding threshold and auto portal intent.
for(const d of C.sliders){
  const a=M.fresh();a.room="coonglove";a.cgSurface=d.level==="upper"?"residence":"ground";a.x=d.x;a.z=d.z;
  assert.equal(C.updateDoors(a,.1,true)[d.id].v,0,"hatch holds "+d.id);
  a.coonglove.accessUnlocked=true;C.updateDoors(a,.1,false);assert(C.doorAmount(a,d.id)>0&&C.doorAmount(a,d.id)<1);
  for(let q=0;q<10;q++)C.updateDoors(a,.1,false);assert.equal(C.doorAmount(a,d.id),1);
  a.x+=8;a.z+=8;for(let q=0;q<14;q++)C.updateDoors(a,.1,false);assert.equal(C.doorAmount(a,d.id),0);
}
const door=M.fresh();door.room="coonglove";door.cgSurface="residence";door.x=77;door.z=16;C.updateDoors(door,0,true);assert(!C.doorPass(door,77,15.68));door.coonglove.accessUnlocked=true;C.updateDoors(door,0,true);assert(C.doorPass(door,77,15.68));
door.room="quay";door.cgSurface="ground";door.x=57.55;door.z=19.21;C.updateDoors(door,0,true);assert.equal(C.autoPortal(door,.07,0),"coastWest");assert.equal(C.autoPortal(door,-.07,0),null);
door.x=66.9;door.z=13.25;C.updateDoors(door,0,true);assert.equal(C.autoPortal(door,0,.07),"coastNorth");
door.room="coonglove";door.x=58.4;door.z=19.21;C.updateDoors(door,0,true);assert.equal(C.autoPortal(door,-.07,0),"glassWest");
door.x=66.9;door.z=14.11;C.updateDoors(door,0,true);assert.equal(C.autoPortal(door,0,-.07),"glassNorth");
door.coonglove.accessUnlocked=false;C.updateDoors(door,0,true);assert.equal(C.autoPortal(door,0,-.07),null);
assert(OrdinaryEvening.notes.ocean.thought.includes("Waterchitect Castle"));
console.log("PASS unlocked automatic sliders, both exterior directions, closed gate, seated mouse orbit, zoom, face view and reset");
