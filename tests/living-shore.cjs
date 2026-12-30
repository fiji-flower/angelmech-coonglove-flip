const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const A=AngelLivingShore,C=TuesdayCoast,G=Tuesday3D,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;
assert.deepEqual(TuesdayDisc.rooms.quay.bounds,A.bounds);
assert(!C.dry(68,29.71),'original moonpool remains water');assert(!C.dry(91,29.71),'infinity sightline remains open');assert(!C.dry(75,66),'private gulf remains water');assert.equal(A.floor(70,95),0);
for(let z=96;z<=186;z+=.1)assert(TuesdayExpansion.walkable(80,z,s),'continuous walk '+z);
for(let x=39;x<=85;x+=.12)assert(TuesdayExpansion.walkable(x,145,s),'gradual shore '+x);
assert(!TuesdayExpansion.walkable(32,145,s));assert(A.floor(60,154)>2);assert(A.floor(39,145)<-.4);
let max=0;for(let x=37;x<115;x+=.25)for(let z=110;z<187;z+=.25)if(A.contains(x,z)&&A.contains(x+.25,z)&&A.contains(x,z+.25)&&A.channelDistance(x,z)>5.5)max=Math.max(max,Math.abs(A.floor(x+.25,z)-A.floor(x,z))/.25,Math.abs(A.floor(x,z+.25)-A.floor(x,z))/.25);
assert(max<.7,'moderate incline outside the new sculpted ravines '+max);
const p=G.group(),L=A.build(G,p);s.x=42;s.z=145;L.update(0,false,s,false);
for(let i=1;i<60;i++){s.z=145+i*.07;L.update(i*.04,false,s,true);}
assert(L.prints.filter(v=>v.n.visible).length>=8);assert(L.prints.every(v=>!v.n.visible||v.n.p[1]>=A.surface(v.x,v.z)));
L.update(30,false,s,false);assert(L.prints.every(v=>!v.n.visible));
s.x=80;s.z=155;TuesdayMemory.save(s);const read=TuesdayMemory.readCard();assert.equal(read.x,80);assert.equal(read.z,155);
const scene=G.group(),env=TuesdayPlaces.build(G,scene,'coonglove');env.coast.update(1,true,s);assert.equal(AngelSky.daySeconds,7200);
console.log('PASS: old cove, gulf and infinity pool untouched; connected 96m extension, foot/terrain height, mild inclines, water boundaries, footprint emission and expiration, save restore.');
