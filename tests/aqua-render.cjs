/* Actual engine software-rendered architectural inspection stills, no browser required. */
const fs=require('fs'),vm=require('vm'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};
global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
const rootDir=path.resolve(__dirname,'..');
for(const f of ['data/disc.js','coast-geometry.js','expansion.js','engine.js','models.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(rootDir,f),'utf8'),{filename:f});
const G=Tuesday3D,C=TuesdayCoast,M=TuesdayMemory,s=M.fresh();
const root=G.group(),env=TuesdayPlaces.build(G,root,'coonglove'),actor=TuesdayModels.fiji(G,root);
s.room='coonglove';s.coonglove.accessUnlocked=true;s.coonglove.firstVisitComplete=true;s.weatherCleared=true;s.cg001.stage='complete';
const canvas=createCanvas(960,640),ctx=canvas.getContext('2d'),wrap={width:960,height:640,getContext:n=>n==='2d'?ctx:null};
const render=G.renderer(wrap);render.setRoot(root);
const shots=[
 ['Arrival',[62.2,2.52,29.71],[69,.12,29.71],[64.85,0,29.71],-1.57,1.05],
 ['Lagoon',[95,5.9,36.1],[85.7,.67,29.71],null,0,1.0],
 ['Closed',[78.6,1.36,29.71],[84,1.3,29.71],null,0,.86],
 ['Open',[78.6,1.36,29.71],[84,1.3,29.71],null,0,.86],
 ['Infinity',[84.6,1.31,29.71],[88.3,.32,29.71],[87.75,-1.21,29.71],-1.57,.97],
 ['Moonpool',[64.6,5.35,33.1],[69,.01,29.35],null,0,1.03]
];
if(process.argv[3]==="motion"){
 shots.length=0;
 for(let i=0;i<80;i++){
   const x=79+i*.14;
   shots.push([String(i).padStart(3,'0'),[x-3.15,1.28,29.71],[x+.55,.31,29.71],[x,-1.21,29.71],-1.57,.96]);
 }
}
const out=process.argv[2]||'/tmp/cg-exp01-captures';fs.mkdirSync(out,{recursive:true});
for(const [name,eye,aim,pos,yaw,fov] of shots){
 s.room='coonglove';s.cgSurface=pos&&pos[1]<0?'pool':'ground';s.x=pos?.[0]||64;s.z=29.71;const moving=process.argv[3]==='motion',time=moving?+name/14:2;
 s.aquaOpen=moving?Math.max(0,Math.min(1,(s.x-81.35)/1.94,(89.15-s.x)/1.94)):+(name==='Open');env.coast.update(time,!moving,s);actor.root.visible=!!pos;if(pos){actor.root.p=pos;actor.root.r[1]=yaw;actor.animate(0,0,true);actor.swim(time,.55,false,pos[1]<0?1:0)}
 const start=Date.now();render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time:0,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name,Date.now()-start+'ms');
}
