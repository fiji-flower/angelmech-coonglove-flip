/* TX–005F.1 — Unscripted Presence. All locations are derived from the existing lounge geometry. */
window.LoungeLife=(()=>{
 const D=TuesdayDisc.rooms.upstairs;
 const chairs=[
  {id:"window",label:"Window couch",x:-1.65,z:-2.1,yaw:Math.PI,offset:.53,axis:"x",approach:[-.15,-1.92]},
  {id:"side",label:"Side couch",x:-3.08,z:.19,yaw:-Math.PI/2,offset:.48,axis:"z",approach:[-2.38,.28]},
  {id:"screen",label:"TV bench",x:2.56,z:2.05,yaw:0,offset:.46,axis:"x",approach:[2.56,1.28]}
 ];
 const seats=chairs.flatMap(c=>[-1,1].map(i=>({id:c.id+(i<0?"A":"B"),couch:c.id,label:c.label,x:c.x+(c.axis==="x"?i*c.offset:0)-Math.sin(c.yaw)*.27,z:c.z+(c.axis==="z"?i*c.offset:0)-Math.cos(c.yaw)*.27,yaw:c.yaw,y:c.id==="screen"?-.020:-.005,approach:c.approach})));
 // Keep all the furniture; replace the old fixed bench interaction with three actual prompts.
 const old=D.objects.findIndex(o=>o.id==="nulloQuiet");if(old>=0)D.objects.splice(old,1);
 for(const c of chairs)D.objects.push({id:"loungeSit:"+c.id,name:"Sit · "+c.label,x:c.approach[0],z:c.approach[1],y:.60,reach:1.05});
 const obstacles=[...D.walls,[1.72,3.40,-1.04,-.25],[1.68,3.44,1.69,2.42],[-3.88,-3.16,-3.49,-2.75],[3.13,3.85,-3.49,-2.75],[-1.0,.70,-3.85,-3.36],[3.50,3.9,-1.75,-1.10]];
 const walkable=(x,z)=>x>=-3.75&&x<=3.75&&z>=-3.73&&z<=3.85&&!obstacles.some(([a,b,c,d])=>x>a-.16&&x<b+.16&&z>c-.16&&z<d+.16);
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const clear=(a,b)=>{const k=Math.max(1,Math.ceil(dist(a,b)/.075));for(let i=0;i<=k;i++)if(!walkable(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k))return false;return true;};
 // Small deterministic 2D grid, used only when choosing a new destination.
 function route(a,b){
  if(clear(a,b))return [b];
  const step=.15,n=51,m=51,point=i=>[-3.75+i%n*step,-3.73+Math.floor(i/n)*step],idx=p=>Math.max(0,Math.min(n-1,Math.round((p[0]+3.75)/step)))+n*Math.max(0,Math.min(m-1,Math.round((p[1]+3.73)/step)));
  function closest(p){const j=idx(p);let best=-1,dd=Infinity;for(let i=0;i<n*m;i++){const q=point(i),d=dist(q,p);if(d<dd&&d<.45&&clear(p,q)){best=i;dd=d;}}return best;}
  const start=closest(a),goal=closest(b);if(start<0||goal<0)return null;
  const prev=new Int32Array(n*m).fill(-1),q=[start];prev[start]=start;
  for(let k=0;k<q.length&&prev[goal]<0;k++){const i=q[k];for(const j of [i%n>0?i-1:-1,i%n<n-1?i+1:-1,i-n,i+n])if(j>=0&&j<n*m&&prev[j]<0&&clear(point(i),point(j))){prev[j]=i;q.push(j);}}
  if(prev[goal]<0)return null;const raw=[b];let j=goal;while(j!==start){raw.push(point(j));j=prev[j];}raw.push(point(start));raw.reverse();
  const path=[];let p=a;for(let i=0;i<raw.length;){let j=raw.length-1;while(j>i&&!clear(p,raw[j]))j--;path.push(raw[j]);p=raw[j];i=j+1;}return path;
 }
 const activities=[{id:"window",p:[-.42,-3.04],yaw:Math.PI},{id:"collection",p:[.05,-2.92],yaw:Math.PI},{id:"television",p:[2.48,.29],yaw:Math.PI},{id:"resonator",p:[-.35,-.76],yaw:-Math.PI/2},{id:"wander",p:[.06,1.30],yaw:0}];
 const choose=(arr,r)=>arr[Math.min(arr.length-1,Math.floor(r()*arr.length))];
 const chairOf=id=>seats.find(x=>x.id===id);
 function create(random=Math.random){
  let pos=[1.55,.45],y=1.16,yaw=Math.PI,seat=null,target=null,player=null,path=[],wait=4+random()*6,blockedFor=0,nearSeat=false,elapsed=0,prior="",sharedTime=0;
  function chooseSeat(couch,s){const candidates=seats.filter(k=>k.id!==seat?.id&&k.id!==target?.seat?.id&&(!couch||k.couch===couch));return candidates.sort((a,b)=>dist(a.approach,[s.x,s.z])-dist(b.approach,[s.x,s.z])||dist([a.x,a.z],[s.x,s.z])-dist([b.x,b.z],[s.x,s.z]))[0]||null;}
  function start(t){const from=seat?seat.approach:pos,to=t.seat?t.seat.approach:t.p,p=route(from,to);if(!p)return false;path=seat?[seat.approach,...p]:p;if(t.seat)path.push([t.seat.x,t.seat.z]);seat=null;target=t;wait=0;blockedFor=0;return true;}
  function decide(){let arr=[...activities,...seats.filter(s=>s.id!==player?.id).map(s=>({id:"seat:"+s.id,seat:s,yaw:s.yaw+Math.PI}))].filter(t=>t.id!==prior);const adjacent=player&&seats.find(s=>s.couch===player.couch&&s.id!==player.id);const t=adjacent&&random()<.42?{id:"seat:"+adjacent.id,seat:adjacent,yaw:adjacent.yaw+Math.PI}:choose(arr,random);if(!t||!start(t))wait=4;}
  function tick(dt,s,{freeze=false,still=false}={}){
   if(freeze)return snapshot();elapsed+=dt;
   if(!target){wait-=dt;if(wait<=0)decide();}
   if(target&&path.length){const p=path[0],d=dist(pos,p),step=Math.min(d,dt*.58);let nx=d>1e-6?pos[0]+(p[0]-pos[0])*step/d:p[0],nz=d>1e-6?pos[1]+(p[1]-pos[1])*step/d:p[1];
    // Wait rather than pass through Fiji; a seated Fiji reserves her cushion, not the aisle.
    if(!player&&dist([nx,nz],[s.x,s.z])<.63&&dist([nx,nz],[s.x,s.z])<dist(pos,[s.x,s.z])-.001){blockedFor+=dt;if(blockedFor>4&&walkable(...pos)){target=null;path=[];wait=2+random()*3;blockedFor=0;}return snapshot();}
    blockedFor=0;if(d>.05)yaw=Math.atan2(p[0]-pos[0],p[1]-pos[1]);pos=[nx,nz];if(d<=step+.001)path.shift();
    if(!path.length){seat=target.seat||null;prior=target.id;yaw=target.yaw;target=null;wait=seat?14+random()*24:7+random()*13;}
   }
   const want=seat?1.04:1.16;y+= (want-y)*Math.min(1,dt*3.5);
   if(player&&seat&&seat.couch===player.couch)sharedTime+=dt;else sharedTime=0;
   return snapshot();
  }
  function snapshot(){return {x:pos[0],z:pos[1],y,yaw,seat,activity:target?"moving":seat?"seated":prior||"television",shared:!!(player&&seat&&seat.couch===player.couch),sharedTime};}
  function sit(couch,s){const p=chooseSeat(couch,s);if(!p)return null;player=p;return p;}
  function stand(){player=null;sharedTime=0;}
  return {tick,snapshot,sit,stand,chooseSeat,player:()=>player,route};
 }
 const behavior=new WeakMap();
 function seatedEvent(s,couch,now,present,shared){
  if(!present||!s.nulloLoungeGreeted){behavior.delete(s);return null;}const e=NulloHome.ensure(s);e.lounge??={};let b=behavior.get(s);
  if(!b||now-b.last>100000)b={last:now,couch:null,changes:0};if(b.couch&&b.couch!==couch)b.changes++;b.couch=couch;b.last=now;behavior.set(s,b);
  if(b.changes>=3&&!e.lounge.couchResearch){e.lounge.couchResearch=true;return [["Nullo","Have you reached a conclusion?"],["Fiji","About what?"],["Nullo","The couches."],["Fiji","LOL. I'm still collecting data."],["Nullo","Understandable."]];}
  if(shared&&!e.lounge.sharedHello){e.lounge.sharedHello=true;return [["Fiji","Hiii."],["Nullo","Hello again."]];}
  return null;
 }
 // TX–005F.4: orbit around the actual seated actor, not the old standing coordinates.
 const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Conservative eye clearance, including the CRT, original shelf and second shelf.
 const cameraBoxes=[[1.67,3.45,-1.18,-.12,0,2.31],[-1.06,.78,-3.94,-3.29,.65,1.98],[.86,2.35,-3.94,-3.39,.96,2.20],[-3.9,-3.12,-3.55,-2.68,0,2.1],[3.08,3.9,-3.55,-2.68,0,2.1],[-2.12,-.78,-1.43,-.09,0,.76]];
 function safeEye(p){return Math.abs(p[0])<=3.93&&Math.abs(p[2])<=3.93&&p[1]>=.30&&p[1]<=3.26&&!cameraBoxes.some(([x1,x2,z1,z2,y1,y2])=>p[0]>x1-.10&&p[0]<x2+.10&&p[2]>z1-.10&&p[2]<z2+.10&&p[1]>y1-.08&&p[1]<y2+.08);}
 function clipRay(aim,eye){let last=aim;for(let k=1;k<=100;k++){const t=k/100,p=aim.map((v,j)=>v+(eye[j]-v)*t);if(!safeEye(p))break;last=p;}return last;}
 function roomCamera(seat){const x=seat.x-Math.sin(seat.yaw)*.46,z=seat.z-Math.cos(seat.yaw)*.46;const tv=LoungeTV.center;return {mode:"room",yaw:Math.atan2(tv[0]-x,tv[2]-z),pitch:0,distance:2.3};}
 function seatedOrbit(seat,c,aspect=1.6,room="upstairs",floor=()=>0){
  if(room==="upstairs"&&c.mode==="room"){
   // First-person-like seated viewpoint, in front of Fiji's hair. Orbit is independent of character yaw.
   const eye=[cap(seat.x-Math.sin(seat.yaw)*.46,-3.87,3.87),1.48,cap(seat.z-Math.cos(seat.yaw)*.46,-3.87,3.87)];
   const p=cap(c.pitch,-1.40,1.40),cp=Math.cos(p),d=4;
   return [eye,[eye[0]+d*Math.sin(c.yaw)*cp,eye[1]+d*Math.sin(p),eye[2]+d*Math.cos(c.yaw)*cp]];
  }
  const aim=[seat.x,seat.y+1.35,seat.z],yaw=c.yaw,pitch=cap(c.pitch,-.42,1.10),d=cap(c.distance,1.1,4),dx=Math.sin(yaw)*Math.cos(pitch),dz=Math.cos(yaw)*Math.cos(pitch);
  let eye=[aim[0]+dx*d,Math.max(aim[1]+Math.sin(pitch)*d,.46),aim[2]+dz*d];
  if(room==="upstairs"){eye=clipRay(aim,eye);if(Math.hypot(eye[0]-aim[0],eye[2]-aim[2])<.18){const fallback=[aim[0]-Math.sin(seat.yaw)*.78,aim[1]+.30,aim[2]-Math.cos(seat.yaw)*.78];eye=clipRay(aim,fallback);}}
  else if(room==="roof"){eye[0]=cap(eye[0],-3.9,3.9);eye[2]=cap(eye[2],-3.9,3.9);}
  else eye[1]=Math.max(eye[1],floor(eye[0],eye[2])+.55);
  return [eye,aim];
 }
 function specimenShot(){return [[-.61,1.80,-2.48],[-.61,1.66,-3.65]];}
 function conversation(s,ls=null,quiet=false){
  if(!s.nulloMoved||s.nulloResidence!=="lounge")return false;
  if(!s.nulloLoungeGreeted)return true;
  if(LoungeObjects.state(s).playing&&!LoungeObjects.state(s).musicTalk)return true;
  if(quiet&&ls?.seat&&ls.ghost?.seat&&ls.seat.couch!==ls.ghost.seat.couch&&!s.nulloEcology?.lounge?.couchComparison)return true;
  const screen=quiet&&ls?.seat?.couch==="screen";
  if(screen&&LoungeTV.manifest(s)&&!LoungeTV.state(s).noticed)return true;
  if(NulloHome.encounter(s,"lounge",()=>.5,{screen}))return true;
  return !!(screen&&LoungeTV.state(s).on&&LoungeTV.state(s).channel===0&&!LoungeTV.state(s).commented);
 }
 return {create,seats,chairs,activities,route,walkable,seatedEvent,seatedOrbit,roomCamera,safeEye,specimenShot,conversation};
})();
