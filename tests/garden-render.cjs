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
const shots=[
 ...['Sprout','Bud','Bloom'].map(n=>[n,[77.9,2.04,28.83],[77.9,1.68,26.76],null,0,.89]),
 ['Glass',[74,2.93,29.71],[81,1.18,29.71],null,0,.93],
 ['Orchid',[80.15,2.22,30.78],[80.3,1.91,32.91],null,0,1.04],
 ['Fiji',[73.6,2.47,29.14],[78.6,1.24,27.19],[76.55,0,28.03],0,.93]
];
const lapse=process.argv[3]==='lapse';
if(lapse){
  shots.length=0;
  for(let n=0;n<112;n++){
    const x=77.57+2.75*(1-Math.cos(Math.PI*n/111))*.5;
    shots.push([String(n).padStart(3,'0'),[x-.56,2.21,29.12],[x,1.76,26.76],null,0,.92]);
  }
}
const out=process.argv[2]||'/tmp/garden';fs.mkdirSync(out,{recursive:true});
for(const [name,eye,aim,pos,yaw,fov] of shots){
 const time=lapse?+name/14:2;s.poolTone=lapse?Math.min(2,Math.floor(+name/39)):({Glass:1,Orchid:2,Fiji:2}[name]||0);
 const v=lapse?Math.min(1,+name/83):({Sprout:.12,Bud:.65}[name]||1);
 for(let j=0;j<16;j++)if(C.garden.parent(j)<0)garden.beds[j]={start:Date.now()-90000*v,kind:[0,0,1,1,2,0,0,1,0,2,0,0,1,2,0,0][j],mist:false,last:0};
 env.coast.update(time,!lapse,s);
 actor.root.visible=!!pos;if(pos){actor.root.p=pos;actor.root.r[1]=yaw;actor.animate(0,0,true);actor.swim(time,s.x>=90.1?0:.55,false,pos[1]<0?1:0)}
 const start=Date.now();render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name,Date.now()-start+'ms');
}
