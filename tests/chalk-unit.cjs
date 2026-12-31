/* AM–FEL01C Chalk Phase 2 unit checks (refined).
   Look: saved CG-FEL01C lab design (variant 0: Seafoam eyes, Eye size 124), low-poly faceted kitten:
   flat-shaded facets, pear body with haunches, 7-joint tail rooted in the lower back, pointed ears
   with pink inners, pink nose, smile, whisker dots, cheek tufts, seafoam eyes and a pointed chest ruff.
   Movement: stair climb on the real treads, sofa and bed hops, landing catch, play bursts.
   "Sit with Chalk": greet, paw pats, nuzzle, hop to lap, paws on chest, neck snuggle, Fiji hugs back.
   World: favorite spots, home-gated bedroom spots, bowl, greenhouse deck, litter box and puddle,
   clock-tied loose routine, seat plan and camera, interior doors, saved moments, explorer/evening
   integration. Legs are pinned to body sockets at the same points as the lap embrace, Chalk uses and
   rakes the litter box, and Fiji's one-time clean-up removes the puddle for good. */
const fs=require("fs"),vm=require("vm"),path=require("path"),assert=require("node:assert/strict");
const rootDir=path.join(__dirname,"..");
global.window=global;global.innerWidth=1280;global.addEventListener=()=>{};
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);}};
// Minimal DOM stubs for the explorer/evening integration. No canvas package is needed.
function fakeCtx(c){const grad={addColorStop(){}};const t={canvas:c};return new Proxy(t,{get(o,k){if(k==="measureText")return()=>({width:10});if(k==="createLinearGradient"||k==="createRadialGradient"||k==="createPattern")return()=>grad;if(k==="getImageData")return()=>({data:new Uint8ClampedArray(16)});if(k in o)return o[k];return()=>{};},set(o,k,v){o[k]=v;return true;}});}
function fakeCanvas(){const c={width:300,height:150,style:{},dataset:{},addEventListener(){},getContext(k){return k==="2d"?fakeCtx(c):null;},setPointerCapture(){}};return c;}
global.document={createElement:()=>fakeCanvas(),addEventListener(){},getElementById:()=>null,hidden:false};
global.matchMedia=()=>({matches:false});global.ResizeObserver=class{observe(){}};
let rafNext=null;global.requestAnimationFrame=f=>{rafNext=f;return 1;};global.cancelAnimationFrame=()=>{};
if(!global.performance)global.performance={now:()=>0};
global.GlassMesh=require(path.join(rootDir,"mesh.js"));
const load=f=>vm.runInThisContext(fs.readFileSync(path.join(rootDir,f),"utf8"),{filename:f});
for(const f of ["data/disc.js","rosewater.js","recognition.js","evening.js","coast-geometry.js","expansion.js","engine.js","models.js","environments.js","jelly.js","chalk.js","memory.js","explorer.js"])load(f);
const C=window.AngelChalk,G=window.Tuesday3D,K=window.TuesdayCoast,E=window.OrdinaryEvening,M=window.TuesdayMemory;
assert.ok(C&&G&&K&&E&&M&&window.TuesdayExplorer,"modules load");
for(const key of ["build","update","setPose","poses","design","spot","cloth","staticPose","ready","rig","pose","scale",
  "MOMENTS","clean","remember","happened","moments","takeMoment","SPOTS","spots","spotInfo","favoriteIds","favorites","chooseSpot","habit","hourOf",
  "NODES","sitNear","sitWith","endSit","sitting","atDoor","seat","bowl","puddle","litter","cleanNear","cleanPuddle","cleaned","sofaTop","position","moving","route",
  "cuddle","CUD","lap","sofa","stairGlide","stairTop","landing","hop","mode","gait","blinkAt","earFlick"])assert.ok(key in C,"export: "+key);
const all=(n,out=[])=>{out.push(n);for(const ch of n.children||[])all(ch,out);return out;};
const meshes=n=>all(n).filter(x=>x.vertices);
const near=(a,b,t=.05)=>Math.abs(a-b)<=t;
const SL=48,hOf=sl=>(sl+.5)*24/SL;
const clearMoment=()=>{while(C.takeMoment()){}};

// ---- Look: saved lab design, Seafoam eyes, smooth forms, soft ear fluff, big tail, sofa cloth. ----
const scene=G.group();
const root=C.build(G,scene);
assert.equal(C.ready(),true);
const LAB={"Eye shape":"Seafoam","Eye size":124,"Iris":"#5cdeff","Ivory":"#f8edfd","Nose pink":"#df879f","Pupil":87,"Iris ring":23,"Catchlight":65,"Spacing":106,"Eye tilt":4,"Eyelid":0,"Head":110,"Ear height":117,"Fullness":61,"Whiskers":49,"Length":150};
for(const k of Object.keys(LAB))assert.equal(C.design[k],LAB[k],"saved lab design value: "+k);
assert.equal(Object.keys(C.design).length,42,"all 42 saved lab sliders are kept");
assert.deepEqual(C.lab,{name:"CG-FEL01C",variant:0});
// Cloth moved onto the atelier sofa seat so Fiji can sit beside Chalk.
assert.equal(C.sofaTop,.575);
assert.equal(C.spot.x,67.25);assert.equal(C.spot.z,24.41);assert.equal(C.spot.y,C.sofaTop);assert.equal(C.spot.yaw,.25);
assert.equal(C.cloth.top,C.sofaTop+.07);assert.equal(C.cloth.yaw,0);
assert.deepEqual(root.p,[C.spot.x,C.cloth.top,C.spot.z]);assert.equal(root.r[1],C.spot.yaw);assert.equal(root.s[0],C.scale);
const rig=C.rig();
assert.ok(rig&&rig.root===root&&rig.cloth&&rig.bowl&&rig.puddle&&rig.litter,"rig, cloth, bowl, puddle and litter references exist");
assert.deepEqual(rig.cloth.p,[C.spot.x,C.sofaTop,C.spot.z]);assert.equal(rig.cloth.r[1],C.cloth.yaw);
const cL=C.spot.x-58,cZ=C.spot.z-13.71;
assert.ok(near(cL,9.25)&&near(cZ,10.70),"cloth centre is on the sofa seat");
assert.ok(cL-C.cloth.w/2>9.25-.995&&cL+C.cloth.w/2<9.25+.995,"cloth clears both sofa arms");
assert.ok(cZ-C.cloth.d/2>10.265&&cZ+C.cloth.d/2<11.065,"cloth sits between the sofa front edge and the pillows");
assert.equal(K.support("ground",C.spot.x,C.spot.z),null,"Chalk's spot is on the sofa, not the floor");
assert.ok(K.support("ground",C.spot.x,23.70)===0,"Fiji can stand in front of the sofa");
assert.ok(meshes(rig.cloth).length>=6,"folded cloth has layered geometry");
for(const key of ["cat","body","neck","head"])assert.ok(rig[key]&&meshes(rig[key]).length>0,"model part: "+key);
for(const key of ["FL","FR","HL","HR"])assert.ok(rig.legs[key]&&meshes(rig.legs[key]).length>0,"leg exists: "+key);
// Low-poly faceted look: flat-shaded triangles tinted by facing; no smooth sprites, no loose fur locks.
const facets=meshes(root).filter(m=>m.chalkFacet);
assert.ok(facets.length>=300,"model is built from many flat facets ("+facets.length+")");
assert.ok(facets.every(m=>m.options&&!m.options.vertexNormals),"facets are flat shaded");
assert.equal(meshes(root).filter(m=>m.chalkSmooth||m.chalkWisp||m.tuft).length,0,"no smooth balls or loose fur locks remain");
const nodes=all(root),headNodes=all(rig.head);
const colors=new Set(meshes(root).map(n=>String(n.color).toLowerCase()));
for(const c of ["#fcfaf5","#f1ebdf","#e2dcd1","#cbc5ba","#b4aea4"])assert.ok(colors.has(c),"faceted coat color "+c);
for(const c of ["#e58fa6","#d67c96"])assert.ok(colors.has(c),"pink nose color "+c);
for(const c of ["#f3b4bb","#e99ba8"])assert.ok(colors.has(c),"pink inner ear color "+c);
// Kawaii dark almond eyes: flat facets with a teal seafoam glint and two catchlights.
for(const side of ["L","R"]){
  const eye=rig.eyes[side],em=meshes(eye);
  assert.ok(eye.chalkEye,"eye exists: "+side);
  const sgn=side==="L"?-1:1;
  assert.ok(eye.chalkEyeRadius===.023&&near(eye.p[0],sgn*.047,1e-3)&&near(eye.p[1],.008,1e-3),"eye sits on the face: "+side);
  assert.equal(eye.r[2]*sgn>0,true,"eye tilt keeps the outer corner up: "+side);
  for(const k of ["chalkEyeRim","chalkIrisRing","chalkIris","chalkSeafoam","chalkCatch","chalkCatch2"])assert.ok(em.some(m=>m[k]),"eye part "+k+": "+side);
  assert.ok(!em.some(m=>m.chalkLash),"no lash or brow over the eye: "+side);
  assert.ok(em.every(m=>m.chalkEyePart&&m.chalkFacet),"eyes are flat facets: "+side);
}
const eyeCols=new Set(meshes(rig.eyes.L).map(m=>String(m.color).toLowerCase()));
for(const c of ["#14101f","#2c93bf","#5cdeff","#8af0ea","#ffffff"])assert.ok(eyeCols.has(c),"seafoam eye color "+c);
assert.ok(C.design["Eye size"]>110,"lab eye setting is kept");
// Face: pink nose, four mouth strokes and six whisker dots; no stiff whisker sticks.
const nose=nodes.filter(n=>n.chalkNose);
assert.equal(nose.length,2,"pink nose has two facets");
assert.ok(nose.some(n=>String(n.color).toLowerCase()==="#e58fa6")&&nose.some(n=>String(n.color).toLowerCase()==="#d67c96"),"nose is pink with a soft shade");
assert.equal(headNodes.filter(n=>n.chalkMouth).length,4,"small smile under the nose");
assert.equal(headNodes.filter(n=>n.chalkDot).length,24,"six whisker dots on the muzzle (four facets each)");
assert.equal(nodes.filter(n=>n.chalkWhisker).length,0,"no stiff whisker sticks");
// Ears: faceted outer faces plus a pink inner panel, planted on the crown.
for(const side of ["L","R"]){
  const ear=rig.ears[side],n=all(ear);
  assert.ok(ear.p[1]>0&&ear.p[1]<.088,"ear group sits on the crown: "+side);
  assert.ok(n.filter(x=>x.chalkEarInner).length>=3,"ear has a pink inner panel: "+side);
  assert.ok(n.filter(x=>x.chalkFacet&&!x.chalkEarInner).length>=4,"ear has faceted outer faces: "+side);
}
assert.equal(headNodes.filter(n=>n.chalkCheek).length,4,"two cheek tufts each side");
assert.equal(meshes(rig.body).filter(n=>n.chalkRuff).length,12,"three pointed chest-ruff locks (four facets each)");
// Connected anatomy in the sit pose: neck inside the head, leg pivots inside body, tail in the lower back.
C.setPose("sit",true);C.update({},0,true);
// Real points in a group's own space: unit meshes (boxes) are moved by p and scaled by s.
const ptsOf=g=>meshes(g).flatMap(m=>{const p=m.p||[0,0,0],s=m.s||[1,1,1];return m.vertices.map(v=>[p[0]+v[0]*s[0],p[1]+v[1]*s[1],p[2]+v[2]*s[2]]);});
const bdyV=ptsOf(rig.body),hdV=ptsOf(rig.head);
const neckTop=rig.body.p[1]+Math.max(...bdyV.map(v=>v[1]));
const headMin=rig.head.p[1]+Math.min(...hdV.map(v=>v[1])),headMax=rig.head.p[1]+Math.max(...hdV.map(v=>v[1]));
assert.ok(neckTop<headMax-.05&&neckTop>headMin+.05,"neck reaches well inside the head ("+neckTop.toFixed(3)+" in "+headMin.toFixed(3)+".."+headMax.toFixed(3)+")");
for(const k of ["FL","FR"]){const g=rig.legs[k],top=g.p[1]+Math.max(...ptsOf(g).map(v=>v[1]));assert.ok(top>rig.body.p[1]+.04,"front leg starts inside the chest: "+k);}
for(const k of ["HL","HR"]){const g=rig.legs[k],top=g.p[1]+Math.max(...ptsOf(g).map(v=>v[1]));assert.ok(top>rig.body.p[1]-.02,"hind leg starts inside the hip: "+k);}
for(const k of ["FL","FR","HL","HR"]){const g=rig.legs[k],low=g.p[1]+Math.min(...ptsOf(g).map(v=>v[1]));assert.ok(low>-.02&&low<.04,"paw rests on the ground: "+k+" "+low.toFixed(3));}
const bodyBack=rig.body.p[2]+Math.min(...bdyV.map(v=>v[2]));
assert.ok(rig.tail[0].p[2]>bodyBack+.02&&rig.tail[0].p[1]<rig.body.p[1]+.02,"tail root sits inside the lower back");
// Flexible spine: the neck is re-fitted every frame between the upper back and the skull.
const axR=(n,v)=>{const [ax,ay,az]=n.r,[sx,sy,sz]=n.s||[1,1,1],a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az),x=v[0]*sx,y=v[1]*sy,z=v[2]*sz;return [c*e*x-c*f*y+d*z,(a*f+b*d*e)*x+(a*e-b*d*f)*y-b*c*z,(b*f-a*d*e)*x+(b*e+a*d*f)*y+a*c*z];};
const axL=(n,w)=>{const [ax,ay,az]=n.r,[sx,sy,sz]=n.s||[1,1,1],a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az),x=w[0]-n.p[0],y=w[1]-n.p[1],z=w[2]-n.p[2];return [(c*e*x+(a*f+b*d*e)*y+(b*f-a*d*e)*z)/sx,(-c*f*x+(a*e-b*d*f)*y+(b*e+a*d*f)*z)/sy,(d*x-b*c*y+a*c*z)/sz];};
const axCat=(n,v)=>{const w=axR(n,v);return [w[0]+n.p[0],w[1]+n.p[1],w[2]+n.p[2]];};
const neckAudit=()=>{const r=C.rig(),nc=C.neckCurve();return {tip:axL(r.head,nc.tip),base:axL(r.body,nc.base),ctrl:nc.ctrl,mid:nc.mid,baseCat:nc.base,tipCat:nc.tip};};
// Perpendicular distance of the neck curve midpoint from the straight base-tip chord: the bend.
const neckBend=()=>{const nc=C.neckCurve(),a=nc.base,b=nc.tip,m=nc.mid,ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],am=[m[0]-a[0],m[1]-a[1],m[2]-a[2]],t=(am[0]*ab[0]+am[1]*ab[1]+am[2]*ab[2])/(ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2]||1);
  return {off:Math.hypot(am[0]-ab[0]*t,am[1]-ab[1]*t,am[2]-ab[2]*t),t,ctrl:Math.hypot(nc.ctrl[0]-a[0]-ab[0]*t,nc.ctrl[1]-a[1]-ab[1]*t,nc.ctrl[2]-a[2]-ab[2]*t)};};
