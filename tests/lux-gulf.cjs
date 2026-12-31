const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','gulf.js','coast-geometry.js','expansion.js','celestial.js','lux.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),{filename:f});
const A=AngelSky,L=AngelLux,G=Tuesday3D,C=TuesdayCoast,U=AngelGulf;
assert.equal(A.daySeconds,7200);assert.deepEqual(L.defaults,{radiance:1.45,moonbow:1.8,atmosphere:1.7,reflection:1.8,outerBow:.8,prismRays:.45});
const sample=h=>{const cs=A.sample(h);cs.bodies=A.bodiesAt(h);return L.sample(cs);};
assert.deepEqual(sample(18.5),[0,0,0,0]);assert.deepEqual(sample(12),[0,0,0,0]);assert(sample(144)[0]>0&&sample(144)[2]===1.7);
const st=TuesdayMemory.fresh();
let fakeNow=1000;performance.now=()=>fakeNow;C.openQuayGate();fakeNow=2000;
const way=U.path;for(let i=1;i<way.length;i++){const a=way[i-1],b=way[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.15);
 for(let j=0;j<=n;j++){const t=j/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;assert(TuesdayExpansion.walkable(x,z,st),'public route blocked at '+[x,z]);}}
assert(!C.dry(75,66));assert(!C.dry(68,29.71));assert(C.dry(63.5,35.9));assert(!C.inExpanded(66.2,45.2));assert.deepEqual(TuesdayDisc.rooms.quay.bounds,U.bounds);
const root=G.group(),env=TuesdayPlaces.build(G,root,'coonglove');env.coast.update(2,true,st);
const scan=n=> (n.gulf?1:0)+n.children.reduce((s,c)=>s+scan(c),0);assert.equal(scan(root),1);
console.log('PASS: approved lux preset, 120-minute clock, unchanged evening/day, continuous walkable public crescent, protected cove, water remains water, geometry built.');
