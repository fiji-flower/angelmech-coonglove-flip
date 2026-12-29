/* Actual engine software-rendered architectural inspection stills, no browser required. */
const fs=require('fs'),vm=require('vm'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};
global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
const rootDir=path.resolve(__dirname,'..');
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','coast-geometry.js','expansion.js','engine.js','models.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(rootDir,f),'utf8'),{filename:f});
const G=Tuesday3D,C=TuesdayCoast,M=TuesdayMemory,s=M.fresh();
const root=G.group(),env=TuesdayPlaces.build(G,root,'coonglove'),actor=TuesdayModels.fiji(G,root);
s.room='coonglove';s.coonglove.accessUnlocked=true;s.coonglove.firstVisitComplete=true;s.weatherCleared=true;s.cg001.stage='complete';
const canvas=createCanvas(960,640),ctx=canvas.getContext('2d'),wrap={width:960,height:640,getContext:n=>n==='2d'?ctx:null};
const render=G.renderer(wrap);render.setRoot(root);
const garden=C.garden.data(s);
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
s.cgSurface='residence';s.rooms.push('freeride');s.x=71.55;s.z=22.05;
for(const [name,eye,aim,visible,fov] of [
 ['Shelf',[74.2,6.25,23.6],[70.4,6.5,22.05],true,.90],
 ['Bloom',[71.62,6.91,22.28],[70.39,6.84,22.05],false,.6]
]){
 env.coast.update(2,false,s);actor.root.visible=visible;actor.root.p=[71.8,4.6,22.65];actor.root.r[1]=Math.PI/2;actor.animate(2,0,false);
 render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time:2,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name);
}
