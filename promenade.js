/* Nacre Promenade build 1 (28 Dec 2026): version 9 plan at grade, mapped into
   the Freeride Pier room. Plan metres (X east, plan Y: 36.74 north cove end ->
   612.085 forecourt / East Extension end) -> room metres:
     room x = 565.36 - plan Y, room z = plan X + 73.68; park unit = 0.42 m.
   Shops are plots only: measured pad, quarter palette and a name sign. */
window.TuesdayPromenade=(()=>{
"use strict";
const PI=Math.PI,TAU=PI*2,PARK_SCALE=.42,U=1/PARK_SCALE,SCALE=PARK_SCALE/1.5,BU=U*SCALE,ORIGIN_X=565.36,ORIGIN_Z=73.68;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// ---- v9 plan measurements (metres) -----------------------------------------
const PROM={x0:54,x1:110,y0:36.74,y1:510};
const BOARD={x0:54,x1:70,y0:36.74,y1:510};
const BACK={x0:102,x1:110,y0:36.74,y1:510};
const SHOP_X0=70,SHOP_X1=102,SHOP_DEPTH=32;
const LANES=[[96,104],[152,160],[204,212],[320,328],[376,384],[436,444]];
const PLAZA={x0:54,x1:72,y0:256,y1:272};
const OBS={x0:44,x1:54,y0:462,y1:498};
const FORECOURT={x0:54,x1:107.76,y0:510,y1:518.32};
const PLATE={x0:110,x1:170,y0:36.74,y1:612.085,h:16};
const GALLERY={x0:110,x1:114,y0:36.74,y1:381.94};
const CITY={x0:114,x1:169,y0:36.74,y1:381.94};
const SOUTH_TERRACE={x0:110,x1:170,y0:381.94,y1:518.635};
const POOL={x0:120,x1:148,y0:452,y1:490};
const EAST_TERRACE={x0:110,x1:170,y0:518.635,y1:612.085};
const WELL={x0:110,x1:147.34,y0:583.84,y1:600.64};
const HEAD={x0:147.34,x1:170,y0:583.84,y1:600.64,h:16};
const SOUTH_GALLERY={x0:110,x1:170,y0:600.64,y1:612.085};
const EXT={x0:107.34,x1:170,y0:518.635,y1:612.085};
const COURT_PLOTS=[[112,129,521,547],[131.5,148.5,521,547],[151,168,521,547],[112,129,551,577],[131.5,148.5,551,577],[151,168,551,577]];
const PAVILION_PLOTS=[[152,168,523,546],[152,168,550,573]];
const TERRACE={medallion:[136,546,11],lampR:13,lampA:.389,lamps:8,benches:[[126,564.6],[136,564.6],[146,564.6]],palms:[[116,556],[116,579],[148,556],[148,580.5]],pavilions:PAVILION_PLOTS};
const COLUMNS=[];for(const X of [110,140,170])for(const Y of [523,537,551,565,579,606.36])COLUMNS.push([X,Y,110-.62]);
const STAIR={x0:107.34,x1:147.34,y0:583.84,y1:600.64,width:16.8,risers:80,rise:.2,tread:.42,flights:[
  {x0:107.34,x1:119.94,h0:0,h1:6,risers:30},{x0:119.94,x1:123.14,h0:6,h1:6,risers:0},
  {x0:123.14,x1:133.64,h0:6,h1:11,risers:25},{x0:133.64,x1:136.84,h0:11,h1:11,risers:0},
  {x0:136.84,x1:147.34,h0:11,h1:16,risers:25}]};
const STAIR_RUN=40.0,STAIR_THREAD=0.42,STAIR_RISE=0.2;

// ---- quarter palettes and the eight shops (north cove end -> south forecourt)
const QUARTERS={
  artisan:{name:'Artisan Quarter',use:'night plum · violet · lilac · seafoam',hex:['#171423','#674779','#D9A9DA','#A6E0DE']},
  pop:{name:'Coastal Pop Quarter',use:'pink · butter · mint · periwinkle',hex:['#F7C4D9','#FBE3A0','#A6DFCB','#B8BAF4']},
  water:{name:'Communal Waterfront',use:'deep sea · aqua · warm sand · coral',hex:['#21475A','#77CFD1','#F3D8A4','#F2A6B6']}
};
const SHOP_DEFS=[
  {n:1,key:'bloom',name:'Second Bloom',kind:'Botanical Apothecary',quarter:'artisan',y0:44,y1:96,rooms:'one room',fill:'#A6E0DE',accent:'#D9A9DA',dark:false},
  {n:2,key:'circuit',name:'Soft Circuit',kind:'Translucent Electronics',quarter:'artisan',y0:104,y1:152,rooms:'one room',fill:'#D9A9DA',accent:'#674779',dark:false},
  {n:3,key:'frequency',name:'Common Frequency',kind:'Record & Listening Shop',quarter:'artisan',y0:160,y1:204,rooms:'one room',fill:'#674779',accent:'#D9A9DA',dark:true},
  {n:4,key:'afterimage',name:'Afterimage',kind:'The Archive of Ordinary Things',quarter:'artisan',y0:212,y1:256,rooms:'one room',fill:'#A6E0DE',accent:'#171423',dark:false},
  {n:5,key:'ritual',name:'Little Ritual',kind:'Coastal Convenience',quarter:'pop',y0:272,y1:320,rooms:'front + rear room',fill:'#FBE3A0',accent:'#F7C4D9',dark:false},
  {n:6,key:'unfinished',name:'Unfinished Things',kind:'The Open Atelier',quarter:'pop',y0:328,y1:376,rooms:'front + rear room',fill:'#F7C4D9',accent:'#FBE3A0',dark:false},
  {n:7,key:'molting',name:'The Molting Room',kind:'Alternative Fashion & Modification',quarter:'pop',y0:384,y1:436,rooms:'front + rear room',fill:'#B8BAF4',accent:'#A6DFCB',dark:false},
  {n:8,key:'pelagic',name:'Pelagic Commons',kind:'The Ocean Window',quarter:'water',y0:444,y1:500,rooms:'front + rear room',fill:'#77CFD1',accent:'#F2A6B6',dark:false}
];
const SHOPS=SHOP_DEFS.map((s,i)=>({...s,index:i,depth:SHOP_DEPTH,w:s.y1-s.y0,quarterName:QUARTERS[s.quarter].name,palette:QUARTERS[s.quarter].hex,signX:70.82,signY:(s.y0+s.y1)/2}));
const shopAt=Y=>SHOPS.find(s=>Y>=s.y0&&Y<=s.y1)||null;

// ---- Lido Beach and Tidal Lido (v7/v8 geometry kept by v9) ------------------
const SHORE_CTRL=[[52.5,36.74],[47,58],[36,88],[20,122],[-2,156],[-30,192],[-58,230],[-82,272],[-97,318],[-105,364],[-106,408],[-100,448],[-88,478],[-78,494]];
const LIDO_OUT=[[46,322],[36,308],[12,300],[-14,300],[-40,306],[-64,316],[-83,332],[-94,352],[-98,376],[-99,402],[-96,428],[-87,450],[-72,466],[-50,476],[-24,480],[2,480],[24,475],[40,469],[44,466]];
const LIDO_IN=[[40,464],[28,460],[8,457],[-10,455],[-20,450],[-25,442],[-26,430],[-26,410],[-26,390],[-25,374],[-20,364],[-8,360],[10,359.5],[28,358],[40,353],[46,347]];
const FLOW_CTRL=[[-82,358],[-66,354],[-48,356],[-36,366],[-32,382],[-38,396],[-54,402],[-72,400],[-86,390],[-90,374]];
const BOOST_CTRL=[[47,342.5],[33,343.5],[14,345.5],[-6,345],[-20,340.5],[-31,346],[-35,364],[-35.5,384],[-37,402],[-39.5,420],[-42.5,436],[-42,448],[-36,457.5],[-20,460.5],[2,461.5],[22,462],[34,462.5],[39,463]];
const PAD_FRACS=[.045,.13,.215,.30,.42,.56,.70,.84,.94];
const POOL1=[[-88,409],[-78,407],[-66,408],[-58,413],[-56,421],[-60,430],[-72,434],[-86,432],[-91,422]];
const POOL2=[[-84,438],[-76,436.5],[-68,440],[-66,446],[-70,451],[-78,452],[-84,447]];
const STAGE={x:-55,y:446,poolR:8,r:5};
const XENO_BEDS=[[[-34,468],[-24,466.5],[-13,468],[-11,475.5],[-21,478],[-32,476.5]],[[-7,467.5],[4,467],[11,469],[9,475.5],[-2,477.5],[-8,474.5]],[[15,467],[24,466],[30,467],[29,471],[21,473],[15,471.5]]];
const XENO_PATCHES=[[40,256,6],[30,214,5.2],[15,172,4.6]];
const KELP_H=[[-22,306],[-13,302.5],[-2,303],[5,309],[5,321],[1,331],[-10,333.5],[-19,329],[-23,318]];
const BARREL=[[9,309],[15,304.8],[22,305.2],[27,311],[27.5,322],[24,329.5],[17,331.5],[10.5,328],[7.5,318]];
const BOWL={x:17.5,y:319,rx:7,rz:6.2};
const TIDEGATE={x:45,y:338,r:19.5,angs:[188,206,224,242,262],h:7.4};
const COURTS=[[-16,12,372,406],[-16,12,412,446],[14,29,372,446]];

function chaikin(pts,it=2,closed=false){
  let p=pts;
  for(let k=0;k<it;k++){
    if(closed){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];out.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}p=out;}
    else{const out=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];out.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}out.push(p[p.length-1]);p=out;}
  }
  return p;
}
const inPoly=(X,Y,pts)=>{let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>Y)!==(b[1]>Y)&&X<(b[0]-a[0])*(Y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;};
const inPolyInset=(X,Y,pts,gap)=>{if(!inPoly(X,Y,pts))return false;for(let i=0;i<8;i++){const a=i*TAU/8;if(!inPoly(X+Math.cos(a)*gap,Y+Math.sin(a)*gap,pts))return false;}return true;};
const SAND_SHORE=chaikin(SHORE_CTRL,2,false);
function shoreX(Y){
  const p=SAND_SHORE;if(Y<=p[0][1])return p[0][0];if(Y>=p[p.length-1][1])return p[p.length-1][0];
  for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];if(Y>=a[1]&&Y<=b[1]&&b[1]>a[1])return a[0]+(b[0]-a[0])*(Y-a[1])/(b[1]-a[1]);}
  return p[p.length-1][0];
}
const LIDO_POLY=chaikin(LIDO_OUT.concat(LIDO_IN),2,false);
const FLOW=chaikin(FLOW_CTRL,2,true),BOOST=chaikin(BOOST_CTRL,2,false);
const POOL1_POLY=chaikin(POOL1,2,true),POOL2_POLY=chaikin(POOL2,2,true);
const KELP_POLY=chaikin(KELP_H,2,true),BARREL_POLY=chaikin(BARREL,2,true);

// ---- coordinate helpers -----------------------------------------------------
const roomOf=(X,Y)=>[ORIGIN_X-Y,X+ORIGIN_Z];
const parkX=Y=>(ORIGIN_X-Y)*U,parkZ=X=>(X+ORIGIN_Z)*U;
const planOfPark=(px,pz)=>({X:pz*PARK_SCALE-ORIGIN_Z,Y:ORIGIN_X-px*PARK_SCALE});

// ---- Grand Stair profile ----------------------------------------------------
function stairH(X){
  if(X<=STAIR.x0)return 0;if(X>=STAIR.x1)return 16;
  for(const f of STAIR.flights){if(X<=f.x1)return f.h0+(f.h1-f.h0)*(X-f.x0)/(f.x1-f.x0);}
  return 16;
}

// ---- terrain height, names (park units in, park-unit height out) ------------
function promName(X,Y){
  if(X<70){if(Y>=PLAZA.y0&&Y<=PLAZA.y1)return 'Nacre Plaza';return 'Nacre Promenade boardwalk';}
  if(X<SHOP_X1){if(Y>=PLAZA.y0&&Y<=PLAZA.y1&&X<72)return 'Nacre Plaza';const s=shopAt(Y);if(s)return s.name+' plot';for(const l of LANES)if(Y>=l[0]&&Y<=l[1])return 'Shop lane';return 'Nacre Promenade';}
  return 'Nacre Promenade back lane';
}
function terrain(px,pz){
  const X=pz*PARK_SCALE-ORIGIN_Z,Y=ORIGIN_X-px*PARK_SCALE;
  if(Y<36.6||Y>612.6||X<-112||X>170.3)return null;
  if(X>=54&&X<=110&&Y>=36.74&&Y<=510)return {height:0,name:promName(X,Y)};
  if(X>=54&&X<=107.76&&Y>510&&Y<=518.635)return {height:0,name:'Nacre Promenade forecourt'};
  if(X>=107.34&&X<=170&&Y>=518.635&&Y<=612.085){
    if(Y>=583.84&&Y<=600.64){if(X<147.34)return {height:stairH(X)*U,name:'Grand Stair'};return {height:16*U,name:'Grand Stair head'};}
    if(Y>=600.64)return {height:0,name:'South gallery · East Extension'};
    return {height:0,name:'East Court'};
  }
  if(X<54&&Y>=36.74&&Y<=510){
    if(Y>=296&&Y<=484&&inPoly(X,Y,LIDO_POLY))return {height:0,name:'Tidal Lido'};
    if(X>=shoreX(Y)-.1)return {height:0,name:'Lido Beach sand'};
  }
  return null;
}

