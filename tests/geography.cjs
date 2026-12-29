// AM-GEO02 • exact approved geometry, view-independent placement, low-poly cost.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};
global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
const dir=path.resolve(__dirname,'..');
for(const f of ['data/disc.js','rosewater.js','evening.js','coast-geometry.js','expansion.js','celestial.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(dir,f),'utf8'),{filename:f});
const G=Tuesday3D,A=AngelGeography, M=TuesdayMemory;
const expected=JSON.parse(fs.readFileSync(path.join(dir,'AM-GEO02-approved.json'),'utf8')).parameters;
assert.deepEqual(A.parameters,expected);
const triangles=n=>(n.vertices?.length||0)/3+n.children.reduce((a,b)=>a+triangles(b),0);
const near=(a,b)=>assert(Math.abs(a-b)<1e-7);
const [q,c,r]=['quay','coonglove','roof'].map(room=>{const root=G.group();TuesdayPlaces.build(G,root,room);return root;});
assert.deepEqual(q.horizon,c.horizon);
assert.deepEqual(q.geography.castle.p,A.position());assert.deepEqual(c.geography.castle.p,A.position());
assert.deepEqual(r.geography.castle.p,A.position(true));
for(const root of [q,c,r]){
 const {castle,layers,water}=root.geography;
 assert.deepEqual(castle.s,[8,8,8]);near(castle.r[1],7*Math.PI/180);
 assert.equal(triangles(castle),1080);assert.equal(layers.length,4);assert.equal(layers.reduce((n,l)=>n+triangles(l),0),1408);assert.equal(triangles(water),2);
 assert.equal(root.horizon.reflection,2.25);assert.equal(root.horizon.illumination,2.5);
 const oldRidges=[];const scan=n=>{if(['ridgeNear','ridgeFar'].includes(n.options?.texture))oldRidges.push(n);n.children.forEach(scan);};scan(root);assert.equal(oldRidges.length,0);
}
assert.deepEqual(q.geography.layers.map(v=>v.p),c.geography.layers.map(v=>v.p));
assert.deepEqual(q.geography.layers.map(v=>v.p[2]),[-816,-1440,-2064,-2688]);
const save=M.fresh();save.skyHours=745.0425;const origTime=save.skyHours;
const root=G.group(),env=TuesdayPlaces.build(G,root,'coonglove');AngelSky.build(G,root,env);AngelSky.update(env,save,[77,7.05,12.85],0,false);assert.equal(origTime,save.skyHours);
console.log('PASS: approved exact parameters, original castle 1080 triangles, 4 mountain bands 1408 triangles, 2-triangle ocean, shared coastal location, roof local offset, no old ridges, no save clock reset');
