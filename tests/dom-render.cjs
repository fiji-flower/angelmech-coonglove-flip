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
 ['Listening',[73.6,6.49,19.15],[82.25,5.6,20.9],[77.2,4.6,20.6],-1.6,1.02],
 ['Bed',[80.95,6.93,22.5],[72.3,5.32,20.48],null,0,1.02],
 ['Stereo',[78.8,6.46,19.5],[83,5.44,19.38],null,0,.96],
 ['Vanity',[75.55,6.35,20.18],[74.05,5.49,16.51],null,0,.95],
 ['Sofa',[79,6.93,19.12],[77.3,5.2,24.21],null,0,.97],
 ['Window',[80.1,6.17,19.22],[82.85,5.48,17.55],null,0,.86]
];
const out=process.argv[2]||'/tmp/cg-exp01-captures';fs.mkdirSync(out,{recursive:true});
for(const [name,eye,aim,pos,yaw,fov] of shots){
 s.room=['Bedroom','Balcony','Moon-Pool','Lance-workshop','Exterior-stair'].includes(name)?'coonglove':'quay';s.cgSurface=name==='Bedroom'?'residence':name==='Balcony'?'balcony':name==='Exterior-stair'?'stair':'ground';s.room='coonglove';s.cgSurface='residence';env.coast.update(2,true,s);actor.root.visible=!!pos;if(pos){actor.root.p=pos;actor.root.r[1]=yaw;actor.animate(0,0,true);}
 const start=Date.now();render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time:0,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),outCtx=bg.getContext('2d'),grad=outCtx.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');outCtx.fillStyle=grad;outCtx.fillRect(0,0,960,640);outCtx.drawImage(canvas,0,0);
 fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));console.log(name,Date.now()-start+'ms');
}