// ---- colliders (plan metres + heights in metres) ----------------------------
const SOLIDS=[],ROUNDS=[];
const S=(name,X0,X1,Y0,Y1,h0=0,h1=3)=>SOLIDS.push({name,X0:Math.min(X0,X1),X1:Math.max(X0,X1),Y0:Math.min(Y0,Y1),Y1:Math.max(Y0,Y1),h0,h1});
const R=(name,X,Y,r,h0=0,h1=3)=>ROUNDS.push({name,X,Y,r,h0,h1});
// Grand Stair and stair-head overlook balustrades (full height walls at grade too)
S('Grand Stair balustrade',107.0,147.34,582.5,584.1,0,17.6);S('Grand Stair balustrade',107.0,147.34,600.4,602.0,0,17.6);
S('Stair head balustrade',147.34,170.3,582.5,584.1,0,17.6);S('Stair head balustrade',147.34,170.3,600.4,602.0,0,17.6);
S('Stair head end balustrade',169.55,170.3,583.84,600.64,0,17.6);
// East Court columns inside the court (X 110/140/170 x Y 523..606.36)
for(const [X,Y] of COLUMNS)R('East Court column',X,Y,.62,0,16);
// Promenade gate and cove gate pylons
for(const X of [54.75,69.25]){R('Promenade gate pylon',X,505.5,.72,0,8);R('Cove gate pylon',X,41.6,.6,0,6.5);}
// Shop sign posts, boardwalk lamps, benches, plaza pieces
for(const s of SHOPS){const cy=s.signY;R('Shop sign post',70.95,cy-3.9,.3,0,4.1);R('Shop sign post',70.95,cy+3.9,.3,0,4.1);}
for(let k=0;k<18;k++)R('Boardwalk lamp',54.85,52+k*26.3,.2,0,4.6);
for(const Y of [82,130,236,348,470])S('Boardwalk bench',55.45,56.35,Y-1.8,Y+1.8,0,.95);
S('Angelmecha plinth',61.0,65.0,262.0,266.0,0,.96);R('Angelmecha statue',63,264,1.15,.96,10.6);
for(const [X,Y] of [[55.6,257.6],[70.4,257.6],[55.6,270.4],[70.4,270.4]])R('Plaza palm',X,Y,.42,0,4);
S('Plaza bench',56.2,58.2,256.5,257.3,0,.95);S('Plaza bench',66.6,68.6,270.7,271.5,0,.95);
// Threshold (stair-foot) guardian statues
for(const Y of [581.0,603.6])S('Threshold angel plinth',107.65,109.15,Y-.75,Y+.75,0,.9);
// East Court board posts, plot label posts, planters
R('East Court board post',111.45,545.0,.26,0,6);R('East Court board post',111.45,553.0,.26,0,6);
for(const [X0,X1,Y0,Y1] of COURT_PLOTS){const Xc=(X0+X1)/2;R('Plot label post',Xc,Y1<549?548.9:577.9,.16,0,2.4);}
for(const [X,Y] of [[133,549],[150,549]])S('Court planter',X-.8,X+.8,Y-.8,Y+.8,0,.75);
S('Court planter',114.2,115.8,520.6,522.2,0,.75);S('Court planter',164.2,165.8,521.0,522.6,0,.75);
// Lido: shell posts, stage, observation deck, palms
for(const [X,Y] of [[-20,306],[-12,303.5],[-2,304],[4,310],[4,320],[0,329],[-10,331.5],[-19,327]])R('Kelp House post',X,Y,.26,0,8.6);
for(const [X,Y] of [[10,309.5],[15,305.8],[21,306],[26,311.5],[26,321],[22.5,328],[16.5,330],[11,326.5]])R('Barrel Shell post',X,Y,.26,0,8.8);
for(const a of TIDEGATE.angs){const q=a*PI/180;R('Tidegate fan post',TIDEGATE.x+Math.cos(q)*TIDEGATE.r,TIDEGATE.y+Math.sin(q)*TIDEGATE.r,.26,0,7);}
R('Tide Lagoon stage',STAGE.x,STAGE.y,STAGE.r+.2,0,.9);
S('Tide Lagoon pool',-92,-55.5,406.5,434.5,0,.9);S('Tide Lagoon pool',-85,-65.5,436,452.5,0,.9);R('Barrel Bowl water',BOWL.x,BOWL.y,5.2,0,.9);
S('Observation deck rail',44.48,44.72,462.6,498.8,0,1.1);S('Observation deck rail',44.6,54.0,462.48,462.72,0,1.1);S('Observation deck rail',44.6,54.0,497.4,497.64,0,1.1);

// ---- physics colliders (park units) and a simple grid lookup ----------------
const PHYS_S=SOLIDS.map(s=>({x0:parkX(s.Y1),x1:parkX(s.Y0),z0:parkZ(s.X0),z1:parkZ(s.X1),y0:s.h0*U,y1:s.h1*U,name:s.name}));
const PHYS_R=ROUNDS.map(r=>({x:parkX(r.Y),z:parkZ(r.X),r:r.r*U,y0:r.h0*U,y1:r.h1*U,name:r.name}));
const GRID=new Map(),CELL=32;
const cellKey=(i,j)=>i+','+j;
function gridAdd(o){const i0=Math.floor(o.x0/CELL)-1,i1=Math.floor(o.x1/CELL)+1,j0=Math.floor(o.z0/CELL)-1,j1=Math.floor(o.z1/CELL)+1;for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=cellKey(i,j);if(!GRID.has(k))GRID.set(k,[]);GRID.get(k).push(o);}}
PHYS_S.forEach(gridAdd);PHYS_R.forEach(r=>gridAdd({x0:r.x-r.r,x1:r.x+r.r,z0:r.z-r.r,z1:r.z+r.r,round:r}));
// terrainBase calls this for every sample: returns nearby solids/rounds or null.
function nearColliders(px,pz){
  if(px<100&&pz<437)return null;
  const list=GRID.get(cellKey(Math.floor(px/CELL),Math.floor(pz/CELL)));if(!list||!list.length)return null;
  let solids=null,rounds=null;
  for(const o of list){if(px<o.x0-6||px>o.x1+6||pz<o.z0-6||pz>o.z1+6)continue;if(o.round)(rounds||(rounds=[])).push(o.round);else(solids||(solids=[])).push(o);}
  return solids||rounds?{solids,rounds}:null;
}

// ---- on-foot zones (plan insets) and blockers -------------------------------
function zone(px,pz){
  const X=pz*PARK_SCALE-ORIGIN_Z,Y=ORIGIN_X-px*PARK_SCALE;
  if(Y<36.9||Y>612||X<-111.5||X>170)return null;
  // Grand Stair and overlook: opens at X 106.6 so the bay apron west of the stair foot joins the East Court on foot;
  // the flank balustrades (colliders, Y 582.5..584.1 and 600.4..602.0) block the edges.
  if(Y>=583.84&&Y<=600.64&&X>=106.6&&X<=169.15)return {name:'stair',X,Y,h:stairH(X)};
  if(X>=54.4&&X<=108.9&&Y>=37.1&&Y<=510.1)return {name:'promenade',X,Y,h:0};
  if(X>=54.4&&X<=107.7&&Y>510.1&&Y<=519.9)return {name:'forecourt',X,Y,h:0};
  // East Court: starts at X 105.6 so the bay apron (X 105.6..106.65) beside the stair balustrades stays open on foot;
  // the stair well band (X>=106.65, Y 582.8..601.6) is left to the stair and overlook zone.
  if(X>=105.6&&X<=169.15&&Y>=519.2&&Y<=611.5&&!(X>=106.65&&Y>=582.8&&Y<=601.6))return {name:'court',X,Y,h:0};
  if(Y>=298&&Y<=482&&X>=-102&&X<=50&&inPolyInset(X,Y,LIDO_POLY,1.1))return {name:'lido',X,Y,h:0};
  if(X<=54.6&&Y>=37.2&&Y<=510.4&&X>=shoreX(Y)+1.2)return {name:'beach',X,Y,h:0};
  return null;
}
function blocked(px,pz){
  const z=zone(px,pz);if(!z)return true;
  const X=z.X,Y=z.Y,h=z.h;
  for(const s of SOLIDS)if(X>s.X0-.35&&X<s.X1+.35&&Y>s.Y0-.35&&Y<s.Y1+.35&&s.h1>h+.3&&s.h0<h+1.7)return true;
  for(const r of ROUNDS)if(Math.hypot(X-r.X,Y-r.Y)<r.r+.38&&r.h1>h+.3&&r.h0<h+1.7)return true;
  return false;
}
function walk(px,pz){return !!zone(px,pz)&&!blocked(px,pz);}

// ---- riding clamp for the north zone (sim: park units) ----------------------
// Allowed riding boxes (park units): A Angel City bay + East Extension + Grand
// Stair + overlook; B1 Nacre Promenade; B2 forecourt. The beach and Tidal Lido
// are on foot only, so a rider cannot leave the boxes for the sand or the water.
const RIDE_BOXES=[[-110.4,110.4,304,579.4],[131,1257.8,304.4,431.2],[108,132,304.4,431.4]];
function rideClamp(sim){
  const x=sim.x,z=sim.z;
  for(const b of RIDE_BOXES)if(x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3])return false;
  let nx=x,nz=z,bd=1e18;
  for(const b of RIDE_BOXES){const cx=clamp(x,b[0],b[1]),cz=clamp(z,b[2],b[3]),d=(cx-x)*(cx-x)+(cz-z)*(cz-z);if(d<bd){bd=d;nx=cx;nz=cz;}}
  if(nx!==x||nz!==z){sim.x=nx;sim.z=nz;sim.vx*=.35;sim.vz*=.35;sim.speed=Math.hypot(sim.vx,sim.vz);return true;}
  return false;
}

// ---- gateways (room objects + portals, filled in by register) ---------------
const GATESPOT={cove:{X:62.5,Y:43.0},quay:{x:65.5,z:35.1,yaw:0},gate:{X:63.5,Y:39.8},quayGate:{x:63.5,z:35.9}};
const portals={
  promenadeGate:{room:'freeride',spawn:[ORIGIN_X-GATESPOT.cove.Y,GATESPOT.cove.X+ORIGIN_Z,PI/2]},
  coveGate:{room:'quay',spawn:[GATESPOT.quay.x,GATESPOT.quay.z,GATESPOT.quay.yaw]}
};
function register(D){
  if(!D||!D.rooms)return;
  if(window.TuesdayCoast&&window.TuesdayCoast.portals)Object.assign(window.TuesdayCoast.portals,portals);
  const q=D.rooms.quay,fr=D.rooms.freeride;
  if(!window.AngelUnified&&q&&q.objects&&!q.objects.some(o=>o.id==='promenadeGate'))q.objects.push({id:'promenadeGate',name:'Step onto the Nacre Promenade',x:GATESPOT.quayGate.x,z:GATESPOT.quayGate.z,y:1.1,reach:2.6});
  if(!window.AngelUnified&&fr&&fr.objects&&!fr.objects.some(o=>o.id==='coveGate')){const [x,z]=roomOf(GATESPOT.gate.X,GATESPOT.gate.Y);fr.objects.push({id:'coveGate',name:'Enter Coonglove & Glass · Black Sand Cove',x,z,y:1.1,reach:3.0});}
}

// ---- painted boards (registered with NacreSignArt when it is loaded) --------
const ART_IDS=['promenade-gate','promenade-pier','promenade-cove','promenade-east-court','promenade-lido','promenade-lido-mile',
  ...SHOPS.map(s=>'promenade-shop-'+s.key),'promenade-graffiti-1','promenade-graffiti-2','promenade-graffiti-3','promenade-graffiti-4','promenade-graffiti-5','promenade-graffiti-6'];