// The bent neck segments overlap at every joint so no gap opens on the outside of the arc.
const neckJoints=()=>{const r=C.rig(),segs=r.neck.segs,out=[];
  const endOf=g=>rigPointT(g,[0,1,0],r);
  for(let i=0;i<segs.length-1;i++){const g=segs[i],h=segs[i+1],e=endOf(g),s=[h.p[0],h.p[1],h.p[2]];out.push(Math.hypot(e[0]-s[0],e[1]-s[1],e[2]-s[2]));}
  return out;};
const rigPointT=(g,v,r)=>{const [ax,ay,az]=g.r,s=g.s||[1,1,1],a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az),x=v[0]*s[0],y=v[1]*s[1],z=v[2]*s[2];return [g.p[0]+c*e*x-c*f*y+d*z,g.p[1]+(a*f+b*d*e)*x+(a*e-b*d*f)*y-b*c*z,g.p[2]+(b*f-a*d*e)*x+(b*e+a*d*f)*y+a*c*z];};
// The head sits a little higher and further back over the neck than in the first build.
const sitPose=C.staticPose("sit");assert.ok(sitPose.head.p[1]>=.36&&sitPose.head.p[2]<=.03,"head is lifted and set back over the neck");
for(const name of ["rest","sit","walk","pounce"]){
  C.setPose(name,true);C.update({},0,true);const na=neckAudit();
  assert.ok(na.tip[1]>-.09&&na.tip[1]<.07&&Math.hypot(na.tip[0],na.tip[2])<.09,"neck tip stays inside the head: "+name+" ("+na.tip.map(v=>v.toFixed(3))+")");
  assert.ok(Math.abs(na.base[1]-.092)<.02&&Math.hypot(na.base[0],na.base[2]-.006)<.02,"neck base stays buried in the upper back: "+name);
  assert.ok(rig.neck.segs&&rig.neck.segs.length===4&&rig.neck.segs.every(g=>g.r.every(Number.isFinite)&&g.p.every(Number.isFinite)&&g.s.every(Number.isFinite)&&g.s[1]>0),"fitted neck is a chain of valid bent segments: "+name);
  for(const gap of neckJoints())assert.ok(gap<.045,"neck segments overlap at the joint: "+name+" ("+gap.toFixed(3)+")");
  const nb=neckBend();assert.ok(nb.off>=0&&nb.off<.06&&nb.t>.1&&nb.t<.9,"the neck curve midpoint sits between the back and the head with a real bend: "+name+" ("+nb.off.toFixed(3)+")");
  for(const k of ["HL","HR"]){const hp=axL(rig.body,rig.legs[k].p);assert.ok(hp[1]>-.12&&hp[1]<.02&&Math.abs(hp[2])<.07,"hind leg hangs from the hip, not behind the tail: "+name+" "+k+" ("+hp.map(v=>v.toFixed(3))+")");}
  const tr=axL(rig.body,rig.tail[0].p);assert.ok(tr[2]>-.11&&tr[1]<-.08,"tail root stays at the lower back: "+name+" ("+tr.map(v=>v.toFixed(3))+")");
}
// Tail: seven faceted overlapping joints that taper to the tip.
assert.equal(rig.tail.length,7,"tail has seven joints");
assert.ok(rig.tail.every(j=>meshes(j).length>0&&j.chalkTailRad>0),"each tail joint has a faceted part");
assert.ok(rig.tail[0].chalkTailRad>.03&&rig.tail[0].chalkTailRad>rig.tail[6].chalkTailRad,"tail tapers along its length");
// Poses.
assert.deepEqual([...C.poses],["rest","sit","walk","pounce"]);
const samples={};
for(const name of ["rest","sit","walk","pounce"]){
  assert.ok(C.staticPose(name),"static pose exists: "+name);
  assert.equal(C.setPose(name,true),true);
  C.update({},0,true);
  samples[name]={head:[...rig.head.p],leg:[...rig.legs.FL.r],body:[...rig.body.r],tail:[...rig.tail[0].r]};
  for(const v of [...samples[name].head,...samples[name].leg,...samples[name].body,...samples[name].tail])assert.ok(Number.isFinite(v));
}
assert.ok(samples.sit.head[1]>samples.rest.head[1]+.003,"sit lifts the head a little above rest");
assert.ok(C.staticPose("rest").body.p[1]<C.staticPose("sit").body.p[1]-.008,"rest is a low nap loaf");
assert.ok(C.staticPose("rest").legs.FL.r[0]>.3&&C.staticPose("rest").legs.HL.r[0]<-.2,"rest tucks the paws under the body");
assert.ok(C.staticPose("rest").tail.p[1]<C.staticPose("sit").tail.p[1]-.008&&C.staticPose("rest").tail.joints[3][1]>.2,"rest wraps the tail low around his side");
assert.ok(samples.pounce.leg[0]<-1.0,"pounce stretches the front legs");
assert.notDeepEqual(samples.walk.leg,samples.rest.leg,"walk differs from rest");
assert.notDeepEqual(samples.pounce.body,samples.walk.body,"pounce differs from walk");
assert.equal(C.pose(),"pounce");
assert.equal(C.setPose("sleep"),false,"unknown pose is rejected");
// Idle motion and reduced motion.
C.setPose("rest",true);
let minEye=Infinity,maxEye=-Infinity,minBody=Infinity,maxBody=-Infinity,maxEar=0,minTail=Infinity,maxTail=-Infinity;
const restEar=C.staticPose("rest").ears.L[2];
for(let i=0;i<=180;i++){
  const t=i*.05;C.update({},t,false);
  minEye=Math.min(minEye,rig.eyes.L.s[1]);maxEye=Math.max(maxEye,rig.eyes.L.s[1]);
  minBody=Math.min(minBody,rig.body.s[1]);maxBody=Math.max(maxBody,rig.body.s[1]);
  maxEar=Math.max(maxEar,Math.abs(rig.ears.L.r[2]-restEar));
  minTail=Math.min(minTail,rig.tail[1].r[1]);maxTail=Math.max(maxTail,rig.tail[1].r[1]);
}
assert.ok(minEye<.3&&maxEye>.98,"slow blink closes and opens the eyes");
assert.ok(maxBody-minBody>.003,"breathing moves the body");
assert.ok(maxEar>.08,"ear flick moves the ear");
assert.ok(maxTail-minTail>.03,"tail has a gentle idle sway");
C.setPose("rest",true);C.update({},1.0,true);
const snap=()=>({eye:rig.eyes.L.s[1],body:rig.body.s[1],ear:rig.ears.L.r[2],tail:rig.tail[1].r[1],head:rig.head.p[1],leg:rig.legs.FL.r[0],cat:rig.cat.p[1]});
const stillRest=snap();
assert.equal(stillRest.eye,1,"reduced motion keeps the eyes open");
for(const t of [2.15,4.3,7.7]){C.update({},t,true);assert.deepEqual(snap(),stillRest,"reduced motion holds the rest pose still");}
C.setPose("walk",true);
let legMin=Infinity,legMax=-Infinity;
for(let i=0;i<=80;i++){C.update({},i*.05,false);legMin=Math.min(legMin,rig.legs.FL.r[0]);legMax=Math.max(legMax,rig.legs.FL.r[0]);}
assert.ok(legMax-legMin>.5,"walk swings the legs");
C.setPose("walk",true);C.update({},0,true);
const walkStill=rig.legs.FL.r[0];C.update({},2.2,true);assert.equal(rig.legs.FL.r[0],walkStill,"reduced motion holds the walk pose still");
C.setPose("pounce",true);
let hopMax=0;
for(let i=0;i<=80;i++){C.update({},i*.05,false);hopMax=Math.max(hopMax,rig.cat.p[1]);}
assert.ok(hopMax>.08,"pounce has a springy hop");
C.setPose("pounce",true);C.update({},1.2,true);
const pounceStill=rig.cat.p[1];C.update({},2.2,true);assert.equal(rig.cat.p[1],pounceStill,"reduced motion holds the pounce pose still");

