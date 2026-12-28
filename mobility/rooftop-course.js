/* HBL-007 coastal freeride district; geometry/terrain metadata independent of renderer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RooftopCourse=api;})(globalThis,function(){
 'use strict';
 const bounds={x:108,z0:-520,z1:306},coreZ0=-126,roof={id:'origin',name:'Rooftop deck',x0:-12,x1:12,z0:36,z1:102,height:7.2,open:true};
 const wall={id:'vesper-arc',name:'Vesper Arc facade',x0:38,z0:54,z1:111,radius:9,verticalHeight:3,side:1};
 // 24 Dec 2026: the Moon Basin wall now starts at z 178 (was 190). The 12 extra
 // units at its south end give the wall a longer run and meet the Sky Rail that
 // comes north from the Slush House roof rail around the palm at (-103, 128).
 const wall2={id:'moon-basin',name:'Moon Basin facade',x0:-92,z0:178,z1:260,radius:8,verticalHeight:3,side:-1,building:{id:'moon-basin-apartments',name:'Moon Basin Apartments',x0:-134,x1:-110,z0:174,z1:292,top:38}};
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
   // Angel City build 1 (27 Dec 2026): the first retrofuturist angel quarter on
   // the Nacre Heights slab. The slab is real playable ground now (x ±111,
   // z 304..431): the ANGEL CITY arch over the avenue, the Halo Court medallion,
   // the Sky Circle sunburst plaza with the Seraph spire and its halo, ring
   // lamps, balustrades and benches. The full v8 two-floor town is not built yet.
   play:{x0:-111,x1:111,z0:304,z1:431},
   angelCity:{arch:{x:-64,z:428.4,col:18.4,boardY:16.6,boardW:28.8,boardH:7.2,sunY:21.4,sunL:2.6,haloY:28.0,haloR:4.9},
     plaza:{x:-64,z:418.5,r:8.2},
     seraph:{x:48,z:366,r:10.6,plinth:6.0,spire:40.6,haloY:33.6,haloR:7.4},
     rails:{north:431.25,side:111.25},
     benches:[[48,352.2,3.2,.8],[48,379.8,3.2,.8],[34.2,366,.8,3.2],[61.8,366,.8,3.2]]},
   towers:[
     {id:'opal-arms',name:'Opal Arms',x0:-112,x1:-86,z0:314,z1:348,h:46,palette:0},
     {id:'angelwing',name:'Angelwing',x0:-42,x1:-16,z0:312,z1:344,h:38,palette:1},
     {id:'nacre-tower',name:'Nacre Tower',x0:-114,x1:-88,z0:360,z1:392,h:60,palette:2},
     {id:'moon-row',name:'Moon Row',x0:-42,x1:-16,z0:356,z1:386,h:50,palette:3},
     {id:'tide-court',name:'Tide Court',x0:-112,x1:-88,z0:404,z1:432,h:54,palette:4},
     {id:'pearl-spire',name:'Pearl Spire',x0:-42,x1:-16,z0:398,z1:428,h:64,palette:5}
   ],
   palms:[
     [-82,171,13,.9,21],[-84,266,12,-.8,22],[-43,266,13,.7,23],[-85,275,14,.5,24],[-43,275,12,-.5,25],[-85,287,12,.7,26],[-43,287,14,-.7,27],[-87,297,12,-.5,28],[-42.5,291,12,.6,29],
     [-84,318,12,.8,30],[-44,316,13,-.8,31],[-84,340,14,-.5,32],[-44,338,12,.6,33],[-84,372,13,.7,34],[-44,368,14,-.7,35],[-84,402,12,.5,36],[-44,394,12,-.6,37],[-84,426,13,-.6,38],[-44,424,12,.5,39],
     [-102,-136,12,.6,40],[102,-136,12,-.6,41],[-102,-220,13,-.7,42],[102,-220,12,.7,43],[-98,-436,12,.5,44],[98,-436,12,-.5,45],
     [-103,97,13,.6,46],[-103,128,12,-.6,47],[-104,158,13,.5,48],[103,66,12,-.6,49],[103,104,13,.6,50],[103,204,12,-.5,51],
     [-42,298,12,-.7,52],[104,168,12,.6,53],[-103,-96,12,.5,54],[-104,-26,13,-.5,55],[-104,-144,12,.6,56],[102,-142,13,-.6,57],
     [-42,-242,12,.6,58],[56,-248,13,-.6,59],[-101,-238,12,.5,60],[101,-244,13,-.5,61],[-52,-480,12,.6,62],[36,-486,12,-.6,63],[44,-466,13,.5,64],
     [32,350,13,.6,65],[64,350,13,-.6,66],[32,382,13,-.5,67],[64,382,12,.5,68]
   ]};
 // Moon Basin Apartments ground-floor lobby: a hollow, walkable room inside the
 // tower with a forecourt door (east face, z 263..273), three open fly-in
 // windows (east face, y 11..13.2), nine furniture pieces and four wooden
 // lobby pillars. The collider lists live here so the decor (integration.js)
 // and the hoverboard physics share one source of truth.
 const lobby={x0:-131,x1:-113,z0:181,z1:283,ceil:13.2,door:{z0:263,z1:273,y1:5.4},winY0:10.6,windows:[[196,203],[217.5,224.5],[239,246]],
   pillars:[[-124,199],[-124,221],[-124,243],[-124,259]],
   plants:[[-129.9,182.5,.75],[-114.25,182.15,.75],[-114.6,281.2,.75]],
   porch:[[-109.4,260.9],[-109.4,275.1]],
   furniture:[
     ['Reception desk',-130.5,-125.8,268,278,1.41],
     ['Sofa lounge',-130.8,-128.6,247,256,1.67],
     ['Coffee table',-127.0,-125.2,249,254,.7],
     ['Sofa nook',-130.8,-128.6,202,211,1.67],
     ['Side table',-127.6,-126.2,206,207.4,1.3],
     ['Bench',-130.8,-129.4,238,244.5,1.45],
     ['Console bench',-130.8,-129.4,192,197,1.45],
     ['Vending machine',-130.9,-128.9,186,190,2.72],
     ['Luggage cart',-126.2,-123.8,184,186.2,1.9]
   ]};
 const hotelColliders=(()=>{
   const solids=[],rounds=[],ceil=lobby.ceil,S=(name,x0,x1,z0,z1,y0,y1)=>solids.push({name,x0,x1,z0,z1,y0,y1});
   // Hotel shell: 3-unit walls, hollow lobby on the ground floor, solid tower above.
   S('West wall',-134,-131,174,292,0,ceil);
   S('South wall',-134,-110,174,181,0,ceil);
   S('North wall',-134,-110,283,292,0,ceil);
   S('Tower',-134,-110,174,292,ceil,38);
   S('East wall',-113,-110,174,196,0,ceil);
   S('East wall',-113,-110,203,217.5,0,ceil);
   S('East wall',-113,-110,224.5,239,0,ceil);
   S('East wall',-113,-110,246,263,0,ceil);
   S('East wall',-113,-110,273,292,0,ceil);
   S('East door lintel',-113,-110,lobby.door.z0,lobby.door.z1,lobby.door.y1,ceil);
   for(const [z0,z1] of lobby.windows)S('Window sill',-113,-110,z0,z1,0,lobby.winY0);
   for(const [name,x0,x1,z0,z1,y1] of lobby.furniture)S(name,x0,x1,z0,z1,0,y1);
   S('Planter',-85.2,-83.2,263.5,265.5,0,1.4);
   // Round posts store the drawn radius; physics adds the 0.42 rider radius.
   for(const [x,z] of lobby.pillars)rounds.push({name:'Lobby pillar',x,z,r:.72,y0:0,y1:ceil});
   for(const [x,z,r] of lobby.plants)rounds.push({name:'Planter',x,z,r,y0:0,y1:2.5});
   for(const [x,z] of lobby.porch)rounds.push({name:'Porch pillar',x,z,r:.72,y0:0,y1:6.4});
   // The four pastel palm trunks on the forecourt in front of the hotel, full trunk height.
   for(const [x,z,h] of nacreHeights.palms){if(x>-100&&x<-78&&z>=266&&z<=300)rounds.push({name:'Forecourt palm',x,z,r:.52,y0:0,y1:h});}
   return {solids,rounds};
 })();
 nacreHeights.lobby=lobby;nacreHeights.colliders=hotelColliders;
// Angel City build 1 data (27 Dec 2026): eight halo ring lamps around the Sky
// Circle at radius 10.4, angles k*PI/4 + .39 (seraph centre 48, 366).
nacreHeights.angelCity.ringLamps=Array.from({length:8},(_,k)=>{const a=k*Math.PI/4+.39,r=10.4,S=nacreHeights.angelCity.seraph;return {x:S.x+r*Math.cos(a),z:S.z+r*Math.sin(a),a};});
// Angel City build 1 colliders: the real ground objects on the Nacre Heights
// slab. The play rect is nacreHeights.play (x ±111, z 304..431); terrainBase()
// attaches these lists for x -113..113, z 304..433 in riding units. The old
// Hotel / Moon Basin lists above stay untouched for the lobby and the park.
const nacreColliders=(()=>{
  const H=nacreHeights,AC=H.angelCity,P=H.play,solids=[],rounds=[],S=(name,x0,x1,z0,z1,y0,y1)=>solids.push({name,x0,x1,z0,z1,y0,y1});
  // Six skyline towers: full footprints from the slab to each roof.
  for(const t of H.towers)S(t.name,t.x0,t.x1,t.z0,t.z1,0,t.h);
  // Nacre Heights gateway at z 309: the two pastel gate columns up to the beam.
  for(const px of [H.gate.x0,H.gate.x1])S('Nacre Heights gate column',px-1.7,px+1.7,H.gate.z-1.7,H.gate.z+1.7,0,12);
  // Avenue planters at z 320.5 and 376.5 (2 x 2 boxes, 1.16 high).
  for(const [px,pz] of [[-84.2,320.5],[-84.2,376.5],[-45,320.5],[-45,376.5]])S('Avenue planter',px-1,px+1,pz-1,pz+1,0,1.16);
  // Seraph plinth: square footprint around the 6.0-radius base drum, 0.9 high.
  const sx=AC.seraph.x,sz=AC.seraph.z,sp=AC.seraph.plinth;
  S('Seraph plinth',sx-sp,sx+sp,sz-sp,sz+sp,0,.9);
  // Four Sky Circle benches.
  for(const [cx,cz,w,d] of AC.benches)S('Sky Circle bench',cx-w/2,cx+w/2,cz-d/2,cz+d/2,0,.85);
  // Round posts: lamp poles along the avenue north of z 304, every Nacre palm,
  // the two ANGEL CITY arch columns, the Seraph spire and the eight halo ring lamps.
  for(const lx of [H.avenue.x0-2.6,H.avenue.x1+2.6])for(const lz of [326,354,382,410])rounds.push({name:'Avenue lamp',x:lx,z:lz,r:.22,y0:0,y1:4.2});
  for(const [x,z,h] of H.palms)if(z>P.z0&&x>P.x0-1&&x<P.x1+1)rounds.push({name:'Nacre palm',x,z,r:.52,y0:0,y1:h});
  const ar=AC.arch;
  for(const dx of [-ar.col,ar.col])rounds.push({name:'ANGEL CITY arch column',x:ar.x+dx,z:ar.z,r:1.25,y0:0,y1:21});
  rounds.push({name:'Seraph spire',x:sx,z:sz,r:1.9,y0:.9,y1:AC.seraph.spire});
  for(const l of AC.ringLamps)rounds.push({name:'Sky Circle lamp',x:l.x,z:l.z,r:.24,y0:0,y1:4.8});
  return {solids,rounds};
})();
nacreHeights.angelColliders=nacreColliders;
 const wallStart={x:34.8,z:56,y:null,yaw:.18},landingStart={x:0,z:-32,yaw:0};
 const landingPad={x0:-5,x1:5,z0:-6,z1:8,id:'Tidal precision pad'},roofPad={x0:-5,x1:5,z0:66,z1:85,id:'Roof precision pad'};
 const northRoof={id:'north',name:'Moonspire terrace',x0:-18,x1:18,z0:192,z1:250,height:9,open:true};
 const bridge={id:'bridge',name:'Pearl seam shortcut',x0:-5,x1:5,z0:250,z1:264,height:9,hidden:true,open:true};
 const highRoof={id:'high',name:'Moonspire overlook',x0:-20,x1:20,z0:264,z1:294,height:9,open:true};
 // The Lantern balcony pier ends at z 207: the freed north strip carries the
// Lantern pier stairs (pierStairs below) beside the Dreampunk Relay tower.
const eastRoof={id:'east',name:'Lantern balcony',x0:60,x1:91,z0:150,z1:207,height:8.2,open:true};
 const annex={id:"annex",name:"Tideglass annex",x0:28,x1:49,z0:174,z1:250,height:8.2,open:true},annexBridge={id:"annex-pass",name:"Tideglass passage shortcut",x0:49,x1:60,z0:190,z1:200,height:8.2,hidden:true,open:true};
 // Nacre Riviera, the new south district beyond the Venice bowls: Motel Nacre
 // rooftop and the tall lifeguard tower are solid roofs; the Lido opal pavilion roof
 // is hollow (see pavilionRoof below): open floor under the deck, ridable deck top.
 const motelRoof={id:'motel',name:'Motel Nacre rooftop',x0:52,x1:88,z0:-392,z1:-348,height:7};
// 24 Dec 2026: the Lido pavilion roof deck rises from 6.2 to 8.6 with its taller
 // pastel colonnade; the pad at line below follows the same height.
 // 24 Dec 2026, second pass: the deck is a hollow colonnade (hollow:true). The roof
 // slab still catches a rider from above and is a ceiling from below, but the ground
 // floor under it is open: the tiled plinth top (pavilionFloor, y 1.0, was 1.66) is a
 // ridable floor and the 18 pastel columns are round colliders, so Fiji rides under
 // the deck between the columns. The roof stays !open, so it keeps its purple slab.
 const pavilionRoof={id:'pavilion',name:'Lido opal pavilion',x0:42,x1:80,z0:-504,z1:-478,height:8.6,hollow:true};
 const pavilionFloor={x0:41,x1:81,z0:-504,z1:-478,h:1.0};
 const pavilionColumns=(()=>{const out=[];
   for(let i=0;i<7;i++)for(const z of [-480.5,-501.5])out.push({name:'Opal pavilion column',x:44+i*5.6,z,r:.5,y0:1.0,y1:16.8});
   for(const z of [-485,-497])for(const x of [44,78])out.push({name:'Opal pavilion column',x,z,r:.5,y0:1.0,y1:16.8});
   return out;})();
 // Cabin interior in course units: 8.0 x 8.2 outer, 5.7 tall with 0.32 walls,
 // a 0.18 raised floor, a 2.1 x 4.75 open doorway facing the plaza and a 0.78
 // deep built-in bench. Clear inside: 7.36 x 7.56 x 5.52 (about 3.1 x 3.2 x
 // 2.3 m at park scale), doorway about 0.9 x 2.0 m, so Fiji (about 1.9 m) fits.
 const lifeguardRoof={id:'lifeguard',name:'Lido lifeguard tower',x0:16,x1:28,z0:-488,z1:-476,height:21.0,
   cabin:{w:8.0,d:8.2,h:5.7,wall:.32,floor:.18,doorW:2.1,doorH:4.75,doorX:-1.8,bench:.78}};
 const spireRoof={id:'signal-spire',name:'Signal Spire sky deck',x0:94,x1:108,z0:-124,z1:-44,height:20.6};
 const pirateRoof={id:'pirate-tv',name:'Pirate TV roof',x0:94,x1:108,z0:-40,z1:32,height:18.6};
 // The Slush House sky terrace covers the full tower top (x -108..-96) and the
 // cantilevered strip over the magnetic ramp (x -96..-90), so a rider on the
 // roof can stay up there across the whole top.
 const slushRoof={id:'slush-house',name:'Slush House sky terrace',x0:-108,x1:-90,z0:16,z1:88,height:18.6};
 const relayRoof={id:'dream-relay',name:'Dreampunk Relay roof',x0:78,x1:108,z0:224,z1:300,height:18.6};
 const roofs=[roof,northRoof,bridge,highRoof,eastRoof,annex,annexBridge,motelRoof,pavilionRoof,lifeguardRoof,spireRoof,pirateRoof,slushRoof,relayRoof];
 // Open decks (Rooftop deck, Moonspire terrace and overlook, Lantern balcony,
 // Tideglass annex and the two roof-to-roof shortcuts) are flat slabs on support
 // posts, not buildings: riders pass under them and only the drawn posts stop
 // her. The deck underside is a ceiling slab at roof height. Building roofs
 // (Motel Nacre, Lido pavilion, Lido lifeguard tower and the four edge towers)
 // keep solidRoof and still block entry below. Post positions match the support
 // posts drawn under each roof in mobility/integration.js (x0+.7 / x1-.7, z from
 // z0+2 every 13 units, 0.20 local units wide in the 1.5x park wrapper, about
 // 0.36 course units radius; physics adds the 0.42 rider radius).
 const POST_R=.36,SLAB_T=.86,openDecks=roofs.filter(r=>r.open);
 for(const r of openDecks){
   r.posts=[];
   for(const a of [r.x0+.7,r.x1-.7])for(let c=r.z0+2;c<r.z1;c+=13)r.posts.push({name:r.name+' post',x:a,z:c,r:POST_R,y0:0,y1:r.height});
   r.slab={name:r.name+' deck',x0:r.x0,x1:r.x1,z0:r.z0,z1:r.z1,y0:r.height-SLAB_T,y1:r.height};
 }
 // The hollow Lido opal pavilion roof keeps the same ceiling slab as the open decks,
 // but no auto posts: its 18 pastel columns (pavilionColumns) are the round colliders.
 pavilionRoof.slab={name:'Lido opal pavilion deck',x0:pavilionRoof.x0,x1:pavilionRoof.x1,z0:pavilionRoof.z0,z1:pavilionRoof.z1,y0:pavilionRoof.height-SLAB_T,y1:pavilionRoof.height};
 const pads=[landingPad,{...roofPad,y:roof.height},{id:'Moonspire precision pad',x0:-7,x1:7,z0:218,z1:237,y:9},{id:'Overlook precision pad',x0:-6,x1:6,z0:270,z1:287,y:9},{id:'Lantern precision pad',x0:68,x1:84,z0:179,z1:199,y:8.2},{id:'Cable landing pad',x0:-91,x1:-65,z0:165,z1:183,y:0},{id:'Motel Nacre pad',x0:60,x1:80,z0:-384,z1:-360,y:7},{id:'Lido pavilion pad',x0:50,x1:72,z0:-498,z1:-484,y:8.6},{id:'Signal Spire sky pad',x0:98,x1:106,z0:-104,z1:-64,y:20.6},{id:'Pirate TV roof pad',x0:98,x1:106,z0:-26,z1:6,y:18.6},{id:'Slush House sky pad',x0:-100,x1:-92,z0:34,z1:64,y:18.6},{id:'Dream Relay roof pad',x0:88,x1:102,z0:244,z1:280,y:18.6}];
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
 // Sky Rail: the pastel blue-green rail system. The colour is #bdf8e8, the same
 // light blue-green as the tube along the top of the Slush House magnetic wall.
 // A Sky Rail starts on a billboard and links over to a roof rail. Two rails
 // open the system: riviera-gate-coaster (front lip at the south foot of the
 // Breakwater hill, up the front of the NACRE RIVIERA billboard and over its top
 // edge) and the pair melt-garden-link + slush-house-roof (bottom of the
 // SLUSHWAVE MELT GARDEN billboard to the Slush House roof rail).
 const SKY_RAIL='#bdf8e8';
 const rails=[
 {id:'cable',name:'Pearl current cable',kind:'Suspended cable',color:'#8ef6e7',points:rounded([[-78,.45,36],[-78,1.2,66],[-82,5.8,100],[-87,8,127],[-78,7,154]])},
 {id:'promenade',name:'Coral promenade railing',kind:'Balcony railing',color:'#f0b4df',points:rounded([[76,.45,-72],[76,.9,-42],[83,1.8,-12],[88,1.5,18],[80,.7,44]])},
 // Lantern pier railing: a .95-high handrail along the Lantern balcony pier (x 85)
 // that turns into the stair handrail at the pier's north end (z 203..207), follows
 // the 12-step pier stair flight down at the stair slope (8.2 rise / 13 run) to
 // ground level (z 220), then runs along the foot landing and ends at
 // (78.2, .95, 220.8). Grinding to the end drops the rider at ground level beside
 // the Dreampunk Relay tower.
 {id:'balcony',name:'Lantern pier railing',kind:'Pier stair handrail',color:'#ffe2a8',points:rounded([[85,9.15,158],[85,9.15,185],[85,9.15,203],[85,9.15,207],[85,.95,220],[80.5,.95,220.8],[78.2,.95,220.8]])},
 {id:'vesper-link',name:'Vesper transfer spine',kind:'Wall-to-roof magnetic link',color:'#ffd69e',points:rounded([[45.8,9.25,117],[44.7,9.35,125],[43.4,8.55,143],[41.4,8.50,163],[39,8.48,180],[39,8.48,195]])},
 {id:'overlook-link',name:'Moonspire transfer bridge',kind:'Roof-to-roof magnetic link',color:'#d5b8ff',points:rounded([[39,8.48,232],[39,8.65,239],[34,9.28,252],[24,9.65,261],[16,9.55,271],[12,9.28,278]])},
 {id:'seam',shortcut:{id:'bridge',z0:250,z1:264},name:'Pearl seam railing',kind:'Roof-to-roof shortcut',color:'#b9a5ff',points:rounded([[3.2,9.28,227],[3.2,9.28,244],[3.2,9.28,264],[3.2,9.28,284]])},
 // Venice bowl plaza rails: five flowing grind lines with rolling hills, banked
 // curves and drop-in tails. Every tail ends over a Venice pool, so a released
 // grind falls into main, clover or square instead of running off the park edge.
 // The two left rails now start at the same west hub point (-100, 1, -170): the
 // main pool sunset roller rolls east along the north rim and ends over the main
 // pool, and the south shore double-hump rail runs down the west side of the main
 // pool over a hill, round a banked hairpin turn at the south-west corner of the
 // pier, then east along the south rim and ends over the clover pool. A grind that
 // comes down either left rail rolls through the hub onto the other rail, so the
 // two left rails finish in the main pool or the clover pool, never at the west
 // end of the pier.
 {id:'venice-main-rim',name:'Main pool sunset roller',kind:'Venice roller rail into the main pool',color:'#ffc2de',points:rounded([[-100,1.0,-170],[-94,1.5,-163],[-84,2.6,-158.5],[-68,3.2,-157.5],[-54,2.4,-156.5],[-44,3.1,-157.5],[-36,2.2,-158],[-28,2.6,-162],[-24,2.0,-168],[-26,1.3,-174]],7)},
 {id:'venice-clover-rim',name:'Clover cloverleaf wave rail',kind:'Venice wave rail into the clover pool',color:'#a9f1ee',points:rounded([[-8,1.0,-164],[-2,1.6,-158],[10,2.8,-152.5],[24,3.4,-151],[36,2.3,-152.5],[44,3.0,-156],[46,2.3,-161],[40,1.8,-168],[34,1.3,-176]],7)},
 {id:'venice-square-rim',name:'Square skyline hill rail',kind:'Venice hill rail into the square pool',color:'#ffe0a8',points:rounded([[50,1.0,-154],[56,1.8,-149],[68,3.2,-147.5],[82,3.6,-149],[94,2.5,-153],[101,3.1,-159],[98,2.3,-167],[90,1.9,-174],[82,1.3,-184]],7)},
 // South shore double-hump rail: starts at the shared west hub (-100, 1, -170), the
 // same point as the start of venice-main-rim. It sweeps down the west side of the
 // main pool (x about -104, over a 2.6-unit hill), bends inside the west-side palm
 // at (-102, -220) (about x -99, 2.7 units clear of the trunk), banks round a hairpin
 // turn at the south-west corner of the pier (z about -230) and runs east along the
 // south rim
 // to its tail over the clover pool at (16, 1.3, -206).
 {id:'venice-south-rim',name:'South shore double-hump rail',kind:'Venice double-hump rail into the clover pool',color:'#d5b8ff',points:rounded([[-100,1.0,-170],[-101.6,1.45,-173.0],[-102.8,1.95,-178.0],[-103.6,2.4,-185.0],[-103.9,2.62,-193.0],[-103.9,2.5,-201.0],[-103.6,2.2,-209.0],[-102.4,1.95,-212.6],[-100.3,1.72,-216.2],[-99.2,1.52,-219.8],[-99.15,1.40,-223.2],[-100.1,1.28,-226.2],[-99.6,1.22,-228.6],[-97.4,1.22,-230.2],[-95.0,1.32,-229.8],[-93.0,1.52,-228.0],[-91.5,1.78,-225.2],[-90.2,2.05,-221.9],[-88.7,2.35,-218.8],[-86.0,2.65,-216.9],[-80,3.0,-214],[-67,2.0,-214.5],[-54,3.3,-218],[-42,2.7,-223],[-30,3.0,-224],[-18,2.3,-222],[-4,1.9,-217],[8,1.6,-212],[16,1.3,-206]],7)},
 {id:'venice-square-south',name:'Square south drop-in rail',kind:'Venice banked drop-in into the square pool',color:'#e6a6d9',points:rounded([[48,1.0,-231],[58,1.8,-226],[72,3.2,-222.5],[86,2.4,-223],[97,3.0,-228],[96,2.2,-233],[88,1.9,-228],[84,1.7,-222],[78,1.3,-212]],7)},
 {id:'motel-drop',name:'Motel Nacre drop-in',kind:'Rooftop to bowl drop-in',color:'#ffd2ec',points:rounded([[80,7.38,-384],[70,7.38,-384],[58,7.38,-386],[50,7.05,-392],[40,6.2,-397],[28,5.2,-400],[14,4.2,-402],[-6,3.2,-402]])},
 {id:'lido-tide',name:'Lido tide rail',kind:'Beach boardwalk handrail',color:'#b8f6ff',points:rounded([[-40,1.05,-474],[-24,1.0,-477],[-6,1.05,-478],[10,1.0,-476]])},
 // Nacre Riviera gateway coaster (front lift, 25 Dec 2026): a grind rail on the giant
 // NACRE RIVIERA billboard behind the west Breakwater hill (x -85, z -345.2, board
 // top 43.35). The rail now starts at a catch lip right at the south foot of the
 // hill (-85, 36.5, -339.5): 5.35 closer to the hill and 7.3 below the old top start
 // (-85, 43.8, -344.85). From the lip it runs level for 1.4, then swoops up in front
 // of the board face (z -342.1..-344.1, 0.37 or more in front of the art), passes
 // over the top edge at (-85, 44.15, -344.35) and drops behind the board. It then
 // switchbacks four times (south -> west -> east -> south-west -> east) down to the
 // Chromatide serpentine and ends over the bowl at (-28, 2.4, -367.5). The lip
 // catches runs from 28 m/s at the hill base (was 36 m/s): 28, 30, 32 and 34 latch
 // the lip, 35 and up still latch over the top edge; 26 m/s or less falls short.
 {id:'riviera-gate-coaster',name:'Nacre Riviera gateway coaster',kind:'Sky Rail billboard coaster into the serpentine',color:SKY_RAIL,points:rounded([[-85,36.5,-339.5],[-85,36.35,-340.9],[-85,36.9,-342.1],[-85,38.6,-343.05],[-85,41.0,-343.65],[-85,43.1,-344.05],[-85,44.15,-344.35],[-85,43.8,-344.85],[-85,41.8,-352.5],[-102,39.2,-356.5],[-64,34.2,-362],[-94,25.6,-374],[-58,13.6,-378],[-38,7.4,-374.5],[-28,2.4,-367.5]],9)},
 // Slush House roof rail: the magnetic rail on top of the Slush House sky
 // terrace (x -108..-90, z 16..88, roof 18.6). It runs north along x -99 (the
 // roof centre line) at y 19.6, .9 above the deck: 2.6 in from the wall-top
 // tube on the facade line (x -96), clear of the slush mist pole at (-96, 24)
 // and far enough from the wall top that a wall climb with E held still
 // settles onto the roof instead of latching. A rider on the roof latches it
 // with E and rides it north from the Melt Garden bridge arrival (z 18) along
 // the roof to the north edge (z 88), then the rail drops off the roof down
 // the north side to the open deck at (-99, .95, 122) at speed. Instead of
 // ending there in front of the palm at (-103, 128), the rail sweeps left off
 // the drop, wraps around that palm at 2.6 from the trunk (south side, west
 // side, north side: a half circle round the tree) and curves north-east onto
 // the lane at x -91.9. It runs straight north at handrail height (.95) and
 // ends at (-91.9, .95, 178) at the south foot of the Moon Basin magnetic wall
 // (wall z 178..260, foot line x -92). Holding E off the end drops her onto the
 // wall: the wall air-catch takes her at the bottom, or she lands on the deck at
 // the wall foot with the blue wall entry arrows in front of her. Its start
 // (z 18) is the same point as the end of the Melt Garden sky bridge, so the
 // two rails form one linked Sky Rail line.
 {id:'slush-house-roof',name:'Slush House roof rail',kind:'Sky Rail roof rail',color:SKY_RAIL,points:rounded([[-99,19.6,18],[-99,19.6,28],[-99,19.6,38],[-99,19.6,48],[-99,19.6,58],[-99,19.6,68],[-99,19.6,78],[-99,19.3,88],[-99,15.6,93],[-99,10.6,99],[-99,5.8,105],[-99,2.2,111],[-99,.95,117],[-99,.95,122],[-99.25,.95,123.5],[-100,.95,124.55],[-101.25,.95,125.2],[-103,.95,125.4],[-104.3,.95,125.75],[-105.25,.95,126.7],[-105.6,.95,128],[-105.25,.95,129.3],[-104.3,.95,130.25],[-103,.95,130.6],[-100.4,.95,131.2],[-97,.95,133.8],[-94.2,.95,138.5],[-92.65,.95,144.5],[-91.98,.95,152],[-91.9,.95,160],[-91.9,.95,168],[-91.9,.95,173.5],[-91.9,.95,178]],4)},
 // Moon Basin lip rail (24 Dec 2026, put back and extended): the Sky Rail above
 // the Moon Basin Apartments wall. One rail: deck foot at (-90.8, 1.0, 270.3) by
 // the Moon Basin north exit, a 2.8-unit flat run-in, the north shoulder climb
 // to the lip at (-98.5, 11.35, 259.7) (1.5 in front of the wall-top tube at
 // x -100, 0.72 east of the wall-top rider line), the lip south along the wall
 // top at x -98.5 to (-98.5, 11.35, 187.4), the south shoulder down onto the
 // Cable landing pad (x -91..-65, z 165..183), a full counter-clockwise circle
 // round the palm at (-82, 171) at 2.6 from the trunk (in and out on the west
 // side of the tree, heading south), then a climb south up the west lane to
 // (-96, 20, 88): the north end of the pastel blue-green wall-top tube on the
 // front of the Slush House (x -96, y 20, z 16..88; 3 in front of and .4 higher
 // than the roof rail at x -99, y 19.6). The end sits on the tube end, so the
 // rail rolls off onto the Slush House sky terrace roof (18.6) by the roof
 // rail. On the wall the lip sits 0.72 east and 0.35 above the wall-top rider
 // position: a Q vault with E held moves between the wall top and the lip
 // (transfer, flow-link) and holding W + E off the wall's north end hands her
 // onto the lip. The palm loop stays 2.45 or more from the trunk, 1.5 or more
 // from the Slush House roof rail lane and 10 or more from the Pearl current cable.
 {id:'moon-basin-lip',name:'Moon Basin lip rail',kind:'Sky Rail wall railing',color:SKY_RAIL,points:rounded([[-90.8,1.0,270.3],[-90.8,1.0,267.6],[-91.15,1.3,265.75],[-92.3,2.55,264.05],[-94.1,4.75,262.6],[-96.4,7.5,261.4],[-98.5,11.35,259.7],[-98.5,11.35,257.8],[-98.5,11.35,189.4],[-98.5,11.35,187.4],[-98.15,10.7,185.5],[-97.0,8.9,183.2],[-95.2,6.3,180.9],[-92.9,3.6,178.9],[-90.4,1.65,177.4],[-88.2,1.12,176.0],[-86.7,1.0,174.7],[-85.7,1.0,173.5],[-84.85,1.0,172.3],[-84.6,1.0,171.0],[-84.25,1.0,169.7],[-83.3,1.0,168.75],[-82.0,1.0,168.4],[-80.7,1.0,168.75],[-79.75,1.0,169.7],[-79.4,1.0,171.0],[-79.75,1.0,172.3],[-80.7,1.0,173.25],[-82.0,1.0,173.6],[-83.3,1.0,173.25],[-84.25,1.0,172.3],[-84.6,1.0,171.0],[-84.6,1.0,169.0],[-84.75,1.15,166.6],[-85.6,2.0,163.0],[-87.2,3.4,158.0],[-89.0,5.0,153.0],[-90.9,6.7,148.0],[-92.7,8.5,143.0],[-94.3,10.3,138.0],[-95.7,12.2,132.5],[-96.8,14.1,127.0],[-97.6,15.9,121.5],[-98.2,17.5,116.5],[-98.6,18.8,111.5],[-98.8,19.6,106.5],[-98.6,20.0,101.0],[-97.8,20.0,95.5],[-96.6,20.0,91.5],[-96.0,20.0,88.0]])},
 // Melt Garden sky bridge: starts across the bottom of the giant SLUSHWAVE
 // MELT GARDEN billboard (board face x -82.5, bottom edge y 23.5, z -83..-49),
 // in the same pastel blue-green. It runs south in front of the bottom edge at
 // x -82, y 24.55 (1.05 above the bottom edge), swings round the south end in a
 // tight U-turn and rides back north at x -86, dropping gently from 24.55 to
 // the Slush House roof rail start at (-99, 19.6, 18). It is a Sky Rail
 // catch, too high for a plain hill jump: without a Q boost the hill launch
 // peaks about 4 below it at any speed. She must come south out of the north
 // lane on the west line (x -79.5 to -81, about -80), launch off the melt
 // garden hill, tap Q once at the top of the air and hold E. A run-up from
 // about z 44 or more north (32 m/s or more at the hill foot) catches with a
 // tap; starting at the hill foot at walking pace misses even with a perfect
 // tap, and holding Q longer (mid or hold) gives more lift so it also catches
 // from there. Riders on the cable line (x -79 or east) latch the cable first.
 {id:'melt-garden-link',name:'Melt Garden sky bridge',kind:'Sky Rail billboard link',color:SKY_RAIL,points:rounded([[-82,24.55,-48.6],[-82,24.55,-57],[-82,24.55,-66],[-82,24.55,-75],[-82,24.55,-83.6],[-82.27,24.55,-86.6],[-83,24.55,-87.33],[-84,24.55,-87.6],[-85,24.55,-87.33],[-85.73,24.55,-86.6],[-86,24.55,-85.6],[-86,24.1,-84],[-86,23.3,-70],[-86,22.8,-56],[-86.2,22.4,-44],[-87,22.0,-32],[-88.8,21.5,-20],[-91.5,21.0,-8],[-94.8,20.5,3],[-97.6,20.0,11],[-99,19.6,18]],9)},
 // Opal crown rail (24 Dec 2026): the way up to the Lido opal pavilion roof deck.
 // It starts on the north shoulder of the east Lido dune (83.5, 1.4, -444.5, about
 // 1.0 above the sand) and climbs the dune's east flank, lifts off the dune's south
 // side, crosses the roof edge at the north-east corner (about y 9.05) and becomes
 // a ring around the deck edge at y 9.15 (.55 above the 8.6 deck, .55 in from the
 // deck edge). The ring runs the north edge west, the west edge south, the south
 // edge east, comes back north up the east edge to z -493.2 and then bends left
 // (west) across the deck to end at (72.4, 9.15, -493.2), over the east part of the
 // landing pad, so the rail ends on the roof and not over an edge. The ring stays
 // clear of the 18 pastel columns (x 44..77.6 at z -480.5/-501.5, x 44/78 at
 // z -485/-497, radius .52) and of the deck slab at 8.6.
 {id:'opal-crown',name:'Opal crown rail',kind:'Dune rise and pavilion roof ring',color:'#ffc6ea',points:rounded([[83.5,1.4,-444.5],[84.2,2.3,-449.5],[84.6,3.6,-454.0],[84.0,4.7,-459.0],[83.0,5.55,-464.0],[82.0,6.45,-468.5],[80.6,7.45,-473.0],[79.9,8.45,-476.4],[78.4,9.05,-478.6],[76.4,9.15,-478.55],[46.0,9.15,-478.55],[42.55,9.15,-478.55],[42.55,9.15,-482.0],[42.55,9.15,-500.0],[42.55,9.15,-503.45],[46.0,9.15,-503.45],[75.0,9.15,-503.45],[79.45,9.15,-503.45],[79.45,9.15,-500.0],[79.45,9.15,-495.2],[79.2,9.15,-493.2],[78.3,9.15,-492.3],[76.6,9.15,-492.2],[74.4,9.15,-492.7],[72.4,9.15,-493.2]],9)}
 ];
 const starts={bowl:{x:-52,z:-230,yaw:0},reversal:{x:0,z:-100,yaw:0},flow:{...wallStart},carve:{x:-57,z:112,yaw:0},speed:{x:-57,z:-112,yaw:0},cable:{x:-78,z:16,yaw:0},promenade:{x:76,z:-94,yaw:0},moonspire:{x:0,z:116,yaw:0},lantern:{x:75,z:79,yaw:0},balcony:{x:85,z:153,y:8.2,yaw:0},seam:{x:3.2,z:213,y:9,yaw:0},ridge:{x:-78,z:-36,yaw:0},freestyle:{x:28,z:-119,yaw:0},moonwall:{x:-88.8,z:192,yaw:-.18},riviera:{x:8,z:-246,yaw:Math.PI},lido:{x:0,z:-450,yaw:Math.PI},heights:{x:-64,z:320,yaw:0}};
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
 // Lantern pier stairs: the north end of the Lantern balcony pier, next to the
 // Dreampunk Relay tower, opens onto a 12-step pastel stair flight (x 85.25..89.25,
 // z 207..220) that runs down to the ground beside the 'balcony' stair handrail.
 // The steps are solid colliders like furniture, so a board cannot pass through
 // the flight; the foot landing (z 220..222) is flat ground where the handrail ends.
 const pierStairs=(()=>{
   const st={id:'lantern-stairs',name:'Lantern pier stairs',x0:85.25,x1:89.25,z0:207,z1:220,yTop:eastRoof.height,yBottom:0,steps:12,landingZ:222};
   const rise=(st.yTop-st.yBottom)/st.steps,run=(st.z1-st.z0)/st.steps,solids=[];
   for(let i=1;i<st.steps;i++)solids.push({name:'Lantern stair',x0:st.x0,x1:st.x1,z0:st.z0+(i-1)*run,z1:st.z0+i*run,y0:0,y1:st.yTop-i*rise});
   return {...st,rise,run,solids};
 })();
 const stairs=[pierStairs];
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
 function terrainBase(x,z){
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
   if(r){const pad=pads.find(a=>a.y===r.height&&contains(a,x,z));t.roofTarget=pad?.id||null;t.roofHeight=r.height;t.roofName=r.name;t.solidRoof=!r.open&&!r.hollow;t.roofId=r.id;t.shortcutId=r.hidden?r.id:null;if(r.open||r.hollow)t.solids=[r.slab];
   // Roof body: the part of a solid roof that has the building below it. A tower
   // sky deck overhangs its magnetic ramp (wall base x0 to the top of the curve);
   // that cantilevered strip catches a rider from above but is not a side wall,
   // so a rider who falls off the facade stays on the outside of the wall and
   // slides down the curve to the deck instead of being pinned under the deck.
   t.roofBody=!r.open&&!r.hollow&&!(w&&w.building&&w.building.id===r.id&&(x-w.x0)*(w.side||1)<w.radius);}
   if(x>-138&&x<-78&&z>170&&z<302){t.solids=hotelColliders.solids;t.rounds=hotelColliders.rounds;}
   if(x>=-113&&x<=113&&z>=304&&z<=433){t.solids=t.solids?t.solids.concat(nacreColliders.solids):nacreColliders.solids;t.rounds=t.rounds?t.rounds.concat(nacreColliders.rounds):nacreColliders.rounds;t.name=x>=nacreHeights.avenue.x0&&x<=nacreHeights.avenue.x1?'Nacre Heights avenue':'Angel City plaza';}
   // Nacre Promenade build 1 (28 Dec 2026): the version 9 promenade, forecourt, East
   // Extension, Grand Stair, overlook, beach and Tidal Lido stand north of Angel City.
   // The promenade module returns heights in park units for its own zones only.
   const PR=window.TuesdayPromenade;
   if(PR&&typeof PR.terrain==='function'&&(x>100||z>420)){const q=PR.terrain(x,z);if(q){t.height=q.height;t.slopeX=0;t.slopeZ=0;t.name=q.name;const c=PR.nearColliders(x,z);if(c){if(c.solids)t.solids=t.solids?t.solids.concat(c.solids):c.solids;if(c.rounds)t.rounds=t.rounds?t.rounds.concat(c.rounds):c.rounds;}}}
   for(const o of openDecks)if(x>=o.x0-1.2&&x<=o.x1+1.2&&z>=o.z0-1.2&&z<=o.z1+1.2)t.rounds=t.rounds?t.rounds.concat(o.posts):o.posts;
   if(x>=pierStairs.x0-1.2&&x<=pierStairs.x1+1.2&&z>=pierStairs.z0-1.2&&z<=pierStairs.z1+1.2)t.solids=t.solids?t.solids.concat(pierStairs.solids):pierStairs.solids;
   if(x>=pavilionFloor.x0-1.2&&x<=pavilionFloor.x1+1.2&&z>=pavilionFloor.z0-1.2&&z<=pavilionFloor.z1+1.2)t.rounds=t.rounds?t.rounds.concat(pavilionColumns):pavilionColumns;
   t.rails=nearbyRails(x,z);t.rims=nearbyRims(x,z);return t;
 }
 // The Lido opal pavilion floor (24 Dec 2026): the plinth top (1.0) is ridable ground
 // under the hollow roof deck. terrain() adds it; terrainBase() is the same ground
 // without it (the beach sand overlay and the dune stay at their own heights).
 function terrain(x,z){const t=terrainBase(x,z),F=pavilionFloor;if(x>=F.x0&&x<=F.x1&&z>=F.z0&&z<=F.z1&&t.height<F.h){t.height=F.h;t.slopeX=0;t.slopeZ=0;t.name='Opal pavilion floor';}return t;}
 return {terrain,terrainBase,bounds,coreZ0,bowls,bowlAt,bowlHeight,rims,roof,hill,wall,wallStart,landingPad,roofPad,landingStart,roofs,walls,ramps,pads,rails,starts,bridge,riviera,pavilionFloor,pavilionColumns,nacreHeights,nacreColliders,lobby,hotelColliders,skyClimbs,stairs,area:2*bounds.x*(bounds.z1-bounds.z0)};
});
