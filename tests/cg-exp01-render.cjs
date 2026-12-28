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
 ['Cove-overview',[100,23,0],[72,4.6,22],null,0,1.02],
 ['Cove-ocean-facade',[77,10,-8],[76,5.8,21],null,0,1.00],
 ['Exterior-stair',[90,8.8,25],[84,4.2,18],[85.12,C.height('stair',85.12,18.5),18.5],0,1.00],
 ['Bedroom',[80.15,8.2,23.7],[75.8,6.5,17.8],[77,4.6,20.4],0,1.17],
 ['Balcony',[81.3,7.5,15.0],[75.5,5.9,9.0],[77,4.6,13.6],0,1.11],
 ['Moon-Pool',[71.3,4.0,26.3],[69,0.1,30.4],[70.8,0,27.0],.2,1.02],
 ['Overwater-greenhouse',[92,10,33],[79,2,28.5],null,0,1.02],
 ['Lance-workshop',[76,3.6,23.5],[80,1.45,17.0],[78,0,21],-.6,1.02]
];
const out=process.argv[2]||'/tmp/cg-exp01-captures';fs.mkdirSync(out,{recursive:true});
for(const [name,eye,aim,pos,yaw,fov] of shots){
 s.room=['Bedroom','Balcony','Moon-Pool','Lance-workshop','Exterior-stair'].includes(name)?'coonglove':'quay';s.cgSurface=name==='Bedroom'?'residence':name==='Balcony'?'balcony':name==='Exterior-stair'?'stair':'ground';env.coast.update(2,true,s);actor.root.visible=!!pos;if(pos){actor.root.p=pos;actor.root.r[1]=yaw;actor.animate(0,0,true);}
 const start=Date.now();render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time:0,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name,Date.now()-start+'ms');
}