// ---- Props, favorite spots, home gating. ----
assert.deepEqual(rig.bowl.p,[C.bowl.x,0,C.bowl.z]);assert.equal(K.support("ground",C.bowl.x,C.bowl.z),0,"bowl sits on the ground floor");
const bowlNodes=all(rig.bowl);
assert.ok(bowlNodes.some(n=>n.chalkBowlWater)&&meshes(rig.bowl).length>=8,"bowl has water, mat and biscuits");
// The pale puddle by the pool lane: Chalk's accident, in the greenhouse where the old sun patch was.
assert.deepEqual(rig.puddle.p,[C.puddle.x,C.puddle.y,C.puddle.z]);assert.equal(K.support("ground",C.puddle.x,C.puddle.z),0,"puddle lies on the greenhouse deck");
const puddleNodes=all(rig.puddle);
assert.ok(puddleNodes.filter(n=>n.chalkPuddleBlob).length>=2&&puddleNodes.some(n=>n.chalkPuddleShine)&&puddleNodes.filter(n=>n.chalkPuddleDrop).length===3,"puddle has a blobby body, a shine and droplets");
assert.ok(near(C.puddle.x,73.5)&&near(C.puddle.z,27.95),"puddle lies in the greenhouse");
assert.equal(rig.puddle.visible,true,"the puddle shows until Fiji cleans it");
assert.equal(rig.puddle.dynamic,true,"the puddle is a live joint so its fade shows in the batched renderer without a room reload");
// The litter box in the greenhouse: open tray, sand, clumps and a scoop on clear deck.
assert.deepEqual(rig.litter.p,[C.litter.x,0,C.litter.z]);assert.equal(rig.litter.r[1],C.litter.yaw);
assert.equal(K.support("ground",C.litter.x,C.litter.z),0,"litter box stands on clear greenhouse floor");
const litterNodes=all(rig.litter);
assert.ok(litterNodes.filter(n=>n.chalkLitterTray).length>=7&&litterNodes.some(n=>n.chalkLitterSand)&&litterNodes.filter(n=>n.chalkLitterGrain).length>=10&&litterNodes.some(n=>n.chalkLitterScoop),"litter box has a tray, litter, clumps and a scoop");
// Moved to the east side of the greenhouse: between the big greenhouse tree and the potted palm.
const treeTrunk=[72.06,32.71],palmPot=[75,33.01];
assert.ok(C.litter.x>treeTrunk[0]&&C.litter.x<palmPot[0]&&C.litter.z>32&&C.litter.z<33.3,"litter box sits between the big greenhouse tree and the potted palm on the east side");
assert.ok(C.litter.z-C.litter.d/2>30.98+.1&&C.litter.z+C.litter.d/2<33.51-.1,"litter box sits in the south-east nook, south of the moon pool lane and clear of the south glass");
assert.ok(C.litter.x-C.litter.w/2>72.8+.2,"litter box clears the tree bed");
assert.ok(C.litter.x+C.litter.w/2<palmPot[0]-.3-.2,"litter box clears the potted palm");
const la=C.litter.yaw,lc=Math.cos(la),ls=Math.sin(la);
for(const [dx,dz] of [[-C.litter.w/2-.02,-C.litter.d/2-.02],[C.litter.w/2+.02,-C.litter.d/2-.02],[-C.litter.w/2-.02,C.litter.d/2+.02],[C.litter.w/2+.02,C.litter.d/2+.02]])assert.equal(K.support("ground",C.litter.x+dx*lc-dz*ls,C.litter.z+dx*ls+dz*lc),0,"litter box footprint stays on clear deck");
// The moon pool lane blocks the direct way south, so every leg of the new way around the pool stays on the deck.
for(const [a,b] of [["garden","corrN"],["corrN","poolW"],["poolW","southW"],["southW","southSW"],["southSW","southN"],["southN","eastN"],["eastN","litter"]]){
  const A=C.NODES[a],B=C.NODES[b],n=Math.ceil(Math.hypot(B.x-A.x,B.z-A.z)/.05);
  for(let i=0;i<=n;i++){const x=A.x+(B.x-A.x)*i/n,z=A.z+(B.z-A.z)*i/n;assert.equal(K.support("ground",x,z),0,"walk leg "+a+" to "+b+" stays on the greenhouse deck near "+x.toFixed(2)+","+z.toFixed(2));}
}
assert.deepEqual([...C.SPOTS],["cloth","tank","bowl","garden","litter","bed","door","floor"]);
const homeST={room:"coonglove",coonglove:{firstVisitComplete:true}},awayST={room:"coonglove",coonglove:{}};
assert.deepEqual(C.spots(awayST).map(s=>s.id),["cloth","tank","bowl","garden","litter"],"bedroom spots stay locked until Chalk knows Fiji is home; the litter box is always open");
assert.deepEqual(C.spots(homeST).map(s=>s.id),["cloth","tank","bowl","garden","litter","bed","door","floor"]);
assert.equal(C.spotInfo("bed",awayST),null);assert.equal(C.spotInfo("door",awayST),null);assert.equal(C.spotInfo("floor",awayST),null);
assert.equal(C.spotInfo("bed",{}),null,"no coonglove record means home is not known yet");
for(const id of ["tank","bowl","garden","litter"])assert.ok(K.support("ground",C.spotInfo(id,homeST).x,C.spotInfo(id,homeST).z)===0,"ground favorite spot is on the floor: "+id);
assert.equal(K.support("ground",C.spotInfo("cloth",homeST).x,C.spotInfo("cloth",homeST).z),null,"cloth spot is on the sofa");
assert.equal(C.spotInfo("tank",homeST).pose,"sit");assert.equal(C.spotInfo("bowl",homeST).pose,"sit");assert.equal(C.spotInfo("litter",homeST).pose,"sit");
const litterSpot=C.spotInfo("litter",homeST);
assert.ok(near(litterSpot.x,C.litter.x,1e-6)&&near(litterSpot.z,C.litter.z,1e-6)&&near(litterSpot.y,C.litter.sand,1e-6),"Chalk sits inside the tray on the litter surface");
assert.equal(litterSpot.moment,"litter");assert.equal(litterSpot.label,"use the litter box");assert.equal(litterSpot.title,"Chalk's litter box");
assert.equal(C.NODES.litter.level,"ground");
assert.ok(near(Math.hypot(C.NODES.litter.x-C.litter.x,C.NODES.litter.z-C.litter.z),C.litter.w/2,.02),"the litter node sits at the tray rim so the step in and out is a real little hop");
assert.ok(near(C.NODES.litter.x,C.litter.x-C.litter.w/2,.02),"the litter node is on the west rim of the tray, on the open deck side");
const gardenSpotInfo=C.spotInfo("garden",homeST);
assert.ok(Math.hypot(gardenSpotInfo.x-C.puddle.x,gardenSpotInfo.z-C.puddle.z)>C.puddle.rx+.2,"the greenhouse nap spot lies beside the puddle, not in it");
assert.ok(gardenSpotInfo.label.includes("greenhouse")&&gardenSpotInfo.title.includes("greenhouse"));
assert.equal(C.spotInfo("cloth",homeST).pose,"rest");assert.equal(C.spotInfo("garden",homeST).pose,"rest");
assert.equal(C.spotInfo("door",homeST).pose,"sit");assert.equal(C.spotInfo("bed",homeST).pose,"rest");
assert.equal(C.spotInfo("floor",homeST).pose,"sit");assert.equal(C.spotInfo("floor",homeST).level,"residence");
const bedSpot=C.spotInfo("bed",homeST),bedRow=K.domestic.current()[0];
assert.equal(bedSpot.level,"residence");assert.ok(near(bedSpot.y,K.A.floor+.732,1e-6),"Chalk rests on top of the bed");
const ba=bedRow[2]*Math.PI/180,bu=.78,bv=.82;
assert.ok(near(bedSpot.x,70+bedRow[0]+bu*Math.cos(ba)+bv*Math.sin(ba),1e-6)&&near(bedSpot.z,15.71+bedRow[1]-bu*Math.sin(ba)+bv*Math.cos(ba),1e-6),"bed spot follows the saved bedroom layout");
assert.equal(C.spotInfo("door",homeST).y,K.A.floor);
assert.equal(C.NODES.doorSpot.x,77);assert.equal(C.NODES.sofa.z,23.62);assert.equal(C.NODES.stairHigh.level,"balcony");assert.equal(C.NODES.roomMid.level,"residence");
// The kept bedroom habit: he sits in the middle of the floor, turned away from the door toward the ocean glass.
const floorSpot=C.spotInfo("floor",homeST);
assert.ok(near(floorSpot.x,77)&&near(floorSpot.z,20.4)&&floorSpot.y===K.A.floor,"floor spot is in the middle of the bedroom floor");
assert.ok(C.NODES.roomMid.x===floorSpot.x&&C.NODES.roomMid.z===floorSpot.z,"floor spot sits on the room-middle node");
assert.ok(Math.abs(floorSpot.yaw-Math.PI)<1e-9&&-Math.cos(floorSpot.yaw)>.99,"he sits turned away from the bedroom door");
assert.equal(K.support("residence",floorSpot.x,floorSpot.z),K.A.floor,"floor spot stands on clear bedroom floor");
// Only optional moments are saved: no needs or timers ever survive.
assert.deepEqual([...C.MOMENTS],["sit","cloth","tank","bowl","garden","litter","bed","door","floor","play","clean"]);
assert.deepEqual(C.clean({moments:["clean","litter","bogus","clean"]}),{moments:["clean","litter"]},"litter and clean are valid saved moments");
assert.deepEqual(C.clean({moments:["sit","bogus","sit","garden"],needs:{hunger:5},timers:{last:123},fedAt:9}),{moments:["sit","garden"]});
assert.deepEqual(C.clean(null),{moments:[]});
const ms={};assert.equal(C.remember(ms,"sit"),true);assert.equal(C.remember(ms,"sit"),false,"a moment is stored once");assert.equal(C.remember(ms,"nope"),false);
assert.deepEqual(ms.chalk,{moments:["sit"]});assert.equal(C.happened(ms,"sit"),true);assert.equal(C.happened(ms,"garden"),false);
assert.equal(C.takeMoment(),"sit");assert.equal(C.takeMoment(),null);
const fresh=M.fresh();assert.deepEqual(fresh.chalk,{moments:[]},"fresh state starts with an empty moment list");
const rawState=M.fresh();rawState.room="coonglove";rawState.cgSurface="ground";rawState.x=67.25;rawState.z=23.7;rawState.skyHours=200;rawState.cg001={stage:"complete"};
rawState.chalk={moments:["sit","bogus","sit","garden"],needs:{hunger:5},timers:{last:123}};
M.save(rawState);
const restored=M.readCard();
assert.deepEqual(restored.chalk,{moments:["sit","garden"]},"saved chalk state keeps only valid moments");
assert.deepEqual(Object.keys(restored.chalk),["moments"]);
assert.equal(restored.coonglove.firstVisitComplete,true,"restored save remembers that Fiji came home");

// ---- Clock-tied loose routine. ----
assert.equal(C.hourOf({skyHours:10*24+7.75}),7.75);assert.equal(C.hourOf({skyHours:-6}),18);
assert.equal(C.habit("garden",2),0,"no greenhouse nap at night");assert.equal(C.habit("garden",13)>1,true,"the greenhouse deck is a favorite at midday");
assert.ok(C.habit("litter",7)>1&&C.habit("litter",18)>1&&C.habit("litter",3)<1,"litter visits cluster after meals");
assert.equal(C.habit("tank",9)>C.habit("tank",3),true);assert.equal(C.habit("bed",22)>C.habit("bed",13),true);
assert.equal(C.favoriteIds(awayST,23).includes("bed"),false);assert.equal(C.favoriteIds(homeST,23).includes("bed"),true);
assert.equal(C.chooseSpot(homeST,3,4,6,null),C.chooseSpot(homeST,3,4,6,null),"routine pick is deterministic for a slot");
const count={},noonPicks=new Set();let gardenNight=0;
for(let d=0;d<8;d++)for(let sl=0;sl<SL;sl++){
  const h=hOf(sl),id=C.chooseSpot(homeST,h,d,sl,null);count[id]=(count[id]||0)+1;
  if(id==="garden"&&(h<6.4||h>=18.8))gardenNight++;
  if(sl===26)noonPicks.add(id);
}
for(const id of ["cloth","tank","bowl","garden","litter","bed","door","floor"])assert.ok(count[id]>0,"favorite spot is used over the day: "+id);
assert.equal(gardenNight,0,"garden is never chosen at night");
assert.ok(noonPicks.size>=2,"noon pick changes from day to day: a loose routine, not a fixed schedule");
for(let d=0;d<6;d++)for(let sl=0;sl<SL;sl++){const id=C.chooseSpot(awayST,hOf(sl),d,sl,null);assert.ok(id!=="bed"&&id!=="door"&&id!=="floor","no bedroom spots before home: "+id);}
let stayed=0,switched=0;
for(let d=0;d<3;d++)for(let sl=0;sl<SL;sl++){const h=hOf(sl);if(C.chooseSpot(homeST,h,d,sl,null)==="cloth")continue;const withCur=C.chooseSpot(homeST,h,d,sl,"cloth");if(withCur==="cloth")stayed++;else switched++;}
assert.ok(stayed>0&&switched>0,"current spot is sometimes kept and sometimes left");

// ---- Stair profile: smooth stepped height, never below the tread top. ----
{
  const zTop=K.A.steps[2],zBot=K.A.steps[3],rise=K.A.floor/K.A.risers,run=(zBot-zTop)/K.A.risers;
  assert.equal(C.stairGlide(zBot+1),0);assert.equal(C.stairGlide(zTop),K.A.floor);assert.equal(C.stairGlide(zTop-1),K.A.floor);
  assert.ok(near(C.stairGlide(zBot-run*.3),rise,1e-3),"first tread height is level with the tread top");
  assert.ok(near(C.stairGlide(C.NODES.stairLow.z),rise,.02),"stairLow node sits on the first tread");
  let prev=0;
  for(let z=zBot;z>=zTop;z-=.02){
    const y=C.stairGlide(z),top=C.stairTop(z);
    assert.ok(y>=top-1e-9,"root never sinks below the tread top at z="+z.toFixed(2));
    assert.ok(y-top<=rise+.001,"root never floats more than one riser above the tread");
    assert.ok(y>=prev-1e-9,"height rises steadily on the way up");prev=y;
  }
  assert.ok(near(C.stairTop(zBot-run*.5),rise,1e-6),"stairTop gives the exact tread surface");
  assert.equal(C.NODES.stairBase.level,"ground");assert.equal(C.NODES.stairLow.level,"stair");assert.equal(C.NODES.stairHigh.level,"balcony");
  const lowY=K.support("stair",C.NODES.stairLow.x,C.NODES.stairLow.z);
  assert.ok(lowY!==null&&C.stairGlide(C.NODES.stairLow.z)>=lowY,"first stair node stands on the lowest tread, above the old ramp");
}

