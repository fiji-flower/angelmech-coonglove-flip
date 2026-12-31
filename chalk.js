/* AM–FEL01C Chalk: refined Phase 2 world module.
   A low-poly faceted kitten built from the low-poly cat reference art. Flat-shaded triangles,
   tinted by facing, form a pear body with haunches, straight front legs, a 7-joint tail rooted in
   the lower back, and a faceted head with pointed ears, pink inners, pink nose, smile, whisker
   dots, cheek tufts, Seafoam eyes and a pointed chest ruff. The saved CG-FEL01C lab design
   (variant 0, Seafoam eyes, Eye size 124) stays saved as data.
   Poses: rest (loaf), sit, walk, pounce, plus private climb, hop, landing and lap motion.
   Idle motion: breathing, slow blink, ear flicks and tail sway. Reduced motion turns extra movement off.
   Favorite spots: the cloth on the atelier sofa, the fish tanks, the bowl, the greenhouse deck,
   the litter box by the south-east trees, and two bedroom spots that unlock once Chalk knows Fiji is back home.
   The litter box sits on the south-east side of the greenhouse, between the big greenhouse tree and
   the potted palm. Chalk uses it (sits on the litter and rakes it) and it is a
   favorite spot. The pale puddle by the pool lane is his accident: Fiji gets a "Clean up Chalk's
   puddle" prompt beside it, mops it away once, and it stays gone (saved moment "clean").
   Legs are pinned to body sockets: every leg top stays buried at the same body-local point as in the
   lap pose of the Fiji embrace, and the paws swing under him by rotation, fold and small body-local
   offsets only, so no leg can pull loose while he walks, climbs, hops or snuggles.
   The loose routine follows the in-game 120-minute day. It is a list of favorite spots, not a fixed schedule.
   He walks the exterior stair tread by tread, hops on and off the sofa and bed, and catches every landing.
   "Sit with Chalk": he pats Fiji's arm, nuzzles her, hops onto her lap, puts his paws on her chest and
   snuggles her neck while she hugs him back like a plushie.
   Only optional moments are saved (state.chalk.moments). No needs, no timers. */
