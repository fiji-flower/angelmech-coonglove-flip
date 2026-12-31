/* CG–MEM04 — An Ordinary Evening. Optional domestic pauses, never a task list. */
(function(root){
"use strict";
const IDS=["listen","ocean","pool","bed"],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pi=Math.PI,tau=pi*2;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const notes={
 listen:{label:"Sit in the listening corner",title:"The listening corner",exit:"Get up",thought:"I think I'll just sit here for a bit.",playing:"Oh, this sounds nice from here."},
 ocean:{label:"Sit and watch the ocean",title:"The ocean balcony",exit:"Get up",thought:"It's so quiet out here. I can still see the Waterchitect Castle from here."},
 pool:{label:"Linger by the Moonpool",title:"The Moonpool",exit:"Return to exploring",thought:"The water's a different color every time I look at it."},
 bed:{label:"Sit on the bed",title:"The bedside",exit:"Get up",thought:"I forgot how nice it is to be here when there's nothing I have to do."}
};
const clean=v=>({moments:IDS.filter(id=>Array.isArray(v?.moments)&&v.moments.includes(id)),closed:v?.closed===true});
const eligible=s=>s?.room==="coonglove"&&root.Rosewater?.appeared(s)&&root.Rosewater?.discovered(s);
function remember(s,id){s.evening=clean(s.evening);if(!IDS.includes(id)||s.evening.moments.includes(id))return false;s.evening.moments.push(id);return true}
function close(s){s.evening=clean(s.evening);if(s.evening.closed)return false;s.evening.closed=true;return true}
const rotate=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
function point(x,z,a,u,v){let [a1,b1]=rotate(u,v,a);return [x+a1,z+b1]}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const BED_TOP=.732; // Bedroom floor to duvet top, in metres.
// The bedroom bed is one rigid piece of furniture. These helpers keep every seat,
// plushie and camera point in the same local bed frame, including saved layouts.
function bedFrame(C,layout){
 const row=layout?.[0]||C?.domestic?.current?.()?.[0]||[3.55,6.1,90];
 return {x:70+row[0],z:15.71+row[1],a:row[2]*pi/180};
}
const bedWorld=(f,u,v)=>point(f.x,f.z,f.a,u,v);
function bedLocal(f,x,z){const dx=x-f.x,dz=z-f.z,c=Math.cos(f.a),s=Math.sin(f.a);return [dx*c-dz*s,dx*s+dz*c]}
// Snap a request to a real seat: the foot edge, either side edge with legs
// hanging over, or the top of the duvet. Request coordinates use bed-local metres.
function bedSeatLocal(lx,lz){
 if(lz>=1.22)return {x:clamp(lx,-1.45,1.45),z:1.57,area:"foot"};
 if(lx<=-1.32)return {x:-1.72,z:clamp(lz,-1.05,1.42),area:"side"};
 if(lx>=1.32)return {x:1.72,z:clamp(lz,-1.05,1.42),area:"side"};
 return {x:clamp(lx,-1.38,1.38),z:clamp(lz,-.98,1.18),area:"top"};
}
function bedSeat(lx,lz,C=root.TuesdayCoast,layout){
 C=C||root.TuesdayCoast;const frame=bedFrame(C,layout),loc=bedSeatLocal(lx,lz);
 const edge=loc.area==="foot"?"foot":loc.area==="side"?(loc.x<0?"left":"right"):"top";
 const yaw=edge==="foot"||edge==="top"?frame.a+pi:edge==="right"?frame.a-pi/2:frame.a+pi/2;
 const [x,z]=bedWorld(frame,loc.x,loc.z);
 return {pos:[x,z],yaw,edge,local:{x:loc.x,z:loc.z},seat:edge==="top"?.84:.88};
}
function bedSeatForApproach(ax,az,C=root.TuesdayCoast,layout){
 C=C||root.TuesdayCoast;const frame=bedFrame(C,layout),[lx,lz]=bedLocal(frame,ax,az);
 if(lz>=1.60)return bedSeat(clamp(lx,-1.45,1.45),1.57,C,layout);
 if(lx>=1.62)return bedSeat(1.72,clamp(lz,-1.05,1.42),C,layout);
 if(lx<=-1.62)return bedSeat(-1.72,clamp(lz,-1.05,1.42),C,layout);
 return bedSeat(lx,lz,C,layout);
}
// The fixed wall shelf and the floor around the glass flower stay clear of bed
// seat prompts and get-up points, including in moved or rotated room layouts.
function shelfClear(x,z){
 const f=root.Rosewater?.location||{x:70.39,z:22.05};
 return !(x<71.78&&z>20.72&&z<23.38)&&Math.hypot(x-f.x,z-f.z)>1.8;
}
// Walking up to the foot, left or right side offers a seat. The headboard side
// stays empty: it sits under the glass-flower shelf, so the flower moments keep priority.
function bedApproaches(frame,C){
 const out=[];
 for(let u=-1.5;u<=1.51;u+=.5)out.push(bedWorld(frame,u,2.12));
 for(let v=-1.35;v<=1.46;v+=.45){out.push(bedWorld(frame,2.12,v));out.push(bedWorld(frame,-2.12,v));}
 return out.filter(([x,z])=>C.support("residence",x,z)!==null&&shelfClear(x,z));
}
function plans(C,layout=C.domestic.current()){
 const result=[];
 function add(id,level,candidates,pos,yaw,sit,seat,extra={}){
   const valid=candidates.filter(([x,z])=>C.support(level,x,z)!==null);
   if(!valid.length)return;
   result.push({id,level,approaches:valid,pos,yaw,sit,seat,...notes[id],...extra});
 }
 // The seats follow actual furniture positions and orientation, including saved custom layouts.
 const [sx,sz,sr]=layout[3],sa=sr*pi/180,sc=[sx+70,sz+15.71],S=(x,z)=>point(...sc,sa,x,z);
 add("listen","residence",[-1.25,-.9,0,.9,1.25].flatMap(x=>[-.83,-1.0,-1.2].map(z=>S(x,z))),[...S(0,-.40)],sa,true,.68);
 const frame=bedFrame(C,layout),def=bedSeat(0,1.57,C,layout);
 add("bed","residence",bedApproaches(frame,C),def.pos,def.yaw,true,def.seat,{edge:def.edge,local:def.local});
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
 ).map(p=>{
   const approach=p.approaches.slice().sort((a,b)=>distance(a,[s.x,s.z])-distance(b,[s.x,s.z]))[0];
   return p.id==="bed"?{...p,...bedSeatForApproach(approach[0],approach[1],C),approach}:{...p,approach};
 });
}
// The nearest bed-placed plushie that Fiji can reach from her current seat.
function snuggle(s,plan,C=root.TuesdayCoast){
 if(!s||!plan||plan.id!=="bed"||!C?.plushies)return null;
 let best=null;
 for(const [id,place] of Object.entries(s.plushies||{})){
   if(place?.spot!=="bed"||!(s.items||[]).includes(id))continue;
   const at=C.plushies.position(id,place,s);if(!at||at.surface!=="residence")continue;
   const d=Math.hypot(at.x-plan.pos[0],at.z-plan.pos[1]);
   // 1.15 m reaches the rightmost plushie from the right-side seat, but not across the bed.
   if(d<=1.15&&(!best||d<best.dist))best={id,name:root.TuesdayDisc?.plushies?.[id]?.name||id,dist:d,pos:[at.x,at.y,at.z]};
 }
 return best;
}
const SNUGGLE={nuzzle:3,hug:5};
function snuggleSample(kind,age,duration,still){
 const hug=kind==="hug",edge=.36;
 // Reduced motion: no ramp and no sway, just the held pose for the full duration.
 if(hug&&still){const on=age>=0&&age<duration;return {amount:on?1:0,lie:on?1:0,turn:on?1:0,rock:0,rub:0,flow:null};}
 const amount=still?(age>=0&&age<duration?1:0):clamp(smooth(age/edge)*smooth((duration-age)/edge),0,1);
 if(!hug)return {amount,lie:0,rock:0,rub:!still?amount*Math.sin(age*tau/.95):0,flow:null};
 // Hug entry: lean forward first, lead leg then trailing leg, fall back through
 // a 45-degree V, then settle flat into the hug. The last .62s undoes it.
 const t=age,out=smooth((duration-age)/.62),lean=smooth(t/.44)*(1-smooth((t-.44)/.40))*out;
 const fallRaw=smooth((t-.50)/.74),lie=fallRaw*out;
 const turn=smooth((t-.30)/.57)*out;
 const lead=smooth((t-.36)/.51)*out,follow=smooth((t-.47)/.40)*out,grip=smooth((t-.04)/.36)*out;
 const rock=smooth((t-1.24)/.24)*out*Math.sin((t-1.24)*tau/1.9);
 return {amount:lie,lie,turn,rock,rub:0,flow:{lean,lead,follow,grip,v:Math.sin(pi*fallRaw)}};
}
// Root orientation for the hug: face the seat, turn toward the foot of the bed,
// then tip back. Returns engine Euler angles for R = Ry(turn) * Rx(fall).
function hugRoot(faceYaw,targetYaw,turn,lie){
 const delta=Math.atan2(Math.sin(targetYaw-faceYaw),Math.cos(targetYaw-faceYaw));
 const theta=faceYaw+delta*clamp(turn,0,1),phi=pi/2*clamp(lie,0,1);
 const c=Math.cos(theta),s=Math.sin(theta),a=Math.cos(phi),b=Math.sin(phi);
 const cy=Math.sqrt(Math.max(0,b*b+c*c*a*a));
 if(cy<1e-7)return [0,Math.atan2(s,c),0];
 return [Math.atan2(b,c*a),Math.atan2(s*a,cy),Math.atan2(-s*b,c)];
}
// A safe place to stand just outside the bed when she gets up from any seat.
function bedApproachForSeat(lx,lz,C=root.TuesdayCoast,layout){
 C=C||root.TuesdayCoast;const frame=bedFrame(C,layout||C.domestic.current()),loc=bedSeatLocal(lx,lz),[sx,sz]=bedWorld(frame,loc.x,loc.z),opts=[];
 if(loc.area==="foot")opts.push([loc.x,2.12]);
 else if(loc.area==="side")opts.push([loc.x<0?-2.12:2.12,clamp(loc.z,-1.35,1.46)]);
 else opts.push([loc.x,2.12],[-2.12,clamp(loc.z,-1.35,1.46)],[2.12,clamp(loc.z,-1.35,1.46)]);
 let best=null;
 for(const [u,v] of opts){const [x,z]=bedWorld(frame,u,v);if(C.support("residence",x,z)===null||!shelfClear(x,z))continue;const d=Math.hypot(x-sx,z-sz);if(!best||d<best.d)best={x,z,d};}
 return best?[best.x,best.z]:null;
}
// Lying on her back along the bed, head toward the headboard, feet toward the foot.
// The pivot sits near the foot so her head stays clear of plushies lined up at the head end.
const LIE_PIVOT_Z=1.52;
function hugTarget(plan,C=root.TuesdayCoast,rock=0){
 C=C||root.TuesdayCoast;const frame=bedFrame(C),lateral=clamp(plan.local?.x??0,-1.12,1.12);
 const [bx,bz]=bedWorld(frame,lateral,LIE_PIVOT_Z);
 const x=bx+Math.cos(frame.a)*rock*.045,z=bz-Math.sin(frame.a)*rock*.045;
 const y=C.height("residence",x,z)+BED_TOP+.175;
 return {x,y,z,yaw:frame.a+pi};
}
// The leg on the bed-centre side of the lying line leads the lift.
function hugLeadLeg(plan){return (plan?.local?.x??0)>=0?1:0;}
function hugShot(plan,aspect=1.6,C=root.TuesdayCoast){
 C=C||root.TuesdayCoast;const frame=bedFrame(C),h=plan.local?.x??0,lateral=clamp(h,-1.12,1.12),floorY=C.height("residence",frame.x,frame.z);
 // Three-quarter view from the foot side shows both the V of her knees and the plush on her chest.
 const reach=aspect<1.2?3.0:2.65,eyeY=floorY+2.46,centerZ=LIE_PIVOT_Z-.88;
 const [cx,cz]=bedWorld(frame,lateral,centerZ),look=[cx,floorY+BED_TOP+.42,cz];
 const ok=(ex,ez)=>ex>70.25&&ex<83.75&&ez>15.97&&ez<25.43&&C.support("residence",ex,ez)!==null&&eyeY<C.roofY(ez)-.12;
 const make=(u,v)=>{const [ex,ez]=bedWorld(frame,u,v);return {eye:[ex,eyeY,ez],ok:ok(ex,ez)};};
 const first=make(Math.max(lateral+reach,2.2),centerZ+1.85),second=make(Math.min(lateral-reach,-2.2),centerZ+1.85),foot=make(lateral,LIE_PIVOT_Z+2.55);
 const chosen=[first,second,foot].find(p=>p.ok)||first;
 if(!chosen.ok){chosen.eye[0]=clamp(chosen.eye[0],70.45,83.55);chosen.eye[2]=clamp(chosen.eye[2],16.15,25.25);}
 chosen.eye[1]=Math.min(chosen.eye[1],C.roofY(chosen.eye[2])-.25);
 return {eye:chosen.eye,look,fov:aspect<1.2?.92:.77};
}
function shot(p,aspect=1.6,C=root.TuesdayCoast,action=null){
 C=C||root.TuesdayCoast;
 const floor=p.level==="ground"?0:(C?.A?.floor??4.6),a=p.yaw;
 if(p.id==="ocean")return {eye:[p.pos[0]-1.72,floor+2.15,p.pos[1]+1.10],look:[p.pos[0]+.25,floor+.93,p.pos[1]-1.75],fov:aspect<1.2?1.07:.89};
 if(p.id==="chalk"){
   // Side-on, eye-level framing for the sofa cuddle: both faces in soft profile as he snuggles into her neck.
   const [x,z]=p.pos,a=p.yaw,narrow=aspect<1.2,back=narrow?1.15:.95,side=narrow?2.10:2.00;
   const [ex,ez]=point(x,z,a,side,-back),[ax,az]=point(x,z,a,.05,-.06);
   const cx=clamp(ex,58.45,83.55),cz=clamp(ez,14.15,33.25),ceiling=cx<70?3.78+.45*(cz-13.71)/12:4.34;
   return {eye:[cx,Math.min(floor+(narrow?1.30:1.25),ceiling-.25),cz],look:[ax,floor+1.08,az],fov:narrow?.76:.68};
 }
 if(p.id==="bed"&&action?.kind==="hug")return hugShot(p,aspect,C);
 if(p.id==="bed"){
   const near=action?.kind==="nuzzle",seat=p.seat||.88,[x,z]=p.pos;
   const [ex,ez]=point(x,z,a,near?1.10:1.35,-(near?1.95:2.20)*(aspect<1.2?1.14:1));
   const [ax,az]=point(x,z,a,0,-.12);
   const cx=clamp(ex,70.35,83.65),cz=clamp(ez,15.95,25.38),cy=floor+seat+(near?.99:1.0);
   return {eye:[cx,Math.min(cy,C.roofY(cz)-.24),cz],look:[ax,floor+seat+(near?.60:.58),az],fov:aspect<1.2?1.02:.84};
 }
 const [ex,ez]=point(...p.pos,a,1.55,-2.52*(aspect<1.2?1.16:1)),[ax,az]=point(...p.pos,a,0,-.18);
 // Ground-floor seats (the Moonpool, or Chalk's sofa) stay inside the atelier, not the residence.
 if(p.level==="ground"){
   const cx=clamp(ex,58.45,83.55),cz=clamp(ez,14.15,33.25),ceiling=cx<70?3.78+.45*(cz-13.71)/12:4.34;
   return {eye:[cx,Math.min(floor+2.13,ceiling-.25),cz],look:[ax,floor+1.04,az],fov:aspect<1.2?1.07:.87};
 }
 let cx=clamp(ex,70.35,83.65),cz=clamp(ez,15.95,25.38);
 return {eye:[cx,Math.min(floor+2.13,C.roofY(cz)-.24),cz],look:[ax,floor+1.04,az],fov:aspect<1.2?1.07:.87};
}
// Once the player touches the camera, orbit around Fiji instead of the scenic aim.
function orbitShot(plan,aspect,controls,C=root.TuesdayCoast,action=null){
 C=C||root.TuesdayCoast;const initial=shot(plan,aspect,C,action);
 if(!controls?.manual)return initial;
 const [x,z]=plan.pos,floor=plan.level==="ground"?0:(C?.A?.floor??4.6);
 const hug=action?.kind==="hug";
 const aim=hug?initial.look.slice():[x,floor+(plan.sit?plan.seat+.66:1.05),z];
 const yaw=controls.yaw,pitch=controls.pitch,d=controls.distance,h=d*Math.cos(pitch);
 let eye=[aim[0]+Math.sin(yaw)*h,aim[1]+d*Math.sin(pitch),aim[2]+Math.cos(yaw)*h];
 if(plan.level==="residence"){
   eye[0]=clamp(eye[0],70.23,83.77);eye[2]=clamp(eye[2],15.93,25.49);
   eye[1]=Math.min(eye[1],C.roofY(eye[2])-.25);
 }else if(plan.level==="ground"){
   eye[0]=clamp(eye[0],58.35,83.65);eye[2]=clamp(eye[2],14.05,33.35);
   eye[1]=Math.min(eye[1],(eye[0]<70?3.78+.45*(eye[2]-13.71)/12:4.34)-.22);
 }
 eye[1]=Math.max(floor+.45,eye[1]);
 return {eye,look:aim,fov:initial.fov};
}
function cameraControls(plan,aspect,C=root.TuesdayCoast,action=null){
 C=C||root.TuesdayCoast;const s=shot(plan,aspect,C,action),[x,z]=plan.pos,floor=plan.level==="ground"?0:(C?.A?.floor??4.6);
 const hug=action?.kind==="hug",aim=hug?s.look:[x,floor+(plan.sit?plan.seat+.66:1.05),z];
 const dx=s.eye[0]-aim[0],dy=s.eye[1]-aim[1],dz=s.eye[2]-aim[2];
 return {manual:false,yaw:Math.atan2(dx,dz),pitch:Math.atan2(dy,Math.hypot(dx,dz)),distance:Math.hypot(dx,dy,dz)};
}
const D=root.TuesdayDisc;
if(D)D.entries.ordinaryEvening=["An Ordinary Evening","stayed home for a little while tonight. i didn't need to figure anything else out."];
root.OrdinaryEvening={IDS,notes,clean,eligible,remember,close,plans,near,shot,orbitShot,cameraControls,snuggle,bedSeat,bedSeatForApproach,bedApproachForSeat,bedSeatLocal,bedFrame,bedLocal,hugTarget,hugLeadLeg,hugRoot,snuggleSample,SNUGGLE};
})(typeof globalThis!=="undefined"?globalThis:this);
