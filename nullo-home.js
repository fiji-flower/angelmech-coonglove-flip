/* TX–005: unscheduled residence and optional, contextual companionship. */
window.NulloHome=(()=>{
 const D=window.TuesdayDisc;
 const alley={x:14.45,z:-5.10,y:1.16},lounge={x:1.55,z:.45,y:1.16};
 const tv={id:"nulloTV",name:"Watch Nullo’s television",x:2.56,z:1.35,y:1.04,reach:1.55};
 const ghost={id:"nulloLounge",name:"Talk to Nullo",...lounge,reach:1.8};
 const roof={x:-2.75,z:-.12,y:1.16},arcade={x:2.65,z:2.65,y:1.16};
 const anchor=(id,name,x,z,y=1,reach=1.65)=>({id,name,x,z,y,reach});
 D.rooms.upstairs.objects.push(ghost,anchor("nulloCassette","Between Stations · cassette",2.94,.38,.82,2.05),anchor("nulloDeck","Nullo’s cassette player",3.08,.64,.65,2.05));
 D.rooms.upstairs.objects.push(anchor("nulloQuiet","Sit quietly",2.56,2.05,.6,1.8));
 D.rooms.roof.objects.push(anchor("nulloQuiet","Sit by the ocean",-2.9,.7,.4,1.8));
 D.rooms.roof.objects.push(anchor("nulloRoof","Talk to Nullo",roof.x,roof.z,roof.y,1.8));
 D.rooms.shop.objects.push(anchor("nulloArcade","Talk to Nullo",arcade.x,arcade.z,arcade.y,1.8));
 // Same arcade block as the raccoon, at the seaward end of its original pier.
 const pier={x:-1.8,z:21.8,y:1.16},pierSeat={x:-.65,z:21.8,y:.4};
 D.rooms.quay.objects.push(anchor("nulloPier","Talk to Nullo",pier.x,pier.z,pier.y,2),anchor("nulloPierQuiet","Sit by the ocean",pierSeat.x,pierSeat.z,pierSeat.y,1.7));
 const locations={quay:alley,upstairs:lounge,roof,shop:arcade};
 const tracklist=[["Unassigned Frequency","Phosphor Bloom","The Color Between","Residual Electricity","Rain Against the Receiver","An Evening Outside","The Sound Behind the Sound","Nothing Identifiable"],["The Shape of a Signal","Twelve Little Lights","Something Passed Through","After the Organism"]];
 const residence=["lounge","alley","roof","arcade","pier","elsewhere"];
 const day=s=>Math.floor((s.skyHours??18)/24),hour=s=>((s.skyHours??18)%24+24)%24;
 const within=(h,a,b)=>a<b?h>=a&&h<b:h>=a||h<b;
 const pair=(...t)=>t.map((v,i)=>[i%2?"Nullo":"Fiji",v]);
 const scenes={
 PIER001:{place:"pier",when:s=>!s.nulloEcology?.heard?.PIER001?.count,lines:[pair("HIII! What are you doing all the way out here?","I thought I’d try somewhere different.","Ooh. How do you like it?","It’s quite nice.","It is, isn’t it?", "The interference is different here, too.","Is it better?","No. Just different.","Ohhh.")]},
 PIER002:{place:"pier",when:s=>!!s.nulloEcology?.heard?.PIER001?.count,lines:[pair("Still peaceful?","Always."),pair("Did you find anything interesting?","Several reflections."),pair("I like it here, too.","Mm.")]},
 CF001:{place:"lounge",when:s=>LoungeTV.state(s).on&&(s.nulloEcology?.heard?.CF001?.count??0)<2,lines:[pair("What are we watching?","I'm not entirely sure yet.","Ooh. My favorite."),pair("How long has this been on?","I haven't been keeping time.","That sounds nice.","Mm.")]},
 CF002:{place:"alley",lines:[pair("Did you fix it?","I've successfully identified several additional problems.","So you're having a good day?","An excellent one.")]},
 CF003:{place:"roof"},
 CF005:{place:"alley",when:s=>!!window.TuesdayExpansion?.stormActive(s),lines:[pair("You turned everything off?","It's quite loud without it.","Ohhh.")]},
 CF006:{place:"arcade",lines:[pair("Have you ever played that one?","I've watched it quite a few times.","That's not the same thing!","Apparently there's an entire mechanical arm dedicated to disappointing people.")]},
 PW001:{place:"alley",when:s=>within(hour(s),17,20)&&!window.TuesdayExpansion?.stormActive(s),carrier:true,lines:[pair("Are you picking something up?","Not anything identifiable.","It sounds kinda pretty.","That's why I've left it there.")]},
 PW002:{place:"lounge",when:s=>LoungeTV.fragmentNear(s)&&!s.nulloEcology?.heard?.PW002?.count,lines:[pair("What's this one for?","Nothing.","Nothing yet?","Preferably nothing.","Ohhh. I get it.")]},
 PW003:{place:"roof",when:s=>within(hour(s),20,5)&&(window.AngelSky?.bodiesAt(s.skyHours??18)?.[1]?.center[1]??-1)>8,lines:[[["Nullo","Look at the smaller one."],["Fiji","The pink one?"],["Nullo","Mm. It was on the other side when I came out here."],["Fiji","How long have you been out here?"],["Nullo","Apparently quite a while."]]]},
 PW004:{place:"lounge",when:s=>LoungeTV.blue(s)&&!s.nulloEcology?.heard?.PW004?.count,lines:[[["Nullo","There. Did you see that?"],["Fiji","That little blue part?"],["Nullo","Just before it became blue."],["Fiji","Wait, do it again!",{tvBlue:true}]]]},
 PW005:{place:"lounge",when:s=>within(hour(s),12,20)&&tapePlaying(s,"outside"),lines:[pair("Wait... did you record that outside?","Yesterday evening.","I thought you only recorded weird stuff.","I liked the way it sounded."),pair("Oh! Is that the sound from behind the arcade?","Mm. I recorded it yesterday evening.","I didn't know you recorded stuff like that, too.","I liked the way it sounded.")]},
 PW006:{place:"lounge",when:s=>within(hour(s),17,5)&&tapePlaying(s,"harmonic"),lines:[[["Nullo","I like that part."],["Fiji","Which part?"],["Nullo","Wait.",{tapeHold:true}],["Nullo","That."],["Fiji","Ohhh. I've never noticed that before."]]]},
 PW007B:{place:"lounge",when:s=>!s.nulloEcology?.heard?.PW007B?.count&&tapePlaying(s,"comma"),lines:[[[ "Fiji","This one's different."],["Nullo","Mm."],["Fiji","It kinda reminds me of that little swimming thing."],["Nullo","That was the intention."],["Fiji","AWWW. You made him a little song."],["Nullo","I wouldn't necessarily call it a song.",{nulloExpression:"recognition"}],["Fiji","I would.",{nulloExpression:"listening"}]]]}
 };
 // Pass II binds this to real playback and its current segment, never a simulated timer.
 const duration={A:320,B:340},source={A:"transmissions/between-stations.ogg",B:"transmissions/the-shape-of-a-signal.ogg"};
 let tapeAudio=null,mixLevel=0,tapeOwner=null,activeSide=null,pendingSeek=null;
 const sideOf=s=>s.nulloTapeSide==="B"?"B":"A";
 const cleanPosition=(v,side)=>Number.isFinite(v)?Math.max(0,Math.min(duration[side]-.1,v)):0;
 function snapshotTape(s){
  if(tapeOwner===s&&tapeAudio&&activeSide&&pendingSeek===null&&Number.isFinite(tapeAudio.currentTime)){
   ensure(s);s.nulloTapePosition[activeSide]=cleanPosition(tapeAudio.currentTime,activeSide);
  }
 }
 function release(s){if(tapeAudio){if(s)snapshotTape(s);tapeAudio.pause();tapeAudio.volume=0;}tapeAudio=null;activeSide=null;pendingSeek=null;mixLevel=0;}
 function audio(s){
  const side=sideOf(s);
  if(tapeOwner!==s){release(tapeOwner);tapeOwner=s;}
  if(tapeAudio&&activeSide!==side)release(s);
  if(!tapeAudio){
   const a=new Audio(source[side]);tapeAudio=a;activeSide=side;a.loop=true;a.preload="auto";a.volume=0;
   pendingSeek=cleanPosition(s.nulloTapePosition[side],side);
   const seek=()=>{if(tapeAudio!==a||pendingSeek===null)return;try{a.currentTime=pendingSeek;pendingSeek=null;}catch(e){}};
   if(a.readyState>=1)seek();else a.addEventListener("loadedmetadata",seek,{once:true});
  }
  return tapeAudio;
 }
 function mixTape(s,prefs,active){
  if(tapeOwner!==s){release(tapeOwner);tapeOwner=s;}
  if(!active||!s.nulloMoved||s.nulloTape!=="inserted"){
   if(tapeAudio){snapshotTape(s);tapeAudio.pause();tapeAudio.volume=0;}mixLevel=0;return;
  }
  ensure(s);const a=audio(s),local=s.room==="upstairs"?Math.max(.65,1-Math.hypot(s.x-3.08,s.z-.64)*.065):s.room==="roof"?.72:s.room==="shop"?.12:0;
  const target=prefs.audioEnabled?Math.min(1,local*prefs.volume*(prefs.nulloTapeVolume??1)):0;
  mixLevel+=(target-mixLevel)*.24;a.volume=Math.max(0,Math.min(1,mixLevel));
  if(target>0&&a.paused&&!a.ended)a.play().catch(()=>{});
  if(target===0&&mixLevel<.002&&!a.paused){snapshotTape(s);a.pause();}
 }
 function tapePlaying(s,segment){
  const a=tapeAudio;if(tapeOwner!==s||s.nulloTape!=="inserted"||!a||a.paused||a.volume<.05||pendingSeek!==null||a.readyState<2)return false;
  if(segment==="comma")return activeSide==="B"&&a.currentTime>=2;
  if(activeSide!=="A")return false;const t=a.currentTime;return segment==="outside"?t>=200&&t<218:t>=246&&t<253;
 }
 const tapeSamples={};
 function signalSample(){if(!tapeAudio||tapeAudio.paused||tapeAudio.volume<.015||pendingSeek!==null)return {bass:0,wave:[]};
  const side=activeSide,raw=side==="B"?window.NulloTapeEnvelopeB:window.NulloTapeEnvelope;
  if(!tapeSamples[side]&&raw)tapeSamples[side]=atob(raw);
  const samples=tapeSamples[side];if(!samples)return {bass:0,wave:[]};const n=Math.max(0,Math.min(Math.floor(samples.length/13)-1,Math.floor(tapeAudio.currentTime*10)))*13;
  return {bass:samples.charCodeAt(n)/255,wave:Array.from({length:12},(_,i)=>(samples.charCodeAt(n+i+1)-128)/128)};
 }
 function harmonicDelay(){const t=tapeAudio?.currentTime??0;return Math.max(0,254-t);}

 const openings=[pair("Still peaceful?","Always."),pair("Anything change?","The colors."),pair("Still looking for nothing?","Quite successfully."),pair("I think I'll stay up here a little longer.","Mm."),pair("It's nice up here with you.","It is.")];
 const ocean=[pair("I like how it never looks exactly the same twice.","Neither does the light."),pair("Sometimes the ocean looks like it's remembering all the colors the sky has been.","I hadn't thought of it like that."),pair("It's funny how something that moves so much can make everything feel so still.","Mm. I think that's why I came up here."),pair("I wonder how far those little reflections travel.","They'd look entirely different from somewhere else."),pair("Look at all the colors between the waves.","Especially where they overlap."),pair("I always think I've seen my favorite color out here, and then it changes.","That seems like a difficult decision to finalize."),pair("Sometimes I forget there's an entire world underneath all that.","Probably several.")];
 function ensure(s){s.nulloEcology??={heard:{},roofDay:-1,roofCount:0,opening:0,ocean:0,lastMove:-100};s.nulloTape??="shelf";s.nulloTapeSide??="A";s.nulloTapePosition??={A:0,B:0};return s.nulloEcology;}
 function encounter(s,place,random=Math.random,context={}){
  const e=ensure(s),d=day(s),firstRoof=place==="roof"&&e.roofDay!==d;
  const pool=Object.entries(scenes).filter(([id,v])=>id!=="CF003"&&v.place===place&&(id!=="PW002"||context.fragment)&&(id!=="PW004"&&id!=="CF001"||context.screen)&&(!v.when||v.when(s))&&e.heard[id]?.day!==d);
  const audioMoment=pool.find(([id])=>id==="PW007B"||id==="PW005"||id==="PW006");
  const initial=pool.find(([id])=>id.startsWith("CF")&&!e.heard[id]);
  // Rooftop first daily exchange always begins with the approved opening.
  if(!firstRoof&&pool.length){
   const [id,v]=(context.fragment&&pool.find(([id])=>id==="PW002"))||audioMoment||initial||pool.sort((a,b)=>(e.heard[a[0]]?.count??0)-(e.heard[b[0]]?.count??0)||Number(b[0].startsWith("PW"))-Number(a[0].startsWith("PW")))[0];
   const i=(e.heard[id]?.count??0)%v.lines.length;
   return {id,lines:v.lines[i],carrier:v.carrier,commit(){e.heard[id]={day:d,count:(e.heard[id]?.count??0)+1};}};
  }
  if(place==="roof"){
   const idx=e.opening%openings.length, oi=e.ocean%ocean.length;
   const extra=random()<.65,lines=firstRoof?pair("What are you looking for?","Nothing, actually.","Oh."):openings[idx];
   return {id:"CF003",lines:extra?[...lines,...ocean[oi]]:lines,commit(){e.roofDay=d;e.roofCount=firstRoof?1:e.roofCount+1;if(!firstRoof)e.opening++;if(extra)e.ocean++;}};
  }
  return null;
 }
 function tapeAction(s,action){ensure(s);if(!s.nulloMoved)return false;if(action==="flip"){if(!["held","inserted"].includes(s.nulloTape))return false;snapshotTape(s);if(tapeOwner===s)release(s);s.nulloTapeSide=sideOf(s)==="A"?"B":"A";return true;}const map={pickup:["shelf","held"],insert:["held","inserted"],eject:["inserted","held"],return:["held","shelf"]},step=map[action];if(!s.nulloMoved||!step||s.nulloTape!==step[0])return false;snapshotTape(s);s.nulloTape=step[1];if(action==="eject"&&tapeOwner===s){tapeAudio?.pause();if(tapeAudio)tapeAudio.volume=0;mixLevel=0;}return true;}

 D.entries.sharedTuesday=["A Shared Tuesday","Nullo saved three recordings for me. Something curled through the frame like a little swimming comma, and after it left there were still rings of light. We don't know what any of it means yet. Also he found his missing screw. Unfortunately it was under my ass."];
 D.entries.nulloLounge=["A Room for Listening","Nullo has a television upstairs at Sticky Ghosts! His receiver is still outside, but now he has somewhere warm to listen. Sometimes he is here, sometimes he isn't. I like that I never quite know."];
 const recordings=[
 {id:"rec-001",name:"Ordinary Interval",note:"An unfamiliar horizon. Two luminous discs and fragments of architecture. Nothing crosses the field."},
 {id:"rec-002",name:"Something Passed Through",note:"A curved translucent form moves through the frame. A brighter signal accompanies it."},
 {id:"rec-003",name:"Residual Response",note:"The form is gone, but bands of light expand and disperse. Their relationship remains unknown."}];
 function restore(s,raw){
  s.tx004bSeen=Array.isArray(raw.tx004bSeen)?[...new Set(raw.tx004bSeen.filter(i=>Number.isInteger(i)&&i>=0&&i<3))]:[];
  s.nulloResidence=s.sharedTuesday&&residence.includes(raw.nulloResidence)?raw.nulloResidence:s.sharedTuesday?"lounge":"alley";
  if(!s.sharedTuesday)s.nulloMoved=false;
  const e=ensure(s),old=raw.nulloEcology||{},integer=(v,min=0)=>Number.isSafeInteger(v)&&v>=min?v:min;
  if(s.sharedTuesday){for(const id of Object.keys(scenes)){const r=old.heard?.[id];if(r&&Number.isSafeInteger(r.day)&&r.day>=0)e.heard[id]={day:r.day,count:integer(r.count)};}
  e.roofDay=integer(old.roofDay,-1);e.roofCount=integer(old.roofCount);e.opening=integer(old.opening);e.ocean=integer(old.ocean);e.lastMove=Number.isFinite(old.lastMove)?old.lastMove:-100;
  s.nulloTape=["shelf","held","inserted"].includes(raw.nulloTape)?raw.nulloTape:"shelf";s.nulloTapeSide=raw.nulloTapeSide==="B"?"B":"A";s.nulloTapePosition={A:cleanPosition(raw.nulloTapePosition?.A,"A"),B:cleanPosition(raw.nulloTapePosition?.B,"B")};
  e.lounge={couchResearch:old.lounge?.couchResearch===true,sharedHello:old.lounge?.sharedHello===true,couchComparison:old.lounge?.couchComparison===true};e.absentSeen=old.absentSeen===true;e.reunion=old.reunion===true;e.quiet=old.quiet===true;e.read=Array.isArray(old.read)?old.read.filter(id=>window.LivingInscriptions?.get(id)):[];}
  s.nulloTelevision=LoungeTV.clean(raw.nulloTelevision);
  return s;
 }
 function arrival(s,previous,id,loading=false,random=Math.random){
  if(!s.sharedTuesday)return;const e=ensure(s),now=s.skyHours??18;
  if(!s.nulloMoved&&(id==="shop"||id==="upstairs"||id==="roof")){s.nulloMoved=true;s.nulloResidence="lounge";e.lastMove=now;return;}
  if(!s.nulloMoved)return;
  if(loading&&s.nulloResidence==="elsewhere"){s.nulloResidence="lounge";e.lastMove=now;return;}
  if(loading)return;
  if(s.nulloResidence==="elsewhere"&&["shop","upstairs","roof","quay"].includes(id)&&now-e.lastMove>=.18){s.nulloResidence=id==="upstairs"?"lounge":id==="roof"?"roof":id==="quay"?(random()<.40?"pier":"alley"):"arcade";e.lastMove=now;return;}
  if(previous==="quay"&&id==="shop"&&now-e.lastMove>=1.1){const r=random();s.nulloResidence=r<.27?"lounge":r<.51?"alley":r<.66?"roof":r<.75?"arcade":r<.87?"pier":"elsewhere";e.lastMove=now;}

 }
 function available(s,id){
  if(id==="swimmingComma")return SwimmingComma.available(s);
  if(id==="nulloPier"||id==="nulloPierQuiet")return s.nulloMoved&&s.nulloResidence==="pier";
  if(id==="signalGhost")return !s.nulloMoved||s.nulloResidence==="alley";
  if(id==="nulloLounge")return s.nulloMoved&&s.nulloResidence==="lounge";
  if(id==="nulloRoof")return s.nulloMoved&&s.nulloResidence==="roof";
  if(id==="nulloArcade")return s.nulloMoved&&s.nulloResidence==="arcade";
  if(id==="nulloQuiet")return !!s.nulloMoved;
  if(id.startsWith("loungeSit:"))return id!=="loungeSit:screen"||!!s.nulloMoved;
  if(id.startsWith("tv")||["nulloPhone","nulloClock","nulloHourglass"].includes(id)||id==="nulloDeck")return !!s.nulloMoved;
  if(id==="nulloCassette")return !!s.nulloMoved&&(s.nulloTape??"shelf")!=="inserted";
  return true;
 }
 function cassette(G,p,x,y,z,scale=1){
  const n=G.group(p,x,y,z);n.dynamic=true;n.s=[scale,scale,scale];
  G.box(n,0,0,0,.31,.19,.06,"#a8dacb",{texture:"metal"});
  n.tapeLabel=G.box(n,0,.018,.034,.27,.111,.009,"#c8bde9");
  G.box(n,0,.014,.043,.17,.053,.007,"#263546");
  for(const side of [-1,1]){const c=G.cylinder(n,side*.051,.014,.051,.022,.022,.013,12,"#e1eff7");c.r[0]=Math.PI/2;}
  G.box(n,0,-.066,.036,.18,.027,.009,"#e3f5f0");
  return n;
 }
 let shelfTape=null,deckTape=null,prism=null,scopeAt=-Infinity;
 function tapeFace(n,s){if(n?.tapeLabel)n.tapeLabel.tint=sideOf(s)==="B"?[1.06,.81,.89]:[1,1,1];}
 function syncTape(s){if(shelfTape)shelfTape.visible=(s.nulloTape??"shelf")==="shelf";if(deckTape)deckTape.visible=s.nulloTape==="inserted";tapeFace(shelfTape,s);tapeFace(deckTape,s);}
 let screenMedia=null,lastPaint=-Infinity,screenDirty=true,poster=null,absentPoster=null,tvOccupied=true;
 function setMedia(v){screenMedia=v;screenDirty=true;lastPaint=-Infinity;}
 function update(G,t,still,s){
  syncTape(s);LoungeTV.tick(s,t,still);
  if(prism){prism.r[1]=still?.35:t*.22;const hue=(s.skyHours??18)*.30+(still?0:t*.35);prism.children.forEach((m,i)=>{m.tint=[.82+.18*Math.sin(hue+i),.82+.18*Math.sin(hue+i+2),.88+.12*Math.sin(hue+i+4)];});}
  if(t-scopeAt>.12){G.paintArt("nullo-scope",t,still);scopeAt=t;}
  const occupied=s.nulloResidence==="lounge";if(tvOccupied!==occupied){tvOccupied=occupied;screenDirty=true;}
  const playing=screenMedia&&!screenMedia.paused&&screenMedia.readyState>=2;
  if(screenDirty||t-lastPaint>=(still?.25:.085)){
   G.paintArt("nullo-tv",t,still,true);lastPaint=t;screenDirty=false;
  }
 }
 function build(G,p,s){
  if(!poster&&typeof Image==="function"){poster=new Image();poster.onload=()=>{screenDirty=true};poster.src="transmissions/rec-001.jpg";}
  if(!absentPoster&&typeof Image==="function"){absentPoster=new Image();absentPoster.onload=()=>{screenDirty=true};absentPoster.src="transmissions/rec-003.jpg";}
  tvOccupied=s.nulloResidence==="lounge";screenDirty=true;scopeAt=-Infinity;
  const root=G.group(p,2.56,0,-.65),metal={texture:"metal"},glow={glow:.65};
  // Low console, curved stepped housing, sea-glass bezel, recessed dark face.
  G.box(root,0,.38,0,1.55,.70,.68,"#3c4153",metal);
  G.box(root,0,.76,0,1.68,.10,.77,"#8fa7aa",metal);
  for(const x of [-.62,.62])G.box(root,x,.08,0,.13,.16,.61,"#a9b5c2",metal);
  G.box(root,0,1.19,-.02,1.45,.77,.61,"#233d4b",metal);
  G.box(root,0,1.19,.25,1.50,.76,.13,"#526e7e",metal);
  G.box(root,-.13,1.20,.326,1.06,.59,.055,"#172835");
  G.box(root,-.13,1.20,.365,.97,.51,.045,"#476b80",{glow:.37});
  G.art(root,-.13,1.20,.393,.92,.49,"nullo-tv",(g,w,h,t,still)=>{
   LoungeTV.paint(g,w,h,t,still,s,screenMedia);
  },{width:384,height:216,glow:1});
  for(const y of [1.34,1.12]){
   const k=G.cylinder(root,.56,y,.35,.075,.081,.06,12,"#b9c7ca",metal);k.r[0]=Math.PI/2;
   G.box(root,.56,y+.029,.39,.012,.042,.01,"#3a5165");
  }
  for(let i=0;i<5;i++)G.box(root,.56,.99+i*.025,.325,.19,.009,.012,"#182b3a");
  G.box(root,.55,.89,.33,.06,.025,.018,"#b4f6db",glow);
  // Antenna rods and pearled tips.
  for(const side of [-1,1]){
   const a=G.cylinder(root,side*.29,1.86,-.11,.013,.019,.72,7,"#b4c4c8",metal);a.r[2]=-side*.43;
   G.box(root,side*.44,2.20,-.11,.045,.065,.045,"#b2f9e6",glow);
  }
  // Cassette shelves, patched receiver, curled cable visible from the room.
  G.box(root,-.30,.48,.35,.55,.17,.025,"#182833");
  for(let i=0;i<4;i++)G.box(root,-.50+i*.115,.47,.37,.08,.12,.04,["#dfacc7","#a3d9c8","#a5abc8","#e6c7aa"][i]);
  G.box(root,.39,.50,.34,.36,.18,.035,"#263846",metal);
  G.sign(root,.39,.50,.365,.31,.10,"003","#15232f","#b4efdd");
  // A separate physical recording, player slot and repair fragment, all within reach.
  G.box(root,.49,.73,.43,.58,.19,.34,"#536579",metal);
  G.box(root,.49,.75,.61,.39,.075,.018,"#162633");
  G.box(root,.66,.68,.62,.06,.027,.015,"#b8f6de",glow);
  shelfTape=cassette(G,root,.38,.90,.48);shelfTape.r[0]=-.12;
  deckTape=cassette(G,root,.49,.75,.625,.76);
  const chip=G.box(root,-.62,.86,.34,.095,.035,.14,"#a9eadc",{glow:.35});chip.r[1]=.40;
  syncTape(s);LoungeTV.build(G,p,s);
  // Unassigned Collection in a shallow wall-mounted display; nothing occupies the central paths.
  const a=G.group(p,-.15,0,-3.62),steel={texture:"metal"};
  G.box(a,0,.95,0,1.65,.09,.39,"#9fa5c5",steel);
  for(const x of [-.69,.69])G.box(a,x,.76,-.1,.09,.38,.20,"#8b8f9f",steel);
  LoungeObjects.build(G,a,p,s);
  const screw=G.cylinder(a,.5,1.02,.12,.026,.026,.19,8,"#d2dae2",steel);screw.r[2]=Math.PI/2;
  G.cylinder(a,.61,1.02,.12,.05,.05,.036,8,"#ece0ed",steel).r[2]=Math.PI/2;
  // Scope and a compact cassette archive on the existing console, not in the walkway.
  const scope=G.group(root,-.53,.91,.02);
  G.box(scope,0,0,0,.42,.29,.27,"#849eb0",steel);G.box(scope,0,0,.14,.35,.22,.018,"#203943");
  G.art(scope,0,0,.156,.32,.19,"nullo-scope",(g,w,h,t,still)=>{
   g.fillStyle="#183744";g.fillRect(0,0,w,h);g.strokeStyle="#9ce5d430";g.lineWidth=1;
   for(let i=1;i<8;i++){g.beginPath();g.moveTo(i*w/8,0);g.lineTo(i*w/8,h);g.stroke();}for(let i=1;i<5;i++){g.beginPath();g.moveTo(0,i*h/5);g.lineTo(w,i*h/5);g.stroke();}
   const v=signalSample();g.beginPath();for(let i=0;i<w;i++){const y=h/2+(v.wave.length?v.wave[Math.floor(i/w*12)]*h*.75:0);i?g.lineTo(i,y):g.moveTo(i,y);}g.strokeStyle="#acfddd";g.shadowColor="#afffdf";g.shadowBlur=4;g.stroke();g.shadowBlur=0;
  },{width:128,height:72,glow:.65});
  const rack=G.group(p,3.71,.78,-1.42);rack.r[1]=-Math.PI/2;
  G.box(rack,0,0,0,.54,.16,.29,"#7e8eaa",steel);
  for(let i=0;i<5;i++){const x=-.20+i*.10;G.box(rack,x,.16,0,.064,.21,.22,["#b7e1d8","#ceb9e5","#f2c6de","#d2e1ee","#96b9c4"][i],steel);}
  // Window prism on its own tiny cradle and soft phosphor lamp.
  G.box(a,-.46,1.48,-.04,.28,.04,.24,"#d2e8e3",steel);
  prism=G.group(a,-.46,1.66,-.04);prism.dynamic=true;
  for(let i=0;i<9;i++){const q=i*Math.PI*2/9,r=(i+1)*Math.PI*2/9;const a=[.14*Math.cos(q),-.08+.03*Math.sin(q*2),.13*Math.sin(q)],b=[.14*Math.cos(r),-.08+.03*Math.sin(r*2),.13*Math.sin(r)],top=[.065,.22,-.04];const f=G.tri(prism,[top,a,b,a,[0,-.13,0],b],["#f2bee1","#b9e8dc","#c2cdf5","#f0dbb4"][i%4],{glow:.37});f.opacity=.86;}
  const lamp=G.group(root,.71,.86,-.18);G.cylinder(lamp,0,0,0,.13,.14,.05,12,"#a4b9c4",steel);
  G.cylinder(lamp,0,.22,0,.019,.025,.43,8,"#d2e0e5",steel);G.ball(lamp,0,.48,.04,.13,.06,.125,"#b7eedf",10,5,{glow:.8});
  G.light?.(lamp,0,.43,.10,"#b6e6da",2.1,.18);
  // Matching bench faces north toward the screen; keep the central aisle open.
  const b=G.group(p,2.56,0,2.05);b.r[1]=Math.PI;
  G.box(b,0,.27,0,1.64,.41,.70,"#54495d",{texture:"wood"});
  G.box(b,0,.55,0,1.72,.15,.71,"#b78aa6",{texture:"fabric"});
  G.box(b,0,.81,-.27,1.72,.49,.16,"#8e718f",{texture:"fabric"});
  for(const s of [-1,1])G.box(b,s*.84,.60,0,.12,.24,.70,"#68667f",metal);
 }
 return {alley,lounge,roof,arcade,tv,ghost,recordings,tracklist,restore,arrival,available,build,setMedia,update,encounter,tapeAction,cassette,syncTape,mixTape,harmonicDelay,signalSample,snapshotTape,sideOf,tapeFace,ensure,pier,pierSeat,location:(room,s)=>room==="quay"&&s?.nulloResidence==="pier"?pier:locations[room]||alley};
})();
