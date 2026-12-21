/* AngelMech: native RC1B ride adapter, workstation props and Freeride Pier.
   Original physics, foundry meshes, course metadata and drive audio are unmodified. */
window.TuesdayMobility=(()=>{
 "use strict";
 const P=window.HoverboardPhysics,C=window.RooftopCourse,F=window.NacreBoardFoundry,D=window.TuesdayDisc;
 const SCALE=.28,PARK_SCALE=SCALE*1.5,TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 // Same input model as the RC1B ride lab: every host key is passed through,
 // a tap or hold of A/D remembers the spin side, the latest deliberate press
 // wins, and one held steering key takes priority.
 const KEYMAP={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',' ':'hop',hop:'hop',z:'turn180',x:'turn360',overhead:'overhead',r:'r','1':'1','2':'2','3':'3','4':'4','5':'5','6':'6'};
 // Owner tuning from the HBL-007 lab settings (20 Dec 2026), used by Moonmilk only.
 // Moonmilk thrust is raised above the lab 720 N to 900 N (20 Dec 2026) so her
 // acceleration happens faster, as in the Angelboard lab. Propulsion and Q lift
 // values stay at the lab settings so she can still hover high. Owner tuning of
 // 20 Dec 2026: Moonmilk hop stays high (hopSpeed 8.1) but carries little
 // forward speed (hopForward .35), and gravity is higher (18, was 12.6) so a
 // bowl launch at the right angle drops back in. Ground coast drag stays light
 // (.02). In the air, holding Q turns horizontal momentum upward
 // (airLiftAccel 10, airLiftDrag 4.5, airLiftConvert .25, airLiftTime .8 s).
 // The lab sliders map 1:1 to RC24 physics keys, including the "Art of Carving" slide
 // and countersteer values. Thornscript keeps its original RC1B Magnetic Precision
 // overrides with lower drag and higher carve grip so it feels less sluggish;
 // the two boards ride differently.
 const labTuning={mass:76,thrust:1500,topSpeed:46,drag:.02,slopeGain:1.4,hoverHeight:.78,spring:2450,damping:.82,fieldRange:1.5,brakeForce:875,reverseSpeed:6.5,reverseThrust:.55,reverseDelay:.08,lockForce:2200,turnRate:3.3,grip:7.9,carveGrip:1.6,driftMinSpeed:12.5,driftTurnGain:2,driftBrakeFactor:.75,driftMaxAngle:1.05,driftRecover:9.5,counterGrip:2.1,driftMomentum:1,spinMinSpeed:10.5,spin180Time:.55,spin360Time:1.08,spinDrag:.4,spinLockWindow:.27,spinCooldown:.3,transferReach:2.7,transferRedirect:.95,transferLandingRetention:.98,airWallReach:1.55,flowWindow:5.75,trickBuffTime:2.5,trickBuffPower:.43,perfectBuffPower:.59,boostSpeed:10.9,boostAccel:19,boostDuration:.46,cornerBonus:4.7,cornerMinSpeed:14.5,cornerGrace:.2,wallMinSpeed:13.5,wallClimbAccel:21,wallHoldTime:1.7,wallFieldG:4.2,wallPopSpeed:6.5,wallCaptureRange:4.4,wallCaptureAccel:17,wallAutoClimb:.8,railMinSpeed:5,railReach:1.18,railDrag:.05,railPopSpeed:8.6,railThrust:.78,landingWindow:.39,perfectRetention:1,cleanRetention:.91,hardRetention:.72,hopSpeed:8.1,hopForward:.35,airControl:.65,flipTime:.82,gravity:18,overheadMinHeight:2.4,overheadTime:1.3,airLiftAccel:10,airLiftDrag:4.5,airLiftConvert:.25,airLiftTime:.8,coastHoldTime:5,airBursts:5,airBurstAccel:28,airBurstTime:.18,airBurstLift:6,airBurstSpeed:52,trickBuffer:.16,fusionWindow:.20,grabMinHold:.14,grabPitch:.42,flipGrabTime:.78,flipGrabPitch:.24,flipGrabBack:.62,doubleTapWindow:.32,tapHoldTime:.18,tapCarveMinSpeed:6,tapCarveTime:.72,retroMinSpeed:9,retroMinAirSpeed:8,retroMinHeight:.9,retroTime:.62,retroCooldown:1,retroAirCancel:.62,retroLift:1.8,retroThrust:22,retroThrustTime:.26,retroPoints:260,maneuverMaxVy:8,fusionClearanceBonus:.35,fusionTimeBonus:.10,moonloopWindow:.65,reverseDoubleSpeed:13,reverseDoubleThrust:.8,latchSpinMinSpeed:7,latchSpinCooldown:.55,railWhipTime:.20,railRotorTime:.34,wallWhipTime:.24,wallRotorTime:.38};
 const CAMERA_MOTION=.9;
 const profiles={
  moonmilk:{id:'moonmilk',name:'Moonmilk',owner:'Fiji',style:'Aerial Freestyle',color:'#d5ffff',trim:'#e8cda4',mount:'Tidal Halo',route:'freestyle',
    description:'Opalescent finesse. Light vertical lift and responsive aerial correction for flips, grabs and halo chains.',
    overrides:{...labTuning}},
  thornscript:{id:'thornscript',name:'Thornscript',owner:'Lance',style:'Magnetic Precision',color:'#d7ff9c',trim:'#c3cbd2',mount:'The Sigil Reliquary',route:'flow',
    description:'Measured, surgical momentum. Stronger magnetic engagement, grip recovery and glide along rails. Geometry, carve, reverse and vault with intention.',
    overrides:{drag:.07,carveGrip:1.0,grip:5.0,counterGrip:1.55,railReach:1.28,railDrag:.043,wallCaptureRange:4.55}}
 };
 const routes=[['freestyle','Freestyle kicker'],['bowl','Venice bowls'],['reversal','Reversal court'],['flow','Wall → rail → roof'],['speed','Longline speedway'],['ridge','Breakwater descent'],['carve','Carving court'],['cable','Pearl cable'],['promenade','Coral railing'],['moonspire','Moonspire roof'],['lantern','Lantern balcony'],['balcony','Balcony grind'],['moonwall','Moon Basin wall'],['seam','Pearl seam'],['riviera','Nacre Riviera'],['lido','Lido Nacre beach']];
 // Two existing east-side work tables: local x=13.675 and z=4.20 / 7.85.
 // Facing the central aisle (-X), suspended above existing tools, within tabletop footprints.
 const mounts=[
   {id:'moonmilk',anchor:'mobMoonmilk',x:73.29,y:2.45,z:17.91, approach:[69.28,17.91,-Math.PI/2]},
   {id:'thornscript',anchor:'mobThornscript',x:73.29,y:2.45,z:21.56, approach:[69.28,21.56,-Math.PI/2]}
 ];
 const dock={id:'mobPier',name:'Launch to the Freeride Pier',x:55.65,z:25.85,y:1.10,reach:1.65};
 const pad=(id,route)=>{const p=C.starts[route]||C.starts[profiles[id].route];return [p.x*PARK_SCALE,p.z*PARK_SCALE,(p.yaw||0)+Math.PI];};
 const params=id=>({...P.defaults,...(profiles[id]?.overrides||{})});
 const valid=id=>Object.hasOwn(profiles,id);
 // Guide lines for each Venice pool: a line up the transition to the takeoff
 // rim, then a physics flight arc that leaves the rim and falls back into the pool.
 function bowlGuides(gravity,hoverHeight){
   const out=[];
   for(const b of C.bowls){
     const pts=b.points;
     for(let i=0;i<pts.length;i++){
       const p=pts[i],a=pts[Math.max(0,i-1)],c=pts[Math.min(pts.length-1,i+1)];
       let ex=c[0]-a[0],ez=c[1]-a[1];const l=Math.hypot(ex,ez)||1;ex/=l;ez/=l;
       for(const sign of [1,-1]){
         const nx=-ez*sign,nz=ex*sign;
         // At bends the pool footprint bulges past the spine half-width, so walk out
         // along the normal until the ground returns to deck level: that is the true rim.
         let rimT=p[2];for(let tt=p[2];tt<=p[2]+14;tt+=.25){if(C.terrain(p[0]+nx*tt,p[1]+nz*tt).height>=-.02){rimT=tt;break;}}
         const rx=p[0]+nx*rimT,rz=p[1]+nz*rimT;
         if(!(Math.abs(rx)<C.bounds.x-2&&rz>C.bounds.z0+2&&rz<C.coreZ0-2&&C.terrain(rx,rz).height>-.6))continue;
         if(out.some(g=>g.id===b.id&&Math.hypot(g.landing.x-rx,g.landing.z-rz)<3))continue;
         const climb=[],steps=12;
         for(let k=0;k<=steps;k++){const t=k/steps,x=p[0]+nx*rimT*t,z=p[1]+nz*rimT*t;climb.push([x,C.terrain(x,z).height+.16,z]);}
         const flight=[];let x=rx,z=rz,y=Math.max(0,C.terrain(x,z).height)+hoverHeight,vx=-nx*8,vz=-nz*8,vy=9;
         flight.push([x,y+.12,z]);
         for(let t=0;t<5;t+=1/45){x+=vx/45;z+=vz/45;y+=vy/45;vy-=gravity/45;const h=C.terrain(x,z).height;flight.push([x,Math.max(y,h+.16),z]);if(y<=h+hoverHeight+.3&&vy<0)break;}
         const ox0=nx/(Math.hypot(nx,nz)||1),oz0=nz/(Math.hypot(nx,nz)||1),approach=[];
         for(let d=2.2;d<=20;d+=2.2){const ax=rx+ox0*d,az=rz+oz0*d;if(!(Math.abs(ax)<C.bounds.x-2&&az>C.bounds.z0+2&&az<C.coreZ0-2))break;const ah=C.terrain(ax,az).height;if(ah<-.5)break;approach.push([ax,ah+.12,az]);}
         out.push({id:b.id,name:b.name,key:b.id+'-'+Math.round(rx)+'-'+Math.round(rz),climb,flight,landing:{x,z,bowl:C.bowlAt(x,z)?.id||null},rim:[rx,.16,rz],out:[ox0,0,oz0],inward:[-ox0,0,-oz0],approach});
       }
     }
   }
   return out;
 }
 function bowlStars(){
   // Pastel starlight scattered inside every Venice pool floor and wall.
   const out=[];let sd=4177;const rnd=()=>{sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;};
   for(const b of C.bowls){let made=0;for(let tries=0;tries<400&&made<54;tries++){const p=b.points[Math.floor(rnd()*b.points.length)],a=rnd()*Math.PI*2,rr=p[2]*(.3+.62*rnd()),x=p[0]+Math.cos(a)*rr,z=p[1]+Math.sin(a)*rr,h=C.terrain(x,z).height;if(h>-2.5)continue;out.push({x,z,y:h+.12,hue:182+rnd()*110,phase:rnd()*6.28,size:.8+rnd()*1.4});made++;}}
   return out;
 }
 function init(s,raw={}){
   const m=raw.mobility||{},board=valid(m.board)?m.board:'';
   s.mobility={board,selected:!!board,route:routes.some(([id])=>id===m.route)?m.route:(profiles[board]?.route||'freestyle'),best:Math.max(0,Math.min(1e7,Number.isFinite(m.best)?Math.round(m.best):0))};
   // Existing saves are left alone; in-flight saves return to a dry practice start.
   if(s.room==='freeride'){
     if(!board){s.mobility.board='moonmilk';s.mobility.selected=true;}
     [s.x,s.z,s.yaw]=pad(s.mobility.board,s.mobility.route);s.face=s.yaw;
   }
   return s;
 }
 function select(s,id){if(!valid(id))return false;if(!s.mobility)init(s);s.mobility.board=id;s.mobility.selected=true;s.mobility.route=profiles[id].route;return true;}
 function available(s,id){if(id===dock.id)return !!s.mobility?.selected&&!!s.coonglove?.accessUnlocked;return true;}
 function register(){
   for(const m of mounts)D.rooms.coonglove.objects.push({id:m.anchor,name:'Inspect '+profiles[m.id].name+' · '+profiles[m.id].owner+'’s workstation',x:70.15,z:m.z,y:m.y,reach:2.05});
   D.rooms.quay.objects.push({...dock});
   D.rooms.freeride={name:'Nacre Freeride Pier',sub:'Coastal mobility court',bounds:[-C.bounds.x*PARK_SCALE,C.bounds.x*PARK_SCALE,C.bounds.z0*PARK_SCALE,C.bounds.z1*PARK_SCALE],start:pad('moonmilk','freestyle'),walls:[],objects:[]};
 }
 register();
 const glow=v=>({glow:v}), hex=c=>'#'+c.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join(''),rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
 function triQuad(G,p,a,b,c,d,col,o){G.tri(p,[a,b,c,a,c,d],col,o);}
 function beam(G,p,a,b,r,col,o){const delta=b.map((x,j)=>x-a[j]),l=Math.hypot(...delta);if(l<1e-6)return;const d=delta.map(x=>x/l),h=Math.hypot(d[0],d[2]),u=h>.001?[d[2]/h,0,-d[0]/h]:[1,0,0],v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],ends=s=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>s.map((x,k)=>x+r*(u[k]*i+v[k]*j))),A=ends(a),B=ends(b),pts=[];for(let i=0;i<4;i++){const j=(i+1)%4;pts.push(A[i],B[i],B[j],A[i],B[j],A[j]);}return G.tri(p,pts,col,o);}
 // Original faces/materials, grouped by material for the native batched renderer.
 // High-resolution for display, low-resolution while riding; native baked iridescence
 // and emissive inlays rather than copying the software foundry renderer.
 function board(G,p,id,detail='low',transform=v=>v){
   const m=F.byId[id],model=G.group(p),batches=new Map();
   for(const face of F.mesh(id,detail)){
     const mat=m.mats[face.material],k=face.material;if(!batches.has(k))batches.set(k,{pts:[],colors:[],mat});
     const batch=batches.get(k),points=face.points;
     for(let i=1;i<points.length-1;i++)for(const pt of [points[0],points[i],points[i+1]]){
       batch.pts.push(transform(pt));const hue=mat.pearl||0,phase=pt[2]*2.8+pt[0]*3;
       const base=mat.color.map((c,j)=>clamp((c/255)*(.94+.13*(mat.metal||0))+hue*.12*Math.cos(phase+j*2.094),0,1));batch.colors.push(base);
     }
   }
   for(const {pts,colors,mat} of batches.values())G.tri(model,pts,hex(mat.color),{glow:(mat.emissive||0)*.82,vertexColors:colors,...(mat.metal>.75?{texture:'metal',repeat:[2,2]}:{})});
   return model;
 }
 function makeMounts(G,root,inside){
   const items=[];
   for(const m of mounts){
     const q=G.group(root,m.x,m.y,m.z),moon=m.id==='moonmilk',p=profiles[m.id],metal=moon?'#e7d1af':'#828894',dark=moon?'#897486':'#262432';q.dynamic=true;
     // Rear plate anchors into the existing east bench, front toward aisle.
     const back=G.group(q,.23,0,0);G.box(back,0,0,0,.13,1.64,.14,dark);
     G.box(back,.02,-.81,0,.25,.12,.70,dark);G.box(back,.02,.81,0,.25,.12,.70,dark);
     const radius=moon?.40:.44,vertical=.89;
     if(moon){
       for(let k=0;k<32;k++){let a=k*TAU/32,b=(k+1)*TAU/32;
        const at=t=>[.11,Math.sin(t)*vertical,Math.cos(t)*radius];beam(G,q,at(a),at(b),.025,metal);
        if(k%4!==3)beam(G,q,at(a).map((v,j)=>j===0?v-.035:v),at(b).map((v,j)=>j===0?v-.035:v),.011,['#f3c2e7','#c7f9eb','#e9d2fe','#f9e4ba'][Math.floor(k/8)],glow(.75));
       }
       for(const sign of [-1,1]){G.ball(q,.08,sign*.93,0,.09,.12,.09,'#e3f5ee',7,4,glow(.65));beam(G,q,[.22,sign*.82,0],[.10,sign*.93,0],.037,metal);}
     }else{
       for(const sign of [-1,1])for(const side of [-1,1]){
         const a=[.14,sign*.88,0],b=[.14,sign*.66,side*.44],c=[.045,sign*.29,side*.36],d=[.02,sign*.44,side*.25];
         beam(G,q,a,b,.042,metal);beam(G,q,b,c,.032,metal);beam(G,q,c,d,.025,metal);beam(G,q,[.095,sign*.64,side*.40],[.005,sign*.35,side*.30],.011,p.color,glow(.92));
         G.ball(q,.08,sign*.88,side*.06,.055,.062,.055,p.color,5,3,glow(.9));
       }
       G.tri(q,[[.06,.91,0],[.06,.68,.14],[.06,.68,-.14],[.06,-.91,0],[.06,-.68,-.14],[.06,-.68,.14]],metal);
     }
     const field=G.group(q,-.025,0,0);field.dynamic=true;
     for(const side of [-1,1])for(const y of [-.74,.74])G.ball(field,0,y,side*.23,.035,.035,.035,p.color,6,3,glow(.9));
     const floating=G.group(q,-.17,0,0);floating.dynamic=true;
     // Mapping local deck normal +Y to aisle (-X) and nose +Z vertically.
     board(G,floating,m.id,'high',([x,y,z])=>[-y*.48,z*.48,x*.48]);
     if(G.sign){const plate=G.sign(q,-.32,1.07,0,.94,.22,p.owner.toUpperCase()+' / '+p.name.toUpperCase(),moon?'#b3a0aa':'#393444',moon?'#ffefe1':'#dbffa9',{glow:.35});plate.r[1]=-Math.PI/2;}
     items.push({m,q,field,floating});
   }
   return (time,still,s)=>{
    for(const {m,q,field,floating} of items){
      const pulse=still?1:.85+.15*Math.sin(time*1.8+(m.id==='moonmilk'?0:1.2));field.s=[pulse,pulse,pulse];
      floating.p[1]=still?0:.026*Math.sin(time*1.2);floating.r[2]=still?0:.025*Math.sin(time*.8);
      // Selection does not make a display object vanish when the player returns.
      q.visible=true;
    }
   };
 }
 function makeDock(G,p){
   const q=G.group(p,dock.x,0,dock.z);G.cylinder(q,0,.045,0,.37,.40,.09,12,'#746383');G.cylinder(q,0,.095,0,.27,.31,.08,12,'#28283e');
   G.box(q,0,.52,0,.09,.94,.09,'#73677e');G.box(q,0,1.02,0,.68,.36,.10,'#36304c');G.sign?.(q,0,1.04,.061,.60,.28,'FREERIDE\nPIER','#302b43','#c6ffe7',{glow:.7});G.box(q,0,.79,0,.48,.038,.13,'#a5e8db',glow(.9));
   return q;
 }
 const vec=p=>p.map(v=>v*SCALE);
 // Freeride Pier moon mood. The pack wrapper is scaled 1.5x, so shader moon
 // positions use world coordinates (local * 1.5). live:false keeps the
 // original static pier moons (used by Coastal Alley and the roof).
 const moonTint=hue=>[.92+.45*Math.cos(hue),.92+.45*Math.cos(hue-2.0944),.92+.45*Math.cos(hue-4.18879)];
 function poseSkyMoons(moons,t,still,mood){
   const m=mood||{grow:1,swirl:0,hue:0};
   if(m.live===false){for(const moon of moons){moon.scale=1;const s=moon.baseS;moon.node.s=[s,s,s];moon.node.r=[0,0,0];moon.node.tint=[1,1,1];}return;}
   for(const moon of moons){
     const scale=still?1:Math.max(.65,1+((m.grow??1)-1)*moon.weight);moon.scale=scale;
     const s=moon.baseS*scale;moon.node.s=[s,s,s];
     if(still){moon.node.r=[0,0,0];moon.node.tint=moonTint(moon.hue0);}
     else{moon.node.r=[.1*Math.sin((m.swirl||0)*.31*moon.spin+moon.hue0),(m.swirl||0)*moon.spin,(m.swirl||0)*moon.spin*.63];moon.node.tint=moonTint((m.hue||0)*moon.hueRate+moon.hue0);}
   }
 }
 // Nacre Riviera: the south skate district beyond the Venice bowls. All of it is
 // decorative geometry in the 1.5x park wrapper, plus three dynamic opal sun
 // rings, water glints and prism crystals that answer the ride mood. Reduced
 // motion keeps every animated piece still with fixed colour.
 function decorateRiviera(G,p){
   const K=SCALE,riv=C.riviera,beach=riv.beach,tc=riv.checker,TAU2=Math.PI*2,gl=glow;
   const bx=(x,y,z,w,h,d,c,o)=>G.box(p,x*K,y*K,z*K,w*K,h*K,d*K,c,o);
   const cy=(x,y,z,rt,rb,h,sides,c,o)=>G.cylinder(p,x*K,y*K,z*K,rt*K,rb*K,h*K,sides,c,o);
   const bl=(x,y,z,rx,ry,rz,c,sides=8,rings=5,o)=>G.ball(p,x*K,y*K,z*K,rx*K,ry*K,rz*K,c,sides,rings,o);
   const tb=(a,b,r,c,o)=>beam(G,p,[a[0]*K,a[1]*K,a[2]*K],[b[0]*K,b[1]*K,b[2]*K],r*K,c,o);
   const sg=(x,y,z,w,h,text,bg,fg,opt)=>G.sign?.(p,x*K,y*K,z*K,w*K,h*K,text,bg,fg,opt);
   // Painted billboard art (mobility/sign-art.js) on a linear-filtered plane.
   const bb=(x,y,z,w,h,id,rot=0,opt)=>{if(!G.art||!window.NacreSignArt)return null;const [width,height]=window.NacreSignArt.size(id);const n=G.art(p,x*K,y*K,z*K,w*K,h*K,id,window.NacreSignArt.painter(id),{width,height,...(opt||{})});if(n)n.r[1]=rot;return n;};
   const addBeacon=(x,y,z,color,phase,amp=.16,size=.34)=>{const gx=x*K,gy=y*K,gz=z*K,g=G.group(p,gx,gy,gz);g.dynamic=true;g.tint=[1,1,1];G.ball(g,0,0,0,size*K,size*K,size*K,color,8,5,gl(.9));dyn.beacons.push({g,bx:gx,by:gy,bz:gz,phase,amp});return g;};
   const atArr=a=>[a[0]*K,a[1]*K,a[2]*K],dyn={rings:[],glints:[],prisms:[],beacons:[]};
   // --- Lido Nacre beach: pale sand overlay, shoreline skirt and glowing foam ---
   {
     const pts=[],cols=[],dry=['#f7e7d4','#f5ddd9','#f3d6e1','#efe2ca'],wet=['#e4cee9','#dcc4e3','#ead4e6'];
     const hash=(x,z,s)=>{const v=Math.sin(x*.37+z*.53+s*1.7)*43758.5453;return v-Math.floor(v);};
     const step=4.5,bowlAtCorner=(x,z)=>!!C.terrain(x,z).bowl;
     for(let x=beach.x0;x<beach.x1;x+=step)for(let z=beach.z0+1.5;z<beach.z1;z+=step){
       const X=Math.min(beach.x1,x+step),Z=Math.min(beach.z1,z+step);
       if(bowlAtCorner(x,z)||bowlAtCorner(X,z)||bowlAtCorner(x,Z)||bowlAtCorner(X,Z))continue;
       const A=[x*K,(C.terrain(x,z).height+.05)*K,z*K],B=[x*K,(C.terrain(x,Z).height+.05)*K,Z*K],E=[X*K,(C.terrain(X,Z).height+.05)*K,Z*K],Q=[X*K,(C.terrain(X,z).height+.05)*K,z*K];
       const mx=(x+X)/2,mz=(z+Z)/2,pool=mz<beach.shoreZ-3?wet:dry,c1=rgbOf(pool[Math.floor(hash(mx,mz,1)*pool.length)%pool.length]),c2=rgbOf(pool[Math.floor(hash(mx+.8,mz+.5,2)*pool.length)%pool.length]);
       pts.push(A,B,E,A,E,Q);cols.push(c1,c1,c1,c2,c2,c2);
     }
     if(pts.length)G.tri(p,pts,'#ffffff',{vertexColors:cols,texture:'plain'});
     // Sand skirt from the shore edge down to the sea, then three pastel foam lines.
     const zEdge=beach.z0+1.5,zFar=zEdge-14,sk=[],skc=[];
     for(let x=beach.x0;x<beach.x1;x+=6){const X=Math.min(beach.x1,x+6),y0=(C.terrain(x,zEdge).height+.05)*K,y1=(C.terrain(X,zEdge).height+.05)*K;
       const A=[x*K,y0,zEdge*K],B=[X*K,y1,zEdge*K],E=[X*K,-.925,zFar*K],Q=[x*K,-.925,zFar*K],c=rgbOf('#dcc6e6'),d=rgbOf('#c9b6df');
       sk.push(A,B,E,A,E,Q);skc.push(c,c,c,d,d,d);}
     if(sk.length)G.tri(p,sk,'#ffffff',{vertexColors:skc,texture:'plain'});
     for(let i=0;i<3;i++){const col=['#fff7fb','#c8f7ff','#ffd9f0'][i];
       for(let x=beach.x0;x<beach.x1-12;x+=12){const z1=zEdge-12.6-i*2+1.1*Math.sin(x*.11+i*1.9),z2=zEdge-12.6-i*2+1.1*Math.sin((x+12)*.11+i*1.9);
         beam(G,p,[x*K,(-.89+i*.02),z1*K],[(x+12)*K,(-.89+i*.02),z2*K],.085,col,gl(.85));}}
   }
   // --- Checkered Lido terrace with a pastel sunburst medallion ---
   {
     const tcols=['#ffc6e4','#a9f3ee','#ffe9b0','#d5c2ff'],tw=(tc.x1-tc.x0)/18,td=(tc.z1-tc.z0)/7;
     // Tiles sit clearly above the sand overlay (top .10 vs sand .05) so the two do not z-fight.
     for(let i=0;i<18;i++)for(let j=0;j<7;j++)bx(tc.x0+(i+.5)*tw,.075,tc.z0+(j+.5)*td,tw-.08,.05,td-.08,tcols[(i+j*2)%4],gl(.22));
     for(const [r,col] of [[4.8,'#fff0b8'],[3.6,'#ffc2de'],[2.5,'#d5b8ff'],[1.4,'#a9ecff']])cy(0,.13,-460,r,r,.06,26,col,gl(.6));
     for(let i=0;i<12;i++){const a=i*TAU2/12;bl(Math.cos(a)*5.9,.21,-460+Math.sin(a)*5.9,.28,.18,.28,['#ffe9a8','#ffb3de','#b8f2ff'][i%3],6,3,gl(.88));}
     // Giant 80s sunset marquee over the Lido terrace, lit with a neon edge.
     for(const px of [-6.6,6.6]){bx(px,2.9,-445.35,.28,5.8,.28,'#7a6a9c');tb([px,5.9,-445.35],[px,8.5,-445.35],.06,'#ff7ad9',gl(.8));}
     bx(0,5.1,-445.35,13.8,.36,.36,'#3a2a66',gl(.2));
     bx(0,5.8,-445.25,14.4,7.4,.55,'#1c0e38',{texture:'tile',repeat:[3,2],glow:.1});
     bb(0,5.8,-444.9,14,7,'lido-nacre',0);
     tb([-7.2,9.36,-444.9],[7.2,9.36,-444.9],.12,'#ffb9df',gl(.88));tb([-7.2,2.24,-444.9],[7.2,2.24,-444.9],.1,'#a9f1f4',gl(.84));
     addBeacon(-7.2,9.55,-444.9,'#ffe9a8',.4,.14,.3);addBeacon(7.2,9.55,-444.9,'#ffb3de',1.7,.14,.3);
   }
   // --- Entry gateway NACRE RIVIERA (column x = -8 and 24, centred on the route start) ---
   {
     const gz=-244.5,gcols=['#f7c9e3','#ffd9b0','#c9b6ff','#a9f1f4','#b8ffd9'];
     for(const gx of [-8,24]){for(let k=0;k<5;k++)bx(gx,.5+k*.95,gz,.9,.9,.9,gcols[k],gl(.36));bl(gx,5.02,gz,.62,.62,.62,'#fff0c2',10,6,gl(.88));}
     beam(G,p,[-8*K,4.75*K,gz*K],[24*K,4.75*K,gz*K],.30,'#b9a5ff',gl(.45));
     beam(G,p,[-8*K,4.78*K,gz*K],[24*K,4.78*K,gz*K],.11,'#fff0b8',gl(.92));
     // Giant vaporwave sunset gateway board above the columns.
     for(const px of [1.4,14.6])bx(px,8.0,gz+.4,.26,6.8,.26,'#6f608c');
     bx(8,8.3,gz+.4,22.6,5.9,.5,'#241640',{texture:'tile',repeat:[5,2],glow:.1});
     bb(8,8.3,gz+.72,22,5.5,'nacre-riviera-gate',0);
     tb([-3.05,11.1,gz+.82],[19.05,11.1,gz+.82],.12,'#ff7ad9',gl(.88));tb([-3.05,5.5,gz+.82],[19.05,5.5,gz+.82],.1,'#63e9ff',gl(.84));
     addBeacon(-3.15,11.35,gz+.82,'#fff0c2',.2,.14,.3);addBeacon(19.15,11.35,gz+.82,'#ffd0e4',1.5,.14,.3);
   }
   // --- Motel Nacre: pastel tile body, lit windows, neon roof sign and forecourt ---
   {
     const m=riv.motel,mx=(m.x0+m.x1)/2,mz=(m.z0+m.z1)/2,winCols=['#9ff4ff','#ffb3e2','#ffeaa6','#c9b8ff'];
     // Tile body and anchors are derived from the solid roof rect so the decor follows the course data.
     bx(mx,3.25,mz,(m.x1-m.x0)-3,6.5,(m.z1-m.z0)-6,'#efc3d7',{texture:'tile',repeat:[8,10],glow:.06});
     for(let r=0;r<2;r++)for(let c=0;c<6;c++)bx(m.x0+4.5+c*5.4,2.35+r*2.25,m.z1-2.9,2.5,1.25,.12,winCols[(c+r)%4],gl(.84));
     for(let r=0;r<2;r++)for(let c=0;c<4;c++){const wz=m.z0+8+c*8.6,wy=2.35+r*2.25;bx(m.x0+1.42,wy,wz,.12,1.25,3.0,winCols[(c+r+1)%4],gl(.82));bx(m.x1-1.42,wy,wz,.12,1.25,3.0,winCols[(c+r+2)%4],gl(.82));}
     bx(mx,1.5,m.z1-2.88,4.4,2.3,.14,'#ffe0bf',gl(.52));bx(mx,2.95,m.z1-1.3,10,.28,1.8,'#ffb9df',gl(.4));
     for(let c=0;c<7;c++)bx(mx-4.7+c*1.58,2.95,m.z1-1.28,.8,.3,1.84,c%2?'#a9f3ee':'#ffb9df',gl(.55));
     // Giant double-sided 80s retro-wave roof billboard: readable from the bowls
     // (north face) and from the Lido launch ramp (south face). It hangs just
     // outside the north roof edge (z 1 = -348) so the playable roof deck stays
     // clear, with short struts tying the posts back to the roof slab.
     for(const px of [mx-9.6,mx+9.6]){bx(px,10.1,mz+22.55,.32,6.2,.32,'#6f608c');tb([px,7.2,mz+22.55],[px,13.4,mz+22.55],.075,'#ff5bd0',gl(.82));tb([px,7.15,mz+21.5],[px,7.15,mz+22.9],.1,'#6f608c',gl(.1));}
     for(const px of [mx-9.6,mx+9.6]){tb([px,11.6,mz+22.55],[px+2.2,13.1,mz+22.55],.07,'#ffb347',gl(.72));}
     bx(mx,13.9,mz+22.55,24.8,12.6,.9,'#1c0e38',{texture:'tile',repeat:[4,2],glow:.1});
     bb(mx,13.9,mz+23.05,24,12,'motel-nacre-retrowave',0);
     bb(mx,13.9,mz+21.95,24,12,'motel-nacre-retrowave',Math.PI);
     tb([mx-12.1,19.95,mz+23.12],[mx+12.1,19.95,mz+23.12],.13,'#ff5bd0',gl(.9));tb([mx-12.1,7.85,mz+23.12],[mx+12.1,7.85,mz+23.12],.11,'#ffe6a8',gl(.86));
     tb([mx-12.1,19.95,mz+21.88],[mx+12.1,19.95,mz+21.88],.13,'#ff5bd0',gl(.9));tb([mx-12.1,7.85,mz+21.88],[mx+12.1,7.85,mz+21.88],.11,'#ffe6a8',gl(.86));
     addBeacon(mx-12.2,20.25,mz+22.55,'#ffe9a8',.3,.16,.34);addBeacon(mx+12.2,20.25,mz+22.55,'#ff7ad9',1.6,.16,.34);
     // Classic roadside pylon sign in the forecourt, lit with pink and amber tubes.
     bx(54.6,1.05,mz+28.6,1.5,2.1,1.5,'#3a2a66',{texture:'tile',repeat:[1,1],glow:.16});
     for(const dz of [-2.2,2.2])cy(54.6,8.2,mz+28.6+dz,.16,.22,15.2,6,'#6f608c');
     bx(54.6,12.6,mz+28.6,7.3,13.6,.5,'#1c0e38',{texture:'tile',repeat:[1,3],glow:.1});
     bb(54.6,12.6,mz+28.9,7,14,'motel-nacre-pylon',0);
     bb(54.6,12.6,mz+28.3,7,14,'motel-nacre-pylon',Math.PI);
     for(const px of [50.85,58.35])tb([px,5.6,mz+28.6],[px,19.6,mz+28.6],.09,'#ffb347',gl(.86));
     addBeacon(54.6,19.85,mz+28.6,'#ffe9a8',.9,.18,.36);
     // Side plaque on the east wall, in the same retro-wave style.
     bx(m.x1-1.2,5.4,mz+10,.6,5.1,10.2,'#1c0e38',{texture:'tile',repeat:[1,3],glow:.1});
     const sideSg=bb(m.x1-.85,5.4,mz+10,9.6,4.8,'motel-nacre-side',Math.PI/2);
     // Pink and cyan street glow along the motel roof line and forecourt.
     tb([m.x0+1.2,7.06,m.z1-1.2],[m.x1-1.2,7.06,m.z1-1.2],.1,'#ff5bd0',gl(.86));
     tb([m.x0+1.2,7.06,m.z0+1.2],[m.x1-1.2,7.06,m.z0+1.2],.1,'#ffb347',gl(.84));
     for(const [lx,lz,col] of [[55.2,-341.2,'#ff7ad9'],[84.8,-341.2,'#63e9ff'],[55.2,-352.8,'#ffb347'],[84.8,-388,'#ff7ad9']]){
       cy(lx,1.5,lz,.1,.14,3.0,6,'#6f608c');addBeacon(lx,3.15,lz,col,lz*.11,.12,.3);
     }
     bx(m.x1-3.6,m.height+.72,m.z0+4.8,4.6,1.35,4.8,'#d8b6e6',{texture:'tile',repeat:[2,2],glow:.14});bx(m.x1-3.6,m.height+1.5,m.z0+4.8,5.0,.2,5.2,'#a9f1f4',gl(.42));
     for(const [fx,fz,col] of [[54.2,-351.2,'#ffe9a8'],[54.2,-389.2,'#ffb3de'],[86.4,-351.2,'#b8f2ff']])bl(fx,7.48,fz,.36,.36,.36,col,8,5,gl(.85));
     for(let i=0;i<8;i++)for(let j=0;j<3;j++)bx(56+i*4,.035,-345.75-j*3.9,3.86,.05,3.72,['#ffc6e4','#a9f3ee','#ffe9b0','#d5c2ff'][(i+j)%4],gl(.22));
   }
   // --- Lido opal pavilion: tile plinth, pastel colonnade, roof deck, floating opal dome and sign ---
   // The dome floats above the walkable roof deck (6.2) so a landing on the pavilion does not clip it.
   {
     const pv=riv.pavilion,pcx=(pv.x0+pv.x1)/2,pcz=(pv.z0+pv.z1)/2,cols=['#f6cbe0','#c2f0f3','#dcc8ff','#fbe8bc'];
     bx(pcx,.16,pcz,(pv.x1-pv.x0)+2,3.0,pv.z1-pv.z0,'#ead5ea',{texture:'tile',repeat:[8,5],glow:.08});
     let ci=0;for(let i=0;i<7;i++){for(const z of [pv.z1-2.5,pv.z0+2.5])cy(pv.x0+2+i*5.6,6.03,z,.42,.52,8.74,8,cols[ci++%4],gl(.28));}
     for(const z of [pcz-6,pcz+6])for(const x of [pv.x0+1.6,pv.x1-1.6])cy(x,6.03,z,.42,.52,8.74,8,cols[ci++%4],gl(.28));
     bl(pcx,13.8,pcz,15.8,3.2,10.8,'#e6d2ff',14,7,gl(.3));bl(pcx,13.9,pcz,10.6,2.3,7.2,'#ffd9ec',12,6,gl(.28));bl(pcx,17.15,pcz,.8,.8,.8,'#fff2c2',10,6,gl(.92));
     for(const px of [pcx-7.2,pcx+7.2])bx(px,9.2,pv.z1-.8,.34,6.0,.34,'#6f608c');
     bx(pcx,11.9,pv.z1-.75,20.6,10.4,.6,'#221540',{texture:'tile',repeat:[3,2],glow:.1});
     bb(pcx,11.9,pv.z1-.35,20,10,'opal-pavilion',0);
     tb([pcx-10.2,17.1,pv.z1-.3],[pcx+10.2,17.1,pv.z1-.3],.12,'#ff7ad9',gl(.88));tb([pcx-10.2,6.7,pv.z1-.3],[pcx+10.2,6.7,pv.z1-.3],.1,'#8fe6ff',gl(.84));
     addBeacon(pcx-10.3,17.35,pv.z1-.3,'#ffe9a8',.6,.14,.3);addBeacon(pcx+10.3,17.35,pv.z1-.3,'#ffd0e4',2.0,.14,.3);
   }
   // --- Lido lifeguard tower ---
   {
     const lg=riv.lifeguard,lcx=(lg.x0+lg.x1)/2,lcz=(lg.z0+lg.z1)/2;
     for(const [lx,lz] of [[lg.x0+1.4,lg.z0+1],[lg.x0+1.4,lg.z1-1],[lg.x1-1.4,lg.z0+1],[lg.x1-1.4,lg.z1-1]])bx(lx,lg.height/2-.2,lz,.45,lg.height-.4,.45,'#8b79a8');
     bx(lcx,lg.height-.78,lcz,(lg.x1-lg.x0)-2.4,1.5,(lg.z1-lg.z0)-4,'#ffd0e3',{texture:'tile',repeat:[4,3],glow:.15});
     bx(lcx,lg.height-.58,lg.z1-1.9,6.4,.72,.14,'#a9f4ff',gl(.88));bx(lcx,lg.height+.08,lcz,(lg.x1-lg.x0)-1,.24,(lg.z1-lg.z0)-2.5,'#b8f2e8',gl(.32));
     sg(lcx,lg.height+.9,lg.z1-.5,6,1.4,'LIDO','#2a2244','#c6ffe7',{glow:.9});bl(lcx,lg.height+1.5,lcz,.38,.42,.38,'#ffb3de',8,5,gl(.85));
   }
   // --- Chromatide serpentine and Pearl pool: pastel rim lights and crystal spires ---
   {
     const rcols=['#fff0b8','#ffc2de','#d5b8ff','#a9ecff','#b6ffd9'];
     for(const bid of ['serpentine','pearl']){const b=C.bowls.find(v=>v.id===bid),pts=b.points;let ci=0;
       for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],c=pts[Math.min(pts.length-1,i+1)],tvx=c[0]-a[0],tvz=c[1]-a[1],l=Math.hypot(tvx,tvz)||1,px=-tvz/l,pz=tvx/l;
         for(const side of [-1,1]){const off=pts[i][2]+.95,x=pts[i][0]+px*side*off,z=pts[i][1]+pz*side*off;bl(x,C.terrain(x,z).height+.42,z,.34,.3,.34,rcols[ci++%5],7,4,gl(.9));
           if(i+1<pts.length){const q=pts[i+1],om=(pts[i][2]+q[2])/2+.95,xm=(pts[i][0]+q[0])/2+px*side*om,zm=(pts[i][1]+q[1])/2+pz*side*om;bl(xm,C.terrain(xm,zm).height+.38,zm,.25,.23,.25,rcols[ci++%5],6,3,gl(.82));}}}
     }
     for(const [sx,sz,col] of [[-51,-248,'#d5b8ff'],[-25,-249,'#a9ecff'],[84,-444,'#ffd0e2'],[-48,-442,'#ffe9b0']]){const h=C.terrain(sx,sz).height;cy(sx,h+2.0,sz,.05,.62,4.0,6,col,gl(.82));bl(sx,h+4.25,sz,.4,.62,.4,'#fff2c6',8,5,gl(.92));}
   }
   // --- Tide path: pastel stepping tiles and a glowing seam fall from the serpentine tail to the Lido terrace ---
   {
     const sc=['#e9d6ff','#a9f1ee','#ffd0e4','#ffe9b0'],trail=[];let pi=0;
     // First tile clears the serpentine tail rim (z -422); the last tile overlaps the Lido terrace edge (z -446).
     for(let z=-425.5;z>=-445.8;z-=2.9){const t=(-425.5-z)/20.3,x=-2+t*2+3.4*Math.sin(t*Math.PI);
       bx(x,C.terrain(x,z).height+.055,z,2.5,.07,2.15,sc[pi++%4],gl(.3));trail.push([x,z]);}
     for(let i=0;i+1<trail.length;i++){const a=trail[i],b=trail[i+1];tb([a[0],C.terrain(a[0],a[1]).height+.14,a[1]],[b[0],C.terrain(b[0],b[1]).height+.14,b[1]],.10,'#fff0c2',gl(.8));}
   }
   // --- Pastel vaporwave palms ---
   {
     const palmCols=['#9ff2df','#ffb9df','#c9b6ff','#aee8ff'];
     const palm=(x,z,h,lean,seed)=>{
       const base=C.terrain(x,z).height||0,segs=5,pts=[];for(let i=0;i<=segs;i++){const t=i/segs;pts.push([x+lean*1.6*t*t,base+h*t,z+Math.sin(seed*1.7+i)*.5*t]);}
       for(let i=1;i<=segs;i++)tb(pts[i-1],pts[i],.52-.23*(i/segs),i%2?'#7a638f':'#8a71a2',gl(.08));
       const crown=pts[segs];
       for(let j=0;j<10;j++){const a=seed*1.3+j*TAU2/10,L=6.2+1.1*Math.sin(j*2.3+seed),ca=Math.cos(a),sa=Math.sin(a),wd=.78+.2*Math.sin(j*1.9+seed);
         const m1=[crown[0]+ca*L*.52-sa*wd,crown[1]+.35,crown[2]+sa*L*.52+ca*wd],m2=[crown[0]+ca*L*.52+sa*wd,crown[1]+.35,crown[2]+sa*L*.52-ca*wd],tip=[crown[0]+ca*L,crown[1]-1.45+.35*Math.sin(j*1.3+seed),crown[2]+sa*L];
         G.tri(p,[crown,m1,tip,crown,tip,m2].map(atArr),palmCols[(seed+j)%4],{glow:.4,texture:'plain'});}
       bl(crown[0],crown[1]-.35,crown[2],.5,.5,.5,'#8b6f9a',7,4,{});bl(crown[0]+.5,crown[1]-.55,crown[2]+.2,.3,.3,.3,'#ffe6b8',6,4,gl(.55));
     };
     for(const [x,z,h,lean,seed] of [[-52,-440,13,1.2,1],[-66,-436,11,-.8,2],[-88,-436,14,.4,3],[46,-440,12,-.6,4],[52,-456,14,.9,5],[-46,-480,12,1.0,6],[40,-490,13,-.5,7],[-52,-502,11,.7,8],[38,-508,12,-.9,9],[-100,-434,12,.5,10],[-44,-506,12,.6,11],[-16,-514,12,-.5,12],[14,-512,13,.7,13],[40,-462,12,-.6,14],[-98,-506,12,.4,15],[88,-432,13,-.7,16]])palm(x,z,h,lean,seed);
   }
   // --- Animated chromatic resonance: opal sun rings, water glints and prism crystals ---
   {
     const sunZ=-556,bands=[[7,11,'#fff3c2'],[11.6,15,'#ffd0e2'],[15.6,18.6,'#ffb6d2'],[19.2,21.8,'#d6b8ff'],[22.4,24.8,'#b3c4ff'],[25.4,27.6,'#a8ecff'],[28.2,30.1,'#b5ffd9']],slot=[0,0,1,1,1,2,2];
     const groups=[0,1,2].map(()=>{const g=G.group(p,0,1.2*K,sunZ*K);g.dynamic=true;g.tint=[1,1,1];dyn.rings.push(g);return g;});
     const steps=44;
     bands.forEach(([r0,r1,col],bi)=>{const g=groups[slot[bi]],pts=[];for(let k=0;k<steps;k++){const a0=Math.PI*k/steps,a1=Math.PI*(k+1)/steps,ca0=Math.cos(a0),sa0=Math.sin(a0),ca1=Math.cos(a1),sa1=Math.sin(a1);
       const A=[r0*ca0*K,r0*sa0*K,0],B=[r1*ca0*K,r1*sa0*K,0],D=[r1*ca1*K,r1*sa1*K,0],E=[r0*ca1*K,r0*sa1*K,0];pts.push(A,B,D,A,D,E);}
       G.tri(g,pts,col,{glow:.86,texture:'plain'});});
     for(let i=0;i<6;i++){const gz=-534-i*2.8,gw=17-i*2.2,g=G.group(p,0,-.905,gz*K);g.dynamic=true;
       G.box(g,0,0,0,gw*K,.04*K,(1.1-i*.08)*K,bands[5-i][2],{glow:.8});dyn.glints.push({g,bx:0,by:-.905,bz:gz*K});}
     const prismCols=['#d5b8ff','#ffe0a8','#a9ecff','#ffb3de'];
     [[8,12.8,-244.5],[70,13.8,-348],[0,10.6,-460],[61,20.0,-491],[22,8.6,-482],[8,7.6,-488]].forEach(([x,y,z],i)=>{const g=G.group(p,x*K,y*K,z*K);g.dynamic=true;g.tint=[1,1,1];g.baseY=y*K;
       G.cylinder(g,0,.55*K,0,.02*K,.6*K,1.1*K,6,prismCols[i%4],{glow:.9});G.cylinder(g,0,-.55*K,0,.6*K,.02*K,1.1*K,6,prismCols[i%4],{glow:.9});dyn.prisms.push(g);});
   }
   function animate(t,still,mood){
     const m=mood||{grow:1,swirl:0,hue:0},open=clamp((m.grow??1)-1,0,1.4),hue=m.hue||0;
     dyn.beacons.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.s=[1,1,1];g.tint=[1,1,1];return;}g.p=[d.bx,d.by+Math.sin(t*1.6+d.phase)*d.amp*K,d.bz];const sc=1+.16*Math.sin(t*2.2+d.phase)+open*.12;g.s=[sc,sc,sc];});
     dyn.rings.forEach((g,i)=>{if(still){g.r=[0,0,0];g.tint=[1,1,1];g.s=[1,1,1];return;}
       const h=hue*.32+t*.10+i*.24;
       g.tint=[.9+.17*Math.cos(h),.9+.17*Math.cos(h-2.0944),.9+.17*Math.cos(h-4.18879)];
       g.r=[0,0,(i===1?1:-1)*.035*Math.sin(t*.32+i*1.7)+(m.swirl||0)*.012*Math.sin(t*.5+i)];
       const sc=1+.028*Math.sin(t*.85+i*2.1)+open*.05;g.s=[sc,sc,sc];});
     dyn.glints.forEach((d,i)=>{if(still){d.g.p=[d.bx,d.by,d.bz];d.g.s=[1,1,1];return;}
       d.g.p=[d.bx+.14*Math.sin(t*.6+i*1.9),d.by,d.bz];d.g.s=[.72+.28*Math.sin(t*1.15+i*1.4+open),1,1];});
     dyn.prisms.forEach((g,i)=>{if(still){g.r=[0,0,0];g.tint=[1,1,1];g.p[1]=g.baseY;return;}
       g.r=[0,t*(.55+.25*(i%2?1:-1))+i*1.1,.12*Math.sin(t*.9+i)];g.p[1]=g.baseY+.22*Math.sin(t*1.3+i*1.8);
       const h=t*.22+i*1.05;g.tint=[.92+.16*Math.cos(h),.92+.16*Math.cos(h-2.0944),.92+.16*Math.cos(h-4.18879)];});
   }
   return {dyn,animate};
 }
 // Nacre Heights: Moon Basin wall becomes the magnet-ramp podium of a tall
 // rectangular pastel apartment block (fully outside the playable west edge, so
 // both wall faces and every existing collision stay untouched), then extends
 // north past the old wall into a checkered avenue, a gateway and a pastel city
 // skyline. All geometry uses the Nacre Riviera palette and tile/neon materials.
 function decorateHeights(G,p){
   const K=SCALE,H=C.nacreHeights,ap=H.apartments,W=H.avenue,gl=glow,TAU2=Math.PI*2;
   const bx=(x,y,z,w,h,d,c,o)=>G.box(p,x*K,y*K,z*K,w*K,h*K,d*K,c,o);
   const cy=(x,y,z,rt,rb,h,sides,c,o)=>G.cylinder(p,x*K,y*K,z*K,rt*K,rb*K,h*K,sides,c,o);
   const bl=(x,y,z,rx,ry,rz,c,sides=8,rings=5,o)=>G.ball(p,x*K,y*K,z*K,rx*K,ry*K,rz*K,c,sides,rings,o);
   const tb=(a,b,r,c,o)=>beam(G,p,[a[0]*K,a[1]*K,a[2]*K],[b[0]*K,b[1]*K,b[2]*K],r*K,c,o);
   const sg=(x,y,z,w,h,text,bg,fg,opt)=>G.sign?.(p,x*K,y*K,z*K,w*K,h*K,text,bg,fg,opt);
   const bb=(x,y,z,w,h,id,rot=0,opt)=>{if(!G.art||!window.NacreSignArt)return null;const [width,height]=window.NacreSignArt.size(id);const n=G.art(p,x*K,y*K,z*K,w*K,h*K,id,window.NacreSignArt.painter(id),{width,height,...(opt||{})});if(n)n.r[1]=rot;return n;};
   const atArr=a=>[a[0]*K,a[1]*K,a[2]*K],dyn={lanterns:[],beacons:[],palms:0};
   const palA=['#f4c8dc','#f7d9b8','#c9b9ff','#a9eef0','#b8f6d9','#ffd3ea'],winCols=['#9ff4ff','#ffb3e2','#ffeaa6','#c9b8ff'];
   // --- Shared pastel vaporwave palm ---
   const palmCols=['#9ff2df','#ffb9df','#c9b6ff','#aee8ff'];
   const palm=(x,z,h,lean,seed)=>{
     dyn.palms++;const segs=5,pts=[];
     for(let i=0;i<=segs;i++){const t=i/segs;pts.push([x+lean*1.6*t*t,h*t,z+Math.sin(seed*1.7+i)*.5*t]);}
     for(let i=1;i<=segs;i++)tb(pts[i-1],pts[i],.52-.23*(i/segs),i%2?'#7a638f':'#8a71a2',gl(.08));
     const crown=pts[segs];
     for(let j=0;j<10;j++){const a=seed*1.3+j*TAU2/10,L=6.2+1.1*Math.sin(j*2.3+seed),ca=Math.cos(a),sa=Math.sin(a),wd=.78+.2*Math.sin(j*1.9+seed);
       const m1=[crown[0]+ca*L*.52-sa*wd,crown[1]+.35,crown[2]+sa*L*.52+ca*wd],m2=[crown[0]+ca*L*.52+sa*wd,crown[1]+.35,crown[2]+sa*L*.52-ca*wd],tip=[crown[0]+ca*L,crown[1]-1.45+.35*Math.sin(j*1.3+seed),crown[2]+sa*L];
       G.tri(p,[crown,m1,tip,crown,tip,m2].map(atArr),palmCols[(seed+j)%4],{glow:.4,texture:'plain'});}
     bl(crown[0],crown[1]-.35,crown[2],.5,.5,.5,'#8b6f9a',7,4,{});bl(crown[0]+.5,crown[1]-.55,crown[2]+.2,.3,.3,.3,'#ffe6b8',6,4,gl(.55));
   };
   // --- Moon Basin Apartments: tall rectangular tile block above the magnet ramp ---
   {
     const ax0=ap.x0,ax1=ap.x1,az0=ap.z0,az1=ap.z1,ah=ap.top,acx=(ax0+ax1)/2,acz=(az0+az1)/2,aw=ax1-ax0,ad=az1-az0;
     bx(acx,ah/2,acz,aw,ah,ad,'#efc6d8',{texture:'tile',repeat:[7,13],glow:.06});
     bx(acx,ah-.35,acz,aw+.9,.7,ad+.9,'#f8d7e8',{texture:'tile',repeat:[7,1],glow:.2});
     // Vertical pastel pilasters on the park-facing east face.
     for(let i=0;i<=12;i++){const z=az0+2+i*(ad-4)/12;bx(ax1+.27,ah/2,z,.58,ah-1.2,1.05,palA[i%6],gl(.24));}
     // Rooftop parapet and water tower.
     bx(acx,ah+.55,acz,aw+.4,.55,ad+.4,'#f9dce9',gl(.28));
     for(const [fx,fz,col] of [[ax1-.2,az0+2,'#ffe9a8'],[ax1-.2,az1-2,'#ffb3de'],[ax0+2,az0+2,'#a9f4ff'],[ax0+2,az1-2,'#c9b8ff']])bl(fx,ah+1.15,fz,.48,.48,.48,col,8,5,gl(.88));
     cy(ax0+7,ah+2.4,az0+26,3.0,3.35,4.4,10,'#e8b6cf',{texture:'tile',repeat:[2,2],glow:.1});
     cy(ax0+7,ah+5.1,az0+26,.35,3.75,1.8,10,'#b9a5df',gl(.28));
     for(const [lx,lz] of [[ax0+4.8,az0+23.8],[ax0+9.2,az0+23.8],[ax0+4.8,az0+28.2],[ax0+9.2,az0+28.2]])cy(lx,ah+1.1,lz,.18,.2,1.9,6,'#6f608c');
     // Lit window grid, pastel awnings and balconies on the east face.
     for(let r=0;r<8;r++){
       const y=12.4+r*3.28;
       for(let c=0;c<15;c++){
         const z=az0+4.5+c*(ad-9)/14;
         bx(ax1+.24,y,z,.42,1.38,2.55,winCols[(r+c*2)%4],gl(.86));
         if(r%2===0)bx(ax1+.5,y+.95,z,.8,.16,3.05,palA[(r+c)%6],gl(.36));
       }
       for(let c=0;c<8;c++){
         const z=az0+5+c*(ad-10)/7;
         bx(ax1+.86,y-1.08,z,1.35,.18,3.5,palA[(r+c+2)%6],gl(.34));
         tb([ax1+1.52,y-.52,z-1.55],[ax1+1.52,y-.52,z+1.55],.065,'#fff2d8',gl(.75));
         for(const dz of [-1.5,1.5])cy(ax1+1.5,y-.8,z+dz,.055,.055,.56,5,'#6f608c');
       }
     }
     // Ground-floor lobby band and podium neon around the lower facade line.
     bx(ax1+.22,10.2,acz,.5,2.2,ad-6,'#ffe0bf',gl(.4));
     for(let z=az0+5;z<az1-4;z+=9)bx(ax1+.5,10.1,z,.36,1.55,5.4,winCols[Math.round(z)%4],gl(.7));
     // Corner neon seams.
     tb([ax1+.42,1,az0+1],[ax1+.42,ah+.7,az0+1],.12,'#a9f4ff',gl(.85));
     tb([ax1+.42,1,az1-1],[ax1+.42,ah+.7,az1-1],.12,'#ffb3e0',gl(.85));
     tb([ax1+.42,ah+.5,az0+1],[ax1+.42,ah+.5,az1-1],.11,'#ffe9a8',gl(.82));
     // Giant lit rooftop billboard for Moon Basin Apartments, facing the park (+X).
     bx(ax1+.15,ah+5.4,acz,.8,12.6,24.8,'#1c1038',{texture:'tile',repeat:[4,2],glow:.1});
     bb(ax1+.62,ah+5.4,acz,24,12,'moon-basin-apartments',Math.PI/2);
     for(const dz of [-10.6,10.6]){cy(ax1+.15,ah+3.2,acz+dz,.18,.22,6.4,6,'#6f608c');bl(ax1+.75,ah+11.25,acz+dz,.34,.34,.34,'#fff0c2',8,5,gl(.9));}
     tb([ax1+.75,ah+11.45,acz-11.6],[ax1+.75,ah+11.45,acz+11.6],.12,'#ff7ad9',gl(.88));
     tb([ax1+.75,ah-.55,acz-11.6],[ax1+.75,ah-.55,acz+11.6],.1,'#63e9ff',gl(.84));
     // Pastel tile podium skin flush on the existing faceted facility wall face
     // (about 6 cm proud at world scale, so a wall ride keeps its clearance).
     const mw=C.walls.find(w=>w.building);if(mw){const face=mw.x0+(mw.side||-1)*mw.radius,mid=(mw.z0+mw.z1)/2;
       bx(face+.03,9.45,mid,.06,3.0,mw.z1-mw.z0-.5,'#e8bcd6',{texture:'tile',repeat:[12,1],glow:.1});
       for(let z=mw.z0+4;z<mw.z1-2;z+=8)bx(face+.09,9.45,z,.05,2.15,4.8,z%16<8?'#a9f1f4':'#ffd9b0',gl(.32));
       tb([face+.115,11.02,mw.z0],[face+.115,11.02,mw.z1],.03,'#ffb7df',gl(.86));
       tb([face+.115,8.25,mw.z0],[face+.115,8.25,mw.z1],.024,'#a9f4ff',gl(.8));
     }
   }
   // --- Nacre Heights city entrance: pastel checkered boulevard, gateway and lamps ---
   {
     const city=H.city;
     bx((city.x0+city.x1)/2,-.24,(city.z0+city.z1)/2,city.x1-city.x0,.48,city.z1-city.z0,'#4a4160',{texture:'metal',repeat:[18,9]});
     const tileCols=['#e9c4e2','#bfe6ee','#f6e2ba','#cdbdf0'];
     for(let row=0;row<21;row++){
       const z=W.z0+row*8+4;
       for(let col=0;col<4;col++){const x=W.x0+col*8+4;bx(x,.026,z,7.72,.052,7.72,tileCols[(row+col)%4],gl(.16));}
     }
     tb([W.cx,.08,W.z0],[W.cx,.08,W.z1],.15,'#fff0c2',gl(.86));
     for(const x of [W.cx-2.6,W.cx+2.6])tb([x,.07,W.z0],[x,.07,W.z1],.065,'#a9f1f4',gl(.62));
     for(const x of [W.x0-.25,W.x1+.25])tb([x,.08,W.z0],[x,.08,W.z1],.13,'#c9b6ff',gl(.55));
     for(let z=W.z0+8;z<W.z1;z+=14){for(const dx of [-6.5,6.5])bl(W.cx+dx,.17,z,.3,.2,.3,'#fff0c0',6,3,gl(.9));}
     // NACRE HEIGHTS gateway at z 309, just past the north playable edge, framing the avenue.
     const gate=H.gate,gx=(gate.x0+gate.x1)/2,gz=gate.z,gcols=['#f7c9e3','#ffd9b0','#c9b6ff','#a9f1f4','#b8ffd9'];
     let ci=0;
     for(const px of [gate.x0,gate.x1]){
       for(let k=0;k<6;k++)bx(px,1+k*2,gz,3.4,1.94,3.4,gcols[ci++%5],gl(.35));
       for(const dz of [-1.72,1.72])tb([px,1.1,gz+dz],[px,11.6,gz+dz],.09,'#fff0c2',gl(.78));
       const bg=G.group(p,px*K,12.65*K,(gz+.25)*K);bg.dynamic=true;G.ball(bg,0,0,0,.9*K,.9*K,.9*K,'#fff0c2',10,6,gl(.92));dyn.beacons.push({g:bg,baseY:12.65*K,phase:ci*.8,amp:.16});
     }
     tb([gate.x0,13.55,gz],[gate.x1,13.55,gz],.42,'#b9a5ff',gl(.45));
     tb([gate.x0,13.6,gz],[gate.x1,13.6,gz],.16,'#fff0b8',gl(.92));
     // Giant glowing NACRE HEIGHTS gate marquee above the beam.
     bx(gx,17.8,gz+.35,34.8,9.0,.7,'#1c0e3a',{texture:'tile',repeat:[6,2],glow:.1});
     bb(gx,17.8,gz-.03,34,8.5,'nacre-heights-gate',Math.PI);
     for(const dx of [-17.1,17.1]){tb([gx+dx,13.5,gz-.2],[gx+dx,22.2,gz-.2],.13,'#ff5bd0',gl(.88));cy(gx+dx,18.1,gz+.4,.16,.22,8.6,6,'#6f608c');}
     tb([gx-17.1,22.15,gz-.2],[gx+17.1,22.15,gz-.2],.13,'#63e9ff',gl(.86));
     tb([gx-17.1,13.65,gz-.2],[gx+17.1,13.65,gz-.2],.11,'#ffe6a8',gl(.86));
     for(const [dx,col,ph] of [[-17.2,'#fff0c2',.5],[17.2,'#ffd0e4',1.9]]){const gg=G.group(p,(gx+dx)*K,22.45*K,(gz-.2)*K);gg.dynamic=true;G.ball(gg,0,0,0,.42*K,.42*K,.42*K,col,8,5,gl(.9));dyn.beacons.push({g:gg,baseY:22.45*K,phase:ph,amp:.2});}
     for(const dx of [-11,-5.5,0,5.5,11]){const g=G.group(p,(gx+dx)*K,12.55*K,gz*K);g.dynamic=true;G.ball(g,0,0,0,.46*K,.58*K,.46*K,dx===0?'#ffe0f0':'#a9f1f4',8,5,gl(.88));dyn.lanterns.push({g,baseY:12.55*K,phase:dx*.29,amp:.22});}
     // Art-deco avenue lamps and planters.
     const lampCols=['#fff0c2','#ffc2e6','#c7f6ff'];let li=0;
     for(const side of [-1,1]){
       const lx=side<0?W.x0-2.6:W.x1+2.6;
       for(let k=0;k<6;k++){
         const lz=270+k*28;
         cy(lx,2.1,lz,.15,.22,4.2,6,'#6f608c');
         const ax=lx+(side<0?2.3:-2.3);
         tb([lx,4.27,lz],[ax,4.27,lz],.085,'#6f608c');
         const g=G.group(p,ax*K,4.12*K,lz*K);g.dynamic=true;G.ball(g,0,0,0,.42*K,.42*K,.42*K,lampCols[li%3],8,5,gl(.92));dyn.lanterns.push({g,baseY:4.12*K,phase:li*1.37,amp:.08});li++;
         if(k%2===0){const fz=lz-5.5,bx0=side<0?W.x0-4.2:W.x1+3.0;bx(bx0,.58,fz,2.0,1.16,2.0,'#b9a5df',{texture:'tile',repeat:[1,1],glow:.14});bl(bx0,1.38,fz,.72,.5,.72,'#8fe6d6',7,4,gl(.3));for(const [dx,dz,col] of [[-.4,-.4,'#ffb5a3'],[.42,.15,'#ffe0aa'],[.05,.45,'#f58bbd']])bl(bx0+dx,1.8,fz+dz,.22,.24,.22,col,6,4,gl(.6));}
       }
     }
   }
   // --- City skyline beyond the north boundary: six pastel apartment towers ---
   {
     const palettes=[{body:'#f2c8db',trim:'#a9f1f4',neon:'#ffb3e2'},{body:'#d7c7ff',trim:'#ffe7b2',neon:'#a9f1f4'},{body:'#bfe9e5',trim:'#ffc8e0',neon:'#ffe9a8'},{body:'#f7d6b8',trim:'#c9b6ff',neon:'#ffb3de'},{body:'#e6c1ee',trim:'#b9f5d8',neon:'#fff0b8'},{body:'#c5dcff',trim:'#ffc5da',neon:'#c9fbff'}];
     H.towers.forEach((t,ti)=>{
       const cx=(t.x0+t.x1)/2,cz=(t.z0+t.z1)/2,w=t.x1-t.x0,d=t.z1-t.z0,h=t.h,pal=palettes[t.palette%palettes.length];
       bx(cx,h/2,cz,w,h,d,pal.body,{texture:'tile',repeat:[5,Math.max(5,Math.round(h/4))],glow:.05});
       bx(cx,2.3,cz,w+1.4,4.6,d+1.4,pal.trim,{texture:'tile',repeat:[4,2],glow:.14});
       const cols=Math.max(3,Math.floor(w/5.5)),rows=Math.max(3,Math.floor((h-10)/4.2));
       for(let r=0;r<rows;r++){
         const y=8+r*4.2;
         for(let c=0;c<cols;c++){
           const x=t.x0+3+c*(w-6)/Math.max(1,cols-1);
           bx(x,y,t.z0-.17,2.05,1.5,.4,winCols[(r+c+ti)%4],gl(.85));
           if(c%2===0&&r%2===0)bx(x,y-1.05,t.z0-.62,2.55,.16,1.05,pal.trim,gl(.32));
         }
       }
       const sideX=t.x1<W.cx?t.x1+.17:t.x0-.17,sideCols=Math.max(2,Math.floor(d/6));
       for(let r=0;r<rows;r++)for(let c=0;c<sideCols;c++){
         const z=t.z0+3+c*(d-6)/Math.max(1,sideCols-1);
         bx(sideX,8+r*4.2,z,.4,1.5,2.15,winCols[(r*2+c+ti+1)%4],gl(.82));
       }
       for(const x of [t.x0+.7,t.x1-.7])tb([x,2,t.z0-.25],[x,h,t.z0-.25],.11,pal.neon,gl(.82));
       tb([t.x0+.7,h,t.z0-.25],[t.x1-.7,h,t.z0-.25],.1,pal.neon,gl(.8));
       bx(cx,h+.9,cz,w*.72,1.8,d*.72,pal.trim,gl(.33));
       bx(cx,h+2.0,cz,w*.44,1.0,d*.44,pal.body,{texture:'tile',repeat:[3,1],glow:.16});
       cy(cx,h+3.3,cz,.09,.45,2.2,6,pal.neon,gl(.86));
       const bg=G.group(p,cx*K,(h+4.55)*K,cz*K);bg.dynamic=true;G.ball(bg,0,0,0,.7*K,.7*K,.7*K,['#fff0c2','#ffd0e4','#c9fbff'][ti%3],9,6,gl(.92));dyn.beacons.push({g:bg,baseY:(h+4.55)*K,phase:ti*1.1,amp:.28});
       // Giant lit tower billboard on the south face: every name is large and readable.
       const yC=h-1.2;
       bx(cx,yC,t.z0-.32,24.8,12.6,.62,'#1c1038',{texture:'tile',repeat:[4,2],glow:.1});
       bb(cx,yC,t.z0-.7,24,12,({ 'opal-arms':'tower-opal-arms','angelwing':'tower-angelwing','nacre-tower':'tower-nacre-tower','moon-row':'tower-moon-row','tide-court':'tower-tide-court','pearl-spire':'tower-pearl-spire' })[t.id]||'tower-nacre-tower',Math.PI);
       tb([cx-12.1,yC+6.1,t.z0-.76],[cx+12.1,yC+6.1,t.z0-.76],.12,pal.neon,gl(.88));
       tb([cx-12.1,yC-6.1,t.z0-.76],[cx+12.1,yC-6.1,t.z0-.76],.1,pal.trim,gl(.84));
       for(const dx of [-12.2,12.2]){const b=G.group(p,(cx+dx)*K,(yC+6.5)*K,(t.z0-.76)*K);b.dynamic=true;G.ball(b,0,0,0,.42*K,.42*K,.42*K,dx<0?'#fff0c2':'#ffd0e4',8,5,gl(.9));dyn.beacons.push({g:b,baseY:(yC+6.5)*K,phase:ti*1.3+(dx<0?.4:1.7),amp:.2});}
     });
   }
   // --- More pastel palms: park corners, apartment front and the city avenue ---
   for(const [x,z,h,lean,seed] of H.palms)palm(x,z,h,lean,seed);
   function animate(t,still,mood){
     const m=mood||{grow:1,swirl:0,hue:0},hue=m.hue||0;
     dyn.lanterns.forEach((d,i)=>{const g=d.g;if(still){g.p[1]=d.baseY;g.s=[1,1,1];return;}g.p[1]=d.baseY+d.amp*K*Math.sin(t*1.7+d.phase);const sc=1+.08*Math.sin(t*2.2+d.phase);g.s=[sc,sc,sc];});
     dyn.beacons.forEach((d,i)=>{const g=d.g;if(still){g.p[1]=d.baseY;g.s=[1,1,1];return;}g.p[1]=d.baseY+d.amp*K*Math.sin(t*1.15+i*1.7);const sc=1+.12*Math.sin(t*1.9+i*1.3);g.s=[sc,sc,sc];});
   }
   return {dyn,animate,palms:dyn.palms,apartment:H.apartments,towers:H.towers.length};
 }
 // Dream District: four climbable signalwave / slushwave / dreampunk edge towers
 // with sky-deck roofs, three ground-level installations, painted Venice bowl
 // murals, a scattered pod of low-poly dolphins leaping all around the park, and
