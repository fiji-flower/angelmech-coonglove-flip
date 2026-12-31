/* Locked JG-001 model, normalized geometry bounds, choreography, and render. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.localStorage={getItem:()=>null,setItem(){}};
global.document={createElement:()=>createCanvas(512,256),addEventListener(){}};global.addEventListener=()=>{};
const dir=path.resolve(__dirname,'..');for(const f of ['data/disc.js','coast-geometry.js','expansion.js','engine.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(dir,f),'utf8'),{filename:f});
const G=Tuesday3D,root=G.group(),update=Jelly.build(G,root),actor={head:{r:[0,0,0]},arms:[{r:[0,0,0]},{r:[0,0,0]}]},s=TuesdayMemory.fresh();
assert.equal(Jelly.specimen.id,'JG-001');assert.equal(Jelly.specimen.inner,95);assert.equal(Jelly.specimen.width,127);
const ghost=root.children[0],body=ghost.children[0],shell=body.children[0],streams=body.children[1],bubbles=body.children[2],seed=body.children[3];
assert.equal(streams.children.length,7);assert.equal(bubbles.children.length,44);assert.equal(shell.children[0].options.texture,'jellyMembrane');
const v=shell.children[0].vertices;
assert(v.length>4000);assert(v.every(p=>p.every(Number.isFinite)));
assert(v.some(p=>p[1]<-1.05));assert(v.some(p=>p[1]>.78));
function rotation(p,n){
 const [a,b,c]=n.r,[sx,sy,sz]=n.s;let x=p[0]*sx,y=p[1]*sy,z=p[2]*sz;
 [x,y]=[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c)];
 [x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];
 [y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
 return [x+n.p[0],y+n.p[1],z+n.p[2]];
}
const mrad=Math.min(...v.map(p=>Math.hypot(...p)));let max=0;
function measure(n,parents=[]){if(n.vertices){for(const p of n.vertices){let q=p;for(const t of [n,...parents])q=rotation(q,t);max=Math.max(max,Math.hypot(...q))}}for(const child of n.children)measure(child,[n,...parents]);}
s.cg001.stage='escort';s.x=57;s.z=19;
for(let n=0;n<600;n++){
 Jelly.cue=['watch','peach','echo','glass','shelter','tilt','mirror','nod'][Math.floor(n/75)];update(s,n/60,false,actor);
 const [x,y,z]=Jelly.pos;for(let j=0;j<32;j++)assert(!TuesdayCoast.dry(x+.35*Math.cos(j*.19635),z+.35*Math.sin(j*.19635)));
 if(n%15===0){measure(streams);measure(bubbles);assert.equal(seed.visible,Jelly.cue==='glass')}
}
assert.equal(Jelly.pos[0],56.35);
assert(max<mrad*.965,'current/bubble envelope '+max+' must be within deforming membrane '+mrad);
console.log('PASS locked morphology, seven closed currents, 44 bubbles, complete escort route, glass cue and internal envelope',max.toFixed(3),mrad.toFixed(3));
const canvas=createCanvas(600,425),ctx=canvas.getContext('2d'),wrap={width:600,height:425,getContext:n=>n==='2d'?ctx:null},renderer=G.renderer(wrap);renderer.setRoot(root);
const result=createCanvas(1800,425),out=result.getContext('2d');
s.room='coonglove';s.cg001.stage='complete';
for(const [i,cue] of ['watch','peach','glass'].entries()){Jelly.cue=cue;update(s,12+i*.7,false,actor);ghost.p=[0,0,0];ghost.children.at(-1).visible=false;renderer.draw([0,.08,1.32],[0,0,0],{fov:.8,time:12+i*.7});out.fillStyle='#19182f';out.fillRect(i*600,0,600,425);out.drawImage(canvas,i*600,0);out.fillStyle='#e5d9ff';out.font='18px sans-serif';out.fillText(cue,20+i*600,34);}
if(process.argv[2])fs.writeFileSync(process.argv[2],result.toBuffer('image/png'));
console.log('PASS actual engine software rendering');
