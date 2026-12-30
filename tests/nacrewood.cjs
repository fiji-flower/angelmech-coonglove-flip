const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const L=AngelLivingShore,N=AngelNacrewood,C=TuesdayCoast,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;
assert(!C.dry(68,29.71)&&!C.dry(91,29.71)&&!C.dry(75,66));assert.equal(L.floor(70,95),0);
assert(N.palms.length>=35&&N.understory.length>=25&&N.fernPatches.length>=25);
assert(N.palms.every(p=>p.z>115&&Math.abs(p.x-L.pathCenter(p.z))>6));
for(let x=71;x>=65.4;x-=.06)assert(TuesdayExpansion.walkable(x,107.7,s),'climb approach '+x);
assert(L.floor(65.4,107.7)>2.0);assert(L.floor(71,107.7)<.3);
let max=0,old=L.floor(71,107.7);for(let x=70.94;x>=65.4;x-=.06){const h=L.floor(x,107.7);max=Math.max(max,Math.abs(h-old));old=h;}assert(max<.16,'continuous rock surface, step delta '+max);
for(let z=109;z<=232;z+=.2){const x=L.pathCenter(z);assert(TuesdayExpansion.walkable(x,z,s),'forest route '+[x,z]);}
assert(N.rocks.filter(r=>r.high<0&&r.high>-1.05).length>=2);
assert(!C.dry(140,224));
const root=Tuesday3D.group(),env=TuesdayPlaces.build(Tuesday3D,root,'quay');env.coast.update(1,true,s);
const traverse=(n)=>{assert(n.p.every(Number.isFinite));if(n.vertices)assert(n.vertices.every(v=>v.every(Number.isFinite)));return (n.vertices?.length||0)/3+n.children.reduce((a,b)=>a+traverse(b),0);};
const find=(n)=>n.nacrewood?n:n.children.map(find).find(Boolean);
const f=find(root);assert(f);const tris=traverse(f);assert(tris<57000,'budget '+tris);
console.log('PASS forest placement, protected gulf, full continuous south path, climbable rock mesh, offshore rocks and geometry; '+tris+' forest triangles');
