/* EchoDDT notification for the Signalwave 88.8 FM CRT TV stack (24 Dec 2026).
   Same NHI-P01 "Nacre Phosphor" hologram look as the Sticky Ghosts claw machine
   (nhi-p01.js + claw-holo.js): cut-corner frame, scanlines, a moving sweep
   line, corner brackets, tracked letters with a dark contrast stroke and a
   mint "YES" button. The claw's 840 x 480 surface is doubled to 1680 x 960 and
   painted on one big in-scene neonPlane that floats in front of the three CRT
   TV sculptures. Three small art planes put the Skate Plex cover on the light
   blue TV screens, only while the player stands under the Signalwave
   billboards in front of the Moon Basin Apartments exit. The prompt folds out
   from the EARLY approach zone: the Moon Basin exit and forecourt, the north
   end of the Moon Basin wall and the Moon Basin lip rail.
   Two-way prompt (25 Dec 2026): ask("play") asks "Play EchoDDT?" and
   ask("back") asks "Back to Asphalt Aquarium FM?" on the same surface, so the
   rider can switch the park radio back after choosing YES.
   TV hint (25 Dec 2026): when Fiji enters the cover zone under the billboards
   the three CRT screens swivel toward her and flicker, then the Skate Plex
   cover snaps to an EchoDDT station card for a beat and back to the cover. */