(()=>{
  const S=window.NacreSignArt;if(!S||!S.registry||typeof S.registry.set!=='function')return;
  // sign-art.js exports its registry map: register through the same Map it reads.
  const def=(id,w,h,fn)=>S.registry.set(id,{w,h,fn});
  const TAU2=PI*2,INK='#221636',CREAM='#FFF3DF',GOLD='#F3C86B';
  const fit=(c,text,maxW,size,weight,font)=>{c.font=weight+' '+size+'px '+font;const w=c.measureText(text).width||text.length*size*.6;if(w>maxW)c.font=weight+' '+Math.max(8,Math.floor(size*maxW/w))+'px '+font;};
  const sky=(c,W,H,cols)=>{for(let y=0;y<H;y+=4){c.fillStyle=cols[Math.min(cols.length-1,Math.floor(y/H*cols.length))];c.fillRect(0,y,W,4);}};
  const board=(c,W,H)=>{for(let y=0;y<H;y+=3){c.fillStyle='rgba(12,6,24,.16)';c.fillRect(0,y,W,1);}};
  const sun=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU2);c.fill();for(let k=0;k<12;k++){const a=k*TAU2/12;c.beginPath();c.moveTo(x+Math.cos(a)*(r+6),y+Math.sin(a)*(r+6));c.lineTo(x+Math.cos(a)*(r+22),y+Math.sin(a)*(r+22));c.lineTo(x+Math.cos(a+.09)*(r+6),y+Math.sin(a+.09)*(r+6));c.closePath();c.fill();}};
  // Shop plot board: name, kind, plot measurement, quarter + palette swatches.
  for(const sh of SHOPS)def('promenade-shop-'+sh.key,1024,320,(c,W,H)=>{
    const fg=sh.dark?CREAM:INK,ac=sh.accent;
    c.fillStyle=sh.fill;c.fillRect(0,0,W,H);
    c.globalAlpha=.9;c.fillStyle=ac;c.beginPath();c.arc(W,0,H*1.05,0,PI*.5);c.lineTo(W,H);c.closePath();c.fill();c.globalAlpha=1;
    c.fillStyle=ac;c.fillRect(0,0,W,16);c.fillRect(0,H-16,W,16);
    c.strokeStyle=fg;c.lineWidth=7;c.strokeRect(14,26,W-28,H-52);
    c.beginPath();c.arc(84,150,44,0,TAU2);c.fillStyle=ac;c.fill();c.lineWidth=6;c.strokeStyle=fg;c.stroke();
    c.fillStyle=fg;c.font='bold 46px Consolas, monospace';c.textAlign='center';c.textBaseline='middle';c.fillText((sh.n<10?'0':'')+sh.n,84,153);
    c.textAlign='left';
    fit(c,sh.name.toUpperCase(),770,96,'bold','Georgia, "Times New Roman", serif');c.fillText(sh.name.toUpperCase(),154,104);
    fit(c,sh.kind.toUpperCase(),770,38,'bold','Calibri, Arial, sans-serif');c.fillText(sh.kind.toUpperCase(),156,184);
    c.font='bold 28px Consolas, monospace';c.fillText('PLOT '+sh.w+' m × 32 m · AT GRADE · NOT BUILT YET',156,230);
    c.font='bold 23px Consolas, monospace';c.fillText(sh.quarterName.toUpperCase(),156,272);
    for(let i=0;i<sh.palette.length;i++){const x=W-70-(sh.palette.length-1-i)*36;c.fillStyle=sh.palette[i];c.fillRect(x,H-98,30,24);c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(x,H-98,30,24);}
    board(c,W,H);
  });
  def('promenade-gate',1024,256,(c,W,H)=>{
    sky(c,W,H,['#1b1038','#2a1550','#43206a','#6a2a78']);
    sun(c,W*.5,H*.52,62,'#ffd36e');
    c.fillStyle='#b8a7f4';for(const [x,y,r] of [[W*.5-248,56,10],[W*.5+248,56,10],[W*.5-286,186,6],[W*.5+286,186,6]]){c.beginPath();c.arc(x,y,r,0,TAU2);c.fill();}
    c.fillStyle='#1b1038';c.fillRect(0,0,W,22);c.fillRect(0,H-22,W,22);c.fillStyle=GOLD;c.fillRect(0,22,W,5);c.fillRect(0,H-27,W,5);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=CREAM;fit(c,'NACRE PROMENADE',900,104,'bold','Georgia, "Times New Roman", serif');c.fillText('NACRE PROMENADE',W*.5,H*.43);
    c.fillStyle='rgba(27,16,56,.8)';c.fillRect(0,H*.64,W,H*.24);
    c.fillStyle=GOLD;c.font='bold 30px Calibri, Arial, sans-serif';c.fillText('真珠回廊  ·  BOARDWALK  ·  EIGHT SHOP PLOTS  ·  AT GRADE',W*.5,H*.76);
    board(c,W,H);
  });
  // North face of the south gate arch (riders going south to the Freeride Pier): FREERIDE PIER;
  // the south face (riders leaving the Pier for the promenade) keeps NACRE PROMENADE.
  def('promenade-pier',1024,256,(c,W,H)=>{
    sky(c,W,H,['#1b1038','#2a1550','#43206a','#6a2a78']);
    sun(c,W*.5,H*.52,62,'#ffd36e');
    c.fillStyle='#b8a7f4';for(const [x,y,r] of [[W*.5-248,56,10],[W*.5+248,56,10],[W*.5-286,186,6],[W*.5+286,186,6]]){c.beginPath();c.arc(x,y,r,0,TAU2);c.fill();}
    c.fillStyle='#1b1038';c.fillRect(0,0,W,22);c.fillRect(0,H-22,W,22);c.fillStyle=GOLD;c.fillRect(0,22,W,5);c.fillRect(0,H-27,W,5);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=CREAM;fit(c,'FREERIDE PIER',900,104,'bold','Georgia, "Times New Roman", serif');c.fillText('FREERIDE PIER',W*.5,H*.43);
    c.fillStyle='rgba(27,16,56,.8)';c.fillRect(0,H*.64,W,H*.24);
    c.fillStyle=GOLD;c.font='bold 30px Calibri, Arial, sans-serif';c.fillText('SKATEPARK  ·  VENICE BOWLS  ·  ANGEL CITY  ·  AT GRADE',W*.5,H*.76);
    board(c,W,H);
  });
  def('promenade-cove',1024,256,(c,W,H)=>{
    sky(c,W,H,['#0e1626','#16283c','#234058','#38627a']);
    c.fillStyle='#171423';for(let i=0;i<40;i++){c.fillRect((i*97+31)%W,(i*53+17)%90,3,3);}
    c.fillStyle='#171423';c.fillRect(0,H-56,W,56);c.fillStyle='#f7c4d9';c.fillRect(0,H-58,W,4);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=CREAM;fit(c,'BLACK SAND COVE',820,92,'bold','Georgia, "Times New Roman", serif');c.fillText('BLACK SAND COVE',W*.5,H*.42);
    c.fillStyle='#8ff0ff';c.font='bold 30px Calibri, Arial, sans-serif';c.fillText('COONGLOVE & GLASS  ·  STEP DOWN TO THE ATELIER',W*.5,H*.8);
    board(c,W,H);
  });
  def('promenade-east-court',1024,256,(c,W,H)=>{
    c.fillStyle='#3a2566';c.fillRect(0,0,W,H);
    c.strokeStyle='#f3c86b';c.lineWidth=8;c.strokeRect(14,14,W-28,H-28);
    for(let k=0;k<6;k++){c.fillStyle='#6a4a9e';c.fillRect(60+k*156,40,132,26);}
    c.fillStyle=CREAM;c.textAlign='center';c.textBaseline='middle';fit(c,'EAST COURT',820,92,'bold','Georgia, "Times New Roman", serif');c.fillText('EAST COURT',W*.5,H*.46);
    c.fillStyle=GOLD;c.font='bold 30px Calibri, Arial, sans-serif';c.fillText('FUTURE PLOTS 1–6  ·  17 × 26 m  ·  UNDER THE PLATE',W*.5,H*.79);
    board(c,W,H);
  });
  def('promenade-lido',1024,256,(c,W,H)=>{
    sky(c,W,H,['#123a4e','#1a5068','#24708a','#3a94a6']);
    c.strokeStyle='#f7c4d9';c.lineWidth=10;c.beginPath();c.arc(140,150,60,PI*.9,PI*2.2);c.stroke();
    c.fillStyle='#ffe9a8';c.beginPath();c.arc(870,70,44,0,TAU2);c.fill();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=CREAM;fit(c,'TIDAL LIDO',760,96,'bold','Georgia, "Times New Roman", serif');c.fillText('TIDAL LIDO',W*.52,H*.44);
    c.fillStyle='#b8f5e2';c.font='bold 28px Calibri, Arial, sans-serif';c.fillText('CURLING WAVE  ·  FLOW TRACK  ·  BARREL BOWL  ·  TIDE LAGOON',W*.52,H*.79);
    board(c,W,H);
  });
  def('promenade-lido-mile',1024,256,(c,W,H)=>{
    sky(c,W,H,['#1d1440','#35206a','#5a2f86','#8a4a9c']);
    c.fillStyle='#ffd36e';for(const [x,y,w,h] of [[40,150,60,70],[120,130,50,90],[210,165,70,55],[760,140,64,80],[850,160,52,60],[930,135,54,85]]){c.fillRect(x,y,w,h);}
    c.fillStyle='#f7c4d9';for(let i=0;i<12;i++){c.fillRect(52+i*8,162+(i%3)*12,4,6);c.fillRect(132+i*7,146+(i%4)*10,4,6);c.fillRect(772+i*8,152+(i%3)*10,4,6);}
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=CREAM;fit(c,'LIDO MILE',640,100,'bold','Georgia, "Times New Roman", serif');c.fillText('LIDO MILE',W*.5,H*.42);
    c.fillStyle='#8ff0ff';c.font='bold 28px Calibri, Arial, sans-serif';c.fillText('EAST GALLERY  ·  SOUTH TERRACE  ·  NACRE EAST TERRACE',W*.5,H*.78);
    board(c,W,H);
  });
  const GRAF=[
    ['#2a1440','#ff7ad0','#ffe27a','ANGELMECHA','wings'],
    ['#12353a','#8dffcf','#ffd36e','SECOND BLOOM','flower'],
    ['#1c1448','#7fe6ff','#ff9ed6','NO SIGNAL · ALL SIGNAL','tv'],
    ['#3a1230','#ffd36e','#8ff0ff','STAY WEIRD · STAY PEARL','pearls'],
    ['#1b2a4a','#ff9ed6','#8dffcf','BE KIND · REWIND','tape'],
    ['#16303a','#8dffcf','#ffe27a','TIDAL LIDO','wave']
  ];
  GRAF.forEach(([bg,ac,ac2,text,kind],gi)=>def('promenade-graffiti-'+(gi+1),1024,256,(c,W,H)=>{
    c.fillStyle=bg;c.fillRect(0,0,W,H);
    c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=2;for(let y=44;y<H;y+=54){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();for(let x=(y/54%2?50:0);x<W;x+=100){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+54);c.stroke();}}
    c.globalAlpha=.22;c.fillStyle=ac2;for(let i=0;i<8;i++){c.beginPath();c.arc(70+i*118,H*.22+((i*53)%40),22+((i*29)%18),0,TAU2);c.fill();}c.globalAlpha=1;
    if(kind==='wings'){c.strokeStyle=ac;c.lineWidth=10;c.beginPath();c.arc(W*.5,52,30,0,TAU2);c.stroke();c.fillStyle=ac2;for(const s of [-1,1]){for(let k=0;k<4;k++){c.save();c.translate(W*.5+s*(34+k*20),70+k*4);c.rotate(s*(.3+k*.2));c.fillRect(0,0,46,7);c.restore();}}}
    else if(kind==='flower'){for(const [x,r] of [[70,26],[W-70,26]]){c.fillStyle=ac;for(let k=0;k<6;k++){const a=k*TAU2/6;c.beginPath();c.arc(x+Math.cos(a)*r*.9,46+Math.sin(a)*r*.7,r*.55,0,TAU2);c.fill();}c.fillStyle=ac2;c.beginPath();c.arc(x,46,r*.5,0,TAU2);c.fill();c.fillRect(x-3,52,6,H-70);}}
    else if(kind==='tv'){c.fillStyle=ac2;c.fillRect(36,22,120,64);c.fillStyle=bg;c.fillRect(46,32,100,40);c.fillStyle=ac;for(let k=0;k<6;k++)c.fillRect(50+k*16,36,8,32);c.fillStyle=ac2;c.fillRect(W-170,22,124,64);c.fillStyle=bg;c.fillRect(W-160,32,104,40);c.fillStyle=ac;for(let k=0;k<6;k++)c.fillRect(W-156+k*16,36,8,32);}
    else if(kind==='pearls'){for(const [x,y,r] of [[64,50,24],[W-70,44,28],[W-40,92,12]]){c.fillStyle=ac;c.beginPath();c.arc(x,y,r,0,TAU2);c.fill();c.fillStyle=ac2;c.beginPath();c.arc(x-r*.3,y-r*.3,r*.3,0,TAU2);c.fill();}}
    else if(kind==='tape'){c.fillStyle=ac2;c.fillRect(34,26,132,58);c.fillStyle=bg;c.fillRect(50,38,100,30);c.fillStyle=ac;for(const x of [68,132]){c.beginPath();c.arc(x,53,9,0,TAU2);c.fill();c.fillStyle=bg;c.beginPath();c.arc(x,53,4,0,TAU2);c.fill();c.fillStyle=ac;}c.fillStyle=ac2;c.fillRect(W-166,26,132,58);c.fillStyle=bg;c.fillRect(W-150,38,100,30);}
    else{c.strokeStyle=ac;c.lineWidth=12;c.beginPath();c.moveTo(20,60);c.quadraticCurveTo(90,8,160,44);c.quadraticCurveTo(120,60,96,44);c.stroke();c.strokeStyle=ac2;c.lineWidth=12;c.beginPath();c.moveTo(W-20,60);c.quadraticCurveTo(W-90,8,W-160,44);c.quadraticCurveTo(W-120,60,W-96,44);c.stroke();c.fillStyle=ac2;c.beginPath();c.arc(W-54,30,16,0,TAU2);c.fill();}
    c.textAlign='center';c.textBaseline='middle';
    c.save();c.translate(W*.5,H*.56);c.rotate(-.03);
    fit(c,text,930,124,'900','Impact, "Arial Black", sans-serif');
    c.lineWidth=9;c.strokeStyle='#120a20';c.strokeText(text,-4,4);c.fillStyle=ac2;c.fillText(text,-4,4);c.fillStyle=ac;c.fillText(text,0,0);
    c.restore();
    c.fillStyle=ac;for(const [x,n] of [[120,3],[W-200,2],[W*.5+40,4]]){for(let k=0;k<n;k++)c.fillRect(x+k*14,H-92,7,26+((k*17)%22));}
    board(c,W,H);
  }));
})();

const COL={ink:'#221636',pave:'#563C6E',paveDk:'#3E2856',board:'#765888',deck:'#8A669A',gold:'#F3C86B',mint:'#8DF1CF',cream:'#FFF3DF',pink:'#FF9ED6',cyan:'#8FF0FF',lilac:'#B8A7F4',plum:'#261E3A',shell:'#F0E8D6',lido:'#3A748A',lidoLt:'#5C9DB0',xeno:'#22846C',xenoLt:'#7FE0C2',glass:'#36567A',conc:'#E2DED6',pearl:'#FFEFF8',sand:'#FBE3A0',terrace:'#EEDAC6',white:'#FFFFFF'};
const SAND_STOPS=[[0,'#171423'],[.05,'#2a1a3e'],[.10,'#3c2c44'],[.14,'#6a4a62'],[.30,'#c98aa0'],[.55,'#efb6a6'],[.78,'#f8d6a0'],[1,'#fbe3a0']];
function sandColor(t){
  t=clamp(t,0,1);for(let i=0;i<SAND_STOPS.length-1;i++){const a=SAND_STOPS[i],b=SAND_STOPS[i+1];if(t<=b[0]){const k=(t-a[0])/Math.max(1e-6,b[0]-a[0]);const ca=rgb(a[1]),cb=rgb(b[1]);const mix=[ca[0]+(cb[0]-ca[0])*k,ca[1]+(cb[1]-ca[1])*k,ca[2]+(cb[2]-ca[2])*k];return '#'+mix.map(v=>('0'+Math.round(clamp(v,0,1)*255).toString(16)).slice(-2)).join('');}}return SAND_STOPS[SAND_STOPS.length-1][1];
}
const hexCache=new Map();
function rgb(hex){
  let c=hexCache.get(hex);
  if(!c){const h=hex.replace('#','');c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);hexCache.set(hex,c);}
  return c;
}
// Triangle batcher with per-vertex colour (streamed into one G.tri mesh).
function makeBatcher(G,p,loc){
  const v=[],c=[];
  const put=P=>{const q=loc(P[0],P[1],P[2]);v.push(q[0],q[1],q[2]);c.push(rgb(P[3]));};
  const b={v,c,
    tri(a,d,e){put(a);put(d);put(e);},
    quad(a,d,e,f){put(a);put(d);put(e);put(a);put(e);put(f);},
    top(X0,X1,Ylo,Yhi,h,col){b.quad([X0,Yhi,h,col],[X1,Yhi,h,col],[X1,Ylo,h,col],[X0,Ylo,h,col]);},
    wallX(X,Ylo,Yhi,h0,h1,col,s=-1){if(s<0)b.quad([X,Ylo,h0,col],[X,Yhi,h0,col],[X,Yhi,h1,col],[X,Ylo,h1,col]);else b.quad([X,Yhi,h0,col],[X,Ylo,h0,col],[X,Ylo,h1,col],[X,Yhi,h1,col]);},
    wallY(Y,Xlo,Xhi,h0,h1,col,s=1){if(s>0)b.quad([Xlo,Y,h0,col],[Xhi,Y,h0,col],[Xhi,Y,h1,col],[Xlo,Y,h1,col]);else b.quad([Xhi,Y,h0,col],[Xlo,Y,h0,col],[Xlo,Y,h1,col],[Xhi,Y,h1,col]);},
    post(X,Y,w,d,h0,h1,col){const A=X-w/2,B=X+w/2,C=Y-d/2,D=Y+d/2;b.top(A,B,C,D,h1,col);b.wallX(A,C,D,h0,h1,col,-1);b.wallX(B,C,D,h0,h1,col,1);b.wallY(D,A,B,h0,h1,col,1);b.wallY(C,A,B,h0,h1,col,-1);},
    prism(X,Y,r,h0,h1,col,n=8,rot=0){const q=(2*PI/n);for(let i=0;i<n;i++){const a0=rot+i*q,a1=rot+(i+1)*q;b.quad([X+r*Math.cos(a0),Y+r*Math.sin(a0),h0,col],[X+r*Math.cos(a1),Y+r*Math.sin(a1),h0,col],[X+r*Math.cos(a1),Y+r*Math.sin(a1),h1,col],[X+r*Math.cos(a0),Y+r*Math.sin(a0),h1,col]);}},
    flush(glow=0){if(!v.length)return null;const n=G.tri(p,v.slice(),'#ffffff',{glow,vertexColors:c.slice()});v.length=0;c.length=0;return n;}
  };
  return b;
}
// Planar quad/polygon with upward normal whatever the point order.
function topPoly(b,pts,h,col){
  let a=0;for(let i=0;i<pts.length;i++){const p0=pts[i],p1=pts[(i+1)%pts.length];a+=p0[0]*p1[1]-p1[0]*p0[1];}
  const q=a>0?pts.slice().reverse():pts,P=q.map(p0=>[p0[0],p0[1],h,col]);
  for(let i=1;i<P.length-1;i++)b.tri(P[0],P[i],P[i+1]);
}
function ribbon(b,path,w,h,col,closed=false){
  const N=path.length,out=[];
  for(let i=0;i<N;i++){
    const a=path[closed?(i+N-1)%N:Math.max(0,i-1)],c2=path[closed?(i+1)%N:Math.min(N-1,i+1)];
    let tx=c2[0]-a[0],ty=c2[1]-a[1];const L=Math.hypot(tx,ty)||1;tx/=L;ty/=L;
    const nx=-ty*w/2,ny=tx*w/2;out.push([[path[i][0]+nx,path[i][1]+ny],[path[i][0]-nx,path[i][1]-ny]]);
  }
  for(let i=0;i<(closed?N:N-1);i++){const A=out[i],B=out[(i+1)%N];topPoly(b,[A[0],A[1],B[1],B[0]],h,col);}
}
function ringQ(b,X,Y,rOut,rIn,h,col,sy=1,n=48,rot=0){
  for(let i=0;i<n;i++){const a0=rot+i*TAU/n,a1=rot+(i+1)*TAU/n;
    b.quad([X+rOut*Math.cos(a0),Y+rOut*Math.sin(a0)*sy,h,col],[X+rIn*Math.cos(a0),Y+rIn*Math.sin(a0)*sy,h,col],[X+rIn*Math.cos(a1),Y+rIn*Math.sin(a1)*sy,h,col],[X+rOut*Math.cos(a1),Y+rOut*Math.sin(a1)*sy,h,col]);}
}
function discQ(b,X,Y,r,h,col,sy=1,n=40,rot=0){
  for(let i=0;i<n;i++){const a0=rot+i*TAU/n,a1=rot+(i+1)*TAU/n;
    b.tri([X,Y,h,col],[X+r*Math.cos(a1),Y+r*Math.sin(a1)*sy,h,col],[X+r*Math.cos(a0),Y+r*Math.sin(a0)*sy,h,col]);}
}
function rayQ(b,X,Y,a0,a1,r0,r1,h,col){
  b.quad([X+r1*Math.cos(a0),Y+r1*Math.sin(a0),h,col],[X+r0*Math.cos(a0),Y+r0*Math.sin(a0),h,col],[X+r0*Math.cos(a1),Y+r0*Math.sin(a1),h,col],[X+r1*Math.cos(a1),Y+r1*Math.sin(a1),h,col]);
}
function dashRect(b,X0,X1,Y0,Y1,h,dash,gap,w,col){
  for(let X=X0;X<X1-1e-6;X+=dash+gap){const x1=Math.min(X+dash,X1);b.top(X,x1,Y0-w/2,Y0+w/2,h,col);b.top(X,x1,Y1-w/2,Y1+w/2,h,col);}
  for(let Y=Y0;Y<Y1-1e-6;Y+=dash+gap){const y1=Math.min(Y+dash,Y1);b.top(X0-w/2,X0+w/2,Y,y1,h,col);b.top(X1-w/2,X1+w/2,Y,y1,h,col);}
}

