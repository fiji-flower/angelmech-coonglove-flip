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
s.cgSurface='residence';[s.x,s.z]=Rosewater.approach((x,z)=>C.support("residence",x,z)!==null);
const F=Rosewater.location;
const eye=[72.0,6.92,22.30],aim=[F.x,6.78,F.z],fov=.68;
for(const [name,visited] of [["Before",false],["After",true]]){
  if(visited)s.rooms.push("freeride");
  env.coast.update(2,true,s);
  actor.root.visible=false;
  render.draw(eye,aim,{coast:true,fov,exterior:true,rainbow:0,time:2,fog:'#a47dae',density:.006});
  const bg=createCanvas(960,640),c=bg.getContext('2d'),g=c.createLinearGradient(0,0,0,640);
  g.addColorStop(0,'#48385c');g.addColorStop(.55,'#be90b8');g.addColorStop(1,'#69516d');c.fillStyle=g;c.fillRect(0,0,960,640);c.drawImage(canvas,0,0);
  fs.writeFileSync(path.join(out,name+'.png'),bg.toBuffer('image/png'));
}