(function(){
'use strict';
const W=1680,H=960;                 // claw surface 840 x 480, doubled
const RIM='#a2fff2';
// World metres. The TV stack sits at x -39.06, z 124.15 on a 0.29 m plinth;
// the light-blue screens face south at z 124.11, y 0.30..2.85.
const CX=-39.06;
const PLANE={x:CX,y:2.40,z:122.35,w:5.8,h:5.8*H/W};      // 5.8 x 3.314 m, y 0.74..4.06
// The three light-blue screens (top to bottom): centre y and width in world
// metres, height .567; the cover planes sit 4 mm in front and overlap the
// light-blue plates by 3 cm.
const SCREENS=[
  {x:CX,y:1.575,z:124.106,w:1.701+3e-2,h:.567+3e-2},
  {x:CX,y:2.562,z:124.106,w:1.470+3e-2,h:.567+3e-2},
  {x:CX,y:0.588,z:124.106,w:1.932+3e-2,h:.567+3e-2}
];
// Cover zone: standing under the Signalwave billboards (10.9 m wide, x -44.5..
// -33.6) in front of the Moon Basin Apartments exit, facing the TV stack.
const ZONE={x0:-44.3,x1:-33.8,z0:116.6,z1:123.6};
// Prompt zone (24 Dec 2026): the approach to the TV stack. EARLY holds the Moon
// Basin Apartments exit and forecourt (ZONE sits inside it), the north end of
// the Moon Basin magnetic wall and the Moon Basin lip rail where it runs along
// the wall top (from world z 99 north, 24 rail units before the lip north turn
// at 109.1), drops the north shoulder and lands at its deck foot (-38.14,
// 113.53). The hologram folds out as soon as the rider enters this zone, so a
// rider on the lip rail, on the wall or at the Moon Basin exit sees it open
// ahead of her instead of only at the stack plinth. Right at the stack
// (x -40.9..-37.2, z 121.2..123.6, inside ZONE) the chase camera keeps both
// buttons fully on screen (16:9 and wider); the early prompt is also fully on
// screen there on the lip rail, at the Moon Basin exit and in the forecourt.
const EARLY={x0:-50,x1:-31,z0:99,z1:125.6};
// Audio bleed hint (25 Dec 2026): the EchoDDT riff level for the approach, 0..1.
// It is quiet (HINT.low) on the lip over the Moon Basin wall and the wall top
// (world z 99 to 108: the south edge of EARLY, the lip north turn at 109 and the
// lip rail run) and then grows with z along the north shoulder and the deck foot
// into the forecourt, holding at 1 from z 118 north (the TV stack plane is at
// z 122.35). The caller keeps it at 0 while the prompt is closed.
const HINT={z0:108,z1:118,low:.35,high:1};
function hint(x,z){
  const t=Math.max(0,Math.min(1,((Number(z)||0)-HINT.z0)/(HINT.z1-HINT.z0))),s=t*t*(3-2*t);
  return HINT.low+(HINT.high-HINT.low)*s;
}
// Buttons, in holo canvas pixels (claw bounds [216,325,408,401] / [432,325,624,401]
// doubled and widened so they are easy to hit on the big plane).
const BOUNDS={yes:[268,588,760,752],no:[920,588,1412,752]};
const LABEL='▶ YES',LABEL_NO='NO';
// Two-way prompt (25 Dec 2026): the same hologram asks "Play EchoDDT?" while the
// park radio is on Asphalt Aquarium FM, and "Back to Asphalt Aquarium FM?" once
// the station is EchoDDT. `size` is the tracked title size in surface pixels:
// the longer switch-back question fits the 1680 px surface at 100 px (measured
// 1423 px wide in Chromium, inside the 86..1594 frame).
const PLAY={title:'Play EchoDDT?',size:196,head:'✧  ECHODDT  /  ULTRA ZONE SKATE PLEX',sub:'ウルトラ ゾーン スケート プレックス'};
const BACK={title:'Back to Asphalt Aquarium FM?',size:100,head:'✧  ASPHALT AQUARIUM FM  /  SIGNALWAVE 88.8',sub:'アスファルト アクアリウム FM'};
const TITLES={play:PLAY,back:BACK};
const TITLE=PLAY.title,HEAD=PLAY.head,SUB=PLAY.sub;
let copy=PLAY;

let texCanvas=null,g=null,holoPlane=null,coverPlanes=[],mountedK=.28;
let coverImg=null,coverReady=false;
let mode='idle',closing=false,transitionAt=0,lastPaint=-1e9,paintedRaw=-1,paintedHover='',force=true,texDirty=false;
let hovered=null,lastCam=null,lastQuad=null,revealed=false,zoneOn=false;
let onYesCb=null,onNoCb=null;
const mq=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const reduced=()=>!!mq.matches;
const ease=t=>t*t*(3-2*t);

function texture(){
  if(!texCanvas){
    texCanvas=document.createElement('canvas');texCanvas.width=W;texCanvas.height=H;texCanvas._nacreRevision=0;
    g=texCanvas.getContext('2d');
  }
  return texCanvas;
}

// ---------- Skate Plex cover on the three TV screens ----------
// Each art canvas is the aspect of its TV screen: the full square cover fitted
// to the screen height in the middle, over a dim wide crop of the same cover
// that fills the rest of the light-blue screen, with fine CRT scanlines.
// roll (pixels) shifts the picture vertically with wrap for the CRT flicker.
function paintCover(ctx,w,h,roll=0){
  ctx.fillStyle='#05060f';ctx.fillRect(0,0,w,h);
  const img=coverImg;
  if(!coverReady||!img||!img.naturalWidth)return;
  const iw=img.naturalWidth,ih=img.naturalHeight;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // Wide backdrop: centre band of the cover scaled to the screen width, dimmed.
  const band=Math.max(1,Math.min(ih,iw*h/w)),wrap=roll?[-h,0,h]:[0];
  for(const dy of wrap){ctx.globalAlpha=.30;ctx.drawImage(img,0,(ih-band)/2,iw,band,0,roll+dy,w,h);ctx.globalAlpha=1;}
  ctx.fillStyle='rgba(5,6,15,.34)';ctx.fillRect(0,0,w,h);
  // Full square cover, centred and fitted to the screen height.
  const size=h,x=Math.round((w-size)/2);
  for(const dy of wrap)ctx.drawImage(img,0,0,iw,ih,x,roll+dy,size,size);
  if(!roll){
    ctx.strokeStyle='rgba(162,255,242,.42)';ctx.lineWidth=Math.max(1,h*.014);ctx.strokeRect(x+.5,.5,size-1,h-1);
    // CRT scanlines over the picture.
    ctx.fillStyle='rgba(4,8,18,.18)';
    for(let y=1;y<h;y+=5)ctx.fillRect(0,y,w,2);
  }
}
// ---------- TV hint ----------
// When Fiji enters the cover zone the three CRT screens swivel toward her on
// their vertical axes (clamped to TV.turn) and flicker like a CRT waking up;
// then the Skate Plex cover snaps to an EchoDDT station card for a beat and
// back to the cover. The screens keep facing her while she stays in the zone.
// With reduced motion the screens stay straight and the cover shows at once.
const TV={turn:.45,turnMs:560,cardMs:440,swivelMs:340,staggerMs:55,flashMs:60,stepMs:40,clear:.003};
let tvAt=0,tvMs=-1,tvPhaseName='cover',tvStepKey='',tvRest=[],tvHer=null;
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
function tvPhase(ms){return ms<TV.turnMs?'turn':ms<TV.turnMs+TV.cardMs?'card':'cover';}
// Yaw for screen i to face the point (x, z); the screens rest at PI (south).
function tvFace(i,x,z){
  const s=SCREENS[i];if(!s)return Math.PI;
  const d=Math.atan2(x-s.x,z-s.z),r=Math.atan2(Math.sin(d-Math.PI),Math.cos(d-Math.PI));
  return Math.PI+clampN(r,-TV.turn,TV.turn);
}
// Eased swivel progress 0..1 (slight overshoot), one screen after another.
function tvSwivel(i,ms){
  const t=clampN((ms-i*TV.staggerMs)/TV.swivelMs,0,1),u=t-1;
  return 1+2.70158*u*u*u+1.70158*u*u;
}
// Place screen i at yaw; the plane sits 4 mm in front of its light-blue plate at
// rest, so push it forward as it turns and keep its rear edge in front of that plate.
function tvPlace(i,yaw){
  const c=coverPlanes[i],rest=tvRest[i];if(!c)return;
  c.r[1]=yaw;
  const sh=rest?rest.hw*Math.abs(Math.sin(yaw-Math.PI)):0;
  if(rest&&c.p)c.p[2]=rest.z-(sh>1e-9?sh+rest.m:0);
}
function tvRand(n){let x=(Math.imul(n|0,2654435761)+1013904223)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return (x>>>0)/4294967296;}
// CRT wake-up: the picture opens from a bright line, then rolls and flickers.
function paintFlicker(ctx,w,h,i,ms){
  const f=Math.floor(ms/33),j=ms<220?(tvRand(f*3+i)-.5)*w*.02:0,roll=ms<70?0:((ms-70)*.9)%h,open=Math.max(.03,Math.min(1,ms/70)),hh=h*open;
  ctx.fillStyle='#05060f';ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(j,0);ctx.beginPath();ctx.rect(0,(h-hh)/2,w,hh);ctx.clip();
  paintCover(ctx,w,h,roll);
  ctx.restore();
  if(ms<70){
    const a=1-ms/70;
    ctx.fillStyle='rgba(226,255,248,'+(.35+.6*a).toFixed(3)+')';ctx.fillRect(0,(h-hh)/2-2,w,4);
    ctx.fillStyle='rgba(162,255,242,'+(.25*a).toFixed(3)+')';ctx.fillRect(0,h/2-6,w,12);
  }else{
    const k=tvRand(f*5+i*11+1);
    ctx.fillStyle='rgba(3,7,16,'+(k*.34).toFixed(3)+')';ctx.fillRect(j,0,w,h);
    if(k>.84){ctx.fillStyle='rgba(220,255,246,'+((k-.84)*2.4).toFixed(3)+')';ctx.fillRect(j,0,w,h);}
    const by=((ms*.75)%(h+48))-24,gr=ctx.createLinearGradient?ctx.createLinearGradient(0,by-14,0,by+14):null;
    if(gr){gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(214,255,246,.22)');gr.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gr;ctx.fillRect(j,by-14,w,28);}
    for(let b=0;b<4;b++){const n=f*13+b*7+i,y=tvRand(n)*(h-6),x=tvRand(n+1)*w*.5,ww=w*(.15+tvRand(n+2)*.5);ctx.fillStyle='rgba(214,255,246,'+(.08+tvRand(n+3)*.22).toFixed(3)+')';ctx.fillRect(j+x,y,ww,2+tvRand(n+4)*4);}
  }
  ctx.fillStyle='rgba(4,8,18,.2)';for(let y=1;y<h;y+=5)ctx.fillRect(0,y,w,2);
}
// Tracked text fitted to maxW: shrinks the size and gap until the line fits.
function tvTracked(ctx,text,cx,y,size,gap,color,weight,maxW){
  ctx.save();ctx.textBaseline='middle';ctx.textAlign='left';
  const chars=[...text],measure=()=>{ctx.font=(weight||'700')+' '+size+'px system-ui, "Segoe UI", sans-serif';const ws=chars.map(c=>ctx.measureText(c).width);return [ws,ws.reduce((a,b)=>a+b,0)+Math.max(0,chars.length-1)*gap];};
  let m=measure();
  for(let k=0;k<12&&maxW&&m[1]>maxW;k++){const f=Math.max(.5,maxW/m[1]);size=Math.max(8,Math.floor(size*f));gap=Math.max(1,gap*f);m=measure();}
  let xx=cx-m[1]/2;ctx.fillStyle=color;
  for(let i=0;i<chars.length;i++){ctx.fillText(chars[i],xx,y);xx+=m[0][i]+gap;}
  ctx.restore();
  return size;
}
// The EchoDDT station card: pastel colour bars, tracked phosphor title and scanlines.
function paintCard(ctx,w,h,i,ms){
  const t=ms-TV.turnMs;
  ctx.fillStyle='#05060f';ctx.fillRect(0,0,w,h);
  const bg=ctx.createLinearGradient?ctx.createLinearGradient(0,0,w,h):null;
  if(bg){bg.addColorStop(0,'rgba(16,52,66,.62)');bg.addColorStop(1,'rgba(32,20,60,.62)');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);}
  const bh=Math.max(4,h*.075),bars=['#a2fff2','#ffb3e6','#c9b8ff','#fff3a0','#8fe6ff','#ffd0a8'];
  for(let k=0;k<bars.length;k++){ctx.fillStyle=bars[k];ctx.fillRect(Math.round(w*k/bars.length),h-bh,Math.ceil(w/bars.length)+1,bh);}
  ctx.fillStyle='rgba(4,8,18,.36)';for(let y=h-bh+1;y<h;y+=5)ctx.fillRect(0,y,w,2);
  const lw=Math.max(2,h*.018);ctx.strokeStyle='#a2fff2';ctx.lineWidth=lw;ctx.strokeRect(lw/2,lw/2,w-lw,h-lw);
  tvTracked(ctx,'✧  SIGNALWAVE 88.8  ✧',w/2,h*.18,Math.round(h*.095),h*.03,'#a2fff2','500',w*.86);
  const size=tvTracked(ctx,'ECHODDT',w/2,h*.5,Math.round(Math.min(h*.44,w*.2)),Math.round(h*.035),'#eefaff','800',w*.86);
  ctx.fillStyle='#a2fff2';const uw=Math.min(w*.5,size*4.2);ctx.fillRect(w/2-uw/2,h*.5+size*.52,uw,Math.max(2,h*.014));
  tvTracked(ctx,'ULTRA ZONE SKATE PLEX',w/2,h*.83,Math.round(h*.105),Math.round(h*.05),'#f0e9ff','600',w*.86);
  ctx.fillStyle='rgba(4,8,18,.18)';for(let y=1;y<h;y+=5)ctx.fillRect(0,y,w,2);
  const fl=1-clampN(t/TV.flashMs,0,1);
  if(fl>0){ctx.fillStyle='rgba(236,255,250,'+(fl*.92).toFixed(3)+')';ctx.fillRect(0,0,w,h);}
}
function paintScreen(ctx,w,h,i){
  ctx.setTransform(1,0,0,1,0,0);
  if(zoneOn&&!reduced()&&tvMs>=0&&tvMs<TV.turnMs+TV.cardMs){
    if(tvMs>=TV.turnMs)paintCard(ctx,w,h,i,tvMs);else paintFlicker(ctx,w,h,i,tvMs);
    return;
  }
  paintCover(ctx,w,h);
}
function repaintCovers(){
  const G=window.Tuesday3D;
  if(!G||typeof G.paintArt!=='function')return;
  for(const c of coverPlanes) G.paintArt(c.id,0,true);
}
// Per-frame TV hint update: swivel toward Fiji (her own x/z when zone() gets it,
// else the chase camera eye) during the turn phase, then face her; repaint the
// screens while the hint animates (every 40 ms) and once when it settles.
function tvUpdate(now,eye){
  if(!zoneOn||!coverPlanes.length)return;
  if(reduced()){
    for(let i=0;i<coverPlanes.length;i++)tvPlace(i,Math.PI);
    if(tvStepKey!=='-'){tvStepKey='-';tvMs=-1;tvPhaseName='cover';repaintCovers();}
    return;
  }
  const ms=Math.max(0,now-tvAt),phase=tvPhase(ms),ex=tvHer?tvHer.x:eye?eye[0]:null,ez=tvHer?tvHer.z:eye?eye[2]:null;
  tvMs=ms;tvPhaseName=phase;
  for(let i=0;i<coverPlanes.length;i++){
    const target=ex!=null?tvFace(i,ex,ez):Math.PI;
    tvPlace(i,phase==='turn'?Math.PI+(target-Math.PI)*tvSwivel(i,ms):target);
  }
  const step=phase==='turn'?Math.floor(ms/TV.stepMs):phase==='card'?Math.floor((ms-TV.turnMs)/TV.stepMs):0,key=phase+'|'+step;
  if(key!==tvStepKey){tvStepKey=key;repaintCovers();}
}
function loadCover(){
  if(coverImg||!window.ECHO_DDT_COVER)return;
  coverImg=new Image();
  coverImg.onload=()=>{coverReady=true;repaintCovers();};
  coverImg.src=window.ECHO_DDT_COVER;
}

// ---------- scene nodes ----------
function mount(G,p,K){
  if(!G||!p||typeof G.neonPlane!=='function')return null;
  loadCover();
  mountedK=K||.28;
  const cv=texture(),w=1.5;               // buildCourse scales the park group by 1.5
  holoPlane=G.neonPlane(p,PLANE.x/w,PLANE.y/w,PLANE.z/w,PLANE.w/w,PLANE.h/w,'echo-holo',cv);
  holoPlane.r[1]=Math.PI;                  // face south toward the rider
  holoPlane.dynamic=true;holoPlane.visible=false;
  coverPlanes=[];tvRest=[];
  if(typeof G.art==='function'){
    SCREENS.forEach((s,i)=>{
      const id='echoddt-cover-'+i,tw=1024,th=Math.max(8,Math.round(tw*s.h/s.w));
      const n=G.art(p,s.x/w,s.y/w,s.z/w,s.w/w,s.h/w,id,(ctx,cw,ch)=>paintScreen(ctx,cw,ch,i),{width:tw,height:th});
      if(!n)return;
      n.r[1]=Math.PI;                      // upright from the viewer's side
      n.dynamic=true;n.visible=zoneOn;
      n.id=id;coverPlanes.push(n);tvRest.push({z:s.z/w,hw:s.w/(2*w),m:TV.clear/w});
    });
  }
  tvAt=zoneOn?performance.now():0;tvHer=null;tvMs=-1;tvPhaseName='cover';tvStepKey='';
  force=true;lastPaint=-1e9;paintedRaw=-1;paintedHover='';lastQuad=null;
  return {holo:holoPlane,covers:coverPlanes};
}

// ---------- phosphor surface (claw style, doubled) ----------
function line(points,stroke,width){
  g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));
  g.strokeStyle=stroke;g.lineWidth=width;g.stroke();
}
function tracked(text,x,y,size,gap,color,font,sweep,glow){
  g.save();g.font='500 '+size+'px '+font;g.textBaseline='middle';
  const chars=[...text],widths=chars.map(c=>g.measureText(c).width),width=widths.reduce((a,b)=>a+b,0)+Math.max(0,chars.length-1)*gap;
  const glyphs=[];let xx=x-width/2;
  for(let i=0;i<chars.length;i++){glyphs.push([chars[i],xx]);xx+=widths[i]+gap;}
  // Quiet, narrow contrast edge keeps translucent type readable over bright CRT glass.
  if(!glow){g.strokeStyle='rgba(9,17,33,.90)';g.lineWidth=Math.max(5.6,size*.085);g.lineJoin='round';for(const [ch,px] of glyphs)g.strokeText(ch,px,y);}
  g.fillStyle=color;for(const [ch,px] of glyphs)g.fillText(ch,px,y);
  if(sweep!=null){const half=216,grad=g.createLinearGradient(sweep-half,y,sweep+half,y);
    [[0,0],[.26,.16],[.5,.96],[.74,.16],[1,0]].forEach(([u,a])=>grad.addColorStop(u,'rgba(255,255,255,'+a+')'));
    g.fillStyle=grad;for(const [ch,px] of glyphs)g.fillText(ch,px,y);
  }
  g.restore();
}
function draw(now,p,sweep){
  const t=reduced()?0:now/1000;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
  g.lineJoin='round';g.lineCap='round';
  // Horizontal signal thread: the raster squeezes open like the claw surface.
  const sx=.06+.94*p,sy=.70+.30*p;
  g.save();g.translate(W/2,H/2);g.scale(sx,sy);g.translate(-W/2,-H/2);
  g.globalAlpha=Math.min(1,p*1.8);
  const bg=g.createLinearGradient(160,80,1520,880);
  bg.addColorStop(0,'rgba(12,25,42,.38)');bg.addColorStop(1,'rgba(37,26,59,.38)');
  g.fillStyle=bg;
  g.beginPath();g.moveTo(96,96);g.lineTo(1530,96);g.lineTo(1594,160);g.lineTo(1594,800);g.lineTo(1530,864);g.lineTo(150,864);g.lineTo(86,800);g.lineTo(86,96);g.closePath();g.fill();
  g.strokeStyle='#a2fff296';g.lineWidth=4;g.stroke();
  for(let y=120;y<860;y+=16)line([[98,y],[1582,y]],'#b1fff00b',2);
  for(const side of [-1,1]){
    const x=840+side*754;
    line([[x-side*80,140],[x,140],[x,264]],RIM,8);
    line([[x,706],[x,820],[x-side*80,820]],RIM,8);
  }
  if(!reduced())line([[150,120+((t*.19)%1)*720],[1530,120+((t*.19)%1)*720]],'#c3fff326',4);
  tracked(copy.head,840,200,46,4.8,RIM,'monospace',sweep);
  tracked(copy.title,840,372,copy.size,1,'#eefaff','system-ui',sweep);
  tracked(copy.sub,840,484,56,12,'#f0e9ff','"Noto Sans CJK JP", "Yu Gothic", sans-serif',sweep);
  for(const key of ['yes','no']){
    const [x,y,x2,y2]=BOUNDS[key],on=hovered===key,yes=key==='yes';
    g.beginPath();g.roundRect(x,y,x2-x,y2-y,8);
    g.fillStyle=yes?(on?'#d6fff1f2':'#baf7e5d9'):(on?'#2b3b72ee':'#171d36b8');g.fill();
    g.strokeStyle=yes?(on?'#ffffff':'#ecfff7'):(on?'#ffffffdd':RIM+'b0');g.lineWidth=on?7:4;g.stroke();
    tracked(yes?LABEL:LABEL_NO,(x+x2)/2,(y+y2)/2,92,3,yes?'#202c3b':'#f1e8ff','system-ui',sweep,yes);
  }
  g.restore();
}

