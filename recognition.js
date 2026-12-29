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
 if(d<1.28||!d)return [s.x,s.z];
 const amount=Math.min(.40,d-1.18);let x=s.x,z=s.z;
 for(let i=.04;i<=amount+.001;i+=.04){const a=s.x+dx/d*i,b=s.z+dz/d*i;if(!support(a,b))break;x=a;z=b}
 return [x,z];
}
function shot(s,f,stage,aspect){
 const dx=s.x-f.x,dz=s.z-f.z,side=s.z>23.3?-1:1;
 const close=stage==="recognition"||stage==="tender",midX=(s.x+f.x)/2,midZ=(s.z+f.z)/2;
 const fy=4.6,w=aspect<1.15?1.22:1;
 // Camera remains on the room side of the west glass; two-shot at eye level.
 if(close){
   const d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
   const ex=clamp(s.x-ux*.59-uz*side*.86,70.36,83.65),ez=clamp(s.z-uz*.59+ux*side*.86,16.02,25.32);
   return {eye:[ex,fy+1.88,ez],look:[s.x,fy+1.59,s.z],fov:aspect<1.15?1.03:.89};
 }
 const eye=[Math.max(70.35,midX-.08),fy+2.10,clamp(midZ+side*2.95*w,15.98,25.38)];
 return {eye,look:[midX+.04,fy+1.89,midZ],fov:.88*(aspect<1.15?1.13:1)};
}
root.RosewaterRecognition={sample,target,shot,ease,neutral,poses,noticeSeconds:2.65};
})(typeof globalThis!=="undefined"?globalThis:this);