// extra palms. Every animated piece freezes to a fixed pose under reduced
// motion.
 function decorateDreams(G,p){
   const K=SCALE,TAU2=Math.PI*2,gl=glow;
   const bx=(x,y,z,w,h,d,c,o)=>G.box(p,x*K,y*K,z*K,w*K,h*K,d*K,c,o);
   const cy=(x,y,z,rt,rb,h,sides,c,o)=>G.cylinder(p,x*K,y*K,z*K,rt*K,rb*K,h*K,sides,c,o);
   const bl=(x,y,z,rx,ry,rz,c,sides=8,rings=5,o)=>G.ball(p,x*K,y*K,z*K,rx*K,ry*K,rz*K,c,sides,rings,o);
   const tb=(a,b,r,c,o)=>beam(G,p,[a[0]*K,a[1]*K,a[2]*K],[b[0]*K,b[1]*K,b[2]*K],r*K,c,o);
   const sg=(x,y,z,w,h,text,bg,fg,opt)=>G.sign?.(p,x*K,y*K,z*K,w*K,h*K,text,bg,fg,opt);
   const bb=(x,y,z,w,h,id,rot=0,opt)=>{if(!G.art||!window.NacreSignArt)return null;const [width,height]=window.NacreSignArt.size(id);const n=G.art(p,x*K,y*K,z*K,w*K,h*K,id,window.NacreSignArt.painter(id),{width,height,...(opt||{})});if(n)n.r[1]=rot;return n;};
   const atArr=a=>[a[0]*K,a[1]*K,a[2]*K];
   const qb=(par,x,y,z,rx,ry,rz,c,sides=8,rings=5,o)=>G.ball(par,x*K,y*K,z*K,rx*K,ry*K,rz*K,c,sides,rings,o);
   const qc=(par,x,y,z,rt,rb,h,sides,c,o)=>G.cylinder(par,x*K,y*K,z*K,rt*K,rb*K,h*K,sides,c,o);
   const qx=(par,x,y,z,w,h,d,c,o)=>G.box(par,x*K,y*K,z*K,w*K,h*K,d*K,c,o);
   const dyn={rings:[],beacons:[],bars:[],clouds:[],halos:[],dishes:[],cubes:[],dolphins:[],splashes:[],murals:[],towers:[],palms:0};
   const winCols=['#9ff4ff','#ffb3e2','#ffeaa6','#c9b8ff'],palA=[{body:'#f2c8db',trim:'#a9f1f4',neon:'#ffb3e2',cream:'#ffe2a8'},{body:'#d7c7ff',trim:'#ffe7b2',neon:'#a9f1f4',cream:'#ffc8e0'},{body:'#bfe9e5',trim:'#ffc8e0',neon:'#ffe9a8',cream:'#d5b8ff'},{body:'#f7d6b8',trim:'#c9b6ff',neon:'#ffb3de',cream:'#a9f1f4'}];
   const addBeacon=(x,y,z,color,phase,amp=.16,size=.36)=>{const gx=x*K,gy=y*K,gz=z*K,g=G.group(p,gx,gy,gz);g.dynamic=true;g.tint=[1,1,1];qb(g,0,0,0,size,size,size,color,8,5,gl(.9));dyn.beacons.push({g,bx:gx,by:gy,bz:gz,phase,amp});return g;};
   // --- Four climbable edge towers with sky decks, neon facades and rooftop art ---
   C.skyClimbs.forEach((cl,ti)=>{
     const w=C.walls.find(v=>v.id===cl.wallId),bld=w.building,roof=C.roofs.find(v=>v.id===cl.roofId),side=w.side||1,pal=palA[cl.palette%palA.length];
     const bx0=bld.x0,bx1=bld.x1,bz0=bld.z0,bz1=bld.z1,h=bld.top,cx=(bx0+bx1)/2,cz=(bz0+bz1)/2,bw=bx1-bx0,bd=bz1-bz0;
     const faceX=side>0?bx0:bx1,outX=-side,rx0=roof.x0,rx1=roof.x1,rz0=roof.z0,rz1=roof.z1;
     bx(cx,(h-.25)/2,cz,bw,h-.25,bd,pal.body,{texture:'tile',repeat:[Math.max(3,Math.round(bw/2)),Math.max(6,Math.round(bd/5))],glow:.06});
     bx(cx,1.5,cz,bw+.14,3.0,bd+.14,pal.trim,{texture:'tile',repeat:[Math.max(2,Math.round(bw/3)),Math.max(6,Math.round(bd/5))],glow:.14});
     bx(cx,h-.55,cz,bw+.28,.5,bd+.28,pal.trim,glow(.22));
     const rows=Math.max(4,Math.floor((h-5)/2.45)),cols=Math.max(5,Math.floor((bd-4)/4.1));
     for(let r=0;r<rows;r++){const y=3.6+r*2.4;for(let c=0;c<cols;c++){const z=bz0+2.6+c*(bd-5.2)/Math.max(1,cols-1);
       bx(faceX+outX*.09,y,z,.16,1.2,2.25,winCols[(r+c*2+ti)%4],gl(.84));
       if(r%2===1&&c%2===0)bx(faceX+outX*.24,y+.82,z,.42,.14,2.75,pal.cream,gl(.4));
     }}
     // Magnetic facade: pastel tile strips and neon seams flush on the vertical wall face.
     const facade=w.x0+side*w.radius,fy0=w.radius+.9,fy1=w.radius+w.verticalHeight-.3;
     bx(facade-side*.035,(fy0+fy1)/2,cz,.06,fy1-fy0,w.z1-w.z0-.6,pal.trim,{texture:'tile',repeat:[10,1],glow:.14});
     for(let z=w.z0+5;z<w.z1-3;z+=10)bx(facade-side*.075,(fy0+fy1)/2,z,.05,(fy1-fy0)*.8,4.6,z%20<10?'#a9f1f4':'#ffd9b0',gl(.3));
     tb([facade-side*.11,fy0,w.z0+.6],[facade-side*.11,fy0,w.z1-.6],.045,pal.neon,gl(.86));
     tb([facade-side*.11,fy1,w.z0+.6],[facade-side*.11,fy1,w.z1-.6],.045,pal.cream,gl(.86));
     // Cantilevered sky-deck edge in front of the facade, with brackets and neon underside.
     const edge=side>0?rx0:rx1;
     tb([edge-.14*side,h-.32,rz0+1],[edge-.14*side,h-.32,rz1-1],.13,pal.neon,gl(.86));
     tb([edge-.14*side,h-1.0,rz0+2],[edge-.14*side,h-1.0,rz1-2],.075,pal.cream,gl(.74));
     for(let z=w.z0+6;z<w.z1-3;z+=13){tb([facade-side*.12,h-1.1,z],[edge-.2*side,h-1.9,z],.12,'#7d6c98',gl(.2));tb([facade-side*.12,h-4.6,z],[facade-side*.12,h-1.2,z],.11,pal.trim,gl(.26));}
     // Giant broadcast billboard above the terrace edge, facing the lane.
     const fg=['#ffe0f0','#d9f5ff','#fff0c8','#e9dcff'][ti%4],bbw=24,bbh=12,sx=edge+(-side)*2.0,sy=h+5.2,sz=cz,rot=side>0?-Math.PI/2:Math.PI/2;
     const boardArt=({'signal-spire':'signalwave-spire-billboard','pirate-tv':'pirate-tv-billboard','slush-house':'slush-house-billboard','dream-relay':'dream-relay-billboard'})[cl.id];
     bx(sx+side*.34,sy,sz,.64,bbh+.6,bbw+.6,'#1b1036',{texture:'tile',repeat:[2,6],glow:.1});
     bb(sx,sy,sz,bbw,bbh,boardArt,rot);
     for(const dz of [-9.4,9.4]){cy(sx+side*.25,sy-2.4,sz+dz,.18,.24,5.6,6,'#6f608c');tb([sx+side*.25,h,sz+dz],[sx+side*.25,h+10.6,sz+dz],.07,pal.neon,gl(.78));}
     tb([sx-side*.06,sy+bbh/2+.1,sz-bbw/2-.6],[sx-side*.06,sy+bbh/2+.1,sz+bbw/2+.6],.13,pal.neon,gl(.9));
     tb([sx-side*.06,sy-bbh/2-.1,sz-bbw/2-.6],[sx-side*.06,sy-bbh/2-.1,sz+bbw/2+.6],.11,pal.cream,gl(.86));
     addBeacon(sx,sy+bbh/2+.45,sz-bbw/2+.5,fg,ti*1.1,.18,.36);addBeacon(sx,sy+bbh/2+.45,sz+bbw/2-.5,['#fff0c2','#ffd0e4','#c9fbff'][ti%3],ti*1.1+1.6,.18,.36);
     for(const [kz,z] of [[0,bz0+4],[1,bz1-4]]){const cxp=side>0?rx1-1.6:rx0+1.6;addBeacon(cxp,h+.75,z,['#fff0c2','#ffd0e4','#c9fbff'][ti%3],ti*1.3+kz*1.9,.16,.34);}
     dyn.towers.push({id:cl.id});
     if(cl.id==='signal-spire'){
       bx(103.2,h+.65,-118.2,2.8,1.3,2.8,pal.trim,{texture:'tile',repeat:[2,2],glow:.18});
       cy(103.2,h+6.2,-118.2,.22,.36,11.0,8,'#7d6c98',gl(.2));
       bx(103.2,h+8.6,-118.2,.32,.28,5.2,pal.cream,gl(.6));bx(103.2,h+10.0,-118.2,3.8,.28,.32,pal.neon,gl(.6));
       const hx=103.2*K,hy=(h+8.0)*K,hz=-118.2*K,g=G.group(p,hx,hy,hz);g.dynamic=true;g.tint=[1,1,1];
       for(let i=0;i<3;i++)qc(g,0,(i-1)*1.25,0,1.9-i*.45,.18,.16,16,['#ffd0e4','#a9ecff','#ffe6a8'][i],gl(.88));
       dyn.halos.push({g,bx:hx,by:hy,bz:hz,phase:0,amp:.22,baseY:hy,tint:true});
       addBeacon(103.2,h+13.0,-118.2,'#fff0c2',.4,.2,.42);
       const ts=sg(104,8.2,-124.35,6.4,2.3,'PIRATE\nFM 88.8','#281f45','#ffd9f2',{glow:.9});if(ts)ts.r[1]=Math.PI;
       tb([100.6,1.2,-124.2],[100.6,h+.9,-124.2],.07,pal.neon,gl(.82));
     }else if(cl.id==='pirate-tv'){
       bx(102.2,h+1.1,25.0,3.6,2.2,8.6,'#7d6c98',{texture:'tile',repeat:[2,2],glow:.16});
       bx(102.2,h+4.7,25.0,3.4,5.2,8.4,'#d9c8ff',{texture:'tile',repeat:[2,3],glow:.16});
       bx(100.54,h+4.7,25.0,.16,4.2,6.5,'#9ff4ff',gl(.85));
       for(let i=0;i<5;i++){const gb=G.group(p,100.34*K,(h+2.9+i*.82)*K,25*K);gb.dynamic=true;gb.tint=[1,1,1];qx(gb,0,0,0,.08,.5,4.8-Math.abs(i-2)*.9,['#ffb3e2','#ffe6a8','#b8f6d9','#a9ecff','#d5b8ff'][i],gl(.9));dyn.bars.push({g:gb,bx:100.34*K,by:(h+2.9+i*.82)*K,bz:25*K,phase:i*.7,amp:.3*K});}
       tb([101.2,h+7.3,23.2],[102.2,h+10.0,22.4],.09,'#ffe6a8',gl(.82));tb([103.0,h+7.3,26.8],[102.2,h+9.6,27.5],.09,'#ffb3e2',gl(.82));
       for(const kz of [21.6,28.4])bl(102.2,h+6.9,kz,.3,.3,.3,'#fff0c2',7,4,gl(.88));
       addBeacon(102.2,h+10.3,22.4,'#fff0c2',1.1,.18,.34);addBeacon(102.2,h+9.9,27.5,'#ffd0e4',2.0,.16,.3);
       sg(104,9.2,32.3,7.2,2.3,'NO SIGNAL\nAFTER 3AM','#281f45','#d9f5ff',{glow:.9});
     }else if(cl.id==='slush-house'){
       cy(-96,h+1.9,24,.14,.22,3.8,6,'#7d6c98',gl(.2));
       const cxg=-96*K,cyg=(h+4.6)*K,czg=24*K,cg=G.group(p,cxg,cyg,czg);cg.dynamic=true;
       [[0,0,0,2.5,1.35,1.9,'#ffe1ef'],[-2.0,-.2,.4,1.8,1.15,1.5,'#d9c2ff'],[2.0,-.15,.3,1.9,1.05,1.5,'#bdf3e0'],[.4,.55,-.8,1.6,1.0,1.4,'#fff3cf']].forEach(([x,y,z,rx,ry,rz,c])=>qb(cg,x,y,z,rx,ry,rz,c,10,6,gl(.36)));
       dyn.clouds.push({g:cg,bx:cxg,by:cyg,bz:czg,phase:.4,amp:.24});
       const hxg=-96*K,hyg=(h+2.7)*K,hzg=24*K,hg=G.group(p,hxg,hyg,hzg);hg.dynamic=true;hg.tint=[1,1,1];
       qc(hg,0,0,0,2.2,.55,.14,18,'#a9f1f4',gl(.86));
       dyn.halos.push({g:hg,bx:hxg,by:hyg,bz:hzg,phase:1.2,amp:.03,baseY:hyg,tint:true});
       bl(-101.6,h+.55,80,3.3,1.25,2.7,'#d9c2ff',10,6,gl(.26));bl(-100.4,h+.42,77,2.0,.72,1.7,'#ffc8e4',9,5,gl(.28));bl(-102.4,h+.34,82.5,1.5,.55,1.2,'#bdf3e0',8,5,gl(.3));
       cy(-99.2,h+.08,80,1.2,1.6,.2,18,'#a9ecff',gl(.32));
       addBeacon(-100.4,h+1.25,78.2,'#fff0c2',.8,.08,.28);addBeacon(-102,h+1.1,81.4,'#ffd0e4',2.2,.08,.24);
       bx(-102.1,10.2,15.78,11.0,5.6,.5,'#1b1036',{texture:'tile',repeat:[2,2],glow:.1});
       bb(-102.1,10.2,15.5,10,5,'slush-house-facade',Math.PI);
       tb([-107.1,12.75,15.45],[-97.1,12.75,15.45],.1,'#ff8ce0',gl(.86));tb([-107.1,7.65,15.45],[-97.1,7.65,15.45],.09,'#8fe6ff',gl(.84));
     }else{
       const dx=98*K,dy=(h+4.0)*K,dz=288*K,dg=G.group(p,dx,dy,dz);dg.dynamic=true;
       cy(98,h+1.2,288,.26,.42,2.4,8,'#7d6c98',gl(.2));
       const dish=qc(dg,0,0,0,2.7,.35,.55,12,'#c9b6ff',gl(.38));dish.r=[-1.0,0,.32];
       const feed=qc(dg,0,1.3,-.25,.09,.09,1.6,6,'#fff0c2',gl(.85));feed.r=[-.9,0,0];
       qb(dg,0,2.1,-.5,.34,.34,.34,'#ffd0e4',8,5,gl(.9));
       dyn.dishes.push({g:dg,bx:dx,by:dy,bz:dz,phase:.3,amp:.34});
       [['#ffb3e2',84,h+4.4,238,1.3],['#a9ecff',90,h+6.2,232,1.05],['#ffe6a8',82,h+6.8,292,1.15]].forEach(([col,x,y,z,sz],i)=>{const qx0=x*K,qy0=y*K,qz0=z*K,qg=G.group(p,qx0,qy0,qz0);qg.dynamic=true;qg.tint=[1,1,1];qx(qg,0,0,0,sz,sz,sz,col,gl(.6));dyn.cubes.push({g:qg,bx:qx0,by:qy0,bz:qz0,phase:i*1.7,amp:.38,spin:.35+.12*i});});
       const hx=88*K,hy=(h+6.0)*K,hz=258*K,hg=G.group(p,hx,hy,hz);hg.dynamic=true;hg.tint=[1,1,1];
       qc(hg,0,0,0,3.2,.6,.14,20,'#ffe6a8',gl(.6));
       dyn.halos.push({g:hg,bx:hx,by:hy,bz:hz,phase:2.1,amp:.28,baseY:hy,tint:true});
       addBeacon(84,h+5.4,238,'#ffd0e4',.5,.2,.3);
       bx(96,10.4,223.7,10.8,5.6,.5,'#150c2e',{texture:'tile',repeat:[2,2],glow:.1});
       bb(96,10.4,223.4,10,5,'dream-relay-facade',Math.PI);
       tb([90.6,13.1,223.35],[101.4,13.1,223.35],.1,'#c9a6ff',gl(.86));tb([90.6,7.7,223.35],[101.4,7.7,223.35],.09,'#ff8ce0',gl(.84));
     }
   });
   // --- Signalwave 88.8 FM CRT monolith on the north-west edge (faces the park) ---
   {
     const mx=-93,mz=296;
     bx(mx,.35,mz,10.4,.7,4.6,'#5d537c',{texture:'tile',repeat:[4,2],glow:.12});
     const cols=['#d7c7ff','#f4c8dc','#bfe9e5'];
     for(let i=0;i<3;i++){
       bx(mx,1.35+i*2.35,mz+.35,6.2-i*.5,2.15,1.5,cols[i],{texture:'tile',repeat:[3,1],glow:.16});
       bx(mx,1.4+i*2.35,mz-.44,4.6-i*.55,1.35,.12,'#9ff4ff',gl(.8));
       bl(mx+3.4-i*.2,1.4+i*2.35,mz-.45,.22,.22,.22,['#ffb3e2','#ffe6a8','#a9ecff'][i],6,4,gl(.86));
       bl(mx+3.4-i*.2,1.86+i*2.35,mz-.45,.16,.16,.16,'#fff7fb',6,3,gl(.8));
     }
     bx(mx,8.45,mz+.35,5.2,.5,2.1,'#7d6c98',gl(.2));
     tb([mx-2.6,1.0,mz],[mx-2.6,9.3,mz],.08,'#ffb3e2',gl(.84));tb([mx+2.6,1.0,mz],[mx+2.6,9.3,mz],.08,'#a9ecff',gl(.84));
     cy(mx+1.7,11.4,mz+.6,.2,.34,5.1,8,'#7d6c98',gl(.2));
     bx(mx+1.7,12.4,mz+.6,.26,.24,4.0,'#ffe6a8',gl(.62));
     const hx=(mx+1.7)*K,hy=11.9*K,hz=(mz+.6)*K,hg=G.group(p,hx,hy,hz);hg.dynamic=true;hg.tint=[1,1,1];
     for(let i=0;i<3;i++)qc(hg,0,(i-1)*.9,0,1.75-i*.42,.16,.14,16,['#ffd0e4','#a9ecff','#ffe6a8'][i],gl(.88));
     dyn.halos.push({g:hg,bx:hx,by:hy,bz:hz,phase:.9,amp:.16,baseY:hy,tint:true});
     addBeacon(mx+1.7,13.9,mz+.6,'#fff0c2',1.4,.2,.4);addBeacon(mx-2.6,9.6,mz,'#ff7ac8',2.6,.16,.24);
     for(const px of [mx-4.3,mx+4.3])cy(px,9.2,mz-.62,.1,.14,2.4,6,'#6f608c');
     bx(mx-.4,10.4,mz-.6,11.4,5.8,.5,'#0c1030',{texture:'tile',repeat:[1,1],glow:.08});
     bb(mx-.4,10.4,mz-.9,11,5.5,'signalwave-tag',Math.PI);
     tb([mx-5.95,13.2,mz-.95],[mx+5.15,13.2,mz-.95],.1,'#ff5bd0',gl(.86));tb([mx-5.95,7.6,mz-.95],[mx+5.15,7.6,mz-.95],.09,'#63e9ff',gl(.84));
     // Giant retro radio billboard above the monolith, facing down the park.
     for(const px of [mx-11.6,mx+11.6]){for(const dz of [-1.0,1.0])tb([px,0,mz+4.8+dz],[px,11.6,mz+4.8+dz],.09,'#6f608c',gl(.14));for(let ry=1.2;ry<11;ry+=1.6)tb([px,ry,mz+3.8],[px,ry,mz+5.8],.055,'#6f608c',gl(.12));}
     bx(mx,17.9,mz+4.9,26.8,13.4,.7,'#0c1030',{texture:'tile',repeat:[4,2],glow:.08});
     bb(mx,17.9,mz+4.5,26,13,'signalwave-monolith-billboard',Math.PI);
     for(const px of [mx-13.1,mx+13.1]){tb([px,11.4,mz+4.4],[px,24.4,mz+4.4],.13,'#ff5bd0',gl(.86));addBeacon(px,24.75,mz+4.4,px<mx?'#63e9ff':'#ffd0e4',px<mx?.7:2.2,.2,.4);}
     tb([mx-13.1,24.45,mz+4.4],[mx+13.1,24.45,mz+4.4],.12,'#63e9ff',gl(.84));
     tb([mx-13.1,11.35,mz+4.4],[mx+13.1,11.35,mz+4.4],.11,'#ff5bd0',gl(.86));
   }
   // --- Slushwave melt garden on the west edge beside the breakwater hill ---
   {
     const gx=-101.2;
     for(const [z,col] of [[-84,'#d9c2ff'],[-69,'#ffc8e4'],[-54,'#bdf3e0']]){
       cy(gx,.05,z,3.0,3.4,.12,14,col,gl(.26));
       bl(gx,.85,z,2.2,1.15,2.6,col,10,6,gl(.26));
       bl(gx-.5,.62,z+.3,1.15,.62,1.35,'#fff1cf',8,5,gl(.34));
     }
     for(const [x,y,z,ph] of [[-101.5,5.8,-78,.2],[-101,8.0,-60,1.5]]){
       cy(x,2.9,z,.1,.16,5.6,6,'#7d6c98',gl(.16));
       const cgx=x*K,cgy=y*K,cgz=z*K,cg=G.group(p,cgx,cgy,cgz);cg.dynamic=true;
       [[0,0,0,2.6,1.25,1.8,'#ffe1ef'],[-1.8,-.15,.3,1.6,.95,1.3,'#d9c2ff'],[1.8,-.1,.2,1.7,.95,1.3,'#bdf3e0']].forEach(([dx,dy,dz,rx,ry,rz,c])=>qb(cg,dx,dy,dz,rx,ry,rz,c,9,5,gl(.34)));
       dyn.clouds.push({g:cg,bx:cgx,by:cgy,bz:cgz,phase:ph,amp:.22});
     }
     const hx=-100.4*K,hy=3.6*K,hz=-69*K,hg=G.group(p,hx,hy,hz);hg.dynamic=true;hg.tint=[1,1,1];
     for(let i=0;i<12;i++){const a=i*TAU2/12;qb(hg,0,Math.sin(a)*2.1,Math.cos(a)*2.1,.38,.38,.38,['#ffd0e4','#e6dcff','#a9f2ee','#ffe6a8'][i%4],7,4,gl(.86));}
     qb(hg,0,0,0,.55,.55,.28,'#fff4ff',8,5,gl(.9));
     dyn.halos.push({g:hg,bx:hx,by:hy,bz:hz,phase:.5,amp:.05,baseY:hy,tint:true});
     // Neon pool-water Slushwave sign on the garden's east side, raised on posts.
     for(const pz of [-73.6,-64.4]){cy(-97.3,3.9,pz,.13,.18,7.8,6,'#6f608c');tb([-97.3,7.7,pz],[-97.2,7.7,pz],.07,'#ff7ad9',gl(.8));}
     bx(-97.6,6.5,-69,.5,5.9,11.4,'#1b1036',{texture:'tile',repeat:[1,2],glow:.1});
     bb(-97.25,6.5,-69,11,5.5,'melt-garden-neon',Math.PI/2);
     tb([-97.15,9.45,-74.7],[-97.15,9.45,-63.3],.11,'#ff7ad9',gl(.88));tb([-97.15,3.55,-74.7],[-97.15,3.55,-63.3],.1,'#63e9ff',gl(.84));
     addBeacon(-97.15,9.75,-74.8,'#ffd0e4',.7,.14,.3);addBeacon(-97.15,9.75,-63.2,'#fff0c2',1.8,.14,.3);
     // Vertical neon blades at both ends of the garden, readable from the west lane.
     for(const [bz,rot,ph] of [[-51.4,0,.9],[-86.6,Math.PI,2.1]]){
       cy(-97.4,4.4,bz,.18,.24,8.8,6,'#6f608c');
       bx(-97.4,8.4,bz,5.6,10.4,.42,'#1b1036',{texture:'tile',repeat:[1,3],glow:.1});
       bb(-97.4,8.4,bz+(rot?-.24:.24),5,10,'melt-garden-blade',rot);
       addBeacon(-97.4,13.85,bz,rot?'#ffd0e4':'#63e9ff',ph,.16,.32);
     }
     // Giant SLUSHWAVE MELT GARDEN billboard standing over the breakwater hill.
     // Two lattice towers on the flat garden deck (x -100.2, terrain 0) carry
     // cantilever booms west of the board; the board hangs above the ridge (peak
     // 17.0) with its bottom edge at 23.5, so normal hill hops pass underneath
     // and no support stands on the rideable hill.
     const hbx=-82.5,hbz=-66,hby=32;
     for(const mz0 of [-81,-51]){
       bx(-100.2,19.8,mz0,.55,39.6,.55,'#2a1d52',{texture:'tile',repeat:[1,6],glow:.1});
       for(let ry=1.2;ry<38.8;ry+=1.8)tb([-100.2,ry,mz0-.72],[-100.2,ry,mz0+.72],.06,'#6f608c',gl(.12));
       for(let ry=1.2;ry<37.6;ry+=3.6)tb([-100.2,ry,mz0],[-100.2,ry+1.8,mz0-.55],.045,'#6f608c',gl(.1));
       bx(-91.65,39.6,mz0,17.1,.34,.5,'#2a1d52',{texture:'tile',repeat:[4,1],glow:.1});
       tb([-100.2,37.2,mz0],[-92.0,39.45,mz0],.07,'#6f608c',gl(.14));
       bl(-100.2,40.15,mz0,.34,.34,.34,'#fff2c6',8,5,gl(.9));
     }
     bx(hbx-.42,hby,hbz,.7,17.4,34.8,'#160a34',{texture:'tile',repeat:[5,2],glow:.08});
     bb(hbx,hby,hbz,34,17,'melt-garden-billboard',Math.PI/2);
     for(const zz of [hbz-17.4,hbz+17.4]){tb([hbx+.04,23.2,zz],[hbx+.04,40.8,zz],.14,'#ff9be0',gl(.88));bl(hbx+.25,41.1,zz,.5,.5,.5,'#fff0c2',8,5,gl(.9));addBeacon(hbx+.2,41.15,zz,zz<hbz?'#63e9ff':'#ffd0e4',zz<hbz?.3:1.5,.2,.42);}
     tb([hbx+.04,40.85,hbz-17.4],[hbx+.04,40.85,hbz+17.4],.13,'#63e9ff',gl(.86));
     tb([hbx+.04,23.15,hbz-17.4],[hbx+.04,23.15,hbz+17.4],.12,'#ff9be0',gl(.86));
   }
   // --- Dreampunk DREAM LINE listening kiosk on the east edge ---
   {
     bx(102,.12,143,6.6,.24,8.4,'#5b5378',{texture:'tile',repeat:[3,4],glow:.12});
     bx(102.4,2.55,143,3.4,4.7,3.8,'#d7c7ff',{texture:'tile',repeat:[2,2],glow:.16});
     bx(102.4,5.15,143,3.8,.55,4.3,'#a9f1f4',gl(.4));
     bx(100.6,2.8,142.2,.12,2.6,1.0,'#9ff4ff',gl(.85));bx(100.6,2.8,143.8,.12,2.6,1.0,'#ffb3e2',gl(.82));
     bx(102.4,3.4,140.98,1.5,1.8,.12,'#ffe6a8',gl(.8));
     for(let i=0;i<3;i++)bl(102.4,2.0+i*.9,145.05,.24,.24,.24,['#ffb3e2','#ffe6a8','#a9ecff'][i],6,4,gl(.86));
     cy(103.4,5.9,143.6,.16,.24,1.2,6,'#7d6c98',gl(.2));
     const dx=103.4*K,dy=7.0*K,dz=143.6*K,dg=G.group(p,dx,dy,dz);dg.dynamic=true;
     const dish=qc(dg,0,0,0,1.9,.25,.4,10,'#c9b6ff',gl(.4));dish.r=[-1.0,0,-.35];
     const feed=qc(dg,0,1.0,.15,.06,.06,1.2,6,'#fff0c2',gl(.85));feed.r=[-.9,0,0];
     qb(dg,0,1.55,.2,.25,.25,.25,'#ffd0e4',7,4,gl(.9));
     dyn.dishes.push({g:dg,bx:dx,by:dy,bz:dz,phase:1.7,amp:.42});
     cy(103.6,7.3,145.2,.07,.1,4.4,6,'#7d6c98',gl(.2));
     addBeacon(103.6,9.7,145.2,'#9ff4ff',.3,.14,.28);
     for(const [x,y,z,col,sz] of [[100.2,2.8,138.9,'#ffb3e2',1.15],[100.5,5.6,141.6,'#a9ecff',.95],[100.9,4.1,146.5,'#ffe6a8',1.0]]){
       const qx0=x*K,qy0=y*K,qz0=z*K,qg=G.group(p,qx0,qy0,qz0);qg.dynamic=true;qg.tint=[1,1,1];qx(qg,0,0,0,sz,sz,sz,col,gl(.66));dyn.cubes.push({g:qg,bx:qx0,by:qy0,bz:qz0,phase:z*.3,amp:.34,spin:.3});
     }
     cy(99.9,3.1,140.6,.1,.14,3.4,6,'#6f608c');cy(99.9,3.1,145.4,.1,.14,3.4,6,'#6f608c');
     // Lit NIGHTCALL marquee on the kiosk front plus its small DREAMPUNK plate.
     bx(99.85,6.15,143,.5,4.7,9.2,'#0f0b28',{texture:'tile',repeat:[1,2],glow:.08});
     bb(99.58,6.15,143,8.8,4.4,'nightcall-marquee',-Math.PI/2);
     tb([99.5,8.42,138.5],[99.5,8.42,147.5],.1,'#ff4fb4',gl(.88));tb([99.5,3.88,138.5],[99.5,3.88,147.5],.09,'#63e9ff',gl(.84));
     addBeacon(99.5,8.7,138.45,'#ff7ad9',.4,.14,.3);addBeacon(99.5,8.7,147.55,'#63e9ff',1.9,.14,.3);
     const ss=sg(102.4,4.7,141.25,4.6,1.5,'DREAMPUNK','#281f45','#e9dcff',{glow:.88});if(ss)ss.r[1]=Math.PI;
     // Giant NIGHTCALL billboard rising over the east edge above the kiosk.
     const nbx=104.8,nbz=143,nby=15.2;
     for(const dz of [-9.4,9.4]){bx(nbx+.25,9.8,nbz+dz,.5,19.6,.5,'#2a1d52',{texture:'tile',repeat:[1,4],glow:.1});for(let ry=1.4;ry<19.2;ry+=1.8)tb([nbx+.25,ry,nbz+dz-.7],[nbx+.25,ry,nbz+dz+.7],.06,'#6f608c',gl(.12));tb([nbx+.25,0.8,nbz+dz],[nbx+.25,9.2,nbz+dz],.08,'#ff4fb4',gl(.74));}
     for(const ry of [3.4,7.2,11.0])tb([nbx+.25,ry,nbz-9.4],[nbx+.25,ry,nbz+9.4],.07,'#6f608c',gl(.14));
     bx(nbx+.42,nby,nbz,.72,12.6,24.8,'#0f0a28',{texture:'tile',repeat:[2,5],glow:.08});
     bb(nbx,nby,nbz,24,12,'nightcall-billboard',-Math.PI/2);
     for(const zz of [nbz-12.2,nbz+12.2]){tb([nbx-.08,9.2,zz],[nbx-.08,21.2,zz],.13,'#ff4fb4',gl(.88));addBeacon(nbx-.1,21.55,zz,zz<nbz?'#63e9ff':'#ff7ad9',zz<nbz?.6:2.0,.2,.38);}
     tb([nbx-.08,21.15,nbz-12.2],[nbx-.08,21.15,nbz+12.2],.12,'#63e9ff',gl(.86));
     tb([nbx-.08,9.15,nbz-12.2],[nbx-.08,9.15,nbz+12.2],.12,'#ff4fb4',gl(.88));
     // Vertical NIGHTCALL blades guide riders along the east lane from north and south.
     for(const [bz,rot,ph] of [[158.4,0,1.2],[127.6,Math.PI,2.4]]){
       cy(101.4,4.6,bz,.16,.22,9.2,6,'#6f608c');
       bx(101.4,9.2,bz,5.6,10.4,.42,'#0f0a28',{texture:'tile',repeat:[1,3],glow:.08});
       bb(101.4,9.2,bz+(rot?-.25:.25),5,10,'nightcall-blade',rot);
       addBeacon(101.4,14.75,bz,rot?'#ff7ad9':'#63e9ff',ph,.16,.32);
     }
     for(const [lx,lz,col] of [[100.9,138.2,'#ff4fb4'],[100.9,147.8,'#63e9ff']]){cy(lx,.8,lz,.09,.13,1.6,6,'#6f608c');addBeacon(lx,1.75,lz,col,lz*.17,.1,.28);}
   }
   // --- Painted murals on the inner walls of the three Venice pools ---
   {
     const cache=new Map();
     const northZ=(x,d)=>{if(d<.6)return null;for(let z=-142;z>=-226;z-=.25){if(C.bowlHeight(x,z)<=-d){const b=C.bowlAt(x,z);return b?z:null;}}return null;};
     const mp=(bowlId,x,d)=>{const key=bowlId+'|'+Math.round(x*100)+'|'+Math.round(d*100);if(cache.has(key))return cache.get(key);let out=null;const z=northZ(x,d);if(z!==null&&C.bowlAt(x,z)?.id===bowlId){const h=C.bowlHeight(x,z),e=.25,sx=(C.bowlHeight(x+e,z)-C.bowlHeight(x-e,z))/(2*e),sz=(C.bowlHeight(x,z+e)-C.bowlHeight(x,z-e))/(2*e),l=Math.hypot(sx,1,sz);out=[x-sx/l*.08,h+1/l*.08,z-sz/l*.08];}cache.set(key,out);return out;};
     const triPts=(bowlId,a,b,c,col)=>{const A=mp(bowlId,a[0],a[1]),B=mp(bowlId,b[0],b[1]),D=mp(bowlId,c[0],c[1]);if(!A||!B||!D)return 0;G.tri(p,[atArr(A),atArr(B),atArr(D)],col,{glow:.46,texture:'plain'});return 1;};
     const strip=(bowlId,x0,x1,dfn,thick,col,step)=>{const pts=[];let n=0;for(let x=x0;x<x1-1e-6;x+=step){const xb=Math.min(x1,x+step),d0a=dfn(x),d1a=d0a+thick,d0b=dfn(xb),d1b=d0b+thick,A=mp(bowlId,x,d0a),B=mp(bowlId,x,d1a),D=mp(bowlId,xb,d1b),E=mp(bowlId,xb,d0b);if(!A||!B||!D||!E)continue;pts.push(atArr(A),atArr(B),atArr(D),atArr(A),atArr(D),atArr(E));n+=2;}if(pts.length)G.tri(p,pts,col,{glow:.36,texture:'plain'});return n;};
     const ringD=(bowlId,cx,cy,r0,r1,col,seg)=>{let n=0;for(let k=0;k<seg;k++){const a0=k/seg*TAU2,a1=(k+1)/seg*TAU2;const A=[cx+Math.cos(a0)*r0,cy+Math.sin(a0)*r0],B=[cx+Math.cos(a0)*r1,cy+Math.sin(a0)*r1],D=[cx+Math.cos(a1)*r1,cy+Math.sin(a1)*r1],E=[cx+Math.cos(a1)*r0,cy+Math.sin(a1)*r0];n+=triPts(bowlId,A,B,D,col)+triPts(bowlId,A,D,E,col);}return n;};
     const discD=(bowlId,cx,cy,r,col,seg)=>{let n=0;for(let k=0;k<seg;k++){const a0=k/seg*TAU2,a1=(k+1)/seg*TAU2;n+=triPts(bowlId,[cx,cy],[cx+Math.cos(a0)*r,cy+Math.sin(a0)*r],[cx+Math.cos(a1)*r,cy+Math.sin(a1)*r],col);}return n;};
     // Main pool: retro sunburst over three wavy pastel tide bands.
     {
       let n=0;const waves=[['#ffb7df',6.35,.45],['#ffe6a8',7.0,.45],['#a9f2ee',7.65,.45]];
       waves.forEach(([col,base,th],i)=>{n+=strip('main',-68,-36,x=>base+.24*Math.sin(x*.21+i*.9),th,col,1.25);});
       const scx=-54,scy=3.6;
       n+=discD('main',scx,scy,.95,'#fff2c2',18);n+=ringD('main',scx,scy,1.2,1.45,'#ffb7df',20);
       for(let k=0;k<10;k++){const a=k/10*TAU2,w=.1;n+=triPts('main',[scx+Math.cos(a-w)*1.7,scy+Math.sin(a-w)*1.7],[scx+Math.cos(a)*2.55,scy+Math.sin(a)*2.55],[scx+Math.cos(a+w)*1.7,scy+Math.sin(a+w)*1.7],'#ffe6a8');}
       for(const [sx,sy] of [[-67,2.9],[-63,4.9],[-41,2.9],[-40,5.3]])n+=ringD('main',sx,sy,.22,.36,'#fff7fb',6);
       dyn.murals.push({id:'main-sunset-tide',bowl:'main',tris:n,probe:mp('main',-54,3.6)});
     }
     // Clover pool: three signalwave zigzag chevrons.
     {
       let n=0;const cols=['#a9f2ee','#ffd0e4','#d5b8ff'];
       cols.forEach((col,i)=>{const base=2.55+i*.72;n+=strip('clover',14,38,x=>base+.72*Math.abs((((x-14)*.118+i*.33)%2+2)%2-1),.38,col,.9);});
       dyn.murals.push({id:'clover-signal-chevrons',bowl:'clover',tris:n,probe:mp('clover',26,2.9)});
     }
     // Square pool: five pastel equalizer signal bars.
     {
       let n=0;const cols=['#ffd0e4','#ffe6a8','#b8f6d9','#a9ecff','#d5b8ff'],tops=[3.5,4.8,3.2,4.5,3.9];
       cols.forEach((col,i)=>{const x0=64.4+i*4.15;n+=strip('square',x0,x0+2.35,()=>2.15,tops[i]-2.15,col,.78);});
       dyn.murals.push({id:'square-signal-bars',bowl:'square',tris:n,probe:mp('square',70,2.15)});
     }
   }
   // --- Low-poly dolphin pod leaping all around the park ---
   const hash=(a,b,c=0)=>{let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647);n=(n^(n>>>13))>>>0;n=Math.imul(n,1274126177)>>>0;return ((n^(n>>>16))>>>0)/4294967296;};
   const PINK_RATE=.06,PINK_TINT=[2.1,.5,1.2],WHITE_TINT=[1,1,1];
   {
     // Faceted low-poly dolphin after the reference: slate back, pale belly,
     // swept dorsal fin, pectoral fins, swept V flukes, beak line and eye.
     const buildDolphin=()=>{
       const outer=G.group(p,0,0,0);outer.dynamic=true;outer.tint=[1,1,1];
       const pose=G.group(outer);pose.dynamic=true;
       const body=G.group(pose);body.dynamic=true;body.tint=[1,1,1];
       const V=(x,y,z)=>[x*K,y*K,z*K],hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
       const verts=[],cols=[];
       const tri3=(a,b,c,col)=>{const rgb=hx(col);verts.push(V(...a),V(...b),V(...c));cols.push(rgb,rgb,rgb);};
       const pick=(pool,i,k,s=0)=>pool[(i*5+k*3+s)%pool.length];
       const facets=[
         ['#3d526b','#455c76','#4e6782'],['#526b84','#5f7891','#6b859d'],['#748ca0','#8299ac','#91a6b7'],['#b2c9d2','#9fbcc7','#8eb0bc'],
         ['#dbe5e8','#e7eef0','#cfdfe4'],['#b2c9d2','#9dbac5','#8eb0bc'],['#6b859d','#7b93a8','#889fb1'],['#3d526b','#486078','#526b84']
       ];
       const shapes=[
         {z:-4.62,y:-.04,rx:.09,ry:.08},{z:-4.22,y:-.02,rx:.28,ry:.21},{z:-3.72,y:.06,rx:.52,ry:.42},
         {z:-3.10,y:.14,rx:.80,ry:.72},{z:-2.20,y:.24,rx:1.00,ry:.96},{z:-1.00,y:.34,rx:1.12,ry:1.10},
         {z:.35,y:.26,rx:1.04,ry:1.06},{z:1.60,y:.04,rx:.74,ry:.82},{z:2.60,y:-.22,rx:.46,ry:.54},{z:3.35,y:-.40,rx:.28,ry:.35},{z:3.90,y:-.50,rx:.15,ry:.20}
       ];
       const rings=shapes.map(s=>{const pts=[];for(let k=0;k<8;k++){const a=k*Math.PI/4;pts.push([s.rx*Math.sin(a),s.y+s.ry*Math.cos(a),s.z]);}return pts;});
       for(let i=0;i<rings.length-1;i++)for(let k=0;k<8;k++){
         const lower=(k===3||k===5),rear=i>=6;
         const pool=rear&&lower?['#5f909d','#6da2ab','#7bb0b6']:rear&&(k===2||k===6)?['#708d9d','#7e9cac','#8daaba']:facets[k];
         const A=rings[i][k],B=rings[i][(k+1)%8],C=rings[i+1][(k+1)%8],D=rings[i+1][k];
         tri3(A,B,C,pick(pool,i,k));tri3(A,C,D,pick(pool,i,k+3));
       }
       const nose=[0,-.045,-4.86],tailCap=[0,-.52,4.02];
       for(let k=0;k<8;k++){
         tri3(nose,rings[0][(k+1)%8],rings[0][k],pick(['#7d93a5','#8ea2b2','#6d8498'],k,0));
         tri3(tailCap,rings[rings.length-1][k],rings[rings.length-1][(k+1)%8],pick(['#48617a','#3d5269','#526b84'],k,1));
       }
       // Dorsal fin, two shaded faces with a curved swept tip.
       const df=[[-0.90,1.34],[-0.42,1.95],[1.05,2.50],[0.72,1.92],[0.82,1.22]];
       for(const sx of [-.08,.08]){
         const c=sx<0?['#2b3f55','#354c64','#3f5872']:['#344b63','#3f5871','#496581'],pt=i=>[sx,df[i][1],df[i][0]];
         tri3(pt(0),pt(1),pt(2),c[0]);tri3(pt(0),pt(2),pt(4),c[1]);tri3(pt(2),pt(3),pt(4),c[2]);
       }
       // Pectoral fins on both flanks.
       for(const sgx of [-1,1]){
         const b=[[1.02,-.12,-1.46],[1.62,-.68,-.86],[2.28,-1.62,-.02],[1.08,-.62,-.34]];
         for(const off of [-.055,.055]){
           const pt=i=>[sgx*(b[i][0]+off),b[i][1],b[i][2]],c=off<0?['#2b3f55','#3b536b']:['#3a526b','#4b6680'];
           tri3(pt(0),pt(1),pt(2),c[0]);tri3(pt(0),pt(2),pt(3),c[1]);
         }
       }
       // Horizontal flukes, top facets lighter than the trailing underside.
       {
         const cf=[0,-.40,3.42],ll=[-.92,-.50,3.84],lt=[-2.40,-1.35,4.72],lb=[-.62,-.62,4.38],nt=[0,-.52,4.18],rb=[.62,-.62,4.38],rt=[2.40,-1.35,4.72],rl=[.92,-.50,3.84];
         const topL=['#3d556e','#48627c','#55718b'],topR=['#45607a','#506c86','#5d7993'];
         tri3(cf,ll,lt,topL[0]);tri3(cf,lt,lb,topL[1]);tri3(cf,lb,nt,topL[2]);
         tri3(cf,nt,rb,topR[0]);tri3(cf,rb,rt,topR[1]);tri3(cf,rt,rl,topR[2]);
         const dn=a=>[a[0],a[1]-.13,a[2]],bot=['#283a50','#31465d','#3a5169'];
         tri3(dn(cf),dn(ll),dn(lt),bot[0]);tri3(dn(cf),dn(lt),dn(lb),bot[1]);tri3(dn(cf),dn(lb),dn(nt),bot[2]);
         tri3(dn(cf),dn(nt),dn(rb),bot[0]);tri3(dn(cf),dn(rb),dn(rt),bot[1]);tri3(dn(cf),dn(rt),dn(rl),bot[2]);
       }
       // Beak line, eye and glint, blowhole.
       for(const sgx of [-1,1]){
         tri3([sgx*.27,-.07,-4.34],[sgx*.57,-.125,-3.64],[sgx*.52,-.19,-3.60],'#2f4256');
         tri3([sgx*.27,-.07,-4.34],[sgx*.52,-.19,-3.60],[sgx*.23,-.135,-4.33],'#374c61');
         const e0=[sgx*.77,.30,-3.06],e1=[sgx*.82,.39,-2.96],e2=[sgx*.90,.32,-2.80],e3=[sgx*.85,.23,-2.90];
         tri3(e0,e1,e2,'#1b2838');tri3(e0,e2,e3,'#223447');
         tri3([sgx*.83,.36,-2.98],[sgx*.85,.39,-2.93],[sgx*.82,.34,-2.92],'#eef8fa');
       }
       tri3([-.09,1.00,-2.50],[0,1.04,-2.58],[.09,1.00,-2.50],'#2c3f55');
       tri3([-.09,1.00,-2.50],[.09,1.00,-2.50],[0,1.02,-2.42],'#2c3f55');
       G.tri(body,verts,'#ffffff',{vertexColors:cols,glow:.17,texture:'plain'});
       return {outer,pose,body,tris:verts.length/3};
     };
     const buildSplash=(i,kind)=>{
       const g=G.group(p,0,0,0);g.dynamic=true;g.tint=[1,1,1];
       for(let j=0;j<8;j++){const a=j/8*TAU2,rr=1.25+.22*Math.sin(j*2.1+i);qb(g,Math.cos(a)*rr,(.12+.18*(j%2)),Math.sin(a)*rr,.34+.08*(j%3),.3,.34+.08*(j%3),['#fff7fb','#c8f7ff','#ffd9f0'][(j+i+kind)%3],6,4,gl(.82));}
       qb(g,0,.45,0,.45,.8,.45,'#fff7fb',7,4,gl(.86));qb(g,-.6,.25,.4,.3,.34,.3,'#c8f7ff',6,3,gl(.8));
       return g;
     };
     // [x, z, heading deg, travel, apex height above deck, size] spread over
     // every park district. Launch and landing surface heights come from
     // C.terrain (pool floors can be negative); apex is the mid-arc height above
     // deck level y = 0, so both the body and foam sit on real surfaces.
     const sites=[
       [-28,150,20,26,8.5,1.12],[26,132,165,24,7.5,1.0],[58,122,55,24,8.2,1.08],[-64,172,10,28,9.0,1.15],[-30,272,75,22,7.8,1.02],
       [-76,72,70,24,8.0,1.05],[-22,62,5,30,9.5,1.15],[72,82,100,24,8.6,1.06],[20,8,160,26,8.2,1.08],[-64,-20,35,28,8.4,1.1],
       [62,-22,200,26,8.0,1.04],[34,-108,235,24,7.6,1.0],[-84,-144,15,30,10.5,1.2],[-58,-188,20,34,11.5,1.26],[24,-190,155,24,12.5,1.18],
       [75,-195,200,22,12.0,1.16],[-18,-232,10,30,9.0,1.1],[4,-252,65,30,9.0,1.12],[28,-298,190,30,11.0,1.1],[-6,-352,10,32,10.5,1.15],
       [-88,-420,45,26,11.0,1.18],[66,-330,155,30,9.4,1.12],[-56,-462,15,32,8.0,1.12],[48,-476,195,30,8.6,1.14],[-24,-506,10,34,9.5,1.15]
     ];
     sites.forEach(([x,z,deg,travel,apex,size],i)=>{
       const {outer,pose,body,tris}=buildDolphin(),rad=deg*Math.PI/180,dx=Math.cos(rad),dz=Math.sin(rad);
       const landX=x+dx*travel,landZ=z+dz*travel,startY=C.terrain(x,z).height,landY=C.terrain(landX,landZ).height,peak=apex-(startY+landY)/2;
       const jumpDur=Math.min(2.15,1.32+peak*.032+travel*.008+hash(i,4,0)*.25);
       const cycle=25+hash(i,1,0)*19,jumps=[];let at=.3+hash(i,2,0)*4.6;
       while(at+jumpDur<cycle-.4){jumps.push(at);at+=jumpDur+2.4+hash(i,10+jumps.length,0)*5.2;}
       if(!jumps.length)jumps.push(0);
       const phase=hash(i,3,0)*cycle;
       const spIn={g:buildSplash(i,0),bx:x*K,by:startY*K+.03,bz:z*K,kind:'takeoff',size,d:null},
             spOut={g:buildSplash(i,1),bx:landX*K,by:landY*K+.03,bz:landZ*K,kind:'landing',size,d:null};
       const d={idx:i,x,z,dx,dz,travel,peak,apex,startY,landY,size,jumpDur,cycle,jumps,phase,outer,pose,body,tris,splashIn:spIn,splashOut:spOut,pink:false,u:null};
       spIn.d=spOut.d=d;dyn.splashes.push(spIn,spOut);dyn.dolphins.push(d);
     });
   }
   const poseDolphin=(d,u)=>{
     const a=Math.sin(Math.PI*u),pitch=Math.atan2(d.peak*Math.PI*Math.cos(Math.PI*u),d.travel),along=d.travel*u,side=Math.sin(Math.PI*u)*Math.cos(Math.PI*u)*1.6*d.size;
     const x=d.x+d.dx*along-d.dz*side,z=d.z+d.dz*along+d.dx*side,emerge=Math.min(1,Math.sin(Math.PI*u)*4+.12),sc=d.size*1.06*emerge,y=d.startY+(d.landY-d.startY)*u+d.peak*a;
     d.outer.p=[x*K,y*K,z*K];d.outer.r=[0,Math.atan2(-d.dx,-d.dz),0];d.outer.s=[sc,sc,sc];d.pose.r=[pitch,0,.06*Math.sin(u*Math.PI*2)];
   };
   function animate(t,still,mood){
     const m=mood||{grow:1,swirl:0,hue:0},open=clamp((m.grow??1)-1,0,1.4),hue=m.hue||0;
     dyn.beacons.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.s=[1,1,1];if(g.tint)g.tint=[1,1,1];return;}g.p=[d.bx,d.by+Math.sin(t*1.6+d.phase)*d.amp*K,d.bz];const sc=1+.14*Math.sin(t*2.3+d.phase)+open*.12;g.s=[sc,sc,sc];});
     dyn.halos.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.r=[0,0,0];g.s=[1,1,1];if(d.tint)g.tint=[1,1,1];return;}
       const h=hue*.28+t*.09+d.phase;if(d.tint)g.tint=[.92+.16*Math.cos(h),.92+.16*Math.cos(h-2.0944),.92+.16*Math.cos(h-4.18879)];
       g.p=[d.bx,d.by+Math.sin(t*1.05+d.phase)*d.amp*K,d.bz];const sc=1+.07*Math.sin(t*1.4+d.phase)+open*.06;g.s=[sc,1,sc];g.r=[0,t*.18+d.phase,0];});
     dyn.bars.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];return;}g.p=[d.bx,d.by+Math.sin(t*2.1+d.phase)*d.amp,d.bz+Math.sin(t*1.3+d.phase)*d.amp*.45];});
     dyn.clouds.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.s=[1,1,1];return;}g.p=[d.bx+Math.sin(t*.5+d.phase)*d.amp*.5*K,d.by+Math.sin(t*1.1+d.phase)*d.amp*K,d.bz];const sc=1+.04*Math.sin(t*.8+d.phase);g.s=[sc,sc,sc];});
     dyn.dishes.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.r=[0,0,0];return;}g.p=[d.bx,d.by+Math.sin(t*.9+d.phase)*.06*K,d.bz];g.r=[0,d.amp*Math.sin(t*.45+d.phase)+d.amp*.35,t*.03];});
     dyn.cubes.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.r=[0,0,0];if(g.tint)g.tint=[1,1,1];return;}g.p=[d.bx+Math.sin(t*.6+d.phase)*.25*K,d.by+Math.sin(t*1.25+d.phase)*d.amp*K,d.bz];g.r=[.25*Math.sin(t*.7+d.phase),t*d.spin+d.phase,.18*Math.cos(t*.6+d.phase)];const h=hue*.25+t*.16+d.phase;if(g.tint)g.tint=[.9+.18*Math.cos(h),.9+.18*Math.cos(h-2.0944),.9+.18*Math.cos(h-4.18879)];});
     dyn.dolphins.forEach((d,i)=>{
       if(still){d.u=.46;d.pink=false;d.body.tint=[1,1,1];d.splashIn.g.tint=[1,1,1];d.splashOut.g.tint=[1,1,1];poseDolphin(d,.46);return;}
       const tt=t+d.phase,cyc=((tt%d.cycle)+d.cycle)%d.cycle,cycIdx=Math.floor(tt/d.cycle);
       let u=null,leap=-1;
       for(let j=0;j<d.jumps.length;j++){if(cyc>=d.jumps[j]&&cyc<d.jumps[j]+d.jumpDur){u=(cyc-d.jumps[j])/d.jumpDur;leap=j;break;}}
       d.u=u;d.pink=false;
       if(u!==null){
         d.pink=hash(d.idx,cycIdx*97+leap+3,11)<PINK_RATE;
         const tint=d.pink?PINK_TINT:WHITE_TINT;d.body.tint=[...tint];d.splashIn.g.tint=[...tint];d.splashOut.g.tint=[...tint];
         poseDolphin(d,u);
       }else{
         d.body.tint=[1,1,1];d.splashIn.g.tint=[1,1,1];d.splashOut.g.tint=[1,1,1];
         d.outer.p=[d.x*K,(d.startY-2.2)*K,d.z*K];d.outer.s=[0,0,0];
       }
     });
     dyn.splashes.forEach((sp,i)=>{
       if(still){sp.g.p=[sp.bx,sp.by,sp.bz];sp.g.s=[.82*sp.size,.55*sp.size,.82*sp.size];sp.g.r=[0,0,0];return;}
       const u=sp.d.u;let k=-1;
       if(u!==null){if(sp.kind==='takeoff'&&u<.26)k=u/.26;else if(sp.kind==='landing'&&u>.74)k=(u-.74)/.26;}
       if(k>=0){const sc=sp.size*(.42+1.25*k)*Math.sqrt(1-k);sp.g.p=[sp.bx,sp.by+.12*k*K,sp.bz];sp.g.s=[sc,sc*.72,sc];sp.g.r=[0,k*.6+i*.7,0];}
       else{sp.g.s=[0,0,0];sp.g.p=[sp.bx,sp.by,sp.bz];}
     });
   }
   return {dyn,animate,towers:dyn.towers.length,palms:dyn.palms,murals:dyn.murals.length};
 }
 function buildCourse(G,p){
   // Full original HBL domain plus the new south bowl plaza, projected 1.5x larger.
   // The scaled wrapper enlarges every park mesh; the rider, board and camera keep
   // their size, and physics stays in course units with the same metadata.
   const park=G.group(p);park.s=[1.5,1.5,1.5];p=park;
   const minX=-C.bounds.x,maxX=C.bounds.x,z0=C.bounds.z0,z1=C.bounds.z1;
   // Water stays outside the south bowl plaza: the pools go deeper than the sea surface.
   const water=G.group(p);water.dynamic=true;water.coastGround=0;
   const coreZ0=C.coreZ0,wx=maxX*SCALE,wz0=z0*SCALE,wzc=coreZ0*SCALE,wMid=(z0+z1)*SCALE/2,wNorth=wMid+135,wSouth=wMid-135;
   const waterBox=(x,z,w,d)=>G.box(water,x,-1,z,w,.13,d,'#555680',{texture:'water',repeat:[35,35],glow:.12});
   waterBox(0,(wzc+wNorth)/2,260,wNorth-wzc);waterBox(0,(wSouth+wz0)/2,260,wz0-wSouth);
   for(const sg of [-1,1])waterBox((sg*wx+sg*130)/2,(wz0+wzc)/2,130-wx,wzc-wz0);
   G.box(p,0,19,(z0+z1)*SCALE/2,340,100,340,'#77759e',{texture:'sky'});
   const horizon=z1*SCALE+37,bigMoon=G.group(p,-24,19,horizon),smallMoon=G.group(p,-12,25,horizon-4);
   bigMoon.dynamic=true;smallMoon.dynamic=true;
   G.ball(bigMoon,0,0,0,4.6,4.6,4.6,'#ffecd4',20,12,glow(.95));G.ball(smallMoon,0,0,0,1.85,1.85,1.85,'#b7e2e5',16,9,glow(.9));
   const wrapper=1.5,skyMoons=[
     {node:bigMoon,x:-24*wrapper,y:19*wrapper,z:horizon*wrapper,r:4.6*wrapper,baseS:1,weight:1,spin:1,hueRate:1,hue0:0,scale:1},
     {node:smallMoon,x:-12*wrapper,y:25*wrapper,z:(horizon-4)*wrapper,r:1.85*wrapper,baseS:1,weight:.72,spin:-1.45,hueRate:-1.35,hue0:.33,scale:1}
   ];
   for(let i=0;i<12;i++){const x=-46+i*8.4,z=z1*SCALE+13+Math.sin(i*2.3)*4,h=3.8+2.5*(.5+.5*Math.sin(i*1.7));G.box(p,x,h/2-.6,z,2.1,h,2.3,'#60536f');G.box(p,x,h-.5,z,2.3,.16,2.5,i%3===0?'#d7bffa':'#a5e1dc',glow(.55));}

   // Old course slab sits just under the deck. The south plaza is a deep pier block:
   // its floor slab is 0.15 units below the deepest pool floor, with outer skirts.
   const foundation=G.group(p);foundation.dynamic=true;foundation.coastGround=1;
   G.box(foundation,0,-.40,(coreZ0+z1)*SCALE/2,(maxX-minX)*SCALE,.78,(z1-coreZ0)*SCALE,'#36334a',{texture:'metal',repeat:[16,28]});
   const deepTop=-17.35,deepBottom=-19.75,mx=(maxX-minX)*SCALE,mzc=(coreZ0-z0)*SCALE,mz=(z0+coreZ0)*SCALE/2;
   G.box(foundation,0,(deepTop+deepBottom)/2*SCALE,mz,mx,(deepTop-deepBottom)*SCALE,mzc,'#36334a',{texture:'metal',repeat:[16,8]});
   for(const sg of [-1,1])G.box(foundation,sg*maxX*SCALE,deepTop/2*SCALE,mz,.22,-deepTop*SCALE,mzc,'#2e2b41',{texture:'metal',repeat:[1,6]});
   G.box(foundation,0,deepTop/2*SCALE,z0*SCALE,mx+.22,-deepTop*SCALE,.22,'#2e2b41',{texture:'metal',repeat:[16,1]});
   const ground=G.group(p);ground.dynamic=true;ground.coastGround=2;
   const colors=['#62566f','#6e5c79','#786080','#56747a','#70566f','#67738c','#887483'];
   const b=colors.map(()=>[]),step=3;
   const pt=(x,z)=>vec([x,C.hill(x,z).height,z]);
   for(let x=minX;x<maxX;x+=step)for(let z=coreZ0;z<z1;z+=step){
     const X=Math.min(maxX,x+step),Z=Math.min(z1,z+step),xx=(x+X)/2;
     let k=xx>=-24&&xx<-12?3:xx>=12&&xx<24?4:xx>=-61&&xx<=-53?5:C.hill(xx,(z+Z)/2).height>.2?6:((Math.floor((x-minX)/12)+Math.floor((z-z0)/12))%3);
     const A=pt(x,z),B=pt(x,Z),E=pt(X,Z),Q=pt(X,z);b[k].push(A,B,E,A,E,Q);
   }
   b.forEach((pts,i)=>pts.length&&G.tri(ground,pts,colors[i],{texture:'pavers',repeat:[2,2]}));
   // South plaza (Venice bowls): a finer 1.5-unit grid carries the in-ground pools.
   // Pool colours run from pale concrete at the rim to blue-grey on the deep floors.
   const fine=1.5,deck=colors.map(()=>[]),poolPts=[],poolCols=[];
   const depthStop=[[-17.2,[.22,.30,.49]],[-8.6,[.33,.43,.63]],[-4.0,[.48,.57,.73]],[-1.6,[.65,.70,.82]],[0,[.86,.83,.90]]];
   const poolColor=h=>{if(h>=0)return depthStop[3][1];if(h<=depthStop[0][0])return depthStop[0][1];for(let i=0;i<depthStop.length-1;i++){const a=depthStop[i],c=depthStop[i+1];if(h>=a[0]&&h<=c[0]){const t=(h-a[0])/(c[0]-a[0]);return [0,1,2].map(j=>a[1][j]+(c[1][j]-a[1][j])*t);}}return depthStop[0][1];};
   const poolPt=(x,z,h)=>[x*SCALE,h*SCALE,z*SCALE];
   for(let x=minX;x<maxX;x+=fine)for(let z=z0;z<coreZ0;){const zs=z<-238?2.4:fine,Z=Math.min(coreZ0,z+zs);
     const X=Math.min(maxX,x+fine);
     const ha=C.terrain(x,z).height,hb=C.terrain(x,Z).height,he=C.terrain(X,Z).height,hq=C.terrain(X,z).height;
     const A=poolPt(x,z,ha),B=poolPt(x,Z,hb),E=poolPt(X,Z,he),Q=poolPt(X,z,hq);
     if(Math.min(ha,hb,he,hq)<-.004){poolPts.push(A,B,E,A,E,Q);poolCols.push(poolColor(ha),poolColor(hb),poolColor(he),poolColor(ha),poolColor(he),poolColor(hq));}
     else {const k=(Math.floor((x-minX)/12)+Math.floor((z-z0)/12))%3;deck[k].push(A,B,E,A,E,Q);}z+=zs;
   }
   deck.forEach((pts,i)=>pts.length&&G.tri(ground,pts,colors[i],{texture:'pavers',repeat:[2,2]}));
   if(poolPts.length)G.tri(ground,poolPts,'#ffffff',{vertexColors:poolCols,texture:'plain'});
   // Lane center dashes and boundary guide rails, outside the active physics geometry.
   for(const x of [-57,-18,18,0])for(let z=z0+4;z<z1;z+=12){if(C.terrain(x,z).height>.15||C.terrain(x,z).height<-.02||C.ramps.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0-2&&z<=r.z1+2))continue;G.box(p,x*SCALE,.012,z*SCALE,.047,.012,1.28,x===-18?'#a5e8da':x===18?'#e6a6d9':'#c1aac7',glow(.25));}
   for(const x of [minX,maxX]){
     G.box(p,x*SCALE,.08,(z0+z1)*SCALE/2,.11,.16,(z1-z0)*SCALE,'#c4a4c4',glow(.35));
     for(let z=z0+3;z<z1;z+=18){G.cylinder(p,x*SCALE,.45,z*SCALE,.06,.085,.9,6,'#53465e');G.ball(p,x*SCALE,.92,z*SCALE,.13,.10,.13,'#eac7ff',6,3,glow(.8));}
   }
   for(const z of [z0,z1])G.box(p,0,.08,z*SCALE,(maxX-minX)*SCALE,.16,.11,'#c4a4c4',glow(.35));
   G.box(p,0,.52,-132.5*SCALE,.06,1.04,.06,'#6a5b7e');G.sign?.(p,0,1.04,-132.5*SCALE,.95,.28,'VENICE\nBOWLS','#332c49','#c6ffe7',{glow:.6});
   for(const r of C.ramps){
     const A=vec([r.x0,.018,r.z0]),B=vec([r.x1,.018,r.z0]),E=vec([r.x1,r.height,r.z1]),Q=vec([r.x0,r.height,r.z1]),L=vec([r.x0,0,r.z1]),R=vec([r.x1,0,r.z1]);
     triQuad(G,p,A,Q,E,B,'#b79abb',{texture:'metal',repeat:[2,4]});triQuad(G,p,L,Q,E,R,'#5e496a');
     G.tri(p,[A,L,Q,B,E,R],'#5e496a');beam(G,p,Q,E,.038,'#ffe0a7',glow(.95));
     for(let i=1;i<5;i++){let t=1-i/8;beam(G,p,[A[0],A[1]+(Q[1]-A[1])*t+.015,A[2]+(Q[2]-A[2])*t],[B[0],B[1]+(E[1]-B[1])*t+.015,B[2]+(E[2]-B[2])*t],.012,'#d7beea',glow(.3));}
   }
   for(const r of C.roofs){
     const x=(r.x0+r.x1)/2*SCALE,z=(r.z0+r.z1)/2*SCALE,w=(r.x1-r.x0)*SCALE,d=(r.z1-r.z0)*SCALE,h=r.height*SCALE;
     G.box(p,x,h-.12,z,w,.24,d,'#927b9d',{texture:'metal',repeat:[3,5]});G.box(p,x,h-.22,z,w+.08,.08,d+.08,r.hidden?'#bc9be6':'#d8b8cb',glow(.38));
     for(const a of [r.x0+.7,r.x1-.7])for(let c=r.z0+2;c<r.z1;c+=13)G.box(p,a*SCALE,h/2-.15,c*SCALE,.20,h-.25,.20,'#51495d');
     if(!r.hidden){const plaque=G.sign?.(p,x,h+.22,r.z0*SCALE-.045,Math.min(w,2.75),.40,r.name.toUpperCase(),'#494157','#ffe1ef',{glow:.3});if(plaque)plaque.r[1]=Math.PI;}
   }
   for(const r of C.pads){const x=(r.x0+r.x1)*SCALE/2,z=(r.z0+r.z1)*SCALE/2,y=(r.y||0)*SCALE+.016,w=(r.x1-r.x0)*SCALE,d=(r.z1-r.z0)*SCALE;
     G.box(p,x,y,z,w,.018,d,'#b49b78',glow(.18));for(let i=0;i<3;i++){const a=(i+1)/4;G.box(p,x,y+.014,z-d/2+d*a,w*.9,.015,.038,'#fff0b4',glow(.75));}}
   for(const w of C.walls){
     const pt=(a,z)=>vec([w.x0+(w.side||1)*w.radius*Math.sin(a),w.radius*(1-Math.cos(a)),z]);
     for(let i=0;i<16;i++){const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
       for(let z=w.z0;z<w.z1;z+=7){const v=Math.min(w.z1,z+7);triQuad(G,p,pt(a,z),pt(b,z),pt(b,v),pt(a,v),i%2?'#6e8e9c':'#5c788c',{texture:'metal',repeat:[1,2]});}
       beam(G,p,pt(a,w.z0),pt(a,w.z1),.014,'#9ff1e2',glow(.65));
     }
     const A=pt(Math.PI/2,w.z0),B=pt(Math.PI/2,w.z1),Q=A.map((v,j)=>j===1?v+w.verticalHeight*SCALE:v),R=B.map((v,j)=>j===1?v+w.verticalHeight*SCALE:v);
     triQuad(G,p,A,B,R,Q,'#68798f',{texture:'metal',repeat:[4,2]});beam(G,p,Q,R,.037,'#bdf8e8',glow(.85));
   }
   for(const r of C.rails){for(let j=1;j<r.points.length;j++){
     const a=vec(r.points[j-1]),b=vec(r.points[j]);beam(G,p,a,b,.037,'#65566d');beam(G,p,a.map((v,i)=>i===1?v+.015:v),b.map((v,i)=>i===1?v+.015:v),.017,r.color,glow(.95));
     if(j%4===1&&r.id!=='overlook-link'){const src=r.points[j-1],gy=C.terrain(src[0],src[2]).height;if(gy>-.35){const ph=(src[1]-gy)*SCALE;G.box(p,src[0]*SCALE,(gy+src[1])/2*SCALE,src[2]*SCALE,.08,Math.max(.02,ph),.08,'#615368');}}
   }}
   const rivFX=decorateRiviera(G,p),heightFX=decorateHeights(G,p),dreamFX=decorateDreams(G,p);
   return {skyMoons,riviera:rivFX,heights:heightFX,dreams:dreamFX,animate(t,still,storm,wet,mood){poseSkyMoons(skyMoons,t,still,mood);rivFX.animate(t,still,mood);heightFX.animate(t,still,mood);dreamFX.animate(t,still,mood);}};
 }
 function create(G,root,state,{quay=false}={}){
   const S=quay?SCALE:PARK_SCALE;
   const id=valid(state.mobility?.board)?state.mobility.board:'moonmilk',profile=profiles[id],p=params(id);
   let route=state.mobility?.route||profile.route,sim,heading=0,lastDir=1,clock=0,notice='',noticeUntil=0,attached=null;
  const guides=quay?[]:bowlGuides(p.gravity,p.hoverHeight);
   const base=G.group(root);base.dynamic=true;const tilt=G.group(base);tilt.dynamic=true;
   const pivot=G.group(tilt);pivot.dynamic=true;const shell=board(G,pivot,id,'low');shell.s=[.47,.47,.47];
   // Chromatic wake from the RC1B ride lab: layered hue-shifted ribbon and magnetic sparks.
   // It draws on a 2D overlay over the world canvas with the same camera; physics is unchanged.
   // Lab Cinematic & audio: wake 130%, trail persistence 1.80 s, magnetic sparks 140%.
   const FX={intensity:1.3,length:1.8,sparks:1.4};
   let wake=[],sparks=[],lastWake=-100,spawnAcc=0,seed=9137,rumble=0,boostPulse=0,impactPulse=0;
   let plasma=[],plasmaAcc=0,dustAcc=0,luxSparkAcc=0;const stars=quay?[]:bowlStars();
   let trickTitle=null,titleSerial=0;
   const TITLE_FONT='"Angel Gothic","UnifrakturCook","Old English Text MT","Blackletter",serif';
   if(typeof document!=='undefined'&&document.fonts?.load){try{document.fonts.load('700 96px "Angel Gothic"').catch(()=>{});}catch{}}
   let dive={key:null,target:null,alpha:0,align:0,back:0,lat:99,ready:false};
   const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   function clearFX(){wake=[];sparks=[];lastWake=-100;spawnAcc=0;rumble=0;boostPulse=0;impactPulse=0;plasma=[];plasmaAcc=0;dustAcc=0;luxSparkAcc=0;trickTitle=null;dive={key:null,target:null,alpha:0,align:0,back:0,lat:99,ready:false};}
   // Chrome marquee title for Moonloop, Halo spin and Luxury Combo.
   // Each lowercase glyph is its own thin, round-edged 3D chrome object with a
   // high metallic reflect that passes to the next letter; no outline, no caption.
   // Every long sparkle ray shares one fixed diagonal direction.
   const TITLE_RAY_ANGLE=-Math.PI/4;
   const TITLE_TRACK=.44,TITLE_THIN=.060,TITLE_PUFF=.020,TITLE_NARROW=.88,TITLE_SPIN_TIME=2.4,TITLE_SPIN_TURN=1.3;
   const TITLE_EM=150,TITLE_CW=Math.round(TITLE_EM*2),TITLE_CH=Math.round(TITLE_EM*2),TITLE_BX=TITLE_CW/2,TITLE_BY=Math.round(TITLE_EM*1.28);
   const TITLE_PALETTES={
     moon:{glow:'rgba(126,180,246,.95)',glowSoft:'rgba(152,194,246,.5)',rim:'rgba(248,252,255,.82)',rimSoft:'rgba(168,198,238,.6)',sparkGlow:'rgba(132,184,244,.92)',wash:'rgba(214,230,252,',tone:[[210,42,92],[224,34,90],[264,28,88],[46,32,89],[0,0,96]],
       face:[[0,'#f7fbff'],[.14,'#e7effa'],[.15,'#c7d7ec'],[.34,'#a9bfdc'],[.35,'#dde8f7'],[.52,'#fdfeff'],[.53,'#829ec7'],[.70,'#4f6d9d'],[.71,'#6c8ab7'],[.86,'#c3d6ee'],[1,'#f3f8ff']],
       extrude:['#e4eefb','#b5c8e2','#7f9bc4','#56739f','#36507d','#223558']},
     halo:{glow:'rgba(164,176,246,.95)',glowSoft:'rgba(190,186,246,.5)',rim:'rgba(252,250,255,.84)',rimSoft:'rgba(190,186,238,.6)',sparkGlow:'rgba(170,166,242,.92)',wash:'rgba(226,224,252,',tone:[[220,36,92],[268,30,90],[46,38,90],[200,34,90],[0,0,96]],
       face:[[0,'#faf9ff'],[.15,'#e9e9f8'],[.16,'#cbcde8'],[.36,'#aeb2d8'],[.37,'#e2e1f5'],[.53,'#fefcff'],[.54,'#8586bd'],[.71,'#55588f'],[.72,'#7477ad'],[.87,'#cfcdea'],[1,'#f8f5ff']],
       extrude:['#eceafb','#c2bfe2','#8f8dc4','#62619f','#41427d','#292a58']},
     luxury:{glow:'rgba(206,188,244,.95)',glowSoft:'rgba(222,206,248,.5)',rim:'rgba(255,252,250,.86)',rimSoft:'rgba(216,204,238,.62)',sparkGlow:'rgba(212,194,246,.92)',wash:'rgba(232,224,250,',tone:[[214,32,93],[274,28,91],[44,42,90],[188,30,90],[0,0,96]],
       face:[[0,'#fcfbff'],[.14,'#eeeaf9'],[.15,'#d2cbe8'],[.35,'#b6afd8'],[.36,'#e8e2f6'],[.52,'#fffdfb'],[.53,'#8f85bb'],[.70,'#5f568f'],[.71,'#7f75ad'],[.86,'#d6ccea'],[1,'#fbf6ff']],
       extrude:['#f0ebfb','#cbc0e4','#9c8fc6','#6e609f','#4a407d','#2e2858']}
   };
   // Twice the old sparkle count: every sparkle blinks in and out fast on its own
   // short cycle, and the long skinny rays reach farther.
   function makeTitleSparkles(theme,serial,glyphCount){
     let sd=(Math.imul(serial,2654435761)+(theme==='halo'?7919:theme==='luxury'?3571:104729))>>>0;const rr=()=>{sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;};
     const pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon,tone=()=>{const t=pal.tone[Math.floor(rr()*pal.tone.length)];return {h:t[0],s:t[1],l:t[2]};};
     const n=Math.max(1,glyphCount|0),out=[];
     const star=(letter,corner,big,dot,ray)=>out.push({letter,corner,du:(rr()-.5)*1.35,dv:(rr()-.5)*1.25,big,dot,r:big?.075+rr()*.068:.032+rr()*.056,phase:rr(),rate:.9+rr()*1.3,duty:.58+rr()*.26,speed:2.4+rr()*4.8,born:rr()<.28?rr()*.72:0,ray,tone:tone()});
     for(let i=0;i<n;i++){
       for(let corner=0;corner<4;corner++){
         star(i,corner,true,false,3.1+rr()*2.8);
         star(i,corner,false,rr()<.14,2.1+rr()*2.5);
         if(rr()<.94)star(i,corner,false,rr()<.22,1.8+rr()*2.2);
         if(rr()<.75)star(i,corner,false,rr()<.3,1.5+rr()*2.1);
       }
       for(let k=0;k<4;k++)star(i,Math.floor(rr()*4),false,k<3,0);
       star(i,Math.floor(rr()*4),true,false,3.4+rr()*3);
     }
     return out;
   }
   // Per-glyph sprites: each letter is built once as its own thin, rounded chrome
   // object (eroded blackletter mask, round-dilated puff, inner bevel, mirror bands).
   // Document-free environments (Node tests without a canvas mock) use a vector fallback.
   const titleGlyphCache=new Map(),titleSheenCache=new Map();
   function titleCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
   function titleTint(mask,color){
     const c=titleCanvas(TITLE_CW,TITLE_CH),x=c.getContext('2d');x.drawImage(mask,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,TITLE_CW,TITLE_CH);return c;
   }
   function titleSheenSet(ch,theme){
     const key=theme+'|'+ch;if(titleSheenCache.has(key))return titleSheenCache.get(key);
     if(typeof document==='undefined'||!document.createElement)return null;
     if(document.fonts?.check&&!document.fonts.check('700 96px "Angel Gothic"'))return null;
     const em=TITLE_EM,cw=TITLE_CW,chh=TITLE_CH,bx=TITLE_BX,by=TITLE_BY;
     const mask=titleCanvas(cw,chh),m=mask.getContext('2d');
     m.font='700 '+em+'px '+TITLE_FONT;m.textAlign='center';m.textBaseline='alphabetic';
     m.save();m.translate(bx,by);m.scale(TITLE_NARROW,1);
     m.fillStyle='#fff';m.fillText(ch,0,0);
     // Erode the bold blackletter down to a thin stem so the letters feel light and airy.
     m.globalCompositeOperation='destination-out';m.lineJoin='round';m.lineCap='round';m.strokeStyle='#000';m.lineWidth=em*TITLE_THIN;m.strokeText(ch,0,0);
     m.restore();
     // Round dilation: stamp the thin mask in a circle so every edge puffs into a
     // soft 3D tube; sharp points stay only where the gothic font forms a point.
     const shape=titleCanvas(cw,chh),sm=shape.getContext('2d'),R=em*TITLE_PUFF;
     for(let i=0;i<12;i++){const a=i/12*TAU;sm.drawImage(mask,Math.cos(a)*R,Math.sin(a)*R);}
     sm.drawImage(mask,0,0);
     const sheen=[];
     for(let p=0;p<4;p++){
       const sc=titleCanvas(cw,chh),sx=sc.getContext('2d');sx.drawImage(shape,0,0);sx.globalCompositeOperation='source-in';
       const cx0=bx+(p/3-.5)*em*1.05,g=sx.createLinearGradient(cx0-em*.15,by-em*.11,cx0+em*.15,by+em*.11);
       g.addColorStop(0,'rgba(236,246,255,0)');g.addColorStop(.32,'rgba(236,246,255,.20)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(.64,'rgba(220,238,255,.40)');g.addColorStop(1,'rgba(236,246,255,0)');
       sx.fillStyle=g;sx.fillRect(0,0,cw,chh);sc.titleKind='sheen';sheen.push(sc);
     }
     const set={mask,shape,sheen,tints:{}};titleSheenCache.set(key,set);return set;
   }
   function titleGlyph(ch,theme,variant){
     const key=theme+'|'+variant+'|'+ch;if(titleGlyphCache.has(key))return titleGlyphCache.get(key);
     const base=titleSheenSet(ch,theme);if(!base)return null;
     const pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon,em=TITLE_EM,cw=TITLE_CW,chh=TITLE_CH,bx=TITLE_BX,by=TITLE_BY,{mask,shape,sheen,tints}=base;
     const tintOf=(k,c)=>tints[k]||(tints[k]=titleTint(mask,c));
     const lightC=tintOf('light','rgba(255,255,255,.96)'),blueC=tintOf('blue','rgba(176,220,255,.9)'),darkC=tintOf('dark','rgba(16,34,76,.84)');
     // Chrome face: base gradient, rounded inner bevel, glossy radial bounce,
     // per-letter hard mirror bands and a crisp top glint. No dark outline.
     const face=titleCanvas(cw,chh),f=face.getContext('2d');
     f.drawImage(shape,0,0);f.globalCompositeOperation='source-in';
     // Palette chrome mapped top-to-bottom across the full letter height with hard
     // mirror stops (white crown, steel-blue horizon band, white gleam, icy foot)
     // so every thin letter carries the full metallic reflection.
     const body=f.createLinearGradient(bx,by-em*.70,bx,by+em*.26);
     for(const [o,c] of [[0,pal.face[0][1]],[.12,pal.face[1][1]],[.20,pal.face[3][1]],[.27,pal.face[5][1]],[.36,pal.face[6][1]],[.42,pal.face[7][1]],[.50,pal.extrude[4]],[.54,pal.face[8][1]],[.58,pal.face[9][1]],[.62,pal.face[0][1]],[.70,pal.face[0][1]],[.71,pal.face[6][1]],[.84,pal.face[8][1]],[.93,pal.face[9][1]],[1,pal.face[10][1]]])body.addColorStop(o,c);
     f.fillStyle=body;f.fillRect(0,0,cw,chh);
     f.globalCompositeOperation='source-atop';
     f.globalAlpha=.26;f.drawImage(darkC,em*.032,em*.038);
     f.globalAlpha=.28;f.drawImage(lightC,-em*.030,-em*.036);
     f.globalAlpha=.18;f.drawImage(blueC,em*.012,em*.018);
     f.globalAlpha=1;
     const gloss=f.createRadialGradient(bx-em*.16+(variant-1)*em*.05,by-em*.48,em*.02,bx,by-em*.10,em*.86);
     gloss.addColorStop(0,'rgba(255,255,255,.10)');gloss.addColorStop(.20,'rgba(255,255,255,.05)');gloss.addColorStop(.46,'rgba(255,255,255,0)');gloss.addColorStop(.72,'rgba(12,30,64,.24)');gloss.addColorStop(1,'rgba(8,20,48,.36)');
     f.fillStyle=gloss;f.fillRect(0,0,cw,chh);
     const seed=((ch.charCodeAt(0)*13+variant*71)%9)/9,o1=.10+seed*.16,o2=o1+.10,o3=.46+seed*.10,o4=Math.min(.92,o3+.15);
     const band=f.createLinearGradient(bx-em*.85,by-em*.25,bx+em*.70,by+em*.55);
     band.addColorStop(0,'rgba(255,255,255,0)');band.addColorStop(o1,'rgba(255,255,255,0)');band.addColorStop(o1+.03,'rgba(255,255,255,.92)');band.addColorStop(o2,'rgba(255,255,255,0)');
     band.addColorStop(o3,'rgba(8,20,46,0)');band.addColorStop(o3+.04,'rgba(8,20,46,.52)');band.addColorStop(o4,'rgba(120,172,232,.42)');band.addColorStop(Math.min(1,o4+.1),'rgba(255,255,255,0)');
     f.fillStyle=band;f.fillRect(0,0,cw,chh);
     // A crisp diagonal mirror streak per letter variant catches the light like a mirror edge.
     const sx0=bx+(variant-1)*em*.10,streak=f.createLinearGradient(sx0-em*.42,by-em*.55,sx0+em*.30,by+em*.16);
     streak.addColorStop(0,'rgba(255,255,255,0)');streak.addColorStop(.465,'rgba(255,255,255,0)');streak.addColorStop(.50,'rgba(255,255,255,.88)');streak.addColorStop(.528,'rgba(255,255,255,0)');streak.addColorStop(.70,'rgba(255,255,255,0)');streak.addColorStop(.725,'rgba(255,255,255,.36)');streak.addColorStop(.75,'rgba(255,255,255,0)');streak.addColorStop(1,'rgba(255,255,255,0)');
     f.fillStyle=streak;f.fillRect(0,0,cw,chh);
     f.globalAlpha=.10;f.drawImage(lightC,-em*.040,-em*.048);f.globalAlpha=1;
     face.titleChar=ch;face.titleKind='face';face.titleEm=em;face.titleCw=cw;face.titleCh=chh;face.titleTheme=theme;
     // Rounded metal side wall for the shallow depth and the slow letter turn.
     const side=titleCanvas(cw,chh),sd=side.getContext('2d');sd.drawImage(shape,0,0);sd.globalCompositeOperation='source-in';
     const sg=sd.createLinearGradient(bx,by-em*.62,bx,by+em*.20);sg.addColorStop(0,pal.extrude[2]);sg.addColorStop(.3,pal.extrude[3]);sg.addColorStop(.55,pal.extrude[4]);sg.addColorStop(.8,pal.extrude[2]);sg.addColorStop(1,pal.extrude[0]);
     sd.fillStyle=sg;sd.fillRect(0,0,cw,chh);sd.globalCompositeOperation='source-atop';sd.globalAlpha=.34;sd.drawImage(darkC,em*.014,em*.018);sd.globalAlpha=.20;sd.drawImage(lightC,-em*.034,-em*.040);sd.globalAlpha=1;
     side.titleChar=ch;side.titleKind='side';side.titleEm=em;side.titleCw=cw;side.titleCh=chh;
     const set={face,side,sheen,em,cw,ch:chh,bx,by};titleGlyphCache.set(key,set);return set;
   }
   function drawTitleSheen(ctx,g,gl,size,age,sweepX,alpha,pal,reflect){
     const sc=size/g.em,x0=-g.bx*sc,y0=-g.by*sc,ww=g.cw*sc,hh=g.ch*sc;
     ctx.save();ctx.globalCompositeOperation='lighter';
     // One bright reflection slides from letter to letter (the high metallic reflect
     // that transfers to the next letter), and the white-light sweep crosses it too.
     const gp=((age*1.55-gl.phase+.55)%1+1)%1,gFlash=Math.pow(Math.sin(Math.PI*gp),2),gx=(-.72+1.44*gp)*size;
     const sweepLocal=(sweepX-gl.gx)/gl.scale;
     for(let p=0;p<4;p++){
       const c=(p/3-.5)*size*1.05;
       const gs=Math.exp(-Math.pow((c-gx)/(size*.22),2))*gFlash;
       const ss=Math.exp(-Math.pow((c-sweepLocal)/(size*.42),2))*reflect;
       const wgt=Math.min(.88,gs*.68+ss*.80);
       if(wgt>.02){ctx.globalAlpha=alpha*wgt;ctx.drawImage(g.sheen[p],x0,y0,ww,hh);}
     }
     ctx.restore();
   }
   function showTrickTitle(name,theme='moon'){
     titleSerial++;const lower=String(name).toLowerCase();
     const glyphCount=Math.max(1,[...lower].filter(ch=>ch!==' ').length);
     trickTitle={name:lower,theme,start:clock,duration:3.2,inDur:.34,outDur:.68,sparkles:makeTitleSparkles(theme,titleSerial,glyphCount)};
   }
   function titleSparkle(ctx,x,y,rx,ry){ctx.beginPath();ctx.moveTo(x,y-ry);ctx.quadraticCurveTo(x+rx*.12,y-ry*.12,x+rx,y);ctx.quadraticCurveTo(x+rx*.12,y+ry*.12,x,y+ry);ctx.quadraticCurveTo(x-rx*.12,y+ry*.12,x-rx,y);ctx.quadraticCurveTo(x-rx*.12,y-ry*.12,x,y-ry);ctx.closePath();ctx.fill();}
   function drawTrickTitle(ctx,w,h){
     if(!trickTitle)return;
     const age=clock-trickTitle.start,D=trickTitle.duration;
     if(age<0)return;if(age>=D){trickTitle=null;return;}
     const tIn=clamp(age/trickTitle.inDur,0,1),tOut=clamp((D-age)/trickTitle.outDur,0,1),enter=1-Math.pow(1-tIn,3),exit=tOut*tOut*(3-2*tOut),alpha=clamp(Math.min(enter,exit),0,1);
     if(alpha<=.002)return;
     const pal=TITLE_PALETTES[trickTitle.theme]||TITLE_PALETTES.moon,font=s=>'700 '+s+'px '+TITLE_FONT,chars=[...trickTitle.name];
     let size=Math.max(36,Math.min(h*.166,w*.112,176)),track=size*TITLE_TRACK,lw;
     const setWidths=()=>{ctx.font=font(size);lw=chars.map(ch=>ch===' '?size*.44:ctx.measureText(ch).width);return lw.reduce((a,b)=>a+b,0)+track*(chars.length-1);};
     let total=setWidths();
     // Fit one copy clear of the top-left HUD at the centred hold moment; the
     // looping marquee still carries copies in from the right and out to the left.
     const hudEdge=(w<=720?172:clamp(w*.20,180,270))+clamp(w*.025,12,48)+6,safeLeft=Math.min(hudEdge,w*.34),safeRight=Math.max(12,w*.02),availW=Math.max(w*.42,w-safeLeft-safeRight),cx=safeLeft+availW/2,maxW=availW*.94;
     if(total>maxW){size=Math.max(16,size*maxW/total);track=size*TITLE_TRACK;total=setWidths();}
     const centeredLeft=cx-total/2,gap=Math.max(size*2.2,centeredLeft,w-(centeredLeft+total)),tile=total+gap,progress=clamp(age/D,0,1),offset=progress*tile*.85;
     const baseLeft=centeredLeft+.5*tile*.85;
     const sweepP=clamp((age-.08)/Math.max(.1,D-.3),0,1),sweepX=-size+sweepP*(w+size*2);
     const reflect=clamp(.58+.42*clamp(age/1.2,0,1),0,1),rise=(1-enter)*h*.045-(1-exit)*h*.015;
     const cy=h*.205,arc=size*.115,glyphs=[],gapStars=[],baseIdxs=[];
     for(let i=0;i<chars.length;i++)if(chars[i]!==' '&&chars[i]!=='·')baseIdxs.push(i);
     const letterCount=Math.max(1,baseIdxs.length);
     // One or two letters (never a space) turn slowly to the right during the marquee,
     // showing their rounded metal side; they settle before the title fades.
     const spinCount=letterCount>=7?2:1,spinIdx=[];
     for(let slot=0;slot<spinCount;slot++){const at=baseIdxs[clamp(Math.floor(letterCount*(slot?.68:.28)),0,letterCount-1)];if(!spinIdx.some(v=>v.at===at))spinIdx.push({at,delay:slot?.12:0});}
     for(let k=-2;k<=Math.ceil((w+total+gap*2)/tile)+2;k++){
       const copyLeft=baseLeft+k*tile-offset;
       if(copyLeft>w+size*.5||copyLeft+total<-size*.5)continue;
       gapStars.push({x:copyLeft+total+gap/2,y:cy+rise+Math.sin(age*1.9+k*.9)*size*.025,phase:k*1.7});
       let x=copyLeft,baseIdx=0;const copyCenter=copyLeft+total/2;
       chars.forEach((ch,i)=>{const ww=lw[i];
         if(ch!==' '){
           const gx=x+ww/2,t=total?clamp((gx-copyCenter)/(total*.5),-1,1):0;
           if(gx+ww*.35>0&&gx-ww*.35<w){
             const bob=Math.sin(age*2+i*.82+k*.7)*size*.024,sway=Math.sin(age*1.45+i*.6+k*.5)*.018,asc='bdfhklt'.includes(ch),desc='gjpqy'.includes(ch),spinPick=spinIdx.find(v=>v.at===i),spin=!!spinPick,spinRaw=spin?clamp((age-.10-spinPick.delay)/(TITLE_SPIN_TIME-spinPick.delay),0,1):0,spinYaw=(1-Math.pow(1-spinRaw,2))*TITLE_SPIN_TURN;
             glyphs.push({ch,base:baseIdx,i,k,gx,gy:cy+rise-arc*Math.cos(t*Math.PI*.5)+bob,ww,rot:t*.27+sway,scale:1+.028*Math.sin(age*2.4+i*.7+k*.4),t,top:asc?-size*.66:-size*.45,bot:desc?size*.24:size*.06,spin,yaw:spinYaw,variant:(baseIdx+k*2+titleSerial)%3,phase:baseIdx*.17});
           }
           baseIdx++;
         }
         x+=ww+track;
       });
     }
     const bandTop=cy-size*1.08,bandH=size*2.35;
     ctx.save();ctx.globalAlpha=alpha;ctx.lineJoin='round';ctx.lineCap='round';
     // Each letter draws as its own small chrome object: rounded depth, puffy
     // bevel, per-letter mirror pattern, and a moving glint that passes to the
     // next letter. No dark outline, no navy backdrop: only a soft blue glow.
     glyphs.forEach((gl,index)=>{
       const g=titleGlyph(gl.ch,trickTitle.theme,gl.variant);
       const yaw=gl.yaw||0,cosY=Math.cos(yaw),sinY=Math.sin(yaw);
       gl.absCos=Math.abs(cosY);gl.flash=Math.pow(Math.sin(Math.PI*(((age*1.55-gl.phase+.55)%1+1)%1)),2);
       ctx.save();ctx.translate(gl.gx,gl.gy);ctx.rotate(gl.rot);ctx.scale(gl.scale,gl.scale);
       if(g){
         const sc=size/g.em,bx=g.bx*sc,by=g.by*sc,ww=g.cw*sc,hh=g.ch*sc;
         if(gl.spin){
           // Slow horizontal turn to the right: rounded side wall layers plus the squashed face.
           const dep=size*.095,layers=10;
           for(let j=layers;j>=1;j--){
             const z=-dep+2*dep*(j/(layers+1));
             ctx.save();ctx.translate(z*sinY,0);ctx.scale(cosY,1);ctx.globalAlpha=alpha*.96;ctx.drawImage(g.side,-bx,-by,ww,hh);ctx.restore();
           }
           ctx.save();ctx.translate(dep*sinY,0);ctx.scale(cosY,1);ctx.globalAlpha=alpha*(cosY<0?.86:1);
           ctx.shadowColor=pal.glowSoft;ctx.shadowBlur=size*.18;ctx.drawImage(g.face,-bx,-by,ww,hh);ctx.shadowBlur=0;
           drawTitleSheen(ctx,g,gl,size,age,sweepX,alpha,pal,reflect);
           ctx.restore();
         } else {
           for(let j=3;j>=1;j--){ctx.globalAlpha=alpha*(.60+.13*(3-j)/3);ctx.drawImage(g.side,-bx+j*size*.012,-by+j*size*.019,ww,hh);}
           ctx.globalAlpha=alpha;ctx.shadowColor=pal.glowSoft;ctx.shadowBlur=size*.15;ctx.drawImage(g.face,-bx,-by,ww,hh);ctx.shadowBlur=0;
           drawTitleSheen(ctx,g,gl,size,age,sweepX,alpha,pal,reflect);
         }
       } else {
         // Vector fallback when no canvas document exists: thin chrome, round joins.
         ctx.font=font(size);ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.globalAlpha=alpha;
         const body=ctx.createLinearGradient(-size*.38,-size*.84,size*.38,size*.2);for(const [o,c] of pal.face)body.addColorStop(o,c);
         ctx.fillStyle=body;ctx.fillText(gl.ch,0,0);
         ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*(.28+.34*reflect);ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillText(gl.ch,-size*.008,-size*.012);ctx.restore();
         ctx.strokeStyle=pal.rim;ctx.lineWidth=Math.max(1,size*.011);ctx.strokeText(gl.ch,-size*.005,-size*.008);
       }
       ctx.restore();
     });
     // Y2K sparkles (2D): twice as many, each popping in and out on a quick blink
     // cycle, with long skinny rays fixed to one diagonal direction.
     ctx.save();ctx.globalCompositeOperation='lighter';
     const ux=Math.cos(TITLE_RAY_ANGLE),uy=Math.sin(TITLE_RAY_ANGLE),mult=clamp(.6+.6*reflect,0,1.25);
     for(const st of gapStars){
       if(st.x<-size||st.x>w+size)continue;
       const tw=.4+.6*(.5+.5*Math.sin(age*3.1+st.phase)),sr=size*.075*(.65+.55*tw);
       ctx.fillStyle='rgba(236,245,255,.9)';ctx.shadowColor=pal.sparkGlow;ctx.shadowBlur=sr*3;ctx.strokeStyle='rgba(255,255,255,.72)';ctx.lineWidth=Math.max(.5,size*.006);
       ctx.beginPath();ctx.moveTo(st.x-ux*sr*4.7,st.y-uy*sr*4.7);ctx.lineTo(st.x+ux*sr*4.7,st.y+uy*sr*4.7);ctx.stroke();
       titleSparkle(ctx,st.x,st.y,sr*.85,sr*1.15);
     }
     ctx.shadowBlur=0;
     for(const sp of trickTitle.sparkles){
       if(age<sp.born||!glyphs.length)continue;
       const cyc=((age*sp.rate+sp.phase)%1+1)%1;if(cyc>sp.duty)continue;
       const life=age-sp.born,intro=clamp(life/.16,0,1),tw=Math.pow(Math.sin(Math.PI*cyc/sp.duty),1.25),rr=size*sp.r*(.66+.52*tw)*intro*(sp.big?1.14:1);
       if(rr<.35)continue;
       const anchors=glyphs.filter(g=>g.base===sp.letter%letterCount);
       for(const gl of anchors){
         const left=sp.corner===0||sp.corner===2,top=sp.corner<2;
         const ox=(left?-1:1)*gl.ww*.54*(.38+.62*gl.absCos)+sp.du*size*.085,oy=(top?gl.top:gl.bot)+sp.dv*size*.075;
         const cr=Math.cos(gl.rot),sr=Math.sin(gl.rot),px=gl.gx+(ox*cr-oy*sr)*gl.scale,py=gl.gy+(ox*sr+oy*cr)*gl.scale+Math.sin(age*1.4+sp.phase)*size*.018;
         const a=clamp(intro*(sp.big?.95:.78)*(.35+.65*tw),0,1);
         ctx.fillStyle='hsla('+sp.tone.h+','+sp.tone.s+'%,'+Math.round(sp.tone.l+5*tw)+'%,'+a.toFixed(2)+')';
         if(sp.big){ctx.shadowColor=pal.sparkGlow;ctx.shadowBlur=rr*3.2;}else ctx.shadowBlur=0;
         if(sp.ray>0&&!sp.dot){
           const len=rr*sp.ray*(1.55+.35*Math.sin(age*sp.speed*.8+sp.phase)),lw=Math.max(.5,size*.0062*(sp.big?1.15:.8));
           ctx.lineCap='round';
           ctx.strokeStyle='hsla('+sp.tone.h+','+Math.max(0,sp.tone.s-16)+'%,'+(sp.tone.l+3)+'%,'+(a*.25).toFixed(3)+')';ctx.lineWidth=lw*3.4;
           ctx.beginPath();ctx.moveTo(px-ux*len,py-uy*len);ctx.lineTo(px+ux*len,py+uy*len);ctx.stroke();
           ctx.strokeStyle='rgba(255,255,255,'+(a*.95).toFixed(3)+')';ctx.lineWidth=lw;
           ctx.beginPath();ctx.moveTo(px-ux*len*.9,py-uy*len*.9);ctx.lineTo(px+ux*len*.9,py+uy*len*.9);ctx.stroke();
         }
         if(sp.dot){ctx.beginPath();ctx.arc(px,py,rr*.5*mult,0,TAU);ctx.fill();}
         else titleSparkle(ctx,px,py,rr*(sp.big?.95:.7)*(.85+.15*mult),rr*(sp.big?1.35:1.0));
       }
     }
     ctx.restore();
     // Soft exposure wash and lo-fi animated grain over the title band.
     const wash=ctx.createLinearGradient(0,bandTop,0,bandTop+bandH);
     wash.addColorStop(0,pal.wash+'0)');wash.addColorStop(.42,pal.wash+clamp(.05+.10*reflect,0,.16).toFixed(3)+')');wash.addColorStop(1,pal.wash+'0)');
     ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=wash;ctx.fillRect(0,bandTop,w,bandH);ctx.restore();
     const frame=Math.floor(clock*24);let gs=(Math.imul(titleSerial,2246822519)+Math.imul(frame,3266489917)+97531)>>>0;
     const gr=()=>{gs=(Math.imul(gs,1664525)+1013904223)>>>0;return gs/4294967296;};
     const grains=Math.round(clamp(76*(w/1000),48,132));
     for(let i=0;i<grains;i++){
       const gx=gr()*w,gy=bandTop+gr()*bandH,rad=(.35+gr()*.9)*Math.max(.7,size/95);
       ctx.globalCompositeOperation=i%4===0?'source-over':'lighter';
       ctx.fillStyle=i%4===0?'rgba(8,14,28,'+(.05+gr()*.08).toFixed(3)+')':'rgba(240,247,255,'+(.05+gr()*.10).toFixed(3)+')';
       ctx.beginPath();ctx.arc(gx,gy,rad,0,TAU);ctx.fill();
     }
     ctx.restore();
   }
   function burst(t,n,power=1,hue=174){
     const lux=!!(t.luxuryCombo||t.telemetry?.luxuryCombo);if(lux)n=Math.round(n*1.35);
     for(let j=0;j<n&&sparks.length<(lux?260:185);j++){
       const a=rnd()*Math.PI*2,m=(1+rnd()*3.4)*power,life=.22+rnd()*.48;
       sparks.push({x:(t.x+(rnd()-.5)*.9)*S,y:(t.y-.11+(rnd()-.5)*.35)*S,z:(t.z+(rnd()-.5)*1.6)*S,vx:(-t.vx*.24+Math.cos(a)*m)*S,vy:((rnd()*2.7+.3)*power-t.vy*.10)*S,vz:(-t.vz*.24+Math.sin(a)*m)*S,life,max:life,hue:(hue+rnd()*125)%360,size:.8+rnd()*1.9});
     }
   }
   function fxEvent(e,t){
     if(e.type==='boost'||((e.type==='wall-exit'||e.type==='rail-exit')&&e.pop)){boostPulse=1;burst(t,Math.round(21*FX.sparks),1.15,160);}
     if(e.type==='air-burst'){boostPulse=Math.max(boostPulse,.8);burst(t,Math.round(18*FX.sparks),1.05,205);}
     if(e.type==='moonloop'){boostPulse=Math.max(boostPulse,.55);burst(t,Math.round(22*FX.sparks),1.15,55);}
     if(e.type==='rail-enter'||e.type==='wall-enter')burst(t,Math.round(24*FX.sparks),1.05,174);
     if(e.type==='landing'){impactPulse=Math.min(1,.22+(e.impact||0)/14);burst(t,Math.round((e.clean?12:24)*FX.sparks),e.clean?.8:1.35,e.clean?165:19);}
     if(e.type==='trick-buff')burst(t,Math.round(34*FX.sparks),1.4,47);
     if(e.type==='slide-enter'||e.type==='countersteer')burst(t,Math.round(15*FX.sparks),.9,286);
     if(e.type==='spin-enter')burst(t,Math.round((e.landingSync?30:20)*FX.sparks),e.landingSync?1.15:.95,e.landingSync?44:220);
     if(e.type==='spin-buffer')burst(t,Math.round(9*FX.sparks),.55,205);
     if(e.type==='latch-spin')burst(t,Math.round(26*FX.sparks),1.1,e.kind==='rail'?161:279);
     if(e.type==='latch-spin-exit'&&e.clean)burst(t,Math.round(18*FX.sparks),.95,e.degrees===180?310:185);
     if(e.type==='spin-lock'||e.type==='spin-exit'&&e.clean)burst(t,Math.round(24*FX.sparks),1.2,e.perfect?44:190);
     if(e.type==='flow-link')burst(t,Math.round(20*FX.sparks),1,167+(e.count||1)*24);
     if(e.type==='luxury-enter'){boostPulse=Math.max(boostPulse,.78);burst(t,Math.round(56*FX.sparks),1.45,216);}
     if(e.type==='luxury-exit')burst(t,Math.round(16*FX.sparks),.8,222);
     if(e.type==='reverse-engage')burst(t,Math.round(7*FX.sparks),.65,295);
     if(e.type==='reverse-double')burst(t,Math.round(12*FX.sparks),.8,305);
     if(e.type==='carve-enter')burst(t,Math.round(14*FX.sparks),.75,286);
     if(e.type==='brake-engage')burst(t,Math.round(12*FX.sparks),.7,18);
     if(e.type==='flip-grab')burst(t,Math.round(26*FX.sparks),1.1,48);
     if(e.type==='maneuver')burst(t,Math.round(22*FX.sparks),1.05,(e.codes&&e.codes.includes('6'))?196:168);
     if(e.type==='fusion')burst(t,Math.round(38*FX.sparks),1.35,(e.codes&&e.codes.includes('5'))?42:285);
     if(e.type==='retro-enter')burst(t,Math.round(24*FX.sparks),1.05,218);
     if(e.type==='rim-cartwheel-enter')burst(t,Math.round(32*FX.sparks),1.2,190);
     if(e.type==='rim-cartwheel-arm')burst(t,Math.round(10*FX.sparks),.7,196);
     if(e.type==='rim-cartwheel-exit'&&e.clean){boostPulse=Math.max(boostPulse,.7);burst(t,Math.round(30*FX.sparks),1.2,48);}
     if(e.type==='trick-denied')burst(t,Math.round(8*FX.sparks),.55,12);
   }
   // Bowl dive arrows: pick the guide whose approach line is closest to her current
   // angle and path, then gently trim sideways speed toward that line.
   function pickDive(t){
     if(quay||!guides.length||t.wall||t.rail||t.reverse||t.airborne||t.groundSpin)return null;
     if(t.z>C.coreZ0-1)return null;if(C.terrain(t.x,t.z).height<-1)return null;
     const speed=Math.hypot(t.vx,t.vz),fy=Math.sin(t.yaw),fz=Math.cos(t.yaw);let best=null;
     for(const gd of guides){
       if(gd.approach.length<3)continue;
       const ix=gd.inward[0],iz=gd.inward[2],sx=-iz,sz=ix,dx=t.x-gd.rim[0],dz=t.z-gd.rim[2],back=-(dx*ix+dz*iz),lat=Math.abs(dx*sx+dz*sz),maxBack=gd.approach.length*2.2+1;
       if(back<-.5||back>maxBack||lat>6)continue;
       const align=speed>1.5?(t.vx*ix+t.vz*iz)/speed:fy*ix+fz*iz;
       if(align<.35||speed<3)continue;
       const score=align*2.2-lat*.16-Math.abs(back-5)*.05;
       if(!best||score>best.score)best={gd,align,back,lat,score};
     }
     return best;
   }
   function updateFX(t,dt){
     boostPulse*=Math.exp(-4*dt);impactPulse*=Math.exp(-7*dt);
     // Acceleration rumble: a subtle camera shake while W drives on the ground or a rail.
     const thrustOn=!t.airborne&&!t.wall&&(t.telemetry.thrust||0)>20;
     const want=thrustOn?clamp(((t.telemetry.accel||0)+3)/15,0,1):0;
     rumble+=(want-rumble)*(1-Math.exp(-(want>rumble?9:4.5)*dt));
     const intensity=clamp(t.speed/32,0,1),rail=!!t.rail,wall=!!t.wall,lux=!!(t.luxuryCombo||t.telemetry?.luxuryCombo);
     const active=t.speed>2.3||rail||wall||(t.telemetry.boost||0)>20;
     if(active&&t.time-lastWake>=(lux?.022:.035)&&FX.intensity>0){
       if(t.time-lastWake>.20)wake=[];
       const yaw=t.wall?t.wallHeading:t.yaw+(t.groundSpinYaw||0)+(t.retroYaw||0)+(t.latchSpinYaw||0),tilt=t.wallTilt||0,rx=Math.cos(yaw),rz=-Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),w=(.43+.11*intensity+(lux?.035:0))*S;
       const point=sign=>[(t.x+sign*w*rx*ct)*S,(t.y-.09+sign*w*rx*st)*S,(t.z+sign*w*rz)*S];
       wake.push({a:point(-1),b:point(1),time:t.time,power:(.32+.68*intensity)*(lux?1.15:1),hue:rail?161:wall?279:t.reverse?320:t.groundSpin?210:t.buffUntil>t.time?44:t.driftBlend>.15?285:166,lux:lux?1:0});lastWake=t.time;
     }
     while(wake.length&&(t.time-wake[0].time>FX.length*(lux?1.45:1)||wake.length>(lux?120:68)))wake.shift();
     const friction=rail||wall?28+intensity*22:t.driftBlend>.15?18+intensity*20:(t.telemetry.brake||0)>250&&t.speed>4?12+intensity*13:(t.telemetry.boost||0)>50?34:0;
     spawnAcc+=friction*FX.sparks*(lux?1.65:1)*dt;const n=Math.floor(spawnAcc);spawnAcc-=n;if(n)burst(t,n,rail||wall?.75:.9,rail?155:wall||t.driftBlend>.15?278:28);
     // Lavender plasma from the back of the board: always visible, stronger with speed.
     // Moonwheel: a ring of gold/cyan magnetic sparks follows the feet and head arc
     // around the board pinned to the bowl rim.
     if(t.rimCartwheel&&sparks.length<170){const cw=t.rimCartwheel,ang=t.rimCartwheelRoll||0,lx=Math.cos(t.yaw),lz=-Math.sin(t.yaw),cx=t.x*S,cy=t.y*S+1.055,cz=t.z*S,dir=cw.dir||1;
       for(const [phase,rad,off,sz] of [[ang,.98,0,1.25],[ang+Math.PI,.66,1,1.05],[ang-dir*.38,.93,2,.95],[ang+Math.PI-dir*.38,.62,3,.8]]){
         sparks.push({x:cx-Math.sin(phase)*rad*lx,y:cy-Math.cos(phase)*rad,z:cz-Math.sin(phase)*rad*lz,vx:(rnd()-.5)*.5*S,vy:(.25+rnd()*.35)*S,vz:(rnd()-.5)*.5*S,life:.28+rnd()*.24,max:.52,hue:(190+off*38+180*(cw.progress||0))%360,size:sz});
       }
     }
     const emit=(5+clamp(t.speed,0,40)*.6)*(lux?1.55:1);plasmaAcc+=emit*dt;const pn=Math.floor(plasmaAcc);plasmaAcc-=pn;
     if(pn&&plasma.length<(lux?165:110)){const yawP=t.wall?t.wallHeading:t.yaw+(t.groundSpinYaw||0)+(t.retroYaw||0)+(t.latchSpinYaw||0),fx=Math.sin(yawP),fz=Math.cos(yawP),rx=Math.cos(yawP),rz=-Math.sin(yawP),back=.6+clamp(t.speed/46,0,1)*.18;for(let j=0;j<pn&&plasma.length<(lux?165:110);j++){const lat=(rnd()-.5)*.30,life=.45+rnd()*.75;plasma.push({x:(t.x-fx*back+rx*lat)*S,y:(t.y-.03+(rnd()-.5)*.1)*S,z:(t.z-fz*back+rz*lat)*S,vx:(-fx*(1.3+rnd()*1.7)-t.vx*.10+(rnd()-.5)*.9)*S,vy:(.55+rnd()*1.3)*S,vz:(-fz*(1.3+rnd()*1.7)-t.vz*.10+(rnd()-.5)*.9)*S,born:t.time,life,hue:262+rnd()*34,size:.09+rnd()*.2});}}
     for(const q of plasma){q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vx*=Math.exp(-1.1*dt);q.vz*=Math.exp(-1.1*dt);q.vy+=.85*S*dt;}
     plasma=plasma.filter(q=>t.time-q.born>=0&&t.time-q.born<q.life);
     // Luxury Combo aura: a continuous swirl of chromatic sparks around her.
     if(lux&&sparks.length<(lux?260:185)){
       luxSparkAcc+=dt;
       if(luxSparkAcc>=.035){luxSparkAcc=0;const n=Math.min(3,260-sparks.length);for(let j=0;j<n;j++){const a=rnd()*TAU,rad=.6+rnd()*1.45,life=.32+rnd()*.5;sparks.push({x:(t.x+Math.cos(a)*rad)*S,y:(t.y+.08+rnd()*.75)*S,z:(t.z+Math.sin(a)*rad)*S,vx:(Math.cos(a)*.5-t.vx*.12)*S,vy:(.35+rnd()*1.1)*S,vz:(Math.sin(a)*.5-t.vz*.12)*S,life,max:life,hue:212+rnd()*94,size:.85+rnd()*1.65,luxury:true});}}
     }
     // Bowl dive arrows: find the aligned approach line and gently correct the angle.
     const pick=pickDive(t);
     if(pick){
       dive.target=pick.gd;dive.key=pick.gd.key;dive.alpha=Math.min(1,dive.alpha+dt*3.2);dive.align=pick.align;dive.back=pick.back;dive.lat=pick.lat;
       dive.ready=!!(pick.align>.86&&pick.lat<2.2&&pick.back>1&&pick.back<9);
       if((p.bowlAssistRate||0)>0&&pick.back>1&&pick.lat<5.5&&pick.align>.45){const sx=-pick.gd.inward[2],sz=pick.gd.inward[0],lateral=t.vx*sx+t.vz*sz,dv=clamp(-lateral*Math.min(1,p.bowlAssistRate*dt),-(p.bowlAssistAccel||0)*dt,(p.bowlAssistAccel||0)*dt);t.vx+=sx*dv;t.vz+=sz*dv;t.speed=Math.hypot(t.vx,t.vz);t.forwardSpeed=t.vx*Math.sin(t.yaw)+t.vz*Math.cos(t.yaw);}
     }else{dive.ready=false;dive.alpha=Math.max(0,dive.alpha-dt*2.4);if(dive.alpha<=0){dive.target=null;dive.key=null;}}
     t.telemetry.bowlGuide={key:dive.key,name:dive.target?dive.target.id:null,active:!!(dive.target&&dive.alpha>.04),ready:dive.ready,alpha:dive.alpha,align:dive.align,back:dive.back,lateral:dive.lat};
     // Pastel gold and violet pool stardust rises around the board as she dives in.
     if(!quay&&t.z<C.coreZ0&&t.speed>6){const bw=C.bowlAt(t.x,t.z),deep=bw?clamp(bw.depth/17.25,0,1):0;if(deep>.06){dustAcc+=(3+deep*11)*dt;const dn=Math.floor(dustAcc);dustAcc-=dn;for(let j=0;j<dn&&sparks.length<(lux?260:185);j++){const a=rnd()*Math.PI*2,m=.4+rnd()*1.7,life=.35+rnd()*.55;sparks.push({x:(t.x+(rnd()-.5)*2.4)*S,y:(t.y-(t.airborne?.2:.04)+(rnd()-.5)*.5)*S,z:(t.z+(rnd()-.5)*2.4)*S,vx:(Math.cos(a)*m-t.vx*.15)*S,vy:(.5+rnd()*1.7)*S,vz:(Math.sin(a)*m-t.vz*.15)*S,life,max:life,hue:rnd()<.55?42+rnd()*16:186+rnd()*80,size:.7+rnd()*1.3});}}}
     for(const p of sparks){p.life-=dt;p.vy-=3.4*S*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
     sparks=sparks.filter(p=>p.life>0);
   }
   function reset(next=route,position=null){
     route=routes.some(([r])=>r===next)?next:profile.route;state.mobility.route=route;
     const start=position||C.starts[route]||C.starts[profile.route],surface=quay?P.flat(start.x,start.z):C.terrain(start.x,start.z);
     sim=P.createState(p,{x:start.x,z:start.z,y:(start.y??surface.height)+p.hoverHeight,yaw:start.yaw??0});
     heading=sim.yaw;lastDir=1;clearFX();notice='';noticeUntil=0;
     sync();
   }
   function sync(){
     state.x=sim.x*S;state.z=sim.z*S;state.yaw=sim.yaw+Math.PI;state.face=state.yaw;
     if(state.mobility)state.mobility.best=Math.max(state.mobility.best||0,sim.score);
   }
   // Draw the wake on the ride overlay. Same eye/aim/fov as the engine camera.
   function paint(ctx,view){
     if(!ctx)return;const {eye,aim,fov,width:w,height:h,still}=view||{};ctx.clearRect(0,0,w,h);if(still)return;
     const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
     const z=norm(sub(eye,aim)),x=norm(cross([0,1,0],z)),y=cross(z,x),s=1/Math.tan(fov/2),aspect=w/h,scale=clamp(h/760,.7,1.35),near=.12,now=sim.time,luxNow=!!(sim.luxuryCombo||sim.telemetry?.luxuryCombo);
     const toView=v=>{const d=sub(v,eye);return [dot(d,x),dot(d,y),-dot(d,z)];};
     const toScreen=c=>[((s/aspect)*c[0]/c[2]*.5+.5)*w,(.5-s*c[1]/c[2]*.5)*h];
     function line(a,b,color,width){
       let A=toView(a),B=toView(b);if(A[2]<near&&B[2]<near)return;
       if(A[2]<near){const t=(near-A[2])/(B[2]-A[2]);A=A.map((v,i)=>v+(B[i]-v)*t);}else if(B[2]<near){const t=(near-B[2])/(A[2]-B[2]);B=B.map((v,i)=>v+(A[i]-v)*t);}
       const p=toScreen(A),q=toScreen(B);if((p[0]<-60&&q[0]<-60)||(p[0]>w+60&&q[0]>w+60)||(p[1]<-60&&q[1]<-60)||(p[1]>h+60&&q[1]>h+60))return;
       ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
     }
     function dot3(p,r,color){const c=toView(p);if(c[2]<near)return;const q=toScreen(c);if(q[0]<-20||q[0]>w+20||q[1]<-20||q[1]>h+20)return;ctx.fillStyle=color;ctx.beginPath();ctx.arc(q[0],q[1],r,0,Math.PI*2);ctx.fill();}
     ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';
     // Pastel chromatic hover glow under the board: cyan, pink, lavender and warm core.
     const bp=[sim.x*S,sim.y*S,sim.z*S],yawB=(sim.wall?sim.wallHeading:sim.yaw)+(sim.groundSpinYaw||0)+(sim.retroYaw||0)+(sim.latchSpinYaw||0),gy=quay?.02:(C.terrain(sim.x,sim.z).height+.05)*S,ground=[bp[0],gy,bp[2]],gv=toView(ground);
     if(gv[2]>near){const gc=toScreen(gv),ppm=s*Math.min(w,h)*.5/gv[2],clr=quay?0:C.terrain(sim.x,sim.z).height,gk=clamp((sim.y-clr)/p.hoverHeight,.4,1.6),pulse=.88+.12*Math.sin(now*5.2),br=(.62+.16*Math.min(sim.speed/46,1))*S*ppm*pulse;if(gc[0]>-br*3&&gc[0]<w+br*3&&gc[1]>-br*3&&gc[1]<h+br*3){const rings=luxNow?[[1.95,'hsla(214,88%,86%,.10)'],[1.62,'hsla(276,82%,84%,.11)'],[1.34,'hsla(190,100%,82%,.12)'],[1.12,'hsla(322,100%,85%,.14)'],[.82,'hsla(52,100%,90%,.21)'],[.5,'hsla(300,100%,95%,.3)']]:[[1.62,'hsla(283,100%,82%,.09)'],[1.34,'hsla(190,100%,82%,.12)'],[1.12,'hsla(322,100%,85%,.14)'],[.82,'hsla(52,100%,90%,.21)'],[.5,'hsla(300,100%,95%,.3)']];for(const [k,col] of rings){ctx.fillStyle=col;ctx.beginPath();ctx.arc(gc[0],gc[1],Math.max(.5,br*k*gk*(luxNow?1.12:1)),0,Math.PI*2);ctx.fill();}const rxB=Math.cos(yawB),rzB=-Math.sin(yawB);for(const [sgn,col] of [[-1,'hsla(325,100%,80%,.10)'],[1,'hsla(178,100%,80%,.10)']]){const q=[ground[0]+rxB*sgn*.42*S,ground[1],ground[2]+rzB*sgn*.42*S],cv=toView(q);if(cv[2]>near){const sp=toScreen(cv);ctx.fillStyle=col;ctx.beginPath();ctx.arc(sp[0],sp[1],Math.max(.5,br*.8*gk),0,Math.PI*2);ctx.fill();}}}}
     // Pool starlight: tiny pastel stars twinkle on the bowl floors and walls.
     for(const st of stars){if(Math.abs(st.x-sim.x)+Math.abs(st.z-sim.z)>140)continue;const c=toView([st.x*S,st.y*S,st.z*S]);if(c[2]<near)continue;const q=toScreen(c);if(q[0]<-10||q[0]>w+10||q[1]<-10||q[1]>h+10)continue;const tw=.35+.65*(.5+.5*Math.sin(now*1.7+st.phase)),ppS=s*Math.min(w,h)*.5/c[2],rr=clamp(st.size*ppS*.028,.5,3.2);ctx.fillStyle='hsla('+st.hue+',100%,88%,'+clamp(tw*.55,0,1)+')';ctx.beginPath();ctx.arc(q[0],q[1],rr,0,Math.PI*2);ctx.fill();}
     // Lavender plasma wisps trailing from the back of the board.
     for(const q of plasma){const age=now-q.born;if(!(age>=0&&age<q.life))continue;const f=1-age/q.life,tail=[q.x-q.vx*.055,q.y-q.vy*.055,q.z-q.vz*.055],head=[q.x,q.y,q.z],cvq=toView(head);if(cvq[2]<near)continue;const sq=toScreen(cvq),ppq=s*Math.min(w,h)*.5/cvq[2],rq=Math.max(.6,q.size*ppq*(.7+age*1.5)),hue=(q.hue+age*36)%360,a=f*f;if(sq[0]<-rq*3||sq[0]>w+rq*3||sq[1]<-rq*3||sq[1]>h+rq*3)continue;ctx.fillStyle='hsla('+hue+',100%,78%,'+clamp(a*.14,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq*1.8,0,Math.PI*2);ctx.fill();ctx.fillStyle='hsla('+(hue+18)+',100%,86%,'+clamp(a*.24,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq,0,Math.PI*2);ctx.fill();ctx.fillStyle='hsla('+(hue+42)+',100%,93%,'+clamp(a*.4,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq*.5,0,Math.PI*2);ctx.fill();if(f>.25)line(tail,head,'hsla('+hue+',100%,88%,'+clamp(a*.5,0,1)+')',(1.2+a*2.2)*scale);}
     for(let j=1;j<wake.length;j++){
       const a=wake[j-1],b=wake[j],bLux=!!b.lux,age=(now-b.time)/(FX.length*(bLux?1.45:1)),fade=clamp(1-age,0,1)**1.65*FX.intensity*b.power*(bLux?1.32:1),wide=bLux?1.32:1;
       if(fade<.008||b.time-a.time>.18)continue;
       for(let side=0;side<2;side++){
         const hue=(b.hue+side*65+age*105+18*Math.sin(b.time*6))%360,p=side?'b':'a';
         line(a[p],b[p],'hsla('+hue+',95%,63%,'+clamp(fade*.17,0,1)+')',(10*fade+3)*wide*scale);
         line(a[p],b[p],'hsla('+hue+',96%,66%,'+clamp(fade*.60,0,1)+')',(4.5*fade+1.1)*wide*scale);
         line(a[p],b[p],'hsla('+hue+',100%,83%,'+clamp(fade*.83,0,1)+')',(1.15*fade+.65)*wide*scale);
         if(bLux){
           const hue2=(b.hue+137+age*165+22*Math.sin(b.time*7))%360,hue3=(b.hue+252+age*190)%360;
           line(a[p],b[p],'hsla('+hue2+',88%,68%,'+clamp(fade*.34,0,1)+')',(7*fade+2.2)*scale);
           line(a[p],b[p],'hsla('+hue3+',84%,73%,'+clamp(fade*.30,0,1)+')',(4*fade+1.4)*scale);
           line(a[p],b[p],'hsla('+hue2+',92%,86%,'+clamp(fade*.58,0,1)+')',(1.6*fade+.7)*scale);
         }
       }
     }
     for(const p of sparks){const f=clamp(p.life/p.max,0,1),a=clamp(f*.92*FX.sparks,0,1);if(a<.025)continue;
       const q=[p.x,p.y,p.z],tail=[p.x-p.vx*.045,p.y-p.vy*.045,p.z-p.vz*.045];line(tail,q,'hsla('+p.hue+',95%,63%,'+a*.24+')',p.size*3*scale);line(tail,q,'hsla('+p.hue+',95%,83%,'+a+')',p.size*scale);dot3(q,p.size*.65*scale,'hsla('+p.hue+',100%,92%,'+a+')');}
     // Bowl guide lines: a light packet climbs the wall to the rim, then a
     // physics arc shows the launch angle that gets air and drops back in.
     const period=2.7;
     for(let gi=0;gi<guides.length&&sim.z<C.coreZ0;gi++){
       const gd=guides[gi],pn=((((now+gi*.29)%period)+period)%period)/period;
       if(pn>.955||Math.hypot(gd.rim[0]-sim.x,gd.rim[2]-sim.z)>78)continue;
       const wp=v=>[v[0]*S,v[1]*S,v[2]*S];
       const glowSeg=(a,b,alpha,hue)=>{
         if(alpha<.02)return;
         line(wp(a),wp(b),'hsla('+hue+',100%,64%,'+clamp(alpha*.30,0,1)+')',(12*alpha+3)*scale);
         line(wp(a),wp(b),'hsla('+hue+',100%,84%,'+clamp(alpha,0,1)+')',(3.2*alpha+.9)*scale);
       };
       const climbHead=clamp(pn/.32,0,1),climbEnv=pn<.32?1:clamp(1-(pn-.32)/.14,0,1),cn=gd.climb.length-1;
       for(let j=0;j<cn;j++){const f=(j+.5)/cn;if(f>climbHead+.06)continue;glowSeg(gd.climb[j],gd.climb[j+1],climbEnv*(f<=climbHead?clamp(1-(climbHead-f)/.42,0,1):0),188+72*f);}
       const ci=Math.min(cn,Math.round(climbHead*cn));dot3(wp(gd.climb[ci]),3.4*scale,'hsla('+(190+68*ci/Math.max(1,cn))+',100%,90%,'+clamp(climbEnv*.9,0,1)+')');
       if(pn<.24)continue;
       const flyHead=clamp((pn-.24)/.52,0,1),flyEnv=clamp(1-Math.max(0,pn-.84)/.12,0,1),fn=gd.flight.length-1;
       for(let j=0;j<fn;j++){const f=(j+.5)/fn;if(f>flyHead)continue;glowSeg(gd.flight[j],gd.flight[j+1],flyEnv*clamp(1-(flyHead-f)/.40,0,1),48);}
       const fi=Math.min(fn,Math.round(flyHead*fn));dot3(wp(gd.flight[fi]),4*scale,'hsla(48,100%,90%,'+clamp(flyEnv*.95,0,1)+')');
     }
     // Bowl dive arrows: glowing ground chevrons appear only when her angle and path
     // line up with a guide that returns her into the pool; pastel aqua/violet when
     // searching, warm shooting-star gold when aligned.
     if(dive.target&&dive.alpha>.04){const gd=dive.target,ia=clamp(dive.alpha,0,1),al=clamp((dive.align-.4)/.46,0,1),hot=clamp((dive.align-.62)/.3,0,1)*clamp(1-dive.lat/3.5,0,1),ix=gd.inward[0],iz=gd.inward[2],ox=gd.out[0],oz=gd.out[2],sx=-iz,sz=ix,pts=gd.approach,nP=pts.length;for(let j=0;j<nP;j++){const a=pts[j],wave=.5+.5*Math.sin(now*5.4-j*.85),fade=ia*clamp(.38+.62*(j+1)/nP,0,1)*(.55+.45*wave),px=a[0]*S,py=(C.terrain(a[0],a[2]).height+.08)*S,pz=a[2]*S,len=(1.9+.3*wave)*S,wid=1.18*S,tx=px+ix*len*.55,ty=py,tz=pz+iz*len*.55,blx=px-ix*len*.55+sx*wid,blz=pz-iz*len*.55+sz*wid,brx=px-ix*len*.55-sx*wid,brz=pz-iz*len*.55-sz*wid;if(fade<.03)continue;line([blx,py,blz],[tx,ty,tz],'hsla(275,100%,82%,'+clamp(fade*.24,0,1)+')',(8*fade+3)*scale);line([brx,py,brz],[tx,ty,tz],'hsla(275,100%,82%,'+clamp(fade*.24,0,1)+')',(8*fade+3)*scale);line([blx,py,blz],[tx,ty,tz],'hsla('+(192+68*al)+',100%,82%,'+clamp(fade*.95,0,1)+')',(2.4*fade+.8)*scale);line([brx,py,brz],[tx,ty,tz],'hsla('+(192+68*al)+',100%,82%,'+clamp(fade*.95,0,1)+')',(2.4*fade+.8)*scale);if(hot>.03){const ga=fade*hot;line([blx,py,blz],[tx,ty,tz],'hsla(46,100%,78%,'+clamp(ga*.5,0,1)+')',(6*fade+2)*scale);line([brx,py,brz],[tx,ty,tz],'hsla(46,100%,78%,'+clamp(ga*.5,0,1)+')',(6*fade+2)*scale);line([blx,py,blz],[tx,ty,tz],'hsla(52,100%,92%,'+clamp(ga,0,1)+')',(2*fade+.7)*scale);line([brx,py,brz],[tx,ty,tz],'hsla(52,100%,92%,'+clamp(ga,0,1)+')',(2*fade+.7)*scale);}}const rp=gd.rim,ry=(C.terrain(rp[0],rp[2]).height+.1)*S,rw=2.4*S,ra=clamp(ia*(.4+.6*hot),0,1);line([(rp[0]+sx*rw)*S,ry,(rp[2]+sz*rw)*S],[(rp[0]-sx*rw)*S,ry,(rp[2]-sz*rw)*S],'hsla(190,100%,82%,'+clamp(ra*.55,0,1)+')',3.5*scale);if(hot>.03)line([(rp[0]+sx*rw)*S,ry,(rp[2]+sz*rw)*S],[(rp[0]-sx*rw)*S,ry,(rp[2]-sz*rw)*S],'hsla(48,100%,90%,'+clamp(ia*hot,0,1)+')',2*scale);}
     ctx.restore();
     // Wind and speed lines around the screen edge, like the Angelboard lab speed veil.
     const veil=clamp(clamp((sim.speed-7)/26,0,1)*FX.intensity*CAMERA_MOTION+rumble*.35+boostPulse*.35,0,1);
     if(veil>.012){
       ctx.save();ctx.strokeStyle='rgba(190,235,255,'+clamp(.16*veil,0,1)+')';ctx.lineWidth=1.25*scale;ctx.lineCap='round';
       for(let j=0;j<18;j++){const a=j*Math.PI*2/18+.19,ux=Math.cos(a),uy=Math.sin(a),cycle=(((sim.time*(.8+sim.speed*.018)+j*.317)%1)+1)%1,d=.67+cycle*.36,len=.055+.08*veil;const sx=w/2+ux*w*.56*d,sy=h/2+uy*h*.63*d;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+ux*w*len,sy+uy*h*len);ctx.stroke();}
       ctx.restore();
     }
     drawTrickTitle(ctx,w,h);
   }
   function remember(k){if(k==='a'||k==='arrowleft')lastDir=-1;if(k==='d'||k==='arrowright')lastDir=1;}
   function step(dt,keys,allowed,still,audio){
     if(dt<=0)return;clock+=dt;
     let input={};for(const k of keys)input[KEYMAP[k]||k]=true;
     if(input.a&&!input.d)lastDir=-1;else if(input.d&&!input.a)lastDir=1;
     input.spinSteer=lastDir;input.overhead=!!(input.shift&&input.f||input.overhead);
     const terrain=quay?P.flat:C.terrain;
     // Small fixed substeps from the original engine plus host collision guard.
     // The quay remains dry, gate-aware and obstacle-aware; never tunnel even during Q.
     let rem=Math.min(dt,.1),events=[];
     while(rem>1e-7){const h=Math.min(1/120,rem),x=sim.x,z=sim.z;
       P.advance(sim,input,h,p,terrain);events.push(...sim.events);
       if(quay&&!allowed(sim.x*S,sim.z*S)){
         if(allowed(x*S,sim.z*S)){sim.x=x;sim.vx=0;}else if(allowed(sim.x*S,z*S)){sim.z=z;sim.vz=0;}else{sim.x=x;sim.z=z;sim.vx=sim.vz=0;}
         sim.speed=Math.hypot(sim.vx,sim.vz);sim.forwardSpeed=sim.vx*Math.sin(sim.yaw)+sim.vz*Math.cos(sim.yaw);
         notice='SHORELINE · FIELD BRAKE';noticeUntil=clock+.7;
       }else if(!quay&&(Math.abs(sim.x)>C.bounds.x-1||sim.z<C.bounds.z0+1||sim.z>C.bounds.z1-1)){
         sim.x=clamp(sim.x,-C.bounds.x+1,C.bounds.x-1);sim.z=clamp(sim.z,C.bounds.z0+1,C.bounds.z1-1);sim.vx*=.35;sim.vz*=.35;sim.speed=Math.hypot(sim.vx,sim.vz);
       }
       rem-=h;
     }
     for(const e of events){audio?.event(e,sim);if(!still)fxEvent(e,sim);
       if(!still&&e.type==='moonloop')showTrickTitle(e.name||'Moonloop','moon');
       else if(!still&&e.type==='overhead')showTrickTitle(e.name||'Halo spin','halo');
       else if(!still&&e.type==='luxury-enter')showTrickTitle(e.name||'Luxury Combo','luxury');
       if(e.type==='landing'){notice=e.clean?'LANDING · '+(e.grade||(e.perfect?'PERFECT':'CLEAN'))+' · '+Math.round((e.retention??1)*100)+'%':'HARD LANDING · '+Math.round((e.retention??0)*100)+'%';noticeUntil=clock+1.9;}
       else if(e.type==='spin-exit'&&e.clean){notice=(e.landingSync?'LANDING SYNC · ':'SPIN · ')+(e.grade||(e.perfect?'PERFECT':'CLEAN'))+' · '+Math.round((e.retention??1)*100)+'%';noticeUntil=clock+1.7;}
       else if(e.type==='spin-buffer'){notice='SPIN SYNC · LAND WITH SPACE + Z/X';noticeUntil=clock+1.2;}
       else if(e.type==='latch-spin'){notice='LATCH COMBO · '+e.name;noticeUntil=clock+1.5;}
       else if(e.type==='latch-spin-exit'&&e.clean){notice='LATCH COMBO · '+e.name+' · CLEAN';noticeUntil=clock+1.5;}
       else if(e.type==='reverse-double'){notice='DOUBLE-TAP REVERSE · FAST';noticeUntil=clock+1.2;}
       else if(e.type==='reverse-engage'){notice=e.double?'REVERSE · FAST ENGAGED':'REVERSE ENGAGED';noticeUntil=clock+1.3;}
       else if(e.type==='spin-denied'&&e.landing){notice='SPIN SYNC · '+e.reason;noticeUntil=clock+1.4;}
       else if(e.type==='spin-lock'){notice='SPIN LOCK · PERFECT';noticeUntil=clock+1.7;}
       else if(e.type==='trick-buff'){notice='CLEAN TRICK · DRIVE +'+Math.round((sim.buffPower||0)*100)+'%';noticeUntil=clock+2.2;}
       else if(e.type==='shortcut'){notice='SHORTCUT · '+e.id;noticeUntil=clock+2.0;}
       else if(e.type==='flow-link'){notice=e.count+' STAGE FLOW · '+e.label;noticeUntil=clock+1.8;}
       else if(e.type==='luxury-enter'){notice='LUXURY COMBO · '+(e.chain||0)+' CLEAN CHAIN · ARMS BEHIND BACK';noticeUntil=clock+2.2;}
       else if(e.type==='luxury-exit'){notice='LUXURY COMBO ENDED · '+String(e.reason||'FLOW ENDED').toUpperCase();noticeUntil=clock+1.6;}
       else if(e.type==='trick-denied'){notice='TRICK DENIED · '+e.name+' · '+e.reason;noticeUntil=clock+1.6;}
       else if(e.type==='flip-grab'){notice='FLIP GRAB · '+e.name;noticeUntil=clock+1.5;}
       else if(e.type==='maneuver'){notice=(e.fused?'FUSION · ':'AIR TRICK · ')+e.name;noticeUntil=clock+1.6;}
       else if(e.type==='fusion'){notice='FUSION · '+e.name;noticeUntil=clock+1.9;}
       else if(e.type==='retro-enter'){notice='COUNTERPROPULSION · '+e.name;noticeUntil=clock+1.5;}
       else if(e.type==='retro-exit'&&e.clean){notice='RETROSPIN · CLEAN'+(e.points?' · +'+e.points:'');noticeUntil=clock+1.5;}
       else if(e.type==='rim-cartwheel-arm'){notice='MOONWHEEL · ARMED · '+String(e.reason||'CLIMB TO RIM');noticeUntil=clock+1.2;}
       else if(e.type==='rim-cartwheel-enter'){notice='MOONWHEEL · MAGNET RIM LOCK'+(e.fast?' · FAST SPIN':'')+' · '+Math.round((e.spinRate||0)*180/Math.PI)+'°/s';noticeUntil=clock+1.5;}
       else if(e.type==='rim-cartwheel-exit'&&e.clean){notice='MOONWHEEL · CLEAN · +'+e.points+' · DIVE '+Math.round(e.diveSpeed||0)+' m/s';noticeUntil=clock+1.8;}
       else if(e.type==='carve-enter'){notice='S TAP · MOONBALL CARVE';noticeUntil=clock+1.2;}
       else if(e.type==='brake-engage'){notice='DOUBLE TAP S · MAGNETIC BRAKE';noticeUntil=clock+1.4;}
     }
     audio?.update(sim,p);sync();
     const target=sim.wall?sim.wallHeading:sim.yaw;heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(still?1:1-Math.exp(-6*dt));
     if(still)clearFX();else updateFX(sim,dt);
   }
   function pose(actor,t,still){
     const yaw=(sim.wall?sim.wallHeading:sim.yaw)+(sim.groundSpinYaw||0)+(sim.retroYaw||0)+(sim.latchSpinYaw||0);
     base.p=[sim.x*S,sim.y*S,sim.z*S];base.r[1]=yaw;tilt.r[2]=sim.wallTilt||0;
     pivot.r=[-(sim.spin+sim.pitch),sim.trickYaw+sim.overheadYaw,sim.roll];pivot.p=[0,sim.overheadLift*.92,-(sim.grabBack||0)*(p.flipGrabBack??.62)];
     // Moonloop: the cartwheel orbit carries her body over her head in a full
     // backward pitch, while models.js balls her up like the Moonball carve.
     const moon=sim.flip&&sim.flip.kind==='moonloop'&&!sim.flip.flipGrab?sim.flip:null,mp=moon?clamp(moon.progress||0,0,1):0,ma=TAU*mp*mp*(3-2*mp);
     const mL=.64,cx=.055,cy=.715,orbitX=cx-mL*Math.sin(ma),orbitY=cy-mL*Math.cos(ma);
     if(attached===actor){
       if(sim.rimCartwheel){const a=sim.rimCartwheelRoll||0,L=.98,cx=.055,cy=1.055;actor.root.p=[cx-L*Math.sin(a),cy-L*Math.cos(a),0];actor.root.r=[a,Math.PI*.53,0];}
       else if(moon){actor.root.p=[orbitX,orbitY,0];actor.root.r=[ma,Math.PI*.53,sim.lean*.45];}
       else{actor.root.p=[.055,.075,0];actor.root.r=[0,Math.PI*.53,sim.lean*.45];}
     }
     else if(moon){actor.root.p=[base.p[0]+orbitX,base.p[1]+orbitY,base.p[2]];actor.root.r=[ma,yaw+Math.PI*.53,(sim.wallTilt||0)*.75+sim.lean*.6];}
     else{actor.root.p=[base.p[0],base.p[1]+.075,base.p[2]];actor.root.r=[0,yaw+Math.PI*.53,(sim.wallTilt||0)*.75+sim.lean*.6];}
     actor.ridePose?.(sim,id,still);
   }
   // Camera motion 90% scales the speed drift and the lean side shift. The view
   // sits further away and higher than before. In a deep bowl it pulls back more
   // and stays above the deck, so Fiji can carve below ground under a higher angle.
   // Acceleration adds a subtle high-frequency rumble to eye and aim.
   function camera(){
     const x=state.x,z=state.z,y=sim.y*S,m=CAMERA_MOTION,sin=Math.sin(heading),cos=Math.cos(heading),sp=Math.min(sim.speed/40,1);
     const bowl=!quay&&sim.z<C.coreZ0?C.bowlAt(sim.x,sim.z):null,deep=bowl?clamp(bowl.depth/17.25,0,1):0;
     const lead=1.2+m*Math.min(sim.speed/18,1.3),d=5.6+m*sp*1.25+deep*2.8,side=m*clamp(sim.lean||0,-.65,.65)*1.6;
     const lift=3.35+m*Math.min(sim.speed/38,1)*.5+deep*1.0;
     const ex=x-sin*d+cos*side,ez=z-cos*d-sin*side;
     const deck=quay?0:Math.max(0,C.terrain(ex/S,ez/S).height)*S;
     const floorY=deck+1.6+deep*3.4;
     const eye=[ex,Math.max(y+lift,floorY),ez],aim=[x+sin*lead,y+1.08+deep*.68,z+cos*lead];
     const amp=.05*rumble+.07*boostPulse+.04*impactPulse;
     if(amp>.0005){const t=sim.time;
       eye[0]+=amp*(Math.sin(t*53.1)+.5*Math.sin(t*71.7));eye[1]+=amp*.8*(Math.sin(t*61.3+1.7)+.5*Math.sin(t*83.9));eye[2]+=amp*.6*Math.sin(t*47.7+2.1);
       aim[0]+=amp*.3*Math.sin(t*53.1);aim[1]+=amp*.25*Math.sin(t*61.3+1.7);
     }
     return [eye,aim];
   }
   function status(){return {profile,route,sim,notice:clock<noticeUntil?notice:'',params:p};}
   function attach(actor){if(attached===actor)return;root.children=root.children.filter(n=>n!==actor.root);tilt.children.push(actor.root);attached=actor;pose(actor,0,true);}
   function dispose(){base.visible=false;clearFX();
     if(attached){tilt.children=tilt.children.filter(n=>n!==attached.root);root.children.push(attached.root);attached.root.p=[state.x,0,state.z];attached.root.r=[0,state.face,0];attached.resetRidePose?.();attached=null;}
     const discard=new Set([base]);root.children=root.children.filter(n=>!discard.has(n));}
   reset(route,quay?{x:state.x/S,z:state.z/S,y:0,yaw:state.face+Math.PI}:null);
   return {reset,step,pose,camera,status,remember,attach,dispose,quay,paint,guides};
 }
 let drive=null;
 function audio(prefs,enabled){
   if(!drive&&window.HoverboardAudio)drive=new HoverboardAudio.Engine(window.AudioContext||window.webkitAudioContext);
   if(!drive)return null;drive.setVolume(Math.min(1,(prefs.volume??.65)*.92));drive.setEnabled(!!prefs.audioEnabled);drive.setActive(!!enabled);return drive;
 }
 function silence(){drive?.setActive(false);}
 // Start the board audio inside a mount or ride gesture so the browser lets it play.
 function unlock(prefs){const e=audio(prefs,true);if(e&&(!e.ctx||e.ctx.state!=="running"))e.unlock?.();return e;}
 return {SCALE,PARK_SCALE,profiles,routes,mounts,dock,valid,params,init,select,available,pad,board,makeMounts,makeDock,buildCourse,create,KEYMAP,audio,unlock,silence};
})();