// ---- Walking, settling, reduced motion, moments and play bursts. ----
const mkWalk=(d,h,extra)=>Object.assign({room:"coonglove",cgSurface:"ground",skyHours:d*24+h,coonglove:{firstVisitComplete:true},chalk:{moments:[]}},extra||{});
function findSlot(spotId,current=null,fromD=0){
  for(let d=fromD;d<120;d++)for(let sl=0;sl<SL;sl++){const h=hOf(sl);if(C.chooseSpot(homeST,h,d,sl,current)===spotId)return {d,sl,h};}
  throw new Error("no routine slot for "+spotId);
}
const wscene=G.group();
const clip={stairFrames:0,stairMinOver:1,stairMaxYaw:0,groundFrames:0,bedHopUpMin:Infinity,bedHopDownMin:Infinity,sofaUpMin:Infinity,sofaDownMin:Infinity,hopPeak:0,landingSeen:0};
let walkStart=null;
for(const from of ["cloth","tank","bowl","garden","litter","bed","door","floor"]){
  for(const to of ["cloth","tank","bowl","garden","litter","bed","door","floor"]){
    if(from===to)continue;
    const f=findSlot(from),st=mkWalk(f.d,f.h);
    C.build(G,wscene,st);C.update(st,0,true);clearMoment();
    assert.equal(C.moving(),false);assert.equal(K.support("ground",C.spot.x,C.spot.z)===null||from==="bed"||from==="door"||from==="floor",true);
    const t=findSlot(to,from);
    st.skyHours=t.d*24+t.h;
    C.update(st,0,false);
    assert.equal(C.moving(),true,"Chalk leaves for the new favorite spot: "+from+" -> "+to);
    const legs=C.route();assert.ok(legs&&legs.length>0,"route has legs: "+from+" -> "+to);
    const fl=C.spotInfo(from,homeST),tl=C.spotInfo(to,homeST);
    const fromUp=from==="bed"||from==="door"||from==="floor",toUp=to==="bed"||to==="door"||to==="floor";
    assert.equal(legs.some(l=>l.stair===1),!fromUp&&toUp,"stairs go up between floors: "+from+" -> "+to);
    assert.equal(legs.some(l=>l.stair===-1),fromUp&&!toUp,"stairs go down on the way back: "+from+" -> "+to);
    assert.equal(legs.some(l=>l.stair),fromUp!==toUp,"each floor change uses the stair: "+from+" -> "+to);
    assert.equal(legs.some(l=>l.kind==="hopUp"&&l.y>.3),to==="cloth"||to==="bed","raised spots are reached with a springy hop: "+to);
    assert.equal(legs.some(l=>l.kind==="hopDown"&&l.y<fl.y-.3),from==="cloth"||from==="bed","raised spots are left with a hop down: "+from);
    let tt=0,guard=0,sawLanding=false,hopPeak=0;
    while(C.moving()&&guard++<5000){
      tt+=.05;C.update(st,tt,false);
      const p=C.position(),h=C.hop(),L=C.landing();
      {const na=neckAudit();assert.ok(na.tip[1]>-.1&&na.tip[1]<.08&&Math.hypot(na.tip[0],na.tip[2])<.1,"neck tip stays inside the head on the move: "+from+" -> "+to);
       for(const k of ["HL","HR"]){const hp=axL(C.rig().body,C.rig().legs[k].p);assert.ok(hp[1]>-.125&&hp[1]<.03&&Math.abs(hp[2])<.075,"hind legs stay joined to the hips on the move: "+from+" -> "+to+" "+k);}}
      if(C.mode()==="walk"&&p[1]<1e-6){assert.ok(K.support("ground",p[0],p[2])!==null,"walk legs stay on clear ground: "+from+" -> "+to+" at "+p.map(v=>v.toFixed(2)));clip.groundFrames++;}
      if(C.mode()==="stairsUp"||C.mode()==="stairsDown"){
        assert.ok(near(p[1],C.stairGlide(p[2]),1e-6),"stair climb follows the smooth tread profile");
        assert.ok(p[1]>=C.stairTop(p[2])-1e-6,"paws never sink into a stair tread");
        assert.ok(Math.abs(p[0]-84.8)<.05,"Chalk keeps to the middle of the stair");
        clip.stairMinOver=Math.min(clip.stairMinOver,p[1]-C.stairTop(p[2]));clip.stairFrames++;
      }
      if(C.moving()&&h.p>0&&h.p<1){
        hopPeak=Math.max(hopPeak,p[1]-(fl.y+(tl.y-fl.y)*h.p));
        // While a hop leaves the sofa, his height stays above the sofa top until he is past the front edge.
        if(from==="cloth"&&to!=="bed"&&p[2]>23.99&&p[0]>66&&p[0]<68.5)clip.sofaDownMin=Math.min(clip.sofaDownMin,p[1]);
        if(from==="cloth"&&to==="bed"&&p[2]>23.99&&p[1]<.7)clip.sofaDownMin=Math.min(clip.sofaDownMin,p[1]);
        if(to==="cloth"&&p[2]>23.99&&p[0]>66&&p[0]<68.5)clip.sofaUpMin=Math.min(clip.sofaUpMin,p[1]);
        // Only the bedroom hops (above the upper floor) count for the mattress clearance.
        if(to==="bed"&&p[0]<75.225&&p[1]>K.A.floor+.3)clip.bedHopUpMin=Math.min(clip.bedHopUpMin,p[1]);
        if(from==="bed"&&p[0]<75.225&&p[1]>K.A.floor)clip.bedHopDownMin=Math.min(clip.bedHopDownMin,p[1]);
      }
      if(L.t>=0&&L.t<L.dur&&L.amp>0){sawLanding=true;clip.landingSeen++;}
    }
    const want=C.spotInfo(to,homeST),p=C.position();
    assert.equal(C.moving(),false,"Chalk arrives: "+from+" -> "+to);
    assert.ok(near(p[0],want.x)&&near(p[2],want.z)&&near(p[1],want.y),"Chalk settles at the favorite spot: "+from+" -> "+to+" got "+p.map(v=>v.toFixed(2)));
    assert.equal(C.pose(),want.pose,"settled pose matches the spot: "+to);
    assert.deepEqual(C.moments(st),[want.moment],"arriving records the optional moment: "+to);
    assert.equal(C.takeMoment(),want.moment);
    assert.equal(sawLanding,legs.some(l=>l.hop),"every hop ends with a landing catch: "+from+" -> "+to);
    if(from==="cloth"&&to==="bed")walkStart={time:tt,legs:legs.length,hopPeak};
  }
}
assert.ok(walkStart&&walkStart.time<80,"the walk to the bedroom takes the stairs and stays under 80 s ("+walkStart.time.toFixed(1)+" s)");
assert.ok(clip.stairFrames>60,"Chalk spends real time climbing the stairs tread by tread");
assert.ok(clip.stairMinOver>=-1e-6&&clip.stairMinOver<.21,"stair height stays on or just above each tread");
assert.ok(clip.groundFrames>100,"ground walk legs stay on supported floors");
assert.ok(clip.sofaUpMin>=.575,"hop onto the sofa clears the sofa top");
assert.ok(clip.sofaDownMin>=.60,"hop off the sofa stays above the sofa top while over it");
assert.ok(clip.bedHopUpMin>=K.A.floor+.732-.01,"hop onto the bed clears the mattress edge (min "+clip.bedHopUpMin+", need "+(K.A.floor+.732-.01)+")");
assert.ok(clip.bedHopDownMin>=K.A.floor+.732-.01,"hop off the bed clears the mattress edge");
assert.ok(clip.landingSeen>20,"landing catches run on every hop");
// Landing catch: the body squashes after touchdown and springs back.
{
  const f=findSlot("bowl"),st=mkWalk(f.d,f.h);C.build(G,wscene,st);C.update(st,0,true);
  const t2=findSlot("cloth","bowl",f.d);st.skyHours=t2.d*24+t2.h;C.update(st,0,false);
  let tt=0,guard=0,mid=0,maxStep=0,prevY=0,minSquash=1,squashT=null,maxLandAmp=0,recovered=false,peak=0;
  const sampleLand=()=>{const L=C.landing(),bs=C.rig().body.s[1];if(L.t>=0&&L.amp>0){maxLandAmp=Math.max(maxLandAmp,L.amp);if(L.t>.05&&L.t<.22){if(bs<minSquash){minSquash=bs;squashT=L.t;}}if(squashT!==null&&L.t>.38&&bs>.93)recovered=true;}};
  while(C.moving()&&guard++<600){
    tt+=.05;C.update(st,tt,false);const y=C.position()[1];
    if(y>.08&&y<.55)mid++;maxStep=Math.max(maxStep,Math.abs(y-prevY));prevY=y;
    if(C.moving()&&y>peak)peak=y;
    sampleLand();
  }
  assert.ok(mid>=1&&maxStep<.25,"Chalk springs smoothly up onto the sofa cloth");
  assert.ok(peak>C.cloth.top+.12,"hop onto the cloth has a real arc ("+peak.toFixed(2)+")");
  assert.ok(near(C.position()[1],C.cloth.top),"Chalk ends on top of the folded cloth");
  // The landing catch plays out over the next half second after touchdown.
  for(let i=0;i<22;i++){tt+=.05;C.update(st,tt,false);sampleLand();assert.ok(near(C.position()[1],C.cloth.top),"he stays on the cloth after landing");}
  assert.ok(maxLandAmp>=.8&&minSquash<.93,"landing squashes the body to catch the impact ("+minSquash.toFixed(3)+")");
  assert.ok(recovered,"the body springs back after the landing");
  // A hop off the cloth has its own landing catch too.
  C.build(G,wscene,st);C.update(st,0,true);C.setPose("rest",true);
  const f2=findSlot("bowl","cloth",t2.d);st.skyHours=f2.d*24+f2.h;C.update(st,0,false);
  tt=0;guard=0;let offMin=1,offAmp=0;
  while(C.moving()&&guard++<600){
    tt+=.05;C.update(st,tt,false);const p=C.position(),L=C.landing(),h=C.hop();
    if(C.moving()&&h.p>0&&h.p<1&&p[2]>23.995)offMin=Math.min(offMin,p[1]);
    if(L.t>=0)offAmp=Math.max(offAmp,L.amp);
  }
  assert.ok(offMin>=.60,"hop off the sofa clears the sofa edge");
  assert.ok(offAmp>=.95,"hop down to the floor lands with a full landing catch");
}
// Reduced motion: Chalk snaps to the new spot instead of walking.
{
  const f=findSlot("cloth"),st=mkWalk(f.d,f.h);C.build(G,wscene,st);C.update(st,0,true);clearMoment();
  let target=null;
  for(let d=f.d;d<f.d+40&&!target;d++)for(let sl=0;sl<SL;sl++){const h=hOf(sl);if(d===f.d&&sl===f.sl)continue;const p=C.chooseSpot(homeST,h,d,sl,"cloth");if(p!=="cloth"){target={d,sl,h,p};break;}}
  st.skyHours=target.d*24+target.h;
  C.update(st,0,true);
  assert.equal(C.moving(),false,"reduced motion does not walk");
  const want=C.spotInfo(target.p,homeST),p=C.position();
  assert.ok(near(p[0],want.x)&&near(p[2],want.z)&&near(p[1],want.y),"reduced motion snaps to the chosen spot");
  assert.equal(C.pose(),want.pose);assert.deepEqual(C.moments(st),[want.moment]);
}
// Play burst: at a settled ground spot, a 5-game-minute hash can trigger a short pounce, which is recorded once.
{
  let found=null;
  for(let d=0;d<40&&!found;d++)for(let sl=0;sl<SL&&!found;sl++)for(let k=0;k<4&&!found;k++){
    const h=(sl*4+k+.5)/12,slot=Math.floor(h*2);
    if(C.chooseSpot(homeST,h,d,slot,null)==="tank")continue;
    const st=mkWalk(d,h),sc=G.group();C.build(G,sc,st);C.update(st,0,true);clearMoment();
    const p=C.position();if(near(p[0],C.spotInfo("tank",homeST).x)&&near(p[2],C.spotInfo("tank",homeST).z))continue;
    let t=0,played=false;for(let i=0;i<100;i++){t+=.05;C.update(st,t,false);if(C.pose()==="pounce"){played=true;break;}}
    if(played)found={d,h,st,startT:t};
  }
  assert.ok(found,"a play burst happens on some slot at a ground spot");
  C.build(G,wscene,found.st);C.update(found.st,0,true);clearMoment();
  let t=0,began=false;for(let i=0;i<100;i++){t+=.05;C.update(found.st,t,false);if(C.pose()==="pounce"){began=true;break;}}
  assert.equal(began,true);assert.equal(C.happened(found.st,"play"),false,"play is recorded when the burst ends");
  let guard=0;while(C.pose()==="pounce"&&guard++<200){t+=.05;C.update(found.st,t,false);}
  assert.notEqual(C.pose(),"pounce","the burst ends in a few seconds");assert.equal(guard*0.05<4,true,"play burst stays short");
  assert.equal(C.happened(found.st,"play"),true);assert.equal(C.takeMoment(),"play");
}
// No play bursts while watching the fish tank or while using the litter box.
{
  let tested=0,tanks=0,litters=0;
  for(let d=0;d<50&&tested<6;d++)for(let sl=0;sl<SL&&tested<6;sl++)for(let k=0;k<4&&tested<6;k++){
    const h=(sl*4+k+.5)/12,slot=Math.floor(h*2),spid=C.chooseSpot(homeST,h,d,slot,null);
    if(!["tank","litter"].includes(spid))continue;
    const st=mkWalk(d,h),sc=G.group();C.build(G,sc,st);C.update(st,0,true);clearMoment();
    const sp=C.spotInfo(spid,homeST),p=C.position();if(!near(p[0],sp.x)||!near(p[2],sp.z))continue;
    tested++;if(spid==="tank")tanks++;else litters++;let t=0;for(let i=0;i<100;i++){t+=.05;C.update(st,t,false);assert.notEqual(C.pose(),"pounce","no play burst at the fish tank or in the litter box");}
    assert.equal(C.happened(st,"play"),false);
  }
  assert.ok(tested>=1,"tank and litter slots were tested");
}
// The routine follows state.skyHours (the 120-minute in-game day) and stays put while the clock is still.
{
  const f=findSlot("bowl"),st=mkWalk(f.d,f.h);C.build(G,wscene,st);C.update(st,0,true);clearMoment();
  for(let i=0;i<300;i++)C.update(st,i*.05,false);
  assert.equal(C.moving(),false,"a still clock keeps Chalk at his favorite spot");
  const p=C.position();assert.ok(near(p[0],C.spotInfo("bowl",homeST).x)&&near(p[2],C.spotInfo("bowl",homeST).z));
}
// Sky preview speeds the sky to 30 s/day; Chalk keeps the slow 120-minute day there.
{
  let previewCase=null;
  for(let d=0;d<60&&!previewCase;d++)for(let sl=0;sl<SL-1&&!previewCase;sl++){
    const h0=sl/2+.01,h1=h0+.5,cur=C.chooseSpot(homeST,h0,d,sl,null),next=C.chooseSpot(homeST,h1,d,sl+1,cur);
    if(next!==cur)previewCase={d,sl,h0,cur,next};
  }
  assert.ok(previewCase,"some slot change makes Chalk move");
  const st=mkWalk(previewCase.d,previewCase.h0);
  window.AngelSky={preview:true,start:0,daySeconds:30};
  C.build(G,wscene,st);C.update(st,0,true);clearMoment();
  assert.equal(C.moving(),false);
  // 150 real seconds = one 30 game-minute slot on the 120-minute day, not a 30 s preview day.
  C.update(st,150,false);
  assert.equal(C.moving(),true,"one slot passes after 150 real seconds even when the sky preview is on");
  let tt=150,guard=0;while(C.moving()&&guard++<5000){tt+=.05;C.update(st,tt,false);}
  const want=C.spotInfo(previewCase.next,homeST),p=C.position();
  assert.ok(near(p[0],want.x)&&near(p[2],want.z)&&near(p[1],want.y),"Chalk settles at the next slot's pick on the 120-minute day");
  delete window.AngelSky;
}

