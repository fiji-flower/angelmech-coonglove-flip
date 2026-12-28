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
const shots=[];
const lapse=process.argv[3]==='lapse';
for(let i=0;i<(lapse?144:3);i++){
 const pair=lapse?Math.floor(i/48):i,x=77.795;
 shots.push([lapse?String(i).padStart(3,'0'):['Pearl','Ember','Lyre'][i],[x+(lapse?.36*(i%48/47-.5):0),2.21,28.96],[x,1.91,26.76],null,0,.89,pair]);
}
const out=process.argv[2]||'/tmp/garden';fs.mkdirSync(out,{recursive:true});
for(const [name,eye,aim,pos,yaw,fov,pair] of shots){
 const time=lapse?+name/14:0;s.poolTone=C.garden.tone[pair+3];
 const v=lapse?Math.min(1,.44+(+name%48)/48):1;
 for(let j of [1,2])garden.beds[j]={start:Date.now()-90000*v,kind:j===1?pair+3:pair+6,mist:false,last:Date.now()};
 env.coast.update(time,!lapse,s);
 actor.root.visible=!!pos;if(pos){actor.root.p=pos;actor.root.r[1]=yaw;actor.animate(0,0,true);actor.swim(time,s.x>=90.1?0:.55,false,pos[1]<0?1:0)}
 const start=Date.now();render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name,Date.now()-start+'ms');
}
