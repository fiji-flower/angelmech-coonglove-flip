/* AngelMech: native RC1B ride adapter, workstation props and Freeride Pier.
   Original physics, foundry meshes, course metadata and drive audio are unmodified. */
window.TuesdayMobility=(()=>{
 "use strict";
 const P=window.HoverboardPhysics,C=window.RooftopCourse,F=window.NacreBoardFoundry,D=window.TuesdayDisc;
 const SCALE=.28,PARK_SCALE=SCALE*1.5,TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 let sunwheelHeat=0;
 // Same input model as the RC1B ride lab: every host key is passed through,
 // a tap or hold of A/D remembers the spin side, the latest deliberate press
 // wins, and one held steering key takes priority.
 const KEYMAP={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',' ':'hop',hop:'hop',c:'turn180',x:'turn360',overhead:'overhead',r:'r','1':'1','2':'2','3':'3','4':'4','5':'5','6':'6',v:'v'};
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
 const labTuning={mass:76,thrust:1500,topSpeed:46,drag:.02,slopeGain:1.4,hoverHeight:.78,spring:2450,damping:.82,fieldRange:1.5,brakeForce:875,reverseSpeed:6.5,reverseThrust:.55,reverseDelay:.08,reverseTapMaxSpeed:18/3.6,lockForce:2200,turnRate:3.3,grip:7.9,carveGrip:1.6,driftMinSpeed:12.5,driftTurnGain:2,driftBrakeFactor:.75,driftMaxAngle:1.05,driftRecover:9.5,counterGrip:2.1,driftMomentum:1,spinMinSpeed:10.5,spin180Time:.55,spin360Time:1.08,spinDrag:.4,spinLockWindow:.27,spinCooldown:.3,transferReach:3.0,transferRedirect:.95,transferLandingRetention:.98,airWallReach:1.55,flowWindow:5.75,trickBuffTime:2.5,trickBuffPower:.43,perfectBuffPower:.59,boostSpeed:10.9,boostTapSpeed:10.35,boostTapHold:.12,boostAccel:19,boostDuration:.46,cornerBonus:4.7,cornerMinSpeed:14.5,cornerGrace:.2,wallMinSpeed:13.5,wallClimbAccel:21,wallHoldTime:1.7,wallFieldG:4.2,wallPopSpeed:6.5,wallCaptureRange:4.4,wallCaptureAccel:17,wallAutoClimb:.8,railMinSpeed:5,railReach:1.30,railDrag:.05,railPopSpeed:8.6,railThrust:.78,landingWindow:.39,perfectRetention:1,cleanRetention:.91,hardRetention:.72,hopSpeed:8.1,hopForward:.35,airControl:.65,flipTime:.82,gravity:18,overheadMinHeight:2.4,overheadTime:1.3,airLiftAccel:10,airLiftDrag:4.5,airLiftConvert:.25,airLiftTime:.8,coastHoldTime:5,airBursts:5,airBurstAccel:28,airBurstTime:.18,airBurstLift:6,airBurstSpeed:52,trickBuffer:.16,fusionWindow:.20,grabMinHold:.14,grabPitch:.42,flipGrabTime:.78,flipGrabPitch:.24,flipGrabBack:.62,doubleTapWindow:.32,tapHoldTime:.18,tapCarveMinSpeed:5,tapCarveTime:.72,retroMinSpeed:9,retroMinAirSpeed:8,retroMinHeight:.9,retroTime:.62,retroCooldown:1,retroAirCancel:.62,retroLift:1.8,retroThrust:22,retroThrustTime:.26,retroPoints:260,maneuverMaxVy:8,fusionClearanceBonus:.35,fusionTimeBonus:.10,moonloopWindow:.65,reverseDoubleSpeed:100/3.6,reverseDoubleThrust:.8,latchSpinMinSpeed:7,latchSpinCooldown:.55,railWhipTime:.20,railRotorTime:.34,wallWhipTime:.24,wallRotorTime:.38};
 const CAMERA_MOTION=.9;
 const profiles={
  moonmilk:{id:'moonmilk',name:'Moonmilk',owner:'Fiji',style:'Aerial Freestyle',color:'#d5ffff',trim:'#e8cda4',mount:'Tidal Halo',route:'freestyle',
    description:'Opalescent finesse. Light vertical lift and responsive aerial correction for flips, grabs and halo chains.',
    overrides:{...labTuning}},
  thornscript:{id:'thornscript',name:'Thornscript',owner:'Lance',style:'Magnetic Precision',color:'#d7ff9c',trim:'#c3cbd2',mount:'The Sigil Reliquary',route:'flow',
    description:'Measured, surgical momentum. Stronger magnetic engagement, grip recovery and glide along rails. Geometry, carve, reverse and vault with intention.',
    overrides:{drag:.07,carveGrip:1.0,grip:5.0,counterGrip:1.55,railReach:1.42,railDrag:.043,wallCaptureRange:4.55}}
 };
 const routes=[['freestyle','Freestyle kicker'],['bowl','Venice bowls'],['reversal','Reversal court'],['flow','Wall → rail → roof'],['speed','Longline speedway'],['ridge','Breakwater descent'],['carve','Carving court'],['cable','Pearl cable'],['promenade','Coral railing'],['moonspire','Moonspire roof'],['lantern','Lantern balcony'],['balcony','Balcony grind'],['moonwall','Moon Basin wall'],['seam','Pearl seam'],['riviera','Nacre Riviera'],['lido','Lido Nacre beach'],['heights','Angel City avenue']];
 // Freeride Pier terrain screen looks (23 Dec 2026): visual-only floor paints.
 // 'original' keeps the pastel pavers deck; every other id is painted by
 // mobility/terrain-screen.js on one live canvas mapped across the park floor.
 const terrainLooks=[['original','Original deck'],['black-water','Black Water'],['static-choir','Static Choir'],['prism-tear','Prism Tear'],['chroma-ripple','Chroma Ripple'],['bitrot-tide','Bitrot Tide'],['blue-hour','Blue Hour'],['angelwire','Angelwire'],['velvet-static','Velvet Static']];
 const DEFAULT_TERRAIN_LOOK='black-water';
 const validTerrainLook=id=>terrainLooks.some(([v])=>v===id);
 let activeTerrainLook=DEFAULT_TERRAIN_LOOK;
 // Park radio station for the Moon Basin Apartments wall TV (25 Dec 2026): the
 // same two values as state.mobility.station ("aquarium" or "echoddt"). init()
 // reads it from the memory card and interface.js calls setStation() when the
 // TV stack prompt switches the station; decorateHeights.animate repaints the
 // wall TV at once on a change, and mbTvCompose in mobility/sign-art.js reads
 // station().
 let radioStation='aquarium';
 function setStation(id){if(id!=='echoddt'&&id!=='aquarium')return false;if(id===radioStation)return false;radioStation=id;return true;}
 function station(){return radioStation;}
 // World-mapped UVs for the park floor screen: one 1024 tile repeats evenly in
 // world X/Z (6.4 texels per world unit, about 2.7 per course metre).
 const TERRAIN_SCREEN_UV={s:1/160,ou:.5,ov:1.37};
 // The same live screen paint climbs the ramps and magnet walls: curved wall
 // strips share the deck's world X/Z mapping, vertical faces map Z/Y and ramp
 // risers map X/Y at 32 world units per repeat.
 const TERRAIN_CURVE_UV={s:1/160,ou:.5,ov:1.37,u:'x',v:'z'};
 const TERRAIN_WALL_UV={s:1/32,ou:.5,ov:1.37,u:'z',v:'y'};
 const TERRAIN_RAMP_UV={s:1/32,ou:.5,ov:1.37,u:'x',v:'y'};
 // Two existing east-side work tables: local x=13.675 and z=4.20 / 7.85.
 // Facing the central aisle (-X), suspended above existing tools, within tabletop footprints.
 const mounts=[
   {id:'moonmilk',anchor:'mobMoonmilk',x:73.29,y:2.45,z:17.91, approach:[69.28,17.91,-Math.PI/2], side:[73.84,17.91]},
   {id:'thornscript',anchor:'mobThornscript',x:73.29,y:2.45,z:21.56, approach:[69.28,21.56,-Math.PI/2], side:[73.84,21.56]}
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
 function parkedFields(m){
   const p=m.parked&&typeof m.parked==='object'?m.parked:null,room=p&&typeof p.room==='string'?D.rooms[p.room]:null,b=room?.bounds;
   const parked=p&&room&&[p.x,p.z,p.yaw].every(Number.isFinite)&&p.x>=b[0]&&p.x<=b[1]&&p.z>=b[2]&&p.z<=b[3]?{room:p.room,x:p.x,z:p.z,yaw:p.yaw}:null;
   const riding=!parked&&m.riding===true;
   return {parked,carrying:!parked&&!riding&&m.carrying===true,riding};
 }
 function init(s,raw={}){
   const m=raw.mobility||{},board=valid(m.board)?m.board:'',look=validTerrainLook(m.terrainLook)?m.terrainLook:DEFAULT_TERRAIN_LOOK;activeTerrainLook=look;radioStation=m.station==='echoddt'?'echoddt':'aquarium';
   // tutOffer (24 Dec 2026): 0 not offered, 1 pending (the offer stays in the tutorial panel until the player removes it), 2 removed for good.
   s.mobility={board,selected:!!board,route:routes.some(([id])=>id===m.route)?m.route:(profiles[board]?.route||'freestyle'),terrainLook:look,best:Math.max(0,Math.min(1e7,Number.isFinite(m.best)?Math.round(m.best):0)),camera:m.camera==='far'?'far':'near',station:m.station==='echoddt'?'echoddt':'aquarium',rideTime:Number.isFinite(m.rideTime)&&m.rideTime>0?Math.round(m.rideTime*100)/100:0,tutOffer:m.tutOffer===1||m.tutOffer===2?m.tutOffer:0,...parkedFields(m)};
   // Existing saves are left alone; in-flight saves return to a dry practice start.
   if(s.room==='freeride'){
     if(!board){s.mobility.board='moonmilk';s.mobility.selected=true;}
     if(!Number.isFinite(s.x)||!Number.isFinite(s.z)){[s.x,s.z,s.yaw]=pad(s.mobility.board,s.mobility.route);s.face=s.yaw;}
   }
   // Riding is only valid outside; indoors the board rests on its wall mount.
   if(s.room!=='quay'&&s.room!=='freeride')s.mobility.riding=false;
  // Board home (28 Dec 2026): a card loaded inside Coonglove & Glass puts the board
  // back on its wall mount, so an old atelier save with the board parked at the
  // pier no longer loads with an empty mount and no board in reach.
   if(s.room==='coonglove')homeBoard(s);
   // Board in hand (27 Dec 2026): saved mid-ride cards from before the riding flag kept
   // no board at all in the pier or on the quay. The board waits beside her feet there,
   // so she can mount it again right where she stands.
   if((s.room==='freeride'||s.room==='quay')&&s.mobility.selected&&!s.mobility.parked&&!s.mobility.carrying&&!s.mobility.riding&&Number.isFinite(raw.x)&&Number.isFinite(raw.z)){
     // A pier spot she cannot walk on (inside a bowl, or a clamped room edge) parks the board at the route pad instead.
     if(s.room==='freeride'&&!freerideWalk(s,s.x,s.z)){const p=pad(s.mobility.board,s.mobility.route);s.mobility.parked={room:s.room,x:p[0],z:p[1],yaw:p[2]};}
     else s.mobility.parked={room:s.room,x:s.x,z:s.z,yaw:s.face};
   }
   return s;
 }
 // Board off its mount (28 Dec 2026): the selected board is not on its wall mount
 // while Fiji carries it, rides it or has set it down. makeMounts hides the wall
 // board mesh and the workstation panel offers Put board back on this one rule.
 function offMount(s,id){const m=s?.mobility;return !!(m&&m.board===id&&(m.carrying===true||m.riding===true||!!m.parked));}
 // Board home on its wall mount (28 Dec 2026): in Coonglove & Glass the selected board
 // rests on its wall mount. Called when a card loads in the atelier and when Fiji
 // returns there, and by the workstation "Put board back" button. Returns true when
 // it moved the board.
 function homeBoard(s){
  const m=s?.mobility;if(!m||m.selected!==true||!valid(m.board))return false;
  if(!(m.carrying===true||m.riding===true||!!m.parked))return false;
  m.parked=null;m.carrying=false;m.riding=false;return true;
}
// Nacre Promenade build 1 (28 Dec 2026): park a just-ridden board beside her, 0.85 m east of the gate spawn.
function parkBeside(s,room,spawn){const m=s?.mobility;if(!m||!spawn)return false;m.parked={room:room,x:spawn[0]+.85,z:spawn[1],yaw:spawn[2]};return true;}
function select(s,id){if(!valid(id))return false;if(!s.mobility)init(s);s.mobility.board=id;s.mobility.selected=true;s.mobility.route=profiles[id].route;return true;}
 function setTerrainLook(id){if(!validTerrainLook(id))return false;activeTerrainLook=id;return true;}
 function terrainLook(){return activeTerrainLook;}
 function available(s,id){if(id===dock.id)return !!s.mobility?.selected&&!!s.coonglove?.accessUnlocked;return true;}
 function register(){
   // Board menu at Coonglove & Glass: keep the prompt at the table end and add the
   // same menu when Fiji walks right up to the board on its mount.
   for(const m of mounts){const name='Inspect '+profiles[m.id].name+' · '+profiles[m.id].owner+'’s workstation';D.rooms.coonglove.objects.push({id:m.anchor,name,x:70.15,z:m.z,y:m.y,reach:2.05},{id:m.anchor,name,x:m.side[0],z:m.side[1],y:m.y,reach:2.05});}
   // Angel City build 1 (27 Dec 2026): the Freeride Pier room now reaches the
   // Nacre Heights bay (x ±111, z 304..431); the south and west park edges stay.
   // Nacre Promenade build 1 (28 Dec 2026): the room continues north up the v9
   // promenade (plan Y 36.74..510), forecourt, Grand Stair and East Extension
   // (plan X 107.34..170, plan Y 518.635..612.085) to the Black Sand Cove gate.
   const PR=window.TuesdayPromenade;
   D.rooms.freeride={name:'Nacre Freeride Pier',sub:'Coastal mobility court · Nacre Promenade',bounds:[PR?PR.parkX(612.085)*PARK_SCALE:-C.nacreHeights.play.x1*PARK_SCALE,PR?PR.parkX(36.74)*PARK_SCALE:C.nacreHeights.play.x1*PARK_SCALE,C.bounds.z0*PARK_SCALE,PR?PR.parkZ(170)*PARK_SCALE:C.nacreHeights.play.z1*PARK_SCALE],start:pad('moonmilk','freestyle'),walls:[],objects:[]};
   if(PR&&PR.register)PR.register(D);window.AngelBridge?.register(D,PR,window.TuesdayCoast);
 }
 register();
 const glow=v=>({glow:v}), hex=c=>'#'+c.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join(''),rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// Lido Nacre beach sand (24 Dec 2026): one palette and hash for the sand overlay
// and the dune cells of the ground mesh, so the two always match.
 const LIDO_SAND={dry:['#f7e7d4','#f5ddd9','#f3d6e1','#efe2ca'],wet:['#e4cee9','#dcc4e3','#ead4e6'],hash:(x,z,s)=>{const v=Math.sin(x*.37+z*.53+s*1.7)*43758.5453;return v-Math.floor(v);}};
// Lido shore extension (24 Dec 2026): the purple sand slope past the beach edge is
// 8 units longer toward the sea (the sand skirt runs 22 units, was 14). The three
// pastel foam wave lines, the six water glints and the opal sun rings move out by
// the same 8 units, so the LED sun, the waves and the reflection keep their exact
// look and spacing; only the purple sand right before the waves gets more room.
 const LIDO_SHORE_EXTRA=8;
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
  // Underglow under the ride board and a tiny float lift (22 Dec 2026, faded
  // down 23 Dec 2026, Living Spectrum palette 23 Dec 2026). The Moonmilk board
  // floats on a small soft gradient around its underside that cycles through
  // the seven Living Spectrum colours of Chromatic Resonance (rose, peach,
  // custard, mint, sky, lilac, orchid); the Thornscript board keeps its static
  // phosphorescent green glow. The ground reflection in the ride overlay now
  // carries almost all of the light, so the board keeps only five stacked ovals
  // that fade out to translucent at the rim and two tiny inner touches just
  // under the deck. The old rail strips and pods (rectangular pieces) are gone.
  // Every piece is an emissive dynamic joint under the board pivot, sits at or
  // below local y -0.19 and is very faint. Physics, hoverHeight values and the
  // foundry meshes are unchanged.
  const RIDE_HOVER_LIFT=.15,MOON_CYCLE=.13,THORN_GLOW=[.56,1,.34];
  // Chromatic Resonance Living Spectrum (arcade / high energy): ROSE #FF83B9,
  // PEACH #FFB77B, CUSTARD #FFF3A0, MINT #8BF5BD, SKY #7CDBFF, LILAC #A6A0FF,
  // ORCHID #E4A1FF. The Moonmilk underglow cycles through these seven colours.
  const LIVING=['#ff83b9','#ffb77b','#fff3a0','#8bf5bd','#7cdbff','#a6a0ff','#e4a1ff'].map(rgbOf);
  const living=u=>{const n=LIVING.length,f=((u%1)+1)%1*n,i=Math.floor(f),a=f-i,c0=LIVING[i],c1=LIVING[(i+1)%n];return [0,1,2].map(j=>c0[j]+(c1[j]-c0[j])*a);};
  function boardUnderglow(G,pivot,id){
    const moon=id==='moonmilk',under=G.group(pivot);under.dynamic=true;under.s=[.47,.47,.47];
    const piece=(n,op)=>{n.opacity=op;n.tint=[1,1,1];n.dynamic=true;return n;};
    const disc=(y,rx,rz,op)=>{const n=piece(G.cylinder(under,0,y,0,1,1,.014,26,'#ffffff',{glow:1}),op);n.s=[rx,1,rz];return n;};
    // Small gradient: wide and nearly clear at the rim, a little stronger inward.
    const bloom=[disc(-.262,1.16,2.3,.014),disc(-.258,.98,2.04,.022),disc(-.254,.8,1.76,.032),disc(-.25,.62,1.46,.044),disc(-.246,.44,1.14,.06)];
    // Inner touch: two faint discs just under the deck.
    const core=[disc(-.214,.3,.62,.09),disc(-.206,.17,.36,.13)];
    function update(t,still){
      if(!moon){
        for(const n of bloom)n.tint=THORN_GLOW.slice();for(const n of core)n.tint=THORN_GLOW.slice();return;
      }
      const h=(still?0:t)*MOON_CYCLE,pulse=still?0:.5+.5*Math.sin((still?0:t)*4.6);
      // Seven pieces spread around the Living Spectrum wheel, cycling with time.
      bloom.forEach((n,i)=>{n.tint=living(h+i/7);});
      core[0].tint=living(h+.5);core[1].tint=living(h+.5+.14);
      if(!still){bloom[0].opacity=.01+.006*pulse;core[1].opacity=.11+.04*pulse;}
    }
    update(0,true);return update;
 }
 function makeMounts(G,root,inside){
   const items=[];
   for(const m of mounts){
     const q=G.group(root,m.x,m.y,m.z),moon=m.id==='moonmilk',p=profiles[m.id],metal=moon?'#e7d1af':'#828894';q.dynamic=true;
     // Rear spine anchors into the existing east bench, front toward aisle. (24 Dec 2026)
     // The old rear plate was an H of three dark boxes (a 1.64-tall post and two 0.70-wide
     // crossbars at y +-0.81). The crossbars peeked out at the top and under the tail of
     // the sculpted board as a dark rectangle, hiding the shape and the glow behind it.
     // Only a slim spine in the mount metal is left: hidden behind the deck from the aisle
     // front view, and only a slim post from the side.
     const back=G.group(q,.23,0,0);G.box(back,0,0,0,.10,1.24,.10,metal);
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
      // Wall mount empty while the board is off it (27 Dec 2026): a board she carries,
      // rides or has parked leaves its mount, so the same board shows in one place only.
      // The mount structure behind the board stays visible, the other board stays on
      // its mount, and selection alone still keeps a board on its mount.
      floating.visible=!offMount(s,m.id);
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
   const atArr=a=>[a[0]*K,a[1]*K,a[2]*K],dyn={rings:[],glints:[],prisms:[],beacons:[],hgLast:-100,motelLast:-100};
   // --- Lido Nacre beach: pale sand overlay, shoreline skirt and glowing foam ---
   {
     const pts=[],cols=[],dry=LIDO_SAND.dry,wet=LIDO_SAND.wet,hash=LIDO_SAND.hash;
// 24 Dec 2026: sand heights use terrainBase, so the Lido opal pavilion's tiled
// plinth floor (terrain() height 1.0) stays bare brick and no sand covers it.
     const TerBase=C.terrainBase||C.terrain,step=4.5,bowlAtCorner=(x,z)=>!!C.terrain(x,z).bowl;
     for(let x=beach.x0;x<beach.x1;x+=step)for(let z=beach.z0+1.5;z<beach.z1;z+=step){
       const X=Math.min(beach.x1,x+step),Z=Math.min(beach.z1,z+step);
       if(bowlAtCorner(x,z)||bowlAtCorner(X,z)||bowlAtCorner(x,Z)||bowlAtCorner(X,Z))continue;
       const A=[x*K,(TerBase(x,z).height+.05)*K,z*K],B=[x*K,(TerBase(x,Z).height+.05)*K,Z*K],E=[X*K,(TerBase(X,Z).height+.05)*K,Z*K],Q=[X*K,(TerBase(X,z).height+.05)*K,z*K];
       const mx=(x+X)/2,mz=(z+Z)/2,pool=mz<beach.shoreZ-3?wet:dry,c1=rgbOf(pool[Math.floor(hash(mx,mz,1)*pool.length)%pool.length]),c2=rgbOf(pool[Math.floor(hash(mx+.8,mz+.5,2)*pool.length)%pool.length]);
       pts.push(A,B,E,A,E,Q);cols.push(c1,c1,c1,c2,c2,c2);
     }
     if(pts.length)G.tri(p,pts,'#ffffff',{vertexColors:cols,texture:'plain'});
     // Sand skirt from the shore edge down to the sea, then three pastel foam lines.
     // 24 Dec 2026: the skirt is 8 units longer (LIDO_SHORE_EXTRA), a longer purple
     // slope past the beach edge down to the water line; the foam lines move out
     // with the skirt tip so they keep lapping at the same spot on the sand.
     const zEdge=beach.z0+1.5,zFar=zEdge-14-LIDO_SHORE_EXTRA,sk=[],skc=[];
     for(let x=beach.x0;x<beach.x1;x+=6){const X=Math.min(beach.x1,x+6),y0=(C.terrain(x,zEdge).height+.05)*K,y1=(C.terrain(X,zEdge).height+.05)*K;
       const A=[x*K,y0,zEdge*K],B=[X*K,y1,zEdge*K],E=[X*K,-.925,zFar*K],Q=[x*K,-.925,zFar*K],c=rgbOf('#dcc6e6'),d=rgbOf('#c9b6df');
       sk.push(A,B,E,A,E,Q);skc.push(c,c,c,d,d,d);}
     if(sk.length)G.tri(p,sk,'#ffffff',{vertexColors:skc,texture:'plain'});
     for(let i=0;i<3;i++){const col=['#fff7fb','#c8f7ff','#ffd9f0'][i];
       for(let x=beach.x0;x<beach.x1-12;x+=12){const z1=zFar+1.4-i*2+1.1*Math.sin(x*.11+i*1.9),z2=zFar+1.4-i*2+1.1*Math.sin((x+12)*.11+i*1.9);
         beam(G,p,[x*K,(-.89+i*.02),z1*K],[(x+12)*K,(-.89+i*.02),z2*K],.085,col,gl(.85));}}
   }
   // --- Checkered Lido terrace with a pastel sunburst medallion ---
   {
     const tcols=['#ffc6e4','#a9f3ee','#ffe9b0','#d5c2ff'],tw=(tc.x1-tc.x0)/18,td=(tc.z1-tc.z0)/7;
     // Tiles sit clearly above the sand overlay (top .10 vs sand .05) so the two do not z-fight.
     for(let i=0;i<18;i++)for(let j=0;j<7;j++)bx(tc.x0+(i+.5)*tw,.075,tc.z0+(j+.5)*td,tw-.08,.05,td-.08,tcols[(i+j*2)%4],gl(.22));
     for(const [r,col] of [[4.8,'#fff0b8'],[3.6,'#ffc2de'],[2.5,'#d5b8ff'],[1.4,'#a9ecff']])cy(0,.13,-460,r,r,.06,26,col,gl(.6));
     for(let i=0;i<12;i++){const a=i*TAU2/12;bl(Math.cos(a)*5.9,.21,-460+Math.sin(a)*5.9,.28,.18,.28,['#ffe9a8','#ffb3de','#b8f2ff'][i%3],6,3,gl(.88));}
     // Spinning wheel overlay on the sunburst medallion (22 Dec 2026): eight pastel
     // spokes and a hub turn all the time, and whirl fast while a rider is launched.
     {const sp=G.group(p,0,.185*K,-460*K);sp.dynamic=true;dyn.spinner={g:sp,angle:0,last:null};
       for(let i=0;i<8;i++){const a=i*TAU2/8,spoke=G.box(sp,Math.cos(a)*2.5*K,0,Math.sin(a)*2.5*K,.2*K,.05*K,4.6*K,i%2?'#fff0b8':'#ffb3de',gl(.88));spoke.r[1]=Math.PI/2-a;}
       G.cylinder(sp,0,.03*K,0,.8*K,.8*K,.06*K,18,'#a9ecff',gl(.9));
       for(let i=0;i<8;i++){const a=i*TAU2/8;G.ball(sp,Math.cos(a)*4.55*K,.02*K,Math.sin(a)*4.55*K,.17*K,.12*K,.17*K,i%2?'#ffb3de':'#fff0b8',6,3,gl(.9));}}
     // Live Lido Nacre marquee: moved off the terrace centre to the west (left)
     // side of the checkered terrace, facing east across the sunburst medallion.
     // It is a live screen (lido-nacre in sign-art.js): sunset sign with the 3
     // attraction cards, scrolling marquee ticker, header "Lido NACRE" at the
     // bottom, then it glitches through the two angel images and "still here?",
     // which glitches and melts away back to the sign, and the sign stays much
     // longer. Posts stand on the flat west sand (terrain height 0).
     // Both faces of the board now carry the live screen (22 Dec 2026): the east
     // face (seen from the terrace) and the west back face, each with its own
     // tubes and beacons, with the tile cabinet between the two planes.
     {
       const lx0=-45.5,lz0=-460,ly0=5.8;
       for(const pz of [lz0-6.6,lz0+6.6]){bx(lx0-.35,2.9,pz,.34,5.8,.34,'#7a6a9c');tb([lx0-.35,5.9,pz],[lx0-.35,8.5,pz],.06,'#ff7ad9',gl(.8));}
       bx(lx0-.35,5.1,lz0,.36,.36,13.8,'#3a2a66',gl(.2));
       bx(lx0-.35,ly0,lz0,.55,7.4,14.4,'#1c0e38',{texture:'tile',repeat:[2,3],glow:.1});
       bb(lx0,ly0,lz0,14,7,'lido-nacre',Math.PI/2);
       bb(lx0-.7,ly0,lz0,14,7,'lido-nacre',-Math.PI/2);
       tb([lx0+.1,9.36,lz0-7.2],[lx0+.1,9.36,lz0+7.2],.12,'#ffb9df',gl(.88));tb([lx0+.1,2.24,lz0-7.2],[lx0+.1,2.24,lz0+7.2],.1,'#a9f1f4',gl(.84));
       tb([lx0-.8,9.36,lz0-7.2],[lx0-.8,9.36,lz0+7.2],.12,'#ffb9df',gl(.88));tb([lx0-.8,2.24,lz0-7.2],[lx0-.8,2.24,lz0+7.2],.1,'#a9f1f4',gl(.84));
       addBeacon(lx0+.1,9.55,lz0-7.2,'#ffe9a8',.4,.14,.3);addBeacon(lx0+.1,9.55,lz0+7.2,'#ffb3de',1.7,.14,.3);
       addBeacon(lx0-.8,9.55,lz0-7.2,'#ffe9a8',1.3,.14,.3);addBeacon(lx0-.8,9.55,lz0+7.2,'#ffb3de',2.6,.14,.3);
     }
   }
   // --- Nacre Riviera gateway board: giant 2x live screen (44 x 11, twice the old
   // 22 x 5.5) on two 46-block pastel towers (column top 43.7) flanking it at
   // x -107.5 and -62.5, behind the Breakwater hill (mound x -104..-66,
   // z -340..-250, crest 23). Frame top 43.55, art top 43.35, centre y 37.85,
   // so the board keeps its top edge at the same height over the hill. A
   // blue-green Sky Rail track (#bdf8e8, the Slush House roof rail colour) caps
   // the whole 44-wide top edge and curls up past both corners as two launch
   // horns that reach 3.4 past the board. The gateway coaster rail
   // (riviera-gate-coaster in rooftop-course.js) now starts at a catch lip at the
   // south foot of the Breakwater hill (-85, 36.5, -339.5), swoops up in front of
   // this board and passes over the top edge at (-85, 44.15, -344.35). The board is
   // a live hgCompose screen with its own NACRE RIVIERA title.
   {
     const gx0=-85,gz=-345.2,gcols=['#f7c9e3','#ffd9b0','#c9b6ff','#a9f1f4','#b8ffd9'],nBlk=46,top=.5+(nBlk-1)*.95+.45,BW=44,BH=11,bTop=top-.15,by=bTop-(BH+.4)/2;
     for(const cxx of [gx0-22.5,gx0+22.5]){for(let k=0;k<nBlk;k++)bx(cxx,.5+k*.95,gz,.9,.9,.9,gcols[k%5],gl(.36));bl(cxx,top+.27,gz,.62,.62,.62,'#fff0c2',10,6,gl(.88));}
     // Giant calm gateway board clamped between the towers: 2x art in a tile cabinet.
     bx(gx0,by,gz+.4,BW+.6,BH+.4,.5,'#241640',{texture:'tile',repeat:[10,3],glow:.1});
     bb(gx0,by,gz+.72,BW,BH,'nacre-riviera-gate',0);
     // Blue-green rail track across the full top edge: dark tube with a bright
     // #bdf8e8 core, curling up past both top corners as two launch horns.
     const rl=(a,b)=>{tb(a,b,.21,'#3a2a66',gl(.18));tb([a[0],a[1]+.025,a[2]],[b[0],b[1]+.025,b[2]],.085,'#bdf8e8',gl(.95));};
     const rz=gz+.86,ry=bTop+.2,xl=gx0-BW/2,xr=gx0+BW/2;
     rl([xl-3.4,ry+1.9,rz],[xl-1.9,ry+.7,rz]);rl([xl-1.9,ry+.7,rz],[xl-.4,ry,rz]);rl([xl-.4,ry,rz],[xr+.4,ry,rz]);
     rl([xr+.4,ry,rz],[xr+1.9,ry+.7,rz]);rl([xr+1.9,ry+.7,rz],[xr+3.4,ry+1.9,rz]);
     tb([gx0-BW/2+.05,by-(BH+.4)/2-.05,gz+.82],[gx0+BW/2-.05,by-(BH+.4)/2-.05,gz+.82],.1,'#63e9ff',gl(.84));
     addBeacon(gx0-22.6,bTop+.55,gz+.82,'#fff0c2',.2,.14,.3);addBeacon(gx0+22.6,bTop+.55,gz+.82,'#bdf8e8',1.5,.14,.3);
     addBeacon(xl-3.25,bTop+2.1,rz,'#bdf8e8',.8,.12,.26);addBeacon(xr+3.25,bTop+2.1,rz,'#bdf8e8',2.2,.12,.26);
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
     // (north face) and from the Lido launch ramp (south face). It is raised high
     // like a real billboard above the north roof edge (board bottom 18.9 on the
     // 7-high roof, 11.9 of open air) so the motel body, roofline and its
     // silhouette with the beach stay clear and the board draws the eye to it.
     // Two tall posts rise from the roof slab with tie arms, diagonal back braces,
     // a crossbar and a narrow catwalk under the board.
     for(const px of [mx-9.6,mx+9.6]){
       bx(px,15.95,mz+22.55,.34,17.9,.34,'#6f608c');
       tb([px,7.2,mz+22.55],[px,18.6,mz+22.55],.075,'#ff5bd0',gl(.82));
       tb([px,7.15,mz+21.5],[px,7.15,mz+22.9],.1,'#6f608c',gl(.1));
       tb([px,7.1,mz+19.3],[px,19.4,mz+22.35],.11,'#6f608c',gl(.1));
       tb([px,7.1,mz+19.3],[px,19.4,mz+22.35],.045,'#ffb347',gl(.72));
     }
     tb([mx-9.6,14.6,mz+22.55],[mx+9.6,14.6,mz+22.55],.1,'#6f608c',gl(.1));
     bx(mx,18.62,mz+22.1,23.4,.12,1.1,'#51456e',gl(.12));
     for(const px of [mx-11.4,mx+11.4])tb([px,18.68,mz+21.65],[px,19.6,mz+21.65],.05,'#ffb347',gl(.7));
     tb([mx-11.4,19.6,mz+21.65],[mx+11.4,19.6,mz+21.65],.05,'#ffb347',gl(.7));
     bx(mx,24.9,mz+22.55,24.8,12.6,.9,'#1c0e38',{texture:'tile',repeat:[4,2],glow:.1});
     bb(mx,24.9,mz+23.05,24,12,'motel-nacre-retrowave',0);
     bb(mx,24.9,mz+21.95,24,12,'motel-nacre-retrowave',Math.PI);
     tb([mx-12.1,30.95,mz+23.12],[mx+12.1,30.95,mz+23.12],.13,'#ff5bd0',gl(.9));tb([mx-12.1,18.85,mz+23.12],[mx+12.1,18.85,mz+23.12],.11,'#ffe6a8',gl(.86));
     tb([mx-12.1,30.95,mz+21.88],[mx+12.1,30.95,mz+21.88],.13,'#ff5bd0',gl(.9));tb([mx-12.1,18.85,mz+21.88],[mx+12.1,18.85,mz+21.88],.11,'#ffe6a8',gl(.86));
     addBeacon(mx-12.2,31.25,mz+22.55,'#ffe9a8',.3,.16,.34);addBeacon(mx+12.2,31.25,mz+22.55,'#ff7ad9',1.6,.16,.34);
     // Roadside VACANCY pylons (24 Dec 2026, third pass): each face is its own
     // display unit in front of its pole on both faces (8 x 16 on the same
     // 512 x 1024 shape) with a tile cabinet, amber side tubes and a beacon, set
     // just in front of its pole (bz = pz ± 2.75). The whole unit sits 6 higher
     // than the second pass so people can see it from farther away: the two grey
     // poles are 44 tall (centre y 22.6, bottom 0.6 as before, tops at 44.6) and
     // the board centre rose from y 16.0 to y 22.0 (y 14.0..30.0), so the poles
     // still sit behind the display and rise 14.6 above the board top, never
     // cross the painted face, and only show below or above the board or from
     // the side. The base box (1.5 x 2.1 x 1.5) is unchanged. The forecourt pylon
     // stays at (54.6, mz + 34.2) = (54.6, -335.8) with the 'motel-nacre-pylon'
     // art and gets a retro Googie arrow over the board pointing at the motel
     // building. The second sign ('motel-nacre-pylon-ahead': "1 MILE AHEAD" in
     // the empty sky at the top) moved again on 24 Dec 2026: it stood at
     // (96, -129.3) by the Signalwave Signal Spire side screen, in among the
     // palms. It now stands at (4, 112) on the open plaza just north of the
     // Rooftop deck (roof x -12..12, z 36..102), 10 north of the deck edge and
     // 4 east of the centre lane line, between the Magnetic rail and Drift deck
     // lanes. It gets no arrow (the forecourt arrow stays the only one): a mast
     // above its board carries five different-size balls with a big gold ball
     // on top and three red LED amenity boards hang under the VACANCY board.
     // A chill pastel bench with a side table now sits where the sign stood.
     {
       const pylonFace=2.2+.22+.08+.25;
       const vacancyPylon=(cx,pz,art,ph=44)=>{
         bx(cx,1.05,pz,1.5,2.1,1.5,'#3a2a66',{texture:'tile',repeat:[1,1],glow:.16});
         for(const dz of [-2.2,2.2])cy(cx,.6+ph/2,pz+dz,.16,.22,ph,6,'#6f608c');
         const W=8,H=16,sy=22.0,cab=.5,face=.3;
         for(const f of [1,-1]){
           const bz=pz+f*pylonFace;
           bx(cx,sy,bz,W+.3,H+.3,cab,'#1c0e38',{texture:'tile',repeat:[1,3],glow:.1});
           bb(cx,sy,bz+f*face,W,H,art,f>0?0:Math.PI);
           for(const px of [cx-W/2-.25,cx+W/2+.25])tb([px,sy-H/2,bz],[px,sy+H/2,bz],.09,'#ffb347',gl(.86));
           addBeacon(cx,sy+H/2+.25,bz,'#ffe9a8',.9,.18,.36);
         }
       };
       const pylons=[[54.6,mz+34.2,'motel-nacre-pylon'],[4,112,'motel-nacre-pylon-ahead',29.4]];
       for(const [cx,pz,art,ph] of pylons)vacancyPylon(cx,pz,art,ph);
       // Retro neon arrow over the forecourt sign (24 Dec 2026): a Googie arrow
       // (indigo tile shaft, indigo arrowhead, pink tail and head tubes, amber
       // shaft tubes, marquee bulbs and two beacons) between the board top (30.0)
       // and the pole tops (44.6), tilted about 17 degrees down and pointing
       // right (+x) at the Motel Nacre building from the north approach, with its
       // outline tubes repeated on the back for the south view. The group sits
       // at z = pz + 2.9, so the back tubes (z - .32 - .14 = pz + 2.44) stay
       // clear of the north pole face (pz + 2.42).
       {
         const tilt=-.3,cs=Math.cos(tilt),sn=Math.sin(tilt),ax=54.6+3.0,ay=37.3,az=mz+34.2+2.9,g=G.group(p,ax*K,ay*K,az*K);g.r[2]=tilt;
         const gb=(x,y,z,w,h,d,c,o)=>G.box(g,x*K,y*K,z*K,w*K,h*K,d*K,c,o);
         const gt=(pts,col,o)=>G.tri(g,pts.flat().map(v=>v*K),col,o);
         const gr=(a,b,r,c,o)=>beam(G,g,[a[0]*K,a[1]*K,a[2]*K],[b[0]*K,b[1]*K,b[2]*K],r*K,c,o);
         const gbulb=(x,y,z,r,c,o)=>G.ball(g,x*K,y*K,z*K,r*K,r*K,r*K,c,8,5,o);
         gb(-3.3,0,0,12.6,2.7,.5,'#1c0e38',{texture:'tile',repeat:[4,1],glow:.1});
         gt([[3,3,.25],[3,-3,.25],[8.4,0,.25]],'#1c0e38',{glow:.12});
         gt([[3,-3,-.25],[3,3,-.25],[8.4,0,-.25]],'#1c0e38',{glow:.12});
         gt([[3,3,.25],[8.4,0,.25],[8.4,0,-.25],[3,3,.25],[8.4,0,-.25],[3,3,-.25]],'#1c0e38',{glow:.12});
         gt([[3,-3,.25],[3,-3,-.25],[8.4,0,-.25],[3,-3,.25],[8.4,0,-.25],[8.4,0,.25]],'#1c0e38',{glow:.12});
         gt([[3,3,.25],[3,3,-.25],[3,1.35,-.25],[3,3,.25],[3,1.35,-.25],[3,1.35,.25]],'#1c0e38',{glow:.12});
         gt([[3,-3,.25],[3,-1.35,.25],[3,-1.35,-.25],[3,-3,.25],[3,-1.35,-.25],[3,-3,-.25]],'#1c0e38',{glow:.12});
         for(const s of [1,-1]){
           const z=s*.32;
           gr([-9.3,-1.55,z],[-9.3,1.55,z],.12,'#ff5bd0',gl(.86));
           gr([-9.3,1.55,z],[3.0,1.55,z],.12,'#ffb347',gl(.86));
           gr([-9.3,-1.55,z],[3.0,-1.55,z],.12,'#ffb347',gl(.86));
           gr([3.0,1.55,z],[3.0,3.0,z],.1,'#ff5bd0',gl(.86));
           gr([3.0,-1.55,z],[3.0,-3.0,z],.1,'#ff5bd0',gl(.86));
           gr([3.0,3.0,z],[8.4,0,z],.14,'#ff5bd0',gl(.9));
           gr([3.0,-3.0,z],[8.4,0,z],.14,'#ff5bd0',gl(.9));
         }
         for(let i=0;i<6;i++)gbulb(-7.9+i*1.85,0,.26,.2,i%2?'#fff0c2':'#ffb3e2',gl(.92));
         for(const [hx,hr,hc] of [[4.4,.3,'#fff0c2'],[5.7,.24,'#ffb3e2'],[6.9,.18,'#fff0c2']])gbulb(hx,0,.26,hr,hc,gl(.92));
         addBeacon(ax+8.4*cs,ay+8.4*sn,az+.3,'#fff0c2',1.4,.16,.3);
         addBeacon(ax-9.3*cs,ay-9.3*sn,az+.3,'#ffb3e2',2.2,.16,.28);
       }
       // Rooftop deck roadside sign, the moved second pylon (cx 4, pz 112): its
       // grey poles are 29.4 tall (top 30.0) so they end hidden behind the top of
       // its VACANCY board (cabinet top 30.15) and a slim grey mast rises alone
       // from the board top (30.0) into the top ball. It carries five
       // different-size balls (El Camino Motel finial, no pole crosses them from
       // either face): lime .45 at y 33.2, violet .62 at 34.7, pink .88 at
       // 36.75, cyan 1.15 at 39.45 and the big gold ball 1.75 at y 43.45, whose
       // top (45.2) rises 4.2 above the board. Each ball has a gold cup collar
       // under it and a small white glint on top. Under the VACANCY board three
       // red LED amenity mini boards hang in the same display-in-front-of-the-
       // poles way as the main board (own tile cabinet and art plane on both
       // faces at pz +- 2.75, pink side tubes): KITCHENETTE (7.0 wide, centre
       // y 12.55), FREE TV (5.4 wide, y 10.25) and AIR CONDITIONING (7.8 wide,
       // y 8.1).
       {
         const rx=pylons[1][0],rz=pylons[1][1];
         cy(rx,36.85,rz,.16,.2,13.7,8,'#6f608c');
         for(const [by,br,bc,bg] of [[33.2,.45,'#8dff6a',.5],[34.7,.62,'#8f6bff',.5],[36.75,.88,'#ff5fc8',.5],[39.45,1.15,'#3fd6f2',.5],[43.45,1.75,'#ffd23f',.62]]){
           bl(rx,by,rz,br,br,br,bc,16,10,gl(bg));
           bl(rx-.14*br,by+.8*br,rz,br*.2,br*.07,br*.2,'#ffffff',8,5,gl(.9));
         }
         for(const [sy0,sr] of [[32.77,.28],[34.1,.38],[35.89,.55],[38.32,.71],[41.72,1.08]])cy(rx,sy0,rz,sr,sr*.34,.16,14,'#ffe0a7',gl(.5));
         for(const [id,w,sy] of [['motel-nacre-mini-kitchenette',7.0,12.55],['motel-nacre-mini-tv',5.4,10.25],['motel-nacre-mini-ac',7.8,8.1]]){
           const [cw,ch]=window.NacreSignArt.size(id),hh=w*ch/cw;
           for(const f of [1,-1]){
             const bz=rz+f*pylonFace;
             bx(rx,sy,bz,w+.3,hh+.3,.5,'#1c0e38',{texture:'tile',repeat:[1,3],glow:.1});
             bb(rx,sy,bz+f*.3,w,hh,id,f>0?0:Math.PI);
             for(const px of [rx-w/2-.22,rx+w/2+.22])tb([px,sy-hh/2,bz],[px,sy+hh/2,bz],.07,'#ff5bd0',gl(.86));
           }
         }
       }
       // Signalwave corner chill bench (24 Dec 2026): where the pylon stood at
       // (96, -129.3), in front of the Signal Spire side screen, a puffy pastel
       // two-seat bench now sits at (96.2, -130.6), turned .9 rad (north-east)
       // toward the side screen: tiled lilac plinth, cyan rim, chrome feet,
       // pink and cyan neon tubes, puffy rose seat and back cushions with
       // three cyan tufting buttons, a gold top tube, tiled armrests, two throw
       // pillows and a little round side table with a gold orb lamp, all on a
       // round pastel rug (lilac, pale pink and a cyan centre disc). It clears
       // the spire wall (z -124) and the palms at (102, -136) and (102, -142).
       {
         const bch=G.group(p,96.2*K,.02*K,-130.6*K);bch.r[1]=.9;
         const gx=(x,y,z,w,h,d,c,o)=>G.box(bch,x*K,y*K,z*K,w*K,h*K,d*K,c,o);
         const gc=(x,y,z,rt,rb,h,sides,c,o)=>G.cylinder(bch,x*K,y*K,z*K,rt*K,rb*K,h*K,sides,c,o);
         const gb=(x,y,z,rx,ry,rz,c,sides=12,rings=7,o)=>G.ball(bch,x*K,y*K,z*K,rx*K,ry*K,rz*K,c,sides,rings,o);
         const gt=(a,b,r,c,o)=>beam(G,bch,[a[0]*K,a[1]*K,a[2]*K],[b[0]*K,b[1]*K,b[2]*K],r*K,c,o);
         gc(0,.02,.25,4.3,4.3,.05,24,'#9c8ad8');
         gc(0,.04,.25,3.4,3.4,.05,24,'#e3bfe4');
         gc(0,.06,.25,1.3,1.3,.05,20,'#9ff4ff',gl(.35));
         for(const fx of [-2.2,2.2])for(const fz of [-.6,.6])gc(fx,.12,fz,.09,.12,.24,8,'#6f608c');
         gx(0,.37,0,5.1,.36,1.7,'#d8b6e6',{texture:'tile',repeat:[3,1],glow:.14});
         gx(0,.57,0,5.16,.05,1.76,'#a9f1f4',gl(.3));
         gt([-2.4,.17,.87],[2.4,.17,.87],.05,'#ff5bd0',gl(.86));
         gt([-2.4,.17,-.87],[2.4,.17,-.87],.05,'#62f4ff',gl(.8));
         gb(0,.86,0,2.1,.34,.6,'#ffb9df',16,9,gl(.2));
         gb(0,1.46,-.5,2.1,.6,.26,'#ffb9df',16,9,gl(.2));
         for(const bxr of [-1.15,0,1.15])gb(bxr,1.18,.02,.07,.05,.07,'#a9f1f4',8,5,gl(.7));
         gt([-2.05,2.08,-.55],[2.05,2.08,-.55],.06,'#ffe0a7',gl(.82));
         for(const ax of [-2.42,2.42]){gx(ax,.9,-.05,.24,.7,1.5,'#d8b6e6',{texture:'tile',repeat:[1,1],glow:.14});gx(ax,1.28,-.05,.32,.07,1.58,'#a9f1f4',gl(.45));}
         gb(-1.3,1.3,-.3,.42,.4,.17,'#9ff4ff',12,7,gl(.3));
         gb(1.25,1.28,-.3,.38,.36,.16,'#ffe9a8',12,7,gl(.3));
         gc(3.2,.5,.3,.07,.1,.92,8,'#6f608c');
         gc(3.2,1.0,.3,.62,.62,.1,16,'#d8b6e6',gl(.2));
         gc(3.2,1.06,.3,.5,.5,.03,16,'#a9f1f4',gl(.45));
         gb(3.2,1.32,.3,.23,.23,.23,'#ffd23f',14,8,gl(.85));
       }
     }
     // Side plaque on the east wall, in the same retro-wave style. It is smaller
     // (7.6 x 3.8 on an 8.1 x 4.1 cabinet), lower and shifted to the left when
     // facing the wall (north, +z): art top 5.72 and bottom 1.92 (cabinet 5.87 to
     // 1.77), 2.9 from the north wall end, 0.78 below the tile wall top and 1.16
     // below the roof underside, so it fits fully on the wall with wall space on
     // every side and clears the roof edge and wall ends.
     bx(m.x1-1.2,3.82,mz+12.3,.6,4.1,8.1,'#1c0e38',{texture:'tile',repeat:[1,3],glow:.1});
     const sideSg=bb(m.x1-.85,3.82,mz+12.3,7.6,3.8,'motel-nacre-side',Math.PI/2);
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
// --- Lido opal pavilion: brick plinth, pastel colonnade, roof deck and floating opal dome ---
// The dome floats above the walkable roof deck so a landing on the pavilion does not clip it.
// The OPAL PAVILION board moved off this face to the pier edge (see the next block).
// 24 Dec 2026: the pastel colonnade is taller (8.74 -> 11.14, centre y 6.03 -> 7.23)
// so the walkable roof deck rises 6.2 -> 8.6 and the floating dome roof sits higher.
// 24 Dec 2026, second pass: the pavilion is a hollow two-storey colonnade that Fiji
// can ride through. The plinth top drops to 1.0 (was 1.66) so the ground floor
// under the deck has head room for her and a hop; the deck stays at 8.6
// (pavilionRoof, hollow:true, in mobility/rooftop-course.js) and its pad stays at
// 8.6. The 18 pastel columns grow to 15.8 tall (centre 8.9, from the plinth top
// 1.0 to 16.8; were 11.14 tall from 1.66 to 12.8) and a pastel crown ring joins
// their tops at 16.8. The floating opal dome roof is 4.0 higher (outer centre
// 16.2 -> 20.2, bottom 13.0 -> 17.0, top 23.4; inner dome 16.3 -> 20.3, bottom
// 18.0, top 22.6), so the roof deck has 8.4 above it (was 4.4) and her head on
// the deck sits at about 14.2. The gold orb on top goes 19.55 -> 23.55 (and its
// aura group with it) and the prism crystal 22.4 -> 26.4.
// Stack and kept gaps: plinth top 1.0 -> column top 16.8 (15.8 tall, centre 8.9) ->
// gap .2 -> outer dome bottom 17.0 (centre 20.2, ry 3.2, top 23.4); inner dome
// bottom 18.0 (1.2 above the column tops), top 22.6 -> gap .15 -> gold orb 23.55
// (r .8, top 24.35) -> gap 1.5 -> prism crystal at 26.4.
// Floor dressing under the deck: a pastel mosaic medallion inlaid on the brick
// floor at (61, 1.0, -491) and opal dew lights hanging under the deck between
// the outer columns (their stems meet the deck underside at 8.03).
   {
     const pv=riv.pavilion,pcx=(pv.x0+pv.x1)/2,pcz=(pv.z0+pv.z1)/2,cols=['#f6cbe0','#c2f0f3','#dcc8ff','#fbe8bc'];
// 24 Dec 2026: the pavilion bottom floor is all brick. The plinth base is a brick
// box up to 0.985, and a thin brick slab on top brings the floor to exactly 1.0
// (pavilionFloor). The plaza ground mesh leaves the plinth footprint to these
// bricks, so the live floor screen never shows through or fights the floor.
     bx(pcx,-.1775,pcz,C.pavilionFloor.x1-C.pavilionFloor.x0,2.325,C.pavilionFloor.z1-C.pavilionFloor.z0,'#dfa9a4',{texture:'brick',repeat:[21,1.25],glow:.08});
     bx(pcx,.9925,pcz,C.pavilionFloor.x1-C.pavilionFloor.x0,.015,C.pavilionFloor.z1-C.pavilionFloor.z0,'#dfa9a4',{texture:'brick',repeat:[21,14],glow:.08});
// The 18 pastel columns are drawn from the same list as their round colliders
// (C.pavilionColumns: radius .5, y 1.0..16.8), so the look and the physics share
// one source and can never drift apart.
     let ci=0;for(const c of C.pavilionColumns)cy(c.x,(c.y0+c.y1)/2,c.z,.42,.52,c.y1-c.y0,8,cols[ci++%4],gl(.28));
// pastel crown ring on the column tops at 16.8: a lilac beam on each side with a
// thin pink glow tube above it.
      for(const z of [pv.z1-2.5,pv.z0+2.5]){tb([pv.x0+2,16.8,z],[pv.x1-2,16.8,z],.17,'#e8d4ff',gl(.4));tb([pv.x0+2,17.0,z],[pv.x1-2,17.0,z],.07,'#ffd9ec',gl(.7));}
      for(const x of [pv.x0+2,pv.x1-2]){tb([x,16.8,pv.z1-2.5],[x,16.8,pv.z0+2.5],.17,'#e8d4ff',gl(.4));tb([x,17.0,pv.z1-2.5],[x,17.0,pv.z0+2.5],.07,'#ffd9ec',gl(.7));}
// floor mosaic under the deck: four pastel rings and a warm centre bead, each
// ring a hair higher than the one below it so the tops never z-fight.
      [[5.5,'#fbe8bc'],[4.3,'#f6cbe0'],[3.1,'#dcc8ff'],[1.8,'#c2f0f3']].forEach((rc,i)=>cy(pcx,1.015+i*.006,pcz,rc[0],rc[0],.03,26,rc[1],gl(.5)));
      bl(pcx,1.05,pcz,.6,.05,.6,'#fff2c2',10,4,gl(.85));
// opal dew lights under the deck, hung between the outer columns from the slab.
      for(let i=0;i<6;i++){const x=pv.x0+4.8+i*5.6;for(const z of [pv.z1-2.5,pv.z0+2.5]){bx(x,7.86,z,.045,.34,.045,'#6f608c');bl(x,7.6,z,.17,.2,.17,['#fff2c2','#ffd0e4','#a9e8ff','#d6c2ff'][i%4],7,4,gl(.85));}}
      bl(pcx,20.2,pcz,15.8,3.2,10.8,'#e6d2ff',14,7,gl(.3));bl(pcx,20.3,pcz,10.6,2.3,7.2,'#ffd9ec',12,6,gl(.28));bl(pcx,23.55,pcz,.8,.8,.8,'#fff2c2',10,6,gl(.92));
}
// --- Opal deck spin pad (24 Dec 2026): a small sunburst wheel on the pavilion roof ---
// The same look as the Lido Sunwheel medallion at smaller scale: four pastel rings,
// eight glow beads, eight turning spokes and a cyan hub at (46.8, 8.6, -482.75) on
// the north-west part of the roof deck, clear of the 18 columns, of the crown rail
// and of the floating dome. parkTerrain in mobility/integration.js marks the disc
// (radius 2.5) wheel:true and roofWheel:true, so the physics launches her only when
// she rides onto it on the roof: a fast spin up, +7, with W flying forward, and the
// Vanity Split has no timer while she spins on it.
   {
// The medallion is drawn at OPALWHEEL.x/z (the same disc parkTerrain uses), radius 2.5.
     const wx=OPALWHEEL.x,wz=OPALWHEEL.z,wy=8.6;
      [[2.75,'#fff0b8'],[2.05,'#ffc2de'],[1.4,'#d5b8ff'],[.8,'#a9ecff']].forEach((rc,i)=>cy(wx,wy+.03+i*.007,wz,rc[0],rc[0],.06,22,rc[1],gl(.6)));
      for(let i=0;i<8;i++){const a=i*TAU2/8;bl(wx+Math.cos(a)*2.42,wy+.10,wz+Math.sin(a)*2.42,.15,.09,.15,['#ffe9a8','#ffb3de','#b8f2ff'][i%3],6,3,gl(.88));}
      const sp=G.group(p,wx*K,(wy+.105)*K,wz*K);sp.dynamic=true;dyn.opalSpinner={g:sp,angle:0,last:null};
      for(let i=0;i<8;i++){const a=i*TAU2/8,spoke=G.box(sp,Math.cos(a)*1.25*K,0,Math.sin(a)*1.25*K,.12*K,.035*K,2.2*K,i%2?'#fff0b8':'#ffb3de',gl(.88));spoke.r[1]=Math.PI/2-a;}
      G.cylinder(sp,0,.022*K,0,.4*K,.4*K,.045*K,16,'#a9ecff',gl(.9));
}
   // --- Opal Pavilion sign: flipped to the east seaward corner of the pier (22 Dec 2026) ---
   // The pavilion keeps its brick plinth, pastel colonnade, roof deck and floating
   // opal dome uncovered. The OPAL PAVILION board moves to the east side of the
   // pavilion at the seaward corner of the pier (x 94, z -510.8, y 6.1), 16 x 8
   // on two posts, with the same 0.25 rad turn kept: face west and 0.25 rad
   // north (orot = -Math.PI/2 + .25), so it looks at the pavilion from the
   // corner of the pier and reads from the open sand, the checkered terrace and
   // the seaward edge. The whole board footprint stays on the beach.
   {
     const ox=94,oz=-510.8,oy=6.1,orot=-Math.PI/2+.25,ow=16,oh=8,oc=Math.cos(orot),osn=Math.sin(orot);
     const at=(s,d)=>[ox+oc*s+osn*d,oz-osn*s+oc*d];
     for(const s of [-1,1]){const [px,pz]=at(s*(ow/2-1.6),0);const post=bx(px,(oy-1.2)/2,pz,.36,oy+1.2,.36,'#7a6a9c');if(post)post.r[1]=orot;}
     {const [ax,az]=at(-(ow/2-1.6),-.42),[ex,ez]=at(ow/2-1.6,-.42);tb([ax,oy-oh/2-.45,az],[ex,oy-oh/2-.45,ez],.14,'#3a2a66',gl(.2));}
     const cab=bx(ox-osn*.3,oy,oz-oc*.3,ow+.4,oh+.4,.55,'#1c0e38',{texture:'tile',repeat:[3,2],glow:.1});if(cab)cab.r[1]=orot;
     bb(ox,oy,oz,ow,oh,'opal-pavilion',orot);
     {const [ax,az]=at(-(ow/2+.2),.16),[ex,ez]=at(ow/2+.2,.16);tb([ax,oy+oh/2+.26,az],[ex,oy+oh/2+.26,ez],.11,'#ff7ad9',gl(.88));tb([ax,oy-oh/2-.3,az],[ex,oy-oh/2-.3,ez],.1,'#8fe6ff',gl(.84));}
   }
// --- Opal Pavilion sign soft animation and opal ball aura (23 Dec 2026; aura and orb raised to 19.55 on 24 Dec 2026, then to 23.55 later the same day with the taller colonnade) ---
   // A small animation on the corner OPAL PAVILION sign: two soft pastel bloom
   // bars behind the pink and cyan tubes and a slow glow halo behind the board.
   // The three little balls that sat on top of the sign (two corner beacons and
   // a warm gem) are removed (23 Dec 2026). The opal ball on top of the floating
   // dome still gives off a pastel aura: three faint halo shells, two tilted
   // orbits of glow beads and seven wisps that lift off the ball and fade. The
   // sign board, tubes, posts and cabinet are unchanged; reduced motion holds
   // it all still.
   // posts, cabinet and beacons are unchanged; reduced motion holds it all still.
   {
     const ox=94,oz=-510.8,oy=6.1,orot=-Math.PI/2+.25,ow=16,oh=8;
     const sg=G.group(p,ox*K,oy*K,oz*K);sg.dynamic=true;sg.r=[0,orot,0];sg.tint=[1,1,1];
     const bTop=G.box(sg,0,(oh/2+.26)*K,.24*K,(ow+.9)*K,.5*K,.04*K,'#ff9fe3',{glow:.5});bTop.opacity=.12;bTop.dynamic=true;bTop.tint=[1,1,1];
     const bBot=G.box(sg,0,-(oh/2+.3)*K,.24*K,(ow+.9)*K,.46*K,.04*K,'#8fe6ff',{glow:.5});bBot.opacity=.1;bBot.dynamic=true;bBot.tint=[1,1,1];
     const halo=G.box(sg,0,0,.32*K,(ow+1.2)*K,(oh+1.2)*K,.02*K,'#e7d2ff',{glow:.35});halo.opacity=.07;halo.dynamic=true;halo.tint=[1,1,1];
     dyn.opalSign={g:sg,bTop,bBot,halo};
     const pv=riv.pavilion,pcx=(pv.x0+pv.x1)/2,pcz=(pv.z0+pv.z1)/2,cols=['#fff2c2','#ffd0e4','#a9e8ff','#d6c2ff'];
     const g=G.group(p,pcx*K,23.55*K,pcz*K);g.dynamic=true;g.tint=[1,1,1];
     const shells=[1.15,1.7,2.25].map((r,i)=>{const n=G.ball(g,0,0,0,r*K,r*K,r*K,cols[i],12,7,gl(.5));n.opacity=.16-i*.04;n.tint=[1,1,1];n.dynamic=true;return {n,base:[r*K,r*K,r*K],op:.16-i*.04};});
     const wisps=[0,1,2,3,4,5,6].map(i=>{const n=G.ball(g,0,0,0,.13*K,.13*K,.13*K,cols[i%4],6,4,gl(.85));n.opacity=.5;n.tint=[1,1,1];n.dynamic=true;return {n,base:[.13*K,.13*K,.13*K]};});
     const rings=[[10,1.9,.32],[6,2.45,-.32]].map(([n,r,tilt],ri)=>{const rg=G.group(g,0,0,0);rg.dynamic=true;rg.tint=[1,1,1];const beads=[];for(let k=0;k<n;k++){const a=k/n*TAU2,b=G.ball(rg,Math.cos(a)*r*K,0,Math.sin(a)*r*K,.1*K,.1*K,.1*K,cols[(k+ri)%4],6,4,gl(.9));b.tint=[1,1,1];beads.push({n:b});}return {g:rg,beads,tilt};});
     dyn.opal={g,shells,wisps,rings};
   }
    // --- Lido lifeguard tower ---
    // Retro pink beach lifeguard tower (22 Dec 2026, raised to 3x height 23 Dec
    // 2026): four thick pink legs with four tiers of X cross-braces and cyan
    // light bars up to a mid lookout landing at y 10.5 and a railed deck at the
    // 21.0 solid roof height (raised from 6.8, about 3.1 times as tall), a cyan
    // light belt under the deck, a taller pink cabin with a cyan window strip and
    // big painted 60 on the north and west walls, a wide overhanging pink shade
    // roof, a tall mast with a lamp and beacon, and a long open staircase with
    // pink railings down the west side onto the sand between the tower and the
    // Lido marquee. The roof keeps the same 12 x 12 rect; physics uses the new
    // 21.0 height.
    {
      const lg=riv.lifeguard,lcx=(lg.x0+lg.x1)/2,lcz=(lg.z0+lg.z1)/2,dy=lg.height,pk='#f29dbe',pkD='#e07ea6',pkL='#ffc4da',rail='#ff9cc4',ink='#3d3552',mid=dy/2;
      // Four thick pink legs, two tiers of X cross-braces on each of four levels,
      // and pale cyan light bars on the legs so the height reads from the pier.
      for(const [lx,lz] of [[lg.x0+1.3,lg.z0+1.3],[lg.x0+1.3,lg.z1-1.3],[lg.x1-1.3,lg.z0+1.3],[lg.x1-1.3,lg.z1-1.3]]){
        bx(lx,dy/2,lz,.72,dy,.72,pk,gl(.12));
        bx(lx-.375,(mid+dy)/2,lz,.05,dy-mid-1.2,.2,'#a9f4ff',gl(.74));
        bx(lx+.375,mid/2,lz,.05,mid-1.0,.2,'#a9f4ff',gl(.74));
      }
      for(const [ax,az,ex,ez] of [[lg.x0+1.3,lg.z0+1.3,lg.x1-1.3,lg.z0+1.3],[lg.x1-1.3,lg.z0+1.3,lg.x1-1.3,lg.z1-1.3],[lg.x1-1.3,lg.z1-1.3,lg.x0+1.3,lg.z1-1.3],[lg.x0+1.3,lg.z1-1.3,lg.x0+1.3,lg.z0+1.3]]){
        for(let ti=0;ti<4;ti++){
          const y0=ti*mid/2+.5,y1=(ti+1)*mid/2-.5;
          tb([ax,y0,az],[ex,y1,ez],.13,pkL,gl(.5));tb([ax,y1,az],[ex,y0,ez],.13,pkL,gl(.5));
          tb([ax,y1+.35,az],[ex,y1+.35,ez],.1,pk,gl(.34));
        }
      }
      // Mid lookout landing at half height: tiled slab, pale rim and a cyan belt.
      bx(lcx,mid-.09,lcz,10.8,.18,10.6,pk,{texture:'tile',repeat:[4,4],glow:.12});
      bx(lcx,mid+.005,lcz,11.0,.05,10.8,pkL,gl(.4));
      bx(lcx,mid-.24,lcz-.1,10.2,.08,9.6,'#a9f4ff',gl(.72));
      // Deck slab (top exactly at the 21.0 roof height) with a lighter rim and a
      // cyan light belt under it.
      bx(lcx,dy-.11,lcz,11.8,.22,11.6,pk,{texture:'tile',repeat:[5,5],glow:.14});
      bx(lcx,dy-.005,lcz,12.0,.06,11.8,pkL,gl(.4));
      bx(lcx,dy-.32,lcz,11.4,.09,11.2,'#a9f4ff',gl(.8));
      // Deck railings all round, 1.05 high, with the stair opening on the west side.
      const ry=dy+1.0,rz0=lg.z0+.35,rz1=lg.z1-.35,rx0=lg.x0+.25,rx1=lg.x1-.25,gz0=lcz-1.4,gz1=lcz+1.4;
      const rpost=(x,z)=>{bx(x,dy+.525,z,.13,1.05,.13,pk,gl(.3));bl(x,dy+1.12,z,.11,.11,.11,rail,6,4,gl(.82));};
      for(const x of [rx0,lcx-2.6,lcx,lcx+2.6,rx1]){rpost(x,rz0);rpost(x,rz1);}
      rpost(rx0,gz0);rpost(rx0,gz1);rpost(rx1,lcz);
      const rg=(ax,az,ex,ez)=>{tb([ax,ry,az],[ex,ry,ez],.07,rail,gl(.65));tb([ax,ry-.48,az],[ex,ry-.48,ez],.05,rail,gl(.55));};
      rg(rx0,rz0,rx1,rz0);rg(rx0,rz1,rx1,rz1);rg(rx1,rz0,rx1,rz1);rg(rx0,rz0,rx0,gz0);rg(rx0,gz1,rx0,rz1);
      // Long open staircase down the west side onto the sand, with pink railings.
      const sX0=rx0,sX1=rx0-11.0,sr=(sX0-sX1)/16,srise=dy/16;
      for(const z of [gz0,gz1])tb([sX0,dy-.28,z],[sX1,-.2,z],.13,pkD,gl(.18));
      for(let i=0;i<16;i++){
        const tx=sX0-(i+.5)*sr,ty=dy-(i+1)*srise;
        bx(tx,ty-.05,lcz,sr+.06,.1,2.84,pkL,gl(.28));
        if(i%2===0)for(const z of [gz0-.06,gz1+.06])bx(tx,ty+.5,z,.1,1.0,.1,pk,gl(.3));
      }
      for(const z of [gz0-.06,gz1+.06]){
        tb([sX0,dy+.98,z],[sX1,.98,z],.07,rail,gl(.65));tb([sX0,dy+.5,z],[sX1,.5,z],.05,rail,gl(.55));
        bx(sX1,.5,z,.14,1.0,.14,pk,gl(.3));bl(sX1,1.08,z,.13,.13,.13,rail,6,4,gl(.82));
      }
      bx(sX1-.5,.06,lcz,1.2,.12,3.0,pkL,gl(.3));
      // Hollow pink cabin on the deck: Fiji fits inside. `lg.cabin` in
      // rooftop-course.js holds the shared dimensions: 8.0 x 8.2 outer, 5.7 tall,
      // 0.32 walls, a 0.18 raised floor, an open 2.1 x 4.75 doorway facing the
      // plaza and a 0.78 deep bench. Clear inside is 7.36 x 7.56 x 5.52 (about
      // 3.1 x 3.2 x 2.3 m at park scale); the doorway is about 0.88 x 2.0 m.
      const cab=lg.cabin,cx=lcx,cz=lcz,cw=cab.w,cd=cab.d,ch=cab.h,wt=cab.wall,fl=cab.floor,dx0=cx+cab.doorX-cab.doorW/2,dx1=cx+cab.doorX+cab.doorW/2,doorTop=dy+fl+cab.doorH,nz=cz+cd/2,surf=cz-cd/2,wx=cx-cw/2,exx=cx+cw/2;
      const triR=(pts,col,o={})=>G.tri(p,pts.flatMap(q=>[q[0]*K,q[1]*K,q[2]*K]),col,{glow:.16,...o});
      // Raised tiled floor inside, open doorway and deck threshold.
      bx(cx,dy+fl-.08,cz,cw-wt*2,.16,cd-wt*2,'#ffe1ec',{texture:'tile',repeat:[4,4],glow:.16});
      bx(cx+cab.doorX,dy+.04,nz+.24,cab.doorW+.5,.08,.72,pkL,gl(.34));
      // Hollow walls: full west, east and south walls, a split north wall with a real
      // open doorway on its west half, and a header above it.
      bx(wx+wt/2,dy+ch/2,cz,wt,ch,cd,pk,gl(.14));
      bx(exx-wt/2,dy+ch/2,cz,wt,ch,cd,pk,gl(.14));
      bx(cx,dy+ch/2,surf+wt/2,cw-wt*2,ch,wt,pk,gl(.14));
      bx((wx+wt+dx0)/2,dy+ch/2,nz-wt/2,dx0-(wx+wt),ch,wt,pk,gl(.14));
      bx((dx1+exx-wt)/2,dy+ch/2,nz-wt/2,(exx-wt)-dx1,ch,wt,pk,gl(.14));
      bx(cx+cab.doorX,(doorTop+dy+ch)/2,nz-wt/2,cab.doorW,dy+ch-doorTop,wt,pk,gl(.14));
      // Pale corner trims, panel grooves and a waist rail.
      for(const [tx,tz] of [[wx,cz-cd/2],[wx,nz],[exx,cz-cd/2],[exx,nz]])bx(tx,dy+ch/2,tz,.16,ch,.16,pkL,gl(.42));
      for(const gz of [cz-2.8,cz-.9,cz+1.0,cz+2.8])bx(wx-.015,dy+ch/2,gz,.04,ch-.2,.07,'#d4799f',gl(.1));
      for(const gz of [cz-2.8,cz+1.0])bx(exx+.015,dy+ch/2,gz,.04,ch-.2,.07,'#d4799f',gl(.1));
      for(const y of [dy+1.25,dy+3.85]){bx(cx,y,surf-.015,cw-.2,.05,.04,pkL,gl(.26));bx(cx,y,nz+.015,cw-.2,.05,.04,pkL,gl(.26));}
      // Door frame, transom light and two pink doors swung open against the wall.
      for(const fx of [dx0-.07,dx1+.07])bx(fx,dy+fl+cab.doorH/2,nz+.02,.15,cab.doorH+.18,.16,pkL,gl(.46));
      bx(cx+cab.doorX,doorTop+.07,nz+.02,cab.doorW+.29,.15,.16,pkL,gl(.46));
      bx(cx+cab.doorX,dy+fl+cab.doorH+.29,nz+.02,cab.doorW-.2,.2,.08,'#a9f4ff',gl(.86));
      const leafW=cab.doorW/2,leafH=cab.doorH-.12;
      const dL=bx(dx0-.09,dy+fl+leafH/2,nz+.52,.11,leafH,leafW,pk,gl(.22));dL.r[1]=.14;
      const dR=bx(dx1+.09,dy+fl+leafH/2,nz+.52,.11,leafH,leafW,pk,gl(.22));dR.r[1]=-.14;
      bl(dx0-.16,dy+fl+2.2,nz+.72,.09,.11,.09,'#ffe0ea',6,4,gl(.4));bl(dx1+.16,dy+fl+2.2,nz+.72,.09,.11,.09,'#ffe0ea',6,4,gl(.4));
      // Glowing cyan side windows with pale frames: east wall two, south wall one,
      // and the inside back-wall light strip seen through the doorway.
      for(const wz of [cz-1.9,cz+1.7]){
        bx(exx+.02,dy+3.38,wz,.08,1.38,1.62,'#a9f4ff',gl(.86));
        bx(exx+.04,dy+4.12,wz,.11,.12,1.82,pkL,gl(.4));bx(exx+.04,dy+2.64,wz,.11,.12,1.82,pkL,gl(.4));
        for(const fz of [wz-.86,wz+.86])bx(exx+.04,dy+3.38,fz,.11,1.5,.12,pkL,gl(.4));
      }
      bx(cx-1.7,dy+3.38,surf-.02,2.9,1.32,.08,'#a9f4ff',gl(.84));
      bx(cx-1.7,dy+4.1,surf-.04,3.1,.12,.11,pkL,gl(.4));bx(cx-1.7,dy+2.66,surf-.04,3.1,.12,.11,pkL,gl(.4));
      for(const fx of [cx-3.2,cx-.2])bx(fx,dy+3.38,surf-.04,.12,1.44,.11,pkL,gl(.4));
      bx(cx-1.6,dy+2.35,surf+wt+.045,3.4,.18,.08,'#a9f4ff',gl(.82));
      // Interior bench along the back wall and a ceiling lamp; the middle stays clear.
      bx(cx+1.1,dy+fl+.31,surf+wt+cab.bench/2,3.7,.22,cab.bench,pkL,gl(.3));
      bx(cx+1.1,dy+fl+.55,surf+wt+.12,3.9,.18,.16,'#fff0f5',gl(.34));
      for(const bxr of [cx-.55,cx+2.75])bx(bxr,dy+fl+.12,surf+wt+cab.bench/2,.14,.24,cab.bench-.12,pkD,gl(.16));
      cy(cx+1.2,dy+ch-.22,cz+.8,.035,.035,.42,6,ink,gl(.14));bl(cx+1.2,dy+ch-.56,cz+.8,.2,.15,.2,'#fff0c2',8,4,gl(.92));
      // Big painted 60 plates on the right of the north wall (facing the plaza) and
      // the west wall, sized 4:1 for the sign textures; vent slots above the north 60.
      sg(cx+1.75,dy+2.82,nz+.03,3.4,.85,'60',pk,ink,{glow:.25});
      const n60w=sg(wx-.09,dy+2.82,cz-2.3,3.4,.85,'60',pk,ink,{glow:.25});if(n60w)n60w.r[1]=-Math.PI/2;
      for(const gy of [dy+3.62,dy+3.76])bx(cx+1.75,gy,nz+.03,3.0,.05,.06,'#b96a8e',gl(.12));
      // Accurate beach-tower roof: a shallow hipped roof with a wide overhanging
      // soffit, pale fascia and pink hip ribs (low slope like the pink reference).
      const ex=cw/2+1.1,ez=cd/2+1.0,eaveY=dy+ch+.17,ridgeY=dy+ch+1.08,ridgeZ=ez-ex*.55;
      bx(cx,dy+ch+.09,cz,ex*2,.18,ez*2,pkD,gl(.28));
      bx(cx,dy+ch+.005,cz,cw+.45,.06,cd+.45,pkL,gl(.34));
      const cornerA=[cx-ex,eaveY,cz-ez],cornerB=[cx+ex,eaveY,cz-ez],cornerC=[cx+ex,eaveY,cz+ez],cornerD=[cx-ex,eaveY,cz+ez],ridgeS=[cx,ridgeY,cz-ridgeZ],ridgeN=[cx,ridgeY,cz+ridgeZ];
      triR([cornerA,cornerD,ridgeN,cornerA,ridgeN,ridgeS],'#e77fa8');
      triR([cornerC,cornerB,ridgeS,cornerC,ridgeS,ridgeN],pk);
      triR([cornerD,cornerC,ridgeN],'#ef8eb6');triR([cornerB,cornerA,ridgeS],'#e985af');
      for(const [a,b] of [[cornerA,cornerD],[cornerD,cornerC],[cornerC,cornerB],[cornerB,cornerA],[cornerA,ridgeS],[cornerB,ridgeS],[cornerC,ridgeN],[cornerD,ridgeN],[ridgeS,ridgeN]])tb(a,b,.07,rail,gl(.55));
      // Tall mast at the west-front roof edge with a yard arm, warm lamp and beacon.
      const mX=cx-3.9,mZ=cz+2.4;
      cy(mX,dy+5.25,mZ,.06,.11,10.5,6,pkD,gl(.25));
      tb([mX-1.15,dy+9.1,mZ],[mX+1.15,dy+9.1,mZ],.045,pkD,gl(.3));
      tb([mX,dy+9.1,mZ],[mX,dy+10.1,mZ],.04,pkD,gl(.3));
      bl(mX,dy+10.35,mZ,.17,.17,.17,'#fff0c2',8,4,gl(.92));
      addBeacon(mX,dy+10.42,mZ,'#ffe9a8',.8,.09,.24);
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
     // 25 Dec 2026: one more pastel palm stands on the park-facing shoulder of the
     // Breakwater hill at (-77, -287), where the hill is 13.2 high: 8 east of the hill
     // riding line (x -85), below the gateway coaster's new front lip and its crown
     // at about y 27 against the lower edge of the sign.
     for(const [x,z,h,lean,seed] of [[-52,-440,13,1.2,1],[-66,-436,11,-.8,2],[-88,-436,14,.4,3],[46,-440,12,-.6,4],[52,-456,14,.9,5],[-46,-480,12,1.0,6],[40,-490,13,-.5,7],[-52,-502,11,.7,8],[38,-508,12,-.9,9],[-100,-434,12,.5,10],[-44,-506,12,.6,11],[-16,-514,12,-.5,12],[14,-512,13,.7,13],[40,-462,12,-.6,14],[-98,-506,12,.4,15],[88,-432,13,-.7,16],[-77,-287,14,-.9,17]])palm(x,z,h,lean,seed);
   }
   // --- Animated chromatic resonance: opal sun rings, water glints and prism crystals ---
   {
     // 24 Dec 2026: the sun rings, the glints and the foam lines sit LIDO_SHORE_EXTRA
     // (8 units) further out with the longer sand slope; sizes, bands, colours and
     // spacing are unchanged.
     const sunZ=-556-LIDO_SHORE_EXTRA,bands=[[7,11,'#fff3c2'],[11.6,15,'#ffd0e2'],[15.6,18.6,'#ffb6d2'],[19.2,21.8,'#d6b8ff'],[22.4,24.8,'#b3c4ff'],[25.4,27.6,'#a8ecff'],[28.2,30.1,'#b5ffd9']],slot=[0,0,1,1,1,2,2];
     const groups=[0,1,2].map(()=>{const g=G.group(p,0,1.2*K,sunZ*K);g.dynamic=true;g.tint=[1,1,1];dyn.rings.push(g);return g;});
     const steps=44;
     bands.forEach(([r0,r1,col],bi)=>{const g=groups[slot[bi]],pts=[];for(let k=0;k<steps;k++){const a0=Math.PI*k/steps,a1=Math.PI*(k+1)/steps,ca0=Math.cos(a0),sa0=Math.sin(a0),ca1=Math.cos(a1),sa1=Math.sin(a1);
       const A=[r0*ca0*K,r0*sa0*K,0],B=[r1*ca0*K,r1*sa0*K,0],D=[r1*ca1*K,r1*sa1*K,0],E=[r0*ca1*K,r0*sa1*K,0];pts.push(A,B,D,A,D,E);}
       G.tri(g,pts,col,{glow:.86,texture:'plain'});});
     for(let i=0;i<6;i++){const gz=-534-LIDO_SHORE_EXTRA-i*2.8,gw=17-i*2.2,g=G.group(p,0,-.905,gz*K);g.dynamic=true;
       G.box(g,0,0,0,gw*K,.04*K,(1.1-i*.08)*K,bands[5-i][2],{glow:.8});dyn.glints.push({g,bx:0,by:-.905,bz:gz*K});}
     const prismCols=['#d5b8ff','#ffe0a8','#a9ecff','#ffb3de'];
     [[-85,47.4,-345.2],[70,13.8,-348],[0,10.6,-460],[61,26.4,-491],[22,8.6,-482],[8,7.6,-488]].forEach(([x,y,z],i)=>{const g=G.group(p,x*K,y*K,z*K);g.dynamic=true;g.tint=[1,1,1];g.baseY=y*K;
       G.cylinder(g,0,.55*K,0,.02*K,.6*K,1.1*K,6,prismCols[i%4],{glow:.9});G.cylinder(g,0,-.55*K,0,.6*K,.02*K,1.1*K,6,prismCols[i%4],{glow:.9});dyn.prisms.push(g);});
   }
   function animate(t,still,mood){
     // Live calm billboard: the NACRE RIVIERA gateway board shares the Nacre Heights
     // and Moon Basin Apartments sun cycle and marquee, repainted at up to 14 Hz.
     // The Lido Nacre live marquee (lido-nacre) repaints on the same 14 Hz clock.
     if(still){if(dyn.hgStill!==true){dyn.hgStill=true;G.paintArt('nacre-riviera-gate',0,true);G.paintArt('lido-nacre',0,true);G.paintArt('motel-nacre-retrowave',0,true);}}
     else{dyn.hgStill=false;if(t-dyn.hgLast>=1/14){dyn.hgLast=t;G.paintArt('nacre-riviera-gate',t,false);G.paintArt('lido-nacre',t,false);G.paintArt('motel-nacre-retrowave',t,false);}}
     const m=mood||{grow:1,swirl:0,hue:0},open=clamp((m.grow??1)-1,0,1.4),hue=m.hue||0;
     // Spinner overlays (Lido Sunwheel medallion and the opal deck spin pad, 24 Dec
// 2026): their spokes turn all the time and whirl fast with the same sunwheel
// heat while she spins on either wheel.
     for(const spin of [dyn.spinner,dyn.opalSpinner])if(spin){if(still){spin.angle=0;spin.last=null;}else{const sd=spin.last===null?0:Math.max(0,Math.min(.1,t-spin.last));spin.last=t;spin.angle=(spin.angle+sd*(.8+sunwheelHeat*9))%(TAU2*8);}spin.g.r=[0,spin.angle,0];}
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
     const tt=still?0:t;
     if(dyn.opalSign){const sg=dyn.opalSign,p1=.5+.5*Math.sin(tt*1.35),p2=.5+.5*Math.sin(tt*1.35+2.4),h1=hue*.25+tt*.16,h2=h1+1.9,h4=h1+3.3;
       sg.bTop.opacity=still?.12:.09+.07*p1;sg.bBot.opacity=still?.1:.08+.06*p2;sg.halo.opacity=still?.07:.05+.04*(.5+.5*Math.sin(tt*1.1+1.1));
       sg.bTop.tint=[.92+.16*Math.cos(h1),.92+.16*Math.cos(h1-2.0944),.92+.16*Math.cos(h1-4.18879)];
       sg.bBot.tint=[.92+.16*Math.cos(h2),.92+.16*Math.cos(h2-2.0944),.92+.16*Math.cos(h2-4.18879)];
       sg.halo.tint=[.94+.1*Math.cos(h4),.94+.1*Math.cos(h4-2.0944),.94+.1*Math.cos(h4-4.18879)];
     }
     if(dyn.opal){const op=dyn.opal;
       op.g.r=[0,still?0:.18*Math.sin(tt*.35),0];
       op.shells.forEach((s,i)=>{const ph=tt*.9+i*1.3,sc=1+.1*Math.sin(ph),h=hue*.25+tt*.13+i*.7;
         s.n.s=[s.base[0]*sc,s.base[1]*sc,s.base[2]*sc];s.n.opacity=s.op*(.75+.25*Math.sin(ph+.6));
         s.n.tint=[.86+.22*Math.cos(h),.86+.22*Math.cos(h-2.0944),.86+.22*Math.cos(h-4.18879)];});
       op.wisps.forEach((w,i)=>{const u=still?(i/7):((tt*.26+i/7)%1+1)%1,a=i*TAU2/7+tt*.42,r=(1.05+u*1.25)*K,sc=(1-u)*.85+.2,h=hue*.3+tt*.22+i*.42;
         w.n.p=[Math.cos(a)*r,(-.55+u*3.5)*K,Math.sin(a)*r];w.n.s=[w.base[0]*sc,w.base[1]*sc,w.base[2]*sc];w.n.opacity=.08+.54*(1-u);
         w.n.tint=[.9+.2*Math.cos(h),.9+.2*Math.cos(h-2.0944),.9+.2*Math.cos(h-4.18879)];});
       op.rings.forEach((rg,i2)=>{rg.g.r=[rg.tilt,still?0:(i2?-tt*.34:tt*.46),still?0:(i2?1:-1)*.1*Math.sin(tt*.6+i2)];
         rg.beads.forEach((b,k)=>{const h=hue*.2+tt*.3+k*.5+i2*1.1;b.n.tint=[.88+.24*Math.cos(h),.88+.24*Math.cos(h-2.0944),.88+.24*Math.cos(h-4.18879)];});});
     }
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
   const sgr=(x,y,z,w,h,text,bg,fg,rot=0,opt={})=>{const n=G.sign?.(p,x*K,y*K,z*K,w*K,h*K,text,bg,fg,opt);if(n)n.r[1]=rot;return n;};
   const atArr=a=>[a[0]*K,a[1]*K,a[2]*K],dyn={lanterns:[],beacons:[],halos:[],palms:0,hgLast:-100,hgStill:false,mbTvLast:-100,mbTvStill:false,mbTvStation:'',mbTvRev:-1};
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
    // Angel City helpers (27 Dec 2026): a neon halo ring (plane 'y' flat in XZ,
    // plane 'z' upright in XY, local metres) and a layered feather wing.
    const acRing=(par,rad,tube,col,gv,axis='y',seg=26)=>{for(let i=0;i<seg;i++){const a0=i*TAU2/seg,a1=(i+1)*TAU2/seg,c0=Math.cos(a0)*rad*K,s0=Math.sin(a0)*rad*K,c1=Math.cos(a1)*rad*K,s1=Math.sin(a1)*rad*K;if(axis==='z')beam(G,par,[c0,s0,0],[c1,s1,0],tube*K,col,gl(gv));else beam(G,par,[c0,0,s0],[c1,0,s1],tube*K,col,gl(gv));}};
    const acWing=(rx,ry,rz,side,angs,lens,cols,spread=.26,drop=.3)=>{
      for(let j=0;j<angs.length;j++){
        const th=angs[j]*Math.PI/180,L=lens[j],dx=side*Math.cos(th),dy=Math.sin(th),ox=rx+side*j*spread,oy=ry-j*drop,R=[ox,oy,rz],T=[ox+dx*L,oy+dy*L,rz],M=[ox+dx*L*.44,oy+dy*L*.44,rz],w=(.5+.16*Math.sin(j*1.1+1.2))*(.55+L/9.5),px=-dy*w,py=dx*w,A=[M[0]+px,M[1]+py,rz],B=[M[0]-px,M[1]-py,rz];
        G.tri(p,[R,A,T,R,T,B].map(atArr),cols[j%cols.length],{glow:.72,texture:'plain'});
        tb(R,T,.055,'#ffe4a8',gl(.6));
      }};
   // --- Moon Basin Apartments: tall pastel tile tower above the magnet ramp.
   // The ground floor is a real hollow hotel lobby (furniture, pillars, door and
   // three open fly-in windows); its physics colliders live in
   // mobility/rooftop-course.js (H.lobby / H.colliders) and are shared with the
   // hoverboard physics, so the decor here follows the same layout. ---
   {
     const ax0=ap.x0,ax1=ap.x1,az0=ap.z0,az1=ap.z1,ah=ap.top,acx=(ax0+ax1)/2,acz=(az0+az1)/2,aw=ax1-ax0,ad=az1-az0;
     const lob=H.lobby,lcx=(lob.x0+lob.x1)/2,lcz=(lob.z0+lob.z1)/2,lw=lob.x1-lob.x0,ld=lob.z1-lob.z0,ceil=lob.ceil;
     const wood='#c98a6a',woodD='#a86a52',woodL='#e2a883',brass='#ffe0a8',cream='#fbe7f1',plaster='#f6d7e3',carpet='#e0569e';
     // Upper tower (solid slab above the lobby ceiling) and roof cornice.
     bx(acx,(ceil+ah)/2,acz,aw,ah-ceil,ad,'#efc6d8',{texture:'tile',repeat:[7,9],glow:.06});
     bx(acx,ah-.35,acz,aw+.9,.7,ad+.9,'#f8d7e8',{texture:'tile',repeat:[7,1],glow:.2});
     // Vertical pastel pilasters on the upper park-facing east face.
     for(let i=0;i<=12;i++){const z=az0+2+i*(ad-4)/12;bx(ax1+.27,(ceil+.3+ah-.6)/2,z,.58,ah-ceil-.9,1.05,palA[i%6],gl(.24));}
     // Rooftop parapet and water tower.
     bx(acx,ah+.55,acz,aw+.4,.55,ad+.4,'#f9dce9',gl(.28));
     // Roof corner lamps: the two east corners sit on the front bottom corners of the
     // giant Moon Basin billboard cabinet (they used to sit inside it).
     for(const [fx,fy,fz,col] of [[ax1+2.15,ah+2.15,acz-61.4,'#ffe9a8'],[ax1+2.15,ah+2.15,acz+61.4,'#ffb3de'],[ax0+2,ah+1.15,az0+2,'#a9f4ff'],[ax0+2,ah+1.15,az1-2,'#c9b8ff']])bl(fx,fy,fz,.48,.48,.48,col,8,5,gl(.88));
     cy(ax0+7,ah+2.4,az0+26,3.0,3.35,4.4,10,'#e8b6cf',{texture:'tile',repeat:[2,2],glow:.1});
     cy(ax0+7,ah+5.1,az0+26,.35,3.75,1.8,10,'#b9a5df',gl(.28));
     for(const [lx,lz] of [[ax0+4.8,az0+23.8],[ax0+9.2,az0+23.8],[ax0+4.8,az0+28.2],[ax0+9.2,az0+28.2]])cy(lx,ah+1.1,lz,.18,.2,1.9,6,'#6f608c');
     // Lit window grid (floors 1..7), pastel awnings and balconies on the east face.
     for(let r=1;r<8;r++){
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
     bx(ax1+.24,9.78,acz,.5,1.55,ad-6,'#ffe0bf',gl(.4));
     for(let z=az0+5;z<az1-4;z+=9)bx(ax1+.52,9.78,z,.36,1.15,5.4,winCols[Math.round(z)%4],gl(.7));
     // Corner neon seams.
     tb([ax1+.42,1,az0+1],[ax1+.42,ah+.7,az0+1],.12,'#a9f4ff',gl(.85));
     tb([ax1+.42,1,az1-1],[ax1+.42,ah+.7,az1-1],.12,'#ffb3e0',gl(.85));
     tb([ax1+.42,ah+.5,az0+1],[ax1+.42,ah+.5,az1-1],.11,'#ffe9a8',gl(.82));
     // Giant lit rooftop billboard for Moon Basin Apartments, facing the park (+X):
     // 5x the old 24 x 12 board (120 x 60), same 2:1 canvas, Nacre Heights billboard
     // design with its own MOON BASIN APARTMENTS marquee title. The frame cabinet,
     // strobes, neon trim and back struts scale with it and stand on the roof (ah 38).
     const mbH=60,mbW=120,mbTop=ah+.85+mbH+3.1,mbY=ah+.85+(mbH+3.1)/2;
     bx(ax1+.5,mbY,acz,2.5,mbH+3.1,mbW+4,'#1c1038',{texture:'tile',repeat:[14,7],glow:.1});
     bb(ax1+1.85,mbY,acz,mbW,mbH,'moon-basin-apartments',Math.PI/2);
     for(const dz of [-48,-16,16,48]){cy(ax1-.95,ah+(mbTop-ah)/2,acz+dz,.5,.62,mbTop-ah,8,'#6f608c');}
     for(const dz of [-52,-18,18,52])bl(ax1+2.0,mbTop-.45,acz+dz,.62,.62,.62,'#fff0c2',8,5,gl(.92));
     tb([ax1+1.9,mbY+mbH/2+1.55,acz-mbW/2-1.6],[ax1+1.9,mbY+mbH/2+1.55,acz+mbW/2+1.6],.34,'#ff7ad9',gl(.88));
     tb([ax1+1.9,mbY-mbH/2-1.55,acz-mbW/2-1.6],[ax1+1.9,mbY-mbH/2-1.55,acz+mbW/2+1.6],.3,'#63e9ff',gl(.84));
     for(const dz of [-mbW/2-1.25,mbW/2+1.25])tb([ax1+1.9,mbY-mbH/2-1.3,acz+dz],[ax1+1.9,mbY+mbH/2+1.3,acz+dz],.28,'#ffe9a8',gl(.8));
     // Giant wall TV on the south side wall of the Moon Basin Apartments (25 Dec 2026):
     // a very tall narrow NOW PLAYING screen on the south wall (z 174, the wall that
     // faces the park and the pier), 17 x 34 of the 24 x 38 wall. The tile cabinet
     // stands 1.5 out from the wall like a mounted TV case; neon tubes and corner
     // beacons frame it. Its screen follows the park radio station: Asphalt
     // Aquarium FM while "aquarium" plays and the EchoDDT screen while "echoddt"
     // plays (mbTvCompose in mobility/sign-art.js, repainted below).
     const tvW=17,tvH=34,tvY=19,tvZ=az0-1.57;
     bx(acx,tvY,az0-.72,tvW+4,tvH+2.4,1.5,'#120b26',{texture:'tile',repeat:[4,8],glow:.08});
     bb(acx,tvY,tvZ,tvW,tvH,'moon-basin-tv',Math.PI);
     for(const s of [-1,1])tb([acx+s*(tvW/2+1.15),tvY-tvH/2-.7,tvZ+.08],[acx+s*(tvW/2+1.15),tvY+tvH/2+.7,tvZ+.08],.26,'#63e9ff',gl(.84));
     tb([acx-tvW/2-1.3,tvY+tvH/2+1.0,tvZ+.08],[acx+tvW/2+1.3,tvY+tvH/2+1.0,tvZ+.08],.28,'#ff7ad9',gl(.86));
     tb([acx-tvW/2-1.3,tvY-tvH/2-.95,tvZ+.08],[acx+tvW/2+1.3,tvY-tvH/2-.95,tvZ+.08],.26,'#ffe9a8',gl(.82));
     for(const s of [-1,1]){bl(acx+s*(tvW/2+1.15),tvY+tvH/2+1.0,tvZ+.05,.52,.52,.52,s<0?'#a9f4ff':'#ffb3de',8,5,gl(.9));bl(acx+s*(tvW/2+1.15),tvY-tvH/2-.95,tvZ+.05,.4,.4,.4,s<0?'#ffe9a8':'#c9b8ff',8,5,gl(.88));}
     // Pastel tile podium skin flush on the existing faceted facility wall face
     // (about 6 cm proud at world scale, so a wall ride keeps its clearance).
     const mw=C.walls.find(w=>w.building);if(mw){const face=mw.x0+(mw.side||-1)*mw.radius,mid=(mw.z0+mw.z1)/2;
       bx(face+.03,9.45,mid,.06,3.0,mw.z1-mw.z0-.5,'#e8bcd6',{texture:'tile',repeat:[12,1],glow:.1});
       for(let z=mw.z0+4;z<mw.z1-2;z+=8)bx(face+.09,9.45,z,.05,2.15,4.8,z%16<8?'#a9f1f4':'#ffd9b0',gl(.32));
       tb([face+.115,11.02,mw.z0],[face+.115,11.02,mw.z1],.03,'#ffb7df',gl(.86));
       tb([face+.115,8.25,mw.z0],[face+.115,8.25,mw.z1],.024,'#a9f4ff',gl(.8));
     }
     // ---- Ground-floor facade shell (hollow inside: door z 263..273, three open windows) ----
     const panel=(x,z,w,d,y0,y1,c,o)=>bx(x,(y0+y1)/2,z,w,y1-y0,d,c,o),dz0=lob.door.z0,dz1=lob.door.z1,dy=lob.door.y1,dzc=(dz0+dz1)/2;
     for(const [z0,z1] of [[az0,196],[203,217.5],[224.5,239],[246,dz0],[dz1,az1]])panel(ax1-.16,(z0+z1)/2,.34,z1-z0,0,ceil,plaster,{glow:.07});
     panel(ax1-.16,dzc,.34,dz1-dz0,dy,ceil,plaster,{glow:.07});
     for(const [z0,z1] of lob.windows)panel(ax1-.16,(z0+z1)/2,.34,z1-z0,0,lob.winY0,plaster,{glow:.07});
     panel(acx,az0+.16,aw,.34,0,ceil,plaster,{glow:.07});panel(acx,az1-.16,aw,.34,0,ceil,plaster,{glow:.07});panel(ax0+.16,acz,.34,ad,0,ceil,plaster,{glow:.07});
     // Plinths and glowing base trim.
     bx(acx,.65,az0-.02,aw+.16,1.3,.14,'#e8b3c6',gl(.12));bx(acx,.65,az1+.02,aw+.16,1.3,.14,'#e8b3c6',gl(.12));bx(ax0-.02,.65,acz,.14,1.3,ad,'#e8b3c6',gl(.12));
     bx(ax1+.04,.5,(az0+196)/2,.14,1.0,196-az0,'#e8b3c6',gl(.12));bx(ax1+.04,.5,(196+dz0)/2,.14,1.0,dz0-196,'#e8b3c6',gl(.12));bx(ax1+.04,.5,(dz1+az1)/2,.14,1.0,az1-dz1,'#e8b3c6',gl(.12));
     // Open fly-in windows: trim, 3-unit reveals, tied-back curtains, lantern marker.
     for(const [z0,z1] of lob.windows){const zc=(z0+z1)/2,wc=(ax1+lob.x1)/2,wl=ax1-lob.x1+.5;
       for(const zz of [z0-.13,z1+.13]){bx(ax1+.14,11.94,zz,.34,2.72,.26,'#fff0d8',gl(.75));bx(lob.x1-.18,11.94,zz,.36,2.72,.26,'#fff0d8',gl(.5));}
       bx(ax1+.16,13.28,zc,.36,.22,z1-z0+.52,'#fff0d8',gl(.75));bx(lob.x1-.2,13.28,zc,.36,.22,z1-z0+.52,'#fff0d8',gl(.4));
       bx(ax1+.3,10.58,zc,.7,.14,z1-z0+.7,'#fbe2ec',gl(.4));
       bx(wc,10.5,zc,wl,.2,z1-z0,'#f3c9d9',gl(.14));bx(wc,13.3,zc,wl,.2,z1-z0,'#f3c9d9',gl(.14));
       for(const cz of [z0+.38,z1-.38])bx(lob.x1-.34,11.9,cz,.16,2.0,.55,'#ffd3ea',gl(.3));
       bl(ax1+.34,13.78,zc,.24,.24,.24,'#a9f4ff',7,4,gl(.9));
     }
     // Glazed lobby windows (fixed, lit) on the rest of the ground-floor east face.
     for(const [z0,z1] of [[185,191],[206.5,212.5],[228,234.5],[250,256.5],[275.5,281.5]]){const zc=(z0+z1)/2,wi=Math.round(zc);
       bx(ax1+.1,12.1,zc,.22,1.7,z1-z0,winCols[Math.abs(wi)%4],gl(.84));
       for(const zz of [z0-.08,z1+.08])bx(ax1+.16,12.1,zz,.32,1.95,.2,'#fff0d8',gl(.55));
       bx(ax1+.16,13.06,zc,.32,.16,z1-z0+.3,'#fff0d8',gl(.55));bx(ax1+.3,11.12,zc,.6,.14,z1-z0+.5,'#fbe2ec',gl(.38));
       bx(ax1+.22,12.1,zc,.12,1.7,.1,'#fff0d8',gl(.4));
     }
     // ---- Grand forecourt entrance: porch pillars, marquee canopy, carpet, EXIT signs ----
     for(const zz of [dz0+.12,dz1-.12])panel((ax1+lob.x1)/2,zz,ax1-lob.x1+.6,.24,0,dy,'#fff0d8',{glow:.55});
     bx((ax1+lob.x1)/2,dy+.12,dzc,ax1-lob.x1+.6,.24,dz1-dz0,'#fff0d8',gl(.55));
     bx((ax1+lob.x1)/2,.04,dzc,ax1-lob.x1+.8,.08,dz1-dz0,'#e8b3c6',gl(.2));
     for(const zz of [dz0+.02,dz1-.02])tb([ax1+.12,.25,zz],[ax1+.12,dy-.1,zz],.07,'#63e9ff',gl(.86));
     tb([ax1+.12,dy+.05,dz0+.1],[ax1+.12,dy+.05,dz1-.1],.07,'#ff8ce0',gl(.86));
     for(const [px,pz] of lob.porch){cy(px,.3,pz,.62,.72,.6,8,woodD,gl(.1));cy(px,3.3,pz,.5,.56,5.4,8,wood,{texture:'tile',repeat:[1,3],glow:.1});for(const ry of [1.4,3.3,5.2])cy(px,ry,pz,.62,.62,.2,8,brass,gl(.6));cy(px,6.1,pz,.76,.56,.42,8,'#fbe2ec',gl(.3));}
     bx(-108.8,6.62,dzc,2.9,.44,dz1-dz0+3.4,woodD,{texture:'tile',repeat:[1,6],glow:.1});
     bx(-108.1,6.86,dzc,1.5,.14,dz1-dz0+3.6,'#ffb9df',gl(.55));
     bx(-107.33,6.62,dzc,.2,.66,dz1-dz0+3.0,'#2a2244',{texture:'tile',repeat:[1,3],glow:.1});
     sgr(-107.2,6.62,dzc,11.4,.72,'MOON BASIN','#2a2244','#ffe1ef',Math.PI/2,{glow:.9});
     for(let z=dz0-1.2;z<=dz1+1.2;z+=1.6)bl(-108.2,6.32,z,.17,.14,.17,'#ffe9a8',6,4,gl(.9));
     for(const [px,pz] of lob.porch)tb([px,5.6,pz],[-107.6,6.5,pz],.07,woodL,gl(.12));
     sgr(-107.12,7.9,dzc,3.2,.95,'EXIT','#0e2a1e','#b8ffd9',Math.PI/2,{glow:.95});sgr(-107.2,7.9,dzc,3.2,.95,'EXIT','#0e2a1e','#b8ffd9',-Math.PI/2,{glow:.95});
     sgr(lob.x1+.32,4.9,dzc,2.6,.8,'EXIT','#0e2a1e','#b8ffd9',-Math.PI/2,{glow:.95});sgr(lob.x1+.4,4.9,dzc,2.6,.8,'EXIT','#0e2a1e','#b8ffd9',Math.PI/2,{glow:.95});
     // Red carpet runner from the door out across the forecourt and into the lobby.
     bx(-105.4,.07,dzc,9.6,.06,4.6,carpet,gl(.26));bx(-105.4,.085,dzc,9.2,.04,3.7,'#ff86bf',gl(.22));
     for(const dz of [-2.2,2.2])tb([-110,.09,dzc+dz],[-100.6,.09,dzc+dz],.045,'#ffe0a8',gl(.6));
     bx(-119,.06,dzc,12.0,.05,4.6,carpet,gl(.26));bx(-118.9,.075,dzc,11.4,.04,3.7,'#ff86bf',gl(.22));
     for(const dz of [-2.2,2.2])tb([-125,.085,dzc+dz],[-112.9,.085,dzc+dz],.045,'#ffe0a8',gl(.6));
     bx(-112.4,.07,dzc,1.6,.05,5.0,'#7c5aa8',gl(.16));
     // ---- Lobby interior shell: checker floor, linings, wainscot, ceiling coffers ----
     const floorCols=['#f9e4ee','#f2d0de'];
     for(let i=0;i<6;i++)for(let j=0;j<34;j++)bx(lob.x0+1.5+i*3,.035,lob.z0+1.5+j*3,2.94,.05,2.94,floorCols[(i+j)%2],gl(.14));
     panel(lob.x0+.08,lcz,.16,ld,0,ceil,'#f9deea',{glow:.1});panel(lcx,lob.z0+.08,lw,.16,0,ceil,'#f9deea',{glow:.1});panel(lcx,lob.z1-.08,lw,.16,0,ceil,'#f9deea',{glow:.1});
     for(const [z0,z1] of [[lob.z0,196],[203,217.5],[224.5,239],[246,dz0],[dz1,lob.z1]])panel(lob.x1-.08,(z0+z1)/2,.16,z1-z0,0,ceil,'#f9deea',{glow:.1});
     panel(lob.x1-.08,dzc,.16,dz1-dz0,dy,ceil,'#f9deea',{glow:.1});
     for(const [z0,z1] of lob.windows)panel(lob.x1-.08,(z0+z1)/2,.16,z1-z0,0,lob.winY0,'#f9deea',{glow:.1});
     panel(lob.x0+.16,lcz,.12,ld,.1,1.5,'#dcb1cf',{glow:.14});panel(lcx,lob.z0+.16,lw,.12,.1,1.5,'#dcb1cf',{glow:.14});panel(lcx,lob.z1-.16,lw,.12,.1,1.5,'#dcb1cf',{glow:.14});
     for(const [z0,z1] of [[lob.z0,196],[203,217.5],[224.5,239],[246,dz0],[dz1,lob.z1]])panel(lob.x1-.16,(z0+z1)/2,.12,z1-z0,.1,1.5,'#dcb1cf',{glow:.14});
     bx(lcx,ceil-.05,lcz,lw,.16,ld,cream,gl(.2));
     for(let z=lob.z0+6;z<lob.z1;z+=12)bx(lcx,ceil-.16,z,lw-5,.08,.7,'#fff3d8',gl(.75));
     cy(-127.4,.065,251.5,3.1,3.1,.03,16,'#c9b6ff',gl(.2));cy(-127.4,.08,251.5,2.2,2.2,.02,14,'#e6d9ff',gl(.18));
     cy(-121.5,.06,206.5,2.3,2.3,.03,14,'#a9e6ee',gl(.2));
     // ---- Lobby furniture (matching the colliders in H.colliders) and cute details ----
     // Reception desk with bell, terminal, key rack and CHECK-IN wall sign.
     bx(-128.15,.64,273,4.5,1.2,9.7,woodD,{texture:'tile',repeat:[2,4],glow:.1});bx(-128.15,1.32,273,4.9,.18,10.1,brass,gl(.45));
     for(let k=0;k<6;k++)bx(-125.86,.62,268.8+k*1.68,.1,.9,.9,palA[k%6],gl(.4));
     tb([-125.8,1.42,268.2],[-125.8,1.42,277.8],.045,'#ffd9a8',gl(.8));
     cy(-126.9,1.52,270.3,.2,.26,.14,8,brass,gl(.85));bl(-126.9,1.68,270.3,.12,.12,.12,'#fff2c2',6,4,gl(.9));
     bx(-129.0,1.78,275.6,.12,.6,.9,'#9ff4ff',gl(.85));bx(-129.0,1.42,275.6,.16,.14,.3,'#6f608c');
     bx(-130.78,2.35,273,.12,.9,9.0,'#7a4b62',gl(.12));
     for(let k=0;k<9;k++){bx(-130.7,2.5,269+k,.2,.3,.08,'#ffe0a8',gl(.7));bl(-130.62,2.32,269+k,.07,.1,.07,'#ffd0e4',5,3,gl(.8));}
     sgr(lob.x0+.2,3.45,272.6,4.6,1.0,'CHECK-IN','#2a2244','#ffe1ef',Math.PI/2,{glow:.85});
     // Brass elevator doors on the west wall (z 228..236) with call button and dial.
     bx(-130.8,2.2,232,.18,4.4,8.0,'#6f4d69',gl(.14));
     for(const zc of [230,234]){bx(-130.68,2.2,zc,.14,4.2,3.8,brass,gl(.32));tb([-130.58,1.3,zc-1.6],[-130.58,1.3,zc+1.6],.03,'#fff2d0',gl(.7));}
     tb([-130.56,.6,231.93],[-130.56,4.3,231.93],.04,'#7a4b62',gl(.1));tb([-130.56,.6,232.07],[-130.56,4.3,232.07],.04,'#7a4b62',gl(.1));
     bx(-130.66,4.75,232,.16,.5,2.2,'#2a2244',gl(.2));bl(-130.56,4.75,232,.14,.14,.14,'#ffd0e4',6,4,gl(.9));bl(-130.6,2.3,237.0,.12,.16,.12,'#ffb3de',6,4,gl(.9));
     // Lounge sofa (z 247..256), moon-window screen, coffee table with candle.
     bx(-130.84,1.75,251.5,.16,2.3,4.8,'#6f5a94',gl(.16));bx(-130.72,1.7,251.5,.1,1.6,3.6,winCols[1],gl(.86));
     bx(-129.7,.46,251.5,2.1,.7,9.0,'#7c6aa8',gl(.14));bx(-130.5,1.02,251.5,.36,1.3,9.0,'#8f7fc0',gl(.16));
     for(const zz of [247.2,255.8])bx(-129.7,.86,zz,2.1,.96,.36,'#8f7fc0',gl(.16));
     for(let k=0;k<3;k++)bx(-129.62,.9,249+k*2.5,1.85,.2,2.05,k%2?'#ffd3ea':'#ffe6a8',gl(.32));
     for(const zz of [247.4,255.6])for(const xx of [-130.4,-129.0])cy(xx,.12,zz,.07,.09,.24,6,'#5c4a7a');
     bl(-129.2,1.3,248.2,.22,.22,.22,'#ffd0e4',7,4,gl(.8));bl(-129.2,1.3,254.8,.22,.22,.22,'#a9f4ff',7,4,gl(.8));
     bx(-126.1,.62,251.5,1.8,.14,5.0,'#fff0dc',gl(.28));
     for(const [xx,zz] of [[-126.8,249.3],[-125.4,249.3],[-126.8,253.7],[-125.4,253.7]])cy(xx,.3,zz,.07,.09,.6,6,woodD);
     bx(-126.1,.75,251.2,.8,.08,1.1,'#c9b6ff',gl(.3));bl(-126.1,.86,251.2,.12,.12,.12,'#ffe6a0',6,4,gl(.9));
     // Waiting nook sofa (z 202..211), side table and lamp.
     bx(-129.7,.46,206.5,2.1,.7,9.0,'#7c6aa8',gl(.14));bx(-130.5,1.02,206.5,.36,1.3,9.0,'#8f7fc0',gl(.16));
     for(const zz of [202.2,210.8])bx(-129.7,.86,zz,2.1,.96,.36,'#8f7fc0',gl(.16));
     for(let k=0;k<3;k++)bx(-129.62,.9,204+k*2.5,1.85,.2,2.05,k%2?'#b8f2ff':'#ffd3ea',gl(.32));
     for(const zz of [202.4,210.6])for(const xx of [-130.4,-129.0])cy(xx,.12,zz,.07,.09,.24,6,'#5c4a7a');
     cy(-126.9,.44,206.7,.16,.7,.88,8,woodD,gl(.1));cy(-126.9,.93,206.7,.7,.7,.12,10,brass,gl(.4));cy(-126.9,1.12,206.7,.2,.28,.3,8,'#ffe6b8',gl(.75));bl(-126.9,1.38,206.7,.3,.3,.3,'#fff0c2',8,5,gl(.9));
     // Bench (z 238..244.5) and console bench (z 192..197).
     bx(-130.1,.5,241.25,1.4,.56,6.5,'#dcb1cf',gl(.16));bx(-130.72,.98,241.25,.16,.95,6.5,'#c79bc0',gl(.16));bx(-130.1,.82,241.25,1.3,.14,6.2,'#ffe6c8',gl(.3));
     for(const zz of [238.4,244.1])for(const xx of [-130.6,-129.6])cy(xx,.1,zz,.06,.08,.2,6,'#7a4b62');
     bx(-130.1,.5,194.5,1.4,.56,5.0,'#dcb1cf',gl(.16));bx(-130.72,.98,194.5,.16,.95,5.0,'#c79bc0',gl(.16));bx(-130.1,.82,194.5,1.3,.14,4.8,'#ffe6c8',gl(.3));
     bx(-129.95,1.0,193.4,.5,.3,.7,'#c9b6ff',gl(.3));bl(-129.95,1.22,193.4,.14,.16,.14,'#ffd0e4',6,4,gl(.85));
     // Glowing snack vending machine (z 186..190) and brass luggage cart (z 184..186.2).
     bx(-129.9,1.22,188,2.0,2.32,4.0,'#6a4fa0',gl(.14));bx(-128.84,1.4,188,.1,1.5,3.2,'#ffd6ec',gl(.85));
     for(let r=0;r<3;r++)for(let c=0;c<4;c++)bx(-128.76,1.9-r*.42,186.95+c*.7,.06,.22,.4,['#ff8ce0','#8fe9ff','#ffe6a0','#b8ffd9'][(r+c)%4],gl(.9));
     bx(-129.9,2.55,188,2.1,.34,4.1,'#ffe0bf',gl(.45));bx(-128.84,2.32,188,.08,.3,1.6,'#8fe9ff',gl(.8));bl(-128.82,1.05,189.3,.1,.14,.1,'#ffe6a0',6,4,gl(.85));
     for(const xx of [-126.1,-123.9])for(const zz of [184.15,186.05])bl(xx,.16,zz,.14,.16,.14,'#3f3358',6,4,{});
     bx(-125.0,.34,185.1,2.4,.1,2.1,'#7a6a9c',gl(.14));
     for(const xx of [-126.15,-123.85])for(const zz of [184.1,186.1])tb([xx,.3,zz],[xx,1.6,zz],.04,brass,gl(.6));
     tb([-126.15,1.58,184.1],[-123.85,1.58,184.1],.045,brass,gl(.7));tb([-126.15,1.58,186.1],[-123.85,1.58,186.1],.045,brass,gl(.7));tb([-126.15,1.58,184.1],[-126.15,1.58,186.1],.045,brass,gl(.7));
     bx(-125.5,.82,185.1,1.05,.86,.62,'#ffb3de',gl(.28));bx(-125.5,1.48,185.1,.8,.4,.5,'#a9f1f4',gl(.28));bx(-124.35,.68,185.1,.6,1.0,.5,'#ffe08a',gl(.28));
     // Four wooden lobby pillars with brass rings and hanging lamps.
     for(const [px,pz] of lob.pillars){
       cy(px,.3,pz,.6,.72,.6,8,woodD,gl(.1));cy(px,6.65,pz,.44,.5,12.1,8,wood,{texture:'tile',repeat:[1,4],glow:.1});
       for(const ry of [1.5,4.8,8.2,11.4])cy(px,ry,pz,.56,.56,.2,8,brass,gl(.62));
       cy(px,12.9,pz,.74,.56,.5,8,'#fbe2ec',gl(.32));bl(px,12.2,pz,.22,.22,.22,'#fff0c2',7,4,gl(.88));
     }
     // Potted plants in the corners (colliders in H.colliders.rounds).
     for(const [px,pz,pr] of lob.plants){
       cy(px,.38,pz,pr*.62,pr*.5,.76,8,'#e6a9c0',gl(.16));cy(px,.8,pz,pr*.68,pr*.62,.12,8,brass,gl(.4));
       bl(px,1.35,pz,pr*.95,pr*1.15,pr*.95,'#8fe6b8',7,5,gl(.42));
       for(let k=0;k<5;k++){const a=k*TAU2/5+px;bl(px+Math.cos(a)*pr*.55,1.62+.22*Math.sin(k*2+px),pz+Math.sin(a)*pr*.55,pr*.5,pr*.7,pr*.5,k%2?'#a9f4d4':'#7fdcb0',6,4,gl(.5));}
     }
     // Pendant lamps along the lane, moon chandelier in the center, wall art.
     for(const z of [190,211,253,274]){const xx=-118.6;tb([xx,ceil-.16,z],[xx,10.3,z],.035,'#6f608c');cy(xx,10.2,z,.5,.64,.34,10,['#f7c9e3','#ffe6b8','#c9b6ff'][z%3],gl(.4));bl(xx,9.95,z,.22,.26,.22,'#fff0c2',7,4,gl(.9));}
     tb([-121.5,ceil-.16,232],[-121.5,11.2,232],.05,brass,gl(.7));bl(-121.5,10.75,232,.62,.46,.62,'#fff0c2',10,6,gl(.92));
     for(let k=0;k<8;k++){const a=k*TAU2/8,ex=-121.5+Math.cos(a)*1.9,ez=232+Math.sin(a)*1.9;tb([-121.5,10.6,232],[ex,10.5,ez],.04,brass,gl(.55));bl(ex,10.32,ez,.24,.28,.24,['#ffd0e4','#a9f4ff','#ffe6a0'][k%3],7,4,gl(.9));}
     for(const [az,acol] of [[221,'#ffb3de'],[199,'#a9f4ff']]){bx(lob.x0+.2,4.6,az,.12,1.9,2.6,'#6f5a94',gl(.16));bx(lob.x0+.28,4.6,az,.08,1.5,2.2,acol,gl(.7));}
     sgr(lcx,10.6,lob.z1-.22,9.5,1.5,'MOON BASIN','#2a2244','#ffe1ef',Math.PI,{glow:.88});
     sgr(-122,7.2,lob.z0+.22,5.2,1.1,'LOBBY  ·  EXIT →','#2a2244','#b8ffd9',0,{glow:.85});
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
     // NACRE HEIGHTS gateway at z 309, just inside the open Nacre Heights slab, framing the avenue.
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
         G.light?.(p,ax*K,4.12*K,lz*K,lampCols[li%3],10*K,1.35);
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
   // --- Angel City build 1 (27 Dec 2026): the retrofuturist angel quarter on the Nacre Heights slab ---
   // Gold spin halos over the six skyline crowns, the ANGEL CITY arch over the
   // avenue, the Halo Court floor medallion, the Sky Circle sunburst plaza and
   // its Seraph spire, eight halo ring lamps, four benches, the north and side
   // balustrades, a pastel plot grid on the east half and a north sea strip.
   {
     const AC=H.angelCity,ar=AC.arch,sr=AC.seraph,gold='#ffe2a6',goldL='#fff4d6',pinkN='#ff9fe0',cyanN='#8fe9ff',lilacN='#c9b6ff';
     // Six golden halos over the skyline tower crowns (flat rings that spin around the crown beacon).
     H.towers.forEach((t,ti)=>{
       const cx=(t.x0+t.x1)/2,cz=(t.z0+t.z1)/2,hy=t.h+4.55,hr=2.9,tilt=.16,spin=.5+ti*.09;
       const g=G.group(p,cx*K,hy*K,cz*K);g.dynamic=true;const s=G.group(g,0,0,0);s.dynamic=true;
       acRing(g,hr,.2,gold,.92,'y');acRing(g,hr-.62,.075,goldL,.96,'y');
       for(const k of [0,1]){const a=k*Math.PI+ti*.5,pg=G.group(s,Math.cos(a)*hr*K,0,Math.sin(a)*hr*K);pg.dynamic=true;G.ball(pg,0,0,0,.34*K,.3*K,.34*K,k?'#ffd6ec':goldL,8,5,gl(.95));dyn.lanterns.push({g:pg,baseY:0,phase:ti*1.3+k*2.1,amp:.22});}
       dyn.halos.push({g,s,base:ti*.35,tilt,spin,axis:'y'});
     });
     // ANGEL CITY arch over the avenue at z 428.4.
     {
       const gx=ar.x,gz=ar.z,hw=ar.boardW/2;
       for(const side of [-1,1]){
         const px=gx+side*ar.col;
         // Eight stacked pastel and chrome-tile pylon blocks, pink and cyan seam tubes.
         for(let k=0;k<8;k++)bx(px,1.3+k*2.6,gz,3.4,2.52,2.6,k%3===1?'#e6ecfa':palA[(k+(side>0?2:0))%6],k%3===1?{texture:'tile',repeat:[2,1],glow:.3}:gl(.32));
         for(const dz of [-1.36,1.36])tb([px,1.1,gz+dz],[px,20.4,gz+dz],.085,'#ffd0ea',gl(.8));
         tb([px-side*1.78,1.2,gz+.9],[px-side*1.78,20.4,gz+.9],.11,pinkN,gl(.86));
         tb([px-side*1.78,1.2,gz-.9],[px-side*1.78,20.4,gz-.9],.11,cyanN,gl(.84));
         // Chrome capital, diamond beacon and two pearl lights.
         cy(px,20.95,gz,.9,1.25,.3,8,'#e6ecfa',{texture:'metal',glow:.42});
         const bg=G.group(p,px*K,21.75*K,gz*K);bg.dynamic=true;G.ball(bg,0,0,0,.78*K,.86*K,.78*K,side<0?'#fff0c2':'#ffd0e4',9,6,gl(.93));dyn.beacons.push({g:bg,baseY:21.75*K,phase:side<0?.6:2.3,amp:.22});
         for(const dx of [-.92,.92]){const pg=G.group(p,(px+dx)*K,20.95*K,gz*K);pg.dynamic=true;G.ball(pg,0,0,0,.3*K,.3*K,.3*K,goldL,7,4,gl(.9));dyn.lanterns.push({g:pg,baseY:20.95*K,phase:(px+dx)*.2,amp:.1});}
       }
       // Glowing ANGEL CITY marquee cabinet and live painted art on the south face.
       bx(gx,ar.boardY,gz+.35,ar.boardW+.9,ar.boardH+.7,.7,'#1c0e3a',{texture:'tile',repeat:[6,2],glow:.1});
       bb(gx,ar.boardY,gz-.03,ar.boardW,ar.boardH,'angel-city-arch',Math.PI);
       for(const side of [-1,1])tb([gx+side*(ar.col-1.72),12.75,gz],[gx+side*(ar.col-1.72),20.55,gz],.13,pinkN,gl(.9));
       tb([gx-hw-.5,20.5,gz],[gx+hw+.5,20.5,gz],.14,cyanN,gl(.88));
       tb([gx-hw-.5,12.75,gz],[gx+hw+.5,12.75,gz],.13,gold,gl(.88));
       for(const [dx,col] of [[-hw-.3,'#fff0c2'],[hw+.3,'#ffd0e4'],[0,'#c9fbff']]){const pg=G.group(p,(gx+dx)*K,20.72*K,(gz-.15)*K);pg.dynamic=true;G.ball(pg,0,0,0,.4*K,.46*K,.4*K,col,8,5,gl(.92));dyn.lanterns.push({g:pg,baseY:20.72*K,phase:dx*.3,amp:.16});}
       // Seven-ray gold sunburst crown above the marquee.
       bl(gx,ar.sunY,gz-.05,1.5,1.5,.42,'#ffe6b0',12,6,gl(.92));bl(gx,ar.sunY,gz-.35,.82,.82,.24,'#fff8e0',10,5,gl(.96));
       for(let k=-3;k<=3;k++){const a=Math.PI/2+k*.38,L=ar.sunL*(k===0?1:k%2===0?.94:.82),c=Math.cos(a),s=Math.sin(a);tb([gx+c*1.25,ar.sunY+s*1.25,gz+.1],[gx+c*L,ar.sunY+s*L,gz+.1],.13,gold,gl(.9));bl(gx+c*L,ar.sunY+s*L,gz+.1,.2,.2,.2,goldL,6,4,gl(.95));}
       // Big tilted gold halo with a hot inner ring, a thin pink outer ring and four orbiting pearls.
       { const g=G.group(p,gx*K,ar.haloY*K,gz*K);g.dynamic=true;const s=G.group(g,0,0,0);s.dynamic=true;
         acRing(g,ar.haloR,.3,gold,.92,'y',34);acRing(g,ar.haloR-.55,.085,goldL,.97,'y',34);acRing(g,ar.haloR+.7,.075,pinkN,.86,'y',34);
         for(let k=0;k<4;k++){const a=k*Math.PI/2+.55,pg=G.group(s,Math.cos(a)*ar.haloR*K,0,Math.sin(a)*ar.haloR*K);pg.dynamic=true;G.ball(pg,0,0,0,.42*K,.36*K,.42*K,k%2?goldL:'#ffd3ec',8,5,gl(.95));dyn.lanterns.push({g:pg,baseY:0,phase:k*1.57,amp:.2});}
         dyn.halos.push({g,s,base:0,tilt:.16,spin:.34,axis:'y'});
       }
       // Twin eight-feather wings on the arch pillars, in front of the pylon faces.
       const wAng=[82,72,62,52,42,32,22,12],wLen=[5.6,7.2,8.4,9.4,10.0,9.6,8.4,6.2],wCols=['#fff8ea','#ffeccf','#ffe0c8','#f7d9f0'];
       for(const side of [-1,1]){const rx=gx+side*(ar.col-1.5);acWing(rx,20.3,gz-1.45,side,wAng,wLen,wCols,.3,.34);bl(rx,20.85,gz-1.45,.52,.52,.4,goldL,8,5,gl(.92));}
     }
     // Halo Court floor medallion under the arch (centre -64, 418.5, radius 8.2).
     { const mx=AC.plaza.x,mz=AC.plaza.z,mr=AC.plaza.r;
       cy(mx,.03,mz,mr,mr+.25,.08,26,'#2c2154',gl(.12));
       cy(mx,.075,mz,mr*.63,mr*.65,.07,22,'#3d2d78',gl(.2));
       cy(mx,.11,mz,mr*.2,mr*.22,.05,16,'#ffd3ec',gl(.5));
       const mg=G.group(p,mx*K,.14*K,mz*K);acRing(mg,mr-.25,.14,gold,.86,'y',30);
       for(let k=0;k<16;k++){const a=k*TAU2/16+.2,r0=mr*.66,r1=mr*(k%2?.9:.985);tb([mx+Math.cos(a)*r0,.14,mz+Math.sin(a)*r0],[mx+Math.cos(a)*r1,.14,mz+Math.sin(a)*r1],.095,k%2?cyanN:gold,gl(.82));}
     }
     // Sky Circle plaza (centre 48, 366): concentric discs, neon rings, 32 sunburst rays, gold sun dome and 12 floating sparkles.
     { const cx=sr.x,cz=sr.z;
       cy(cx,.03,cz,12.7,12.95,.12,30,'#2b1f56',gl(.12));
       cy(cx,.1,cz,8.5,8.7,.08,26,'#3a2a74',gl(.18));
       cy(cx,.14,cz,4.4,4.55,.07,20,'#4a3488',gl(.24));
       const cg=G.group(p,cx*K,.17*K,cz*K);acRing(cg,12.45,.15,cyanN,.82,'y',36);acRing(cg,6.7,.13,pinkN,.84,'y',30);
       for(let k=0;k<32;k++){const a=k*TAU2/32,r0=6.9,r1=[12.2,10.2,8.9,10.2][k%4];tb([cx+Math.cos(a)*r0,.16,cz+Math.sin(a)*r0],[cx+Math.cos(a)*r1,.16,cz+Math.sin(a)*r1],.1,k%2?lilacN:gold,gl(.8));}
       bl(cx,.15,cz,1.75,.42,1.75,gold,14,6,gl(.85));bl(cx,.33,cz,.9,.36,.9,goldL,10,5,gl(.95));
       for(let k=0;k<12;k++){const a=k*TAU2/12+.26,r=k%2?8.0:9.4,by=2.6+.5*Math.sin(k*1.9),pg=G.group(p,(cx+Math.cos(a)*r)*K,by*K,(cz+Math.sin(a)*r)*K);pg.dynamic=true;G.ball(pg,0,0,0,.27*K,.3*K,.27*K,k%3===0?'#ffd3ec':k%3===1?goldL:cyanN,7,4,gl(.94));dyn.lanterns.push({g:pg,baseY:by*K,phase:k*.8,amp:.5});}
     }
     // Eight halo ring lamps around the Sky Circle: a slender pole, a cross arm along z and three pearl globes each.
     AC.ringLamps.forEach((l,k)=>{
       G.light?.(p,l.x*K,4.55*K,l.z*K,["#fff0c2","#ffd0e4","#a9f1f4"][k%3],8*K,1.35);
       cy(l.x,2.05,l.z,.15,.24,4.1,6,'#6f608c');cy(l.x,4.12,l.z,.34,.2,.2,8,'#e6ecfa',{texture:'metal',glow:.4});
       tb([l.x,4.18,l.z-2.3],[l.x,4.18,l.z+2.3],.07,'#6f608c');
       const tg=G.group(p,l.x*K,4.55*K,l.z*K);tg.dynamic=true;G.ball(tg,0,0,0,.46*K,.5*K,.46*K,['#fff0c2','#ffd0e4','#a9f1f4'][k%3],9,6,gl(.93));dyn.lanterns.push({g:tg,baseY:4.55*K,phase:k*1.1,amp:.14});
       for(const sgn of [-1,1]){const eg=G.group(p,l.x*K,3.62*K,(l.z+sgn*2.3)*K);eg.dynamic=true;G.ball(eg,0,0,0,.26*K,.26*K,.26*K,k%2?'#ffd0e4':'#c9fbff',7,4,gl(.92));dyn.lanterns.push({g:eg,baseY:3.62*K,phase:k*1.1+sgn*.5,amp:.14});}
     });
     // Seraph at the heart of the Sky Circle: stepped plinth, four-segment octagonal spire, twin wings and upright halo.
     {
       const cx=sr.x,cz=sr.z,sp=sr.plinth;
       cy(cx,.18,cz,sp,sp+.12,.36,28,'#d9c6f2',{texture:'tile',repeat:[12,1],glow:.2});
       cy(cx,.5,cz,sp-.8,sp-.7,.28,24,'#c9b6ff',gl(.3));
       cy(cx,.78,cz,sp-1.6,sp-1.5,.26,24,'#bfe9ee',gl(.34));
       cy(cx,.9,cz,2.9,3.1,.12,20,'#e8eefc',{texture:'metal',glow:.5});
       const segs=[[.9,1.9,12.4,1.7,'#f2d6e8'],[12.4,1.7,22.9,1.45,'#d7c7ff'],[22.9,1.45,32.4,1.15,'#bfe9ee'],[32.4,1.15,39.8,.5,'#f7e2ba']];
       for(const [y0,r0,y1,r1,col] of segs)cy(cx,(y0+y1)/2,cz,r1,r0,y1-y0,8,col,{texture:'tile',repeat:[3,Math.max(2,Math.round((y1-y0)/2.4))],glow:.16});
       for(const [y,r] of [[.98,1.93],[12.4,1.82],[22.9,1.57],[32.4,1.27]])cy(cx,y,cz,r+.08,r+.1,.55,8,'#e8eefc',{texture:'metal',glow:.46});
       // Lit windows on the four cardinal faces of the spire.
       const radAt=y=>{for(const [y0,r0,y1,r1] of segs)if(y<=y1)return r0+(r1-r0)*(y-y0)/(y1-y0);return .5;};
       for(const [y0,y1] of [[3,9.5],[14,20.5],[24.2,30.4],[34,37.6]]){
         const n=Math.max(2,Math.round((y1-y0)/2.6));
         for(let k=0;k<n;k++){const y=y0+(k+.5)*(y1-y0)/n,r=radAt(y),col=winCols[(k+Math.round(y))%4];
           bx(cx,y,cz+r-.03,.56,1.5,.22,col,gl(.86));bx(cx,y,cz-r+.03,.56,1.5,.22,col,gl(.86));bx(cx+r-.03,y,cz,.22,1.5,.56,col,gl(.86));bx(cx-r+.03,y,cz,.22,1.5,.56,col,gl(.86));}
       }
       // Pink and cyan neon seams that follow the taper on the south corners.
       for(const sgn of [-1,1]){tb([cx+sgn*(radAt(1.2)+.05),1.2,cz+.32],[cx+sgn*(radAt(39.4)+.05),39.4,cz+.18],.085,sgn<0?pinkN:cyanN,gl(.86));tb([cx+sgn*.3,1.2,cz+radAt(1.2)+.05],[cx+sgn*.14,39.4,cz+radAt(39.4)+.05],.07,sgn<0?cyanN:pinkN,gl(.8));}
       bl(cx,.92,cz,2.2,.28,2.2,'#fff0c2',12,5,gl(.88));
       // Gold ball crown at the top of the spire.
       bl(cx,40.05,cz,.72,.72,.72,'#ffe2a2',10,6,gl(.94));bl(cx,40.62,cz,.26,.26,.26,goldL,7,4,gl(.97));
       // Twin eight-feather wings at the shoulders of the spire (y 15.6).
       const wAng=[80,70,60,50,40,30,20,10],wLen=[5.4,7.0,8.2,9.2,9.8,9.4,8.2,6.0],wCols=['#fff8ea','#ffeccf','#ffe0c8','#f7d9f0'];
       for(const side of [-1,1]){const rx=cx+side*1.1;acWing(rx,15.6,cz+.35,side,wAng,wLen,wCols,.26,.3);bl(rx,15.9,cz+.35,.5,.5,.42,goldL,8,5,gl(.92));}
       // Upright halo behind the spire at y 33.6, radius 7.4: gold ring, hot inner ring, thin pink outer ring and four orbiting pearls; it leans back .16 rad.
       const g=G.group(p,cx*K,sr.haloY*K,cz*K);g.dynamic=true;const s=G.group(g,0,0,0);s.dynamic=true;
       acRing(g,sr.haloR,.3,gold,.92,'z',40);acRing(g,sr.haloR-.7,.11,goldL,.97,'z',40);acRing(g,sr.haloR+.72,.08,pinkN,.86,'z',40);
       for(let k=0;k<4;k++){const a=k*Math.PI/2+.35,pg=G.group(s,Math.cos(a)*sr.haloR*K,Math.sin(a)*sr.haloR*K,.12*K);pg.dynamic=true;G.ball(pg,0,0,0,.46*K,.42*K,.4*K,k%2?goldL:'#ffd3ec',8,5,gl(.95));dyn.lanterns.push({g:pg,baseY:.12*K,phase:k*1.4,amp:.16});}
       dyn.halos.push({g,s,base:0,tilt:.16,spin:.42,axis:'z'});
     }
     // Four Sky Circle benches (static, matching nacreColliders).
     AC.benches.forEach(([cx,cz,w,d],bi)=>{
       const alongX=w>=d,back=alongX?(cz<sr.z?-1:1):(cx<sr.x?-1:1),pc=bi%2?goldL:'#ffd3ec';
       bx(cx,.5,cz,w,.14,d,'#f7cdea',gl(.34));
       bx(cx,.27,cz,w-.5,.14,d-.3,'#e6ecfa',{texture:'metal',glow:.3});
       for(const s1 of [-1,1]){if(alongX)bx(cx+s1*(w/2-.35),.2,cz,.16,.4,d-.24,'#e6ecfa',{texture:'metal',glow:.3});else bx(cx,.2,cz+s1*(d/2-.35),w-.24,.4,.16,'#e6ecfa',{texture:'metal',glow:.3});}
       if(alongX)bx(cx,.84,cz+back*(d/2-.06),w,.56,.13,'#ffe2a8',gl(.44));else bx(cx+back*(w/2-.06),.84,cz,.13,.56,d,'#ffe2a8',gl(.44));
       for(const s1 of [-1,1])bl(alongX?cx+s1*(w/2-.3):cx+back*(w/2-.06),1.18,alongX?cz+back*(d/2-.06):cz+s1*(d/2-.3),.17,.17,.17,pc,6,4,gl(.92));
     });
     // Balustrades: posts every 6 units with pearl caps, a gold top tube and a lilac mid tube along both side edges (x ±111.25).
     // Nacre Promenade build 1 (28 Dec 2026): the north edge (z 431.25) is open now; the
     // slab meets the East Extension and the forecourt at grade, and the Grand Stair climbs north.
     // Promenade entrance (31 Dec 2026): the side rail at x +111.25 has an open gateway
     // centred under the NACRE PROMENADE / FREERIDE PIER arch (plan X 62), so a rider
     // leaves the promenade forecourt and enters the Freeride Pier bay without a fence.
     { const nr=AC.rails.north,PR=window.TuesdayPromenade;
       const gapC=PR&&PR.parkZ?PR.parkZ(62):323.05,gapH=8.1,g0=gapC-gapH,g1=gapC+gapH;
       for(const side of [-1,1]){const rx=side*AC.rails.side,open=side>0;
         for(let z=306;z<=430.5;z+=6.2){if(open&&z>g0&&z<g1)continue;bx(rx,1.0,z,.32,2.0,.32,'#dff2f6',{texture:'tile',repeat:[1,1],glow:.2});bl(rx,2.12,z,.27,.27,.27,goldL,7,4,gl(.9));}
         if(open){
           tb([rx,1.96,304.5],[rx,1.96,g0],.15,gold,gl(.8));tb([rx,1.08,304.5],[rx,1.08,g0],.085,lilacN,gl(.66));
           tb([rx,1.96,g1],[rx,1.96,nr],.15,gold,gl(.8));tb([rx,1.08,g1],[rx,1.08,nr],.085,lilacN,gl(.66));
           for(const gz of [g0,g1]){bx(rx,1.0,gz,.42,2.15,.42,'#f7d7ea',{texture:'tile',repeat:[1,1],glow:.22});bl(rx,2.2,gz,.34,.34,.34,goldL,8,5,gl(.92));}
         }else{tb([rx,1.96,304.5],[rx,1.96,nr],.15,gold,gl(.8));tb([rx,1.08,304.5],[rx,1.08,nr],.085,lilacN,gl(.66));}
         bx(rx,1.0,nr,.42,2.15,.42,'#f7d7ea',{texture:'tile',repeat:[1,1],glow:.22});bl(rx,2.2,nr,.34,.34,.34,goldL,8,5,gl(.92));
       }
     }
     // Pastel plot grid on the east half: 12-unit cells from x -12 to 108 and z 308 to 428.
     for(let x=-12;x<=108;x+=12)tb([x,.045,308],[x,.045,428],.04,'#b9a5ff',gl(.34));
     for(let z=308;z<=428;z+=12)tb([-12,.045,z],[108,.045,z],.04,'#b9a5ff',gl(.34));
     // North sea strip: the water meets the slab and closes the sea from park
     // z 375 to 520. Top y -0.6233 park = the Freeride room sea top (-0.935
     // build units / the 1.5 wrapper), so both seas share one level and the
     // moved horizon blocks sit over the water as they did over the old sea.
     bx(0,-0.8553,447.5,928,.464,145,'#555680',{texture:'water',repeat:[40,16],glow:.12});
   }
   // --- More pastel palms: park corners, apartment front and the city avenue ---
   for(const [x,z,h,lean,seed] of H.palms)palm(x,z,h,lean,seed);
   function animate(t,still,mood){
     if(typeof G.paintArt==='function'){
       // The Nacre Heights gate, the 5x Moon Basin Apartments rooftop board and the
       // ANGEL CITY arch share one calm billboard design, loop and marquee speed, so
       // all repaint together.
       if(still){if(dyn.hgStill!==true){dyn.hgStill=true;G.paintArt('nacre-heights-gate',0,true);G.paintArt('moon-basin-apartments',0,true);G.paintArt('angel-city-arch',0,true);}}
       else{dyn.hgStill=false;if(t-dyn.hgLast>=1/14){dyn.hgLast=t;G.paintArt('nacre-heights-gate',t,false);G.paintArt('moon-basin-apartments',t,false);G.paintArt('angel-city-arch',t,false);}}
       // Moon Basin Apartments wall TV (25 Dec 2026): the NOW PLAYING screen on the
       // south wall repaints at 14 Hz, and at once when the park radio station or
       // the station art images change (so a held reduced-motion frame switches too).
       const tvRev=(typeof window!=='undefined'&&window.NacreSignArt&&typeof window.NacreSignArt.tvRev==='function')?window.NacreSignArt.tvRev():0;
       const changed=radioStation!==dyn.mbTvStation;
       dyn.mbTvStation=radioStation;
       if(still){if(dyn.mbTvStill!==true||changed||dyn.mbTvRev!==tvRev){dyn.mbTvStill=true;dyn.mbTvRev=tvRev;G.paintArt('moon-basin-tv',0,true);}}
       else{dyn.mbTvStill=false;if(changed||dyn.mbTvRev!==tvRev||t-dyn.mbTvLast>=1/14){dyn.mbTvLast=t;dyn.mbTvRev=tvRev;G.paintArt('moon-basin-tv',t,false);}}
     }
     const m=mood||{grow:1,swirl:0,hue:0},hue=m.hue||0;
     dyn.lanterns.forEach((d,i)=>{const g=d.g;if(still){g.p[1]=d.baseY;g.s=[1,1,1];return;}g.p[1]=d.baseY+d.amp*K*Math.sin(t*1.7+d.phase);const sc=1+.08*Math.sin(t*2.2+d.phase);g.s=[sc,sc,sc];});
     dyn.beacons.forEach((d,i)=>{const g=d.g;if(still){g.p[1]=d.baseY;g.s=[1,1,1];return;}g.p[1]=d.baseY+d.amp*K*Math.sin(t*1.15+i*1.7);const sc=1+.12*Math.sin(t*1.9+i*1.3);g.s=[sc,sc,sc];});
     // Angel City halos (27 Dec 2026): flat halos ('y') turn like spinning crowns and
     // their pearls orbit the other way; the upright Seraph halo ('z') turns in its
     // own plane. Reduced motion holds each halo at its tilt and base angle.
     dyn.halos.forEach(d=>{const g=d.g,s=d.s;if(still){g.r[0]=d.tilt;g.r[1]=d.base;s.r[1]=0;s.r[2]=0;return;}
       if(d.axis==='z'){g.r[0]=d.tilt;g.r[1]=d.base;s.r[2]=t*d.spin;}
       else{g.r[0]=d.tilt;g.r[1]=d.base+t*d.spin;s.r[1]=-t*(d.spin*1.7+.35);}});
   }
   return {dyn,animate,palms:dyn.palms,apartment:H.apartments,towers:H.towers.length,halos:dyn.halos.length};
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
   const dyn={rings:[],beacons:[],bars:[],clouds:[],halos:[],dishes:[],cubes:[],dolphins:[],splashes:[],murals:[],towers:[],palms:0,tvLast:-100,tvStill:false,mgLast:-100,mgStill:false,slLast:-100,slStill:false,slRev:-1,ncRev:-1};
   const winCols=['#9ff4ff','#ffb3e2','#ffeaa6','#c9b8ff'],palA=[{body:'#f2c8db',trim:'#a9f1f4',neon:'#ffb3e2',cream:'#ffe2a8'},{body:'#d7c7ff',trim:'#ffe7b2',neon:'#a9f1f4',cream:'#ffc8e0'},{body:'#bfe9e5',trim:'#ffc8e0',neon:'#ffe9a8',cream:'#d5b8ff'},{body:'#f7d6b8',trim:'#c9b6ff',neon:'#ffb3de',cream:'#a9f1f4'}];
   const addBeacon=(x,y,z,color,phase,amp=.16,size=.36)=>{const gx=x*K,gy=y*K,gz=z*K,g=G.group(p,gx,gy,gz);g.dynamic=true;g.tint=[1,1,1];qb(g,0,0,0,size,size,size,color,8,5,gl(.9));dyn.beacons.push({g,bx:gx,by:gy,bz:gz,phase,amp});return g;};
   // --- Secret rooms inside the four magnet wall towers ---------------------
   // The freeride camera sits about 13 park units behind and 8 above the board,
   // so a wall climb can swing the lens through the solid tower shell. Instead
   // of an empty tile box, the inside of every Dream District climb tower is a
   // finished little room to find: lining walls, floor and ceiling, furniture,
   // props and glowing signs along the whole length. It is inner decor only:
   // the outer shell, roofs, wall physics and colliders do not change, and no
   // tile-textured box or painted billboard plane is added.
   const towerInterior=(cl,w,bld,pal)=>{
     const S=w.side||1,bx0=bld.x0,bx1=bld.x1,bz0=bld.z0,bz1=bld.z1,h=bld.top;
     const fx=S>0?bx0+S*.18:bx1+S*.18,bk=S>0?bx1-S*.18:bx0-S*.18,faceRot=S>0?Math.PI/2:-Math.PI/2,backRot=-faceRot;
     const mx=(bx0+bx1)/2,cz=(bz0+bz1)/2,F=3.18,CEIL=h-1.04,za=bz0+.18,zb=bz1-.18,LW=bx1-bx0,LD=bz1-bz0;
     const look={
       'signal-spire':{wall:'#3a2a72',floor:'#2b1f56',ceil:'#241a48',base:'#ff7ac8',trim:'#8fe9ff',low:'#3a2a66',shade:'#4a3890'},
       'pirate-tv':{wall:'#27335a',floor:'#1c2744',ceil:'#161f38',base:'#ffb3e2',trim:'#8fe9ff',low:'#27335a',shade:'#33437a'},
       'slush-house':{wall:'#bdf3e0',floor:'#ffe6f2',ceil:'#d8f7ef',base:'#ff8ce0',trim:'#8fe6ff',low:'#ffd3ea',shade:'#fff0f6'},
       'dream-relay':{wall:'#3a2a72',floor:'#2b1f56',ceil:'#241a48',base:'#ffe6a8',trim:'#c9a6ff',low:'#3a2a66',shade:'#4a3890'}
     }[cl.id];
     if(!look)return;
     // Shell: wall linings, upper floor over the lobby band, ceiling under the roof trim.
     const wallH=CEIL+.12-.05,wallY=(.05+CEIL+.12)/2;
     bx(mx,wallY,bz0+.10,LW,wallH,.16,look.wall,gl(.1));
     bx(mx,wallY,bz1-.10,LW,wallH,.16,look.wall,gl(.1));
     bx(bx0+.10,wallY,cz,.16,wallH,LD,look.wall,gl(.1));
     bx(bx1-.10,wallY,cz,.16,wallH,LD,look.wall,gl(.1));
     bx(mx,3.12,cz,LW-.30,.12,LD-.30,look.floor,gl(.14));
     bx(mx,.10,cz,LW-.30,.10,LD-.30,look.low,gl(.06));
     bx(mx,h-.98,cz,LW-.34,.12,LD-.34,look.ceil,gl(.16));
     for(const d of [1,-1]){const wx=d>0?fx+S*.03:bk-S*.03;bx(wx,F+.36,cz,.06,.72,LD-.40,look.base,gl(.34));bx(wx,CEIL-.34,cz,.06,.14,LD-.40,look.trim,gl(.86));}
     // Room-local helpers: dx is the distance into the room from a wall.
     const bxr=(dx,y,z,wd,ht,dd,c,o)=>bx(fx+S*dx,y,z,wd,ht,dd,c,o);
     const bkr=(dx,y,z,wd,ht,dd,c,o)=>bx(bk-S*dx,y,z,wd,ht,dd,c,o);
     const cyr=(dx,y,z,rt,rb,hh,sides,c,o)=>cy(fx+S*dx,y,z,rt,rb,hh,sides,c,o);
     const blr=(dx,y,z,rx,ry,rz,c,sides,rings,o)=>bl(fx+S*dx,y,z,rx,ry,rz,c,sides,rings,o);
     const cyb=(dx,y,z,rt,rb,hh,sides,c,o)=>cy(bk-S*dx,y,z,rt,rb,hh,sides,c,o);
     const sgn=(x,y,z,wd,ht,text,bg,fg,o,rot)=>{const n=sg(x,y,z,wd,ht,text,bg,fg,o);if(n)n.r[1]=rot;return n;};
     const fs=(z,y,wd,ht,text,bg,fg,o)=>sgn(fx+S*.10,y,z,wd,ht,text,bg,fg,o,faceRot);
     const ez=(z,y,wd,ht,text,bg,fg,o)=>sgn(mx,y,z,wd,ht,text,bg,fg,o,z<cz?0:Math.PI);
     const hang=(x,y,z,r,col)=>{tb([x,CEIL,z],[x,y+.42,z],.035,'#6f608c',gl(.1));cy(x,y,z,r,r*.78,.44,10,col,gl(.42));bl(x,y-.36,z,r*.36,r*.4,r*.36,'#fff0c2',7,4,gl(.9));};
     if(cl.id==='signal-spire'){
       // A) Transmitter coil (z -118)
       bxr(1.7,4.0,-118,2.6,1.6,2.6,look.shade,gl(.2));
       bxr(1.7,4.82,-118,2.8,.14,2.8,pal.cream,gl(.4));
       cyr(1.7,8.9,-118,.42,.72,8.2,10,'#c9b6ff',gl(.3));
       for(let i=0;i<3;i++)cyr(1.7,6.6+i*2.1,-118,1.9+i*.3,1.6+i*.25,.34,12,['#ff7ac8','#8fe9ff','#ffe2a8'][i],gl(.78));
       blr(1.7,13.5,-118,.66,.66,.66,'#fff0c2',8,5,gl(.92));
       for(let i=0;i<6;i++){const a=i*TAU2/6;tb([fx+S*1.7,13.5,-118],[fx+S*1.7+Math.cos(a)*1.2,14.1+Math.sin(i*1.7)*.2,-118+Math.sin(a)*1.2],.05,i%2?'#8fe9ff':'#ffb3e2',gl(.9));}
       fs(-118,15.6,9.0,2.2,'TRANSMITTER\nDO NOT TOUCH','#2a2244','#ffb3e2',{glow:.9});
       // B) On-air radio booth with the sleeping station cat (z -106)
       bxr(.95,4.35,-106,1.4,1.0,9.2,look.shade,gl(.16));
       bxr(.95,4.92,-106,1.7,.14,9.6,pal.cream,gl(.4));
       bxr(1.66,4.15,-106,.08,.2,8.6,'#ff7ac8',gl(.88));
       for(let i=0;i<3;i++){const z=-108.6+i*2.6;bxr(.85,5.75,z,1.0,.95,1.5,'#1b1036',gl(.1));bxr(1.36,5.78,z,.06,.62,.95,['#8fe9ff','#ffb3e2','#ffe2a8'][i],gl(.88));}
       cyr(1.28,5.6,-103.4,.07,.09,.6,6,'#6f608c',gl(.2));blr(1.28,6.2,-103.4,.26,.32,.26,'#c9b6ff',7,4,gl(.5));
       cyr(1.35,5.14,-101.6,.2,.17,.4,8,'#ffe2a8',gl(.5));
       blr(.9,5.3,-110.9,.42,.3,.62,'#ffd0a0',8,5,gl(.22));blr(.98,5.52,-110.45,.3,.28,.28,'#ffd0a0',8,5,gl(.22));
       bxr(.9,5.78,-110.52,.1,.16,.1,'#ffd0a0',gl(.2));bxr(1.02,5.78,-110.38,.1,.16,.1,'#ffd0a0',gl(.2));
       tb([fx+S*.66,5.24,-111.4],[fx+S*.5,5.42,-110.7],.07,'#ffd0a0',gl(.18));
       sgn(fx+S*.3,7.1,-110.7,1.9,.8,'z Z z','#2a2244','#ffe2a8',{glow:.85},faceRot);
       bxr(2.45,4.52,-105,1.0,.18,1.1,'#ff7ac8',gl(.32));bxr(2.9,5.35,-105,.16,1.5,1.1,'#ff7ac8',gl(.32));
       cyr(2.45,4.0,-105,.1,.14,.8,6,'#6f608c',gl(.2));cyr(2.45,3.46,-105,.5,.56,.12,8,look.shade,gl(.2));
       fs(-106,13.0,15.4,3.6,'SIGNALWAVE 88.8 FM\nPIRATE RADIO · ON AIR','#2a2244','#ff7ac8',{glow:.92});
       sgn(fx+S*.14,9.6,-110.6,4.2,1.5,'ON AIR','#5a0e2e','#ffe2e8',{glow:.95},faceRot);
       // C) Mixtape vault shelf and a big vinyl disc (z -94)
       bkr(.35,8.3,-94,.7,9.8,11.0,look.shade,gl(.14));
       for(let r=0;r<5;r++){bkr(.98,4.0+r*2.2,-94,.55,.14,10.6,pal.cream,gl(.4));for(let c=0;c<6;c++)bkr(1.05,4.75+r*2.2,-98.4+c*1.76,.5,1.25,.3,['#ff7ac8','#8fe9ff','#ffe2a8','#c9b6ff','#a9f4d4','#ffb3de'][(r+c*2)%6],gl(.44));}
       const d1=cyr(.34,11.0,-94,2.6,2.6,.12,18,'#1b1036',gl(.16));d1.r=[0,0,Math.PI/2];
       const d2=cyr(.42,11.0,-94,.95,.95,.14,14,'#ff7ac8',gl(.8));d2.r=[0,0,Math.PI/2];
       fs(-94,14.9,9.6,1.6,'MIXTAPE VAULT · 88.8','#2a2244','#8fe9ff',{glow:.88});
       // D) DJ nap corner (z -82)
       bxr(1.05,3.7,-82,1.9,.5,6.6,look.shade,gl(.14));
       bxr(1.05,4.1,-82,1.75,.44,6.2,'#ffb3e2',gl(.3));
       bxr(1.05,4.45,-84.5,1.25,.3,1.4,'#fff0c2',gl(.42));
       bxr(1.05,4.38,-80.6,1.8,.22,3.6,'#8fe9ff',gl(.34));
       cyr(2.7,4.02,-85.4,.22,.3,.9,8,look.shade,gl(.2));blr(2.7,4.92,-85.4,.34,.7,.34,'#ff7ac8',8,5,gl(.8));cyr(2.7,5.72,-85.4,.14,.22,.5,8,look.shade,gl(.2));
       fs(-82,11.8,10.6,2.2,'NO SLEEP TILL SEND-OFF\nRADIO OR BUST','#2a2244','#ffe2a8',{glow:.9});
       hang(mx,12.9,-86.2,.8,'#ff7ac8');hang(mx,12.9,-78.4,.8,'#8fe9ff');
       // E) Giant retro radio, boombox and a stack of tapes (z -70 to -60)
       bxr(1.35,5.2,-70,1.8,3.0,5.2,'#ffb3e2',gl(.3));
       bxr(2.27,5.95,-70,.08,.8,3.0,'#ffe2a8',gl(.82));
       blr(2.32,5.3,-71.2,.22,.22,.22,'#2a2244',7,4,gl(.3));blr(2.32,5.3,-68.8,.22,.22,.22,'#2a2244',7,4,gl(.3));
       tb([fx+S*1.35,6.7,-71.6],[fx+S*1.35,10.6,-73.0],.07,'#c9b6ff',gl(.6));blr(1.35,10.75,-73.05,.2,.2,.2,'#fff0c2',7,4,gl(.9));
       fs(-70,12.8,12.4,3.2,'KEEP THE SIGNAL ALIVE\nREQUEST LINE 88.8','#2a2244','#ff7ac8',{glow:.9});
       bkr(1.3,4.5,-65.5,1.6,1.8,4.4,look.shade,gl(.2));
       for(const dz of [-1.15,1.15]){const sp=cyb(2.14,4.7,-65.5+dz,.62,.62,.12,12,'#1b1036',gl(.1));sp.r=[0,0,Math.PI/2];}
       bkr(2.12,4.85,-65.5,.08,.42,1.5,'#8fe9ff',gl(.86));
       tb([bk-S*1.3,5.45,-67.2],[bk-S*1.3,5.45,-63.8],.09,'#c9b6ff',gl(.4));
       for(let i=0;i<4;i++)bkr(1.5,3.5+i*.42,-60.2,1.3,.38,2.15,['#ff7ac8','#8fe9ff','#ffe2a8','#c9b6ff'][i],gl(.42));
       // F) Coffee counter and mug shelf (z -58)
       bxr(1.0,4.2,-58,1.6,1.0,8.0,look.shade,gl(.14));bxr(1.0,4.78,-58,1.9,.14,8.4,pal.cream,gl(.4));
       bxr(1.0,5.55,-60.6,1.0,1.3,1.5,'#2a2244',gl(.2));bxr(1.53,5.6,-60.6,.06,.7,1.0,'#8fe9ff',gl(.86));
       bkr(.62,6.1,-58,.8,.14,8.2,pal.cream,gl(.4));
       for(let i=0;i<5;i++)cyb(.72,6.5,-61.3+i*1.65,.23,.2,.42,8,['#ff7ac8','#8fe9ff','#ffe2a8','#c9b6ff','#a9f4d4'][i],gl(.6));
       fs(-58,12.4,9.6,2.2,'COFFEE = SIGNAL\nFUEL THE FREQUENCY','#2a2244','#ffe2a8',{glow:.9});
       bx(104,8.2,-123.50,7.2,3.9,.16,look.shade,gl(.16));for(let i=0;i<3;i++)bx(101.2+i*1.6,9.6,-123.40,.7,.22,.06,['#8fe9ff','#ff7ac8','#ffe2a8'][i],gl(.9));
       ez(-123.40,13.1,7.2,2.0,'STUDIO B\nQUIET PLEASE · WE ARE LIVE','#2a2244','#8fe9ff',{glow:.9});
       ez(zb-.04,10.8,7.2,2.0,'NO ENTRY\n(RADIO PIRATES ONLY)','#2a2244','#ffb3e2',{glow:.9});
       hang(mx,13.4,-118,.7,'#8fe9ff');hang(mx,13.4,-94,.7,'#ff7ac8');hang(mx,13.4,-58,.7,'#ffe2a8');
     }else if(cl.id==='pirate-tv'){
       // A) News desk, studio camera and ON AIR lamp (z -32)
       bxr(1.15,4.2,-32,1.9,1.1,9.2,look.shade,gl(.16));bxr(1.15,4.84,-32,2.2,.14,9.6,pal.trim,gl(.4));
       bxr(2.14,4.3,-32,.08,.26,8.6,'#ffb3e2',gl(.88));
       for(let i=0;i<3;i++)bxr(1.1,4.96,-35.0+i*3.0,.7,.1,1.5,'#fff0f6',gl(.4));
       bxr(1.05,5.5,-34.3,.55,.7,.9,'#1b1036',gl(.1));bxr(1.33,5.5,-34.3,.05,.5,.62,'#8fe9ff',gl(.86));
       cyr(1.25,5.14,-29.9,.2,.17,.4,8,'#ffe7b2',gl(.5));cyr(1.25,5.14,-30.6,.2,.17,.4,8,'#ffb3e2',gl(.5));
       const tcx=fx+S*3.0,tcz=-26.5;
       for(let i=0;i<3;i++){const a=i*TAU2/3+.4;tb([tcx,5.3,tcz],[tcx+Math.cos(a)*.85,F+.06,tcz+Math.sin(a)*.85],.08,'#6f608c',gl(.2));}
       bx(tcx,5.75,tcz,1.1,.9,1.6,'#3a4a78',gl(.18));
       const camLens=cy(tcx,5.75,tcz-1.15,.36,.42,.8,10,'#0f1628',gl(.12));camLens.r=[Math.PI/2,0,0];
       bl(tcx,6.3,tcz+.95,.16,.16,.16,'#ff4f6a',6,4,gl(.95));
       fs(-32,12.6,15.4,3.6,'PIRATE TV 24H\nTHE BREAKWATER BROADCAST','#281f45','#e9dcff',{glow:.92});
       sgn(fx+S*.14,9.4,-30,4.0,1.4,'ON AIR','#5a0e2e','#ffe9f0',{glow:.95},faceRot);
       // B) CRT wall on the back wall and the PRINCESS poster (z -19, -12.6)
       for(let r=0;r<3;r++){bkr(.78,4.5+r*2.9,-19,1.2,.16,11.4,look.shade,gl(.2));for(let c=0;c<4;c++){const z=-23.6+c*3.1;bkr(.72,5.62+r*2.9,z,.9,1.8,2.6,'#0f1628',gl(.1));bkr(1.19,5.62+r*2.9,z,.08,1.32,2.0,['#8fe9ff','#ffb3e2','#ffe7b2','#c9b6ff'][(r+c*3)%4],gl(.86));}}
       fs(-19,13.0,13.4,3.2,'PLEASE STAND BY\nWE WILL BE RIGHT BACK','#281f45','#8fe9ff',{glow:.9});
       fs(-12.6,9.2,6.6,3.2,'PRINCESS\nLIVE ON PIRATE TV','#3a1a6a','#ff9ad9',{glow:.92});
       // C) Green room couch, popcorn and a little TV facing it (z -4)
       bxr(1.35,4.2,-4,2.0,.9,7.2,'#7a3f9a',gl(.2));
       bxr(.5,5.25,-4,.5,2.5,7.2,'#8f4fb0',gl(.2));
       for(const dz of [-3.45,3.45])bxr(1.35,4.95,-4+dz,2.0,1.5,.5,'#8f4fb0',gl(.2));
       for(let i=0;i<3;i++)bxr(1.35,4.72,-6.3+i*2.3,1.75,.26,2.0,['#ffb3e2','#ffe7b2','#a9f1f4'][i],gl(.36));
       cyr(3.9,F+.07,-4,3.2,3.2,.06,18,'#ffb3e2',gl(.22));
       cyr(1.5,4.76,-4,.5,.36,.5,10,'#fff0c6',gl(.4));
       for(let i=0;i<5;i++)blr(1.5+Math.cos(i*1.3)*.24,4.98+Math.sin(i*2.1)*.08,-4+Math.sin(i*1.3)*.24,.16,.14,.16,'#ffe9a8',6,4,gl(.7));
       bxr(4.3,4.5,-4,.5,2.2,3.0,'#0f1628',gl(.12));bxr(4.02,4.85,-4,.08,1.3,2.2,'#8fe9ff',gl(.86));bxr(4.3,3.32,-4,1.0,.24,1.8,look.shade,gl(.16));
       fs(-4,12.4,10.2,2.6,'QUIET ON SET\n(UNLESS IT IS FUNNY)','#281f45','#ffe7b2',{glow:.9});
       // D) Prop crates and the giant remote (z 9)
       bkr(1.55,4.3,9,1.9,2.2,2.1,'#3a4a78',gl(.18));bkr(1.55,5.45,9,2.0,.14,2.2,pal.trim,gl(.32));
       bkr(1.9,3.75,12.2,2.4,1.0,1.9,'#c9b6ff',gl(.26));
       bx(bk-S*3.7,3.58,9.2,2.0,.74,5.6,'#27335a',gl(.2));
       for(let c=0;c<6;c++)for(let rx=0;rx<2;rx++)bx(bk-S*3.7+(rx?.48:-.48),4.0,6.95+c*.84,.62,.14,.52,['#8fe9ff','#ffb3e2','#ffe7b2'][(c+rx)%3],gl(.7));
       bl(bk-S*3.7,4.06,11.6,.3,.16,.3,'#ff4f6a',8,5,gl(.9));
       fs(9,12.4,11.4,2.8,'LOST & FOUND\nPROPS · WIGS · ALIENS','#281f45','#ffe7b2',{glow:.88});
       // E) Master control racks, stool and the 24H neon (z 20)
       for(let i=0;i<3;i++){const z=17.5+i*2.5;bxr(.72,6.6,z,1.2,6.8,1.9,look.shade,gl(.16));for(let r=0;r<4;r++)for(let c=0;c<2;c++)bxr(1.34,4.4+r*1.5,z+(c?.45:-.45),.06,.3,.5,['#8fe9ff','#ffb3e2','#ffe7b2','#a9f4d4'][(r+c*2+i)%4],gl(.9));}
       bxr(2.4,4.5,19,.95,.18,1.05,'#ff9ad9',gl(.34));cyr(2.4,3.95,19,.1,.14,.9,6,'#6f608c',gl(.2));cyr(2.4,3.44,19,.52,.58,.12,8,look.shade,gl(.2));
       fs(20,13.2,8.4,2.8,'24H','#3a1a6a','#ffb3e2',{glow:.95});
       bx(104,9.2,31.94,7.9,3.0,.14,look.shade,gl(.16));
       ez(za+.04,10.6,7.2,2.0,'STUDIO A\nPIRATE TV 24H','#281f45','#e9dcff',{glow:.9});
       ez(zb-.04,10.6,7.2,2.0,'EXIT →\n(NOT REALLY)','#281f45','#8fe9ff',{glow:.9});
       hang(mx,12.4,-32,.75,'#ffb3e2');hang(mx,12.4,-19,.75,'#8fe9ff');hang(mx,12.4,-4,.75,'#ffe7b2');hang(mx,12.4,20,.75,'#ffb3e2');
     }else if(cl.id==='slush-house'){
       // A) Slushie bar with three machines and the giant mascot cup (z 23 to 28.5)
       bxr(1.05,4.2,23,1.8,1.0,10.4,'#ffd9ec',gl(.16));bxr(1.05,4.78,23,2.1,.14,10.8,'#fff0f6',gl(.32));
       for(let i=0;i<3;i++)bxr(1.97,4.15,20.5+i*2.5,.08,.2,2.0,['#ff7ac8','#ffb347','#63d6e8'][i],gl(.86));
       for(let i=0;i<3;i++){const z=20.3+i*2.7;cyr(1.0,5.62,z,.62,.52,1.1,10,['#ff9ad2','#ffc46b','#8fe6ff'][i],gl(.5));blr(1.0,6.28,z,.64,.46,.64,['#fff0f6','#fff1cf','#e6fbff'][i],8,5,gl(.46));cyr(1.0,6.64,z,.16,.2,.24,6,'#fff0f6',gl(.4));tb([fx+S*1.55,5.32,z],[fx+S*1.8,5.0,z],.07,'#c9b6ff',gl(.4));}
       for(let i=0;i<4;i++){cyr(1.05,5.08,25.3+i*.62,.17,.14,.42,8,['#ff9ad2','#ffc46b','#8fe6ff','#c9b6ff'][i],gl(.6));tb([fx+S*1.05,5.3,25.3+i*.62],[fx+S*1.18,6.0,25.3+i*.62],.045,'#fff0f6',gl(.6));}
       cy(mx+.5,4.62,28.5,1.2,.8,2.3,12,'#ffb3de',gl(.36));
       bl(mx+.5,6.02,28.5,1.22,.74,1.22,'#fff0f6',9,5,gl(.5));
       tb([mx+.5,6.4,28.5],[mx+.9,8.9,29.1],.17,'#63d6e8',gl(.6));
       bl(mx+.5,6.86,28.5,.3,.3,.3,'#ff4f8a',7,4,gl(.88));
       fs(23,12.6,13.6,3.2,'SLUSHWAVE MELT BAR\nPINK · ORANGE · MINT','#2a2244','#ff8ce0',{glow:.9});
       // B) Flamingo float, rubber ring and pool rings on the wall (z 34 to 39)
       const fdx=2.7;
       const pool=cyr(fdx,3.24,34.6,2.6,2.6,.08,18,'#8fe6ff',gl(.6));
       for(const dz of [-.16,.16])tb([fx+S*fdx,4.3,34.6+dz],[fx+S*fdx,3.3,34.6+dz],.05,'#ff9ad2',gl(.3));
       blr(fdx,5.0,34.6,.95,.8,1.25,'#ff9ad2',10,6,gl(.36));
       cyr(fdx,6.3,33.9,.32,.4,1.7,8,'#ff9ad2',gl(.36));
       blr(fdx,7.35,33.85,.5,.46,.56,'#ff9ad2',8,5,gl(.42));
       tb([fx+S*fdx,7.3,33.35],[fx+S*fdx,6.95,32.75],.16,'#2a2244',gl(.2));
       blr(fdx+.22,7.52,33.6,.1,.1,.1,'#2a2244',5,3,{});blr(fdx-.22,7.52,33.6,.1,.1,.1,'#2a2244',5,3,{});
       for(let k=0;k<10;k++){const a=k*TAU2/10;bl(fx+S*fdx+Math.cos(a)*1.25,3.72,39+Math.sin(a)*1.25,.45,.42,.45,k%2?'#fff1c2':'#8fe6ff',7,4,gl(.4));}
       for(const z of [31,39]){const a=cyr(.16,8.2,z,2.2,2.2,.08,18,'#fff0f6',gl(.42));a.r=[0,0,Math.PI/2];const b=cyr(.24,8.2,z,1.5,1.5,.08,16,'#ffc8e0',gl(.42));b.r=[0,0,Math.PI/2];const c=cyr(.32,8.2,z,.8,.8,.08,14,'#8fe6ff',gl(.5));c.r=[0,0,Math.PI/2];}
       fs(35,12.6,11.0,2.8,'NO DIVING\n(NO WATER EITHER)','#2a2244','#63d6e8',{glow:.9});
       // C) Two loungers, a side table and a striped parasol (z 47)
       for(const dz of [-1.7,1.7]){const z=47+dz;
         bxr(2.1,F+.82,z,1.5,.2,2.7,'#fff0f6',gl(.34));
         for(const lz of [-.95,.95])bxr(2.1,3.55,z+lz,1.2,.7,.12,'#ffd9ec',gl(.28));
         bxr(1.55,4.5,z,.22,.9,2.3,'#ffd9ec',gl(.34));bxr(1.42,5.15,z,.22,.7,2.3,'#ffd9ec',gl(.34));
       }
       cyr(2.1,3.75,47,.2,.32,1.1,8,'#ffd9ec',gl(.3));cyr(2.1,4.4,47,.65,.65,.12,10,'#fff0f6',gl(.36));
       cyr(2.1,4.72,47,.26,.2,.5,8,'#ff9ad2',gl(.6));tb([fx+S*2.1,4.94,47],[fx+S*2.24,5.7,47],.05,'#63d6e8',gl(.6));
       cyr(4.4,6.1,47,.09,.13,5.8,6,'#fff0f6',gl(.2));
       cyr(4.4,9.25,47,1.1,2.6,.5,12,'#ff8ce0',gl(.42));cyr(4.4,9.62,47,.5,1.4,.4,12,'#fff1c2',gl(.44));blr(4.4,9.88,47,.22,.22,.22,'#fff0f6',7,4,gl(.6));
       fs(47,12.4,10.4,2.6,'MELT GARDEN CAFE\nTAKE A SIP · STAY A WHILE','#2a2244','#ff8ce0',{glow:.9});
       // D) Popsicle chest and snowflakes on the wall (z 59)
       bxr(1.45,4.2,59,2.2,2.0,6.6,'#e9f7ff',gl(.26));bxr(1.45,5.26,59,2.3,.14,6.8,'#8fe6ff',gl(.6));
       for(let i=0;i<5;i++){const z=56.3+i*1.35;tb([fx+S*1.45,5.2,z],[fx+S*1.45,6.5,z],.07,'#fff1cf',gl(.3));bxr(1.45,6.82,z,.8,.8,.3,['#ff9ad2','#ffc46b','#8fe6ff','#c9b6ff','#a9f4d4'][i],gl(.56));}
       for(const [sz,sy] of [[55.4,9.4],[57.6,10.6],[60.4,10.6],[62.6,9.4]]){bxr(.06,sy,sz,.08,.12,.9,'#e9f7ff',gl(.6));bxr(.06,sy,sz,.08,.9,.12,'#e9f7ff',gl(.6));}
       fs(59,12.6,9.6,2.4,'BRAIN FREEZE CLUB\nMEMBERS ONLY','#2a2244','#63d6e8',{glow:.9});
       // E) Wet floor A-frame, mop and slush puddles (z 71)
       const af=fx+S*2.9;
       bx(af-.35,4.43,71,.14,2.5,2.0,'#ffe14f',gl(.44));bx(af+.35,4.43,71,.14,2.5,2.0,'#ffe14f',gl(.44));bx(af,5.72,71,.7,.12,2.0,'#ffd23f',gl(.4));
       sgn(af-.44,4.6,71,1.7,.7,'WET FLOOR','#3a2a10','#ffe14f',{glow:.9},-Math.PI/2);
       cy(af,3.75,73.9,.55,.45,.9,10,'#c9b6ff',gl(.4));tb([af,4.2,73.9],[af-.35,7.6,74.5],.06,'#fff0f6',gl(.3));bl(af-.35,7.72,74.52,.36,.3,.36,'#e9f7ff',8,5,gl(.4));
       for(let i=0;i<5;i++)bl(af-.9+Math.cos(i*1.9)*.9,3.26,72.3+i*.7,.9,.08,.65,'#8fe6ff',9,3,gl(.5));
       fs(71,12.6,11.4,2.8,'CAUTION: SLUSH ZONE\nWATCH YOUR STEP','#2a2244','#ffe14f',{glow:.9});
       // F) Cup pyramid and end wall plates (z 82)
       for(let i=0;i<3;i++)cyr(1.45,4.0,80.8+i*1.5,.62,.48,1.35,10,['#ff9ad2','#ffc46b','#8fe6ff'][i],gl(.46));
       for(let i=0;i<2;i++)cyr(1.45,5.32,81.55+i*1.5,.56,.44,1.2,10,['#8fe6ff','#c9b6ff'][i],gl(.46));
       cyr(1.45,6.55,82.3,.5,.4,1.1,10,'#fff0f6',gl(.5));
       fs(82,12.6,11.0,2.8,'SLUSH HOUSE\nSLUSHWAVE FOREVER','#2a2244','#ff8ce0',{glow:.9});
       ez(za+.04,10.8,9.6,2.6,'EMPLOYEES ONLY\n(SHHH · IT IS A SECRET)','#2a2244','#63d6e8',{glow:.9});
       ez(zb-.04,10.8,9.6,2.6,'EXIT →\nMIND THE PUDDLES','#2a2244','#ff8ce0',{glow:.9});
       hang(mx,12.8,23,.8,'#ff8ce0');hang(mx,12.8,35,.8,'#8fe6ff');hang(mx,12.8,47,.8,'#fff1c2');hang(mx,12.8,59,.8,'#ff8ce0');hang(mx,12.8,71,.8,'#c9b6ff');
       for(const [dz,dy] of [[29,14.6],[44,15.2],[64,14.4]]){bl(mx-1.1,dy,dz,.95,.5,1.35,'#fff0f6',8,5,gl(.34));bl(mx+.3,dy+.12,dz+.3,.7,.42,1.0,'#ffd9ec',8,5,gl(.34));}
     }else{
       // Dreampunk Relay: the dream sorting station.
       // A) Three dream pods with sleepers and Zzz signs (z 228.7 to 236.3)
       const podCols=['#ff9ad2','#c9a6ff','#8fe9ff'];
       for(let i=0;i<3;i++){const z=228.7+i*3.8;
         bxr(1.35,3.95,z,2.2,1.5,3.6,'#3c2c74',gl(.16));
         bxr(1.35,4.78,z,2.0,.4,3.4,'#fff0dc',gl(.32));
         bxr(1.35,5.06,z-1.15,1.6,.26,.9,'#fff7fb',gl(.42));
         blr(1.35,5.25,z-.95,.44,.42,.44,'#ffd0a8',8,5,gl(.26));
         blr(1.35,5.16,z+.35,.95,.5,1.25,podCols[i],9,5,gl(.32));
         bxr(.5,6.55,z,.26,4.2,3.8,'#2a1d55',gl(.12));
         bxr(1.2,8.76,z,2.5,.22,3.8,'#3c2c74',gl(.2));
         bxr(2.35,8.76,z,.1,.34,3.4,'#c9a6ff',gl(.8));
         sgn(fx+S*.32,9.7,z,1.9,.8,'z Z z','#241a48','#ffe6a8',{glow:.88},faceRot);
       }
       fs(232,13.2,15.4,3.6,'DREAMPUNK RELAY\nALL DREAMS FORWARDED · 24H','#1c1238','#ffb3de',{glow:.92});
       // B) The big dream switchboard, jacks and patch cables (z 245)
       bxr(.26,10.2,245,.44,7.0,15.6,'#3c2c74',gl(.14));
       const jackCols=['#ff9ad2','#8fe9ff','#ffe6a8','#c9a6ff','#a9f4d4'];
       for(let r=0;r<4;r++)for(let c=0;c<8;c++)blr(.56,7.7+r*1.4,238.4+c*1.9,.2,.2,.2,jackCols[(r+c*2)%5],5,3,gl(.86));
       for(let i=0;i<7;i++){const z0=238.4+((i*3)%8)*1.9,rr0=(i*2)%4,z1=238.4+((i*5+2)%8)*1.9,rr1=(i+1)%4;tb([fx+S*.62,7.7+rr0*1.4,z0],[fx+S*.62,7.7+rr1*1.4,z1],.06,jackCols[i%5],gl(.7));}
       bxr(2.2,4.2,245,1.6,1.0,14.0,'#3c2c74',gl(.14));bxr(2.2,4.78,245,1.9,.14,14.4,'#ffe6a8',gl(.4));
       for(let i=0;i<3;i++){const z=241+i*4;bxr(2.1,5.5,z,1.0,.85,2.2,'#1b1036',gl(.1));bxr(2.62,5.52,z,.06,.55,1.5,'#8fe9ff',gl(.88));}
       bxr(3.5,4.52,245,1.0,.18,1.1,'#c9a6ff',gl(.32));cyr(3.5,4.0,245,.1,.14,.8,6,'#6f608c',gl(.2));cyr(3.5,3.46,245,.5,.56,.12,8,'#3c2c74',gl(.2));
       fs(245,15.2,10.0,2.4,'DREAM LINE\nOPERATOR ON DUTY','#1c1238','#ffe6a8',{glow:.9});
       // C) Dream mail pigeonholes and a sorting cart (z 262)
       bkr(.5,9.6,262,.8,11.4,13.4,'#3c2c74',gl(.14));
       for(let r=0;r<4;r++){bkr(.95,4.2+r*2.7,262,.6,.14,12.8,'#ffe6a8',gl(.4));for(let c=0;c<5;c++)bkr(1.05,5.0+r*2.7,256.6+c*2.7,.6,.86,1.5,['#ff9ad2','#8fe9ff','#ffe6a8','#c9a6ff','#a9f4d4'][(r+c)%5],gl(.44));}
       bkr(2.6,4.2,262,1.8,.9,3.4,'#3c2c74',gl(.16));
       for(const dx of [-.7,.7])for(const dz of [-1.3,1.3])bl(bk-S*2.6+dx,3.44,262+dz,.26,.26,.26,'#241a48',6,4,gl(.1));
       tb([bk-S*2.6,5.1,260.3],[bk-S*2.6,6.5,259.6],.06,'#c9a6ff',gl(.4));tb([bk-S*2.6,5.1,263.7],[bk-S*2.6,6.5,264.4],.06,'#c9a6ff',gl(.4));
       bkr(2.6,5.7,262,1.2,.9,2.0,'#ffe6a8',gl(.32));
       fs(262,13.2,12.4,3.0,'DREAMS IN → DREAMS OUT\nSORTED WHILE YOU SLEEP','#1c1238','#c9a6ff',{glow:.9});
       // D) Nightcall lounge: sofa, phone table, hourglass and floor lamp (z 274)
       bxr(1.45,4.2,274,2.0,.9,8.4,'#5a3fa8',gl(.2));
       bxr(.55,5.35,274,.5,2.8,8.4,'#6b4cc0',gl(.2));
       for(const dz of [-4.0,4.0])bxr(1.45,5.0,274+dz,2.0,1.6,.5,'#6b4cc0',gl(.2));
       for(let i=0;i<3;i++)bxr(1.45,4.72,271.6+i*2.4,1.75,.26,2.1,['#ff9ad2','#ffe6a8','#8fe9ff'][i],gl(.36));
       bxr(3.3,4.25,274,1.6,.12,4.6,'#ffe6a8',gl(.4));for(const dx of [-.6,.6])for(const dz of [-1.9,1.9])cyr(3.3+dx,3.72,274+dz,.08,.1,.95,6,'#3c2c74',gl(.16));
       bxr(3.3,4.42,273.4,.7,.1,.9,'#ff9ad2',gl(.5));
       bxr(3.3,4.62,273.4,.6,.3,.7,'#241a48',gl(.2));tb([fx+S*3.3,4.78,273.0],[fx+S*3.3,4.78,273.8],.1,'#241a48',gl(.2));
       cyr(5.4,3.3,269.2,1.0,1.0,.2,12,'#ffe6a8',gl(.5));
       cyr(5.4,3.92,269.2,.3,.8,1.1,12,'#c9a6ff',gl(.3));
       cyr(5.4,4.98,269.2,.8,.3,1.1,12,'#c9a6ff',gl(.3));
       cyr(5.4,5.63,269.2,1.0,1.0,.2,12,'#ffe6a8',gl(.5));
       blr(5.4,3.82,269.2,.55,.22,.55,'#ffe6a8',8,4,gl(.7));blr(5.4,5.12,269.2,.42,.22,.42,'#ffe6a8',8,4,gl(.7));tb([fx+S*5.4,4.4,269.2],[fx+S*5.4,4.72,269.2],.05,'#ffe6a8',gl(.8));
       cyr(6.2,5.3,279.4,.07,.12,4.2,6,'#6f608c',gl(.2));blr(6.2,7.55,279.4,.42,.42,.42,'#fff0c2',8,5,gl(.9));
       fs(274,12.8,12.0,3.0,'NIGHTCALL LOUNGE\nPLEASE HOLD THE LINE','#1c1238','#ffb3de',{glow:.92});
       // E) Relay staff canteen: vending machine, table, cup and two stools (z 286)
       bkr(1.05,5.4,286,2.4,4.4,4.6,'#3c2c74',gl(.16));
       bkr(2.28,5.6,286,.08,3.0,3.6,'#ffd6ec',gl(.8));
       for(let r=0;r<3;r++)for(let c=0;c<4;c++)bkr(2.34,6.6-r*.9,284.8+c*.8,.06,.5,.5,['#ff9ad2','#8fe9ff','#ffe6a8','#a9f4d4'][(r+c)%4],gl(.9));
       bkr(2.3,4.0,286,.08,.5,1.2,'#8fe9ff',gl(.7));
       bx(101.5,4.25,286,3.2,.1,3.0,'#ffe6a8',gl(.4));cy(101.5,3.7,286,.2,.32,1.0,8,'#3c2c74',gl(.16));
       for(const dx of [-2.1,2.1])cy(101.5+dx,3.95,286,.4,.34,.9,8,'#c9a6ff',gl(.3));
       cy(101.5,4.6,285.6,.22,.18,.45,8,'#fff0f6',gl(.5));tb([101.5,4.82,285.6],[101.5,5.5,285.6],.05,'#ff9ad2',gl(.6));
       fs(286,12.6,10.4,2.6,'RELAY STAFF ONLY\n(AND LOST DREAMERS)','#1c1238','#ffe6a8',{glow:.9});
       // F) End wall plates, pendant lamps and hanging dream orbs
       ez(za+.04,10.8,12.0,3.0,'DREAM RELAY\nNO DAYDREAMING ON DUTY','#1c1238','#c9a6ff',{glow:.9});
       ez(zb-.04,10.8,13.0,3.2,'END OF THE LINE\n...OR IS IT?','#1c1238','#ffb3de',{glow:.9});
       hang(97,13.4,238,.85,'#ffb3de');hang(97,13.4,252,.85,'#8fe9ff');hang(97,13.4,268,.85,'#ffe6a8');hang(97,13.4,292,.85,'#c9a6ff');
       for(const [hx,hy,hz,hc] of [[94,14.4,240,'#ffb3de'],[100,15.0,256,'#c9a6ff'],[93,14.8,276,'#8fe9ff'],[101,14.2,294,'#ffe6a8']]){tb([hx,CEIL,hz],[hx,hy+.4,hz],.035,'#6f608c',gl(.1));bl(hx,hy,hz,.62,.62,.62,hc,8,5,gl(.72));}
     }
   };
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
     // Slush House billboard: the same Slushwave screen on its back face above the sky terrace.
     if(cl.id==='slush-house')bb(sx+side*.68,sy,sz,bbw,bbh,boardArt,rot-Math.PI);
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
       // The old PIRATE FM 88.8 plate is replaced by a live side screen that
       // mostly shows the NO SIGNAL AFTER 3AM cycle plus the Pirate TV Princess ad.
       bx(104,8.2,-123.78,6.8,3.6,.5,'#281f45',{texture:'tile',repeat:[2,2],glow:.1});
       bb(104,8.2,-124.06,6.4,3.2,'spire-channel-screen',Math.PI);
       tb([100.8,9.88,-124.1],[107.2,9.88,-124.1],.08,'#ffb3e2',gl(.86));tb([100.8,6.52,-124.1],[107.2,6.52,-124.1],.07,'#8fe6ff',gl(.84));
       tb([100.6,1.2,-124.2],[100.6,h+.9,-124.2],.07,pal.neon,gl(.82));
     }else if(cl.id==='pirate-tv'){
       bx(102.2,h+1.1,25.0,3.6,2.2,8.6,'#7d6c98',{texture:'tile',repeat:[2,2],glow:.16});
       bx(102.2,h+4.7,25.0,3.4,5.2,8.4,'#d9c8ff',{texture:'tile',repeat:[2,3],glow:.16});
       bx(100.54,h+4.7,25.0,.16,4.2,6.5,'#9ff4ff',gl(.85));
       for(let i=0;i<5;i++){const gb=G.group(p,100.34*K,(h+2.9+i*.82)*K,25*K);gb.dynamic=true;gb.tint=[1,1,1];qx(gb,0,0,0,.08,.5,4.8-Math.abs(i-2)*.9,['#ffb3e2','#ffe6a8','#b8f6d9','#a9ecff','#d5b8ff'][i],gl(.9));dyn.bars.push({g:gb,bx:100.34*K,by:(h+2.9+i*.82)*K,bz:25*K,phase:i*.7,amp:.3*K});}
       tb([101.2,h+7.3,23.2],[102.2,h+10.0,22.4],.09,'#ffe6a8',gl(.82));tb([103.0,h+7.3,26.8],[102.2,h+9.6,27.5],.09,'#ffb3e2',gl(.82));
       for(const kz of [21.6,28.4])bl(102.2,h+6.9,kz,.3,.3,.3,'#fff0c2',7,4,gl(.88));
       addBeacon(102.2,h+10.3,22.4,'#fff0c2',1.1,.18,.34);addBeacon(102.2,h+9.9,27.5,'#ffd0e4',2.0,.16,.3);
       bx(104,9.2,32.12,7.8,2.9,.3,'#1b1036',{texture:'tile',repeat:[2,2],glow:.1});
      bb(104,9.2,32.3,7.2,2.3,'pirate-tv-side-sign');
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
       // The same Slushwave wall screen on the north side of Slush House.
       bx(-102.1,10.2,88.22,11.0,5.6,.5,'#1b1036',{texture:'tile',repeat:[2,2],glow:.1});
       bb(-102.1,10.2,88.5,10,5,'slush-house-facade');
       tb([-107.1,12.75,88.55],[-97.1,12.75,88.55],.1,'#ff8ce0',gl(.86));tb([-107.1,7.65,88.55],[-97.1,7.65,88.55],.09,'#8fe6ff',gl(.84));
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
     towerInterior(cl,w,bld,pal);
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
     // EchoDDT notification (24 Dec 2026): the big phosphor hologram in front of
     // the CRT TV stack and the Skate Plex cover on its three light-blue screens.
     // The Signalwave boards above are untouched.
     if(window.EchoHolo&&G.neonPlane&&G.art)window.EchoHolo.mount(G,p,K);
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
     // and no support stands on the rideable hill. The bottom and side tubes are
     // the Sky Rail #bdf8e8 blue-green, where the Melt Garden sky bridge runs
     // across the bottom edge in the same colour.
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
     for(const zz of [hbz-17.4,hbz+17.4]){tb([hbx+.04,23.2,zz],[hbx+.04,40.8,zz],.14,'#bdf8e8',gl(.88));bl(hbx+.25,41.1,zz,.5,.5,.5,'#fff0c2',8,5,gl(.9));addBeacon(hbx+.2,41.15,zz,zz<hbz?'#63e9ff':'#ffd0e4',zz<hbz?.3:1.5,.2,.42);}
     tb([hbx+.04,40.85,hbz-17.4],[hbx+.04,40.85,hbz+17.4],.13,'#63e9ff',gl(.86));
     tb([hbx+.04,23.15,hbz-17.4],[hbx+.04,23.15,hbz+17.4],.12,'#bdf8e8',gl(.86));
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
     // Small DREAMPUNK plate on the kiosk roof. The small NIGHTCALL marquee that hung on the
     // kiosk front under the giant billboard (with its posts, cabinet, tubes and beacons) was
     // removed so the kiosk architecture stays visible.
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
   const PINK_RATE=.06,PINK_TINT=[2.1,.5,1.2],WHITE_TINT=[1,1,1],ROSE_TINT=[1.5,.62,.82];
   {
     // Faceted low-poly dolphin after the reference: slate back, pale belly,
     // swept dorsal fin, pectoral fins, swept V flukes, beak line and eye.
     // Every dolphin also carries the pastel pink body: the same low-poly mesh
     // recoloured facet by facet (deep rose back to blush belly, dark eye kept).
     // Both bodies are built once from one vertex list and only the active one
     // is drawn. The original pink dolphin stays too: a random leap can also
     // tint the slate body hot pink with PINK_TINT (see animate).
     const roseRamp=[[.94,.56,.72],[1,.77,.87],[1,.945,.965]];
     const roseHue=c=>{const l=c[0]*.3+c[1]*.59+c[2]*.11;if(l<.19)return c;const t=Math.min(1,(l-.19)/.7),a=t<.5?[roseRamp[0],roseRamp[1],t*2]:[roseRamp[1],roseRamp[2],t*2-1];return a[0].map((v,k)=>v+(a[1][k]-v)*a[2]);};
     const buildDolphin=()=>{
       const outer=G.group(p,0,0,0);outer.dynamic=true;outer.tint=[1,1,1];
       const pose=G.group(outer);pose.dynamic=true;
       const body=G.group(pose);body.dynamic=true;body.tint=[1,1,1];
       const roseBody=G.group(pose);roseBody.dynamic=true;roseBody.tint=[1,1,1];roseBody.visible=false;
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
       G.tri(roseBody,verts,'#ffffff',{vertexColors:cols.map(roseHue),glow:.17,texture:'plain'});
       return {outer,pose,body,roseBody,tris:verts.length/3};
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
       [-88,-420,45,26,11.0,1.18],[66,-330,155,30,9.4,1.12],[-56,-462,15,32,8.0,1.12],[48,-476,195,30,8.6,1.14],[-24,-506,10,34,9.5,1.15],
       // The 26th dolphin leaps off the Lido sand out over the shore. Any leap of
       // any of the 26 can show the pastel pink body or the hot pink tint (see
       // the hashes in animate).
       [-30,-498,185,28,9.5,1.15]
     ];
     sites.forEach(([x,z,deg,travel,apex,size],i)=>{
       const {outer,pose,body,roseBody,tris}=buildDolphin(),rad=deg*Math.PI/180,dx=Math.cos(rad),dz=Math.sin(rad);
       const landX=x+dx*travel,landZ=z+dz*travel,startY=C.terrain(x,z).height,landY=C.terrain(landX,landZ).height,peak=apex-(startY+landY)/2;
       const jumpDur=Math.min(2.15,1.32+peak*.032+travel*.008+hash(i,4,0)*.25);
       const cycle=25+hash(i,1,0)*19,jumps=[];let at=.3+hash(i,2,0)*4.6;
       while(at+jumpDur<cycle-.4){jumps.push(at);at+=jumpDur+2.4+hash(i,10+jumps.length,0)*5.2;}
       if(!jumps.length)jumps.push(0);
       const phase=hash(i,3,0)*cycle;
       const spIn={g:buildSplash(i,0),bx:x*K,by:startY*K+.03,bz:z*K,kind:'takeoff',size,d:null},
             spOut={g:buildSplash(i,1),bx:landX*K,by:landY*K+.03,bz:landZ*K,kind:'landing',size,d:null};
       const d={idx:i,x,z,dx,dz,travel,peak,apex,startY,landY,size,base:{x,z,dx,dz,travel,peak,apex,startY,landY,size},jumpDur,cycle,jumps,phase,leapKey:'',outer,pose,body,roseBody,tris,splashIn:spIn,splashOut:spOut,pink:false,tinted:false,u:null,stillPink:i===sites.length-1};
       spIn.d=spOut.d=d;dyn.splashes.push(spIn,spOut);dyn.dolphins.push(d);
     });
   }
   const poseDolphin=(d,u)=>{
     const a=Math.sin(Math.PI*u),pitch=Math.atan2(d.peak*Math.PI*Math.cos(Math.PI*u),d.travel),along=d.travel*u,side=Math.sin(Math.PI*u)*Math.cos(Math.PI*u)*1.6*d.size;
     const x=d.x+d.dx*along-d.dz*side,z=d.z+d.dz*along+d.dx*side,emerge=Math.min(1,Math.sin(Math.PI*u)*4+.12),sc=d.size*1.06*emerge,y=d.startY+(d.landY-d.startY)*u+d.peak*a;
     d.outer.p=[x*K,y*K,z*K];d.outer.r=[0,Math.atan2(-d.dx,-d.dz),0];d.outer.s=[sc,sc,sc];d.pose.r=[pitch,0,.06*Math.sin(u*Math.PI*2)];
   };
   // Every leap picks its own takeoff spot, heading, length, apex and size,
   // hashed from the dolphin, the cycle number and the leap number, so a dolphin
   // never repeats the same leap in the same place. A candidate must stay inside
   // the park and clear the terrain along its arc, or the dolphin falls back to
   // its base leap. The two splash groups move to the new takeoff and landing.
   const leapClear=(q)=>{const lx=q.x+q.dx*q.travel,lz=q.z+q.dz*q.travel;if(Math.abs(q.x)>C.bounds.x-.5||Math.abs(lx)>C.bounds.x-.5||q.z<C.bounds.z0+.5||q.z>C.bounds.z1-.5||lz<C.bounds.z0+.5||lz>C.bounds.z1-.5)return false;for(let u=.06;u<=.94;u+=.04){const along=q.travel*u,side=Math.sin(Math.PI*u)*Math.cos(Math.PI*u)*1.6*q.size,px=q.x+q.dx*along-q.dz*side,pz=q.z+q.dz*along+q.dx*side,y=q.startY+(q.landY-q.startY)*u+q.peak*Math.sin(Math.PI*u);if(y-C.terrain(px,pz).height<1.0)return false;}return true;};
   const leapAt=(d,cycIdx,j)=>{
     const key=d.idx+':'+cycIdx+':'+j;if(d.leapKey===key)return;d.leapKey=key;
     const b=d.base;
     for(let n=0;n<6;n++){
       const t=n===5?0:1/(1+n*.7);
       const h1=hash(d.idx*31+n*7,cycIdx*131+j*17,3)-.5,h2=hash(d.idx*13+n*5,cycIdx*211+j*29,5)-.5,h3=hash(d.idx*17+n*3,cycIdx*53+j*41,7)-.5,h4=hash(d.idx*23+n*11,cycIdx*71+j*13,9)-.5,h5=hash(d.idx*29+n*2,cycIdx*97+j*23,13)-.5,h6=hash(d.idx*37+n*13,cycIdx*43+j*37,17)-.5;
       const ang=Math.atan2(b.dz,b.dx)+h1*1.1*t,dx=Math.cos(ang),dz=Math.sin(ang),sh=h2*4.2*t,sd=h3*4.8*t,x=b.x+b.dx*sh-b.dz*sd,z=b.z+b.dz*sh+b.dx*sd,travel=b.travel*(1+h4*.34*t),apex=b.apex*(1+h5*.28*t),size=b.size*(1+h6*.18*t),landX=x+dx*travel,landZ=z+dz*travel,startY=C.terrain(x,z).height,landY=C.terrain(landX,landZ).height,peak=Math.max(apex-(startY+landY)/2,3.6);
       const q={x,z,dx,dz,travel,apex,size,startY,landY,peak};
       if(n===5||leapClear(q)){
         Object.assign(d,q);
         const a=d.splashIn,c=d.splashOut;a.bx=x*K;a.by=startY*K+.03;a.bz=z*K;c.bx=landX*K;c.by=landY*K+.03;c.bz=landZ*K;
         return;
       }
     }
   };
   function animate(t,still,mood){
     const m=mood||{grow:1,swirl:0,hue:0},open=clamp((m.grow??1)-1,0,1.4),hue=m.hue||0;
     // Pirate TV billboard, side sign and the two Signalwave 88.8 FM boards:
     // live painted screens that wake up and loop their glitch scenes.
     // The three Melt Garden boards (hill billboard, blades, raised sign) also
     // repaint here: buddha scene, glitch-wave text, lotus overlays.
     // The Slush House billboard adds its pool-water cycle, the slushies
     // screen and the astral picture on a 14 Hz repaint (shared by both faces;
     // every static layer is cached so each frame is mostly blits). The Signal
     // Spire side screen mostly shows the NO SIGNAL AFTER 3AM side cycle on the
     // same 14 Hz beat as the Pirate TV side sign, with the Pirate TV Princess
     // ad between loops. The Nightcall billboard slides its photo in and back
     // out with the flashing Dream Line script on the same 14 Hz beat. Held to one fixed frame under reduced motion (the
     // Slushwave pool frame with the text on, and the side sign's blue error
     // screen on the Signal Spire screen). tvLast, mgLast and slLast start at
     // -100 so the first live frame paints; an unset tvLast made t - tvLast NaN
     // and froze both. In still mode the Slush House board repaints once more
     // when the pool and astral images finish loading.
     if(typeof G.paintArt==='function'){
       const slRev=(typeof window!=='undefined'&&window.NacreSignArt&&typeof window.NacreSignArt.imgRev==='function')?window.NacreSignArt.imgRev():0;
       if(still){if(dyn.tvStill!==true){dyn.tvStill=true;G.paintArt('pirate-tv-billboard',0,true);G.paintArt('pirate-tv-side-sign',0,true);G.paintArt('spire-channel-screen',0,true);G.paintArt('signalwave-spire-billboard',0,true);G.paintArt('signalwave-monolith-billboard',0,true);}if(dyn.mgStill!==true){dyn.mgStill=true;G.paintArt('melt-garden-billboard',0,true);G.paintArt('melt-garden-blade',0,true);G.paintArt('melt-garden-neon',0,true);}if(dyn.slStill!==true||dyn.slRev!==slRev||dyn.ncRev!==slRev){dyn.slStill=true;dyn.slRev=slRev;dyn.ncRev=slRev;G.paintArt('slush-house-billboard',0,true);G.paintArt('nightcall-billboard',0,true);}}
       else{dyn.tvStill=false;if(t-dyn.tvLast>=1/14){dyn.tvLast=t;G.paintArt('pirate-tv-billboard',t,false);G.paintArt('pirate-tv-side-sign',t,false);G.paintArt('spire-channel-screen',t,false);G.paintArt('signalwave-spire-billboard',t,false);G.paintArt('signalwave-monolith-billboard',t,false);}dyn.mgStill=false;if(t-dyn.mgLast>=1/14){dyn.mgLast=t;G.paintArt('melt-garden-billboard',t,false);G.paintArt('melt-garden-blade',t,false);G.paintArt('melt-garden-neon',t,false);}dyn.slStill=false;if(t-dyn.slLast>=1/14){dyn.slLast=t;G.paintArt('slush-house-billboard',t,false);G.paintArt('nightcall-billboard',t,false);}}
     }
     dyn.beacons.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.s=[1,1,1];if(g.tint)g.tint=[1,1,1];return;}g.p=[d.bx,d.by+Math.sin(t*1.6+d.phase)*d.amp*K,d.bz];const sc=1+.14*Math.sin(t*2.3+d.phase)+open*.12;g.s=[sc,sc,sc];});
     dyn.halos.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.r=[0,0,0];g.s=[1,1,1];if(d.tint)g.tint=[1,1,1];return;}
       const h=hue*.28+t*.09+d.phase;if(d.tint)g.tint=[.92+.16*Math.cos(h),.92+.16*Math.cos(h-2.0944),.92+.16*Math.cos(h-4.18879)];
       g.p=[d.bx,d.by+Math.sin(t*1.05+d.phase)*d.amp*K,d.bz];const sc=1+.07*Math.sin(t*1.4+d.phase)+open*.06;g.s=[sc,1,sc];g.r=[0,t*.18+d.phase,0];});
     dyn.bars.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];return;}g.p=[d.bx,d.by+Math.sin(t*2.1+d.phase)*d.amp,d.bz+Math.sin(t*1.3+d.phase)*d.amp*.45];});
     dyn.clouds.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.s=[1,1,1];return;}g.p=[d.bx+Math.sin(t*.5+d.phase)*d.amp*.5*K,d.by+Math.sin(t*1.1+d.phase)*d.amp*K,d.bz];const sc=1+.04*Math.sin(t*.8+d.phase);g.s=[sc,sc,sc];});
     dyn.dishes.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.r=[0,0,0];return;}g.p=[d.bx,d.by+Math.sin(t*.9+d.phase)*.06*K,d.bz];g.r=[0,d.amp*Math.sin(t*.45+d.phase)+d.amp*.35,t*.03];});
     dyn.cubes.forEach((d,i)=>{const g=d.g;if(still){g.p=[d.bx,d.by,d.bz];g.r=[0,0,0];if(g.tint)g.tint=[1,1,1];return;}g.p=[d.bx+Math.sin(t*.6+d.phase)*.25*K,d.by+Math.sin(t*1.25+d.phase)*d.amp*K,d.bz];g.r=[.25*Math.sin(t*.7+d.phase),t*d.spin+d.phase,.18*Math.cos(t*.6+d.phase)];const h=hue*.25+t*.16+d.phase;if(g.tint)g.tint=[.9+.18*Math.cos(h),.9+.18*Math.cos(h-2.0944),.9+.18*Math.cos(h-4.18879)];});
     dyn.dolphins.forEach((d,i)=>{
       if(still){d.u=.46;d.pink=!!d.stillPink;d.tinted=false;d.body.tint=WHITE_TINT;d.body.visible=!d.pink;d.roseBody.visible=d.pink;d.outer.visible=true;const st=d.pink?ROSE_TINT:WHITE_TINT;d.splashIn.g.tint=st;d.splashOut.g.tint=st;poseDolphin(d,.46);return;}
       const tt=t+d.phase,cyc=((tt%d.cycle)+d.cycle)%d.cycle,cycIdx=Math.floor(tt/d.cycle);
       let u=null,leap=-1;
       for(let j=0;j<d.jumps.length;j++){if(cyc>=d.jumps[j]&&cyc<d.jumps[j]+d.jumpDur){u=(cyc-d.jumps[j])/d.jumpDur;leap=j;break;}}
       d.u=u;d.pink=false;d.tinted=false;
       if(u!==null){
         // Pastel pink dolphin: the rose body shows on a random leap of any of
         // the 26 dolphins (about one leap in sixteen), mixed in with the pod.
         // The original pink dolphin keeps separate random leaps: the slate
         // body wears the hot pink PINK_TINT with matching pink foam.
         leapAt(d,cycIdx,leap);
         d.pink=hash(d.idx,cycIdx*97+leap+3,11)<PINK_RATE;
         d.tinted=!d.pink&&hash(d.idx,cycIdx*97+leap+3,23)<PINK_RATE;
         d.body.tint=d.tinted?PINK_TINT:WHITE_TINT;d.roseBody.tint=WHITE_TINT;d.body.visible=!d.pink;d.roseBody.visible=d.pink;d.outer.visible=true;
         const drops=d.pink?ROSE_TINT:d.tinted?PINK_TINT:WHITE_TINT;d.splashIn.g.tint=drops;d.splashOut.g.tint=drops;
         poseDolphin(d,u);
       }else{
         d.body.tint=WHITE_TINT;d.roseBody.tint=WHITE_TINT;d.splashIn.g.tint=WHITE_TINT;d.splashOut.g.tint=WHITE_TINT;
         d.outer.p=[d.x*K,(d.startY-2.2)*K,d.z*K];d.outer.s=[0,0,0];d.outer.visible=false;
       }
     });
     dyn.splashes.forEach((sp,i)=>{
       const g=sp.g;
       if(still){g.visible=true;g.p=[sp.bx,sp.by,sp.bz];g.s=[.82*sp.size,.55*sp.size,.82*sp.size];g.r=[0,0,0];return;}
       const u=sp.d.u;let k=-1;
       if(u!==null){if(sp.kind==='takeoff'&&u<.26)k=u/.26;else if(sp.kind==='landing'&&u>.74)k=(u-.74)/.26;}
       if(k>=0){g.visible=true;const sc=sp.size*(.42+1.25*k)*Math.sqrt(1-k);g.p=[sp.bx,sp.by+.12*k*K,sp.bz];g.s=[sc,sc*.72,sc];g.r=[0,k*.6+i*.7,0];}
       else{g.visible=false;g.s=[0,0,0];g.p=[sp.bx,sp.by,sp.bz];}
     });
   }
   return {dyn,animate,towers:dyn.towers.length,palms:dyn.palms,murals:dyn.murals.length};
 }
 function buildCourse(G,p,{unified=false}={}){
   // Full original HBL domain plus the new south bowl plaza, projected 1.5x larger.
   // The scaled wrapper enlarges every park mesh; the rider, board and camera keep
   // their size, and physics stays in course units with the same metadata.
   const park=G.group(p);park.s=[1.5,1.5,1.5];p=park;
   // One live terrain-screen canvas covers the deck. The physics terrain,
   // pools, ramps, pads and rails are unchanged; this only swaps deck paint.
   const screenOn=typeof G.floorTexture==='function'&&!!(window.TerrainScreen&&typeof window.TerrainScreen.paint==='function');
   const floorKey=screenOn?G.floorTexture('terrain',(ctx,w,h,t,still)=>window.TerrainScreen.paint(activeTerrainLook,ctx,w,h,t,still),{size:1024}):null;
   const minX=-C.bounds.x,maxX=C.bounds.x,z0=C.bounds.z0,z1=C.bounds.z1;
   // Water stays outside the south bowl plaza: the pools go deeper than the sea surface.
   const water=G.group(p);water.dynamic=true;water.coastGround=0;
   const coreZ0=C.coreZ0,wx=maxX*SCALE,wz0=z0*SCALE,wzc=coreZ0*SCALE,wMid=(z0+z1)*SCALE/2,wNorth=wMid+135,wSouth=wMid-135;
   const waterBox=(x,z,w,d)=>G.box(water,x,-1,z,w,.13,d,'#555680',{texture:'water',repeat:[35,35],glow:.12});
   waterBox(0,(wzc+wNorth)/2,260,wNorth-wzc);waterBox(0,(wSouth+wz0)/2,260,wz0-wSouth);
   for(const sg of [-1,1])waterBox((sg*wx+sg*130)/2,(wz0+wzc)/2,130-wx,wzc-wz0);
   if(!unified)G.box(p,0,19,(z0+z1)*SCALE/2,340,100,340,'#77759e',{texture:'sky'});
   const horizon=z1*SCALE+37,bigMoon=G.group(p,-24,19,horizon),smallMoon=G.group(p,-12,25,horizon-4);
   bigMoon.dynamic=true;smallMoon.dynamic=true;
   G.ball(bigMoon,0,0,0,4.6,4.6,4.6,'#ffecd4',20,12,glow(.95));G.ball(smallMoon,0,0,0,1.85,1.85,1.85,'#b7e2e5',16,9,glow(.9));
   const wrapper=1.5,skyMoons=[
     {node:bigMoon,x:-24*wrapper,y:19*wrapper,z:horizon*wrapper,r:4.6*wrapper,baseS:1,weight:1,spin:1,hueRate:1,hue0:0,scale:1},
     {node:smallMoon,x:-12*wrapper,y:25*wrapper,z:(horizon-4)*wrapper,r:1.85*wrapper,baseS:1,weight:.72,spin:-1.45,hueRate:-1.35,hue0:.33,scale:1}
   ];
   // 27 Dec 2026: the twelve dark horizon blocks move north across the water (park
   // z 470..499), because their old row at park z 355 now stands inside Angel City.
   if(!unified)for(let i=0;i<12;i++){const x=-46+i*8.4,z=(z1+150)*SCALE+8+Math.sin(i*2.3)*4,h=3.8+2.5*(.5+.5*Math.sin(i*1.7));G.box(p,x,h/2-.6,z,2.1,h,2.3,'#60536f');G.box(p,x,h-.5,z,2.3,.16,2.5,i%3===0?'#d7bffa':'#a5e1dc',glow(.55));}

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
   const floorOpt=screenOn?{texture:floorKey,worldUV:TERRAIN_SCREEN_UV,glow:.22}:null;
   for(let x=minX;x<maxX;x+=step)for(let z=coreZ0;z<z1;z+=step){
     const X=Math.min(maxX,x+step),Z=Math.min(z1,z+step),xx=(x+X)/2;
     const A=pt(x,z),B=pt(x,Z),E=pt(X,Z),Q=pt(X,z);
     if(screenOn)b[0].push(A,B,E,A,E,Q);
     else{let k=xx>=-24&&xx<-12?3:xx>=12&&xx<24?4:xx>=-61&&xx<=-53?5:C.hill(xx,(z+Z)/2).height>.2?6:((Math.floor((x-minX)/12)+Math.floor((z-z0)/12))%3);b[k].push(A,B,E,A,E,Q);}
   }
   b.forEach((pts,i)=>pts.length&&G.tri(ground,pts,screenOn?'#ffffff':colors[i],screenOn?floorOpt:{texture:'pavers',repeat:[2,2]}));
   // South plaza (Venice bowls): a finer 1.5-unit grid carries the in-ground pools.
   // Pool colours run from pale concrete at the rim to blue-grey on the deep floors.
// 24 Dec 2026: Lido sand clean-up. Two kinds of south plaza cells leave the live
// floor screen (and the pastel pavers). Cells that touch the opal pavilion plinth
// are left to the brick floor: the plinth base and its 1.0 brick slab are the
// floor there. Cells on the Lido beach dunes are plain dry sand from the same
// palette and hash as the sand overlay, so no screen paint shows where a dune
// crest rises through the coarse sand overlay.
   const fine=1.5,deck=colors.map(()=>[]),poolPts=[],poolCols=[],dunePts=[],duneCols=[],PF=C.pavilionFloor,beach=C.riviera.beach,SAND=LIDO_SAND;
   const depthStop=[[-17.2,[.22,.30,.49]],[-8.6,[.33,.43,.63]],[-4.0,[.48,.57,.73]],[-1.6,[.65,.70,.82]],[0,[.86,.83,.90]]];
   const poolColor=h=>{if(h>=0)return depthStop[3][1];if(h<=depthStop[0][0])return depthStop[0][1];for(let i=0;i<depthStop.length-1;i++){const a=depthStop[i],c=depthStop[i+1];if(h>=a[0]&&h<=c[0]){const t=(h-a[0])/(c[0]-a[0]);return [0,1,2].map(j=>a[1][j]+(c[1][j]-a[1][j])*t);}}return depthStop[0][1];};
   const poolPt=(x,z,h)=>[x*SCALE,h*SCALE,z*SCALE];
   for(let x=minX;x<maxX;x+=fine)for(let z=z0;z<coreZ0;){const zs=z<-238?2.4:fine,Z=Math.min(coreZ0,z+zs);
     const X=Math.min(maxX,x+fine);
     if(X>=PF.x0&&x<=PF.x1&&Z>=PF.z0&&z<=PF.z1){z+=zs;continue;}
     const ha=C.terrain(x,z).height,hb=C.terrain(x,Z).height,he=C.terrain(X,Z).height,hq=C.terrain(X,z).height;
     const A=poolPt(x,z,ha),B=poolPt(x,Z,hb),E=poolPt(X,Z,he),Q=poolPt(X,z,hq);
     const mx=(x+X)/2,mz=(z+Z)/2;
     if(Math.min(ha,hb,he,hq)<-.004){poolPts.push(A,B,E,A,E,Q);poolCols.push(poolColor(ha),poolColor(hb),poolColor(he),poolColor(ha),poolColor(he),poolColor(hq));}
     else if(mz<beach.z1&&mz>beach.z0&&mx>beach.x0&&mx<beach.x1&&C.hill(mx,mz).height>0){const c=rgbOf(SAND.dry[Math.floor(SAND.hash(mx,mz,1)*SAND.dry.length)%SAND.dry.length]);dunePts.push(A,B,E,A,E,Q);duneCols.push(c,c,c,c,c,c);}
     else {if(screenOn)deck[0].push(A,B,E,A,E,Q);else{const k=(Math.floor((x-minX)/12)+Math.floor((z-z0)/12))%3;deck[k].push(A,B,E,A,E,Q);}}z+=zs;
   }
   deck.forEach((pts,i)=>pts.length&&G.tri(ground,pts,screenOn?'#ffffff':colors[i],screenOn?floorOpt:{texture:'pavers',repeat:[2,2]}));
   if(dunePts.length)G.tri(ground,dunePts,'#ffffff',{vertexColors:duneCols,texture:'plain'});
   if(poolPts.length)G.tri(ground,poolPts,'#ffffff',{vertexColors:poolCols,texture:'plain'});
   // Lane center dashes and boundary guide rails, outside the active physics geometry.
   for(const x of [-57,-18,18,0])for(let z=z0+4;z<z1;z+=12){if(C.terrain(x,z).height>.15||C.terrain(x,z).height<-.02||C.ramps.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0-2&&z<=r.z1+2))continue;G.box(p,x*SCALE,.012,z*SCALE,.047,.012,1.28,x===-18?'#a5e8da':x===18?'#e6a6d9':'#c1aac7',glow(.25));}
   for(const x of [minX,maxX]){
     G.box(p,x*SCALE,.08,(z0+z1)*SCALE/2,.11,.16,(z1-z0)*SCALE,'#c4a4c4',glow(.35));
     for(let z=z0+3;z<z1;z+=18){G.cylinder(p,x*SCALE,.45,z*SCALE,.06,.085,.9,6,'#53465e');G.ball(p,x*SCALE,.92,z*SCALE,.13,.10,.13,'#eac7ff',6,3,glow(.8));}
   }
   for(const z of [z0,z1])G.box(p,0,.08,z*SCALE,(maxX-minX)*SCALE,.16,.11,'#c4a4c4',glow(.35));
   // Venice bowls entry signs: tall weathered white metal panels on two posts,
   // green lettering, seal, 269 and wave mark, stickers, spray paint and marker
   // tags like the Venice Beach Skate Park sign reference. Text stays VENICE
   // BOWLS. Both boards are a tiny bit larger than before (2.9 x 5.8 course
   // units on the same 512 x 1024 art). The north sign (z -132.5) faces north
   // toward arriving riders; a matching sign on the south side of the bowls
   // (z -252) faces south the other way. The two posts and their feet stay
   // exactly where they were (postOff = 2.7*.32 = .864, postZ = sz -
   // facing*.19, 3.46 m
   // tall, 14 cm thick), and the whole board (white panel, rails and painted
   // face) hangs just in front of the post faces with its centre at 3.50 m,
   // level with the post tops. The posts reach about the middle of the sign,
   // never touch the painted side, and only show from behind the board.
   {
     const buildBowlSign=(sx,sz,facing)=>{
       const postOff=2.7*.32,postZ=sz-facing*.19,postH=3.46,rot=facing>0?0:Math.PI;
       const sw=2.9,sh=5.8,W=sw*SCALE,H=sh*SCALE,X=sx*SCALE,syM=postH+.04;
       const postFace=postZ*SCALE+facing*.07,panelT=.14*SCALE,railT=.16*SCALE;
       const panelM=postFace+facing*(.02+panelT/2),artM=panelM+facing*(railT/2+.008);
       for(const off of [-postOff,postOff]){
         G.box(p,(sx+off)*SCALE,postH/2,postZ*SCALE,.14,postH,.14,'#9aa0a6',glow(.10));
         G.box(p,(sx+off)*SCALE,.10,postZ*SCALE,.52,.20,.52,'#b0a7ad',glow(.06));
       }
       G.box(p,X,syM,panelM,W,H,panelT,'#d9d7d2',glow(.16));
       G.box(p,X,syM+H/2+.02,panelM,W+.12*SCALE,.08*SCALE,railT,'#b7b4b0',glow(.10));
       G.box(p,X,syM-H/2-.02,panelM,W+.12*SCALE,.08*SCALE,railT,'#b7b4b0',glow(.10));
       if(G.art&&window.NacreSignArt){const n=G.art(p,X,syM,artM,W,H,'venice-bowls-sign',window.NacreSignArt.painter('venice-bowls-sign'),{width:512,height:1024,glow:.14});if(n)n.r[1]=rot;}
       else{const n=G.sign?.(p,X,syM,artM,W,H,'VENICE\nBOWLS','#e8e7e2','#17633f',{glow:.2});if(n)n.r[1]=rot;}
     };
     buildBowlSign(0,-132.5,1);buildBowlSign(0,-252,-1);
   }
   for(const r of C.ramps){
     const A=vec([r.x0,.018,r.z0]),B=vec([r.x1,.018,r.z0]),E=vec([r.x1,r.height,r.z1]),Q=vec([r.x0,r.height,r.z1]),L=vec([r.x0,0,r.z1]),R=vec([r.x1,0,r.z1]);
     // The floor screen paint covers the ramp slope, riser and sides; the yellow
     // lip beam and pink guide lines stay on top as separate beams.
     if(screenOn){
       triQuad(G,p,A,Q,E,B,'#ffffff',{texture:floorKey,worldUV:TERRAIN_SCREEN_UV,glow:.22});
       triQuad(G,p,L,Q,E,R,'#ffffff',{texture:floorKey,worldUV:TERRAIN_RAMP_UV,glow:.22});
       G.tri(p,[A,L,Q],'#ffffff',{texture:floorKey,worldUV:TERRAIN_WALL_UV,glow:.22});G.tri(p,[B,E,R],'#ffffff',{texture:floorKey,worldUV:TERRAIN_WALL_UV,glow:.22});
     }else{triQuad(G,p,A,Q,E,B,'#b79abb',{texture:'metal',repeat:[2,4]});triQuad(G,p,L,Q,E,R,'#5e496a');G.tri(p,[A,L,Q,B,E,R],'#5e496a');}
     beam(G,p,Q,E,.038,'#ffe0a7',glow(.95));
     for(let i=1;i<5;i++){let t=1-i/8;beam(G,p,[A[0],A[1]+(Q[1]-A[1])*t+.015,A[2]+(Q[2]-A[2])*t],[B[0],B[1]+(E[1]-B[1])*t+.015,B[2]+(E[2]-B[2])*t],.012,'#d7beea',glow(.3));}
   }
   // 24 Dec 2026: the seven open sky decks (r.open) draw a pastel orange slab
   // (top, edges and underside) and an orange-teal gradient on their support
   // pillars, teal foot to orange top. Only the fills change: metal grain and
   // seams, rims, plaques and pads stay. Building roofs keep the old purple
   // slab (#927b9d) and dark posts (#51495d). Colours compensate the engine
   // exterior grade (red x1.01, green x0.90, blue x1.11): #ffe285 reads on
   // screen as pastel orange (deck top about #eaba85) and #7dffc8 as pastel
   // teal (pillar foot about #68a89c).
   const deckOrange='#ffe285',deckFoot='#7dffc8',roofPost='#51495d',postBands=8;
   const footCol=rgbOf(deckFoot),topCol=rgbOf(deckOrange);
   const bandCols=Array.from({length:postBands+1},(_,k)=>[0,1,2].map(i=>footCol[i]+(topCol[i]-footCol[i])*k/postBands));
   // Gradient pillar: the old .20 x .20 post from y0 -0.025 to y1 h-0.275 as
   // postBands stacked rings of four side quads (lower corners color k, upper
   // corners color k+1) plus a teal bottom cap and an orange top cap. The engine
   // blends the vertex colours on WebGL; the Canvas fallback shows eight steps.
   const gradPost=(x,z,y0,y1)=>{const pts=[],cols=[],w=.10,ring=(y,k)=>{const c=bandCols[k];return [[x-w,y,z+w],[x+w,y,z+w],[x+w,y,z-w],[x-w,y,z-w]].map(p=>[p,c]);},quad=(a,b,c,d,ca,cb,cc,cd)=>{pts.push(a,b,c,a,c,d);cols.push(ca,cb,cc,ca,cc,cd);};
     for(let k=0;k<postBands;k++){const yA=y0+(y1-y0)*k/postBands,yB=y0+(y1-y0)*(k+1)/postBands,A=ring(yA,k),B=ring(yB,k+1);for(let i=0;i<4;i++){const j=(i+1)%4;quad(A[i][0],A[j][0],B[j][0],B[i][0],A[i][1],A[j][1],B[j][1],B[i][1]);}}
     const bot=ring(y0,0),top=ring(y1,postBands);quad(bot[3][0],bot[2][0],bot[1][0],bot[0][0],bot[3][1],bot[2][1],bot[1][1],bot[0][1]);quad(top[0][0],top[1][0],top[2][0],top[3][0],top[0][1],top[1][1],top[2][1],top[3][1]);
     G.tri(p,pts,'#ffffff',{vertexColors:cols});};
   for(const r of C.roofs){
     const x=(r.x0+r.x1)/2*SCALE,z=(r.z0+r.z1)/2*SCALE,w=(r.x1-r.x0)*SCALE,d=(r.z1-r.z0)*SCALE,h=r.height*SCALE;
     G.box(p,x,h-.12,z,w,.24,d,r.open?deckOrange:'#927b9d',{texture:'metal',repeat:[3,5]});G.box(p,x,h-.22,z,w+.08,.08,d+.08,r.hidden?'#bc9be6':'#d8b8cb',glow(.38));
     for(const a of [r.x0+.7,r.x1-.7])for(let c=r.z0+2;c<r.z1;c+=13){if(r.open)gradPost(a*SCALE,c*SCALE,-.025,h-.275);else if(!r.hollow)G.box(p,a*SCALE,h/2-.15,c*SCALE,.20,h-.25,.20,roofPost);}
     if(!r.hidden){const plaque=G.sign?.(p,x,h+.22,r.z0*SCALE-.045,Math.min(w,2.75),.40,r.name.toUpperCase(),'#494157','#ffe1ef',{glow:.3});if(plaque)plaque.r[1]=Math.PI;}
   }
   for(const r of C.pads){const x=(r.x0+r.x1)*SCALE/2,z=(r.z0+r.z1)*SCALE/2,y=(r.y||0)*SCALE+.016,w=(r.x1-r.x0)*SCALE,d=(r.z1-r.z0)*SCALE;
     G.box(p,x,y,z,w,.018,d,'#b49b78',glow(.18));for(let i=0;i<3;i++){const a=(i+1)/4;G.box(p,x,y+.014,z-d/2+d*a,w*.9,.015,.038,'#fff0b4',glow(.75));}}
   for(const w of C.walls){
     const pt=(a,z)=>vec([w.x0+(w.side||1)*w.radius*Math.sin(a),w.radius*(1-Math.cos(a)),z]);
     for(let i=0;i<16;i++){const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
       // Curved magnet wall panels take the deck's world X/Z screen mapping (the
       // same live canvas, continuous with the floor at the wall foot); the cyan
       // rib beams stay on top.
       for(let z=w.z0;z<w.z1;z+=7){const v=Math.min(w.z1,z+7);triQuad(G,p,pt(a,z),pt(b,z),pt(b,v),pt(a,v),screenOn?'#ffffff':(i%2?'#6e8e9c':'#5c788c'),screenOn?{texture:floorKey,worldUV:TERRAIN_CURVE_UV,glow:.22}:{texture:'metal',repeat:[1,2]});}
       beam(G,p,pt(a,w.z0),pt(a,w.z1),.014,'#9ff1e2',glow(.65));
     }
     const A=pt(Math.PI/2,w.z0),B=pt(Math.PI/2,w.z1),Q=A.map((v,j)=>j===1?v+w.verticalHeight*SCALE:v),R=B.map((v,j)=>j===1?v+w.verticalHeight*SCALE:v);
     // Vertical facade face: screen paint mapped along Z and up Y; the #bdf8e8 top tube stays.
     triQuad(G,p,A,B,R,Q,screenOn?'#ffffff':'#68798f',screenOn?{texture:floorKey,worldUV:TERRAIN_WALL_UV,glow:.22}:{texture:'metal',repeat:[4,2]});beam(G,p,Q,R,.037,'#bdf8e8',glow(.85));
   }
   // Nacre Riviera gateway coaster front lift (25 Dec 2026): the coaster starts at
   // a catch lip at the south foot of the hill (-85, 36.5, -339.5) and swoops up in
   // front of the NACRE RIVIERA board, so the post loop keeps only the lip post
   // (j 1) and the old tall posts behind the board (z <= -345.05): nothing stands
   // in front of the art.
   for(const r of C.rails){for(let j=1;j<r.points.length;j++){
     const a=vec(r.points[j-1]),b=vec(r.points[j]);beam(G,p,a,b,.037,'#65566d');beam(G,p,a.map((v,i)=>i===1?v+.015:v),b.map((v,i)=>i===1?v+.015:v),.017,r.color,glow(.95));
     if(j%4===1&&r.id!=='overlook-link'&&r.id!=='balcony'&&r.id!=='melt-garden-link'&&r.id!=='opal-crown'&&r.id!=='moon-basin-lip'&&!(r.id==='slush-house-roof'&&r.points[j-1][2]>116.5)&&!(r.id==='riviera-gate-coaster'&&j>1&&r.points[j-1][2]>-345.05)){const src=r.points[j-1],gy=C.terrain(src[0],src[2]).height;if(gy>-.35){const ph=(src[1]-gy)*SCALE;G.box(p,src[0]*SCALE,(gy+src[1])/2*SCALE,src[2]*SCALE,.08,Math.max(.02,ph),.08,'#615368');}}
   }}
   // Slush House roof rail deck posts (24 Dec 2026): the rail now runs off the
   // Slush House drop-off round the palm at (-103, 128) and north along x -91.9
   // to the Moon Basin wall foot, so the handrail part on the deck (y .95) gets
   // even dark posts every 2.6 units measured along the rail from the drop-off toe
   // to the wall tip; the generic loop above keeps the tall posts under the roof
   // drop.
   {const rail=C.rails.find(r=>r.id==='slush-house-roof');
     if(rail){const pts=rail.points,post=(x,z,y)=>{const gy=C.terrain(x,z).height;if(y-gy>.12)G.box(p,x*SCALE,(gy+y)/2*SCALE,z*SCALE,.08,Math.max(.02,(y-gy)*SCALE),.08,'#615368');};
       let i0=pts.findIndex(q=>q[2]>116.5&&q[1]<=.96);if(i0<0)i0=0;
       let u=0,next=0;
       for(let j=i0+1;j<pts.length;j++){const a=pts[j-1],b=pts[j],len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(len<=0)continue;
         while(next<=u+len){const t=(next-u)/len;post(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t,a[1]+(b[1]-a[1])*t);next+=2.6;}
         u+=len;}
       const e=pts.at(-1);post(e[0],e[2],e[1]);
     }}
   // Moon Basin lip rail supports (24 Dec 2026): the lip rail climbs the Moon
   // Basin wall shoulders, runs along the wall top, drops onto the Cable landing
   // pad, circles the palm at (-82, 171) and climbs to the Slush House front
   // wall-top tube. The generic post loop skips it; this block draws dark posts
   // every 2.6 units along the rail: beside the wall the posts rise from the
   // curved wall face (capped at 4.2, so the lip floats like the magnetic links),
   // and on the deck, the pad and the climb they stand on the deck up to the rail.
   {const rail=C.rails.find(r=>r.id==='moon-basin-lip'),mw=C.walls.find(w=>w.id==='moon-basin');
     if(rail&&mw){
       const pts=rail.points,segs=[];let total=0;
       for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);segs.push({a,b,l,s:total});total+=l;}
       const at=u=>{const g=segs.find(v=>u<=v.s+v.l)||segs.at(-1),t=Math.max(0,Math.min(1,(u-g.s)/g.l));return [g.a[0]+(g.b[0]-g.a[0])*t,g.a[1]+(g.b[1]-g.a[1])*t,g.a[2]+(g.b[2]-g.a[2])*t];};
       const r=mw.radius,side=mw.side||1,post=(x,z,y0,y1)=>{if(y1-y0>.12)G.box(p,x*SCALE,(y0+y1)/2*SCALE,z*SCALE,.08,(y1-y0)*SCALE,.08,'#615368');};
       for(let u=0;u<=total+1e-6;u+=2.6){const q=at(Math.min(total,u)),gy=C.terrain(q[0],q[2]).height;let fy=gy,cap=false;
         if(q[2]>=mw.z0+.2&&q[2]<=mw.z1-.2){const d=(q[0]-mw.x0)*side;if(d>0&&d<r){fy=Math.max(gy,r-Math.sqrt(r*r-d*d));cap=true;}}
         post(q[0],q[2],cap?Math.max(fy,q[1]-4.2):fy,q[1]);
       }
     }}
   // Lantern pier railing and stairs (north end of the Lantern balcony pier, next
   // to the Dreampunk Relay tower). The 'balcony' rail is drawn as a real railing:
   // the dark top tube with its warm neon core, a lower rail, posts and slim
   // balusters from the walking surface (pier deck, stair flight, foot landing)
   // up to the rail, plus the pastel step flight with an east handrail beside it.
   {const rail=C.rails.find(r=>r.id==='balcony'),st=C.stairs&&C.stairs.find(q=>q.id==='lantern-stairs'),deck=C.roofs.find(r=>r.id==='east');
     if(rail&&st&&deck){
       const floorAt=(x,z)=>{
         if(z<=st.z0&&x>=deck.x0&&x<=deck.x1)return st.yTop;
         if(z>st.z0&&z<=st.z1)return Math.max(st.yBottom,st.yTop-(z-st.z0)*st.rise/st.run);
         return st.yBottom;
       };
       const cx=(st.x0+st.x1)/2,w=st.x1-st.x0;
       for(let i=1;i<st.steps;i++){
         const top=st.yTop-i*st.rise,z0=st.z0+(i-1)*st.run,zm=z0+st.run/2;
         G.box(p,cx*SCALE,top/2*SCALE,zm*SCALE,w*SCALE,top*SCALE,st.run*SCALE,i%2?'#8a79a8':'#7d6c98',{texture:'metal',repeat:[2,1],glow:.08});
         G.box(p,cx*SCALE,(top+.02)*SCALE,(z0+.07)*SCALE,w*SCALE,.045*SCALE,.14*SCALE,'#ffe2a8',glow(.55));
       }
       for(const sx of [st.x0,st.x1]){
         beam(G,p,vec([sx,st.yTop,st.z0]),vec([sx,st.yBottom,st.z1]),.06,'#5d4f6b');
         beam(G,p,vec([sx,st.yTop+.07,st.z0]),vec([sx,st.yBottom+.07,st.z1]),.03,'#f6cfa2',glow(.5));
       }
       // east handrail of the stairs: top bar, lower bar and a post on every tread.
       const rx=st.x1+.16,railH=.95,tA=[rx,st.yTop+railH,st.z0],tB=[rx,st.yBottom+railH,st.z1],mA=[rx,st.yTop+railH*.5,st.z0],mB=[rx,st.yBottom+railH*.5,st.z1];
       beam(G,p,vec(tA),vec(tB),.034,'#65566d');beam(G,p,vec(tA.map((v,k)=>k===1?v+.012:v)),vec(tB.map((v,k)=>k===1?v+.012:v)),.016,'#ffe2a8',glow(.9));
       beam(G,p,vec(mA),vec(mB),.02,'#65566d');
       for(let i=1;i<st.steps;i++){
         const z=st.z0+(i-.5)*st.run,ty=st.yTop-i*st.rise,ry=st.yTop+railH-(z-st.z0)*st.rise/st.run;
         G.box(p,rx*SCALE,(ty+ry)/2*SCALE,z*SCALE,.055,(ry-ty)*SCALE,.055,'#615368');
       }
       // west side: the grind rail itself with a lower rail, posts every ~2.6 units
       // and balusters every ~.62 units.
       const pts=rail.points,segs=[];let total=0;
       for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);segs.push({a,b,l,s:total});total+=l;}
       const at=u=>{const g=segs.find(v=>u<=v.s+v.l)||segs.at(-1),t=Math.max(0,Math.min(1,(u-g.s)/g.l));return [g.a[0]+(g.b[0]-g.a[0])*t,g.a[1]+(g.b[1]-g.a[1])*t,g.a[2]+(g.b[2]-g.a[2])*t];};
       for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j];beam(G,p,vec([a[0],a[1]-.2,a[2]]),vec([b[0],b[1]-.2,b[2]]),.014,'#65566d');}
       for(const [start,step,thick,col] of [[0,2.6,.085,'#615368'],[.31,.62,.04,'#cdb2cf']]){
         for(let u=start;u<=total+1e-6;u+=step){const q=at(Math.min(total,u)),fy=Math.max(floorAt(q[0],q[2]),0),h=q[1]-fy;if(h<.08)continue;
            G.box(p,q[0]*SCALE,(fy+q[1])/2*SCALE,q[2]*SCALE,thick,h*SCALE,thick,col);}
}
}}
    // Opal crown rail posts (24 Dec 2026): the climb from the east Lido dune to the
    // pavilion roof carries dark posts down to the dune or sand under the rail, and
    // the ring around the roof deck edge (y 9.15) is a real railing: dark posts every
    // ~2.6 units and pale lilac balusters every ~.62 units from the deck top (8.6) up
    // to the rail. Only the parts over the roof (height .55) get balusters.
    {const rail=C.rails.find(r=>r.id==='opal-crown'),pv=C.riviera.pavilion;
      if(rail&&pv){
        const pts=rail.points,segs=[];let total=0;
        for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);segs.push({a,b,l,s:total});total+=l;}
        const at=u=>{const g=segs.find(v=>u<=v.s+v.l)||segs.at(-1),t=Math.max(0,Math.min(1,(u-g.s)/g.l));return [g.a[0]+(g.b[0]-g.a[0])*t,g.a[1]+(g.b[1]-g.a[1])*t,g.a[2]+(g.b[2]-g.a[2])*t];};
        const floorAt=(x,z)=>x>=pv.x0&&x<=pv.x1&&z>=pv.z0&&z<=pv.z1?pv.height:C.terrainBase(x,z).height;
        for(const [start,step,thick,col] of [[0,2.6,.085,'#615368'],[.33,.62,.04,'#e6c9ef']]){
          for(let u=start;u<=total+1e-6;u+=step){const q=at(Math.min(total,u)),fy=Math.max(floorAt(q[0],q[2]),-.4),h=q[1]-fy;if(h<.08)continue;if(step<.1&&h>.75)continue;
            G.box(p,q[0]*SCALE,(fy+q[1])/2*SCALE,q[2]*SCALE,thick,h*SCALE,thick,col);}
        }
      }}
    const rivFX=decorateRiviera(G,p),heightFX=decorateHeights(G,p),dreamFX=decorateDreams(G,p);
    // Nacre Promenade build 1 (28 Dec 2026): version 9 promenade, shop plots, beach, Tidal
    // Lido, Grand Stair, East Court and the first-floor plate with its terraces.
    const promFX=window.TuesdayPromenade&&typeof window.TuesdayPromenade.build==='function'?window.TuesdayPromenade.build(G,p):null;
      // Terrain screen takes its look from activeTerrainLook (state.mobility.terrainLook).
   // It repaints at about 9 Hz while riding; reduced motion and the original deck
   // hold one frame. A look change repaints on the next frame.
   let floorLook='',floorLast=-100;
   function paintScreen(t,still){
     if(!screenOn||typeof G.paintFloor!=='function')return;
     const look=activeTerrainLook,changed=look!==floorLook,plain=look==='original';
     if(!changed&&(plain||still))return;
     if(!changed&&t-floorLast<.11)return;
     floorLook=look;floorLast=t;
     G.paintFloor('terrain',plain||still?0:t,plain||still);
   }
   if(unified){bigMoon.visible=false;smallMoon.visible=false;}
   return {skyMoons,riviera:rivFX,heights:heightFX,dreams:dreamFX,promenade:promFX,animate(t,still,storm,wet,mood){if(!unified)poseSkyMoons(skyMoons,t,still,mood);rivFX.animate(t,still,mood);heightFX.animate(t,still,mood);dreamFX.animate(t,still,mood);if(promFX&&promFX.animate)promFX.animate(t,still);paintScreen(t,still);}};
}
 // Lido Sunwheel (22 Dec 2026): the spinning wheel on the checkered dance floor at
// Lido Nacre beach (park x 0, z -460; outer ring radius 4.8). parkTerrain marks the
// disc with wheel:true so the physics throws her up in a fast spin. It is the one
// place where a Vanity Split has no timer and no high score record.
const SUNWHEEL={x:0,z:-460,r:4.4};
// Opal deck spin pad (24 Dec 2026): the small sunburst wheel on the Lido opal pavilion
// roof at park x 46.8, z -482.75 (physics disc radius 2.5). parkTerrain marks the disc
// wheel:true and roofWheel:true inside the pavilion roof, so the physics launches her
// only when she is up on the roof (elevated), never on the pavilion floor under it.
const OPALWHEEL={x:46.8,z:-482.75,r:2.5};
function parkTerrain(x,z){
const t=C.terrain(x,z);
if(!t.wall&&!t.bowl&&!t.roofId){const dx=x-SUNWHEEL.x,dz=z-SUNWHEEL.z;if(dx*dx+dz*dz<SUNWHEEL.r*SUNWHEEL.r)t.wheel=true;}
if(t.roofId==='pavilion'){const dx=x-OPALWHEEL.x,dz=z-OPALWHEEL.z;if(dx*dx+dz*dz<OPALWHEEL.r*OPALWHEEL.r){t.wheel=true;t.roofWheel=true;}}
return t;
}
function create(G,root,state,{quay=false,unified=false,position=null}={}){
   const S=quay?SCALE:PARK_SCALE;
   const inCoast=(x,z)=>unified&&AngelUnified.parkTerrain(x,z);
   const courseTerrain=(x,z)=>inCoast(x,z)?AngelUnified.coastTerrain(x,z):parkTerrain(x,z);
   const rawTerrain=(x,z)=>inCoast(x,z)?AngelUnified.coastTerrain(x,z):C.terrain(x,z);
   const quayTerrain=(x,z)=>{const L=window.AngelLivingShore;if(!L||(!L.contains(x*S,z*S)&&!window.AngelBridge?.contains(x*S,z*S)))return P.flat(x,z);
     const X=x*S,Z=z*S,h=L.floor(X,Z),e=.20;
     const hx=L.floor(X+e,Z)-L.floor(X-e,Z),hz=L.floor(X,Z+e)-L.floor(X,Z-e);
     return {...P.flat(),height:h/S,slopeX:hx/(2*e),slopeZ:hz/(2*e),name:window.AngelBridge?.contains(X,Z)?"Nacre Bridge":"Living shore"};
   };
   const id=valid(state.mobility?.board)?state.mobility.board:'moonmilk',profile=profiles[id],p=params(id);
   let route=state.mobility?.route||profile.route,sim,heading=0,lastDir=1,clock=0,notice='',noticeUntil=0,attached=null,boardTilt=0,boardRoll=0,tiltAt=0;
  const guides=quay?[]:bowlGuides(p.gravity,p.hoverHeight);
   const base=G.group(root);base.dynamic=true;const tilt=G.group(base);tilt.dynamic=true;
   const pivot=G.group(tilt);pivot.dynamic=true;const shell=board(G,pivot,id,'low');shell.s=[.47,.47,.47];
   const underglow=boardUnderglow(G,pivot,id);
   // Every triangle of the real board mesh at shell scale .47, for the board silhouette the
   // 2D ground light is erased behind (see boardSilhouette in paint). 25 Dec 2026: the old
   // screen convex hull was far wider than Thornscript's narrow waist and forked tail and
   // cut a dark slab, like a rectangular shadow, out of the ground light around the board.
   const holeTris=(()=>{const out=[];for(const f of F.mesh(id,'low')){const P=f.points;for(let i=1;i<P.length-1;i++)out.push([P[0][0]*.47,P[0][1]*.47,P[0][2]*.47,P[i][0]*.47,P[i][1]*.47,P[i][2]*.47,P[i+1][0]*.47,P[i+1][1]*.47,P[i+1][2]*.47]);}return out;})();
   // Chromatic wake from the RC1B ride lab: layered hue-shifted ribbon and magnetic sparks.
   // It draws on a 2D overlay over the world canvas with the same camera; physics is unchanged.
   // Lab Cinematic & audio: wake 130%, trail persistence 1.80 s, magnetic sparks 140%.
   // Reused screen numbers for boardSilhouette: x0,y0,x1,y1,x2,y2 per triangle, no garbage.
   const holePool=new Float32Array(holeTris.length*6);
   const FX={intensity:1.3,length:1.8,sparks:1.4};
   let wake=[],sparks=[],lastWake=-100,spawnAcc=0,seed=9137,rumble=0,boostPulse=0,impactPulse=0;
   let poolX=null,poolZ=null,poolAt=-100;
   let plasma=[],plasmaAcc=0,dustAcc=0,luxSparkAcc=0;const stars=quay?[]:bowlStars();
   // Board tail effects (24 Dec 2026): Q fires a plasma burst from the back of Moonmilk
   // in cyan, pink, yellow and neon green; Thornscript fires the same burst in the
   // phosphorescent green of Lance's board. W streams a lavender double helix of sparkles
   // from the tail; Thornscript gets a green helix. Speeds are in metres per second.
   const TAIL_FX=id==='thornscript'?{qHues:[84,104,124,142,156],helixHues:[92,112,132]}:{qHues:[186,326,52,138],helixHues:[262,282,298]};
   let qPlasma=[],helix=[],helixAcc=0,helixDist=0,helixSeq=0;
   // Level 1 learn cues and Level 2 judge feed (24 Dec 2026).
   let tut={id:'',until:-100,extra:''},learn={carve:false,carveUntil:-100,railOn:false,railEver:false,railIdx:0,railUntil:-100,landIdx:0,landNext:-1,cartOn:-1,cartNext:-100},judgeFeed=[],judgeSeq=0;
   let trickTitle=null,titleSerial=0,flexReadout=null;
   const TITLE_FONT='"Angel Gothic","UnifrakturCook","Old English Text MT","Blackletter",serif';
   if(typeof document!=='undefined'&&document.fonts?.load){try{document.fonts.load('700 96px "Angel Gothic"').catch(()=>{});}catch{}}
   let dive={key:null,target:null,alpha:0,align:0,back:0,lat:99,ready:false};
   const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   function clearFX(){wake=[];sparks=[];lastWake=-100;spawnAcc=0;rumble=0;boostPulse=0;impactPulse=0;plasma=[];plasmaAcc=0;dustAcc=0;luxSparkAcc=0;qPlasma=[];helix=[];helixAcc=0;helixDist=0;helixSeq=0;tut.id='';tut.until=-100;judgeFeed=[];trickTitle=null;flexReadout=null;dive={key:null,target:null,alpha:0,align:0,back:0,lat:99,ready:false};}
   // Q plasma burst: emits from the tail along the board's back axis, with a wide lateral
   // and upward spread. The tail pop (wall vault, rail vault) fires it too.
   function tailYaw(t){return t.wall?t.wallHeading:(t.yaw||0)+(t.groundSpinYaw||0)+(t.retroYaw||0)+(t.latchSpinYaw||0);}
   function emitQPlasma(t,power=1,count=28){
     const yaw=tailYaw(t),fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),back=.32*S,hs=TAIL_FX.qHues,n=Math.round(count*power);
     for(let j=0;j<n&&qPlasma.length<150;j++){
       const lat=(rnd()-.5)*.42*S,up=(rnd()-.5)*.16*S,hue=hs[Math.floor(rnd()*hs.length)]+(rnd()-.5)*8,spd=1.0+rnd()*2.1,life=.32+rnd()*.42;
       qPlasma.push({x:t.x*S-fx*back+rx*lat,y:(t.y-.04)*S+up,z:t.z*S-fz*back+rz*lat,
         vx:(-fx*spd-t.vx*.06+(rnd()-.5)*4.6)*S,vy:(.55+rnd()*2.2+(t.vy>0?t.vy*.14:0))*S,vz:(-fz*spd-t.vz*.06+(rnd()-.5)*4.6)*S,
         born:t.time,life,hue,size:.10+rnd()*.22});
     }
   }
   // W helix: while W drives (deck, wall, rail or air burst) two interleaved strands
   // spiral off the tail. The phase follows distance travelled, so the pitch stays tight.
   function emitHelix(t,dt){
     const thrust=t.telemetry?.thrust||0,wDrive=thrust>10||(t.airBurst||0)>0;
     if(wDrive){
       helixAcc+=dt*(42+clamp(t.speed,0,42)*1.0);helixDist+=t.speed*dt+dt*2.2;
       const yaw=tailYaw(t),fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),back=.16*S,pitch=2.05,hs=TAIL_FX.helixHues,n=Math.floor(helixAcc);helixAcc-=n;
       for(let j=0;j<n&&helix.length<170;j++){
         const strand=(helixSeq++)%2,ph=helixDist*(TAU/pitch)+strand*Math.PI,rad=(.13+.03*Math.sin(t.time*7.3+strand*2.1))*S,cs=Math.cos(ph),sn=Math.sin(ph),hue=hs[strand]+(rnd()-.5)*10,life=.3+rnd()*.28;
         // Sparkles stream lower since 24 Dec 2026 (base y -0.20 m, gentler climb), so the W helix hugs the tail below the deck and covers less of the board.
         helix.push({x:t.x*S-fx*back+rx*cs*rad,y:(t.y-.20)*S+sn*rad,z:t.z*S-fz*back+rz*cs*rad,
           vx:(-fx*(.18+rnd()*.22)-t.vx*.04-rx*sn*.3)*S,vy:(.07+rnd()*.18+cs*.18)*S,vz:(-fz*(.18+rnd()*.22)-t.vz*.04-rz*sn*.3)*S,
           born:t.time,life,hue,size:.034+rnd()*.034,strand});
       }
     }
     for(const q of helix){const k=Math.exp(-2.4*dt);q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vx*=k;q.vz*=k;q.vy*=Math.exp(-1.6*dt);}
     helix=helix.filter(q=>t.time-q.born>=0&&t.time-q.born<q.life);
   }
   const gradeWord=g=>g==='CLEAN'?'GOOD':(g||'');
   function setTut(id,hold,extra=''){tut.id=id;tut.until=clock+hold;tut.extra=extra;}
   function addJudge(o,ttl=3.8){
     judgeFeed.push({id:++judgeSeq,tag:o.tag||'',text:o.text||'',detail:o.detail||'',tone:o.tone||'',at:clock,ttl,ms:o.ms,wheel:o.wheel});
     if(judgeFeed.length>9)judgeFeed.shift();
   }
   function trickWords(list){const m=new Map();for(const w of list||[])if(w)m.set(w,(m.get(w)||0)+1);return [...m].map(([w,c])=>c>1?w+' ×'+c:w);}
   function wallClimbKey(w){const ww=w||sim.wall;if(!ww)return 'A';const side=ww.surface?.side??1,travel=(ww.vz||0)<0?-1:1;return side*travel>0?'A':'D';}
   // Every non-tutorial happening is judged into the Level 2 feed: trick names, grades,
   // momentum / grip percentages, combo counts, Moonloop, Vanity Split timer and more.
   function judgeEvent(e){
     const t=sim;
     if(e.type==='boost'){addJudge({tag:'BOOST',text:e.corner?'CORNER IMPULSE':'VERTICAL THRUST',detail:'Vertical momentum '+(t.vy||0).toFixed(1)+' m/s',tone:e.corner?'good':''},1.8);}
     else if(e.type==='trick-denied'){addJudge({tag:'DENIED',text:String(e.name||'Trick').toUpperCase(),detail:String(e.reason||'NOT READY'),tone:'rough'},2.4);}
     else if(e.type==='spin-denied'){addJudge({tag:'SPIN',text:(e.landing?'SPIN SYNC · ':'SPIN · ')+String(e.reason||'NOT READY'),detail:e.landing?'Space + C/X to lock the landing':'C 180 · X 360 · needs enough speed',tone:'rough'},2.4);}
     else if(e.type==='roof-landing'){addJudge({tag:'ROOFTOP',text:'ROOFTOP REACHED',detail:'Brake or carve to stay on the deck',tone:'good'},3.0);}
     else if(e.type==='reverse-double'){addJudge({tag:'REVERSE',text:'DOUBLE-TAP REVERSE · FAST',detail:'Up to 100 km/h',tone:'good'},2.2);}
     else if(e.type==='brake-engage'){addJudge({tag:'BRAKE',text:'MAGNETIC BRAKE',detail:'S double-tap',tone:'good'},2.2);}
     else if(e.type==='wheel-launch'){if(/opal/i.test(e.name||''))addJudge({tag:'OPAL DECK',text:'OPAL SPIN PAD',detail:'Roof wheel launch · V split has no timer',tone:'good'},2.2);else addJudge({tag:'SUNWHEEL',text:'SUNWHEEL LAUNCH',detail:'Fast spin up · V split has no timer',tone:'good'},2.2);}
     else if(e.type==='rim-cartwheel-arm'){addJudge({tag:'MOONWHEEL',text:'ARMED · '+String(e.reason||'CLIMB TO RIM'),detail:'E + R at the bowl rim'},2.0);}
     else if(e.type==='landing'){
       const words=trickWords(e.tricks),count=(e.tricks||[]).length,g=gradeWord(e.grade),pct=Math.round((e.retention??0)*100),perfect=g==='PERFECT'||g==='PRECISION';
       addJudge({tag:'LANDING',text:g,detail:(words.length?words.join(' + '):'Landing')+' · '+pct+'% momentum'+(e.points?' · +'+e.points:'')+(count>1?' · COMBO ×'+count+(e.multiplier>1.001?' · '+e.multiplier.toFixed(2)+'×':''):''),tone:perfect?'perfect':g==='GOOD'?'good':'rough'},4.4);
     }
     else if(e.type==='spin-exit'){addJudge({tag:'SPIN',text:(e.degrees||180)+'° · '+(e.clean?(e.perfect?'PERFECT':'CLEAN'):'RELEASED'),detail:Math.round((e.retention??0)*100)+'% entry speed'+(e.landingSync?' · landing sync':'')+(e.clean&&e.perfect?' · SPIN LOCK':''),tone:e.clean?(e.perfect?'perfect':'good'):'rough'});}
     else if(e.type==='trick-buff'){addJudge({tag:'DRIVE',text:(e.perfect?'PERFECT':'CLEAN')+' TRICK · DRIVE +'+Math.round((e.power??t.buffPower??0)*100)+'%',detail:(e.duration??0).toFixed(1)+' s bonus',tone:'good'});}
     else if(e.type==='moonloop'){addJudge({tag:'AIR TRICK',text:String(e.name||'Moonloop').toUpperCase(),detail:'Backflip tuck · F in the hover burst',tone:'perfect'});}
     else if(e.type==='overhead'){addJudge({tag:'AIR TRICK',text:String(e.name||'Halo spin').toUpperCase(),detail:(e.duration??0).toFixed(1)+' s · Shift + F',tone:'good'});}
     else if(e.type==='flip-grab'){addJudge({tag:'AIR TRICK',text:String(e.name||'Seraph Sling').toUpperCase(),detail:'Flip grab · F + G'});}
     else if(e.type==='maneuver'||e.type==='fusion'){addJudge({tag:e.fused||e.type==='fusion'?'FUSION':'AIR TRICK',text:String(e.name||'').toUpperCase(),detail:(e.codes||[]).join(' + ')+(e.points?' · +'+e.points:''),tone:'good'});}
     else if(e.type==='latch-spin'){addJudge({tag:e.kind==='rail'?'RAIL COMBO':'MAGNET COMBO',text:String(e.name||'').toUpperCase(),detail:(e.degrees||180)+'° latch'+(e.points?' · +'+e.points:''),tone:'good'});}
     else if(e.type==='latch-spin-exit'&&e.clean){addJudge({tag:e.kind==='rail'?'RAIL COMBO':'MAGNET COMBO',text:String(e.name||'Latch spin').toUpperCase()+' · CLEAN',detail:'+'+(e.points||0),tone:'perfect'});}
     else if(e.type==='retro-exit'&&e.clean&&e.air){addJudge({tag:'RETROSPIN',text:String(e.name||'Ophanim Retrospin').toUpperCase()+' · CLEAN',detail:'Counterpropulsion · air',tone:'good'});}
     else if(e.type==='rim-cartwheel-enter'){addJudge({tag:'MOONWHEEL',text:'MOONWHEEL',detail:Math.round((e.spinRate||0)*180/Math.PI)+'°/s'+(e.fast?' · FAST SPIN':'')+' · '+(e.duration||0).toFixed(2)+' s',tone:'good'});}
     else if(e.type==='rim-cartwheel-exit'&&e.clean){addJudge({tag:'MOONWHEEL',text:'MOONWHEEL · CLEAN',detail:'+'+e.points+' · dive '+Math.round(e.diveSpeed||0)+' m/s',tone:'perfect'});}
     else if(e.type==='flex-enter'){addJudge({tag:'VANITY SPLIT',text:'VANITY SPLIT',detail:'Hold V · let go before the ground'});}
     else if(e.type==='flex-exit'&&e.wheel){addJudge({tag:'VANITY SPLIT',text:'WHEEL SPLIT · NO TIMER',detail:/opal/i.test(e.spin||'')?'Opal deck spin':'Lido Sunwheel'});}
     else if(e.type==='flex-exit'&&e.clean){addJudge({tag:'VANITY SPLIT',text:(e.t||0).toFixed(3)+' s',detail:(e.points?'+'+e.points+' · ':'')+'Timer stopped',tone:'perfect',ms:e.ms,wheel:false},4.8);}
     else if(e.type==='flex-fall'){addJudge({tag:'VANITY SPLIT',text:'FELL · GETTING UP',detail:e.wheel?(/opal/i.test(e.spin||'')?'Opal deck spin split · no timer':'Sunwheel split · no timer'):(e.t||0).toFixed(3)+' s',tone:'rough'});}
     else if(e.type==='wall-enter'){addJudge({tag:'WALL',text:'MAGNETIC WALL RIDE',detail:'Hold E · A / D climb and descend'});}
     else if(e.type==='wall-exit'){addJudge({tag:'WALL',text:e.pop?'WALL VAULT':'WALL RELEASE',detail:Math.round((e.angle||0)*180/Math.PI)+'° · '+(e.distance||0).toFixed(1)+' m',tone:e.pop?'good':''});}
     else if(e.type==='rail-enter'){addJudge({tag:'RAIL',text:'RAIL GRIND',detail:'Hold E · Q vaults'});}
     else if(e.type==='rail-exit'){addJudge({tag:'RAIL',text:e.pop?'RAIL VAULT':'RAIL RELEASE',detail:(e.distance||0).toFixed(1)+' m',tone:e.pop?'good':''});}
     else if(e.type==='slide-enter'){addJudge({tag:'GRIP',text:e.moonball?'MOONBALL CARVE':'CARVE SLIDE',detail:'S + A/D · ease off to recover'});}
     else if(e.type==='slide-exit'){const r=Math.round((e.retention??0)*100);addJudge({tag:'GRIP',text:'GRIP RECOVERY '+r+'%',detail:r>=72?'Clean exit · slip held':'Slip · speed lost',tone:r>=72?'good':'rough'});}
     else if(e.type==='countersteer'){addJudge({tag:'GRIP',text:'COUNTERSTEER',detail:'Grip returning · slip fading',tone:'good'});}
     else if(e.type==='carve-exit'){const r=Math.round((e.retention??0)*100);addJudge({tag:'CARVE',text:e.clean?'MOONBALL CARVE · CLEAN':'CARVE · CANCELED',detail:r+'% exit speed',tone:e.clean?'good':'rough'});}
     else if(e.type==='flow-link'){addJudge({tag:'FLOW',text:(e.count||2)+' STAGE FLOW',detail:String(e.label||''),tone:'good'});}
     else if(e.type==='luxury-enter'){addJudge({tag:'LUXURY COMBO',text:'LUXURY COMBO '+(e.chain||3)+'/'+(e.need||3),detail:'Air + carve + C/X lock',tone:'perfect'},4.2);}
     else if(e.type==='luxury-step'){addJudge({tag:'LUXURY COMBO',text:String(e.label||'').toUpperCase(),detail:(e.chain||0)+'/'+(e.need||3),tone:'good'});}
     else if(e.type==='luxury-exit'){addJudge({tag:'LUXURY COMBO',text:'LUXURY COMBO ENDED',detail:String(e.reason||'FLOW ENDED').toUpperCase(),tone:'rough'});}
     else if(e.type==='air-burst'){addJudge({tag:'HOVER BURST',text:'W BURST · '+(e.remaining??0)+' LEFT',detail:'F · Moonloop within 0.65 s'});}
     else if(e.type==='get-up'){addJudge({tag:'RIDER',text:'BACK UP · RIDE AGAIN'});}
   }
   // Level 1 cue at the moment it helps: latched trick cues first, then live state cues.
   // Level 1 cue rotation (28 Dec 2026): on a rail cycle Q vault, C 180 and X 360;
   // on the deck after the first carve cue cycle W + S polarity lock, C 180, X 360,
   // Moonball Curve and R Retrospin. Every cue keeps its trick name.
   const RAIL_CUES=[
     {id:'rail',tag:'RAIL',text:'E holds the grind · Q to vault',sub:'Rail Vault · A / D balance · W thrusts'},
     {id:'rail-180',tag:'NACRE REVERSAL',text:'Press C for a 180 on the rail',sub:'Seraph Rail Whip · reverses the grind'},
     {id:'rail-360',tag:'PEARL PIROUETTE',text:'Press X for a 360 Pearl Pirouette',sub:'Mecha Rail Rotor · X 360 on the rail'}
   ];
   const LAND_CUES=[
     {id:'land-lock',tag:'POLARITY LOCK',text:'Hold W + S to lock polarity',sub:'Emergency stop · W + S at any speed'},
     {id:'land-180',tag:'NACRE REVERSAL',text:'Press C for a 180 Nacre Reversal',sub:'Space locks the landing · needs speed'},
     {id:'land-360',tag:'PEARL PIROUETTE',text:'Press X for a 360 Pearl Pirouette',sub:'Space locks the landing · needs speed'},
     {id:'land-moonball',tag:'MOONBALL CURVE',text:'Hold S + A/D to carve a Moonball Curve',sub:'Moonball carve · ease off to get grip back'},
     {id:'land-retro',tag:'OPHANIM RETROSPIN',text:'Press R for an Ophanim Retrospin',sub:'R turns momentum back · on deck or in the air'}
   ];
   function tutNow(){
     const t=sim,tele=t.telemetry||{};
     if(tut.id&&clock<tut.until){
       if(tut.id==='deck')return {id:'deck',tag:'ON THE DECK',text:'S + A/D carves · C for 180°',sub:'S + A/D holds the deck · C 180 needs 10.5 m/s'};
       if(tut.id==='clearance')return {id:'clearance',tag:'CLEARANCE',text:'Press Q for more air',sub:(tut.extra||'More clearance needed')+' · then Shift + F'};
       if(tut.id==='wait')return {id:'wait',tag:'HALO SPIN',text:'Wait 0.2 s of air, then Shift + F',sub:'The halo needs a little air time'};
     }
     if(t.wall){const up=wallClimbKey(t),dn=up==='A'?'D':'A';return {id:'wall',tag:'MAGNETIC WALL',text:up+' climbs · '+dn+' descends',sub:'W drives along the wall · Q vaults off'};}
     if(tele.wallGuiding)return {id:'wall-guide',tag:'MAGNETIC WALL',text:'Keep E held',sub:'The magnetic field guides her in'};
     if(tele.wallReady)return {id:'wall-ready',tag:'MAGNETIC WALL',text:'Press E to ride the magnetic wall',sub:'Hold W + E · Q vaults off'};
     if(tele.railReady)return {id:'rail-ready',tag:'RAIL',text:'Press E to ride the rail',sub:'Hold E to grind · Q vaults'};
     if(t.rail){
       if(!learn.railOn){learn.railOn=true;learn.railIdx=learn.railEver?(learn.railIdx+1)%RAIL_CUES.length:0;learn.railEver=true;learn.railUntil=clock+3.2;}
       else if(clock>=learn.railUntil){learn.railIdx=(learn.railIdx+1)%RAIL_CUES.length;learn.railUntil=clock+3.2;}
       return RAIL_CUES[learn.railIdx];
     }
     learn.railOn=false;
     if(tele.cornerReady)return {id:'lip',tag:'LAUNCH LIP',text:'Press Q at the lit lip',sub:'Corner launch · more clearance and height'};
     const zone=String(tele.zone||'');
     if(/ramp|kicker/i.test(zone)&&!t.airborne&&t.speed<(p.cornerMinSpeed||14.5))return {id:'ramp',tag:'RAMP',text:'Hold W to launch speed',sub:'Then press Q at the lit lip'};
     if(tele.overheadReady)return {id:'halo',tag:'HALO SPIN',text:'Shift + F · Halo spin',sub:'Clearance reached · keep the air'};
     if(tele.moonloopReady)return {id:'moonloop',tag:'MOONLOOP',text:'Press F · Moonloop',sub:'W burst open · F within 0.65 s'};
     // Tutorial carve, air momentum and bowl cues (28 Dec 2026): in the bowls (and on
     // the dive line in), teach the bowl wall carve, R in the air / Q to jump high and
     // E + R at the corner for the Moonwheel cartwheel; elsewhere teach the S + A/D
     // carve once per ride and R / Q in the air.
     const bowl=!quay&&C.bowlAt&&sim.z<C.coreZ0?C.bowlAt(sim.x,sim.z):null,bowlZone=!!bowl||!!(tele.bowlGuide&&tele.bowlGuide.active);
     // The E + R cartwheel cue shows at most 2.2 s in every 8 s, so the R / Q air and carve cues show more often.
     const rimReady=tele.rimCartwheelReady&&!t.rimCartwheel,rimNear=tele.rimCartwheelNear&&!t.rimCartwheel&&!t.wheel&&!t.flex;
     if(rimReady||rimNear){
       if(clock>=learn.cartNext){
         if(learn.cartOn<0)learn.cartOn=clock;
         if(clock-learn.cartOn<2.2)return rimReady?{id:'moonwheel',tag:'BOWL CORNER',text:'Press E + R to cartwheel the rim',sub:'Moonwheel · E + R at the corner of the bowl'}:{id:'moonwheel-near',tag:'BOWL CORNER',text:'E + R at the bowl corner cartwheels',sub:'Moonwheel · '+String(tele.rimCartwheelReason||'CLIMB TO RIM').toUpperCase()};
         learn.cartNext=clock+6;learn.cartOn=-1;
       }
     }else learn.cartOn=-1;
     if(t.airborne&&!t.wall&&!t.rail&&(bowlZone||(t.forwardSpeed||0)>4))return bowlZone?{id:'bowl-air',tag:'BOWL AIR',text:'R in the air · Q to jump high',sub:'R changes momentum when flying forward'}:{id:'air',tag:'AIR',text:'R in the air · Q to jump high',sub:'R changes momentum when flying forward'};
     if(t.reverse||t.sBrake||tele.carveActive||t.slidePhase||t.wall||t.rail)return null;
     if(bowlZone)return {id:'bowl-carve',tag:'BOWL CARVE',text:'Hold S + A/D to carve the bowl wall',sub:'Carve the curves · keep your speed'};
     if(!learn.carve&&t.speed>=8){learn.carve=true;learn.carveUntil=clock+5;}
     if(learn.carve&&clock<learn.carveUntil)return {id:'carve',tag:'CARVE',text:'Hold S + A/D to carve',sub:'Carve hard turns · ease off to get grip back'};
     // After the first carve cue, on the deck at speed, rotate the five land cues every 5 s.
     if(learn.carve&&clock>=learn.carveUntil&&t.speed>=5){
       if(learn.landNext<0){learn.landIdx=0;learn.landNext=clock+4;}
       else if(clock>=learn.landNext){learn.landIdx=(learn.landIdx+1)%LAND_CUES.length;learn.landNext=clock+4;}
       return LAND_CUES[learn.landIdx];
     }
     return null;
   }
   // Level 2 live line: the trick or gauge that is running right now.
   function liveNow(){
     const t=sim,tele=t.telemetry||{};
     const pc=v=>Math.round(clamp(v,0,1.5)*100)+'%';
     if(t.flex)return {tag:'VANITY SPLIT',text:Math.max(0,t.flex.t||0).toFixed(2)+' s',detail:'Timer running · let go before the ground'};
     if(t.wheel)return {tag:'MOONWHEEL',text:Math.max(0,t.wheel.t||0).toFixed(2)+' s',detail:'Rim spin · V splits have no timer on the wheel'};
     if(t.overhead)return {tag:'HALO SPIN',text:pc(t.overhead.progress),detail:'Completing the halo'};
     if(t.flipGrab)return {tag:'SERAPH SLING',text:pc(t.flipGrab.progress),detail:'Flip grab'};
     if(t.maneuver)return {tag:'AIR TRICK',text:pc(t.maneuver.progress),detail:String(t.maneuver.name||'Air trick')};
     if(t.airSpin&&Math.abs(t.airSpin.degrees||0)>2)return {tag:'SPIN',text:Math.round(t.airSpin.degrees)+'°',detail:'Space + C 180 · X 360 · land to lock'};
     if(t.groundSpin&&Math.abs(t.groundSpin.degrees||0)>2)return {tag:'DECK SPIN',text:Math.round(Math.abs(t.groundSpin.degrees||0))+'°',detail:t.groundSpin.locked?'Lock window':'Space + C 180 · X 360'};
     if(t.latchSpin)return {tag:'LATCH COMBO',text:Math.round(t.latchSpin.degrees||0)+'°',detail:String(t.latchSpin.entry?.name||'Latch combo')};
     if(t.retro)return {tag:'OPHANIM RETROSPIN',text:pc(t.retro.progress),detail:'Counterpropulsion'};
     if(t.rimCartwheel)return {tag:'MOONWHEEL',text:pc(t.rimCartwheel.progress),detail:'Magnet rim lock'};
     if(t.wall)return {tag:'MAGNETIC WALL',text:Math.round(t.wall.distance||0)+' m',detail:wallClimbKey(t)+' climbs · Q vaults'};
     if(t.rail)return {tag:'RAIL',text:Math.round(t.rail.distance||0)+' m',detail:'E holds · W thrusts · Q vaults'};
     if(t.driftBlend>.15&&Math.abs(t.slip)>.13)return {tag:'GRIP',text:'COUNTERSTEER',detail:'Slip '+(t.driftBlend>.5?'high':'rising')+' · grip returning'};
     if(t.buffUntil>t.time)return {tag:'DRIVE',text:'+'+Math.round((t.buffPower||0)*100)+'%',detail:'Clean trick drive · '+(t.buffUntil-t.time).toFixed(1)+' s'};
     if(t.slidePhase)return {tag:'GRIP',text:'SLIP',detail:'Ease A / D to recover grip'};
     if(t.airborne&&Array.isArray(t.combo)&&t.combo.length)return {tag:'COMBO',text:t.combo.map(v=>String(v.name||'')).filter(Boolean).join(' + '),detail:(t.overhead?'Halo '+pc(t.overhead.progress)+' · ':t.flip?'Rotation '+pc(t.flip.progress)+' · ':'')+(t.airTime||0).toFixed(2)+' s air'};
     if(tele.airBursts>0&&t.airborne)return {tag:'AIR',text:tele.airBursts+' HOVER BURSTS',detail:'W burst · F Moonloop'};
     return null;
   }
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
   // Quick 2D sparkles: every sparkle blinks in and out fast on its own short cycle
   // and the long skinny rays reach farther. 24 Dec 2026: about fourteen sparkles per
   // letter instead of twenty, so the per-frame fill and stroke load drops without
   // losing the double-sparkle look.
   function makeTitleSparkles(theme,serial,glyphCount){
     let sd=(Math.imul(serial,2654435761)+(theme==='halo'?7919:theme==='luxury'?3571:104729))>>>0;const rr=()=>{sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;};
     const pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon,tone=()=>{const t=pal.tone[Math.floor(rr()*pal.tone.length)];return {h:t[0],s:t[1],l:t[2]};};
     const n=Math.max(1,glyphCount|0),out=[];
     const star=(letter,corner,big,dot,ray)=>out.push({letter,corner,du:(rr()-.5)*1.35,dv:(rr()-.5)*1.25,big,dot,r:big?.075+rr()*.068:.032+rr()*.056,phase:rr(),rate:.9+rr()*1.3,duty:.58+rr()*.26,speed:2.4+rr()*4.8,born:rr()<.28?rr()*.72:0,ray,tone:tone()});
     for(let i=0;i<n;i++){
       for(let corner=0;corner<4;corner++){
         star(i,corner,true,false,3.1+rr()*2.8);
         star(i,corner,false,rr()<.14,2.1+rr()*2.5);
         if(rr()<.82)star(i,corner,false,rr()<.24,1.8+rr()*2.2);
       }
       for(let k=0;k<2;k++)star(i,Math.floor(rr()*4),false,k<1,0);
       star(i,Math.floor(rr()*4),true,false,3.4+rr()*3);
     }
     return out;
   }
   // Per-glyph sprites: each letter is built once as its own thin, rounded chrome
   // object (eroded blackletter mask, round-dilated puff, inner bevel, mirror bands).
   // Document-free environments (Node tests without a canvas mock) use a vector fallback.
   const titleGlyphCache=new Map(),titleSheenCache=new Map(),titleSparkGlowCache=new Map();
   function titleCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
   // Soft radial glow sprite for big sparkles: one small drawImage replaces a
   // shadowBlur call for every big sparkle on every frame.
   function titleSparkGlow(theme){
     if(titleSparkGlowCache.has(theme))return titleSparkGlowCache.get(theme);
     if(typeof document==='undefined'||!document.createElement)return null;
     const pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon,c=titleCanvas(64,64),x=c.getContext('2d'),rgb=(pal.sparkGlow.match(/\d+/g)||[132,184,244]).slice(0,3).join(','),g=x.createRadialGradient(32,32,0,32,32,32);
     g.addColorStop(0,'rgba('+rgb+',.9)');g.addColorStop(.34,'rgba('+rgb+',.36)');g.addColorStop(1,'rgba('+rgb+',0)');
     x.fillStyle=g;x.fillRect(0,0,64,64);titleSparkGlowCache.set(theme,c);return c;
   }
   function titleSheenSet(ch,theme){
     const key=theme+'|'+ch;if(titleSheenCache.has(key))return titleSheenCache.get(key);
     if(typeof document==='undefined'||!document.createElement)return null;
     if(document.fonts?.check&&!document.fonts.check('700 96px "Angel Gothic"'))return null;
     const em=TITLE_EM,cw=TITLE_CW,chh=TITLE_CH,bx=TITLE_BX,by=TITLE_BY,pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon;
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
     // Gloss panels stay at half resolution (they are soft gradients) to keep the cache light.
     const sw=Math.round(cw/2),sh=Math.round(chh/2),sheen=[];
     for(let p=0;p<4;p++){
       const sc=titleCanvas(sw,sh),sx=sc.getContext('2d');sx.drawImage(shape,0,0,sw,sh);sx.globalCompositeOperation='source-in';
       const cx0=(bx+(p/3-.5)*em*1.05)*.5,g=sx.createLinearGradient(cx0-em*.075,by*.5-em*.055,cx0+em*.075,by*.5+em*.055);
       g.addColorStop(0,'rgba(236,246,255,0)');g.addColorStop(.32,'rgba(236,246,255,.20)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(.64,'rgba(220,238,255,.40)');g.addColorStop(1,'rgba(236,246,255,0)');
       sx.fillStyle=g;sx.fillRect(0,0,sw,sh);sc.titleKind='sheen';sheen.push(sc);
     }
     // Tints are built once here and the mask is released: one less 300 x 300 canvas per letter.
     const tints={};
     for(const [k,c] of [['light','rgba(255,255,255,.96)'],['blue','rgba(176,220,255,.9)'],['dark','rgba(16,34,76,.84)']]){
       const tc=titleCanvas(cw,chh),tx=tc.getContext('2d');tx.drawImage(shape,0,0);tx.globalCompositeOperation='source-in';tx.fillStyle=c;tx.fillRect(0,0,cw,chh);tints[k]=tc;
     }
     // Soft blue glow silhouette for the turning letters, baked once (no runtime shadowBlur).
     const glow=titleCanvas(cw,chh),gw=glow.getContext('2d');gw.shadowColor=pal.glowSoft;gw.shadowBlur=em*.16;gw.drawImage(tints.blue,0,0);
     const set={shape,sheen,tints,glow,built:[]};titleSheenCache.set(key,set);return set;
   }
   // Chrome face: base gradient, rounded inner bevel, glossy radial bounce,
   // per-letter hard mirror bands and a crisp top glint. No dark outline.
   function titleFace(ch,theme,variant,base){
     const pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon,em=TITLE_EM,cw=TITLE_CW,chh=TITLE_CH,bx=TITLE_BX,by=TITLE_BY,{shape,tints}=base,lightC=tints.light,blueC=tints.blue,darkC=tints.dark;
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
     return face;
   }
   // Rounded metal side wall for the shallow depth and the slow letter turn.
   function titleSide(ch,theme,base){
     const pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon,em=TITLE_EM,cw=TITLE_CW,chh=TITLE_CH,bx=TITLE_BX,by=TITLE_BY,{shape,tints}=base,darkC=tints.dark,lightC=tints.light;
     const side=titleCanvas(cw,chh),sd=side.getContext('2d');sd.drawImage(shape,0,0);sd.globalCompositeOperation='source-in';
     const sg=sd.createLinearGradient(bx,by-em*.62,bx,by+em*.20);sg.addColorStop(0,pal.extrude[2]);sg.addColorStop(.3,pal.extrude[3]);sg.addColorStop(.55,pal.extrude[4]);sg.addColorStop(.8,pal.extrude[2]);sg.addColorStop(1,pal.extrude[0]);
     sd.fillStyle=sg;sd.fillRect(0,0,cw,chh);sd.globalCompositeOperation='source-atop';sd.globalAlpha=.34;sd.drawImage(darkC,em*.014,em*.018);sd.globalAlpha=.20;sd.drawImage(lightC,-em*.034,-em*.040);sd.globalAlpha=1;
     side.titleChar=ch;side.titleKind='side';side.titleEm=em;side.titleCw=cw;side.titleCh=chh;
     return side;
   }
   // One baked body sprite per letter variant: the three depth layers and the face with
   // its soft blue glow are composed once at build time, so a normal letter costs ONE
   // drawImage per frame and no shadowBlur. keepParts also keeps the face and side
   // sprites for the letters that turn in 3D; every other letter drops them.
   function titleGlyph(ch,theme,variant,keepParts){
     const key=theme+'|'+variant+'|'+ch;if(titleGlyphCache.has(key))return titleGlyphCache.get(key);
     const base=titleSheenSet(ch,theme);if(!base)return null;
     const pal=TITLE_PALETTES[theme]||TITLE_PALETTES.moon,em=TITLE_EM,cw=TITLE_CW,chh=TITLE_CH;
     const face=titleFace(ch,theme,variant,base),side=titleSide(ch,theme,base);
     const body=titleCanvas(cw,chh),bd=body.getContext('2d');
     for(let j=3;j>=1;j--){bd.globalAlpha=.60+.13*(3-j)/3;bd.drawImage(side,j*em*.012,j*em*.019);}
     bd.globalAlpha=1;bd.shadowColor=pal.glowSoft;bd.shadowBlur=em*.15;bd.drawImage(face,0,0);bd.shadowBlur=0;
     body.titleChar=ch;body.titleKind='face';body.titleEm=em;body.titleCw=cw;body.titleCh=chh;body.titleTheme=theme;
     const set={body,sheen:base.sheen,glow:base.glow,em,cw,ch:chh,bx:TITLE_BX,by:TITLE_BY,spin:keepParts?{face,side}:null};titleGlyphCache.set(key,set);
     // Once all three variants exist, the big shape and tint canvases are released.
     if(base.built){base.built[variant]=1;if(base.built[0]&&base.built[1]&&base.built[2]){base.shape=null;base.tints=null;}}
     return set;
   }
   function titleSpinGlyph(ch,theme,variant,set){
     if(set.spin)return set.spin;
     let base=titleSheenSet(ch,theme);if(!base)return null;
     // Rare fallback: a turning letter whose body was built without its parts, after the
     // sheen set released its shape and tints, rebuilds the sheen set once.
     if(!base.shape||!base.tints){titleSheenCache.delete(theme+'|'+ch);base=titleSheenSet(ch,theme);if(!base||!base.shape)return null;}
     set.spin={face:titleFace(ch,theme,variant,base),side:titleSide(ch,theme,base)};return set.spin;
   }
   // Prewarm: while no title is on screen, build the letter sprites for Moonloop, Halo
   // spin, Luxury Combo and Vanity Split one small step at a time (1.1 ms budget per
   // frame), so the first trick title does not build dozens of canvases in one dropped
   // frame. Letters that turn in any title of a theme keep their face and side sprites.
   const TITLE_WARM=[['moon','moonloop'],['halo','halospin'],['luxury','luxurycombo'],['moon','vanitysplit']];
   let titleWarmQ=null,titleWarmReady=false,titleWarmSpin={};
   function titleWarmStep(){
     if(titleWarmReady)return;
     if(typeof document==='undefined'||!document.createElement||typeof performance==='undefined')return;
     if(document.fonts?.check&&!document.fonts.check('700 96px "Angel Gothic"'))return;
     if(!titleWarmQ){
       titleWarmQ=[];titleWarmSpin={};const seen=new Set(),push=(ch,theme,variant)=>{const k=theme+'|'+variant+'|'+ch;if(!seen.has(k)){seen.add(k);titleWarmQ.push([ch,theme,variant]);}};
       for(const [theme,word] of TITLE_WARM){
         const chars=[...word],{spinIdx}=titleSlots(chars),spins=titleWarmSpin[theme]||(titleWarmSpin[theme]=[]);
         for(const v of spinIdx)if(!spins.includes(chars[v.at]))spins.push(chars[v.at]);
         for(let variant=0;variant<3;variant++)for(const ch of chars)if(ch!==' '&&ch!=='·')push(ch,theme,variant);
       }
       titleWarmQ.reverse();
     }
     const t0=performance.now();
     while(titleWarmQ.length){
       const job=titleWarmQ[titleWarmQ.length-1],spins=titleWarmSpin[job[1]],g=titleGlyph(job[0],job[1],job[2],!!(spins&&spins.includes(job[0])));
       if(!g){titleWarmQ=null;return;}
       titleWarmQ.pop();
       if(performance.now()-t0>1.1)break;
     }
     if(!titleWarmQ.length){titleWarmQ=null;titleWarmReady=true;}
   }
   function drawTitleSheen(ctx,g,gl,size,age,sweepX,alpha,pal,reflect){
     const sc=size/g.em,x0=-g.bx*sc,y0=-g.by*sc,ww=g.cw*sc,hh=g.ch*sc;
     ctx.save();ctx.globalCompositeOperation='lighter';
     // One bright reflection slides from letter to letter (the high metallic reflect
     // that transfers to the next letter), and the white-light sweep crosses it too.
     // Only the two strongest panels blit: the old loop drew two or three full glyph
     // masks per letter even when a panel was barely lit.
     const gp=((age*1.55-gl.phase+.55)%1+1)%1,gFlash=Math.pow(Math.sin(Math.PI*gp),2),gx=(-.72+1.44*gp)*size;
     const sweepLocal=(sweepX-gl.gx)/gl.scale;
     let a0=0,a1=0,i0=-1,i1=-1;
     for(let p=0;p<4;p++){
       const c=(p/3-.5)*size*1.05;
       const gs=Math.exp(-Math.pow((c-gx)/(size*.22),2))*gFlash;
       const ss=Math.exp(-Math.pow((c-sweepLocal)/(size*.42),2))*reflect;
       const wgt=Math.min(.88,gs*.68+ss*.80);
       if(wgt>a0){a1=a0;i1=i0;a0=wgt;i0=p;}else if(wgt>a1){a1=wgt;i1=p;}
     }
     if(i0>=0&&a0>.02){ctx.globalAlpha=alpha*a0;ctx.drawImage(g.sheen[i0],x0,y0,ww,hh);}
     if(i1>=0&&a1>.06){ctx.globalAlpha=alpha*a1;ctx.drawImage(g.sheen[i1],x0,y0,ww,hh);}
     ctx.restore();
   }
   // Spin-slot rule shared by the title and the prewarm queue: one or two letters
   // (never a space) turn slowly to the right during the marquee, showing their rounded
   // metal side; they settle before the title fades.
   function titleSlots(chars){
     const baseIdxs=[];for(let i=0;i<chars.length;i++)if(chars[i]!==' '&&chars[i]!=='·')baseIdxs.push(i);
     const letterCount=Math.max(1,baseIdxs.length);
     const spinCount=letterCount>=7?2:1,spinIdx=[];
     for(let slot=0;slot<spinCount;slot++){const at=baseIdxs[clamp(Math.floor(letterCount*(slot?.68:.28)),0,letterCount-1)];if(!spinIdx.some(v=>v.at===at))spinIdx.push({at,delay:slot?.12:0});}
     return {baseIdxs,letterCount,spinIdx};
   }
   function showTrickTitle(name,theme='moon'){
     titleSerial++;const lower=String(name).toLowerCase(),chars=[...lower],{baseIdxs,letterCount,spinIdx}=titleSlots(chars),glyphCount=letterCount;
     // The letters and spin slots are fixed once here, not rebuilt every frame.
     trickTitle={name:lower,theme,chars,baseIdxs,letterCount,spinIdx,start:clock,duration:3.2,inDur:.34,outDur:.68,sparkles:makeTitleSparkles(theme,titleSerial,glyphCount)};
   }
   function titleSparkle(ctx,x,y,rx,ry){ctx.beginPath();ctx.moveTo(x,y-ry);ctx.quadraticCurveTo(x+rx*.12,y-ry*.12,x+rx,y);ctx.quadraticCurveTo(x+rx*.12,y+ry*.12,x,y+ry);ctx.quadraticCurveTo(x-rx*.12,y+ry*.12,x-rx,y);ctx.quadraticCurveTo(x-rx*.12,y-ry*.12,x,y-ry);ctx.closePath();ctx.fill();}
   const titleGapPool=[],titleAnchors=[];
   function drawTrickTitle(ctx,w,h){
     if(!trickTitle)return;
     const age=clock-trickTitle.start,D=trickTitle.duration;
     if(age<0)return;if(age>=D){trickTitle=null;return;}
     const tIn=clamp(age/trickTitle.inDur,0,1),tOut=clamp((D-age)/trickTitle.outDur,0,1),enter=1-Math.pow(1-tIn,3),exit=tOut*tOut*(3-2*tOut),alpha=clamp(Math.min(enter,exit),0,1);
     if(alpha<=.002)return;
     const pal=TITLE_PALETTES[trickTitle.theme]||TITLE_PALETTES.moon,font=s=>'700 '+s+'px '+TITLE_FONT,chars=trickTitle.chars;
     let size=Math.max(36,Math.min(h*.166,w*.112,176)),track=size*TITLE_TRACK,lw;
     // Letter widths are measured once per pixel size (the base size and, on narrow
     // screens, the fitted size) and reused on every later frame.
     const setWidths=()=>{const cache=trickTitle.widths||(trickTitle.widths=[]);let hit=cache.find(e=>e.size===size);if(!hit){ctx.font=font(size);const w=chars.map(ch=>ch===' '?size*.44:ctx.measureText(ch).width);hit={size,lw:w,total:w.reduce((a,b)=>a+b,0)+track*(chars.length-1)};cache.push(hit);}lw=hit.lw;return hit.total;};
     let total=setWidths();
     // Fit one copy clear of the top-left HUD at the centred hold moment; the
     // looping marquee still carries copies in from the right and out to the left.
     const hudEdge=(w<=720?172:clamp(w*.20,180,270))+clamp(w*.025,12,48)+6,safeLeft=Math.min(hudEdge,w*.34),safeRight=Math.max(12,w*.02),availW=Math.max(w*.42,w-safeLeft-safeRight),cx=safeLeft+availW/2,maxW=availW*.94;
     if(total>maxW){size=Math.max(16,size*maxW/total);track=size*TITLE_TRACK;total=setWidths();}
     const centeredLeft=cx-total/2,gap=Math.max(size*2.2,centeredLeft,w-(centeredLeft+total)),tile=total+gap,progress=clamp(age/D,0,1),offset=progress*tile*.85;
     const baseLeft=centeredLeft+.5*tile*.85;
     const sweepP=clamp((age-.08)/Math.max(.1,D-.3),0,1),sweepX=-size+sweepP*(w+size*2);
     const reflect=clamp(.58+.42*clamp(age/1.2,0,1),0,1),rise=(1-enter)*h*.045-(1-exit)*h*.015;
     const cy=h*.205,arc=size*.115,glyphs=[],gapStars=titleGapPool,baseIdxs=trickTitle.baseIdxs,letterCount=trickTitle.letterCount,spinIdx=trickTitle.spinIdx;
     let glyphN=0,gapN=0;
     for(let i=0;i<chars.length;i++)if(titleAnchors[i])titleAnchors[i].length=0;
     for(let k=-2;k<=Math.ceil((w+total+gap*2)/tile)+2;k++){
       const copyLeft=baseLeft+k*tile-offset;
       if(copyLeft>w+size*.5||copyLeft+total<-size*.5)continue;
       const st=gapStars[gapN]||(gapStars[gapN]={});st.x=copyLeft+total+gap/2;st.y=cy+rise+Math.sin(age*1.9+k*.9)*size*.025;st.phase=k*1.7;gapN++;
       let x=copyLeft,baseIdx=0;const copyCenter=copyLeft+total/2;
       for(let i=0;i<chars.length;i++){const ch=chars[i],ww=lw[i];
         if(ch!==' '){
           const gx=x+ww/2,t=total?clamp((gx-copyCenter)/(total*.5),-1,1):0;
           if(gx+ww*.35>0&&gx-ww*.35<w){
             const bob=Math.sin(age*2+i*.82+k*.7)*size*.024,sway=Math.sin(age*1.45+i*.6+k*.5)*.018,asc='bdfhklt'.includes(ch),desc='gjpqy'.includes(ch),spinPick=spinIdx.find(v=>v.at===i),spin=!!spinPick,spinRaw=spin?clamp((age-.10-spinPick.delay)/(TITLE_SPIN_TIME-spinPick.delay),0,1):0,spinYaw=(1-Math.pow(1-spinRaw,2))*TITLE_SPIN_TURN;
             const gl={ch,base:baseIdx,gx,gy:cy+rise-arc*Math.cos(t*Math.PI*.5)+bob,ww,rot:t*.27+sway,scale:1+.028*Math.sin(age*2.4+i*.7+k*.4),top:asc?-size*.66:-size*.45,bot:desc?size*.24:size*.06,spin,yaw:spinYaw,variant:(baseIdx+k*2+titleSerial)%3,phase:baseIdx*.17};
             const list=titleAnchors[baseIdx]||(titleAnchors[baseIdx]=[]);list[list.length]=gl;glyphs[glyphN++]=gl;
           }
           baseIdx++;
         }
         x+=ww+track;
       }
     }
     const bandTop=cy-size*1.08,bandH=size*2.35;
     ctx.save();ctx.globalAlpha=alpha;ctx.lineJoin='round';ctx.lineCap='round';
     // Each letter draws as its own small chrome object: the rounded depth, puffy
     // bevel, per-letter mirror pattern and the soft blue glow are baked into one body
     // sprite, so a normal letter is ONE drawImage with no runtime shadowBlur, and a
     // moving glint still passes to the next letter. No dark outline, no navy backdrop.
     for(let index=0;index<glyphN;index++){
       const gl=glyphs[index],g=titleGlyph(gl.ch,trickTitle.theme,gl.variant,gl.spin);
       const yaw=gl.yaw||0,cosY=Math.cos(yaw),sinY=Math.sin(yaw);
       gl.absCos=Math.abs(cosY);
       ctx.save();ctx.translate(gl.gx,gl.gy);ctx.rotate(gl.rot);ctx.scale(gl.scale,gl.scale);
       if(g){
         const sc=size/g.em,bx=g.bx*sc,by=g.by*sc,ww=g.cw*sc,hh=g.ch*sc;
         if(gl.spin){
           // Slow horizontal turn to the right: baked glow, five rounded side layers and the squashed face.
           const parts=titleSpinGlyph(gl.ch,trickTitle.theme,gl.variant,g),dep=size*.095,layers=5;
           if(parts){
             ctx.save();ctx.scale(cosY,1);ctx.globalAlpha=alpha*.72;ctx.drawImage(g.glow,-bx,-by,ww,hh);ctx.restore();
             for(let j=layers;j>=1;j--){
               const z=-dep+2*dep*(j/(layers+1));
               ctx.save();ctx.translate(z*sinY,0);ctx.scale(cosY,1);ctx.globalAlpha=alpha*.96;ctx.drawImage(parts.side,-bx,-by,ww,hh);ctx.restore();
             }
             ctx.save();ctx.translate(dep*sinY,0);ctx.scale(cosY,1);ctx.globalAlpha=alpha*(cosY<0?.86:1);ctx.drawImage(parts.face,-bx,-by,ww,hh);ctx.restore();
           }
           drawTitleSheen(ctx,g,gl,size,age,sweepX,alpha,pal,reflect);
         } else {
           ctx.globalAlpha=alpha;ctx.drawImage(g.body,-bx,-by,ww,hh);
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
     }
     // Y2K sparkles (2D): quick blink cycles and long skinny rays fixed to one
     // diagonal direction. Big stars glow through a baked sprite and every small star
     // casts only a core ray, so no sparkle uses shadowBlur; the glyph anchors are
     // grouped once per frame instead of filtered for every sparkle.
     ctx.save();ctx.globalCompositeOperation='lighter';
     const ux=Math.cos(TITLE_RAY_ANGLE),uy=Math.sin(TITLE_RAY_ANGLE),mult=clamp(.6+.6*reflect,0,1.25),sparkGlow=titleSparkGlow(trickTitle.theme);
     for(let gi=0;gi<gapN;gi++){
       const st=gapStars[gi];
       if(st.x<-size||st.x>w+size)continue;
       const tw=.4+.6*(.5+.5*Math.sin(age*3.1+st.phase)),sr=size*.075*(.65+.55*tw);
       if(sparkGlow){ctx.globalAlpha=alpha*.5;ctx.drawImage(sparkGlow,st.x-sr*3.1,st.y-sr*3.1,sr*6.2,sr*6.2);ctx.globalAlpha=alpha;}
       ctx.fillStyle='rgba(236,245,255,.9)';ctx.strokeStyle='rgba(255,255,255,.72)';ctx.lineWidth=Math.max(.5,size*.006);
       ctx.beginPath();ctx.moveTo(st.x-ux*sr*4.7,st.y-uy*sr*4.7);ctx.lineTo(st.x+ux*sr*4.7,st.y+uy*sr*4.7);ctx.stroke();
       titleSparkle(ctx,st.x,st.y,sr*.85,sr*1.15);
     }
     for(const sp of trickTitle.sparkles){
       if(age<sp.born)continue;
       const cyc=((age*sp.rate+sp.phase)%1+1)%1;if(cyc>sp.duty)continue;
       const life=age-sp.born,intro=clamp(life/.16,0,1),tw=Math.pow(Math.sin(Math.PI*cyc/sp.duty),1.25),rr=size*sp.r*(.66+.52*tw)*intro*(sp.big?1.14:1);
       if(rr<.35)continue;
       const anchors=titleAnchors[sp.letter%letterCount];if(!anchors||!anchors.length)continue;
       for(let ai=0;ai<anchors.length;ai++){
         const gl=anchors[ai],left=sp.corner===0||sp.corner===2,top=sp.corner<2;
         const ox=(left?-1:1)*gl.ww*.54*(.38+.62*gl.absCos)+sp.du*size*.085,oy=(top?gl.top:gl.bot)+sp.dv*size*.075;
         const cr=Math.cos(gl.rot),sr=Math.sin(gl.rot),px=gl.gx+(ox*cr-oy*sr)*gl.scale,py=gl.gy+(ox*sr+oy*cr)*gl.scale+Math.sin(age*1.4+sp.phase)*size*.018;
         const a=clamp(intro*(sp.big?.95:.78)*(.35+.65*tw),0,1);
         if(a<.02)continue;
         if(sp.big&&sparkGlow&&rr>size*.09&&a>.2){const gr=rr*3.4;ctx.globalAlpha=alpha*.45*Math.min(1,a*1.25);ctx.drawImage(sparkGlow,px-gr,py-gr,gr*2,gr*2);ctx.globalAlpha=alpha;}
         ctx.fillStyle='hsla('+sp.tone.h+','+sp.tone.s+'%,'+Math.round(sp.tone.l+5*tw)+'%,'+a.toFixed(2)+')';
         if(sp.ray>0&&!sp.dot){
           const len=rr*sp.ray*(1.55+.35*Math.sin(age*sp.speed*.8+sp.phase)),lw=Math.max(.5,size*.0062*(sp.big?1.15:.8));
           ctx.lineCap='round';
           if(sp.big){ctx.strokeStyle='hsla('+sp.tone.h+','+Math.max(0,sp.tone.s-16)+'%,'+(sp.tone.l+3)+'%,'+(a*.25).toFixed(3)+')';ctx.lineWidth=lw*3.4;ctx.beginPath();ctx.moveTo(px-ux*len,py-uy*len);ctx.lineTo(px+ux*len,py+uy*len);ctx.stroke();}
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
     const frame=Math.floor(clock*24),gseed=(Math.imul(titleSerial,2246822519)+Math.imul(frame,3266489917)+97531)>>>0;
     const grains=Math.round(clamp(76*(w/1000),48,132));
     // Batched grain: all dark speckles fill as one path and all light speckles as
     // another, so the lo-fi shimmer costs two fills per frame instead of ~100.
     for(let pass=0;pass<2;pass++){
       let gs=gseed;const gr=()=>{gs=(Math.imul(gs,1664525)+1013904223)>>>0;return gs/4294967296;};
       ctx.beginPath();let any=false;
       for(let i=0;i<grains;i++){
         const gx=gr()*w,gy=bandTop+gr()*bandH,rad=(.35+gr()*.9)*Math.max(.7,size/95),dark=i%4===0;gr();
         if(dark===(pass===0)){ctx.moveTo(gx+rad,gy);ctx.arc(gx,gy,rad,0,TAU);any=true;}
       }
       if(any){ctx.globalCompositeOperation=pass===0?'source-over':'lighter';ctx.fillStyle=pass===0?'rgba(8,14,28,.09)':'rgba(240,247,255,.10)';ctx.fill();}
     }
     ctx.restore();
   }
   // Y2K "2000" numerals for the Vanity Split timer: italic condensed bold digits
   // with a white-to-royal-blue chrome face, a hard navy 3D block drop, an ice rim,
   // a white gloss band, a moving glint, a halftone dot bar, two sparkles and a
   // small italic caption, like the 2000 numerals on the Cyberworld poster.
   const CHROME_FONT='"Arial Narrow","Helvetica Neue","Liberation Sans Narrow",Arial,sans-serif';
   function chromeTime(ctx,text,x,y,size,alpha,age,label){
     if(!text||alpha<=.004)return;
     const fam=CHROME_FONT,steps=10;
     ctx.save();ctx.globalAlpha=alpha;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.lineCap='round';
     ctx.font='italic 900 '+size+'px '+fam;
     const tw=ctx.measureText(text).width;
     // soft electric-blue aura behind the block numerals
     ctx.save();ctx.shadowColor='rgba(64,146,255,.9)';ctx.shadowBlur=size*.42;ctx.fillStyle='rgba(12,44,120,.30)';ctx.fillText(text,x,y);ctx.restore();
     // hard navy extrusion: the 3D block drop of the poster numerals
     for(let j=steps;j>=1;j--){const k=j/steps;ctx.fillStyle='rgb('+Math.round(8+16*(1-k))+','+Math.round(30+36*(1-k))+','+Math.round(112+78*(1-k))+')';ctx.fillText(text,x+size*.014*k,y+size*.135*k);}
     // ice rim and chrome face
     ctx.strokeStyle='rgba(228,246,255,.96)';ctx.lineWidth=Math.max(1.4,size*.03);ctx.strokeText(text,x,y);
     const face=ctx.createLinearGradient(0,y-size*.80,0,y+size*.06);
     for(const [o,c] of [[0,'#ffffff'],[.13,'#e4f5ff'],[.29,'#96d0ff'],[.45,'#4b9cf2'],[.55,'#1c5fd6'],[.63,'#0b369e'],[.78,'#2664cf'],[.90,'#93c9ff'],[1,'#f4fcff']])face.addColorStop(o,c);
     ctx.fillStyle=face;ctx.fillText(text,x,y);
     // white gloss band on the upper half
     const gloss=ctx.createLinearGradient(0,y-size*.80,0,y-size*.08);
     gloss.addColorStop(0,'rgba(255,255,255,0)');gloss.addColorStop(.24,'rgba(255,255,255,.8)');gloss.addColorStop(.5,'rgba(255,255,255,.14)');gloss.addColorStop(1,'rgba(255,255,255,0)');
     ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=gloss;ctx.fillText(text,x,y);ctx.restore();
     // moving specular glint across the numerals
     const sw=((age*.45)%1+1)%1,gx=x-tw*.5+sw*(tw+size*1.25)-size*.12,gl=ctx.createLinearGradient(gx-size*.4,0,gx+size*.4,0);
     gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(.5,'rgba(255,255,255,.88)');gl.addColorStop(1,'rgba(255,255,255,0)');
     ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=gl;ctx.fillText(text,x,y);ctx.restore();
     // halftone underline bar: blue dots that taper toward both ends
     const dots=Math.max(11,Math.round(tw/(size*.12))),dy=y+size*.26,dr=size*.036;
     for(let j=0;j<dots;j++){const u=dots>1?j/(dots-1):.5,px=x+(u-.5)*tw*.96,rr=dr*(.25+.75*Math.sin(Math.PI*u));ctx.fillStyle='rgba(36,96,214,'+(.7*alpha).toFixed(3)+')';ctx.beginPath();ctx.arc(px,dy,rr,0,TAU);ctx.fill();}
     // two four-point Y2K sparkles on opposite corners
     ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(236,248,255,.92)';ctx.shadowColor='rgba(108,178,255,.95)';ctx.shadowBlur=size*.24;
     titleSparkle(ctx,x+tw*.5+size*.07,y-size*.66,size*.085,size*.14);titleSparkle(ctx,x-tw*.5-size*.08,y-size*.04,size*.055,size*.1);
     ctx.restore();
     // small italic caption under the halftone bar
     if(label){const ls=Math.max(1,Math.round(size*.085));ctx.font='italic 900 '+Math.max(10,Math.round(size*.16))+'px '+fam;ctx.textAlign='left';
       const ws=[...label].map(ch=>ctx.measureText(ch).width),lwT=ws.reduce((a,b)=>a+b,0)+ls*(label.length-1),ly=y+size*.46;
       const lg=ctx.createLinearGradient(0,ly-size*.16,0,ly+.02);lg.addColorStop(0,'rgba(246,252,255,.97)');lg.addColorStop(.55,'rgba(118,186,255,.96)');lg.addColorStop(1,'rgba(14,52,156,.96)');
       ctx.fillStyle=lg;let lx=x-lwT/2;[...label].forEach((ch,j)=>{ctx.fillText(ch,lx,ly);lx+=ws[j]+ls;});ctx.textAlign='center';}
     ctx.restore();
   }
   // Live Vanity Split timer during the hold, then the frozen total (seconds and
   // milliseconds) in the big chrome "2000" numerals after a clean release.
   function drawFlexReadout(ctx,w,h){
     const safeLeft=(w<=720?172:clamp(w*.20,180,270))+clamp(w*.025,12,48)+6,availW=Math.max(w*.42,w-safeLeft-12),cx=safeLeft+availW/2;
     // The Lido Sunwheel split is the one split with no countdown and no frozen readout.
     if(sim.wheel)return;
     if(sim.flex&&!sim.fallen){
       const t=Math.max(0,sim.flex.t),ms=Math.round(t*1000),txt=(ms/1000).toFixed(3),size=clamp(Math.min(h*.105,w*.2),34,104);
       chromeTime(ctx,txt,cx,h*.43,size*(1+.05*(1-clamp(t/.14,0,1))),clamp(t/.1,0,1),clock,'V \u00b7 VANITY SPLIT');
       return;
     }
     if(!flexReadout)return;
     const age=clock-flexReadout.start,D=flexReadout.duration;
     if(age<0)return;if(age>=D){flexReadout=null;return;}
     const aIn=clamp(age/.16,0,1),aOut=clamp((D-age)/.55,0,1),ms=flexReadout.ms,size=clamp(Math.min(h*.15,w*.24),44,150);
     chromeTime(ctx,Math.floor(ms/1000)+'.'+String(ms%1000).padStart(3,'0'),cx,h*.42+(1-aIn)*h*.02,size*(1+.08*(1-aIn)),Math.min(aIn,aOut),age,'SECONDS');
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
     if(e.type==='luxury-step')burst(t,Math.round(18*FX.sparks),.85,196);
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
     if(e.type==='wheel-launch'){boostPulse=Math.max(boostPulse,.85);burst(t,Math.round(34*FX.sparks),1.25,285);}
     if(e.type==='flex-enter')burst(t,Math.round(16*FX.sparks),.85,214);
     if(e.type==='flex-exit'&&e.clean){boostPulse=Math.max(boostPulse,.82);burst(t,Math.round(52*FX.sparks),1.4,212);}
     if(e.type==='flex-fall'){impactPulse=Math.min(1,.5);burst(t,Math.round(38*FX.sparks),1.3,22);}
   }
   // Bowl dive arrows: pick the guide whose approach line is closest to her current
   // angle and path, then gently trim sideways speed toward that line.
   function pickDive(t){
     if(quay||!guides.length||t.wall||t.rail||t.reverse||t.airborne||t.groundSpin)return null;
     if(t.z>C.coreZ0-1)return null;if(rawTerrain(t.x,t.z).height<-1)return null;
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
     // 24 Dec 2026: the rumble builds with speed too (12% at a crawl, full from 24 m/s on),
     // so the launch stays calm until her speed picks up.
     const thrustOn=!t.airborne&&!t.wall&&(t.telemetry.thrust||0)>20;
     const want=thrustOn?clamp(((t.telemetry.accel||0)+3)/15,0,1)*clamp((t.speed-2)/22,.12,1):0;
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
     // W helix sparkles and Q plasma burst (24 Dec 2026).
     emitHelix(t,dt);
     for(const q of qPlasma){q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const kq=Math.exp(-2.6*dt);q.vx*=kq;q.vz*=kq;q.vy-=1.1*S*dt;}
     qPlasma=qPlasma.filter(q=>t.time-q.born>=0&&t.time-q.born<q.life);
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
     const start=position||C.starts[route]||C.starts[profile.route],surface=quay?quayTerrain(start.x,start.z):rawTerrain(start.x,start.z);
     sim=P.createState(p,{x:start.x,z:start.z,y:(start.y??surface.height)+p.hoverHeight,yaw:start.yaw??0});
     heading=sim.yaw;lastDir=1;clearFX();tut.id='';tut.until=-100;learn.carve=false;learn.carveUntil=-100;learn.railOn=false;learn.railEver=false;learn.railIdx=0;learn.railUntil=-100;learn.landIdx=0;learn.landNext=-1;learn.cartOn=-1;learn.cartNext=-100;judgeFeed=[];notice='';noticeUntil=0;
     sync();
   }
   function sync(){
     state.x=sim.x*S;state.z=sim.z*S;state.yaw=sim.yaw+Math.PI;state.face=state.yaw;
     if(state.mobility)state.mobility.best=Math.max(state.mobility.best||0,sim.score);
   }
   // Draw the wake on the ride overlay. Same eye/aim/fov as the engine camera.
   function paint(ctx,view){
     if(!ctx)return;const {eye,aim,fov,width:w,height:h,still,roll}=view||{};ctx.clearRect(0,0,w,h);if(still)return;
     const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
     const z=norm(sub(eye,aim));let x=norm(cross([0,1,0],z)),y=cross(z,x);if(roll){const rc=Math.cos(roll),rs=Math.sin(roll),ox=x,oy=y;x=[ox[0]*rc+oy[0]*rs,ox[1]*rc+oy[1]*rs,ox[2]*rc+oy[2]*rs];y=[oy[0]*rc-ox[0]*rs,oy[1]*rc-ox[1]*rs,oy[2]*rc-ox[2]*rs];}const s=1/Math.tan(fov/2),aspect=w/h,scale=clamp(h/760,.7,1.35),near=.12,now=sim.time,luxNow=!!(sim.luxuryCombo||sim.telemetry?.luxuryCombo);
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
      // Ground reflection pool (23 Dec 2026): the board keeps only a trace of
      // its own light (the 3D underglow). The light we see lives on the ground.
      // Its anchor is smoothed in time, so it trails the board instead of moving
      // rigidly with it, and it lies in the ground plane (the ellipse follows
      // the real ground surface, never the board tilt or roll). It is much more
      // saturated than before and fades out to translucent at the rim. The old
      // ring around the board and the old rectangular glow column are gone.
      const bp=[sim.x*S,sim.y*S,sim.z*S],yawB=(sim.wall?sim.wallHeading:sim.yaw)+(sim.groundSpinYaw||0)+(sim.retroYaw||0)+(sim.latchSpinYaw||0)+(sim.wheelYaw||0),clr=quay?quayTerrain(sim.x,sim.z).height:rawTerrain(sim.x,sim.z).height;
      {const pdt=now-poolAt;poolAt=now;if(poolX===null||still){poolX=sim.x;poolZ=sim.z;}else if(pdt>0&&pdt<.3){const kk=1-Math.exp(-pdt/.17);poolX+=(sim.x-poolX)*kk;poolZ+=(sim.z-poolZ)*kk;}}
      const tp=quay?quayTerrain(poolX,poolZ):rawTerrain(poolX,poolZ),pclr=tp.height,pgy=quay?pclr*S+.02:(pclr+.05)*S,ground=[poolX*S,pgy,poolZ*S],gv=toView(ground);
      function boardSilhouette(){
        // Same chain as pose(): base (yaw, lift) -> tilt (wall tilt + board roll) -> pivot
        // (spin, pitch, board tilt; trick yaw, overhead yaw; roll; lift, grab back) -> Vanity
        // Split. Every triangle of the real board mesh (holeTris) is projected to the
        // screen; their union is the exact board silhouette on screen. 25 Dec 2026: the
        // ground light is no longer clipped to a hull hole; instead the light is erased
        // behind this silhouette (destination-out), so the pool glows right up to the
        // deck all around it, with no dark slab or gap, and no light sits on the board.
        const pr=[-(sim.spin+sim.pitch+boardTilt),sim.trickYaw+sim.overheadYaw,sim.roll],pp=[0,sim.overheadLift*.92,-(sim.grabBack||0)*(p.flipGrabBack??.62)];
        if(sim.flexPose>.001){const fx=clamp(sim.flexPose,0,1),by=.98,bz=.42;pp[1]+=(by-pp[1])*fx;pp[2]+=(bz-pp[2])*fx;pr[0]+=(-.07-pr[0])*fx;pr[1]+=(Math.PI*.5-pr[1])*fx;pr[2]*=(1-fx);}
        const baseP=[bp[0],(sim.y+RIDE_HOVER_LIFT)*S,bp[2]],rollT=(sim.wallTilt||0)+boardRoll;
        // The pose rotations and the camera are multiplied once per frame, then every
        // triangle vertex is a single matrix-vector product (same chain and values).
        const c1=Math.cos(pr[0]),s1=Math.sin(pr[0]),c2=Math.cos(pr[1]),s2=Math.sin(pr[1]),c3=Math.cos(pr[2]),s3=Math.sin(pr[2]);
        const m00=c2*c3,m01=-c2*s3,m02=s2,m10=c1*s3+s1*s2*c3,m11=c1*c3-s1*s2*s3,m12=-s1*c2,m20=s1*s3-c1*s2*c3,m21=s1*c3+c1*s2*s3,m22=c1*c2;
        const cR=Math.cos(rollT),sR=Math.sin(rollT),cY=Math.cos(yawB),sY=Math.sin(yawB);
        const a00=cY*cR,a01=-cY*sR,a02=sY,a10=sR,a11=cR,a20=-sY*cR,a21=sY*sR,a22=cY;
        const p00=a00*m00+a01*m10+a02*m20,p01=a00*m01+a01*m11+a02*m21,p02=a00*m02+a01*m12+a02*m22;
        const p10=a10*m00+a11*m10,p11=a10*m01+a11*m11,p12=a10*m02+a11*m12;
        const p20=a20*m00+a21*m10+a22*m20,p21=a20*m01+a21*m11+a22*m21,p22=a20*m02+a21*m12+a22*m22;
        const qx=a00*pp[0]+a01*pp[1]+a02*pp[2]+baseP[0]-eye[0],qy=a10*pp[0]+a11*pp[1]+baseP[1]-eye[1],qz=a20*pp[0]+a21*pp[1]+a22*pp[2]+baseP[2]-eye[2];
        const v00=x[0]*p00+x[1]*p10+x[2]*p20,v01=x[0]*p01+x[1]*p11+x[2]*p21,v02=x[0]*p02+x[1]*p12+x[2]*p22,o0=x[0]*qx+x[1]*qy+x[2]*qz;
        const v10=y[0]*p00+y[1]*p10+y[2]*p20,v11=y[0]*p01+y[1]*p11+y[2]*p21,v12=y[0]*p02+y[1]*p12+y[2]*p22,o1=y[0]*qx+y[1]*qy+y[2]*qz;
        const v20=-(z[0]*p00+z[1]*p10+z[2]*p20),v21=-(z[0]*p01+z[1]*p11+z[2]*p21),v22=-(z[0]*p02+z[1]*p12+z[2]*p22),o2=-(z[0]*qx+z[1]*qy+z[2]*qz);
        const fxw=(s/aspect)*w*.5,hfw=w*.5,fyh=s*h*.5,hfh=h*.5;
        let n=0;
        for(const t of holeTris){
          const o=n*6;let ok=true;
          for(let k=0;k<3;k++){
            const vx=v00*t[k*3]+v01*t[k*3+1]+v02*t[k*3+2]+o0,vy=v10*t[k*3]+v11*t[k*3+1]+v12*t[k*3+2]+o1,vz=v20*t[k*3]+v21*t[k*3+1]+v22*t[k*3+2]+o2;
            if(vz<=near){ok=false;break;}
            holePool[o+k*2]=fxw*(vx/vz)+hfw;holePool[o+k*2+1]=hfh-fyh*(vy/vz);
          }
          if(!ok)continue;
          // Wind every screen triangle the same way so one nonzero fill is their union.
          if((holePool[o+2]-holePool[o])*(holePool[o+5]-holePool[o+1])-(holePool[o+4]-holePool[o])*(holePool[o+3]-holePool[o+1])<0){
            const ax=holePool[o+2],ay=holePool[o+3];holePool[o+2]=holePool[o+4];holePool[o+3]=holePool[o+5];holePool[o+4]=ax;holePool[o+5]=ay;
          }
          n++;
        }
        return n;
      }
      function eraseBoardLight(){
        if(typeof ctx.fill!=="function"||typeof ctx.closePath!=="function")return;
        const n=boardSilhouette();if(!n)return;
        ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
        ctx.beginPath();
        for(let i=0;i<n*6;i+=6){ctx.moveTo(holePool[i],holePool[i+1]);ctx.lineTo(holePool[i+2],holePool[i+3]);ctx.lineTo(holePool[i+4],holePool[i+5]);}
        ctx.fill();ctx.restore();
      }
      if(gv[2]>near){
        const gc=toScreen(gv),ppm=s*Math.min(w,h)*.5/gv[2],gk=clamp((sim.y-pclr)/p.hoverHeight,.4,1.6),pulse=.88+.12*Math.sin(now*5.2),alt=clamp((sim.y-clr-p.hoverHeight)/(p.hoverHeight*3),0,1),fade=1-.5*alt,lux=luxNow?1.16:1,wide=(.96+.3*Math.min(sim.speed/46,1))*S*ppm*pulse*gk*lux*(1+.2*alt);
        if(gc[0]>-wide*4.6&&gc[0]<w+wide*4.6&&gc[1]>-wide*4.6&&gc[1]<h+wide*4.6){
          ctx.save();
          // Ground-plane ellipse: project the pool rim along the real ground
          // around the anchor (slope direction on a hill, travel direction on
          // flat ground), so the reflection lies in the ground surface and
          // never tilts or turns with the board.
          const e=2.2,sl=quay?0:Math.hypot(tp.slopeX,tp.slopeZ),spd=Math.hypot(sim.vx,sim.vz),gdx=sl>.02?tp.slopeX/sl:(spd>.2?sim.vx/spd:0),gdz=sl>.02?tp.slopeZ/sl:(spd>.2?sim.vz/spd:1);
          const gAt=(x,z)=>quay?[x*S,quayTerrain(x,z).height*S+.025,z*S]:[x*S,(rawTerrain(x,z).height+.05)*S,z*S];
          const va=toView(gAt(poolX+gdx*e,poolZ+gdz*e)),vb=toView(gAt(poolX-gdx*e,poolZ-gdz*e)),vc=toView(gAt(poolX-gdz*e,poolZ+gdx*e)),vd=toView(gAt(poolX+gdz*e,poolZ-gdx*e));
          let strA=1,strB=1,ang=0,ux=1,uy=0;
          if(va[2]>near&&vb[2]>near&&vc[2]>near&&vd[2]>near){const sa=toScreen(va),sb=toScreen(vb),sc=toScreen(vc),sd=toScreen(vd),ax=sa[0]-sb[0],ay=sa[1]-sb[1],bx=sc[0]-sd[0],by=sc[1]-sd[1],la=Math.hypot(ax,ay)||1,lb=Math.hypot(bx,by)||1;strA=clamp(la/(2*e*S*ppm),.45,1.95);strB=clamp(lb/(2*e*S*ppm),.45,1.95);ang=Math.atan2(ay,ax);ux=ax/la;uy=ay/la;}
          // Living Spectrum ground rings (23 Dec 2026): the same ring stack,
          // opacities and gradient as before, now coloured from the seven Living
          // Spectrum hues of Chromatic Resonance. The colours cycle with time and
          // step around the pool, so several spectrum colours glow on the ground
          // at once (rose, peach, custard, mint, sky, lilac, orchid).
          // Thornscript (24 Dec 2026): Lance's board trades the spectrum for its
          // own phosphorescent greens and blue-greens (acid lime, chartreuse,
          // phosphor green, spring green, sea-glass mint, aqua, blue-green), so
          // every light ring under it is a shade of green or blue-green. Moonmilk
          // and the other boards keep the Living Spectrum; the trail, plasma,
          // helix and spark colours are untouched.
          const LS=[[334,100,76],[27,100,74],[52,100,81],[148,84,75],[196,100,74],[244,100,81],[283,100,82]];
          const TS=[[82,100,66],[100,100,74],[122,100,64],[142,100,72],[156,100,66],[172,100,72],[188,100,64]];
          const ringTab=id==='thornscript'?TS:LS;
          const lsCol=(u,deep)=>{const f=((u%1)+1)%1*7,i=Math.floor(f),a=f-i,c0=ringTab[i],c1=ringTab[(i+1)%7],dh=((c1[0]-c0[0]+540)%360)-180,h=((c0[0]+dh*a)%360+360)%360,s=c0[1]+(c1[1]-c0[1])*a,l=c0[2]+(c1[2]-c0[2])*a-(deep||0);return 'hsla('+h.toFixed(1)+','+s.toFixed(0)+'%,'+Math.max(48,Math.min(90,l)).toFixed(0)+'%,';};
          const ring=(k,a,u,deep,dx=0,dy=0)=>{const rx=Math.max(.5,wide*k*strA),ry=Math.max(.5,wide*k*strB);ctx.fillStyle=lsCol(now*.13+u,deep)+clamp(a*fade,0,1).toFixed(3)+')';ctx.beginPath();if(typeof ctx.ellipse==='function')ctx.ellipse(gc[0]+dx,gc[1]+dy,rx,ry,ang,0,Math.PI*2);else ctx.arc(gc[0]+dx,gc[1]+dy,Math.max(rx,ry),0,Math.PI*2);ctx.fill();};
          [[3.6,.045],[3.2,.06],[2.85,.08],[2.5,.105],[2.2,.13],[1.9,.165],[1.62,.2],[1.36,.235],[1.12,.27],[.9,.31],[.68,.35],[.46,.38],[.28,.4],[.14,.38]].forEach(([k,a],i)=>{ring(k,a,i*.19,i>=8?8:i>=4?4:0);});
          for(const [sgn,u] of [[-1,2.4],[1,5.1]])ring(.6,.2,u,2,ux*wide*.5*sgn,uy*wide*.5*sgn);
          ctx.restore();
          // Erase the ground light behind the board silhouette only: the pool glows all
          // around the deck and nothing sits on it.
          eraseBoardLight();
        }
      }
     // Pool starlight: tiny pastel stars twinkle on the bowl floors and walls.
     for(const st of stars){if(Math.abs(st.x-sim.x)+Math.abs(st.z-sim.z)>140)continue;const c=toView([st.x*S,st.y*S,st.z*S]);if(c[2]<near)continue;const q=toScreen(c);if(q[0]<-10||q[0]>w+10||q[1]<-10||q[1]>h+10)continue;const tw=.35+.65*(.5+.5*Math.sin(now*1.7+st.phase)),ppS=s*Math.min(w,h)*.5/c[2],rr=clamp(st.size*ppS*.028,.5,3.2);ctx.fillStyle='hsla('+st.hue+',100%,88%,'+clamp(tw*.55,0,1)+')';ctx.beginPath();ctx.arc(q[0],q[1],rr,0,Math.PI*2);ctx.fill();}
     // Lavender plasma wisps trailing from the back of the board.
     for(const q of plasma){const age=now-q.born;if(!(age>=0&&age<q.life))continue;const f=1-age/q.life,tail=[q.x-q.vx*.055,q.y-q.vy*.055,q.z-q.vz*.055],head=[q.x,q.y,q.z],cvq=toView(head);if(cvq[2]<near)continue;const sq=toScreen(cvq),ppq=s*Math.min(w,h)*.5/cvq[2],rq=Math.max(.6,q.size*ppq*(.7+age*1.5)),hue=(q.hue+age*36)%360,a=f*f;if(sq[0]<-rq*3||sq[0]>w+rq*3||sq[1]<-rq*3||sq[1]>h+rq*3)continue;ctx.fillStyle='hsla('+hue+',100%,78%,'+clamp(a*.14,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq*1.8,0,Math.PI*2);ctx.fill();ctx.fillStyle='hsla('+(hue+18)+',100%,86%,'+clamp(a*.24,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq,0,Math.PI*2);ctx.fill();ctx.fillStyle='hsla('+(hue+42)+',100%,93%,'+clamp(a*.4,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq*.5,0,Math.PI*2);ctx.fill();if(f>.25)line(tail,head,'hsla('+hue+',100%,88%,'+clamp(a*.5,0,1)+')',(1.2+a*2.2)*scale);}
     // Q plasma burst from the tail (24 Dec 2026): additive streaks and hot cores in
     // cyan / pink / yellow / neon green for Moonmilk, phosphorescent green for Thornscript.
     for(const q of qPlasma){const age=now-q.born;if(!(age>=0&&age<q.life))continue;const f=1-age/q.life,cv=toView([q.x,q.y,q.z]);if(cv[2]<near)continue;const sq=toScreen(cv),ppq=s*Math.min(w,h)*.5/cv[2],rq=Math.max(.6,q.size*ppq*(.62+age*1.5)),hue=(q.hue+age*26)%360,a=f*f;if(sq[0]<-rq*5||sq[0]>w+rq*5||sq[1]<-rq*5||sq[1]>h+rq*5)continue;const ta=[q.x-q.vx*.038,q.y-q.vy*.038,q.z-q.vz*.038],hd=[q.x,q.y,q.z];line(ta,hd,'hsla('+hue+',100%,56%,'+clamp(a*.22,0,1)+')',(6+a*9)*scale);line(ta,hd,'hsla('+hue+',100%,66%,'+clamp(a*.9,0,1)+')',(1.8+a*2.6)*scale);ctx.fillStyle='hsla('+hue+',100%,70%,'+clamp(a*.3,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq*.95,0,Math.PI*2);ctx.fill();ctx.fillStyle='hsla('+(hue+10)+',100%,92%,'+clamp(a*.6,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq*.42,0,Math.PI*2);ctx.fill();}
     // W helix sparkles (24 Dec 2026): two lavender strands (green for Thornscript)
     // spiral off the tail, each sparkle a four-point star with a bright core.
     for(const q of helix){const age=now-q.born;if(!(age>=0&&age<q.life))continue;const f=1-age/q.life,cv=toView([q.x,q.y,q.z]);if(cv[2]<near)continue;const sq=toScreen(cv),ppq=s*Math.min(w,h)*.5/cv[2],rq=Math.max(.35,q.size*ppq*(.5+.7*f))*scale,hue=(q.hue+age*22)%360,a=clamp(f*1.4,0,1);if(sq[0]<-16||sq[0]>w+16||sq[1]<-16||sq[1]>h+16)continue;if(rq>2.2){ctx.fillStyle='hsla('+hue+',100%,72%,'+clamp(a*.12,0,1)+')';ctx.beginPath();ctx.arc(sq[0],sq[1],rq*2.1,0,Math.PI*2);ctx.fill();}
       const Rr=rq*2.0,dd=Rr*.3,px=sq[0],py=sq[1];ctx.fillStyle='hsla('+hue+',100%,74%,'+clamp(a*.82,0,1)+')';ctx.beginPath();ctx.moveTo(px,py-Rr);ctx.lineTo(px+dd,py-dd);ctx.lineTo(px+Rr,py);ctx.lineTo(px+dd,py+dd);ctx.lineTo(px,py+Rr);ctx.lineTo(px-dd,py+dd);ctx.lineTo(px-Rr,py);ctx.lineTo(px-dd,py-dd);ctx.lineTo(px,py-Rr);ctx.fill();
       dot3([q.x,q.y,q.z],Math.max(.45,rq*.55),'hsla('+hue+',100%,88%,'+clamp(a*.95,0,1)+')');}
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
     if(dive.target&&dive.alpha>.04){const gd=dive.target,ia=clamp(dive.alpha,0,1),al=clamp((dive.align-.4)/.46,0,1),hot=clamp((dive.align-.62)/.3,0,1)*clamp(1-dive.lat/3.5,0,1),ix=gd.inward[0],iz=gd.inward[2],ox=gd.out[0],oz=gd.out[2],sx=-iz,sz=ix,pts=gd.approach,nP=pts.length;for(let j=0;j<nP;j++){const a=pts[j],wave=.5+.5*Math.sin(now*5.4-j*.85),fade=ia*clamp(.38+.62*(j+1)/nP,0,1)*(.55+.45*wave),px=a[0]*S,py=(rawTerrain(a[0],a[2]).height+.08)*S,pz=a[2]*S,len=(1.9+.3*wave)*S,wid=1.18*S,tx=px+ix*len*.55,ty=py,tz=pz+iz*len*.55,blx=px-ix*len*.55+sx*wid,blz=pz-iz*len*.55+sz*wid,brx=px-ix*len*.55-sx*wid,brz=pz-iz*len*.55-sz*wid;if(fade<.03)continue;line([blx,py,blz],[tx,ty,tz],'hsla(275,100%,82%,'+clamp(fade*.24,0,1)+')',(8*fade+3)*scale);line([brx,py,brz],[tx,ty,tz],'hsla(275,100%,82%,'+clamp(fade*.24,0,1)+')',(8*fade+3)*scale);line([blx,py,blz],[tx,ty,tz],'hsla('+(192+68*al)+',100%,82%,'+clamp(fade*.95,0,1)+')',(2.4*fade+.8)*scale);line([brx,py,brz],[tx,ty,tz],'hsla('+(192+68*al)+',100%,82%,'+clamp(fade*.95,0,1)+')',(2.4*fade+.8)*scale);if(hot>.03){const ga=fade*hot;line([blx,py,blz],[tx,ty,tz],'hsla(46,100%,78%,'+clamp(ga*.5,0,1)+')',(6*fade+2)*scale);line([brx,py,brz],[tx,ty,tz],'hsla(46,100%,78%,'+clamp(ga*.5,0,1)+')',(6*fade+2)*scale);line([blx,py,blz],[tx,ty,tz],'hsla(52,100%,92%,'+clamp(ga,0,1)+')',(2*fade+.7)*scale);line([brx,py,brz],[tx,ty,tz],'hsla(52,100%,92%,'+clamp(ga,0,1)+')',(2*fade+.7)*scale);}}const rp=gd.rim,ry=(rawTerrain(rp[0],rp[2]).height+.1)*S,rw=2.4*S,ra=clamp(ia*(.4+.6*hot),0,1);line([(rp[0]+sx*rw)*S,ry,(rp[2]+sz*rw)*S],[(rp[0]-sx*rw)*S,ry,(rp[2]-sz*rw)*S],'hsla(190,100%,82%,'+clamp(ra*.55,0,1)+')',3.5*scale);if(hot>.03)line([(rp[0]+sx*rw)*S,ry,(rp[2]+sz*rw)*S],[(rp[0]-sx*rw)*S,ry,(rp[2]-sz*rw)*S],'hsla(48,100%,90%,'+clamp(ia*hot,0,1)+')',2*scale);}
     // Wall entry arrows (24 Dec 2026): a short line of flashing blue chevrons on the
     // deck at the foot of the magnetic wall. They appear only while the ground latch
     // is ready (the spot to press E, never in the air) and point diagonally toward
     // the wall and along her travel direction, so the line flips with her side.
     // Passes: the overlay blends with 'screen', so the dark navy underlay is drawn with
     // 'source-over' first (cuts the bright floor lines under the chevron), then back to
     // 'screen' for a deep blue glow, the blue stroke, a light blue heart and a tip spark.
     const wg=sim.telemetry&&sim.telemetry.wallGuide;
     if(wg){const gx=wg.dx,gz=wg.dz,px=-gz,pz=gx,n=5,step=.70,half=.46,wid=.40,ch=[];
       for(let j=0;j<n;j++){const cx=wg.x-gx*j*step,cz=wg.z-gz*j*step,py=(quay?quayTerrain(cx,cz).height+.02/S:rawTerrain(cx,cz).height+.07)*S;
         ch.push({wave:.5+.5*Math.sin(now*7.4-j*1.05),tip:[(cx+gx*half)*S,py,(cz+gz*half)*S],bl:[(cx-gx*half+px*wid)*S,py,(cz-gz*half+pz*wid)*S],br:[(cx-gx*half-px*wid)*S,py,(cz-gz*half-pz*wid)*S]});}
       ctx.globalCompositeOperation='source-over';
       for(const c of ch){const ua=clamp(.36+.26*c.wave,0,1).toFixed(3);for(const b of [c.bl,c.br])line(b,c.tip,'rgba(3,8,38,'+ua+')',(8*c.wave+3.8)*scale);}
       ctx.globalCompositeOperation='screen';
       for(const c of ch){const fa=.34+.66*c.wave;for(const b of [c.bl,c.br])line(b,c.tip,'hsla(224,100%,50%,'+clamp(fa*.30,0,1)+')',(14*fa+4)*scale);}
       for(const c of ch){const fa=.34+.66*c.wave;for(const b of [c.bl,c.br])line(b,c.tip,'hsla(212,100%,52%,'+clamp(fa,0,1)+')',(3.8*fa+1.3)*scale);}
       for(const c of ch){const fa=.34+.66*c.wave;if(c.wave>.45)for(const b of [c.bl,c.br])line(b,c.tip,'hsla(204,100%,66%,'+clamp((c.wave-.45)*.9*fa,0,1)+')',(1.4*fa+.45)*scale);}
       for(const c of ch){const fa=.34+.66*c.wave;if(c.wave>.55)dot3(c.tip,2.3*scale,'hsla(200,100%,80%,'+clamp((c.wave-.55)*2*fa,0,1)+')');}}
     ctx.restore();
     // Wind and speed lines around the screen edge, like the Angelboard lab speed veil.
     // 24 Dec 2026: they respond to her speed across the whole range instead of pinning
     // at 18 m/s: faint, short streaks at walking pace, full strength only near top speed
     // (about the same maximum as before), and the rumble only joins in as speed builds.
     const speedRamp=clamp((sim.speed-3.5)/32,0,1),veil=clamp(speedRamp*speedRamp*(.5+.5*speedRamp)*FX.intensity*CAMERA_MOTION+rumble*.5*speedRamp+boostPulse*.4+impactPulse*.25,0,1);
     if(veil>.012){
       const tremble=rumble*(.2+.8*speedRamp);
       ctx.save();ctx.lineCap='round';
       for(let layer=0;layer<2;layer++){
         const outer=layer===0;
         ctx.strokeStyle=outer?'rgba(190,235,255,'+clamp(.32*veil,0,1).toFixed(3)+')':'rgba(236,248,255,'+clamp(.20*veil+.5*veil*veil,0,1).toFixed(3)+')';
         ctx.lineWidth=outer?(1.5+1.3*veil)*scale:(.75+.75*veil)*scale;
         for(let j=0;j<18;j++){const a=j*Math.PI*2/18+.19,ux=Math.cos(a),uy=Math.sin(a),cycle=(((sim.time*(.8+sim.speed*.018)+j*.317)%1)+1)%1,d=.67+cycle*.36,len=outer?.075+.11*veil:.05+.085*veil;const sx=w/2+ux*w*.56*d+Math.sin(sim.time*61.3+j*2.3)*tremble*w*.0045,sy=h/2+uy*h*.63*d+Math.cos(sim.time*53.1+j*1.7)*tremble*h*.0045;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+ux*w*len,sy+uy*h*len);ctx.stroke();}
       }
       ctx.restore();
     }
     if(trickTitle)drawTrickTitle(ctx,w,h);else titleWarmStep();
     drawFlexReadout(ctx,w,h);
   }
   function remember(k){if(k==='a'||k==='arrowleft')lastDir=-1;if(k==='d'||k==='arrowright')lastDir=1;}
   function step(dt,keys,allowed,still,audio){
     if(dt<=0)return;clock+=dt;if(state.mobility)state.mobility.rideTime=(state.mobility.rideTime||0)+dt;
     let input={};for(const k of keys)input[KEYMAP[k]||k]=true;
     if(input.a&&!input.d)lastDir=-1;else if(input.d&&!input.a)lastDir=1;
     input.spinSteer=lastDir;input.overhead=!!(input.shift&&input.f||input.overhead);
     const terrain=quay?quayTerrain:courseTerrain;
     // Small fixed substeps from the original engine plus host collision guard.
     // The quay remains dry, gate-aware and obstacle-aware; never tunnel even during Q.
     let rem=Math.min(dt,.1),events=[];
     while(rem>1e-7){const h=Math.min(1/120,rem),x=sim.x,z=sim.z;
       P.advance(sim,input,h,p,terrain);events.push(...sim.events);
       if((quay||inCoast(x,z)||inCoast(sim.x,sim.z))&&!allowed(sim.x*S,sim.z*S)){
         if(allowed(x*S,sim.z*S)){sim.x=x;sim.vx=0;}else if(allowed(sim.x*S,z*S)){sim.z=z;sim.vz=0;}else{sim.x=x;sim.z=z;sim.vx=sim.vz=0;}
         sim.speed=Math.hypot(sim.vx,sim.vz);sim.forwardSpeed=sim.vx*Math.sin(sim.yaw)+sim.vz*Math.cos(sim.yaw);
         notice='SHORELINE · FIELD BRAKE';noticeUntil=clock+.7;
       }else if(!quay&&!inCoast(x,z)&&!inCoast(sim.x,sim.z)){
         // The Moon Basin hotel bay (z 170..302) opens west into the lobby interior;
         // hotel walls, pillars and furniture are solid colliders in the course terrain.
         // West of the park bound she must stay inside the bay, so its north and south
         // edges stop her softly instead of snapping her back to the park edge.
         // Angel City build 1 (27 Dec 2026): north of z 304 the Nacre Heights bay
         // (x ±111, z 304..431) is open ground, so the old invisible wall at the
         // park north edge (z 306) is gone there. The bay clamp keeps her 1 unit
         // inside its edges; south of z 304 the park limits stay as they were.
         const PR=window.TuesdayPromenade,bx=C.bounds.x-1,bz0=C.bounds.z0+1,bz1=C.bounds.z1-1,ez0=170,ez1=302,NP=C.nacreHeights&&C.nacreHeights.play,inNacre=!!NP&&sim.z>NP.z0;
         if(PR&&PR.rideClamp&&(sim.z>304.2||sim.x>108)){
           // Nacre Promenade build 1 (28 Dec 2026): the Angel City bay, forecourt, East
           // Extension, Grand Stair and Nacre Promenade share one riding clamp.
           PR.rideClamp(sim);
         }else{
         const xMin=inNacre?NP.x0+1:(sim.z>ez0&&sim.z<ez1?-131.5:-bx),xMax=inNacre?NP.x1-1:bx,zMax=inNacre?NP.z1-1:bz1;
         if(sim.x<xMin||sim.x>xMax||sim.z<bz0||sim.z>zMax){
           if(!inNacre&&sim.x<-bx&&z>ez0&&z<ez1){sim.z=clamp(sim.z,ez0+.05,ez1-.05);sim.x=clamp(sim.x,-131.5,bx);}
           else{sim.x=clamp(sim.x,xMin,xMax);sim.z=clamp(sim.z,bz0,zMax);}
           sim.vx*=.35;sim.vz*=.35;sim.speed=Math.hypot(sim.vx,sim.vz);
         }
         }
       }
       rem-=h;
     }
     for(const e of events){
       audio?.event(e,sim);if(!still)fxEvent(e,sim);judgeEvent(e);
       if(!still&&(e.type==='boost'||((e.type==='wall-exit'||e.type==='rail-exit')&&e.pop)))emitQPlasma(sim,e.corner?1.3:1,e.corner?36:26);
       if(!still&&e.type==='moonloop')showTrickTitle(e.name||'Moonloop','moon');
       else if(!still&&e.type==='overhead')showTrickTitle(e.name||'Halo spin','halo');
       else if(!still&&e.type==='luxury-enter')showTrickTitle(e.name||'Luxury Combo','luxury');
       else if(!still&&e.type==='flex-exit'&&e.clean&&e.wheel){/* wheel split: no countdown, no frozen readout, no record */}
       else if(!still&&e.type==='flex-exit'&&e.clean){showTrickTitle(e.name||'Vanity Split','moon');flexReadout={start:clock,duration:4.0,ms:e.ms,t:e.t};}
       if(e.type==='landing'){notice=e.clean?'LANDING · '+(e.grade||(e.perfect?'PERFECT':'CLEAN'))+' · '+Math.round((e.retention??1)*100)+'%':'HARD LANDING · '+Math.round((e.retention??0)*100)+'%';noticeUntil=clock+1.9;}
       else if(e.type==='spin-exit'&&e.clean){notice=(e.landingSync?'LANDING SYNC · ':'SPIN · ')+(e.grade||(e.perfect?'PERFECT':'CLEAN'))+' · '+Math.round((e.retention??1)*100)+'%';noticeUntil=clock+1.7;}
       else if(e.type==='spin-buffer'){notice='SPIN SYNC · LAND WITH SPACE + C/X';noticeUntil=clock+1.2;}
       else if(e.type==='latch-spin'){notice='LATCH COMBO · '+e.name;noticeUntil=clock+1.5;}
       else if(e.type==='latch-spin-exit'&&e.clean){notice='LATCH COMBO · '+e.name+' · CLEAN';noticeUntil=clock+1.5;}
       else if(e.type==='reverse-double'){notice='DOUBLE-TAP REVERSE · FAST';noticeUntil=clock+1.2;}
       else if(e.type==='reverse-engage'){notice=e.double?'REVERSE · FAST ENGAGED':'REVERSE ENGAGED';noticeUntil=clock+1.3;}
       else if(e.type==='spin-denied'&&e.landing){notice='SPIN SYNC · '+e.reason;noticeUntil=clock+1.4;}
       else if(e.type==='spin-lock'){notice='SPIN LOCK · PERFECT';noticeUntil=clock+1.7;}
       else if(e.type==='trick-buff'){notice='CLEAN TRICK · DRIVE +'+Math.round((sim.buffPower||0)*100)+'%';noticeUntil=clock+2.2;}
       else if(e.type==='shortcut'){notice='SHORTCUT · '+e.id;noticeUntil=clock+2.0;}
       else if(e.type==='flow-link'){notice=e.count+' STAGE FLOW · '+e.label;noticeUntil=clock+1.8;}
       else if(e.type==='luxury-enter'){notice='LUXURY COMBO · '+(e.chain||3)+'/'+(e.need||3)+' · ARMS BEHIND BACK';noticeUntil=clock+2.2;}
       else if(e.type==='luxury-step'){notice='LUXURY COMBO · '+e.label+' · '+(e.chain||0)+'/'+(e.need||3);noticeUntil=clock+1.4;}
       else if(e.type==='luxury-exit'){notice='LUXURY COMBO ENDED · '+String(e.reason||'FLOW ENDED').toUpperCase();noticeUntil=clock+1.6;}
       else if(e.type==='trick-denied'){notice='TRICK DENIED · '+e.name+' · '+e.reason;noticeUntil=clock+1.6;}
       else if(e.type==='flip-grab'){notice='FLIP GRAB · '+e.name;noticeUntil=clock+1.5;}
       else if(e.type==='maneuver'){notice=(e.fused?'FUSION · ':'AIR TRICK · ')+e.name;noticeUntil=clock+1.6;}
       else if(e.type==='fusion'){notice='FUSION · '+e.name;noticeUntil=clock+1.9;}
       else if(e.type==='retro-enter'){notice='COUNTERPROPULSION · '+e.name;noticeUntil=clock+1.5;}
       else if(e.type==='retro-exit'&&e.clean){notice='RETROSPIN · CLEAN'+(e.points?' · +'+e.points:'');noticeUntil=clock+1.5;}
       else if(e.type==='flex-enter'){notice='VANITY SPLIT · HOLD V · LET GO BEFORE THE GROUND';noticeUntil=clock+1.4;}
       else if(e.type==='wheel-launch'){notice=/opal/i.test(e.name||'')?'OPAL DECK · SPIN PAD LAUNCH · W FLIES FORWARD · V SPLITS HAVE NO TIMER':'LIDO SUNWHEEL · SPIN LAUNCH · W FLIES FORWARD · V SPLITS HAVE NO TIMER';noticeUntil=clock+2.6;}
       else if(e.type==='wheel-land'){notice=/opal/i.test(e.name||'')?'OPAL SPIN PAD LANDING':'SUNWHEEL LANDING';noticeUntil=clock+1.6;}
       else if(e.type==='flex-exit'&&e.clean&&e.wheel){notice='VANITY SPLIT · WHEEL SPLIT · NO TIMER · NO RECORD';noticeUntil=clock+2.2;}
       else if(e.type==='flex-exit'&&e.clean){notice='VANITY SPLIT · '+e.t.toFixed(3)+' s'+(e.points?' · +'+e.points:'');noticeUntil=clock+2.2;}
       else if(e.type==='flex-fall'){notice='VANITY SPLIT · FELL · GETTING UP';noticeUntil=clock+1.9;}
       else if(e.type==='get-up'){notice='BACK UP · RIDE AGAIN';noticeUntil=clock+1.5;}
       else if(e.type==='rim-cartwheel-arm'){notice='MOONWHEEL · ARMED · '+String(e.reason||'CLIMB TO RIM');noticeUntil=clock+1.2;}
       else if(e.type==='rim-cartwheel-enter'){notice='MOONWHEEL · MAGNET RIM LOCK'+(e.fast?' · FAST SPIN':'')+' · '+Math.round((e.spinRate||0)*180/Math.PI)+'°/s';noticeUntil=clock+1.5;}
       else if(e.type==='rim-cartwheel-exit'&&e.clean){notice='MOONWHEEL · CLEAN · +'+e.points+' · DIVE '+Math.round(e.diveSpeed||0)+' m/s';noticeUntil=clock+1.8;}
       else if(e.type==='carve-enter'){notice='S + A/D · MOONBALL CARVE';noticeUntil=clock+1.2;}
       else if(e.type==='brake-engage'){notice='DOUBLE TAP S · MAGNETIC BRAKE';noticeUntil=clock+1.4;}
       if(e.type==='roof-landing')setTut('deck',3.6);
       else if(e.type==='trick-denied'&&/^CLEARANCE/.test(String(e.reason||'')))setTut('clearance',3.6,(e.name==='Halo spin'?'Halo needs ':'Needs ')+String(e.reason).replace('CLEARANCE ',''));
       else if(e.type==='trick-denied'&&e.name==='Halo spin'&&(e.reason==='AIR TIME'||e.reason==='NEED MORE AIR'))setTut('wait',2.0);
     }
     sunwheelHeat+=((sim.wheel?1:0)-sunwheelHeat)*(still?1:1-Math.exp(-7*dt));
     audio?.update(sim,p);sync();
     const target=sim.wall?sim.wallHeading:sim.yaw;heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(still?1:1-Math.exp(-6*dt));
     if(still)clearFX();else updateFX(sim,dt);
   }
   function pose(actor,t,still){
     const yaw=(sim.wall?sim.wallHeading:sim.yaw)+(sim.groundSpinYaw||0)+(sim.retroYaw||0)+(sim.latchSpinYaw||0)+(sim.wheelYaw||0);
     // Slope tilt (22 Dec 2026, refined 23 Dec 2026): the deck follows the ground
     // with nose pitch and side roll, nose up on a climb and nose down on a
     // decline, and banks into the cross slope. Steep hills reach a steeper
     // pitch than before, and on steep ground and while carving the deck turns
     // to the new angle faster. In the air it eases toward the flight path.
     // Walls and rails keep their own pose and the quay stays level.
     let wantTilt=0,wantRoll=0,tiltK=6;
     if(!quay&&!sim.wall&&!sim.rail){
       if(sim.grounded&&!sim.airborne){
         const tr=rawTerrain(sim.x,sim.z),fSl=Math.sin(sim.yaw)*tr.slopeX+Math.cos(sim.yaw)*tr.slopeZ,sSl=Math.cos(sim.yaw)*tr.slopeX-Math.sin(sim.yaw)*tr.slopeZ,steep=Math.min(1.4,Math.hypot(tr.slopeX,tr.slopeZ));
         wantTilt=Math.atan(clamp(fSl,-1.15,1.15));wantRoll=Math.atan(clamp(sSl,-.62,.62));
         tiltK=7+11*steep+6*(sim.driftBlend||0);
       }else{
         const flight=Math.atan2(sim.vy,Math.hypot(sim.vx,sim.vz)+1.5);
         wantTilt=clamp(flight,-.78,.78);tiltK=9;
       }
     }
     const dtT=still?1:Math.max(0,Math.min(.06,t-tiltAt));tiltAt=t;
     boardTilt+=still?wantTilt-boardTilt:(wantTilt-boardTilt)*(1-Math.exp(-tiltK*dtT));
     boardRoll+=still?wantRoll-boardRoll:(wantRoll-boardRoll)*(1-Math.exp(-tiltK*dtT));
     base.p=[sim.x*S,(sim.y+RIDE_HOVER_LIFT)*S,sim.z*S];base.r[1]=yaw;tilt.r[2]=(sim.wallTilt||0)+boardRoll;
     pivot.r=[-(sim.spin+sim.pitch+boardTilt),sim.trickYaw+sim.overheadYaw,sim.roll];pivot.p=[0,sim.overheadLift*.92,-(sim.grabBack||0)*(p.flipGrabBack??.62)];
     underglow(t,still);
     // Vanity Split: the board lifts off her feet and settles flat behind her back.
     if(sim.flexPose>.001){const fx=clamp(sim.flexPose,0,1),by=.98,bz=.42;
       pivot.p=[0,pivot.p[1]+(by-pivot.p[1])*fx,pivot.p[2]+(bz-pivot.p[2])*fx];
       pivot.r=[pivot.r[0]+(-.07-pivot.r[0])*fx,pivot.r[1]+(Math.PI*.5-pivot.r[1])*fx,pivot.r[2]*(1-fx)];}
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
   // Camera motion 90% scales the speed drift, the lean side shift and the turn bank
   // (as in the Angelboard lab the view tilts slightly toward the turn direction).
   // The view sits further away and higher than before. In a deep bowl it pulls back
   // more and stays above the deck. The camera toggle (state.mobility.camera === 'far')
   // pulls the view much farther out. Acceleration adds a subtle rumble to eye and aim.
   // Under-deck glide (24 Dec 2026): Fiji can ride on the ground beneath the open
   // decks (Rooftop deck, Moonspire terrace and overlook, Pearl seam shortcut,
   // Lantern balcony, Tideglass annex and passage) and beneath the hollow Lido
   // opal pavilion deck. The normal chase eye sits 3.35 m or more above the deck,
   // inside the ceiling slab, so the deck hides her there. Beneath a deck slab
   // only, the eye drops to a low, almost level chase angle just under the slab
   // (low lift 1.34 m plus a little at speed) and aims straight ahead. Riding on
   // top of a deck, open ground, the bowls and the quay keep their own cameras.
   // The explorer eases eye and aim at 12/s, so entering or leaving a deck, and
   // the far toggle, glide between the angles without a cut.
   function underDeck(){
     if(quay||!C.roofs)return null;
     for(const rf of C.roofs){const sl=rf.slab;if(!sl)continue;
       if(sim.x>=sl.x0&&sim.x<=sl.x1&&sim.z>=sl.z0&&sim.z<=sl.z1&&sim.y<sl.y0-.15)return {y:sl.y0*S-.32,slab:sl.name};
     }
     return null;
   }
   function camera(){
     const x=state.x,z=state.z,y=sim.y*S,m=CAMERA_MOTION,sin=Math.sin(heading),cos=Math.cos(heading),sp=Math.min(sim.speed/40,1),lean=clamp(sim.lean||0,-.65,.65);
     const far=state.mobility?.camera==='far',away=far?2.1:1,high=far?1.85:1,wide=far?1.55:1;
     const bowl=!quay&&!inCoast(sim.x,sim.z)&&sim.z<C.coreZ0?C.bowlAt(sim.x,sim.z):null,deep=bowl?clamp(bowl.depth/17.25,0,1):0;
     const low=!deep?underDeck():null;
     const lead=1.2+m*Math.min(sim.speed/18,1.3),d=5.6+m*sp*1.25+deep*2.8,side=m*lean*1.6,lift=3.35+m*Math.min(sim.speed/38,1)*.5+deep*1.0;
     const ex=x-sin*(d*away)+cos*(side*wide),ez=z-cos*(d*away)-sin*(side*wide);
     const deck=quay?quayTerrain(ex/S,ez/S).height*S:Math.max(0,rawTerrain(ex/S,ez/S).height)*S;
     const floorY=deck+1.6+deep*3.4;
     const lowY=low?Math.min(Math.max(y+1.34+m*sp*.22,deck+.9),low.y):0;
     const eye=[ex,low?lowY:Math.max(y+lift*high,floorY),ez],aim=[x+sin*(lead*(far?1.7:1)),low?lowY-.2:y+1.08+deep*.68,z+cos*(lead*(far?1.7:1))];
     const amp=.05*rumble+.07*boostPulse+.04*impactPulse;
     if(amp>.0005){const t=sim.time;
       eye[0]+=amp*(Math.sin(t*53.1)+.5*Math.sin(t*71.7));eye[1]+=amp*.8*(Math.sin(t*61.3+1.7)+.5*Math.sin(t*83.9));eye[2]+=amp*.6*Math.sin(t*47.7+2.1);
       aim[0]+=amp*.3*Math.sin(t*53.1);aim[1]+=amp*.25*Math.sin(t*61.3+1.7);
     }
     const bank=m*lean*.14;
     return [eye,aim,bank];
   }
   function status(){return {profile,route,sim,notice:clock<noticeUntil?notice:'',params:p,cue:tutNow(),feed:judgeFeed.filter(e=>clock-e.at<e.ttl).map(e=>({id:e.id,tag:e.tag,text:e.text,detail:e.detail,tone:e.tone,at:e.at,ttl:e.ttl,age:clock-e.at,ms:e.ms,wheel:e.wheel})),live:liveNow(),rideTime:state.mobility?.rideTime||0};}
   function attach(actor){if(attached===actor)return;root.children=root.children.filter(n=>n!==actor.root);tilt.children.push(actor.root);attached=actor;pose(actor,0,true);}
   function dispose(){base.visible=false;clearFX();
     if(attached){tilt.children=tilt.children.filter(n=>n!==attached.root);root.children.push(attached.root);attached.root.p=[state.x,quay?quayTerrain(state.x/S,state.z/S).height*S:0,state.z];attached.root.r=[0,state.face,0];attached.resetRidePose?.();attached=null;}
     const discard=new Set([base]);root.children=root.children.filter(n=>!discard.has(n));}
   reset(route,position|| (quay?{x:state.x/S,z:state.z/S,y:quayTerrain(state.x/S,state.z/S).height,yaw:state.face+Math.PI}:null));
   return {reset,step,pose,camera,status,remember,attach,dispose,quay,paint,guides};
 }
 // Carried board: the selected hoverboard tucked under Fiji's right arm while she
 // walks on foot. It is a dynamic child of her actor root, so it follows her
 // position and facing. The deck faces out, the nose points forward and the board
 // stands on its edge from about y 0.50 to 1.08 at her right side.
 function makeCarry(G,actor,id){
   const validId=valid(id)?id:'moonmilk',rig={x:.27,y:.79,z:.07,rx:-.11,ry:Math.PI,rz:Math.PI/2};
   const q=G.group(actor.root,rig.x,rig.y,rig.z);q.dynamic=true;q.p=[rig.x,rig.y,rig.z];q.r=[rig.rx,rig.ry,rig.rz];
   board(G,q,validId,'low').s=[.47,.47,.47];
   return {node:q,id:validId,rig,
     update(t,speed,still){const w=still?0:speed;q.p[1]=rig.y+(still?0:Math.sin(t*2.1)*.004)-.012*w;q.r[0]=rig.rx+(still?0:Math.sin(t*4.4)*.028*w);q.r[2]=rig.rz+(still?0:Math.sin(t*2.1)*.018*w);},
     dispose(){const i=actor.root.children.indexOf(q);if(i>=0)actor.root.children.splice(i,1);}};
 }
 // Parked board (25 Dec 2026): the board stays in the world at the spot where she
 // stepped off, the same low board mesh at the same .47 scale, resting on the room
 // floor (the park terrain surface in the Freeride Pier).
 function parkY(room,x,z){if(room==='quay')return window.AngelUnified?.height(x,z)??window.AngelLivingShore?.floor(x,z)??0;if(room!=='freeride'||!C.terrain)return 0;return C.terrain(x/PARK_SCALE,z/PARK_SCALE).height*PARK_SCALE;}
 // On-foot park movement: hills and slopes yes, bowls no, inside the park bounds.
 // On-foot park movement: hills and slopes yes, bowls no, inside the park bounds
 // plus the Nacre Heights bay (x ±111, z 304..431) since Angel City build 1
 // (27 Dec 2026). Inside the bay the Nacre solids and round posts are walls.
 function freerideWalk(s,x,z){
  if(!C.bounds)return false;
  const lx=x/PARK_SCALE,lz=z/PARK_SCALE,B=C.bounds,NP=C.nacreHeights&&C.nacreHeights.play,PR=window.TuesdayPromenade;
  // Nacre Promenade build 1 (28 Dec 2026): promenade, forecourt, East Court, Grand Stair,
  // overlook, Lido Beach and Tidal Lido use the promenade walk rules and blockers.
  if(PR&&PR.zone(lx,lz))return !PR.blocked(lx,lz);
  const bay=!!NP&&lx>=NP.x0+.5&&lx<=NP.x1-.5&&lz>=NP.z0&&lz<=NP.z1-.5,park=lx>=-B.x+.5&&lx<=B.x-.5&&lz>=B.z0+.5&&lz<=B.z1-.5;
  if(!bay&&!park)return false;
  if(C.bowlAt(lx,lz))return false;
  const NC=C.nacreColliders;
  if(NC&&bay){for(const q of NC.solids)if(lx>q.x0-.6&&lx<q.x1+.6&&lz>q.z0-.6&&lz<q.z1+.6)return false;for(const q of NC.rounds)if(Math.hypot(lx-q.x,lz-q.z)<q.r+.6)return false;}
  return true;
 }
 function makeParked(G,root,id,spot){
   const q=G.group(root);q.dynamic=true;q.p=[spot.x,parkY(spot.room,spot.x,spot.z)+.12,spot.z];q.r[1]=(spot.yaw||0)-Math.PI;
   board(G,q,valid(id)?id:'moonmilk','low').s=[.47,.47,.47];
   return {node:q,id:valid(id)?id:'moonmilk',spot,
     update(t,still){q.p[1]=parkY(spot.room,spot.x,spot.z)+.12+(still?0:.010*Math.sin(t*1.6));},
     dispose(){const i=root.children.indexOf(q);if(i>=0)root.children.splice(i,1);}};
 }
 let drive=null;
 function audio(prefs,enabled){
   if(!drive&&window.HoverboardAudio)drive=new HoverboardAudio.Engine(window.AudioContext||window.webkitAudioContext);
   if(!drive)return null;drive.setVolume(Math.min(1,(prefs.volume??.65)*.92));drive.setEnabled(!!prefs.audioEnabled);drive.setActive(!!enabled);return drive;
 }
 function silence(){drive?.setActive(false);}
 // EchoDDT bleed hint (25 Dec 2026): level 0..1 for the synth riff that mixes
 // with the wind on the approach to the TV stack; 0 stops it. Never creates the
 // drive engine, so it is safe to call every frame.
 function echoHint(level){if(drive)drive.setEchoHint?.(level);}
 // Start the board audio inside a mount or ride gesture so the browser lets it play.
 function unlock(prefs){const e=audio(prefs,true);if(e&&(!e.ctx||e.ctx.state!=="running"))e.unlock?.();return e;}
 return {SCALE,PARK_SCALE,profiles,routes,mounts,dock,valid,params,init,select,offMount,homeBoard,available,pad,board,makeMounts,makeDock,buildCourse,create,makeCarry,makeParked,parkY,freerideWalk,KEYMAP,audio,unlock,silence,echoHint,setStation,station,terrainLooks,setTerrainLook,terrainLook,parkBeside};
})();