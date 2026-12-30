const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','botanica.js','moonwood.js','cathedral.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const L=AngelLivingShore,N=AngelNacrewood,C=TuesdayCoast,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;



const K=AngelCathedral;assert.equal(K.trees.filter(p=>p.h>10).length,8);assert.equal(K.trees.length,11);assert(Math.max(...K.trees.map(p=>p.h))>=17);
for(const p of K.trees){assert(p.z>=124&&p.z<215);assert(L.channelDistance(p.x,p.z)>1.2);assert(Math.abs(p.x-L.pathCenter(p.z))>4.4);assert(K.blocked(p.x,p.z));assert(Math.abs(p.y-L.surface(p.x,p.z))<.001);}
assert(K.rocks.length>450);
for(const p of K.rocks){assert(p.z>=123&&p.z<221);assert(L.channelDistance(p.x,p.z)>.23);if(p.type==="path")assert(p.s<.2&&!K.blocked(p.x,p.z));}
for(let z=109;z<=232;z+=.1)for(const offset of [-.65,0,.65])assert(TuesdayExpansion.walkable(L.pathCenter(z)+offset,z,s),'clear trail '+[z,offset]);
for(const c of L.channels){const q=L.creekAt(c,c.start);assert(q.y<=L.water+.01&&!L.contains(q.x,c.start));assert(!AngelGulf.contains(q.x,c.start));}
assert(!C.dry(68,29.71)&&!C.dry(91,29.71)&&!C.dry(75,66));
const root=Tuesday3D.group(),env=TuesdayPlaces.build(Tuesday3D,root,'quay');env.coast.update(1,true,s);
let part,total=0,mat={};function walk(n,cat=false){cat=cat||n.cathedral;if(n.cathedral)part=n;if(cat&&n.vertices){assert(n.vertices.every(v=>v.every(Number.isFinite)));let k=n.options.texture;mat[k]=(mat[k]||0)+n.vertices.length/3;total+=n.vertices.length/3;}n.children.forEach(c=>walk(c,cat));}walk(root);
assert(part&&part.treeCount===11&&part.rockCount===K.rocks.length&&part.flowerCount>200&&part.sporeCount>200);assert(total<47000);
for(const [x,z] of [[83,147],[81,157],[79,168]])assert(TuesdayExpansion.walkable(x,z,s),'preview spawn');
console.log('PASS cathedral',part.treeCount,part.flowerCount,part.sporeCount,part.rockCount,total,mat);
