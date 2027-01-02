window.TuesdayExplorer = (() => {
  "use strict";
  const G=window.Tuesday3D, D=window.TuesdayDisc, M=window.TuesdayModels, Mob=window.TuesdayMobility;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const angle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.min(1,t);
  const distance=(s,o)=>Math.hypot(s.x-o.x,s.z-o.z);
  function create(canvas,hooks) {
    const render=G.renderer(canvas), keys=new Set();
    const trailCanvas=document.getElementById("ride-trail"), trailCtx=trailCanvas?.getContext("2d");
    let state=null,prefs,active=false,blocked=false,focus=null,near=[],keyStr="",room,env,actor,ghost,animal,charm,actorShadow=null;
    let tvClose=false,seatCamera=null;let loungeLife=null,loungeSeat=null,loungeScan=0,loungeSitAt=0;let commaField=null,commaCinematic=null;let lastCGSurface=null;let residentCoast=null,sceneRoot=null,ride=null,carry=null,parkedB=null,mountUpdate=null,dockModel=null,rideReportAt=0,plushRoot=null;
    let plushNodes=new Map(),heldNode=null,hipNode=null,hipModel=null,hipMotion={},lastHipFace=0,flightRoot=null,boxModel=null,boxOpen=false,boxView=null,gesture=null,bedroomEdit=null;
    let keeper=null, cups=[],receiver=null,pressAt=-Infinity,strikeAt=-Infinity,pressure=false,captureReady=false,captureAt=0,currentFov=null,alleyManual=false,alleyWas=false;
    let argentMoment=null,keeperAct=null,keeperSugar=null,keeperViolet=0,keeperCupTurn=0;let recognition=null,eveningMoment=null;let nullo=null,nulloSeat=false,nulloQuiet=false,nulloWasNear=false,expression="focus",expressionAt=0,cinematic=null,tideAt=-Infinity,tideCamera=false,petAt=-Infinity;
    const PET_TIME=3.4;
    let forestHop=-1e6;let last=0,clock=0,eye=null,look=null,rideRoll=null,walkSpeed=0,travel=0,walkPitch=0,drag=null,frame=0,doorTime=null,doorStart=null;
    let skyMood={energy:0,kick:0,swirl:0,hue:.45,grow:1,live:false},skyPrev=null;
    const reducedQuery=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
    const reduced=()=>prefs.motion==="still"||(prefs.motion==="system"&&!!reducedQuery&&reducedQuery.matches);
    function place(root,id,x,y,z,size=1,yaw=0) {
      const obj=M.object(G,root,id);obj.p=[x,y,z];obj.s=[size,size,size];obj.r[1]=yaw;return obj;
    }
    function updatePlushPositions(rows){
      const P=window.TuesdayCoast?.plushies;if(!P)return;
      for(const [id,obj] of plushNodes){const at=P.position(id,state.plushies[id],state,rows);if(!at)continue;obj.p=[at.x,at.y,at.z];obj.r[1]=at.yaw||0;const sc=at.scale||1;obj.s=[sc,sc,sc];}
      if(boxModel&&window.Inhabiting){const at=Inhabiting.boxAt(rows);boxModel.root.p=[at.x,at.y,at.z];boxModel.root.r[1]=at.yaw||0;}
    }
    function buildPlushies(){
      if(!plushRoot||!state)return;
      plushRoot.children.length=0;plushNodes.clear();
      const P=window.TuesdayCoast?.plushies;if(!P)return;
      for(const [id,place] of Object.entries(state.plushies||{})){
        if(!(state.items||[]).includes(id))continue;
        const info=P.position(id,place,state);if(!info||info.room!==state.room)continue;
        // One world-space object per prize, independent of which floor camera is on.
        if(!window.Inhabiting&&info.surface&&info.surface!==(state.cgSurface||"ground"))continue;
        const obj=M.object(G,plushRoot,id);plushNodes.set(id,obj);
      }updatePlushPositions();
      const sn=eveningMoment?.snuggle?.id;if(sn){const node=plushNodes.get(sn);if(node)node.visible=false;}
    }
    function syncHeld(){
      if(!heldNode||!window.Inhabiting)return;
      heldNode.children.length=0;const id=Inhabiting.state(state).held;if(!id)return;
      const obj=M.object(G,heldNode,id),hs=.98*(window.TuesdayModels?.plushScale?.(id)||1);obj.p=[0,0,0];obj.s=[hs,hs,hs];obj.r[1]=Math.PI;
    }
    function buildAccessories(){
      if(!window.Inhabiting||!actor.torso)return;
      // This joint is attached to the same arm as the rendered hand, including room transitions.
      heldNode=G.group(actor.arms[0],-.032,-.455,.028);heldNode.dynamic=true;syncHeld();
      hipNode=G.group(actor.torso,.227,-.036,.098);hipNode.dynamic=true;
      G.ball(hipNode,0,0,0,.035,.038,.025,"#ebd3a7",7,4);
      const swing=G.group(hipNode,0,-.017,0);swing.dynamic=true;hipModel=swing;
      for(let i=0;i<3;i++){const link=G.group(swing,0,-.032-i*.035,0);link.r[1]=i%2*Math.PI/2;G.box(link,-.015,0,0,.012,.036,.012,"#f3d9ad");G.box(link,.015,0,0,.012,.036,.012,"#f3d9ad");G.box(link,0,.018,0,.03,.01,.012,"#f3d9ad");G.box(link,0,-.018,0,.03,.01,.012,"#f3d9ad");}
      const mote=M.object(G,swing,"charm");mote.s=[.225,.225,.225];mote.p=[0,-.252,0];mote.r[1]=Math.PI*.76;
      hipNode.visible=Inhabiting.state(state).charmEquipped;
    }
    function refreshPlushies(){if(!plushRoot)return;finishGesture();buildPlushies();syncHeld();if(hipNode)hipNode.visible=Inhabiting.state(state).charmEquipped;if(sceneRoot)render.setRoot(sceneRoot);findNear(true);}
    function showPlush(id,visible){const node=plushNodes.get(id);if(node)node.visible=visible;}
    function previewCamera(mode){
      // Roof-only cutaway; all furnishings are the actual level meshes.
      if(mode==="interior")return {eye:[82.9,10.65,16.35],look:[75.8,5.6,21.65],fov:1.38,hideActor:false};
      return {eye:[77,21.9,15.7],look:[77,4.6,20.12],fov:1.03,hideActor:false};
    }
    function bedroomPreviewStart(target){
      if(!state||state.room!=="coonglove"||state.cgSurface!=="residence"||!env.coast?.previewBedroom)return false;
      bedroomEdit={target,ctx:target?.getContext?.("2d"),rows:TuesdayCoast.domestic.current(),mode:"overview",prior:cinematic};
      cinematic=previewCamera("overview");actor.root.visible=true;env.coast.previewBedroom(bedroomEdit.rows,true);frameOnce(0,true,0);return true;
    }
    function bedroomPreview(rows,mode){
      if(!bedroomEdit)return;
      if(mode)bedroomEdit.mode=mode;
      bedroomEdit.rows=rows.map(r=>r.slice());cinematic=previewCamera(bedroomEdit.mode);
      env.coast.previewBedroom(bedroomEdit.rows,bedroomEdit.mode==="overview");updatePlushPositions(bedroomEdit.rows);frameOnce(0,true,0);
    }
    function bedroomPreviewEnd(){
      if(!bedroomEdit)return;const old=bedroomEdit;bedroomEdit=null;env.coast?.previewBedroom(null,false);updatePlushPositions();
      cinematic=old.prior;actor.root.visible=!cinematic?.hideActor;eye=null;look=null;frameOnce(0,true,0);
    }
    function copyBedroomPreview(){
      const preview=bedroomEdit||boxView;if(!preview?.ctx||!preview.target)return;
      const t=preview.target,c=preview.ctx;
      if(t.width!==canvas.width)t.width=canvas.width;if(t.height!==canvas.height)t.height=canvas.height;c.imageSmoothingEnabled=false;
      c.drawImage(canvas,0,0);
    }
    function jointPoint(n,p){
      const [ax,ay,az]=n.r,[sx,sy,sz]=n.s, [xx,yy,zz]=p;
      let x=xx*sx,y=yy*sy,z=zz*sz, q;
      q=x*Math.cos(az)-y*Math.sin(az);y=x*Math.sin(az)+y*Math.cos(az);x=q;
      q=x*Math.cos(ay)+z*Math.sin(ay);z=-x*Math.sin(ay)+z*Math.cos(ay);x=q;
      q=y*Math.cos(ax)-z*Math.sin(ax);z=y*Math.sin(ax)+z*Math.cos(ax);y=q;
      return [x+n.p[0],y+n.p[1],z+n.p[2]];
    }
    function handPoint(){let p=heldNode.p;for(const n of [actor.arms[0],actor.torso,actor.root])p=jointPoint(n,p);return p;}
    function treasureGesture(kind,id,at){
      if(!at||!heldNode||!flightRoot)return;
      // Commit inventory atomically first; the short visual handoff can be skipped without losing anything.
      gesture={kind,age:0,id,at,from:handPoint()};
      flightRoot.children.length=0;const obj=M.object(G,flightRoot,id);obj.r[1]=state.face+Math.PI;gesture.flight=obj;
      if(kind==="place"&&plushNodes.get(id))plushNodes.get(id).visible=false;
      const origin=kind==="pick"?[at.x,at.y,at.z]:gesture.from;obj.p=origin;const sc=kind==="pick"?at.scale:.73;obj.s=[sc,sc,sc];flightRoot.visible=true;render.setRoot(sceneRoot);
      if(reduced()){flightRoot.visible=false;const placed=plushNodes.get(id);if(placed)placed.visible=true;gesture=null;}
    }
    function finishGesture(){if(!gesture)return;const placed=plushNodes.get(gesture.id);if(placed)placed.visible=eveningMoment?.snuggle?.id!==gesture.id;if(flightRoot)flightRoot.visible=false;gesture=null;}
    function updateAccessories(dt){
      if(!window.Inhabiting||!heldNode)return;const a=Inhabiting.state(state),wet=state.cgSurface==="pool"&&state.room==="coonglove";
      heldNode.visible=!!a.held&&!ride&&!wet&&!recognition&&!eveningMoment&&gesture?.kind!=="pick";
      if(heldNode.visible){
        actor.plushPose?.(clock,walkSpeed,reduced());
        heldNode.r=[-actor.arms[0].r[0],0,-actor.arms[0].r[2]];
      }
      if(gesture){
        gesture.age+=dt;if(gesture.age>=.53||ride||wet||recognition||eveningMoment||walkSpeed>.20)finishGesture();
        else{
          actor.treasurePose?.(gesture.age,gesture.kind,reduced());const t=clamp(gesture.age/.53,0,1),u=t*t*(3-2*t),at=gesture.at;
          const end=[at.x,at.y,at.z],hand=gesture.kind==="place"?gesture.from:heldNode?handPoint():[state.x,1.05,state.z],start=gesture.kind==="pick"?end:hand,finish=gesture.kind==="pick"?hand:end;
          gesture.flight.p=start.map((v,i)=>v+(finish[i]-v)*u+(i===1?.06*Math.sin(Math.PI*u):0));
          const sc=gesture.kind==="pick"?at.scale+( .73-at.scale)*u:.73+(at.scale-.73)*u;gesture.flight.s=[sc,sc,sc];
          gesture.flight.r[1]=gesture.kind==="pick"?angle(at.yaw,state.face+Math.PI,u):angle(state.face+Math.PI,at.yaw,u);
        }
      }
      hipNode.visible=a.charmEquipped;
      const sim=ride?.status?.()?.sim,turn=sim?.lean||Math.atan2(Math.sin(state.face-lastHipFace),Math.cos(state.face-lastHipFace))/Math.max(.025,dt);
      lastHipFace=state.face;
      if(a.charmEquipped){hipMotion=Inhabiting.charmMotion(hipMotion,dt,{speed:sim?sim.speed:walkSpeed,riding:!!ride,turn,vertical:sim?.vy||0,still:reduced(),clock});hipModel.r=[hipMotion.x,0,hipMotion.z];}
      if(boxModel)boxModel.update(state,boxOpen,dt,reduced());
    }
    function blockedAt(x,z) {
      if(state.room==="quay"&&!window.TuesdayExpansion.walkable(x,z,state))return true;if(state.room==="freeride"&&!Mob?.freerideWalk?.(state,x,z))return true;
      if(state.room==="coonglove")return !window.TuesdayCoast.moveSurface(state,x,z);
      if(state.room==="upstairs"&&state.nulloMoved&&[[1.72,3.4,-1.04,-.25],[1.68,3.44,1.69,2.42]].some(([a,b,c,d])=>x>a-.13&&x<b+.13&&z>c-.13&&z<d+.13))return true;
      return room.walls.some(([x0,x1,z0,z1])=>x>x0-.13&&x<x1+.13&&z>z0-.13&&z<z1+.13);
    }
    function relocateIfNecessary(){
      if(state.room==="coonglove"){window.TuesdayCoast.restoreSurface(state);if(window.TuesdayCoast.support(state.cgSurface,state.x,state.z)!==null)return;}
      if(!blockedAt(state.x,state.z))return;
      for(let radius=.12;radius<3;radius+=.12)for(let i=0;i<16;i++){
        const a=i*Math.PI/8,b=room.bounds,x=clamp(state.x+Math.cos(a)*radius,b[0],b[1]),z=clamp(state.z+Math.sin(a)*radius,b[2],b[3]);
        if(!blockedAt(x,z)){state.x=x;state.z=z;return;}
      }
      [state.x,state.z]=room.start;if(state.room==="coonglove")state.cgSurface="ground";
    }
    function findNear(force=false){
      if(!state)return;
      if(ride){const gate=room.objects.find(o=>o.id==="quayGate");near=gate&&(!window.TuesdayCoast||TuesdayCoast.objectReach(state,gate))&&(!Mob||Mob.available(state,gate.id))&&distance(state,gate)<=gate.reach?[gate]:[];const next=near.map(o=>o.id+":"+o.name).join("/");if(force||next!==keyStr){keyStr=next;hooks.near(near);}return;}
      near=room.objects.filter(o=>(o.id!=="nulloLounge"||LoungeLife.conversation(state,null,false))&&window.NulloHome.available(state,o.id)&&(!window.TuesdayCoast||TuesdayCoast.objectReach(state,o))&&(!Mob||Mob.available(state,o.id))&&(!window.Jelly||Jelly.available(state,o.id))&&distance(state,o)<=o.reach&&(o.id!=="receiver"||state.receiverInteractionUnlocked)&&(o.id!=="signalGhost"&&o.id!=="receiver"||state.serviceGateUnlocked&&state.x>12.9)).map(o=>o.id==="signalGhost"?(state.nulloNameRevealed?{...o,name:"Talk to Nullo"}:window.TuesdayExpansion.friendshipReady(state)?{...o,name:"Talk to the Signal ghost · New conversation"}:o):o.id==="ghost"&&state.argentNameRevealed?{...o,name:"Talk to Argent"}:o.id==="radio"?{...o,name:LoungeObjects.state(state).playing?"Stop chamber music":"Play chamber music"}:o.id==="tvPower"?{...o,name:LoungeTV.state(state).on?"Turn television off":"Turn television on"}:o.id==="tvChannel"?{...o,name:"Change channel · "+LoungeTV.label(state)}:o.id==="tvVolume"?{...o,name:"TV volume · "+Math.round(LoungeTV.state(state).volume*100)+"%"}:o).sort((a,b)=>{if(window.TuesdayExpansion.friendshipReady(state)){if(a.id==="signalGhost")return -1;if(b.id==="signalGhost")return 1;}return distance(state,a)-distance(state,b);});
      if(state.room==="shop"&&state.weatherCleared&&state.firstSignalEncounterComplete){const o=near.find(x=>x.id==="ghost");if(o)near.push({...o,id:"keeperMemory",name:"Remember the second cup"});}
      if(state.room==="coonglove"&&state.cgSurface==="residence"&&window.LanceDeck){
        const [x,z]=TuesdayCoast.domestic.current()[5];
        if(Math.hypot(state.x-70-x,state.z-15.71-z)<=2.65)near.unshift({id:"lanceStereo",name:"Lance’s stereo",x:x+70,z:z+15.71,y:5.5,cgSurface:"residence"});
      }
      if(state.room==="coonglove"&&state.cgSurface==="residence"&&window.AngelLamp){
        const [x,z]=TuesdayCoast.domestic.current()[8];if(Math.hypot(state.x-70-x,state.z-15.71-z)<=2.25)
          near.unshift({id:"bedsideLamp",name:"Bedside lamp",x:x+70,z:z+15.71,y:TuesdayCoast.height("residence",x+70,z+15.71)+1.1,cgSurface:"residence"});
      }
      if(!window.Inhabiting&&state.room==="coonglove"&&state.cgSurface==="residence"&&(state.items||[]).some(id=>id.startsWith("plush"))&&Math.hypot(state.x-71.15,state.z-22.05)<1.9)
        near.unshift({id:"plushies",name:"Arrange plushies",x:70.75,z:22.05,y:TuesdayCoast.height("residence",71.15,22.05)+1.25,cgSurface:"residence"});
      if(state.room==="coonglove"&&["ground","pool"].includes(state.cgSurface)&&Math.hypot(state.x-65.12,state.z-30.53)<1.45)
        near.unshift({id:"poolSwitch",name:"Cycle pool lights",x:65.12,z:30.53,y:.86,cgSurface:state.cgSurface});
      const tray=window.TuesdayCoast?.garden?.nearest(state)??-1;
      if(tray>=0){
        const [x,z]=TuesdayCoast.garden.point(tray);
        near.unshift({id:"botTray"+tray,name:"Living Conservatory · "+TuesdayCoast.garden.label(tray),x,z,y:1+(tray>=16?TuesdayCoast.B.floor:0),cgSurface:TuesdayCoast.garden.level(tray)});
      }
      for(const plan of window.OrdinaryEvening?.near(state,TuesdayCoast)||[]){
        near.push({id:"evening:"+plan.id,name:plan.label,x:plan.approach[0],z:plan.approach[1],y:floorAt(...plan.approach)+.8,cgSurface:plan.level});
      }
      const chalkSit=window.AngelChalk?.sitNear?.(state,TuesdayCoast);
      if(chalkSit)near.push({id:"chalk:sit",name:chalkSit.label,x:chalkSit.approach[0],z:chalkSit.approach[1],y:floorAt(...chalkSit.approach)+.8,cgSurface:"ground"});
      if(window.Inhabiting)near.unshift(...Inhabiting.nearby(state));
      const chalkClean=window.AngelChalk?.cleanNear?.(state);
      if(chalkClean)near.unshift({id:"chalk:clean",name:chalkClean.label,x:chalkClean.x,z:chalkClean.z,y:.95,cgSurface:"ground"});
      // The glass flower keeps the first prompt while Fiji is in its stand-off range.
      if(shellOwned()&&shellBedroom()&&Math.hypot(state.x-Jelly.shelf.x,state.z-Jelly.shelf.z)<2.7)near.push({id:"atlasShelf",name:"Read the Listening Shell",x:Jelly.shelf.x,z:Jelly.shelf.z,y:Jelly.shelf.y,cgSurface:"residence"},{id:"atlasShelfCarry",name:shellHeld?"Return shell to shelf":"Carry the Listening Shell",x:Jelly.shelf.x,z:Jelly.shelf.z,y:Jelly.shelf.y,cgSurface:"residence"});
      if(window.Rosewater?.near(state)){const f=Rosewater.location;near.unshift({id:"rosewater",name:Rosewater.discovered(state)?"Inspect Rosewater":"Look at the pink glass flower",x:f.x,z:f.z,y:f.y+.28,cgSurface:"residence"});}
      const next=near.map(o=>o.id+":"+o.name).join("/");
      if(force||next!==keyStr){keyStr=next;hooks.near(near);}
      if(state.room==="quay"&&Math.hypot(state.x-2.83,state.z+4)<4.45&&!state.entries.includes("signal"))hooks.signal();
    }
    // Board states (25 Dec 2026): carried under her right arm, parked in the world,
    // or ridden. A carried board follows her into every room. A parked board stays
    // in its room at the spot she left it.
    function floorAt(x,z){return state.room==="coonglove"?TuesdayCoast.height(state.cgSurface,x,z):state.room==="freeride"&&Mob?.parkY?Mob.parkY("freeride",x,z):state.room==="quay"?(window.AngelUnified?.height(x,z)??window.AngelLivingShore?.floor(x,z)??0):0;}
    const cgGround=()=>state.room!=="coonglove"||(state.cgSurface||"ground")==="ground";
    function dropCarry(){if(carry){carry.dispose?.();carry=null;}}
    function dropParked(){if(parkedB){parkedB.dispose?.();parkedB=null;}}
    function liftCarry(){dropCarry();if(!Mob?.makeCarry||!actor||ride||!state.mobility?.carrying)return null;carry=Mob.makeCarry(G,actor,state.mobility?.board);return carry;}
    function liftParked(){dropParked();const p=state.mobility?.parked;if(!Mob?.makeParked||!sceneRoot||ride||!p||p.room!==state.room)return null;parkedB=Mob.makeParked(G,sceneRoot,state.mobility?.board,p);return parkedB;}
    function syncBoard(rebatch=true){dropCarry();dropParked();if(state?.mobility&&!ride){if(state.mobility.carrying)liftCarry();else if(state.mobility.parked&&state.mobility.parked.room===state.room)liftParked();}if(rebatch&&sceneRoot)render.setRoot(sceneRoot);}
    const nearParked=()=>{const p=state.mobility?.parked;return !!(cgGround()&&p&&p.room===state.room&&Math.hypot(state.x-p.x,state.z-p.z)<=1.8);};
    function pickUpWallBoard(){if(ride||state.room!=="coonglove"||!cgGround()||state.mobility.carrying)return false;
      const md=v=>Math.min(Math.hypot(state.x-v.approach[0],state.z-v.approach[1]),v.side?Math.hypot(state.x-v.side[0],state.z-v.side[1]):Infinity);
      const m=(Mob?.mounts||[]).filter(v=>md(v)<=2.4).sort((a,b)=>md(a)-md(b))[0];
      if(!m)return false;if(state.mobility.board!==m.id)Mob.select(state,m.id);state.mobility.carrying=true;state.mobility.parked=null;syncBoard();return true;}
    function pickUpParked(){if(ride||!state.mobility||state.mobility.carrying||!nearParked())return false;state.mobility.parked=null;state.mobility.carrying=true;syncBoard();return true;}
    function parkCarried(){if(ride||!state.mobility?.carrying||!cgGround())return false;
      const f=state.face,b=room.bounds,free=(x,z)=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3]&&(state.room!=="coonglove"||TuesdayCoast.support("ground",x,z)!==null)&&!blockedAt(x,z);
      const spot=[[state.x-Math.sin(f)*.8,state.z-Math.cos(f)*.8],[state.x+Math.cos(f)*.75,state.z-Math.sin(f)*.75],[state.x-Math.cos(f)*.75,state.z+Math.sin(f)*.75],[state.x+Math.sin(f)*.8,state.z+Math.cos(f)*.8]].find(([x,z])=>free(x,z))||[state.x,state.z];
      state.mobility.riding=false;state.mobility.carrying=false;state.mobility.parked={room:state.room,x:spot[0],z:spot[1],yaw:state.face};syncBoard();return true;}
    // Ride start shared by mounting and by a loaded card. The riding flag is part of the
    // saved board state, so a reload while riding puts her back on the board at her spot.
    function beginRide(px,pz,pyaw){
      shellHeld=false;shellRead=null;dropCarry();dropParked();clearKeys();skyPrev=null;
      ride=state.room==="quay"&&window.AngelUnified?AngelUnified.createRide(G,sceneRoot,state):state.room==="quay"?Mob.create(G,sceneRoot,state,{quay:true}):Mob.create(G,sceneRoot,state);
      if(state.room==="freeride")ride.reset(state.mobility.route,{x:px/Mob.PARK_SCALE,z:pz/Mob.PARK_SCALE,yaw:pyaw+Math.PI});
      ride.attach(actor);if(actorShadow)actorShadow.visible=false;if(prefs?.audioEnabled)Mob.unlock?.(prefs);focus=null;cinematic=null;eye=null;look=null;render.setRoot(sceneRoot);findNear(true);rideReportAt=0;hooks.ride?.(ride.status());return true;
    }
    function restoreRide(){if(ride||!Mob||!actor||!sceneRoot)return false;const m=state?.mobility;if(!m?.selected||!m.riding||(state.room!=="quay"&&state.room!=="freeride"))return false;return beginRide(state.x,state.z,state.face);}
    // Freeride default (29 Dec 2026): arriving at the Freeride Pier or loading a card
    // there always puts Fiji on her board, ready to ride, with no mount step.
    function defaultPierRide(){
      if(ride||!Mob||!state||state.room!=="freeride"||!state.mobility)return false;
      if(!state.mobility.selected||!Mob.valid?.(state.mobility.board)){const id=Mob.mounts?.[0]?.id||"moonmilk";if(!Mob.select?.(state,id))return false;}
      state.mobility.carrying=false;state.mobility.parked=null;state.mobility.riding=true;
      return beginRide(state.x,state.z,state.face);
    }
    function mountBoard(){if(ride||!Mob||!state.mobility?.selected)return false;if(state.room!=="quay"&&state.room!=="freeride")return false;if(!state.mobility.carrying&&!nearParked())return false;if(blockedAt(state.x,state.z))return false;
      const px=state.x,pz=state.z,pyaw=state.face;state.mobility.carrying=false;state.mobility.parked=null;state.mobility.riding=true;
      return beginRide(px,pz,pyaw);}
    // Stop rule (25 Dec 2026): she must be at a full stop with polarity lock on to step off.
    function rideStopReady(){const s=ride?.status?.()?.sim;return !!s&&!s.airborne&&s.grounded!==false&&Math.abs(s.speed||0)<=.08&&s.telemetry?.mode==="Polarity lock";}
    function parkRide(){if(!ride)return false;
      ride.dispose();ride=null;Mob.silence();if(actorShadow)actorShadow.visible=true;clearKeys();skyPrev=null;skyMood={energy:0,kick:0,swirl:0,hue:.45,grow:1,live:false};actor.resetRidePose?.();actor.root.r=[0,state.face,0];
      const bx=state.x,bz=state.z,byaw=state.yaw,f=state.face,b=room.bounds,free=(x,z)=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3]&&!blockedAt(x,z);
      const off=[[Math.cos(f)*.68,-Math.sin(f)*.68],[-Math.cos(f)*.68,Math.sin(f)*.68],[Math.sin(f)*.68,Math.cos(f)*.68]].find(([dx,dz])=>free(bx+dx,bz+dz));
      if(off){state.x=bx+off[0];state.z=bz+off[1];}actor.root.p=[state.x,floorAt(state.x,state.z),state.z];
      if(state.mobility){state.mobility.riding=false;state.mobility.carrying=false;state.mobility.parked={room:state.room,x:bx,z:bz,yaw:byaw};}
      liftParked();eye=null;look=null;render.setRoot(sceneRoot);findNear(true);hooks.ride?.(null);return true;}
    function stepOffBoard(){if(!ride)return false;if(ride.status&&!rideStopReady())return false;return parkRide();}
    let pearlArmed=true,shellHeld=false,shellRead=null,shellWorld=null,shellHome=null;
    const shellOwned=()=>!!state?.items?.includes("atlasShell");
    const shellBedroom=()=>state?.room==="coonglove"&&state.cgSurface==="residence";
    function shellCarry(v){
      if(v&&(!shellOwned()||ride||carry||Inhabiting.state(state).held&&!Jelly.poolMoment))return false;
      shellHeld=!!v;findNear(true);return true;
    }
    function shellReadStart(){
      if(!shellOwned()||ride||carry||recognition||eveningMoment||shellRead)return false;
      shellRead={age:0,prior:shellHeld,fromShelf:shellBedroom()&&!shellHeld&&Math.hypot(state.x-Jelly.shelf.x,state.z-Jelly.shelf.z)<2.7};
      clearKeys();return true;
    }
    function shellReadEnd(){if(!shellRead)return;shellHeld=shellRead.prior;shellRead=null;findNear(true);}
    function updateShell(dt){
      if(!shellWorld)return;
      const owned=shellOwned(),gift=Jelly.poolMoment?.cue==="receive",wet=state.room==="coonglove"&&state.cgSurface==="pool";
      if(shellRead)shellRead.age+=dt;
      if(shellHeld&&!shellRead&&!gift&&(carry||Inhabiting.state(state).held))shellHeld=false;
      const was=shellWorld.root.visible;
      const show=owned&&!ride&&!recognition&&!eveningMoment&&!carry&&(shellRead||shellHeld)&&(!gift||Jelly.poolMoment.handed);
      shellHome&&(shellHome.root.visible=owned&&!show&&!gift);
      shellWorld.root.visible=!!show;
      canvas.dataset.atlasHeld=String(!!show);canvas.dataset.atlasRead=shellRead?"opening":"";canvas.dataset.atlasShelf=String(!!shellHome?.root.visible);
      if(!show){if(was&&!wet&&!recognition&&!eveningMoment)actor.head.r[0]=0;return;}
      if(heldNode)heldNode.visible=false;
      const age=shellRead?.age||0,k=shellRead?(reduced()?1:clamp(age/.75,0,1)):0;
      const f=shellRead?(reduced()?1:clamp((age-.20)/.63,0,1)):.40;
      if(!wet||walkSpeed<.12){
        actor.arms.forEach((arm,i)=>{arm.r=[1.20+.15*k,0,i?-.12:.12]});
        actor.head.r[0]=-.12-.15*k;actor.head.r[2]=.04;
      }
      let p=jointPoint(actor.root,jointPoint(actor.torso,[0,.28+.085*k,-.43-.035*k]));
      if(wet){p=[state.x-Math.sin(state.face)*.58,.10+(reduced()?0:.023*Math.sin(clock*2)),state.z-Math.cos(state.face)*.58];}
      if(shellRead?.fromShelf&&k<1){const a=Jelly.shelf,u=k*k*(3-2*k);p=p.map((v,i)=>[a.x,a.y,a.z][i]*(1-u)+v*u+(i===1?.10*Math.sin(Math.PI*u):0));}
      shellWorld.root.p=p;shellWorld.root.r=[0,actor.root.r[1]+Math.PI,0];shellWorld.pose(f,reduced()?0:clock);
      if(shellRead&&!wet){const x=Math.sin(state.face),z=Math.cos(state.face),d=canvas.width/canvas.height<1.25?2.0:1.55;
        shellRead.eye=[state.x+x*d+z*.46,actor.root.p[1]+1.84,state.z+z*d-x*.46];shellRead.look=[p[0],p[1]+.15,p[2]];}
    }
    function setRoom(s,doorWalk=null){
      pearlArmed=true;shellRead=null;shellWorld=shellHome=null;if(s.room==="coonglove"&&s.cgSurface==="residence")shellHeld=false;if(window.Jelly)Jelly.poolMoment=null;
      argentMoment=null;canvas.dataset.argentWin="";
      if(eveningMoment)releaseSnuggle(false);recognition=null;eveningMoment=null;canvas.dataset.rosewaterBeat="";canvas.dataset.eveningMoment="";canvas.dataset.eveningSnuggle="";
      keeper?.clear();keeper=null;keeperAct=null;keeperSugar=null;keeperViolet=0;keeperCupTurn=0;ride?.dispose();ride=null;dropCarry();dropParked();plushRoot=null;plushNodes.clear();heldNode=hipNode=hipModel=flightRoot=boxModel=null;bedroomEdit=null;boxOpen=false;boxView=null;gesture=null;hipMotion={};lastHipFace=s.face;Mob?.silence();mountUpdate=null;dockModel=null;skyMood={energy:0,kick:0,swirl:0,hue:.45,grow:1,live:false};skyPrev=null;state=s;room=D.rooms[s.room];if(s.mobility&&s.room!=="quay"&&s.room!=="freeride")s.mobility.riding=false;relocateIfNecessary();const scene=sceneRoot=G.group(),onRoof=s.room==="roof";
      const root=onRoof?G.group(scene,...TuesdayPlaces.roofOrigin):scene;
      // The rooftop and both home modes share the actual coastline. Rooftop
      // gameplay stays in local coordinates; only its scene layer is translated.
      if(s.room==="quay"||s.room==="coonglove"||onRoof){
        if(residentCoast?.owner!==s){
          const world=G.group();world.dynamic=true;world.residentGeometry=true;
          const built=window.TuesdayPlaces.build(G,world,"quay");window.AngelSky?.build(G,world,built);
          residentCoast={owner:s,world,env:built};
        }
        scene.children.push(residentCoast.world);env=residentCoast.env;env.coast?.previewBedroom(null,false);
        scene.horizon=residentCoast.world.horizon;scene.poolRGB=residentCoast.world.poolRGB;
        if(onRoof){const base=env,deck=TuesdayPlaces.build(G,root,"roof");env={...base,animate(...args){base.animate(...args);deck.animate(...args);}};}
      }else{
        residentCoast=null;env=window.TuesdayPlaces.build(G,root,s.room);window.AngelSky?.build(G,root,env);
      }
      commaCinematic=null;commaField=s.room==="quay"?SwimmingComma.build(G,root):null;
      actor=M.fiji(G,root);
      actor.nulloTape=NulloHome.cassette(G,actor.arms[1],.06,-.416,-.07,.55);
      actor.nulloTape.r[2]=Math.PI/2;actor.nulloTape.visible=s.nulloMoved&&s.nulloTape==="held";
      shellWorld=Jelly.pearlShell(G,root);shellWorld.root.visible=false;shellWorld.root.s=[.87,.87,.87];
      if(s.room==="coonglove"){const a=Jelly.shelf;shellHome=Jelly.pearlShell(G,root);shellHome.root.p=[a.x,a.y,a.z];shellHome.root.r[1]=a.yaw;shellHome.root.s=[a.scale,a.scale,a.scale];shellHome.pose(.66);shellHome.root.visible=s.items.includes("atlasShell")&&!shellHeld;}
      if(Mob&&["quay","coonglove"].includes(s.room))mountUpdate=Mob.makeMounts(G,root,s.room==="coonglove");
      env.jelly=null;env.pearl=null;if(window.Jelly&&["quay","coonglove"].includes(s.room))env.jelly=Jelly.build(G,root);if(window.Jelly&&s.room==="coonglove")env.pearl=Jelly.buildPearl(G,root);if(window.AngelChalk&&s.room==="coonglove")window.AngelChalk.build(G,root,s);ghost=null;animal=null;charm=null;cups=[];nullo=null;nulloSeat=false;nulloQuiet=false;nulloWasNear=false;tvClose=false;seatCamera=null;loungeSeat=null;loungeLife=s.room==="upstairs"?LoungeLife.create():null;loungeScan=0;Object.assign(NulloHome.ghost,NulloHome.lounge);receiver=null;pressAt=-Infinity;strikeAt=-Infinity;pressure=false;captureReady=false;captureAt=0;currentFov=null;alleyManual=false;alleyWas=false;cinematic=null;tideAt=-Infinity;tideCamera=false;expression="focus";petAt=-Infinity;
      if(s.room==="quay"){animal=place(root,"raccoon",-1.65,.036,2,.88,.16);if(NulloHome.available(s,"signalGhost"))nullo=place(root,"signalGhost",14.45,1.16,-5.10,1,Math.PI);else if(NulloHome.available(s,"nulloPier")){const h=NulloHome.pier; nullo=place(root,"signalGhost",h.x,h.y,h.z,1,Math.PI);const k=NulloHome.pierSeat;G.box(root,k.x,.18,k.z,.60,.36,.57,"#a5b5c5",{texture:"metal"});G.box(root,k.x,.38,k.z,.64,.10,.61,"#bba8d9",{texture:"fabric"});const rec=G.group(root,h.x-.55,.20,h.z);G.box(rec,0,0,0,.32,.22,.22,"#426775",{texture:"metal"});G.box(rec,0,.067,.118,.24,.07,.015,"#b6f7e5",{glow:.6});G.cylinder(rec,.10,.28,0,.012,.012,.43,7,"#cedde4",{texture:"metal"});}receiver=place(root,"receiver",15.15,.83,-5.75,1,Math.PI);G.box(root,15.15,.36,-5.75,.50,.72,.43,"#60516d");}
      if(s.room==="upstairs")LoungeObjects.deck(G,root,s);
      if(s.room==="upstairs"&&s.nulloMoved){NulloHome.build(G,root,s);if(NulloHome.available(s,"nulloLounge"))nullo=place(root,"signalGhost",NulloHome.lounge.x,1.16,NulloHome.lounge.z,1,Math.PI);}
      if(s.room==="roof"&&s.nulloMoved){G.box(root,-2.9,.19,.7,.58,.38,.62,"#8f91ae",{texture:"metal"});G.box(root,-2.9,.40,.7,.63,.10,.66,"#bcaed3",{texture:"fabric"});}
      if(s.room==="roof"&&NulloHome.available(s,"nulloRoof"))nullo=place(root,"signalGhost",NulloHome.roof.x,1.16,NulloHome.roof.z,1,Math.PI);
      if(s.room==="shop"&&NulloHome.available(s,"nulloArcade"))nullo=place(root,"signalGhost",NulloHome.arcade.x,1.16,NulloHome.arcade.z,1,Math.PI);
      if(s.room==="shop"){
        ghost=place(root,"ghost",2.46,1.35,-1.62,.66,-.29);
        cups=[[1.26,.94,-1.43,1.12],[2.02,.94,-1.65,.94]].map(([x,y,z,scale])=>{
          const model=place(root,"cup",x,y,z,scale);model.dynamic=true;return {model,x,y,z,scale};
        });
        // Dynamic tint only on spectral skin, never eyes, mouth, or halo.
        for(const skin of ghost.body.children.filter(n=>n.vertices&&(n.color==="#a1d9d0"||n.color==="#bb9bd9"))){skin.dynamic=true;skin.lightTint=()=>[1+.12*keeperViolet,1-.22*keeperViolet,1+.24*keeperViolet];}
        keeperSugar=G.box(root,0,0,0,.055,.055,.055,"#fff0e2",{glow:.15});keeperSugar.dynamic=true;keeperSugar.visible=false;
        G.tri(cups[1].model,[[.032,.163,.092],[.065,.163,.073],[.044,.144,.086]],"#8c696b");
        keeper=window.TuesdayKeeper(G,M,root,ghost,cups);if(s.keeperQuietOpened||s.keeperQuietTalked)keeper.start(clock,true);
      }
      if(s.room==="roof")animal=place(root,"raccoon",-1.55,.012,-1.50,.94,.2);
      if(s.room==="merch"){place(root,"tape",-1.61,1.085,-1.05,.96,.20);charm=place(root,"charm",1.61,1.14,-1.05,.92,-.17);}
      // Fiji's round ground shadow (25 Dec 2026): hidden while she rides, so it never sits
      // on top of the board as a dark disc on the deck.
      actorShadow=G.cylinder(actor.root,0,.015,0,.28,.28,.008,12,"#57445e");actorShadow.s[2]=.71;actorShadow.visible=!ride;
      actor.root.p=[s.x,floorAt(s.x,s.z),s.z];actor.root.r[1]=s.face;syncBoard(false);env.door&&(env.door.r[1]=0);
      plushRoot=G.group(root);buildPlushies();buildAccessories();
      flightRoot=G.group(root);flightRoot.dynamic=true;flightRoot.visible=false;
      if(window.Inhabiting&&s.room==="coonglove"){const at=Inhabiting.boxAt();boxModel=Inhabiting.makeBox(G,root,at.x,at.y,at.z);boxModel.root.r[1]=at.yaw||0;}
      render.setRoot(sceneRoot);lastCGSurface=s.cgSurface||"ground";last=0;forestHop=-1e6;walkSpeed=0;eye=null;look=null;doorTime=null;focus=null;walkPitch=doorWalk?.pitch??0;clearKeys();if(!restoreRide())defaultPierRide();
      hooks.ride?.(ride?.status()||null);canvas.dataset.friendshipCue="false";canvas.dataset.captureCue="false";canvas.dataset.renderer=render.mode;canvas.dataset.room=s.room;canvas.dataset.cgSurface=s.cgSurface||"ground";findNear(true);resize();frameOnce(0,true);
    }
    function resize(){
      if(!prefs)return;const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
      const height=render.mode==="WebGL"?prefs.resolution:Math.min(320,prefs.resolution);
      const width=Math.max(1,Math.round(height*w/h));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    }
    function clearKeys(){keys.clear();travel=0;drag=null;}
    function displace(dx,dz){
      const b=room.bounds,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
      function advance(x,z){if(state.room==="coonglove"){const support=TuesdayCoast.moveSurface(state,x,z);if(!support)return;state.cgSurface=support.surface;state.x=x;state.z=z;}
        else if(!blockedAt(x,z)){state.x=x;state.z=z;}}
      for(let i=0;i<n;i++){advance(clamp(state.x+dx/n,b[0],b[1]),state.z);advance(state.x,clamp(state.z+dz/n,b[2],b[3]));}
    }
    function visitCity(){if(state.room==="quay"&&window.AngelUnified?.inCity(state.x,state.z)){const [x,z]=AngelUnified.toLocal(state.x,state.z),p=TuesdayPromenade.planOfRoom(x,z);if(p.Y>=505&&!state.rooms.includes("freeride"))state.rooms.push("freeride");}}
    function walk(dt) {
      if(ride){
        walkSpeed=0;if(blocked||doorTime!==null)return;
        const a=Mob.audio(prefs,active&&!document.hidden),allowed=(x,z)=>{const b=room.bounds;return x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3]&&!blockedAt(x,z);};
        if(a&&prefs.audioEnabled&&(!a.ctx||a.ctx.state!=="running"))a.unlock?.();
        const bridgeOldX=state.x,bridgeOldZ=state.z;ride.step(dt,keys,allowed,reduced(),a);visitCity();const bridgeCross=window.AngelBridge?.crossing(state,bridgeOldX,bridgeOldZ);if(bridgeCross&&hooks.portal){hooks.portal(bridgeCross);return;}if(clock>=rideReportAt){rideReportAt=clock+.12;hooks.ride?.(ride.status());findNear();hooks.moved();}return;
      }
      if(blocked||doorTime!==null){walkSpeed=0;return;}
      let f=(keys.has("w")||keys.has("arrowup")?1:0)-(keys.has("s")||keys.has("arrowdown")?1:0);
      const h=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0);
      const wheel=Math.sign(travel)*Math.min(Math.abs(travel),dt*4.3);travel-=wheel;
      const length=Math.hypot(f,h)||1;
      f=f/length*dt*2.85+wheel;const strafe=h/length*dt*2.85;
      const sin=Math.sin(state.yaw),cos=Math.cos(state.yaw),dx=-sin*f+cos*strafe,dz=-cos*f-sin*strafe;
      const hopping=state.room==="quay"&&state.z>115&&clock-forestHop<.55;const slow=state.room==="coonglove"&&state.cgSurface==="pool"?.61:hopping?1.19:1;
      const oldX=state.x,oldZ=state.z;const auto=hooks.portal&&window.TuesdayCoast?.autoPortal?.(state,dx,dz);if(auto){
        // Room spawn yaw is designed for deliberate interaction, not an
        // automatic threshold crossing. Keep the actual movement basis.
        const handoff={yaw:state.yaw,face:Math.atan2(-dx,-dz),pitch:walkPitch,keys:[...keys].filter(k=>["w","a","s","d","arrowup","arrowleft","arrowdown","arrowright"].includes(k)),travel};
        hooks.portal(auto,handoff);walkSpeed=0;return;
      }displace(dx*slow,dz*slow);visitCity();
      const bridgeCross=window.AngelBridge?.crossing(state,oldX,oldZ);if(bridgeCross&&hooks.portal){hooks.portal(bridgeCross);walkSpeed=0;return;}
      const dist=Math.hypot(state.x-oldX,state.z-oldZ);
      walkSpeed=dt?Math.min(1,dist/(dt*2.5)):0;
      if(dist>.00001){
        state.face=angle(state.face,Math.atan2(-dx,-dz),dt*12);const dryingStarted=window.TuesdayExpansion.startPuddleDrying(state,oldX,oldZ);findNear();hooks.moved(dryingStarted,oldX,oldZ);
      }
    }
    function alleyCamera(){
      const {x,z,yaw}=state, sx=Math.sin(yaw),sz=Math.cos(yaw);
      // The facade and rear arcade block are solid; the ocean side is open.
      // Keep horizontal orbit, but lift the boom when a wall limits distance.
      const solids=[[3.40,5.40,-11.225,-10.84],[3.40,5.40,-9.34,-7.04],[5.40,13.33,-9.34,-9.04],[5.10,13.33,-9.04,-.10],[5.40,13.33,-.10,10.375],[13.33,14.55,-8.95,-7.25]];
      const blocked=(a,b)=>solids.some(([x0,x1,z0,z1])=>a>x0-.10&&a<x1+.10&&b>z0-.10&&b<z1+.10);
      const desired=4.15;let dist=desired;
      for(let d=.08;d<=desired;d+=.08){if(blocked(x+sx*d,z+sz*d)){dist=Math.max(.10,d-.14);break;}}
      const lift=Math.max(0,1-dist/desired);
      const aim=[x-sx*.12,1.03,z-sz*.12];
      return [[x+sx*dist,2.68+lift*1.65,z+sz*dist],aim];
    }
    const inAlley=()=>state.room==="quay"&&state.serviceGateUnlocked&&state.x>3.0&&(state.z<0||state.x>13.33&&state.x<15.93&&state.z<10.90);
    const gateApproach=()=>state.room==="quay"&&state.serviceGateUnlocked&&state.x>=2.25&&state.x<=5.75&&Math.abs(state.z+10.09)<.58;
    function guidedAlleyCamera(){
      const {x,z}=state;
      // Look through the actual opening from the quay; do not put the lens in the lintel.
      if(x<=5.75)return [[x-3.9,1.77,-10.09],[x+.14,1.0,z]];
      // After clearing the facade, drift out over the open north water, then toward the east.
      const corner=clamp((x-11.3)/3.7,0,1),turn=clamp((z+10.09)/3,0,1),k=Math.max(corner*.55,turn);
      const ox=2.8+2.15*k,oz=-4.25+1.85*k;
      return [[x+ox,3.05+.55*k,z+oz],[x+.16+turn*.05,1.0,z+turn*.38]];
    }
    // Walking camera pitch: orbit the lens around the aim by the mouse angle.
    // Drag up tilts the view up (the lens lowers around her), drag down tilts
    // the view down (the lens rises). Once the lens reaches the floor, more
    // upward drag keeps tilting the look point up into the sky above Fiji, so
    // the celestial architecture stays reachable. Reverse Y axis mirrors the drag.
    const PITCH_MIN=-1.6,PITCH_MAX=1.15;
    function orbitPitch(eye,aim){
      if(!walkPitch)return [eye,aim];
      const dx=eye[0]-aim[0],dz=eye[2]-aim[2],h=Math.hypot(dx,dz);
      if(h<.001)return [eye,aim];
      const r=Math.hypot(h,eye[1]-aim[1]),theta=clamp(Math.atan2(eye[1]-aim[1],h)+walkPitch,-1.25,1.05);
      const baseX=aim[0]+dx/h*h,baseZ=aim[2]+dz/h*h,minY=(state.room==="coonglove"?floorAt(state.x,state.z):floorAt(baseX,baseZ))+.30;
      const floorTheta=Math.asin(clamp((minY-aim[1])/r,-1,1)),freeTheta=Math.max(theta,floorTheta),nh=Math.min(h,r*Math.cos(freeTheta)),ex=aim[0]+dx/h*nh,ez=aim[2]+dz/h*nh;
      if(theta>=floorTheta)return [[ex,Math.max(aim[1]+r*Math.sin(theta),minY),ez],aim];
      if(nh<.001)return [[ex,minY,ez],aim];
      const up=Math.min(1.22,Math.atan2(aim[1]-minY,nh)+(floorTheta-theta));
      return [[ex,minY,ez],[aim[0],minY+nh*Math.tan(up),aim[2]]];
    }
    function seatTarget(){if(state.room==="upstairs")return loungeSeat;
      if(state.room==="roof")return {x:-2.9,z:.70,y:-.23,yaw:Math.PI/2};
      if(state.room==="quay")return {...NulloHome.pierSeat,y:-.23,yaw:0};
      return null;
    }
    function seatOrbitStart(face=false){const p=seatTarget();if(!p||!nulloQuiet)return null;
      if(state.room==="upstairs"&&!seatCamera)seatCamera=LoungeLife.roomCamera(p);
      if(!seatCamera){const dx=(eye?.[0]??p.x+2)-p.x,dz=(eye?.[2]??p.z+2)-p.z;seatCamera={yaw:Math.atan2(dx,dz),pitch:.43,distance:clamp(Math.hypot(dx,dz),1.5,3.6)};}
      if(face){seatCamera.mode="actor";seatCamera.yaw=p.yaw+Math.PI;seatCamera.pitch=.35;seatCamera.distance=2.1;}tvClose=false;return seatCamera;
    }
    function cameraPose(){
      const r=state.room,sin=Math.sin(state.yaw),cos=Math.cos(state.yaw);
      if(eveningMoment){const shot=OrdinaryEvening.orbitShot(eveningMoment.plan,canvas.width/canvas.height,eveningMoment.camera,undefined,eveningMoment.snuggle);return [shot.eye,shot.look];}
      if(recognition){const shot=RosewaterRecognition.shot(state,Rosewater.location,recognition.stage,canvas.width/canvas.height);return [shot.eye,shot.look];}
      if(shellRead?.eye)return [shellRead.eye,shellRead.look];
      if(commaCinematic&&r==="quay"){const m=commaField?.specimens[2]?.body.p,subject=m?[SwimmingComma.site.x+m[0],m[1]+.10,SwimmingComma.site.z+m[2]]:null;const shot=SwimmingComma.shot(state,commaCinematic.beat,floorAt,canvas.width/canvas.height,subject);commaCinematic.fov=shot.fov;return [shot.eye,shot.look];}
      if(r==="upstairs"&&focus?.id==="tvFragment")return LoungeLife.specimenShot();
      if(r==="upstairs"&&tvClose&&loungeSeat)return [[2.43,1.25,Math.max(1.42,1.05/(canvas.width/canvas.height))],LoungeTV.center];
      if(nulloQuiet&&seatTarget()&&(seatCamera||r==="upstairs"))return LoungeLife.seatedOrbit(seatTarget(),seatCamera||LoungeLife.roomCamera(seatTarget()),canvas.width/canvas.height,r,floorAt);
      if(cinematic)return [cinematic.eye,cinematic.look];
      if(r==="upstairs"&&loungeSeat?.couch==="screen")return [[loungeSeat.x,1.94,3.29],[2.43,1.20,-.26]];
      if(r==="upstairs"&&loungeSeat){const c=loungeSeat.couch;return [c==="window"?[.45,2.3,.15]:c==="side"?[-.48,2.25,1.4]:[.45,2.35,.55],[loungeSeat.x,1.04,loungeSeat.z]];}
      if(ride)return ride.camera();
      if(focus?.id==="pearlArrival"&&Jelly.poolMoment){
        const m=Jelly.poolMoment;if(m.cue==="receive")return [[state.x-1.05,.86,state.z+1.24],[state.x+.40,.15,state.z]];return [[state.x-1.3,.86,state.z+.55],[Math.max(state.x+1.1,Math.min(85.5,m.x)),.15,29.71]];
      }
      if(focus?.id==="jelly"){
        const [x,,z]=Jelly.pos,dx=state.x-x,dz=state.z-z,L=Math.max(.1,Math.hypot(dx,dz)),mx=x+dx*.5,mz=z+dz*.5;
        const r=Math.max(3.5,L*1.1)*Math.max(1,1.14*canvas.height/canvas.width);
        const side=x>54?-1:1;
        return [[mx+side*dz/L*r-dx/L*1.3,3.55,mz-side*dx/L*r-dz/L*1.3],[mx,-.2,mz]];
      }
      if(focus){
        if(r==="shop"&&focus.id==="ghost"){
          if(focus.argentClaw){
            // Tight two-shot on the open side of the cabinet. Both faces and
            // the plushie stay in the upper part of the dialogue composition.
            const x=(state.x+focus.x)/2,z=(state.z+focus.z)/2,dx=state.x-focus.x,dz=state.z-focus.z,L=Math.hypot(dx,dz)||1;
            const d=canvas.width/canvas.height<1.25?3.15:2.60;
            return [[x-dz/L*d,1.88,Math.min(4.50,z+dx/L*d)],[x,1.02,z]];
          }
          const x=(state.x+focus.x)/2,z=(state.z+focus.z)/2,dx=state.x-focus.x,dz=state.z-focus.z,len=Math.hypot(dx,dz)||1;
          // Choose a side-on two-shot, never a view directly behind Fiji.
          // Search open room camera positions and reward screen-space separation.
          const aspect=canvas.width/canvas.height||1.5,fov=window.innerWidth<560?1.04:.92,aim=[x,1.02,z];let best=null;
          for(let i=0;i<32;i++){const a=i*Math.PI/16,ux=Math.cos(a),uz=Math.sin(a),d=aspect<1.25?4.7:3.65,eye=[x+ux*d,2.02,z+uz*d];
            if(eye[0]<-4.6||eye[0]>4.6||eye[2]<-4.5||eye[2]>5.6)continue;
            const pts=[[state.x,1.6,state.z],[state.x,.2,state.z],[focus.x,1.45,focus.z],[focus.x,1.7,focus.z]].map(v=>G.project?.(v,eye,aim,aspect,fov));
            if(pts.some(v=>!v))continue;
            const sep=Math.abs(pts[0][0]-pts[2][0]),side=1-Math.abs((dx*ux+dz*uz)/len),front=uz*.08;
            const score=sep*4+side*1.8+front- Math.max(0,Math.max(...pts.map(v=>v[1]))-.72)*5;
            if(!best||score>best.score)best={eye,score};
          }
          return [best?.eye||[Math.max(-4,x-3),2.1,Math.min(4.5,z+2.6)],aim];
        }
        const x=.45*state.x+.55*focus.x,z=.45*state.z+.55*focus.z,y=(1.36+focus.y)*.5;
        const dir=Math.atan2(state.x-focus.x,state.z-focus.z)+.63;
        return [[x+Math.sin(dir)*2.62,y+.50,z+Math.cos(dir)*2.62],[x,y-.04,z]];
      }
      if(!alleyManual&&(gateApproach()||inAlley())&&state.z<=-4.88)return guidedAlleyCamera();
      if(inAlley())return orbitPitch(...alleyCamera());
      if(r==="coonglove"){
        const C=TuesdayCoast,f=state.cgSurface||"ground",fy=C.height(f,state.x,state.z);
        if(f==="pool"){
          const boom=3.15,depth=Math.max(0,-fy/1.21);
          const follow=orbitPitch([state.x+sin*boom,2.62-depth*1.34,state.z+cos*boom],[state.x-sin*.55,1.1-depth*.79,state.z-cos*.55]);follow[0][1]=Math.max(.28,follow[0][1]);return follow;
        }
        const indoor=f==="residence"||f==="gardenStair"||f==="mezzanine"||f==="ground"&&state.x<84.0,desired=f==="gardenStair"?2.35:f==="mezzanine"?3.2:f==="stair"?2.85:f==="ground"&&state.z>25.71?4.35:3.75;
        const aim=[state.x-sin*.22,fy+1.13,state.z-cos*.22];
        let dist=desired;
        if(indoor){const bounds=f==="residence"?[70.03,83.97,15.73,25.69]:(f==="mezzanine"||f==="gardenStair"?[58.24,83.76,25.96,37.12]:[58.02,83.98,13.73,37.39]);
          for(let d=.08;d<=desired;d+=.08){const x=state.x+sin*d,z=state.z+cos*d;
            if(x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3]||
              f==="ground"&&C.walls.slice(0,3).some(([a,b,c,e])=>x>a-.10&&x<b+.10&&z>c-.10&&z<e+.10)){
              dist=Math.max(.55,d-.18);break;}}}
        let y=fy+(f==="stair"?2.30:2.65)+(1-dist/desired)*.58;
        let cam=[state.x+sin*dist,y,state.z+cos*dist];
        // Exterior staircase: do not put the lens through the adjacent workshop facade.
        if(f==="stair"||f==="balcony"&&state.x>=83.8){cam[0]=Math.max(84.10,cam[0]);cam[1]=Math.max(cam[1],C.height("stair",cam[0],cam[2])+1.5);}
        let pose=orbitPitch(cam,aim);
        if(f==="residence"){
          pose[0][0]=clamp(pose[0][0],70.12,83.88);pose[0][2]=clamp(pose[0][2],15.74,25.56);
          pose[0][1]=clamp(pose[0][1],fy+.38,C.roofY(pose[0][2])-.28);
        }else if(f==="ground"&&state.x<84&&state.z<25.71){
          const ceiling=state.x<70?3.78+.45*(state.z-13.71)/12:4.34;
          pose[0][1]=Math.min(pose[0][1],ceiling-.25);
        }
        if(f==="gardenStair"||f==="mezzanine"){
          pose[0][0]=clamp(pose[0][0],58.25,83.75);pose[0][2]=clamp(pose[0][2],25.95,37.13);
          pose[0][1]=clamp(pose[0][1],fy+.40,7.28);
        }else if(f==="ground"&&pose[0][2]>35.15)pose[0][1]=Math.min(pose[0][1],3.12);
        if(f==="balcony"){pose[0][1]=Math.max(pose[0][1],fy+.55);if(pose[0][2]>15.6&&state.x<84){pose[0][2]=15.59;pose[0][1]=Math.max(pose[0][1],fy+2.0);}}
        return pose;
      }
      if(r==="quay"&&(state.x>=24||window.AngelUnified?.inCity(state.x,state.z))){const fy=floorAt(state.x,state.z),ex=state.x+sin*4.7,ez=state.z+cos*4.7;return orbitPitch([ex,Math.max(fy+2.95,floorAt(ex,ez)+1.70),ez],[state.x-sin*.26,fy+1.15,state.z-cos*.26]);}
      if(r==="freeride"){const fy=floorAt(state.x,state.z),dist=4.6;return orbitPitch([state.x+sin*dist,fy+2.72,state.z+cos*dist],[state.x-sin*.42,fy+1.12,state.z-cos*.42]);}
      const aim=[state.x-sin*.58,1.26,state.z-cos*.58];
      let dist=window.innerWidth<560?3.82:3.47;
      // Ceiling-less rooms have a cutaway on the entry side. Keep the lens
      // inside their side and rear walls; open sea and the entry side are clear.
      const expanded=r==="quay"&&(state.z>10.4||state.x>3.0);
      const xLimit=r==="quay"?(expanded?room.bounds[1]+2:3.17):room.bounds[1]+.15;
      if(sin>.001)dist=Math.min(dist,(xLimit-state.x)/sin);
      if(r!=="quay"&&sin<-.001)dist=Math.min(dist,(room.bounds[0]-.15-state.x)/sin);
      if(r!=="quay"&&r!=="roof"&&cos<-.001)dist=Math.min(dist,(room.bounds[2]-.16-state.z)/cos);
      dist=Math.max(.39,dist);
      return orbitPitch([state.x+sin*dist,1.79+.33*(dist/3.15),state.z+cos*dist],aim);
    }
    // Freeride Pier sky and moon personality driven by the ride: speed, air, air
    // lift, wall and rail contact, slides, fresh tricks, clean/perfect landings
    // and boost. At rest an ambient breath keeps the pier moons gently alive;
    // reduced motion holds them calm and static. Coastal Alley, the roof and
    // indoor rooms keep the original static moons with no sky effects.
    function updateSkyMood(dt){
      const still=reduced(),live=!!state&&(state.room==="freeride"||state.room==="quay"&&window.AngelUnified?.inCity(state.x,state.z))&&!still;
      skyMood.live=live;
      if(!live){skyMood.energy=0;skyMood.kick=0;skyMood.swirl=0;skyMood.hue=.45;skyMood.grow=1;skyPrev=null;return;}
      let target=.06,pulse=0;
      const st=ride?.status?.();
      if(st?.sim){
        const sim=st.sim,tele=sim.telemetry||{},buff=sim.buffUntil>sim.time?clamp((sim.buffPower||0)/.6,0,1):0;
        const sp=clamp((sim.speed||0)/32,0,1),air=sim.airborne?clamp((sim.airTime||0)/1.1,0,1):0,lift=clamp((tele.boost||0)/1520,0,1);
        const trick=sim.flip||sim.overhead||sim.grab||sim.maneuver||sim.flipGrab||sim.retro?1:0,grasp=sim.wall||sim.rail||sim.groundSpin?1:0;
        const drift=clamp((sim.driftBlend||0)/.6,0,1),flow=clamp((sim.flowTags?.length||0)/4,0,1);
        target=clamp(.10+sp*.32+air*.30+lift*.26+buff*.3+trick*.32+grasp*.22+drift*.2+flow*.18,0,1.5);
        const sig={score:sim.score||0,spin:sim.spinCount||0,wall:sim.wallRides||0,rail:sim.railRides||0,perfect:sim.perfectLandings||0,landed:sim.landed||0,boost:sim.lastBoostAt??-100,flip:sim.flip?1:0,overhead:sim.overhead?1:0,grab:sim.grab?1:0,air:sim.airborne?1:0,maneuver:sim.maneuver?1:0,fusions:sim.fusionCount||0,flipGrab:sim.flipGrab?1:0,retro:sim.retro?1:0};
        if(skyPrev){
          if(sig.score>skyPrev.score)pulse+=Math.min(.85,.45+(sig.score-skyPrev.score)/240);
          if(sig.spin>skyPrev.spin)pulse+=.6;
          if(sig.wall>skyPrev.wall||sig.rail>skyPrev.rail)pulse+=.5;
          if(sig.perfect>skyPrev.perfect)pulse+=.85;else if(sig.landed>skyPrev.landed)pulse+=.5;
          if(sig.boost>skyPrev.boost)pulse+=.4;
          if(sig.air&&!skyPrev.air)pulse+=.3;else if(!sig.air&&skyPrev.air)pulse+=.2;
          if(sig.flip&&!skyPrev.flip)pulse+=.45;if(sig.overhead&&!skyPrev.overhead)pulse+=.6;if(sig.grab&&!skyPrev.grab)pulse+=.4;
          if(sig.maneuver&&!skyPrev.maneuver)pulse+=.55;if(sig.fusions>skyPrev.fusions)pulse+=.35;if(sig.flipGrab&&!skyPrev.flipGrab)pulse+=.5;if(sig.retro&&!skyPrev.retro)pulse+=.5;
        }
        skyPrev=sig;
      }else skyPrev=null;
      const ease=dt>0?1-Math.exp(-dt*3.2):1;
      skyMood.energy+=(target-skyMood.energy)*ease;
      skyMood.kick*=dt>0?Math.exp(-dt*2.5):1;
      if(pulse>0){skyMood.kick=Math.min(1.35,skyMood.kick+pulse);skyMood.hue+=pulse*.28;}
      if(dt>0){const rate=1+skyMood.energy*2.1+skyMood.kick*2.6;skyMood.hue=(skyMood.hue+dt*(.08+rate*.42))%(Math.PI*2);skyMood.swirl=(skyMood.swirl+dt*(.18+rate*1.05))%1024;}
      const breath=Math.sin(clock*.55)*.045+.05*Math.sin(clock*.29+1.3);
      skyMood.grow=Math.min(2.4,1+breath*(.45+skyMood.energy*.5)+skyMood.energy*.58+skyMood.kick*.78);
    }
    function frameOnce(dt,snap=false,skyDt=dt){
      if(!state)return;clock+=dt;
      if(tideCamera&&(clock-tideAt>5||keys.size||travel||drag||focus||blocked)){cinematic=null;tideCamera=false;}
      if(window.TuesdayCoast&&["coonglove","quay"].includes(state.room))TuesdayCoast.updateDoors(state,dt,reduced(),snap);
      if(state.room==="coonglove"){
        const d=Math.abs(state.x-84),prior=state.aquaOpen||0;
        const want=!!state.coonglove?.accessUnlocked&&state.cgSurface==="pool"&&d<(prior>0?3.2:2.65);
        state.aquaOpen=reduced()?Number(want):clamp(prior+(want?1:-1)*dt/1.12,0,1);
        if((prior===0&&state.aquaOpen>0)||(prior===1&&state.aquaOpen<1))window.TuesdaySound?.glassSlide?.(want);
        if(!want)pearlArmed=true;
        if(want&&pearlArmed&&!blocked&&state.x<=84.2&&state.aquaOpen>0&&Jelly.pearlReady(state)&&hooks.pearl?.()===true)pearlArmed=false;
      }
      walk(dt);
      commaField?.update(state,clock,reduced());
      if(shellBedroom()&&lastCGSurface!=="residence"){shellHeld=false;shellRead=null;findNear(true);}
      if(eveningMoment)eveningMoment.age+=dt;
      if(recognition){
        const a=recognition,F=Rosewater.location,R=RosewaterRecognition;
        a.age+=dt;
        if(a.stage==="notice"&&!reduced()){
          const k=R.ease((a.age-.18)/1.06),ox=state.x,oz=state.z;
          displace(a.start[0]+(a.target[0]-a.start[0])*k-state.x,a.start[1]+(a.target[1]-a.start[1])*k-state.z);
          walkSpeed=dt?Math.min(.5,Math.hypot(state.x-ox,state.z-oz)/dt/2.5):0;
        }
        const want=Math.atan2(state.x-F.x,state.z-F.z);
        state.face=reduced()?want:angle(state.face,want,dt*6);
        if(a.finish&&(a.age>=R.noticeSeconds||reduced())){
          const done=a.finish;a.finish=null;queueMicrotask(()=>{if(recognition===a)done()});
        }
      }
      updateSkyMood(dt);
      const alleyNow=gateApproach()||inAlley();if(!alleyNow&&alleyWas)alleyManual=false;alleyWas=alleyNow;
      if(doorTime!==null){
        doorTime+=dt;const t=Math.min(1,doorTime/.44);
        if(env.door)env.door.r[1]=1.39*t;
        const step=clamp((doorTime-.13)/.65,0,1),smooth=step*step*(3-2*step);
        state.x=doorStart[0]+(3.12-doorStart[0])*smooth;state.z=doorStart[1]+(-4-doorStart[1])*smooth;walkSpeed=step>0&&step<1?.85:0;
        state.yaw=angle(state.yaw,-Math.PI/2,Math.min(1,dt*8));state.face=angle(state.face,-Math.PI/2,dt*10);
      }
      if(ride){ride.pose(actor,clock,reduced());}else{const hopAge=clock-forestHop,hop=state.room==="quay"&&state.z>115&&hopAge>=0&&hopAge<.55?.46*Math.sin(Math.PI*hopAge/.55):0;actor.root.p=[state.x,floorAt(state.x,state.z)+hop,state.z];if(actorShadow)actorShadow.p[1]=.015-hop;canvas.dataset.cgSurface=state.cgSurface||"ground";canvas.dataset.floorY=String(actor.root.p[1].toFixed(3));actor.root.r[1]=state.face;actor.animate(clock,walkSpeed,reduced(),!!carry);
      if(state.room==="coonglove"){
        const wet=state.cgSurface==="pool";actorShadow.visible=!wet;
        actor.swim?.(clock,walkSpeed,reduced(),wet?Math.min(1,-actor.root.p[1]/1.21):0);
        if(Jelly.poolMoment&&wet&&!reduced()){
          const m=Jelly.poolMoment, surprise=m.cue==="approach"?Math.sin(Math.PI*Math.min(1,m.age/.95)):0;
          actor.head.r[2]=.10*Math.sin(m.age*2.2)+.20*surprise;
          actor.arms[0].r[0]-=.56*surprise;actor.arms[1].r[0]-=.56*surprise;
          if(m.cue==="give"){actor.arms[0].r[0]-=.35;actor.arms[1].r[0]-=.35;}
        }
        if(recognition){recognition.pose=RosewaterRecognition.sample(recognition.stage,recognition.age,reduced(),recognition.from);actor.recognitionPose?.(recognition.pose,!!carry);}
        if(eveningMoment){
          const e=eveningMoment,p=e.plan,k=reduced()?1:RosewaterRecognition.ease(e.age/.74),floorY=TuesdayCoast.height(p.level,...p.pos),sitY=floorY+(p.sit?p.seat-.80:0);
          const sx=state.x+(p.pos[0]-state.x)*k,sz=state.z+(p.pos[1]-state.z)*k,sy=floorAt(state.x,state.z)+(sitY-floorAt(state.x,state.z))*k,faceYaw=angle(state.face,p.yaw,k);
          actor.root.p=[sx,sy,sz];actor.root.r=[0,faceYaw,0];
          const sn=e.snuggle;
          if(sn){
            sn.age=(performance.now()-sn.started)/1000;
            const s=OrdinaryEvening.snuggleSample(sn.kind,sn.age,sn.duration,reduced()),hug=sn.kind==="hug";
            actor.eveningPose?.(p.id,hug?0:k,e.age,reduced(),p);
            if(hug){
              const target=OrdinaryEvening.hugTarget(p,TuesdayCoast,s.rock),lie=k*s.lie;
              actor.root.p=[sx+(target.x-sx)*lie,sy+(target.y-sy)*lie,sz+(target.z-sz)*lie];
              actor.root.r=OrdinaryEvening.hugRoot(faceYaw,target.yaw,k*s.turn,lie);
            }
            actor.snugglePose?.(sn.kind,s.amount,sn.age,reduced(),s.rock,s.rub,s.flow,{plan:p,k,leadLeg:OrdinaryEvening.hugLeadLeg(p)});
            if(sn.age>=sn.duration)finishSnuggle();
          }else{actor.eveningPose?.(p.id,k,e.age,reduced(),p);if(p.id==="chalk")actor.chalkCuddle?.(window.AngelChalk?.cuddle?.(),clock,reduced(),k);}
          if(p.sit)actorShadow.visible=false;
        }
      }if(state.room==="upstairs"){LoungeObjects.update(G,clock,reduced(),state);if(state.nulloMoved)NulloHome.update(G,clock,reduced(),state);}if(nulloSeat&&["upstairs","roof","quay"].includes(state.room)){actor.root.p=state.room==="quay"?[NulloHome.pierSeat.x,-.23,NulloHome.pierSeat.z]:state.room==="roof"?[-2.9,-.23,.70]:[loungeSeat?.x??2.56,loungeSeat?.y??-.16,loungeSeat?.z??2.05];actor.root.r[1]=state.room==="roof"?Math.PI/2:loungeSeat?.yaw??0;const sitBlend=state.room==="upstairs"&&!reduced()?clamp((clock-loungeSitAt)/.32,0,1):1;if(state.room==="upstairs")actor.loungePose?.(clock,reduced());else actor.eveningPose?.("ocean",sitBlend,clock,reduced(),{});if(actorShadow)actorShadow.visible=false;if(nulloQuiet&&!reduced()){actor.head.r[1]=.12*Math.sin(clock*.42);actor.head.r[0]=.06*Math.sin(clock*.6);}}carry?.update?.(clock,walkSpeed,reduced());}parkedB?.update?.(clock,reduced());
      if(commaCinematic&&!ride){const k=reduced()?1:clamp((clock-commaCinematic.at)/.35,0,1);actor.root.p[1]-=.28*k;actor.torso.r[0]=-.26*k;actor.head.r[0]=-.25*k;actor.legs.forEach(n=>n.r[0]=.60*k);actor.knees.forEach(n=>n.r[0]=-1.17*k);}
      if(focus&&["nulloPier","nulloLounge","nulloRoof","nulloArcade","signalGhost"].includes(focus.id)&&state.sharedTuesday&&!nulloSeat&&!ride&&!reduced()){actor.head.r[2]=.065*Math.sin(clock*.72);if(state.room==="upstairs")actor.torso.r[0]=-.035-.025*Math.sin(clock*.6);}
      if(actor?.nulloTape){NulloHome.tapeFace(actor.nulloTape,state);actor.nulloTape.visible=state.nulloMoved&&state.nulloTape==="held";if(actor.nulloTape.visible&&!ride&&!carry&&!nulloSeat)actor.arms[1].r[0]=.62;}
      updateAccessories(dt);
      if(argentMoment&&!argentMoment.returning&&heldNode?.visible){
        actor.firstWinPose?.(argentMoment.cue,clock-argentMoment.cueAt,reduced());
        heldNode.r=[-actor.arms[0].r[0],0,-actor.arms[0].r[2]];
      }
      mountUpdate?.(clock,reduced(),state);
      window.TuesdaySound?.setListener?.(state);
      const storm=window.TuesdayExpansion.stormActive(state),wet=window.TuesdayExpansion.wetness(state);
      const skyLive=skyMood.live===true,moonMood=skyLive?skyMood:{energy:0,kick:0,swirl:0,hue:.45,grow:1,live:false};
      env.animate?.(clock,reduced(),(state.room==="quay"||state.room==="roof"||state.room==="coonglove")&&storm,wet,moonMood,state.skyHours);
      env.pearl?.(state,clock,reduced());env.jelly?.(state,clock,reduced(),actor);updateShell(dt);env.coast?.update(clock,reduced(),state.room==="roof"?{...state,x:state.x+TuesdayPlaces.roofOrigin[0],z:state.z+TuesdayPlaces.roofOrigin[2]}:state,state.room!=="roof"&&!ride&&walkSpeed>.05);if(residentCoast?.owner===state)sceneRoot.poolRGB=residentCoast.world.poolRGB;if(window.AngelChalk&&state.room==="coonglove"){window.AngelChalk.update(state,clock,reduced());const chalkMoment=window.AngelChalk.takeMoment?.();if(chalkMoment)hooks.chalk?.(chalkMoment);findNear();}
      if(env.tideRings){
        // Preserve the one-shot victory framing; only the cabinet-local effect loops.
        const ongoing=state.best===3&&window.TuesdayExpansion.stormActive(state),fresh=Number.isFinite(tideAt)&&clock-tideAt<4.8;
        env.tideRings.forEach((r,i)=>{
          let age=clock-tideAt-i*.65;
          if(ongoing&&!fresh)age=((clock-i*1.4)%4.2+4.2)%4.2;
          r.visible=reduced()?(ongoing||(fresh&&i===0)):(ongoing||fresh)&&age>=0&&age<3.5;
          const t=reduced()?(ongoing?.18+i*.29:.5):Math.max(0,Math.min(1,age/3.5));
          r.p[1]=1.73+t*1.55;r.s=[.55+t*.65,.55+t*.65,.55+t*.65];r.r[1]=t*.8+i*.4;
        });
      }
      if(env.gate)env.gate.r[1]=state.serviceGateUnlocked?Math.PI/2:0;if(env.rearGate)env.rearGate.r[1]=state.serviceGateUnlocked?Math.PI/2:0;
      if(receiver?.arcs)receiver.arcs.visible=pressure&&!reduced();if(receiver?.activation){const age=clock-pressAt;receiver.activation.visible=state.receiverInteractionUnlocked;receiver.activation.p[1]=.154-(age>=0&&age<.42?.027*Math.sin(age*Math.PI/.42):0);if(receiver.buttonPulse){receiver.buttonPulse.visible=state.receiverInteractionUnlocked&&!state.transmissionCaptured;const v=reduced()?1:1+.22*(.5+.5*Math.sin(clock*3.2));receiver.buttonPulse.s=[v,1,v];}}
      if(receiver?.captureRings){
        const ready=captureReady&&!state.transmissionCaptured;
        receiver.captureRings.forEach((r,i)=>{
          const age=((clock-captureAt-i*.56)%2.5+2.5)%2.5,t=reduced()?.18+i*.30:age/2.5;
          r.visible=ready&&(reduced()||clock-captureAt>=i*.56)&&t<.92;
          r.p=[.27,.675+t*.73,-.12];const size=.65+t*1.65;r.s=[size,1,size];r.r[1]=t*.9+i*.28;
        });
        canvas.dataset.captureCue=String(receiver.captureRings.some(r=>r.visible));
      }else canvas.dataset.captureCue="false";
      if(env.strike){const age=clock-strikeAt,still=reduced(),impact=age>=0&&age<2.8;env.strike.visible=age>=0&&age<(still?.7:2.8);if(env.strike.boltField){const b=env.strike.boltField;b.visible=age<(still?.7:1.45);const decay=still?0:Math.max(0,1-age/1.45);b.r=[.10*decay*Math.sin(age*9),.7*decay*Math.sin(age*5),.12*decay*Math.cos(age*7)];b.s=[1+decay*.13*Math.sin(age*8),1,1+decay*.12*Math.cos(age*7)];}if(env.strike.sparks){env.strike.sparks.visible=!still&&impact;const tail=Math.max(0,1-age/2.8),spread=1+Math.min(Math.max(age,0),1.3)*.65;env.strike.sparks.s=[spread*tail+.15,Math.max(.12,tail),spread*tail+.15];env.strike.sparks.r=[0,age*1.7,0];env.strike.sparks.p=[.18*tail*Math.sin(age*7),.05+.25*tail*Math.abs(Math.sin(age*6)),.18*tail*Math.cos(age*7)];}if(env.dumpster){const t=impact&&!still?Math.exp(-age*1.4):0;env.dumpster.p=[13.94+.27*t*Math.sin(age*13),.34*t*Math.abs(Math.sin(age*11)), -8.10+.20*t*Math.sin(age*9)];if(!t)env.dumpster.p=[13.94,0,-8.10];env.dumpster.r=[t*.25*Math.cos(age*11),t*.22*Math.sin(age*8),t*.36*Math.sin(age*14)];if(!t)env.dumpster.r=[0,0,0];}}
      if(nullo){const life=loungeLife?.tick(dt,state,{freeze:!!focus||blocked&&!nulloQuiet,still:reduced()});const home=life||NulloHome.location(state.room,state);if(life){Object.assign(NulloHome.ghost,{x:life.x,z:life.z,y:life.y});if(clock>=loungeScan){loungeScan=clock+.25;findNear();}}
        const near=Math.hypot(state.x-home.x,state.z-home.z)<2.45;
        if(state.sharedTuesday&&!focus&&!nulloSeat){if(near!==nulloWasNear){expression=near?"recognition":"departure";expressionAt=clock;nulloWasNear=near;}else if(clock-expressionAt>2.5){expression=state.room==="upstairs"&&NulloHome.signalSample().bass>.025?"listening":state.room==="roof"?"shared":state.room==="quay"?(state.nulloResidence==="pier"?"shared":"repair"):"focus";}}
        if(nulloQuiet&&!focus)expression=life?(life.seat?"relaxation":life.activity==="resonator"?"listening":"shared"):"relaxation";
        if(life&&!focus&&!nulloQuiet&&clock-expressionAt>2.5)expression=life.seat?"relaxation":life.activity==="resonator"?"listening":life.activity==="collection"?"curious":"shared";
        const relaxed=expression==="relaxation",shared=expression==="shared",listening=expression==="listening",repair=expression==="repair",departure=expression==="departure",bass=NulloHome.signalSample().bass;
        const age=clock-expressionAt,still=reduced(),recognition=expression==="recognition",excited=expression==="excited",startle=expression==="startle",curious=expression==="curious";
        const shock=startle&&age<2.7&&!still?Math.exp(-age*1.2):0;
        nullo.p[0]=home.x+shock*.42*Math.sin(Math.min(1,age/.18)*Math.PI/2);nullo.p[2]=home.z+shock*.32;
        nullo.p[1]=(life?.y??1.16)+(still?0:Math.sin(clock*(relaxed?.7:1.7))*(relaxed?.012:.035)+(recognition&&age<2?.06*Math.sin(age*Math.PI/2):shock*(.42+.32*Math.abs(Math.sin(age*8)))));
        const toward=Math.atan2((loungeSeat?.x??state.x)-home.x,(loungeSeat?.z??state.z)-home.z);nullo.r[1]=angle(nullo.r[1],life&&!focus?life.yaw:(expression==="focus"||shared&&Math.sin(clock*.55)<.45||listening||relaxed||repair)?(state.room==="upstairs"?Math.atan2(home.x-2.56,home.z+.65):state.room==="roof"?Math.PI/2:state.room==="shop"?-Math.PI/2:state.nulloResidence==="pier"?0:Math.atan2(.70,-.65)):toward,still?1:dt*5);
        if(nullo.hands){nullo.hands.children.forEach((h,i)=>{h.p[1]=shock?.30+.24*shock:repair&&!still?.015+.075*Math.sin(clock*2.4+i*1.8):excited&&!still&&age>1?.48+Math.sin(clock*5+i)*.025:-.07;h.p[0]=(i?1:-1)*(.34+.23*shock-(repair&&!still?.035*Math.sin(clock*2+i):0));});}
        nullo.body.r[2]=still?0:relaxed?.025*Math.sin(clock*.6):shared?.06*Math.sin(clock*.7):repair?.09*Math.sin(clock*2.2):curious?.13:shock?-.65*shock+.22*shock*Math.sin(age*17):0;
        const orient=curious?(age<.35?-.17*Math.sin(age/.35*Math.PI):.52+.21*Math.exp(-(age-.35)*1.4)*Math.sin((age-.35)*7)):recognition?-.24:expression==="focus"?.52:.10;
        nullo.halo.r[2]=still?0:shock?.85*shock*Math.cos(age*11):excited?Math.sin(clock*7)*.42:orient;
        const swell=still?1:recognition&&age<2?1+.18*Math.sin(Math.PI*age/2):listening?1+.16*bass:relaxed?.95:departure&&age<2?1+.12*Math.sin(Math.PI*age/2):1;nullo.halo.s=[swell,1,swell];
        nullo.halo.p[1]=.64+.28*shock;nullo.halo.p[0]=.16*shock;
        nullo.halo.r[1]=still?0:shock?clock*.18+shock*2.4*Math.sin(age*8):excited?clock*3:clock*.18;
        nullo.eyes.children.forEach(e=>e.s=[.065*(1+(startle?.55:0)),.105*(1+(startle?.8:0)),.016]);
        const waves=listening||repair||expression==="focus"||(curious&&age>1.4)||(recognition&&age<.45);nullo.waves.visible=waves;nullo.eyes.visible=!waves;
        nullo.waves.children.forEach((n,i)=>{const row=n.waveRow??Math.floor(i/12),idx=n.waveIndex??i%12,phase=idx*.84+clock*2*Math.PI/[1.7,-2.6,5.2][row];n.p[1]=.21-row*.085+(still?0:row===1?Math.asin(Math.sin(phase))*.018:Math.sin(phase)*(.025+(listening?bass*.045:0)));});
        nullo.fragments.r[1]=still?0:clock*(excited?2.5:.25);nullo.fragments.s=[shock?1+2.4*shock:excited?1.5:1,1+shock,shock?1+2.4*shock:excited?1.5:1];
        // Invitation is distinct from the authored NE-003 recognition animation.
        const invite=window.TuesdayExpansion.friendshipReady(state)&&!blocked&&Math.hypot(state.x-14.45,state.z+5.10)<4.5;
        nullo.invitationRings.forEach((ring,i)=>{
          const t=still?.24+i*.4:((clock-i*1.35)%2.7+2.7)%2.7/2.7;
          ring.visible=invite&&t<.90;ring.p=[0,.64+t*.46,0];const size=.88+t*.85;ring.s=[size,1,size];ring.r=[0,(still?0:clock*.2)+i*.5,-.22];
        });        canvas.dataset.friendshipCue=String(invite);
        [nullo.pulse,nullo.pulse2].forEach((ring,i)=>{const a=age-i*.65;ring.visible=!still&&(recognition||departure)&&a>=.18&&a<1.65;const sc=.85+Math.max(0,a-.18)*1.1;ring.s=[sc,sc,sc];});
        if(env.lid)env.lid.r[2]=shock?shock*(.60+.52*Math.sin(age*13)):!still&&window.TuesdayExpansion.stormActive(state)?Math.sin(clock*13)*.009:0;
        if(startle&&age<.85&&!still)actor.root.r[1]=state.face+Math.sin(age*Math.PI/.85)*.13;
      }
      if(ghost){const uneasy=storm,still=reduced(),tremor=uneasy&&!still?.65+.35*Math.sin(clock*3.1):0;
        ghost.p[0]=2.46+(still?0:Math.sin(clock*19)*.071*tremor);ghost.p[1]=1.35+(still?0:Math.sin(clock*1.7)*.045+Math.sin(clock*17)*.043*tremor)-(uneasy?.045:0);
        // Both cups and saucers rock with the Keeper's actual tremor phase.
        cups.forEach(({model,x,y,z,scale})=>{
          const shake=Math.sin(clock*19)*tremor,rock=Math.sin(clock*18)*tremor;
          model.p=[x+.024*shake,y+.157*scale*Math.abs(Math.sin(.095*rock)),z+.008*rock];
          model.r=[.018*shake,0,.095*rock];
        });
        ghost.r[2]=uneasy?(still?.13:.09+Math.sin(clock*18)*.14*tremor):still?0:Math.sin(clock*1.4)*.035;
        const target=focus?.id==="ghost"?Math.atan2(state.x-2.46,state.z+1.62):uneasy?.35+Math.sin(clock*1.6)*.24:-.29;ghost.r[1]=angle(ghost.r[1],target,still?1:dt*6);
        if(ghost.body){ghost.body.s=[uneasy?1.07:1,uneasy?.88:1,1];ghost.eyes.forEach(e=>{e.s=[.044*(uneasy?1.65:1),.083*(uneasy?1.65:1),.024];});ghost.mouth.s=[.034*(uneasy?1.25:1),.014*(uneasy?3.5:1),.008];ghost.hands.forEach((h,i)=>{const k=i?1:-1;h.p=[k*(uneasy?.235:.31),uneasy?.23+(still?0:Math.sin(clock*14+i)*.018):.04,uneasy?.19:0];h.r[2]=k*(uneasy?1.1:.57);});ghost.halo.r[2]=uneasy?(still?.18:Math.sin(clock*12)*.23):0;ghost.halo.p[1]=.477+(still?0:uneasy?Math.sin(clock*13)*.025:0);ghost.fearMarks.visible=uneasy;}
      }
      if(keeper){const info=keeper.update(clock,dt,reduced(),storm,state.weatherCleared&&state.firstSignalEncounterComplete&&!state.keeperQuietOpened);canvas.dataset.keeperAura=info.power.toFixed(3);canvas.dataset.keeperHaloYaw=info.spin.toFixed(4);canvas.dataset.keeperRecovery=info.age.toFixed(2);}
      // The original first encounter is now performed rather than merely described.
      if(ghost&&keeperAct){
        const age=clock-keeperAct.at,still=reduced(),u=clamp(age/.85,0,1),ease=u*u*(3-2*u);
        if(keeperAct.kind==="cup"){
          const c=cups[1];keeperCupTurn=.93*ease;c.model.r[1]=keeperCupTurn;c.model.r[2]+=.045*(Math.sin(age*24)*Math.exp(-Math.pow((age-1.04)/.32,2)));
          const hand=ghost.hands[0];hand.p=[-.60,.02,.23];hand.r[2]=-.92;
          if(age>=.78&&keeperAct.taps<1){keeperAct.taps=1;window.TuesdaySound?.porcelainChime?.(.28);}
          if(age>=1.12&&keeperAct.taps<2){keeperAct.taps=2;window.TuesdaySound?.porcelainChime?.(.22);}
          if(age>1.4)keeperAct=null;
        }else if(keeperAct.kind==="stool"){
          ghost.r[1]=angle(ghost.r[1],Math.atan2(1.4-ghost.p[0],-.7-ghost.p[2]),still?1:dt*5);
          if(age>1.8)keeperAct=null;
        }else if(keeperAct.kind==="sugar"){
          const q=still?1:clamp(age/.9,0,1);
          if(keeperSugar){const a=keeperAct.from,b=[2.25,1.12,-1.37];keeperSugar.p=a.map((v,i)=>v+(b[i]-v)*q+(i===1?.11*Math.sin(Math.PI*q):0));keeperSugar.visible=!still&&age<1.04;}
          if(age>4.2)keeperAct=null;
        }
      }
      if(ghost&&cups[1])cups[1].model.r[1]=keeperCupTurn;
      {const target=keeperAct?.kind==="sugar"?1:0;keeperViolet+=(target-keeperViolet)*(reduced()?1:Math.min(1,dt*(target?3.3:1.45)));}
      // Keeper's ordinary storm poses run first; this short, temporary expression
      // layer overrides only Argent's body during the first-win scene.
      if(ghost&&argentMoment){
        const a=argentMoment,age=clock-a.at,phase=clock-a.cueAt,still=reduced(),
        ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
        const mix=a.returning?1-ease((clock-a.returnAt)/1.15):still?1:ease(age/1.18);
        const happy=a.cue==="celebrate"||a.cue==="laugh",hop=still||a.returning?0:happy?Math.sin(Math.PI*clamp(phase/1.12,0,1))*.20:0;
        ghost.p=[2.46+(a.x-2.46)*mix,1.35+hop+(still?0:.045*Math.sin(clock*2))*mix,-1.62+(a.z+1.62)*mix];
        if(!a.returning){
          ghost.r[2]=still?0:happy?Math.sin(phase*5)*.10*Math.max(0,1-phase/2):a.cue==="hesitate"?-.10:0;
          ghost.r[1]=angle(ghost.r[1],Math.atan2(state.x-ghost.p[0],state.z-ghost.p[2]),still?1:dt*8);
          const raise=happy?.28:a.cue==="introduce"?.14:.06;
          ghost.body.s=[1+hop*.18,1-hop*.22,1];
          ghost.eyes.forEach(e=>e.s=[.044*(happy?1.12:1),.083*(happy?.73:1),.024]);
          ghost.mouth.s=[.034*(happy?1.6:1),.014*(happy?1.8:1),.008];
          ghost.hands.forEach((h,i)=>{const k=i?1:-1;h.p=[k*.32,.04+raise+(still?0:happy?.045*Math.sin(phase*7+i):0),.04];h.r[2]=k*(.57+raise*1.6);});
          ghost.fearMarks.visible=false;
        }
        if(a.returning&&(mix<=0||still)){argentMoment=null;canvas.dataset.argentWin="";}
      }
      if(animal){
        animal.r[1]=.20+(reduced()?0:Math.sin(clock*.72)*.09);
        const petAge=clock-petAt,petting=!!animal.eyesHappy&&petAge>=0&&petAge<PET_TIME,still=reduced();
        canvas.dataset.raccoonPet=petting?"happy":"calm";
        if(animal.eyes&&animal.eyesHappy){animal.eyes.visible=!petting;animal.eyesHappy.visible=petting;}
        if(animal.sparkles)animal.sparkles.forEach(sp=>{
          if(!petting){sp.visible=false;return;}
          sp.visible=true;
          const cam=eye||[animal.p[0],animal.p[1]+1.4,animal.p[2]+4];
          sp.r[0]=-Math.atan2(cam[1]-(animal.p[1]+.5),Math.hypot(cam[0]-animal.p[0],cam[2]-animal.p[2]));
          sp.r[1]=Math.atan2(cam[0]-animal.p[0],cam[2]-animal.p[2])-animal.r[1];sp.r[2]=0;
          if(still){sp.p=[...sp.home];sp.s=[.8,.8,1];sp.opacity=.95;return;}
          const cyc=((petAge+sp.phase*sp.period)%sp.period+sp.period)%sp.period/sp.period,tw=Math.pow(Math.sin(Math.PI*cyc),.65);
          sp.p=[sp.home[0]+Math.sin(clock*1.7+sp.phase*4)*.018,sp.home[1]+Math.cos(clock*1.3+sp.phase*3)*.02,sp.home[2]];
          sp.s=[.3+.85*tw,.3+.85*tw,1];sp.opacity=.1+.9*tw;
        });
      }
      if(charm)charm.p[1]=1.14+(reduced()?0:Math.sin(clock*1.35)*.034);
      if(nulloQuiet&&state.room==="upstairs"&&actor?.root)actor.root.visible=!!focus||tvClose||seatCamera?.mode==="actor";
      const [newEye,newAim,newRoll]=cameraPose(),gateSweep=!cinematic&&!focus&&!alleyManual&&alleyNow;
      const crossing=gateSweep&&eye&&((state.x>5.75&&eye[0]<5.4)||(state.x<=5.75&&eye[2]<-10.85));
      const surfaceChange=state.room==="coonglove"&&lastCGSurface!==(state.cgSurface||"ground");
      const doorwayCross=surfaceChange&&(lastCGSurface==="residence"||state.cgSurface==="residence");
      lastCGSurface=state.cgSurface||"ground";
      const mix=snap||reduced()||crossing||doorwayCross?1:Math.min(1,dt*(gateSweep?7:12));
      const wantRoll=newRoll||0;
      if(!eye||(nulloQuiet&&state.room==="upstairs")||(nulloQuiet&&seatCamera&&!tvClose)){eye=newEye;look=newAim;rideRoll=wantRoll;}else{for(let i=0;i<3;i++){eye[i]+=(newEye[i]-eye[i])*mix;look[i]+=(newAim[i]-look[i])*mix;}rideRoll=snap||reduced()?wantRoll:(rideRoll??0)+((wantRoll-(rideRoll??0))*Math.min(1,dt*12));}
      if(state.room==="quay"&&SwimmingComma.distance(state)<30){eye[1]=Math.max(eye[1],floorAt(eye[0],eye[2])+.38);}
      const roll=rideRoll||0;
      // A small cinematic three-quarter turn reveals both faces without moving either character.
      if(ghost&&focus?.id==="ghost"){
        const fijiLens=Math.atan2(state.x-eye[0],state.z-eye[2]),ghostLens=Math.atan2(eye[0]-ghost.p[0],eye[2]-ghost.p[2]);
        actor.root.r[1]=angle(state.face,fijiLens,focus.argentWin ? .66 : .38);const toward=Math.atan2(state.x-ghost.p[0],state.z-ghost.p[2]);ghost.r[1]=angle(toward,ghostLens,focus.argentWin ? .60 : .46);
      }
      const outside=state.room==="roof"||state.room==="quay"||state.room==="freeride";
      const targetFov=(eveningMoment?OrdinaryEvening.orbitShot(eveningMoment.plan,canvas.width/canvas.height,eveningMoment.camera,undefined,eveningMoment.snuggle).fov:null)||(recognition?RosewaterRecognition.shot(state,Rosewater.location,recognition.stage,canvas.width/canvas.height).fov:null)||commaCinematic?.fov||(focus?.id==="tvFragment"?.62:null)||(tvClose?.59:null)||(nulloQuiet&&state.room==="upstairs"&&seatCamera?.mode==="room"?clamp(seatCamera.distance/2.3*.95,.58,1.25):null)||cinematic?.fov||((inAlley()||gateApproach())?(alleyManual?(window.innerWidth<560?1.18:1.05):(window.innerWidth<560?1.20:1.10)):(window.innerWidth<560?1.04:.92));currentFov=currentFov===null||snap||reduced()?targetFov:currentFov+(targetFov-currentFov)*Math.min(1,dt*6);const fov=currentFov;
      if(hooks.film){const corners=receiver?.optical?.visible&&cinematic&&[[-.225,.0725],[.225,.0725],[.225,-.0725],[-.225,-.0725]].map(([x,y])=>G.project([15.15+x,.91+y,-6.025],eye,look,canvas.width/canvas.height,fov));hooks.film(corners&&corners.every(Boolean)?corners.map(([x,y])=>[x*canvas.clientWidth,y*canvas.clientHeight]):null);}
      if(hooks.deck){const pt=receiver&&G.project?.([15.02,.998,-5.82],eye,look,canvas.width/canvas.height,fov);hooks.deck(pt?{x:pt[0]*canvas.clientWidth,y:pt[1]*canvas.clientHeight}:null);}
      
      const coastalView=state.room==="roof"||state.room==="freeride"||state.room==="coonglove"||(state.room==="quay"&&(state.x>=24||window.AngelUnified?.inCity(state.x,state.z)));
      const roofOffset=state.room==="roof"?TuesdayPlaces.roofOrigin:null;
      const renderEye=roofOffset?eye.map((v,i)=>v+roofOffset[i]):eye,renderAim=roofOffset?look.map((v,i)=>v+roofOffset[i]):look;
      const celestial=window.AngelSky?.update(env,state,renderEye,skyDt,reduced())||(["upstairs","shop"].includes(state.room)?{...window.AngelSky?.sample(state.skyHours),phases:[0,0]}:null),skyMoons=celestial?.moons||[];
      if(celestial)canvas.dataset.skyHour=celestial.h.toFixed(3);
      const rainbow=(outside||state.room==="coonglove")&&!storm?(window.AngelSky?.rainbowAmount(state,reduced())||0):0;
      canvas.dataset.rainbow=rainbow.toFixed(3);
      const timeReadout=document.getElementById?.("sky-clock");
      const timeText=window.AngelSky?.timeText(state.skyHours),timePeriod=window.AngelSky?.clockPeriod?.(state.skyHours)||"";
      if(timeReadout&&timeText&&timeReadout.dataset&&(timeReadout.dataset.time!==timeText||timeReadout.dataset.period!==timePeriod)){
        const timeLabel=window.AngelSky.clockLabel?.(state.skyHours)||(timeText+" "+timePeriod).trim(),timeISO=window.AngelSky.clock24?.(state.skyHours)||timeText;
        timeReadout.dataset.time=timeText;timeReadout.dataset.period=timePeriod;
        timeReadout.setAttribute("aria-label",timeLabel);timeReadout.setAttribute("datetime",timeISO);
        timeReadout.innerHTML=window.AngelSky.clockMarkup?window.AngelSky.clockMarkup(state.skyHours):timeLabel;
      }
      canvas.dataset.skyGrow=(skyLive?skyMood.grow:1).toFixed(3);
      render.draw(renderEye,renderAim,{fov,roll,coast:coastalView,exterior:outside||state.room==="coonglove",storm:(outside||state.room==="coonglove")&&storm,rainbow,time:reduced()?0:clock,
        fog:outside||state.room==="coonglove"?"#a47dae":"#614760",density:state.room==="roof"?.00125:outside||state.room==="coonglove"?.006:.018,mood:skyLive?skyMood:moonMood,moons:skyMoons,celestial:["upstairs","shop"].includes(state.room)&&celestial?{...celestial,dark:Math.min(1,(celestial.dark??0)*(state.room==="shop"?1.55:1.22))}:celestial,lux:window.AngelLux?.sample(celestial),bow:window.AngelLux?[AngelLux.defaults.outerBow,AngelLux.defaults.prismRays]:undefined});
      copyBedroomPreview();
      // Chromatic ride wake: 2D layer over the world canvas, aligned with the same camera.
      if(trailCanvas){
        if(ride?.paint){const tw=canvas.clientWidth,th=canvas.clientHeight;if(tw&&th){if(trailCanvas.width!==tw||trailCanvas.height!==th){trailCanvas.width=tw;trailCanvas.height=th;}ride.paint(trailCtx,{eye,aim:look,fov,width:tw,height:th,still:reduced(),roll});trailCanvas.dataset.drawn="1";}}
        else if(trailCanvas.dataset.drawn==="1"){trailCtx.clearRect(0,0,trailCanvas.width,trailCanvas.height);trailCanvas.dataset.drawn="0";}
      }
      keeper?.paint(eye,look,fov);
      if(hooks.holo&&window.ClawHolo){
        const world=state.room==="shop"?window.ClawHolo.corners():null;
        const pts=world&&world.map(v=>G.project(v,eye,look,canvas.width/canvas.height,fov));
        hooks.holo(pts&&pts.every(Boolean)?{pts:pts.map(q=>[q[0]*canvas.clientWidth,q[1]*canvas.clientHeight]),front:window.ClawHolo.front(eye)}:null);
      }
      // EchoDDT TV stack hologram (24 Dec 2026): the park hook gets the live
      // chase camera so the big plane can be hit-tested while the rider stands
      // under the Signalwave billboards.
      if(hooks.echoHolo&&window.EchoHolo){
        hooks.echoHolo(state.room==="quay"&&window.AngelUnified?.inCity(state.x,state.z)?{eye:AngelUnified.localPoint(eye),aim:AngelUnified.localPoint(look),aspect:canvas.width/canvas.height,fov,roll,w:canvas.clientWidth,h:canvas.clientHeight}:state.room==="freeride"?{eye,aim:look,aspect:canvas.width/canvas.height,fov,roll,w:canvas.clientWidth,h:canvas.clientHeight}:null);
      }
    }
    const visit=window.TuesdayCoast?.garden?.companion();
    function tick(now){
      frame=requestAnimationFrame(tick);
      if(!active||document.hidden||!state){last=0;if(ride)Mob?.silence();return;}
      // WebGL draws on every animation frame (4 ms only drops a double callback in one frame).
      // The software fallback keeps a ~30 fps cap so a slow machine stays responsive.
      if(last&&render.mode!=="WebGL"&&now-last<33)return;
      const elapsed=last?Math.max(0,(now-last)/1000):0,dt=Math.min(.12,elapsed);last=now;
      if(blocked&&!focus&&!cinematic&&doorTime===null&&hooks.covered())return;
      if(visit&&!blocked&&!cinematic&&!focus&&!ride&&!recognition&&!eveningMoment){
        const event=visit(state,dt);
        if(event)hooks.care?.(event);
      }
      frameOnce(dt,false,bedroomEdit||boxOpen?0:elapsed);
    }
    function hitRaccoonHead(clientX,clientY){
      if(!animal||!eye||!look||!G.project)return false;
      const rect=canvas.getBoundingClientRect?canvas.getBoundingClientRect():{left:0,top:0,width:canvas.clientWidth||1,height:canvas.clientHeight||1};
      if(!rect.width||!rect.height||!canvas.width||!canvas.height)return false;
      const s=animal.s[0],yaw=animal.r[1],c=Math.cos(yaw),sn=Math.sin(yaw),ly=.465,lz=.29;
      const hx=animal.p[0]+sn*s*lz,hy=animal.p[1]+s*ly,hz=animal.p[2]+c*s*lz;
      const aspect=canvas.width/canvas.height,fov=currentFov??.92;
      const p=G.project([hx,hy,hz],eye,look,aspect,fov);if(!p)return false;
      const vx=look[0]-eye[0],vy=look[1]-eye[1],vz=look[2]-eye[2],vl=Math.hypot(vx,vy,vz)||1,dx=vx/vl,dz=vz/vl,rl=Math.hypot(dz,dx)||1;
      const p2=G.project([hx-dz/rl*.25*s,hy,hz+dx/rl*.25*s],eye,look,aspect,fov);if(!p2)return false;
      const cx=p[0]*rect.width,cy=p[1]*rect.height,rad=Math.hypot((p2[0]-p[0])*rect.width,(p2[1]-p[1])*rect.height);
      return rad>0&&Math.hypot(clientX-rect.left-cx,clientY-rect.top-cy)<=rad*1.06;
    }
    canvas.addEventListener("pointerdown",e=>{
      if(!active||(blocked&&!eveningMoment&&!nulloQuiet)||ride||e.button!==0)return;
      if(hitRaccoonHead(e.clientX,e.clientY)){petAt=clock;canvas.dataset.raccoonPet="happy";}
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove",e=>{
      if(!drag||e.pointerId!==drag.id||(blocked&&!eveningMoment&&!nulloQuiet))return;
      if(nulloQuiet){if(focus)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)<(seatCamera?2:5))return;const c=seatOrbitStart();if(!c)return;c.yaw-=dx*.008*prefs.sensitivity*(prefs.invertX?-1:1);c.pitch=c.mode==="room"?clamp(c.pitch-dy*.008*prefs.sensitivity*(prefs.invertY?-1:1),-1.40,1.40):clamp(c.pitch+dy*.008*prefs.sensitivity*(prefs.invertY?-1:1),-.42,1.08);drag.x=e.clientX;drag.y=e.clientY;return;}
      if(eveningMoment){const c=eveningMoment.camera;c.manual=true;c.yaw-=(e.clientX-drag.x)*.008*prefs.sensitivity*(prefs.invertX?-1:1);c.pitch=clamp(c.pitch+(e.clientY-drag.y)*.008*prefs.sensitivity*(prefs.invertY?-1:1),-.48,1.03);drag.x=e.clientX;drag.y=e.clientY;return;}
      if(!alleyManual&&(gateApproach()||inAlley())){const [e0]=guidedAlleyCamera();state.yaw=Math.atan2(e0[0]-state.x,e0[2]-state.z);alleyManual=true;}
      state.yaw-=(e.clientX-drag.x)*.008*prefs.sensitivity*(prefs.invertX?-1:1);
      walkPitch=clamp(walkPitch+(e.clientY-drag.y)*.008*prefs.sensitivity*(prefs.invertY?-1:1),PITCH_MIN,PITCH_MAX);
      drag.x=e.clientX;drag.y=e.clientY;hooks.moved();
    });
    canvas.addEventListener("lostpointercapture",()=>{drag=null;});
    canvas.addEventListener("pointerup",()=>{drag=null;});
    canvas.addEventListener("wheel",e=>{
      if(!active||(blocked&&!eveningMoment&&!nulloQuiet)||ride||e.ctrlKey)return;e.preventDefault();
      const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?160:1);
      if(nulloQuiet){if(focus)return;const c=seatOrbitStart();if(c)c.distance=clamp(c.distance*Math.exp(delta*.0014),1.1,4);return;}
      if(eveningMoment){const c=eveningMoment.camera;c.manual=true;c.distance=clamp(c.distance*Math.exp(delta*.0014),1.35,5.4);return;}
      travel=clamp(travel+delta*.0075,-3,3);
    },{passive:false});
    window.addEventListener("blur",()=>{clearKeys();if(ride)Mob?.silence();});document.addEventListener("visibilitychange",()=>{clearKeys();if(ride)Mob?.silence();});
    // Ending a snuggle restores the world plushie, drops the held copy and hands the
    // camera back to the ordinary bedside framing. The rest overlay stays open.
    function releaseSnuggle(restoreCamera=true){
      const e=eveningMoment,sn=e?.snuggle;if(!sn)return false;
      e.snuggle=null;canvas.dataset.eveningSnuggle="";
      showPlush(sn.id,true);actor?.setHeldPlush?.(null);
      if(restoreCamera){e.camera=OrdinaryEvening.cameraControls(e.plan,canvas.width/canvas.height,null);eye=null;look=null;}
      hooks.snuggle?.(null);return true;
    }
    function finishSnuggle(){return releaseSnuggle(true);}
    function seatBed(lx,lz){
      if(!eveningMoment||eveningMoment.plan.id!=="bed"||eveningMoment.snuggle)return false;
      const base=OrdinaryEvening.plans(TuesdayCoast).find(p=>p.id==="bed");if(!base)return false;
      const plan={...base,...OrdinaryEvening.bedSeat(lx,lz,TuesdayCoast)};
      const spot=OrdinaryEvening.bedApproachForSeat(lx,lz,TuesdayCoast)||base.approaches.slice().sort((a,b)=>Math.hypot(a[0]-plan.pos[0],a[1]-plan.pos[1])-Math.hypot(b[0]-plan.pos[0],b[1]-plan.pos[1]))[0];
      eveningMoment.approach=spot?[spot[0],spot[1]]:eveningMoment.approach;
      eveningMoment.plan=plan;eveningMoment.age=Math.min(eveningMoment.age,.35);
      eveningMoment.camera=OrdinaryEvening.cameraControls(plan,canvas.width/canvas.height,null);
      eye=null;look=null;canvas.dataset.eveningMoment="bed";return true;
    }
    const observer=new ResizeObserver(()=>{resize();if(active&&state&&blocked)frameOnce(0,true);});observer.observe(canvas);
    frame=requestAnimationFrame(tick);
    return {shellCarry,shellHeld:()=>shellHeld,shellReadStart,shellReadEnd,argentWinCue(cue,o){if(!ghost)return;if(!argentMoment||argentMoment.returning)argentMoment={x:o.x,z:o.z,at:clock,cueAt:clock,cue};argentMoment.cue=cue;argentMoment.cueAt=clock;keeper?.cue(cue==="celebrate"||cue==="laugh"||cue==="introduce");canvas.dataset.argentWin=cue;},
      argentWinEnd(){if(argentMoment&&!argentMoment.returning){argentMoment.returning=true;argentMoment.returnAt=clock;actor?.clearFirstWinPose?.();canvas.dataset.argentWin="return";}},
      keeperStage(kind){if(!ghost)return;if(keeperSugar)keeperSugar.visible=false;keeperAct=kind?{kind,at:clock,taps:0,from:heldNode?handPoint():[state.x,1.05,state.z]}:null;},keeperStart(done=false){keeper?.start(clock,done);},keeperCue(v){keeper?.cue(v);},keeperAge(){return keeper?.age(clock)??20;},setRoom,resumeDoorWalk(handoff){if(!handoff||blocked||!active)return;for(const key of handoff.keys)keys.add(key);travel=handoff.travel;},hasResidentCoast:()=>residentCoast?.owner===state,preferences(p){prefs=p;resize();},setActive(v){if(!v){keeper?.clear();Mob?.silence();if(eveningMoment){if(eveningMoment.plan.id==="chalk")window.AngelChalk?.endSit?.(state);releaseSnuggle(false);}eveningMoment=null;actor?.clearEvening?.();canvas.dataset.eveningMoment="";canvas.dataset.eveningSnuggle="";}active=v;last=0;clearKeys();},setBlocked(v){blocked=v;if(v)Mob?.silence();clearKeys();},
      key(k,down){if(down&&active&&!blocked){if(!ride&&k===" "&&state?.room==="quay"&&state.z>115&&!keys.has(k)&&clock-forestHop>.57)forestHop=clock;if(ride&&!keys.has(k)){ride.remember(k);if(prefs.audioEnabled)Mob.audio(prefs,true)?.unlock();}keys.add(k);}else keys.delete(k);},
      isRiding(){return !!ride;},isCarrying(){return !!carry;},rideStatus(){return ride?.status()||null;},
      startQuayRide(){return mountBoard();},endQuayRide(){return stepOffBoard();},parkRide,mountBoard,stepOffBoard,pickUpWallBoard,pickUpParked,parkCarried,nearParked,syncBoard,rideStopReady,refreshPlushies,bedroomPreviewStart,bedroomPreview,bedroomPreviewEnd,treasureGesture,keepsakeBox(open,target){
        if(open){
          if(!boxView)boxView={prior:cinematic};boxView.target=target;boxView.ctx=target?.getContext?.("2d");boxOpen=true;
          const at=window.Inhabiting?.boxAt?.()||{x:70.62,y:5.196,z:19.11,yaw:0},a=at.yaw||0;
          cinematic={eye:[at.x+Math.cos(a)*1.32+Math.sin(a)*.48,at.y+.7325,at.z-Math.sin(a)*1.32+Math.cos(a)*.48],look:[at.x,at.y+.1225,at.z],fov:.72,hideActor:true};if(actor)actor.root.visible=false;
          frameOnce(0,true,0);
        }else if(boxView){const old=boxView;boxView=null;boxOpen=false;cinematic=old.prior;if(actor)actor.root.visible=!cinematic?.hideActor;eye=null;look=null;frameOnce(0,true,0);}
      },
      resetRide(route){if(!ride||ride.quay)return false;clearKeys();skyPrev=null;skyMood={energy:0,kick:0,swirl:0,hue:.45,grow:1,live:false};ride.reset(route);eye=null;look=null;hooks.ride?.(ride.status());return true;},
      nulloSeat(v,quiet=false,couch=null){
        if(v&&state.room==="upstairs"){
          if(!loungeLife)return false;
          if(loungeSeat)loungeLife.stand();
          loungeSeat=loungeLife.sit(couch||(!quiet?"screen":null),state);
          if(!loungeSeat){nulloSeat=nulloQuiet=false;return false;}
          loungeSitAt=clock;seatCamera=null;tvClose=false;
        }else if(!v){tvClose=false;seatCamera=null;loungeLife?.stand();loungeSeat=null;}
        nulloQuiet=!!v&&quiet;nulloSeat=!!v&&(state.room==="upstairs"||quiet&&(state.room==="roof"||state.room==="quay"&&state.nulloResidence==="pier"));
        if(!nulloSeat){if(actor?.root)actor.root.visible=true;actor?.clearEvening?.();if(actorShadow)actorShadow.visible=true;cinematic=null;eye=null;look=null;}
        else cinematic=state.room==="roof"?{eye:[-.5,2.2,2.7],look:[-3.2,.98,.05],fov:1.04}:state.room==="quay"?{eye:[NulloHome.pierSeat.x+1.2,2.1,NulloHome.pierSeat.z-2.65],look:[(NulloHome.pierSeat.x+NulloHome.pier.x)/2,1.08,NulloHome.pierSeat.z+1.3],fov:1.0}:state.room==="upstairs"&&!quiet?{eye:[.3,2.35,3.45],look:[2.42,1.0,.25],fov:.85}:null;
        clearKeys();return nulloSeat;
      },
      loungeObject(id){return LoungeObjects.act(state,id,clock);},
      seatView(action){if(!nulloQuiet)return false;if(action==="reset"){seatCamera=null;tvClose=false;return true;}if(action==="face"){seatOrbitStart(true);return true;}return false;},
      tvWatch(v){if(!loungeSeat||!state.nulloMoved)return false;tvClose=!!v;return tvClose;},
      tvWatching(){return tvClose;},
      tvHit(e){if(!eye||!look||!loungeSeat||!state.nulloMoved)return false;const bounds=canvas.getBoundingClientRect(),a=canvas.width/canvas.height,points=[[-.46,-.245],[.46,-.245],[.46,.245],[-.46,.245]].map(([x,y])=>G.project([LoungeTV.center[0]+x,LoungeTV.center[1]+y,LoungeTV.center[2]],eye,look,a,currentFov||.94));if(points.some(p=>!p))return false;const x=(e.clientX-bounds.left)/bounds.width,y=(e.clientY-bounds.top)/bounds.height;return x>=Math.min(...points.map(p=>p[0]))&&x<=Math.max(...points.map(p=>p[0]))&&y>=Math.min(...points.map(p=>p[1]))&&y<=Math.max(...points.map(p=>p[1]));},
      loungeStatus(){return loungeLife?{seat:loungeSeat,ghost:nullo?loungeLife.snapshot():null}:null;},

      refresh(){findNear(true);},optical(v){if(receiver?.optical)receiver.optical.visible=!!v;if(receiver?.monitor)receiver.monitor.visible=!v;if(actor?.root)actor.root.visible=!v;},pressReceiver(){pressAt=clock;},receiverPressure(v){pressure=v;},receiverReady(v){if(v&&!captureReady)captureAt=clock;captureReady=!!v;},discharge(){strikeAt=clock;},tideVictory(){if(state.room!=="shop"||!env.tideRings)return;tideAt=clock;cinematic={eye:[-1.15,2.38,3.5],look:[-3.76,2.13,1.62],fov:.91};tideCamera=true;},expression(v){expression=v;expressionAt=clock;},cinematic(v){tideCamera=false;cinematic=v;if(actor?.root)actor.root.visible=!v?.hideActor&&!receiver?.optical?.visible;},
      eveningMoment(plan){
        const chalk=plan?.id==="chalk";
        if(!plan||!(chalk?state?.room==="coonglove":OrdinaryEvening.eligible(state))||state.cgSurface!==plan.level||ride)return false;
        if(eveningMoment?.plan.id===plan.id){if(chalk&&!window.AngelChalk?.sitting?.())window.AngelChalk?.sitWith?.(state,eveningMoment.plan);return true;}
        if(chalk&&!window.AngelChalk?.sitNear?.(state,TuesdayCoast))return false;
        cinematic=null;tideCamera=false;focus=null;clearKeys();travel=0;drag=null;
        eveningMoment={plan,age:0,camera:OrdinaryEvening.cameraControls(plan,canvas.width/canvas.height,null),snuggle:null,approach:plan.approach?[plan.approach[0],plan.approach[1]]:null};canvas.dataset.eveningMoment=plan.id;canvas.dataset.eveningSnuggle="";
        if(chalk)window.AngelChalk?.sitWith?.(state,plan);
        return true;
      },
      clearEveningMoment(){if(!eveningMoment)return;const spot=eveningMoment.approach,faceYaw=eveningMoment.plan.yaw,plan=eveningMoment.plan;releaseSnuggle(false);if(plan.id==="chalk")window.AngelChalk?.endSit?.(state);if(spot&&state?.room==="coonglove"){state.x=spot[0];state.z=spot[1];state.cgSurface=plan.level||"ground";if(Number.isFinite(faceYaw))state.face=faceYaw;}eveningMoment=null;canvas.dataset.eveningMoment="";canvas.dataset.eveningSnuggle="";actor?.clearEvening?.();if(actorShadow)actorShadow.visible=state.cgSurface!=="pool";eye=null;look=null;},
      seatBed,eveningPlan(){return eveningMoment?.plan||null;},
      snuggle(id,kind){
        if(!eveningMoment||eveningMoment.plan.id!=="bed"||eveningMoment.snuggle||ride||!OrdinaryEvening.SNUGGLE[kind])return false;
        const op=OrdinaryEvening.snuggle(state,eveningMoment.plan,TuesdayCoast);if(!op||id&&op.id!==id)return false;
        const held=actor?.setHeldPlush?.(op.id);
        eveningMoment.snuggle={id:op.id,kind,age:0,started:0,duration:OrdinaryEvening.SNUGGLE[kind]};
        showPlush(op.id,false);
        if(held?.created&&sceneRoot)render.setRoot(sceneRoot);
        // Start the clock after any first-use mesh upload so the full animation plays.
        eveningMoment.snuggle.started=performance.now();
        eveningMoment.camera=OrdinaryEvening.cameraControls(eveningMoment.plan,canvas.width/canvas.height,null,eveningMoment.snuggle);
        eye=null;look=null;canvas.dataset.eveningSnuggle=kind;
        hooks.snuggle?.({id:op.id,name:op.name,kind,duration:eveningMoment.snuggle.duration});return true;
      },
      recognition(stage,finish=null){
        if(!Rosewater.ready(state)||ride)return false;
        cinematic=null;tideCamera=false;clearKeys();travel=0;drag=null;
        const from=recognition?.pose||RosewaterRecognition.neutral;
        recognition={stage,age:0,from,pose:from,finish,start:[state.x,state.z],target:RosewaterRecognition.target(state,Rosewater.location,(x,z)=>TuesdayCoast.support("residence",x,z)!==null)};
        canvas.dataset.rosewaterBeat=stage;return true;
      },
      clearRecognition(){if(!recognition)return;recognition=null;canvas.dataset.rosewaterBeat="";actor?.clearRecognition?.();if(state)hooks.moved();},
      commaBeat(beat){if(commaCinematic)commaCinematic.beat=beat;},
      focus(o){if(commaCinematic&&o?.id!=="swimmingComma"){commaCinematic=null;if(actor){actor.torso.r[0]=0;actor.head.r[0]=0;actor.legs.forEach(n=>n.r[0]=0);actor.knees.forEach(n=>n.r[0]=0);actor.root.p[1]=floorAt(state.x,state.z);}}if(o?.id==="swimmingComma"&&!commaCinematic){commaCinematic={beat:"wide",at:clock,fov:1.02};clearKeys();}if(tideCamera){cinematic=null;tideCamera=false;}if(focus?.id==="tvFragment"||o?.id==="tvFragment"){eye=null;look=null;}focus=o||null;if(!o){if(recognition){recognition=null;canvas.dataset.rosewaterBeat="";actor?.clearRecognition?.();hooks.moved();}cinematic=null;expression="focus";if(actor?.root)actor.root.visible=true;}if(o){if(o.id!=="tvFragment")state.face=Math.atan2(state.x-o.x,state.z-o.z);if(o.id==="raccoon"||o.id==="roofRaccoon")petAt=clock;}},
      eveningFace(){if(!eveningMoment)return;const {plan,camera:c,snuggle:sn}=eveningMoment,hug=sn?.kind==="hug";c.manual=true;c.yaw=plan.yaw+Math.PI;c.pitch=hug?.34:.12;c.distance=hug?2.7:2.35;},
      recenter(){if(eveningMoment){eveningMoment.camera=OrdinaryEvening.cameraControls(eveningMoment.plan,canvas.width/canvas.height,null,eveningMoment.snuggle);return;}clearKeys();if(tideCamera){cinematic=null;tideCamera=false;}alleyManual=true;state.yaw=state.face;walkPitch=0;hooks.moved();},
      orbit(n){if(eveningMoment){eveningMoment.camera.manual=true;eveningMoment.camera.yaw+=n;return;}if(tideCamera){cinematic=null;tideCamera=false;}if(!alleyManual&&(gateApproach()||inAlley())){const [e0]=guidedAlleyCamera();state.yaw=Math.atan2(e0[0]-state.x,e0[2]-state.z);}alleyManual=true;state.yaw+=n;hooks.moved();},openDoor(){doorTime=0;doorStart=[state.x,state.z];},renderer:render.mode};
  }
  return {create};
})();