// ---------- projection: world point to canvas CSS pixels (no clipping) ----------
function basis(cam){
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
  const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const z=nrm(sub(cam.eye,cam.aim));let x=nrm(cr([0,1,0],z)),y=cr(z,x);
  const roll=cam.roll||0;
  if(roll){const c=Math.cos(roll),s=Math.sin(roll),ox=x,oy=y;x=[ox[0]*c+oy[0]*s,ox[1]*c+oy[1]*s,ox[2]*c+oy[2]*s];y=[oy[0]*c-ox[0]*s,oy[1]*c-ox[1]*s,oy[2]*c-ox[2]*s];}
  const s=1/Math.tan(cam.fov/2),eye=cam.eye;
  return v=>{
    const dx=v[0]-eye[0],dy=v[1]-eye[1],dz=v[2]-eye[2];
    const w=-(z[0]*dx+z[1]*dy+z[2]*dz);if(w<=.02)return null;
    const nx=s/cam.aspect*(x[0]*dx+x[1]*dy+x[2]*dz)/w,ny=s*(y[0]*dx+y[1]*dy+y[2]*dz)/w;
    return [(nx+1)/2*cam.w,(1-ny)/2*cam.h];
  };
}
function corners(){
  const {x,y,z,w,h}=PLANE;
  return [[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],[x-w/2,y-h/2,z],[x+w/2,y-h/2,z]];   // TL, TR, BR, BL from the rider's side
}
function inverseBilinear(p,x,y){
  const [A,B,C,D]=p;let u=.5,v=.5;
  for(let i=0;i<8;i++){
    const px=A[0]*(1-u)*(1-v)+B[0]*u*(1-v)+C[0]*u*v+D[0]*(1-u)*v;
    const py=A[1]*(1-u)*(1-v)+B[1]*u*(1-v)+C[1]*u*v+D[1]*(1-u)*v;
    const ex=px-x,ey=py-y;
    if(Math.abs(ex)<.5&&Math.abs(ey)<.5)break;
    const ux=(B[0]-A[0])*(1-v)+(C[0]-D[0])*v,uy=(B[1]-A[1])*(1-v)+(C[1]-D[1])*v;
    const vx=(D[0]-A[0])*(1-u)+(C[0]-B[0])*u,vy=(D[1]-A[1])*(1-u)+(C[1]-B[1])*u;
    const det=ux*vy-uy*vx;if(Math.abs(det)<1e-6)break;
    u+=(ey*vx-ex*vy)/det;v+=(uy*ex-ux*ey)/det;
  }
  return [u,v];
}
function quadFor(cam){
  const proj=basis(cam),pts=corners().map(proj);
  return pts.every(Boolean)?pts:null;
}
function pick(event){
  if(!revealed||!lastQuad||mode!=='invite'||closing)return null;
  const el=document.getElementById('world'),r=el&&el.getBoundingClientRect?el.getBoundingClientRect():null;
  const scaleX=r&&r.width?lastCam.w/r.width:1,scaleY=r&&r.height?lastCam.h/r.height:1;
  const x=(event.clientX-(r?r.left:0))*scaleX,y=(event.clientY-(r?r.top:0))*scaleY;
  const [u,v]=inverseBilinear(lastQuad,x,y);
  if(!(u>=0&&u<=1&&v>=0&&v<=1))return null;
  for(const id of ['yes','no']){const [x0,y0,x1,y1]=BOUNDS[id];if(u*W>=x0&&u*W<=x1&&v*H>=y0&&v*H<=y1)return id;}
  return null;
}

