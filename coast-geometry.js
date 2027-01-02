/* CG-EXP01A — continuous cove, atelier, overwater greenhouse, exterior stair and residence. */
window.TuesdayCoast=(()=>{
  "use strict";
  const poolNames=["Tide Mint","Guava Pink","Orchid Violet"],poolHex=["#66ffea","#ff9fc4","#ae86ff"];
  const poolColours=poolHex.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));
  const TAU=Math.PI*2, P=window.TuesdayDisc;
  const legacy=[3.435,26,10.375,17.045];
  const decks=[[26,51.333333,11.737778,15.682222],[47.555556,51.333333,15.682222,22.071111],[45.388889,53.388889,22.071111,24.404444]];
  // One outline for both triangulation and collision, including the flared
  // landing apron and the connected tidal notch beside the west entrance.
  const shore=[[53.944,6.127],[87.8,5.293],[89,13.627],[89.1,23.071],[86.9,25.1],[79.2,26.25],[71,26.7],[65.15,27.0],[65.05,32.45],[71.0,32.7],[79.6,33.05],[86.4,35.05],[87.6,36.738],[54.611,36.738],[54.611,35.404],[55.611,33.071],[55.167,30.849],[56.167,28.627],[55.167,27.071],[54.389,25.738],[54.50,25.30],[53.14,25.00],[53.14,21.40],[54,20.8],[54.389,20.071],[54.056,18.904],[53.79,17.995],[54.90,18.15],[56.80,18],[56.70,17.10],[54.60,16.70],[53.44,16.76],[53.333,16.404],[53.611,13.627],[54.222,10.849],[54.722,7.793]];
  const shell=[58,84,13.71,37.41];
  // BOT04A: southward expansion; existing pool and original tray coordinates stay fixed.
  const B={floor:3.40,stair:[58.45,60.05,28.01,35.31],deck:[58.30,83.80,35.31,37.21],end:23.70,
    fixtures:[[68.10,75.05,36.39,37.12],[80.0,81.65,36.45,37.12],[65.38,65.92,36.48,36.95],[75.53,76.07,36.48,36.95],[77.43,77.97,36.48,36.95],[82.30,82.90,36.48,36.95]],station:[75.9,79.3,36.08,36.98]};
  const trees=[[4.0,13.55,5.45,0],[4.05,18.90,6.05,1],[14.06,19.0,4.75,2]];
  const botY=z=>Math.max(0,Math.min(B.floor,B.floor*(z-B.stair[2])/(B.stair[3]-B.stair[2])));
  // All coordinates in world metres; physical architecture shared by rendering, movement and maps.
  const A={floor:4.6,angle:26,bed:[70,84,15.71,25.71],balcony:[70,84,12.44,15.71],
    steps:[84,86.25,14.25,22.35],lower:[83.6,86.25,22.35,24.65],upper:[83.7,86.25,12.44,14.25],
    oceanDoor:[75.75,78.25],workshopDoor:[22.55,24.45],risers:24};
  A.low=A.floor+3.2;A.high=A.low+10*Math.tan(A.angle*Math.PI/180);
  const roofY=z=>A.low+(25.71-z)*Math.tan(A.angle*Math.PI/180);

  // CG–MEM04B: one shared door sensor table for architecture, collision and both scene copies.
  // Coordinates use actual cove room metres; leaf pairs retract along their own wall.
  const sliders=[
    {id:"west",x:58,z:19.21,axis:"z",width:1.80,y:0,h:2.29,level:"ground",exterior:true},
    {id:"north",x:66.9,z:13.71,axis:"x",width:1.80,y:0,h:2.29,level:"ground",exterior:true},
    {id:"workshop",x:84,z:23.50,axis:"z",width:1.90,y:0,h:2.76,level:"ground"},
    {id:"greenhouseW",x:72.2,z:25.71,axis:"x",width:2.00,y:0,h:2.67,level:"ground"},
    {id:"greenhouseE",x:76.8,z:25.71,axis:"x",width:3.00,y:0,h:2.67,level:"ground"},
    {id:"balcony",x:77,z:15.71,axis:"x",width:2.50,y:A.floor,h:2.59,level:"upper"}
  ];
  const sliderState=new WeakMap();
  function sensor(s,d,previous=0){
    if(!s?.coonglove?.accessUnlocked)return false;
    if(s.room!=="coonglove"&&!(d.exterior&&s.room==="quay"))return false;
    const level=s.cgSurface||"ground",match=d.level==="upper"?["residence","balcony"].includes(level):level==="ground";
    if(match){
      const along=Math.abs(d.axis==="x"?s.x-d.x:s.z-d.z),across=Math.abs(d.axis==="x"?s.z-d.z:s.x-d.x);
      if(along<d.width/2+(previous>0?.62:.42)&&across<(previous>0?3.05:2.65))return true;
    }
    // Chalk's own small paw steps open the interior glass doors while he explores the shop.
    return s.room==="coonglove"&&!d.exterior&&window.AngelChalk?.atDoor?.(s,d)===true;
  }
  function updateDoors(s,dt,still=false,snap=false){
    if(!s)return {};
    let map=sliderState.get(s);if(!map){map={};sliderState.set(s,map);snap=true;}
    for(const d of sliders){
      const prev=map[d.id]?.v||0,want=sensor(s,d,prev),v=still||snap?Number(want):Math.max(0,Math.min(1,prev+(want?1:-1)*dt/(want?.64:1.05)));
      if(!snap&&map[d.id]&&want!==map[d.id].want&&Math.abs(v-prev)>.00001)window.TuesdaySound?.glassSlide?.(want);
      map[d.id]={v,want};
    }
    return map;
  }
  function doorAmount(s,id){
    const d=sliders.find(v=>v.id===id);
    return sliderState.get(s)?.[id]?.v??Number(!!d&&sensor(s,d));
  }
  function doorPass(s,x,z){
    if(!s.coonglove)return true; // geometry-only simulator; story state must honor the latch
    const level=s.cgSurface||"ground";
    for(const d of sliders){
      if(d.exterior||(d.level==="upper"?!["residence","balcony"].includes(level):level!=="ground"))continue;
      const a=d.axis==="x"?s.z-d.z:s.x-d.x,b=d.axis==="x"?z-d.z:x-d.x;
      const along=d.axis==="x"?x-d.x:z-d.z;
      if(Math.abs(along)>d.width/2+.05)continue;
      // Block the threshold while closed, but never imprison someone already in it.
      if(Math.abs(b)<.17&&Math.abs(b)<Math.abs(a)&&doorAmount(s,d.id)<.87)return false;
      if(a*b<0&&doorAmount(s,d.id)<.87)return false;
    }
    return true;
  }
  function autoPortal(s,dx,dz){
    if(!s?.coonglove?.accessUnlocked||(s.cgSurface||"ground")!=="ground"||!["quay","coonglove"].includes(s.room))return null;
    const inside=s.room==="coonglove";
    if(Math.abs(s.z-19.21)<.60&&Math.abs(s.x-58)<.55&&(inside?dx<-.001:dx>.001)&&doorAmount(s,"west")>.86)return inside?"glassWest":"coastWest";
    if(Math.abs(s.x-66.9)<.60&&Math.abs(s.z-13.71)<.55&&(inside?dz<-.001:dz>.001)&&doorAmount(s,"north")>.86)return inside?"glassNorth":"coastNorth";
    return null;
  }
  const local=(x,z)=>[58+x,13.71+z];
  const rect=(a,b,c,d)=>[58+a,58+b,13.71+c,13.71+d];
  const contains=(x,z,r)=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3];
  const insidePoly=(x,z,poly)=>{let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,c]=poly[i],[d,e]=poly[j];if((c>z)!=(e>z)&&x<(d-a)*(z-c)/(e-c)+a)b=!b;}return b;};
  const dry=(x,z)=>!!window.AngelBridge?.contains(x,z)||contains(x,z,legacy)||decks.some(r=>contains(x,z,r))||insidePoly(x,z,shore)||!!window.AngelGulf?.contains(x,z)||!!window.AngelLivingShore?.contains(x,z);
  const tankSpecs=[
    {x:4.7,z:2.05,w:1.4,d:1.5,kind:"reef",title:"FIFI\nTHE ONE THAT GOT AWAY",tone:"#82c9bf"},
    {x:4.7,z:3.75,w:1.4,d:1.5,kind:"jelly",title:"MOON JELLY",tone:"#a6a2e9"},
    {x:4.7,z:7.75,w:1.4,d:1.5,kind:"octopus",title:"OCTOPUS\nTHE STUBBORN ONE",tone:"#d387b8"},
    {x:4.7,z:9.8,w:1.4,d:1.6,kind:"blue",title:"THE BIG TANK",tone:"#70bfe0"}
  ];
  const partition=[rect(0,13.2,11.92,12.08),rect(15.2,17.3,11.92,12.08),rect(20.3,26,11.92,12.08)];
  const fixtures=[
    rect(.35,.9,.5,4.2),rect(.35,.9,6.8,11.2),
    ...tankSpecs.map(t=>rect(t.x-t.w/2,t.x+t.w/2,t.z-t.d/2,t.z+t.d/2)),
    rect(12,15,.5,1.8),rect(12.0,15.35,3.5,4.9),rect(12.0,15.35,7.2,8.5),
    rect(14.2,15.45,5.45,6.65),rect(8,10.5,10.27,11.5),rect(11.0,12.1,10.5,11.4),
    rect(6.25,7.6,10.65,11.6),...trees.map(([x,z])=>rect(x-.92,x+.92,z-.92,z+.92)),
    rect(19.2,24.8,2.1,3.25),rect(23.5,25.45,5.2,7.35),rect(18.2,24.8,12.65,13.45),rect(18.2,24.8,18.8,19.6),rect(16.08,16.72,12.88,13.52),rect(16.68,17.32,18.98,19.62),rect(25.18,25.82,18.88,19.52)
  ];
  const walls=[...partition,...fixtures,B.station,rect(7.8,11.7,22.45,23.38),rect(3.2,5.9,21.80,23.35),rect(13.0,15.7,22.35,23.35)];
  const circles=[{x:66.4,z:19.36,r:.8},{x:68,z:29.71,r:2.5}];
  const exteriorProps=[[54.72,55.03,23.94,24.1],[58.65,59.67,11.0,12.0],[62.3,63.5,9.9,11.1],[73.9,74.85,9.0,10.0],[55.7,56.7,29.05,30.05],[57.2,58.3,34.3,35.4]];
  // Gulf gate (31 Dec 2026): the south rail of the landing quay opens as two
  // glass leaves. E lifts them up and outwards on Fiji's side, parts them towards
  // their hinges, holds them open for 5 s, then gathers and lowers them again.
  const GATE_T={lift:650,part:600,hold:5000,gather:600,lower:650};
  const GATE_TOTAL=GATE_T.lift+GATE_T.part+GATE_T.hold+GATE_T.gather+GATE_T.lower;
  const quayGate={t0:0,dir:1,shift:1.2};
  const gateBusy=()=>quayGate.t0>0&&performance.now()-quayGate.t0<GATE_TOTAL;
  const gatePassable=()=>{if(!quayGate.t0)return false;const el=performance.now()-quayGate.t0;return el>=GATE_T.lift&&el<GATE_T.lift+GATE_T.part+GATE_T.hold;};
  const inExpanded=(x,z)=>{
    if(window.AngelBridge?.walkable(x,z))return !window.AngelLastShore?.blocked(x,z);if(window.AngelBridge?.contains(x,z)&&!window.AngelLivingShore?.contains(x,z))return false;
    if(!gatePassable()&&x>47.1&&x<50.9&&z>24.2&&z<24.62)return false;
    if(x<25.10||!dry(x,z)||window.AngelGulf?.blocked(x,z)||window.AngelLivingShore?.blocked(x,z))return false;
    // Do not slip through the two retained rail wings.
    if(x>25.48&&x<26.30&&(z<12.063||z>15.357))return false;
    if(contains(x,z,[shell[0]-.26,shell[1]+.26,shell[2]-.26,shell[3]+.26]))return false;
    if(contains(x,z,[83.75,86.55,12.2,24.95]))return false; // exterior stair is reached through atelier
    
    if(exteriorProps.some(([a,b,c,d])=>x>a-.20&&x<b+.20&&z>c-.20&&z<d+.20))return false;
    for(let i=0;i<12;i++){const a=TAU*i/12;if(!dry(x+.32*Math.cos(a),z+.32*Math.sin(a)))return false;}
    return true;
  };
  function interiorWalk(x,z){if(x>=68&&Math.abs(z-29.71)<1.27)return false;return (contains(x,z,[58.20,83.80,13.91,37.21])||
      contains(x,z,[83.75,86.05,22.72,24.28])||contains(x,z,[84.20,86.05,22.35,24.45]))&&!circles.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+.22);}
  // Room coordinates in metres, measured from the ocean-side west corner.
  const furniture=[
    ["Platform bed",3.55,6.1,90,3.8,3.35,"#efbfd9"],
    ["Fiji’s vanity",4.25,.88,180,2.6,2.55,"#f5abc7"],
    ["Quiet cabinet",13.22,7.69,90,2.15,1.21,"#b2a0ca"],
    ["Listening sofa",7.65,9.1,0,3.4,1.25,"#a9d1d5"],
    ["Pearl table",7.65,7.18,0,1.5,1.5,"#c3e2df"],
    ["CRT stereo",13.16,4.43,90,2.8,1.12,"#9d98c2"],
    ["Shared shelf",.62,2.26,270,3.3,.7,"#d0b9d0"],
    ["Window garden",12.81,1.61,0,1.74,1.68,"#9ac9af"],
    ["Bedside lamp",1.37,8.85,0,.8,.8,"#ffdfa8"]
  ];
  const defaultLayout=()=>furniture.map(a=>a.slice(1,4));
  const fixed=[
    [70.15,70.75,21.05,23.05], // wall display niche
    [70.55,71.45,13.15,14.1],[82.2,83.0,13.9,14.6],[79.62,80.18,14.45,15.01] // balcony plant/seat
  ];
  const upperFixtures=[];
  let layout;
  function footprint([x,z,r],i){
    let [w,d]=furniture[i].slice(4,6);
    if(i===1){x-=.68*Math.sin(r*Math.PI/180);z-=.68*Math.cos(r*Math.PI/180)}
    if(r%180)[w,d]=[d,w];
    return [70+x-w/2,70+x+w/2,15.71+z-d/2,15.71+z+d/2];
  }
  function issue(rows){
    if(!Array.isArray(rows)||rows.length!==9||rows.some(a=>!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite)||![0,90,180,270].includes(a[2])))return "Invalid layout";
    const obstacles=[[75.65,78.35,15.6,17.35],[76.58,77.42,17.2,21.99],fixed[0]];
    for(let i=0;i<rows.length;i++){
      const rect=footprint(rows[i],i),[l,r,t,b]=rect;
      if(l<70.12||r>83.88||t<15.83||b>25.59)return furniture[i][0]+" crosses the glass";
      const j=obstacles.findIndex(([a,c,d,e])=>l<c+.04&&r>a-.04&&t<e+.04&&b>d-.04);
      if(j>=0)return furniture[i][0]+" overlaps "+(j<2?"the balcony path":j===2?"the built-in shelves":furniture[j-3][0]);
      obstacles.push(rect);
    }
    return "";
  }
  function arrange(rows){
    layout=issue(rows)?defaultLayout():rows.map(a=>a.slice());
    upperFixtures.splice(0,upperFixtures.length,...fixed,...layout.map(footprint));
  }
  arrange();
  const domestic={furniture,defaultLayout,footprint,issue,arrange,current:()=>layout.map(a=>a.slice())};
  const hit=(points,x,z)=>points.some(([a,b,c,d])=>x>a-.13&&x<b+.13&&z>c-.13&&z<d+.13);
  const immersion=x=>Math.max(0,Math.min(1,(x-65.42)/1.58));
  const waterAt=(x,z)=>{const d=Math.abs(z-29.71);return x>=65.12&&x<68&&d<=.58||Math.hypot(x-68,d)<=2.13||x>=68&&x<=84.3&&d<=.8||x>=84.3&&x<=91.27&&d<=2.51};
  function support(surface,x,z){
    if(surface==="pool")return waterAt(x,z)?-1.21*immersion(x):null;
    if(surface==="ground")return interiorWalk(x,z)&&!hit(walls,x,z)&&!(x>B.stair[0]-.13&&x<B.stair[1]+.13&&z>B.stair[2]+.04&&z<B.stair[3]+.08)?0:null;
    if(surface==="gardenStair")return contains(x,z,[B.stair[0]+.13,B.stair[1]-.13,B.stair[2]-.02,B.stair[3]+.02])?botY(z):null;
    if(surface==="mezzanine")return (contains(x,z,[B.deck[0]+.13,B.deck[1]-.13,B.deck[2]+.13,B.deck[3]-.10])||contains(x,z,[B.stair[0]+.13,B.stair[1]-.13,B.stair[3],B.deck[2]+.14]))&&!hit(B.fixtures,x,z)?B.floor:null;
    if(surface==="stair")return contains(x,z,[84.2,86.05,A.steps[2],A.steps[3]])?A.floor*(A.steps[3]-z)/(A.steps[3]-A.steps[2]):null;
    if(surface==="balcony")return (contains(x,z,[70.18,83.82,12.64,15.53])||
      contains(x,z,[A.oceanDoor[0]+.18,A.oceanDoor[1]-.18,15.50,15.91])||
      contains(x,z,[84.0-.19,86.05,12.64,14.25])||contains(x,z,[83.70,84.05,12.64,14.25]))&&!hit(upperFixtures,x,z)?A.floor:null;
    if(surface==="residence")return (contains(x,z,[70.18,83.82,15.89,25.50])||
      contains(x,z,[A.oceanDoor[0]+.18,A.oceanDoor[1]-.18,15.53,15.92]))&&!hit(upperFixtures,x,z)?A.floor:null;
    return null;
  }
  const floorIds=["pool","ground","stair","balcony","residence","gardenStair","mezzanine"];
  const height=(surface,x,z)=>surface==="pool"?-1.21*immersion(x):surface==="stair"?Math.max(0,Math.min(A.floor,A.floor*(A.steps[3]-z)/(A.steps[3]-A.steps[2]))):surface==="residence"||surface==="balcony"?A.floor:surface==="gardenStair"?botY(z):surface==="mezzanine"?B.floor:0;
  // A transition may only happen at a connected end of the stair or through the open balcony slider.
  // Overlapping ground and upstairs footprints never change levels by themselves.
  function moveSurface(state,x,z){
    const cur=state.cgSurface||"ground",y=support(cur,x,z);
    if(!doorPass(state,x,z))return null;
    if(cur==="pool"){
      if(Math.abs(x-84)<.28&&(state.aquaOpen||0)<.95)return null;
      if(x<65.25&&Math.abs(z-29.71)<.6&&support("ground",x,z)!==null)return {surface:"ground",y:0};
      return y===null?null:{surface:"pool",y};
    }
    // Only walk onto either end of the conservatory stair, never through its sides.
    const onStairX=x>=B.stair[0]+.13&&x<=B.stair[1]-.13;
    if(cur==="ground"&&onStairX&&state.z<=B.stair[2]+.05&&z>=B.stair[2]-.02&&z>state.z&&support("gardenStair",x,z)!==null)return {surface:"gardenStair",y:botY(z)};
    if(cur==="gardenStair"){
      if(z<B.stair[2]&&onStairX&&support("ground",x,z)!==null)return {surface:"ground",y:0};
      if(z>=B.stair[3]&&onStairX&&support("mezzanine",x,z)!==null)return {surface:"mezzanine",y:B.floor};
      return y===null?null:{surface:cur,y};
    }
    if(cur==="mezzanine"){
      if(z<B.stair[3]&&onStairX&&state.z<=B.stair[3]+.10&&support("gardenStair",x,z)!==null)return {surface:"gardenStair",y:botY(z)};
      return y===null?null:{surface:cur,y};
    }
    if(cur==="ground"&&state.x<65.37&&x>=65.27&&x<=65.4&&Math.abs(z-29.71)<=.58&&x>state.x)return {surface:"pool",y:0};if(y!==null)return {surface:cur,y};
    const options=cur==="ground"?["stair"]:cur==="stair"?["ground","balcony"]:cur==="balcony"?["stair","residence"]:["balcony"];
    for(const next of options){
      if((cur==="ground"&&next==="stair")&&!(state.z>=A.steps[3]-.08&&state.x>=84.20&&x>=84.20))continue;
      if((cur==="stair"&&next==="ground")&&!(z>=A.steps[3]-.02&&x>=84.20))continue;
      if((cur==="stair"&&next==="balcony")&&!(z<=A.steps[2]+.02&&x>=84.20))continue;
      if((cur==="balcony"&&next==="stair")&&!(state.z<=A.steps[2]+.08&&state.x>=84.20&&x>=84.20))continue;
      if((cur==="residence"&&next==="balcony"||cur==="balcony"&&next==="residence")&&!(x>=A.oceanDoor[0]+.18&&x<=A.oceanDoor[1]-.18))continue;
      const h=support(next,x,z);if(h!==null&&Math.abs(h-height(cur,state.x,state.z))<=.21)return {surface:next,y:h};
    }return null;
  }
  function restoreSurface(state){if(state.room!=="coonglove"){state.cgSurface="ground";return;}
    if(state.cgSurface==="pool"&&Math.abs(state.x-84)<.5)state.aquaOpen=1;
    if(state.cgSurface==="ground"&&state.x>=68&&state.x<84&&Math.abs(state.z-29.71)<1.27){state.x=65;state.z=29.71}
    if(!floorIds.includes(state.cgSurface))state.cgSurface="ground";
    if(support(state.cgSurface,state.x,state.z)!==null)return;
    // Recover a blocked old save using the existing explorer's nearby ground relocation.
    if(state.cgSurface==="ground")return;
    const safe={pool:[68,29.71],stair:[85.12,18.30],balcony:[77,13.55],residence:[77,20.3],gardenStair:[(B.stair[0]+B.stair[1])/2,Math.max(B.stair[2]+.1,Math.min(B.stair[3]-.1,state.z||31.5))],mezzanine:[65.5,35.8]}[state.cgSurface];
    [state.x,state.z]=safe;
  }
  function levelLabel(s){const f=s.cgSurface||"ground";if(f==="pool")return ["Moon Pool",s.x>84?"Infinity edge · Black Sand Cove":"Swim east · Return west to the steps"];if(f==="stair")return ["Coonglove & Glass","Exterior stair · Ocean air"];
    if(f==="gardenStair")return ["Hanging Conservatory","Canopy stair"];if(f==="mezzanine")return ["Hanging Garden","Upper nursery · Coonglove & Glass"];if(f==="balcony")return ["Ocean balcony","Residence · Black Sand Cove"];if(f==="residence")return ["Fiji & Lance","Residence · Architecture of Intimacy"];
    return s.z>=25.71?["Conservatory","Moon Pool · Glasshouse"]:s.x>=74?["Coonglove & Glass","Lance’s workshop"]:["Coonglove & Glass","Atelier · Black Sand Cove"];}
  function objectReach(s,o){if(o.id==="quayGate")return !!s?.coonglove?.accessUnlocked&&!gateBusy();return s.room!=="coonglove"||(s.cgSurface||"ground")===(o.cgSurface||"ground");}
  
  const portals={
    coastWest:{room:"coonglove",spawn:[59,19.21,-Math.PI/2]},
    coastNorth:{room:"coonglove",spawn:[66.9,14.71,Math.PI]},
    glassWest:{room:"quay",spawn:[57,19.21,Math.PI/2]},
    glassNorth:{room:"quay",spawn:[66.9,12.71,0]}
  };
  const anchor=(id,name,x,z,y=1,reach=1.65)=>({id,name,x,z,y,reach});
  P.rooms.quay.objects.push(anchor("coastWest","Enter Coonglove & Glass",58,19.21,1.26,1.65),anchor("coastNorth","Enter the garden door",66.9,13.71,1.26,1.65),anchor("quayGate","Open the gulf gate",49,23.75,1,2.05));
  P.rooms.coonglove={name:"Coonglove & Glass",sub:"Atelier · Black Sand Cove",bounds:[58.20,91.65,12.64,37.21],start:[59,19.21,-Math.PI/2],walls,objects:[anchor("glassWest","Return to Black Sand Cove",58,19.21,1.2,1.65),anchor("glassNorth","Step into the garden",66.9,13.71,1.2,1.65),anchor("cgReef","Look at FIFI",63.4,15.76,1.4,1.65),anchor("cgJelly","Watch the moon jelly",63.4,17.46,1.4,1.65),anchor("cgOctopus","Watch the octopus",63.4,21.46,1.4,1.65),anchor("cgBlue","Examine the repaired tank",63.4,23.51,1.4,1.7),anchor("cgPool","Find the pool steps",68,29.71,.1,3.3),anchor("botFoundry","Use the pollination station",77.6,36.53,1.2,1.9)]};
  // Non-narrative observation affordances for this geometry-only test pass.
  for(const [id,text] of Object.entries({cgReef:"FIFI · THE ONE THAT GOT AWAY",cgJelly:"Moon jelly habitat",cgOctopus:"OCTOPUS · THE STUBBORN ONE",cgBlue:"Blue tank · visible repaired seam",cgPool:"Enter between the two rails on the west rim. Swim east to open the glass doors. Swim back west to climb out."}))P.things[id]={lines:[["Coonglove & Glass",text]]};

  const C={trim:"#ba9b83",light:"#f6d7b0",dark:"#353048",wood:"#805e5c",sand:"#433b49",sand2:"#554657",pink:"#fca7d5",mint:"#a3f4d9",blue:"#95d8f4",lav:"#b7a7f3"};
  const glow=v=>({glow:v}), mat=(texture,u=1,v=1,g=0)=>({texture,repeat:[u,v],glow:g});
  const rand=n=>{const a=Math.sin(n*73.17+1.21)*12453.713;return a-Math.floor(a);};
  function rod(G,p,a,b,w,c,o){let d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d);if(len<1e-5)return;let n=G.box(p,...a.map((v,i)=>(v+b[i])/2),w,len,w,c,o);n.r[2]=-Math.atan2(d[0],d[1]);n.r[0]=Math.atan2(d[2],Math.hypot(d[0],d[1]));return n;}
  // Rods in arbitrary directions: use the exact mesh basis, not Euler approximations.
  function strut(G,p,a,b,r,c,o){const v=b.map((n,i)=>n-a[i]),l=Math.hypot(...v);if(!l)return;const d=v.map(n=>n/l),h=Math.hypot(d[0],d[2]),u=h>.001?[d[2]/h,0,-d[0]/h]:[1,0,0],w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
    const end=s=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>s.map((n,k)=>n+r*(u[k]*i+w[k]*j)));const A=end(a),B=end(b),vtx=[];for(let i=0;i<4;i++){const j=(i+1)%4;vtx.push(A[i],B[i],B[j],A[i],B[j],A[j]);}return G.tri(p,vtx,c,o);}
  const quad=(G,p,a,b,c,d,col,o)=>G.tri(p,[a,b,c,a,c,d],col,o);
  function pane(G,p,a,b,c,d,col="#b7e7dd",opacity=.13){const centre=[0,1,2].map(k=>(a[k]+b[k]+c[k]+d[k])/4);const n=G.group(p,...centre);n.dynamic=true;n.opacity=opacity;quad(G,n,...[a,b,c,d].map(q=>q.map((v,k)=>v-centre[k])),col,glow(.16));return n;}
  function tiled(G,p,a,b,c,d,y,color,step=1.6,depth=.0){const verts=[];for(let x=a;x<b-1e-6;x+=step)for(let z=c;z<d-1e-6;z+=step){const e=Math.min(b,x+step),f=Math.min(d,z+step);verts.push([x,y,z],[x,y,f],[e,y,f],[x,y,z],[e,y,f],[e,y,z]);}return G.tri(p,verts,color,depth?glow(depth):undefined);}
  function triangles(poly){
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const area=poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-a[1]*b[0];},0);
    const L=(area>0?poly.slice():poly.slice().reverse()),out=[];
    const inside=(p,a,b,c)=>cross(a,b,p)>=-1e-8&&cross(b,c,p)>=-1e-8&&cross(c,a,p)>=-1e-8;
    while(L.length>3){let found=false;for(let i=0;i<L.length;i++){const a=L[(i+L.length-1)%L.length],b=L[i],c=L[(i+1)%L.length];if(cross(a,b,c)<=1e-8)continue;if(L.some(q=>q!==a&&q!==b&&q!==c&&inside(q,a,b,c)))continue;out.push([a,b,c]);L.splice(i,1);found=true;break;}if(!found)throw new Error("Cove triangulation failed");}
    out.push(L);return out;
  }
  function surface(G,p,poly,y,colors,step=2.5){const buckets=colors.map(()=>[]);let n=0;function split(a,b,c,k=0){const lengths=[Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(b[0]-c[0],b[1]-c[1]),Math.hypot(c[0]-a[0],c[1]-a[1])],i=lengths.indexOf(Math.max(...lengths));if(lengths[i]<step||k>=12){const f=buckets[Math.floor(rand(n++)*colors.length)];f.push([a[0],y,a[1]],[c[0],y,c[1]],[b[0],y,b[1]]);return;}const q=[a,b,c],u=q[i],v=q[(i+1)%3],w=q[(i+2)%3],m=[(u[0]+v[0])/2,(u[1]+v[1])/2];split(u,m,w,k+1);split(m,v,w,k+1);}
    triangles(poly).forEach(q=>split(...q));buckets.forEach((v,i)=>{if(v.length)G.tri(p,v,colors[i]);});}
  function ring(G,p,x,y,z,r,w,col,n=32,o){const a=[];for(let i=0;i<n;i++){const f=i*TAU/n,t=(i+1)*TAU/n,pt=(r,q)=>[x+r*Math.cos(q),y,z+r*Math.sin(q)];a.push(pt(r,f),pt(r,t),pt(r-w,t),pt(r,f),pt(r-w,t),pt(r-w,f));}return G.tri(p,a,col,o);}
  function disc(G,p,x,y,z,r,col,n=32,o){const a=[];for(let i=0;i<n;i++){let f=i*TAU/n,t=(i+1)*TAU/n;a.push([x,y,z],[x+r*Math.cos(t),y,z+r*Math.sin(t)],[x+r*Math.cos(f),y,z+r*Math.sin(f)]);}return G.tri(p,a,col,o);}
  function rail(G,p,a,b){const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(length/1.75));for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;G.box(p,x,.52,z,.085,1.04,.085,C.dark);G.box(p,x,1.045,z,.14,.065,.14,C.trim);}for(let y of [.48,1.04])strut(G,p,[a[0],y,a[1]],[b[0],y,b[1]],.025,C.dark);}
  function lamp(G,p,x,z,h=2.45){G.light?.(p,x,h+.13,z,C.light,6.2,1.23);G.cylinder(p,x,h/2,z,.047,.07,h,6,C.dark);G.cylinder(p,x,h-.03,z,.20,.14,.2,8,C.trim);G.ball(p,x,h+.13,z,.155,.19,.155,C.light,7,4,glow(.8));G.cylinder(p,x,h+.34,z,.04,.22,.16,7,C.dark);for(let i=0;i<3;i++){let q=i*TAU/3;strut(G,p,[x+.14*Math.cos(q),h,z+.14*Math.sin(q)],[x+.16*Math.cos(q),h+.31,z+.16*Math.sin(q)],.015,C.dark);}disc(G,p,x,.014,z,.51,"#80656a",12,glow(.12));}
  function path(G,p){const a=[54.15,22.55],b=[58,19.21],d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d),n=[-d[1]/L,d[0]/L];for(let i=0;i<12;i++){let t=i/12,u=(i+1)/12,pt=(v,sign)=>[a[0]+d[0]*v+n[0]*sign*(1.06+.36*v),.006,a[1]+d[1]*v+n[1]*sign*(1.06+.36*v)];quad(G,p,pt(t,-1),pt(t,1),pt(u,1),pt(u,-1),i%2?"#9e8385":"#8f787f");}
    // inset directional light at ground level, not an invisible barrier
    for(let i=0;i<7;i++){let t=i/7;let x=a[0]+d[0]*t+n[0]*1.03,z=a[1]+d[1]*t+n[1]*1.03;G.box(p,x,.025,z,.12,.04,.12,i%2?C.pink:C.mint,glow(.8));}}
  function gem(G,p,x,y,z,r,h,col){const A=[x,y,z],B=[x+r*.12,y+h,z],pts=[];for(let i=0;i<5;i++){let a=i*TAU/5,b=(i+1)*TAU/5,u=[x+r*Math.cos(a),y+h*.38,z+r*Math.sin(a)],v=[x+r*Math.cos(b),y+h*.38,z+r*Math.sin(b)];pts.push(A,v,u,u,v,B);}return G.tri(p,pts,col,glow(.35));}
  function plant(G,p,x,y,z,size,seed=0,pot=true){if(pot){G.cylinder(p,x,y+.18*size,z,.24*size,.17*size,.36*size,7,"#9b746c");G.cylinder(p,x,y+.36*size,z,.27*size,.27*size,.07*size,7,C.trim);y+=.38*size;}for(let i=0;i<7;i++){const a=seed+i*2.4,l=size*(.5+rand(i+seed)*.42),ux=Math.cos(a),uz=Math.sin(a),sx=-uz*.16*size,sz=ux*.16*size;const A=[x,y,z],M=[x+ux*l*.48,y+l*.78,z+uz*l*.48],B=[x+ux*l,y+l*.46,z+uz*l];G.tri(p,[A,[M[0]+sx,M[1]-.12*size,M[2]+sz],M,M,[M[0]+sx,M[1]-.12*size,M[2]+sz],B],i%2?"#4d9c78":"#77bd96");G.tri(p,[A,M,[M[0]-sx,M[1]-.12*size,M[2]-sz],M,B,[M[0]-sx,M[1]-.12*size,M[2]-sz]],"#366c64");if(i%3===0)G.ball(p,B[0],B[1]+.035*size,B[2],.095*size,.075*size,.095*size,i%2?C.pink:C.light,5,3,glow(.18));}}
  // Connected tapered boughs: a continuous five-sided tube follows a cubic
  // curve, with shared rings at each section instead of visible rod joints.
  const boughPoint=(a,b,c,d,u)=>a.map((v,i)=>v*(1-u)**3+3*b[i]*u*(1-u)**2+3*c[i]*u*u*(1-u)+d[i]*u**3);
  function bough(G,p,a,b,c,d,r0,r1,col,steps=9){
    const rings=[],verts=[],sides=7;
    for(let i=0;i<=steps;i++){
      const t=i/steps,q=boughPoint(a,b,c,d,t),lo=boughPoint(a,b,c,d,Math.max(0,t-.003)),hi=boughPoint(a,b,c,d,Math.min(1,t+.003));
      const v=hi.map((n,k)=>n-lo[k]),l=Math.hypot(...v)||1,n=v.map(x=>x/l),axis=Math.abs(n[1])>.92?[1,0,0]:[0,1,0];
      const cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
      let U=cross(n,axis);const L=Math.hypot(...U)||1;U=U.map(x=>x/L);const V=cross(n,U),r=r1+(r0-r1)*(1-t)**1.18;
      rings.push(Array.from({length:sides},(_,j)=>q.map((x,k)=>x+r*(Math.cos(j*TAU/sides)*U[k]+Math.sin(j*TAU/sides)*V[k]))));
    }
    for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides;verts.push(rings[i][j],rings[i+1][k],rings[i+1][j],rings[i][j],rings[i][k],rings[i+1][k]);}
    G.tri(p,verts,col);
  }
  // CG–BOT04A.3: authored niwaki skeletons. Every knot is in greenhouse
  // coordinates; secondary limbs join actual knots, not invisible crown centers.
  const livingForms=[
    {trunk:[[4,.22,13.55],[3.85,.85,13.52],[3.24,1.86,13.84],[3.08,2.75,14.18],[3.73,3.65,14.56],[4.20,4.70,14.20],[3.63,5.55,14.48]],
     limbs:[
       [1,[[4.32,1.85,13.77],[5.05,2.16,13.90],[5.96,2.32,13.65]],.16,[1.02,.35,.76]],
       [2,[[3.01,2.45,14.96],[2.23,3.15,15.47],[1.33,3.25,15.32]],.17,[1.08,.39,.82]],
       [3,[[4.12,2.83,14.53],[5.02,3.12,15.14],[6.05,3.45,15.40]],.16,[1.20,.43,.91]],
       [4,[[3.02,4.21,14.21],[2.27,4.57,13.75],[1.46,4.74,13.81]],.13,[1.02,.40,.83]],
       [4,[[4.41,4.28,13.63],[5.23,4.51,13.20],[5.89,4.72,13.35]],.11,[.92,.38,.75]],
       [5,[[4.89,5.03,14.49],[5.37,5.24,15.06]],.09,[.83,.35,.74]],
       [6,[],.055,[1.17,.46,.98]]],
     forks:[[0,1,[[5.32,2.31,14.65],[5.77,2.49,14.95]],.065,[.67,.28,.60]],[1,1,[[1.94,3.48,16.0],[1.00,3.78,16.08]],.076,[.78,.29,.62]],[2,1,[[5.42,3.30,14.38],[6.31,3.55,14.23]],.07,[.80,.32,.70]],[3,1,[[2.44,4.49,14.75],[1.91,4.63,15.15]],.06,[.68,.28,.58]]],
     curtains:[[1,[-.38,-.13,.06]], [1,[.16,-.09,.23]], [1,[.52,-.08,-.16]], [2,[.16,-.10,.40]], [0,[.30,-.10,.18]], [3,[.04,-.14,.25]]]},
    {trunk:[[4.05,.22,18.9],[4.33,.90,18.78],[4.90,1.80,18.33],[4.63,2.78,18.01],[3.56,3.72,18.45],[3.12,4.80,19.16],[3.68,6.22,19.67]],
     limbs:[
       [1,[[3.83,1.72,19.50],[3.35,2.08,20.27],[3.81,2.35,20.89]],.16,[.93,.37,.80]],
       [2,[[5.68,2.26,18.70],[6.26,2.26,19.15],[6.62,2.02,19.77]],.17,[1.12,.37,.79]],
       [3,[[5.48,3.03,17.60],[6.12,3.21,17.38],[6.62,3.05,17.44]],.14,[1.0,.35,.73]],
       [4,[[2.70,4.40,18.02],[1.62,4.99,18.35],[.99,5.13,18.70]],.16,[.97,.41,.80]],
       [5,[[2.81,5.53,20.23],[1.76,5.88,20.87],[1.00,6.00,21.38]],.16,[1.01,.42,.96]],
       [5,[[4.10,5.27,19.12],[5.15,5.35,19.17],[5.82,5.20,19.83]],.12,[1.10,.40,.85]],
       [6,[],.055,[1.11,.43,.88]]],
     forks:[[0,1,[[3.50,2.33,20.74],[4.54,2.58,21.15]],.07,[.76,.30,.57]],[1,1,[[6.43,2.57,18.33],[6.93,2.48,18.18]],.075,[.66,.30,.55]],[3,1,[[1.72,5.18,19.05],[1.03,5.43,19.60]],.075,[.76,.34,.68]],[4,1,[[1.90,6.12,21.62],[1.45,6.17,22.19]],.075,[.78,.36,.70]],[5,1,[[5.26,5.43,20.25],[5.01,5.49,20.75]],.06,[.72,.30,.65]]],
     curtains:[[0,[.33,-.10,-.29]], [1,[.25,-.13,.11]], [2,[.27,-.11,-.30]], [3,[-.35,-.12,.12]],[3,[.08,-.10,.10]],[3,[.48,-.12,-.10]],[4,[-.30,-.15,.12]],[4,[.11,-.13,.27]],[4,[.56,-.10,-.06]],[5,[.26,-.11,.19]]]},
    {trunk:[[14.06,.22,19],[14.43,.89,19.05],[14.81,1.78,18.83],[14.39,2.66,18.60],[13.45,3.54,18.36],[12.98,4.37,18.75],[12.52,5.39,19.25]],
     limbs:[
       [1,[[14.96,1.65,19.61],[15.69,2.04,19.79],[16.10,2.27,19.83]],.17,[1.00,.33,.78]],
       [2,[[13.96,2.30,19.66],[13.37,2.55,20.22],[12.58,2.74,20.28]],.18,[1.15,.37,.81]],
       [3,[[13.66,3.16,18.13],[11.98,4.17,17.45],[10.42,4.20,17.10]],.22,[1.11,.37,.86]],
       [4,[[13.89,3.92,19.07],[14.56,4.06,20.16],[15.42,3.89,20.46]],.14,[1.04,.37,.87]],
       [5,[[12.29,4.54,18.65],[11.47,4.85,18.49],[10.83,4.96,18.57]],.12,[1.10,.39,.80]],
       [6,[],.055,[1.07,.44,.88]]],
     forks:[[0,1,[[16.12,2.30,19.0],[16.70,2.53,18.85]],.07,[.72,.30,.61]],[1,1,[[12.95,2.71,19.60],[12.08,2.90,19.45]],.08,[.74,.31,.56]],[2,1,[[11.76,4.15,17.03],[11.32,3.96,16.77]],.08,[.65,.26,.56]],[2,1,[[11.42,4.19,17.64],[10.85,4.05,17.44]],.07,[.68,.28,.57]],[3,1,[[14.72,4.16,19.46],[15.6,4.22,19.40]],.06,[.76,.32,.60]]],
     curtains:[[0,[.35,-.11,.20]],[1,[.22,-.12,.32]],[3,[.25,-.10,-.10]],[4,[.28,-.10,.26]],[5,[.20,-.10,.32]]]}
  ];
  // Centripetal-like interpolated sections with matching tangents at the knots.
  const sculptPoint=(pts,u)=>{
    const k=Math.min(pts.length-2,Math.max(0,Math.floor(u*(pts.length-1)))),t=u*(pts.length-1)-k;
    const a=pts[Math.max(0,k-1)],b=pts[k],c=pts[k+1],d=pts[Math.min(pts.length-1,k+2)];
    return b.map((v,i)=>.5*((2*v)+(-a[i]+c[i])*t+(2*a[i]-5*v+4*c[i]-d[i])*t*t+(-a[i]+3*v-3*c[i]+d[i])*t*t*t));
  };
  function sculptWood(G,p,pts,r0,r1,pal,steps=(pts.length-1)*8){
    const sides=9,rings=[],buckets=[[],[],[]];
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
    let U;
    for(let i=0;i<=steps;i++){
      const t=i/steps,q=sculptPoint(pts,t),a=sculptPoint(pts,Math.max(0,t-.001)),b=sculptPoint(pts,Math.min(1,t+.001)),N=unit(b.map((v,j)=>v-a[j]));
      if(!U)U=unit(cross(N,Math.abs(N[1])>.9?[1,0,0]:[0,1,0]));
      else U=unit(U.map((v,j)=>v-N[j]*U.reduce((s,w,k)=>s+w*N[k],0)));
      const V=cross(N,U),r=r1+(r0-r1)*(1-t)**1.12;
      rings.push(Array.from({length:sides},(_,j)=>{const a=j*TAU/sides,rr=r*(1+.085*Math.sin(j*3.1+t*4));return q.map((v,k)=>v+rr*(Math.cos(a)*U[k]+Math.sin(a)*V[k]));}));
    }
    for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides;buckets[j%5===0?1:j%4===0?2:0].push(rings[i][j],rings[i+1][k],rings[i+1][j],rings[i][j],rings[i][k],rings[i+1][k]);}
    buckets.forEach((v,i)=>G.tri(p,v,pal[i]));
  }
  function livingCurtain(G,root,anchor,kind,seed,pal,pendants){
    const [x,y,z]=anchor,stair=x>.38&&x<2.15&&z>14.22&&z<21.63;
    const floor=stair?botY(z+13.71):z>=21.64?B.floor:.04;
    const length=y-floor-.10-(seed%3)*.19;if(length<.55)return;
    const vine=G.group(root,...anchor);vine.dynamic=true;vine.livingCurtain=true;
    const side=seed%2?1:-1,end=[side*.10,-length,.07*Math.sin(seed)];
    const c1=[side*.18,-length*.25,.13],c2=[-side*.14,-length*.73,-.10];
    bough(G,vine,[0,0,0],c1,c2,end,.027,.009,pal[0],Math.ceil(length*5));
    const count=Math.ceil(length/.18);
    for(let j=0;j<count;j++){
      const u=(j+.5)/count,q=boughPoint([0,0,0],c1,c2,end,u),side=j%2?1:-1,angle=j*2.399+seed,sz=.75+.30*rand(seed*13+j),dx=Math.cos(angle)*.19*sz,dz=Math.sin(angle)*.19*sz;
      const m=[q[0]+dx*.6,q[1]-.04,q[2]+dz*.6],tip=[q[0]+dx,q[1]-.17*sz,q[2]+dz],w=[-dz*.44,0,dx*.44];
      G.tri(vine,[q,m.map((v,k)=>v+w[k]),m,m,m.map((v,k)=>v+w[k]),tip],pal[2]);
      G.tri(vine,[q,m,m.map((v,k)=>v-w[k]),m,tip,m.map((v,k)=>v-w[k])],pal[1]);
      if(j%3===1||j===count-1)G.ball(vine,tip[0],tip[1]-.018,tip[2],.041*sz,.072*sz,.041*sz,pal[3],6,4,glow(.10));
    }
    pendants.push({vine,anchor,length,seed,rx:0,rz:0,last:-100,near:false});
  }
  function canopyTree(G,p,x,z,h,kind){
    const palettes=[["#6a8279","#86c7af","#caedd2","#f4d6d4"],["#87729a","#b29bd3","#e5b6e9","#ffc4dd"],["#a18b84","#dfb38c","#ffe4ae","#ffd1bb"]];
    const bark=[["#678079","#90a597","#4e6961"],["#877496","#b09bb8","#65566f"],["#a18b84","#c2aaa0","#76665e"]][kind];
    const pal=palettes[kind],spec=livingForms[kind],root=G.group(p);root.bonsaiKind=kind;
    const wood=G.group(root),foliage=G.group(root),curtains=G.group(root),moving=[],pendants=[];
    wood.bonsaiSkeleton=true;foliage.bonsaiFoliage=true;curtains.bonsaiCurtains=true;
    sculptWood(G,wood,spec.trunk,.38,.045,bark);
    for(let j=0;j<6;j++){const a=j*TAU/6;const q=spec.trunk[0];sculptWood(G,wood,[[q[0],.49,q[2]],[q[0]+.40*Math.cos(a),.31,q[2]+.40*Math.sin(a)],[q[0]+.80*Math.cos(a),.25,q[2]+.80*Math.sin(a)]],.13,.025,bark,10);}
    const pad=(at,size,idx,dir)=>{
      const n=G.group(foliage,...at);n.dynamic=true;moving.push(n);
      let [rx,ry,rz]=size;rx=Math.min(rx,at[0]-.20,25.8-at[0]);rz=Math.min(rz,at[2]-12.19,23.50-at[2]);
      const yaw=dir?Math.atan2(dir[2],dir[0]):0;
      const mass=(dx,dy,dz,a,b,c,col)=>{
        // A flattened, asymmetrical foliage pad with layered lobes and open undersides.
        const wx=at[0]+dx,wz=at[2]+dz,wy=at[1]+dy;
        a=Math.min(a,wx-.18,25.82-wx);c=Math.min(c,wz-12.18,23.52-wz);
        if(wx-a<2.18&&wz+c>14.3&&wz-c<21.6)b=Math.min(b,wy-botY(Math.min(21.6,wz+c)+13.71)-1.65);
        if(wz+c>21.60&&wy-b<5.0)c=Math.min(c,21.55-wz);
        if(a>.09&&b>.09&&c>.09)G.ball(n,dx,dy,dz,a,b,c,col,10,5,glow(.028));
      };
      mass(0,.20,0,rx*.81,ry*1.04,rz*.83,pal[1]);
      for(let k=0;k<7;k++){const q=k*TAU/7+yaw+.14*rand(idx*29+k),r=.40+.19*rand(k+idx*7);
        mass(Math.cos(q)*rx*r,.10+ry*(.19+.67*rand(k*5+idx)),Math.sin(q)*rz*r,rx*(.43+.16*rand(k+idx)),ry*(.79+.31*rand(k*4+idx)),rz*(.43+.18*rand(k*2+idx)),pal[1+(k+idx)%3]);}
      for(let k=0;k<3;k++){const q=k*TAU/3+yaw;mass(Math.cos(q)*rx*.24,.44+ry*.26,Math.sin(q)*rz*.28,rx*.43,ry*.74,rz*.42,pal[1+(k+idx)%3]);}
      for(let k=0;k<8;k++){const q=k*TAU/8+.25*idx,dx=Math.cos(q)*rx*.81,dz=Math.sin(q)*rz*.81;
        mass(dx,.13,dz,.14+.10*rand(k+idx),.095,.17,pal[3]);}
      return n;
    };
    const paths=[];
    spec.limbs.forEach(([origin,knots,r,size],i)=>{
      const pts=[spec.trunk[origin],...knots];paths.push(pts);const at=pts.at(-1);
      if(pts.length>1)sculptWood(G,wood,pts,r,.026,bark);
      pad(at,size,i,pts.length>1?at.map((v,k)=>v-pts[pts.length-2][k]):null);
    });
    spec.forks.forEach(([parent,origin,knots,r,size],i)=>{
      const pts=[paths[parent][origin],...knots];sculptWood(G,wood,pts,r,.015,bark);
      pad(pts.at(-1),size,12+i,pts.at(-1).map((v,k)=>v-pts[pts.length-2][k]));
    });
    spec.curtains.forEach(([idx,off],i)=>livingCurtain(G,curtains,paths[idx].at(-1).map((v,k)=>v+off[k]),kind,kind*17+i,pal,pendants));
    // A second set follows the fully forked boughs at the stair mid-point
    // and landing, plus an asymmetric ground-length cascade on each tree.
    const forkVeils=[[[1,[-.10,-.12,.04]],[1,[.26,-.12,.11]],[2,[.12,-.12,-.12]]],[[2,[-.16,-.12,.06]],[2,[.26,-.12,.10]],[3,[-.22,-.12,.10]],[3,[.27,-.12,.12]]],[[0,[.10,-.12,.19]],[1,[.13,-.12,.18]],[4,[.22,-.12,.12]]]][kind];
    forkVeils.forEach(([idx,off],i)=>livingCurtain(G,curtains,spec.forks[idx][2].at(-1).map((v,k)=>v+off[k]),kind,kind*17+i+31,pal,pendants));
    // Long, yielding vines are visual only. A localized spring bends them
    // away from Fiji and relaxes after she passes; no movement/camera capture.
    let lastT=null,lastSound=-100;
    return (t,still,s)=>{
      const dt=lastT===null||t<lastT||t-lastT>.5?0:Math.max(0,t-lastT);lastT=t;
      moving.forEach((n,i)=>{n.r[2]=still?0:.028*Math.sin(t*(.36+i*.017)+i*.8+kind);n.r[0]=still?0:.021*Math.cos(t*.41+i*1.13+kind);});
      const live=s?.room==="coonglove"&&s.z>=25.71&&s.x<84.4;
      const py=live?(s.cgSurface==="mezzanine"?B.floor:s.cgSurface==="gardenStair"?botY(s.z):0):0;
      for(const v of pendants){
        const [x,y,z]=v.anchor,dx=live?x+58-s.x:99,dz=live?z+13.71-s.z:99,dist=Math.hypot(dx,dz),reach=live&&py+1.65>y-v.length&&py+.28<y;
        const amount=reach?Math.max(0,1-dist/.91):0,sign=dx===0?(v.seed%2?1:-1):Math.sign(dx);
        const fx=amount*(dist>.05?dx/dist:sign)*.78,fz=amount*(dist>.05?dz/dist:.15)*.78;
        const smooth=dt?1-Math.exp(-dt*(amount>0?12:2.5)):1;
        v.rz+=(fx-v.rz)*smooth;v.rx+=(-fz-v.rx)*smooth;
        v.vine.r[2]=still?0:v.rz+.052*Math.sin(t*.58+v.seed*1.53);
        v.vine.r[0]=still?0:v.rx+.035*Math.cos(t*.43+v.seed*1.68);
        if(!still&&amount>.37&&!v.near&&t-lastSound>1.0){window.TuesdaySound?.canopySound?.("rustle",.45+amount*.35,Math.max(-.7,Math.min(.7,dx)));lastSound=t;}
        v.near=amount>.24;
      }
    };
  }
  // CG–BOT04A.R: physically anchored tendrils, pool-local contact and capped optical ripples.
  function breathingWater(G,R){
    const bark="#a18b84",leaf="#b6c9a7",petal="#ffd1bb";
    const anchors=[[11.32,3.96,16.77],[10.42,4.20,17.10],[10.85,4.05,17.44]];
    // The water vines grow from the three authored Sunveil branch endpoints.
    // The original water tendrils remain at their approved positions.
    const vines=anchors.map((a,i)=>{
      const segments=[],leaves=[];
      for(let j=0;j<12;j++){const n=G.cylinder(R,0,0,0,.018*(1-j*.052),.022*(1-j*.052),1,5,bark);n.dynamic=true;segments.push(n);
        if(j<10){const g=G.group(R);g.dynamic=true;const side=j%2===0?1:-1,sz=.69+.31*rand(i*12+j),tip=[side*.33*sz,-.23*sz,.035],mid=[side*.17*sz,-.10*sz,.052];
          G.tri(g,[[0,0,0],[mid[0],mid[1]+.06,mid[2]+.055],mid,mid,[mid[0],mid[1]+.06,mid[2]+.055],tip],j%3?leaf:petal);
          G.tri(g,[[0,0,0],mid,[mid[0],mid[1]-.052,mid[2]-.045],mid,tip,[mid[0],mid[1]-.052,mid[2]-.045]],j%3?"#649780":"#c7a8ca");
          if(j%3===0){strut(G,g,tip,[tip[0],tip[1]-.12,tip[2]],.009,leaf);G.ball(g,tip[0],tip[1]-.13,tip[2],.037,.066,.037,petal,6,4,glow(.08));}leaves.push([j,g]);}}
      const bead=G.ball(R,0,0,0,.025,.064,.025,"#d4fff6",6,4,glow(.42));bead.dynamic=true;
      const dew=G.ball(R,0,0,0,.024,.058,.024,"#dbfff3",6,4,glow(.48));dew.dynamic=true;dew.visible=false;
      return {a,i,segments,leaves,bead,dew,wet:false,dewCycle:null};
    });
    const ripples=Array.from({length:8},()=>{const root=G.group(R);root.dynamic=true;root.visible=false;root.coastGround=7;
      const rings=[0,1].map(i=>{const n=G.group(root,0,i*.003,0);n.dynamic=true;n.opacity=.2;ring(G,n,0,0,0,1,.028,i?"#ffd6f0":"#b6fff2",40,glow(.65));return n;});
      const drops=Array.from({length:3},()=>{const n=G.ball(root,0,0,0,.018,.026,.018,"#dcfff6",6,3,glow(.65));n.dynamic=true;return n;});
      return {root,rings,drops,at:-100,max:0};});
    let lastAudio=-100,lastTime=null,lastRustle=-100;
    const audible=(kind,x,z,s,t,force=false)=>{if(s?.room!=="coonglove"||s.z<25.71||s.x>84.4)return;const dx=x+58-s.x,dz=z+13.71-s.z,y=s.cgSurface==="mezzanine"?B.floor:s.cgSurface==="gardenStair"?botY(s.z):0,dist=Math.hypot(dx,dz,y*.65);if(dist>=12)return;const level=Math.pow(Math.max(0,1-dist/12),1.15),face=s.face||0,pan=Math.max(-.85,Math.min(.85,(dx*Math.cos(face)-dz*Math.sin(face))/6));if(force||t-lastAudio>.43){window.TuesdaySound?.canopySound?.(kind,level,pan);lastAudio=t;}};
    const emit=(x,z,t,s,kind="touch")=>{
      if(!waterAt(x+58,z+13.71))return;
      const available=2.13-Math.hypot(x-10,z-16);if(available<.14)return;
      const r=ripples.reduce((a,b)=>a.at<=b.at?a:b);r.at=t;r.root.p=[x,-.061,z];r.max=Math.min(.83,available-.035);
      audible(kind,x,z,s,t);
    };
    return (t,still,s)=>{
      const discontinuity=lastTime===null||t<lastTime||t-lastTime>.6;lastTime=t;
      if(discontinuity){ripples.forEach(r=>r.at=-100);lastAudio=-100;lastRustle=t;}
      vines.forEach(v=>{
        const {a,i}=v,phase=t*(.49+i*.063)+i*2.20;
        // Most of the cycle hangs above the water; a slow lowering touches the surface.
        const dip=still?0:Math.pow(Math.max(0,Math.cos(phase)),5);
        const end=[a[0]+(still?0:.22*Math.sin(phase*.77)),.35-.51*dip,a[2]+(still?0:.13*Math.sin(phase*.91))];
        const wind=still?i*.85:phase*.63+i;
        const point=u=>[a[0]+(end[0]-a[0])*u+.30*Math.sin(Math.PI*u)*Math.sin(wind+u*2.1),a[1]+(end[1]-a[1])*u,a[2]+(end[2]-a[2])*u+.23*Math.sin(Math.PI*u)*Math.cos(wind+u*1.8)];
        v.segments.forEach((n,j)=>{let p=point(j/12),q=point((j+1)/12),d=q.map((x,k)=>x-p[k]);n.p=p.map((x,k)=>(x+q[k])/2);n.s[1]=Math.hypot(...d)+.012;n.r[2]=-Math.atan2(-d[0],-d[1]);n.r[0]=Math.atan2(-d[2],Math.hypot(d[0],d[1]));});
        v.leaves.forEach(([j,n])=>{n.p=point((j+.5)/12);n.r[2]=still?0:.20*Math.sin(phase+j*.47);n.r[1]=still?0:.35*Math.sin(phase*.7+j);});
        v.bead.p=end.slice();v.bead.visible=end[1]>-.08;
        const wet=!still&&end[1]<=-.081&&waterAt(end[0]+58,end[2]+13.71);
        if(wet&&!v.wet&&!discontinuity)emit(end[0],end[2],t,s);if(!wet&&v.wet&&!still&&!discontinuity)audible("lift",end[0],end[2],s,t);v.wet=wet;
        const m=morningDew(s?.skyHours??12),period=12+i*2.1,clock=t+i*3.81,cycle=Math.floor(clock/period),age=clock-cycle*period;
        const falling=!still&&m>.20&&age<.85;v.dew.visible=falling;
        if(falling){const u=age/.85;v.dew.p=[a[0],a[1]-(a[1]+.095)*u*u,a[2]];v.dew.opacity=m*.85;}
        if(!still&&m>.20&&age>=.85&&age<1.06&&v.dewCycle!==cycle&&!discontinuity){emit(a[0],a[2],t,s,"dew");v.dewCycle=cycle;}
        if(discontinuity)v.dewCycle=cycle;
      });
      if(!still&&s?.room==="coonglove"&&t-lastRustle>15){lastRustle=t;const closest=trees.reduce((a,b)=>Math.hypot(a[0]+58-s.x,a[1]+13.71-s.z)<Math.hypot(b[0]+58-s.x,b[1]+13.71-s.z)?a:b);audible("rustle",closest[0],closest[1],s,t);}
      ripples.forEach(r=>{
        const age=t-r.at;r.root.visible=!still&&age>=0&&age<1.65;if(!r.root.visible)return;
        r.rings.forEach((n,i)=>{const u=Math.max(0,Math.min(1,(age-i*.23)/1.38));n.visible=age>=i*.23&&u<1;const size=.045+r.max*(1-Math.pow(1-u,1.48))*.94;n.s=[size,1,size];n.opacity=.62*Math.pow(1-u,1.35);});
        r.drops.forEach((n,i)=>{const u=age/.40;n.visible=u<1;if(n.visible){const a=i*TAU/3;n.p=[.13*u*Math.cos(a),.13*4*u*(1-u),.13*u*Math.sin(a)];n.opacity=(1-u)*.8;}});
      });
    };
  }
  // Dawn moisture is a local phenomenon beneath the canopy, never a global fog override.
  const morningDew=hours=>{const h=((hours%24)+24)%24,e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};return e((h-4.25)/1.2)*(1-e((h-7.15)/3.55));};
  function dewGarden(G,R){
    const fog=[],drops=[];
    for(const [x,z,rx,rz] of [[3.8,13.9,1.55,1.25],[4.0,18.8,1.75,1.45],[13.6,18.8,1.55,1.35],[8.6,17.9,1.15,.74],[11.8,17.8,1.05,.64],[5.2,21.1,1.3,.45]]){
      const n=G.group(R,x,.47,z);n.dynamic=true;n.visible=false;
      G.ball(n,0,0,0,rx,.30,rz,"#bce5d7",12,6,mat("botanicaMist"));G.ball(n,.16,.19,-.12,rx*.7,.22,rz*.64,"#e3d7e9",10,5,mat("botanicaMist"));fog.push({n,x,z});
    }
    const glass=G.group(R);glass.dynamic=true;glass.visible=false;
    for(let i=0;i<39;i++){
      const side=i%2,x=side?.14:8.1+(i%19)*.88,z=side?12.35+(i%19)*.53:23.51,y=.48+rand(i+40)*1.12;
      const n=G.ball(glass,x,y,z,.021,.046+rand(i+80)*.035,.022,"#d6f8ee",5,3,glow(.26));drops.push(n);
    }
    // Glints on leaf tips and in the drip garden; opacity follows the same dawn curve.
    for(let i=0;i<18;i++){const a=i*2.399,x=4.05+1.45*Math.cos(a),z=18.9+1.18*Math.sin(a);
      G.ball(glass,x,5.32+.25*Math.sin(a*2),z,.027,.052,.027,"#ebfff8",6,3,glow(.35));}
    return (t,still,s)=>{const m=morningDew(s?.skyHours??12);glass.visible=m>.008;glass.opacity=m*.65;
      fog.forEach(({n,x,z},i)=>{n.visible=m>.008;n.opacity=m*(.16+.035*Math.sin(i*2.4));n.p=[x+(still?0:.11*Math.sin(t*.13+i)),.47+(still?0:.05*Math.sin(t*.16+i*1.2)),z+(still?0:.09*Math.cos(t*.15+i))];});};
  }
  function hangingGarden(G,R){
    const h=B.floor,edge=21.6,far=B.end-.10,left=B.deck[0]-58,right=B.deck[1]-58,chrome="#c9c3d7",nacre="#b5d6cf",pink="#ffd0e5";
    const loft=G.group(R);loft.dynamic=true;let glowTone=0;
    // Plank-like nacre deck and gently scalloped edge; the open center frames the pool.
    G.box(loft,(left+right)/2,h-.10,(edge+far)/2,right-left,.2,far-edge,"#8b999d",{texture:"metal"});
    for(let x=left+.2;x<right;x+=.64)G.box(loft,x,h+.005,(edge+far)/2,.025,.01,far-edge-.06,"#b7c9c3");
    const gap=[B.stair[0]-58-.035,B.stair[1]-58+.035];
    for(const [a,b] of [[left,gap[0]],[gap[1],right]]){
      const count=Math.max(1,Math.ceil((b-a)/1.45));
      for(let j=0;j<=count;j++){const x=a+(b-a)*j/count;G.box(loft,x,h+.49,edge,.055,.98,.055,chrome);G.ball(loft,x,h+.98,edge,.065,.065,.065,pink,6,3,glow(.6));
        if(j<count){const next=a+(b-a)*(j+1)/count;pane(G,loft,[x,h+.14,edge],[next,h+.14,edge],[next,h+.88,edge],[x,h+.88,edge],nacre,.16);}}
      for(const y of [h+.12,h+1.02])strut(G,loft,[a,y,edge],[b,y,edge],.038,chrome,glow(.27));
    }
    for(const x of [left,right]){strut(G,loft,[x,h+1.02,edge],[x,h+1.02,far],.036,chrome);G.box(loft,x,h+.49,edge+.86,.055,.98,.055,chrome);}
    for(const x of [7.8,16.4,24.8]){G.cylinder(loft,x,h/2,23.15,.075,.12,h,8,chrome,{texture:"metal"});G.light?.(loft,x,h-.20,22.2,pink,3.5,.61,{day:.04,sample:()=>({color:poolColours[glowTone].map((v,i)=>v*.65+[.33,.26,.28][i]),power:.68})});}
    // Stair is the same footprint and slope as the movement surface.
    const [a,b,c,d]=B.stair,xa=a-58,xb=b-58,z0=c-13.71,z1=d-13.71,n=24;
    for(let j=0;j<n;j++){const z=z0+(j+.5)*(z1-z0)/n,y=(j+1)*h/n;
      G.box(loft,(xa+xb)/2,y-.074,z,xb-xa,.148,(z1-z0)/n+.023,"#8c9eab",{texture:"metal"});
      G.box(loft,(xa+xb)/2,y+.007,z-(z1-z0)/n*.45,xb-xa-.08,.018,.036,"#c5ffec",glow(.7));}
    for(const x of [xa,xb]){strut(G,loft,[x,.02,z0],[x,h,z1],.07,chrome,{texture:"metal"});strut(G,loft,[x,.97,z0],[x,h+.97,z1],.035,chrome);
      for(let j=0;j<=6;j++){const z=z0+j*(z1-z0)/6,y=j*h/6;strut(G,loft,[x,y,z],[x,y+.97,z],.029,chrome);}}
    // Growing bench C uses the same physical trays and genetic system as A/B.
    G.box(loft,13.55,h+.45,23.04,6.9,.90,.72,"#859b96");G.box(loft,13.55,h+.92,23.04,6.94,.12,.82,"#d1d9cf");
    for(let i=16;i<24;i++){const [x,z]=garden.point(i);G.box(loft,x-58,h+.99,z-13.71,.70,.12,.69,"#4a514e");}
    for(const x of [7.65,17.8,19.7,23.0,24.6]){plant(G,loft,x,h,23.08,.67,Math.floor(x),true);}
    G.box(loft,22.82,h+.24,23.08,1.65,.48,.56,"#8998ae");G.box(loft,22.82,h+.49,23.08,1.66,.12,.59,"#f0c8de");
    // Trailing strands from the glass rail, without entering walkable headspace.
    const trails=[];
    for(let i=0;i<15;i++){const x=2.7+i*1.52;if(x>24.8)continue;const v=G.group(loft,x,h-.05,edge-.08);v.dynamic=true;trails.push(v);
      for(let j=0;j<7+(i%3);j++){const y=-j*.145,z=.05*Math.sin(j*1.7+i);if(j)strut(G,v,[.10*Math.sin((j-1)*1.5+i),-(j-1)*.145,.05*Math.sin((j-1)*1.7+i)],[.10*Math.sin(j*1.5+i),y,z],.016,"#5e9385");
        G.ball(v,.1*Math.sin(j*1.5+i)+(j%2?.10:-.10),y,z,.13,.069,.083,j%3?"#a0d8bc":"#f1c3dc",6,3,glow(.19));}}
    return (t,still,s)=>{glowTone=s?.poolTone||0;trails.forEach((n,i)=>{n.r[2]=still?0:.075*Math.sin(t*(.43+i*.017)+i);n.r[0]=still?0:.045*Math.cos(t*.52+i*1.7);});};
  }
  function pollinationStation(G,R){
    const x=19.6,z=22.82,base=G.group(R,x,0,z),chrome="#c5c3d3",nacre="#c4e8db";
    G.box(base,0,.41,0,3.35,.82,.88,"#778e91",{texture:"metal"});G.box(base,0,.89,0,3.42,.14,.94,chrome,{texture:"metal"});
    G.box(base,0,.55,-.45,3.15,.085,.03,"#b9f8e8",glow(.8));
    const seedColours=["#8bffe4","#ffa4d1","#d0b4ff"];
    for(const side of [-1,1]){G.cylinder(base,side*1.05,1.0,0,.29,.34,.12,12,chrome,{texture:"metal"});
      const cup=G.group(base,side*1.05,1.28,0);cup.dynamic=true;cup.opacity=.55;G.ball(cup,0,0,0,.22,.28,.22,side<0?seedColours[0]:seedColours[1],12,6,glow(.38));ring(G,base,side*1.05,1.55,0,.24,.035,chrome,16);}
    G.cylinder(base,0,1.08,0,.49,.53,.32,14,chrome,{texture:"metal"});
    const core=G.group(base,0,1.55,0);core.dynamic=true;G.ball(core,0,0,0,.24,.32,.24,"#f5cde8",10,6,glow(.8));
    for(let k=0;k<3;k++){const g=G.group(core);g.r[0]=k*.78;g.r[2]=k*.62;ring(G,g,0,0,0,.43,.023,seedColours[k],32,glow(.82));}
    G.light?.(base,0,1.55,0,nacre,3.1,.64,{day:.1});
    sign(G,base,0,.38,-.477,1.78,.22,"P O L L I N A T I O N",Math.PI,"#485962","#daf8e7");
    // Seed library in the widened rear garden.
    for(let i=0;i<3;i++){G.box(R,9.75,.42+i*.47,22.90,3.75,.075,.66,chrome);for(let j=0;j<8;j++){const xx=8.15+j*.46;G.cylinder(R,xx,.57+i*.47,22.90,.107,.115,.25,8,seedColours[(i+j)%3],glow(.17));G.cylinder(R,xx,.71+i*.47,22.90,.119,.119,.035,8,chrome);}}
    const motes=Array.from({length:15},(_,j)=>{const n=G.group(base);n.dynamic=true;G.ball(n,0,0,0,.039,.057,.039,seedColours[j%3],6,3,glow(.95));return n;});
    return (t,still)=>{const {age,kind}=garden.flashState(),active=age>=0&&age<3.3,v=active?Math.sin(Math.PI*Math.min(1,age/3.3)):0;
      const c=garden.kinds[kind][2];core.r[1]=still?0:t*(active?1.4:.46);core.p[1]=1.55+(still?0:.045*Math.sin(t*1.7)+.14*v);core.s=[1+v*.43,1+v*.43,1+v*.43];core.tint=active?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255*1.2):[1,1,1];
      motes.forEach((n,j)=>{n.visible=active&&!still;if(n.visible){const a=j*2.399+age*2.4,r=.22+.72*v;n.p=[r*Math.cos(a),1.34+age*.38+.12*Math.sin(a),r*Math.sin(a)];}});
    };
  }
  function waterRings(G,p,x,y,z,r){const arr=[];for(let i=0;i<3;i++){const n=G.group(p,x,y+.014+i*.002,z);n.dynamic=true;n.opacity=.24;ring(G,n,0,0,0,r,.027, i===1?C.pink:C.mint,32,glow(.65));arr.push(n);}return arr;}
  function layer(G,p,n){const g=G.group(p);g.dynamic=true;g.coastGround=n;return g;}
  function buildLand(G,p){
    const terrain=layer(G,p,2),shoreRocks=layer(G,p,2.5);surface(G,terrain,shore,-.012,["#504655","#49404e","#514755","#4c4351","#584d5a"],2.0);
    const cliffs=[];shore.forEach((a,i)=>{const b=shore[(i+1)%shore.length];cliffs.push([a[0],-.012,a[1]],[b[0],-.012,b[1]],[b[0],-1.22,b[1]],[a[0],-.012,a[1]],[b[0],-1.22,b[1]],[a[0],-1.22,a[1]]);});G.tri(layer(G,p,1),cliffs,"#302e40");
    // Shore edge glints, small dark rocks set outside the accessible walking envelope.
    for(let i=0;i<shore.length;i++){const a=shore[i],b=shore[(i+1)%shore.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let j=.16;j<l;j+=1.18){const t=j/l,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      if(dry(x+.45,z)&&dry(x-.45,z)&&dry(x,z+.45)&&dry(x,z-.45))continue;
      if(x>53.0&&x<55.0&&z>21.2&&z<25.45)continue;
      G.ball(shoreRocks,x,-.46,z,.28+rand(i*30+j)*.22,.35+rand(i+j)*.19,.34,"#3c394a",6,3);
    }}
    path(G,layer(G,p,3));
    // Meridian stand (30 Dec 2026): taller pedestal with a bright mint beacon,
    // orbit rings and a light pillar. It pulses softly and becomes very bright
    // while Jelly echoes or when Fiji must inspect it to unlock Coonglove & Glass.
    G.box(p,54.875,.18,24.02,.27,.36,.13,C.dark);
    G.box(p,54.875,.37,24.02,.34,.06,.19,C.trim);const panelLight=G.box(p,54.875,.406,24.02,.24,.013,.13,C.mint,glow(.95));
    panelLight.dynamic=true;p.panelLight=panelLight;
    G.box(p,54.875,.78,24.02,.15,.72,.15,C.dark);
    G.box(p,54.875,.45,24.02,.20,.05,.20,C.trim);
    G.box(p,54.875,1.17,24.02,.25,.07,.25,C.trim);
    const beacon=G.ball(p,54.875,1.40,24.02,.15,.21,.15,C.mint,10,6,glow(1));beacon.dynamic=true;
    const core=G.ball(p,54.875,1.40,24.02,.075,.12,.075,"#f2fffb",8,5,glow(1));core.dynamic=true;
    const column=G.box(p,54.875,1.98,24.02,.085,.98,.085,C.mint,glow(.85));column.dynamic=true;column.opacity=.14;
    const standRings=[0,1,2].map(i=>{const g=G.group(p,54.875,1.40,24.02);g.dynamic=true;ring(G,g,0,0,0,.32+i*.13,.020,C.mint,28,glow(1));g.opacity=.55;return g;});
    standRings[1].r[0]=1.05;standRings[2].r[2]=1.1;
    const standHalo=G.group(p,54.875,2.34,24.02);standHalo.dynamic=true;ring(G,standHalo,0,0,0,.46,.034,C.mint,32,glow(1));standHalo.opacity=.5;
    // Small permanent ball that shows once the giant orb fades away.
    const seed=G.ball(p,54.875,1.40,24.02,.15,.21,.15,C.mint,10,6,glow(1));seed.dynamic=true;
    const seedCore=G.ball(p,54.875,1.40,24.02,.075,.12,.075,"#f2fffb",8,5,glow(1));seedCore.dynamic=true;
    p.meridian={beacon,core,seed,seedCore,column,rings:standRings,halo:standHalo};
    for(let i=0;i<8;i++)G.box(p,46+i*1.03,.016,23.94,.20,.017,.055,i%3?C.mint:C.lav,glow(.8));
    // Landscape plots on dry ground, away from path and doors.
    for(const [x,z,s,seed] of [[59.16,11.5,.85,1],[62.9,10.5,1,2],[74.38,9.5,.8,3],[56.2,29.55,.85,4],[57.75,34.85,.90,5]])plant(G,p,x,0,z,s,seed,true);
    for(let i=0;i<10;i++){let x=64+i*.9,z=7.1+.58*Math.sin(i*1.5);if(insidePoly(x,z,shore))plant(G,p,x,-.005,z,.72,i,false);}
  }
  function buildDeck(G,p){const base=layer(G,p,1),top=layer(G,p,3),strips=layer(G,p,4),piles=layer(G,p,.5);for(const [a,b,c,d] of decks){
      // Tiled top in separate triangles; structural sides preserve 0.48 m thickness.
      G.box(base,(a+b)/2,-.25,(c+d)/2,b-a,.46,d-c,"#5f465c",mat("pavers",b-a,d-c));
      tiled(G,top,a,b,c,d,0,"#8a6b80",1.45);for(let x=a+.1;x<b;x+=1.15)G.box(strips,x,.006,(c+d)/2,.025,.009,d-c,"#634e65");
      for(let x=a+.5;x<b;x+=3.6)for(const z of [c+.24,d-.24])G.box(piles,x,-1.44,z,.30,1.92,.30,C.dark);
    }
    const a=26,b=51.333333,c=11.737778,d=15.682222,e=47.555556,f=22.071111,g=45.388889,h=53.388889,k=24.404444;
    // Only exposed edges. No rail at internal joins or land connection. The south
    // rail at the gulf mouth has a gate opening at x 47.25..50.75.
    const gx0=47.25,gx1=50.75,gh=(gx1-gx0)/2;
    for(const [p0,p1] of [[[a-.22,c],[b,c]],[[a-.22,d],[e,d]],[[b,c],[b,f]],[[e,d],[e,f]],[[g,f],[e,f]],[[b,f],[h,f]],[[g,f],[g,k]],[[g,k],[gx0,k]],[[gx1,k],[h,k]]])rail(G,p,p0,p1);
    for(const x of [gx0,gx1]){G.box(p,x,.55,k,.15,1.10,.15,C.dark);G.box(p,x,1.13,k,.23,.08,.23,C.trim);G.ball(p,x,1.23,k,.09,.09,.09,C.mint,glow(.9));}
    const gateLeaf=dir=>{const n=G.group(p,dir>0?gx0:gx1,1.04,k);n.dynamic=true;const w=gh-.06,cx=dir*w/2;
      G.box(n,cx,-.04,0,w,.085,.085,C.trim);G.box(n,cx,-1.0,0,w,.07,.07,C.dark);G.box(n,cx,-.52,0,w,.045,.045,C.trim);
      G.box(n,dir*(w-.045),-.52,0,.09,1.0,.09,C.dark);
      const pane=G.box(n,cx,-.52,0,w-.14,.86,.028,C.mint,glow(.45));pane.dynamic=true;pane.opacity=.26;
      const strip=G.box(n,cx,-.9,.03,w-.2,.03,.03,C.mint,glow(1));strip.dynamic=true;strip.opacity=.92;
      G.ball(n,dir*(w-.1),-.52,.04,.055,.055,.055,C.light,6,4,glow(.95));
      return n;};
    p.quayGate={leaves:[{n:gateLeaf(1),dir:1,hx:gx0},{n:gateLeaf(-1),dir:-1,hx:gx1}]};
    for(const [x,z] of [[30,11.97],[37.3,15.46],[44.6,11.97],[51.02,16.65],[47.78,20.6],[45.65,24.14],[52.98,24.12]])lamp(G,p,x,z);
    // Flush gold seam marks transition in material, not access control.
    G.box(p,26.025,.014,(c+d)/2,.065,.026,d-c-.11,C.trim,glow(.38));
    for(let i=0;i<12;i++){const x=27.5+i*1.8;G.box(p,x,.017,13.71,.27,.023,.065,[C.pink,C.mint,C.lav,C.light][i%4],glow(.43));}
    for(let i=0;i<5;i++)G.box(p,49.45,.017,16.5+i*1.25,.065,.022,.32,[C.pink,C.mint,C.lav,C.light][i%4],glow(.43));
  }
  function sign(G,p,x,y,z,w,h,text,angle=0,bg="#493d4e",fg="#ffe1bb"){const n=G.sign(p,x,y,z,w,h,text,bg,fg);n.r[1]=angle;return n;}
  function panelWall(G,p,x1,z1,x2,z2,low,high,openings=[]){
    // Each glazed bay has independent alpha, and thin champagne mullions.
    const L=Math.hypot(x2-x1,z2-z1),ux=(x2-x1)/L,uz=(z2-z1)/L,at=(t,y)=>[x1+ux*t,y,z1+uz*t],breaks=[0,L];
    for(let t=1.6;t<L-.10;t+=1.6)breaks.push(t);for(const [a,b] of openings)breaks.push(a,b);
    breaks.sort((a,b)=>a-b);const B=breaks.filter((t,i)=>i===0||t-breaks[i-1]>.025);
    for(let i=0;i<B.length-1;i++){const a=B[i],b=B[i+1],m=(a+b)/2,door=openings.some(q=>m>q[0]&&m<q[1]),lo=door?0:low,roof=typeof high==="function"?high(m/L):high;
      if(!door){
        strut(G,p,at(a,low/2),at(b,low/2),low*.5,"#b5a4bd");
      }
      // Door glazing, including above-door transom, is deliberately clear.
      const bottom=door?.11:low+.05,top=door?2.3:roof-.09;
      if(!door&&top>bottom)pane(G,p,at(a+.035,bottom),at(b-.035,bottom),at(b-.035,top),at(a+.035,top),door?"#b4e7e3":"#c5e9e3",door?.13:.105);
      if(door&&roof>2.38)pane(G,p,at(a+.035,2.37),at(b-.035,2.37),at(b-.035,roof-.07),at(a+.035,roof-.07),"#c5e9e3",.105);
      if(door){strut(G,p,at(a,2.33),at(b,2.33),.035,"#c9b8cc");}
      else {strut(G,p,at(a,low+.045),at(b,low+.045),.028,"#c9b8cc");strut(G,p,at(a,Math.min(2.30,roof-.23)),at(b,Math.min(2.30,roof-.23)),.023,"#c9b8cc");}
    }
    // No posts in middle of the door opening except the lightweight door meeting rail.
    for(const t of B){if(openings.some(q=>t>q[0]+.04&&t<q[1]-.04))continue;const roof=typeof high==="function"?high(t/L):high;strut(G,p,at(t,.03),at(t,roof),.046,"#c9b8cc");}
    const h0=typeof high==="function"?high(0):high,h1=typeof high==="function"?high(1):high;
    strut(G,p,at(0,h0),at(L,h1),.067,"#c9b8cc");
    
  }

  function buildSliders(G,R){
    const pairs=[];
    for(const d of sliders){
      const {axis,width,h,y}=d,cx=d.x-58,cz=d.z-13.71,L=width/2;
      const parent=G.group(R,cx,y,cz),leaves=[];
      const at=(u,v)=>axis==="x"?[u,v,0]:[0,v,u];
      // A small flush track and headbar connect to the existing jambs.
      strut(G,parent,at(-width/2,.06),at(width/2,.06),.035,"#b7a8c2");
      strut(G,parent,at(-width/2,h+.02),at(width/2,h+.02),.06,"#c9b8cc");
      for(const side of [-1,1]){
        const n=G.group(parent);n.dynamic=true;leaves.push({n,side});
        const l=-L/2+.018,r=L/2-.018;
        pane(G,n,at(l,.08),at(r,.08),at(r,h-.035),at(l,h-.035),"#b5e3e4",.24);
        for(const u of [l,r])strut(G,n,at(u,.07),at(u,h-.025),.038,"#cbbbd2");
        for(const v of [.06,h-.025])strut(G,n,at(l,v),at(r,v),.045,"#cbbbd2");
        strut(G,n,at(-side*(L/2-.16),Math.min(1.05,h*.45)),at(-side*(L/2-.16),Math.min(1.40,h*.59)),.045,"#f2dbcf",glow(.18));
      }
      pairs.push({d,leaves});
    }
    return function update(s){
      for(const {d,leaves} of pairs){
        const v=doorAmount(s,d.id),ease=v*v*(3-2*v);
        for(const {n,side} of leaves){n.p[d.axis==="x"?0:2]=side*(d.width/4+ease*(d.width/2+.045));n.p[d.axis==="x"?2:0]=.034;}
      }
    };
  }
  // Pastel storm-glass melt: glowing watercolour washes, sliding rivulets and
  // rotating rings that cling to the glass envelope of Coonglove & Glass in storms.
  const MELT=["#b19ae5","#ed9dcc","#f5d7a1","#94e5c8","#84cde9","#a99ae8","#e69ccc"];
  const meltRGB=MELT.map(c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)/255));
  const meltMixRGB=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  function meltColor(t){const q=((t%MELT.length)+MELT.length)%MELT.length,a=Math.floor(q),f=q-a;return meltMixRGB(meltRGB[a],meltRGB[(a+1)%MELT.length],f);}
  function buildStormGlass(G,R){
    const melt=[];let seed=0;const rnd=()=>rand(++seed*1.37+3.1);
    // Wall sections in shop-local metres: u along the wall, y up, c at the wall plane.
    const walls=[
      {axis:"x",c:0,off:.035,segs:[[.45,7.65],[10.15,15.55]],bot:.30,top:()=>3.78},
      {axis:"z",c:0,off:.035,segs:[[.45,4.25],[6.75,11.55]],bot:.30,top:p=>3.78+.45*(p/12)},
      {axis:"z",c:26,off:-.035,segs:[[.45,8.6]],bot:.30,top:()=>4.30},
      {axis:"x",c:20,off:-.035,segs:[[.45,25.55]],bot:.30,top:()=>8.20},
      {axis:"z",c:0,off:.035,segs:[[12.40,19.60]],bot:.30,top:p=>7.55+.65*((p-12)/8)},
      {axis:"z",c:26,off:-.035,segs:[[12.40,19.60]],bot:.30,top:p=>7.55+.65*((p-12)/8)},
      {axis:"x",c:12,off:.035,segs:[[.45,12.75]],bot:.35,top:()=>7.35}
    ];
    function anchor(w,u,y){const n=w.axis==="x"?G.group(R,u,y,w.c+w.off):G.group(R,w.c+w.off,y,u);if(w.axis==="z")n.r[1]=-Math.PI/2;n.dynamic=true;n.visible=false;n.opacity=0;return n;}
    function addWash(w,u,y0,width,height,hue,phase){
      const n=anchor(w,u,y0),cols=8,rows=3,verts=[],colors=[],grid=[];
      for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
        const fx=c/cols,fy=r/rows,env=Math.sin(fx*Math.PI);
        const top=height/2+height*(.10*Math.sin(fx*6.8+phase)+.05*Math.sin(fx*12.3+phase*2));
        const bot=-height/2+height*(.11*Math.sin(fx*5.9+phase*1.4+.8)+.04*Math.sin(fx*14.1+phase));
        grid.push([(fx-.5)*width*(.86+.14*env),bot+(top-bot)*fy,0,meltColor(hue+fx*2.2+fy*1.5)]);
      }
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
        const A=grid[r*(cols+1)+c],B=grid[r*(cols+1)+c+1],C=grid[(r+1)*(cols+1)+c+1],D=grid[(r+1)*(cols+1)+c];
        for(const q of [A,B,C,A,C,D]){verts.push([q[0],q[1],0]);colors.push(q[3]);}
      }
      G.tri(n,verts,MELT[0],{glow:.40,vertexColors:colors});
      melt.push({kind:"wash",n,phase,y0,tilt:(rnd()-.5)*.08,opacity:.30+.14*rnd()});
    }
    function addDrip(w,u,topY,bottomY,hue,phase){
      const len=Math.min(2.4,.55+rnd()*1.25),width=.10+rnd()*.10,n=anchor(w,u,topY),rows=5,cols=2,verts=[],colors=[],grid=[];
      for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
        const f=r/rows,side=(c/cols-.5)*2;
        const taper=f<.14?Math.sin((f/.14)*Math.PI/2):Math.max(.16,1-.82*Math.pow((f-.14)/.86,1.15));
        const wig=Math.sin(f*6.5+phase)*width*.42,ww=Math.max(.008,width*.5*taper*(1+.16*Math.sin(f*8+phase*2+c))*.9);
        grid.push([wig+side*ww,-len*f,0,meltColor(hue+f*2.8+Math.sin(f*5+phase)*.5)]);
      }
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
        const A=grid[r*(cols+1)+c],B=grid[r*(cols+1)+c+1],C=grid[(r+1)*(cols+1)+c+1],D=grid[(r+1)*(cols+1)+c];
        for(const q of [A,B,C,A,C,D]){verts.push([q[0],q[1],0]);colors.push(q[3]);}
      }
      G.tri(n,verts,MELT[0],{glow:.36,vertexColors:colors});
      melt.push({kind:"drip",n,topY,bottomY,len,speed:.055+rnd()*.075,phase,tilt:(rnd()-.5)*.10,opacity:.68+rnd()*.25});
    }
    function addSwirl(w,u,y,radius,hue,phase){
      const n=anchor(w,u,y),verts=[],colors=[],seg=24,bands=[[.96,.74],[.62,.42],[.34,.16]];
      for(let b=0;b<bands.length;b++){
        const ro=bands[b][0]*radius,ri=bands[b][1]*radius,wob=th=>1+.075*Math.sin(th*3+phase+b*.9)+.04*Math.sin(th*5-phase*1.2+b);
        for(let k=0;k<seg;k++){
          const a=k/seg*TAU,c=(k+1)/seg*TAU,pa=wob(a),pc=wob(c);
          const A=[ro*Math.cos(a)*pa,ro*Math.sin(a)*pa,0],B=[ro*Math.cos(c)*pc,ro*Math.sin(c)*pc,0],C=[ri*Math.cos(c)*pc,ri*Math.sin(c)*pc,0],D=[ri*Math.cos(a)*pa,ri*Math.sin(a)*pa,0];
          const ca=meltColor(hue+a/TAU*3.4+b*1.3),cb=meltColor(hue+c/TAU*3.4+b*1.3);
          for(const [q,col] of [[A,ca],[B,cb],[C,cb],[A,ca],[C,cb],[D,ca]]){verts.push(q);colors.push(col);}
        }
      }
      G.tri(n,verts,MELT[0],{glow:.44,vertexColors:colors});
      melt.push({kind:"swirl",n,phase,tilt:(rnd()-.5)*.14,spin:(rnd()<.5?-1:1)*(.10+rnd()*.10),opacity:.24+.12*rnd()});
    }
    for(const w of walls)for(const [u0,u1] of w.segs){
      const span=u1-u0,topMin=Math.min(w.top(u0),w.top(u1)),bot=w.bot,h=Math.max(.9,topMin-bot);
      const washCount=Math.max(1,Math.round(span/2.5));
      for(let j=0;j<washCount;j++){
        const cu=u0+(j+.5)*span/washCount+(rnd()-.5)*.25,ww=Math.min(3.1,span/washCount*.98)*(.92+.12*rnd()),hh=Math.min(h*.72,1.7+rnd()*1.5);
        const lo=bot+hh/2+.15,hi=topMin-hh/2-.15,cy=hi>lo?lo+rnd()*(hi-lo):(bot+topMin)/2;
        addWash(w,cu,cy,ww,hh,rnd()*7,rnd()*TAU);
      }
      const dripCount=Math.max(3,Math.round(span*.82));
      for(let j=0;j<dripCount;j++)addDrip(w,u0+(j+rnd())*span/dripCount,topMin-.06,bot+.10,(rnd()*3+j*.7)%7,rnd()*TAU);
      const swirlCount=Math.max(1,Math.round(span/6.5));
      for(let j=0;j<swirlCount;j++){
        const r=Math.min(1.25,h*.24,span/swirlCount*.32);
        if(r<.45)continue;
        const cu=u0+(j+.5)*span/swirlCount+(rnd()-.5)*.4,lo=bot+r+.3,hi=topMin-r-.15,cy=hi>lo?lo+rnd()*(hi-lo):(bot+topMin)/2;
        addSwirl(w,cu,cy,r,rnd()*7,rnd()*TAU);
      }
    }
    return melt;
  }
  // CG-RES01 design port: pearl/champagne structure, tall ocean glass, opaque sloped roof,
  // recessed shelves and a continuous exterior stair to the balcony.
  function residence(G,R){
    const Y=A.floor,lo=A.low,hi=A.high,pearl="#c9b8cc",steel="#948aa7",glass="#bce3df",h=(z)=>roofY(z+13.71);
    const beam=(a,b,w=.055,c=pearl,o)=>strut(G,R,a,b,w,c,o);
    const B=(x,y,z,w,hh,d,c,o)=>G.box(R,x,y,z,w,hh,d,c,o);
    const upperDeck=G.group(R);upperDeck.dynamic=true;
    function slab(a,b,c,d,y,col="#b3a1b8"){
      // Segment the slab so PS1 software painter sorting has no long, intersecting faces.
      for(let x=a;x<b-.001;x+=1.4)for(let z=c;z<d-.001;z+=1.4){
        const u=Math.min(b,x+1.4),v=Math.min(d,z+1.4);
        quad(G,R,[x,y-.25,z],[u,y-.25,z],[u,y-.25,v],[x,y-.25,v],col);
      }
      for(const [x,z,X,Z] of [[a,c,b,c],[a,d,b,d],[a,c,a,d],[b,c,b,d]]){
        const n=Math.ceil(Math.hypot(X-x,Z-z)/1.4);
        for(let i=0;i<n;i++){const t=i/n,u=(i+1)/n,x0=x+(X-x)*t,z0=z+(Z-z)*t,x1=x+(X-x)*u,z1=z+(Z-z)*u;
          quad(G,R,[x0,y-.25,z0],[x1,y-.25,z1],[x1,y,z1],[x0,y,z0],col);
        }
      }
      if(a===26)tiled(G,y>0?upperDeck:R,a,b,c,d,y+.003,col,.70);
    }
    slab(12,26,2,12,Y);
    slab(12,26,-1.27,2,Y,"#bfb1c3");
    slab(26,28.25,-1.27,.54,Y,"#b6a8be");
    slab(26,28.25,8.64,10.94,.0,"#a091a6");
    for(let i=0;i<20;i++){
      const x=12.35+i*.70,c=i%4===0?"#bcaec5":i%4===1?"#c8bacd":i%4===2?"#c1b2c6":"#cabed0";
      tiled(G,upperDeck,x-.35,x+.35,2,12,Y+.008,c,.70);
      tiled(G,upperDeck,x-.35,x+.35,-1.27,2,Y+.008,i%2?"#bbaac3":"#cbbad1",.70);
    }
    // Architectural columns reveal the new upper volume as a genuine addition.
    for(const x of [12.06,25.94])for(const z of [.07,11.93])B(x,Y/2-.14,z,.18,Y-.28,.18,steel);
    for(const x of [12.1,26.0])for(const z of [2,12]){
      beam([x,Y,z],[x,h(z),z],.085);
    }
    // Side walls, lower opaque privacy panels + full-height sloped glazing.
    for(const x of [12,26]){
      for(let i=0;i<10;i++)B(x,Y+.67,2.5+i,.16,1.34,1,"#b5a4bd");
      for(let i=0;i<5;i++){const a=2+i*2,b=a+2;
        pane(G,R,[x,Y+1.34,a],[x,h(a)-.07,a],[x,h(b)-.07,b],[x,Y+1.34,b],"#a4c5d7",.17);
        beam([x,Y+1.34,a],[x,Y+1.34,b],.045);
        beam([x,Y,a],[x,h(a),a],.055);
      }beam([x,hi,2],[x,lo,12],.10,steel);
    }
    // Tall glass ocean facade, two open sliding panels and a long transom.
    const north=[12,14.30,16.65,17.75,20.25,22.30,24.2,26];
    for(let i=0;i<north.length-1;i++){
      const a=north[i],b=north[i+1],door=a===17.75;
      const base=door?Y+2.6:Y+.09;
      pane(G,R,[a+.035,base,2],[b-.035,base,2],[b-.035,hi-.07,2],[a+.035,hi-.07,2],glass,door?.12:.135);
      beam([a,Y,2],[a,hi,2],.057);
    }beam([26,Y,2],[26,hi,2],.057);
    beam([17.75,Y+2.6,2],[20.25,Y+2.6,2],.055,steel);
    beam([12,hi,2],[26,hi,2],.105,steel);beam([12,Y+.055,2],[17.75,Y+.055,2],.04);beam([20.25,Y+.055,2],[26,Y+.055,2],.04);
    // Low greenhouse-facing wall and view into the pool.
    for(let x=12;x<26;x+=2){const b=Math.min(x+2,26);
      pane(G,R,[x+.04,Y+.12,12],[b-.04,Y+.12,12],[b-.04,lo-.07,12],[x+.04,lo-.07,12],"#b4dece",.15);
      beam([x,Y,12],[x,lo,12],.055);
    }
    beam([12,lo,12],[26,lo,12],.08,steel);beam([12,Y+.10,12],[26,Y+.10,12],.07);
    const editRoof=upperDeck.editRoof=G.group(R);editRoof.dynamic=true;
    const roofBeam=(a,b,w=.055,c=pearl,o)=>strut(G,editRoof,a,b,w,c,o);
    // Solid full-angle roof. Double-sided quads, defined exactly at 26 degrees.
    for(let x=12;x<26;x+=2){
      let b=Math.min(26,x+2),p=[x-.07,h(1.84)+.10,1.84],q=[b+.07,h(1.84)+.10,1.84],r=[b+.07,h(12.16)+.10,12.16],s=[x-.07,h(12.16)+.10,12.16];
      quad(G,editRoof,p,q,r,s,x%4===0?"#b8b1c6":"#c4bbcf");
      quad(G,editRoof,s.map((v,i)=>i===1?v-.075:v),r.map((v,i)=>i===1?v-.075:v),q.map((v,i)=>i===1?v-.075:v),p.map((v,i)=>i===1?v-.075:v),"#e1d5e6",glow(.10));
      roofBeam([x,h(1.84),1.84],[x,h(12.16),12.16],.068,steel);
    }
    roofBeam([26,h(1.84),1.84],[26,h(12.16),12.16],.068,steel);
    for(const x of [14.1,23.9])roofBeam([x,h(3)-.14,3],[x,h(10.8)-.14,10.8],.035,"#ffe2c6",glow(.95));
    for(const x of [12.15,25.85])beam([x,Y+.08,2],[x,Y+.08,12],.045,"#ead3bf",glow(.35));
    // Balcony and landings: actual glass guarding plus unobstructed access to stair.
    function guard(a,b,base=Y){
      const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/1.45));
      for(let i=0;i<n;i++){const p=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],q=[a[0]+(b[0]-a[0])*(i+1)/n,a[1]+(b[1]-a[1])*(i+1)/n];
        pane(G,R,[p[0],base+.10,p[1]],[q[0],base+.10,q[1]],[q[0],base+1.12,q[1]],[p[0],base+1.12,p[1]],glass,.22);
        beam([p[0],base,p[1]],[p[0],base+1.17,p[1]],.039,steel);
      }
      beam([b[0],base,b[1]],[b[0],base+1.17,b[1]],.039,steel);
      beam([a[0],base+1.17,a[1]],[b[0],base+1.17,b[1]],.045,pearl);
    }
    guard([12,-1.27],[28.25,-1.27]);guard([12,-1.27],[12,2]);guard([26,.54],[26,2]);guard([28.25,-1.27],[28.25,.54]);
    guard([28.25,8.64],[28.25,10.94],0);guard([28.25,10.94],[26,10.94],0);
    // Two rails up the stair, modelled treads with a continuous support ramp for Fiji.
    const n=A.risers,run=8.1/n,rise=Y/n;
    for(let i=0;i<n;i++){
      const z=8.64-run*(i+.5),y=rise*(i+1);
      B(27.125,y-.12,z,2.19,.24,run+.008,i%2?"#a79aac":"#bbacc2");
      B(27.125,y+.012,z+run/2-.043,2.14,.024,.05,i%3===0?"#efdbc5":"#8e829a",i%3===0?glow(.68):undefined);
      if(i%3===0)for(const x of [26.04,28.2])beam([x,y-.07,z],[x,y+1.10,z],.035,steel);
    }
    for(const x of [26.04,28.2]){
      beam([x,0,8.64],[x,Y,.54],.09,steel);beam([x,1.16,8.64],[x,Y+1.16,.54],.052,pearl);
      beam([x,.50,8.64],[x,Y+.50,.54],.026,steel);
    }
    for(const [x,z] of [[28.10,.0],[26.05,.0],[28.10,4.65],[28.10,8.37]]){
      const y=z<.54?Y:Math.max(.1,Y*(8.64-z)/8.1);
      B(x,y/2,z,.16,y,.16,steel);
    }
    // CG–RES01 / 002 furniture, using the main game's mesh primitives.
    upperDeck.pieces=layout.map(([x,z,r],i)=>{
      const n=G.group(R,12+x,Y+.012,2+z);n.dynamic=true;n.r[1]=r*Math.PI/180;
      const TAU=Math.PI*2,lamps=true,time="night";
      const box=(x,y,z,w,h,d,c,a,g=0)=>G.box(n,x,y,z,w,h,d,c,glow(g));
      const cyl=(x,y,z,r,h,c,k=16,t=r,a,g=0)=>G.cylinder(n,x,y,z,t,r,h,k,c,glow(g));
      const ell=(x,y,z,w,h,d,c,k,j,a,g=0)=>G.ball(n,x,y,z,w,h,d,c,k,j,glow(g));
      const beam=(a,b,w,c,o,g=0)=>strut(G,n,a,b,w/2,c,glow(g));
function plant(x,y,z,scale=1){cyl(x,y+.19*scale,z,.26*scale,.38*scale,"#b6c2cb",9,.34*scale);cyl(x,y+.39*scale,z,.29*scale,.04*scale,"#474253",10);for(let i=0;i<7;i++){let a=i*TAU/7,dx=Math.cos(a)*.4*scale,dz=Math.sin(a)*.4*scale,top=y+(.7+.22*Math.sin(i*2))*scale;beam([x,y+.38*scale,z],[x+dx,top,z+dz],.035*scale,"#6ca49e");const c=i%3===0?"#b5d7b1":i%3===1?"#85bdac":"#5e9f9c";ell(x+dx,top,z+dz,.23*scale,.09*scale,.16*scale,c,7,3)}}
function lamp(x,y,z,scale=1){cyl(x,y+.045*scale,z,.22*scale,.09*scale,"#9489ad",12);cyl(x,y+.29*scale,z,.032*scale,.43*scale,"#a99ac1",10);
 const shade=G.group(n,x,y,z);shade.dynamic=true;upperDeck.bedside=shade;
 G.cylinder(shade,0,.52*scale,0,.18*scale,.28*scale,.35*scale,16,"#ffffff",glow(.94));
 G.ball(shade,0,.37*scale,0,.10*scale,.05*scale,.1*scale,"#ffffff",10,5,glow(1));
 shade.tint=[1,.76,.46];shade.lampSample={color:[1,.76,.46],power:.82};
 G.light?.(shade,0,.34*scale,0,"#ffdfa8",7.3,1.75,{follow:true,day:.38,priority:3,sample:()=>({color:shade.lampSample.color,power:shade.lampSample.power*1.75})});
 G.light?.(shade,0,.75*scale,0,"#ffdfa8",4.2,.65,{follow:true,day:.38,priority:2,sample:()=>({color:shade.lampSample.color,power:shade.lampSample.power*.65})});
}
function speaker(x,y,z){box(x,y+.35,z,.46,.7,.47,"#38334b");box(x,y+.35,z-.245,.38,.6,.02,"#201f38");for(let d of [.19,.08]){let Y=y+(d>.1?.28:.55);ell(x,Y,z-.26,d,d,.03,"#766b85",12,5);ell(x,Y,z-.29,d*.55,d*.55,.025,"#302a45",10,5)}}
function bed(){
 box(0,.23,0,3.7,.46,3.35,"#766b90");box(0,.48,0,3.5,.17,3.15,"#e3d8e4");box(0,.63,.18,3.39,.18,2.56,"#dbb4d0");box(0,.75,.83,3.42,.12,1.5,"#a6cad0");
 for(let i=0;i<6;i++)box(0,.817,.16+i*.24,3.40,.018,.045,"#c9e0de");box(0,.65,-1.55,3.8,.85,.16,"#a99db8");for(let x of [-.85,.85]){box(x,.72,-1.04,1.42,.30,.72,x<0?"#f0c6da":"#b6a3d2");box(x,.865,-1.04,1.28,.035,.59,x<0?"#f8d9e7":"#cbbae3")}
 box(1.23,.83,.45,.65,.07,.75,"#e3c7dd");box(1.23,.875,.45,.57,.025,.64,"#f5dbe6");
}
function vanity(){
 box(0,.68,0,2.6,.16,1.15,"#f0bdd8");for(let x of [-.99,.99]){box(x,.31,0,.37,.61,.95,"#bba4c9");for(let z of [-.38,.04,.4])box(x,.32,z,.24,.06,.09,"#e8d3e5")}
 box(0,1.30,.42,1.65,1.0,.08,"#957fae");box(0,1.30,.365,1.48,.84,.025,"#bde3e4",1,.17);
 for(let x of [-.73,.73])beam([x,.89,.32],[x,1.71,.32],.05,lamps?"#fff0d8":"#c4b8d0",1,lamps?1:.08);
 for(let i=0;i<8;i++){let x=-1.03+(i%4)*.2,z=-.29+Math.floor(i/4)*.22;cyl(x,.85,z,.065,.24,i%3===0?"#b6d8d8":i%3===1?"#de9ec7":"#b0a1d0",8,.06);box(x,.99,z,.10,.06,.10,"#efe0e4")}
 box(.65,.81,-.10,.55,.08,.35,"#9b94b9");for(let i=0;i<5;i++)box(.43+i*.11,.875,-.1,.07,.05,.19,["#f2abc0","#f7e5af","#a9ded0","#b9abdc","#afd9ef"][i]);
 cyl(0,.23,-.75,.4,.46,"#926f9e",12);cyl(0,.5,-.75,.52,.13,"#e0b4d6",12);
}
function cabinet(){
 box(0,1.07,.39,2.15,2.14,.15,"#4d475f");for(const x of [-1.025,1.025])box(x,1.07,0,.1,2.14,.96,"#4d475f");box(0,2.09,0,2.15,.1,.96,"#4d475f");box(0,.26,0,2.13,.52,.96,"#4d475f");for(let yy of [.49,1.06,1.64]){box(0,yy,-.12,2.05,.10,.99,"#867b9b");for(let i=0;i<6;i++){let x=-.85+i*.21, H=.26+(i%3)*.08;box(x,yy+.08+H/2,-.41,.16,H,.16,["#d0b3c9","#729da9","#a49ac1","#d5c7d5"][i%4])}}
 ell(.68,1.88,-.23,.21,.25,.21,"#9fcad3",10,6,1,.12);cyl(.67,1.19,-.20,.23,.1,"#a4a1bf",10);box(0,.26,-.52,1.9,.33,.05,"#756a88");box(0,.26,-.58,.29,.045,.04,"#cec3d6");
}
function sofa(){box(0,.21,0,3.4,.42,1.25,"#6b8b9c");box(0,.45,.45,3.4,.62,.32,"#94b6c0");for(let x of [-1.45,1.45])box(x,.48,0,.33,.55,1.22,"#a8ccd0");for(let i=-1;i<=1;i++){box(i*.89,.52,-.12,.85,.19,.83,"#b5d2d4");box(i*.89,.68,.34,.83,.38,.22,"#b0c7cd")}box(-1.03,.83,.23,.58,.47,.23,"#e6bbd2");box(1.05,.82,.23,.60,.42,.23,"#b4a0cd");}
function table(){for(let x of [-.55,.55])for(let z of [-.38,.38])beam([x,.02,z],[x*.85,.44,z*.9],.11,"#797b98");cyl(0,.48,0,.73,.12,"#c3e2df",16,.73,1,.12);cyl(0,.558,0,.4,.025,"#a19ab6",14);box(-.14,.595,.1,.37,.04,.27,"#c2a5cf");cyl(.28,.65,-.14,.09,.14,"#efd8dc",10,.10);}
function crt(){box(0,.31,0,2.8,.62,1.0,"#827591");box(0,.72,0,2.8,.12,1.04,"#c0b4c8");box(0,1.12,0,1.15,.76,.85,"#a49ab4");box(0,1.12,-.44,.92,.58,.05,"#34344d");box(0,1.12,-.473,.81,.47,.02,time==="night"?"#85bfc5":"#8e8aaf",1,.55);for(let i=0;i<5;i++)box(0,.93+i*.085,-.489,.78,.012,.012,"#d7dbec",1,.22);speaker(-.98,.79,0);speaker(.98,.79,0);box(0,.32,-.51,.9,.18,.05,"#3a354e");const lights=upperDeck.lights=G.group(n);lights.dynamic=true;
for(let i=0;i<4;i++)G.box(lights,-.2+i*.14,.32,-.554,.08,.032,.01,"#bde9d3",glow(.92));
const tape=upperDeck.tape=G.group(n,0,.53,-.54);tape.dynamic=true;
G.box(n,0,.53,-.517,.65,.102,.05,"#281e38");
G.box(tape,0,0,0,.54,.067,.22,"#f4b6cf");G.box(tape,0,0,-.112,.34,.042,.009,"#fff0d8");
upperDeck.meters=Array.from({length:9},(_,j)=>{const bar=G.group(n,-.32+j*.08,.94,-.506);bar.dynamic=true;G.box(bar,0,.16,0,.049,.32,.014,j%3?"#b0ffdf":"#ffd4e9",glow(.9));return bar})}
function shelf(){box(0,.5,0,3.3,.16,.7,"#d0b9d0");for(let x of [-1.4,1.4])box(x,.25,0,.095,.45,.58,"#8e849f");for(let i=0;i<3;i++){cyl(-.78+i*.23,.69,.02,.1,.17,["#abd5dd","#b8add5","#e6c3d6"][i],10,.13,1,.12)}}

      const garden=()=>{plant(0,0,-.25,1.7);plant(.3,0,.35,.9)};
      const nightstand=()=>{box(0,.27,0,.8,.54,.75,"#9b90b0");lamp(0,.55,0,1.05)};
      [bed,vanity,cabinet,sofa,table,crt,shelf,garden,nightstand][i]();
      return n;
    });
    for(let j=0;j<6;j++)B(19.65,Y+.022,8.28+j*.36,2.28,.012,.065,"#dfccd9");
    // Integrated empty wall shelves for collectibles. Placement UI belongs to the next pass.
    for(const y of [Y+.65,Y+1.25,Y+1.85])B(12.39,y,8.35,.64,.095,2.02,"#d7bfd2");
    for(let z of [7.37,9.33])B(12.35,Y+1.25,z,.60,1.31,.07,"#b8a3c0");
    upperDeck.rosewater=window.Rosewater?.make(G,R);
    // Balcony seating and sparse potted garden; keep door and stairs clear.
    B(24.6,Y+.30,.54,.90,.60,.70,"#9894b2");G.ball(R,24.6,Y+.65,.54,.48,.11,.38,"#b9d8d5",9,4);
    plant(G,R,12.95,Y,-.07,.95,2,true);
    plant(G,R,21.90,Y,1.02,.82,3,true);
    // Warm window glow and ceiling accent (local geometry, no global tone changes).
    beam([12.1,Y+.06,1.95],[25.9,Y+.06,1.95],.024,"#f7dec9",glow(.8));
    return upperDeck;
  }

  // CG-BOT01. Two rows of eight, with established parent plants in 0, 3 and 6.
  const garden=(()=>{
    const kinds=[
      ["Tidebell","A bell holds a bead of water beneath each petal. Tide Mint makes the beads shine.","#78ffe2","✧"],
      ["Guava Lantern","Its pink husks open around a second, smaller sun. Guava Pink brightens the core.","#ffa1bf","✿"],
      ["Orchid Orbit","The crown tilts on a thread of silver. Orchid Violet lights its satellites.","#c6a2ff","✴"],
      ["Pearl Parasol","A mint cup cradles a little sun. Its coral skirt sheds a necklace of dew.","#ffb69f","☂"],
      ["Ember Eclipse","Guava petals catch an orbiting spark. The light passes through the seams.","#ff99d7","☀"],
      ["Tidal Lyre","Six water strings hang beneath a turning blue arch.","#93d9ff","♢"],
      ["Honey Corona","A golden second flower opens where the seed pod should be.","#ffe587","♛"],
      ["Twin Venus","Two luminous satellites split away from a single pink heart.","#f9bcff","∞"],
      ["Polar Choir","A second meridian rises through the first. Eight bright motes hover above the strings.","#affff3","❄"]
    ];
    // Order independent. A rare is always a bonus alongside the regular hybrid.
    const pairs=[[0,1],[1,2],[0,2]],tone=[0,1,2,2,0,1,2,0,1];
    function chance(a,r,light){
      return a.misses[r]>=5?1:light===tone[3+r]?.20:.05;
    }
    function cross(a,left,right,light,random=Math.random){
      const r=pairs.findIndex(([x,y])=>x===left&&y===right||x===right&&y===left);
      if(r<0||!a.bag[left]||!a.bag[right]||a.bag[3+r]>=999||a.bag[6+r]>=999)return null;
      const rate=chance(a,r,light),bonus=rate===1||random()<rate;
      const seed=3+r,rare=bonus?6+r:null;
      const first=!a.known[r],firstRare=bonus&&!a.known[r+3];
      a.bag[left]--;a.bag[right]--;a.bag[seed]++;a.known[r]=true;
      a.misses[r]=bonus?0:a.misses[r]+1;
      if(bonus){a.bag[rare]++;a.known[r+3]=true}
      return {seed,rare,first,firstRare};
    }
    let flareAt=-Infinity,flareKind=3;
    const flash=k=>{flareAt=performance.now();flareKind=k;};
    const flashState=()=>({age:(performance.now()-flareAt)/1000,kind:flareKind});
    const count=24,level=i=>i<16?"ground":"mezzanine",label=i=>["A","B","C"][Math.floor(i/8)]+(i%8+1);
    const parent=i=>i<16&&i%8%3===0?(Math.floor(i%8/3)+Math.floor(i/8))%3:-1;
    const point=i=>i<16?[76.55+i%8*.83,i<8?26.76:32.91]:[68.52+(i-16)*.86,36.75];
    const valid=i=>Number.isInteger(i)&&i>=0&&i<count;
    const clamp=(v,n)=>Number.isFinite(v)?Math.min(n,Math.max(0,Math.floor(v))):0;
    // BOT03 · Save only active seconds. A closed game never ages a relationship.
    const phases=["New acquaintance","Recognition","Trust","At home"];
    const styles=["Dew","Spiral","Starfall"];
    const threshold=[0,5,25,60];
    const nickname=v=>typeof v==="string"?Array.from(v.replace(/[\u0000-\u001f\u007f]/g," ").trim()).slice(0,22).join(""):"";
    function record(old,id){
      return {name:nickname(old?.name),seconds:clamp(old?.seconds,60),style:[0,1,2].includes(old?.style)?old.style:id%3,
        light:[0,1,2].includes(old?.light)?old.light:-1};
    }
    const bond=(a,i)=>parent(i)>=0?a.roots[i]:a.beds[i]?.care;
    const phase=b=>!b?0:b.seconds>=60?3:b.seconds>=25?2:b.seconds>=5?1:0;
    function companion(){
      let last=null,partial=0;
      return (s,dt)=>{
        const i=nearest(s),a=i>=0?data(s):null,b=a&&bond(a,i);
        if(b!==last){partial=0;last=b}
        if(!b||b.seconds>=60||!Number.isFinite(dt)||dt<=0)return null;
        const before=phase(b);
        partial+=Math.min(.25,dt);
        if(partial<1)return null;
        partial-=1;b.seconds++;
        if(b.light===-1&&b.seconds>=5)b.light=s.poolTone||0;
        const after=phase(b);
        if(after===before&&b.seconds%5!==0)return null;
        const kind=parent(i)>=0?parent(i):a.beds[i].kind;
        return {changed:before!==after,stage:after,name:b.name||kinds[kind][0],i};
      };
    }
    function read(raw={},now=Date.now()){
      return {resting:Array.isArray(raw?.resting)?raw.resting.filter(q=>Number.isInteger(q?.kind)&&kinds[q.kind]).map((q,i)=>({kind:q.kind,care:record(q.care,i)})):[],serial:clamp(raw?.serial,10000000),roots:Array.from({length:count},(_,i)=>parent(i)>=0?record(raw?.roots?.[i],Math.floor(i/3)+Math.floor(i/8)):null),
        known:Array.from({length:6},(_,j)=>raw?.known?.[j]===true||clamp(raw?.bag?.[j+3],999)>0||Array.isArray(raw?.beds)&&raw.beds.slice(0,count).some((b,i)=>parent(i)<0&&b?.kind===j+3)),
        misses:pairs.map((_,j)=>clamp(raw?.misses?.[j],5)),bag:kinds.map((_,i)=>clamp(raw?.bag?.[i],999)),
        beds:Array.from({length:count},(_,i)=>{
          const p=raw?.beds?.[i];
          if(parent(i)>=0||!Number.isInteger(p?.kind)||!kinds[p.kind])return null;
          return {care:record(p.care,i),kind:p.kind,start:clamp(p.start,now),mist:p.mist===true,last:clamp(p.last,now)};
        }),picked:Array.from({length:count},(_,i)=>clamp(raw?.picked?.[i],now))};
    }
    const data=s=>s.garden||(s.garden=read());
    const progress=(p,now=Date.now())=>Math.min(1,Math.max(0,(now-p.start+(p.mist?30000:0))/90000));
    const remaining=(a,i,now=Date.now())=>{
      const p=a.beds[i],last=parent(i)>=0?a.picked[i]:p?.last;
      if(p&&progress(p,now)<1)return Math.ceil(90*(1-progress(p,now)));
      return last?Math.max(0,Math.ceil((last+60000-now)/1000)):0;
    };
    function act(a,i,op,k,now=Date.now()){
      if(!valid(i))return false;
      const p=a.beds[i],type=parent(i),id=type>=0?type:p?.kind;
      if(op==="take"&&id!=null&&!remaining(a,i,now)&&a.bag[id]<999){
        a.bag[id]++;if(p)p.last=now;else a.picked[i]=now;
      }else if(op==="sow"&&type<0&&!p&&Number.isInteger(k)&&kinds[k]&&a.bag[k]>0){
        a.bag[k]--;a.beds[i]={care:record(null,a.serial++),kind:k,start:now,mist:false,last:0};
      }else if(op==="mist"&&p&&!p.mist&&progress(p,now)<1)p.mist=true;
      else if(op==="move"&&p&&valid(k)&&k!==i&&parent(k)<0)[a.beds[i],a.beds[k]]=[a.beds[k],p];
      else if(op==="rest"&&p){a.resting.push({kind:id,care:p.care});a.beds[i]=null}
      else if(op==="wake"&&type<0&&!p&&Number.isInteger(k)&&k>=0&&k<a.resting.length){
        const [q]=a.resting.splice(k,1);a.beds[i]={...q,start:now,mist:false,last:0};
      }
      else if(op==="return"&&p&&!p.care.name&&!p.care.seconds&&a.bag[id]<999){a.bag[id]++;a.beds[i]=null}
      else return false;
      return true;
    }
    function nearest(s){
      if(s.room!=="coonglove"||!["ground","mezzanine"].includes(s.cgSurface))return -1;
      let best=-1,d=1.85;
      for(let i=0;i<count;i++){if(level(i)!==s.cgSurface)continue;const [x,z]=point(i),r=Math.hypot(s.x-x,s.z-z);if(r<d){d=r;best=i}}
      return best;
    }
    return {flash,flashState,count,level,label,bond,phase,phases,styles,threshold,nickname,companion,pairs,tone,chance,cross,kinds,parent,point,read,data,progress,remaining,act,nearest};
  })();

  function conservatory(G,R){
    const joint=(p,x=0,y=0,z=0)=>{const n=G.group(p,x,y,z);n.dynamic=true;return n};
    const gem=(p,x,y,z,r,c,h=r)=>G.ball(p,x,y,z,r,h,r,c,6,3,glow(.88));
    function blade(p,a,y,w,len,h,c,d){
      const pt=(r,b,v)=>[Math.cos(a)*r-Math.sin(a)*b,y+v,Math.sin(a)*r+Math.cos(a)*b];
      const o=pt(0,0,0),tip=pt(len,0,h),m=pt(len*.56,0,h*.72+.07),
        l=pt(len*.51,w,h*.54),r=pt(len*.51,-w,h*.54);
      G.tri(p,[o,l,m,m,l,tip],c,glow(.37));G.tri(p,[o,m,r,m,tip,r],d,glow(.48));
    }
    function specimen(base,k){
      const root=joint(base),h=[.88,.65,1.14,.83,.76,1.05][k],c=garden.kinds[k][2];
      const crown=joint(root,0,h,0);
      strut(G,root,[0,0,0],[0,h,0],.023,["#5abfbe","#ca837f","#877fc4"][k%3]);
      for(let j=0;j<8;j++)blade(root,j*2.4+k,j*.048,.085,.32+.07*Math.sin(j),.21+.12*Math.cos(j),
        ["#358b91","#598c7c","#6663a0"][k%3],["#95ffe2","#f7cf91","#a2cdf7"][k%3]);
      if(k===0){
        for(let j=0;j<7;j++){
          const a=j*TAU/7;
          blade(crown,a,0,.107,.35,-.18,"#48bea7",c);
          gem(crown,.34*Math.cos(a),-.22,.34*Math.sin(a),.035,"#fffbc3",.069);
        }
        gem(crown,0,.04,0,.086,"#fff8af");
      }else if(k===1){
        for(let j=0;j<10;j++)blade(crown,j*TAU/10,0,.11,j%2?.34:.23,j%2?.25:.44,"#eb5787",c);
        gem(crown,0,.26,0,.135,"#ffbc6d",.2);gem(crown,0,.47,0,.063,"#fffac8");
      }else if(k===2){
        const halo=G.group(crown);halo.r[2]=.57;
        ring(G,halo,0,0,0,.363,.023,c,18,glow(.9));
        for(let j=0;j<5;j++){
          const a=j*TAU/5;gem(halo,.35*Math.cos(a),0,.35*Math.sin(a),.05,"#ffe3f4");
          blade(crown,a,-.09,.076,.165,.36,"#8861dc",c);
        }
        gem(crown,0,.08,0,.091,"#ffcbec",.16);
      }else if(k===3){
        // Pearl lantern with a droplet fringe.
        for(let j=0;j<8;j++){
          const a=j*TAU/8;
          blade(crown,a,0,.102,.33,-.1,"#de679c","#ffbd94");
          blade(crown,a,.01,.081,.18,.28,"#39bfb9","#98ffe6");
          gem(crown,.30*Math.cos(a),-.18,.30*Math.sin(a),.035,"#89ffe6",.079);
        }
        gem(crown,0,.19,0,.111,"#fff196",.16);
      }else if(k===4){
        // Two opposing wings around an orbiting ember.
        for(let j=0;j<6;j++){
          const a=j*TAU/6;
          blade(crown,a,0,.11,j%2?.25:.35,j%2?.24:.44,"#ac59be","#ff93ac");
        }
        const halo=G.group(crown,0,.21,0);halo.r[2]=.31;
        ring(G,halo,0,0,0,.407,.023,"#fff0ad",22,glow(.93));
        gem(halo,.4,0,0,.062,"#ffe385");gem(crown,0,.26,0,.106,"#ffca65",.19);
      }else{
        const halo=G.group(crown,0,.03,0);halo.r[0]=.94;
        ring(G,halo,0,0,0,.315,.024,"#a6fdfb",22,glow(.91));
        for(let j=0;j<6;j++){
          const a=j*TAU/6;
          blade(crown,a,-.06,.093,.30,-.19,"#746ae0","#b792fd");
          gem(crown,.29*Math.cos(a),-.31,.29*Math.sin(a),.031,"#8be9ff",.092);
        }
        gem(crown,0,.09,0,.11,"#91e6f8",.153);
      }
      const extra=k>=3?joint(crown):null;
      if(k===3){
        for(let j=0;j<10;j++)blade(extra,j*TAU/10,.22,.061,.31,j%2?.18:.4,"#e99c4f","#fff6af");
        gem(extra,0,.48,0,.085,"#fffad7",.18);
      }else if(k===4){
        for(const side of [-1,1]){
          const wing=G.group(extra,side*.214,.445,0);wing.r[2]=side*-.74;
          ring(G,wing,0,0,0,.264,.028,"#f6baff",18,glow(.95));
          gem(wing,0,0,0,.099,"#ffd3fa",.135);
        }
        for(let j=0;j<6;j++)blade(extra,j*TAU/6,.27,.057,.13,.39,"#b88ef9","#fff8ff");
      }else if(k===5){
        for(let j=0;j<8;j++){
          const a=j*TAU/8;
          blade(extra,a,.05,.064,.26,.37,"#62cbff","#cafffc");
          gem(extra,.32*Math.cos(a),.42+.10*Math.cos(a*2),.32*Math.sin(a),.039,"#efffff");
        }
        const meridian=G.group(extra,0,.06,0);meridian.r[2]=1.3;
        ring(G,meridian,0,0,0,.38,.018,"#ffe1ff",20,glow(.92));
      }
      return {root,crown,extra};

    }
    const slots=Array.from({length:garden.count},(_,i)=>{
      const [x,z]=garden.point(i),base=G.group(R,x-58,1.056+(i>=16?B.floor:0),z-13.71),k=garden.parent(i);
      const pod=joint(base),species=k<0?[0,1,2,3,4,5].map(j=>specimen(base,j)):[];
      gem(pod,0,0,0,.078,"#ffffff",.122);
      ring(G,pod,0,0,0,.15,.019,"#ffffff",12,glow(.9));
      for(let j=0;j<3;j++)gem(pod,.13*Math.cos(j*2.1),.18+j*.048,.13*Math.sin(j*2.1),.022,"#fffeda");
      G.box(base,0,-.096,i<8?.494:-.494,.26,.06,.026,k>=0?garden.kinds[k][2]:"#eadab9",glow(.68));
      const foliage=joint(base);
      if(k>=0)plant(G,foliage,0,0,0,.65,(i%8)+(i<8?13.05:19.2),false);
      const heart=joint(base);
      for(let j=0;j<3;j++){
        const band=G.group(heart,0,.02*j,0);band.r[2]=.06*(j-1);
        ring(G,band,0,0,0,.245+j*.033,.012,"#fff3fd",24,glow(.98));
      }
      const motes=Array.from({length:13},(_,n)=>{
        const dot=joint(base),r=n%4===0?.039:.022;
        gem(dot,0,0,0,r,n%2?"#fff8d6":"#fffaff",r*1.35);
        if(n%4===0){
          G.box(dot,0,0,0,r*4,.011,.011,"#fff8da",glow(1));
          G.box(dot,0,0,0,.011,r*5,.011,"#fff8da",glow(1));
        }
        return dot;
      });
      return {pod,species,k,heart,motes,foliage};

    });
    return (t,still,s)=>{
      const a=garden.data(s),now=Date.now();
      slots.forEach(({pod,species,k,heart,motes,foliage},i)=>{
        const p=a.beds[i],type=k>=0?k:p?.kind;
        const b=garden.bond(a,i),level=garden.phase(b),[x,z]=garden.point(i);
        const dx=s.x-x,dz=s.z-z,dist=Math.hypot(dx,dz);
        const near=level&&s.room==="coonglove"&&s.cgSurface===garden.level(i)?Math.max(0,Math.min(1,(2.35-dist)/1.05)):0;
        const wave=still?0:Math.sin(t*2.1+i);
        const tint=poolColours[b?.light>=0?b.light:0];
        heart.visible=near>0;
        if(heart.visible){
          heart.p[1]=.06+.033*wave;heart.tint=tint;
          const size=near*(.82+.07*level+wave*.06);
          heart.s=[size,1,size];
        }
        const lean=still?0:near*level*.068;
        foliage.r[0]=lean*dz;foliage.r[2]=-lean*dx;
        foliage.tint=[1+near*.13,1+near*.33,1+near*.23];
        const reach=k>=0?.48:(.24+Math.min(1,garden.progress(p||{start:now},now)*1.42)*.63);
        motes.forEach((dot,n)=>{
          dot.visible=near>0&&level>=2&&n<(level===2?6:13);
          if(!dot.visible)return;
          const u=(n/(level===2?6:13)+(still?0:t*.24))%1;
          const angle=u*6.283*(b.style===1?2:1)+i;
          const curl=b.style===1?.15:.048;
          const w=level===3?.13+u*.8:.14;
          const y=b.style===0?.4*Math.sin(u*Math.PI):b.style===1?.14*Math.cos(angle):.46*(1-u);
          dot.p=[w*dx+(level===2?.35:curl)*Math.cos(angle),reach+(level===2?.2:0)+y-(level===3?reach*.98*w:.33*w),w*dz+(level===2?.35:curl)*Math.sin(angle)];
          const scale=near*Math.sqrt(Math.sin(Math.PI*u))*(level===3?1.24:1);
          dot.s=[scale,scale,scale];dot.tint=n%3?tint:[1,1,1];
        });
        pod.visible=type!=null&&!garden.remaining(a,i,now);
        const pulse=still?0:Math.sin(t*1.9+i);
        if(pod.visible){
          pod.p[1]=(k>=0?.78:[1.22,1.38,1.69,1.4,1.46,1.64,1.77,1.74,1.86][type])+pulse*.046;
          pod.tint=type<3?poolColours[type]:[1,3,5].map(n=>parseInt(garden.kinds[type][2].slice(n,n+2),16)/255);pod.r[1]=still?0:t*.75;
        }
        species.forEach(({root,crown,extra},j)=>{
          root.visible=(type>=6?type-3:type)===j;if(!root.visible)return;
          if(extra){extra.visible=type>=6;extra.r[1]=still?0:-t*.64}
          const v=garden.progress(p,now),scale=.18+.82*Math.min(1,v*1.42);
          root.s=[Math.sqrt(scale),scale,Math.sqrt(scale)];root.r[2]=pulse*.034-lean*dx;root.r[0]=lean*dz;
          crown.visible=v>.52;const open=.13+.87*Math.max(0,(v-.52)/.48);
          const lit=(s.poolTone||0)===garden.tone[type];
          crown.s=[open,open,open];crown.r[1]=still?0:t*(j===2?.63:.11);
          crown.tint=lit?[1.33+pulse*.14,1.33+pulse*.14,1.33+pulse*.14]:[.91,.91,.98];
        });
      });
    };
  }
  function building(G,p,inside){
    const R=G.group(p,58,0,13.71),live=[],rings=[]; const floor=layer(G,R,4),grids=layer(G,R,5);
    // Existing west atelier kept at original asset scale. East wing opens into the workshop.
    tiled(G,floor,0,26,0,12,.003,"#99787a",1.35);
    // True ocean opening in the conservatory floor: fill the square outside the circular inlet.
    const pX=10,pZ=16,r=2.39,Q=2.5;
    for(const [a,b,c,e] of [[0,26,12,13.5],[0,26,18.5,B.end],[0,7.5,13.5,18.5],[12.5,26,13.5,14.96],[12.5,26,17.04,18.5]])
      tiled(G,floor,a,b,c,e,.003,"#6c7975",1.35);
    const xy=(ang,rad)=>[pX+Math.cos(ang)*rad,.003,pZ+Math.sin(ang)*rad];
    const outside=ang=>xy(ang,Q/Math.max(Math.abs(Math.cos(ang)),Math.abs(Math.sin(ang))));
    for(let i=0;i<64;i++){if(i<4||i>=60)continue;let a=i*TAU/64,b=(i+1)*TAU/64;quad(G,floor,outside(a),outside(b),xy(b,r),xy(a,r),"#71817d");}
    for(let x=0;x<26;x+=1.6)G.box(grids,x,.012,6,.017,.006,12,"#785e69");
    for(let z=.02;z<12;z+=1.6)G.box(grids,13,.012,z,26,.006,.018,"#785e69");
    // Fine deck framing and pilings under the overwater east conservatory.
    for(let x of [7.1,13.0,16.0,20,25.65])for(let z of [12.25,19.7]){
      G.box(layer(G,R,3),x,-1.06,z,.26,2.12,.26,"#665d6d");}
    for(let x of [7.1,13,16,20,25.65])G.box(layer(G,R,3),x,-.16,16.0,.13,.26,7.8,"#64958d");
    for(let z of [12.15,19.85])G.box(layer(G,R,3),16,-.14,z,19.8,.25,.18,"#879296");
    for(const x of [0.35,5.1,10.6,15.9,21.4,25.65]){
      G.box(layer(G,R,3),x,-1.05,23.35,.27,2.1,.27,"#665d6d");
      G.box(layer(G,R,3),x,-.16,21.8,.16,.29,3.7,"#849e9a");}
    G.box(layer(G,R,3),13,-.15,23.59,26,.29,.25,"#879296");
    // Ground shell; west keeps its familiar smaller glazed roof, east has a taller slab.
    panelWall(G,R,0,0,12,0,.24,3.78,[[8,9.8]]);
    panelWall(G,R,12,0,26,0,.24,4.43);
    panelWall(G,R,0,0,0,12,.24,t=>3.78+.45*t,[[4.6,6.4]]);
    // East workshop door, literally open to the exterior stairs (no interaction).
    panelWall(G,R,26,0,26,8.84,.24,4.43);
    panelWall(G,R,26,10.74,26,12,.24,4.43);
    strut(G,R,[26,2.8,8.84],[26,2.8,10.74],.045,C.trim);
    pane(G,R,[26,2.85,8.84],[26,2.85,10.74],[26,4.43,10.74],[26,4.43,8.84],"#c5e9e3",.11);
    panelWall(G,R,0,12,0,B.end,.24,t=>7.8+.65*t);
    panelWall(G,R,26,12,26,14.84,.24,t=>7.8+.16*t);panelWall(G,R,26,17.16,26,B.end,.24,t=>7.8+.65*(5.16+t*(B.end-17.16))/(B.end-12));
    panelWall(G,R,0,B.end,26,B.end,.24,8.45);
    for(let x=0;x<12;x+=1.6){const n=Math.min(12,x+1.6);pane(G,R,[x,4.25,12],[n,4.25,12],[n,7.8,12],[x,7.8,12],"#c1e4e3",.10);strut(G,R,[x,4.2,12],[x,7.8,12],.042,C.trim);}
    const partitionWall=(from,to)=>{for(let x=from;x<to-.01;x+=1.6){const b=Math.min(to,x+1.6);pane(G,R,[x,.16,12],[b,.16,12],[b,4.23,12],[x,4.23,12],"#b8e4da",.08);strut(G,R,[x,0,12],[x,4.23,12],.039,C.trim);}strut(G,R,[to,0,12],[to,4.23,12],.039,C.trim);strut(G,R,[from,4.23,12],[to,4.23,12],.05,C.trim);};
    partitionWall(0,13.2);partitionWall(15.2,17.3);partitionWall(20.3,26);
    for(const [a,b] of [[13.2,15.2],[17.3,20.3]])strut(G,R,[a,2.7,12],[b,2.7,12],.06,C.trim);
    // Roof mullions: low west shop, broad high overwater glasshouse.
    for(const [start,end,y0,y1,width] of [[0,12,3.78,4.23,12],[12,B.end,7.8,8.45,26]]){
      for(let x=0;x<=width;x+=2){strut(G,R,[x,y0,start],[x,y1,end],.045,"#c9b8cc");}
      for(let z=start;z<=end+.001;z+=2){const h=y0+(y1-y0)*(z-start)/(end-start);strut(G,R,[0,h,z],[width,h,z],.055,"#c9b8cc");}
      for(let x=0;x<width;x+=2)for(let z=start;z<end;z+=2){const b=Math.min(end,z+2),h=y0+(y1-y0)*(z-start)/(end-start),k=y0+(y1-y0)*(b-start)/(end-start);pane(G,R,[x,h,z],[x+2,h,z],[x+2,k,b],[x,k,b],"#c2e9e4",.09);}
    }
    // West edge of residential slab and glazing above the atelier, sealing the clerestory.
    pane(G,R,[12,3.78,0],[12,4.43,0],[12,4.43,12],[12,4.23,12],"#dacedb",.2);
    const upperDeck=residence(G,R),updateSliders=buildSliders(G,R);
    // Independent colored bounce: the local lamp lights and their priorities are untouched.
    const radiance={lamp:{colors:[[1,.76,.46],[1,.76,.46]],power:.82},pool:poolColours[0]};
    for(const [i,x,z] of [[0,15.9,4.4],[1,21.4,8.4]])
      G.light?.(R,x,6.5,z,"#f4cce8",9.3,0,{radiance:'bed',sample:()=>({color:radiance.lamp.colors[i],power:radiance.lamp.power*2.55})});
    for(const [i,x,y,z,r] of [[0,9.1,2.8,16,15.0],[1,21.0,3.8,16.0,15.4]])
      G.light?.(R,x,y,z,"#a0f9e9",r,0,{radiance:'pool',sample:t=>({color:radiance.pool.map((v,j)=>Math.min(1,i?v*.63+[.35,.18,.37][j]:v*.85+[.10,.18,.24][j])),power:(i?1.68:1.94)*(.94+.06*Math.sin(t*.7+i*1.9))})});

    sign(G,R,-.056,2.91,5.5,4.5,.48,"COONGLOVE & GLASS",-Math.PI/2,"#5a4151","#ffdfb4");
    sign(G,R,8.9,2.92,-.056,3.7,.43,"COONGLOVE & GLASS",Math.PI,"#5a4151","#ffdfb4");
    // Warm threshold and mint/violet trim.
    for(const [a,b] of [[[.03,2.55,4.60],[.03,2.55,6.40]],[[8,2.55,.03],[9.8,2.55,.03]],[[13.2,2.76,12],[15.2,2.76,12]]])strut(G,R,a,b,.028,C.light,glow(.9));
    const pal=[C.pink,C.mint,C.lav,C.blue,C.light];
    // CG-DIS02: curated original Lance meshes, fitted to the real west window bays.
    // Old display is a compatibility fallback for builds without the gallery assets.
    if(!window.LanceDisplay?.make(G,R))for(const [z0,z1] of [[.5,4.2],[6.8,11.2]]){
      G.box(R,.625,.28,(z0+z1)/2,.55,.56,z1-z0,C.wood);
      for(let z=z0+.04;z<z1;z+=1.05)G.box(R,.625,.89,z,.055,.66,.065,C.trim);
      G.box(R,.625,.58,(z0+z1)/2,.62,.07,z1-z0,C.trim);
      G.box(R,.625,1.17,(z0+z1)/2,.52,.055,z1-z0,C.trim);
      for(let i=0;i<Math.floor((z1-z0)/.42);i++){const z=z0+.28+i*.42,col=pal[i%5];if(i%3===0){G.ball(R,.63,.78,z,.16,.17,.15,col,8,5,glow(.3));gem(G,R,.62,1.22,z,.11,.29,pal[(i+1)%5]);}else if(i%3===1){gem(G,R,.63,.62,z,.16,.46,col);G.ball(R,.62,1.31,z,.12,.12,.12,pal[(i+1)%5],6,4,glow(.24));}else{ring(G,R,.63,.72,z,.15,.046,col,14,glow(.4));G.cylinder(R,.63,.81,z,.08,.14,.26,7,col,glow(.22));}}
    }
    window.OrnWall?.make(G,R);
    for(const t of tankSpecs){
      const {x,z,w,d,kind,title,tone}=t,y0=.57,y1=1.99, a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
      G.box(R,x,.264,z,w,.528,d,C.dark);G.box(R,x,.548,z,w+.025,.06,d+.025,C.trim);
      G.box(R,x,y0+.09,z,w-.09,.18,d-.09,kind==="blue"?"#4d647b":"#71666e");
      // Four clear panes, structural frames and water plane.
      const sides=[[[a,c],[b,c]],[[b,c],[b,e]],[[b,e],[a,e]],[[a,e],[a,c]]];
      for(const [u,v] of sides){pane(G,R,[u[0],y0,u[1]],[v[0],y0,v[1]],[v[0],y1,v[1]],[u[0],y1,u[1]],tone,.15);strut(G,R,[u[0],y1,u[1]],[v[0],y1,v[1]],.032,C.trim);strut(G,R,[u[0],y0,u[1]],[u[0],y1,u[1]],.029,C.trim);}
      G.light?.(R,x,1.78,z,tone,2.65,.50);
      // Make the water top translucent, rather than a solid cover that hides aquatic life.
      pane(G,R,[a+.04,1.80,c+.04],[b-.04,1.80,c+.04],[b-.04,1.80,e-.04],[a+.04,1.80,e-.04],tone,.23);
      strut(G,R,[a+.06,1.92,c+.06],[b-.06,1.92,c+.06],.025,kind==="blue"?C.blue:C.mint,glow(.75));
      sign(G,R,a-.015,.35,z,.81,.19,title,-Math.PI/2,"#3d354b","#f5dcbf");sign(G,R,b+.015,.35,z,.81,.19,title,Math.PI/2,"#3d354b","#f5dcbf");
      for(let i=0;i<6;i++){const xx=x+(rand(i+z)*.85-.425),zz=z+(rand(i*3+z)*.9-.45);G.ball(R,xx,.73,zz,.14,.12,.10, i%2?"#967d8c":"#5e6b77",6,3);if(kind==="reef"||kind==="blue")plant(G,R,xx,.76,zz,.26,i,false);}
      const swim=G.group(R,x,1.27,z);swim.dynamic=true;
      if(kind==="jelly"){for(let i=0;i<3;i++){const xx=(i-1)*.33,zz=(i%2?.19:-.18);G.ball(swim,xx,.04*(i-1),zz,.14,.10,.14,["#f1a7e6","#bdb0fb","#88e5e0"][i],9,5,glow(.5));for(let j=0;j<5;j++){let a=j*TAU/5;strut(G,swim,[xx+.075*Math.cos(a),-.02,zz+.075*Math.sin(a)],[xx+.045*Math.cos(a),-.22,zz+.045*Math.sin(a)],.012,C.lav,glow(.45));}}}
      else if(kind==="octopus"){G.ball(swim,0,-.12,0,.21,.18,.20,"#df92b4",10,6);for(let i=0;i<8;i++){let a=i*TAU/8;const a0=[0,-.22,0],a1=[.22*Math.cos(a),-.30,.22*Math.sin(a)],a2=[.37*Math.cos(a+.4),-.25,.37*Math.sin(a+.4)];strut(G,swim,a0,a1,.045,"#bf7e9f");strut(G,swim,a1,a2,.035,"#d997b8");}for(const xx of [-.07,.07])G.ball(swim,xx,-.085,.175,.027,.031,.018,C.dark,6,3);}
      else {for(let i=0;i<3;i++){let xx=(i-1)*.25,zz=i%2?.23:-.18,col=pal[(i+(kind==="blue"?3:0))%5];G.ball(swim,xx,.07*(i-1),zz,.15,.07,.055,col,7,4,glow(.18));G.tri(swim,[[xx-.1,0,zz],[xx-.25,.09,zz],[xx-.25,-.09,zz]],col,glow(.28));}}
      if(kind==="reef"){for(let i=0;i<7;i++){let a=i*TAU/7;strut(G,R,[x,.76,z],[x+.19*Math.cos(a),1.02,z+.19*Math.sin(a)],.025,"#ffadbc",glow(.3));}}
      if(kind==="blue"){strut(G,R,[b+.003,.68,z-.26],[b+.003,1.07,z-.13],.016,C.light);strut(G,R,[b+.003,1.07,z-.13],[b+.003,1.45,z-.26],.016,C.light);strut(G,R,[b+.003,1.45,z-.26],[b+.003,1.86,z-.09],.016,C.light);}
      live.push({n:swim,kind,x,y:1.27,z,i:live.length});
    }
    // Separate inscription register: other species-to-name associations unresolved.
    sign(G,R,13.5,1.02,.50,2.65,.43,"THE PRETENDER",0,"#57444f","#f7dba9");
    sign(G,R,13.5,1.45,.50,2.65,.43,"SIT. YOU'LL KNOW WHEN. ♥",0,"#57444f","#f7dba9");
    // Centerpiece waterfall: basin is a physical circular obstacle.
    const fx=8.4,fz=5.65;G.cylinder(R,fx,.13,fz,.8,.80,.26,32,C.dark);disc(G,R,fx,.27,fz,.74,"#548a9c",32,glow(.28));ring(G,R,fx,.29,fz,.80,.095,C.light,32);
    G.cylinder(R,fx-.26,.93,fz,.17,.24,1.58,7,"#8a9c91");
    G.box(R,fx,.1+1.66,fz,.82,.20,.40,C.trim);const fall=G.group(R,fx+.15,.32,fz);fall.dynamic=true;fall.opacity=.64;
    for(let j=0;j<5;j++)G.box(fall,(j-2)*.055,.70,0,.034,1.39,.035,j%2?C.blue:C.mint,glow(.35));rings.push(...waterRings(G,R,fx,.297,fz,.68));
    // Counter, two artist stations, annealer and everyday domestic corner.
    function table(x,z,w,d,h=1.02){for(let sx of [-1,1])for(let sz of [-1,1])G.box(R,x+sx*(w/2-.10),h/2-.05,z+sz*(d/2-.10),.10,h-.1,.10,C.dark);G.box(R,x,h-.045,z,w,.09,d,C.wood);}
    G.box(R,13.5,.51,1.15,3,1.02,1.3,C.wood);G.box(R,13.5,1.04,1.15,3.08,.08,1.38,C.trim);G.box(R,14.35,1.16,1.13,.44,.22,.34,C.dark);G.box(R,14.35,1.29,1.11,.36,.035,.22,C.mint,glow(.5));const cup=G.cylinder(R,12.4,1.14,1.67,.20,.15,.12,12,"#6299c7");cup.dynamic=true;
    for(const [z,idx] of [[4.2,0],[7.85,1]]){table(13.675,z,3.35,1.30,1.12);
      for(let i=0;i<5;i++){const x=12.28+i*.36;gem(G,R,x,1.15,z-.24,.12,.24+rand(i+idx)*.22,pal[(i+idx)%5]);}
      strut(G,R,[14.2,1.16,z-.31],[14.77,1.16,z+.27],.027,C.trim);G.box(R,14.84,1.17,z-.24,.46,.06,.32,"#ad8b96");
      // personal bench lamp and tools. All legs inside its footprint.
      G.light?.(R,15.08,1.56,z+.39,C.light,3.2,.85);
      G.box(R,15.08,1.32,z+.39,.09,.35,.11,C.dark);G.ball(R,15.08,1.56,z+.39,.13,.07,.12,C.light,7,4,glow(.8));
    }
    G.box(R,14.825,.44,6.05,1.25,.88,1.2,C.dark);G.box(R,14.19,.49,6.05,.045,.57,.86,C.trim);G.box(R,14.162,.49,6.05,.035,.40,.61,"#4a3246");G.box(R,14.13,.5,6.05,.04,.07,.47,C.wood);
    // Sofa and radio, both west of the protected greenhouse passage.
    G.box(R,9.25,.29,10.88,2.50,.57,1.23,"#a27a94");G.box(R,9.25,.68,11.37,2.50,.50,.24,"#bd93ab");
    for(let sx of [-1,1])G.box(R,9.25+sx*1.12,.48,10.88,.25,.40,1.04,"#bd93ab");for(let i=0;i<2;i++)G.box(R,8.75+i*.98,.61,11.15,.69,.36,.17,i?C.lav:C.mint);
    table(11.55,10.95,1.1,.9,.67);G.box(R,11.55,.83,10.95,.70,.33,.30,C.dark);for(let x of [11.31,11.79])G.cylinder(R,x,.84,10.785,.105,.105,.035,10,C.trim).r[0]=Math.PI/2;G.box(R,11.55,.90,10.78,.20,.07,.025,C.mint,glow(.6));
    G.box(R,6.925,.46,11.125,1.35,.92,.95,C.wood);G.box(R,6.925,.95,11.125,1.40,.06,.98,C.light);G.cylinder(R,7.12,1.0,11.1,.23,.23,.05,10,C.dark);G.cylinder(R,7.36,1.13,11.31,.04,.04,.28,6,C.trim);
    // Two-story conservatory. Plant islands and trunks bounded by listed obstacles.
    const branches=[];
    for(const [x,z,h,kind] of trees){
      G.cylinder(R,x,.12,z,.92,.92,.24,12,"#52645b");ring(G,R,x,.245,z,.92,.09,C.trim,16);branches.push(canopyTree(G,R,x,z,h,kind));
      for(let j=0;j<9;j++){let a=j*TAU/9;plant(G,R,x+.62*Math.cos(a),.24,z+.62*Math.sin(a),.38+(j%3)*.07,j+kind,false);}
      for(let j=0;j<5;j++){let a=j*2.4;gem(G,R,x+.72*Math.cos(a),.25,z+.72*Math.sin(a),.09,.21,["#9affed","#ffc6e4","#d4c0ff"][j%3]);}
    }
    for(const [x,z,w,d] of [[4.55,22.57,2.7,1.5],[14.35,22.85,2.7,1.0]]){
      G.box(R,x,.16,z,w,.32,d,"#668c81");G.box(R,x,.33,z,w-.14,.055,d-.12,"#394d4b");
      for(let i=0;i<12;i++){const u=x+(rand(i*5+3)-.5)*(w-.43),v=z+(rand(i*3+9)-.5)*(d-.43);plant(G,R,u,.36,v,.29+rand(i+5)*.30,i,false);if(i%3===0)gem(G,R,u,.36,v,.08,.18,"#dfc4fa");}
    }
    const loftMotion=hangingGarden(G,R),stationMotion=pollinationStation(G,R),waterMotion=breathingWater(G,R),dewMotion=dewGarden(G,R);
    const gardenMotion=(t,still,s)=>{branches.forEach(fn=>fn(t,still,s));loftMotion(t,still,s);stationMotion(t,still);waterMotion(t,still,s);dewMotion(t,still,s);};
    // The warm rim ends at the western steps and at the throat of the swim lane.
    const water=layer(G,R,6),metal="#c4b3cc",ice="#bcffef",ink="#315267";
    const basin=layer(G,R,3);
    const box=(x,y,z,w,h,d,col,g=0)=>G.box(y<-.3?basin:R,x,y,z,w,h,d,col,glow(g));
    const at=(a,rad,y)=>[10+Math.cos(a)*rad,y,16+Math.sin(a)*rad];
    for(let j=0;j<64;j++){
      const a=j*TAU/64,b=(j+1)*TAU/64;
      if(j<4||j>=60||j>=29&&j<35)continue;
      for(const [r1,r2,col] of [[2.52,2.39,"#edc7b0"],[2.39,2.32,ice]])
        quad(G,R,at(a,r1,.026),at(b,r1,.026),at(b,r2,.026),at(a,r2,.026),col,glow(.72));
      quad(G,R,at(a,2.34,.02),at(b,2.34,.02),at(b,2.34,-.22),at(a,2.34,-.22),ink);
    }
    disc(G,water,10,-.081,16,2.4,"#398eaa",64,glow(.38));
    for(let i=0;i<6;i++){
      const x=7.52+i*.29;
      box(x,-.055-i*.196,16,.3,.1,1.45,"#bdaec2");
      box(x+.13,-.002-i*.196,16,.035,.018,1.45,ice,.8);
    }
    for(const k of [-1,1]){
      const z=16+k*.8;
      strut(G,R,[7.14,.82,z],[8.68,.24,z],.027,metal);
      strut(G,R,[7.14,0,z],[7.14,.82,z],.027,metal);
      strut(G,R,[8.68,-.67,z],[8.68,.24,z],.027,metal);
    }
    const poolLight=G.group(R,10,-.076,16);poolLight.dynamic=true;poolLight.coastGround=7;
    for(let j=0;j<5;j++)ring(G,poolLight,0,.001*j,0,2.23-j*.38,.048,["#78ede7","#60d6de","#73bcd7","#86ebe1","#c6efff"][j],64,glow(.58));
    rings.push(...waterRings(G,R,10,-.077,16,2.23));
    const glints=[],doors=[],wake=G.group(R);wake.dynamic=true;
    ring(G,wake,0,0,0,.52,.024,ice,36,glow(.6));
    ring(G,wake,0,.003,0,.36,.014,"#f8cfe4",32,glow(.7));
    for(let j=0;j<30;j++){
      const x=j<20?12+j*.7:26+(j-20)*.76,w=j<20?1.04:2.78;
      tiled(G,water,x,x+(j<20?.701:.76),16-w,16+w,-.08,["#398eaa","#3d98ae","#439fb3","#50b4bd","#4797af"][Math.floor(j/6)],.65,.35);
      for(let i=0;i<(w>2?6:2);i++){
        const z=16+w*.85*Math.sin(j*8.154+i*7.4);
        const n=G.group(R,x+.21,-.061,z);n.dynamic=true;n.coastGround=7;
        G.box(n,0,0,0,.016,.006,.12+.29*(1+Math.cos(j*5+i*2)),i%3?ice:"#c8d6ff",glow(.75));
        glints.push(n);
      }
    }
    for(const k of [-1,1]){
      const z=16+k*1.07;
      box(19.11,-.1,z,13.78,.26,.13,metal);
      box(19.11,.034,z,13.78,.016,.041,ice,.85);
      const edge=16+k*2.8;
      box(29.8,-.64,edge,7.6,1.12,.105,ink);
      box(29.8,-.045,edge,7.6,.085,.14,"#e5cccf");
      box(29.8,.003,edge,7.6,.015,.038,ice,.7);
      box(26,-.6,16+k*1.93,.1,1.12,1.74,ink);
      const leaf=G.group(R,26.1,0,16+k*.58);leaf.dynamic=true;doors.push(leaf);
      pane(G,leaf,[0,-.08,-.58],[0,3.12,-.58],[0,3.12,.58],[0,-.08,.58],"#89dae1",.31);
      for(const side of [-1,1])G.box(leaf,0,1.52,side*.574,.058,3.22,.037,metal);
      for(const y of [.025,3.08])G.box(leaf,0,y,0,.064,.06,1.16,metal);
      G.box(leaf,-.04,1.14,-k*.48,.044,.57,.034,ice,glow(.74));
      for(const y of [.49,.55,2.56])G.box(leaf,.002,y,0,.016,.014,1.16,"#d1eff1",glow(.31));
      for(let i=0;i<5;i++){
        const x=13.65+i*2.62;
        G.ball(R,x,.042,z,.065,.032,.065,i%2?"#ffc4dd":ice,8,4,glow(.9));
      }
    }
    box(26.1,3.18,16,.24,.16,5.15,metal);box(26.04,3.085,16,.061,.025,4.9,ice,.68);
    pane(G,R,[26,3.25,14.84],[26,8.1,14.84],[26,8.1,17.16],[26,3.25,17.16],"#a2d8df",.11);
    box(29.8,-1.26,16,7.6,.13,5.68,ink);
    box(33.55,-.67,16,.08,1.14,5.6,"#527688");
    box(33.61,-.092,16,.09,.04,5.66,ice,.8);
    // The ocean shader now supplies a graded contact bloom, replacing the old
    // stacked cyan discs; no opaque light overlay obscures the ocean.
    const veil=G.group(R,33.67,-.09,16);veil.dynamic=true;veil.coastGround=5;
    veil.opacity=.88;
    // Two continuous, fine-film sheets fall from the real infinity lip into the sea.
    for(let l=0;l<2;l++){
      const vs=[];const pt=(i,j)=>{const t=j/12,z=-2.8+i*.1;
        return [.012+l*.043+.20*t*t+.021*Math.sin(z*8.2+t*6+l),-.96*t,z*(1-.026*t)];};
      for(let i=0;i<56;i++)for(let j=0;j<12;j++)vs.push(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j),pt(i+1,j+1),pt(i,j+1));
      G.tri(veil,vs,l?"#a6eff1":"#88cbd8",{texture:"cascadeWater",glow:.72});
    }
    const cascadeRings=Array.from({length:6},(_,i)=>{
      const n=G.group(R,33.90,-1.015+i*.002,16);n.dynamic=true;n.coastGround=5;
      ring(G,n,0,0,0,1,.028,["#ffc1e0","#adffec","#d7baff","#ffe6b2","#b8f4ff","#f4d5ff"][i],64,glow(.86));return n;
    });
    const cascadeMotes=Array.from({length:42},(_,i)=>{
      const n=G.group(R,33.9,-.96,16);n.dynamic=true;n.coastGround=5;
      G.ball(n,0,0,0,.027,.018,.033,["#ffc4e5","#bbfff0","#d3bbff","#ffe9c0","#e7fdff"][i%5],6,3,glow(.9));return n;
    });
    for(let j=0;j<3;j++){
      const n=G.group(R,33.72+j*.17,-1.018+j*.002,16);n.dynamic=true;n.coastGround=5;n.opacity=.44-j*.1;
      G.box(n,0,0,0,.18,.01,5.65+j*.18,ice,glow(.8));
    }
    // A shell switch sits just under the right hand as Fiji reaches the water.
    box(7.12,.81,16.82,.28,.09,.28,"#786783");
    const button=G.group(R,7.12,.869,16.82);button.dynamic=true;
    G.cylinder(button,0,0,0,.094,.109,.04,16,"#ffffff",glow(.95));
    ring(G,R,7.12,.874,16.82,.132,.016,"#fff1d3",24,glow(.84));
    const pearls=Array.from({length:24},(_,i)=>{
      const n=layer(G,R,8);n.visible=false;
      for(let s of [-1,1]){
        for(let j=0;j<3;j++){
          const a=s*(.104+j*.057),b=.047-j*.011;
          G.ball(n,a,.009,(j-1)*.046,b,.012,b,"#edffff",6,3,glow(.98));
          disc(G,n,a,0,(j-1)*.046,b*1.9,"#94cadc",9,glow(.66));
        }
      }
      return n;
    });
    let last=null,index=0,clock0=null,colour=null;
    function phosphor(t,still,s){
      const goal=poolColours[s.poolTone]||poolColours[0],blend=still||clock0==null?1:1-Math.exp(-4*Math.max(0,t-clock0));
      clock0=t;
      colour=goal.map((v,i)=>colour?colour[i]+(v-colour[i])*blend:v);
      const light=colour.map(c=>.21+c*.89);
      button.tint=colour;poolLight.tint=light;veil.tint=colour.map((v,i)=>v*[2.3,1.16,1.16][i]);wake.tint=light;
      cascadeRings.forEach((n,i)=>{const a=((still?0:t)*(.105+i*.008)+i/6)%1;n.p=[33.95+a*1.4,-1.015+i*.002,16];n.s=[.25+a*2.6,1,2.75+a*2.0];n.opacity=.23*Math.sin(Math.PI*a);n.tint=colour.map(v=>.83+.17*v);});
      cascadeMotes.forEach((n,i)=>{const a=((still?0:t)*(.14+(i%5)*.026)+i*.381966)%1;n.p=[33.86+a*(1.8+(i%4)*.85),-1.015+.10*Math.sin(Math.PI*a),16-2.65+(i*.618033%1)*5.3+Math.sin(i*3.1)*a*.7];n.s=[1.1+a*2.2,1,1+a*1.35];n.opacity=.72*Math.sin(Math.PI*a)*(1-.56*a);n.tint=colour.map(v=>.86+.14*v);});
      glints.forEach(n=>n.tint=light);spill.forEach(n=>n.children.forEach(g=>g.tint=veil.tint));
      water.tint=colour.map((v,i)=>v*[2.18,.92,.91][i]);
      const on=!still&&s.room==="coonglove"&&s.cgSurface==="pool"&&s.x>66.7;
      const x=s.x-58,z=s.z-13.71,d=last?Math.hypot(x-last.x,z-last.z):0;
      if(!on||d>1.4){last=null;pearls.forEach(n=>n.visible=false)}
      if(on&&last&&d>=.1){
        const n=pearls[index++%pearls.length];n.birth=t;n.visible=true;n.p=[x,-.039,z];n.r[1]=Math.atan2(x-last.x,z-last.z);n.tint=light.slice();
      }
      if(on&&(!last||d>=.1))last={x,z};
      for(const n of pearls)if(n.visible){
        const age=(t-n.birth)/1.65;
        if(age>=1){n.visible=false;continue}
        n.opacity=.91*(1-age)**1.4;n.s[0]=1+1.5*age;n.s[2]=1+.6*age;
      }
      return colour;
    }
    function aqua(t,still,s){
      const open=s.room==="coonglove"?(s.aquaOpen||0):0;
      const ease=open*open*(3-2*open);
      doors.forEach((n,j)=>n.p[2]=16+(j?1:-1)*(.58+ease*1.23));
      const time=still?0:t;
      glints.forEach((n,i)=>{n.opacity=.27+.18*Math.sin(time*1.5+i);n.s[2]=.74+.26*Math.cos(i+time*1.9);n.r[1]=Math.sin(time+i*13)*.21});
      veil.opacity=.87+.04*Math.sin(time*4);veil.s[1]=1;
      wake.visible=s.room==="coonglove"&&s.cgSurface==="pool"&&s.x>66.1;
      if(wake.visible){wake.p=[s.x-58,-.047,s.z-13.71];wake.opacity=.48;wake.s[0]=wake.s[2]=.9+.16*Math.sin(time*2.5)}
    }
    // Soft caustic spill follows the continuous inlet beneath the deck out to sea.
    const spill=[];
    for(let i=0;i<10;i++){const x=10+2.05*i,n=G.group(R,x,-1.028+i*.001,16+.25*Math.sin(i));n.dynamic=true;n.opacity=.28-i*.018;n.coastGround=.49;
      // Concentric bands fade toward the open sea; no hard boundary to the pool light.
      for(let j=0;j<4;j++){const rad=(2.2+i*.13)*(1-j*.18),band=G.group(n,0,.0005*j,0);band.dynamic=true;band.opacity=.18+j*.13;disc(G,band,0,0,0,rad,i%2?"#69b7ce":"#8ac8d5",40,glow(.75));}
      n.s=[1,1,.61];spill.push(n);}
    const seedlings=conservatory(G,R);const grow=(t,still,s)=>{seedlings(t,still,s);gardenMotion(t,still,s);};
    for(const z of [13.05,19.2]){G.box(R,21.5,.43,z,6.6,.86,.83,"#687e78");G.box(R,21.5,.91,z,6.68,.13,.98,"#a5b9b0");
      for(let i=0;i<8;i++){const x=18.55+i*.83;G.box(R,x,.99,z,.70,.12,.76,"#4a514e");}}
    for(const [x,z,seed] of [[16.4,13.2,5],[17,19.3,2],[25.5,19.2,3]])plant(G,R,x,.01,z,1.15,seed,true);
    // Lance's future archive and instrument bay: working surfaces and lighting, empty for later lore props.
    table(22,2.675,5.6,1.15,1.13);table(24.475,6.275,1.95,2.15,1.06);
    G.box(R,21.95,1.75,2.15,5.6,.12,.34,"#b6a0bb");
    G.box(R,21.95,2.35,2.15,5.6,.12,.34,"#b6a0bb");
    for(let x of [19.2,24.7])G.box(R,x,1.73,2.15,.1,1.4,.36,"#8f7e91");
    const fixtures=G.group(R);fixtures.dynamic=true;upperDeck.fixtures=fixtures;for(let x of [14.5,18.5,22.5])strut(G,fixtures,[x,4.30,.9],[x,4.30,10.9],.035,C.light,glow(.9));
    // Lighting through the glass: emissive inlaid strips, not a global shader change.
    for(const [a,b] of [[[0.1,3.58,.1],[15.9,3.58,.1]],[[.1,3.96,11.9],[15.9,3.96,11.9]],[[.1,7.37,12.1],[15.9,7.37,12.1]],[[.1,7.98,19.9],[15.9,7.98,19.9]]])strut(G,R,a,b,.027,C.light,glow(.78));
    const melt=buildStormGlass(G,R);
    return {grow,phosphor,aqua,live,rings,fall,cup,melt,spill,poolLight,upperDeck,updateSliders,radiance};
  }
  function make(G,parent,inside=false){
    const group=G.group(parent);group.dynamic=true;
    buildDeck(G,group);buildLand(G,group);const gulf=window.AngelGulf?.build(G,group),livingShore=window.AngelLivingShore?.build(G,group);
    window.AngelBridge?.build(G,group);
    const shop=G.group(group);shop.dynamic=true;const b=building(G,shop,inside);
    let meltMix=0,lastMeltT=null,previewLayout=null,cutaway=false,meridianFade=0;
    const stormNow=s=>{try{return !!(s&&Array.isArray(s.items)&&window.TuesdayExpansion?.stormActive?.(s));}catch{return false;}};
    return {stormGlass:b.melt,previewBedroom(rows,cut=false){previewLayout=rows;cutaway=cut;},update(t,still,s,walking=false){gulf?.update(t,still,s);livingShore?.update(t,still,s,walking);const qg=group.quayGate;
      if(qg){const el=quayGate.t0>0?performance.now()-quayGate.t0:1e9;let lift=0,slide=0;
        if(el<GATE_TOTAL){if(still){lift=1;slide=1;}
          else if(el<GATE_T.lift)lift=el/GATE_T.lift;
          else if(el<GATE_T.lift+GATE_T.part){lift=1;slide=(el-GATE_T.lift)/GATE_T.part;}
          else if(el<GATE_T.lift+GATE_T.part+GATE_T.hold){lift=1;slide=1;}
          else if(el<GATE_T.lift+GATE_T.part+GATE_T.hold+GATE_T.gather){lift=1;slide=1-(el-GATE_T.lift-GATE_T.part-GATE_T.hold)/GATE_T.gather;}
          else lift=1-(el-GATE_T.lift-GATE_T.part-GATE_T.hold-GATE_T.gather)/GATE_T.lower;}
        const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);},L=ease(lift),S=ease(slide);
        for(const l of qg.leaves){l.n.r[0]=-1.92*quayGate.dir*L;l.n.p[0]=l.hx-l.dir*quayGate.shift*S;}
      }const placed=s.coonglove?.firstVisitComplete,settle=placed?(still?1:Math.min(1,(performance.now()-(window.Jelly?.arrival||-5000))/1250)):0;
      b.cup.r[2]=.21*(1-settle);b.cup.p[0]=12.4+.27*settle;
      const meridianHot=window.Jelly?.cue==="echo"||s.cg001?.stage==="light"||s.cg001?.stage==="observed";
      // Meridian orb (31 Dec 2026): the giant white-blue ball (beacon + core) is
      // more see-through while Jelly echoes. After the ghost interaction and the
      // Coonglove & Glass unlock, it slowly fades over 12 s. The small ball, the
      // rotating hoops and the halo stay forever, in the cove and inside the shop.
      const meridianTarget=(s.coonglove?.accessUnlocked||["unlocked","complete"].includes(s.cg001?.stage))?1:0;
      // Start the fade the first time Fiji is near the west glass inside the shop
      // (or outside on the quay), so she can watch the orb fade through the glass.
      const meridianNear=meridianTarget&&s.cg001&&(s.room==="quay"||(s.room==="coonglove"&&Math.hypot(s.x-54.875,s.z-24.02)<15));
      if(meridianNear&&!s.cg001.meridianFadeAt)s.cg001.meridianFadeAt=Date.now();
      const meridianElapsed=meridianTarget&&s.cg001?.meridianFadeAt?Math.max(0,Date.now()-s.cg001.meridianFadeAt):0;
      meridianFade=still?meridianTarget:meridianTarget?Math.min(1,meridianElapsed/12000):0;
      group.visible=true;shop.visible=true;group.panelLight.opacity=still?1:meridianHot?.88+.12*Math.sin(8*t):.72+.08*Math.sin(2.4*t);
      const stand=group.meridian;
      if(stand){
        const pulse=meridianHot?(still?1:.72+.28*Math.sin(8*t)):(still?1:.84+.16*Math.sin(2.4*t));
        const bs=meridianHot&&!still?1+.13*Math.sin(8*t):1,dim=1-meridianFade,orbOn=meridianFade<.995;
        stand.beacon.visible=orbOn;stand.core.visible=orbOn;
        stand.beacon.s=[bs,bs,bs];stand.core.s=[bs,bs,bs];
        stand.beacon.tint=[dim,dim,dim];stand.core.tint=[dim,dim,dim];
        stand.beacon.opacity=(meridianHot?(still?.32:.25+.08*Math.sin(8*t)):(still?.52:.44+.08*Math.sin(2.4*t)))*dim;
        stand.core.opacity=(meridianHot?(still?.4:.33+.08*Math.sin(8*t)):(still?.6:.52+.08*Math.sin(2.4*t)))*dim;
        // Small permanent ball inside the orb, plus the hoops below.
        const sb=meridianHot&&!still?1+.13*Math.sin(8*t):1;
        stand.seed.s=[.15*sb,.21*sb,.15*sb];stand.seedCore.s=[.075*sb,.12*sb,.075*sb];
        stand.seed.opacity=still?.95:.82+.18*pulse;stand.seedCore.opacity=still?1:.9+.1*pulse;
        const orbAlpha=meridianHot?(still?.12:.08+.05*Math.sin(8*t)):(still?.10:.06+.035*Math.sin(2.4*t));
        stand.column.visible=orbOn;stand.column.opacity=orbAlpha*dim;
        stand.column.s=[meridianHot?1.06:.92,meridianHot?1.18:.92,meridianHot?1.06:.92];
        const hoopOp=meridianHot?.95:meridianFade>.05?.8:.55;
        stand.rings.forEach((r,i)=>{r.r[1]=still?0:t*(meridianHot?2.6:1.0)*(i%2?-1:1);r.opacity=hoopOp;const sc=meridianHot&&!still?1+.12*Math.sin(8*t+i*1.2):1;r.s=[sc,1,sc];});
        stand.halo.r[1]=still?0:t*(meridianHot?2.0:.5);stand.halo.opacity=meridianHot?.95:meridianFade>.05?.8:.5;stand.halo.p[1]=2.34+(still?0:.05*Math.sin(meridianHot?8*t:2*t));
      }
      for(const {n,kind,x,y,z,i} of b.live){n.r[1]=still?0:t*(kind==="octopus"?.24:.39)+i;n.p=[x+(still?0:Math.sin(t*.8+i)*.075),y+(still?0:Math.sin(t*1.15+i)*.07),z];}
      b.grow(t,still,s);parent.poolRGB=b.phosphor(t,still,s);b.radiance.pool=parent.poolRGB;b.aqua(t,still,s);b.updateSliders(s);
      b.rings.forEach((n,i)=>{const v=still?.72:.40+.59*((t*.24+i*.28)%1);n.s=[v,1,v];n.opacity=still?.24:.28*(1-v)+.04;});
      b.fall.s=[1,still?1:.96+.04*Math.sin(t*7),1];
      b.spill.forEach((n,i)=>{n.opacity=(.35-i*.025)*(still?1:.86+.14*Math.sin(t*.7-i*.5));});
      const night=window.AngelSky?.deepNight(s.skyHours??12)||0;
      b.poolLight.opacity=Math.min(.92,(still?.57:.52+.06*Math.sin(t*.9))+.30*night);
      // Software fallback only: upstairs floor precedes interior furniture in painter order.
      // Exterior/ground views keep true depth sorting. WebGL uses normal depth everywhere.
      const deck=window.bedroomStereo,up=b.upperDeck;
      window.Rosewater?.update(up.rosewater,t,still,s);
      if(up.bedside&&window.AngelLamp){const light=AngelLamp.sample(s.bedsideLamp,Date.now(),still);up.bedside.lampSample=light;up.bedside.tint=light.tint;b.radiance.lamp=AngelRadiance.lampColors(s.bedsideLamp,Date.now(),still);}
      up.lights.visible=!!deck?.loaded;
      up.tape.visible=!!(deck?.loaded||deck?.phase==="insert");
      up.tape.p[2]=deck?.phase==="eject"||deck?.phase==="insert"?-.68:-.446;
      up.meters.forEach((bar,i)=>{bar.visible=!!deck?.playing;bar.s[1]=still?.6:.2+.75*Math.abs(Math.sin(t*4.2+i*1.3)*Math.cos(t*2+i))});
      const drawLayout=previewLayout||layout;
      if(up.editRoof)up.editRoof.visible=!cutaway;
      if(b.upperDeck.applied!==drawLayout){
        b.upperDeck.applied=drawLayout;
        b.upperDeck.pieces.forEach((n,i)=>{const [x,z,r]=drawLayout[i];n.p[0]=12+x;n.p[2]=2+z;n.r[1]=r*Math.PI/180});
      }
      b.upperDeck.coastGround=s.room==="coonglove"&&(s.cgSurface==="residence"||s.cgSurface==="balcony")?6:undefined;
      b.upperDeck.fixtures.coastGround=b.upperDeck.coastGround===6?5:undefined;
      const storm=stormNow(s);
      if(still)meltMix=storm?1:0;
      else{const dt=lastMeltT===null?0:Math.max(0,Math.min(.12,t-lastMeltT));meltMix+=((storm?1:0)-meltMix)*(1-Math.exp(-dt*1.6));}
      lastMeltT=t;
      for(const m of b.melt){
        const n=m.n;
        if(meltMix<.005){n.visible=false;n.opacity=0;continue;}
        n.visible=true;const tt=still?0:t;
        if(m.kind==="wash"){
          n.opacity=meltMix*m.opacity*(.84+.20*Math.sin(tt*.66+m.phase));
          n.r[2]=still?m.tilt:m.tilt+.055*Math.sin(tt*.48+m.phase);
          n.p[1]=m.y0+(still?0:.045*Math.sin(tt*.43+m.phase*1.3));
          n.s=[1+(still?0:.06*Math.sin(tt*.57+m.phase*1.2)),1+(still?0:.045*Math.sin(tt*.41+m.phase)),1];
        }else if(m.kind==="drip"){
          const travel=still?.42:(((tt*m.speed+m.phase)%1)+1)%1;
          n.p[1]=m.topY-travel*(m.topY-m.bottomY+m.len);
          const fade=still?1:Math.max(0,Math.min(1,travel/.05))*Math.max(0,Math.min(1,(1-travel)/.18));
          n.opacity=meltMix*fade*m.opacity*(.72+.16*Math.sin(tt*2.3+m.phase*3));
          n.r[2]=still?0:(m.tilt+.055*Math.sin(tt*1.4+m.phase));
          n.s=[still?1:(.86+.18*Math.sin(tt*1.1+m.phase*2)),1,1];
        }else{
          n.opacity=meltMix*m.opacity*(.80+.20*Math.sin(tt*.82+m.phase));
          n.r[2]=still?m.phase:m.phase+tt*m.spin;
          n.r[0]=still?0:m.tilt*.5*Math.sin(tt*.37+m.phase);
          n.s=[1+(still?0:.055*Math.sin(tt*.71+m.phase*1.4)),1+(still?0:.055*Math.cos(tt*.57+m.phase)),1];
        }
      }
    }};
  }
  // Claw machine plushies: bed, movable furniture tops (not the flower shelf or plants), floor and workshop floor.
  const plushSpots=["bed","vanity","cabinet","sofa","table","crt","shelf","nightstand","floor","workshop"];
  function plushRead(raw,state){
    if(window.Inhabiting)return Inhabiting.readPlaces(raw,state);
    const out={},items=state?.items||[];
    if(!raw||typeof raw!=="object"||!P?.plushies)return out;
    for(const id of Object.keys(P.plushies)){
      const place=raw[id];if(!place||typeof place!=="object"||!plushSpots.includes(place.spot)||!items.includes(id))continue;
      if(place.spot==="floor"||place.spot==="workshop"){
        if(!Number.isFinite(place.x)||!Number.isFinite(place.z))continue;
        out[id]={spot:place.spot,x:place.x,z:place.z,yaw:Number.isFinite(place.yaw)?place.yaw:0};
      }else out[id]={spot:place.spot,yaw:Number.isFinite(place.yaw)?place.yaw:0};
    }
    return out;
  }
  function plushSlot(id,spot,state){
    const ids=Object.keys(P?.plushies||{}),placed=ids.filter(k=>state?.plushies?.[k]?.spot===spot&&(state.items||[]).includes(k));
    return Math.max(0,placed.indexOf(id));
  }
  function plushPosition(id,place,state,rows){
    if(window.Inhabiting)return Inhabiting.position(id,place,state,rows||layout);
    if(!place||!P?.plushies?.[id])return null;
    const ps=window.TuesdayModels?.plushScale?.(id)||1,slot=plushSlot(id,place.spot,state);
    if(place.spot==="bed"){
      const [bx,bz,deg]=layout[0],a=deg*Math.PI/180,xs=[-1.45,-.92,-.39,.14,.62],lx=xs[Math.min(4,slot)],lz=-.45;
      return {room:"coonglove",surface:"residence",x:70+bx+lx*Math.cos(a)+lz*Math.sin(a),z:15.71+bz-lx*Math.sin(a)+lz*Math.cos(a),y:A.floor+.012+.72,yaw:a+(place.yaw||0),scale:1.17*ps};
    }
    if(place.spot==="shelf"){
      const [bx,bz,deg]=layout[6],a=deg*Math.PI/180,xs=[-.5,0,.5],lx=xs[Math.min(2,slot)],lz=0;
      return {room:"coonglove",surface:"residence",x:70+bx+lx*Math.cos(a)+lz*Math.sin(a),z:15.71+bz-lx*Math.sin(a)+lz*Math.cos(a),y:A.floor+.012+.58+.004,yaw:a+Math.PI+(place.yaw||0),scale:.78*ps};
    }
    if(place.spot==="floor"&&Number.isFinite(place.x)&&Number.isFinite(place.z))
      return {room:"coonglove",surface:"residence",x:place.x,z:place.z,y:A.floor,yaw:place.yaw||0,scale:1.5*ps};
    if(place.spot==="workshop"&&Number.isFinite(place.x)&&Number.isFinite(place.z))
      return {room:"coonglove",surface:"ground",x:place.x,z:place.z,y:0,yaw:place.yaw||0,scale:1.5*ps};
    return null;
  }
  function plushFloorSpot(state,surface){
    if(!state)return null;
    const f=Number.isFinite(state.face)?state.face:0;
    const tries=[[-.9*Math.sin(f),-.9*Math.cos(f)],[-.65*Math.sin(f),-.65*Math.cos(f)],[.7*Math.cos(f),-.7*Math.sin(f)],[-.7*Math.cos(f),.7*Math.sin(f)],[0,0]];
    for(const [dx,dz] of tries){
      const x=state.x+dx,z=state.z+dz;
      if(surface==="residence"){if(support("residence",x,z)!==null)return {x,z,yaw:f};}
      else if(surface==="ground"&&x>=74&&z<25.71&&support("ground",x,z)!==null)return {x,z,yaw:f};
    }
    return null;
  }
  const plushies={read:plushRead,position:plushPosition,floorSpot:plushFloorSpot};
  function area(x,z){if(x>=53.14&&insidePoly(x,z,shore))return ["Black Sand Cove","Eastern coastline"];if(x>=45.38&&z>=22.07)return ["Landing Quay","Eastern coastline"];if(x>=47.55&&z>=15.68)return ["Tide Head","Eastern coastline"];if(x>=26)return ["Eastern Pier","Eastern coastline"];if(x>=3.435&&z>=10.375&&z<=17.045)return ["East Pier","Waterfront"];return ["Coastal Alley","Waterfront"];}
  return {B,morningDew,garden,poolNames,poolHex,poolColours,domestic,decks,shore,shell,walls,circles,portals,dry,inExpanded,interiorWalk,make,area,triangles,A,support,height,moveSurface,restoreSurface,levelLabel,objectReach,upperFixtures,roofY,sliders,updateDoors,doorAmount,doorPass,autoPortal,plushies,openQuayGate(sideZ){if(gateBusy())return false;quayGate.dir=sideZ>24.404?-1:1;quayGate.t0=performance.now();return true},quayGateOpen:gateBusy};
})();