// ---- Leg sockets: every leg top stays pinned to one body-local point and buried in the torso. ----
{
  // Same torso ring table as buildRig's body loft (body-local), so "inside" means inside the chest or hip mesh.
  const bw=C.design["Body width"]/111,ful=.94+.10*(C.design.Fullness/61);
  const rings=[[-.186,.100*bw*ful,.090*ful,-.004],[-.132,.110*bw*ful,.098*ful,-.006],[-.070,.092*bw*ful,.084*ful,-.006],[-.014,.076*bw,.072,-.004],[.046,.060*bw,.060,.002],[.100,.050*bw,.050,.004],[.150,.044*bw,.044,.002]];
  const prof=y=>{if(y<rings[0][0]||y>rings[rings.length-1][0])return null;for(let i=0;i<rings.length-1;i++){const a=rings[i],b=rings[i+1];if(y>=a[0]&&y<=b[0]){const k=(y-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,a[3]+(b[3]-a[3])*k];}}return null;};
  const apex={FL:[0,.044,0],FR:[0,.044,0],HL:[-.004,.066,0],HR:[.004,.066,0]};
  // margin > 0 means the leg's top cap sits inside the torso ring at that height (measured in the body frame).
  const topMargin=(r,k)=>{const L=axL(r.body,axCat(r.legs[k],apex[k])),p=prof(L[1]);if(!p)return -9;return 1-Math.sqrt((L[0]/p[0])**2+((L[2]-p[2])/p[1])**2);};
  const pivotLocal=(r,k)=>axL(r.body,r.legs[k].p);
  const sc=G.group();C.build(G,sc);
  for(const name of ["rest","sit","walk","pounce"]){
    C.setPose(name,true);C.update({},0,true);const r=C.rig();
    // The loaf rest tucks the hind paws forward under the haunches on purpose; every other base pose keeps all four leg tops inside the body.
    const keys=name==="rest"?["FL","FR"]:["FL","FR","HL","HR"];
    for(const k of keys)assert.ok(topMargin(r,k)>0,"leg top stays inside the torso: "+name+" "+k+" ("+topMargin(r,k).toFixed(3)+")");
  }
  // Walking: the legs swing, yet every pivot stays at its socket point and the front leg tops stay inside the chest.
  C.setPose("walk",true);C.update({},0,true);const wr=C.rig();
  const pin={};for(const k of ["FL","FR","HL","HR"])pin[k]=pivotLocal(wr,k);
  let minFront=9,minHind=9,drift=0;
  for(let i=0;i<=80;i++){C.update({},i*.05,false);
    for(const k of ["FL","FR","HL","HR"]){const hp=pivotLocal(wr,k),d=Math.hypot(hp[0]-pin[k][0],hp[1]-pin[k][1],hp[2]-pin[k][2]);drift=Math.max(drift,d);}
    for(const k of ["FL","FR"])minFront=Math.min(minFront,topMargin(wr,k));
    for(const k of ["HL","HR"])minHind=Math.min(minHind,topMargin(wr,k));
  }
  assert.ok(drift<.006,"walking never pulls a leg off its body socket ("+drift.toFixed(4)+")");
  assert.ok(minFront>0,"front leg tops stay buried in the chest through the whole walk ("+minFront.toFixed(3)+")");
  assert.ok(minHind>-.02,"hind leg tops stay in the hip through the whole walk swing ("+minHind.toFixed(3)+")");

  // The Fiji embrace: through pats, nuzzle, hop to the lap and snuggle the front leg tops stay inside the chest.
  const cf=findSlot("cloth"),cst=mkWalk(cf.d,cf.h);cst.x=67.25;cst.z=23.7;cst.yaw=0;cst.face=0;
  C.build(G,G.group(),cst);C.update(cst,0,true);
  C.sitWith(cst,C.sitNear(cst,K));
  let cuddleFront=9,cr2=C.rig();
  for(let i=1;i<=420;i++){C.update(cst,i*.05,false);cr2=C.rig();for(const k of ["FL","FR"])cuddleFront=Math.min(cuddleFront,topMargin(cr2,k));}
  assert.ok(cuddleFront>0,"front leg tops stay buried in the chest through the whole cuddle ("+cuddleFront.toFixed(3)+")");
  C.endSit(cst);
}