window.AngelChalk=(()=>{
"use strict";
const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,k)=>a+(b-a)*k;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const DESIGN=Object.freeze({
  "Head lift":65,"Head width":105,"Head forward":8,"Chin tilt":2,"Look left / right":-18,
  "Nose":"Heart","Nose lift":7,"Snout forward":38,"Nose size":82,"Nose pink":"#df879f","Cheek fluff":76,
  "Eye shape":"Seafoam","Iris":"#5cdeff","Eye size":124,"Eye lift":6,"Spacing":106,"Eye tilt":4,
  "Eyelid":0,"Pupil":87,"Iris ring":23,"Catchlight":65,"Fur light":100,"Whisker light":100,
  "Pulse":100,"Double body":100,"Shadow drift":100,"Motes":100,"Hold peak":true,
  "Ivory":"#f8edfd","Head":110,"Cheeks":97,"Chest":100,"Coat length":100,"Ear height":117,
  "Whiskers":49,"Body width":111,"Length":150,"Fullness":61,"Wave":50,"Speed":100,
  "Breathing":66,"Pause motion":false
});
const LAB={name:"CG-FEL01C",variant:0};
// Fixed cloth spot on the atelier sofa seat. Atelier local (9.25, 10.70) = world (67.25, 24.41).
// The sofa base top is at y=.575 and the folded cloth adds .07.
const SOFA_TOP=.575, CLOTH_TOP=SOFA_TOP+.07;
const SPOT=Object.freeze({x:67.25,y:SOFA_TOP,z:24.41,yaw:.25});
const CLOTH=Object.freeze({w:.95,d:.72,top:CLOTH_TOP,yaw:0});
// Sofa box used for clearance checks: base x 9.25±1.25, z 10.265..11.495, top .575; arms inner x 9.25±.995.
const SOFA=Object.freeze({x0:66.0,x1:68.5,z0:23.975,z1:25.205,top:SOFA_TOP,armIn:1.0,backFront:24.775});
const SCALE=.92;
const BOWL=Object.freeze({x:65.9,z:22.71,yaw:.3});
// The puddle lies where the old sun patch was drawn in the greenhouse, on the north deck by the
// pool lane. The litter box sits on the east side of the greenhouse, in the clear nook between
// the big greenhouse tree and the potted palm beside the south bench.
const PUDDLE=Object.freeze({x:73.5,z:27.95,rx:.60,rz:.40,yaw:-.3,y:.011});
const LITTER=Object.freeze({x:73.55,z:32.86,yaw:Math.PI-.10,w:.70,d:.50,rim:.13,sand:.088});
const SEAT=Object.freeze({x:66.5,z:24.48,yaw:-.3,seat:.58});
const SIT_APPROACHES=Object.freeze([[67.25,23.70],[67.9,23.72],[66.62,23.68]]);
const BED_LOCAL=Object.freeze({u:.78,v:.82,y:.732}),BED_HALF_U=1.9,BED_HALF_V=1.675;
const LAP_U=.035,LAP_V=-.335,LAP_LIFT=.095,LAP_TURN=.42;
const POSES=Object.freeze(["rest","sit","walk","pounce"]);
const MOMENTS=Object.freeze(["sit","cloth","tank","bowl","garden","litter","bed","door","floor","play","clean"]);
// Movement tuning. Hop arcs are high enough that paws clear the sofa face and the bed edge.
const WALK_SPEED=.9, STAIR_SPEED=.72, HOP_SPEED=1.25, PLAY_TIME=2.8;
const HOP_LIFT=.40, HOP_STEP=.18, HOP_DOWN=.36, CUD_HOP=.23, CUD_HOP_TIME=1.2;
const LAND_TIME=.58, SMALL_LAND=.30, STRIDE=.44;
const FACE_TURN=Math.PI;
// The in-game day is 120 real minutes: one 24-hour sky day. A 30 game-minute slot is 2.5 real minutes.
const SLOTS_PER_HOUR=2, PLAY_SLOTS_PER_HOUR=12;
const C=Object.freeze({
  ivory:DESIGN.Ivory,mid:"#f4eafc",shade:"#e5d8f2",muzzle:"#fffaff",mane:"#fdf7ff",maneShade:"#eee2f9",
  ear:"#e7a3bb",earDeep:"#cf7f9d",nose:DESIGN["Nose pink"],dark:"#2a2138",
  iris:DESIGN.Iris,irisDeep:"#2c93bf",irisLight:"#8af0ea",irisShade:"#3aa3cf",pupil:"#14101f",rim:"#2c2340",lid:"#3a2c4c",catch:"#ffffff",
  whisker:"#fff5ff",clothBase:"#8f75a3",clothMid:"#ad97bf",clothTop:"#c7b4d5",stitch:"#e7d6ee",
  bowl:"#e9c9d6",bowlRim:"#f6e3ec",water:"#84dbe8",biscuit:"#ffd9a0",
  puddle:"#f2d27a",puddleLight:"#fbe9ae",puddleShine:"#fffdf0",mat:"#b9a4cf",
  litterBase:"#b9a8da",litterRim:"#d3c6ec",litterSand:"#f0e3c4",litterGrain:"#dcc9a2",litterClump:"#c9b28e",scoop:"#e9c9d6"
});
const N=Object.freeze({
  head:DESIGN.Head/110,headW:DESIGN["Head width"]/105,cheek:DESIGN["Cheek fluff"]/76,
  coat:DESIGN["Coat length"]/100,earH:DESIGN["Ear height"]/117,whisk:DESIGN.Whiskers/49,
  bodyW:DESIGN["Body width"]/111,len:DESIGN.Length/150,full:DESIGN.Fullness/61,
  eye:DESIGN["Eye size"]/110,spacing:DESIGN.Spacing/106,breath:DESIGN.Breathing/66,
  tailLen:DESIGN.Length/150,tailFull:DESIGN.Fullness/61,wave:DESIGN.Wave/50
});
let G3=null, root=null, rig=null, clothNode=null, bowlNode=null, puddleNode=null, litterNode=null, currentPose="rest", lastT=null, base=null;
let pounceOffset=0, levelFloor=4.6;
const cp=a=>a.slice();
function buildCloth(G,parent){
  const cl=G.group(parent,SPOT.x,SOFA_TOP,SPOT.z);cl.r[1]=CLOTH.yaw;cl.chalkCloth=true;
  G.box(cl,0,.012,0,CLOTH.w,.024,CLOTH.d,C.clothBase);
  G.box(cl,0,.036,0,CLOTH.w*.92,.024,CLOTH.d*.88,C.clothMid);
  G.box(cl,-.025,.059,0,CLOTH.w*.74,.022,CLOTH.d*.64,C.clothTop);
  G.box(cl,0,CLOTH.top+.001-SOFA_TOP,CLOTH.d*.29,CLOTH.w*.68,.004,.012,C.stitch);
  G.box(cl,0,CLOTH.top+.001-SOFA_TOP,-CLOTH.d*.29,CLOTH.w*.68,.004,.012,C.stitch);
  G.box(cl,CLOTH.w*.32,CLOTH.top+.001-SOFA_TOP,0,.012,.004,CLOTH.d*.52,C.stitch);
  G.box(cl,-CLOTH.w*.32,CLOTH.top+.001-SOFA_TOP,0,.012,.004,CLOTH.d*.52,C.stitch);
  return cl;
}
// A small low-poly bowl with a woven mat, water and two fish biscuits.
function buildBowl(G,parent){
  const b=G.group(parent,BOWL.x,0,BOWL.z);b.r[1]=BOWL.yaw;b.chalkBowl=true;
  G.box(b,0,.007,0,.52,.014,.36,C.mat,{glow:.06});
  G.box(b,-.2,.015,0,.034,.004,.34,C.stitch);
  G.box(b,.2,.015,0,.034,.004,.34,C.stitch);
  G.cylinder(b,0,.075,0,.115,.085,.13,10,C.bowl,{glow:.14});
  G.cylinder(b,0,.143,0,.102,.102,.012,10,C.bowlRim,{glow:.16});
  const water=G.cylinder(b,0,.143,0,.085,.085,.014,10,C.water,{glow:.42});water.chalkBowlWater=true;
  for(let i=0;i<2;i++){
    const a=i*2.3+.5,ux=Math.cos(a),uz=Math.sin(a);
    G.ball(b,ux*.04,.157,uz*.04,.026,.011,.012,C.biscuit,6,3,{glow:.2});
    G.tri(b,[[ux*.066,.157,uz*.066],[ux*.095,.166,uz*.095+.016],[ux*.095,.148,uz*.095-.016]],C.biscuit,{glow:.2});
  }
  b.water=water;return b;
}
// Chalk's accident: a pale amber low-poly puddle on the greenhouse deck (it used to be drawn as
// a glowing sun patch). Fiji can mop it up; once she has, it stays gone (saved moment "clean").
function buildPuddle(G,parent){
  // A live joint: the shrink and fade when Fiji cleans it update without a room reload.
  const g=G.group(parent,PUDDLE.x,PUDDLE.y,PUDDLE.z);g.dynamic=true;g.r[1]=PUDDLE.yaw;g.chalkPuddle=true;
  const N0=12,ring=[];
  for(let i=0;i<N0;i++){const a=i*TAU/N0,r=1+.14*Math.sin(i*2.7+.6)+.06*Math.cos(i*1.9);ring.push([Math.cos(a)*PUDDLE.rx*r,0,Math.sin(a)*PUDDLE.rz*r]);}
  const outer=[],inner=[];
  for(let i=0;i<N0;i++){const a=ring[i],b=ring[(i+1)%N0];outer.push([0,0,0],a,b);inner.push([0,.002,0],[a[0]*.62,.002,a[2]*.62],[b[0]*.62,.002,b[2]*.62]);}
  const body=G.tri(g,outer,C.puddle,{glow:.30});body.chalkPuddleBlob=true;
  const core=G.tri(g,inner,C.puddleLight,{glow:.40});core.chalkPuddleBlob=true;
  const shine=G.box(g,-.14,.004,.02,.19,.002,.06,C.puddleShine,{glow:.62});shine.chalkPuddleShine=true;
  [[.74,-.34,.085,.045],[-.62,-.42,.06,.036],[.46,.44,.05,.03]].forEach(([dx,dz,rx,rz])=>{const d=G.cylinder(g,dx,.003,dz,rx,rz,.004,8,C.puddle,{glow:.32});d.chalkPuddleDrop=true;});
  return g;
}
// Chalk's litter box in the greenhouse: an open low-poly tray with a high back wall, pale litter,
// a few clumps and a little scoop on the front rim. Chalk sits inside it on the litter surface.
function buildLitter(G,parent){
  const L=LITTER,b=G.group(parent,L.x,0,L.z);b.r[1]=L.yaw;b.chalkLitter=true;
  const tray=[],sand=[];
  tray.push(G.box(b,0,.024,0,L.w,.048,L.d,C.litterBase,{glow:.08}));
  for(const sz of [-1,1])tray.push(G.box(b,0,.086,sz*(L.d/2-.012),L.w+.04,L.rim,.042,C.litterRim,{glow:.12}));
  for(const sx of [-1,1])tray.push(G.box(b,sx*(L.w/2-.012),.086,0,.042,L.rim,L.d+.04,C.litterRim,{glow:.12}));
  tray.push(G.box(b,0,.146,-(L.d/2-.004),L.w+.04,.22,.036,C.litterBase,{glow:.10}));
  tray.push(G.box(b,0,.262,-(L.d/2-.004),L.w+.05,.026,.05,C.litterRim,{glow:.14}));
  tray.forEach(m=>{m.chalkLitterTray=true;});
  const fill=G.box(b,0,.072,0,L.w-.09,.032,L.d-.09,C.litterSand,{glow:.08});fill.chalkLitterSand=true;sand.push(fill);
  [[-.16,.03,.018],[-.05,-.08,.014],[.12,.05,.02],[.20,-.06,.013],[-.20,-.07,.012]].forEach(([x,z,r])=>{const c=G.ball(b,x,.090,z,r*1.5,r*.7,r,C.litterClump,6,3,{glow:.06});c.chalkLitterGrain=true;sand.push(c);});
  for(let i=0;i<8;i++){const a=i*2.3+.4,x=Math.cos(a)*(.22-.024*i),z=Math.sin(a*1.7)*(.13-.008*i);const n=G.box(b,x,.0885,z,.022,.004,.016,i%2?C.litterGrain:C.litterSand,{glow:.05});n.chalkLitterGrain=true;sand.push(n);}
  const sc=G.group(b,L.w*.24,.152,L.d/2-.006);sc.r[2]=.25;
  const pan=G.box(sc,0,0,0,.10,.018,.075,C.scoop,{glow:.14});pan.chalkLitterScoop=true;
  const hd=G.box(sc,.085,.012,0,.07,.022,.024,C.scoop,{glow:.14});hd.chalkLitterScoop=true;
  b.tray=tray;b.sand=sand;b.scoop=sc;return b;
}
// Flexible neck: length of the neck mesh, its base anchor in the body, its tip anchor in the head,
// how far past the head anchor the fitted neck reaches up inside the skull, and the bent-segment fit.
// The neck mesh is a chain of short rigid lofts; fitNeck() places them along a quadratic curve
// whose control point sits between the back and the skull, so the neck arcs when the head turns
// or tucks instead of stretching as one straight loft.
const NECK=Object.freeze({len:.125,base:[0,.092,.006],head:[0,-.044,-.014],reach:.052,segs:4,overlap:.020,cap:.006,bend:.8,bendMax:.5});
// Ring profile of the neck mesh: y is the mesh length, rx/rz the half widths at each ring.
const NECK_RINGS=Object.freeze([
  {y:-.040,rx:.070,rz:.064},
  {y:-.008,rx:.062,rz:.058},
  {y:.026,rx:.052,rz:.050},
  {y:.062,rx:.045,rz:.044},
  {y:.096,rx:.040,rz:.040},
  {y:.125,rx:.036,rz:.036}
]);
function neckSize(y){
  const R=NECK_RINGS;
  if(y<=R[0].y)return [R[0].rx,R[0].rz];
  for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1];if(y<=b.y){const k=(y-a.y)/(b.y-a.y);return [lerp(a.rx,b.rx,k),lerp(a.rz,b.rz,k)];}}
  const z=R[R.length-1];return [z.rx,z.rz];
}
function buildRig(G,rootNode){
  // Low-poly faceted kitten, built from the reference art: a big faceted head with pointed ears and
  // pink inner ears, wide cheek tufts, a white faceted muzzle with a pink nose, dark almond eyes with
  // a soft seafoam glint, a pear-shaped body with haunches, straight front legs with white paws, and a
  // tail that grows from the lower back and curls up beside him.
  // Every part joins with overlap: the flexible neck bridges the upper back and the skull, the
  // legs start inside the chest and hips, and each tail joint overlaps the next.
  const cat=G.group(rootNode);cat.dynamic=true;cat.chalkPart="cat";cat.r[1]=FACE_TURN;
  const LOW={nose:"#e58fa6",noseShade:"#d67c96",earPink:"#f3b4bb",earDeep:"#e99ba8",dot:"#6a6070",mouth:"#5c4e5f",
    eye:"#14101f",teal:"#2c93bf",iris:"#5cdeff",sea:"#8af0ea",catch:"#ffffff"};
  const PAL={coat:["#fcfaf5","#f1ebdf","#e2dcd1","#cbc5ba","#b4aea4"],paw:["#fffefa","#f8f4ec","#ece6dc","#d9d3c8","#c1bbb1"],muzzle:["#ffffff","#fbf8f2","#f1ede5","#e2ddd4","#d0cbc2"]};
  const LIGHT=[-.34,.72,.60],LL=Math.hypot(LIGHT[0],LIGHT[1],LIGHT[2]);
  // Facet tint: each triangle is shaded by its facing (light from above, front and the cat's right)
  // with a small paper-like variation, so the surface reads as folded low-poly planes.
  const tint=(pts,center,pal)=>{
    const a=pts[0],b=pts[1],c=pts[2];
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];
    const cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3,cz=(a[2]+b[2]+c[2])/3;
    if(center){const d=(cx-center[0])*n[0]+(cy-center[1])*n[1]+(cz-center[2])*n[2];if(d<0)n=[-n[0],-n[1],-n[2]];}
    const br=(n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2])/LL;
    let j=Math.sin(cx*91.7+cy*57.3+cz*79.1)*43758.5453;j=j-Math.floor(j);
    const k=br+(j-.5)*.24;
    return pal[k>.66?0:k>.52?1:k>.36?2:k>.20?3:4];
  };
  const facet=(parent,pts,center,opt,pal)=>{const m=G3.tri(parent,pts,tint(pts,center,pal||PAL.coat),Object.assign({glow:.13},opt||{}));m.chalkFacet=true;return m;};
  // Vertical loft: rings stacked in y, each an N-sided ellipse in x/z. Flat facets, capped ends.
  const vLoft=(parent,rings,N,center,pal,opt)=>{
    const at=r=>{const a=[];for(let i=0;i<N;i++){const th=i*TAU/N;a.push([(r.x||0)+Math.sin(th)*r.rx,r.y,(r.z||0)+Math.cos(th)*r.rz]);}return a;};
    for(let j=0;j<rings.length-1;j++){
      const A=at(rings[j]),B=at(rings[j+1]);
      for(let i=0;i<N;i++){const k=(i+1)%N;
        if((i+j)%2){facet(parent,[A[i],B[i],A[k]],center,opt,pal);facet(parent,[A[k],B[i],B[k]],center,opt,pal);}
        else{facet(parent,[A[i],B[i],B[k]],center,opt,pal);facet(parent,[A[i],B[k],A[k]],center,opt,pal);}
      }
    }
    const r0=rings[0],r1=rings[rings.length-1],bot=at(r0),top=at(r1);
    const cb=[r0.x||0,r0.y-(r0.cap||.008),r0.z||0],ct=[r1.x||0,r1.y+(r1.cap||.008),r1.z||0];
    for(let i=0;i<N;i++){const k=(i+1)%N;facet(parent,[bot[i],cb,bot[k]],center,opt,pal);facet(parent,[top[k],ct,top[i]],center,opt,pal);}
  };
  // Z loft: rings stacked in z, each an N-sided ellipse in x/y. Used for the snout and the tail.
  const zLoft=(parent,rings,N,center,pal,opt)=>{
    const at=r=>{const a=[];for(let i=0;i<N;i++){const th=i*TAU/N;a.push([(r.x||0)+Math.sin(th)*r.rx,(r.y||0)+Math.cos(th)*r.ry,r.z]);}return a;};
    for(let j=0;j<rings.length-1;j++){
      const A=at(rings[j]),B=at(rings[j+1]);
      for(let i=0;i<N;i++){const k=(i+1)%N;
        if((i+j)%2){facet(parent,[A[i],B[i],A[k]],center,opt,pal);facet(parent,[A[k],B[i],B[k]],center,opt,pal);}
        else{facet(parent,[A[i],B[i],B[k]],center,opt,pal);facet(parent,[A[i],B[k],A[k]],center,opt,pal);}
      }
    }
    const r0=rings[0],r1=rings[rings.length-1],bot=at(r0),top=at(r1),dir=r1.z>=r0.z?1:-1;
    const cb=[r0.x||0,r0.y||0,r0.z-dir*(r0.cap||.006)],ct=[r1.x||0,r1.y||0,r1.z+dir*(r1.cap||.006)];
    for(let i=0;i<N;i++){const k=(i+1)%N;facet(parent,[bot[i],cb,bot[k]],center,opt,pal);facet(parent,[top[k],ct,top[i]],center,opt,pal);}
  };
  // Flat coloured polygon facing +z (eyes, nose, dots): a fan of flat triangles.
  const flat=(parent,pts,z,col,key,glow)=>{
    let cx=0,cy=0;for(const p of pts){cx+=p[0];cy+=p[1];}cx/=pts.length;cy/=pts.length;
    const out=[];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length];
      const m=G3.tri(parent,[[cx,cy,z],[a[0],a[1],z],[b[0],b[1],z]],col,{glow:glow===undefined?.15:glow});
      m.chalkFacet=true;if(key)m[key]=true;out.push(m);
    }
    return out;
  };

  // ---- Body: faceted pear with wide haunches, chest and a neck that runs up into the head.
  const body=G.group(cat);body.dynamic=true;body.chalkPart="body";
  const bw=N.bodyW,ful=.94+.10*N.full;
  vLoft(body,[
    {y:-.186,rx:.100*bw*ful,rz:.090*ful,z:-.004,cap:.007},
    {y:-.132,rx:.110*bw*ful,rz:.098*ful,z:-.006},
    {y:-.070,rx:.092*bw*ful,rz:.084*ful,z:-.006},
    {y:-.014,rx:.076*bw,rz:.072,z:-.004},
    {y:.046,rx:.060*bw,rz:.060,z:.002},
    {y:.100,rx:.050*bw,rz:.050,z:.004},
    {y:.150,rx:.044*bw,rz:.044,z:.002,cap:.008}
  ],10,[0,-.02,-.004],PAL.coat,{glow:.12});
  // Chest ruff: pointed long-fur locks hanging from under the chin down the chest, as in the
  // long-hair reference. Each lock is a faceted 4-plane clump with a raised ridge; they overlap
  // the chest and the inner edges of the front legs so the bib reads as thick fur.
  const lock=(x0,yTop,yTip,w,zBase,lift,pal)=>{
    const yMid=yTop+(yTip-yTop)*.36,c=[x0,yMid,zBase-.02];
    const root=[x0,yTop,zBase],left=[x0-w,yMid,zBase+.004],right=[x0+w,yMid,zBase+.004],tip=[x0,yTip,zBase+.006],ridge=[x0,yMid,zBase+.006+lift];
    for(const [pts,g] of [[[root,left,ridge],.18],[[root,ridge,right],.17],[[left,tip,ridge],.16],[[ridge,tip,right],.15]]){const m=facet(body,pts,c,{glow:g},pal);m.chalkRuff=true;}
  };
  lock(-.017,.082,.030,.015,.062,.015,PAL.muzzle);
  lock(.017,.082,.030,.015,.062,.015,PAL.muzzle);
  lock(0,.090,-.006,.019,.066,.017,PAL.muzzle);

  // ---- Neck and scruff: a flexible faceted bridge from the top of the back up into the skull.
  // The neck is a chain of short rigid lofts. fitNeck() bends the chain along a curve with a
  // control point between the back and the skull, so the spine arcs when the head turns or tucks
  // and the head stays joined to the shoulders in every animation.
  const neck=G.group(cat);neck.dynamic=true;neck.chalkPart="neck";
  const nSegs=Math.max(2,NECK.segs|0),nY0=NECK_RINGS[0].y,nY1=NECK_RINGS[NECK_RINGS.length-1].y;
  neck.segs=[];
  for(let s=0;s<nSegs;s++){
    const g=G.group(neck);g.dynamic=true;g.chalkPart="neckSeg";
    const ya=lerp(nY0,nY1,s/nSegs),yb=lerp(nY0,nY1,(s+1)/nSegs);g.chalkSeg=[ya,yb];
    const rings=[];
    for(let j=0;j<=2;j++){const u=j/2,y=lerp(ya,yb,u),[rx,rz]=neckSize(y);rings.push({y:u,rx,rz,cap:NECK.cap});}
    vLoft(g,rings,8,[0,.5,0],PAL.coat,{glow:.12});
    neck.segs.push(g);
  }

  // ---- Front legs: start inside the chest, run straight down to white paws with toe marks.
  const mkFront=(side,tag)=>{
    const g=G.group(cat);g.dynamic=true;g.chalkPart="leg"+tag;g.chalkOff=[0,0,0];
    vLoft(g,[
      {y:.034,rx:.023,rz:.027,z:.000,cap:.010},
      {y:.000,rx:.028,rz:.032,z:.002},
      {y:-.070,rx:.027,rz:.030,z:.008},
      {y:-.140,rx:.024,rz:.028,z:.012},
      {y:-.176,rx:.024,rz:.028,z:.012,cap:.004}
    ],8,[0,-.08,.006],PAL.coat,{glow:.12});
    vLoft(g,[
      {y:-.198,rx:.030,rz:.042,z:.030,cap:.020},
      {y:-.176,rx:.031,rz:.044,z:.026},
      {y:-.150,rx:.026,rz:.038,z:.016,cap:.006}
    ],8,[0,-.175,.028],PAL.paw,{glow:.15});
    for(const tx of [-.013,0,.013]){const m=G.box(g,tx,-.180,.0655,.0026,.015,.003,"#c4bcb2",{glow:.05});m.chalkToe=true;}
    return g;
  };
  // ---- Hind legs: faceted haunch bulges with white hind paws peeking forward.
  const mkHind=(side,tag)=>{
    const g=G.group(cat);g.dynamic=true;g.chalkPart="leg"+tag;g.chalkOff=[0,0,0];
    vLoft(g,[
      {y:.054,rx:.030,rz:.050,x:side*.004,z:.000,cap:.012},
      {y:.020,rx:.040,rz:.066,x:side*.014,z:-.002},
      {y:-.030,rx:.045,rz:.074,x:side*.018,z:.000},
      {y:-.076,rx:.040,rz:.066,x:side*.020,z:.004},
      {y:-.104,rx:.026,rz:.046,x:side*.014,z:.012,cap:.010}
    ],8,[side*.012,-.03,0],PAL.coat,{glow:.11});
    vLoft(g,[
      {y:-.130,rx:.028,rz:.036,x:side*.010,z:.034,cap:.022},
      {y:-.108,rx:.029,rz:.038,x:side*.010,z:.032},
      {y:-.082,rx:.023,rz:.030,x:side*.010,z:.024,cap:.004}
    ],8,[side*.010,-.10,.030],PAL.paw,{glow:.14});
    for(const tx of [-.011,0,.011]){const m=G.box(g,side*.010+tx,-.116,.0695,.0024,.013,.003,"#c4bcb2",{glow:.05});m.chalkToe=true;}
    return g;
  };
  const legs={FL:mkFront(-1,"FL"),FR:mkFront(1,"FR"),HL:mkHind(-1,"HL"),HR:mkHind(1,"HR")};

  // ---- Tail: seven faceted joints that overlap, rooted at the lower back.
  const tail=[],TL=[.040,.040,.040,.040,.038,.036,.032];
  for(let i=0;i<7;i++){
    const j=i===0?G.group(cat):G.group(tail[i-1],0,0,-TL[i-1]);
    j.dynamic=true;j.chalkPart="tail"+i;tail.push(j);
    const R=(.031-i*.0017)*(.9+.12*N.tailFull);
    zLoft(j,[
      {z:.018,rx:R*.78,ry:R*.78,cap:.006},
      {z:.000,rx:R,ry:R},
      {z:-.021,rx:R*.94,ry:R*.94},
      {z:-.040,rx:R*.84,ry:R*.84,cap:.004}
    ],8,[0,0,-.010],PAL.coat,{glow:.13});
    j.chalkTailRad=R;
  }

  // ---- Head: one big faceted form, wide cheeks, pointed ears with pink inners.
  const head=G.group(cat,0,.350,.040);head.dynamic=true;head.chalkPart="head";
  const hw=N.headW*N.head,hd=N.head;
  vLoft(head,[
    {y:-.078,rx:.032*hw,rz:.032*hd,z:.016,cap:.008},
    {y:-.054,rx:.084*hw,rz:.064*hd,z:.004},
    {y:-.020,rx:.101*hw,rz:.080*hd,z:0},
    {y:.020,rx:.099*hw,rz:.080*hd,z:-.002},
    {y:.054,rx:.082*hw,rz:.068*hd,z:-.005},
    {y:.080,rx:.050*hw,rz:.044*hd,z:-.008,cap:.008}
  ],10,[0,-.002,-.002],PAL.coat,{glow:.14});
  // Cheek fur points: two small faceted tufts each side, like the reference's pointed cheeks.
  for(const s of [-1,1])for(const [pts,col] of [
    [[[s*.092,-.004,.034],[s*.123,-.033,.010],[s*.092,-.046,.040]],"#f1ebdf"],
    [[[s*.088,-.048,.040],[s*.116,-.064,.010],[s*.058,-.074,.032]],"#e2dcd1"]]
  ){const m=G3.tri(head,pts,col,{glow:.12});m.chalkFacet=true;m.chalkCheek=true;}
  const makeEar=side=>{
    const ear=G.group(head,side*.058,.058,-.004);
    ear.dynamic=true;ear.chalkPart=side<0?"earL":"earR";
    const A=[side*-.034,-.010,.026],B=[side*.036,.002,.016],T=[side*.052,.104,-.006],Cb=[side*-.034,-.010,-.020],Db=[side*.036,.002,-.020];
    const ctr=[side*.004,.020,-.002];
    facet(ear,[A,B,T],ctr,{glow:.13},["#fcfaf5","#f3ede2","#e6e0d5","#d0cabf","#bcb6ac"]);
    facet(ear,[B,Db,T],ctr,{glow:.10});
    facet(ear,[Db,Cb,T],ctr,{glow:.09});
    facet(ear,[Cb,A,T],ctr,{glow:.11});
    // Pink inner ear panel, two facets for the folded look.
    const mp=(u,v,w)=>[A[0]*u+B[0]*v+T[0]*w,A[1]*u+B[1]*v+T[1]*w,A[2]*u+B[2]*v+T[2]*w+.0018];
    const i1=mp(.17,.17,.66),i2=mp(.05,.78,.17),i3=mp(.46,.07,.47),i4=mp(.32,.36,.32);
    for(const [pts,col] of [[[i1,i2,i4],LOW.earPink],[[i2,i3,i4],LOW.earDeep],[[i1,i4,i3],LOW.earPink]]){
      const m=G3.tri(ear,pts,col,{glow:.16});m.chalkFacet=true;m.chalkEarInner=true;
    }
    return ear;
  };
  const ears={L:makeEar(-1),R:makeEar(1)};

  // ---- Muzzle: white faceted snout, pink nose, small smile and whisker dots.
  zLoft(head,[
    {z:.052,rx:.042,ry:.032,y:-.022,cap:.004},
    {z:.074,rx:.039,ry:.029,y:-.022},
    {z:.086,rx:.024,ry:.018,y:-.022,cap:.004}
  ],8,[0,-.022,.062],PAL.muzzle,{glow:.17});
  const noseM=G3.tri(head,[[-.016,-.002,.0898],[.016,-.002,.0898],[0,-.020,.0938]],LOW.nose,{glow:.22});noseM.chalkFacet=true;noseM.chalkNose=true;
  const noseS=G3.tri(head,[[.016,-.002,.0898],[0,-.020,.0938],[.010,-.011,.0920]],LOW.noseShade,{glow:.18});noseS.chalkFacet=true;noseS.chalkNose=true;
  for(const [mx,my,mr] of [[-.012,-.0260,-.56],[-.004,-.0290,-.13],[.004,-.0290,.13],[.012,-.0260,.56]]){
    const mm=G.box(head,mx,my,.0896,.0092,.0022,.0026,LOW.mouth,{glow:.05});mm.r=[0,0,mr];mm.chalkMouth=true;
  }
  for(const s of [-1,1])for(const [dx,dy,dz] of [[.030,-.030,.0790],[.036,-.022,.0775],[.026,-.011,.0835]]){
    flat(head,[[0,.0028],[.0028,0],[0,-.0028],[-.0028,0]],0,LOW.dot,"chalkDot",.05).forEach(m=>{m.p=[s*dx,dy,dz];});
  }

  // ---- Eyes: dark almond eyes with a teal seafoam glint at the bottom and two white catchlights.
  const makeEye=side=>{
    const eye=G.group(head,side*.047,.008,.0705);
    eye.dynamic=true;eye.chalkPart=side<0?"eyeL":"eyeR";eye.chalkEye=true;eye.chalkEyeLayers=0;eye.chalkEyeRadius=.023;
    eye.r=[0,side*.30,side*.09];
    const poly=(pts,z,col,key,glow)=>{flat(eye,pts,z,col,key,glow).forEach(m=>{m.chalkEyePart=true;eye.chalkEyeLayers++;});};
    poly([[-.002,.0226],[.009,.0185],[.0155,.0105],[.019,.000],[.017,-.0095],[.0105,-.017],[.000,-.0205],[-.009,-.0185],[-.016,-.0105],[-.019,0],[-.0155,.0105],[-.009,.0185]],0,LOW.eye,"chalkEyeRim",.10);
    poly([[-.0135,-.0075],[-.0085,-.0145],[.0005,-.0175],[.0085,-.0155],[.0125,-.0100],[.0045,-.0120],[-.0045,-.0110]],.0016,LOW.teal,"chalkIrisRing",.35);
    poly([[-.0080,-.0110],[-.0020,-.0148],[.0040,-.0138],[.0000,-.0115],[-.0040,-.0105]],.0026,LOW.iris,"chalkIris",.70);
    poly([[-.0055,-.0122],[-.0015,-.0140],[.0016,-.0132],[-.0010,-.0120]],.0032,LOW.sea,"chalkSeafoam",.85);
    const hex=(cx,cy,r)=>[0,1,2,3,4,5].map(i=>[cx+Math.cos(i*Math.PI/3+Math.PI/6)*r,cy+Math.sin(i*Math.PI/3+Math.PI/6)*r]);
    poly(hex(-.0065,.0072,.0052),.0020,LOW.catch,"chalkCatch",1);
    poly(hex(.0062,-.0048,.0024),.0018,LOW.catch,"chalkCatch2",1);
    return eye;
  };
  const eyes={L:makeEye(-1),R:makeEye(1)};
  return {cat,body,neck,head,eyes,ears,legs,tail,cloth:null,root:null};
}
const P=(p,r,s=[1,1,1])=>({p:cp(p),r:cp(r),s:cp(s)});
function tailPose(p,joints){return {p:cp(p),joints:joints.map(cp)};}
function poseData(name){
  switch(name){
    case "sit":return {
      // The reference pose: upright faceted sit, front paws together, tail curled up beside him.
      body:P([0,.200,0],[0,0,0],[1,1,1]),
      head:P([0,.368,.024],[0,0,0]),
      legs:{
        FL:P([-.034,.222,.034],[0,0,.03]),FR:P([.034,.222,.034],[0,0,-.03]),
        HL:P([-.066,.146,-.002],[0,0,-.05]),HR:P([.066,.146,-.002],[0,0,.05])
      },
      ears:{L:[0,0,0],R:[0,0,0]},
      tail:tailPose([0,.046,-.045],[[.06,1.55,0],[.06,0,0],[.10,0,0],[.26,0,0],[.46,0,0],[.54,0,0],[.46,0,0]])
    };
    case "walk":return {
      body:P([0,.200,0],[.05,0,0],[1,1,1]),
      head:P([0,.365,.024],[-.05,0,0]),
      legs:{
        FL:P([-.034,.224,.036],[-.35,0,.04]),FR:P([.034,.222,.020],[.26,0,-.04]),
        HL:P([-.062,.142,-.014],[.26,0,-.05]),HR:P([.062,.142,0],[-.24,0,.05])
      },
      ears:{L:[-.04,0,.05],R:[-.04,0,-.05]},
      tail:tailPose([0,.052,-.060],[[.30,.92,0],[.16,0,0],[.20,0,0],[.16,0,0],[.12,0,0],[.08,0,0],[.04,0,0]])
    };
    case "pounce":return {
      body:P([0,.186,.018],[.14,0,0],[1,.97,1.02]),
      head:P([0,.356,.036],[.02,0,0]),
      legs:{
        FL:P([-.040,.226,.050],[-1.15,0,.06]),FR:P([.040,.226,.050],[-1.15,0,-.06]),
        HL:P([-.064,.144,-.012],[.85,0,-.06]),HR:P([.064,.144,-.012],[.85,0,.06])
      },
      ears:{L:[-.20,0,.10],R:[-.20,0,-.10]},
      tail:tailPose([0,.046,-.062],[[-.10,.98,0],[.12,0,0],[.12,0,0],[.08,0,0],[.02,0,0],[-.02,0,0],[-.04,0,0]])
    };
    case "lap":return {
      // Standing upright on Fiji's lap during the hug: the haunches rest on the tops of her legs,
      // the hind legs stand under the body with the back paws planted on her thighs, the chest
      // leans into her, the front paws rest on her chest, the head tucks up toward her neck and
      // the tail curls up beside him. The tail root sits inside the lower back.
      body:P([0,.219,.150],[.03,0,0],[1,1,1]),
      head:P([0,.512,.124],[.06,.60,.20]),
      legs:{
        FL:P([-.042,.256,.191],[-2.75,0,.10]),FR:P([.042,.256,.191],[-2.75,0,-.10]),
        HL:P([-.066,.119,.147],[-.03,0,-.045]),HR:P([.066,.119,.147],[-.03,0,.045])
      },
      ears:{L:[-.10,0,.16],R:[-.10,0,-.16]},
      tail:tailPose([0,.070,.100],[[.34,1.30,0],[.40,.20,0],[.36,0,.10],[.30,0,.16],[.24,0,.14],[.18,0,.10],[.12,0,.06]])
    };
    default:return {
      // Nap loaf: low body just above the cloth, front paws tucked back under the chest, hind
      // paws tucked forward under the haunches, and the tail wrapped around the left side to
      // rest beside the front paws. The tail root stays inside the lower back.
      body:P([0,.185,.002],[.06,0,0],[1.02,.955,1.03]),
      head:P([0,.343,.036],[.17,.06,.03]),
      legs:{
        FL:P([-.036,.208,.028],[.44,0,.03]),FR:P([.036,.208,.028],[.44,0,-.03]),
        HL:P([-.066,.129,-.056],[-.40,0,-.05]),HR:P([.066,.129,-.056],[-.40,0,.05])
      },
      ears:{L:[.05,0,.06],R:[.05,0,-.06]},
      tail:tailPose([0,.032,-.100],[[0,1.70,0],[0,.27,0],[0,.27,0],[0,.32,0],[0,.34,0],[0,.34,0],[0,.30,0]])
    };
  }
}
function clonePose(p){
  const out={body:P(p.body.p,p.body.r,p.body.s),head:P(p.head.p,p.head.r,p.head.s),legs:{},ears:{L:cp(p.ears.L),R:cp(p.ears.R)},tail:{p:cp(p.tail.p),joints:p.tail.joints.map(cp)}};
  for(const k of ["FL","FR","HL","HR"])out.legs[k]=P(p.legs[k].p,p.legs[k].r,p.legs[k].s);
  return out;
}
function mix3(a,b,k){a[0]=lerp(a[0],b[0],k);a[1]=lerp(a[1],b[1],k);a[2]=lerp(a[2],b[2],k);}
function mixP(a,b,k){mix3(a.p,b.p,k);mix3(a.r,b.r,k);mix3(a.s,b.s,k);}
function blendBase(target,k){
  mixP(base.body,target.body,k);mixP(base.head,target.head,k);
  for(const key of ["FL","FR","HL","HR"])mixP(base.legs[key],target.legs[key],k);
  for(const side of ["L","R"])mix3(base.ears[side],target.ears[side],k);
  mix3(base.tail.p,target.tail.p,k);
  for(let i=0;i<base.tail.joints.length;i++)mix3(base.tail.joints[i],target.tail.joints[i],k);
}
// Pull the posed rig toward another pose by weight w (used to melt from sit into lap).
function mixRigTo(target,w){
  mixP(rig.body,target.body,w);mixP(rig.head,target.head,w);
  for(const key of ["FL","FR","HL","HR"])mixP(rig.legs[key],target.legs[key],w);
  mix3(rig.ears.L.r,target.ears.L,w);mix3(rig.ears.R.r,target.ears.R,w);
  mix3(rig.tail[0].p,target.tail.p,w);
  for(let i=0;i<rig.tail.length;i++)mix3(rig.tail[i].r,target.tail.joints[i],w);
}
function applyBase(st){
  rig.cat.p=[0,0,0];rig.cat.r=[0,FACE_TURN,0];rig.cat.s=[1,1,1];
  rig.body.p=cp(st.body.p);rig.body.r=cp(st.body.r);rig.body.s=cp(st.body.s);
  rig.head.p=cp(st.head.p);rig.head.r=cp(st.head.r);rig.head.s=cp(st.head.s);
  for(const key of ["FL","FR","HL","HR"]){const g=rig.legs[key],s=st.legs[key];g.p=cp(s.p);g.r=cp(s.r);g.s=cp(s.s);}
  rig.ears.L.r=cp(st.ears.L);rig.ears.R.r=cp(st.ears.R);
  rig.tail[0].p=cp(st.tail.p);
  for(let i=0;i<rig.tail.length;i++)rig.tail[i].r=cp(st.tail.joints[i]);
  rig.eyes.L.s=[1,1,1];rig.eyes.R.s=[1,1,1];
}
// ---------------------------------------------------------------------------
// Flexible spine: the neck is re-fitted every frame between the upper back and the skull.
// The chain runs along a quadratic curve: base anchor in the back, control point in between from
// the body and head frames, head anchor in the skull, and a short reach up inside the head. When
// the head turns or tucks away from the back line the control point leaves the chord, so the neck
// bends into an arc like a stretching cat instead of one straight loft. Base and tip stay buried.
// ---------------------------------------------------------------------------
function rigPoint(g,v){const [ax,ay,az]=g.r,s=g.s||[1,1,1],a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az),x=v[0]*s[0],y=v[1]*s[1],z=v[2]*s[2];
  return [g.p[0]+c*e*x-c*f*y+d*z,g.p[1]+(a*f+b*d*e)*x+(a*e-b*d*f)*y-b*c*z,g.p[2]+(b*f-a*d*e)*x+(b*e+a*d*f)*y+a*c*z];}