// ---------- public control ----------
function state(next,now){if(mode!==next){closing=mode==='invite'&&next!=='invite';transitionAt=now??performance.now();mode=next;hovered=null;}}
function setup(handlers={}){
  if(handlers.onYes)onYesCb=handlers.onYes;
  if(handlers.onNo)onNoCb=handlers.onNo;
  return true;
}
function open(){state('invite');force=true;}
function close(){state('idle');}
function invite(){return mode==='invite'&&!closing;}
// Pick the prompt text: "play" (Play EchoDDT?) or "back" (Back to Asphalt
// Aquarium FM?). Returns true when the copy changed; the next open frame
// repaints the surface from scratch (force / paintedRaw reset). While the
// prompt folds away (closing) the copy stays frozen, so the closing frame keeps
// the question that was answered; echoAuto asks again on the frames after it.
function ask(kind){if(closing)return false;const next=TITLES[kind]||PLAY;if(next===copy)return false;copy=next;force=true;paintedRaw=-1;paintedHover='';return true;}
function choose(id){
  if(id!=='yes'&&id!=='no')return false;
  const fn=id==='yes'?onYesCb:onNoCb;
  if(fn)fn();
  return true;
}
function hit(event){const id=pick(event);return id?choose(id):false;}
function hover(event){
  const id=mode==='invite'&&!closing?pick(event):null;
  if(id!==hovered)hovered=id;
  return id;
}
function zone(on,x,z){
  on=!!on;
  const at=typeof x==='number'&&typeof z==='number'?{x,z}:null;
  if(on!==zoneOn){
    tvMs=-1;tvPhaseName='cover';tvStepKey='';
    if(on){tvAt=performance.now();tvHer=at;}
    else{tvAt=0;tvHer=null;for(let i=0;i<coverPlanes.length;i++)tvPlace(i,Math.PI);}
  }else if(on)tvHer=at;
  zoneOn=on;
  for(const c of coverPlanes)c.visible=on;
}
function frame(cam){
  const now=performance.now();
  if(!cam||!holoPlane){
    lastCam=null;lastQuad=null;revealed=false;
    if(zoneOn)zone(false);
    if(holoPlane&&holoPlane.visible)holoPlane.visible=false;
    if(mode!=='idle'&&!closing)state('idle',now);
    return;
  }
  lastCam=cam;
  tvUpdate(now,cam.eye);
  const active=mode==='invite'||closing;
  if(!active){
    lastQuad=null;revealed=false;
    if(holoPlane.visible)holoPlane.visible=false;
    if(texDirty){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);texCanvas._nacreRevision++;texDirty=false;}
    return;
  }
  const dur=900,elapsed=now-transitionAt,still=reduced();
  let raw=mode==='invite'?Math.min(1,elapsed/dur):closing?Math.max(0,1-elapsed/(dur*.62)):0;
  if(still)raw=mode==='invite'?1:0;
  if(raw<=0&&mode!=='invite'){
    closing=false;lastQuad=null;revealed=false;holoPlane.visible=false;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);texCanvas._nacreRevision++;texDirty=false;
    return;
  }
  holoPlane.visible=true;
  const p=ease(raw),phase=((now-transitionAt)/1000)%4.2;
  const sweep=!still&&p>.90&&phase<2.35?-270+phase/2.35*2220:null;
  lastQuad=quadFor(cam);
  revealed=mode==='invite'&&raw>.92&&!!lastQuad;
  if(force||now-lastPaint>=90||p!==paintedRaw||hovered!==paintedHover){
    force=false;lastPaint=now;paintedRaw=p;paintedHover=hovered;
    draw(now,p,sweep);texDirty=true;
    texCanvas._nacreRevision++;
  }
}
function debug(){
  return {mode,closing,invite:invite(),hovered,zone:zoneOn,ask:copy===BACK?'back':'play',covers:coverPlanes.map(c=>({id:c.id,visible:c.visible})),tv:{phase:tvPhaseName,ms:Math.round(tvMs),turn:TV.turn,turnMs:TV.turnMs,cardMs:TV.cardMs,yaw:coverPlanes.map(c=>Math.round(c.r[1]*1e3)/1e3)},plane:holoPlane?{visible:holoPlane.visible,p:holoPlane.p,r:holoPlane.r}:null,coverReady,lastQuad:lastQuad&&lastQuad.map(q=>q.map(v=>Math.round(v)))};
}

loadCover();
window.EchoHolo={W,H,PLANE,ZONE,EARLY,BOUNDS,TITLE,HEAD,SUB,TITLES,HINT,hint,TV,tvFace,tvSwivel,tvPhase,ask,mount,setup,open,close,invite,choose,hit,hover,zone,frame,debug,corners,inverseBilinear,
  // Diagnostics for local test pages only.
  _snap(ms){transitionAt=performance.now()-(ms??2000);closing=false;force=true;},
  _tv(ms){tvAt=performance.now()-(ms??0);tvStepKey='';return tvAt;},
  _repaint(){force=true;lastPaint=-1e9;paintedRaw=-1;paintedHover='';},
  _tex:()=>texCanvas};
})();
