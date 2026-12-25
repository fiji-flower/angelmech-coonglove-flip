/* ANGELMECH / HOVERBOARD DYNAMICS 007 / RC1B
   DOM-free game-feel model. SI-like units, +Y up, +Z forward at yaw 0.
   Not a real magnetic levitation engineering model.
   Steering side: A turns the board toward the screen LEFT and D toward the screen
   RIGHT. This renderer shows +X on the left of the screen when facing +Z, so the
   steering, lean, wall-climb and spin-memory keys below are the RC1B mirror with
   the visual side (RC1B's raw keys turned the board right on A and left on D). */
(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HoverboardPhysics=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const C=(n,a,b)=>Math.max(a,Math.min(b,n)), lerp=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2;
  const defaults=Object.freeze({mass:76,thrust:720,topSpeed:40,drag:0.13,brakeForce:1150,lockForce:2200,turnRate:2.6,grip:4.6,carveGrip:0.72,hoverHeight:0.78,spring:2450,damping:0.82,fieldRange:1.5,hopSpeed:7.1,airControl:0.35,flipTime:0.68,gravity:9.81,boostSpeed:7.8,boostAccel:16,boostDuration:.34,cornerBonus:3.5,cornerMinSpeed:8,cornerGrace:.15,slopeGain:1.15,overheadTime:1.05,overheadMinHeight:2.4,wallMinSpeed:5.5,wallClimbAccel:17,wallHoldTime:3.0,wallFieldG:5.6,wallPopSpeed:6.5,wallCaptureRange:4.4,wallCaptureAccel:12,wallAutoClimb:.58,landingWindow:.39,perfectRetention:1,cleanRetention:.91,hardRetention:.72,railMinSpeed:5,railReach:1.18,railDrag:.048,railPopSpeed:8.6,railThrust:.78,reverseSpeed:6.5,reverseThrust:.48,reverseDelay:.08,reverseStopSpeed:.16,driftMinSpeed:8,driftTurnGain:1.65,driftBrakeFactor:.38,driftMaxAngle:1.05,driftRecover:4.8,counterGrip:1.45,driftMomentum:.65,trickBuffTime:2.5,trickBuffPower:.26,perfectBuffPower:.42,spinMinSpeed:7.5,spin180Time:.88,spin360Time:1.08,spinDrag:.12,spinLockWindow:.27,spinCooldown:.75,transferReach:2.1,transferRedirect:.65,transferLandingRetention:.98,airWallReach:1.55,flowWindow:4.0,coastHoldTime:5,airBursts:5,airBurstAccel:28,airBurstTime:.18,airBurstLift:6,airBurstSpeed:52,moonloopWindow:.65,flexWindow:.55,flexDangerGap:1.3,flexFloat:.72,flexDrag:1.1,flexGetUp:1.3,flexPoints:220,flexRate:720,wheelHeight:7,wheelSpinRate:13,wheelThrust:24,wheelThrustMax:30,wheelCooldown:1.2,rimCartwheelMinSpeed:4,rimCartwheelBaseTime:.95,rimCartwheelSpeedRef:8,rimCartwheelSpeedPower:.85,rimCartwheelMinTime:.24,rimCartwheelMaxTime:1.05,rimCartwheelReach:6.5,rimCartwheelCooldown:.45,rimCartwheelPoints:260,rimCartwheelBonusRate:6,rimCartwheelBonusMax:140,rimCartwheelMaxLift:7.5,rimCartwheelMaxDepth:4,rimCartwheelArmTime:.55,rimCartwheelDiveBoost:1.15,rimCartwheelDiveMinSpeed:24,rimCartwheelDiveDrop:.24,rimCartwheelDivePitch:1.05,rimCartwheelDiveRoll:.38,rimCartwheelDiveTime:.5,rimCartwheelDiveLock:.28,bowlAssistRate:3.2,bowlAssistAccel:9,trickBuffer:.16,fusionWindow:.20,grabMinHold:.14,grabPitch:.42,flipGrabTime:.78,flipGrabPitch:.24,flipGrabBack:.62,doubleTapWindow:.32,tapHoldTime:.18,tapCarveMinSpeed:6,tapCarveTime:.72,retroMinSpeed:9,retroMinAirSpeed:8,retroMinHeight:.9,retroTime:.62,retroCooldown:1,retroAirCancel:.62,retroLift:1.8,retroThrust:22,retroThrustTime:.26,retroPoints:260,maneuverMaxVy:8,fusionClearanceBonus:.35,fusionTimeBonus:.10,reverseDoubleSpeed:13,reverseDoubleThrust:.8,latchSpinMinSpeed:7,latchSpinCooldown:.55,railWhipTime:.20,railRotorTime:.34,wallWhipTime:.24,wallRotorTime:.38});
  const presets=Object.freeze({
    coast:{...defaults},
    surf:{...defaults,thrust:610,topSpeed:42,drag:0.075,grip:2.1,carveGrip:0.36,turnRate:2.15,brakeForce:900,hoverHeight:0.96,spring:1900,damping:0.64},
    precision:{...defaults,thrust:670,topSpeed:31,drag:.22,grip:8.2,carveGrip:1.25,turnRate:3.4,brakeForce:1650,lockForce:3000,spring:3200,damping:1.03},
    trick:{...defaults,thrust:780,topSpeed:44,grip:3.5,hopSpeed:8.6,airControl:.58,flipTime:.57,hoverHeight:.85}
  });
  const FLIPS={neutral:{name:'Kickflip',axis:'roll',angle:TAU},w:{name:'Frontflip',axis:'pitch',angle:TAU},s:{name:'Backflip',axis:'pitch',angle:-TAU},a:{name:'Heel flip',axis:'roll',angle:-TAU},d:{name:'360 shuvit',axis:'yaw',angle:-TAU}};
  const GRABS={neutral:'Indy grab',w:'Nose grab',s:'Tail grab',a:'Left rail grab',d:'Right rail grab'};
  // Numbered air tricks (1-6). Every rotation is a whole turn so the board ends upright.
  // Clearance, minimum air time, speed and remaining air time are guardrails.
  const TRICKS=Object.freeze({
    '1':Object.freeze({code:'1',name:'Seraph Wingover',theme:'angel',clearance:1.2,minAir:.06,minSpeed:6,duration:.58,remain:.8,yaw:TAU,pitch:0,roll:0,float:0,lift:0,sway:false,descend:false,points:170}),
    '2':Object.freeze({code:'2',name:'Mecha Corkscrew',theme:'mecha',clearance:1.6,minAir:.10,minSpeed:7,duration:.68,remain:.8,yaw:TAU,pitch:0,roll:TAU,float:0,lift:0,sway:false,descend:false,points:230}),
    '3':Object.freeze({code:'3',name:'Vapor Moon Drift',theme:'vaporwave',clearance:1.8,minAir:.18,minSpeed:6,duration:.74,remain:.8,yaw:0,pitch:0,roll:0,float:.55,lift:0,sway:true,descend:true,points:190}),
    '4':Object.freeze({code:'4',name:'Saucer Tractor Spin',theme:'ufo',clearance:2.1,minAir:.20,minSpeed:9,duration:.74,remain:.8,yaw:TAU*2,pitch:0,roll:0,float:0,lift:1.2,sway:false,descend:false,points:280}),
    '5':Object.freeze({code:'5',name:'Chrome Sunset Double',theme:'vaporwave',clearance:2.7,minAir:.18,minSpeed:10,duration:.82,remain:.8,yaw:0,pitch:TAU*2,roll:0,float:0,lift:0,sway:false,descend:false,points:340}),
    '6':Object.freeze({code:'6',name:'Nephilim Skyhook',theme:'angel',clearance:2.2,minAir:.18,minSpeed:8,duration:.74,remain:.8,yaw:0,pitch:-TAU,roll:0,float:0,lift:3.2,sway:false,descend:false,points:290})
  });
  const DIGITS=Object.freeze(['1','2','3','4','5','6']);
  // Fusion pairs: press both numbers together, or press the second while the first is live.
  const FUSIONS=Object.freeze({
    '12':Object.freeze({name:'Archangel Overdrive',theme:'angel',points:220}),
    '13':Object.freeze({name:'Lunar Halo Glide',theme:'vaporwave',points:210}),
    '14':Object.freeze({name:'Ophanim Tractor Lock',theme:'ufo',points:240}),
    '15':Object.freeze({name:'Seraph Sunset 1080',theme:'vaporwave',points:260}),
    '16':Object.freeze({name:'Nephilim Ascension',theme:'angel',points:250}),
    '23':Object.freeze({name:'Mallsoft Corkscrew',theme:'vaporwave',points:220}),
    '24':Object.freeze({name:'Roswell Gearspin',theme:'ufo',points:240}),
    '25':Object.freeze({name:'Mecha Sunset Overdrive',theme:'vaporwave',points:250}),
    '26':Object.freeze({name:'Nephilim Gearshift',theme:'mecha',points:240}),
    '34':Object.freeze({name:'Mallsoft Abduction',theme:'ufo',points:230}),
    '35':Object.freeze({name:'Endless Summer Drift',theme:'vaporwave',points:240}),
    '36':Object.freeze({name:'Moonlit Nephilim',theme:'angel',points:250}),
    '45':Object.freeze({name:'Chrome Saucer Sunset',theme:'ufo',points:260}),
    '46':Object.freeze({name:'Roswell Skyhook',theme:'ufo',points:260}),
    '56':Object.freeze({name:'Chrome Nephilim',theme:'angel',points:270})
  });
  const SLING=Object.freeze({name:'Seraph Sling',points:380});
  const RETRO_NAME='Ophanim Retrospin';
  // Vanity Split (V hold): air-only splits with the board held behind her back,
  // right after an air Retrospin, Halo spin or Moonloop. Let go in time to score
  // the held seconds; hold too long and she falls and gets back up.
  const FLEX_NAME='Vanity Split';
  // User-facing name is Moonwheel. Internal rimCartwheel* state fields and
  // rim-cartwheel-* events/tones keep their earlier ids for compatibility;
  // moonwheelDive* fields hold the exit dive and landing state.
  const MOONWHEEL_NAME='Moonwheel';
  // Latch-only combinations: these work only while E holds her on a rail or a magnet wall.
  const LATCH_SPINS=Object.freeze({
    rail:{180:Object.freeze({name:'Seraph Rail Whip',points:220,time:'railWhipTime'}),360:Object.freeze({name:'Mecha Rail Rotor',points:320,time:'railRotorTime'})},
    wall:{180:Object.freeze({name:'Ophanim Magnet Whip',points:240,time:'wallWhipTime'}),360:Object.freeze({name:'Roswell Magnet Rotor',points:340,time:'wallRotorTime'})}
  });
  const fusionKey=(a,b)=>a<b?a+b:b+a;
  const direction=i=>i.a?'a':i.d?'d':i.w&&!i.s?'w':i.s&&!i.w?'s':'neutral';
  const flat=()=>({height:0,magnet:1,grip:1,name:'Standard deck'});
  function terrainAt(fn,x,z,s){
    let t=fn(x,z,s)||{},base=Number.isFinite(t.height)?t.height:0,roof=Number.isFinite(t.roofHeight)?t.roofHeight:null;
    const elevated=roof!==null&&s&&s.y>=roof+.12;
    return {height:elevated?roof:base,base,roof,roofActive:!!elevated,solidRoof:t.solidRoof!==false,roofBody:t.roofBody!==false,
      magnet:C(t.magnet??1,0,2),grip:C(t.grip??1,0,3),name:elevated?(t.roofName||'Rooftop'):t.name||'Deck',
      slopeX:elevated?0:(Number.isFinite(t.slopeX)?t.slopeX:0),slopeZ:elevated?0:(Number.isFinite(t.slopeZ)?t.slopeZ:0),
      launch:!!t.launch,launchDirection:t.launchDirection||null,wall:t.wall||null,rails:t.rails||[],rims:t.rims||[],bowl:t.bowl||null,roofId:t.roofId||null,shortcutId:t.shortcutId||null,landingTarget:elevated?(t.roofTarget||null):(t.landingTarget||null),wheel:!!t.wheel&&(t.roofWheel?elevated:!elevated),wheelName:t.roofWheel?OPAL_WHEEL_NAME:null,solids:t.solids||null,rounds:t.rounds||null};
  }
  // Optional host blockers (AABB solids + round posts). The board is pushed out
  // along the contact normal and keeps its tangential speed, so it slides
  // around pillars and through door and window openings. A near head-on hit on
  // a round post adds a small sideways kick so the board rolls around it
  // instead of stopping dead. Vertical overlap is tested against the board
  // height, so open windows and low furniture work. When the board centre is
  // inside a solid (rising into the lobby ceiling, landing on furniture or the
  // tower roof) the push is vertical only: solids act as floors and ceilings,
  // so a ceiling never snaps her sideways out through a wall.
  function resolveBlockers(t,s,x,z){
    const R=.42,hi=s.y+.3,lo=s.y-.38;let hx=x,hz=z;
    const vert=o=>(o.y1??1e9)>lo&&(o.y0||0)<hi;
    for(let pass=0;pass<2;pass++){
      for(const o of t.rounds||[]){
        if(!vert(o))continue;
        const dx=hx-o.x,dz=hz-o.z,d=Math.hypot(dx,dz),min=o.r+R;
        if(d<min){const nx=d>1e-6?dx/d:0,nz=d>1e-6?dz/d:1,pen=min-d;hx+=nx*pen;hz+=nz*pen;const vn=s.vx*nx+s.vz*nz;
          if(vn<0){const tx=-nz,tz=nx,vt=s.vx*tx+s.vz*tz;let side=Math.sin(s.yaw||0)*tx+Math.cos(s.yaw||0)*tz;side=side<0?-1:1;
            if(Math.abs(vt)<-.7*vn){const kick=Math.min(-vn*.9,Math.hypot(s.vx,s.vz)*.72);s.vx+=tx*side*kick;s.vz+=tz*side*kick;}
            s.vx-=nx*vn*1.04;s.vz-=nz*vn*1.04;}}
      }
      for(const b of t.solids||[]){
        if(!vert(b))continue;
        const top=b.y1??1e9,bot=b.y0||0,penTop=top-(s.y-.38),penBot=(s.y+.3)-bot;
        const cx=C(hx,b.x0,b.x1),cz=C(hz,b.z0,b.z1),dx=hx-cx,dz=hz-cz,d2=dx*dx+dz*dz;
        let nx=0,nz=0,pen=0;
        if(d2>1e-10){if(d2<R*R){const d=Math.sqrt(d2);nx=dx/d;nz=dz/d;pen=R-d;}}
        else{const l=hx-b.x0,r=b.x1-hx,u=hz-b.z0,v=b.z1-hz,m=Math.min(l,r,u,v);if(m===l){nx=-1;pen=R+l;}else if(m===r){nx=1;pen=R+r;}else if(m===u){nz=-1;pen=R+u;}else{nz=1;pen=R+v;}}
        if(d2<=1e-10){
          // Centre is inside this solid: resolve vertically only, never sideways out through a wall.
          if(penTop<=penBot){s.y=top+.38;if(s.vy<0)s.vy=0;}else{s.y=bot-.3;if(s.vy>0)s.vy=0;}
        }else if(pen>0){
          // Smallest push wins: graze a top or an underside vertically, otherwise slide along the side.
          if(penTop<=.12&&penTop<=pen){s.y=top+.38;if(s.vy<0)s.vy=0;}
          else if(penBot<=.12&&penBot<=pen){s.y=bot-.3;if(s.vy>0)s.vy=0;}
          else{hx+=nx*pen;hz+=nz*pen;const vn=s.vx*nx+s.vz*nz;if(vn<0){s.vx-=nx*vn*1.04;s.vz-=nz*vn*1.04;}}
        }
      }
    }
    return [hx,hz];
  }
  const smooth=t=>{t=C(t,0,1);return t*t*(3-2*t);};
  function flightGauges(s,p,t){
    const clearance=Math.max(0,s.y-t.height-p.hoverHeight);
    const remaining=(s.vy+Math.sqrt(Math.max(0,s.vy*s.vy+2*p.gravity*clearance)))/p.gravity;
    return {clearance,remaining};
  }
  function maneuverCheck(s,p,g,m){
    if(!s.airborne||s.grounded)return {ok:false,reason:'AIR ONLY'};
    if(s.airTime<(m.minAir??0))return {ok:false,reason:'AIR TIME'};
    if(s.speed<(m.minSpeed??0))return {ok:false,reason:'SPEED '+(m.minSpeed??0)};
    if(g.clearance<m.clearance-.001)return {ok:false,reason:'CLEARANCE '+m.clearance.toFixed(1)+' m'};
    if(m.descend&&s.vy>2.2)return {ok:false,reason:'DESCEND FIRST'};
    const need=m.duration*(m.fused?.84:(m.remain??.8))+.02;
    if(g.remaining<need)return {ok:false,reason:'NEED MORE AIR'};
    return {ok:true};
  }
  function fuseTricks(a,b,f,cb,tb){
    const codes=[a.code,b.code].sort();
    return {name:f.name,theme:f.theme,fused:true,codes,clearance:Math.max(a.clearance,b.clearance)+cb,minAir:Math.max(a.minAir,b.minAir)+.04,minSpeed:Math.max(a.minSpeed,b.minSpeed),duration:Math.max(a.duration,b.duration)+tb,remain:.84,yaw:(a.yaw||0)+(b.yaw||0),pitch:(a.pitch||0)+(b.pitch||0),roll:(a.roll||0)+(b.roll||0),float:Math.max(a.float||0,b.float||0),lift:(a.lift||0)+(b.lift||0)*.5,sway:!!(a.sway||b.sway),descend:false,points:a.points+b.points+f.points};
  }
  function trickReady(s,p,t){
    const g=flightGauges(s,p,t);
    // Clearance is the halo guardrail. Remaining air only needs a small margin;
    // the spin scales its duration to fit the air that is left, so a jump with
    // enough clearance can always start and finish the halo.
    return s.airborne&&s.airTime>=.20&&g.clearance>=p.overheadMinHeight&&g.remaining>=.18&&(!s.flip||s.flip.progress>=1)&&!s.overhead&&!s.haloUsed&&!s.maneuver&&!s.flipGrab&&!s.retro&&!s.grab;
  }
  function haloReason(s,p,t){
    if(!s.airborne)return 'AIR ONLY';
    if(s.airTime<.20)return 'AIR TIME';
    if(s.overhead||s.retro||s.maneuver||s.flipGrab||s.grab||s.flip&&s.flip.progress<1)return 'FINISH CURRENT TRICK';
    if(s.haloUsed)return 'HALO USED';
    const g=flightGauges(s,p,t);
    if(g.clearance<p.overheadMinHeight)return 'CLEARANCE '+p.overheadMinHeight.toFixed(1)+' m';
    return 'NEED MORE AIR';
  }
  function retroCheck(s,p,g,contact){
    if(s.wall||s.rail)return {ok:false,reason:'NO DECK CONTACT'};
    if(s.flex||s.fallen)return {ok:false,reason:'FINISH CURRENT TRICK'};
    if(s.overhead||s.flip&&s.flip.progress<.97||s.maneuver&&s.maneuver.progress<.97||s.flipGrab&&s.flipGrab.progress<.97||s.groundSpin)return {ok:false,reason:'FINISH CURRENT TRICK'};
    if(s.retroCooldown>0)return {ok:false,reason:'COOLDOWN'};
    if(s.reverse||s.sBrake)return {ok:false,reason:'RELEASE BRAKE'};
    if(contact&&s.grounded)return s.speed>=(p.retroMinSpeed??9)?{ok:true,air:false}:{ok:false,reason:'NEED SPEED '+(p.retroMinSpeed??9)};
    if(s.airborne){
      if(s.airTime<.06)return {ok:false,reason:'AIR TIME'};
      if(s.speed<(p.retroMinAirSpeed??8))return {ok:false,reason:'NEED SPEED '+(p.retroMinAirSpeed??8)};
      if(g.clearance<(p.retroMinHeight??.9))return {ok:false,reason:'CLEARANCE '+(p.retroMinHeight??.9).toFixed(1)+' m'};
      if(g.remaining<(p.retroTime??.62)+.05)return {ok:false,reason:'NEED MORE AIR'};
      return {ok:true,air:true};
    }
    return {ok:false,reason:'NOT READY'};
  }
  function dropEntry(s,entry){if(!entry)return;const k=s.combo.indexOf(entry);if(k>=0)s.combo.splice(k,1);}
  function startFlipGrab(s,p){
    if(!s.airborne||s.overhead||s.retro||s.maneuver&&s.maneuver.progress<.97)return false;
    if(s.flipGrab&&s.flipGrab.progress<.97)return false;
    if(s.grab){dropEntry(s,s.grab.entry);s.grab=null;}
    let progress=0,axis='pitch',angle=-TAU;
    if(s.flip&&!s.flip.flipGrab&&s.flip.progress<.97){axis=s.flip.axis;angle=s.flip.angle;dropEntry(s,s.flip.entry);progress=s.flip.progress;}
    const entry={kind:'flipgrab',name:SLING.name,points:SLING.points,hold:0,code:'FG'};
    s.flip={name:SLING.name,axis,angle,progress,flipGrab:true,entry};
    s.flipGrab={progress,entry};s.combo.push(entry);s.grabPose=1;
    s.events.push({type:'flip-grab',name:SLING.name,points:SLING.points});return true;
  }
  function startManeuver(s,p,m,g,codes){
    const entry={kind:m.fused?'fusion':'maneuver',name:m.name,points:m.points,code:codes.join('+'),hold:0};
    s.combo.push(entry);
    s.maneuver={...m,codes:[...codes],progress:0,duration:m.duration,startAt:s.time,comboEntry:entry,id:++s.maneuverId};
    s.maneuverCount=(s.maneuverCount||0)+1;if(m.fused)s.fusionCount=(s.fusionCount||0)+1;
    if(m.lift)s.vy=Math.min(s.vy+(m.lift||0),p.maneuverMaxVy??8);
    s.lastTrick=m.name;
    s.events.push({type:m.fused?'fusion':'maneuver',name:m.name,codes:[...codes],theme:m.theme,fused:!!m.fused,points:m.points});
  }
  function fuseManeuver(s,p,digit,g,a,b){
    const f=FUSIONS[fusionKey(a.code,digit)];if(!f)return 'NONE';
    if(!s.maneuver||s.maneuver.fused||s.maneuver.codes.includes(digit))return 'IGNORE';
    if(s.time-s.maneuver.startAt>p.fusionWindow)return 'WINDOW';
    const fused=fuseTricks(a,b,f,p.fusionClearanceBonus??.35,p.fusionTimeBonus??.10),chk=maneuverCheck(s,p,g,fused);
    if(!chk.ok){s.events.push({type:'trick-denied',name:fused.name,reason:chk.reason,fusion:true});return 'DENIED';}
    dropEntry(s,s.maneuver.comboEntry);startManeuver(s,p,fused,g,fused.codes);return 'OK';
  }
  function startCarveTap(s,p){
    if(Math.hypot(s.vx,s.vz)<(p.tapCarveMinSpeed??6))return false;
    s.sCarve=p.tapCarveTime??.72;s.tapCarveCount=(s.tapCarveCount||0)+1;s.tapCarveEntrySpeed=s.speed;s.slideActive=false;
    s.events.push({type:'carve-enter',duration:s.sCarve});return true;
  }
  // Any interruption (polarity lock, spin, retro, wall, rail, Moonwheel or the
  // fast-reverse double tap) ends a carve without clean credit.
  function cancelCarve(s,reason){
    if(s.sCarve<=0)return;
    s.sCarve=0;s.events.push({type:'carve-exit',clean:false,canceled:true,retention:0,reason:reason||'canceled'});
  }
  function startRetro(s,p,air){
    const dir=s.spinDirection===-1?-1:1;
    // A queued C/X landing spin survives an air R press, so Space + C/X still
    // starts the spin when the retrospin finishes on a perfect landing.
    s.reverseDouble=false;s.reverseLatch=false;s.moonloopUntil=-100;s.moonwheelDiveLand=false;
    s.retro={progress:0,duration:p.retroTime,air:!!air,dir,thrustLeft:p.retroThrustTime??.26,entrySpeed:s.speed};
    s.retroCooldown=p.retroCooldown??1;s.retroAt=s.time;s.retroYaw=0;s.lastBoostAt=s.time;s.lastBoost='Counterpropulsion';
    cancelCarve(s,'retro');s.sBrake=false;s.tapPending=false;s.driftBlend=0;s.slideActive=false;s.slidePhase='';
    if(air){
      const keep=1-(p.retroAirCancel??.62);s.vx*=keep;s.vz*=keep;
      s.vy=Math.min(s.vy+(p.retroLift??1.8),p.maneuverMaxVy??8);
      const entry={kind:'retro',name:RETRO_NAME,points:p.retroPoints??260,hold:0,code:'R'};
      s.combo.push(entry);s.retro.entry=entry;s.retroCount=(s.retroCount||0)+1;
      s.events.push({type:'retro-enter',name:RETRO_NAME,air:true,cancel:p.retroAirCancel??.62,lift:p.retroLift??1.8});
    }else{
      s.retroCount=(s.retroCount||0)+1;s.retroGroundCount=(s.retroGroundCount||0)+1;
      s.events.push({type:'retro-enter',name:RETRO_NAME,air:false});
    }
  }
  function finishRetro(s,p,interrupted=false){
    if(!s.retro)return;const r=s.retro;s.retro=null;s.retroYaw=0;
    if(r.air){
      if(interrupted){dropEntry(s,r.entry);s.events.push({type:'retro-exit',air:true,clean:false,name:RETRO_NAME});}
      else{s.events.push({type:'retro-exit',air:true,clean:true,name:RETRO_NAME});s.flexUntil=s.time+(p.flexWindow??.55);}
    }else{
      const clean=!interrupted&&r.progress>=.9;
      // The ground spin is a free style move: no points and no drive buff, so it cannot be farmed.
      if(clean){s.lastTrick=RETRO_NAME;s.events.push({type:'retro-exit',air:false,clean:true,points:0,name:RETRO_NAME});}
      else s.events.push({type:'retro-exit',air:false,clean:false,name:RETRO_NAME});
    }
  }
  function snapInput(i){const prev={turn180:!!i.turn180,turn360:!!i.turn360,shift:!!i.shift,e:!!i.e,q:!!i.q,overhead:!!i.overhead,w:!!i.w,s:!!i.s,a:!!i.a,d:!!i.d,f:!!i.f,g:!!i.g,hop:!!i.hop,r:!!i.r,v:!!i.v};for(const k of DIGITS)prev[k]=!!i[k];return prev;}
  function baseTelemetry(s,p,t,mode){return {boost:0,cornerReady:false,overheadReady:false,slopeAccel:0,thrust:0,brake:0,magnetic:0,lateral:0,accel:0,hoverError:0,zone:t.name||'Deck',mode,magnet:t.magnet??1,kinetic:0,landingReady:false,landingTarget:null,railReady:false,railActive:false,wallReady:false,wallCharge:s.wallCharge??0,wallAngle:0,wallLoad:0,wallGuiding:false,wallGuide:null,airBursts:s.airBursts??0,airBurst:0,moonloopReady:false,moonloopWindow:0,coastHold:0,ballPose:0,carveActive:false,carveRemaining:0,sBrake:false,tapPending:false,retroReady:false,retroReason:'',retroActive:false,grab:false,flipGrab:false,grabBack:0,airSpin:null,maneuver:null,airTricks:[],driftBlend:0,slidePhase:'',counterReady:false,buffPower:0,buffRemaining:0,driveGear:'N',reverseReady:false,reverseProgress:0,reverseDouble:false,reverseTopSpeed:p.reverseSpeed??6.5,rimCartwheelReady:false,rimCartwheelNear:false,rimCartwheelReason:'',rimCartwheelActive:false,rimCartwheelProgress:0,rimCartwheelRate:0,rimCartwheelEntrySpeed:0,rimCartwheelArmed:false,moonwheelDive:0,flowCount:0,flowBest:s.flowBest||0,luxuryCombo:false,luxuryChain:s.luxuryChain||0,luxuryNeed:3,luxuryProgress:0,luxuryCount:s.luxuryCount||0,luxuryBest:s.luxuryBest||0,luxuryParts:[!!s.luxuryAir,!!s.luxuryCarve,!!s.luxuryTurn],spinReady:false,spinLockReady:false,flexActive:false,flexTime:0,flexReady:false,flexWindow:0,flexLast:s.flexLast||null,fallen:!!s.fallen,fallenLeft:0};}
  // The Vanity Split starts only in the air inside the short window that opens when
  // an air Retrospin, a Halo spin or a Moonloop finishes. Any other V press is denied.
  function beginFlex(s,p){
    if(s.flip&&s.flip.progress>=1)s.flip=null;
    if(s.grab){dropEntry(s,s.grab.entry);s.grab=null;}
    const entry={kind:'flex',name:FLEX_NAME,points:0,hold:0,code:'V'};
    s.flex={t:0,entry};s.combo.push(entry);s.flexCount=(s.flexCount||0)+1;
    s.lastTrick=FLEX_NAME;s.events.push({type:'flex-enter',name:FLEX_NAME});
  }
  function denyFlex(s,p,reason){s.flexDeniedAt=s.time;s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:FLEX_NAME,reason});}
  // Lido Sunwheel (22 Dec 2026): the spinning wheel in the middle of the checkered
  // dance floor at Lido Nacre beach (x 0, z -460). The terrain there carries
  // wheel:true; riding onto it throws the board up in a fast spin. W propels her
  // forward in the air. The Vanity Split can be held during this spin, and that
  // split is the one place where the split timer and the best-time record do not run.
  // 24 Dec 2026: the same wheel physics also runs on the opal deck spin pad on the
  // Lido opal pavilion roof. A roof wheel carries wheel:true and roofWheel:true, so
  // terrainAt only arms it while she is up on the roof (elevated), never on the floor
  // under the deck. It launches the same 7-unit spin, with its own name, and a
  // bailed split on either wheel carries that name (flex-fall spin).
  const WHEEL_NAME='Sunwheel spin';
  const OPAL_WHEEL_NAME='Opal deck spin';
  function beginWheel(s,p,t){
    const wn=t.wheelName||WHEEL_NAME;
    s.wheel={t:0,yaw:0,name:wn};s.wheelCool=s.time+(p.wheelCooldown??1.2);s.wheelCount=(s.wheelCount||0)+1;
    s.airborne=true;s.grounded=false;s.airLock=Math.max(s.airLock||0,.2);s.airTime=0;s.onRoof=false;
    s.vy=Math.max(s.vy||0,Math.sqrt(2*p.gravity*(p.wheelHeight??7)));
    s.spin=0;s.pitch=0;s.roll=0;s.lean=0;s.trickYaw=0;s.groundSpin=null;s.groundSpinYaw=0;s.retro=null;s.flip=null;s.grab=null;s.overhead=null;s.maneuver=null;s.airBurst=0;s.burn=0;
    s.flexUntil=-100;
    s.lastBoostAt=s.time;s.lastBoost=wn;
    s.events.push({type:'wheel-launch',speed:s.vy,name:wn});
  }
  function endWheel(s,p){
    if(!s.wheel)return 0;const t=s.wheel.t;s.wheel=null;s.wheelYaw=0;s.wheelCool=s.time+(p.wheelCooldown??1.2);return t;
  }
  function finishFlex(s,p){
    if(!s.flex)return;const sec=Math.max(0,s.flex.t),entry=s.flex.entry;s.flex=null;
    const ms=Math.round(sec*1000);
    if(s.wheel){
      // Wheel split: no points, no clean split count, no best hold time and no
      // high score record. The event is marked wheel:true so the host hides the timer.
      if(entry){entry.points=0;entry.hold=sec;entry.wheel=true;}
      s.flexWheel=(s.flexWheel||0)+1;
      s.flexLast={t:sec,ms,name:FLEX_NAME,clean:true,points:0,wheel:true,spin:s.wheel.name||WHEEL_NAME};
      s.lastTrick=FLEX_NAME;
      s.events.push({type:'flex-exit',clean:true,name:FLEX_NAME,t:sec,ms,points:0,wheel:true,spin:s.wheel.name||WHEEL_NAME});
      return;
    }
    const pts=Math.round((p.flexPoints??220)+(p.flexRate??720)*sec);
    s.flexClean=(s.flexClean||0)+1;s.flexBest=Math.max(s.flexBest||0,sec);
    s.flexLast={t:sec,ms,name:FLEX_NAME,clean:true,points:pts};
    if(entry){entry.points=pts;entry.hold=sec;}
    s.lastTrick=FLEX_NAME;
    s.events.push({type:'flex-exit',clean:true,name:FLEX_NAME,t:sec,ms,points:pts});
  }
  // Held too low: she drops the pose, falls to the deck and has to get back up.
  function bailFlex(s,p,t){
    if(!s.flex)return;const sec=Math.max(0,s.flex.t);s.flex=null;
    const ms=Math.round(sec*1000),onWheel=!!s.wheel,wheelName=onWheel?(s.wheel.name||WHEEL_NAME):null;endWheel(s,p);
    s.flexDrops=(s.flexDrops||0)+1;if(!onWheel)s.flexBest=Math.max(s.flexBest||0,sec);
    s.flexLast={t:sec,ms,name:FLEX_NAME,clean:false,points:0,wheel:onWheel,spin:wheelName};
    s.combo=[];s.vx=0;s.vz=0;s.vy=0;s.speed=0;s.forwardSpeed=0;s.slideActive=false;s.driftBlend=0;s.slidePhase='';
    s.airborne=false;s.grounded=true;s.airTime=0;s.airLock=0;s.onRoof=false;s.airSpin=null;s.groundSpin=null;s.groundSpinYaw=0;
    s.overhead=null;s.retro=null;s.flip=null;s.grab=null;s.flipGrab=null;s.maneuver=null;s.latchSpin=null;s.rimCartwheel=null;s.rimCartwheelArmUntil=-100;
    s.roll=0;s.spin=0;s.pitch=0;s.trickYaw=0;s.lean=0;s.overheadLift=0;s.overheadYaw=0;s.grabBack=0;s.flipGrabMix=0;s.ballPose=0;s.grabPose=0;s.flexPose=0;s.airBurst=0;s.burn=0;s.sCarve=0;s.reverse=false;s.sBrake=false;s.reverseLatch=false;s.reverseDouble=false;s.retroYaw=0;s.latchSpinYaw=0;s.maneuverYaw=0;s.maneuverPitch=0;s.maneuverRoll=0;
    s.y=t.height+p.hoverHeight;
    s.fallen={time:0,duration:p.flexGetUp??1.3};
    s.events.push({type:'flex-fall',name:FLEX_NAME,t:sec,ms,points:0,wheel:onWheel,spin:wheelName});
  }
  function rimCartwheelDuration(p,speed){
    const ref=p.rimCartwheelSpeedRef??8,base=p.rimCartwheelBaseTime??.95,power=p.rimCartwheelSpeedPower??.85;
    const raw=base*Math.pow(ref/Math.max(ref*.5,speed),power);
    return C(raw,p.rimCartwheelMinTime??.24,p.rimCartwheelMaxTime??1.05);
  }
  // E + R at a bowl rim: catch the top edge with the hover field, pin the board
  // to the rim and cartwheel the rider around it. Entry momentum sets the spin
  // rate strongly; the outward velocity is cancelled and only the tangential
  // speed is returned on the clean landing, so she does not fly out of the bowl.
  function rimCartwheelCheck(s,p,t,speed,allowRetro=false){
    const rims=t&&t.rims;if(!rims||!rims.length)return {ok:false,reason:'BOWL RIM ONLY',near:false};
    const reach=p.rimCartwheelReach??2.6;let best=null;
    for(const r of rims){
      const dx=r.bx-r.ax,dz=r.bz-r.az,l2=dx*dx+dz*dz;if(l2<1e-9)continue;
      const k=C(((s.x-r.ax)*dx+(s.z-r.az)*dz)/l2,0,1),px=r.ax+dx*k,pz=r.az+dz*k,dist=Math.hypot(s.x-px,s.z-pz);
      if(!best||dist<best.dist)best={seg:r,px,pz,dist,tx:dx/Math.sqrt(l2),tz:dz/Math.sqrt(l2)};
    }
    if(!best||best.dist>reach+1.4)return {ok:false,reason:'BOWL RIM ONLY',near:false};
    const near=best.dist<=reach+.8;
    if(s.wall||s.rail)return {ok:false,reason:'NO DECK CONTACT',near};
    if(s.rimCartwheel)return {ok:false,reason:'IN PROGRESS',near};
    if(s.overhead||(!allowRetro&&s.retro)||s.maneuver&&s.maneuver.progress<.97||s.flip&&s.flip.progress<.97||s.flipGrab&&s.flipGrab.progress<.97||s.grab||s.latchSpin||s.groundSpin)return {ok:false,reason:'FINISH CURRENT TRICK',near};
    if((s.rimCartwheelCooldown||0)>0)return {ok:false,reason:'COOLDOWN',near};
    if(s.combo&&s.combo.length)return {ok:false,reason:'FINISH CURRENT TRICK',near};
    const hover=p.hoverHeight??.78;
    if(s.y<hover-(p.rimCartwheelMaxDepth??1.25))return {ok:false,reason:'BELOW RIM',near};
    if(s.y>hover+(p.rimCartwheelMaxLift??1.7))return {ok:false,reason:'ABOVE RIM',near};
    if(speed<(p.rimCartwheelMinSpeed??4))return {ok:false,reason:'NEED SPEED '+(p.rimCartwheelMinSpeed??4),near};
    if(best.dist>reach)return {ok:false,reason:'MOVE TO BOWL RIM',near};
    let tx=best.tx,tz=best.tz;const vt=s.vx*tx+s.vz*tz;
    if(Math.abs(vt)>.4){if(vt<0){tx=-tx;tz=-tz;}}
    else{const hd=Math.sin(s.yaw)*tx+Math.cos(s.yaw)*tz;if(hd<0){tx=-tx;tz=-tz;}}
    const nx=best.seg.nx,nz=best.seg.nz,yaw=Math.atan2(tx,tz),lx=Math.cos(yaw),lz=-Math.sin(yaw),rollSign=lx*nx+lz*nz>=0?1:-1;
    return {ok:true,near:true,reason:'READY',speed,tangentSpeed:Math.abs(vt),nearDist:best.dist,
      anchor:{x:best.px,y:0,z:best.pz,tx,tz,nx,nz,yaw,rollSign,bowl:best.seg.bowl,bowlName:best.seg.bowlName,edge:best.seg.edge}};
  }
  function beginRimCartwheel(s,p,chk){
    endWheel(s,p);
    const anchor={...chk.anchor},speed=chk.speed,duration=rimCartwheelDuration(p,speed),dir=anchor.rollSign;
    if(s.groundSpin)finishSpin(s,p,true);if(s.retro)finishRetro(s,p,true);
    s.rimCartwheel={progress:0,duration,entrySpeed:speed,tangentSpeed:chk.tangentSpeed||0,spinRate:TAU/duration,anchor,dir};
    s.rimCartwheelRoll=0;s.rimCartwheelArmUntil=-100;s.rimCartwheelArmReason='';s.moonwheelDive=0;s.moonwheelDivePose=0;s.moonwheelDiveLand=false;
    s.reverse=false;s.reverseHold=0;s.reverseLatch=false;s.reverseDouble=false;s.sBrake=false;s.sCarve=0;s.tapPending=false;
    s.groundSpin=null;s.groundSpinYaw=0;s.retro=null;s.retroYaw=0;s.latchSpin=null;s.latchSpinYaw=0;s.airSpin=null;
    s.slideActive=false;s.slidePhase='';s.driftBlend=0;s.counterActive=false;s.wallGuiding=false;s.wallTilt=0;
    s.airborne=false;s.grounded=true;s.onRoof=false;s.airTime=0;s.airLock=0;s.airBurst=0;s.burn=0;s.airLift=0;s.coastHold=0;s.qUsed=false;s.qRestore=0;s.qHold=0;s.braceAt=-100;
    s.flip=null;s.grab=null;s.overhead=null;s.overheadLift=0;s.overheadYaw=0;s.flipGrab=null;s.flipGrabMix=0;s.grabBack=0;s.grabPose=0;
    s.maneuver=null;s.maneuverYaw=0;s.maneuverPitch=0;s.maneuverRoll=0;s.lean=0;s.pitch=0;s.roll=0;s.spin=0;s.trickYaw=0;s.slip=0;s.ballPose=0;
    s.moonloopUntil=-100;s.combo=[];
    s.x=anchor.x;s.z=anchor.z;s.y=anchor.y+(p.hoverHeight??.78);s.yaw=anchor.yaw;s.vx=0;s.vz=0;s.vy=0;s.speed=0;s.forwardSpeed=0;
    s.events.push({type:'rim-cartwheel-enter',name:MOONWHEEL_NAME,speed,entrySpeed:speed,tangentSpeed:chk.tangentSpeed||0,duration,spinRate:TAU/duration,fast:duration<=(p.rimCartwheelBaseTime??.95)*.62,anchor:{x:anchor.x,z:anchor.z,bowl:anchor.bowl,edge:anchor.edge},dir});
  }
  function stepRimCartwheel(s,i,dt,p){
    const cw=s.rimCartwheel;if(!cw){s.previous={...i};return s;}
    cw.progress=C(cw.progress+dt/cw.duration,0,1);
    const a=cw.anchor,ang=cw.dir*TAU*smooth(cw.progress);
    s.rimCartwheelRoll=ang;s.x=a.x;s.z=a.z;s.y=a.y+(p.hoverHeight??.78);s.yaw=a.yaw;
    s.vx=0;s.vz=0;s.vy=0;s.speed=0;s.forwardSpeed=0;s.slip=0;s.lean=0;s.pitch=0;s.roll=0;s.spin=0;s.trickYaw=0;s.wallTilt=0;s.grabPose=0;s.grabBack=0;s.ballPose=0;
    s.grounded=true;s.airborne=false;s.onRoof=false;s.airTime=0;
    s.telemetry={boost:0,cornerReady:false,overheadReady:false,slopeAccel:0,thrust:0,brake:0,magnetic:p.mass*p.gravity,lateral:0,accel:0,hoverError:0,zone:a.bowlName||a.bowl||'Bowl rim',mode:MOONWHEEL_NAME,magnet:1,kinetic:.5*p.mass*cw.entrySpeed*cw.entrySpeed,rimCartwheelActive:true,rimCartwheelProgress:cw.progress,rimCartwheelRate:cw.spinRate*180/Math.PI,rimCartwheelEntrySpeed:cw.entrySpeed,rimCartwheelArmed:false,rimCartwheelReady:false,rimCartwheelNear:true,retroReady:false,retroActive:false,spinReady:false,spinLockReady:false,airBursts:s.airBursts??0,airBurst:0,wallReady:false,railReady:false,wallGuiding:false,landingReady:false,wallCharge:s.wallCharge||0,airTricks:[],bowlGuide:{key:null,name:null,active:false,ready:false,alpha:0,align:0,back:0,lateral:0}};
    if(cw.progress>=1){
      const bonus=Math.round(Math.min(p.rimCartwheelBonusMax??140,Math.max(0,cw.entrySpeed-(p.rimCartwheelSpeedRef??8))*(p.rimCartwheelBonusRate??6)));
      const points=(p.rimCartwheelPoints??260)+bonus;
      // Moonwheel dive: the stored entry momentum comes back stronger and aims
      // into the pool. The board leaves the rim nose-down on a diagonal dive, so
      // the trick flows straight back into the bowl instead of stopping flat.
      const inX=a.nx,inZ=a.nz,boost=p.rimCartwheelDiveBoost??1.15,diveMin=p.rimCartwheelDiveMinSpeed??18,diveSpeed=Math.max((cw.entrySpeed||0)*boost,diveMin);
      const carry=C((cw.tangentSpeed||0)/Math.max(1,cw.entrySpeed||1),0,.6)*.35,dx=inX+a.tx*carry,dz=inZ+a.tz*carry,dl=Math.hypot(dx,dz)||1;
      const dvx=dx/dl*diveSpeed,dvz=dz/dl*diveSpeed,dvy=-diveSpeed*(p.rimCartwheelDiveDrop??.32);
      s.x=a.x;s.z=a.z;s.y=a.y+(p.hoverHeight??.78);s.yaw=Math.atan2(dvx,dvz);s.vx=dvx;s.vz=dvz;s.vy=dvy;s.speed=diveSpeed;s.forwardSpeed=diveSpeed;
      s.rimCartwheel=null;s.rimCartwheelRoll=0;s.rimCartwheelCooldown=p.rimCartwheelCooldown??.45;s.rimCartwheelCount=(s.rimCartwheelCount||0)+1;
      s.score+=points;s.lastTrick=MOONWHEEL_NAME;s.lastLanding='MOONWHEEL · CLEAN · +'+points;
      s.grounded=false;s.airborne=true;s.onRoof=false;s.airTime=0;s.airLock=Math.max(s.airLock||0,p.rimCartwheelDiveLock??.12);
      s.moonwheelDive=p.rimCartwheelDiveTime??.5;s.moonwheelDiveDir=cw.dir||1;s.moonwheelDiveLand=true;s.rimCartwheelArmReason='';
      s.combo.push({kind:'rimdive',name:'Moonwheel Dive',points:0,hold:0});
      s.telemetry.rimCartwheelActive=false;s.telemetry.rimCartwheelProgress=1;s.telemetry.rimCartwheelReady=false;s.telemetry.mode='Hover';
      s.events.push({type:'rim-cartwheel-exit',name:MOONWHEEL_NAME,clean:true,points,duration:cw.duration,entrySpeed:cw.entrySpeed,spinRate:cw.spinRate,angle:360,fast:cw.duration<=(p.rimCartwheelBaseTime??.95)*.62,diveSpeed,exitSpeed:diveSpeed,diveVx:dvx,diveVz:dvz,diveVy:dvy,inwardX:inX,inwardZ:inZ});
    }
    s.previous={...i};return s;
  }
  function createState(params=defaults,position={}){
    return {x:position.x??0,z:position.z??-28,y:position.y??params.hoverHeight,vx:0,vz:0,vy:0,yaw:position.yaw??0,lean:0,pitch:0,roll:0,
      speed:0,forwardSpeed:0,groundSpin:null,groundSpinYaw:0,spinCooldown:0,spinCount:0,spinPerfect:0,spinAt:-100,spinGrade:"",spinRetention:0,spinName:"",spinDirection:-1,spinDeniedAt:-100,airSpin:null,latchSpin:null,latchSpinYaw:0,latchSpinCooldown:0,latchSpinCount:0,flowTags:[],flowBest:0,flowLastAt:-100,flowTotal:0,flowLast:"",flowActive:false,flowStartSpeed:0,flowRetention:0,railExitId:null,slip:0,reverse:false,reverseDouble:false,reverseLatch:false,reverseHold:0,reverseAt:-100,driftBlend:0,slideActive:false,slidePhase:"",slideCount:0,slideDistance:0,slideBest:0,slideEntrySpeed:0,slideExitRetention:0,slideTime:0,counterCount:0,counterActive:false,buffUntil:-100,buffPower:0,buffAt:-100,buffCount:0,wallGuiding:false,grounded:true,airborne:false,airTime:0,airLock:0,flip:null,grab:null,spin:0,trickYaw:0,grabPose:0,overhead:null,overheadLift:0,overheadYaw:0,flipGrab:null,flipGrabMix:0,grabBack:0,maneuver:null,maneuverYaw:0,maneuverPitch:0,maneuverRoll:0,maneuverId:0,maneuverCount:0,fusionCount:0,retro:null,retroYaw:0,retroAt:-100,wheel:null,wheelYaw:0,wheelCool:-100,wheelCount:0,flexWheel:0,flex:null,flexUntil:-100,flexPose:0,flexCount:0,flexClean:0,flexDrops:0,flexBest:0,flexLast:null,flexDeniedAt:-100,fallen:null,retroCooldown:0,retroCount:0,retroGroundCount:0,sTapAt:-100,sBrake:false,sHoldTime:0,sCarve:0,sCarveUsed:false,tapPending:false,tapCarveCount:0,tapCarveEntrySpeed:0,tapCarveExitRetention:0,ballPose:0,buffer:{},trickDeniedAt:-100,qUsed:false,qRestore:0,qHold:0,burn:0,airLift:0,cornerAt:-100,lastBoostAt:-100,lastBoost:"",roofLandings:0,roofAt:-100,onRoof:false,roofBlockedAt:-100,overheadDeniedAt:-100,wall:null,wallTilt:0,wallHeading:0,wallCharge:1,wallAt:-100,wallExitAt:-100,wallExitReason:"",wallCooldown:0,wallRides:0,wallBestAngle:0,wallDistance:0,haloUsed:false,braceAt:-100,landingGrade:"",landingRetention:0,precisionLandings:0,perfectLandings:0,maxChain:0,lastChain:0,landingReady:false,coastHold:0,airBurst:0,airBursts:params.airBursts??0,airBurstCount:0,moonloopUntil:-100,rimCartwheel:null,rimCartwheelRoll:0,rimCartwheelCooldown:0,rimCartwheelCount:0,rimCartwheelArmUntil:-100,rimCartwheelArmReason:'',moonwheelDive:0,moonwheelDivePose:0,moonwheelDiveDir:1,moonwheelDiveLand:false,luxuryCombo:false,luxuryChain:0,luxuryBest:0,luxuryCount:0,luxuryAt:-100,luxuryLastAt:-100,luxuryResetAt:-100,luxuryAir:false,luxuryCarve:false,luxuryTurn:false,
      rail:null,railRides:0,railDistance:0,railAt:-100,railExitAt:-100,railExitReason:"",railCooldown:0,shortcuts:[],time:0,score:0,combo:[],attempts:0,landed:0,rough:0,lastTrick:'',lastLanding:'',landingAt:-100,previous:{},events:[],
      telemetry:{thrust:0,brake:0,magnetic:params.mass*params.gravity,lateral:0,accel:0,hoverError:0,zone:'Standard deck',mode:'Hover',magnet:1,kinetic:0}};
  }
  function hop(s,p,redirect=true){
    if(!s.grounded)return false;const carry=redirect&&Number.isFinite(p.hopForward)?C(p.hopForward,0,1):1;if(carry!==1){s.vx*=carry;s.vz*=carry;}s.vy=Math.max(s.vy,p.hopSpeed);s.airLock=.22;s.grounded=false;s.airborne=true;s.airTime=0;s.combo=[];if(redirect)s.airLift=0;s.events.push({type:'takeoff'});return true;
  }
  function landingCue(s,p,t){
    const clearance=Math.max(0,s.y-t.height-p.hoverHeight-.32);
    const vy=s.vy-(s.vx*t.slopeX+s.vz*t.slopeZ);
    const eta=(vy+Math.sqrt(vy*vy+2*p.gravity*clearance))/p.gravity;
    return s.airborne&&s.airTime>.18&&vy<-.8&&eta<=p.landingWindow;
  }
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function grantBuff(s,p,perfect){
    const power=perfect?p.perfectBuffPower:p.trickBuffPower,duration=p.trickBuffTime*(perfect?1.25:1);
    s.buffPower=Math.max(s.buffUntil>s.time?s.buffPower:0,power);s.buffUntil=Math.max(s.buffUntil,s.time+duration);s.buffAt=s.time;s.buffCount++;
    s.events.push({type:'trick-buff',power:s.buffPower,duration,perfect});
  }
  function spinReady(s,p,minSpeed,minForward){
    const fwd=minForward??1;
    return s.grounded&&!s.airborne&&!s.wall&&!s.rail&&!s.groundSpin&&!s.retro&&s.spinCooldown<=0&&s.speed>=(minSpeed??p.spinMinSpeed)&&(s.reverse?s.forwardSpeed<=-Math.max(fwd,0):s.forwardSpeed>=fwd);
  }
  // Steering intent is remembered even after release. A host may supply the last
  // discrete steering press as spinSteer (-1 / +1), catching taps between steps.
  // A single active steer overrides memory; both keys use the latest press.
  function rememberSpinDirection(s,i){
    // +1 spins toward the screen left (+yaw), -1 toward the screen right.
    if(i.a&&!i.d)s.spinDirection=1;
    else if(i.d&&!i.a)s.spinDirection=-1;
    else if(i.spinSteer===-1||i.spinSteer===1)s.spinDirection=-i.spinSteer;
    else if(i.a&&i.d){
      const newA=!s.previous.a,newD=!s.previous.d;
      if(newA!==newD)s.spinDirection=newA?1:-1;
    }
  }
  function startSpin(s,i,p,degrees,opts={}){
    const sign=s.spinDirection===-1?-1:1;
    const travel=Math.atan2(s.vx,s.vz);
    const landingSync=!!opts.landingSync,fromReverse=!!s.reverse,reverseDouble=!!s.reverseDouble;
    s.groundSpin={degrees,sign,progress:0,duration:(degrees===180?p.spin180Time:p.spin360Time)*(degrees===180?1+Math.max(0,s.speed-12)*.018:1),entrySpeed:s.speed,travel,initialYaw:s.yaw,offset:wrap(s.yaw-travel),locked:false,landingSync,fromReverse,reverseDouble,sHold:fromReverse&&!!i.s};
    s.spinDirection=sign;s.spinName=degrees===180?'Nacre Reversal':'Pearl Pirouette';
    if(fromReverse){s.reverse=false;s.reverseHold=0;}
    s.airSpin=null;s.reverseDouble=false;s.reverseLatch=false;s.moonloopUntil=-100;s.driftBlend=0;s.slideActive=false;s.slidePhase='';s.counterActive=false;s.sBrake=false;cancelCarve(s,'spin');s.tapPending=false;
    s.events.push({type:'spin-enter',degrees,sign,landingSync,fromReverse});
  }
  function finishSpin(s,p,interrupted=false){
    if(!s.groundSpin)return;
    const spin=s.groundSpin,ratio=spin.entrySpeed?Math.hypot(s.vx,s.vz)/spin.entrySpeed:0;
    s.spinCooldown=p.spinCooldown;s.spinAt=s.time;s.spinRetention=ratio;
    s.groundSpin=null;s.groundSpinYaw=interrupted?wrap(s.groundSpinYaw):0;
    if(!interrupted&&spin.fromReverse&&spin.degrees===360){s.reverse=true;s.reverseDouble=!!spin.reverseDouble;s.reverseLatch=true;s.reverseAt=s.time;}
    if(interrupted||ratio<.72){s.spinGrade='RELEASED';s.events.push({type:'spin-exit',degrees:spin.degrees,clean:false,retention:ratio,landingSync:!!spin.landingSync});return;}
    s.spinGrade=spin.locked?'PERFECT':'CLEAN';s.spinCount++;if(spin.locked)s.spinPerfect++;
    s.score+=(spin.degrees===180?160:220)+(spin.locked?100:0);
    grantBuff(s,p,spin.locked);
    s.events.push({type:'spin-exit',degrees:spin.degrees,clean:true,perfect:spin.locked,retention:ratio,landingSync:!!spin.landingSync});
  }
  function endAir(s,p,t,impact){
    if(s.wheel)s.events.push({type:'wheel-land',t:s.wheel.t,name:s.wheel.name||WHEEL_NAME});
    const spinReq=s.airSpin?s.airSpin.degrees:0;
    const flipOK=(!s.flip||s.flip.progress>=.97)&&(!s.overhead||s.overhead.progress>=.97)&&(!s.maneuver||s.maneuver.progress>=.97)&&(!s.retro||s.retro.progress>=.97)&&(!s.flipGrab||s.flipGrab.progress>=.97)&&(!s.latchSpin||s.latchSpin.progress>=.97);
    const heading=Math.abs(Math.atan2(s.vx*Math.cos(s.yaw)-s.vz*Math.sin(s.yaw),Math.max(.25,s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw))));
    const timed=s.time-s.braceAt<=p.landingWindow+.22;
    const target=!!t.landingTarget;
    const clean=flipOK&&heading<1.05;
    const perfect=clean&&timed&&heading<.45;
    // The automatic Moonwheel dive landing is a seamless re-entry, not a hard landing.
    const diveLand=!!s.moonwheelDiveLand;s.moonwheelDiveLand=false;
    const hard=!clean||(!timed&&!diveLand&&impact>11);
    const gentleTransfer=clean&&!hard&&heading<.45&&impact<4&&(s.time-s.railExitAt<1.2||s.time-s.wallExitAt<1.2);
    const retention=!clean?.53:perfect?p.perfectRetention:hard?p.hardRetention:gentleTransfer?Math.max(p.cleanRetention,p.transferLandingRetention):p.cleanRetention;
    s.vx*=retention;s.vz*=retention;s.landingRetention=retention;
    s.landingGrade=!clean?'ROUGH':perfect&&target?'PRECISION':perfect?'PERFECT':hard?'HARD':'CLEAN';
    if(perfect)s.perfectLandings++;
    if(perfect&&target)s.precisionLandings++;
    s.lastChain=s.combo.length;s.maxChain=Math.max(s.maxChain,s.lastChain);
    const kinds=new Set(s.combo.map(v=>v.name)),mult=1+Math.min(.75,Math.max(0,kinds.size-1)*.15);
    const raw=s.combo.reduce((a,b)=>a+(b.kind==='overhead'?400:(b.kind==='wall'||b.kind==='rail'||b.kind==='latchspin')?b.points:b.kind==='moonloop'?320:b.kind==='flip'?150:b.kind==='flipgrab'?b.points:b.kind==='retro'?b.points:b.kind==='flex'?b.points:(b.kind==='maneuver'||b.kind==='fusion')?b.points:60+Math.round((b.hold||0)*70)),0);
    const bonus=(perfect&&target?200:perfect?100:0),points=clean?Math.round(raw*mult)+bonus:0;
    if(s.combo.length){s.attempts++;if(clean)s.landed++;else s.rough++;}
    s.score+=points;
    if(clean&&!hard&&s.combo.length&&raw>0)grantBuff(s,p,perfect);
    s.lastTrick=s.combo.length?s.combo.map(v=>v.name).join(' + '):'Landing';
    s.lastLanding=s.landingGrade+' · '+Math.round(retention*100)+'% momentum'+(points?' · +'+points:'');
    s.landingAt=s.time;s.events.push({type:'landing',clean,points,tricks:s.combo.map(v=>v.name),grade:s.landingGrade,retention,target:t.landingTarget||null,impact,chain:kinds.size,multiplier:mult});
    if(s.wheel){s.wheel=null;s.wheelYaw=0;s.wheelCool=s.time+(p.wheelCooldown??1.2);}s.flex=null;s.flexUntil=-100;s.flexPose=0;s.flip=null;s.grab=null;s.combo=[];s.airTime=0;s.airborne=false;s.roll=0;s.pitch=0;s.spin=0;s.trickYaw=0;s.overhead=null;s.overheadLift=0;s.overheadYaw=0;s.flipGrab=null;s.flipGrabMix=0;s.grabBack=0;s.maneuver=null;s.maneuverYaw=0;s.maneuverPitch=0;s.maneuverRoll=0;s.retro=null;s.retroYaw=0;s.latchSpin=null;s.latchSpinYaw=0;s.airSpin=null;s.haloUsed=false;s.qUsed=false;s.qRestore=0;s.qHold=0;s.burn=0;s.airLift=0;s.braceAt=-100;s.airBursts=p.airBursts??0;s.airBurst=0;s.moonloopUntil=-100;s.rimCartwheel=null;s.rimCartwheelRoll=0;s.rimCartwheelArmUntil=-100;s.moonwheelDive=0;s.moonwheelDivePose=0;s.buffer={};s.tapPending=false;s.sBrake=false;s.reverseDouble=false;s.reverseLatch=false;
    return {perfect,spinDegrees:perfect?spinReq:0};
  }
  // Parametric quarter-pipe + vertical facade, facing the lane. Arc coordinate u is
  // measured along the board centerline; a signed normal gives consistent hover clearance.
  function wallPose(w,u,h){
    const r=Math.max(1,w.radius-h),arc=r*Math.PI/2,side=w.side||1,a=C(u/r,0,Math.PI/2),v=Math.max(0,u-arc);
    return {x:w.x0+side*r*Math.sin(a),y:w.radius-r*Math.cos(a)+v,angle:a,side,
      tangent:[side*Math.cos(a),Math.sin(a),0],normal:[-side*Math.sin(a),Math.cos(a),0],maxU:arc+(w.verticalHeight||0),r};
  }
  function airWallCandidate(s,p,w){
    if(!w||!s.airborne||s.wall||s.rail||s.wallCooldown>0||s.wallCharge<.65||s.speed<(w.wallMinSpeed??p.wallMinSpeed)||s.overhead||s.retro||s.flip&&s.flip.progress<.97||s.flipGrab&&s.flipGrab.progress<.97||s.maneuver&&s.maneuver.progress<.97)return null;
    if(s.z<w.z0||s.z>w.z1-1||Math.abs(s.vz)<p.wallMinSpeed*.7)return null;
    const side=w.side||1,r=Math.max(1,w.radius-p.hoverHeight),a=C(Math.atan2((s.x-w.x0)*side,w.radius-s.y),0,Math.PI/2);
    const u=r*a+(a>=Math.PI/2-.001?C(s.y-w.radius,0,w.verticalHeight||0):0);
    const pose=wallPose(w,u,p.hoverHeight),dist=Math.hypot(s.x-pose.x,s.y-pose.y);
    const away=s.vx*pose.normal[0]+s.vy*pose.normal[1];
    const offset=(s.x-pose.x)*pose.normal[0]+(s.y-pose.y)*pose.normal[1];
    if(dist>p.airWallReach||offset< -p.hoverHeight*.8||away>4.5||s.y<p.hoverHeight-.1)return null;
    return {u,pose,dist};
  }
  function wallReady(s,p,w){
    if(airWallCandidate(s,p,w))return true;
    if(!w||s.wall||s.rail||!s.grounded||s.airborne||s.reverse||s.wallCooldown>0||s.wallCharge<.65||s.speed<(w.wallMinSpeed??p.wallMinSpeed))return false;
    const side=w.side||1,d=(s.x-w.x0)*side;
    return s.z>=w.z0&&s.z<=w.z1-1&&d>=-p.wallCaptureRange&&d<=.85&&side*s.vx> -1.5&&Math.abs(s.vz)>2.4;
  }
  // Wall entry guide (24 Dec 2026): where to press E and the diagonal line to follow
  // into a wall ride. It exists only while the ground latch is ready (grounded, at
  // the foot of the wall, in the E spot) and never in the air, so the chevrons stay
  // at the bottom of the wall. The line aims toward the wall and along her travel
  // direction: the diagonal flips with her side of the wall (north or south run).
  // A rail in reach (railBlocked) hides the guide: at a rail foot E takes the rail.
  function wallGuide(s,p,w,railBlocked){
    if(railBlocked||!w||s.airborne||s.wall||s.rail||!wallReady(s,p,w))return null;
    const side=w.side||1,dir=s.vz<0?-1:1,x=w.x0+side*.15,z=C(s.z+dir*1.0,w.z0+.3,w.z1-1.3);
    return {id:w.id,x,z,dx:side*Math.SQRT1_2,dz:dir*Math.SQRT1_2,dir};
  }
  function latchSpinCheck(s,p,speed){
    if((s.latchSpinCooldown||0)>0)return {ok:false,reason:'COOLDOWN'};
    if(speed<(p.latchSpinMinSpeed??7))return {ok:false,reason:'NEED SPEED '+(p.latchSpinMinSpeed??7)};
    return {ok:true};
  }
  function startLatchSpin(s,p,kind,degrees){
    const conf=LATCH_SPINS[kind][degrees],dir=s.spinDirection===-1?-1:1;
    const entry={kind:'latchspin',name:conf.name,points:conf.points,code:(kind==='rail'?'R':'M')+degrees,hold:0};
    s.latchSpin={kind,degrees,dir,progress:0,duration:p[conf.time],entry};
    s.latchSpinYaw=0;s.latchSpinCount=(s.latchSpinCount||0)+1;
    s.combo.push(entry);
    s.events.push({type:'latch-spin',name:conf.name,degrees,kind,points:conf.points,duration:p[conf.time]});
  }
  function advanceLatchSpin(s,p,dt){
    if(!s.latchSpin)return false;
    const ls=s.latchSpin;ls.progress=Math.min(1,ls.progress+dt/ls.duration);
    const theta=ls.dir*(ls.degrees===180?Math.PI:TAU);
    s.latchSpinYaw=theta*smooth(ls.progress);
    if(ls.progress>=1){
      s.latchSpinYaw=0;
      if(ls.degrees===180){
        if(ls.kind==='rail'&&s.rail)s.rail.v*=-1;
        else if(ls.kind==='wall'&&s.wall){s.wall.vz*=-1;s.wall.vu*=-1;}
      }
      s.latchSpin=null;s.latchSpinCooldown=p.latchSpinCooldown??.55;
      s.events.push({type:'latch-spin-exit',name:ls.entry.name,degrees:ls.degrees,kind:ls.kind,points:ls.entry.points,clean:true});
      return true;
    }
    return false;
  }
  function cancelLatchSpin(s){
    if(!s.latchSpin)return;
    const ls=s.latchSpin;s.latchSpin=null;s.latchSpinYaw=0;dropEntry(s,ls.entry);
    s.events.push({type:'latch-spin-exit',name:ls.entry.name,degrees:ls.degrees,kind:ls.kind,points:ls.entry.points,clean:false});
  }
  function beginWall(s,p,w,air=null){
    endWheel(s,p);
    const side=w.side||1,r=Math.max(1,w.radius-p.hoverHeight),d=C((s.x-w.x0)*side,0,r*.2);
    const u=air?air.u:r*Math.asin(d/r),pose=wallPose(w,u,p.hoverHeight);
    s.wall={surface:w,u,vu:air?side*s.vx*Math.cos(pose.angle)+s.vy*Math.sin(pose.angle):Math.max(0,side*s.vx*Math.cos(pose.angle)+s.vy*Math.sin(pose.angle)),vz:s.vz,time:0,distance:0,maxAngle:pose.angle};
    const fromAir=s.airborne;if(s.groundSpin)finishSpin(s,p,true);if(s.retro)finishRetro(s,p,true);if(s.flip&&s.flip.progress<.97&&!s.flip.flipGrab)dropEntry(s,s.flip.entry);if(s.grab)dropEntry(s,s.grab.entry);if(s.overhead&&s.overhead.progress<.97)dropEntry(s,s.overhead.entry);if(s.flipGrab&&s.flipGrab.progress<.97)dropEntry(s,s.flipGrab.entry);if(s.maneuver&&s.maneuver.progress<.97)dropEntry(s,s.maneuver.comboEntry);s.groundSpinYaw=0;s.latchSpin=null;s.latchSpinYaw=0;s.airSpin=null;s.reverseDouble=false;s.reverseLatch=false;s.sBrake=false;cancelCarve(s,'latch');s.tapPending=false;s.rimCartwheelArmUntil=-100;s.rimCartwheelArmReason='';s.moonwheelDiveLand=false;s.wallAt=s.time;s.wallRides++;s.wallGuiding=false;s.driftBlend=0;s.slideActive=false;s.slidePhase="";s.airborne=false;s.grounded=false;s.onRoof=false;s.airTime=0;s.burn=0;s.airLift=0;s.moonloopUntil=-100;if(!fromAir)s.combo=[];s.flip=null;s.grab=null;s.overhead=null;s.overheadLift=0;s.overheadYaw=0;s.flipGrab=null;s.flipGrabMix=0;s.grabBack=0;s.maneuver=null;s.maneuverYaw=0;s.maneuverPitch=0;s.maneuverRoll=0;s.roll=0;s.spin=0;s.trickYaw=0;s.x=pose.x;s.y=pose.y;
    s.events.push({type:'wall-enter',id:w.id,transfer:fromAir});
  }
  function leaveWall(s,p,reason,pop=false){
    if(s.latchSpin)cancelLatchSpin(s);s.airSpin=null;s.reverseLatch=false;s.moonloopUntil=-100;
    const w=s.wall,pose=wallPose(w.surface,w.u,p.hoverHeight),[tx,ty]=pose.tangent,[nx,ny]=pose.normal,kick=pop?p.wallPopSpeed:2.7;
    // A soft release at the top of a tall facade settles onto the sky deck instead of
    // launching upward with the remaining climb speed; a Q vault still pops.
    const settle=w.surface.facadeSpeed>0&&!pop&&w.u>=pose.maxU-.45,outVu=settle?Math.min(w.vu,1.2):w.vu;
    s.vx=tx*outVu+nx*kick;s.vy=ty*outVu+ny*kick+(pop?3.5:0);s.vz=w.vz;
    // A release always moves away from the face, even when the rider was climbing.
    s.vx=pose.side*Math.min(-1.8,s.vx*pose.side);
    if(settle){
      // Top release on a tall tower steps onto the roof over the tower (toward the
      // wall side) and keeps the travel direction along the facade, at a settling
      // speed. The landing yaw runs along the sky deck, so W rides across the roof
      // instead of off its narrow front edge, and holding toward the tower reaches
      // the roof pad over the building.
      s.vx=pose.side*.9;s.vz=Math.sign(w.vz||1)*Math.min(Math.abs(w.vz),12);s.vy=Math.max(s.vy,0);
    }
    s.yaw=Math.atan2(s.vx,s.vz);    s.wallTilt=pose.side*(w.vz<0?-1:1)*pose.angle;s.wallHeading=s.yaw;
    s.wallBestAngle=Math.max(s.wallBestAngle,w.maxAngle*180/Math.PI);s.wallDistance+=w.distance;
    if(w.time>=.45&&w.maxAngle>=Math.PI/6)s.combo.push({kind:'wall',name:'Magnetic wall ride',points:Math.round(100+120*w.time+70*w.maxAngle)});
    s.wall=null;s.wallExitAt=s.time;s.wallExitReason=reason;s.wallCooldown=.55;s.grounded=false;s.airborne=true;s.airTime=0;s.airLock=.22;
    if(pop){s.qUsed=true;s.lastBoostAt=s.time;s.lastBoost='Wall vault';}
    s.events.push({type:'wall-exit',reason,pop,angle:pose.angle,distance:w.distance});
    s.events.push({type:'takeoff'});
  }
  function stepWall(s,i,dt,p){
    const w=s.wall,wall=w.surface,pose=wallPose(wall,w.u,p.hoverHeight),side=pose.side;
    const speed=Math.hypot(w.vu,w.vz),pop=i.q&&!s.previous.q;let travelSign=w.vz<0?-1:1;
    // Tall Dream District facades tune their own field, climb rate, hold time and
    // facade speed; older walls keep the shared defaults unchanged.
    const fieldG=wall.wallFieldG??p.wallFieldG,climbAccel=wall.wallClimbAccel??p.wallClimbAccel,holdTime=wall.wallHoldTime??p.wallHoldTime,autoClimb=wall.wallAutoClimb??p.wallAutoClimb,minSpeed=wall.wallMinSpeed??p.wallMinSpeed,maxVu=wall.maxClimbSpeed??Infinity;
    const atTop=w.u>=pose.maxU-.02, tower=wall.facadeSpeed>0;
    // Steer toward the wall side on screen: A climbs a left wall, D climbs a right wall,
    // also when she rides the facade in the -Z direction.
    const lock=i.w&&i.s&&!s.sBrake,brake=!!s.sBrake,steer=(i.a?1:0)-(i.d?1:0),climb=side*steer*travelSign;
    const normalDemand=p.gravity*(.55+Math.cos(pose.angle))+(w.u<pose.r*Math.PI/2?w.vu*w.vu/pose.r:0);
    const lowMomentum=speed<minSpeed*.65&&!atTop;
    if(pop||!i.e||s.wallCharge<=0||lowMomentum||normalDemand>p.gravity*fieldG){
      leaveWall(s,p,pop?'Vault':!i.e?'Field released':s.wallCharge<=0?'Field depleted':lowMomentum?'Low momentum':'Field overload',pop);
      s.previous={...i};return;
    }
    // Latch-only magnet combos: E + C tight 180 (reverses along the wall), E + X tight 360.
    const latch180=!!i.turn180&&!s.previous.turn180,latch360=!!i.turn360&&!s.previous.turn360;
    if((latch180||latch360)&&!s.latchSpin){
      const chk=latchSpinCheck(s,p,speed);
      if(chk.ok)startLatchSpin(s,p,'wall',latch360?360:180);
      else{s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:'MAGNET LOCK SPIN',reason:chk.reason});}
    }
    s.latchSpinCooldown=Math.max(0,(s.latchSpinCooldown||0)-dt);
    if(s.latchSpin){advanceLatchSpin(s,p,dt);travelSign=w.vz<0?-1:1;}
    // Downhill gravity acts along the cross-section; W drives along the facade.
    // On a tall facade W feeds a capped climb speed instead of runaway forward speed,
    // and stops pushing once she reaches the sky-deck edge so she does not sail off it.
    const thrust=i.w&&!lock?(tower?C(1-(Math.abs(w.vz)/(wall.facadeSpeed||p.topSpeed))**2,0,1)*p.thrust*(atTop?0:(wall.facadeThrust??.28)):p.thrust*Math.max(0,1-(Math.abs(w.vz)/p.topSpeed)**3)):0;
    const climbCommand=steer?climb:i.w?autoClimb:0;
    w.vu+=(climbCommand*climbAccel-p.gravity*Math.sin(pose.angle)-w.vu*.38)*dt;
    if(w.vu>maxVu)w.vu=maxVu;
    w.vz+=Math.sign(w.vz||1)*thrust/p.mass*dt;
    // A fast run-up is scrubbed down to the facade cruise speed instead of carrying her past the roof.
    if(tower&&Math.abs(w.vz)>wall.facadeSpeed)w.vz*=Math.exp(-(wall.facadeBrake??1.1)*dt);
    const brakeForce=lock?p.lockForce:brake?p.brakeForce:0,mag=Math.hypot(w.vu,w.vz);
    const d=mag?Math.min(1,brakeForce/p.mass*dt/mag):0,drag=Math.exp(-p.drag*dt);
    const vzDrag=Math.exp(-(p.drag+(tower&&atTop?(wall.topDrag??2.4):0))*dt);
    w.vu*=drag*(1-d);w.vz*=vzDrag*(1-d);
    w.u+=w.vu*dt;s.z+=w.vz*dt;w.time+=dt;w.distance+=Math.hypot(w.vu,w.vz)*dt;
    const drain=dt/holdTime*(.72+.28*C(normalDemand/(p.gravity*fieldG),0,1));
    s.wallCharge=C(s.wallCharge-drain,0,1);
    w.u=C(w.u,0,pose.maxU);if(w.u>=pose.maxU)w.vu=Math.min(w.vu,0);
    const next=wallPose(wall,w.u,p.hoverHeight);w.maxAngle=Math.max(w.maxAngle,next.angle);
    s.x=next.x;s.y=next.y;s.vx=next.tangent[0]*w.vu;s.vy=next.tangent[1]*w.vu;s.vz=w.vz;
    s.wallTilt=side*travelSign*next.angle;s.wallHeading=Math.hypot(s.vx,w.vz)>.05?Math.atan2(s.vx,w.vz):s.wallHeading;s.yaw=Math.atan2(s.vx,s.vz);
    s.speed=Math.hypot(w.vu,w.vz);s.forwardSpeed=s.speed;s.slip=0;s.pitch=0;s.lean=0;s.roll=0;s.spin=0;s.trickYaw=0;
    s.wallBestAngle=Math.max(s.wallBestAngle,w.maxAngle*180/Math.PI);
    s.telemetry={boost:0,cornerReady:false,overheadReady:false,slopeAccel:p.gravity*Math.sin(next.angle),thrust,brake:brakeForce,magnetic:p.mass*normalDemand,lateral:0,accel:(s.speed-speed)/dt,hoverError:0,zone:wall.name||'Magnetic facade',mode:'Wall ride',magnet:1,kinetic:.5*p.mass*s.speed*s.speed,wallReady:false,landingReady:false,wallAngle:next.angle*180/Math.PI,wallCharge:s.wallCharge,wallLoad:normalDemand/p.gravity};
    if(s.z<wall.z0||s.z>wall.z1||w.u<=0&&w.vu<0)leaveWall(s,p,s.z<wall.z0||s.z>wall.z1?'Facade end':'Return to deck');
    s.previous={...i};
  }
  // Prevent crossing the facade from its lane side while not latched. The curve
  // is a one-sided analytic boundary; real scenes should use swept mesh collision.
  function wallLimit(w,y){
    const r=w.radius,yy=C(y,0,r);
    return w.x0+(w.side||1)*Math.sqrt(Math.max(0,r*r-(r-yy)*(r-yy)));
  }


  // Rail paths are prepared once from the authored polyline. The physics core
  // projects the rider onto the nearest admissible segment, then integrates
  // signed arc distance instead of teleporting between waypoints.
  const railCache=new WeakMap();
  function railGeometry(r){
    if(railCache.has(r))return railCache.get(r);
    const segments=[];let length=0;
    for(let j=0;j<r.points.length-1;j++){
      const a=r.points[j],b=r.points[j+1],d=b.map((v,k)=>v-a[k]),len=Math.hypot(...d);
      if(len<1e-7)continue;segments.push({a,b,len,start:length,tangent:d.map(v=>v/len)});length+=len;
    }
    const geo={segments,length};railCache.set(r,geo);return geo;
  }
  function railPose(r,u){
    const g=railGeometry(r);if(!g.length)return null;
    u=C(u,0,g.length);const seg=g.segments.find(v=>u<=v.start+v.len)||g.segments.at(-1);
    const d=C(u-seg.start,0,seg.len),point=seg.a.map((v,j)=>v+seg.tangent[j]*d);
    return {point,tangent:seg.tangent,length:g.length,u};
  }
  function railCandidate(s,p,rails){
    if(s.rail||s.wall||s.speed<p.railMinSpeed||s.overhead||s.retro||s.flip&&s.flip.progress<.97||s.flipGrab&&s.flipGrab.progress<.97||s.maneuver&&s.maneuver.progress<.97)return null;
    let best=null;
    for(const r of rails){
      if(s.railCooldown>(r.id===s.railExitId?0:.53))continue;
      const g=railGeometry(r);for(const seg of g.segments){
        // Compare against rail top + board clearance, in 3 dimensions.
        const d=[s.x-seg.a[0],s.y-.32-seg.a[1],s.z-seg.a[2]],u=C(d.reduce((n,v,j)=>n+v*seg.tangent[j],0),0,seg.len);
        const dist=Math.hypot(...d.map((v,j)=>v-u*seg.tangent[j]));
        const along=s.vx*seg.tangent[0]+s.vy*seg.tangent[1]+s.vz*seg.tangent[2];
        const transfer=s.airborne&&(s.time-s.wallExitAt<2.5||s.time-s.railExitAt<2.5||s.airTime>.1),reach=transfer?p.transferReach:p.railReach;
        if(dist<=reach&&Math.abs(along)>=p.railMinSpeed*.86&&Math.abs(along)>=s.speed*.65&&(!best||dist<best.dist)){
          const mag=Math.hypot(s.vx,s.vy,s.vz);
          best={rail:r,u:seg.start+u,along:transfer?Math.sign(along)*lerp(Math.abs(along),mag,p.transferRedirect):along,dist,transfer};
        }
      }
    }
    return best;
  }
  function beginRail(s,p,c){
    endWheel(s,p);
    const pose=railPose(c.rail,c.u);
    s.rail={surface:c.rail,u:c.u,v:c.along,time:0,distance:0};
    if(s.groundSpin)finishSpin(s,p,true);if(s.retro)finishRetro(s,p,true);if(s.flip&&s.flip.progress<.97&&!s.flip.flipGrab)dropEntry(s,s.flip.entry);if(s.grab)dropEntry(s,s.grab.entry);if(s.overhead&&s.overhead.progress<.97)dropEntry(s,s.overhead.entry);if(s.flipGrab&&s.flipGrab.progress<.97)dropEntry(s,s.flipGrab.entry);if(s.maneuver&&s.maneuver.progress<.97)dropEntry(s,s.maneuver.comboEntry);s.groundSpinYaw=0;s.latchSpin=null;s.latchSpinYaw=0;s.airSpin=null;s.reverseDouble=false;s.reverseLatch=false;s.sBrake=false;cancelCarve(s,'latch');s.tapPending=false;s.rimCartwheelArmUntil=-100;s.rimCartwheelArmReason='';s.moonwheelDiveLand=false;s.railAt=s.time;s.railRides++;s.airborne=false;s.grounded=false;s.onRoof=false;s.airTime=0;s.burn=0;s.airLift=0;s.moonloopUntil=-100;s.flip=null;s.grab=null;s.overhead=null;s.flipGrab=null;s.flipGrabMix=0;s.grabBack=0;s.maneuver=null;s.maneuverYaw=0;s.maneuverPitch=0;s.maneuverRoll=0;s.roll=0;s.spin=0;s.trickYaw=0;s.overheadLift=0;s.overheadYaw=0;s.wallTilt=0;
    s.x=pose.point[0];s.y=pose.point[1]+.32;s.z=pose.point[2];
    s.events.push({type:'rail-enter',id:c.rail.id,distance:c.dist,transfer:c.transfer});
  }
  function leaveRail(s,p,reason,pop=false){
    if(s.latchSpin)cancelLatchSpin(s);s.airSpin=null;s.reverseLatch=false;s.moonloopUntil=-100;
    const r=s.rail,pose=railPose(r.surface,r.u),t=pose.tangent;
    s.vx=t[0]*r.v;s.vy=t[1]*r.v;s.vz=t[2]*r.v;
    // A vault retains tangential speed and adds vertical pop; a soft release
    // falls naturally. Re-capture is cooled down, so no repeated free boost.
    if(pop)s.vy=Math.max(s.vy,p.railPopSpeed);
    s.yaw=Math.atan2(s.vx,s.vz);
    if(r.distance>=5)s.combo.push({kind:'rail',name:'Grind · '+r.surface.name,points:Math.round(75+r.distance*3)});
    s.railDistance+=r.distance;s.railExitId=r.surface.id;s.railExitAt=s.time;s.railExitReason=reason;
    s.rail=null;s.railCooldown=.65;s.airborne=true;s.grounded=false;s.airTime=0;s.airLock=.18;
    if(pop){s.qUsed=true;s.lastBoostAt=s.time;s.lastBoost='Rail vault';}
    s.events.push({type:'rail-exit',id:r.surface.id,reason,pop,distance:r.distance});
    s.events.push({type:'takeoff'});
  }
  function stepRail(s,i,dt,p){
    const r=s.rail,pose=railPose(r.surface,r.u),t=pose.tangent,pop=i.q&&!s.previous.q,lock=i.w&&i.s&&!s.sBrake,brake=!!s.sBrake,speed=Math.abs(r.v);
    // A magnetic rail also refills the wall field reserve (24 Dec 2026), so a rider
    // who rides a rail to a magnetic wall starts there with a full field reserve.
    s.wallCharge=C(s.wallCharge+dt*.65,0,1);
    if(pop||!i.e||speed<p.railMinSpeed*.55){leaveRail(s,p,pop?'Vault':!i.e?'Latch released':'Low momentum',pop);s.previous={...i};return;}
    // Latch-only rail combos: E + C super tight 180 (reverses along the rail), E + X tight 360.
    const latch180=!!i.turn180&&!s.previous.turn180,latch360=!!i.turn360&&!s.previous.turn360;
    if((latch180||latch360)&&!s.latchSpin){
      const chk=latchSpinCheck(s,p,speed);
      if(chk.ok)startLatchSpin(s,p,'rail',latch360?360:180);
      else{s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:'RAIL LOCK SPIN',reason:chk.reason});}
    }
    s.latchSpinCooldown=Math.max(0,(s.latchSpinCooldown||0)-dt);
    if(s.latchSpin)advanceLatchSpin(s,p,dt);
    const sign=Math.sign(r.v)||1,thrust=i.w&&!lock?p.thrust*p.railThrust*Math.max(0,1-(speed/p.topSpeed)**3):0,force=lock?p.lockForce:brake?p.brakeForce:0;
    r.v+=(sign*thrust/p.mass-p.gravity*t[1])*dt;
    r.v=Math.sign(r.v)*Math.max(0,Math.abs(r.v)-force/p.mass*dt)*Math.exp(-p.railDrag*dt);
    const old=r.u;r.u=C(r.u+r.v*dt,0,pose.length);r.distance+=Math.abs(r.u-old);r.time+=dt;
    const n=railPose(r.surface,r.u),q=n.point;
    s.x=q[0];s.y=q[1]+.32;s.z=q[2];s.vx=n.tangent[0]*r.v;s.vy=n.tangent[1]*r.v;s.vz=n.tangent[2]*r.v;
    s.yaw=Math.atan2(s.vx,s.vz);s.speed=Math.abs(r.v);s.forwardSpeed=s.speed;s.slip=0;s.pitch=Math.atan2(s.vy,Math.hypot(s.vx,s.vz));s.lean=0;s.roll=0;s.spin=0;s.trickYaw=0;
    s.telemetry={boost:0,cornerReady:false,overheadReady:false,slopeAccel:-p.gravity*t[1]*sign,thrust,brake:force,magnetic:p.mass*p.gravity,lateral:0,accel:(s.speed-speed)/dt,hoverError:0,zone:r.surface.name,mode:'Magnetic grind',magnet:1,kinetic:.5*p.mass*s.speed*s.speed,wallReady:false,landingReady:false,wallAngle:0,wallCharge:s.wallCharge,wallLoad:0,railReady:false,railActive:true};
    const sh=r.surface.shortcut;if(sh&&s.z>=sh.z0&&s.z<=sh.z1&&!s.shortcuts.includes(sh.id)){s.shortcuts.push(sh.id);s.events.push({type:"shortcut",id:sh.id});}
    if(r.u<=1e-5&&r.v<0||r.u>=pose.length-1e-5&&r.v>0)leaveRail(s,p,'Rail end',false);
    s.previous={...i};
  }

  function simulateStep(s,i,dt,p=defaults,terrain=flat){
    dt=C(dt,0,1/60);if(!dt)return s;
    rememberSpinDirection(s,i);
    s.time+=dt;if(!s.groundSpin)s.groundSpinYaw*=Math.exp(-16*dt);s.spinCooldown=Math.max(0,s.spinCooldown-dt);s.retroCooldown=Math.max(0,(s.retroCooldown||0)-dt);s.latchSpinCooldown=Math.max(0,(s.latchSpinCooldown||0)-dt);s.rimCartwheelCooldown=Math.max(0,(s.rimCartwheelCooldown||0)-dt);s.moonwheelDive=Math.max(0,(s.moonwheelDive||0)-dt);s.moonwheelDivePose=lerp(s.moonwheelDivePose||0,(s.moonwheelDive||0)>0?1:0,1-Math.exp(-9*dt));
    // Wall and rail cooldowns tick in every state (24 Dec 2026): on the rail a wall
    // cooldown clears, and on the wall a rail cooldown clears, so a rider can move
    // between a wall and a nearby rail without waiting.
    s.railCooldown=Math.max(0,(s.railCooldown||0)-dt);s.wallCooldown=Math.max(0,(s.wallCooldown||0)-dt);
    // Vanity Split (V hold): only in the air just after an air Retrospin, a Halo
    // spin or a Moonloop. Holding V locks her into the splits with the board
    // behind her back while the timer runs; letting go before she gets too close
    // to the ground scores the held seconds, and holding too long makes her fall.
    const vDown=!!i.v,vPress=vDown&&!s.previous.v;
    if(s.fallen){
      const f=s.fallen,ft=terrainAt(terrain,s.x,s.z,s);
      f.time+=dt;s.vx=0;s.vz=0;s.vy=0;s.speed=0;s.forwardSpeed=0;s.grounded=true;s.airborne=false;s.airTime=0;s.airLock=0;s.roll=0;s.spin=0;s.pitch=0;s.lean=0;s.trickYaw=0;s.flexPose=0;s.y=ft.height+p.hoverHeight;
      if(f.time>=f.duration){s.fallen=null;s.events.push({type:'get-up',name:FLEX_NAME});}
      s.previous=snapInput(i);s.telemetry=baseTelemetry(s,p,ft,'Fallen');
      if(s.fallen){s.telemetry.fallen=true;s.telemetry.fallenLeft=Math.max(0,f.duration-f.time);}
      return s;
    }
    if(s.flex){
      if(vDown){
        const ft=terrainAt(terrain,s.x,s.z,s);
        if(s.y-ft.height<=p.flexDangerGap){bailFlex(s,p,ft);s.previous=snapInput(i);s.telemetry=baseTelemetry(s,p,ft,'Fallen');s.telemetry.fallen=true;s.telemetry.fallenLeft=s.fallen.duration;return s;}
        s.flex.t+=dt;i={v:true};
      }else finishFlex(s,p);
    }else if(vPress){
      const ft=terrainAt(terrain,s.x,s.z,s);
      if(!s.airborne||s.wall||s.rail)denyFlex(s,p,'AIR ONLY');
      else if(s.time>(s.flexUntil??-100)&&!s.wheel)denyFlex(s,p,'AFTER R SPIN, HALO OR MOONLOOP');
      else if(s.overhead||s.retro||s.grab||s.flip&&s.flip.progress<1||s.flipGrab||s.maneuver&&s.maneuver.progress<1)denyFlex(s,p,'FINISH CURRENT TRICK');
      else if(s.y-ft.height<=p.flexDangerGap+.12)denyFlex(s,p,'TOO CLOSE TO THE GROUND');
      else beginFlex(s,p);
    }
    s.buffer=s.buffer||{};const expiredDigits=[];
    for(const k of ['f','g',...DIGITS]){
      if(!!i[k]&&!s.previous[k])s.buffer[k]=p.trickBuffer??.16;
      else if(s.buffer[k]>0){s.buffer[k]=Math.max(0,s.buffer[k]-dt);if(s.buffer[k]===0&&DIGITS.includes(k))expiredDigits.push(k);}
    }
    if(i.overhead)s.buffer.f=0;
    s.sHoldTime=!!i.s?(s.sHoldTime||0)+dt:0;
    const sEdge=!!i.s&&!s.previous.s,sCanTap=!!s.wall||!!s.rail||(!s.airborne&&!!s.grounded);
    let sWasDouble=false;
    if(sEdge&&sCanTap){
      const gap=s.time-(s.sTapAt??-100);
      if(gap<=(p.doubleTapWindow??.32)&&gap>.01){
        // S double tap on the ground latches fast reverse at any speed: the board
        // brakes to a stop, then reverses up to reverseDoubleSpeed (100 km/h).
        const onGround=!s.wall&&!s.rail&&!s.airborne&&s.grounded;
        if(onGround){s.reverseDouble=true;s.reverseLatch=true;s.sBrake=false;s.events.push({type:'reverse-double'});}
        else{s.sBrake=true;s.events.push({type:'brake-engage'});}
        s.sTapAt=-100;cancelCarve(s,'reverse');s.tapPending=false;sWasDouble=true;
      }else s.sTapAt=s.time;
    }
    if(!i.s){s.sBrake=false;s.sCarveUsed=false;}
    const t=terrainAt(terrain,s.x,s.z,s),speed=Math.hypot(s.vx,s.vz),prevGround=s.grounded;
    // Lido Sunwheel and the opal deck spin pad: a grounded rider on a wheel disc launches up in a fast spin.
    if(t.wheel&&!s.wheel&&!s.flex&&!s.airborne&&s.grounded&&s.airLock<=0&&s.time>=(s.wheelCool??-100))beginWheel(s,p,t);
    if(s.wheel){
      const w=s.wheel;w.t+=dt;w.yaw=(w.yaw+(p.wheelSpinRate??13)*dt)%(Math.PI*2);s.wheelYaw=w.yaw;
      // W in the wheel flight propels her forward along her heading, up to the cap.
      if(i.w&&!s.flex){const a=(p.wheelThrust??24)*dt,mx=p.wheelThrustMax??30;s.vx+=Math.sin(s.yaw)*a;s.vz+=Math.cos(s.yaw)*a;const sp=Math.hypot(s.vx,s.vz);if(sp>mx){s.vx*=mx/sp;s.vz*=mx/sp;}s.lastBoostAt=s.time;s.lastBoost=s.wheel.name||WHEEL_NAME;}
    }
    if(s.rimCartwheel){stepRimCartwheel(s,i,dt,p);return s;}
    const rEdge=!!i.r&&!s.previous.r,eEdge=!!i.e&&!s.previous.e;
    const rimChord=(rEdge&&i.e)||(eEdge&&i.r);
    const rimChkEarly=rimChord?rimCartwheelCheck(s,p,t,speed,eEdge&&!rEdge):null;
    if(rimChkEarly&&rimChkEarly.ok){beginRimCartwheel(s,p,rimChkEarly);stepRimCartwheel(s,i,dt,p);return s;}
    // Pressing E + R early on the bowl wall or anywhere over the pool arms
    // Moonwheel for a short window; it fires by itself as soon as the rim
    // enters the catch window. A far press keeps the request instead of falling
    // through to a normal Retrospin.
    const rimArmPress=reason=>reason==='BELOW RIM'||reason==='ABOVE RIM'||reason==='MOVE TO BOWL RIM'||reason==='BOWL RIM ONLY';
    const rimArmKeep=reason=>rimArmPress(reason)||reason==='NEED SPEED '+(p.rimCartwheelMinSpeed??4);
    const inArmZone=chk=>!!chk&&(chk.near||!!t.bowl);
    if(rimChord&&inArmZone(rimChkEarly)&&rimArmPress(rimChkEarly.reason)){
      const wasArmed=(s.rimCartwheelArmUntil||-100)>s.time;
      const armReason=rimChkEarly.reason==='BOWL RIM ONLY'?'CLIMB TO RIM':rimChkEarly.reason;
      s.rimCartwheelArmUntil=s.time+(p.rimCartwheelArmTime??.55);s.rimCartwheelArmReason=armReason;
      if(!wasArmed)s.events.push({type:'rim-cartwheel-arm',name:MOONWHEEL_NAME,reason:armReason,until:s.rimCartwheelArmUntil});
    }else if(!rimChord&&(s.rimCartwheelArmUntil||-100)>s.time){
      const armChk=rimCartwheelCheck(s,p,t,speed);
      if(armChk.ok){beginRimCartwheel(s,p,armChk);stepRimCartwheel(s,i,dt,p);return s;}
      if(!inArmZone(armChk)||!rimArmKeep(armChk.reason))s.rimCartwheelArmUntil=-100;
    }
    if(s.wall){s.reverse=false;s.reverseHold=0;s.reverseLatch=false;s.driftBlend=0;s.slideActive=false;s.slidePhase="";s.wallGuiding=false;stepWall(s,i,dt,p);return s;}
    if(s.rail){s.reverse=false;s.reverseHold=0;s.reverseLatch=false;s.driftBlend=0;s.slideActive=false;s.slidePhase="";s.wallGuiding=false;stepRail(s,i,dt,p);return s;}
    const railPick=railCandidate(s,p,t.rails);
    if(i.e&&!i.s&&railPick){beginRail(s,p,railPick);stepRail(s,i,dt,p);return s;}
    if(s.grounded)s.wallCharge=C(s.wallCharge+dt*.65,0,1);
    s.wallTilt*=Math.exp(-8*dt);
    const airCatch=i.e&&!i.s?airWallCandidate(s,p,t.wall):null;
    if(airCatch){beginWall(s,p,t.wall,airCatch);stepWall(s,i,dt,p);return s;}
    s.wallGuiding=!!(i.e&&!i.s&&wallReady(s,p,t.wall)&&!s.airborne);
    if(s.wallGuiding&&(s.x-t.wall.x0)*(t.wall.side||1)>=-.14){beginWall(s,p,t.wall);stepWall(s,i,dt,p);return s;}

    // W+S polarity lock is the emergency brake: it engages on the first grounded
    // step at any speed, during a carve, spin or reverse, and cancels carving.
    const fieldLock=!!(i.w&&i.s&&s.grounded&&!s.airborne),steer=(i.a?1:0)-(i.d?1:0);
    let pHop=i.hop&&!s.previous.hop;
    const fRaw=!!i.f&&!s.previous.f&&!i.overhead, gRaw=!!i.g&&!s.previous.g;
    const f=i.f&&!s.previous.f&&!i.overhead, g=i.g&&!s.previous.g;
    const fPress=!i.overhead&&(fRaw||s.buffer.f>0), gPress=gRaw||s.buffer.g>0;
    const digitEdges=DIGITS.filter(k=>!!i[k]&&!s.previous[k]);
    const q=i.q&&!s.previous.q, over=i.overhead&&!s.previous.overhead;
    const rPress=!!i.r&&!s.previous.r;
    const spin180=!!i.turn180&&!s.previous.turn180,spin360=!!i.turn360&&!s.previous.turn360;
    if(rPress||rimChord){
      const armedNow=(s.rimCartwheelArmUntil||-100)>s.time;
      if(i.e&&rimChkEarly&&!rimChkEarly.ok&&(rimChkEarly.near||armedNow)){
        // An armed chord waits for the rim instead of reporting a denial or falling through to R.
        if(!armedNow){s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:MOONWHEEL_NAME,reason:rimChkEarly.reason});}
      }else if(rPress){
        const chk=retroCheck(s,p,flightGauges(s,p,t),!!s.grounded&&!s.airborne);
        if(chk.ok)startRetro(s,p,chk.air);
        else{s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:RETRO_NAME,reason:chk.reason});}
      }
    }
    if(fieldLock)s.tapPending=false;
    if((spin180||spin360)&&!s.groundSpin&&!f&&!g&&!over&&!rPress&&!s.wallGuiding){
      if(s.airborne){
        // Queue the landing spin through any air trick (flip, R retrospin, halo,
        // numbered trick or grab); Space on a perfect landing starts it.
        if(!s.wall&&!s.rail){s.airSpin={degrees:spin360?360:180,at:s.time};s.events.push({type:'spin-buffer',degrees:s.airSpin.degrees});}
      }else if(!s.retro&&!s.overhead&&(!i.s||s.reverse)&&!q){
        if(spinReady(s,p))startSpin(s,i,p,spin360?360:180);
        else{s.spinDeniedAt=s.time;s.events.push({type:'spin-denied',reason:s.spinCooldown>0?'COOLDOWN':(s.reverse?'REVERSE SPEED ':'NEED SPEED ')+(p.spinMinSpeed??10.5)});}
      }
    }
    // A ground spin stays through a small hover bounce off the deck, so a hard
    // landing does not cancel a C 180 or X 360 right after touchdown. It ends on
    // completion or on a deliberate input (brake, boost, trick, spin, carve, latch).
    if(s.groundSpin)s.groundSpin.sHold=!!(s.groundSpin.sHold&&i.s);
    if(s.groundSpin&&((i.s&&!s.groundSpin.sHold)||q||f||g||over||rPress||fPress||gPress||s.sCarve>0||s.retro||s.wallGuiding||(pHop&&!s.airborne&&s.groundSpin.progress<1-p.spinLockWindow))){finishSpin(s,p,true);}
    const gs=s.groundSpin;
    // Space on the ground locks a late spin; in the air Space only braces a landing.
    if(gs&&pHop){if(!s.airborne&&gs.progress>=1-p.spinLockWindow){gs.locked=true;s.events.push({type:'spin-lock'});}pHop=false;}
    const forwardLaunch=!t.launchDirection||(s.vx*t.launchDirection[0]+s.vz*t.launchDirection[1])>p.cornerMinSpeed*.72;
    const cornerNow=t.launch&&speed>=p.cornerMinSpeed&&forwardLaunch&&(s.grounded||s.airTime<.20);
    if(cornerNow)s.cornerAt=s.time;
    const cornerReady=s.time-s.cornerAt<=p.cornerGrace&&!s.qUsed;
    if(q&&!s.qUsed){
      if(s.grounded)hop(s,p,false);
      // A quick Q tap jumps slightly lower; holding Q past boostTapHold adds
      // the rest of the launch back so a held jump keeps its full height.
      const tap=p.boostTapSpeed!=null&&p.boostTapSpeed<p.boostSpeed,launch=tap?p.boostTapSpeed:p.boostSpeed;
      s.qUsed=true;s.burn=p.boostDuration;s.airLock=Math.max(s.airLock,.24);
      s.vy=Math.max(s.vy,launch+(cornerReady?p.cornerBonus+Math.min(1.2,speed*.035):0));
      s.qRestore=tap?p.boostSpeed-p.boostTapSpeed:0;s.qHold=0;
      s.lastBoostAt=s.time;s.lastBoost=cornerReady?'Corner impulse':'Vertical thrust';
      s.events.push({type:'boost',corner:cornerReady});
    }
    if(s.qRestore>0){
      if(i.q&&!s.grounded){
        s.qHold+=dt;const hold=p.boostTapHold??.12;
        if(s.qHold>=hold){s.vy+=s.qRestore;s.qRestore=0;}
      }else if(!i.q){s.qRestore=0;s.qHold=0;}
    }
    if(!i.q)s.burn=0;
    let liftBoost=s.burn>0&&i.q?p.mass*p.boostAccel:0;if(s.flex)liftBoost+=p.mass*p.gravity*(p.flexFloat??.72);
    const airHold=!!(s.airborne&&i.q&&p.airLiftTime>0&&s.airLift<p.airLiftTime);
    const airLift=!!(airHold&&s.burn<=0&&(p.airLiftAccel||p.airLiftDrag||p.airLiftConvert));
    const airRedirect=!!(airHold&&(p.airLiftDrag||p.airLiftConvert));
    if(airLift)liftBoost+=p.mass*(p.airLiftAccel||0);
    if(s.maneuver&&s.maneuver.progress<1&&s.maneuver.float>0){const env=Math.max(0,Math.min(1,s.maneuver.progress*6,(1-s.maneuver.progress)*6));liftBoost+=p.mass*p.gravity*s.maneuver.float*env;}
    s.burn=Math.max(0,s.burn-dt);
    if(over){
      if(trickReady(s,p,t)){
        const entry={kind:'overhead',name:'Halo spin',points:400},hg=flightGauges(s,p,t);if(s.grab){dropEntry(s,s.grab.entry);s.grab=null;}
        const duration=Math.min(p.overheadTime,Math.max(.14,hg.remaining-.04));
        s.overhead={progress:0,duration,entry};s.haloUsed=true;s.combo.push(entry);s.events.push({type:'overhead',name:'Halo spin',duration});
      }else{const reason=haloReason(s,p,t);s.overheadDeniedAt=s.time;s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:'Halo spin',reason});}
    }
    // W in the air is a short forward hover burst, limited per jump and refilled on landing.
    if(!!i.w&&!s.previous.w&&s.airborne&&!s.wheel&&s.airBursts>0&&p.airBurstTime>0){
      s.airBursts--;s.airBurst=p.airBurstTime;s.airBurstCount=(s.airBurstCount||0)+1;
      s.moonloopUntil=s.time+(p.moonloopWindow??.65);
      s.lastBoostAt=s.time;s.lastBoost='Hover burst';s.events.push({type:'air-burst',remaining:s.airBursts});
    }
    s.airLock=Math.max(0,s.airLock-dt);
    if(pHop&&s.airborne&&landingCue(s,p,t)){s.braceAt=s.time;s.events.push({type:"landing-brace"});}
    // F, G and the number tricks hop with full carry, so tricks do not kill speed.
    if(pHop)hop(s,p);
    if(!s.retro&&!s.overhead&&(fPress||gPress))hop(s,p,false);
    if(!s.retro&&!s.overhead&&digitEdges.length&&s.grounded&&!s.airborne){hop(s,p,false);const hold=(p.trickBuffer??.16)+2*(p.hopSpeed??8.1)/(p.gravity??18);for(const k of digitEdges)if(s.buffer[k]>0)s.buffer[k]=Math.max(s.buffer[k],hold);}
    const airBusy=!!s.overhead||!!s.retro||!!(s.maneuver&&s.maneuver.progress<.97)||!!(s.flipGrab&&s.flipGrab.progress<.97);
    const liveFlip=!!s.flip&&!s.flip.flipGrab&&s.flip.progress<.97;
    const chord=s.airborne&&!airBusy&&((fPress&&gPress)||(fPress&&!!s.grab)||(gPress&&liveFlip)||(!!i.f&&!!i.g&&liveFlip));
    if(chord){
      if(startFlipGrab(s,p)){s.buffer.f=0;s.buffer.g=0;}
    }else if(s.airborne&&!airBusy&&!s.flipGrab){
      if(fPress&&!s.grab&&(!s.flip||s.flip.progress>=.97)){
        const loop=s.airBurst>0||s.time<=s.moonloopUntil,move=loop?{kind:'moonloop',name:'Moonloop',axis:'pitch',angle:-TAU}:FLIPS[direction(i)];
        if(loop)s.moonloopUntil=-100;
        const entry={kind:loop?'moonloop':'flip',name:move.name,points:loop?320:150};
        s.flip={...move,progress:0,entry};s.combo.push(entry);s.events.push({type:loop?'moonloop':'flip',name:move.name});s.buffer.f=0;
      }
      if(gPress&&!s.grab&&(!s.flip||s.flip.progress>=.97)){
        const dir=direction(i),entry={kind:'grab',name:GRABS[dir],hold:0,code:dir};
        s.grab={dir,entry,age:0};s.combo.push(entry);s.events.push({type:'grab',name:entry.name});s.buffer.g=0;
      }
    }
    if(s.grab){s.grab.age=(s.grab.age||0)+dt;s.grab.entry.hold+=dt;if(!i.g&&s.grab.age>=(p.grabMinHold??.14))s.grab=null;}
    // Numbered air tricks 1-6, with pair fusions. A short input buffer waits for
    // clearance and air time after a hop, so tricks stay responsive.
    const digitCandidates=DIGITS.filter(k=>s.buffer[k]>0||expiredDigits.includes(k));
    const canDigits=!s.overhead&&!s.retro&&!(s.flip&&s.flip.progress<.97)&&!(s.flipGrab&&s.flipGrab.progress<.97);
    if(digitCandidates.length&&canDigits){
      const gauges=flightGauges(s,p,t),active=s.maneuver&&s.maneuver.progress<.97?s.maneuver:null;
      if(active){
        const other=digitCandidates.find(k=>!active.codes.includes(k)),a=TRICKS[active.codes[0]];
        if(other){
          const b=TRICKS[other],res=fuseManeuver(s,p,other,gauges,a,b);
          if(res==='OK'){[...active.codes,other].forEach(k=>s.buffer[k]=0);}
          else if(res==='DENIED'){s.buffer[other]=0;}
          else if(res==='WINDOW'){const f=FUSIONS[fusionKey(a.code,other)];s.buffer[other]=0;s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:f?f.name:b.name,reason:'FUSION WINDOW'});}
          else if(res==='NONE'&&expiredDigits.includes(other)){s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:b.name,reason:'FINISH CURRENT TRICK'});}
        }else if(expiredDigits.some(k=>active.codes.includes(k))){s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:a.name,reason:'IN PROGRESS'});}
      }else{
        const codes=[...new Set(digitCandidates)].sort();
        if(codes.length>=2){
          const a=TRICKS[codes[0]],b=TRICKS[codes[1]],f=FUSIONS[fusionKey(codes[0],codes[1])];
          if(f){
            const fused=fuseTricks(a,b,f,p.fusionClearanceBonus??.35,p.fusionTimeBonus??.10),chk=maneuverCheck(s,p,gauges,fused);
            if(chk.ok){startManeuver(s,p,fused,gauges,fused.codes);codes.forEach(k=>s.buffer[k]=0);}
            else if(codes.some(k=>expiredDigits.includes(k))){codes.forEach(k=>s.buffer[k]=0);s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:fused.name,reason:chk.reason});}
          }
        }else{
          const code=codes[0],m=TRICKS[code],chk=maneuverCheck(s,p,gauges,m);
          if(chk.ok){startManeuver(s,p,m,gauges,[code]);s.buffer[code]=0;}
          else if(expiredDigits.includes(code)){s.buffer[code]=0;s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:m.name,reason:chk.reason});}
        }
      }
    }else if(expiredDigits.length){
      for(const code of expiredDigits){const m=TRICKS[code];s.trickDeniedAt=s.time;s.events.push({type:'trick-denied',name:m.name,reason:'FINISH CURRENT TRICK'});}
    }
    const surfaceVy=s.vx*t.slopeX+s.vz*t.slopeZ;
    const fieldContact=s.airLock<=0&&s.y-t.height-p.hoverHeight<=.50&&s.vy-surfaceVy<3.5;
    const contact=fieldContact&&!s.airborne;
    const headingSpeed=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw);
    // S is the brake. S alone holds a clean magnetic brake at speed; under 18 km/h
    // (reverseTapMaxSpeed 5 m/s) an S tap latches normal reverse instead. Carving
    // needs S + A or S + D: a held S with steer at 18 km/h or over starts the
    // Moonball carve (no brake during the 0.72 s ball spin) and keeps braking
    // after it. S double tap latches fast reverse (100 km/h). W+S is polarity
    // lock at any speed and cancels any carve at once.
    const sTapReverse=()=>{s.reverseLatch=true;s.reverseDouble=false;s.sBrake=false;s.tapPending=false;};
    if(sEdge&&!sWasDouble&&contact&&!fieldLock&&!gs&&!s.reverse&&!s.overhead&&!s.retro&&s.sCarve<=0){
      s.tapPending=false;
      if(speed<(p.reverseTapMaxSpeed??5))sTapReverse();
      else{s.sBrake=true;if(steer&&startCarveTap(s,p))s.sCarveUsed=true;}
    }
    if(!contact||fieldLock||gs||s.overhead||s.retro){s.sBrake=false;s.tapPending=false;}
    // Holding S on the ground is always the brake, also after releasing W from
    // polarity lock or landing with S already held.
    if(i.s&&!i.w&&contact&&!fieldLock&&!gs&&!s.reverse&&!s.overhead&&!s.retro&&!s.sBrake&&!s.reverseLatch&&!s.reverseDouble)s.sBrake=true;
    // S first, steer a moment later: the same held S starts its one carve.
    if(s.sBrake&&i.s&&!i.w&&steer&&s.sCarve<=0&&!s.sCarveUsed&&contact&&!fieldLock&&!gs&&!s.reverse&&!s.overhead&&!s.retro&&speed>=(p.reverseTapMaxSpeed??5)){
      if(startCarveTap(s,p))s.sCarveUsed=true;
    }
    if(fieldLock)cancelCarve(s,'lock');
    if(!contact&&!s.wall&&!s.rail)s.sTapAt=-100;
    if(s.sCarve>0){const before=s.sCarve;s.sCarve=Math.max(0,s.sCarve-dt);if(before>0&&s.sCarve===0){const ret=s.tapCarveEntrySpeed?speed/s.tapCarveEntrySpeed:0;s.tapCarveExitRetention=ret;s.events.push({type:'carve-exit',clean:ret>=.72,canceled:false,retention:ret});}}
    const moonball=s.sCarve>0&&contact&&!s.reverse&&!fieldLock&&!s.wallGuiding;
    const atRestHold=contact&&!s.reverse&&!s.sBrake&&speed<=p.reverseStopSpeed&&!s.sCarve&&!s.retro;
    // A double-tap, or a single tap under 18 km/h, latches reverse, so she reverses without S held.
    const wantReverse=contact&&!gs&&!s.sCarve&&!s.retro&&(s.reverseLatch||(i.s&&(s.sBrake||s.reverse||atRestHold)));
    const canReverse=wantReverse&&!i.w&&!i.q&&!i.f&&!i.g&&!i.hop&&!i.overhead;
    if(!canReverse){s.reverse=false;s.reverseHold=0;s.reverseDouble=false;s.reverseLatch=false;}
    else if(!s.reverse){
      // Stop and hold briefly before entering the distinct reverse gear.
      if(speed<=p.reverseStopSpeed){s.reverseHold+=dt;if(s.reverseHold>=p.reverseDelay){
        s.reverse=true;s.sBrake=false;s.reverseAt=s.time;s.events.push({type:'reverse-engage',double:!!s.reverseDouble});
      }}else s.reverseHold=0;
    }
    // W cancels reverse and applies forward thrust (with opposing brake while
    // travelling backwards); W+S always holds magnetic polarity lock.
    const forwardBrake=!gs&&!!i.w&&!i.s&&contact&&headingSpeed<-.18;
    const latchBrake=s.reverseLatch&&!s.reverse&&!forwardBrake&&!fieldLock&&!gs;
    const brake=((!!i.s&&s.sBrake&&!fieldLock&&!s.reverse&&!moonball)||forwardBrake||latchBrake)&&!s.retro,carve=brake&&!!steer&&!forwardBrake;
    const reverseMotion=s.reverse||headingSpeed<-.18&&contact&&!brake;
    const preLateral=s.vx*Math.cos(s.yaw)-s.vz*Math.sin(s.yaw),preSlip=Math.atan2(preLateral,Math.max(.25,headingSpeed));
    const slideIntent=moonball?speed>=(p.tapCarveMinSpeed??6)*.7:(!gs&&contact&&!s.reverse&&!fieldLock&&!s.wallGuiding&&headingSpeed>2&&speed>=p.driftMinSpeed&&!!steer&&carve);
    const counter=!gs&&contact&&!s.reverse&&s.driftBlend>.13&&Math.abs(preSlip)>.13&&steer*preSlip>0;
    const slideDemand=slideIntent&&!counter;
    if(slideDemand&&!s.slideActive){s.slideActive=true;s.slideCount++;s.slideEntrySpeed=speed;s.slideTime=0;s.events.push({type:'slide-enter',braking:carve,moonball});}
    if(counter&&!s.counterActive){s.counterCount++;s.events.push({type:'countersteer'});}
    s.counterActive=counter;
    const recovery=counter?p.driftRecover*1.5:p.driftRecover;
    s.driftBlend=lerp(s.driftBlend,slideDemand?1:0,1-Math.exp(-(slideDemand?8:recovery)*dt));
    if(!contact||s.reverse||fieldLock){s.driftBlend=0;s.counterActive=false;}
    if(s.slideActive){s.slideTime+=dt;s.slideDistance+=speed*dt;s.slideBest=Math.max(s.slideBest,Math.abs(preSlip)*180/Math.PI);
      if(!contact||s.reverse||fieldLock||s.driftBlend<.08&&!slideDemand){s.slideActive=false;s.slideExitRetention=s.slideEntrySpeed?speed/s.slideEntrySpeed:0;s.events.push({type:'slide-exit',retention:s.slideExitRetention,duration:s.slideTime});}}
    s.slidePhase=counter?'Countersteer':moonball?'Moonball carve':slideDemand?(carve?'Brake slide':'Carve'):s.driftBlend>.10?'Grip recovery':'';
    const turnEffect=contact?1:p.airControl;
    const slideTurn=lerp(1,p.driftTurnGain,s.driftBlend),angleLimit=(s.driftBlend>.13&&steer*preSlip<0)?C((p.driftMaxAngle-Math.abs(preSlip))/.23,0,1):1;
    const turn=p.turnRate*(.30+.70*Math.min(speed/6,1))*slideTurn*(fieldLock?.70:1)*turnEffect*angleLimit;
    if(gs){
      const old=gs.progress;gs.progress=C(old+dt/gs.duration,0,1);
      const theta=gs.sign*(gs.degrees===180?Math.PI:TAU);
      // Broad, continuous direction bend. No acceleration or braking command is applied in a spin.
      if(gs.degrees===180){
        const delta=theta*(smooth(gs.progress)-smooth(old)),v=Math.hypot(s.vx,s.vz),heading=Math.atan2(s.vx,s.vz)+delta;
        s.vx=Math.sin(heading)*v;s.vz=Math.cos(heading)*v;s.yaw=heading+gs.offset*(1-smooth(Math.min(1,gs.progress*3)));
        s.groundSpinYaw=gs.sign*.48*Math.sin(gs.progress*Math.PI);
      }else{
        s.yaw=gs.fromReverse?gs.initialYaw:gs.travel+gs.offset*(1-smooth(Math.min(1,gs.progress*3)));
        s.groundSpinYaw=theta*smooth(gs.progress);
      }
    }else if(!(s.retro&&contact))s.yaw+=steer*(reverseMotion?-1:1)*turn*dt/(1+speed*.023);
    s.yaw=Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw));
    const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),rx=Math.cos(s.yaw),rz=-Math.sin(s.yaw);
    let forward=s.vx*fx+s.vz*fz,lateral=s.vx*rx+s.vz*rz;
    // Free glide: driving with W builds a coast hold up to coastHoldTime; while it
    // lasts, ground coast drag is zero. Braking, reversing or polarity lock cancels it.
    const coasting=contact&&!s.reverse&&!fieldLock&&!gs&&!brake,driving=coasting&&!!i.w&&!forwardBrake&&forward>.5;
    if(p.coastHoldTime>0){
      if(driving)s.coastHold=Math.min(p.coastHoldTime,(s.coastHold||0)+dt);
      else if(coasting&&s.coastHold>0)s.coastHold=Math.max(0,s.coastHold-dt);
      else if(brake||s.reverse||fieldLock||gs)s.coastHold=0;
    }else s.coastHold=0;
    const freeCoast=!!(p.coastHoldTime>0&&s.coastHold>0&&coasting);
    const buff=s.buffUntil>s.time?s.buffPower:0,driveBuff=contact&&!s.reverse?buff:0;
    const airBurstOn=!!(s.airBurst>0&&!contact&&!s.reverse&&!fieldLock&&!forwardBrake&&p.airBurstTime>0);
    const groundThrust=!gs&&i.w&&!fieldLock&&!forwardBrake&&!s.sBrake&&contact?p.thrust*(1+driveBuff)*Math.max(0,1-(Math.max(0,forward)/(p.topSpeed*(1+driveBuff*.35)))**3):0;
    const reverseMax=s.reverse&&s.reverseDouble?(p.reverseDoubleSpeed??((p.reverseSpeed??6.5)*2)):(p.reverseSpeed??6.5);
    // The 12th-power taper keeps fast reverse close to reverseDoubleSpeed (about
    // 100 km/h in play) while drag still acts, instead of stalling far below it.
    const reverseThrust=!gs&&s.reverse?p.thrust*(s.reverseDouble?(p.reverseDoubleThrust??p.reverseThrust):p.reverseThrust)*Math.max(0,1-(Math.max(0,-forward)/reverseMax)**12):0;
    const airThrust=airBurstOn?p.mass*p.airBurstAccel*Math.max(0,1-(Math.max(0,forward)/Math.max(p.topSpeed,p.airBurstSpeed||p.topSpeed))**4):0;
    const thrust=groundThrust+reverseThrust+airThrust,driveSign=s.reverse?-1:1;
    s.vx+=driveSign*fx*thrust/p.mass*dt;s.vz+=driveSign*fz*thrust/p.mass*dt;
    // Counterpropulsion: retro-thrust pushes against horizontal velocity for a short burn.
    if(s.retro&&s.retro.air&&s.retro.thrustLeft>0){const rr=s.retro,hv=Math.hypot(s.vx,s.vz);if(hv>.02){const dv=Math.min(hv,(p.retroThrust??22)*dt);s.vx-=s.vx/hv*dv;s.vz-=s.vz/hv*dv;}rr.thrustLeft=Math.max(0,rr.thrustLeft-dt);}
    if(airBurstOn)s.vy+=p.airBurstLift*dt;
    s.airBurst=Math.max(0,(s.airBurst||0)-dt);
    // Gravity projected onto a continuous slope, not a scripted speed multiplier.
    const slopeFactor=contact?p.gravity*p.slopeGain/(1+t.slopeX*t.slopeX+t.slopeZ*t.slopeZ):0;
    s.vx-=t.slopeX*slopeFactor*dt;s.vz-=t.slopeZ*slopeFactor*dt;
    const grip=gs?0:(contact?lerp(p.grip,p.carveGrip,s.driftBlend)*t.grip*Math.sqrt(t.magnet)*(counter?p.counterGrip:1):(p.airControl*.24));
    const beforeMag=Math.hypot(s.vx,s.vz),beforeLat=s.vx*rx+s.vz*rz,latDelta=beforeLat*(1-Math.exp(-grip*dt));
    s.vx-=rx*latDelta;s.vz-=rz*latDelta;
    // Redirect part of the lateral momentum on recovery, without adding energy.
    const afterGrip=Math.hypot(s.vx,s.vz);
    if(contact&&afterGrip>.1&&(s.driftBlend>.06||moonball)){const factor=lerp(1,beforeMag/afterGrip,moonball?1:p.driftMomentum*(counter?1:.35));s.vx*=factor;s.vz*=factor;}
    // Hold E to guide toward a compatible wall entry instead of requiring a
    // perfect steering angle; bounded acceleration, never a long position snap.
    if(s.wallGuiding&&contact){const side=t.wall.side||1,d=(s.x-t.wall.x0)*side,target=C(2.1-d*1.2,2.1,6.8),along=side*s.vx;s.vx+=side*C(target-along,-p.wallCaptureAccel*dt,p.wallCaptureAccel*dt);}
    const after=Math.hypot(s.vx,s.vz),brakeRequest=(fieldLock?p.lockForce:brake?p.brakeForce*(carve&&s.driftBlend>.1?lerp(.62,p.driftBrakeFactor,s.driftBlend):carve?.62:1):0)*(contact?Math.max(.16,t.magnet):.10);
    const noDrag=freeCoast||moonball||(s.retro&&contact);
    const brakeMag=Math.min(after,brakeRequest/p.mass*dt),d=after?brakeMag/after:0,drag=Math.exp(-(noDrag?0:p.drag+(contact&&t.magnet>1.3?.05:0))*(gs?p.spinDrag:1)*dt);
    s.vx*= (1-d)*drag;s.vz*= (1-d)*drag;if(s.flex){const kf=Math.exp(-(p.flexDrag??1.1)*dt);s.vx*=kf;s.vz*=kf;}
    // Air lift (hold Q in the air): turn outward speed into upward lift.
    if(airRedirect||airLift){if(airRedirect){const h0=Math.hypot(s.vx,s.vz),keep=Math.exp(-(p.airLiftDrag||0)*dt);s.vx*=keep;s.vz*=keep;const lost=h0-Math.hypot(s.vx,s.vz);s.vy+=(p.airLiftConvert||0)*lost;}s.airLift+=dt;}
    if(Math.hypot(s.vx,s.vz)<.035&&!i.w&&!s.reverse&&(slopeFactor*Math.hypot(t.slopeX,t.slopeZ)<.05||brake||fieldLock)){s.vx=0;s.vz=0}
    const oldX=s.x,oldZ=s.z;
    let nextX=s.x+s.vx*dt,nextZ=s.z+s.vz*dt,nt=terrainAt(terrain,nextX,nextZ,s);
    // On a sky-deck roof she is above the facade (roofActive): the roof carries her
    // over the tower top, so the wall solid must not stop her at the facade line.
    if(nt.wall&&!nt.roofActive&&s.y<nt.wall.radius+(nt.wall.verticalHeight||0)+.15){
      const w=nt.wall,side=w.side||1,r=w.radius,surf=wallLimit(w,s.y),front=surf-side*.18;
      const dOld=(oldX-surf)*side,dNew=(nextX-surf)*side,topX=w.x0+side*r;
      if(dOld<=0){
        // From the lane: stop on the front face, never pass through.
        if(dNew>0){nextX=front;s.vx=-side*Math.abs(s.vx)*.18;}
      }else if(s.y>r||(oldX-topX)*side>=0){
        // Behind the vertical facade: block the back face too.
        const backEdge=topX+side*.18;
        if((nextX-backEdge)*side<=0){nextX=backEdge;s.vx=side*Math.abs(s.vx)*.18;}
      }else{
        // Inside the curved ramp solid: push back out to the lane face.
        nextX=front;s.vx=-side*Math.abs(s.vx)*.18;
      }
    }
    // No invisible vertical snap through a building. Host may provide its own richer collision.
    // Only the roof body (the part with the building below it) blocks sideways; a
    // tower sky deck's cantilevered strip over the magnetic ramp is not a side
    // wall, so the wall solid below handles a rider who falls off the facade.
    if(nt.roof!==null&&nt.solidRoof&&nt.roofBody&&!nt.roofActive){
      const xOnly=terrainAt(terrain,nextX,oldZ,s),zOnly=terrainAt(terrain,oldX,nextZ,s);
      if(xOnly.roof!==null&&xOnly.roofBody&&!xOnly.roofActive){nextX=oldX;s.vx*=.12;}
      if(zOnly.roof!==null&&zOnly.roofBody&&!zOnly.roofActive){nextZ=oldZ;s.vz*=.12;}
      nt=terrainAt(terrain,nextX,nextZ,s);
      if(nt.roof!==null&&nt.roofBody&&!nt.roofActive){nextX=oldX;nextZ=oldZ;s.vx*=.2;s.vz*=.2;}
      s.roofBlockedAt=s.time;
    }
    if(nt.solids||nt.rounds){const bl=resolveBlockers(nt,s,nextX,nextZ);nextX=bl[0];nextZ=bl[1];}
    s.x=nextX;s.z=nextZ;nt=terrainAt(terrain,s.x,s.z,s);
    // Holding V over rising ground (a lip, rim or steep ramp) bails before she can touch down.
    if(s.flex&&s.y-nt.height<=p.flexDangerGap){bailFlex(s,p,nt);s.previous=snapInput(i);s.telemetry=baseTelemetry(s,p,nt,'Fallen');s.telemetry.fallen=true;s.telemetry.fallenLeft=s.fallen.duration;return s;}
    const gap=s.y-nt.height,err=p.hoverHeight-gap,nextSurfaceVy=s.vx*nt.slopeX+s.vz*nt.slopeZ;
    let mag=0;
    if(s.airLock<=0&&gap<p.hoverHeight+p.fieldRange&&(!s.airborne||s.vy<=0)){
      const k=p.spring*nt.magnet, damping=2*p.damping*Math.sqrt(k*p.mass);
      // Upward-only active field; weight compensation gives correct equilibrium on a flat deck.
      const falloff=C(1-Math.max(0,gap-p.hoverHeight)/p.fieldRange,0,1);
      mag=C((p.mass*p.gravity*nt.magnet+k*err-damping*(s.vy-nextSurfaceVy))*falloff,0,p.mass*p.gravity*4.5);
    }
    s.vy+=((mag+liftBoost)/p.mass-p.gravity)*dt;s.y+=s.vy*dt;
    // A ground spin is planted: the hover field catches the board at hover height
    // instead of letting a hard landing sink to the floor clamp and rebound.
    if(s.groundSpin&&s.airLock<=0&&!s.airborne&&s.y-nt.height<p.hoverHeight&&nt.magnet>.06){s.y=nt.height+p.hoverHeight;s.vy=nextSurfaceVy;}
    const impact=Math.max(0,nextSurfaceVy-s.vy);
    const floor=nt.height+.14;
    if(s.y<floor){s.y=floor;if(s.vy<0)s.vy=0;}
    let nowGround=s.airLock<=0&&s.y-nt.height<=p.hoverHeight+.32&&s.vy-nextSurfaceVy<2.5&&nt.magnet>.06;
    if(!nowGround&&!s.airborne){s.airborne=true;s.airTime=0;s.combo=[];s.events.push({type:'takeoff'});}
    if(s.airborne)s.airTime+=dt;
    let landed=null;
    if(nowGround&&s.airborne){
      if(nt.roofActive){s.roofLandings++;s.roofAt=s.time;s.events.push({type:'roof-landing',id:nt.roofId});}
      landed=endAir(s,p,nt,impact);
    }
    s.onRoof=nowGround&&nt.roofActive;
    if(s.onRoof&&nt.shortcutId&&!s.shortcuts.includes(nt.shortcutId)){s.shortcuts.push(nt.shortcutId);s.events.push({type:"shortcut",id:nt.shortcutId});}
    s.grounded=nowGround;if(gs&&gs.progress>=1)finishSpin(s,p,false);
    if(landed&&landed.spinDegrees){
      // A C/X press buffered in the air starts its spin on touchdown, but only after a
      // Space-timed perfect landing. Other landings drop the request.
      s.speed=Math.hypot(s.vx,s.vz);s.forwardSpeed=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw);
      // The perfect landing starts the queued spin at any speed, so it still
      // fires after an air R retrospin, halo, numbered trick or Moonwheel dive.
      if(spinReady(s,p,0,0))startSpin(s,i,p,landed.spinDegrees,{landingSync:true});
      else{s.spinDeniedAt=s.time;s.events.push({type:'spin-denied',reason:s.spinCooldown>0?'COOLDOWN':(s.groundSpin||s.retro)?'FINISH CURRENT TRICK':'LANDING BLOCKED',landing:true});}
    }
    if(s.flip){const fd=s.flip.flipGrab?(p.flipGrabTime??.78):p.flipTime;s.flip.progress=Math.min(1,s.flip.progress+dt/fd);if(s.flipGrab){s.flipGrab.progress=s.flip.progress;s.flipGrab.entry.hold+=dt;if(s.flip.progress>=1)s.flipGrab=null;}if(s.flip.progress>=1&&s.flip.kind==='moonloop'&&!s.flip.flipGrab&&!s.flip.loopDone){s.flip.loopDone=true;s.flexUntil=s.time+(p.flexWindow??.55);}}
    if(s.overhead){s.overhead.progress=Math.min(1,s.overhead.progress+dt/(s.overhead.duration||p.overheadTime));if(s.overhead.progress>=1){s.overhead=null;s.flexUntil=s.time+(p.flexWindow??.55);}}
    if(s.maneuver){const m=s.maneuver;m.progress=Math.min(1,m.progress+dt/m.duration);m.comboEntry.hold+=dt;if(m.progress>=1)s.maneuver=null;}
    if(s.retro){const rr=s.retro;rr.progress=Math.min(1,rr.progress+dt/rr.duration);s.retroYaw=TAU*2*smooth(rr.progress);if(rr.progress>=1)finishRetro(s,p,false);}
    const op=s.overhead?.progress??0;
    s.overheadLift=s.overhead?2.25*Math.min(smooth(op/.26),smooth((1-op)/.27)):0;
    s.overheadYaw=s.overhead?TAU*2*smooth((op-.23)/.53):0;
    const flipP=s.flip?s.flip.progress:0,rotation=s.flip?s.flip.angle*(flipP*flipP*(3-2*flipP)):0;
    const man=s.maneuver;
    if(man){const me=smooth(man.progress),env=Math.sin(man.progress*Math.PI);s.maneuverYaw=(man.yaw||0)*me;s.maneuverPitch=(man.pitch||0)*me;s.maneuverRoll=(man.roll||0)*me+(man.sway?.55*Math.sin(man.progress*TAU)*env:0);if(man.sway)s.maneuverPitch+=.22*env;}
    else{s.maneuverYaw=0;s.maneuverPitch=0;s.maneuverRoll=0;}
    // Carving lean (23 Dec 2026): a sharp turn, a powerslide or a Moonball carve
    // banks the deck harder and reacts faster, and steep ground adds to the lean.
    const leanSteep=Math.min(1.3,Math.hypot(nt.slopeX,nt.slopeZ)),leanSpeed=Math.min(speed/4+.25,1),leanGrip=Math.min(speed/38,1);
    const leanTarget=gs?-gs.sign*.29*Math.sin(gs.progress*Math.PI):s.retro?-s.retro.dir*.24*Math.sin(s.retro.progress*Math.PI):-steer*Math.min(.96,lerp(.38,.78,s.driftBlend)+.14*leanGrip*leanSteep+(moonball?.12:0))*leanSpeed;
    const leanRate=8+11*Math.min(1,s.driftBlend)+7*leanSteep*leanGrip+(moonball?5:0);
    s.lean=lerp(s.lean,leanTarget,1-Math.exp(-leanRate*dt));
    const divePose=s.moonwheelDivePose||0;
    const pitchTarget=(fieldLock?-.17:s.retro&&contact?0:brake?-.12:s.reverse?-.06:s.grab?-p.grabPitch:s.flipGrab?-p.flipGrabPitch:i.w?.08:0)+divePose*(p.rimCartwheelDivePitch??1.05);
    s.pitch=lerp(s.pitch,pitchTarget,1-Math.exp(-8*dt));
    s.roll=s.lean+(s.flip?.axis==='roll'?rotation:0)+(s.maneuverRoll||0)+divePose*(p.rimCartwheelDiveRoll??.38)*(s.moonwheelDiveDir||1);
    s.spin=(s.flip?.axis==='pitch'?rotation:0)+(s.maneuverPitch||0);
    s.trickYaw=(s.flip?.axis==='yaw'?rotation:0)+(s.maneuverYaw||0);
    s.grabPose=lerp(s.grabPose,(s.grab||s.flipGrab)?1:0,1-Math.exp(-11*dt));
    s.grabBack=lerp(s.grabBack||0,s.flipGrab?1:0,1-Math.exp(-14*dt));s.flipGrabMix=s.grabBack;s.flexPose=lerp(s.flexPose||0,s.flex?1:0,1-Math.exp(-16*dt));
    s.ballPose=lerp(s.ballPose||0,s.sCarve>0?1:0,1-Math.exp(-14*dt));
    s.speed=Math.hypot(s.vx,s.vz);s.forwardSpeed=s.vx*fx+s.vz*fz;s.slip=Math.atan2(s.vx*rx+s.vz*rz,Math.max(.25,Math.abs(s.forwardSpeed)));
    const gNow=flightGauges(s,p,nt),retroChk=retroCheck(s,p,gNow,contact&&s.grounded&&!s.airborne);
    const rimNow=rimCartwheelCheck(s,p,nt,Math.hypot(s.vx,s.vz));
    const modeNow=s.airborne?(s.flex?FLEX_NAME:s.wheel?(s.wheel.name||WHEEL_NAME):s.retro?RETRO_NAME:liftBoost?'Vertical thrust':airThrust>0?'Hover burst':'Airborne'):fieldLock?'Polarity lock':s.reverse?'Reverse':s.retro?RETRO_NAME:s.groundSpin?s.spinName:s.sCarve>0?'Moonball carve':s.slidePhase||(carve?'Brake carve':brake?'Magnetic brake':i.w?'Propulsion':Math.abs(steer)>0?'Carving':'Inertial coast');
    s.telemetry={boost:liftBoost+airThrust,cornerReady:cornerReady&&!s.qUsed,overheadReady:trickReady(s,p,nt),slopeAccel:Math.hypot(t.slopeX,t.slopeZ)*slopeFactor,thrust,brake:dt>0?brakeMag*p.mass/dt:0,magnetic:mag,lateral:Math.abs(latDelta)*p.mass/dt,accel:(s.speed-speed)/dt,hoverError:p.hoverHeight-(s.y-nt.height),zone:nt.name,mode:modeNow,magnet:nt.magnet,kinetic:.5*p.mass*s.speed*s.speed};
    s.landingReady=landingCue(s,p,nt);
    const rimArmed=(s.rimCartwheelArmUntil||-100)>s.time;
    Object.assign(s.telemetry,{flexActive:!!s.flex,flexTime:s.flex?s.flex.t:0,wheelActive:!!s.wheel,wheelTime:s.wheel?s.wheel.t:0,wheelYaw:s.wheelYaw||0,flexWheel:!!(s.flex&&s.wheel),flexReady:!!(s.airborne&&!s.flex&&(s.time<=s.flexUntil||!!s.wheel)&&!s.wall&&!s.rail&&!s.overhead&&!s.retro),flexWindow:Math.max(0,(s.flexUntil??-100)-s.time),flexLast:s.flexLast||null,fallen:false,rimCartwheelReady:rimNow.ok,rimCartwheelNear:!!rimNow.near,rimCartwheelReason:rimNow.ok?'READY':rimArmed?(s.rimCartwheelArmReason||'CLIMB TO RIM'):rimNow.reason,rimCartwheelActive:false,rimCartwheelProgress:0,rimCartwheelRate:0,rimCartwheelEntrySpeed:0,rimCartwheelArmed:rimArmed,moonwheelDive:s.moonwheelDivePose||0,driftBlend:s.driftBlend,slidePhase:s.slidePhase,counterReady:s.driftBlend>.13&&Math.abs(s.slip)>.13,wallGuiding:s.wallGuiding,wallGuide:wallGuide(s,p,nt.wall,!!railPick),buffPower:s.buffUntil>s.time?s.buffPower:0,buffRemaining:Math.max(0,s.buffUntil-s.time),driveGear:s.reverse?'R':s.forwardSpeed<-.1?'R coast':i.w?'D':'N',reverseReady:canReverse&&!s.reverse&&speed<=p.reverseStopSpeed,reverseProgress:C(s.reverseHold/p.reverseDelay,0,1),reverseDouble:!!s.reverseDouble,reverseTopSpeed:reverseMax,landingReady:s.landingReady,landingTarget:nt.landingTarget,railReady:!!railCandidate(s,p,nt.rails),railActive:false,wallReady:wallReady(s,p,nt.wall),wallCharge:s.wallCharge,wallAngle:0,wallLoad:0,airBursts:s.airBursts,airBurst:s.airBurst||0,moonloopReady:!!(s.airborne&&(s.airBurst>0||s.time<=s.moonloopUntil)&&!s.grab&&!s.overhead&&!s.retro&&!s.flipGrab&&!(s.maneuver&&s.maneuver.progress<.97)&&(!s.flip||s.flip.progress>=.97)),moonloopWindow:Math.max(0,(s.moonloopUntil??-100)-s.time),coastHold:s.coastHold||0,ballPose:s.ballPose,carveActive:s.sCarve>0,carveRemaining:s.sCarve,sBrake:s.sBrake,tapPending:s.tapPending,retroReady:retroChk.ok,retroReason:retroChk.ok?'READY':retroChk.reason,retroActive:!!s.retro,grab:!!s.grab,flipGrab:!!s.flipGrab,grabBack:s.grabBack,airSpin:s.airSpin?{degrees:s.airSpin.degrees}:null,maneuver:s.maneuver?{name:s.maneuver.name,code:s.maneuver.codes.join('+'),progress:s.maneuver.progress,fused:!!s.maneuver.fused}:null,airTricks:s.airborne?DIGITS.filter(k=>maneuverCheck(s,p,gNow,TRICKS[k]).ok):[]});
    s.previous=snapInput(i);return s;
  }
  // The flow ledger follows actual events and keeps a live line only while moving.
  function updateFlow(s,p,events){
    // Luxury Combo needs all three clean pieces while the flow ledger is live:
    // AIR: a PERFECT/PRECISION landing of a Halo spin, Moonloop or Moonwheel Dive;
    // CARVE: a completed clean Moonball carve (S + A or S + D, retention >= .72);
    // C/X LOCK: a clean landing-synced C/X spin locked with Space at LOCK NOW.
    // Plain braking, other spins, other tricks and retro/latch finishes add no
    // Luxury credit, so braking alone can never build the combo.
    const need=3,parts=()=>[!!s.luxuryAir,!!s.luxuryCarve,!!s.luxuryTurn];
    function endLuxury(reason){
      s.luxuryChain=0;s.luxuryLastAt=-100;s.luxuryAir=false;s.luxuryCarve=false;s.luxuryTurn=false;
      if(s.luxuryCombo){s.luxuryCombo=false;s.events.push({type:'luxury-exit',reason});}
    }
    const sustained=!!(s.wall||s.rail||s.groundSpin||s.slideActive||s.retro||s.maneuver||s.overhead||s.flipGrab||s.latchSpin||s.rimCartwheel||s.flex||s.fallen);
    if(s.flowActive&&s.speed<2&&!s.airborne&&!sustained||s.flowActive&&s.time-s.flowLastAt>p.flowWindow&&!sustained){
      s.flowActive=false;s.flowTags=[];s.flowLast='';s.flowRetention=0;endLuxury('flow ended');
    }
    if(s.flowActive&&sustained)s.flowLastAt=s.time;
    function add(label,key){
      if(s.flowTags.some(t=>t.key===key))return;
      if(!s.flowActive){s.flowActive=true;s.flowStartSpeed=Math.max(.1,s.speed);s.flowTags=[];}
      s.flowTags.push({label,key});s.flowLast=label;s.flowLastAt=s.time;s.flowBest=Math.max(s.flowBest,s.flowTags.length);
      if(s.flowTags.length>1){s.flowTotal++;s.events.push({type:'flow-link',label,count:s.flowTags.length});}
    }
    function stamp(part,label){
      if(!s.flowActive||s[part])return;
      if(s.time-(s.luxuryResetAt??-100)<.35)return;
      s[part]=true;s.luxuryChain=(s.luxuryChain||0)+1;s.luxuryBest=Math.max(s.luxuryBest||0,s.luxuryChain);s.luxuryLastAt=s.time;
      s.events.push({type:'luxury-step',part,label,chain:s.luxuryChain,need});
      if(!s.luxuryCombo&&s.luxuryChain>=need){
        s.luxuryCombo=true;s.luxuryAt=s.time;s.luxuryCount=(s.luxuryCount||0)+1;
        s.events.push({type:'luxury-enter',name:'Luxury Combo',chain:s.luxuryChain,need,parts:parts()});
      }
    }
    for(const e of events){
      if(e.type==='slide-enter')add(e.moonball?'Moonball carve':'Carve',e.moonball?'moonball':'carve');
      if(e.type==='carve-enter')add('Moonball carve','moonball');
      if(e.type==='carve-exit'&&e.clean&&e.retention>=.72)stamp('luxuryCarve','CARVE');
      if(e.type==='flip-grab')add('Seraph Sling','flipgrab');
      if(e.type==='maneuver')add(e.name,'air:'+e.codes.join('+'));
      if(e.type==='fusion')add(e.name,'fusion:'+e.codes.join('+'));
      if(e.type==='retro-enter')add('Counterpropulsion','retro');
      if(e.type==='retro-exit'&&e.clean)add('Retrospin','retro');
      if(e.type==='rim-cartwheel-enter')add('Moonwheel','rimcartwheel');
      if(e.type==='rim-cartwheel-exit'&&e.clean)add('Moonwheel dive','rimcartwheelclean');
      if(e.type==='flex-exit'&&e.clean)add(FLEX_NAME,'flex');
      if(e.type==='spin-exit'&&e.clean){add(e.degrees+'° spin','spin'+e.degrees);if(e.landingSync&&e.perfect)stamp('luxuryTurn','C/X LOCK');}
      if(e.type==='wall-enter')add('Wall ride','wall:'+e.id);
      if(e.type==='rail-enter')add('Rail grind','rail:'+e.id);
      if(e.type==='latch-spin')add(e.name,'latch:'+e.kind+':'+e.degrees);
      if(e.type==='latch-spin-exit'&&e.clean)add(e.name+' clean','latchclean:'+e.kind+':'+e.degrees);
      if((e.type==='wall-exit'||e.type==='rail-exit')&&e.pop)add('Vault','vault');
      if(e.type==='roof-landing'&&!events.some(v=>v.type==='landing'&&(!v.clean||v.grade==='HARD')))add('Rooftop','roof:'+(e.id||'deck'));
      if(e.type==='landing'&&e.clean&&e.tricks.some(t=>!t.startsWith('Grind')&&t!=='Magnetic wall ride')){
        add('Trick landing','trick');
        if((e.grade==='PERFECT'||e.grade==='PRECISION')&&e.tricks.some(t=>t==='Halo spin'||t==='Moonloop'||t==='Moonwheel Dive'))stamp('luxuryAir','AIR');
      }
      if(e.type==='landing'&&(!e.clean||e.grade==='HARD')){s.flowActive=false;s.flowTags=[];s.flowLast='';s.luxuryResetAt=s.time;endLuxury(e.grade==='HARD'?'hard landing':'rough landing');}
    }
    if(s.flowActive)s.flowRetention=s.rimCartwheel?1:s.speed/s.flowStartSpeed;
    s.telemetry.flowCount=s.flowTags.length;s.telemetry.flowBest=s.flowBest;
    s.telemetry.luxuryCombo=!!s.luxuryCombo;s.telemetry.luxuryChain=s.luxuryChain||0;s.telemetry.luxuryNeed=need;s.telemetry.luxuryProgress=s.luxuryCombo?1:Math.min(1,(s.luxuryChain||0)/need);s.telemetry.luxuryCount=s.luxuryCount||0;s.telemetry.luxuryBest=s.luxuryBest||0;s.telemetry.luxuryParts=parts();
    s.telemetry.spinReady=spinReady(s,p);s.telemetry.spinLockReady=!!(s.groundSpin&&!s.groundSpin.locked&&s.groundSpin.progress>=1-p.spinLockWindow);
  }
  function step(s,i,dt,p=defaults,terrain=flat){
    const at=s.events.length;simulateStep(s,i,dt,p,terrain);updateFlow(s,p,s.events.slice(at));return s;
  }
  // Host can call once per animation tick; substeps maintain stability without a DOM.
  function advance(s,input,dt,p=defaults,terrain=flat){let remaining=C(dt,0,.1);s.events.length=0;while(remaining>1e-7){const d=Math.min(1/120,remaining);step(s,input,d,p,terrain);remaining-=d;}return s;}
  return {defaults,presets,createState,advance,step,flat,FLIPS,GRABS,TRICKS,FUSIONS,DIGITS,SLING,RETRO_NAME,FLEX_NAME,MOONWHEEL_NAME,LATCH_SPINS,fusionKey,fuseTricks,maneuverCheck,retroCheck,terrainAt,trickReady,wallPose,wallReady,landingCue,railPose,railGeometry,railCandidate,spinReady,airWallCandidate,rimCartwheelCheck,rimCartwheelDuration};
});
