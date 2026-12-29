/* Actual engine software-rendered architectural inspection stills, no browser required. */
const fs=require('fs'),vm=require('vm'),path=require('path'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};
global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
const rootDir=path.resolve(__dirname,'..');
global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','rosewater.js','evening.js','coast-geometry.js','expansion.js','engine.js','models.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(rootDir,f),'utf8'),{filename:f});
const G=Tuesday3D,C=TuesdayCoast,M=TuesdayMemory,s=M.fresh();
const root=G.group(),env=TuesdayPlaces.build(G,root,'coonglove'),actor=TuesdayModels.fiji(G,root);
s.room='coonglove';s.coonglove.accessUnlocked=true;s.coonglove.firstVisitComplete=true;s.weatherCleared=true;s.cg001.stage='complete';
const canvas=createCanvas(960,640),ctx=canvas.getContext('2d'),wrap={width:960,height:640,getContext:n=>n==='2d'?ctx:null};
const render=G.renderer(wrap);render.setRoot(root);
const garden=C.garden.data(s);
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const E=OrdinaryEvening;s.rooms.push("freeride");s.entries.push("rosewater");s.rosewaterRecognition=true;
const plans=process.argv.includes("--face")?E.plans(C).filter(p=>p.id==="ocean"):E.plans(C);
for(const p of plans){
 const floor=C.height(p.level,...p.pos),time=2.0,shot=process.argv.includes("--face")?E.orbitShot(p,960/640,{manual:true,yaw:p.yaw+Math.PI,pitch:.12,distance:2.35},C):E.shot(p,960/640,C);
 s.cgSurface=p.level;[s.x,s.z]=p.approaches[0];s.poolTone=1;
 env.coast.update(time,false,s);actor.root.visible=true;actor.root.p=[p.pos[0],floor+(p.sit?p.seat-.8:0),p.pos[1]];actor.root.r[1]=p.yaw;actor.animate(time,0,false);actor.eveningPose(p.id,1,time,false);
 render.draw(shot.eye,shot.look,{coast:true,fov:shot.fov,exterior:true,rainbow:0,time,fog:'#a47dae',density:.006});
 const bg=createCanvas(960,640),c=bg.getContext('2d'),g=c.createLinearGradient(0,0,0,640);g.addColorStop(0,'#48385c');g.addColorStop(.55,'#be90b8');g.addColorStop(1,'#69516d');c.fillStyle=g;c.fillRect(0,0,960,640);c.drawImage(canvas,0,0);
 c.fillStyle='rgba(35,25,45,.83)';c.fillRect(26,534,908,80);c.fillStyle='#e4b9d6';c.font='15px Georgia,serif';c.fillText('F I J I',44,558);c.fillStyle='#f6e8ee';c.font='22px Georgia,serif';c.fillText(p.thought,44,592);
 fs.writeFileSync(path.join(out,p.id+'.png'),bg.toBuffer('image/png'));actor.clearEvening();
}
