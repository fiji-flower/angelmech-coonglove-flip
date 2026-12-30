const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','living-shore.js','nacrewood.js','botanica.js','moonwood.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const L=AngelLivingShore,N=AngelNacrewood,C=TuesdayCoast,s=TuesdayMemory.fresh();s.room='quay';s.skyHours=144;


const W=AngelMoonwood,counts={};let min=Infinity,max=0;
for(const p of W.trees){counts[W.species[p.kind]]=(counts[W.species[p.kind]]||0)+1;assert(p.z>=124&&p.z<=214&&p.y>.30);assert(Math.abs(p.x-L.pathCenter(p.z))>3.35);assert(L.channelDistance(p.x,p.z)>1.2);assert(W.blocked(p.x,p.z));min=Math.min(min,p.h);max=Math.max(max,p.h);}
assert(W.trees.length>=35&&Object.keys(counts).length===3&&max-min>3);
for(const c of L.channels){let prev=-Infinity,entered=false;for(let z=c.start;z<=121;z+=.5){const q=L.creekAt(c,z),h=L.surface(q.x,z);assert(q.y>=prev-1e-6);prev=q.y;if(h!==null){entered=true;assert(h<=q.y+.015,'continuous water bed '+[c.name,z,h,q.y]);}}assert(entered);const end=L.creekAt(c,c.start);assert(end.y<=L.water+.01&&!L.contains(end.x,c.start));assert(!AngelGulf.contains(end.x,c.start));}
for(let z=109;z<=232;z+=.2)assert(TuesdayExpansion.walkable(L.pathCenter(z),z,s),'clear trail '+z);
assert(!C.dry(68,29.71)&&!C.dry(91,29.71)&&!C.dry(75,66));
const root=Tuesday3D.group(),env=TuesdayPlaces.build(Tuesday3D,root,'quay');env.coast.update(1,true,s);
let part,total=0,materials={};function walk(n,bot=false){bot=bot||n.moonwood;if(n.moonwood)part=n;if(bot&&n.vertices){assert(n.vertices.every(v=>v.every(Number.isFinite)));let k=n.options.texture;materials[k]=(materials[k]||0)+n.vertices.length/3;total+=n.vertices.length/3;}n.children.forEach(c=>walk(c,bot));}walk(root);
assert(part&&part.treeCount===W.trees.length&&part.sporeCount>=80);assert(total<35000);
for(const [x,z] of [[80,108],[83,132]])assert(TuesdayExpansion.walkable(x,z,s),'preview spawn');
console.log('PASS moonwood',counts,'height range',min,max,'geometry',materials,'spores',part.sporeCount);