function build(G,p){
  const dyn={halos:[],lanterns:[]};
  const loc=(X,Y,h)=>[(ORIGIN_X-Y)*BU,h*BU,(X+ORIGIN_Z)*BU];
  const bx=(X0,X1,Y0,Y1,h0,h1,col,opt)=>{const xa=Math.min(X0,X1),xb=Math.max(X0,X1),ya=Math.min(Y0,Y1),yb=Math.max(Y0,Y1);return G.box(p,(ORIGIN_X-(ya+yb)/2)*BU,((h0+h1)/2)*BU,((xa+xb)/2+ORIGIN_Z)*BU,(yb-ya)*BU,(h1-h0)*BU,(xb-xa)*BU,col,opt);};
  const cyl=(X,Y,h0,h1,r,col,seg=10,opt)=>G.cylinder(p,(ORIGIN_X-Y)*BU,((h0+h1)/2)*BU,(X+ORIGIN_Z)*BU,r*BU,r*BU,(h1-h0)*BU,seg,col,opt);
  const ball=(X,Y,h,rx,ry,rz,col,sides=8,rings=5,opt)=>G.ball(p,(ORIGIN_X-Y)*BU,h*BU,(X+ORIGIN_Z)*BU,rx*BU,ry*BU,rz*BU,col,sides,rings,opt);
  const bar=(A,B,th,col,opt)=>{const a=loc(A[0],A[1],A[2]),b2=loc(B[0],B[1],B[2]);const dx=b2[0]-a[0],dy=b2[1]-a[1],dz=b2[2]-a[2],L=Math.hypot(dx,dy,dz);if(L<1e-4)return null;const n=G.box(p,(a[0]+b2[0])/2,(a[1]+b2[1])/2,(a[2]+b2[2])/2,th*BU,L,th*BU,col,opt);n.r[0]=Math.atan2(dz,dy);n.r[2]=Math.asin(clamp(-dx/L,-1,1));return n;};
  const FACES={W:PI,E:0,S:-PI/2,N:PI/2};
  const art=(id,X,Y,h,w,ht,face,opt)=>{if(!G.art||!window.NacreSignArt)return null;const ns=window.NacreSignArt.size?window.NacreSignArt.size(id):null,o=Object.assign({},opt||{});if(ns&&ns[0]&&ns[1]){o.width=ns[0];o.height=ns[1];}const n=G.art(p,(ORIGIN_X-Y)*BU,h*BU,(X+ORIGIN_Z)*BU,w*BU,ht*BU,id,window.NacreSignArt.painter(id),o);if(n)n.r[1]=FACES[face]||0;return n;};
  const tag=(X,Y,h,w,ht,text,bgc,fg,face,opt)=>{const n=G.sign(p,(ORIGIN_X-Y)*BU,h*BU,(X+ORIGIN_Z)*BU,w*BU,ht*BU,text,bgc,fg,opt);n.r[1]=FACES[face]||0;return n;};
  const bt=makeBatcher(G,p,loc),bm=makeBatcher(G,p,loc),bg=makeBatcher(G,p,loc),bs=makeBatcher(G,p,loc);

  const halo=(X,Y,h,R,o)=>{
    o=o||{};const [lx,ly,lz]=loc(X,Y,h);const axis=o.axis||'y',tilt=o.tilt||0,base=o.base||0,spin=o.spin==null?.4:o.spin,th=o.thick||.16,sy=o.sy||1;
    const g=G.group(p,lx,ly,lz);g.r=[tilt,base,0];
    const seg=Math.max(14,Math.round(R*5));
    for(let i=0;i<seg;i++){const a=i*TAU/seg;
      if(axis==='y'){const n=G.box(g,R*Math.cos(a)*BU,0,R*Math.sin(a)*BU*sy,(R*TAU/seg)*1.06*BU,th*BU,th*BU,o.col||COL.gold);n.r[1]=-a-PI/2;if(i%4===0)G.box(g,R*Math.cos(a)*BU,th*.5*BU,R*Math.sin(a)*BU*sy,th*2.4*BU,th*1.5*BU,th*2.4*BU,o.col2||'#fff0ff');}
      else{const n=G.box(g,R*Math.cos(a)*BU,R*Math.sin(a)*BU,0,(R*TAU/seg)*1.06*BU,th*BU,th*BU,o.col||COL.gold);n.r[2]=a+PI/2;if(i%4===0)G.box(g,R*Math.cos(a)*BU,R*Math.sin(a)*BU,0,th*2.4*BU,th*2.4*BU,th*1.5*BU,o.col2||'#fff0ff');}
    }
    const s=G.group(g);const np=o.pearls==null?4:o.pearls,pr=o.pearlR||.22;
    for(let k=0;k<np;k++){const b=k*TAU/np;if(axis==='y')G.ball(s,R*.84*Math.cos(b)*BU,R*.1*BU,R*.84*Math.sin(b)*BU*sy,pr*BU,pr*BU,pr*BU,o.pearl||'#fff0f6',8,5,{glow:.85});else G.ball(s,R*.84*Math.cos(b)*BU,R*.84*Math.sin(b)*BU,0,pr*BU,pr*BU,pr*BU,o.pearl||'#fff0f6',8,5,{glow:.85});}
    dyn.halos.push({g,s,base,tilt,spin,axis});return g;
  };
  const lantern=(X,Y,h,r,col,opt)=>{opt=opt||{};const n=ball(X,Y,h,r,r,r,col||'#fff0f6',8,5,{glow:opt.glow==null?.85:opt.glow});if(opt.bob!==false)dyn.lanterns.push({g:n,baseY:h*BU,amp:(opt.amp||.07)*BU,rate:opt.rate||1.5,phase:opt.phase==null?(X*.7+Y*.3):opt.phase});return n;};
  const palm=(X,Y,base,h,seed)=>{
    const tr=['#d9b8a8','#c79a8f','#b98480'];
    for(let k=0;k<6;k++){const t0=k/6,t1=(k+1)/6,off=Math.sin(t0*2.2+seed)*.35;bx(X-.28+off,X+.28+off,Y-.28,Y+.28,base+h*t0,base+h*t1+.02,tr[k%3]);bx(X-.36+off,X+.36+off,Y-.36,Y+.36,base+h*t1,base+h*t1+.1,'#f0dcc8');}
    const topX=X+Math.sin(2.2+seed)*.35,topY=Y,topH=base+h;
    for(let k=0;k<7;k++){const a=k*TAU/7+seed*.7,L=3.0+(k%3)*.4;
      for(let s=0;s<3;s++){const t0=s/3,t1=(s+1)/3,x0=topX+Math.cos(a)*L*t0,y0=topY+Math.sin(a)*L*t0,x1=topX+Math.cos(a)*L*t1,y1=topY+Math.sin(a)*L*t1,h0=topH-.25-s*s*.42,h1=topH-.25-(s+1)*(s+1)*.42;const n=G.box(p,(ORIGIN_X-(y0+y1)/2)*BU,((h0+h1)/2)*BU,((x0+x1)/2+ORIGIN_Z)*BU,.62*BU,(Math.abs(h1-h0)+.12)*BU,(L/3+.25)*BU,s<2?'#2E7F72':'#43A38F');n.r[1]=-a;}}
    ball(topX,topY,topH+.1,.42,.34,.42,'#43A38F',8,5);
  };
  const xenoPlant=(X,Y,base,sc,seed)=>{
    const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    const cols=['#22846C','#3FB79A','#7FE0C2','#2A9C86','#5ED3B6','#9BF0D8','#2E6E9A','#8FF0FF'];
    const kind=Math.floor(rnd()*3);
    if(kind===0){
      const n=4+Math.floor(rnd()*3);
      for(let k=0;k<n;k++){const a=rnd()*TAU,o=rnd()*.55*sc,h=1.1+rnd()*2.3*sc,x=X+Math.cos(a)*o,y=Y+Math.sin(a)*o;
        for(let s=0;s<4;s++){const t0=s/4,t1=(s+1)/4,ox=Math.cos(a)*.2*sc*t0,oy=Math.sin(a)*.2*sc*t0;bx(x+ox-.08*sc,x+ox+.08*sc,y+oy-.08*sc,y+oy+.08*sc,base+h*t0,base+h*t1,'#2E8F7A');}
        ball(x+Math.cos(a)*.34*sc,y+Math.sin(a)*.34*sc,base+h+.12*sc,(.24+rnd()*.16)*sc,(.24+rnd()*.16)*sc,(.24+rnd()*.16)*sc,cols[Math.floor(rnd()*6)],8,5,{glow:.55});}
    }else if(kind===1){
      for(let k=0;k<6;k++){const a=k*TAU/6+seed*.01;bar([X,Y,base],[X+Math.cos(a)*1.3*sc,Y+Math.sin(a)*1.3*sc,base+(1.6+k%2*.8)*sc],.13*sc,cols[k%4],{glow:.3});ball(X+Math.cos(a)*1.35*sc,Y+Math.sin(a)*1.35*sc,base+(1.65+k%2*.8)*sc,.26*sc,.26*sc,.26*sc,k%2?'#9BF0D8':'#8FF0FF',8,5,{glow:.8});}
      cyl(X,Y,base,base+.5*sc,.22*sc,'#22846C',8);
    }else{
      const h=2.6+rnd()*2.2*sc;
      for(let s=0;s<6;s++){const t0=s/6,t1=(s+1)/6,a=seed*.3+s*.9,cx2=X+Math.cos(a)*.25*sc,cy2=Y+Math.sin(a)*.25*sc;
        const n=G.box(p,(ORIGIN_X-cy2)*BU,((base+h*(t0+t1)/2))*BU,((cx2+ORIGIN_Z))*BU,.3*sc*BU,h*.16*BU,(1.0+s*.12)*sc*BU,cols[s%5],{glow:.2});n.r[1]=a;}
      ball(X,Y,base+h+.1*sc,.34*sc,.34*sc,.34*sc,'#FF9ED6',8,5,{glow:.75});
    }
  };

  // ---- 1. water floor for the new north area --------------------------------
  const water=G.group(p);water.dynamic=true;water.coastGround=0;
  G.box(water,(ORIGIN_X-305)*BU,-.42*BU,(110+ORIGIN_Z)*BU,670*BU,.055*BU,260*BU,'#555680',{texture:'water',repeat:[80,36],glow:.12});

  // ---- 2. Nacre Promenade at grade ------------------------------------------
  bx(54,70,36.74,510,-.9,0,COL.board,{texture:'wood',repeat:[8,236],glow:.03});
  for(let Y=38;Y<510;Y+=1.2)bt.top(54.35,69.65,Y-.055,Y+.055,.012,'#63487A');
  bt.top(54.04,54.32,36.74,510,.014,COL.gold);bt.top(69.68,69.96,36.74,510,.014,COL.gold);
  bx(70,102,36.74,510,-.8,0,'#4C3566',{texture:'pavers',repeat:[14,210]});
  for(const [a,b] of LANES){
    bx(70,102,a,b,-.6,.03,'#6A4F86',{texture:'pavers',repeat:[14,3]});
    bt.top(54.05,69.95,a+.55,a+.95,.016,'#a383bd');bt.top(54.05,69.95,b-.95,b-.55,.016,'#a383bd');
    for(let X=71;X<101;X+=3)bt.top(X,X+1.4,(a+b)/2-.09,(a+b)/2+.09,.036,COL.gold);
    bg.top(70.2,70.7,a+1.4,a+2.6,.037,'#8ff0ff');bg.top(70.2,70.7,b-2.6,b-1.4,.037,'#ff9ed6');
  }
  bx(102,110,36.74,510,-.8,0,COL.paveDk,{texture:'pavers',repeat:[3,118]});
  bt.top(102.05,102.28,36.74,510,.014,COL.gold);
  for(let Y=42;Y<508;Y+=12)bm.top(105.6,106.3,Y-.35,Y+.35,.012,'#ffd36e');
  bx(109.3,110.05,36.74,510,0,2.65,'#4B3A66',{texture:'fabric',repeat:[3,60]});
  bx(109.2,110.15,36.74,510,2.65,2.82,COL.gold);
  for(let Y=40;Y<510;Y+=47.6)bx(109.26,110.08,Y-.35,Y+.35,0,2.84,'#f7c4d9');
  const MURAL_Y=[66,134,232,352,414,474];
  MURAL_Y.forEach((Yc,k)=>art('promenade-graffiti-'+(k+1),109.22,Yc,1.5,8.8,2.2,'W',{glow:.35}));
  // Nacre Plaza paving lane and forecourt
  bx(54,72,256,272,-.6,.02,'#6A4D86');
  for(const Y of [256,272]){bt.top(54.05,71.95,Y-.14,Y+.14,.026,COL.gold);bt.top(54.05,71.95,Y-.5,Y-.34,.026,'#d9a9da');bt.top(54.05,71.95,Y+.34,Y+.5,.026,'#d9a9da');}
  bx(54,107.76,510,518.32,-.8,0,COL.deck,{texture:'pavers',repeat:[24,4]});
  for(let k=0;k<10;k++){const X=55.2+k*5.3;bt.top(X,X+2.6,510.4,517.9,.012,['#f7c4d9','#fbe3a0','#a6dfcb','#b8baf4','#d9a9da'][k%5]);}
  bt.top(54.05,107.7,509.7,509.95,.014,COL.gold);bt.top(54.05,107.7,517.9,518.15,.014,COL.gold);
  // boardwalk lamps and benches
  for(let k=0;k<18;k++){const Y=52+k*26.3;cyl(54.85,Y,0,4.1,.11,'#E8DFF2',8);cyl(54.85,Y,4.1,4.5,.24,COL.gold,8);ball(54.85,Y,4.86,.3,.3,.3,COL.pearl,8,5,{glow:.8});bx(54.62,55.08,Y-.09,Y+.09,4.3,4.4,COL.gold);}
  for(const Y of [82,130,236,348,470]){
    bx(55.45,56.35,Y-1.8,Y-1.55,0,.42,'#e8dff2');bx(55.45,56.35,Y+1.55,Y+1.8,0,.42,'#e8dff2');
    bx(55.45,56.35,Y-1.8,Y+1.8,.42,.55,'#b8a7f4');bx(55.45,55.55,Y-1.8,Y+1.8,.55,1.02,COL.gold);
  }

  // ---- 3. eight shop plots (NO shop design: pad, palette, measurement, sign) --
  SHOPS.forEach(sh=>{
    const X0=70.5,X1=101.5,Y0=sh.y0+.7,Y1=sh.y1-.7,cyY=sh.signY;
    bx(X0,X1,Y0,Y1,0,.07,sh.fill,{glow:sh.dark?.14:.05});
    bt.top(X0,X1,Y0,Y0+.75,.078,sh.accent);bt.top(X0,X1,Y1-.75,Y1,.078,sh.accent);bt.top(X0,X0+.75,Y0,Y1,.078,sh.accent);bt.top(X1-.75,X1,Y0,Y1,.078,sh.accent);
    dashRect(bt,X0+2.6,X1-2.6,Y0+2.6,Y1-2.6,.079,1.3,1.0,.18,sh.dark?'#fff3df':'#2a1a40');
    for(let i=0;i<4;i++)bt.top(X0+1.6+i*1.05,X0+2.45+i*1.05,Y0+1.4,Y0+2.6,.08,sh.palette[i]);
    for(let Y=Math.ceil(sh.y0);Y<=sh.y1;Y++){const big=Y%5===0;bt.top(X0+.12,X0+(big?.62:.38),Y-.05,Y+.05,.081,big?COL.gold:'#fff3df');}
    for(const [cx2,cy2] of [[X0+.55,Y0+.55],[X1-.55,Y0+.55],[X0+.55,Y1-.55],[X1-.55,Y1-.55]])ball(cx2,cy2,.34,.3,.3,.3,COL.pearl,8,5,{glow:.6});
    // name sign on two low posts at the boardwalk edge (reads both ways), 8.4 x 2.625 m at 2.65 m centre:
    // its top (3.96 m) sits at the single-storey roof line, so the shop name reads whole from the boardwalk.
    const sw=8.4,sh2=sw*320/1024,sgy=2.65;
    for(const s of [-1,1]){const py=cyY+s*3.9;bx(70.75,71.15,py-.18,py+.18,0,1.36,'#F3ECFA');bx(70.72,71.18,py-.25,py+.25,0,.32,COL.gold);}
    bx(70.66,70.98,cyY-3.9,cyY+3.9,sgy-sh2/2-.12,sgy+sh2/2+.12,'#241736');
    bx(70.6,70.68,cyY-4.0,cyY+4.0,sgy+sh2/2+.1,sgy+sh2/2+.34,COL.gold);bx(70.6,70.68,cyY-4.0,cyY+4.0,sgy-sh2/2-.34,sgy-sh2/2-.1,COL.gold);
    art('promenade-shop-'+sh.key,70.58,cyY,sgy,sw,sh2,'W',{glow:.55});
    art('promenade-shop-'+sh.key,70.99,cyY,sgy,sw,sh2,'E',{glow:.55});
    bg.top(70.95,70.99,cyY-3.7,cyY+3.7,sgy+sh2/2+.36,sh.accent);
  });

  // ---- 4. gateway arches: south mouth (Y 505.5) and Black Sand Cove (Y 41.6) --
  const arch=(Yc,px0,px1,pw,pH,blocks,boardId,boardW,boardH,bh0,haloR,wings,boardIdN)=>{
    const pal=['#f7c4d9','#fbe3a0','#a6dfcb','#b8baf4','#d9a9da','#a6e0de'];
    for(const X of [px0,px1]){
      bx(X-pw/2-.1,X+pw/2+.1,Yc-pw/2-.1,Yc+pw/2+.1,0,.5,COL.gold);
      for(let k=0;k<blocks;k++){const y0=.5+(pH-.5)*k/blocks,y1=.5+(pH-.5)*(k+1)/blocks;bx(X-pw/2,X+pw/2,Yc-pw/2,Yc+pw/2,y0,y1,pal[k%pal.length],{glow:.08});}
      bx(X-pw/2-.12,X+pw/2+.12,Yc-pw/2-.12,Yc+pw/2+.12,pH,pH+.28,'#F3ECFA');bx(X-pw/2-.16,X+pw/2+.16,Yc-pw/2-.16,Yc+pw/2+.16,pH+.28,pH+.42,COL.gold);
      ball(X,Yc,pH+.7,.36,.36,.36,COL.pearl,10,6,{glow:.7});
    }
    const Xa=px0-pw/2,Xb=px1+pw/2,cx2=(px0+px1)/2;
    // gold frame and dark backing sit 2 cm behind the two painted faces (Yc +/- .22) so they never hide the boards
    bx(Xa-1.0,Xb+1.0,Yc-.2,Yc+.2,bh0-.22,bh0+boardH+.22,COL.gold);
    bx(Xa-.9,Xb+.9,Yc-.16,Yc+.16,bh0,bh0+boardH,'#241736');
    art(boardId,cx2,Yc+.22,bh0+boardH/2,boardW,boardH,'S',{glow:.55});
    art(boardIdN||boardId,cx2,Yc-.22,bh0+boardH/2,boardW,boardH,'N',{glow:.55});
    halo(cx2,Yc,bh0+boardH+1.7,haloR,{spin:.3,tilt:.07,thick:.15});
    if(wings){for(const s of [-1,1]){const Xr=s<0?px0:px1,dir=s<0?1:-1;for(let k=0;k<5;k++){const a=.14+k*.25,L=1.8+k*.42;bar([Xr,Yc-.33,6.2+k*.12],[Xr+dir*(.35+Math.cos(a)*L),Yc-.33,6.2+k*.12+Math.sin(a)*L],.15,['#fff6e2','#ffd36e','#ff9ed6'][k%3],{glow:.25});}}}
  };
  if(window.AngelBridge&&!window.AngelUnified){
    for(const side of [-1,1]){const X=62.5+side*5.9;bar([X,54,0],[X,54,6.5],.44,'#acb3cd',{texture:'shoreChrome'});bar([X,54,6.5],[62.5+side*2.4,54,9.3],.37,'#cbd0e5',{texture:'shoreChrome'});bar([X,54.15,0],[X,54.15,6.5],.08,side<0?'#f6a7dd':'#a5f0e2',{texture:'bridgeFilament',glow:.8});for(let j=0;j<4;j++)bar([X,54,5.0+j*.41],[X+side*(1.5+j*.37),54,5.8+j*.85],.18,['#b1e9e3','#efb1e0','#b6acfa'][j%3],{texture:'shoreGem'});}
    halo(62.5,54,10.1,3.1,{spin:0,thick:.12,col:'#e5e9fa',col2:'#c5b3fc'});tag(62.5,54,7.6,5.6,.55,'NACRE BRIDGE','#26243d','#d8f5ff','N',{glow:.8});
  }
  arch(505.5,54.95,69.05,1.3,7.0,6,'promenade-gate',14.2,3.55,7.15,2.5,true,'promenade-pier');
  arch(41.6,54.75,69.25,1.0,5.0,5,'promenade-cove',13.4,3.35,4.75,2.0,false,window.AngelUnified?'promenade-gate':undefined);

  // ---- 5. Nacre Plaza: medallion and the Angelmecha statue -------------------
  ringQ(bt,63,264,7.9,7.2,.03,COL.plum,1,56);ringQ(bt,63,264,7.1,5.3,.031,'#4b3580',1,56);
  for(let k=0;k<16;k++){const a0=k*TAU/16+.1,a1=a0+TAU/32;rayQ(bt,63,264,a0,a1,2.5,5.1,.032,k%2?COL.gold:COL.cyan);}
  ringQ(bt,63,264,5.2,3.0,.035,'#6a4a9c',1,48);discQ(bm,63,264,2.9,.037,'#ffd9ee',1,36);ringQ(bm,63,264,2.9,2.45,.039,'#ff9ed6',1,36);
  // plinth
  bx(61.0,65.0,262.0,266.0,0,.5,'#34245A');bx(61.4,64.6,262.4,265.6,.5,.93,'#4A3478');
  bx(61.3,64.7,262.3,265.7,.93,1.0,COL.gold);bt.top(61.45,64.55,262.45,265.55,1.004,'#6a4f9c');
  for(const [X,Y] of [[61.1,262.1],[64.9,262.1],[61.1,265.9],[64.9,265.9]])ball(X,Y,1.25,.26,.26,.26,COL.pearl,8,5,{glow:.75});
  const pearl='#F4ECF8',lilac='#B8A7F4';
  // legs (facing west, toward the boardwalk)
  for(const Y of [263.35,264.65]){
    bx(62.2,63.4,Y-.36,Y+.36,1.0,1.35,pearl);bx(62.55,63.3,Y-.32,Y+.32,1.35,3.3,pearl);ball(62.92,Y,3.34,.36,.4,.4,lilac,8,5);
    bx(62.5,63.5,Y-.42,Y+.42,3.5,5.0,'#EFE6F5');bx(62.42,62.58,Y-.2,Y+.2,3.7,4.8,COL.gold);
  }
  bx(62.1,63.6,262.8,265.2,4.95,5.6,'#EFE6F5');bx(62.04,63.66,262.74,265.26,5.48,5.68,COL.gold);
  bx(62.2,63.5,262.85,265.15,5.68,7.7,pearl);bx(62.02,62.24,263.25,264.75,6.3,7.5,lilac);
  ball(61.98,264,6.92,.34,.34,.34,'#ff9ed6',10,6,{glow:.85});  bx(62.12,63.58,262.78,265.22,7.62,7.86,COL.gold);
  ball(62.82,262.5,7.6,.62,.52,.62,COL.gold,10,6);ball(62.82,265.5,7.6,.62,.52,.62,COL.gold,10,6);
  // left arm down holding a pearl
  bx(62.52,63.12,261.7,262.3,6.0,7.45,pearl);bx(61.95,62.55,261.75,262.35,4.55,6.05,pearl);bx(61.75,62.28,261.8,262.32,4.15,4.6,lilac);
  ball(61.9,262.05,4.1,.42,.42,.42,COL.cyan,10,6,{glow:.8});
  // right arm raised, palm pearl forward
  bx(62.52,63.12,265.7,266.3,6.2,7.45,pearl);bx(61.15,62.7,265.68,266.24,6.55,7.12,pearl);bx(60.82,61.25,265.72,266.18,6.6,7.08,lilac);
  ball(60.95,265.95,7.36,.3,.3,.3,COL.cyan,10,6,{glow:.85});
  // neck, head, visor, cheek fins, crest
  cyl(62.92,264,7.86,8.22,.3,'#D9C8E8',8);
  bx(62.55,63.35,263.55,264.45,8.2,9.05,'#F6EEFA');bx(62.46,62.58,263.66,264.34,8.5,8.76,COL.cyan,{glow:.85});
  bx(62.6,63.3,263.4,263.56,8.34,8.92,COL.gold);bx(62.6,63.3,264.44,264.6,8.34,8.92,COL.gold);bx(62.62,63.28,263.88,264.12,9.04,9.5,COL.pink);
  // wings (two fans on the back)
  for(const s of [-1,1]){const rootY=264+s*.85;for(let k=0;k<6;k++){const el=(12+k*13.5)*PI/180,L=2.5+k*.44;bar([62.8,rootY,7.4],[63.0+.07*k,rootY+s*Math.cos(el)*L,7.4+Math.sin(el)*L],.17,['#fff6e2','#ffd36e','#ff9ed6'][k%3],{glow:.2});}}
  halo(62.38,264,9.35,1.75,{axis:'z',base:PI,tilt:0,spin:.5,thick:.14});
  // floating plaza pearls
  for(const [X,Y,h] of [[61.3,262.3,6.4],[61.3,265.7,6.8],[64.5,262.2,8.8],[64.5,265.8,9.2]])lantern(X,Y,h,.24,'#fff0f6',{amp:.1,rate:1.2});
  // plaza palms & benches
  for(const [X,Y] of [[55.6,257.6],[70.4,257.6],[55.6,270.4],[70.4,270.4]]){cyl(X,Y,0,1.0,.5,'#E8DDF2',10);cyl(X,Y,1.0,1.15,.58,COL.gold,10);xenoPlant(X,Y,1.1,1.05,X*3+Y);}
  for(const [xa,xb,ya,yb,back] of [[56.2,58.2,256.5,257.3,0],[66.6,68.6,270.7,271.5,1]]){bx(xa+.2,xa+.42,ya,yb,0,.45,'#E8DFF2');bx(xb-.42,xb-.2,ya,yb,0,.45,'#E8DFF2');bx(xa,xb,ya,yb,.45,.6,'#f7c4d9');bx(xa,xb,back?yb-.1:ya,back?yb:ya+.1,.6,1.06,COL.gold);}

  // ---- 6. Lido Beach: sand, Tidal Lido deck, Sunset Courts, Flow, Boost, lagoon
  const SY=[];for(let Y=36.74;Y<510.001;Y+=2.2)SY.push(Math.min(Y,510));
  for(let i=0;i<SY.length-1;i++){
    const y0=SY[i],y1=SY[i+1],c0=sandColor(y0/510),c1=sandColor(y1/510);
    bs.quad([shoreX(y1)+.45,y1,-.02,c1],[54.6,y1,-.02,'#fbe3a0'],[54.6,y0,-.02,'#fbe3a0'],[shoreX(y0)+.45,y0,-.02,c0]);
    bs.quad([shoreX(y1)-.2,y1,-.9,'#171423'],[shoreX(y1)+.45,y1,-.02,c1],[shoreX(y0)+.45,y0,-.02,c0],[shoreX(y0)-.2,y0,-.9,'#171423']);
    bt.quad([shoreX(y1)-.1,y1,.012,'#f7f0e6'],[shoreX(y1)+.75,y1,.012,'#f7f0e6'],[shoreX(y0)+.75,y0,.012,'#f7f0e6'],[shoreX(y0)-.1,y0,.012,'#f7f0e6']);
  }
  // Tidal Lido deck polygon
  let Lc=[0,0];for(const q of LIDO_POLY){Lc[0]+=q[0];Lc[1]+=q[1];}Lc=[Lc[0]/LIDO_POLY.length,Lc[1]/LIDO_POLY.length];
  const Ls=(q,k)=>[Lc[0]+(q[0]-Lc[0])*k,Lc[1]+(q[1]-Lc[1])*k];
  for(let i=0;i<LIDO_POLY.length;i++){
    const P=LIDO_POLY[i],Q=LIDO_POLY[(i+1)%LIDO_POLY.length];
    topPoly(bt,[P,Ls(P,.86),Ls(Q,.86),Q],.02,'#8FD0DD');
    topPoly(bt,[Ls(P,.935),Ls(P,.90),Ls(Q,.90),Ls(Q,.935)],.027,'#7FD6E6');
    bt.tri([Lc[0],Lc[1],.02,'#3A748A'],Ls(Q,.86).concat(.02,'#3A748A'),Ls(P,.86).concat(.02,'#3A748A'));
  }
  // Sunset Courts (3 multi-use courts, cyan hoops)
  for(const [x0,x1,y0,y1] of COURTS){
    bx(x0,x1,y0,y1,-.3,.06,'#D692AE',{glow:.05});
    for(let X=x0;X<x1;X+=2.4)bt.top(X,Math.min(X+1.2,x1),y0+.4,y1-.4,.068,'#E4A9C2');
    for(const X of [x0+.5,x1-.5])bt.top(X-.07,X+.07,y0+.4,y1-.4,.07,'#fff3df');
    for(const Y of [y0+.5,y1-.5])bt.top(x0+.4,x1-.4,Y-.07,Y+.07,.07,'#fff3df');
    bt.top((x0+x1)/2-.07,(x0+x1)/2+.07,y0+.5,y1-.5,.07,'#fff3df');
    for(const Y of [y0+.35,y1-.35]){const inw=Y<(y0+y1)/2?1:-1;cyl((x0+x1)/2,Y,0,2.5,.1,COL.cyan,8);bx((x0+x1)/2-.75,(x0+x1)/2+.75,Y-.06,Y+.06,2.6,3.45,'#FFE9F2');ball((x0+x1)/2,Y+inw*.6,2.62,.24,.06,.24,COL.pink,10,4,{glow:.8});}
  }
  // Flow Track (closed ribbon around the curling wave pools)
  ribbon(bm,FLOW,2.6,.031,'#8FF0FF',true);
  ribbon(bt,FLOW,3.2,.028,'#F3D8A4',true);
  for(const Q of FLOW)if(FLOW.indexOf(Q)%4===0)lantern(Q[0],Q[1],.42,.2,'#fff0f6',{amp:.05,rate:1.1});
  // Boost Run with 9 pads
  ribbon(bt,BOOST,2.8,.03,COL.gold,false);ribbon(bm,BOOST,2.1,.036,'#FF9ED6',false);
  for(const f of PAD_FRACS){
    const fi=clamp(f,0,1)*(BOOST.length-1),i0=Math.floor(fi),i1=Math.min(BOOST.length-1,i0+1),t=fi-i0;
    const X=BOOST[i0][0]+(BOOST[i1][0]-BOOST[i0][0])*t,Y=BOOST[i0][1]+(BOOST[i1][1]-BOOST[i0][1])*t;
    bx(X-2.5,X+2.5,Y-1.5,Y+1.5,.02,.05,COL.gold);bx(X-2.1,X+2.1,Y-1.15,Y+1.15,.05,.1,'#8FF0FF',{glow:.75});
    for(const s of [-1,1])bg.top(X+s*1.4-.2,X+s*1.4+.2,Y-1.0,Y+1.0,.105,'#fff0f6');
  }
  // Tide Lagoon: two pools, floating stage, halo
  ribbon(bt,POOL1_POLY,1.5,.032,'#F3D8A4',true);topPoly(bm,POOL1_POLY,.026,'#2F9CB8');
  ribbon(bt,POOL2_POLY,1.4,.032,'#F2A6B6',true);topPoly(bm,POOL2_POLY,.026,'#2F9CB8');
  ribbon(bt,POOL1_POLY,1.0,.034,'#F7E7C8',true);
  ringQ(bt,STAGE.x,STAGE.y,8.3,7.5,.04,'#F3D8A4',1,36);ringQ(bt,STAGE.x,STAGE.y,7.5,6.7,.04,'#F2A6B6',1,36);
  cyl(STAGE.x,STAGE.y,.04,.55,STAGE.r,'#F7C4D9',24);discQ(bt,STAGE.x,STAGE.y,STAGE.r-.08,.56,'#FFE9F2',1,28);ringQ(bt,STAGE.x,STAGE.y,STAGE.r-.1,STAGE.r-.75,.57,COL.gold,1,28);
  discQ(bt,STAGE.x,STAGE.y,2.6,.575,'#D9A9DA',1,24);
  halo(STAGE.x,STAGE.y,3.9,2.7,{axis:'y',spin:.35,tilt:.06,thick:.15});
  for(const a of [0,90,180,270]){const q=a*PI/180;lantern(STAGE.x+Math.cos(q)*4.2,STAGE.y+Math.sin(q)*4.2,2.4,.24,a%180?'#8ff0ff':'#ff9ed6',{amp:.1,rate:1.3});cyl(STAGE.x+Math.cos(q)*4.2,STAGE.y+Math.sin(q)*4.2,.55,2.2,.07,COL.gold,6);}
  // Xenoflora beds on the deck, patches on the beach
  XENO_BEDS.forEach((poly,i)=>{
    ribbon(bt,poly,.8,.05,i===1?'#7FE0C2':'#F3D8A4',true);topPoly(bt,poly,.04,'#2A5E5A');
    let k=0;for(const q of poly){if(k%2===0)xenoPlant(q[0],q[1],.06,.9,31+i*7+k);k++;}
    ribbon(bt,poly.concat([poly[0]]),.3,.058,'#22846C',false);
  });
  XENO_PATCHES.forEach(([X,Y,r],i)=>{
    ringQ(bt,X,Y,r,r-.5,.03,'#7FE0C2',1,28);ringQ(bt,X,Y,r-.5,r-.9,.03,'#22846C',1,28);
    for(let k=0;k<5;k++){const a=k*TAU/5+i;xenoPlant(X+Math.cos(a)*r*.45,Y+Math.sin(a)*r*.45,.02,1.05,91+i*13+k);}
  });
  // Kelp House (glasshouse shell) and Barrel Shell + Barrel Bowl
  const shellDome=(poly,cx2,cy2,pitch,rise,cols,postR,topGlow)=>{
    const N=poly.length;const ringPts=[];
    for(let i=0;i<N;i++){const q=poly[i];const a=Math.atan2(q[1]-cy2,q[0]-cx2);for(let k=0;k<pitch;k++){const t=k/pitch;ringPts.push([cx2+(q[0]-cx2)*(1-.1*Math.sin(t*PI)),cy2+(q[1]-cy2)*(1-.1*Math.sin(t*PI)),rise*Math.sin(t*PI*.62),t,i]);}}
    ringPts.sort((a,b)=>a[4]-b[4]);
    for(let i=0;i<ringPts.length;i++){
      const A=ringPts[i],B=ringPts[(i+1)%ringPts.length];if(Math.abs(A[4]-B[4])>1e-6)continue;
      bar([A[0],A[1],A[2]],[B[0],B[1],B[2]],postR,cols[Math.round(A[4]*pitch)%cols.length],{glow:.2});
    }
    const apex=[cx2,cy2,rise];ball(apex[0],apex[1],apex[2]+.3,.5,.4,.5,topGlow,10,6,{glow:.7});
    for(let i=0;i<N;i++){const q=poly[i];for(const t of [.33,.66]){const k=t;const x=cx2+(q[0]-cx2)*(1-.1*Math.sin(k*PI)),y=cy2+(q[1]-cy2)*(1-.1*Math.sin(k*PI));bar([x,y,rise*Math.sin(k*PI*.62)],[apex[0],apex[1],apex[2]],postR*.6,cols[i%cols.length],{glow:.15});}}
    return ringPts;
  };
  let Kc=[0,0];for(const q of KELP_POLY){Kc[0]+=q[0];Kc[1]+=q[1];}Kc=[Kc[0]/KELP_POLY.length,Kc[1]/KELP_POLY.length];
  topPoly(bt,KELP_POLY,.035,'#1E4F58');ribbon(bt,KELP_POLY,.9,.045,'#22846C',true);
  for(const [X,Y] of [[-20,306],[-12,303.5],[-2,304],[4,310],[4,320],[0,329],[-10,331.5],[-19,327]]){cyl(X,Y,0,1.0,.3,'#BFEFF5',8,{glow:.35});}
  shellDome(KELP_POLY,Kc[0],Kc[1],5,8.4,['#7FE0C2','#BFEFF5','#22846C','#8FF0FF'],.13,'#FF9ED6');
  for(let k=0;k<6;k++){const q=KELP_POLY[Math.floor(k*KELP_POLY.length/6)];xenoPlant(q[0],q[1],.06,.8,200+k);}
  let Bc=[0,0];for(const q of BARREL_POLY){Bc[0]+=q[0];Bc[1]+=q[1];}Bc=[Bc[0]/BARREL_POLY.length,Bc[1]/BARREL_POLY.length];
  ribbon(bt,BARREL_POLY,1.3,.04,'#F3D8A4',true);ribbon(bt,BARREL_POLY.concat([BARREL_POLY[0]]),.5,.045,'#8FF0FF',false);
  for(const [X,Y] of [[10,309.5],[15,305.8],[21,306],[26,311.5],[26,321],[22.5,328],[16.5,330],[11,326.5]]){cyl(X,Y,0,1.2,.3,'#F3D8A4',8,{glow:.2});}
  shellDome(BARREL_POLY,Bc[0],Bc[1],5,8.8,['#F3D8A4','#F2A6B6','#BFEFF5','#F7C4D9'],.13,'#8FF0FF');
  discQ(bm,BOWL.x,BOWL.y,5.6,.035,'#1D6F8C',.885,36);
  for(let k=0;k<4;k++){const a=k*TAU/4+.4;const X=BOWL.x+Math.cos(a)*BOWL.rx*.62,Y=BOWL.y+Math.sin(a)*BOWL.rz*.62;xenoPlant(X,Y,.05,.7,300+k);}
  // Tidegate fan
  for(const ang of TIDEGATE.angs){
    const q=ang*PI/180,ux=Math.cos(q),uy=Math.sin(q);
    const P=(r,h)=>[TIDEGATE.x+ux*r,TIDEGATE.y+uy*r,h];
    bar(P(4,.1),P(TIDEGATE.r,TIDEGATE.h),.26,'#BFEFF5',{glow:.3});
    for(let k=0;k<=6;k++){const r=4+(TIDEGATE.r-4)*k/6,h=TIDEGATE.h*(1-k/6)+.1;bar(P(r,0),P(r,h),.15,'#DDF7FA',{glow:.2});}
    for(const t of [.3,.55,.8]){bar(P(4+(TIDEGATE.r-4)*t-.3,TIDEGATE.h*(1-t)+.1),P(4+(TIDEGATE.r-4)*t+.3,TIDEGATE.h*(1-t)+.1),.12,COL.gold,{glow:.25});}
    const r0=4+((ang/17)%1)*4;for(let k=0;k<3;k++){const r=r0+k*4.6;if(r<TIDEGATE.r-1){const pin=lantern(ux*r+TIDEGATE.x,uy*r+TIDEGATE.y,TIDEGATE.h*(1-(r-4)/(TIDEGATE.r-4))+1.0,.22,k%2?'#8ff0ff':'#ff9ed6',{bob:true,amp:.06});}}}
  cyl(TIDEGATE.x,TIDEGATE.y,0,6.6,2.3,'#2E8F9E',14);cyl(TIDEGATE.x,TIDEGATE.y,6.6,7.3,2.6,COL.gold,14);ball(TIDEGATE.x,TIDEGATE.y,7.9,.7,.6,.7,COL.pearl,10,6,{glow:.75});
  // Observation deck, sight lines, two small piers, beach palms and the Lido board
  bx(44,54,462,498,-.35,0,COL.board,{texture:'wood',repeat:[5,17]});
  for(let Y=462.6;Y<=497.5;Y+=3.1){bt.post(44.6,Y,.14,.14,0,1.05,COL.gold);}
  for(let X=45.2;X<=53.7;X+=2.5){bt.post(X,462.6,.14,.14,0,1.05,COL.gold);bt.post(X,497.4,.14,.14,0,1.05,COL.gold);}
  bar([44.6,462.6,1.05],[44.6,497.4,1.05],.13,COL.gold);bar([44.6,462.6,1.05],[53.9,462.6,1.05],.13,COL.gold);bar([44.6,497.4,1.05],[53.9,497.4,1.05],.13,COL.gold);
  bar([44.6,462.6,.55],[44.6,497.4,.55],.07,'#d9a9da');bar([44.6,462.6,.55],[53.9,462.6,.55],.07,'#d9a9da');bar([44.6,497.4,.55],[53.9,497.4,.55],.07,'#d9a9da');
  for(const Y of [470,478,486,494])bt.post(44.6,Y,.2,.2,0,1.28,COL.pearl);
  cyl(45.3,480,0,1.1,.11,'#E8DFF2',8);ball(45.3,480,1.3,.24,.2,.24,COL.gold,8,5);
  for(const Y of [464.4,495.6]){bx(52.3,53.2,Y-1.8,Y+1.8,0,.42,'#E8DFF2');bx(52.3,53.2,Y-1.8,Y+1.8,.42,.56,'#f7c4d9');bx(52.2,52.32,Y-1.8,Y+1.8,.56,1.04,COL.gold);}
  for(const tgt of [[35,362],[BOWL.x,BOWL.y],[STAGE.x,STAGE.y]])ribbon(bt,[[44.4,476],tgt],.32,.028,COL.gold,false);
  const pier=(Xc,Y0,len,w,seed)=>{
    bx(Xc-w/2,Xc+w/2,Y0,Y0+len,-.45,.14,COL.board,{texture:'wood',repeat:[2,Math.max(2,Math.round(len/3))]});
    for(let s=0;s<=Math.floor(len/4);s++){const Y=Y0+.6+s*4;for(const sx of [-1,1])cyl(Xc+sx*(w/2-.25),Y,-1.1,.16,.17,'#4a3564',6);}
    for(const sx of [-1,1]){bar([Xc+sx*(w/2-.1),Y0+.4,.98],[Xc+sx*(w/2-.1),Y0+len-.4,.98],.11,COL.gold);for(let s=0;s<=Math.floor(len/3.6);s++){const Y=Y0+.4+s*(len-.8)/Math.max(1,Math.floor(len/3.6));bt.post(Xc+sx*(w/2-.1),Y,.1,.1,.14,.98,'#f3ecfa');}}
    for(let s=0;s<3;s++){const Y=Y0+len*(0.3+s*0.24);ball(Xc+Math.sin(seed+s)*.6,Y,.4,.3,.26,.3,['#f3d8a4','#f2a6b6','#7fe0c2'][s%3],8,5,{glow:.25});}
  };
  pier(-10,487,14,4.2,1);pier(20,486,12,3.8,2);
  palm(50.6,306,0,9.2,2);palm(49.2,416,0,8.6,4);palm(42.2,318.5,0,7.4,6);palm(46.6,300,0,8.0,8);
  for(const Y of [296.6,304.4]){const X=43.9;cyl(X,Y,0,4.5,.12,'#E8DFF2',8);}
  bx(43.8,44.2,296.2,304.8,2.9,5.6,'#241736');bx(43.72,43.82,296.1,304.9,5.6,5.82,COL.gold);bx(43.72,43.82,296.1,304.9,2.68,2.9,COL.gold);
  art('promenade-lido',44.22,300.5,4.25,8.8,2.2,'E',{glow:.55});

  // ---- 7. Grand Stair (80 risers, 40 m run, two landings) and stair-head overlook
  {
    const Ylo=584.15,Yhi=600.35;
    for(const f of STAIR.flights){
      if(f.risers>0){
        const tread=(f.x1-f.x0)/f.risers,rise=(f.h1-f.h0)/f.risers;
        for(let k=1;k<=f.risers;k++){
          const Xa=f.x0+(k-1)*tread,Xb=f.x0+k*tread,top=f.h0+k*rise;
          bt.wallX(Xa,Ylo,Yhi,top-rise,top,(k%2)?'#E9D9F2':'#DCC8EA',-1);
          bt.top(Xa,Xb,Ylo,Yhi,top,(k%2)?'#E9D9F2':'#DCC8EA');
          bg.top(Xa,Xa+.055,Ylo,Yhi,top+.004,COL.gold);
        }
      }else{
        bx(f.x0+.02,f.x1-.02,584.05,600.45,f.h0-.42,f.h0,'#E4D2EE',{texture:'pavers',repeat:[3,14]});
        bt.top(f.x0+.3,f.x1-.3,Ylo+.2,Ylo+.9,f.h0+.004,COL.gold);bt.top(f.x0+.3,f.x1-.3,Yhi-.9,Yhi-.2,f.h0+.004,COL.gold);
      }
    }
    // sides: stringer walls, posts and gold handrails
    for(const Y of [584.0,600.5]){
      for(const f of STAIR.flights){
        bar([f.x0,Y,f.h0+.95],[f.x1,Y,f.h1+.95],.15,COL.gold);
        bar([f.x0,Y,f.h0+.5],[f.x1,Y,f.h1+.5],.08,'#d9a9da');
        const n=Math.max(1,Math.round((f.x1-f.x0)/2.1));
        for(let k=0;k<=n;k++){if(f.risers===0&&(k===0||k===n))continue;const X=f.x0+(f.x1-f.x0)*k/n,h=stairH(X);bt.post(X,Y,.16,.16,h,h+.95,'#F3ECFA');bt.top(X-.1,X+.1,Y-.1,Y+.1,h+.97,COL.gold);}
      }
      for(const [X,h] of [[STAIR.x0-.06,0],[STAIR.x1,16]]){
        bx(X-.24,X+.24,Y-.24,Y+.24,h,h+1.4,COL.gold);ball(X,Y,h+1.65,.3,.3,.3,COL.pearl,10,6,{glow:.75});
      }
      // overlook balustrade along the stair head (X 147.34..170)
      for(let k=0;k<=10;k++){const X=147.34+(169.85-147.34)*k/10;bt.post(X,Y,.18,.18,16,16.95,'#F3ECFA');}
      bar([147.34,Y,16.95],[170,Y,16.95],.16,COL.gold);bar([147.34,Y,16.45],[170,Y,16.45],.08,'#d9a9da');
    }
    bar([169.85,584.0,16.95],[169.85,600.5,16.95],.16,COL.gold);bar([169.85,584.0,16.45],[169.85,600.5,16.45],.08,'#d9a9da');
    for(let k=0;k<=6;k++)bt.post(169.85,584.0+(600.5-584.0)*k/6,.18,.18,16,16.95,'#F3ECFA');
    // overlook slab and inlays
    bx(HEAD.x0,HEAD.x1,HEAD.y0,HEAD.y1,15.62,16,'#8A669A',{texture:'pavers',repeat:[7,5]});
    bt.top(HEAD.x0,HEAD.x1,HEAD.y0+.25,HEAD.y0+.75,16.014,COL.gold);bt.top(HEAD.x0,HEAD.x1,HEAD.y1-.75,HEAD.y1-.25,16.014,COL.gold);
    bt.top(HEAD.x0+.4,HEAD.x0+.85,HEAD.y0,HEAD.y1,16.014,COL.gold);bt.top(HEAD.x1-1.1,HEAD.x1-.65,HEAD.y0,HEAD.y1,16.014,COL.gold);
    ringQ(bt,158.6,592.24,5.3,4.8,16.02,COL.gold,1,52);discQ(bt,158.6,592.24,4.8,16.021,'#3B2A70',1,48);ringQ(bt,158.6,592.24,3.3,3.0,16.024,'#7FE0C2',1,40);
    for(let k=0;k<12;k++){const a0=k*TAU/12+.12,a1=a0+TAU/24;rayQ(bt,158.6,592.24,a0,a1,1.6,2.95,16.023,k%2?COL.gold:COL.cyan);}
    discQ(bm,158.6,592.24,1.55,16.026,'#FFE4F1',1,32);ringQ(bm,158.6,592.24,1.55,1.2,16.028,'#FF9ED6',1,32);
    for(const [X,Y] of [[150.2,586.6],[150.2,597.9],[166.6,586.6],[166.6,597.9]]){cyl(X,Y,16,17.4,.1,'#E8DFF2',8);ball(X,Y,17.55,.28,.28,.28,COL.pearl,8,5,{glow:.8});}
    for(const Y of [587.4,597.1]){const X=165.75;cyl(X,Y,16,17.3,.14,'#E8DFF2',8);}
    bx(165.25,165.62,587.0,597.48,17.15,19.85,'#241736');bx(165.18,165.7,586.9,597.58,19.85,20.1,COL.gold);bx(165.18,165.7,586.9,597.58,16.9,17.15,COL.gold);
    art('promenade-lido-mile',165.16,592.24,18.5,10.4,2.6,'W',{glow:.5});
    for(const Y of [587.2,597.3])bx(165.3,165.6,Y-.18,Y+.18,16,17.15,'#241736');
    // threshold guardian statues at the stair foot
    for(const Y of [581.0,603.6]){
      bx(107.65,109.15,Y-.75,Y+.75,0,.55,'#34245A');bx(107.8,109.0,Y-.6,Y+.6,.55,.92,'#4A3478');bx(107.72,107.82,Y-.66,Y+.66,.9,1.02,COL.gold);
      cyl(108.4,Y,.92,2.75,.48,'#F4ECF8',10);bx(108.0,108.8,Y-.36,Y+.36,2.6,3.3,'#F4ECF8');ball(107.96,Y,3.0,.14,.14,.14,COL.cyan,8,5,{glow:.85});
      bx(108.5,109.1,Y-.3,Y+.3,2.75,3.25,'#fff6e2');
      ball(108.4,Y,3.62,.3,.32,.3,'#F6EEFA',10,6);bx(108.08,108.16,Y-.2,Y+.2,3.58,3.72,COL.cyan,{glow:.85});
      for(const s of [-1,1])for(let k=0;k<3;k++){const a=.25+k*.42;bar([108.45,Y+s*.3,3.1],[108.45,Y+s*(.3+Math.cos(a)*(1.1+k*.2)),3.1+Math.sin(a)*(1.1+k*.2)],.12,['#fff6e2','#ffd36e','#ff9ed6'][k%3],{glow:.2});}
      halo(108.15,Y,3.95,1.0,{axis:'z',base:PI,tilt:0,spin:.6,thick:.11,pearls:3,pearlR:.13});
    }
  }

  // ---- 8. East Extension ground and East Court (six plots) -------------------
  bx(EXT.x0,EXT.x1,EXT.y0,EXT.y1,-.9,0,'#5A4380',{texture:'pavers',repeat:[26,40]});
  const pastel=['#c9a9e0','#b9d6ea','#e6c4de','#c4e4d6'];
  for(let k=0,X=107.34+12;X<170;X+=12,k++)bt.top(X-.12,X+.12,518.9,611.8,.012,pastel[k%4]);
  for(let k=0,Y=518.635+12;Y<612;Y+=12,k++)bt.top(107.6,169.8,Y-.12,Y+.12,.012,pastel[k%4]);
  COURT_PLOTS.forEach(([X0,X1,Y0,Y1],i)=>{
    bx(X0,X1,Y0,Y1,0,.06,'#6A4F96');bx(X0+.7,X1-.7,Y0+.7,Y1-.7,.06,.068,'#71559E');
    dashRect(bt,X0+.25,X1-.25,Y0+.25,Y1-.25,.074,1.5,1.0,.22,COL.gold);
    for(const [cx2,cy2] of [[X0+.3,Y0+.3],[X1-.3,Y0+.3],[X0+.3,Y1-.3],[X1-.3,Y1-.3]])ball(cx2,cy2,.34,.24,.24,.24,COL.pearl,8,5,{glow:.6});
    const Xc=(X0+X1)/2,Ys=Y1<549?548.9:577.9;
    cyl(Xc,Ys,0,2.05,.09,'#E8DFF2',8);bx(Xc-.08,Xc+.08,Ys-.55,Ys+.55,2.02,2.42,'#241736');
    tag(Xc,Ys-.06,2.22,2.3,.46,'PLOT '+(i+1)+' · 17 × 26 m','#241736','#fff3df','W');tag(Xc,Ys+.06,2.22,2.3,.46,'PLOT '+(i+1)+' · 17 × 26 m','#241736','#fff3df','E');
  });
  // East Court board at the court entry ring
  for(const Y of [545.0,553.0]){bx(111.3,111.6,Y-.13,Y+.13,0,6.4,'#F3ECFA');bx(111.24,111.66,Y-.2,Y+.2,6.4,6.6,COL.gold);ball(111.45,Y,6.85,.26,.26,.26,COL.pearl,8,5,{glow:.7});}
  bx(111.28,111.62,544.2,553.8,3.0,6.4,'#241736');bx(111.2,111.7,544.1,553.9,6.4,6.62,COL.gold);bx(111.2,111.7,544.1,553.9,2.78,3.0,COL.gold);
  art('promenade-east-court',111.26,549.0,4.7,9.2,2.3,'W',{glow:.5});art('promenade-east-court',111.64,549.0,4.7,9.2,2.3,'E',{glow:.5});
  // columns, capitals, edge piles
  for(const [X,Y] of COLUMNS){bt.prism(X,Y,.62,-1.4,15.1,'#CDB8E0',10);bt.prism(X,Y,.76,15.1,15.4,COL.gold,10);bt.prism(X,Y,.72,15.4,15.62,'#E8DFF2',10);}
  for(let Y=44;Y<610;Y+=12){bt.prism(110,Y,.4,-1.4,15.6,'#B9A6D2',8);bt.prism(170,Y,.4,-1.4,15.6,'#B9A6D2',8);}
  // side and end balustrades at grade
  for(const Y of [518.635,612.085]){
    for(let X=108.2;X<170;X+=6.2)bt.post(X,Y,.2,.2,0,1.95,'#8D6FB0');
    bar([107.34,Y,1.95],[170,Y,1.95],.16,COL.gold);bar([107.34,Y,1.05],[170,Y,1.05],.08,'#d9a9da');
  }
  for(let Y=521.2;Y<612;Y+=6.2)bt.post(170,Y,.2,.2,0,1.95,'#8D6FB0');
  bar([170,518.635,1.95],[170,612.085,1.95],.16,COL.gold);bar([170,518.635,1.05],[170,612.085,1.05],.08,'#d9a9da');
  // East Court planters with alien plants
  for(const [X,Y] of [[133,549],[150,549]]){bx(X-.8,X+.8,Y-.8,Y+.8,0,.72,'#E8DFF2');bt.top(X-.85,X+.85,Y-.85,Y+.85,.73,COL.gold);xenoPlant(X,Y,.74,1.0,X*5+Y);}
  for(const [X,Y] of [[115,521.4],[164.8,521.8]]){bx(X-.8,X+.8,Y-.8,Y+.8,0,.72,'#E8DFF2');bt.top(X-.85,X+.85,Y-.85,Y+.85,.73,COL.gold);xenoPlant(X,Y,.74,.9,X*3+Y);}

  // ---- 9. first-floor plate: slabs, edges, city, terraces --------------------
  const slabOpt={texture:'pavers',repeat:[28,220]};
  bx(110,170,36.74,583.84,15.62,16,'#6B4F8F',slabOpt);
  bx(110,170,600.64,612.085,15.62,16,'#6B4F8F',{texture:'pavers',repeat:[28,6]});
  bt.top(110.15,113.95,37.0,381.8,16.012,'#9273B4');
  bt.top(114.0,169.0,37.0,381.8,16.012,'#57407A');
  bt.top(110.15,169.85,382.05,518.4,16.012,'#8E6EAE');
  bt.top(110.15,169.85,518.85,611.9,16.012,'#7B5BA2');
  bt.top(110.15,169.85,600.8,611.9,16.014,'#6F539A');
  for(let X=122;X<170;X+=12)bt.top(X-.1,X+.1,37.1,611.8,16.017,'#C9B0E6');
  for(let Y=48.74;Y<611;Y+=12)bt.top(110.2,169.8,Y-.1,Y+.1,16.017,'#C9B0E6');
  // plate balustrades (west, east, north, stair well)
  const plateRail=(A,B,base)=>{
    const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.round(L/6.2));
    for(let k=0;k<=n;k++){const t=k/n;bt.post(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,.2,.2,base,base+1.95,'#8D6FB0');bt.top(A[0]+(B[0]-A[0])*t-.14,A[0]+(B[0]-A[0])*t+.14,A[1]+(B[1]-A[1])*t-.14,A[1]+(B[1]-A[1])*t+.14,base+1.98,COL.gold);}
    bar([A[0],A[1],base+1.95],[B[0],B[1],base+1.95],.16,COL.gold);bar([A[0],A[1],base+1.05],[B[0],B[1],base+1.05],.08,'#d9a9da');
  };
  plateRail([110.12,37.0],[110.12,612.0],16);plateRail([169.88,37.0],[169.88,583.84],16);plateRail([169.88,600.64],[169.88,611.6],16);
  plateRail([110.12,37.0],[169.88,37.0],16);
  plateRail([110.12,583.96],[147.25,583.96],16);plateRail([110.12,600.52],[147.25,600.52],16);
  // East Gallery seams and benches
  bt.top(113.9,114.1,37.2,381.7,16.02,'#F3C86B');bt.top(110.4,110.6,37.2,381.7,16.02,'#F3C86B');
  for(const Y of [100,180,260,340]){bx(111.0,111.4,Y-1.8,Y+1.8,16,16.42,'#E8DFF2');bx(111.0,112.3,Y-1.8,Y+1.8,16.42,16.56,'#f7c4d9');}
  // Lido Mile city blocks (stylised massing, lit windows, neon)
  {
    let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    const cols=['#f7c4d9','#fbe3a0','#a6dfcb','#b8baf4','#d9a9da','#a6e0de','#f3d8a4','#ffb8c9'];
    const roofs=['#EADCF2','#FFE6F0','#DDF3EA','#E4E2FA'];
    for(let row=0;row<10;row++){
      const Yr=40+row*34.2,Ye=Yr+29.6;
      for(let side=0;side<2;side++){
        const Xa=side?145.2:116.0,Xb=side?167.2:138.8,mid=Yr+9+rnd()*11;
        for(const [ya,yb] of [[Yr,mid-1.2],[mid+1.2,Ye]]){
          const ins=1.3+rnd()*1.5,xa=Xa+ins,xb=Xb-ins,h=3.6+Math.floor(rnd()*4)*2.4+rnd()*1.3;
          const col=cols[Math.floor(rnd()*cols.length)],roof=roofs[Math.floor(rnd()*roofs.length)];
          bx(xa,xb,ya,yb,16,16+h,col,{glow:.05});
          bx(xa-.3,xb+.3,ya-.3,yb+.3,16+h,16+h+.36,roof,{glow:.04});
          bg.top(xa-.34,xb+.34,ya-.34,yb-.34,16+h+.38,'#fff0f6');
          // lit windows on the west wall (facing the gallery) and the alley walls
          const floors=Math.max(1,Math.floor((h-1.2)/2.6));
          for(let f=0;f<floors;f++){const h0=16+1.4+f*2.6,h1=h0+1.05;for(let Y=ya+1.3;Y<yb-1.1;Y+=2.5){if(rnd()<.72)bg.wallX(xa-.05,Y,Y+1.15,h0,h1,rnd()<.3?'#fff3df':'#ffd36e',-1);}}
          for(let f=0;f<floors;f++){const h0=16+1.4+f*2.6,h1=h0+1.05;for(let X=xa+1.3;X<xb-1.1;X+=2.6){if(rnd()<.6)bg.wallY(ya-.05,X,X+1.15,h0,h1,'#ffc48a',-1);if(rnd()<.6)bg.wallY(yb+.05,X,X+1.15,h0,h1,'#ffc48a',1);}}
          // awning on the west wall of the nearest row
          if(side===0)bg.wallX(xa-.08,ya+.6,yb-.6,16+2.3,16+2.8,cols[Math.floor(rnd()*cols.length)],-1);
          // roof furniture
          if(rnd()<.55){const rx2=xa+1.5+rnd()*(xb-xa-4),ry=ya+1.5+rnd()*(yb-ya-4);bx(rx2,rx2+1.6,ry,ry+1.6,16+h+.36,16+h+1.5,'#D9C8E8');}
          if(rnd()<.4){const rx2=xa+1+rnd()*(xb-xa-2),ry=ya+1+rnd()*(yb-ya-2);bar([rx2,ry,16+h+.36],[rx2,ry,16+h+3.0],.09,COL.gold);ball(rx2,ry,16+h+3.1,.22,.22,.22,COL.pink,8,5,{glow:.8});}
        }
      }
    }
    // blade signs along the gallery edge
    const signs=[['PEARL RADIO','#241736','#8ff0ff'],['NOODLES','#f7c4d9','#221636'],['ARCADE','#241736','#ffd36e'],['TIDE TV','#8DF1CF','#221636'],['SWIM · 24H','#241736','#ff9ed6'],['HALO REPAIR','#b8baf4','#221636'],['REEF FM 88.4','#241736','#8dffcf'],['BAO & PEARL','#fbe3a0','#221636']];
    signs.forEach(([txt,bgc,fg],k)=>{const Y=78+k*37;bx(114.0,114.4,Y-1.9,Y+1.9,19.1,20.3,'#241736');tag(113.98,Y,19.7,3.8,.95,txt,bgc,fg,'W',{glow:.45});});
    for(const Y of [72,300]){for(const dy of [-5.6,5.6])bx(114.34,114.62,Y+dy-.14,Y+dy+.14,16,29.4,'#E8DFF2');bx(114.3,114.62,Y-6.0,Y+6.0,16,24.9,'#241736');bx(114.26,114.66,Y-6.1,Y+6.1,24.9,25.15,COL.gold);}
    bx(114.3,114.62,66.0,78.0,24.9,28.0,'#241736');art('promenade-lido-mile',114.24,72,26.4,11.6,2.9,'W',{glow:.6});
    bx(114.3,114.62,294.0,306.0,25.5,28.6,'#241736');art('promenade-lido-mile',114.24,300,27.0,11.6,2.9,'W',{glow:.6});
  }
  // South Terrace: sun stripes, loungers, palms, pool
  for(let k=0;k<6;k++)bt.top(112,168,384+k*11,385.6+k*11,16.014,k%2?'#e9c9dd':'#f7e2c8');
  const lounger=(X,Y,base)=>{bx(X,X+1.95,Y,Y+.78,base+.28,base+.4,'#fbe3a0');bx(X+1.55,X+1.95,Y,Y+.78,base+.4,base+.86,'#f7c4d9');for(const dx of [.15,1.7])bx(X+dx-.06,X+dx+.06,Y+.05,Y+.73,base,base+.28,COL.gold);};
  for(const X of [121.5,126.5,131.5,136.5,141.5,146.5])lounger(X,497.5,16);
  for(const X of [123,138])lounger(X,505.5,16);
  for(const [X,Y] of [[117,394],[162,398],[158,506],[118,507]])palm(X,Y,16,11.2,X+Y);
  // communal pool
  bx(120,148,452,452.75,16,16.32,'#F0E8D6');bx(120,148,489.25,490,16,16.32,'#F0E8D6');bx(120,120.75,452.75,489.25,16,16.32,'#F0E8D6');bx(147.25,148,452.75,489.25,16,16.32,'#F0E8D6');
  bt.top(120,148,452,452.75,16.33,COL.gold);bt.top(120,148,489.25,490,16.33,COL.gold);bt.top(120,120.75,452.75,489.25,16.33,COL.gold);bt.top(147.25,148,452.75,489.25,16.33,COL.gold);
  bx(120.75,147.25,452.75,489.25,16.02,16.16,'#6FC7D6',{texture:'water',repeat:[10,14],glow:.4});
  for(let k=0;k<3;k++)bx(120.8+k*.5,121.3+k*.55,453.2+k*.5,457.5+k*.5,16.16+(2-k)*.05,16.22+(2-k)*.05,'#A6DFCB');
  for(const [X,Y,r,col] of [[127,459.5,.55,'#ff9ed6'],[138.5,470,.62,'#fbe3a0'],[143,481,.5,'#a6dfcb']])lantern(X,Y,16.24,r,col,{amp:.04,rate:1.2,bob:false,glow:.7});
  for(const X of [132,133.1])bar([X,452.3,16.3],[X,452.3,17.2],.07,COL.gold);
  for(const Y of [468.4,473.6]){cyl(149.7,Y,16,18.1,.1,'#E8DFF2',8);}
  bx(149.55,149.85,467.8,474.2,17.6,18.6,'#241736');art('promenade-lido-mile',149.53,471,18.1,6.0,1.5,'W',{glow:.4});
  for(let k=0;k<4;k++){const X=122+k*7.4;lantern(X,451.2,17.0,.26,k%2?'#8ff0ff':'#ff9ed6',{amp:.08,rate:1.3});bar([X,451.2,16.32],[X,451.2,16.75],.06,COL.gold);}
  // Nacre East Terrace: medallion, 8 ring lamps, benches, palms, 2 pavilion plots
  const tc=[136,546];
  ringQ(bt,tc[0],tc[1],11.2,10.7,16.022,COL.gold,1,72);discQ(bt,tc[0],tc[1],10.7,16.023,'#3B2A70',1,64);
  for(let k=0;k<16;k++){const a0=k*TAU/16+.14,a1=a0+TAU/30;rayQ(bt,tc[0],tc[1],a0,a1,8.0,10.4,16.025,k%2?COL.gold:COL.cyan);}
  ringQ(bt,tc[0],tc[1],8.0,7.6,16.026,COL.gold,1,56);discQ(bt,tc[0],tc[1],7.6,16.027,'#5A3F96',1,52);ringQ(bt,tc[0],tc[1],5.4,5.1,16.029,'#F7C4D9',1,44);
  discQ(bt,tc[0],tc[1],5.1,16.03,'#7A56B8',1,40);ringQ(bm,tc[0],tc[1],2.7,2.2,16.033,'#FF9ED6',1,36);discQ(bm,tc[0],tc[1],2.2,16.034,'#FFE4F1',1,32);
  ringQ(bt,tc[0],tc[1],1.05,.75,16.036,COL.gold,1,24);discQ(bt,tc[0],tc[1],.75,16.037,'#F7C4D9',1,20);
  for(let j=0;j<TERRACE.lamps;j++){
    const a=j*TAU/TERRACE.lamps+TERRACE.lampA,X=tc[0]+Math.cos(a)*TERRACE.lampR,Y=tc[1]+Math.sin(a)*TERRACE.lampR;
    cyl(X,Y,16,20.4,.12,'#E8DFF2',8);cyl(X,Y,20.4,20.7,.24,COL.gold,8);
    bx(X-2.3,X+2.3,Y-.08,Y+.08,20.4,20.56,COL.gold);
    lantern(X,Y,21.0,.3,'#fff0f6',{amp:.05,rate:1.5});
    for(const s of [-1,1]){const py=Y+s*2.05;bar([X,py,20.48],[X,py,20.72],.05,COL.gold);lantern(X,py,20.58,.2,s<0?'#8ff0ff':'#ff9ed6',{amp:.08,rate:1.3});}
  }
  for(const [X,Y] of TERRACE.benches){bx(X-1.8,X-1.55,Y-.36,Y+.36,16,16.42,'#E8DFF2');bx(X+1.55,X+1.8,Y-.36,Y+.36,16,16.42,'#E8DFF2');bx(X-1.8,X+1.8,Y-.36,Y+.36,16.42,16.56,'#f7c4d9');bx(X-1.8,X+1.8,Y+.28,Y+.4,16.56,17.0,COL.gold);}
  for(const [X,Y] of TERRACE.palms)palm(X,Y,16,11.4,X*2+Y);
  PAVILION_PLOTS.forEach(([X0,X1,Y0,Y1],i)=>{
    bx(X0,X1,Y0,Y1,16,16.07,'#8F6FB4');dashRect(bt,X0+.5,X1-.5,Y0+.5,Y1-.5,16.078,1.4,1.0,.24,COL.gold);
    for(const [cx2,cy2] of [[X0+.4,Y0+.4],[X1-.4,Y0+.4],[X0+.4,Y1-.4],[X1-.4,Y1-.4]])ball(cx2,cy2,16.36,.26,.26,.26,COL.pearl,8,5,{glow:.6});
    const Ym=(Y0+Y1)/2;cyl(151.15,Ym,16,18.1,.1,'#E8DFF2',8);bx(151.08,151.22,Ym-2.2,Ym+2.2,17.55,18.45,'#241736');
    tag(151.05,Ym-.05,18.0,4.2,.8,'PAVILION PLOT '+(i+1)+' · 16 × 23 m','#241736','#fff3df','W');tag(151.25,Ym+.05,18.0,4.2,.8,'PAVILION PLOT '+(i+1)+' · 16 × 23 m','#241736','#fff3df','E');
  });
  // South Gallery
  for(const X of [124,156]){bx(X-1.8,X-1.55,606.1,606.9,16,16.42,'#E8DFF2');bx(X+1.55,X+1.8,606.1,606.9,16,16.42,'#E8DFF2');bx(X-1.8,X+1.8,606.1,606.9,16.42,16.56,'#b8a7f4');bx(X-1.8,X+1.8,606.0,605.9,16.56,17.0,COL.gold);}
  cyl(140,606.2,16,17.9,.1,'#E8DFF2',8);bx(138.9,141.1,606.12,606.28,17.35,18.25,'#241736');
  tag(140,606.1,17.8,4.6,.86,'SOUTH GALLERY · 11.4 m','#241736','#fff3df','S');
  for(const [X,Y] of [[116,608.6],[164,608.6],[148,604.6]]){cyl(X,Y,16,16.75,.55,'#E8DFF2',10);xenoPlant(X,Y,16.76,.85,X*7+Y);}

  // ---- flush batched meshes -------------------------------------------------
  const flush=[bt.flush(0),bm.flush(.4),bg.flush(.85),bs.flush(0)];

  const animate=(t,still)=>{
    if(still||t==null)t=0;
    for(const h of dyn.halos){
      if(h.axis==='y'){h.g.r[0]=h.tilt;h.g.r[1]=h.base+t*h.spin;h.s.r[1]=still?0:-t*(h.spin*1.7+.35);}
      else{h.g.r[0]=h.tilt;h.g.r[1]=h.base;h.s.r[2]=still?0:t*h.spin;}
    }
    for(const l of dyn.lanterns)if(l.g.p)l.g.p[1]=l.baseY+(still?0:Math.sin(t*l.rate+l.phase)*l.amp);
  };
  animate(0,true);
  return {animate,dyn,flush,water};
}


return {SHOPS,stage:STAGE,QUARTERS,LANES,PLAZA,BOARD,BACK,PROM,FORECOURT,OBS,PLATE,GALLERY,CITY,SOUTH_TERRACE,POOL,EAST_TERRACE,WELL,HEAD,SOUTH_GALLERY,EXT,COURT_PLOTS,PAVILION_PLOTS,TERRACE,COLUMNS,STAIR,STAIR_RUN,STAIR_THREAD,STAIR_RISE,STAGE,LIDO_POLY,LIDO_OUT,LIDO_IN,FLOW,BOOST,PAD_FRACS,POOL1_POLY,POOL2_POLY,XENO_BEDS,XENO_PATCHES,KELP_POLY,BARREL_POLY,BOWL,TIDEGATE,COURTS,SHORE_CTRL,
  RIDE_BOXES,roomOf,parkX,parkZ,planOfPark,planOfRoom:(x,z)=>({X:z-ORIGIN_Z,Y:ORIGIN_X-x}),shoreX,stairH,promName,terrain,zone,blocked,walk,nearColliders,rideClamp,SOLIDS,ROUNDS,portals,GATESPOT,register,ART_IDS,build};
})();