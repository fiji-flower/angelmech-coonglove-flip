const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','botanica.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const L=AngelLivingShore,N=AngelNacrewood,C=TuesdayCoast,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;

const B=AngelBotanica,counts={};for(const p of B.specimens){counts[p.type]=(counts[p.type]||0)+1;assert(p.z>=123&&p.z<=214);assert(Math.abs(p.x-L.pathCenter(p.z))>1.68);if(p.type==='moonlily')assert(L.waterAt(p.x,p.z)!==null);}
assert(B.specimens.length>=270);assert.equal(Object.keys(counts).length,6);assert.equal(B.mists.length,7);
const root=Tuesday3D.group(),env=TuesdayPlaces.build(Tuesday3D,root,'quay');env.coast.update(1,true,s);
let plants,triangles=0,mouths={};function walk(n,transparent=false,bot=false){transparent=transparent||n.opacity<1;bot=bot||n.botanica;if(n.botanica)plants=n;if(n.vertices){let k=n.options.texture;if(bot){triangles+=n.vertices.length/3;assert(n.vertices.every(v=>v.every(Number.isFinite)));}if(k==='riverMouth'||k==='creekMouth'){assert(transparent);mouths[k]=(mouths[k]||0)+n.vertices.length/3;}}n.children.forEach(c=>walk(c,transparent,bot));}walk(root);
assert(plants);assert.equal(plants.specimenCount,B.specimens.length);assert(plants.sporeCount>=100);assert(triangles<40000);assert(mouths.riverMouth>0&&mouths.creekMouth>0);
for(const z of [142,164,181,191])assert(TuesdayExpansion.walkable(L.pathCenter(z),z,s));
for(const [x,z] of [[83.2,151],[100,151],[42,151],[36.5,151]])console.log('preview',x,z,TuesdayExpansion.walkable(x,z,s),L.floor(x,z));
console.log('PASS botanica',counts,'triangles',triangles,'spores',plants.sporeCount,'transparent mouths',mouths);