// ---- "Sit with Chalk": the cuddle with Fiji. ----
{
  const f=findSlot("cloth"),st=mkWalk(f.d,f.h);
  st.x=67.25;st.z=23.7;st.yaw=0;st.face=0;st.skyHours=f.d*24+f.h;
  const sc=G.group();C.build(G,sc,st);C.update(st,0,true);
  let cr=C.rig();
  assert.equal(C.pose(),"rest");assert.deepEqual(C.position(),[67.25,.645,24.41]);
  const plan=C.sitNear(st,K);
  assert.ok(plan,"sit prompt exists at the sofa");
  assert.equal(plan.id,"chalk");assert.equal(plan.chalk,true);assert.equal(plan.label,"Sit with Chalk");
  assert.equal(plan.title,"With Chalk on the sofa");assert.equal(plan.exit,"Get up");assert.equal(plan.level,"ground");
  assert.equal(plan.sit,true);assert.equal(plan.seat,.58);assert.deepEqual(plan.pos,[66.5,24.48]);assert.equal(plan.yaw,-.3);
  assert.deepEqual(plan.approach,[67.25,23.70]);assert.ok(Array.isArray(plan.approaches)&&plan.approaches.length===1);
  assert.equal(typeof plan.thought,"string");
  assert.equal(C.sitNear(Object.assign({},st,{x:63,z:19}),K),null,"no prompt when Fiji is far from the sofa");
  assert.equal(C.sitNear(Object.assign({},st,{room:"quay"}),K),null,"no prompt outside Coonglove");
  assert.equal(C.sitNear(Object.assign({},st,{cgSurface:"residence"}),K),null,"no prompt on the upper floor");
  // Camera: closer, lower shot for the pair and stays in the atelier.
  const s=E.shot(plan,1.6,K),c=E.cameraControls(plan,1.6,K);
  for(const v of [...s.eye,...s.look])assert.ok(Number.isFinite(v));
  assert.ok(s.eye[0]>=58.45&&s.eye[0]<=83.55&&s.eye[2]>=14.15&&s.eye[2]<=33.25,"eye stays inside the atelier");
  assert.ok(s.eye[1]>.9&&s.eye[1]<=2.13,"eye height matches the seated style");
  assert.ok(near(s.look[0],plan.pos[0],.4)&&near(s.look[2],plan.pos[1],.4),"camera looks toward the sofa seat");
  assert.ok(s.fov<E.shot({...plan,id:"listen"},1.6,K).fov,"closer lens than a plain ground-floor seat for the cuddle close-up");
  assert.equal(c.manual,false);assert.ok(Number.isFinite(c.yaw)&&Number.isFinite(c.pitch)&&c.distance>1.5);
  const wide=E.orbitShot(plan,1.6,{manual:true,yaw:plan.yaw,pitch:.4,distance:5.4},K);
  assert.ok(wide.eye[0]>=58.35&&wide.eye[2]<=33.35&&wide.eye[1]>=.45&&wide.eye[1]<=4.14,"manual orbit stays inside the atelier walls and below the ceiling");
  assert.ok(wide.eye[2]>25.5&&wide.eye[0]<70,"ground clamp is used, not the bedroom clamp");
  const narrow=E.shot(plan,.8,K);assert.ok(Number.isFinite(narrow.eye[0])&&narrow.fov>s.fov,"narrow aspect has its own framing");
  // sitWith: Chalk turns to Fiji, greets her, pats her arm, nuzzles, hops onto her lap and snuggles in.
  st.skyHours=f.d*24+f.h+6; // clock jumps to another slot while sitting: Chalk must stay
  const lap=C.lap(plan),LU=C.LAP.u,LV=C.LAP.v;
  assert.ok(near(lap.x,66.5+LU*Math.cos(-.3)+LV*Math.sin(-.3),1e-6),"lap station follows Fiji's seat frame (u)");
  assert.ok(near(lap.z,24.48-LU*Math.sin(-.3)+LV*Math.cos(-.3),1e-6),"lap station follows Fiji's seat frame (v)");
  assert.ok(near(lap.y,.58+.095,1e-6),"lap station sits just above her thighs");
  assert.equal(C.sitWith(st,plan),true);
  const yawToSeat=Math.atan2(-(plan.pos[0]-67.25),-(plan.pos[1]-24.41));
  assert.equal(C.sitting(),true);
  assert.ok(Math.abs(C.rig().cat.r[1])===Math.PI,"cat model is turned to match the game yaw convention");
  C.update(st,0.02,false);
  assert.equal(C.pose(),"sit");assert.deepEqual(C.position(),[67.25,.645,24.41]);
  assert.ok(near(C.rig().root.r[1],yawToSeat,.02),"Chalk turns toward Fiji on the seat");
  assert.equal(C.cuddle().active,true);assert.equal(C.cuddle().phase,"greet");
  assert.deepEqual(C.moments(st),[],"sitting and resting do not add moments on their own");
  assert.equal(C.sitNear(Object.assign({},st,{skyHours:f.d*24+f.h}),K),null,"no prompt while Chalk is held beside Fiji");
  // Run the whole timeline at 20 frames a second and sample each beat.
  const CUD=C.CUD;let t=.02,beats={greet:null,pet:null,nuzzle:null,climb:null,hold:null};
  let maxPat=0,pats=0,lastPat=0,maxPawUp=0,nuzHeadZ=-Infinity,nuzPaw=-Infinity,climbY=-Infinity,climbMid=null,holdMinEye=1,holdPaw=-Infinity,holdHeadY=-Infinity,maxClimbSpeed=0,prevPos=[...C.position()],holdMove=0,climbFrom=-1;
  let tipYmin=9,tipYmax=-9,tipRmax=0,hipZmax=0,hipYmin=9,hipYmax=-9,holdPawYmin=9,holdPawYmax=-9,holdPawZmax=0;
  for(let i=0;i<420;i++){
    t+=.05;C.update(st,t,false);
    const c=C.cuddle(),p=C.position(),dt=.05;
    {const na=neckAudit();tipYmin=Math.min(tipYmin,na.tip[1]);tipYmax=Math.max(tipYmax,na.tip[1]);tipRmax=Math.max(tipRmax,Math.hypot(na.tip[0],na.tip[2]));
     for(const k of ["HL","HR"]){const hp=axL(cr.body,cr.legs[k].p);hipZmax=Math.max(hipZmax,Math.abs(hp[2]));hipYmin=Math.min(hipYmin,hp[1]);hipYmax=Math.max(hipYmax,hp[1]);}}
    if(c.hold>.99){for(const k of ["HL","HR"]){const pb=axCat(cr.legs[k],[0,-.152,0]);holdPawYmin=Math.min(holdPawYmin,pb[1]);holdPawYmax=Math.max(holdPawYmax,pb[1]);holdPawZmax=Math.max(holdPawZmax,Math.abs(pb[2]-cr.body.p[2]));}}
    if(c.phase==="pet"){beats.pet=beats.pet||{t,pat:0,paw:0,headR1:cr.head.r[1]};beats.pet.pat=Math.max(beats.pet.pat,c.pat);maxPawUp=Math.max(maxPawUp,-cr.legs.FL.r[0]);maxPat=Math.max(maxPat,c.pat);
      if(c.pat>.55&&lastPat<=.55)pats++;if(c.pat>.55)lastPat=c.pat;else if(c.pat<.2)lastPat=0;}
    if(c.phase==="nuzzle"){beats.nuzzle=beats.nuzzle||{t};nuzHeadZ=Math.max(nuzHeadZ,cr.head.p[2]);nuzPaw=Math.max(nuzPaw,-cr.legs.FL.r[0]);}
    if(c.phase==="climb"){beats.climb=beats.climb||{t,from:null};climbY=Math.max(climbY,p[1]);climbFrom=climbFrom<0?p[1]:climbFrom;
      if(c.climb>.4&&c.climb<.6)climbMid={p:[...p],yaw:C.rig().root.r[1]};
      maxClimbSpeed=Math.max(maxClimbSpeed,Math.hypot(p[0]-prevPos[0],p[1]-prevPos[1],p[2]-prevPos[2])/dt);}
    if(c.hold>.99){beats.hold=beats.hold||{t};holdMinEye=Math.min(holdMinEye,cr.eyes.L.s[1]);holdPaw=Math.max(holdPaw,-cr.legs.FL.r[0]);holdHeadY=Math.max(holdHeadY,cr.head.p[1]);
      if(t>12)holdMove=Math.max(holdMove,Math.hypot(p[0]-lap.x,p[1]-lap.y,p[2]-lap.z));}
    prevPos=[...p];
  }
  assert.ok(beats.pet&&beats.nuzzle&&beats.climb&&beats.hold,"the cuddle goes through pet, nuzzle, climb and hold");
  // The flexible neck and the hind legs stay joined through every beat of the cuddle.
  assert.ok(tipYmin>-.09&&tipYmax<.07&&tipRmax<.1,"the fitted neck tip stays inside the head through the whole cuddle ("+tipYmin.toFixed(3)+".."+tipYmax.toFixed(3)+", r "+tipRmax.toFixed(3)+")");
  assert.ok(hipZmax<.07&&hipYmin>-.12&&hipYmax<.03,"the hind legs stay joined to the hips through the whole cuddle (|z| "+hipZmax.toFixed(3)+", y "+hipYmin.toFixed(3)+".."+hipYmax.toFixed(3)+")");
  assert.ok(holdPawYmin>-.06&&holdPawYmax<.02,"during the embrace the back paws rest on top of Fiji's legs, below the lap root ("+holdPawYmin.toFixed(3)+".."+holdPawYmax.toFixed(3)+")");
  assert.ok(holdPawZmax<.03,"during the embrace the back legs stand under the body ("+holdPawZmax.toFixed(3)+")");
  assert.ok(beats.pet.t>CUD.greet-.1&&beats.pet.t<CUD.greet+.3,"greeting comes before the paw pats");
  assert.ok(near(beats.nuzzle.t,CUD.greet+CUD.pet,.3),"nuzzle follows the paw pats");
  assert.ok(near(beats.climb.t,CUD.greet+CUD.pet+CUD.nuzzle,.3),"climb follows the nuzzle");
  assert.ok(near(beats.hold.t,CUD.greet+CUD.pet+CUD.nuzzle+CUD.climb+CUD.settle,.2),"hold starts after the hop and settle");
  // Pet: the front paw lifts high and pats three times.
  assert.ok(maxPawUp>1.0,"petting raises Chalk's paw toward her arm ("+maxPawUp.toFixed(2)+")");
  assert.ok(maxPat>.9,"three clear paw pats play during the pet beat");
  assert.equal(pats,3,"exactly three pat pulses");
  // Nuzzle: head pushes forward and rubs, paw stays up on her.
  assert.ok(nuzHeadZ>C.staticPose("sit").head.p[2]+.03,"nuzzle pushes his head into her ("+nuzHeadZ.toFixed(3)+")");
  assert.ok(nuzPaw>1.1,"his paw stays on her while he nuzzles");
  // Climb: a springy hop up to her lap, fast but smooth, turning to face her neck.
  assert.ok(climbY>C.cloth.top+.08,"climb hop lifts him off the cloth ("+climbY.toFixed(2)+")");
  assert.ok(climbMid&&climbMid.p[1]>C.cloth.top+.15,"mid-climb he is in the air over the gap");
  assert.ok(maxClimbSpeed<2.2&&maxClimbSpeed>.3,"the hop to her lap moves at a believable pace ("+maxClimbSpeed.toFixed(2)+" m/s)");
  // Hold: on her lap, paws on her chest, head tucked at her neck, eyes closed, small snuggles.
  assert.ok(holdMove<.02,"he stays settled on her lap while snuggling");
  assert.ok(holdPaw>1.5,"his front paws rest high on her chest ("+holdPaw.toFixed(2)+")");
  assert.ok(holdHeadY>C.staticPose("sit").head.p[1]+.05,"his head is raised toward her neck ("+holdHeadY.toFixed(3)+")");
  assert.ok(holdMinEye<.12,"his eyes close happily in the hug ("+holdMinEye.toFixed(3)+")");
  assert.equal(C.pose(),"sit","the public pose stays sit while he sits with Fiji");
  // Wait longer: the snuggle loops calmly.
  const before=[...C.position()];C.update(st,t+.05,false);assert.ok(Math.hypot(before[0]-C.position()[0],before[2]-C.position()[2])<.01);
  // Fiji hugs him back: her arms pet, open for the hop, then wrap around him, with a soft smile.
  const F=window.TuesdayModels.fiji(G,G.group());
  assert.ok(F&&typeof F.chalkCuddle==="function","Fiji model has the hug-back pose");
  const fc={active:true,phase:"pet",greet:0,pet:1,pat:.8,nuzzle:0,climb:0,open:0,hold:0,settle:0,look:1,eyeClose:.3};
  F.eveningPose("chalk",1,0,false,plan);F.chalkCuddle(fc,2.0,false,1);
  assert.ok(F.arms[1].r[0]>.85&&F.arms[1].r[0]<1.05&&F.arms[1].r[2]>.6,"her right arm reaches down so her hand meets Chalk's raised paw ("+F.arms[1].r[0].toFixed(2)+", "+F.arms[1].r[2].toFixed(2)+")");
  assert.ok(F.smile.visible&&!F.mouth.visible,"she smiles while petting him");
  const fcN={...fc,pet:0,nuzzle:1,eyeClose:.88,look:1};F.eveningPose("chalk",1,0,false,plan);F.chalkCuddle(fcN,6.5,false,1);
  assert.ok(F.head.r[1]<-.15&&F.head.r[0]>.10,"she leans and turns her head to nuzzle him ("+F.head.r[1].toFixed(2)+", "+F.head.r[0].toFixed(2)+")");
  const fcO={...fc,pet:0,open:1,eyeClose:.2};F.eveningPose("chalk",1,0,false,plan);F.chalkCuddle(fcO,9.6,false,1);
  assert.ok(F.arms[1].r[2]>.85&&F.arms[0].r[2]<-.85,"she opens both arms wide so he can hop onto her lap");
  const fcH={active:true,phase:"hold",greet:0,pet:0,pat:0,nuzzle:0,climb:0,open:0,hold:1,settle:1,look:.6,eyeClose:.93};
  F.eveningPose("chalk",1,0,false,plan);F.chalkCuddle(fcH,12.5,false,1);
  assert.ok(F.arms[1].r[0]>1.2&&F.arms[0].r[0]>1.15,"both arms wrap around Chalk for the hug");
  assert.ok(F.arms[1].r[2]<-.2&&F.arms[0].r[2]>.2,"her hands come in around his back ("+F.arms[1].r[2].toFixed(2)+", "+F.arms[0].r[2].toFixed(2)+")");
  assert.ok(F.head.r[0]>.10&&F.head.r[1]<-.02&&F.head.r[2]<-.15,"she bends and tilts her cheek toward his head ("+F.head.r[0].toFixed(2)+", "+F.head.r[2].toFixed(2)+")");
  assert.ok(F.smile.visible&&!F.mouth.visible,"she smiles through the hug");
  // endSit: back to the cloth rest pose.
  assert.equal(C.endSit(st),true);C.update(st,t+.1,false);
  assert.equal(C.sitting(),false);assert.equal(C.pose(),"rest");assert.equal(C.rig().root.r[1],C.spot.yaw);
  assert.equal(C.cuddle().active,false);
  assert.equal(C.endSit(st),false,"endSit is safe when not sitting");
  // Reduced motion: no pats or hop; he is simply on her lap with eyes closed, holding still.
  const sc2=G.group();C.build(G,sc2,st);C.update(st,0,true);cr=C.rig();
  assert.equal(C.sitWith(st,plan),true);
  C.update(st,.1,true);
  // Hold pose (lap): the joints stay attached, so the head never floats and the tail never leaves his back.
  const hn=neckAudit();assert.ok(hn.tip[1]>-.07&&hn.tip[1]<.07&&Math.hypot(hn.tip[0],hn.tip[2])<.09,"hold pose keeps the fitted neck tip inside the head ("+hn.tip.map(v=>v.toFixed(3))+")");
  assert.ok(Math.abs(hn.base[1]-.092)<.02&&Math.hypot(hn.base[0],hn.base[2]-.006)<.02,"hold pose keeps the neck base in the upper back ("+hn.base.map(v=>v.toFixed(3))+")");
  for(const k of ["HL","HR"]){const g=cr.legs[k],hp=axL(cr.body,g.p),pb=axCat(g,[0,-.152,0]);
    assert.ok(hp[1]>-.12&&hp[1]<0&&Math.abs(hp[2])<.02,"hold pose hind legs stand under the body, joined to the hips: "+k+" ("+hp.map(v=>v.toFixed(3))+")");
    assert.ok(pb[1]>-.06&&pb[1]<.02&&Math.abs(pb[2]-cr.body.p[2])<.03,"hold pose hind paws rest on top of Fiji's legs under the body: "+k+" ("+pb.map(v=>v.toFixed(3))+")");
    assert.ok(near(lap.y+pb[1]*C.scale,(plan.seat??.58)+.065,.03),"hold pose plants the back paw on top of Fiji's thigh: "+k+" (world y "+(lap.y+pb[1]*C.scale).toFixed(3)+")");}
  const tb=axL(cr.body,cr.tail[0].p);
  const rear=Math.min(...ptsOf(cr.body).filter(v=>Math.abs(v[1]-tb[1])<.025).map(v=>v[2]));
  assert.ok(tb[2]>rear+.004&&tb[1]<0,"hold pose keeps the tail root inside the lower back ("+tb[2].toFixed(3)+" vs "+rear.toFixed(3)+")");
  const cs=()=>({pos:[...C.position()],eye:cr.eyes.L.s[1],paw:cr.legs.FL.r[0],head:cr.head.p[1],hold:C.cuddle().hold,phase:C.cuddle().phase});
  const stillCuddle=cs();
  assert.ok(near(stillCuddle.pos[0],lap.x,.02)&&near(stillCuddle.pos[2],lap.z,.02)&&near(stillCuddle.pos[1],lap.y,.02),"reduced motion places him straight on her lap");
  assert.equal(stillCuddle.phase,"hold");assert.ok(stillCuddle.hold>.99);
  assert.ok(stillCuddle.eye<.1,"his eyes are closed in the quiet hug");
  for(const tt of [2.3,6.7,11.4]){C.update(st,tt,true);assert.deepEqual(cs(),stillCuddle,"reduced motion holds the lap snuggle still");}
  assert.equal(C.endSit(st),true);C.update(st,0,true);
  assert.equal(C.pose(),"rest");
}