function rigAxisZ(g){const [ax,ay,az]=g.r,a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az);return [d,-b*c,a*c];}
// The group's own +Y axis in its parent space (the way a segment of the neck points).
function rigAxisY(g){const [ax,ay,az]=g.r,a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az);return [-c*f,a*e-b*d*f,b*e+a*d*f];}
const NECKFIT={base:[0,0,0],ctrl:[0,0,0],mid:[0,0,0],tip:[0,0,0]};
function fitNeck(){
  const n=rig?.neck;if(!n||!n.segs)return;
  const B=rigPoint(rig.body,NECK.base),H=rigPoint(rig.head,NECK.head);
  let dx=H[0]-B[0],dy=H[1]-B[1],dz=H[2]-B[2],L=Math.hypot(dx,dy,dz);
  if(L<1e-4){dx=0;dy=1;dz=0;L=1;}
  const ub=rigAxisY(rig.body),uh=rigAxisY(rig.head),fb=rigAxisZ(rig.body),fh=rigAxisZ(rig.head);
  // Control point: the chord midpoint pushed along the difference between the body frame and the
  // head frame (up + forward). Aligned head and back give no push, so the neck is straight; a
  // turned or tucked head pushes the control point off the chord and the neck arcs.
  let ox=(ub[0]+fb[0]-uh[0]-fh[0])*NECK.bend*L;
  let oy=(ub[1]+fb[1]-uh[1]-fh[1])*NECK.bend*L;
  let oz=(ub[2]+fb[2]-uh[2]-fh[2])*NECK.bend*L;
  const om=Math.hypot(ox,oy,oz),lim=NECK.bendMax*L;
  if(om>lim){const k=lim/om;ox*=k;oy*=k;oz*=k;}
  const P=[(B[0]+H[0])/2+ox,(B[1]+H[1])/2+oy,(B[2]+H[2])/2+oz];
  const norm3=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];};
  const tb=norm3(P[0]-B[0],P[1]-B[1],P[2]-B[2]),th=norm3(H[0]-P[0],H[1]-P[1],H[2]-P[2]);
  // Mesh y runs from the bottom ring to NECK.len. y=0 is the back anchor, y=yH the head anchor,
  // and the remaining length reaches on inside the skull along the head direction.
  const S=(L+NECK.reach)/NECK.len,yH=NECK.len*L/(L+NECK.reach);
  const at=y=>{
    if(y<=0)return [B[0]+tb[0]*y*S,B[1]+tb[1]*y*S,B[2]+tb[2]*y*S];
    if(y>=yH)return [H[0]+th[0]*(y-yH)*S,H[1]+th[1]*(y-yH)*S,H[2]+th[2]*(y-yH)*S];
    const u=1-y/yH,t=y/yH;
    return [u*u*B[0]+2*t*u*P[0]+t*t*H[0],u*u*B[1]+2*t*u*P[1]+t*t*H[1],u*u*B[2]+2*t*u*P[2]+t*t*H[2]];
  };
  for(const g of n.segs){
    const [ya,yb]=g.chalkSeg,A=at(ya),E=at(yb);
    let cx=E[0]-A[0],cy=E[1]-A[1],cz=E[2]-A[2],len=Math.hypot(cx,cy,cz);
    if(len<1e-5){cx=0;cy=1;cz=0;len=1;}
    const uy=[cx/len,cy/len,cz/len];
    // Twist follows the neck: body forward at the back, head forward at the skull.
    const kf=clamp((ya+yb)*.5/NECK.len,0,1);
    let zx=fb[0]*(1-kf)+fh[0]*kf,zy=fb[1]*(1-kf)+fh[1]*kf,zz=fb[2]*(1-kf)+fh[2]*kf;
    const dot=zx*uy[0]+zy*uy[1]+zz*uy[2];zx-=uy[0]*dot;zy-=uy[1]*dot;zz-=uy[2]*dot;
    let zl=Math.hypot(zx,zy,zz);
    if(zl<.15){zx=uy[1];zy=-uy[0];zz=0;zl=Math.hypot(zx,zy,zz)||1;}
    zx/=zl;zy/=zl;zz/=zl;
    // X = Y x Z keeps the frame right-handed (the renderer rotates groups in the same convention).
    const xx=uy[1]*zz-uy[2]*zy,ov=NECK.overlap;
    g.p=[A[0]-uy[0]*ov,A[1]-uy[1]*ov,A[2]-uy[2]*ov];
    g.r=[Math.atan2(-zy,zz),Math.asin(clamp(zx,-1,1)),Math.atan2(-uy[0],xx)];
    g.s=[1,len+ov*2,1];
  }
  const m=at(yH*.5);
  NECKFIT.base=cp(B);NECKFIT.ctrl=cp(P);NECKFIT.mid=m;NECKFIT.tip=at(NECK.len);
}
// ---------------------------------------------------------------------------
// Leg sockets: every leg is pinned to one point inside the body (a shoulder in the chest or
// a hip in the lower back). captureLegs() records those points for the current pose in the
// body's own frame (like the neck anchors above); fitLegs() puts each leg back on its point
// after the body bobs, turns, squashes or breathes, so the leg tops stay joined at the same
// place at all times. Leg motion adds rotation, a small body-local offset (chalkOff) or a
// gentle fold/stretch along the leg; it never pulls the leg off its point.
// ---------------------------------------------------------------------------
const LEGS=["FL","FR","HL","HR"];
const SOCKET={FL:[0,0,0],FR:[0,0,0],HL:[0,0,0],HR:[0,0,0]};
function rigLocal(g,w){
  const [ax,ay,az]=g.r,[sx,sy,sz]=g.s||[1,1,1],a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az),x=w[0]-g.p[0],y=w[1]-g.p[1],z=w[2]-g.p[2];
  return [(c*e*x+(a*f+b*d*e)*y+(b*f-a*d*e)*z)/sx,(-c*f*x+(a*e-b*d*f)*y+(b*e+a*d*f)*z)/sy,(d*x-b*c*y+a*c*z)/sz];
}
function captureLegs(){
  if(!rig)return;
  for(const k of LEGS){const g=rig.legs[k],S=rigLocal(rig.body,g.p);SOCKET[k][0]=S[0];SOCKET[k][1]=S[1];SOCKET[k][2]=S[2];if(!g.chalkOff)g.chalkOff=[0,0,0];g.chalkOff[0]=g.chalkOff[1]=g.chalkOff[2]=0;}
}
function fitLegs(){
  if(!rig)return;
  for(const k of LEGS){const g=rig.legs[k],S=SOCKET[k],o=g.chalkOff||[0,0,0],q=rigPoint(rig.body,[S[0]+o[0],S[1]+o[1],S[2]+o[2]]);g.p[0]=q[0];g.p[1]=q[1];g.p[2]=q[2];}
}
// Vertical leg length that moves a paw by dy metres without moving the leg top.
const LEG_LEN=.22;
function foldLeg(g,dy){g.s[1]*=clamp(1+dy/LEG_LEN,.55,1.45);}
// ---------------------------------------------------------------------------
// Movement overlays: walk cycle, stair climb, hops, landing catch, play and spot idles.
// ---------------------------------------------------------------------------
// "Sit with Chalk" cuddle timeline (seconds): greet, paw pats, nuzzle, hop into her lap, settle, hold.
const CUD=Object.freeze({greet:.9,pet:4.2,nuzzle:3.4,climb:1.2,settle:1.1});
const CUD_PET0=CUD.greet,CUD_PET1=CUD_PET0+CUD.pet,CUD_NUZ1=CUD_PET1+CUD.nuzzle,CUD_CLIMB1=CUD_NUZ1+CUD.climb,CUD_HOLD0=CUD_CLIMB1+CUD.settle;
function pulseAt(u,c,w){return smooth(clamp(1-Math.abs(u-c)/w,0,1));}
function cuddleCurve(t){
  const w={t,phase:"greet",greet:0,pet:0,pat:0,nuzzle:0,climb:0,open:0,hold:0,settle:0,look:0,eyeClose:0};
  const edge=(a,b)=>Math.max(0,Math.min(1,(t-a)/.35))*Math.max(0,Math.min(1,(b-t)/.35));
  if(t<CUD_HOLD0){
    if(t<CUD_PET0){w.greet=1;w.phase="greet";}
    else if(t<CUD_PET1){w.pet=edge(CUD_PET0,CUD_PET1);w.phase="pet";const pp=(t-CUD_PET0)/CUD.pet;w.pat=Math.max(pulseAt(pp,.20,.10),pulseAt(pp,.50,.10),pulseAt(pp,.80,.10))*w.pet;}
    else if(t<CUD_NUZ1){w.nuzzle=edge(CUD_PET1,CUD_NUZ1);if(w.nuzzle<=0)w.nuzzle=1;w.phase="nuzzle";}
    else if(t<CUD_CLIMB1){w.climb=clamp((t-CUD_NUZ1)/CUD.climb,0,1);w.open=Math.pow(Math.sin(Math.PI*w.climb),.55);w.phase="climb";}
    else {w.hold=smooth((t-CUD_CLIMB1)/CUD.settle);w.settle=w.hold;w.phase="settle";}
  }else{w.hold=1;w.settle=1;w.phase="hold";}
  w.look=clamp((w.phase==="greet"?.5:0)+w.pet+w.nuzzle*.8+w.hold*.6,0,1);
  w.eyeClose=clamp((w.phase==="greet"?.08:0)+.30*w.pet+.88*w.nuzzle+.93*w.hold,0,.94);
  return w;
}
function applyWalkOverlay(w){
  const ph=R.gait*TAU/STRIDE,defs=[["FL",0],["HR",1],["FR",2],["HL",3]];
  for(const [key,off] of defs){const g=rig.legs[key],a=ph+off*Math.PI/2,lift=Math.max(0,Math.sin(a));
    g.r[0]+=w*.42*Math.cos(a);g.r[2]+=w*((key==="FL"||key==="HL"?-1:1)*.03*lift);
    // The paw lifts by folding the leg a little about its fixed socket, so the leg top stays in the body.
    foldLeg(g,-w*.040*lift);}
  rig.body.r[0]+=w*(-.025);rig.body.p[1]+=w*(-.006+.012*Math.sin(2*ph));rig.body.r[2]+=w*.030*Math.sin(ph);
  rig.head.r[0]+=w*(-.03+.035*Math.sin(2*ph+.6));rig.head.r[2]-=w*.022*Math.sin(ph);rig.head.p[1]+=w*.008*Math.sin(2*ph+.6);
  rig.tail[0].r[0]+=w*.20;
  for(let i=1;i<rig.tail.length;i++)rig.tail[i].r[1]+=w*.10*Math.sin(ph*.5-i*.42);
  rig.ears.L.r[2]+=w*.05*Math.sin(2*ph+.2);rig.ears.R.r[2]-=w*.05*Math.sin(2*ph+.2);
}
// Stair climb: nose-up posture on the way up, nose-down care on the way down, four paws stepping tread by tread.
function applyStairOverlay(w){
  const dir=R.stairDir||1,run=stairRunV(),s=R.gait/run,f=s-Math.floor(s),cyc=s*TAU;
  const steps=[["FL",.00],["FR",.26],["HL",.50],["HR",.76]];
  for(const [key,off] of steps){
    const u=((f-off)%1+1)%1,L=u<.34?Math.sin(Math.PI*u/.34):0,g=rig.legs[key],front=key[0]==="F";
    g.r[0]+=w*(front?-.60:.24);
    g.r[0]+=w*(dir>0?-1:1)*(front?.62:.46)*L;
    foldLeg(g,-w*(.030*L+(front?.018:0)));g.chalkOff[2]+=w*.022*L;
    g.r[2]+=w*((key==="FL"||key==="HL"?-1:1)*.05);
  }
  rig.body.r[0]+=w*(dir>0?-.30:.20);
  rig.body.p[1]+=w*(-.012+.010*Math.sin(cyc*2));rig.body.p[2]+=w*(dir>0?.02:-.01);
  rig.head.r[0]+=w*(dir>0?.30:-.16)+w*.035*Math.sin(cyc*2);
  rig.head.p[1]+=w*.012*Math.sin(cyc*2+.4);rig.head.p[2]+=w*.018;
  rig.tail[0].r[0]+=w*(.28+.05*Math.sin(cyc));
  for(let i=1;i<rig.tail.length;i++)rig.tail[i].r[1]+=w*.10*Math.sin(cyc-i*.55)*(1+i*.10);
  rig.ears.L.r[0]+=w*((dir>0?-.16:-.04)+.04*Math.sin(cyc*2));rig.ears.R.r[0]+=w*((dir>0?-.16:-.04)+.04*Math.sin(cyc*2+.5));
  rig.cat.p[1]+=w*.006*Math.sin(cyc*2);
}
// Hop: crouch, spring with reaching front paws and pushing hind legs, then braces for the landing.
function applyHopPose(p,kind,w,scale){
  const k=w*(scale||1),crouch=p<.16?Math.sin(p/.16*Math.PI):0;
  const air=clamp((p-.14)/.72,0,1),arc=Math.sin(Math.PI*air),land=clamp((p-.78)/.22,0,1);
  rig.cat.p[1]+=k*(-.026*crouch);
  rig.body.r[0]+=k*(.20*crouch-.22*arc+.10*land);rig.body.p[1]+=k*(-.035*crouch+.035*arc);
  rig.body.s[1]*=1+k*(-.08*crouch+.06*arc-.05*land);rig.body.s[2]*=1+k*(.05*arc);
  rig.head.r[0]+=k*(.16*crouch-.18*arc+.10*land);rig.head.p[1]+=k*(-.02*crouch+.02*arc);
  for(const key of ["FL","FR"]){const g=rig.legs[key];
    g.r[0]+=k*(.25*crouch-1.05*arc+.40*land);g.r[2]+=k*((key==="FL"?-1:1)*.10*arc);
    foldLeg(g,k*.036*crouch);g.chalkOff[1]+=k*.015*arc;g.chalkOff[2]+=k*.030*arc;}
  for(const key of ["HL","HR"]){const g=rig.legs[key];
    g.r[0]+=k*(.22*crouch+.85*arc-.35*land);g.r[2]+=k*((key==="HL"?-1:1)*.12*arc);
    foldLeg(g,k*.036*crouch);g.chalkOff[1]+=k*.008*arc;}
  rig.ears.L.r[0]+=k*(-.20*arc+.08*crouch);rig.ears.R.r[0]+=k*(-.20*arc+.08*crouch);
  rig.tail[0].r[0]+=k*(.30*crouch+.22*arc-.12*land);
  for(let i=1;i<rig.tail.length;i++)rig.tail[i].r[0]+=k*.10*arc*(1-i*.07);
  if(!(kind==="hopUp"||kind==="stepUp"))rig.head.r[0]+=k*.06*land;
}
function applyHopOverlay(w){applyHopPose(clamp(R.hopP,0,1),R.hopKind||"hopUp",w,1);}
// Landing catch: front paws touch first, the body squashes to absorb the drop, then springs back.
function applyLandOverlay(u,A){
  u=clamp(u,0,1);if(u>=1||A<=0)return;
  const c=u<.16?smooth(u/.16):Math.exp(-(u-.16)*7.5),osc=Math.sin(u*15)*Math.exp(-u*5.5);
  rig.body.p[1]+=A*(-.058*c+.010*osc);rig.body.s[1]*=1+A*(-.15*c+.02*osc);
  rig.body.s[0]*=1+A*.06*c;rig.body.s[2]*=1+A*.05*c;
  rig.head.p[1]+=A*(-.050*c+.018*osc);rig.head.r[0]+=A*(.26*c-.10*osc);
  // The legs follow the squashing body down and stretch to keep the paws on the ground.
  for(const key of ["FL","FR"]){const g=rig.legs[key];g.r[0]+=A*(-.20*c-.06*osc);foldLeg(g,A*(.060*c-.009*osc));g.r[2]+=A*((key==="FL"?-1:1)*.10*c);}
  for(const key of ["HL","HR"]){const g=rig.legs[key];g.r[0]+=A*(.26*c+.08*osc);foldLeg(g,A*(.060*c-.009*osc));g.r[2]+=A*((key==="HL"?-1:1)*.05*c);}
  rig.ears.L.r[0]+=A*(-.22*c+.12*osc);rig.ears.R.r[0]+=A*(-.22*c+.12*osc);
  rig.tail[0].r[0]+=A*(.38*c+.22*osc);
  for(let i=1;i<rig.tail.length;i++)rig.tail[i].r[0]+=A*(.10*c+.08*osc)*(1-i*.08);
}
function applyPounceOverlay(t){
  const p=(((t-pounceOffset)%PLAY_TIME)+PLAY_TIME)%PLAY_TIME/PLAY_TIME;
  let hop=0,crouch=0,wig=0;
  if(p<.18){crouch=Math.sin(p/.18*Math.PI);wig=Math.sin(p*TAU*4/.18)*crouch;}
  else if(p<.62){const u=(p-.18)/.44;hop=.115*Math.sin(u*Math.PI);}
  else {const u=(p-.62)/.38;crouch=Math.sin(Math.min(1,u*2.2)*Math.PI)*Math.exp(-u*2);}
  rig.cat.p[1]+=hop-.024*crouch;
  const air=Math.max(0,hop/.115);
  rig.legs.FL.r[0]+=-.12*air-.28*crouch;rig.legs.FR.r[0]+=-.12*air-.28*crouch;
  rig.legs.HL.r[0]+=.08*air+.26*crouch;rig.legs.HR.r[0]+=.08*air+.26*crouch;
  rig.head.r[0]+=-.07*air+.20*crouch;rig.head.r[2]+=.05*wig;rig.body.r[2]+=.03*wig;rig.body.r[0]+=.10*crouch-.10*air;
  rig.tail[0].r[0]+=.20*air-.06*crouch;rig.ears.L.r[2]+=.06*wig;rig.ears.R.r[2]+=.06*wig;
}
function pulseWin(t,start,len,edge){edge=edge||.35;return Math.max(0,Math.min(1,(t-start)/edge))*Math.max(0,Math.min(1,(start+len-t)/edge));}
// Small character beats at each favorite spot: sipping at the bowl, following fish, watching the doorway, sniffing the sun.
function applySpotIdle(t,still){
  const id=R.spot?.id;if(!id||R.hold)return;
  if(id==="bowl"){
    const a=t%5.6,dip=pulseWin(a,1.2,2.4);
    if(dip>0){rig.head.p[1]-=.080*dip+(still?0:.010*Math.sin(t*13)*dip);rig.head.p[2]+=.042*dip;rig.head.r[0]+=.42*dip;rig.body.p[1]-=.010*dip;rig.legs.FL.r[0]-=.08*dip;rig.legs.FR.r[0]-=.08*dip;}
    if(!still){rig.tail[0].r[0]+=.10*Math.sin(t*.8);rig.head.r[1]+=.10*Math.sin(t*.45);}
  }else if(id==="tank"){
    if(!still){rig.head.r[1]+=.30*Math.sin(t*.55)+.08*Math.sin(t*1.7);rig.head.p[0]+=.018*Math.sin(t*.4);rig.head.r[2]+=.05*Math.sin(t*.7);rig.body.r[2]+=.02*Math.sin(t*.5);}else rig.head.r[1]+=.16;
  }else if(id==="door"){
    if(!still){rig.head.r[1]+=.34*Math.sin(t*.42);rig.head.r[0]+=.06*Math.sin(t*.63);rig.head.p[0]+=.02*Math.sin(t*.42);}
  }else if(id==="garden"){
    if(!still&&t-R.settledAt>3){const a=(t-R.settledAt)%7.5,k=pulseWin(a,2.0,3.2);rig.head.p[1]+=.035*k;rig.head.r[1]+=.22*Math.sin(a*.9)*k;rig.head.r[0]-=.10*k;rig.ears.L.r[2]+=.10*k*Math.sin(a*3);}
  }else if(id==="litter"){
    // Using the litter box: he sits in the tray and rakes the litter with a front paw, then looks up.
    const a=(t-R.settledAt)%5.2,rak=pulseWin(a,1.0,1.9);
    if(rak>0){const sw=still?0:Math.sin((a-1.0)*TAU*2.2)*rak;
      rig.legs.FL.r[0]+=rak*(-.46+.22*sw);rig.legs.FL.r[2]-=rak*.10;rig.legs.FL.chalkOff[1]+=rak*.006;
      rig.body.r[0]+=rak*.08;rig.body.r[2]+=rak*.04*sw;rig.head.r[0]+=rak*.18;rig.head.p[1]-=rak*.012;
      rig.head.r[1]+=rak*.16*sw;rig.tail[0].r[0]+=rak*.16;rig.ears.L.r[2]+=.08*sw;}
    if(!still){rig.tail[0].r[1]+=.10*Math.sin(t*.9);rig.tail[1].r[1]+=.06*Math.sin(t*1.7);}
  }
}
// "Sit with Chalk" overlay. The sit base pose melts into the lap pose as hold rises.
function applyCuddleOverlay(t,w,still){
  if(!w)return;
  const hold=w.hold||0;
  if(hold>0){mixRigTo(poseData("lap"),hold);captureLegs();}
  if(w.phase==="settle"||w.phase==="hold"){const u=(t-CUD_CLIMB1)/.52;if(u>=0&&u<1)applyLandOverlay(u,.55);}
  const pet=w.pet||0;
  if(pet>0){
    // The petting paw swings up from the shoulder to meet her hand and pats three times.
    const g=rig.legs.FL,lift=w.pat||0;
    g.r[0]+=pet*(-1.45-.50*lift);g.r[2]+=pet*(.16+.05*lift);
    rig.body.r[0]+=pet*(-.08);rig.body.r[2]+=pet*(.07+(still?0:.02*Math.sin(t*4)));rig.body.p[1]+=pet*.01;
    rig.head.r[0]+=pet*(.15+.04*lift);rig.head.r[1]+=pet*.12;rig.head.r[2]+=pet*(.12+(still?0:.05*Math.sin(t*2.2)));
    rig.ears.L.r[0]+=pet*(-.05);rig.ears.R.r[0]+=pet*(-.05);rig.tail[0].r[0]+=pet*.16;
  }
  const nuz=w.nuzzle||0;
  if(nuz>0){
    const rub=still?0:Math.sin((t-CUD_PET1)*TAU/1.15);
    rig.body.p[2]+=nuz*.016;rig.body.r[0]+=nuz*(-.16+.02*rub);rig.body.r[2]+=nuz*.06*rub;
    rig.head.p[2]+=nuz*(.050+.008*Math.abs(rub));rig.head.p[1]+=nuz*(.020+.006*Math.abs(rub));
    rig.head.r[0]+=nuz*(.20+.05*rub);rig.head.r[1]+=nuz*(.24*rub);rig.head.r[2]+=nuz*(.20*rub);
    const g=rig.legs.FL;g.r[0]+=nuz*(-1.58);g.r[2]+=nuz*.22;rig.legs.FR.r[0]+=nuz*(-.25);
    rig.tail[0].r[0]+=nuz*(.18+.05*rub);
    if(!still)for(let i=1;i<rig.tail.length;i++)rig.tail[i].r[1]+=nuz*.16*Math.sin(t*5.5-i*.5);
    rig.ears.L.r[0]+=nuz*(-.12);rig.ears.R.r[0]+=nuz*(-.12);
  }
  if(w.phase==="climb")applyHopPose(w.climb,"hopUp",1,.9);
  if(hold>0&&!still){
    const k=hold,th=t,k1=Math.max(0,Math.sin(th*3.4)),k2=Math.max(0,Math.sin(th*3.4+Math.PI));
    rig.legs.FL.r[0]+=k*.15*k1;rig.legs.FR.r[0]+=k*.15*k2;rig.legs.FL.chalkOff[2]+=k*.010*k1;rig.legs.FR.chalkOff[2]+=k*.010*k2;
    rig.head.p[0]+=k*.012*Math.sin(th*1.25);rig.head.p[1]+=k*.006*Math.sin(th*2.1);
    rig.head.r[1]+=k*.13*Math.sin(th*.8);rig.head.r[2]+=k*(.08*Math.sin(th*1.5)+.05*Math.sin(th*.6));rig.head.r[0]+=k*.05*Math.sin(th*.9);
    rig.body.r[2]+=k*.045*Math.sin(th*1.1);rig.body.p[1]+=k*.004*Math.sin(th*2.2);
    rig.tail[0].r[1]+=k*.14*Math.sin(th*1.4);
    for(let i=1;i<rig.tail.length;i++)rig.tail[i].r[1]+=k*.10*Math.sin(th*1.4-i*.5);
    rig.ears.L.r[2]+=k*.05*Math.sin(th*.7);rig.ears.R.r[2]-=k*.05*Math.sin(th*.7+.4);
  }
  if(w.phase==="greet"&&!still){const u=clamp(t/CUD.greet,0,1),k=Math.sin(Math.PI*Math.min(1,u*1.2));rig.head.r[2]+=k*.12;rig.head.r[1]+=k*.08;rig.tail[0].r[0]+=k*.25;rig.tail[1].r[1]+=k*.2*Math.sin(t*4);}
}
function applyMotion(t,still){
  if(still)return;
  const a=R.anim;
  if(a.walk>.01)applyWalkOverlay(a.walk);
  if(a.stair>.01)applyStairOverlay(a.stair);
  if(a.hop>.01)applyHopOverlay(a.hop);
  if(R.hold){applyCuddleOverlay(t,R.cuddleW,false);return;}
  if(R.landT>=0&&R.landAmp>0)applyLandOverlay(R.landT/(R.landDur||LAND_TIME),R.landAmp);
  if((R.playing||R.display)&&currentPose==="pounce")applyPounceOverlay(t);
  applySpotIdle(t,false);
}
function blinkAt(t){
  const a=((t%5.6)+5.6)%5.6;
  if(a<.08)return a/.08;
  if(a<.20)return 1;
  if(a<.52)return 1-(a-.20)/.32;
  return 0;
}
function earFlick(t,offset){
  const a=(((t-offset)%4.8)+4.8)%4.8;
  if(a<.36)return Math.sin(a*22)*Math.exp(-a*7);
  return 0;
}
function applyIdle(t,still){
  const cx=R.hold&&R.cuddleW?R.cuddleW.eyeClose||0:0;
  if(!still){
    const bs=Math.sin(t*TAU/3.4);
    rig.body.s[1]*=1+.018*N.breath*bs;rig.body.s[0]*=1-.004*N.breath*bs;
    rig.body.p[1]+=.0025*N.breath*bs;rig.head.p[1]+=.0025*N.breath*bs;
    for(let i=0;i<rig.tail.length;i++)rig.tail[i].r[1]+=(i===0?.02:.045)*Math.sin(t*2.1-i*.5);
  }
  const blink=still?0:blinkAt(t);
  rig.eyes.L.s[1]=Math.max(.07,(1-.92*blink)*(1-cx));rig.eyes.R.s[1]=rig.eyes.L.s[1];
  const fl=still?0:earFlick(t,0),fr=still?0:earFlick(t,2.4);
  rig.ears.L.r[2]+=.22*fl;rig.ears.L.r[0]+=-.12*fl;
  rig.ears.R.r[2]-=.22*fr;rig.ears.R.r[0]+=-.12*fr;
}
function animateProps(t,still){
  if(bowlNode?.water)bowlNode.water.opacity=still?.9:.78+.14*Math.sin(t*1.4);
  if(puddleNode){
    // The puddle glistens while it is there; when Fiji cleans it, it shrinks, fades out through the
    // joint opacity and stays hidden. The puddle is a dynamic joint, so the engine redraws it live.
    const k=clamp(R.cleanAnim||0,0,1),gone=R.cleaned&&k>=1;
    puddleNode.visible=!gone;
    puddleNode.opacity=1-k;
    const sc=(1-.18*k)*(1+(gone||still?0:.012*Math.sin(t*1.6)));
    puddleNode.s[0]=sc;puddleNode.s[2]=sc;
  }
}
// ---------------------------------------------------------------------------
// Favorite spots, stair profile and the loose, clock-tied routine.
// ---------------------------------------------------------------------------
const knowsHome=s=>s?.coonglove?.firstVisitComplete===true;
function floorOf(){return window.TuesdayCoast?.A?.floor??4.6;}
function stairSpec(){const A=window.TuesdayCoast?.A;return {zTop:A?.steps?.[2]??14.25,zBot:A?.steps?.[3]??22.35,risers:A?.risers??24,floor:A?.floor??4.6};}
function stairRunV(){const s=stairSpec();return (s.zBot-s.zTop)/s.risers;}
// Smooth stepped height: level with each tread, then rising to the next one. Never below the tread top.
function stairGlide(z){
  const s=stairSpec(),rise=s.floor/s.risers;if(z<=s.zTop)return s.floor;if(z>=s.zBot)return 0;
  const t=(s.zBot-z)/stairRunV(),i=Math.min(s.risers-1,Math.floor(t)),f=t-i,k=f<.45?0:smooth((f-.45)/.50);
  return Math.min(s.floor,rise*(i+1+k));
}
// Exact top surface of the stair tread under z.
function stairTop(z){
  const s=stairSpec(),rise=s.floor/s.risers;if(z<=s.zTop)return s.floor;if(z>=s.zBot)return 0;
  const i=Math.min(s.risers-1,Math.floor((s.zBot-z)/stairRunV()));return rise*(i+1);
}
// Bedroom bed spot follows the saved bedroom layout like the plushies do.
function bedSpot(state){
  const Cc=window.TuesdayCoast,row=Cc?.domestic?.current?.()[0]||[3.55,6.1,90];
  const a=row[2]*Math.PI/180,fl=Cc?.A?.floor??4.6;
  const x=70+row[0]+BED_LOCAL.u*Math.cos(a)+BED_LOCAL.v*Math.sin(a);
  const z=15.71+row[1]-BED_LOCAL.u*Math.sin(a)+BED_LOCAL.v*Math.cos(a);
  return {id:"bed",level:"residence",x,y:fl+BED_LOCAL.y,z,yaw:a+Math.PI+.35,pose:"rest",node:"roomMid",hop:true,moment:"bed",label:"nap on the bed",title:"The bed"};
}
// A safe hop-off and hop-on point beside the bed, following any saved layout.
function bedRoute(){
  const Cc=window.TuesdayCoast,fl=Cc?.A?.floor??4.6,row=Cc?.domestic?.current?.()[0]||[3.55,6.1,90];
  const a=row[2]*Math.PI/180,cx=70+row[0],cz=15.71+row[1];
  const at=(u,v)=>[cx+u*Math.cos(a)+v*Math.sin(a),cz-u*Math.sin(a)+v*Math.cos(a)];
  const u0=BED_LOCAL.u,v0=BED_LOCAL.v,room=NODE.roomMid;
  const cands=[
    {side:[u0,BED_HALF_V+.62],entry:[u0,1.30]},{side:[u0,-BED_HALF_V-.62],entry:[u0,-1.30]},
    {side:[BED_HALF_U+.62,v0],entry:[1.40,v0]},{side:[-BED_HALF_U-.62,v0],entry:[-1.40,v0]}
  ];
  let best=null;
  for(const c of cands){
    const [sx,sz]=at(c.side[0],c.side[1]);if(Cc?.support?.("residence",sx,sz)===null)continue;
    const d=Math.hypot(sx-room.x,sz-room.z);if(!best||d<best.d)best={d,side:[sx,sz],entry:at(c.entry[0],c.entry[1])};
  }
  if(!best)best={side:at(u0,BED_HALF_V+.62),entry:at(u0,1.30)};
  return {side:best.side,entry:best.entry,y:fl+BED_LOCAL.y,floor:fl};
}
const SPOT_IDS=Object.freeze(["cloth","tank","bowl","garden","litter","bed","door","floor"]);
const SPOT_DEFS=Object.freeze({
  cloth:{id:"cloth",level:"ground",x:SPOT.x,y:CLOTH.top,z:SPOT.z,yaw:SPOT.yaw,pose:"rest",node:"sofa",hop:true,moment:"cloth",label:"rest on the cloth",title:"Chalk's cloth"},
  tank:{id:"tank",level:"ground",x:63.95,y:0,z:23.46,yaw:Math.PI/2,pose:"sit",node:"tank",moment:"tank",label:"watch the fish",title:"The fish tanks"},
  bowl:{id:"bowl",level:"ground",x:66.25,y:0,z:23.03,yaw:.83,pose:"sit",node:"bowl",moment:"bowl",label:"sit by the bowl",title:"The bowl spot"},
  garden:{id:"garden",level:"ground",x:72.6,y:0,z:27.25,yaw:2.75,pose:"rest",node:"garden",moment:"garden",label:"nap in the greenhouse",title:"The overwater greenhouse"},
  // The litter box in the greenhouse: he sits inside the tray on the litter surface.
  litter:{id:"litter",level:"ground",x:LITTER.x,y:LITTER.sand,z:LITTER.z,yaw:LITTER.yaw+Math.PI,pose:"sit",node:"litter",moment:"litter",label:"use the litter box",title:"Chalk's litter box"},
  door:{id:"door",level:"residence",x:77.0,y:4.6,z:18.6,yaw:Math.PI,pose:"sit",node:"doorSpot",moment:"door",label:"watch from the bedroom door",title:"The bedroom doorway"},
  // Middle of the bedroom floor, turned away from the door to face the ocean glass.
  floor:{id:"floor",level:"residence",x:77.0,y:4.6,z:20.4,yaw:Math.PI,pose:"sit",node:"roomMid",moment:"floor",label:"sit in the middle of the floor",title:"The middle of the floor"}
});
function spotIds(state){return SPOT_IDS.filter(id=>id==="cloth"||id==="tank"||id==="bowl"||id==="garden"||id==="litter"||knowsHome(state));}
function spotInfo(id,state){
  if(id==="bed")return knowsHome(state)?bedSpot(state):null;
  const d=SPOT_DEFS[id];if(!d)return null;
  if(d.level==="residence")return knowsHome(state)?{...d,y:floorOf()}:null;
  return d;
}
function spots(state){return spotIds(state).map(id=>spotInfo(id,state));}
// Walking graph shared by the favorite spots. Ground nodes stay clear of the atelier fixtures;
// the upper route uses the workshop door, exterior stair and balcony slider.
const NODE=Object.freeze({
  tank:{x:63.95,z:23.46,level:"ground"},
  bowl:{x:66.25,z:23.03,level:"ground"},
  sofa:{x:67.25,z:23.62,level:"ground"},
  hall:{x:69.6,z:23.55,level:"ground"},
  doorIn:{x:72.2,z:24.7,level:"ground"},
  doorW:{x:72.2,z:25.7,level:"ground"},
  doorOut:{x:72.2,z:26.75,level:"ground"},
  gEdge:{x:72.45,z:27.95,level:"ground"},
  garden:{x:72.6,z:27.25,level:"ground"},
  // The west rim of the litter tray: the walk stops at the rim and a small hop carries him onto the litter.
  litter:{x:73.20,z:32.825,level:"ground"},
  // The moon pool lane and pool block the direct way south, so the walk goes west around the pool
  // and comes into the south-east nook from the north.
  corrN:{x:65.3,z:26.4,level:"ground"},
  poolW:{x:65.0,z:29.71,level:"ground"},
  southW:{x:65.3,z:32.8,level:"ground"},
  southSW:{x:70.5,z:32.7,level:"ground"},
  southN:{x:70.5,z:31.6,level:"ground"},
  eastN:{x:73.0,z:31.6,level:"ground"},
  w1:{x:74.6,z:24.1,level:"ground"},
  w2:{x:78.0,z:23.85,level:"ground"},
  w3:{x:81.6,z:23.55,level:"ground"},
  stairBase:{x:84.8,z:23.0,level:"ground"},
  stairLow:{x:84.8,z:22.20,level:"stair"},
  stairHigh:{x:84.8,z:14.15,level:"balcony"},
  balc1:{x:83.5,z:13.25,level:"balcony"},
  balc2:{x:79.0,z:13.25,level:"balcony"},
  balcDoorOut:{x:77.15,z:13.45,level:"balcony"},
  balcDoor:{x:77.0,z:15.72,level:"balcony"},
  roomDoor:{x:77.0,z:16.65,level:"residence"},
  doorSpot:{x:77.0,z:18.6,level:"residence"},
  roomMid:{x:77.0,z:20.4,level:"residence"}
});
const EDGES=Object.freeze([
  ["tank","bowl"],["bowl","sofa"],["sofa","hall"],["hall","doorIn"],["doorIn","doorW"],["doorW","doorOut"],["doorOut","gEdge"],["gEdge","garden"],
  ["garden","corrN"],["corrN","poolW"],["poolW","southW"],["southW","southSW"],["southSW","southN"],["southN","eastN"],["eastN","litter"],
  ["hall","w1"],["w1","w2"],["w2","w3"],["w3","stairBase"],["stairBase","stairLow"],["stairLow","stairHigh"],["stairHigh","balc1"],
  ["balc1","balc2"],["balc2","balcDoorOut"],["balcDoorOut","balcDoor"],["balcDoor","roomDoor"],["roomDoor","doorSpot"],["doorSpot","roomMid"]
]);
function nodeY(n){
  const Cc=window.TuesdayCoast,fl=Cc?.A?.floor??4.6;
  if(n.level==="stair")return stairGlide(n.z);
  if(n.level==="balcony"||n.level==="residence")return fl;
  return 0;
}
function spotNode(id){return id==="cloth"?"sofa":id==="bed"||id==="floor"?"roomMid":id==="door"?"doorSpot":id;}
function nodeDist(a,b){const A=NODE[a],B=NODE[b];return Math.hypot(A.x-B.x,A.z-B.z,nodeY(A)-nodeY(B));}
function pathNodes(from,to){
  if(from===to)return [from];
  const dist={[from]:0},prev={},open=new Set(Object.keys(NODE));
  while(open.size){
    let u=null,du=Infinity;
    for(const k of open){const d=dist[k]??Infinity;if(d<du){du=d;u=k;}}
    if(u===null)break;open.delete(u);if(u===to)break;
    for(const [a,b] of EDGES){
      const v=a===u?b:b===u?a:null;if(!v||!open.has(v))continue;
      const d=du+nodeDist(u,v);if(d<(dist[v]??Infinity)){dist[v]=d;prev[v]=u;}
    }
  }
  if(prev[to]===undefined)return null;
  const out=[to];let c=to;while(c!==from){c=prev[c];if(c===undefined)return null;out.unshift(c);}
  return out;
}
// Habit weights: a loose preference for each hour, never a fixed schedule.
const sunAt=h=>h<6.4||h>=18.8?0:Math.sin(Math.PI*(h-6.4)/(18.8-6.4));
function habit(id,h){
  switch(id){
    case "cloth":return h>=19||h<6.5?3.2:(h<9||h>=17?1.7:.8);
    case "tank":return h>=8&&h<12?2.7:(h>=13&&h<18?2.2:.45);
    case "bowl":return ((h>=6.5&&h<9)||(h>=17&&h<19.5))?3.5:.55;
    case "garden":return sunAt(h)*3.8;
    case "litter":return ((h>=6.5&&h<9)||(h>=17&&h<19.5))?2.2:.85;
    case "bed":return h>=20||h<6?2.5:(h>=12&&h<16?1.6:.8);
    case "door":return (h>=6&&h<10)?1.9:(h>=16.5&&h<21?1.9:.55);
    case "floor":return (h>=9&&h<12?1.4:(h>=14&&h<19?1.6:.7));
  }
  return 0;
}
const SEED=Object.freeze({cloth:11,tank:23,bowl:37,garden:41,litter:83,bed:53,door:67,floor:79});
function hash(a,b,c){
  let x=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1442695041))|0;
  x=Math.imul(x^(x>>>13),1274126177);
  return ((x^(x>>>16))>>>0)/4294967296;
}
function favorites(state,h){
  return spotIds(state).map(id=>({id,weight:habit(id,h)})).filter(v=>v.weight>0).sort((a,b)=>b.weight-a.weight);
}
function chooseSpot(state,h,day,slot,current=null){
  const list=favorites(state,h).map(v=>({id:v.id,w:v.weight*(.55+.9*hash(day,slot,SEED[v.id]))}));
  if(!list.length)return "cloth";
  // A favorite spot often stays favorite for another slot: a loose routine, not a timetable.
  if(current&&list.some(v=>v.id===current)&&hash(day,slot,555+SEED[current])<.36)return current;
  let total=0;for(const v of list)total+=v.w;
  let r=hash(day,slot,101)*total;
  for(const v of list){r-=v.w;if(r<=0)return v.id;}
  return list[list.length-1].id;
}
function hourOf(state){
  const sky=window.AngelSky;
  if(Number.isFinite(state?.skyHours))return ((state.skyHours%24)+24)%24;
  const s=sky?.start??19.8;return ((s%24)+24)%24;
}
const R={
  spot:null,target:null,slot:null,day:null,path:null,leg:0,legFrom:null,legDone:0,legSpan:0,legKind:null,
  moving:false,nextNode:null,lastNode:null,posX:SPOT.x,posY:CLOTH.top,posZ:SPOT.z,yaw:SPOT.yaw,level:"ground",
  clock:0,settledAt:0,playing:false,playKey:null,playEndKey:null,playStart:0,hold:false,sitYaw:0,state:null,
  realBase:null,realClock0:null,
  gait:0,mode:"idle",hopP:0,hopKind:"hopUp",stairDir:1,anim:{walk:0,stair:0,hop:0},
  landT:-1,landDur:LAND_TIME,landAmp:0,cuddleT:0,cuddleW:null,cuddlePlan:null,cuddleStill:false,
  cleaned:false,cleanAnim:0
};
const ANIM_KEYS=["walk","stair","hop"];
function resetAnim(){
  R.gait=0;R.mode="idle";R.hopP=0;R.hopKind="hopUp";R.stairDir=1;R.anim={walk:0,stair:0,hop:0};
  R.landT=-1;R.landDur=LAND_TIME;R.landAmp=0;R.cuddleT=0;R.cuddleW=null;R.cuddlePlan=null;R.cuddleStill=false;R.legKind=null;
}
function resetRoutine(){
  Object.assign(R,{spot:null,target:null,slot:null,day:null,path:null,leg:0,legFrom:null,legDone:0,legSpan:0,moving:false,nextNode:null,lastNode:null,
    posX:SPOT.x,posY:CLOTH.top,posZ:SPOT.z,yaw:SPOT.yaw,level:"ground",clock:0,settledAt:0,playing:false,playKey:null,playEndKey:null,playStart:0,hold:false,sitYaw:0,state:null,realBase:null,realClock0:null});
  resetAnim();
}
// Optional moments: only the list of moments that happened is stored.
function clean(v){
  const list=Array.isArray(v?.moments)?[...new Set(v.moments.filter(id=>MOMENTS.includes(id)))]:[];
  return {moments:list};
}
let lastMoment=null;
function remember(state,id){
  if(!state||!MOMENTS.includes(id))return false;
  state.chalk=clean(state.chalk);
  if(state.chalk.moments.includes(id))return false;
  state.chalk.moments.push(id);lastMoment=id;return true;
}
function happened(state,id){return clean(state?.chalk).moments.includes(id);}
function moments(state){return clean(state?.chalk).moments;}
function takeMoment(){const m=lastMoment;lastMoment=null;return m;}
// The in-game day lasts 120 real minutes (7200 s). The celestial sky preview speeds
// the sky to 30 s per day; Chalk keeps the slow 120-minute day there.
function clockHours(state,t){
  const sky=window.AngelSky;
  if(sky?.preview){
    if(R.realBase===null||R.realClock0===null){R.realBase=Number.isFinite(state?.skyHours)?state.skyHours:(sky.start??0);R.realClock0=t;}
    return R.realBase+Math.max(0,t-R.realClock0)*24/7200;
  }
  R.realBase=null;R.realClock0=null;
  if(Number.isFinite(state?.skyHours))return state.skyHours;
  return sky?.start??19.8;
}
function nearestNode(x,z,level){
  let best=null,bd=Infinity;
  for(const [id,n] of Object.entries(NODE)){
    if(level==="ground"&&n.level!=="ground")continue;
    if(level!=="ground"&&n.level==="ground")continue;
    const d=Math.hypot(n.x-x,n.z-z);if(d<bd){bd=d;best=id;}
  }
  return best||"sofa";
}
// Build the route as plain walk legs plus marked stair, hop, step and bed legs.
function planRoute(state,toId){
  const to=spotInfo(toId,state);if(!to)return null;
  const legs=[];
  const pushNode=id=>{const n=NODE[id];legs.push({x:n.x,y:nodeY(n),z:n.z,level:n.level,node:id});};
  const pushPoint=(x,y,z,level,extra)=>legs.push(Object.assign({x,y,z,level},extra||{}));
  const edgeLeg=(a,b)=>{
    const id=a+"|"+b;
    if(id==="stairBase|stairLow"){const n=NODE.stairLow;legs.push({x:n.x,y:nodeY(n),z:n.z,level:n.level,node:"stairLow",kind:"stepUp",hop:true,lift:HOP_STEP});return;}
    if(id==="stairLow|stairBase"){const n=NODE.stairBase;legs.push({x:n.x,y:nodeY(n),z:n.z,level:n.level,node:"stairBase",kind:"stepDown",hop:true,lift:HOP_DOWN*.42});return;}
    if(id==="stairLow|stairHigh"){const n=NODE.stairHigh;legs.push({x:n.x,y:nodeY(n),z:n.z,level:n.level,node:"stairHigh",stair:1});return;}
    if(id==="stairHigh|stairLow"){const n=NODE.stairLow;legs.push({x:n.x,y:nodeY(n),z:n.z,level:n.level,node:"stairLow",stair:-1});return;}
    pushNode(b);
  };
  const pushPath=(fromNode,toNode)=>{
    const nodes=pathNodes(fromNode,toNode);if(!nodes)return false;
    for(let i=1;i<nodes.length;i++)edgeLeg(nodes[i-1],nodes[i]);
    return true;
  };
  let startNode;
  if(R.moving){
    startNode=R.nextNode||R.lastNode||nearestNode(root.p[0],root.p[2],R.level);
    const cur=R.path?.[R.leg];
    if(cur)legs.push(Object.assign({},cur));else pushNode(startNode);
  }else if(R.spot?.id==="litter"){
    startNode="litter";
    const n=NODE.litter;legs.push({x:n.x,y:0,z:n.z,level:"ground",node:"litter",kind:"stepDown",hop:true,lift:HOP_DOWN*.42});
  }else if(R.spot?.id==="cloth"){
    startNode="sofa";
    const n=NODE.sofa;legs.push({x:n.x,y:0,z:n.z,level:"ground",node:"sofa",kind:"hopDown",hop:true,lift:HOP_DOWN});
  }else if(R.spot?.id==="bed"){
    startNode="roomMid";const br=bedRoute(state);
    pushPoint(br.entry[0],br.y,br.entry[1],"residence");
    pushPoint(br.side[0],br.floor,br.side[1],"residence",{kind:"hopDown",hop:true,lift:.38});
    pushNode("roomMid");
  }else{
    startNode=R.spot?spotNode(R.spot.id):nearestNode(root.p[0],root.p[2],R.level||"ground");
    const n=NODE[startNode];
    if(Math.hypot(root.p[0]-n.x,root.p[2]-n.z)>.03||Math.abs(root.p[1]-nodeY(n))>.03)legs.push({x:n.x,y:nodeY(n),z:n.z,level:n.level,node:startNode,hop:true,kind:"hopUp",lift:HOP_STEP});
  }
  if(toId==="cloth"){
    if(!pushPath(startNode,"sofa"))return null;
    pushPoint(to.x,to.y,to.z,"ground",{kind:"hopUp",hop:true,lift:HOP_LIFT});
  }else if(toId==="bed"){
    const br=bedRoute(state);
    if(!pushPath(startNode,"roomMid"))return null;
    pushPoint(br.side[0],br.floor,br.side[1],"residence");
    pushPoint(br.entry[0],br.y,br.entry[1],"residence",{kind:"hopUp",hop:true,lift:HOP_LIFT});
    pushPoint(to.x,to.y,to.z,"residence");
  }else if(toId==="litter"){
    if(!pushPath(startNode,"litter"))return null;
    pushPoint(to.x,to.y,to.z,"ground",{kind:"stepUp",hop:true,lift:HOP_STEP});
  }else{
    const endNode=spotNode(toId);
    if(!pushPath(startNode,endNode))return null;
    const ln=NODE[endNode];
    if(Math.hypot(to.x-ln.x,to.z-ln.z)>.03||Math.abs(to.y-nodeY(ln))>.03)pushPoint(to.x,to.y,to.z,to.level,{});
  }
  if(!legs.length)return null;
  legs[legs.length-1].yaw=to.yaw;
  return {startNode,legs};
}
function setPoseMode(name){currentPose=name;if(name!=="pounce")pounceOffset=0;}
function arrive(){
  const to=R.target;if(!to)return false;
  R.moving=false;R.path=null;R.leg=0;R.legFrom=null;R.legDone=0;R.nextNode=null;R.spot=to;R.mode="idle";R.legKind=null;
  R.posX=to.x;R.posY=to.y;R.posZ=to.z;R.level=to.level;R.yaw=to.yaw;R.settledAt=R.clock;
  root.p=[to.x,to.y,to.z];root.r[1]=to.yaw;
  setPoseMode(to.pose);base=clonePose(poseData(to.pose));
  if(R.state&&R.state.room==="coonglove")remember(R.state,to.moment||to.id);
  return true;
}
function snapTo(id,state,record=false){
  const to=spotInfo(id,state);if(!to)return false;
  R.target=to;R.spot=to;R.moving=false;R.path=null;R.leg=0;R.legFrom=null;R.legDone=0;R.nextNode=null;R.playing=false;R.playKey=null;
  R.mode="idle";R.legKind=null;R.hopP=0;R.landT=-1;R.landAmp=0;
  R.posX=to.x;R.posY=to.y;R.posZ=to.z;R.level=to.level;R.yaw=to.yaw;R.settledAt=R.clock;
  root.p=[to.x,to.y,to.z];root.r[1]=to.yaw;
  setPoseMode(to.pose);base=clonePose(poseData(to.pose));
  if(record&&state&&state.room==="coonglove")remember(state,to.moment||to.id);
  return true;
}
function startRoute(id,state){
  const to=spotInfo(id,state);if(!to)return false;
  const route=planRoute(state,id);
  if(!route||!route.legs.length)return snapTo(id,state,true);
  R.target=to;R.path=route.legs;R.leg=0;R.legFrom=null;R.legDone=0;R.legSpan=0;R.moving=true;R.playing=false;R.landT=-1;R.landAmp=0;R.hopP=0;
  R.lastNode=route.startNode;R.nextNode=route.legs[0].node||null;
  setPoseMode("walk");
  return true;
}
function triggerLanding(leg){
  R.landT=0;
  if(leg.kind==="stepUp"||leg.kind==="stepDown"){R.landDur=SMALL_LAND;R.landAmp=.45;}
  else if(leg.kind==="hopDown"){R.landDur=LAND_TIME;R.landAmp=1;}
  else {R.landDur=LAND_TIME;R.landAmp=.88;}
}
function advanceRoute(dt){
  let budget=Math.max(0,dt),guard=0;
  while(budget>1e-6&&R.leg<R.path.length&&guard++<96){
    const leg=R.path[R.leg],stairs=!!leg.stair,hop=!!leg.hop;
    const speed=stairs?STAIR_SPEED:(hop?HOP_SPEED:WALK_SPEED);
    if(R.legFrom===null){
      R.legFrom={x:R.posX,y:R.posY,z:R.posZ};R.legSpan=Math.hypot(leg.x-R.posX,leg.z-R.posZ)||1e-6;R.legDone=0;R.nextNode=leg.node||null;
      R.legKind=leg.kind||(hop?"hopUp":"walk");
      if(hop){R.hopKind=R.legKind;R.hopP=0;}
    }
    const dx=leg.x-R.posX,dz=leg.z-R.posZ,d2=Math.hypot(dx,dz);
    if(d2<1e-4){
      R.posX=leg.x;R.posZ=leg.z;R.posY=stairs?stairGlide(leg.z):leg.y;R.level=leg.level||R.level;
      if(leg.node){R.lastNode=leg.node;R.nextNode=null;}
      if(leg.yaw!==undefined)R.yaw=leg.yaw;
      if(hop)triggerLanding(leg);
      R.leg++;R.legFrom=null;R.legDone=0;continue;
    }
    const step=Math.min(d2,budget*speed),k=step/d2;
    R.posX+=dx*k;R.posZ+=dz*k;R.legDone+=step;budget-=step/speed;R.gait+=step;
    if(dx||dz)R.yawTarget=Math.atan2(-dx,-dz);
    const u=clamp(R.legSpan>0?R.legDone/R.legSpan:1,0,1);
    let y;
    if(stairs)y=stairGlide(R.posZ);
    // Hops off a ledge stay high until the paws are past the edge, then drop and land softly.
    else if(hop){y=lerp(R.legFrom.y,leg.y,R.legKind==="hopDown"?u*u:u)+leg.lift*Math.sin(Math.PI*u);R.hopP=u;}
    else y=lerp(R.legFrom.y,leg.y,u);
    R.posY=y;
    if(stairs){R.stairDir=leg.stair>0?1:-1;R.mode=leg.stair>0?"stairsUp":"stairsDown";}
    else if(hop)R.mode=R.legKind;
    else R.mode="walk";
    if(d2-step<1e-4){
      R.posX=leg.x;R.posZ=leg.z;R.posY=stairs?stairGlide(leg.z):leg.y;R.level=leg.level||R.level;
      if(leg.node){R.lastNode=leg.node;R.nextNode=null;}
      if(leg.yaw!==undefined)R.yaw=leg.yaw;
      if(hop){R.hopP=1;triggerLanding(leg);}
      R.leg++;R.legFrom=null;R.legDone=0;
    }
  }
  if(R.leg>=R.path.length){root.r[1]=R.yaw;return arrive();}
  root.p=[R.posX,R.posY,R.posZ];
  if(Number.isFinite(R.yawTarget))R.yaw=angle(R.yaw,R.yawTarget,Math.min(1,Math.max(0,dt)*10));
  root.r[1]=R.yaw;
  return true;
}
function angle(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.min(1,Math.max(0,t));}
function snapAt(state,id){
  if(!snapTo(id,state))snapTo("cloth",state);
  const hrs=clockHours(state,R.clock),hh=((hrs%24)+24)%24;
  R.day=Math.floor(hrs/24);R.slot=Math.floor(hh*SLOTS_PER_HOUR);
}
function build(G,parent,state){
  if(!G||!parent)throw new Error("AngelChalk.build needs Tuesday3D and a parent group");
  G3=G;
  clothNode=buildCloth(G,parent);
  bowlNode=buildBowl(G,parent);
  puddleNode=buildPuddle(G,parent);
  litterNode=buildLitter(G,parent);
  root=G.group(parent,SPOT.x,CLOTH.top,SPOT.z);
  root.r[1]=SPOT.yaw;root.s=[SCALE,SCALE,SCALE];root.dynamic=true;root.chalkRoot=true;
  rig=buildRig(G,root);rig.cloth=clothNode;rig.bowl=bowlNode;rig.puddle=puddleNode;rig.litter=litterNode;rig.root=root;root.chalkRig=rig;
  base=clonePose(poseData("rest"));currentPose="rest";lastT=null;pounceOffset=0;lastMoment=null;resetRoutine();
  R.cleaned=!!(state&&happened(state,"clean"));R.cleanAnim=R.cleaned?1:0;
  levelFloor=floorOf();
  if(state&&state.room==="coonglove"){
    R.state=state;R.clock=0;
    const hours=clockHours(state,0),h=((hours%24)+24)%24,day=Math.floor(hours/24),slot=Math.floor(h*SLOTS_PER_HOUR);
    snapAt(state,chooseSpot(state,h,day,slot));R.day=day;R.slot=slot;
  }
  applyBase(base);captureLegs();applyIdle(0,true);fitLegs();fitNeck();animateProps(0,true);
  return root;
}
function update(a,b,c){
  let t,still,state=null;
  if(a&&typeof a==="object"){state=a;t=Number.isFinite(b)?b:0;still=!!c;}
  else {t=Number.isFinite(a)?a:0;still=!!b;}
  if(!rig)return false;
  const dt=lastT===null?0:clamp(t-lastT,0,.1);lastT=t;
  const inWorld=!!(state&&state.room==="coonglove"&&G3);
  if(inWorld){
    R.clock=t;R.state=state;R.still=still;
    // Once Fiji has cleaned the puddle (saved moment "clean") it fades out for good.
    if(!R.cleaned&&happened(state,"clean"))R.cleaned=true;
    // The fade always runs on the clock, also with reduced motion; a save that is already clean loads hidden.
    if(R.cleaned&&R.cleanAnim<1)R.cleanAnim=Math.min(1,R.cleanAnim+dt/0.9);
    const hours=clockHours(state,t),h=((hours%24)+24)%24,day=Math.floor(hours/24),slot=Math.floor(h*SLOTS_PER_HOUR);
    if(R.hold){
      // Seated with Fiji on the sofa: follow the cuddle timeline (greet, paw pats, nuzzle, hop to lap, snuggle).
      R.moving=false;R.mode="idle";R.landT=-1;R.landAmp=0;
      if(R.cuddlePlan){
        if(!still)R.cuddleT+=dt;
        const w=cuddleCurve(still?1e9:R.cuddleT);
        R.cuddleW=w;R.cuddleStill=still;
        const L=lapPos(R.cuddlePlan),yawA=Math.atan2(-(L.fx-SPOT.x),-(L.fz-SPOT.z));
        let px=SPOT.x,py=CLOTH.top,pz=SPOT.z,yaw=yawA;
        if(w.phase==="climb"){const p=w.climb;px=lerp(SPOT.x,L.x,p);pz=lerp(SPOT.z,L.z,p);py=lerp(CLOTH.top,L.y,p)+CUD_HOP*Math.sin(Math.PI*p);yaw=angle(yawA,L.yaw,smooth(p));}
        else if(w.phase==="settle"||w.phase==="hold"){px=L.x;py=L.y;pz=L.z;yaw=L.yaw;}
        root.p=[px,py,pz];root.r[1]=yaw;R.posX=px;R.posY=py;R.posZ=pz;R.sitYaw=yaw;R.level="ground";
        setPoseMode(w.phase==="climb"?"walk":"sit");
      }else{
        R.cuddleW=null;root.p=[SPOT.x,CLOTH.top,SPOT.z];root.r[1]=R.sitYaw;R.posX=SPOT.x;R.posY=CLOTH.top;R.posZ=SPOT.z;setPoseMode("sit");
      }
    }else{
      if(R.slot!==slot||R.day!==day||!R.spot){
        const here=R.spot?.id;
        const pick=chooseSpot(state,h,day,slot,here);
        if(here!==pick){
          if(still||!R.spot){snapTo(pick,state,true);}
          else if(!R.moving||R.target?.id!==pick){startRoute(pick,state);}
        }
        R.slot=slot;R.day=day;
      }
      if(R.moving){
        if(still){snapTo(R.target?.id||R.spot?.id||"cloth",state,true);}
        else{advanceRoute(dt);if(!R.moving){R.mode="idle";setPoseMode(R.spot?.pose||"rest");}}
      }
      if(!R.moving&&R.spot&&!R.hold){
        const sub=Math.floor(h*PLAY_SLOTS_PER_HOUR),key=day+"-"+sub,id=R.spot.id;
        if(!still&&!R.playing&&id!=="tank"&&id!=="litter"&&R.playKey!==key&&R.playEndKey!==key&&t-(R.settledAt??t)>1.4&&hash(day,sub,4242+SEED[id])<.17){
          R.playKey=key;R.playing=true;R.playStart=t;pounceOffset=t;currentPose="pounce";
        }
        if(R.playing){
          if(still||t-R.playStart>=PLAY_TIME){R.playing=false;R.playEndKey=key;setPoseMode(R.spot.pose);remember(state,"play");}
        }
      }
    }
  }else{
    R.state=null;
    // Display mode: setPose("walk"|"pounce") still animates for previews and tests.
    R.mode=currentPose==="walk"?"walk":"idle";
    if(currentPose==="walk"&&!still)R.gait+=dt*WALK_SPEED;
    // Display pounce: start the play clock once and let it run.
    if(currentPose==="pounce"&&!still){if(!R.displayPounce){R.displayPounce=true;pounceOffset=t;}}else R.displayPounce=false;
  }
  R.display=!inWorld;
  if(still){R.landT=-1;R.landAmp=0;for(const k of ANIM_KEYS)R.anim[k]=0;}
  else{
    if(R.landT>=0){R.landT+=dt;if(R.landT>R.landDur+1e-6)R.landT=-1;}
    const want={walk:R.mode==="walk"?1:0,stair:(R.mode==="stairsUp"||R.mode==="stairsDown")?1:0,hop:(R.mode==="hopUp"||R.mode==="hopDown"||R.mode==="stepUp"||R.mode==="stepDown")?1:0};
    for(const [k,rt] of [["walk",10],["stair",14],["hop",20]])R.anim[k]+=(want[k]-R.anim[k])*Math.min(1,dt*rt);
  }
  if(R.hold&&still&&R.cuddlePlan){base=clonePose(poseData("lap"));}
  else{const k=still?1:Math.min(1,dt*(R.hold?9:10));if(k>0)blendBase(poseData(currentPose),k);}
  applyBase(base);captureLegs();applyMotion(t,still);applyIdle(t,still);fitLegs();fitNeck();animateProps(t,still);
  return true;
}
function setPose(name,snap=false){
  if(!POSES.includes(name))return false;
  currentPose=name;
  if(rig&&snap){base=clonePose(poseData(name));applyBase(base);captureLegs();fitLegs();fitNeck();lastT=null;}
  if(name!=="pounce"||!R.playing){pounceOffset=0;R.displayPounce=false;}
  return true;
}
// ---- "Sit with Chalk": seat plan, cuddle stations and the sofa doorway rule. ----
function toFiji(F,u,v){const c=Math.cos(F.fyaw),s=Math.sin(F.fyaw);return [F.fx+u*c+v*s,F.fz-u*s+v*c];}
function fijiFrame(plan){
  const Cc=window.TuesdayCoast,h=Cc?.height?Cc.height(plan?.level||"ground",plan.pos[0],plan.pos[1]):floorOf(),floor=Number.isFinite(h)?h:floorOf();
  return {fx:plan.pos[0],fz:plan.pos[1],fyaw:plan.yaw,floor,rootY:floor+(plan.seat??SEAT.seat)-.80};
}
function lapPos(plan){
  const F=fijiFrame(plan),[x,z]=toFiji(F,LAP_U,LAP_V),[hx,hz]=toFiji(F,0,-.02);
  return {x,z,y:F.floor+(plan.seat??SEAT.seat)+LAP_LIFT,fx:F.fx,fz:F.fz,fyaw:F.fyaw,floor:F.floor,yaw:Math.atan2(-(hx-x),-(hz-z))+LAP_TURN};
}
function sitNear(state,Cc){
  const Cst=Cc||window.TuesdayCoast;
  if(!rig||!state||state.room!=="coonglove"||(state.cgSurface||"ground")!=="ground")return null;
  if(R.hold||!(R.level==="ground"&&!R.moving&&R.spot&&Math.hypot(root.p[0]-SPOT.x,root.p[2]-SPOT.z)<=2.3))return null;
  for(const a of SIT_APPROACHES){
    if(Cst&&Cst.support("ground",a[0],a[1])===null)continue;
    if(Math.hypot(state.x-a[0],state.z-a[1])>.95)continue;
    let clear=true;
    if(Cst)for(let k=1;k<=4;k++){const u=k/4;if(Cst.support("ground",state.x+(a[0]-state.x)*u,state.z+(a[1]-state.z)*u)===null){clear=false;break;}}
    if(!clear)continue;
    return {id:"chalk",chalk:true,label:"Sit with Chalk",title:"With Chalk on the sofa",exit:"Get up",thought:"Mind if I sit here with you?",
      level:"ground",approaches:[[a[0],a[1]]],approach:[a[0],a[1]],pos:[SEAT.x,SEAT.z],yaw:SEAT.yaw,sit:true,seat:SEAT.seat};
  }
  return null;
}
function sitWith(state,plan){
  if(!rig)return false;
  R.hold=true;R.state=state||null;
  const fx=plan?.pos?.[0]??SEAT.x,fz=plan?.pos?.[1]??SEAT.z;
  R.sitYaw=Math.atan2(-(fx-SPOT.x),-(fz-SPOT.z));
  R.posX=SPOT.x;R.posY=CLOTH.top;R.posZ=SPOT.z;R.level="ground";R.moving=false;R.path=null;R.playing=false;R.spot=spotInfo("cloth",state||R.state);
  R.mode="idle";R.landT=-1;R.landAmp=0;R.hopP=0;R.anim={walk:0,stair:0,hop:0};
  R.cuddleT=0;R.cuddleStill=false;
  R.cuddlePlan=plan&&plan.pos&&Number.isFinite(plan.yaw)?{pos:[plan.pos[0],plan.pos[1]],yaw:plan.yaw,seat:Number.isFinite(plan.seat)?plan.seat:SEAT.seat,level:plan.level||"ground"}:null;
  R.cuddleW=cuddleCurve(0);
  root.p=[SPOT.x,CLOTH.top,SPOT.z];root.r[1]=R.sitYaw;
  setPoseMode("sit");base=clonePose(poseData("sit"));pounceOffset=0;
  return true;
}
function endSit(state){
  if(!R.hold)return false;
  R.hold=false;R.cuddleT=0;R.cuddleW=null;R.cuddlePlan=null;R.cuddleStill=false;R.landT=-1;R.landAmp=0;R.hopP=0;R.mode="idle";R.anim={walk:0,stair:0,hop:0};
  const st=state||R.state;
  R.spot=spotInfo("cloth",st);R.target=R.spot;R.playing=false;R.playKey=null;
  R.posX=SPOT.x;R.posY=CLOTH.top;R.posZ=SPOT.z;R.level="ground";R.yaw=SPOT.yaw;R.settledAt=R.clock;
  root.p=[SPOT.x,CLOTH.top,SPOT.z];root.r[1]=SPOT.yaw;
  setPoseMode("rest");base=clonePose(poseData("rest"));
  const hrs=clockHours(st||{},R.clock),h=((hrs%24)+24)%24;
  R.day=Math.floor(hrs/24);R.slot=Math.floor(h*SLOTS_PER_HOUR);
  return true;
}
// Chalk's own small paw steps open the interior glass doors while he explores the shop.
function atDoor(state,d){
  if(!rig||!d||d.exterior||!state||state.room!=="coonglove")return false;
  const upper=d.level==="upper",match=upper?(R.level==="residence"||R.level==="balcony"):R.level==="ground";
  if(!match)return false;
  const p=root.p,along=Math.abs(d.axis==="x"?p[0]-d.x:p[2]-d.z),across=Math.abs(d.axis==="x"?p[2]-d.z:p[0]-d.x);
  return along<d.width/2+.62&&across<3.05;
}
// Chalk's accident: Fiji's clean-up prompt beside the puddle, and the one-time clean-up itself.
function cleanNear(state){
  if(!rig||!state||state.room!=="coonglove"||(state.cgSurface||"ground")!=="ground")return null;
  if(R.cleaned||happened(state,"clean"))return null;
  if(Math.hypot(state.x-PUDDLE.x,state.z-PUDDLE.z)>1.6)return null;
  return {x:PUDDLE.x,z:PUDDLE.z,label:"Clean up Chalk's puddle",title:"Chalk's accident"};
}
function cleanPuddle(state){
  if(!state||state.room!=="coonglove")return false;
  if(happened(state,"clean"))return false;
  if(!remember(state,"clean"))return false;
  if(rig)R.cleaned=true;
  return true;
}
return {
  build,update,setPose,ready:()=>!!rig,rig:()=>rig,pose:()=>currentPose,poses:POSES,design:DESIGN,lab:LAB,spot:SPOT,cloth:CLOTH,scale:SCALE,sofa:SOFA,
  blinkAt,earFlick,staticPose:name=>POSES.includes(name)?clonePose(poseData(name)):null,
  MOMENTS,clean,remember,happened,moments,takeMoment,
  SPOTS:SPOT_IDS,spots,spotInfo,favoriteIds:spotIds,favorites,chooseSpot,habit,hourOf,
  NODES:NODE,sitNear,sitWith,endSit,sitting:()=>R.hold,atDoor,neckCurve:()=>({base:cp(NECKFIT.base),ctrl:cp(NECKFIT.ctrl),mid:cp(NECKFIT.mid),tip:cp(NECKFIT.tip)}),
  seat:SEAT,bowl:BOWL,puddle:PUDDLE,litter:LITTER,sofaTop:SOFA_TOP,clothTop:CLOTH_TOP,cleanNear,cleanPuddle,cleaned:()=>({cleaned:!!R.cleaned,anim:R.cleanAnim}),
  position:()=>root?[root.p[0],root.p[1],root.p[2]]:null,moving:()=>R.moving,route:()=>R.path?R.path.map(l=>({x:l.x,y:l.y,z:l.z,level:l.level,node:l.node,kind:l.kind,hop:!!l.hop,stair:l.stair||0})):null,
  stairTop,stairGlide,stairY:stairGlide,mode:()=>R.mode,gait:()=>R.gait,hop:()=>({p:R.hopP,kind:R.hopKind}),landing:()=>({t:R.landT,dur:R.landDur,amp:R.landAmp}),
  cuddle:()=>R.hold&&R.cuddleW?Object.assign({active:true,still:!!R.cuddleStill},R.cuddleW):{active:!!R.hold,t:0,phase:"none",greet:0,pet:0,pat:0,nuzzle:0,climb:0,open:0,hold:0,settle:0,look:0,eyeClose:0,still:false},
  CUD,LAP:{u:LAP_U,v:LAP_V,lift:LAP_LIFT},lap:lapPos
};

})();
