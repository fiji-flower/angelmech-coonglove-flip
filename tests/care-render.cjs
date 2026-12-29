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
const garden=C.garden.data(s);
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const lapse=process.argv[3]==='lapse';
for(let n=0;n<(lapse?120:4);n++){
 const time=lapse?n/14:2,name=lapse?String(n).padStart(3,'0'):['Meeting','Recognition','Trust','Home'][n];
 const stage=lapse?Math.min(3,Math.floor(n/26)):n;
 s.poolTone=stage>1?1:0;s.x=82.36;s.z=28.12;s.cgSurface='ground';
 const pos=[s.x,0,s.z],yaw=0,eye=[79.51,1.98,28.19],aim=[82.36,1.46,27.43],fov=.90;
 for(const [i,k] of [[7,0],[2,1],[4,2]]){
    const b={name:"Dew",style:1,light:0,seconds:i===7?[0,5,25,60][stage]:0};
    garden.beds[i]={kind:k,care:b,start:Date.now()-150000,mist:false,last:Date.now()};
 }
 env.coast.update(time,false,s);
 actor.root.visible=true;actor.root.p=pos;actor.root.r[1]=yaw;actor.animate(time,0,false);
 const start=Date.now();render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name,Date.now()-start+'ms');
}