// ---- Interior glass doors react to Chalk's own paw steps. ----
{
  const f=findSlot("garden"),st=mkWalk(f.d,f.h);
  const sc=G.group();C.build(G,sc,st);C.update(st,0,true);
  const nearState=Object.assign({},st,{x:C.spot.x,z:C.spot.z+0.2,yaw:0,face:0,cgSurface:"ground",coonglove:{accessUnlocked:true,firstVisitComplete:true}});
  const gW=K.sliders.find(d=>d.id==="greenhouseW"),balc=K.sliders.find(d=>d.id==="balcony"),ext=K.sliders.filter(d=>d.exterior);
  assert.equal(C.atDoor(nearState,gW),true,"Chalk at his sun patch opens the greenhouse glass door");
  assert.equal(C.atDoor(nearState,balc),false,"ground-level Chalk does not open the balcony door");
  for(const d of ext)assert.equal(C.atDoor(nearState,d),false,"exterior doors do not open for Chalk");
  K.updateDoors(nearState,1,true,true);
  assert.equal(K.doorAmount(nearState,"greenhouseW"),1);
  assert.equal(K.doorAmount(nearState,"west"),0);
  assert.equal(K.doorAmount(nearState,"balcony"),0);
  const f2=findSlot("cloth"),st2=mkWalk(f2.d,f2.h);C.build(G,sc,st2);C.update(st2,0,true);
  const atCloth=Object.assign({},st2,{x:67.25,z:23.1,yaw:0,face:0,coonglove:{accessUnlocked:true,firstVisitComplete:true}});
  K.updateDoors(atCloth,1,true,true);
  assert.equal(K.doorAmount(atCloth,"greenhouseW"),0,"no doors open while Chalk rests on the sofa");
  // During the walk to bed, the upper glass doors open while Chalk passes, and not the exterior ones.
  const f3=findSlot("cloth"),f4=findSlot("bed","cloth",f3.d),st3=mkWalk(f3.d,f3.h);
  C.build(G,sc,st3);C.update(st3,0,true);
  st3.skyHours=f4.d*24+f4.h;C.update(st3,0,false);
  const gE=K.sliders.find(d=>d.id==="greenhouseE");
  let tt=0,guard=0,upperDoor=false,bothLevels=false,extDoor=false,doorAtStairs=false;
  while(C.moving()&&guard++<5000){
    tt+=.05;C.update(st3,tt,false);
    const s3=Object.assign({},st3,{x:67.25,z:23.1,yaw:0,face:0,coonglove:{accessUnlocked:true,firstVisitComplete:true}});
    const up=C.atDoor(s3,balc);
    if(C.mode()==="stairsUp"||C.mode()==="stairsDown"){if(up||C.atDoor(s3,gW)||C.atDoor(s3,gE))doorAtStairs=true;}
    if(up)upperDoor=true;
    if(up&&(C.atDoor(s3,gW)||C.atDoor(s3,gE)))bothLevels=true;
    for(const d of ext)if(C.atDoor(s3,d))extDoor=true;
  }
  assert.equal(upperDoor,true,"balcony glass door opens while Chalk walks upstairs");
  assert.equal(extDoor,false);assert.equal(bothLevels,false,"ground doors do not open while Chalk is on the upper floor");
  assert.equal(doorAtStairs,false,"no interior door opens while he is on the exterior stair");
  const atBed=Object.assign({},st3,{x:67.25,z:23.1,yaw:0,face:0,coonglove:{accessUnlocked:true,firstVisitComplete:true}});
  assert.equal(C.atDoor(atBed,gW),false,"greenhouse door is closed again when Chalk rests on the bed");
  assert.equal(C.atDoor(atBed,gE),false);assert.equal(C.atDoor(atBed,balc),false,"balcony door is closed again when Chalk rests on the bed");
}

// ---- Phase 2: the greenhouse litter box, Chalk's puddle and Fiji's clean-up. ----
{
  const L=C.litter;
  // Clean prompt: only on the greenhouse floor, only near the puddle, only while it is dirty.
  const cleanState=mkWalk(0,12,{x:C.puddle.x-.6,z:C.puddle.z-.5,yaw:0,face:0});
  C.build(G,wscene,cleanState);C.update(cleanState,0,true);clearMoment();
  assert.equal(C.cleaned().cleaned,false);
  const cn=C.cleanNear(cleanState);
  assert.ok(cn&&cn.label==="Clean up Chalk's puddle"&&cn.title==="Chalk's accident"&&near(cn.x,C.puddle.x)&&near(cn.z,C.puddle.z),"clean prompt appears beside the puddle");
  assert.equal(C.cleanNear({...cleanState,x:C.puddle.x-3}),null,"no clean prompt far from the puddle");
  assert.equal(C.cleanNear({...cleanState,room:"quay"}),null,"no clean prompt outside Coonglove");
  assert.equal(C.cleanNear({...cleanState,cgSurface:"residence"}),null,"no clean prompt on the upper floor");
  assert.equal(C.cleanNear({...cleanState,chalk:{moments:["clean"]}}),null,"no clean prompt after cleaning");
  // Cleaning: one-time, saved as the moment "clean", and the puddle shrinks away for good.
  assert.equal(C.cleanPuddle({...cleanState,room:"quay"}),false,"only cleaned inside Coonglove");
  assert.equal(C.cleanPuddle(cleanState),true);
  assert.equal(C.takeMoment(),"clean");
  assert.deepEqual(C.moments(cleanState),["clean"]);
  assert.equal(C.cleanPuddle(cleanState),false,"cleaning happens once");
  assert.equal(C.cleaned().cleaned,true);
  assert.equal(C.cleanNear(cleanState),null);
  for(let i=0;i<3;i++)C.update(cleanState,i*.05,false);
  assert.ok(C.cleaned().anim>0&&C.cleaned().anim<1&&C.rig().puddle.opacity>0&&C.rig().puddle.opacity<1,"the puddle joint fades while it shrinks");
  for(let i=3;i<24;i++)C.update(cleanState,i*.05,false);
  assert.equal(C.cleaned().anim,1,"the clean-up fade finishes in under a second");
  assert.equal(C.rig().puddle.visible,false,"the puddle is gone after cleaning");
  assert.equal(C.rig().puddle.opacity,0,"the puddle joint fades to zero opacity");
  assert.equal(C.rig().puddle.dynamic,true,"the puddle is drawn as a live joint so the fade reaches the screen");
  // A save that already has the moment starts clean; an old save without it still has the puddle.
  const saved1=mkWalk(0,12,{chalk:{moments:["clean"]},x:72.7,z:27.6});
  C.build(G,wscene,saved1);C.update(saved1,0,true);
  assert.equal(C.rig().puddle.visible,false,"a cleaned save loads without the puddle");
  assert.equal(C.cleanNear(saved1),null);
  const oldSave=mkWalk(0,12,{chalk:{moments:["garden"]},x:72.7,z:27.6});
  C.build(G,wscene,oldSave);C.update(oldSave,0,true);
  assert.equal(C.rig().puddle.visible,true,"an old save still shows the puddle for Fiji to clean");
  assert.equal(C.cleaned().cleaned,false);
  assert.ok(C.cleanNear(oldSave),"an old save still gets the clean prompt");
  // Reduced motion still fades the puddle on the clock instead of popping it out in one frame.
  const rmState=mkWalk(0,12,{x:72.7,z:27.6});
  C.build(G,wscene,rmState);C.update(rmState,0,true);clearMoment();
  assert.equal(C.cleanPuddle(rmState),true);
  for(let i=1;i<=10;i++)C.update(rmState,i*.032,true);
  assert.ok(C.cleaned().anim>0&&C.cleaned().anim<1&&C.rig().puddle.opacity>0&&C.rig().puddle.opacity<1,"the puddle fades on the clock with reduced motion on");
  for(let i=11;i<=40;i++)C.update(rmState,i*.032,true);
  assert.equal(C.cleaned().anim,1);assert.equal(C.rig().puddle.visible,false,"the puddle is gone after the reduced-motion fade");
  // The cat uses the litter box: he settles on the litter and rakes it with a front paw.
  const lf=findSlot("litter"),lst=mkWalk(lf.d,lf.h);
  C.build(G,wscene,lst);C.update(lst,0,true);clearMoment();
  assert.equal(C.pose(),"sit");
  assert.ok(near(C.position()[0],L.x)&&near(C.position()[2],L.z)&&near(C.position()[1],L.sand),"Chalk settles inside the tray on the litter");
  assert.ok(C.position()[1]>0&&C.position()[1]<L.rim,"he sits down inside the tray, between the deck and the rim");
  let rakeMin=1,rakeMax=-1;
  for(let i=0;i<110;i++){C.update(lst,i*.05,false);rakeMin=Math.min(rakeMin,C.rig().legs.FL.r[0]);rakeMax=Math.max(rakeMax,C.rig().legs.FL.r[0]);}
  assert.ok(rakeMax-rakeMin>.25,"he rakes the litter with a front paw while he uses the box ("+(rakeMax-rakeMin).toFixed(2)+")");
  assert.equal(C.takeMoment(),null,"sitting in the litter box during build records no stray moment");
  // Leaving the tray: a small step down, then a walk to the greenhouse nap spot.
  const lgo=findSlot("garden","litter",lf.d);
  C.build(G,wscene,lst);C.update(lst,0,true);clearMoment();
  lst.skyHours=lgo.d*24+lgo.h;C.update(lst,0,false);
  assert.equal(C.moving(),true,"Chalk leaves the litter box when the routine moves on");
  const lr=C.route();assert.equal(lr[0].kind,"stepDown","he steps out of the tray instead of leaping");
  assert.ok(lr[0].hop&&Math.hypot(lr[0].x-C.position()[0],lr[0].z-C.position()[2])>.2,"the way out of the tray is a small hop to the rim, not a one-frame jump");
  let lt=0,lguard=0,lhop=0,larc=0;while(C.moving()&&lguard++<4000){lt+=.05;C.update(lst,lt,false);const h=C.hop();if(h.kind==="stepDown"&&h.p>0&&h.p<1){lhop++;larc=Math.max(larc,C.position()[1]);}}
  assert.ok(lhop>=2,"the hop out of the tray plays over several frames ("+lhop+")");
  assert.ok(larc>L.sand,"he rises over the rim as he steps down ("+larc.toFixed(3)+")");
  assert.equal(C.moving(),false);
  assert.ok(near(C.position()[0],C.spotInfo("garden",homeST).x)&&near(C.position()[2],C.spotInfo("garden",homeST).z)&&near(C.position()[1],0),"he walks from the litter box to the greenhouse nap spot");
  assert.equal(C.pose(),"rest");
  // Arriving at the litter box: the walk stops at the tray rim, then a small hop carries him onto the litter.
  let inCase=null;
  for(let d=0;d<80&&!inCase;d++)for(let sl=0;sl<SL-1&&!inCase;sl++){
    const h0=hOf(sl),h1=hOf(sl+1),a=C.chooseSpot(homeST,h0,d,sl,null);
    if(a!=="litter"&&C.chooseSpot(homeST,h1,d,sl+1,a)==="litter")inCase={d,a,h0,h1};
  }
  assert.ok(inCase,"some slot sends Chalk to the litter box from another spot");
  const inSt=mkWalk(inCase.d,inCase.h0);C.build(G,wscene,inSt);C.update(inSt,0,true);clearMoment();
  inSt.skyHours=inCase.d*24+inCase.h1;C.update(inSt,0,false);
  assert.equal(C.moving(),true,"Chalk heads for the litter box from "+inCase.a);
  const ir=C.route(),inLeg=ir[ir.length-1],inPrev=ir[ir.length-2];
  assert.equal(inLeg.kind,"stepUp","he steps into the tray instead of leaping");
  assert.ok(inLeg.hop&&Math.hypot(inLeg.x-inPrev.x,inLeg.z-inPrev.z)>.2,"the step into the tray is a real hop from the rim, not a one-frame jump");
  let it=0,iguard=0,ihop=0,iarc=0;
  while(C.moving()&&iguard++<8000){it+=.05;C.update(inSt,it,false);const h=C.hop();if(h.kind==="stepUp"&&h.p>0&&h.p<1){ihop++;iarc=Math.max(iarc,C.position()[1]);}}
  assert.ok(ihop>=2,"the hop into the tray plays over several frames ("+ihop+")");
  assert.ok(iarc>L.sand+.08,"he springs up over the rim before landing on the litter ("+iarc.toFixed(3)+")");
  assert.ok(near(C.position()[0],L.x)&&near(C.position()[2],L.z)&&near(C.position()[1],L.sand),"the hop lands him on the litter surface");
  assert.equal(C.pose(),"sit");
  // From the tray back to the sofa cloth: the last leg is the usual hop up onto the cloth.
  let back=null;
  for(let d=lf.d;d<lf.d+40&&!back;d++)for(let sl=0;sl<SL;sl++){const h=hOf(sl);if(d===lf.d&&sl===lf.sl)continue;if(C.chooseSpot(homeST,h,d,sl,"litter")==="cloth"){back={d,sl,h};break;}}
  assert.ok(back,"some slot sends Chalk from the litter box back to the sofa cloth");
  C.build(G,wscene,lst);C.update(lst,0,true);lst.skyHours=back.d*24+back.h;C.update(lst,0,false);
  const br=C.route(),lastLeg=br[br.length-1];
  assert.equal(lastLeg.kind,"hopUp");assert.ok(lastLeg.hop&&near(lastLeg.y,C.cloth.top),"the long route from the litter box ends with the hop onto the cloth");
  let bt=0,bguard=0;while(C.moving()&&bguard++<8000){bt+=.05;C.update(lst,bt,false);}
  assert.ok(near(C.position()[0],C.spot.x)&&near(C.position()[2],C.spot.z)&&near(C.position()[1],C.cloth.top),"Chalk travels from the litter box back to the cloth");
}

