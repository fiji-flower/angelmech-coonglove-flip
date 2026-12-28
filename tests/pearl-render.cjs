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
 ...['Mint','Pink','Violet'].map(n=>[n,[64.6,5.35,33.1],[69,.01,29.35],null,0,1.03]),
 ['Lagoon',[95,5.9,36.1],[85.7,.67,29.71],null,0,1.0],
 ['Garden',[70.5,2.6,28.2],[78,0,29.8],null,0,.94],
 ['Wake',[84.35,2.6,30.15],[87.35,0,29.71],[87.45,-1.21,29.71],-1.57,.93]
];
if(process.argv[3]==="motion"){
 shots.length=0;
 for(let i=0;i<176;i++){
   const x=Math.min(90.1,68+i*.146);
   shots.push([String(i).padStart(3,'0'),[x-3.15,1.94,29.71],[x+.55,.14,29.71],[x,-1.21,29.71],-1.57,.96]);
 }
}
const out=process.argv[2]||'/tmp/cg-exp01-captures';fs.mkdirSync(out,{recursive:true});
for(const [name,eye,aim,pos,yaw,fov] of shots){
 s.room='coonglove';s.cgSurface=pos&&pos[1]<0?'pool':'ground';s.x=pos?.[0]||64;s.z=29.71;const moving=process.argv[3]==='motion',time=moving?+name/14:2;
 s.aquaOpen=moving?Math.max(0,Math.min(1,(s.x-81.35)/1.94,(89.15-s.x)/1.94)):+(name==='Open');s.poolTone=moving?Math.min(2,Math.floor(+name/52)):({Pink:1,Violet:2,Lagoon:2,Wake:1}[name]||0);
 if(name==='Wake')for(let j=20;j>0;j--)env.coast.update(2-j*.09,false,{...s,x:s.x-j*.15,aquaOpen:1});
 env.coast.update(time,!moving&&name!=='Wake',s);
 if(!moving)console.log(root.poolRGB);
 actor.root.visible=!!pos;if(pos){actor.root.p=pos;actor.root.r[1]=yaw;actor.animate(0,0,true);actor.swim(time,s.x>=90.1?0:.55,false,pos[1]<0?1:0)}
 const start=Date.now();render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name,Date.now()-start+'ms');
}
