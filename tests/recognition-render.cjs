/* Actual engine software-rendered architectural inspection stills, no browser required. */
const fs=require('fs'),vm=require('vm'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};
global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
const rootDir=path.resolve(__dirname,'..');
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','recognition.js','coast-geometry.js','expansion.js','engine.js','models.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(rootDir,f),'utf8'),{filename:f});
const G=Tuesday3D,C=TuesdayCoast,M=TuesdayMemory,s=M.fresh();
const root=G.group(),env=TuesdayPlaces.build(G,root,'coonglove'),actor=TuesdayModels.fiji(G,root);
s.room='coonglove';s.coonglove.accessUnlocked=true;s.coonglove.firstVisitComplete=true;s.weatherCleared=true;s.cg001.stage='complete';
const canvas=createCanvas(960,640),ctx=canvas.getContext('2d'),wrap={width:960,height:640,getContext:n=>n==='2d'?ctx:null};
const render=G.renderer(wrap);render.setRoot(root);
const garden=C.garden.data(s);
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
s.cgSurface='residence';s.rooms.push('freeride');[s.x,s.z]=Rosewater.approach((x,z)=>C.support("residence",x,z)!==null);
const R=RosewaterRecognition,F=Rosewater.location,video=process.argv.includes("--video"),stages=["notice","wonder","recognition","tender"];
const script=["…","Wait... was that there earlier?","How did I just walk past this?","It's so pretty."];
const seconds=[2.65,2.4,2.6,2.4],fps=8;
let prev=R.neutral,oldShot=null,count=0,total=0;
for(let j=0;j<4;j++){
 const n=video?Math.round(seconds[j]*fps):1,stage=stages[j];
 for(let i=0;i<n;i++){
  const t=video?i/fps:1.75,shot=R.shot(s,F,stage,960/640),k=video?R.ease(t/.75):1;
  if(oldShot){for(const a of ["eye","look"])shot[a]=shot[a].map((v,i)=>oldShot[a][i]+(v-oldShot[a][i])*k);shot.fov=oldShot.fov+(shot.fov-oldShot.fov)*k}
  const time=total+t;env.coast.update(time,false,s);actor.root.visible=true;actor.root.p=[s.x,4.6,s.z];actor.root.r[1]=Math.atan2(s.x-F.x,s.z-F.z);
  actor.animate(time,0,false);actor.recognitionPose(R.sample(stage,t,false,prev));
  render.draw(shot.eye,shot.look,{coast:true,fov:shot.fov,exterior:true,rainbow:0,time,fog:'#a47dae',density:.006});
  const bg=createCanvas(960,640),oc=bg.getContext('2d'),grad=oc.createLinearGradient(0,0,0,640);grad.addColorStop(0,'#48385c');grad.addColorStop(.55,'#be90b8');grad.addColorStop(1,'#69516d');oc.fillStyle=grad;oc.fillRect(0,0,960,640);oc.drawImage(canvas,0,0);
  oc.fillStyle='rgba(35,25,45,.82)';oc.fillRect(26,534,908,80);oc.fillStyle='#e4b9d6';oc.font='15px sans-serif';oc.fillText('F I J I',44,558);oc.fillStyle='#f6e8ee';oc.font='23px sans-serif';oc.fillText(script[j],44,592);
  fs.writeFileSync(path.join(out,(video?String(count++).padStart(4,'0'):stage)+'.png'),bg.toBuffer('image/png'));
 }
 oldShot=R.shot(s,F,stage,960/640);prev=R.sample(stage,seconds[j]);total+=seconds[j];
}
