const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','botanica.js','moonwood.js','cathedral.js','last-shore.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const L=AngelLivingShore,Q=AngelLastShore,C=TuesdayCoast,G=Tuesday3D,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;
assert.equal(Q.shops.length,3);assert.equal(Q.settings.chrome,.95);assert.equal(Q.settings.irid,.92);assert.equal(Q.settings.opacity,1);assert.equal(Q.settings.glow,1);assert.equal(Q.settings.wing,0);assert(Q.settings.bolts&&Q.settings.halo);
assert(!C.dry(68,29.71)&&!C.dry(91,29.71)&&!C.dry(75,66));assert.equal(AngelSky.daySeconds,7200);
for(const p of Q.shops){assert(L.contains(p.x,p.z));assert(Math.abs(L.surface(p.x,p.z))<.5);assert(Q.blocked(p.x,p.z));assert(!TuesdayExpansion.walkable(p.x,p.z,s));const px=p.x+Math.sin(p.yaw)*6.5,pz=p.z+Math.cos(p.yaw)*6.5;assert(TuesdayExpansion.walkable(px,pz,s),'approach '+p.id+[px,pz]);}
for(let z=215;z<225;z+=.2)assert(TuesdayExpansion.walkable(L.pathCenter(z),z,s),'existing trail '+z);
for(let i=0;i<Q.path.length-1;i++){let a=Q.path[i],b=Q.path[i+1];for(let t=0;t<=1;t+=.02){const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;assert(TuesdayExpansion.walkable(x,z,s),'blocked route '+[x,z]);}}
assert(TuesdayExpansion.walkable(...Q.bridgeLanding,s));
assert(Q.palms.length>=7&&Q.ferns.length>=10&&Q.crystals.length>=10&&Q.rocks.length>=10);
const root=G.group();const env=TuesdayPlaces.build(G,root,'quay');env.coast.update(2,true,s);
let n=0,groups=0,part;function walk(p,last=false){last=last||p.lastShore;if(p.lastShore)part=p;if(last&&p.vertices){assert(p.vertices.every(v=>v.every(Number.isFinite)));assert(!p.options.vertexNormals||p.options.vertexNormals.length===p.vertices.length);n+=p.vertices.length/3;groups++;}p.children.forEach(c=>walk(c,last));}walk(root);assert(part&&part.shopTriangles>5000&&n<45000);
console.log('PASS last shore: '+JSON.stringify({triangles:n,shopTriangles:part.shopTriangles,groups,palms:Q.palms.length,ferns:Q.ferns.length,rocks:Q.rocks.length,crystals:Q.crystals.length,shops:Q.shops.map(p=>[p.id,p.x,p.z,L.surface(p.x,p.z)])}));