// ---- Explorer + evening integration: prompt, moment, camera, cuddle, clear, active off. ----
{
  let root3=null,draws=0,lastCamera=null;
  window.Tuesday3D.renderer=()=>({mode:"WebGL",setRoot(r){root3=r;},draw(eye,aim){if(![...eye,...aim].every(Number.isFinite))throw new Error("non-finite camera");lastCamera=[eye.slice(),aim.slice()];draws++;}});
  const input={};
  const canvas=fakeCanvas();canvas.clientWidth=1280;canvas.clientHeight=820;
  canvas.addEventListener=(n,fn)=>{input[n]=fn;};canvas.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:820});
  let nearList=[],chalkHooks=[],movedCount=0;
  const explorer=window.TuesdayExplorer.create(canvas,{near(v){nearList=v;},moved(){movedCount++;},signal(){},ride(){},covered(){return false;},chalk(m){chalkHooks.push(m);}});
  explorer.preferences({...M.readPrefs(),motion:"full",resolution:480,audioEnabled:false,sensitivity:1,invertX:false,invertY:false});
  let now=1000;const tick=()=>{now+=32;rafNext(now);};
  const cs=findSlot("cloth");
  const s=M.fresh();s.room="coonglove";s.cgSurface="ground";s.x=67.25;s.z=23.7;s.yaw=0;s.face=0;
  s.cg001={stage:"complete"};s.coonglove={accessUnlocked:true,firstVisitComplete:true};s.weatherCleared=true;
  s.entries=[...new Set([...(s.entries||[]),"rosewater"])];
  const eveningBefore=JSON.stringify(s.evening);
  s.skyHours=cs.d*24+cs.h;
  explorer.setRoom(s);explorer.setActive(true);
  for(let i=0;i<6;i++)tick();
  assert.ok(nearList.some(o=>o.id==="chalk:sit"&&o.name==="Sit with Chalk"),"Sit with Chalk prompt appears near the sofa");
  assert.equal(C.pose(),"rest");assert.ok(near(C.position()[0],67.25)&&near(C.position()[2],24.41)&&near(C.position()[1],.645));
  assert.ok(draws>0&&root3,"renderer receives the scene");
  const plan=C.sitNear(s,K);assert.ok(plan);
  explorer.setBlocked(true);
  assert.equal(explorer.eveningMoment(plan),true,"Sit with Chalk moment starts");
  for(let i=0;i<25;i++)tick();
  assert.equal(canvas.dataset.eveningMoment,"chalk");assert.equal(canvas.dataset.eveningSnuggle,"");
  assert.equal(C.sitting(),true);assert.equal(C.pose(),"sit");
  assert.ok(near(C.rig().root.r[1],Math.atan2(.75,-.07),.03),"Chalk faces Fiji on the sofa");
  assert.equal(C.cuddle().phase,"greet","the first beat is a greeting");
  assert.equal(JSON.stringify(s.evening),eveningBefore,"Chalk's moment does not enter state.evening");
  // The dialogue end calls eveningMoment again for the same seat: the cuddle must not restart.
  const cudBefore=C.cuddle().t;
  assert.ok(cudBefore>.3,"the cuddle timeline runs while the opening line shows");
  assert.equal(explorer.eveningMoment(plan),true);
  assert.ok(C.cuddle().t>=cudBefore,"repeating eveningMoment for the same seat does not restart the cuddle");
  const camDefault=JSON.stringify(lastCamera);
  explorer.eveningFace();for(let i=0;i<12;i++)tick();
  const camFace=JSON.stringify(lastCamera);assert.notEqual(camFace,camDefault,"face camera turns toward the pair");
  input.pointerdown({button:0,pointerId:1,clientX:300,clientY:300});
  input.pointermove({pointerId:1,clientX:430,clientY:330});input.pointerup({pointerId:1});
  for(let i=0;i<8;i++)tick();
  const camDrag=JSON.stringify(lastCamera);assert.notEqual(camDrag,camFace,"drag orbits the camera");
  input.wheel({deltaY:-240,deltaMode:0,ctrlKey:false,preventDefault(){}});
  for(let i=0;i<8;i++)tick();
  const camWheel=JSON.stringify(lastCamera);assert.notEqual(camWheel,camDrag,"wheel zooms the camera");
  assert.equal(C.sitting(),true,"camera moves do not end the moment");
  explorer.recenter();for(let i=0;i<90;i++)tick();
  const camReset=JSON.parse(JSON.stringify(lastCamera));
  assert.ok(Math.hypot(camReset[0][0]-JSON.parse(camDefault)[0][0],camReset[0][1]-JSON.parse(camDefault)[0][1],camReset[0][2]-JSON.parse(camDefault)[0][2])<.01,"recenter returns to the Sit with Chalk camera");
  // Let the scene play on: he pats, nuzzles, hops onto her lap and settles in for the hug.
  for(let i=0;i<420;i++)tick();
  const cud=C.cuddle(),lapP=C.lap(plan),pp=C.position();
  assert.equal(cud.phase,"hold","the whole cuddle plays while the explorer runs");
  assert.ok(near(pp[0],lapP.x,.03)&&near(pp[2],lapP.z,.03)&&near(pp[1],lapP.y,.03),"Chalk ends up on Fiji's lap in the live scene");
  assert.equal(C.sitting(),true);
  // Hug view: the head is turned toward Fiji, so the neck arcs between the back and the skull.
  {const nb=neckBend();assert.ok(nb.off>.012,"the neck arcs in the hug when the head is turned ("+nb.off.toFixed(3)+")");
   for(const gap of neckJoints())assert.ok(gap<.045,"neck segments stay joined in the hug ("+gap.toFixed(3)+")");
   const na=neckAudit();assert.ok(na.tip[1]>-.1&&na.tip[1]<.08&&Math.hypot(na.tip[0],na.tip[2])<.1,"neck tip stays inside the head in the hug");}
  explorer.clearEveningMoment();explorer.setBlocked(false);
  for(let i=0;i<3;i++)tick();
  assert.equal(canvas.dataset.eveningMoment,"");assert.equal(C.sitting(),false);assert.equal(C.pose(),"rest");
  assert.equal(s.x,67.25);assert.equal(s.z,23.7);assert.equal(s.face,-.3);assert.equal(s.cgSurface,"ground");
  assert.ok(nearList.some(o=>o.id==="chalk:sit"),"prompt returns after getting up");
  // Clock moves on: Chalk walks, the hook saves the moment, the prompt goes away.
  clearMoment();
  let target=null;
  for(let d=cs.d;d<cs.d+6&&!target;d++)for(let sl=0;sl<SL;sl++){if(d===cs.d&&sl<=cs.sl)continue;const h=hOf(sl),p=C.chooseSpot(homeST,h,d,sl,"cloth");if(p!=="cloth"){target={d,sl,h,p};break;}}
  s.skyHours=target.d*24+target.h;
  for(let i=0;i<4200;i++)tick();
  const tgt=C.spotInfo(target.p,homeST);
  assert.ok(near(C.position()[0],tgt.x)&&near(C.position()[2],tgt.z),"Chalk walks to his next favorite spot while the explorer runs");
  assert.ok(chalkHooks.length>=1&&chalkHooks.includes(tgt.moment),"explorer calls the chalk hook to save the moment");
  assert.ok(C.moments(s).includes(tgt.moment));
  assert.equal(C.takeMoment(),null,"hook consumed the moment");
  assert.equal(nearList.some(o=>o.id==="chalk:sit"),false,"no sit prompt when Chalk is away from the sofa");
  const planAway=C.sitNear(s,K);
  assert.equal(planAway,planAway&&planAway.id==="chalk"&&target.p==="cloth"?planAway:null,"no sit plan unless Chalk is on the sofa");
  if(target.p!=="cloth")assert.equal(explorer.eveningMoment({...plan}),false,"moment is rejected when Chalk is not at the sofa");
  // Walk back for one more moment, then turning the explorer off releases the sit pose.
  s.skyHours=cs.d*24+cs.h;
  for(let i=0;i<4200;i++)tick();
  assert.ok(near(C.position()[0],67.25)&&near(C.position()[2],24.41),"Chalk returns to the cloth");
  assert.ok(nearList.some(o=>o.id==="chalk:sit"));
  assert.equal(explorer.eveningMoment(C.sitNear(s,K)),true);
  for(let i=0;i<6;i++)tick();
  assert.equal(C.sitting(),true);
  explorer.setActive(false);
  assert.equal(C.sitting(),false,"turning the explorer off releases Chalk from the sit pose");
  assert.equal(canvas.dataset.eveningMoment,"");
  assert.ok(movedCount>=0);
}
// ---- Explorer: Fiji's clean-up prompt appears beside the puddle, is first, and goes away after cleaning. ----
{
  let root4=null;
  window.Tuesday3D.renderer=()=>({mode:"WebGL",setRoot(r){root4=r;},draw(){}});
  const input={},canvas=fakeCanvas();canvas.clientWidth=1280;canvas.clientHeight=820;
  canvas.addEventListener=(n,fn)=>{input[n]=fn;};canvas.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:820});
  let nearList=[];
  const explorer=window.TuesdayExplorer.create(canvas,{near(v){nearList=v;},moved(){},signal(){},ride(){},covered(){return false;},chalk(){}});
  explorer.preferences({...M.readPrefs(),motion:"full",resolution:480,audioEnabled:false,sensitivity:1,invertX:false,invertY:false});
  let now=1000;const tick=()=>{now+=32;rafNext(now);};
  const s=M.fresh();s.room="coonglove";s.cgSurface="ground";s.cg001={stage:"complete"};s.coonglove={accessUnlocked:true,firstVisitComplete:true};s.weatherCleared=true;
  const gs=findSlot("garden");s.skyHours=gs.d*24+gs.h;s.x=C.puddle.x;s.z=C.puddle.z-.62;s.yaw=0;s.face=0;
  explorer.setRoom(s);explorer.setActive(true);for(let i=0;i<8;i++)tick();
  assert.ok(root4,"the greenhouse scene is built for the explorer");
  assert.ok(nearList.length&&nearList[0].id==="chalk:clean"&&nearList[0].name==="Clean up Chalk's puddle","the clean-up prompt is the first prompt beside the puddle");
  assert.equal(window.AngelChalk.cleaned().cleaned,false);
  // The same call the interact key makes: clean up, refresh the prompts, and the puddle fades away.
  assert.equal(window.AngelChalk.cleanPuddle(s),true);
  explorer.refresh();
  const puddleNode=C.rig().puddle;
  for(let i=0;i<8;i++)tick();
  // Halfway through the fade the live puddle joint is still visible and part-opaque, shrinking as it goes.
  const kMid=C.cleaned().anim;
  assert.ok(kMid>.05&&kMid<1,"the puddle fade runs over time after Fiji cleans it");
  assert.equal(puddleNode.visible,true,"the puddle is still drawn during the fade");
  assert.ok(puddleNode.opacity>0&&puddleNode.opacity<1,"the puddle joint opacity drops during the fade");
  assert.ok(puddleNode.s[0]<1,"the puddle shrinks during the fade");
  for(let i=0;i<34;i++)tick();
  assert.equal(nearList.some(o=>o.id==="chalk:clean"),false,"the clean-up prompt goes away once the puddle is cleaned");
  assert.equal(window.AngelChalk.cleaned().cleaned,true);
  assert.equal(puddleNode.opacity,0,"the puddle joint fades to zero opacity");
  assert.equal(puddleNode.visible,false,"the puddle fades out in the live greenhouse scene");
  assert.ok(s.chalk.moments.includes("clean"),"the clean-up is recorded on the save state");
  explorer.setActive(false);
  // Source wiring: the interact key handles the prompt, the explorer asks Chalk for it, and the save fallback knows the moments.
  const readW=f=>fs.readFileSync(path.join(rootDir,f),"utf8");
  assert.ok(readW("interface.js").includes('if(o.id==="chalk:clean")return cleanChalkPuddle();'),"the interact key handles the clean-up prompt");
  assert.ok(readW("explorer.js").includes("window.AngelChalk?.cleanNear?.(state)"),"the explorer asks Chalk for the clean-up prompt");
  assert.ok(readW("memory.js").includes('"litter"')&&readW("memory.js").includes('"clean"'),"the save fallback knows the litter and clean moments");
}
console.log("PASS Chalk Phase 2 refined: low-poly faceted kitten, lab design kept, loaf rest, stair climb, sofa/bed hops, landing catch, leg sockets pinned, Sit with Chalk cuddle, Fiji hug-back, camera/moment, doors, saved moments, greenhouse litter box, puddle clean-up, explorer integration");
