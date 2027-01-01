/* AM–SET01: original AM–ARC02A exterior geometry adapted to the living coast.
  No new story/save keys. The locked art settings are intentionally not tied to game time. */
window.AngelLastShore=(()=>{
"use strict";
const pi=Math.PI,tau=2*pi,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,A=(a,b)=>a.map((v,i)=>v+b[i]),S=(a,b)=>a.map((v,i)=>v-b[i]),M=(a,s)=>a.map(v=>v*s),D=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],N=a=>M(a,1/(Math.hypot(...a)||1));
const palette={chrome:[.78,.79,.86],enamel:[.95,.85,.95],rose:[.99,.38,.73],mint:[.31,.9,.8],lime:[.73,.99,.26],violet:[.64,.48,.96],blue:[.28,.61,.98],dark:[.13,.15,.23],stone:[.15,.25,.28],white:[.97,.96,1],sand:[.12,.11,.16]};

const state=Object.freeze({"chrome": 0.95, "irid": 0.92, "opacity": 1, "glow": 1, "wing": 0, "bolts": true, "halo": true});
let parts=[],offset=[0,0,0],group="";
const V=(p,n,c,mat)=>[...A(p,offset),...n,...c,mat];

function mesh(mat,fn){let o={mat,verts:[],group};parts.push(o);fn(o);return o}
function tri(o,a,b,c,col,ns){let n=N(X(S(b,a),S(c,a)));for(let i=0;i<3;i++)o.verts.push(...V([a,b,c][i],ns?ns[i]:n,col,o.mat))}
function quad(o,a,b,c,d,col,ns){tri(o,a,b,c,col,ns&&[ns[0],ns[1],ns[2]]);tri(o,a,c,d,col,ns&&[ns[0],ns[2],ns[3]])}
function patch(mat,col,fn,u,v,smooth=true){return mesh(mat,o=>{let p=Array.from({length:u+1},(_,i)=>Array.from({length:v+1},(_,j)=>fn(i/u,j/v)));function normal(i,j){return N(X(S(p[Math.min(u,i+1)][j],p[Math.max(0,i-1)][j]),S(p[i][Math.min(v,j+1)],p[i][Math.max(0,j-1)])))}for(let i=0;i<u;i++)for(let j=0;j<v;j++)quad(o,p[i][j],p[i+1][j],p[i+1][j+1],p[i][j+1],col,smooth?[normal(i,j),normal(i+1,j),normal(i+1,j+1),normal(i,j+1)]:null)})}
function box(c,s,col,mat=0){let p=[];for(let i=0;i<8;i++)p.push(A(c,[s[0]/2*(i&1?1:-1),s[1]/2*(i&2?1:-1),s[2]/2*(i&4?1:-1)]));return mesh(mat,o=>{for(let q of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])quad(o,...q.map(i=>p[i]),col)})}
function ell(c,r,col,mat=0,nu=9,nv=14,flat=false){return patch(mat,col,(u,v)=>A(c,[r[0]*Math.sin(pi*u)*Math.cos(tau*v),r[1]*Math.cos(pi*u),r[2]*Math.sin(pi*u)*Math.sin(tau*v)]),nu,nv,!flat)}
function tube(points,r,col,mat=1,sides=8){const sample=t=>{let f=t*(points.length-1),i=Math.min(points.length-2,Math.floor(f));return A(M(points[i],1-f+i),M(points[i+1],f-i))};return patch(mat,col,(u,v)=>{let p=sample(u),axis=N(S(sample(Math.min(1,u+.001)),sample(Math.max(0,u-.001)))),a=N(X(axis,Math.abs(axis[2])>.95?[1,0,0]:[0,0,1])),b=N(X(axis,a)),q=typeof r==='function'?r(u):r;return A(p,M(A(M(a,Math.cos(tau*v)),M(b,Math.sin(tau*v))),q))},points.length-1,sides)}
function ring(cx,cy,cz,rx,ry,r,col,mat=1,plane='xy',from=0,to=tau){let points=Array.from({length:33},(_,i)=>{let a=mix(from,to,i/32);return plane==='xz'?[cx+rx*Math.cos(a),cy,cz+ry*Math.sin(a)]:[cx+rx*Math.cos(a),cy+ry*Math.sin(a),cz]});tube(points,r,col,mat)}
function arch(cx,y,z,w,h,r,col,mat=1){let p=[[cx-w,y,z]];for(let i=0;i<=24;i++){let a=pi-i*pi/24;p.push([cx+w*Math.cos(a),y+h*.48+h*.52*Math.sin(a),z])}p.push([cx+w,y,z]);tube(p,r,col,mat)}
function doorway(cx,z,w,h,col){let p=[[cx-w,.36,z],[cx+w,.36,z],[cx+w, .36+h*.48,z]];for(let i=0;i<=24;i++){let a=i*pi/24;p.push([cx+w*Math.cos(a),.36+h*.48+h*.52*Math.sin(a),z])}mesh(3,o=>{for(let i=1;i<p.length-1;i++)tri(o,p[0],p[i],p[i+1],col)});arch(cx,.36,z+.035,w,h,.11,palette.chrome);tube([[cx,.36,z+.08],[cx,.36+h,z+.08]],.025,palette.chrome);box([cx-.14,1.6,z+.1],[.055,.37,.06],palette.white,1);box([cx+.14,1.6,z+.1],[.055,.37,.06],palette.white,1)}
function gem(c,r,col,mat=5,n=8){return mesh(mat,o=>{let top=A(c,[0,r[1],0]),bot=A(c,[0,-r[1],0]);for(let i=0;i<n;i++){let a=tau*i/n,b=tau*(i+1)/n;let p=A(c,[r[0]*Math.cos(a),0,r[2]*Math.sin(a)]),q=A(c,[r[0]*Math.cos(b),0,r[2]*Math.sin(b)]);tri(o,top,p,q,col);tri(o,bot,q,p,col)}})}
const font={A:['01110','10001','11111','10001','10001'],B:['11110','10001','11110','10001','11110'],C:['01111','10000','10000','10000','01111'],D:['11110','10001','10001','10001','11110'],E:['11111','10000','11110','10000','11111'],F:['11111','10000','11110','10000','10000'],H:['10001','10001','11111','10001','10001'],I:['111','010','010','010','111'],K:['10001','10010','11100','10010','10001'],L:['10000','10000','10000','10000','11111'],M:['10001','11011','10101','10001','10001'],N:['10001','11001','10101','10011','10001'],O:['01110','10001','10001','10001','01110'],R:['11110','10001','11110','10010','10001'],S:['01111','10000','01110','00001','11110'],T:['11111','00100','00100','00100','00100'],U:['10001','10001','10001','10001','01110'],Y:['10001','01010','00100','00100','00100']};
function sign(txt,y,z,size,col){let widths=[...txt].map(ch=>font[ch]?.[0].length||3),total=widths.reduce((a,b)=>a+b+1,0)*size,x=-total/2;mesh(4,o=>{for(let k=0;k<txt.length;k++){let f=font[txt[k]];if(f)for(let i=0;i<5;i++)for(let j=0;j<f[i].length;j++)if(f[i][j]==='1'){let a=x+j*size,b=y+(4-i)*size;quad(o,[a,b,z],[a+size*.84,b,z],[a+size*.84,b+size*.84,z],[a,b+size*.84,z],col)}x+=(widths[k]+1)*size}})}
function base(w,d,col){box([0,.12,0],[w,.24,d],palette.dark);box([0,.27,0],[w-.05,.09,d-.05],col);box([0,.19,d/2+.25],[w*.63,.16,.5],palette.dark);box([0,.10,d/2+.63],[w*.7,.16,.38],col);for(let s of [-1,1])box([s*(w/2-.3),.32,d/2-.05],[.22,.04,.18],palette.white,4)}
// Curved longitudinal body shell. Roof and sides are physical surfaces, front remains a distinct viewport.
function hull(w,h,d,col,mat=2,bump=.03){patch(mat,col,(u,v)=>{let a=pi*u,z=mix(-d/2,d/2,v),t=Math.sin(pi*v);let f=1+bump*t;return [w*Math.cos(a)*f,.35+h*Math.sin(a)*f,z]},24,7);mesh(mat,o=>{for(let i=0;i<24;i++){let a=pi*i/24,b=pi*(i+1)/24;tri(o,[0,.35,-d/2],[w*Math.cos(a),.35+h*Math.sin(a),-d/2],[w*Math.cos(b),.35+h*Math.sin(b),-d/2],col)}});for(let z of [-d/2,d/2]){let points=[];for(let i=0;i<=24;i++){let a=pi*i/24;points.push([w*Math.cos(a),.35+h*Math.sin(a),z])}tube(points,.13,palette.chrome)}}
function tooth(){
 group='tooth';base(7.6,5.9,palette.rose);hull(3.42,4.38,5.4,palette.enamel,2,.12);ell([0,2.14,2.53],[3.25,2.0,.16],palette.dark,0);
 // inset enamel side petals and dark crown visor
 for(let s of [-1,1]){
 ell([s*2.28,1.89,2.72],[1.10,1.61,.45],palette.enamel,2);
 ell([s*2.18,2.38,3.05],[.69,.94,.14],palette.rose,3);
 ring(s*2.18,2.38,3.19,.71,.96,.10,palette.chrome);
 gem([s*2.52,3.4,3.0],[.36,.47,.32],s<0?palette.lime:palette.violet);
 ring(s*2.52,3.4,3.31,.42,.52,.08,palette.chrome);
 tube([[s*.98,3.34,2.86],[s*1.58,3.67,3.0],[s*2.44,3.76,3.1],[s*3.04,3.22,3.09],[s*3.51,2.78,3.14]],u=>.18*(1-u)+.035,palette.chrome);
 tube([[s*3.03,2.27,2.85],[s*3.46,1.67,3.05],[s*3.68,1.28,3.1],[s*3.1,.57,3.06]],u=>.17*(1-u)+.035,palette.chrome);
 for(let i=0;i<7;i++)ell([s*(2.4+.09*i),4.55-.065*i,2.41+.09*i],[.105,.105,.105],palette.chrome,1,6,10);
 }
 doorway(0,2.80,1.05,2.75,palette.violet);
 ell([0,3.69,2.81],[1.52,.59,.16],palette.dark,1);
 sign('TOOTH FAIRY',3.52,3.12,.047,palette.rose);
 gem([0,4.58,1.9],[.53,.37,.36],palette.lime);
 ring(0,4.58,2.25,.6,.42,.09,palette.chrome);
 // side jewelry sockets / inset bands
 for(let z of [-1.8,0,1.8])for(let s of [-1,1]){ell([s*3.13,1.87,z],[.11,.48,.62],palette.violet,3);ring(s*0,3.69,z,2.13,.5,.042,palette.chrome,1,'xz',.1,pi-.1)}
}
function mineral(){
 group='mineral';base(7.3,6.1,palette.stone);
 // polygonal geode plinth, pressure-formed crystalline roof, front framed in dark stone
 const n=10;mesh(0,o=>{for(let i=0;i<n;i++){let a=tau*i/n,b=tau*(i+1)/n;quad(o,[3.4*Math.cos(a),.34,2.85*Math.sin(a)],[3.4*Math.cos(b),.34,2.85*Math.sin(b)],[3.15*Math.cos(b),1.2,2.65*Math.sin(b)],[3.15*Math.cos(a),1.2,2.65*Math.sin(a)],palette.stone)}});
 mesh(5,o=>{let r=3.25;for(let i=0;i<n;i++){let a=tau*i/n,b=tau*(i+1)/n;let p=[r*Math.cos(a),1.05,r*.86*Math.sin(a)],q=[r*Math.cos(b),1.05,r*.86*Math.sin(b)],p2=[2.95*Math.cos(a),3.38,2.45*Math.sin(a)],q2=[2.95*Math.cos(b),3.38,2.45*Math.sin(b)];if(Math.sin((a+b)/2)<.70)quad(o,p,q,q2,p2,i%2?palette.mint:palette.violet);tri(o,p2,q2,[.45,5.25,-.40],i%3===0?palette.rose:i%3===1?palette.mint:palette.violet)}});
 for(let i=0;i<n;i++){let a=tau*i/n;tube([[3.25*Math.cos(a),1.05,2.8*Math.sin(a)],[2.95*Math.cos(a),3.38,2.45*Math.sin(a)],[.45,5.25,-.4]],.075,palette.chrome)}
 doorway(0,2.78,1.03,2.55,palette.mint);
 for(let s of [-1,1]){box([s*1.83,1.92,2.60],[1.32,1.72,.09],palette.dark);box([s*1.83,1.94,2.68],[1.19,1.57,.05],palette.mint,3);for(let j=0;j<3;j++)gem([s*1.83+(j-1)*.34,1.5+j%2*.28,2.80],[.15,.36,.14],[palette.lime,palette.rose,palette.violet][j]);for(let i=0;i<5;i++){let h=.72+.25*(i%3);gem([s*(2.56+i*.13),.50+h*.50,2.3-i*.35],[.24,h,.27],i%2?palette.mint:palette.violet)}}
 box([0,3.24,2.52],[3.95,.68,.23],palette.dark);sign('MINERAL MEMORY',3.09,2.65,.046,palette.mint);
 for(let j=0;j<4;j++)gem([-.72+j*.42,4.05+j*.13,-1.25],[.39,.87,.35],j%2?palette.mint:palette.violet);
}
function feather(root,tip,w,col){
 let v=S(tip,root),side=N([-v[1],v[0],0]);
 // solid chrome quill with more translucent vane attached around it
 patch(3,col,(u,t)=>{let a=Math.pow(Math.sin(pi*u),.78)*w;let p=A(root,M(v,u));return A(A(p,M(side,(t*2-1)*a)),[0,0,.19*Math.sin(pi*u)*(1-Math.pow(t*2-1,2))])},10,3);
 let p=Array.from({length:11},(_,i)=>{let u=i/10;return A(A(root,M(v,u)),[0,0,.18*Math.sin(pi*u)+.02])});
 tube(p,u=>.045*(1-u)+.013,palette.chrome,1,6);
 for(let i=1;i<=4;i++){let u=i*.16,a=Math.pow(Math.sin(pi*u),.78)*w;let q=A(A(root,M(v,u)),[0,0,.16]);for(let s of [-1,1])tube([q,A(A(root,M(v,u+.12)),M(side,s*a*.85))],.012,col,4,5)}
}
function angel(){
 group='angel';base(8.2,6.4,palette.dark);hull(3.77,3.94,5.85,palette.chrome,1,.10);
 // polished chassis front / contrasting inset panels
 ell([0,2.28,2.95],[3.56,1.93,.36],palette.dark,1);
 for(let s of [-1,1]){
 ell([s*2.40,1.99,3.22],[1.05,1.02,.13],palette.blue,3);ring(s*2.40,1.99,3.36,1.04,1.02,.13,palette.chrome);
 ring(s*2.40,1.99,3.38,.76,.75,.025,palette.mint,4);ring(s*2.40,1.99,3.39,.41,.41,.03,palette.violet,4);
 for(let i=0;i<12;i++){let a=tau*i/12;ell([s*2.4+.87*Math.cos(a),1.99+.87*Math.sin(a),3.40],[.05,.05,.03],palette.white,4,5,7)}
 tube([[s*1.1,3.52,3.1],[s*2.15,3.72,3.08],[s*3.35,2.96,3.0],[s*3.81,1.65,2.94]],.13,palette.chrome);
 }
 doorway(0,3.25,1.0,2.68,palette.blue);
 box([0,3.36,3.26],[3.05,.56,.22],palette.dark,1);sign('SECOND SKY',3.24,3.39,.048,palette.white);
 // wings rise behind hull. Root in visible mount, with independent metal spars and fasteners.
 for(let s of [-1,1]){
 let fold=state.wing<.5,root=[s*1.58,3.51,.15],elbow=[s*(fold?2.25:3.30),fold?5.0:4.83,.06],tip=[s*(fold?2.90:6.15),fold?7.55:7.0,-.15];
 ell(root,[.52,.47,.48],palette.chrome,1);ell(A(root,[0,0,.45]),[.30,.30,.11],palette.dark,1);
 ring(root[0],root[1],root[2]+.58,.31,.31,.06,palette.chrome);
 tube([root,elbow,tip],u=>.20*(1-u)+.055,palette.chrome,1,12);
 let count=9;
 for(let i=0;i<count;i++){
 let u=i/(count-1),r=A(M(root,1-u),M(elbow,u));r[2]+=.07+i*.018;
 let t=[s*(fold?2.92+u*.48:4.06+u*2.35),fold?4.25+u*3.55:3.00+u*4.08,-.03+i*.019];
 feather(r,t,.31+.09*Math.sin(pi*u),[palette.rose,palette.blue,palette.violet,palette.mint,palette.white][i%5]);
 if(state.bolts){let p=A(r,[0,0,.22]);ell(p,[.105,.105,.080],palette.chrome,1,5,8,true);tube([A(p,[-.05,0,.085]),A(p,[.05,0,.085])],.011,palette.dark,0,5)}
 }
 if(state.bolts){for(let p of [root,elbow]){ell(A(p,[0,0,.25]),[.23,.23,.11],palette.chrome,1,6,8,true);tube([A(p,[-.11,0,.37]),A(p,[.11,0,.37])],.018,palette.dark,0,6)}}
 }
 if(state.halo){ring(0,7.4,.15,1.75,.67,.055,palette.white,4,'xz');ring(0,7.5,.15,2.0,.82,.022,palette.violet,4,'xz');gem([0,6.85,.1],[.26,.50,.25],palette.white,5)}
}
function rnd(i){let x=Math.sin(i*127.1+37.3)*43758.5453;return x-Math.floor(x)}

