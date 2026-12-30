const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','botanica.js','moonwood.js','cathedral.js','last-shore.js','nacre-bridge.js','coast-geometry.js','expansion.js','engine.js','models.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
global.HoverboardPhysics=require('../mobility/hoverboard-physics.js');global.RooftopCourse=require('../mobility/rooftop-course.js');global.NacreBoardFoundry=require('../mobility/nacre-board-foundry.js');
for(const f of ['mobility/sign-art.js','promenade.js','unified-coast.js','mobility/integration.js','celestial.js','lux.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const B=AngelBridge,L=AngelLivingShore,G=Tuesday3D,Q=AngelLastShore,M=TuesdayMobility,D=TuesdayDisc,s=TuesdayMemory.fresh();s.room='quay';s.coonglove.accessUnlocked=true;

const U=AngelUnified;
assert(B.length>254&&B.length<259);assert.equal(AngelSky.daySeconds,7200);
const expected=[311.4378257411827,342.4140143229122];assert.deepEqual(B.end,expected);
for(let i=0;i<398;i++){const t=.002+i*.005;for(const w of [-4,0,4]){const p=B.at(t,w);assert(TuesdayExpansion.walkable(p[0],p[2],s),"walk "+[t,w]);assert(Math.abs(L.floor(p[0],p[2])-p[1])<.22);}}
for(let y=36.74;y<510;y+=.25){assert([56,58,60,62.5,65,67,69].some(x=>TuesdayExpansion.walkable(...U.fromPlan(x,y),s)),"promenade "+y);}
for(let z=-.5;z<3;z+=.025)assert(TuesdayExpansion.walkable(B.end[0],B.end[1]+z,s),"seam "+z);
const root=G.group(),mod=B.build(G,root);assert(mod.bridgeTriangles<45000);
for(const id of ['moonmilk','thornscript']){
 const p=B.at(1.985),n=B.at(1.99),heading=Math.atan2(n[0]-p[0],n[2]-p[2]);Object.assign(s,{room:'quay',x:p[0],z:p[2],face:heading-Math.PI,yaw:heading-Math.PI});M.select(s,id);
 const ride=U.createRide(G,G.group(),s),sim=ride.status().sim;const initial=sim.time;
 let crossed=false;for(let i=0;i<1200;i++){ride.step(1/120,new Set(['w']),(x,z)=>TuesdayExpansion.walkable(x,z,s),true,null);if(s.z>B.end[1]+2){crossed=true;break;}}
 assert(crossed,id+" crossing "+[s.x,s.z,sim.speed]);assert(sim.speed>1);assert.equal(ride.status().sim,sim);assert(sim.time>initial);assert.equal(s.room,'quay');console.log(id,"crossed",s.x,s.z,sim.speed);
 ride.dispose();
 const back=U.fromPlan(62.5,40.0);Object.assign(s,{x:back[0],z:back[1],face:0,yaw:0});
 const ret=U.createRide(G,G.group(),s),rSim=ret.status().sim;let returned=false;
 for(let i=0;i<1000;i++){ret.step(1/120,new Set(['w']),(x,z)=>TuesdayExpansion.walkable(x,z,s),true,null);if(s.z<B.end[1]-1){returned=true;break;}}
 assert(returned,id+" return "+[s.x,s.z,rSim.speed]);assert(rSim.speed>1);assert.equal(ret.status().sim,rSim);ret.dispose();
}
let old={room:"freeride",x:0,z:0,face:0,yaw:0,rooms:["quay"],mobility:{parked:{room:"freeride",x:2,z:3,yaw:0}}};U.migrate(old);assert.equal(old.room,"quay");assert.deepEqual(U.toLocal(old.x,old.z),[0,0]);assert.equal(old.mobility.parked.room,"quay");
assert.equal(B.crossing(s,0,0),null);
const pad=M.pad("moonmilk","freestyle"),wp=U.toWorld(pad[0],pad[1]);Object.assign(s,{room:"quay",x:wp[0],z:wp[1],face:U.yawToWorld(pad[2]),yaw:U.yawToWorld(pad[2])});M.select(s,"moonmilk");const park=U.createRide(G,G.group(),s);assert(Math.abs(park.status().sim.x-pad[0]/M.PARK_SCALE)<1e-7);assert(Math.abs(park.status().sim.z-pad[1]/M.PARK_SCALE)<1e-7);park.step(.1,new Set(["w"]),(x,z)=>TuesdayExpansion.walkable(x,z,s),true,null);assert(park.status().sim.speed>0);park.dispose();
console.log("PASS ARC04A",B.length,mod.bridgeTriangles, B.end);
