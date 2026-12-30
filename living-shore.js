/* AM-BIO01 — an additive southern landscape. Everything north of the existing
   crescent is left alone; world metres, +Z south. No structures or new portals. */
window.AngelLivingShore=(()=>{
 "use strict";
 const bounds=[-2.79,151,-13.75,307];
 const sections=[[100,60,95],[106,58,101],[116,47,111],[126,35,119],[134,32,124],[142,31,126],[150,35,124],[156,37,130],[164,42,133],[170,45,126],[176,43,121],[183,56,116],[192,65,112],[202,62,119],[214,68,128],[224,76,126],[234,77,130],[242,73,139],[253,66,147],[265,69,148],[278,78,144],[290,91,133],[300,101,125],[306,108,117]];
 const start=100,end=306,step=1,N=88,M=(end-start)/step,water=-1.05;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
 function crossSection(z){let i=0;while(i<sections.length-2&&z>sections[i+1][0])i++;const a=sections[i],b=sections[i+1],t=clamp((z-a[0])/(b[0]-a[0]));return [mix(a[1],b[1],t),mix(a[2],b[2],t)];}
 // Tributary beds are part of the actual walkable terrain, not decals.
 const channels=[
   {name:"West",start:110,end:151,points:[[110,52.1,-1.055],[111.5,55.0,-.93],[113,60.0,-.73],[115,65.2,-.38],[117,70.5,.26],[120,73,.72],[126,73,1.25],[130,74,1.48],[137,73,1.56],[144,71,1.66],[151,70,1.75]],width:1.45},
   {name:"East",start:112,end:174,points:[[112,109.2,-1.055],[113.5,105.3,-.86],[115,101.6,-.53],[117,96.1,.03],[120,93,.70],[124,94,1.04],[130,93,1.20],[137,94,1.30],[145,94,1.42],[152,93,1.62],[160,91,1.83],[168,87,1.93],[174,86,2.02]],width:1.72}
 ];
 function creekAt(c,z){
   if(z<c.start||z>c.end)return null;
   let i=0;while(i<c.points.length-2&&z>c.points[i+1][0])i++;
   const a=c.points[i],b=c.points[i+1],t=clamp((z-a[0])/(b[0]-a[0]));
   const taper=1-smooth(c.end-5,c.end,z),mouth=smooth(c.start,c.start+4,z);
   // Each steeper reach has a compressed, rounded cascade lip.
   const level=mix(a[2],b[2],z>=120&&b[2]-a[2]>.43?smooth(.24,.76,t):t);
   return {x:mix(a[1],b[1],t)+.38*Math.sin((z-c.start)*.31)*mouth,y:level,w:c.width*(.94+.16*Math.sin(z*.43)+.09*Math.sin(z*.19)+.16*(1-mouth))*(.38+.62*taper)*(1+1.65*(1-smooth(117,121,z))),strength:taper};
 }
 // GEO04: deliberately sculpted tributary routes. Each node is x,z,waterY.
 // Water elevations descend from parent streams toward the shore or a basin.
 const branches=[
 {name:"West sea run",w:1.12,depth:.29,points:[[73,137,1.56],[68,139,1.47],[64,141,1.32],[60,142,1.12],[59.60,142.12,1.10],[59.25,142.22,.59],[55,144,.43],[50,146,.16],[43,145,-.37],[38,147,-.72],[32,147,-1.055]],fall:4},
 {name:"East sea run",w:.98,depth:.25,points:[[94,137,1.30],[99,137,1.25],[103,139,1.12],[107,141,.92],[107.35,141.15,.91],[107.70,141.30,.43],[113,143,.24],[118,144,-.18],[122,145,-.67],[128,146,-1.055]],fall:4},
 {name:"Pearl ford",w:.89,depth:.21,points:[[71,144,1.66],[75,144,1.56],[79,143,1.48],[83,142,1.42],[87,141,1.36],[94,139,1.32]]},
 {name:"Fern ford",w:1.45,depth:.44,points:[[91,160,1.83],[86,161,1.49],[82,163,1.20],[78,164,1.02],[74,165,.77],[69,167,.49],[64,169,.08],[60,172,-.23],[54,174,-.52],[43,176,-1.055]]},
 {name:"Opal pocket",w:.72,depth:.19,points:[[93,151,1.59],[97,151.5,1.47],[101,153,1.31],[104,153,1.27]]}
 ];
 const pools=[
 {name:"Opal basin",x:104,z:153,rx:3.4,rz:2.7,y:1.27,depth:.37},
 {name:"Fern hollow",x:89.5,z:179,rx:3.2,rz:2.6,y:1.68,depth:.36},
 {name:"First rain hollow",x:75.3,z:181.2,rx:1.7,rz:2.65,y:.47,depth:.15},
 {name:"Valley rain hollow",x:78,z:191,rx:2.0,rz:3.15,y:.22,depth:.145},
 {name:"Tidal pocket",x:46.5,z:142.7,rx:2.3,rz:2.9,y:-.32,depth:.29}
 ];
 // A narrow index in Z limits the number of distance checks per terrain vertex.
 const branchBins=new Map();
 for(const b of branches)for(let i=0;i<b.points.length-1;i++){const a=b.points[i],c=b.points[i+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),e={b,a,c,dx,dz,len,i};for(let z=Math.floor((Math.min(a[1],c[1])-7)/4);z<=Math.floor((Math.max(a[1],c[1])+7)/4);z++){if(!branchBins.has(z))branchBins.set(z,[]);branchBins.get(z).push(e);}}
 function branchNear(x,z){
   const result=new Map();
   for(const e of branchBins.get(Math.floor(z/4))??[]){const {a,c,dx,dz,len,b,i}=e;
     const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(len*len)),cx=mix(a[0],c[0],t),cz=mix(a[1],c[1],t),d=Math.hypot(x-cx,z-cz);
     const w=b.w*(.92+.09*Math.sin(cx*.71+cz*.42)+.07*Math.sin(cz*1.2));const old=result.get(b);
     if(d<w+5.5&&(!old||d<old.d))result.set(b,{b,d,x:cx,z:cz,y:mix(a[2],c[2],t),w,i,t});
   }
   return [...result.values()];
 }
 function poolRadius(p,x,z){const a=Math.atan2((z-p.z)/p.rz,(x-p.x)/p.rx),w=1+.09*Math.sin(a*5+.6)+.06*Math.cos(a*3);return Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz)/w;}
 function mainDistance(x,z){let d=1e6;for(const c of channels){const q=creekAt(c,z);if(q&&q.strength>.02)d=Math.min(d,Math.abs(x-q.x)-q.w);}return d;}
 function extraDistance(x,z){let d=1e6;for(const q of branchNear(x,z))d=Math.min(d,q.d-q.w);for(const p of pools)d=Math.min(d,(poolRadius(p,x,z)-1)*Math.min(p.rx,p.rz));return d;}
 // Branch and pool carving follows the same height field as the main creeks.
 function carveWatershed(x,y,z){
   const md=mainDistance(x,z);
   for(const q of branchNear(x,z)){
     const {b,d,w}=q,edge=w+4.7;if(d>edge)continue;
     const bed=q.y-b.depth,bank=q.y+.12;
     const target=d<w?mix(bed,bank,smooth(w*.58,w,d)):mix(bank,y,smooth(w,edge,d));
     // Pin the original bed at junctions, then open a natural merged bank.
     const join=smooth(-w*.52,.10,md);y=mix(y,Math.min(y,target),join);
   }
   for(const p of pools){const r=poolRadius(p,x,z);if(r>1.9||md<-.45)continue;
     const bed=p.y-p.depth,bank=p.y+.055;
     const target=r<1?mix(bed,bank,smooth(.56,1,r)):mix(bank,y,smooth(1,1.9,r));
     // Depress only; never mound up the valley around a rain hollow.
     y=Math.min(y,target);
   }
   return y;
 }
 function waterAt(x,z){let h=null;for(const c of channels){const q=creekAt(c,z);if(q&&Math.abs(x-q.x)<q.w&&q.strength>.02)h=Math.max(h??-99,q.y);}for(const q of branchNear(x,z))if(q.d<q.w)h=Math.max(h??-99,q.y);for(const p of pools)if(poolRadius(p,x,z)<1)h=Math.max(h??-99,p.y);return h;}
 function channelDistance(x,z){let near=1e6;for(const c of channels){const q=creekAt(c,z);if(q&&q.strength>.02)near=Math.min(near,Math.abs(x-q.x)-q.w);}return Math.min(near,extraDistance(x,z));}
 function carve(x,y,z){
   for(const c of channels){const q=creekAt(c,z);if(!q||q.strength<.001)continue;const d=Math.abs(x-q.x),edge=q.w+5.3;
     if(d>edge)continue;
     // The bank shoulder remains above water even on the naturally lower side.
     const bed=q.y-.27,bank=q.y+.12;
     const target=d<q.w?mix(bed,bank,smooth(q.w*.48,q.w,d)):mix(bank,y,smooth(q.w,edge,d));
     y=mix(y,target,q.strength);
   }return y;
 }
 function sculpt(x,z,l,r){
   // An approximately 13m wide gently declining shelf, with taller, sheltered
   // inland ridges beyond it. Connect flush to the old cape at the northern seam.
   const d=Math.min(x-l,r-x,mix(240,end,smooth(224,239,z))-z),shore=-1.48+1.465*smooth(0,11,d);
   const inland=smooth(10,23,d),south=smooth(105,130,z)*(1-smooth(211,236,z));
   const hill=2.8+1.1*Math.sin((x-53)*.085)*Math.cos((z-128)*.065)+.40*Math.sin((z-110)*.15);
   const valley=1-.48*Math.exp(-Math.pow((x-(80+5*Math.sin((z-108)*.06)))/9,2));
   const y=shore+inland*south*hill*valley;// Only the far southern headland is reshaped. Preserve the old terrain through z=224.
   const beachTown=.19+.055*Math.sin(x*.22+z*.145);
   const plaza=smooth(231,244,z)*(1-smooth(282,298,z))*smooth(9,18,d);
   const shelf=mix(y,beachTown,plaza);
   return window.AngelGulf?.contains(x,z)?Math.min(y,-.055):carveWatershed(x,carve(x,shelf,z),z);
 }
 const rows=Array.from({length:M+1},(_,j)=>{const z=start+j*step,[l,r]=crossSection(z);return Array.from({length:N+1},(_,i)=>{let x=mix(l,r,i/N);return [x,sculpt(x,z,l,r),z];});});
 // Interpolate the very same triangles rendered by the mesh, including the
 // irregular edges. All movement uses this surface; no separate fake hill.
 const bary=(x,z,a,b,c)=>{const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det;return [u,v,1-u-v];};
 function surface(x,z){
   if(z<start||z>end)return null;const j=Math.min(M-1,Math.floor((z-start)/step)),t=(z-rows[j][0][2])/step;
   const l=mix(rows[j][0][0],rows[j+1][0][0],t),r=mix(rows[j][N][0],rows[j+1][N][0],t);
   if(x<l||x>r)return null;
   const i=Math.min(N-1,Math.max(0,Math.floor((x-l)/(r-l)*N))),a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
   const q=bary(x,z,a,d,c);if(q.every(v=>v>=-1e-7))return a[1]*q[0]+d[1]*q[1]+c[1]*q[2];
   const p=bary(x,z,a,c,b);return a[1]*p[0]+c[1]*p[1]+b[1]*p[2];
 }
 const contains=(x,z)=>{const y=surface(x,z);return (y!==null&&y>=water+.055)||((window.AngelNacrewood?.rockHeight(x,z)??-10)>=water+.055);};
 function floor(x,z){const bridge=window.AngelBridge?.heightAt(x,z);if(bridge!=null)return Math.max(bridge,surface(x,z)??-10);const base=window.AngelGulf?.contains(x,z)?0:surface(x,z);const rock=Math.max(window.AngelNacrewood?.rockHeight(x,z)??-1e6,window.AngelNacrewood?.stepHeight?.(x,z)??-1e6);return Math.max(base??(rock===-1e6?0:-1.5),rock??-1e6);}
 function wet(x,z){const h=surface(x,z);const w=waterAt(x,z);return h!==null&&h>water+.035&&(h<.03||(w!==null&&h>=w-.025&&h<w+.16))&&!window.AngelGulf?.contains(x,z)&&(window.AngelNacrewood?.rockHeight(x,z)??-10)<h+.045;}
 // Derive the chart's walkable shoreline from the actual height field.
 const edges=rows.map((row,j)=>{let left=null,right=null;for(let i=0;i<=N*4;i++){const x=mix(row[0][0],row[N][0],i/(N*4));if(contains(x,row[0][2])){if(left===null)left=[x,row[0][2]];right=[x,row[0][2]];}}return [left,right];}).filter(v=>v[0]);
 const outline=edges.map(v=>v[0]).concat(edges.slice().reverse().map(v=>v[1]));
 const clusters=[[56,133,1.0],[102,139,1.2],[61,157,.9],[109,158,1.0],[68,169,.75],[95,175,.7]];
 const boulders=[[53,122,1.15],[101,130,.9],[47,151,1.1],[112,166,.85],[64,181,1.05],[91,183,.7]];
 const blocked=(x,z)=>!!window.AngelBridge?.crystalBlocked(x,z)||boulders.some(([a,b,r])=>Math.hypot(x-a,z-b)<r*.72+.27)||!!window.AngelNacrewood?.blocked(x,z)||!!window.AngelMoonwood?.blocked(x,z)||!!window.AngelCathedral?.blocked(x,z)||!!window.AngelLastShore?.blocked(x,z);
 const path=[[77,103],[78,115],[82,127],[85,139],[82,153],[79,166],[83,177],[85,191],[96,210],[103,225]];
 const pathCenter=z=>z<=224?80+5*Math.sin((z-108)*.06)+17*smooth(181,220,z):mix(100.13,104,smooth(224,244,z))+16*smooth(259,274,z)-8*smooth(281,300,z);
 function color(x,y,z,i,j){
   const near=1-smooth(0,1.2,y),w=.5+.5*Math.sin(x*.29+z*.21)*Math.cos(z*.17-x*.11);
   const track=(1-smooth(.92,2.15,Math.abs(x-pathCenter(z))+.22*Math.sin(z*1.13)))*smooth(108,118,z)*(1-smooth(244,255,z));
   const slight=.012*Math.sin(i*7.91+j*13.61);const creek=1-smooth(-.25,1.6,channelDistance(x,z));
   // Smooth estuarine sediment halo: mineral-rich black sand around the tidal fans.
   const estuary=z>=110&&z<=122?(1-smooth(0,4.3,Math.max(0,mainDistance(x,z))))*(1-smooth(117,122,z))*smooth(-1.15,-.85,y):0;
   return [mix(.18,.092,near)+w*.024+track*.075+slight+creek*.026-estuary*.028,mix(.155,.102,near)+w*.021+track*.054+slight+creek*.039+estuary*.019,mix(.207,.152,near)+w*.03+track*.066+slight+creek*.055+estuary*.023];
 }
 function build(G,p){
   const root=G.group(p);root.dynamic=true;root.livingShore=true;
   const land=G.group(root);land.dynamic=true;land.coastGround=2;
   // Tiles are spatially batched for frustum culling. No repeating texture assets.
   for(let base=0;base<M;base+=8){const pts=[],cols=[];for(let j=base;j<Math.min(M,base+8);j++)for(let i=0;i<N;i++){
     const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
     for(const v of [a,d,c,a,c,b]){pts.push(v);cols.push(color(...v,i,j));}}
     const tile=G.group(land);tile.dynamic=true;tile.coastGround=2;G.tri(tile,pts,"#34313d",{texture:"livingSand",vertexColors:cols,worldUV:{s:1}});
   }
   // A restrained first botanical study: six fern clusters and nacre mineral
   // outcrops on the SOUTHERN landscape only. Full palms, forest and creeks
   // belong to the next landscape pass, never the infinity-pool sightline.
   const details=G.group(root);details.dynamic=true;details.coastGround=3;
   const rockColors=["#514b63","#6b5a79","#444657","#737080","#52666c"];
   for(const [x,z,r] of boulders){const y=floor(x,z);if(!contains(x,z))continue;
     G.ball(details,x,y+r*.25,z,r,r*.70,r*.73,rockColors[0],7,4);
     G.ball(details,x+r*.54,y+r*.16,z-r*.29,r*.54,r*.37,r*.48,rockColors[2],6,3);
     G.tri(details,[[x-r*.52,y+r*.45,z-r*.37],[x+r*.18,y+r*.87,z-r*.08],[x+r*.67,y+r*.30,z-r*.18]],rockColors[3],{glow:.08});
   }
   const greens=["#435f64","#526a6b","#716b8a","#518078","#746c8f"];
   for(const [cx,cz,size] of clusters){for(let k=0;k<3;k++){
       const x=cx+(k-1)*1.05,z=cz+Math.sin(k*3+cx)*.85,y=floor(x,z)+.015;
       for(let i=0;i<7;i++){const a=i*Math.PI*2/7+k*.55,L=size*(.68+.18*Math.sin(i*4+cz)),dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx;
         const curve=t=>[x+dx*L*t,y+size*(.09+.59*Math.sin(t*2.42)),z+dz*L*t];
         const frond=[];
         for(let j=0;j<5;j++){const t=j/5,u=(j+1)/5,A=curve(t),B=curve(u),m=curve((t+u)/2),w=size*.22*Math.sin(Math.PI*(t+.12));
           frond.push(A,[m[0]+nx*w,m[1]-.055,m[2]+nz*w],B,A,B,[m[0]-nx*w,m[1]-.055,m[2]-nz*w]);}
         G.tri(details,frond,greens[i%greens.length],{glow:i%3===0?.16:.03});
       }
     }}
   window.AngelNacrewood?.build(G,root);
   window.AngelNacrewood?.tributaries(G,root);
   window.AngelNacrewood?.watershed(G,root);
   window.AngelBotanica?.build(G,root);
   window.AngelMoonwood?.build(G,root);
   window.AngelCathedral?.build(G,root);
   window.AngelLastShore?.build(G,root);
   // A fixed pool of alternating impressions (the soles of Fiji's boots).
   // No geometry allocation, texture animation, or save data on each footfall.
   const prints=Array.from({length:56},()=>{const n=G.group(root);n.dynamic=true;n.coastGround=3.2;n.visible=false;n.s=[.85,1,.85];
     const pts=[],ellipse=(cx,cz,rx,rz)=>{for(let i=0;i<7;i++){let a=i*Math.PI*2/7,b=(i+1)*Math.PI*2/7;pts.push([cx,0,cz],[cx+rx*Math.cos(b),0,cz+rz*Math.sin(b)],[cx+rx*Math.cos(a),0,cz+rz*Math.sin(a)]);}};
     ellipse(0,-.065,.083,.115);ellipse(0,.095,.064,.075);
     G.tri(n,pts,"#ffffff",{glow:.50});return {n,time:-1e9,x:0,z:0};
   });
   const ripples=Array.from({length:16},()=>{const n=G.group(root);n.dynamic=true;n.coastGround=3.2;n.visible=false;const pts=[];for(let i=0;i<16;i++){const a=i*Math.PI*2/16,b=(i+1)*Math.PI*2/16,pt=(v,r)=>[Math.cos(v)*r,0,Math.sin(v)*r];const A=pt(a,1),B=pt(b,1),C=pt(b,.90),D=pt(a,.90);pts.push(A,D,C,A,C,B);}G.tri(n,pts,"#a0e8d9",{glow:.45});return {n,time:-100};});
   let splashAt=-100,splashIndex=0;let cursor=0,last=null,acc=0,side=1,lastTime=0;
   function update(t,still,s,walking=false){
     const night=window.AngelSky?.sample(s?.skyHours??18)?.night||0,dt=Math.max(0,Math.min(.12,t-lastTime));lastTime=t;
     const here=s?.room==="quay"&&wet(s.x,s.z);
     const surfaceWater=s?.room==="quay"&&s.z>115?waterAt(s.x,s.z):null;
     if(walking&&surfaceWater!==null&&surfaceWater>floor(s.x,s.z)+.035&&t-splashAt>.32){const R=ripples[splashIndex++%ripples.length];R.n.p=[s.x,surfaceWater+.055,s.z];R.time=t;splashAt=t;}
     for(const R of ripples){const age=t-R.time;R.n.visible=age>=0&&age<.85;if(R.n.visible){const r=.10+age*.68;R.n.s=[r,1,r];R.n.opacity=(1-age/.85)*mix(.21,.54,night);}}
     if(here&&walking&&last){
       const dx=s.x-last[0],dz=s.z-last[1],d=Math.hypot(dx,dz);
       if(d>.001&&d<1.5){acc+=d;if(acc>.37){
         acc-=.37;side*=-1;const x=s.x+side*dz/d*.12,z=s.z-side*dx/d*.12;
         if(wet(x,z)){const P=prints[cursor++%prints.length],n=P.n,y=surface(x,z),yaw=Math.atan2(-dx,-dz);
           P.time=t;P.x=x;P.z=z;n.p=[x,y+.027,z];n.r=[0,yaw,0];n.visible=true;
         }}}
     }else acc=0;
     last=here?[s.x,s.z]:null;
     for(const P of prints){const age=t-P.time,n=P.n;
       const y=surface(P.x,P.z)??0;
       // Farther toward the surf, the impressions are washed away faster.
       const life=mix(5.5,18,smooth(-.97,-.22,y)),fade=1-smooth(life*.17,life,age);
       n.visible=age>=0&&fade>.01;
       if(n.visible){n.tint=[mix(.18,.39,night),mix(.19,.92,night),mix(.26,.83,night)];n.opacity=fade*mix(.27,.62,night);}
     }
     return {active:prints.filter(p=>p.n.visible).length,dt};
   }
   return {root,update,prints};
 }
 return {bounds,outline,path,pathCenter,rows,water,channels,creekAt,branches,pools,branchNear,poolRadius,waterAt,channelDistance,surface,contains,floor,wet,blocked,build};
})();
