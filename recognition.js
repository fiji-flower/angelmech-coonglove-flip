/* CG-MEM01C — performance beats for a private encounter. No new memory is revealed. */
(function(root){
"use strict";
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const blink=(t,at)=>1-.92*Math.max(0,1-Math.abs(t-at)/.105);
const poses={
 notice:{tilt:-.065,pitch:.13,lean:-.025,hand:.05,brow:.004,eye:1.09,smile:0,breath:.5},
 wonder:{tilt:-.105,pitch:.18,lean:-.04,hand:.20,brow:.005,eye:1.09,smile:.05,breath:.7},
 recognition:{tilt:-.025,pitch:.12,lean:-.055,hand:.42,brow:.003,eye:.93,smile:0,breath:0},
 tender:{tilt:.06,pitch:.09,lean:-.018,hand:0,brow:0,eye:.91,smile:1,breath:1}
};
const neutral={tilt:0,pitch:0,lean:0,hand:0,brow:0,eye:1,smile:0,breath:1};
function sample(stage,t,still=false,from=neutral){
 const end=poses[stage]||neutral,k=still?1:ease(t/(stage==="notice"?1.35:.75)),p={};
 for(const key of Object.keys(neutral))p[key]=mix(from[key]??neutral[key],end[key],k);
 if(!still){const b=stage==="notice"?1.2:stage==="recognition"?1.05:stage==="tender"?.8:.66;p.eye*=blink(t,b);p.tilt+=p.breath*.009*Math.sin(t*1.9);p.breath*=.5+.5*Math.sin(t*2.2)}
 return p;
}
function target(s,f,support){
 const dx=f.x-s.x,dz=f.z-s.z,d=Math.hypot(dx,dz);
 if(d<1.30||!d)return [s.x,s.z];
 // Pull close enough for a steady close shot, but never inside the stand-off.
 const amount=Math.min(.40,d-1.22);let x=s.x,z=s.z;
 for(let i=.04;i<=amount+.001;i+=.04){const a=s.x+dx/d*i,b=s.z+dz/d*i;if(!support(a,b))break;x=a;z=b}
 return [x,z];
}
// The camera picks a clear walkable spot around Fiji. Anchors come from the
// room's real floor support, so the shelf and furniture layout stay the source
// of truth; the line of sight back to her face must also stay clear of them.
let shotCacheKey="",shotCache=[];
function shotAnchors(f){
 const C=window.TuesdayCoast,support=C?.support?((x,z)=>C.support("residence",x,z)!==null):null;
 const key=support?JSON.stringify(C.domestic?.current?.()||"residence"):"static";
 if(support&&shotCacheKey===key)return {support,list:shotCache};
 const list=[];
 for(let x=70.42;x<=72.36;x+=.06)for(let z=19.40;z<=25.20;z+=.06){
  if(support?support(x,z):!(x<f.x+.53&&z>f.z-1.33&&z<f.z+1.32)&&!(z>f.z+1.90&&x>f.x+.51))list.push([x,z]);
 }
 if(support){shotCacheKey=key;shotCache=list;}
 return {support,list};
}
function shotLineClear(ax,az,sx,sz,f,support){
 for(let i=1;i<=7;i++){
  const t=i/8,x=ax+(sx-ax)*t,z=az+(sz-az)*t;
  if(Math.hypot(x-f.x,z-f.z)<.24)return false;
  if(support?!support(x,z):x<f.x+.53&&z>f.z-1.33&&z<f.z+1.32)return false;
 }
 return true;
}
function shot(s,f,stage,aspect){
 const close=stage==="recognition"||stage==="tender",fy=4.6;
 const dx=s.x-f.x,dz=s.z-f.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,side=s.z>23.3?-1:1;
 const fdx=-ux,fdz=-uz,px=-uz*side,pz=ux*side;
 // Preferred view: in front of Fiji, angled toward the open side of the shelf.
 const ang=(close?45:59)*Math.PI/180,prefx=fdx*Math.cos(ang)+px*Math.sin(ang),prefz=fdz*Math.cos(ang)+pz*Math.sin(ang);
 const fov=close?(aspect<1.15?1.03:.89):(aspect<1.15?1.03:.95);
 const halfFov=Math.atan(Math.tan(fov/2)*aspect);
 const Rmin=close?(aspect<1.15?.95:.86):(aspect<1.15?1.95:1.75),Rmax=close?(aspect<1.15?1.42:1.24):(aspect<1.15?3.15:2.65),Rpref=close?(aspect<1.15?1.12:.96):(aspect<1.15?2.60:2.12);
 const {support,list}=shotAnchors(f);
 function pick(rmin){
  let best=null;
  for(const [ax,az] of list){
   const vx=ax-s.x,vz=az-s.z,r=Math.hypot(vx,vz);if(r<rmin||r>Rmax)continue;
   if(Math.hypot(ax-f.x,az-f.z)<.38)continue;
   const nx=vx/r,nz=vz/r,front=nx*fdx+nz*fdz,pref=nx*prefx+nz*prefz;
   if(front<.12)continue;
   // Face frontness leads the score; wide beats add a smaller bonus for
   // keeping Fiji and the glass flower together in the frame.
   let score=front*2.1+pref*(close?.55:.35)-Math.abs(r-Rpref)*(close?.55:.30);
   if(!close){
     const fxj=Math.hypot(s.x-ax,s.z-az)||1,flx=f.x-ax,flz=f.z-az,fl=Math.hypot(flx,flz)||1;
     const nfx=(s.x-ax)/fxj,nfz=(s.z-az)/fxj,nlx=flx/fl,nlz=flz/fl;
     const sep=Math.acos(clamp(nfx*nlx+nfz*nlz,-1,1));
     score+=sep<halfFov*1.82?.6-Math.abs(sep/halfFov-.8)*.22:-(sep-halfFov*1.5)*1.2;
     if(fl<fxj)score+=.12;
   }
   if(best&&score<=best.score)continue;
   if(!shotLineClear(ax,az,s.x,s.z,f,support))continue;
   best={score,ax,az,r};
  }
  return best;
 }
 // Relax the preferred distance first if a corner only has closer/farther clear floor.
 const best=pick(Rmin)||pick(close?Math.max(.58,Rmin-.36):Math.max(1.22,Rmin-.53));
 const eyeY=fy+(close?1.88:2.08);
 if(!best)return {eye:[f.x+.60,eyeY,f.z+.02],look:close?[s.x,fy+1.59,s.z]:[s.x*.54+f.x*.46,fy+1.80,s.z*.54+f.z*.46],fov};
 if(close)return {eye:[best.ax,eyeY,best.az],look:[s.x,fy+1.59,s.z],fov};
 const mx=s.x*.54+f.x*.46,mz=s.z*.54+f.z*.46;
 return {eye:[best.ax,eyeY,best.az],look:[mx,fy+1.80,mz],fov};
}
root.RosewaterRecognition={sample,target,shot,ease,neutral,poses,noticeSeconds:2.65};
})(typeof globalThis!=="undefined"?globalThis:this);
