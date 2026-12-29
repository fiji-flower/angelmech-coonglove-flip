/* CG–MEM04 — An Ordinary Evening. Optional domestic pauses, never a task list. */
(function(root){
"use strict";
const IDS=["listen","ocean","pool","bed"],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pi=Math.PI;
const notes={
 listen:{label:"Sit in the listening corner",title:"The listening corner",exit:"Get up",thought:"I think I'll just sit here for a bit.",playing:"Oh, this sounds nice from here."},
 ocean:{label:"Sit and watch the ocean",title:"The ocean balcony",exit:"Get up",thought:"It's so quiet out here. I can still see the Waterchitect Castle from here."},
 pool:{label:"Linger by the Moonpool",title:"The Moonpool",exit:"Return to exploring",thought:"The water's a different color every time I look at it."},
 bed:{label:"Rest on the edge of the bed",title:"The bedside",exit:"Get up",thought:"I forgot how nice it is to be here when there's nothing I have to do."}
};
const clean=v=>({moments:IDS.filter(id=>Array.isArray(v?.moments)&&v.moments.includes(id)),closed:v?.closed===true});
const eligible=s=>s?.room==="coonglove"&&root.Rosewater?.appeared(s)&&root.Rosewater?.discovered(s);
function remember(s,id){s.evening=clean(s.evening);if(!IDS.includes(id)||s.evening.moments.includes(id))return false;s.evening.moments.push(id);return true}
function close(s){s.evening=clean(s.evening);if(s.evening.closed)return false;s.evening.closed=true;return true}
const rotate=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
function point(x,z,a,u,v){let [a1,b1]=rotate(u,v,a);return [x+a1,z+b1]}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function plans(C,layout=C.domestic.current()){
 const result=[];
 function add(id,level,candidates,pos,yaw,sit,seat){
   const valid=candidates.filter(([x,z])=>C.support(level,x,z)!==null);
   if(!valid.length)return;
   result.push({id,level,approaches:valid,pos,yaw,sit,seat,...notes[id]});
 }
 // The seats follow actual furniture positions and orientation, including saved custom layouts.
 const [sx,sz,sr]=layout[3],sa=sr*pi/180,sc=[sx+70,sz+15.71],S=(x,z)=>point(...sc,sa,x,z);
 add("listen","residence",[-1.25,-.9,0,.9,1.25].flatMap(x=>[-.83,-1.0,-1.2].map(z=>S(x,z))),[...S(0,-.40)],sa,true,.68);
 const [bx,bz,br]=layout[0],ba=br*pi/180,bc=[bx+70,bz+15.71],B=(x,z)=>point(...bc,ba,x,z);
 add("bed","residence",[-1.1,-.55,0,.55,1.1].flatMap(x=>[1.88,2.03,2.18].map(z=>B(x,z))),[...B(0,1.57)],ba+pi,true,.88);
 // Fixed exterior seat already in the architectural blockout.
 add("ocean","balcony",[[82.60,13.45],[82.15,13.46],[83.02,13.45],[82.03,14.20]],[82.60,14.05],0,true,.72);
 // A clear walkway along the mint-lit water; no player movement into the pool.
 const poolCandidates=[[69.95,27.6],[70.25,27.55],[71.25,27.6],[72.25,27.55],[70.5,31.3],[69.5,31.55],[66.9,26.5]].filter(([x,z])=>C.support("ground",x,z)!==null);
 if(poolCandidates.length){
   const [x,z]=poolCandidates[0],yaw=Math.atan2(x-70.9,z-29.71);
   add("pool","ground",poolCandidates.slice(0,1),[x,z],yaw,false,0);
 }
 return result;
}
function near(s,C){
 if(!eligible(s))return [];
 return plans(C).filter(p=>
   p.level===s.cgSurface&&p.approaches.some(a=>{
     const d=distance([s.x,s.z],a);if(d>.88)return false;
     // Prevent a prompt from reaching through a bed, wall or table.
     for(let k=1;k<=5;k++){const u=k/5;if(C.support(p.level,s.x+(a[0]-s.x)*u,s.z+(a[1]-s.z)*u)===null)return false}
     return true;
   })
 ).map(p=>({...p,approach:p.approaches.slice().sort((a,b)=>distance(a,[s.x,s.z])-distance(b,[s.x,s.z]))[0]}));
}
function shot(p,aspect=1.6,C=root.TuesdayCoast){
 const [x,z]=p.pos,floor=p.level==="ground"?0:4.6,a=p.yaw;
 if(p.id==="ocean")return {eye:[x-1.72,floor+2.15,z+1.10],look:[x+.25,floor+.93,z-1.75],fov:aspect<1.2?1.07:.89};
 if(p.id==="pool"){
   const [ex,ez]=point(x,z,a,1.35,2.25),[ax,az]=point(x,z,a,-.1,-1.55);
   return {eye:[ex,2.5,ez],look:[ax,.87,az],fov:aspect<1.2?1.10:.92};
 }
 const [ex,ez]=point(x,z,a,1.55,-2.52*(aspect<1.2?1.16:1)),[ax,az]=point(x,z,a,0,-.18);
 let cx=clamp(ex,70.35,83.65),cz=clamp(ez,15.95,25.38);
 return {eye:[cx,Math.min(floor+2.13,C.roofY(cz)-.24),cz],look:[ax,floor+1.04,az],fov:aspect<1.2?1.07:.87};
}
// Once the player touches the camera, orbit around Fiji instead of the scenic aim.
function orbitShot(plan,aspect,controls,C=root.TuesdayCoast){
 const initial=shot(plan,aspect,C);
 if(!controls?.manual)return initial;
 const [x,z]=plan.pos,floor=plan.level==="ground"?0:4.6;
 const aim=[x,floor+(plan.sit?plan.seat+.66:1.05),z];
 const yaw=controls.yaw,pitch=controls.pitch,d=controls.distance,h=d*Math.cos(pitch);
 let eye=[x+Math.sin(yaw)*h,aim[1]+d*Math.sin(pitch),z+Math.cos(yaw)*h];
 if(plan.level==="residence"){
   eye[0]=clamp(eye[0],70.23,83.77);eye[2]=clamp(eye[2],15.93,25.49);
   eye[1]=Math.min(eye[1],C.roofY(eye[2])-.25);
 }
 eye[1]=Math.max(floor+.45,eye[1]);
 return {eye,look:aim,fov:aspect<1.2?1.07:.87};
}
function cameraControls(plan,aspect,C=root.TuesdayCoast){
 const a=shot(plan,aspect,C).eye,[x,z]=plan.pos,floor=plan.level==="ground"?0:4.6;
 const y=floor+(plan.sit?plan.seat+.66:1.05),dx=a[0]-x,dz=a[2]-z;
 return {manual:false,yaw:Math.atan2(dx,dz),pitch:Math.atan2(a[1]-y,Math.hypot(dx,dz)),distance:Math.hypot(dx,a[1]-y,dz)};
}
const D=root.TuesdayDisc;
if(D)D.entries.ordinaryEvening=["An Ordinary Evening","stayed home for a little while tonight. i didn't need to figure anything else out."];
root.OrdinaryEvening={IDS,notes,clean,eligible,remember,close,plans,near,shot,orbitShot,cameraControls};
})(typeof globalThis!=="undefined"?globalThis:this);
