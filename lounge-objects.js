/* TX–005F.5: existing room tape, and Nullo's small collection of repaired objects. */
window.LoungeObjects=(()=>{
 const D=TuesdayDisc.rooms.upstairs,colors=["#FFAC72","#FF78AC","#FF7545","#F5B3D5"],names=["Apricot","Guava","Tangerine","Rose"];
 const anchor=(id,name,x,z,y,reach=1.5)=>D.objects.push({id,name,x,z,y,reach});
 anchor("nulloPhone","Open / close the old flip phone",1.06,-3.48,1.42,1.7);
 anchor("nulloClock","Cycle clock display color",1.65,-3.48,1.42,1.7);
 anchor("nulloHourglass","Turn the hourglass",.15,-3.60,1.17,1.6);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function clean(v){return {playing:v?.playing===true,position:Number.isFinite(v?.position)?clamp(v.position,0,600):0,clockColor:Number.isInteger(v?.clockColor)?clamp(v.clockColor,0,3):0,phoneOpen:v?.phoneOpen===true,phoneTalk:v?.phoneTalk===true,musicTalk:v?.musicTalk===true,lanceThought:v?.lanceThought===true,lanceOldThought:v?.lanceOldThought===true};}
 const state=s=>s.loungeObjects??=clean();
 let owner=null,audio=null,seek=null,phone=null,glass=null,upperSand=null,lowerSand=null,flow=null,turnAt=-100,flip=0,clockState=null,lastMinute=-1,lastColor=-1,signal=null,deckLed=null;
 function stop(){if(audio){if(owner&&seek===null&&Number.isFinite(audio.currentTime))state(owner).position=audio.currentTime;audio.pause();audio=null;}seek=null;}
 function mix(s,p,active,duck=1){if(!s)return;const v=state(s);if(owner!==s){stop();owner=s;}
  const inRoom=s.room==="upstairs",roof=s.room==="roof",enabled=active&&v.playing&&(inRoom||roof);
  if(!enabled){if(audio)stop();return;}
  if(!audio){audio=new Audio("transmissions/the-distance-between-notes.ogg");audio.loop=true;audio.preload="auto";const a=audio;seek=v.position;a.addEventListener("loadedmetadata",()=>{if(a!==audio)return;try{a.currentTime=seek%Math.max(.1,a.duration);seek=null;}catch{seek=null;}});}
  const range=inRoom?Math.hypot(s.x+1.45,s.z+.76):5;
  audio.volume=clamp((p.audioEnabled?p.volume*p.music:0)*duck*(inRoom?Math.max(.88,1-range*.025):.45),0,1);
  if(audio.paused)audio.play().catch(()=>{});if(seek===null&&Number.isFinite(audio.currentTime))v.position=audio.currentTime;
 }
 function toggle(s,p,active){const v=state(s);v.playing=!v.playing;mix(s,p,active);return v.playing;}
 function clockText(s){const minute=Math.floor(((s.skyHours??18)%24+24)%24*60)%1440;return String(Math.floor(minute/60)).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");}
 function deck(G,parent,s){const n=G.group(parent,-1.45,.59,-.76);G.box(n,0,.075,0,.39,.15,.24,"#b7a1c6",{texture:"metal"});G.box(n,0,.153,0,.31,.009,.16,"#b2e5e4",{glow:.16});
  for(const x of [-.075,.075]){G.cylinder(n,x,.161,0,.046,.046,.009,14,"#4f4b75",{texture:"metal"});G.cylinder(n,x,.169,0,.022,.022,.009,8,"#e8d5ee");}
  for(let i=0;i<3;i++)G.box(n,.11+i*.036,.16,.073,.027,.014,.046,"#dfc7e1");
  deckLed=G.box(n,.155,.079,.126,.033,.025,.006,"#ffbf8a",{glow:.9});deckLed.dynamic=true;deckLed.visible=state(s).playing;
 }
 function build(G,a,root,s){clockState=s;const steel={texture:"metal"},glow={glow:.7};const box=(p,x,y,z,w,h,d,c,o=steel)=>G.box(p,x,y,z,w,h,d,c,o);
  // first shelf: screw remains in its original place; no anonymous gemstones.
  const loupe=G.group(a,-.60,1.05,.02);const ring=G.cylinder(loupe,0,.10,0,.095,.095,.045,20,"#b2c6cc",steel);ring.r[0]=Math.PI/2;
  const lens=G.ball(loupe,0,.10,.024,.073,.073,.015,"#abeddf",16,8,{glow:.24});lens.opacity=.65;box(loupe,0,-.005,0,.045,.10,.044,"#a4a6bb");
  const rec=G.group(a,-.26,1.01,-.015);box(rec,0,.14,0,.25,.27,.15,"#8c98b4");box(rec,0,.17,.08,.20,.073,.012,"#2e4953");box(rec,0,.04,.081,.19,.04,.014,"#48566d");
  for(let i=0;i<5;i++)box(rec,-.078+i*.04,.11,.085,.012,.042,.008,"#384250");box(rec,.087,.245,.08,.04,.024,.012,"#d7b9df");const ant=G.cylinder(rec,.082,.36,-.039,.012,.015,.24,7,"#d3d9e3",steel);ant.r[2]=-.25;box(rec,-.07,.22,.081,.03,.03,.012,"#f4b77d",glow);
  // hourglass: glass bulbs, brass/silver rods, pale lilac sand with continuous transfer.
  glass=G.group(a,.30,1.17,.025);glass.dynamic=true;
  for(const y of [-.155,.155])G.cylinder(glass,0,y,0,.102,.102,.035,16,"#b4b5cc",steel);
  for(let i=0;i<3;i++){const k=i*Math.PI*2/3;G.cylinder(glass,.088*Math.cos(k),0,.088*Math.sin(k),.009,.009,.30,8,"#c8c3de",steel);}
  for(const y of [-.074,.074]){const bulb=G.ball(glass,0,y,0,.076,.081,.076,"#dcdef6",16,10,{glow:.12});bulb.opacity=.42;}
  upperSand=G.cylinder(glass,0,.10,0,.064,.012,.07,12,"#d0abe7");lowerSand=G.cylinder(glass,0,-.123,0,.052,.070,.04,12,"#cbb0e5");flow=G.cylinder(glass,0,-.027,0,.004,.004,.15,6,"#d5b6ee",{glow:.4});for(const n of [upperSand,lowerSand,flow])n.dynamic=true;
  // separate screwdriver beside the original loose screw
  const tool=G.group(a,.50,1.019,-.105);tool.r[1]=.38;G.cylinder(tool,-.07,0,0,.026,.026,.13,9,"#b0b7d1",steel).r[2]=Math.PI/2;G.cylinder(tool,.035,0,0,.039,.048,.10,10,"#9fdccc",{glow:.15}).r[2]=Math.PI/2;
  // Second shallow shelf on the north wall, clear of the rooftop doorway.
  const b=G.group(root,1.60,0,-3.64);for(const y of [1.09,1.71]){box(b,0,y,0,1.43,.075,.36,"#a8a2bf");for(const x of [-.60,.60])box(b,x,y-.13,-.10,.075,.22,.12,"#887f9b");}
  // Flip phone, articulated hinge and small screen.
  const f=G.group(b,-.49,1.15,.03);box(f,0,0,0,.17,.055,.25,"#c4b4db");for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(f,(j-1)*.043,.031,(i-1.5)*.043,.031,.010,.027,"#ede4ef");
  phone=G.group(f,0,.034,-.116);phone.dynamic=true;box(phone,0,.018,.117,.17,.043,.229,"#c5bedf");box(phone,0,-.007,.117,.129,.009,.153,"#3e546f");box(phone,0,-.013,.117,.106,.006,.115,"#b9e7f4",{glow:.35});G.cylinder(f,.071,.055,-.117,.013,.014,.075,8,"#b9e0df");
  // Apricot alarm clock, an actual living seven-segment display.
  const c=G.group(b,.04,1.245,.07);box(c,0,0,0,.36,.19,.21,"#dba0ba");box(c,0,.015,.109,.315,.145,.014,"#272034");for(let j=0;j<3;j++)box(c,.055+j*.044,.104,-.03,.033,.018,.049,"#e8c3dd");
  G.art(c,0,.015,.119,.298,.13,"nacre-quartz",(g,w,h)=>{const v=state(clockState),color=colors[v.clockColor],time=clockText(clockState);g.fillStyle="#251d2b";g.fillRect(0,0,w,h);g.shadowColor=color;g.shadowBlur=5;const codes=["012345","12","01643","01236","5612","05623","056234","012","0123456","012356"];
   const digitPositions=[[7,0,25,4],[31,5,4,17],[31,28,4,17],[7,46,25,4],[1,28,4,17],[1,5,4,17],[7,23,25,4]];
   let n=0;for(const ch of time){if(ch===":")continue;const x=9+n*48+(n>=2?10:0),y=10;for(let j=0;j<7;j++){const [dx,dy,dw,dh]=digitPositions[j];g.fillStyle=codes[+ch].includes(String(j))?color:"#3b2c3b";g.fillRect(x+dx,y+dy,dw,dh);}n++;}
   g.fillStyle=color;g.fillRect(103,24,4,4);g.fillRect(103,42,4,4);g.shadowBlur=0;
  },{width:212,height:76,glow:1});
  G.light(c,0,.01,.20,"#ffac72",.85,.19,{day:.1,sample:()=>({color:colors[state(clockState).clockColor].slice(1).match(/../g).map(c=>parseInt(c,16)/255),power:.19})});
  // Walkie-talkie with independently pulsing receiving LED.
  const walk=G.group(b,.49,1.135,0);box(walk,0,.14,0,.19,.27,.125,"#9bcfbd");box(walk,0,.18,.069,.147,.105,.013,"#344655");for(let i=0;i<5;i++)box(walk,0,.07+i*.015,.072,.12,.006,.006,"#53656b");G.cylinder(walk,-.055,.385,-.03,.012,.017,.25,8,"#55546b");G.cylinder(walk,.06,.29,0,.031,.031,.045,8,"#c6bbd6");signal=box(walk,.062,.247,.075,.026,.019,.006,"#ffb884",{glow:1});signal.dynamic=true;
  // MiniDisc and parts case on upper tier.
  const md=G.group(b,-.38,1.77,.01);box(md,0,.035,0,.29,.07,.25,"#b2c7e4");box(md,0,.076,0,.245,.012,.20,"#cbe3ec");G.cylinder(md,0,.083,0,.081,.081,.009,24,"#d2aee5",{texture:"metal",glow:.18});G.cylinder(md,0,.09,0,.022,.022,.009,10,"#f1e1ed");for(let i=0;i<4;i++)box(md,-.10+i*.05,.08,.10,.026,.012,.024,"#98a5c4");
  const parts=G.group(b,.29,1.77,0);box(parts,0,.025,0,.47,.05,.25,"#b0c9c6");for(const x of [-.22,-.075,.075,.22])box(parts,x,.07,0,.015,.085,.25,"#c0d4cf");for(const z of [-.12,0,.12])box(parts,0,.07,z,.46,.085,.014,"#c0d4cf");for(let i=0;i<6;i++){const x=-.15+i%3*.15,z=i<3?-.06:.06;box(parts,x,.073,z,.055,.032,.037,["#be8bba","#b2a2c8","#c6bc8e"][i%3]);}
  lastMinute=-1;lastColor=-1;turnAt=-100;flip=0;
 }
 function update(G,t,still,s){const v=state(s);if(deckLed)deckLed.visible=v.playing;if(!s.nulloMoved)return;clockState=s;const minute=clockText(s);if(minute!==lastMinute||v.clockColor!==lastColor){G.paintArt("nacre-quartz",t,true,true);lastMinute=minute;lastColor=v.clockColor;}
  if(phone)phone.r[0]=v.phoneOpen?-1.95:0;if(signal)signal.visible=still||Math.sin(t*.42)>.28;
  if(glass){const age=Math.max(0,t-turnAt),q=turnAt<0?.45:clamp((age-.60)/32,0,1),angle=flip*Math.PI;glass.r[2]=still?angle:angle-Math.PI*(1-clamp(age/.60,0,1));const top=flip%2?q:1-q,bottom=1-top;upperSand.s[1]=Math.max(.025,top);lowerSand.s[1]=Math.max(.025,bottom*1.75);upperSand.p[1]=.078+.034*top;lowerSand.p[1]=-.138+.035*bottom;flow.visible=q<.99&&age>.6;}
 }
 function act(s,id,t){const v=state(s);if(id==="nulloPhone")v.phoneOpen=!v.phoneOpen;if(id==="nulloClock")v.clockColor=(v.clockColor+1)%colors.length;if(id==="nulloHourglass"){flip++;turnAt=t;}return v;}
 return {state,clean,mix,toggle,deck,build,update,act,clockText,names,audible:()=>!!audio&&!audio.paused&&audio.readyState>=2&&audio.volume>.005};
})();
