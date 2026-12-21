/* HBL-007 coastal freeride district; geometry/terrain metadata independent of renderer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RooftopCourse=api;})(globalThis,function(){
 'use strict';
 const bounds={x:108,z0:-520,z1:306},coreZ0=-126,roof={id:'origin',name:'Rooftop deck',x0:-12,x1:12,z0:36,z1:102,height:7.2};
 const wall={id:'vesper-arc',name:'Vesper Arc facade',x0:38,z0:54,z1:111,radius:9,verticalHeight:3,side:1};
 const wall2={id:'moon-basin',name:'Moon Basin facade',x0:-92,z0:190,z1:260,radius:8,verticalHeight:3,side:-1,building:{id:'moon-basin-apartments',name:'Moon Basin Apartments',x0:-134,x1:-110,z0:174,z1:292,top:38}};
 // Dream District climbing walls: four tall magnetic facades on new edge towers.
 // Each tower has a solid sky-deck roof 1.4 units below the wall top, so a full
 // climb ends in the air right above the deck and lands on the rooftop.
 const wallSpire={id:'signal-spire',name:'Signal Spire magnetic wall',x0:94,z0:-124,z1:-44,radius:6,verticalHeight:16,side:1,wallFieldG:12,wallClimbAccel:30,wallHoldTime:1.9,wallAutoClimb:1,wallMinSpeed:9,maxClimbSpeed:22,facadeSpeed:16,facadeThrust:.36,facadeBrake:1.8,topDrag:2.4,building:{id:'signal-spire',name:'Signal Spire',x0:100,x1:108,z0:-124,z1:-44,top:20.6,palette:0}};
 const wallPirate={id:'pirate-tv',name:'Pirate TV magnetic wall',x0:94,z0:-40,z1:32,radius:6,verticalHeight:14,side:1,wallFieldG:12,wallClimbAccel:30,wallHoldTime:1.9,wallAutoClimb:1,wallMinSpeed:9,maxClimbSpeed:22,facadeSpeed:16,facadeThrust:.36,facadeBrake:1.8,topDrag:2.4,building:{id:'pirate-tv',name:'Pirate TV',x0:100,x1:108,z0:-40,z1:32,top:18.6,palette:1}};
 const wallSlush={id:'slush-house',name:'Slush House magnetic wall',x0:-90,z0:16,z1:88,radius:6,verticalHeight:14,side:-1,wallFieldG:12,wallClimbAccel:30,wallHoldTime:1.9,wallAutoClimb:1,wallMinSpeed:9,maxClimbSpeed:22,facadeSpeed:16,facadeThrust:.36,facadeBrake:1.8,topDrag:2.4,building:{id:'slush-house',name:'Slush House',x0:-108,x1:-96,z0:16,z1:88,top:18.6,palette:2}};
 const wallRelay={id:'dream-relay',name:'Dreampunk Relay magnetic wall',x0:78,z0:224,z1:300,radius:8,verticalHeight:12,side:1,wallFieldG:12,wallClimbAccel:30,wallHoldTime:1.9,wallAutoClimb:1,wallMinSpeed:9,maxClimbSpeed:22,facadeSpeed:16,facadeThrust:.36,facadeBrake:1.8,topDrag:2.4,building:{id:'dream-relay',name:'Dreampunk Relay',x0:86,x1:108,z0:224,z1:300,top:18.6,palette:3}};
 const walls=[wall,wall2,wallSpire,wallPirate,wallSlush,wallRelay];
 const skyClimbs=[
   {id:'signal-spire',name:'Signal Spire',wallId:'signal-spire',roofId:'signal-spire',palette:0,sign:'SIGNALWAVE\n88.8 FM',tag:'PIRATE FM'},
   {id:'pirate-tv',name:'Pirate TV',wallId:'pirate-tv',roofId:'pirate-tv',palette:1,sign:'PIRATE\nTV 24H',tag:'NO SIGNAL'},
   {id:'slush-house',name:'Slush House',wallId:'slush-house',roofId:'slush-house',palette:2,sign:'SLUSH\nHOUSE',tag:'SLUSHWAVE'},
   {id:'dream-relay',name:'Dreampunk Relay',wallId:'dream-relay',roofId:'dream-relay',palette:3,sign:'DREAM\nRELAY',tag:'DREAMPUNK'}
 ];
 // Nacre Heights: the north city entrance. Moon Basin wall becomes the magnet
 // ramp podium of Moon Basin Apartments, which extends north into a checkered
 // boulevard, a gateway and a pastel tower skyline beyond the park boundary.
 // Only the existing rooftop-course data drives physics; these rects are decor.
 const nacreHeights={name:'Nacre Heights',apartments:wall2.building,
   avenue:{x0:-80,x1:-48,z0:262,z1:430,cx:-64},gate:{x0:-97,x1:-31,z:309,top:15,sign:'NACRE HEIGHTS'},
   city:{x0:-112,x1:112,z0:304,z1:432},
   towers:[
     {id:'opal-arms',name:'Opal Arms',x0:-112,x1:-86,z0:314,z1:348,h:46,palette:0},
     {id:'lumen-hotel',name:'Hotel Lumen',x0:-42,x1:-16,z0:312,z1:344,h:38,palette:1},
     {id:'nacre-tower',name:'Nacre Tower',x0:-114,x1:-88,z0:360,z1:392,h:60,palette:2},
     {id:'moon-row',name:'Moon Row',x0:-42,x1:-16,z0:356,z1:386,h:50,palette:3},
     {id:'tide-court',name:'Tide Court',x0:-112,x1:-88,z0:404,z1:432,h:54,palette:4},
     {id:'pearl-spire',name:'Pearl Spire',x0:-42,x1:-16,z0:398,z1:428,h:64,palette:5}
   ],
   palms:[
     [-82,171,13,.9,21],[-84,266,12,-.8,22],[-43,266,13,.7,23],[-85,275,14,.5,24],[-43,275,12,-.5,25],[-85,287,12,.7,26],[-43,287,14,-.7,27],[-86,292,12,-.5,28],[-42.5,291,12,.6,29],
     [-84,318,12,.8,30],[-44,316,13,-.8,31],[-84,340,14,-.5,32],[-44,338,12,.6,33],[-84,372,13,.7,34],[-44,368,14,-.7,35],[-84,402,12,.5,36],[-44,394,12,-.6,37],[-84,426,13,-.6,38],[-44,424,12,.5,39],
     [-102,-136,12,.6,40],[102,-136,12,-.6,41],[-102,-220,13,-.7,42],[102,-220,12,.7,43],[-98,-436,12,.5,44],[98,-436,12,-.5,45],
     [-103,97,13,.6,46],[-103,128,12,-.6,47],[-104,158,13,.5,48],[103,66,12,-.6,49],[103,104,13,.6,50],[103,204,12,-.5,51],
     [-42,298,12,-.7,52],[104,168,12,.6,53],[-103,-96,12,.5,54],[-104,-26,13,-.5,55],[-104,-144,12,.6,56],[102,-142,13,-.6,57],
     [-42,-242,12,.6,58],[56,-248,13,-.6,59],[-101,-238,12,.5,60],[101,-244,13,-.5,61],[-52,-480,12,.6,62],[36,-486,12,-.6,63],[44,-466,13,.5,64]
   ]};
 const wallStart={x:34.8,z:56,y:null,yaw:.18},landingStart={x:0,z:-32,yaw:0};
 const landingPad={x0:-5,x1:5,z0:-6,z1:8,id:'Tidal precision pad'},roofPad={x0:-5,x1:5,z0:66,z1:85,id:'Roof precision pad'};
 const northRoof={id:'north',name:'Moonspire terrace',x0:-18,x1:18,z0:192,z1:250,height:9};
 const bridge={id:'bridge',name:'Pearl seam shortcut',x0:-5,x1:5,z0:250,z1:264,height:9,hidden:true};
 const highRoof={id:'high',name:'Moonspire overlook',x0:-20,x1:20,z0:264,z1:294,height:9};
 const eastRoof={id:'east',name:'Lantern balcony',x0:60,x1:91,z0:150,z1:224,height:8.2};
 const annex={id:"annex",name:"Tideglass annex",x0:28,x1:49,z0:174,z1:250,height:8.2},annexBridge={id:"annex-pass",name:"Tideglass passage shortcut",x0:49,x1:60,z0:190,z1:200,height:8.2,hidden:true};
 // Nacre Riviera, the new south district beyond the Venice bowls: Motel Nacre
 // rooftop, the Lido opal pavilion and the little lifeguard tower are solid roofs.
 const motelRoof={id:'motel',name:'Motel Nacre rooftop',x0:52,x1:88,z0:-392,z1:-348,height:7};
 const pavilionRoof={id:'pavilion',name:'Lido opal pavilion',x0:42,x1:80,z0:-504,z1:-478,height:6.2};
 const lifeguardRoof={id:'lifeguard',name:'Lido lifeguard tower',x0:16,x1:28,z0:-488,z1:-476,height:4.8};
 const spireRoof={id:'signal-spire',name:'Signal Spire sky deck',x0:94,x1:108,z0:-124,z1:-44,height:20.6};
 const pirateRoof={id:'pirate-tv',name:'Pirate TV roof',x0:94,x1:108,z0:-40,z1:32,height:18.6};
 const slushRoof={id:'slush-house',name:'Slush House sky terrace',x0:-102,x1:-90,z0:16,z1:88,height:18.6};
 const relayRoof={id:'dream-relay',name:'Dreampunk Relay roof',x0:78,x1:108,z0:224,z1:300,height:18.6};
 const roofs=[roof,northRoof,bridge,highRoof,eastRoof,annex,annexBridge,motelRoof,pavilionRoof,lifeguardRoof,spireRoof,pirateRoof,slushRoof,relayRoof];
 const pads=[landingPad,{...roofPad,y:roof.height},{id:'Moonspire precision pad',x0:-7,x1:7,z0:218,z1:237,y:9},{id:'Overlook precision pad',x0:-6,x1:6,z0:270,z1:287,y:9},{id:'Lantern precision pad',x0:68,x1:84,z0:179,z1:199,y:8.2},{id:'Cable landing pad',x0:-91,x1:-65,z0:165,z1:183,y:0},{id:'Motel Nacre pad',x0:60,x1:80,z0:-384,z1:-360,y:7},{id:'Lido pavilion pad',x0:50,x1:72,z0:-498,z1:-484,y:6.2},{id:'Signal Spire sky pad',x0:98,x1:106,z0:-104,z1:-64,y:20.6},{id:'Pirate TV roof pad',x0:98,x1:106,z0:-26,z1:6,y:18.6},{id:'Slush House sky pad',x0:-100,x1:-92,z0:34,z1:64,y:18.6},{id:'Dream Relay roof pad',x0:88,x1:102,z0:244,z1:280,y:18.6}];
 const ramps=[{id:'original',x0:-6,x1:6,z0:12,z1:24,height:2.82,lip:3.5,name:'Launch ramp'},
 {id:'moonspire',x0:-9,x1:9,z0:150,z1:174,height:4.6,lip:4.5,name:'Moonspire launch ramp'},
 {id:'lantern',x0:64,x1:87,z0:111,z1:135,height:4.2,lip:4.5,name:'Lantern launch ramp'},
 {id:'freestyle',x0:22,x1:34,z0:-96,z1:-78,height:3,lip:4,name:'Freestyle kicker'},
 {id:'lido',x0:58,x1:82,z0:-422,z1:-400,height:5.6,lip:5.5,name:'Lido launch ramp',launchDirection:[0,1]}];
 // Each control point [x,y,z] describes actual rail top. A curved path is represented
 // by a densely sampled rounded polyline, with interpolation in the physics module.
 function rounded(points,steps=9){
   const out=[points[0]];
   for(let j=1;j<points.length-1;j++){
     const a=points[j-1],b=points[j],c=points[j+1];
     const l=b.map((v,k)=>v+(a[k]-v)*.18),r=b.map((v,k)=>v+(c[k]-v)*.18);
     out.push(l);for(let i=1;i<=steps;i++){const t=i/steps;out.push(l.map((v,k)=>(1-t)**2*v+2*t*(1-t)*b[k]+t*t*r[k]));}
   }out.push(points.at(-1));return out;
 }
 const rails=[
 {id:'cable',name:'Pearl current cable',kind:'Suspended cable',color:'#8ef6e7',points:rounded([[-78,.45,36],[-78,1.2,66],[-82,5.8,100],[-87,8,127],[-78,7,154]])},
 {id:'promenade',name:'Coral promenade railing',kind:'Balcony railing',color:'#f0b4df',points:rounded([[76,.45,-72],[76,.9,-42],[83,1.8,-12],[88,1.5,18],[80,.7,44]])},
 {id:'balcony',name:'Lantern neon trim',kind:'Architectural trim',color:'#ffe2a8',points:rounded([[85,8.48,158],[85,8.48,178],[85,8.48,202],[85,8.48,207]])},
 {id:'vesper-link',name:'Vesper transfer spine',kind:'Wall-to-roof magnetic link',color:'#ffd69e',points:rounded([[45.8,9.25,117],[44.7,9.35,125],[43.4,8.55,143],[41.4,8.50,163],[39,8.48,180],[39,8.48,195]])},
 {id:'overlook-link',name:'Moonspire transfer bridge',kind:'Roof-to-roof magnetic link',color:'#d5b8ff',points:rounded([[39,8.48,232],[39,8.65,239],[34,9.28,252],[24,9.65,261],[16,9.55,271],[12,9.28,278]])},
 {id:'seam',shortcut:{id:'bridge',z0:250,z1:264},name:'Pearl seam railing',kind:'Roof-to-roof shortcut',color:'#b9a5ff',points:rounded([[3.2,9.28,227],[3.2,9.28,244],[3.2,9.28,264],[3.2,9.28,284]])},
 // Venice bowl plaza rails: five flowing grind lines with rolling hills, banked
 // curves and drop-in tails. Every tail ends over a Venice pool, so a released
 // grind falls into main, clover or square instead of running off the park edge.
 {id:'venice-main-rim',name:'Main pool sunset roller',kind:'Venice roller rail into the main pool',color:'#ffc2de',points:rounded([[-100,1.0,-170],[-94,1.5,-163],[-84,2.6,-158.5],[-68,3.2,-157.5],[-54,2.4,-156.5],[-44,3.1,-157.5],[-36,2.2,-158],[-28,2.6,-162],[-24,2.0,-168],[-26,1.3,-174]],7)},
 {id:'venice-clover-rim',name:'Clover cloverleaf wave rail',kind:'Venice wave rail into the clover pool',color:'#a9f1ee',points:rounded([[-8,1.0,-164],[-2,1.6,-158],[10,2.8,-152.5],[24,3.4,-151],[36,2.3,-152.5],[44,3.0,-156],[46,2.3,-161],[40,1.8,-168],[34,1.3,-176]],7)},
 {id:'venice-square-rim',name:'Square skyline hill rail',kind:'Venice hill rail into the square pool',color:'#ffe0a8',points:rounded([[50,1.0,-154],[56,1.8,-149],[68,3.2,-147.5],[82,3.6,-149],[94,2.5,-153],[101,3.1,-159],[98,2.3,-167],[90,1.9,-174],[82,1.3,-184]],7)},
 {id:'venice-south-rim',name:'South shore double-hump rail',kind:'Venice double-hump rail into the clover pool',color:'#d5b8ff',points:rounded([[-102,1.0,-223],[-92,1.8,-218.5],[-80,3.0,-214],[-67,2.0,-214.5],[-54,3.3,-218],[-42,2.7,-223],[-30,3.0,-224],[-18,2.3,-222],[-4,1.9,-217],[8,1.6,-212],[16,1.3,-206]],7)},
 {id:'venice-square-south',name:'Square south drop-in rail',kind:'Venice banked drop-in into the square pool',color:'#e6a6d9',points:rounded([[48,1.0,-231],[58,1.8,-226],[72,3.2,-222.5],[86,2.4,-223],[97,3.0,-228],[96,2.2,-233],[88,1.9,-228],[84,1.7,-222],[78,1.3,-212]],7)},
 {id:'motel-drop',name:'Motel Nacre drop-in',kind:'Rooftop to bowl drop-in',color:'#ffd2ec',points:rounded([[80,7.38,-384],[70,7.38,-384],[58,7.38,-386],[50,7.05,-392],[40,6.2,-397],[28,5.2,-400],[14,4.2,-402],[-6,3.2,-402]])},
 {id:'lido-tide',name:'Lido tide rail',kind:'Beach boardwalk handrail',color:'#b8f6ff',points:rounded([[-40,1.05,-474],[-24,1.0,-477],[-6,1.05,-478],[10,1.0,-476]])}
 ];
 const starts={bowl:{x:-52,z:-230,yaw:0},reversal:{x:0,z:-100,yaw:0},flow:{...wallStart},carve:{x:-57,z:112,yaw:0},speed:{x:-57,z:-112,yaw:0},cable:{x:-78,z:16,yaw:0},promenade:{x:76,z:-94,yaw:0},moonspire:{x:0,z:116,yaw:0},lantern:{x:75,z:79,yaw:0},balcony:{x:85,z:153,y:8.2,yaw:0},seam:{x:3.2,z:213,y:9,yaw:0},ridge:{x:-78,z:-36,yaw:0},freestyle:{x:28,z:-119,yaw:0},moonwall:{x:-88.8,z:192,yaw:-.18},riviera:{x:8,z:-246,yaw:Math.PI},lido:{x:0,z:-450,yaw:Math.PI}};
 const contains=(a,x,z)=>x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1;
 function mound(x,z,x0,x1,z0,z1,h){
   const a=(x-x0)/(x1-x0),b=(z-z0)/(z1-z0);
   if(a<=0||a>=1||b<=0||b>=1)return {height:0,slopeX:0,slopeZ:0};
   const X=Math.sin(Math.PI*a),Z=Math.sin(Math.PI*b);
   return {height:h*X*X*Z*Z,slopeX:h*Math.PI/(x1-x0)*Math.sin(2*Math.PI*a)*Z*Z,slopeZ:h*Math.PI/(z1-z0)*Math.sin(2*Math.PI*b)*X*X};
 }
 function hill(x,z){
   if(Math.abs(x)>24&&Math.abs(x)<48&&z>-42&&z<54)return mound(x,z,x<0?-48:24,x<0?-24:48,-42,54,11);
   if(x>-96&&x<-60&&z>-114&&z<14)return mound(x,z,-96,-60,-114,14,17);
   if(x>62&&x<98&&z>51&&z<105)return mound(x,z,62,98,51,105,6);
   // Nacre Riviera: two giant bombing hills flank the serpentine bowl, plus two beach dunes.
   if(x>-104&&x<-66&&z>-340&&z<-250)return mound(x,z,-104,-66,-340,-250,23);
   if(x>64&&x<106&&z>-334&&z<-250)return mound(x,z,64,106,-334,-250,21);
   if(x>-104&&x<-64&&z>-478&&z<-438)return mound(x,z,-104,-64,-478,-438,4.6);
   if(x>64&&x<102&&z>-484&&z<-440)return mound(x,z,64,102,-484,-440,4.4);
   return {height:0,slopeX:0,slopeZ:0};
 }
 const railBoxes=rails.map(r=>({r,x0:Math.min(...r.points.map(p=>p[0]))-4,x1:Math.max(...r.points.map(p=>p[0]))+4,z0:Math.min(...r.points.map(p=>p[2]))-4,z1:Math.max(...r.points.map(p=>p[2]))+4}));
 const nearbyRails=(x,z)=>railBoxes.filter(a=>contains(a,x,z)).map(a=>a.r);
 // Venice Beach inspired bowls in the south plaza (z < coreZ0). The real park is
 // about 16,000 sq ft (1,486 m2) of in-ground concrete. Pools are 1.5x the first build
 // in plan (walls and half-widths) and 2.5x deeper: the main pool runs 15 ft (4.57 m)
 // shallow to 23.75 ft (7.24 m) deep. 1 sim unit = 0.42 m in the park (PARK_SCALE).
 // Each bowl is a spine polyline of
 // [x, z, halfWidth, depth]; wall is the transition width. The smoothstep wall keeps
 // slope 0 at the rim and at the floor so the hover field follows the concrete.
 // For the new pools, wall (13-14) is wider than the half-width, so the centre
 // floor depth is about 80% of the listed spine D (e.g. 9.6 -> about 7.7).
 // Nacre Riviera adds the Chromatide serpentine, a long snake run that turns into a
 // path toward the Lido beach, plus a Pearl drop pool west of the snake run, on the deck
 // just north of the western beach dune.
 const bowls=[
   {id:'main',name:'Venice main pool',wall:21.25,points:[[-75,-192,21.25,11.0],[-57,-195,25.5,13.0],[-41,-189,27.0,15.25],[-28,-184,21.25,17.25]]},
   {id:'clover',name:'Venice clover pool',wall:16.25,points:[[15,-200,16.5,11.5],[22,-191,12.75,12.5],[30,-181,16.5,13.5]]},
   {id:'square',name:'Venice square pool',wall:16.25,points:[[75,-204,22.5,11.0],[75,-187,22.5,11.0]]},
   {id:'serpentine',name:'Chromatide serpentine',wall:14,points:[[-38,-262,9,9.6],[-18,-276,10,9.8],[10,-286,11,10],[34,-300,10.5,10.2],[44,-320,10,10.2],[28,-340,10.5,10.2],[0,-348,11,10],[-26,-360,11,10],[-40,-382,10.5,9.8],[-28,-402,10,9.6],[-2,-412,10,9.4]]},
   {id:'pearl',name:'Pearl drop pool',wall:13,points:[[-84,-414,10,9.5],[-86,-428,9.5,10]]}
 ];
 // Serpentine rim rail: a grind line that follows the east rim of the snake run.
 // She can latch it from the deck, grind round the bends and Q vault into the bowl.
 {
   const snake=bowls.find(b=>b.id==='serpentine'),pts=snake.points,rim=[];
   for(let i=0;i<pts.length;i++){
     const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],tvx=b[0]-a[0],tvz=b[1]-a[1],l=Math.hypot(tvx,tvz)||1,px=-tvz/l,pz=tvx/l,off=pts[i][2]+.9;
     rim.push([pts[i][0]+px*off,.95+.05*Math.sin(i*1.3),pts[i][1]+pz*off]);
   }
   rails.push({id:'serpentine-rail',name:'Chromatide rim rail',kind:'Serpentine rim handrail',color:'#ffe0a8',points:rounded(rim,6)});
   railBoxes.push({r:rails.at(-1),x0:Math.min(...rim.map(p=>p[0]))-4,x1:Math.max(...rim.map(p=>p[0]))+4,z0:Math.min(...rim.map(p=>p[2]))-4,z1:Math.max(...rim.map(p=>p[2]))+4});
 }
 const bowlBox=(()=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const b of bowls)for(const p of b.points){const w=p[2]+b.wall;x0=Math.min(x0,p[0]-w);x1=Math.max(x1,p[0]+w);z0=Math.min(z0,p[1]-w);z1=Math.max(z1,p[1]+w);}return {x0,x1,z0,z1};})();
 function bowlShape(b,x,z){
   const pts=b.points,T=b.wall;let h=0;
   const drop=(din,D)=>{if(din<=0)return 0;const u=Math.min(1,din/T);return -D*u*u*(3-2*u);};
   if(pts.length===1){const p=pts[0];return drop(p[2]-Math.hypot(x-p[0],z-p[1]),p[3]);}
   for(let i=0;i+1<pts.length;i++){
     const a=pts[i],c=pts[i+1],ex=c[0]-a[0],ez=c[1]-a[1],l2=ex*ex+ez*ez;
     let k=l2>1e-9?((x-a[0])*ex+(z-a[1])*ez)/l2:0;k=Math.max(0,Math.min(1,k));
     const d=Math.hypot(x-(a[0]+ex*k),z-(a[1]+ez*k)),w=a[2]+(c[2]-a[2])*k,D=a[3]+(c[3]-a[3])*k,v=drop(w-d,D);
     if(v<h)h=v;
   }
   return h;
 }
 function bowlHeight(x,z){if(x<bowlBox.x0||x>bowlBox.x1||z<bowlBox.z0||z>bowlBox.z1)return 0;let h=0;for(const b of bowls){const v=bowlShape(b,x,z);if(v<h)h=v;}return h;}
 // Bowl rim polylines: the actual top edge where the concrete returns to deck
 // level. Each segment stores its midpoint inward normal toward the bowl spine
 // and an expanded AABB for fast nearby lookup by physics, HUD and rendering.
 const rims=[],rimByBowl={};
 {
   const spineNear=(b,x,z)=>{
     const pts=b.points;if(pts.length===1)return {x:pts[0][0],z:pts[0][1]};
     let best=null;
     for(let i=0;i+1<pts.length;i++){
       const a=pts[i],c=pts[i+1],ex=c[0]-a[0],ez=c[1]-a[1],l2=ex*ex+ez*ez||1,k=Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[1])*ez)/l2));
       const px=a[0]+ex*k,pz=a[1]+ez*k,d=(x-px)*(x-px)+(z-pz)*(z-pz);
       if(!best||d<best.d)best={d,x:px,z:pz};
     }
     return best;
   };
   const addRim=(b,edge,ax,az,bx,bz)=>{
     if(Math.hypot(bx-ax,bz-az)<.05)return;
     const mx=(ax+bx)/2,mz=(az+bz)/2,near=spineNear(b,mx,mz),nx=near.x-mx,nz=near.z-mz,nl=Math.hypot(nx,nz)||1;
     const seg={bowl:b.id,bowlName:b.name,edge,ax,az,bx,bz,nx:nx/nl,nz:nz/nl,minX:Math.min(ax,bx)-9,maxX:Math.max(ax,bx)+9,minZ:Math.min(az,bz)-9,maxZ:Math.max(az,bz)+9};
     rims.push(seg);(rimByBowl[b.id]||(rimByBowl[b.id]=[])).push(seg);
   };
   for(const b of bowls){
     const pts=b.points;
     if(pts.length===1){
       const p=pts[0],n=32;
       for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;addRim(b,'cap',p[0]+Math.cos(a0)*p[2],p[1]+Math.sin(a0)*p[2],p[0]+Math.cos(a1)*p[2],p[1]+Math.sin(a1)*p[2]);}
       continue;
     }
     const samples=[];
     for(let i=0;i+1<pts.length;i++){
       const a=pts[i],c=pts[i+1],len=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(2,Math.ceil(len/4));
       for(let k=i?1:0;k<=n;k++){const t=k/n;samples.push({x:a[0]+(c[0]-a[0])*t,z:a[1]+(c[1]-a[1])*t,w:a[2]+(c[2]-a[2])*t});}
     }
     const left=[],right=[];
     for(let j=0;j<samples.length;j++){
       const s=samples[j],prev=samples[Math.max(0,j-1)],next=samples[Math.min(samples.length-1,j+1)];
       let tx=next.x-prev.x,tz=next.z-prev.z,tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
       const nx=-tz,nz=tx;
       const out=(sx,sz)=>{
         for(let d=s.w;d<=s.w+b.wall+4;d+=.25){const x=s.x+sx*d,z=s.z+sz*d;if(bowlHeight(x,z)>=-.0025)return [x,z];}
         return [s.x+sx*s.w,s.z+sz*s.w];
       };
       left.push(out(nx,nz));right.push(out(-nx,-nz));
     }
     for(let j=0;j+1<samples.length;j++){
       addRim(b,'left',left[j][0],left[j][1],left[j+1][0],left[j+1][1]);
       addRim(b,'right',right[j][0],right[j][1],right[j+1][0],right[j+1][1]);
     }
     const cap=(s,tx,tz,sign,label)=>{
       const nx=-tz,nz=tx,ring=[],steps=10;
       for(let k=0;k<=steps;k++){const th=Math.PI*k/steps,c=Math.cos(th),sn=Math.sin(th)*sign;ring.push([s.x+s.w*(nx*c+tx*sn),s.z+s.w*(nz*c+tz*sn)]);}
       for(let k=0;k<steps;k++)addRim(b,label,ring[k][0],ring[k][1],ring[k+1][0],ring[k+1][1]);
     };
     const a0=samples[0],a1=samples[1],z0=samples.at(-1),z1=samples.at(-2);
     let stx=a1.x-a0.x,stz=a1.z-a0.z,sl=Math.hypot(stx,stz)||1;cap(a0,stx/sl,stz/sl,-1,'start');
     let etx=z0.x-z1.x,etz=z0.z-z1.z,el=Math.hypot(etx,etz)||1;cap(z0,etx/el,etz/el,1,'end');
   }
 }
 const rimBowlBoxes=bowls.map(b=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of b.points){const w=p[2]+b.wall;x0=Math.min(x0,p[0]-w);x1=Math.max(x1,p[0]+w);z0=Math.min(z0,p[1]-w);z1=Math.max(z1,p[1]+w);}return {id:b.id,x0:x0-10,x1:x1+10,z0:z0-10,z1:z1+10};});
 const EMPTY_RIMS=[];
 function nearbyRims(x,z){
   let out=null;
   for(const box of rimBowlBoxes){
     if(x<box.x0||x>box.x1||z<box.z0||z>box.z1)continue;
     for(const r of rimByBowl[box.id])if(x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ){(out||(out=[])).push(r);}
   }
   return out||EMPTY_RIMS;
 }
 function bowlAt(x,z){
   if(x<bowlBox.x0||x>bowlBox.x1||z<bowlBox.z0||z>bowlBox.z1)return null;
   let h=0,found=null;for(const b of bowls){const v=bowlShape(b,x,z);if(v<h){h=v;found=b;}}
   if(!found)return null;
   const e=.05,sx=(bowlHeight(x+e,z)-bowlHeight(x-e,z))/(2*e),sz=(bowlHeight(x,z+e)-bowlHeight(x,z-e))/(2*e);
   return {id:found.id,name:found.name,height:h,slopeX:sx,slopeZ:sz,depth:-h};
 }
 // The Lido beach starts south of the checkered terrace. A gentle shore bank drops
 // the last 18 units toward the sea; the sand skirt in integration.js carries it
 // down to the water.
 const beach={x0:-106,x1:106,z0:-518,z1:-432,shoreZ:-500,shoreDrop:.42};
 const checker={x0:-36,x1:36,z0:-474,z1:-446};
 const riviera={name:'Nacre Riviera',z0:bounds.z0,oldZ0:-234,motel:motelRoof,pavilion:pavilionRoof,lifeguard:lifeguardRoof,beach,checker,start:starts.riviera,lidoStart:starts.lido};
 function terrain(x,z){
   let t={height:0,magnet:1,grip:1,name:'Standard deck',slopeX:0,slopeZ:0};
   if(z>coreZ0&&x>=-24&&x<-12){t.name='Magnetic rail';t.magnet=1.38;t.grip=1.42;}
   if(z>coreZ0&&x>=12&&x<24){t.name='Drift deck';t.magnet=.70;t.grip=.26;}
   if(z>coreZ0&&x>=-61&&x<=-53){t.name='Longline speedway';t.grip=1.18;}
   const h=hill(x,z);if(h.height>0){Object.assign(t,h);t.name=z<beach.z1?'Lido dunes':x<-60?'Breakwater descent':x>60?'Lantern rolling street':'Tidal ridge';}
   const hole=bowlAt(x,z);if(hole){t.height=hole.height;t.slopeX=hole.slopeX;t.slopeZ=hole.slopeZ;t.name=hole.name;t.bowl=hole.id;}
   if(!hole&&z<beach.z1){
     if(!(h.height>0)){
       if(z<beach.shoreZ){t.height=Math.max(-beach.shoreDrop,beach.shoreDrop/18*(z-beach.shoreZ));t.slopeX=0;t.slopeZ=beach.shoreDrop/18;}
       t.name='Lido Nacre beach';
     }
   }
   const ramp=ramps.find(r=>contains(r,x,z)&&z<r.z1);
   if(ramp){t.height=(z-ramp.z0)*ramp.height/(ramp.z1-ramp.z0);t.name=ramp.name;t.slopeX=0;t.slopeZ=ramp.height/(ramp.z1-ramp.z0);t.launch=z>=ramp.z1-ramp.lip;t.launchDirection=[0,1];}
   const w=walls.find(w=>z>=w.z0&&z<=w.z1&&(x-w.x0)*(w.side||1)>=-6);if(w)t.wall=w;
   const r=roofs.find(r=>x>=r.x0&&x<r.x1&&z>=r.z0&&z<r.z1);
   const groundPad=pads.find(a=>!a.y&&contains(a,x,z));if(groundPad)t.landingTarget=groundPad.id;
   if(r){const pad=pads.find(a=>a.y===r.height&&contains(a,x,z));t.roofTarget=pad?.id||null;t.roofHeight=r.height;t.roofName=r.name;t.solidRoof=true;t.roofId=r.id;t.shortcutId=r.hidden?r.id:null;}
   t.rails=nearbyRails(x,z);t.rims=nearbyRims(x,z);return t;
 }
 return {terrain,bounds,coreZ0,bowls,bowlAt,bowlHeight,rims,roof,hill,wall,wallStart,landingPad,roofPad,landingStart,roofs,walls,ramps,pads,rails,starts,bridge,riviera,nacreHeights,skyClimbs,area:2*bounds.x*(bounds.z1-bounds.z0)};
});
