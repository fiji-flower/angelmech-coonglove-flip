const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const L=AngelLivingShore,N=AngelNacrewood,C=TuesdayCoast,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;
assert.deepEqual(L.channels.map(c=>c.name),['West','East']);
assert(!C.dry(68,29.71)&&!C.dry(91,29.71)&&!C.dry(75,66));
assert.equal(L.floor(70,95),0);
for(const c of L.channels){
 let old=null;for(let z=c.start+5;z<=c.end-5;z+=.5){
   const q=L.creekAt(c,z),bed=L.surface(q.x,z),depth=q.y-bed;
   assert(Number.isFinite(bed)&&depth>=.015&&depth<=.35,'shallow carved stream '+[c.name,z,depth]);
   assert(old===null||q.y>=old-1e-8,'northward slope');old=q.y;
   assert(Math.abs(q.x-L.pathCenter(z))>6,'clear path');
   if(q.y>-.55)assert(TuesdayExpansion.walkable(q.x,z,s),'wading '+[c.name,z]);
 }
}
for(let z=109;z<=232;z+=.2){const x=L.pathCenter(z);assert(TuesdayExpansion.walkable(x,z,s),'forest path '+z);}
assert(N.palms.length>=48);
const root=Tuesday3D.group(),env=TuesdayPlaces.build(Tuesday3D,root,'quay');env.coast.update(1,true,s);
const find=(n)=>n.tributaries?n:n.children.map(find).find(Boolean),trib=find(root);assert(trib);
let water=0,stone=0,plants=0;
function traverse(n){assert(n.p.every(Number.isFinite));if(n.vertices)assert(n.vertices.every(v=>v.every(Number.isFinite)));if(n.vertices){if(n.options.texture==='creekWater')water+=n.vertices.length/3;if(n.options.texture==='creekStone')stone+=n.vertices.length/3;if(n.options.texture==='nacreBotanic')plants+=n.vertices.length/3;}n.children.forEach(traverse);}
traverse(trib);assert(water>500&&stone>400&&plants>400&&water+stone+plants<6000);
console.log('PASS both tributaries, shallow bed, northward stream slope, clear path, unblocked wading, protected gulf and denser canopy; material counts',water,stone,plants);