const L=AngelLivingShore;
const shops=[
 {id:"tooth",name:"The Tooth Fairy",x:91,z:249,yaw:.33+95*pi/180,scale:1.46,w:3.8,d:3.35,fn:tooth},
 {id:"mineral",name:"Mineral Memory",x:117,z:249,yaw:-.33,scale:1.46,w:3.65,d:3.5,fn:mineral},
 {id:"angel",name:"Second Sky",x:104,z:274,yaw:Math.PI,scale:1.53,w:4.10,d:3.65,fn:angel}
];
const path=[[101,225],[103,239],[104,250],[104,260],[115,265],[120,274],[117,284],[113,294]];
// Sheltered lounge pockets, offset from the through-route and storefront thresholds.
const lounges=[{x:93.8,z:262.3,yaw:1.1,tint:"#f9a8db"},{x:118.4,z:264.2,yaw:-1.15,tint:"#a1f1e4"}];
const feeders=[[[103,244],[100.4,245.1],[96.1,246.75]],[[104,255],[110.6,255.2],[115.0,254.5]],[[104,263],[104,267.6]],[[98.4,260],[96.1,261.2]],[[110.8,261.7],[116.0,263.4]]];
function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
function feederDistance(x,z){return Math.min(...feeders.flatMap(f=>f.slice(1).map((b,i)=>segmentDistance(x,z,f[i],b))));}
function loungeLocal(q,x,z){const dx=x-q.x,dz=z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw);return [dx*c-dz*s,dx*s+dz*c];}
function loungeBlocked(x,z){return lounges.some(q=>{const [u,v]=loungeLocal(q,x,z);return (Math.abs(u)<1.85&&Math.abs(v+.60)<.52)||Math.hypot(u,v-1.05)<.73||Math.hypot(u-2.15,v+.7)<.42;});}
const bridgeLanding=[113,294]; // a reserved viewpoint, not a bridge or portal.
function localPoint(p,x,z){let X=(x-p.x)/p.scale,Z=(z-p.z)/p.scale,c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [X*c-Z*s,X*s+Z*c];}
function nearShop(x,z,margin=0){return shops.some(p=>{const [u,v]=localPoint(p,x,z);return Math.abs(u)<p.w+margin&&Math.abs(v)<p.d+margin;});}
function distanceToPath(x,z){let d=1e6;for(let i=0;i<path.length-1;i++){let a=path[i],b=path[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}return d;}
const palms=[],ferns=[],rocks=[],crystals=[];
function valid(x,z,r){const y=L.surface(x,z);return z>231&&y!==null&&y>-.30&&!nearShop(x,z,1.15+r*.4)&&feederDistance(x,z)>1.65+r&&lounges.every(q=>Math.hypot(x-q.x,z-q.z)>3.2+r)&&distanceToPath(x,z)>2.6+r&&Math.hypot((x-104)*.9,z-259)>8+r;}
for(const [i,x,z,h] of [[0,82,242,5.8],[1,88,238,4.6],[2,121,237,5.9],[3,129,244,6.1],[4,78,258,5.0],[5,133,260,5.5],[6,85,269,4.3],[7,129,279,5.7],[8,100,286,4.6],[9,95,278,3.6],[10,110,238,3.5],[11,116,286,3.3]]){
 if(valid(x,z,.5))palms.push({x,z,h,w:2.2+h*.14,seed:12300+i,kind:i%3===0?"orchid":"tidal"});
}
for(let i=0;i<330;i++){let x=73+rnd(i+100)*69,z=232+rnd(i+1600)*60,r=.17+rnd(i+221)*.58;if(!valid(x,z,r)||palms.some(p=>Math.hypot(x-p.x,z-p.z)<.65))continue;if(i%4===0)ferns.push({x,z,h:.48+r*.85,seed:13300+i});else if(i%4===1)rocks.push({x,z,r,h:r*(.50+rnd(i+400)*.4)});else if(i%4===2&&crystals.length<30)crystals.push({x,z,r:r*.45,h:r*1.55+.20,seed:i});}
// Carefully composed larger shoreline specimens, especially behind the boutiques.
for(const [x,z,r] of [[77,249,1.1],[79,251,1.45],[133,249,1.35],[135,250,1.10],[88,281,1.0],[126,287,1.30],[124,289,.85]])if(valid(x,z,r))rocks.push({x,z,r,h:r*.72});
function blocked(x,z){if(z<231)return false;return nearShop(x,z,.15)||loungeBlocked(x,z)||palms.some(p=>Math.hypot(x-p.x,z-p.z)<.42)||rocks.some(p=>p.r>.8&&Math.hypot(x-p.x,z-p.z)<p.r*.67+.25);}
const mats=["shoreDark","shoreChrome","shoreEnamel","shoreMembrane","shoreEmission","shoreGem"];
function build(G,parent){
 const root=G.group(parent);root.dynamic=true;root.lastShore=true;root.coastGround=3;
 let triangles=0;
 for(const p of shops){
   parts=[];p.fn();
   const y=L.surface(p.x,p.z),n=G.group(root,p.x,y-.035,p.z);n.dynamic=true;n.r[1]=p.yaw;n.s=[p.scale,p.scale,p.scale];n.lastShoreShop=p.id;
   const bins=new Map();
   for(const part of parts){const key=part.mat;if(!bins.has(key))bins.set(key,{v:[],c:[],n:[]});const b=bins.get(key);for(let i=0;i<part.verts.length;i+=10){const a=part.verts;b.v.push(a.slice(i,i+3));b.n.push(a.slice(i+3,i+6));b.c.push(a.slice(i+6,i+9));}}
   for(const [mat,b] of bins){const m=G.group(n);m.dynamic=true;if(mat===3)m.opacity=.965;G.tri(m,b.v,"#ffffff",{texture:mats[mat],vertexColors:b.c,vertexNormals:b.n,glow:mat===4?.9:0});triangles+=b.v.length/3;}
   // AM-LUX03: chrome-mounted light beads follow the existing jewelry and feather geometry.
   const pearl=(at,r,col,phase,period=6,stretch=1)=>{
     const a=G.group(n,...at);a.dynamic=true;G.ball(a,0,0,0,r,r*stretch,r,"#ffffff",5,2,{glow:1});
     const pulse=t=>.22+.78*Math.pow(.5+.5*Math.sin(t*Math.PI*2/period-phase),4);
     a.lightTint=t=>col.map(v=>v*(.46+.54*pulse(t)));
     return pulse;
   };
   if(p.id==="tooth"){
     // Continuous chromatic glass conductors, following the actual jewelry contours.
     // Each tube is a single welded-looking surface; no individual light beads.
     const filament=(pts,r,col)=>{
       const v=[],normals=[],colors=[],rings=[],nn=[];
       for(let i=0;i<pts.length;i++){
         let axis=N(S(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)])),a=N(X(axis,Math.abs(axis[2])>.94?[1,0,0]:[0,0,1])),b=N(X(axis,a));let ring=[],ns=[];
         for(let j=0;j<8;j++){let n=A(M(a,Math.cos(j*tau/8)),M(b,Math.sin(j*tau/8)));ring.push(A(pts[i],M(n,r)));ns.push(n)}
         rings.push(ring);nn.push(ns);
       }
       for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){
         let k=(j+1)%8;for(const [ii,jj] of [[i,j],[i+1,j],[i+1,k],[i,j],[i+1,k],[i,k]]){v.push(rings[ii][jj]);normals.push(nn[ii][jj]);colors.push(col.map((c,l)=>mix(c,[.95,.93,1][l],.30+.22*Math.sin(ii*.17+l*2.1))))}
       }
       G.tri(n,v,"#ffffff",{texture:"toothFilament",vertexNormals:normals,vertexColors:colors,glow:1});
     };
     const ellipse=(cx,cy,z,rx,ry)=>Array.from({length:49},(_,i)=>{let t=i*tau/48;return [cx+rx*Math.cos(t),cy+ry*Math.sin(t),z]});
     const curve=pts=>{let out=[];for(let i=0;i<pts.length-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(pts.length-1,i+2)];for(let j=0;j<8;j++){let t=j/8;out.push(b.map((_,k)=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)))}}out.push(pts.at(-1));return out};
     for(const side of [-1,1]){
       const col=side<0?palette.mint:palette.rose,op=side<0?palette.violet:palette.mint;
       filament(ellipse(side*2.18,2.38,3.302,.71,.96),.033,col);
       filament(ellipse(side*2.52,3.4,3.405,.42,.52),.026,op);
       filament(curve([[side*.98,3.34,3.00],[side*1.58,3.67,3.14],[side*2.44,3.76,3.23],[side*3.04,3.22,3.19],[side*3.51,2.78,3.20]]),.038,op);
       filament(curve([[side*3.03,2.27,3.01],[side*3.46,1.67,3.19],[side*3.68,1.28,3.22],[side*3.1,.57,3.14]]),.037,col);
       const pulse=t=>.75+.25*Math.sin(t*.56+side*1.6);
       G.light?.(n,side*2.15,1.3,3.65,col,9.4,1.35,{day:.12,sample:t=>({power:1.08+.82*pulse(t)})});
       G.light?.(n,side*2.52,3.4,3.48,op,5.0,.85,{sample:t=>({power:.42+.72*pulse(t)})});
     }
     filament(ellipse(0,4.58,2.37,.6,.42),.032,palette.violet);
   }
   if(p.id==="angel"){
     for(const s of [-1,1]){
       for(let i=0;i<9;i++){let u=i/8,r=[s*(1.58+.67*u),3.51+1.49*u,.22-.09*u+i*.018],tip=[s*(2.92+u*.48),4.25+u*3.55,-.03+i*.019];
         // Animated light traces along each feather, radiating from its mechanical joint.
         for(let j=0;j<5;j++){let f=.15+.18*j,pos=r.map((v,k)=>mix(v,tip[k],f));pos[2]+=.18*Math.sin(pi*f)+.12;pearl(pos,.036+.026*Math.sin(pi*f),i%3===0?palette.white:i%3===1?palette.blue:palette.violet,j*.68+i*.27,5.8,1.35);}
       }
       const pulse=pearl([s*1.58,3.51,.79],.16,palette.white,s*.6,5.8);
       G.light?.(n,s*2.1,1.4,3.85,[.62,.82,1],7.6,1.25,{day:.10,sample:t=>({power:.67+.72*pulse(t)})});
       G.light?.(n,s*2.75,5.75,.26,[.77,.85,1],5.7,.85,{sample:t=>({power:.32+.71*pulse(t)})});
     }
     for(let i=0;i<20;i++){let a=i*tau/20;pearl([1.75*Math.cos(a),7.44,.15+.67*Math.sin(a)],.069,palette.white,i*.34,7.6);}
     // A separate optical halo rides over the existing fixed crown; no collision or structural change.
     const rim=G.group(n,0,7.48,.15);rim.dynamic=true;const rv=[];
     for(let i=0;i<48;i++){let a=i*tau/48,b=(i+1)*tau/48,at=(v,r)=>[r*Math.cos(v),0,r*.39*Math.sin(v)];rv.push(at(a,1.85),at(b,1.85),at(b,1.88),at(a,1.85),at(b,1.88),at(a,1.88));}
     G.tri(rim,rv,"#ffffff",{glow:1});rim.lightScale=t=>{let u=.5+.5*Math.sin(t*tau/7.6);return [1+.22*u,1,1+.22*u]};rim.lightTint=t=>{let v=.35+.65*Math.pow(.5+.5*Math.cos(t*tau/7.6),2);return [.83*v,.94*v,v]};

   }
   // Foundation skirt meets the shared terrain; the shop is closed in this
   // architectural pass, with a walkable front apron and solid body.
   G.box(n,0,-.095,0,p.w*2-.08,.23,p.d*2-.42,"#242233");
 }
 parts=[];
 // Worn opalescent path, not a hard linear street. Conforming ribbons join the
 // existing forest path, cross the sandy plaza, and curl toward the bridge.
 const land=G.group(root);land.dynamic=true;land.coastGround=2.8;
 const pts=[],cols=[];
 const surface=(x,z)=>[x,(L.surface(x,z)??-.95)+.019,z];
 for(let i=0;i<path.length-1;i++){let a=path[i],b=path[i+1],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),count=Math.ceil(d/.7);for(let j=0;j<count;j++){let at=(t,w)=>surface(mix(a[0],b[0],t)-dz/d*w,mix(a[1],b[1],t)+dx/d*w);let w=1.65+.18*Math.sin(i*3+j*.7);for(let k=0;k<4;k++){const A=at(j/count,(k-2)*w/2),B=at((j+1)/count,(k-2)*w/2),C=at((j+1)/count,(k-1)*w/2),D=at(j/count,(k-1)*w/2);pts.push(A,B,C,A,C,D);let c=k===0||k===3?[.25,.22,.28]:[.34,.30,.37];cols.push(c,c,c,c,c,c)}}}
 G.tri(land,pts,"#ffffff",{texture:"courtPaving",vertexColors:cols,worldUV:{s:1}});
 // Porcelain-black plaza: a flush, finely jointed circular deck rather than a
 // raised platform. Mesh follows the same shared terrain used by Fiji.
 const paving=[],pavingCols=[],up=(x,z,h=.035)=>[x,(L.surface(x,z)??-.95)+h,z];
 const patch=(a,b,c,d,col)=>{paving.push(a,b,c,a,c,d);for(let k=0;k<6;k++)pavingCols.push(col);};
 for(let j=0;j<5;j++){const r=j*1.55,r2=(j+1)*1.55-.035;for(let i=0;i<48;i++){const a=i*tau/48+.005,b=(i+1)*tau/48-.005;const pt=(q,t)=>up(104+Math.cos(q)*t,259+Math.sin(q)*t);const col=[.21,.235,.30].map((v,k)=>v+.033*rnd(i+j*52)+.026*(k===2));patch(pt(a,r+.02),pt(b,r+.02),pt(b,r2),pt(a,r2),col);}}
 // Inlaid branch paths reach the new entrance and the two little lounge niches.
 for(let f of feeders)for(let i=0;i<f.length-1;i++){let a=f[i],b=f[i+1],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),n=Math.ceil(d/.6);for(let j=0;j<n;j++){const at=(t,w)=>up(mix(a[0],b[0],t)-dz/d*w,mix(a[1],b[1],t)+dx/d*w,.052);const w=1.16;patch(at(j/n,-w),at((j+1)/n,-w),at((j+1)/n,w),at(j/n,w),[.29,.27,.36]);}}
 for(const f of feeders){for(const p of [f[0],f[f.length-1]]){for(let j=0;j<20;j++){let a=j*tau/20,b=(j+1)*tau/20;const at=q=>up(p[0]+Math.cos(q)*1.14,p[1]+Math.sin(q)*1.14,.052);paving.push(up(p[0],p[1],.052),at(a),at(b));pavingCols.push([.29,.27,.36],[.29,.27,.36],[.29,.27,.36]);}}}
 G.tri(land,paving,"#ffffff",{texture:"courtPaving",vertexColors:pavingCols,worldUV:{s:1}});
 // Laser-cut pearl inlays, intermittent chrome seams and tiny wayfinding lights.
 const circle=[],cc=[];for(let i=0;i<96;i++){let a=i*tau/96,b=(i+1)*tau/96;if(i%12===0)continue;const pt=(q,r)=>up(104+Math.cos(q)*r,259+Math.sin(q)*r,.068);for(let r of [7.2,7.55]){const A=pt(a,r),B=pt(b,r),C=pt(b,r+.06),D=pt(a,r+.06);circle.push(A,B,C,A,C,D);const col=i%3===0?palette.rose:i%3===1?palette.mint:palette.violet;cc.push(col,col,col,col,col,col)}} G.tri(land,circle,"#ffffff",{texture:"courtFilament",vertexColors:cc,glow:.3});
 // Architectural furniture: tapered pearl seats on a chrome chassis, low
 // table, mineral planters and a single floating pearl lamp in each alcove.
 const fixtures=G.group(root);fixtures.dynamic=true;fixtures.coastGround=3.2;
 const chrome={texture:"shoreChrome"},enamel={texture:"shoreEnamel"},dark={texture:"shoreDark"},lamp={texture:"courtFilament",glow:.7};
 for(const q of lounges){
   const y=L.surface(q.x,q.z),g=G.group(fixtures,q.x,y,q.z);g.r[1]=q.yaw;g.dynamic=true;
   // Low circular stone deck; avoid a tall step or blocking the through-path.
   G.cylinder(g,0,.035,0,2.6,2.6,.07,32,"#383246",{texture:"courtPaving"});
   for(const x of [-1.21,1.21])G.box(g,x,.24,-.59,.22,.40,.58,"#b8b4cc",chrome);
   G.box(g,0,.43,-.59,3.45,.18,.76,"#aaa2c7",chrome);
   G.box(g,0,.56,-.55,3.30,.16,.70,q.tint,enamel);
   G.box(g,0,.88,-.96,3.33,.48,.12,"#77788f",chrome);
   G.box(g,0,.91,-.86,3.20,.39,.10,q.tint,enamel);
   for(const x of [-1.70,1.70])G.box(g,x,.76,-.60,.13,.12,.66,"#ccc9e3",chrome);
   G.cylinder(g,0,.22,1.05,.18,.28,.40,12,"#a3a1b7",chrome);
   G.cylinder(g,0,.42,1.05,.64,.56,.13,20,"#c2c8ce",enamel);
   G.cylinder(g,0,.49,1.05,.56,.56,.02,20,"#918bb0",chrome);
   G.cylinder(g,2.15,.12,-.70,.34,.43,.24,12,"#464052",dark);
   G.cylinder(g,2.15,.56,-.70,.075,.15,.87,10,"#a2a3b9",chrome);
   G.cylinder(g,2.15,1.48,-.70,.06,.075,1.7,10,"#9c9bb7",chrome);
   G.light?.(g,2.15,2.42,-.70,q.tint,5.7,1.03);
   G.ball(g,2.15,2.42,-.70,.32,.43,.32,q.tint,12,8,lamp);
   G.ball(g,2.15,2.42,-.70,.42,.13,.42,"#d4d1de",12,5,chrome);
   for(const side of [-1,1]){const px=side*1.94,pz=1.04;G.cylinder(g,px,.20,pz,.36,.28,.36,8,"#42465e",dark);for(let j=0;j<3;j++)G.ball(g,px+(j-1)*.13,.51+j*.08,pz,.11,.21+j*.07,.10,q.tint,5,3,{texture:"shoreGem"});}
 }
 // Discreet pairs of ground lights draw visitors through from the woodland.
 for(const [i,[x,z]] of [[0,[103,237]],[1,[103.6,242]],[2,[104,249]],[3,[104,270]],[4,[119,273]],[5,[117,283]]]){
   for(const side of [-1,1]){const X=x+side*1.55,Y=L.surface(X,z);if(Y===null||nearShop(X,z,.2))continue;G.light?.(fixtures,X,Y+.25,z,i%2?"#ecd0ee":"#b8f5ef",3.0,.62);G.cylinder(fixtures,X,Y+.09,z,.18,.22,.18,10,"#77718b",chrome);G.cylinder(fixtures,X,Y+.185,z,.137,.137,.032,10,i%2?"#a8f0e8":"#f3b1df",lamp);}
 }
 const deco=G.group(root);deco.dynamic=true;deco.coastGround=3.1;
 const rockPts=[],rockCols=[],gemPts=[],gemCols=[];
 for(const p of rocks){let y=L.surface(p.x,p.z),n=7,a=rnd(p.x+p.z)*tau;let top=[p.x+p.r*.19,y+p.h,p.z-p.r*.12];for(let i=0;i<n;i++){let q=a+i*tau/n,v=a+(i+1)*tau/n,at=t=>[p.x+Math.cos(t)*p.r,y-.025,p.z+Math.sin(t)*p.r*.75];rockPts.push(top,at(q),at(v));const c=i%3===0?[.43,.41,.54]:[.21,.26,.31];rockCols.push(c,c,c)}}
 for(const p of crystals){for(let j=0;j<3;j++){let x=p.x+(j-1)*p.r*.7,z=p.z+(rnd(p.seed+j)-.5)*.35,y=L.surface(x,z);if(y===null)continue;let h=p.h*(.56+j*.21),r=p.r*(.62+j*.11),col=[palette.mint,palette.violet,palette.rose][(p.seed+j)%3];const tip=[x+r*.15,y+h,z];for(let i=0;i<6;i++){let a=i*tau/6,b=(i+1)*tau/6,pt=(t,Y)=>[x+r*Math.cos(t),Y,z+r*Math.sin(t)];let A=pt(a,y-.05),B=pt(b,y-.05),C=pt(b,y+h*.70),D=pt(a,y+h*.70);gemPts.push(A,B,C,A,C,D,D,C,tip);for(let k=0;k<9;k++)gemCols.push(col)}}}
 if(rockPts.length)G.tri(deco,rockPts,"#ffffff",{texture:"nacreStone",vertexColors:rockCols,worldUV:{s:1}});
 if(gemPts.length)G.tri(deco,gemPts,"#ffffff",{texture:"shoreGem",vertexColors:gemCols});
 root.shopTriangles=triangles;
 return root;
}
return {settings:state,shops,palms,ferns,rocks,crystals,path,bridgeLanding,lounges,feeders,blocked,build};
})();
