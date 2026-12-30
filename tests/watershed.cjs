const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const L=AngelLivingShore,N=AngelNacrewood,C=TuesdayCoast,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;
assert.equal(L.branches.length,5);assert.equal(L.pools.length,5);
assert(!C.dry(68,29.71)&&!C.dry(91,29.71)&&!C.dry(75,66));assert.equal(L.floor(70,95),0);
for(const b of L.branches){for(let i=1;i<b.points.length;i++)assert(b.points[i][2]<=b.points[i-1][2]);}
for(const b of L.branches.filter(b=>b.name.includes('sea run')||b.name==='Fern ford')){const [x,z,y]=b.points.at(-1);assert(y<=L.water+.01);assert(!L.contains(x,z),'sea outlet '+b.name);}
assert(L.branches.filter(b=>b.fall!==undefined).length===2);
for(const p of L.pools){const h=L.surface(p.x,p.z);assert(h<p.y-.09&&h>p.y-.50);assert(L.waterAt(p.x,p.z)>=p.y-.001);}
for(const z of [142,164,181,191]){const x=L.pathCenter(z);assert(L.waterAt(x,z)!==null,'ford / valley water '+z);assert(TuesdayExpansion.walkable(x,z,s));}
assert(N.steps.length>=12);for(const q of N.steps){assert(L.floor(q.x,q.z)>=q.top-0.025);assert(TuesdayExpansion.walkable(q.x,q.z,s),'step stone walkable');}
let max=0;for(let z=109;z<=231.9;z+=.05){let x=L.pathCenter(z);assert(TuesdayExpansion.walkable(x,z,s),'continuous trail');max=Math.max(max,Math.abs(L.floor(x,z)-L.floor(L.pathCenter(z+.05),z+.05)));}assert(max<.19,'incremental path movement '+max);
assert(N.trailPalms.length>=30&&N.trailFerns.length>=60);
const root=Tuesday3D.group(),env=TuesdayPlaces.build(Tuesday3D,root,'quay');env.coast.update(1,true,s);
const find=n=>n.watershed?n:n.children.map(find).find(Boolean),part=find(root);assert(part);
let counts={};function traverse(n){if(n.vertices){assert(n.vertices.every(v=>v.every(Number.isFinite)));let k=n.options.texture;counts[k]=(counts[k]??0)+n.vertices.length/3;}n.children.forEach(traverse);}traverse(part);
for(const k of ['branchWater','fallWater','foamWater','pondWater','creekStone','mineralVein'])assert(counts[k]>0,k);
assert(Object.values(counts).reduce((a,b)=>a+b,0)<20000);
console.log('PASS connected watershed design, two cascades, three sea outlets, five basins, two fords, step support, path continuity and geometry',counts);
