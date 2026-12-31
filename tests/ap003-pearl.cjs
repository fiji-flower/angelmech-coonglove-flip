const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};let saved={};global.localStorage={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
global.document={createElement:()=>createCanvas(512,256),addEventListener(){}};global.addEventListener=()=>{};
const dir=path.resolve(__dirname,'..');for(const f of ['data/disc.js','coast-geometry.js','expansion.js','engine.js','jelly.js','models.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(dir,f),'utf8'),{filename:f});
const G=Tuesday3D,root=G.group(),update=Jelly.buildPearl(G,root),jg=Jelly.build(G,root),actor={head:{r:[0,0,0]},arms:[{r:[0,0,0]},{r:[0,0,0]}]},s=TuesdayMemory.fresh();
assert.deepEqual(Jelly.curveHues,['#f0c2d2','#fae3d7','#b5ddd6','#aed4e5','#b7c0eb','#d3bde5','#f5edf4']);
assert(!Jelly.pearlReady(s));s.room='coonglove';s.cgSurface='pool';s.x=81.5;s.z=29.71;assert(!Jelly.pearlReady(s));Jelly.init(s,{cg001:{stage:'complete'}});assert(Jelly.pearlReady(s));
const clam=root.children[0],ghost=root.children[1];
update(s,0,false);assert(!clam.visible);
Jelly.poolMoment={age:0,cue:'approach',reveal:0,x:89.2,z:29.71};
update(s,.01,false);jg(s,.01,false,actor);assert(clam.visible&&!ghost.visible);assert(clam.p[0]>89);
for(let i=1;i<=180;i++){update(s,.01+i/60,false);jg(s,.01+i/60,false,actor);}
assert(clam.p[0]<85);assert(Math.abs(clam.children[1].r[0])<.0001);assert(!clam.children[3].visible);
Jelly.poolMoment.cue='reveal';
for(let i=181;i<=250;i++){update(s,.01+i/60,false);jg(s,.01+i/60,false,actor);}
assert(ghost.visible);assert(clam.children[1].r[0]<-1.2);assert(clam.children[3].visible);
assert(Jelly.grantPearl(s));assert(!Jelly.grantPearl(s));s.entries.push('atlasGift');assert(!Jelly.pearlReady(s));TuesdayMemory.save(s);const restored=TuesdayMemory.readCard();assert(restored.items.includes('atlasShell'));assert(restored.entries.includes('atlasGift'));assert(!Jelly.pearlReady(restored));
Jelly.poolMoment=null;update(s,5,false);jg(s,5,false,actor);assert(!clam.visible&&ghost.visible);
const preview=G.group(),spec=Jelly.pearlShell(G,preview,true);
const canvas=createCanvas(600,425),ctx=canvas.getContext('2d'),wrap={width:600,height:425,getContext:n=>n==='2d'?ctx:null},renderer=G.renderer(wrap);renderer.setRoot(preview);
renderer.draw([.25,.50,1.12],[0,.12,0],{fov:.78,density:0,time:2});
const icon=createCanvas(256,256),ix=icon.getContext('2d');ix.drawImage(canvas,44,0,512,425,0,21,256,212);
fs.writeFileSync(path.join(dir,'assets/ui/atlas-shell.png'),icon.toBuffer('image/png'));
const sheet=createCanvas(1200,425),out=sheet.getContext('2d');out.drawImage(canvas,600,0);spec.pose(0);renderer.draw([.25,.50,1.12],[0,0,0],{fov:.78,density:0,time:2});out.drawImage(canvas,0,0);out.fillStyle='#f5edf4';out.font='18px sans-serif';out.fillText('Closed · approaching',18,30);out.fillText('Open · pearl revealed',618,30);
if(process.argv[2])fs.writeFileSync(process.argv[2],sheet.toBuffer('image/png'));
const source=fs.readFileSync(path.join(dir,'explorer.js'),'utf8'),ui=fs.readFileSync(path.join(dir,'interface.js'),'utf8');assert(source.includes('state.aquaOpen>0&&Jelly.pearlReady(state)&&hooks.pearl?.()===true'));assert(ui.includes('meta.pearlGift&&Jelly.grantPearl(state)'));
console.log('PASS sampled palette, complete-visit gate, clam approach, reveal, persisted one-time gift and engine render');
