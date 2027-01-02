/* CRT–002 — Ordinary Elsewhere / Beyond the Phosphor.
   Local procedural broadcasts; the original three recordings are played unmodified. */
window.LoungeTV=(()=>{
 const titles=["Pelagic Dreams","The Color Between","Ordinary Elsewhere","Electric Cinema","Little Recordings","Recorded Unknown"];
 const palettes=[[.48,.91,.88],[.69,.64,1],[.66,.76,1],[.40,1,.77],[1,.73,.80],[.64,.85,1]];
 const center=[2.43,1.20,-.257],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),tau=Math.PI*2;
 const D=TuesdayDisc.rooms.upstairs;
 const anchor=(id,name,x,y,z,reach=1.65)=>({id,name,x,y,z,reach});
 D.objects.push(anchor("tvPower","TV · Power",3.12,1.12,.25),anchor("tvChannel","TV · Change channel",3.12,1.34,.25),anchor("tvVolume","TV · Change volume",3.12,.98,.25),anchor("tvFragment","Inspect the unassigned prism",-.61,1.66,-3.25,1.65));
 function clean(raw){return {on:raw?.on!==false,channel:clamp(Math.floor(Number.isFinite(raw?.channel)?raw.channel:0),0,5),volume:clamp(Number.isFinite(raw?.volume)?raw.volume:.55,0,1),record:clamp(Math.floor(Number.isFinite(raw?.record)?raw.record:0),0,2),position:clamp(Number.isFinite(raw?.position)?raw.position:0,0,180),phase:clamp(Number.isFinite(raw?.phase)?raw.phase:0,0,3600),noticed:raw?.noticed===true,commented:raw?.commented===true};}
 function state(s){return s.nulloTelevision??=(clean());}
 let flickerStill=false,transition=0,startedAt=0;let screenState=null,owner=null,video=null,loadedRecord=-1,hue=[.5,.9,.9],brightness=.8,active=[],group=null,last=-1,clock=0,wait=24,blueHold=0,sourceReady=false,wasRoom=false,pendingSeek=null;
 function stopVideo(s){if(video){if(s&&loadedRecord===state(s).record&&pendingSeek===null&&Number.isFinite(video.currentTime))state(s).position=video.currentTime;video.pause();video.removeAttribute("src");video.load();video=null;}loadedRecord=-1;pendingSeek=null;sourceReady=false;}
 const filename=i=>"transmissions/rec-00"+(i+1);
 function ensureVideo(s){const v=state(s);if(!video||loadedRecord!==v.record){stopVideo(s);video=document.createElement("video");const current=video;loadedRecord=v.record;pendingSeek=v.position;video.playsInline=true;video.preload="auto";video.loop=true;video.src=filename(v.record)+".mp4";video.poster=filename(v.record)+".jpg";video.addEventListener("loadedmetadata",()=>{if(video!==current)return;try{current.currentTime=clamp(pendingSeek??0,0,Math.max(0,current.duration-.1));pendingSeek=null;}catch{}});video.addEventListener("loadeddata",()=>{if(video===current)sourceReady=true;});}return video;}
 function act(s,action){const v=state(s);if(action==="power"){v.on=!v.on;if(!v.on){stopVideo(s);active=[];}}else if(action==="channel"){stopVideo(s);v.channel=(v.channel+1)%6;transition=.48;startedAt=clock;hue=palettes[v.channel];brightness=.65;active=[];wait=18+Math.random()*36;blueHold=0;v.on=true;}else if(action==="record"){if(v.channel!==5)return false;stopVideo(s);v.record=(v.record+1)%3;transition=.48;startedAt=clock;v.position=0;v.on=true;}else if(action==="volume"){v.volume=v.volume<.1?.35:v.volume<.5?.65:v.volume<.8?1:0;}else return false;return true;}
 // Short non-musical electrical / underwater effects, mixed into the game's
 // existing environmental bus. No sustained soundtrack competing with the cassette.
 let audioContext=null,ambientBus=null,nextCue=0;
 function attach(c,w){audioContext=c;ambientBus=c.createGain();ambientBus.gain.value=0;ambientBus.connect(w);}
 function quietCue(s,p,enabled){if(!audioContext||!ambientBus)return;
  const v=state(s),level=enabled&&s.room==="upstairs"&&s.nulloMoved&&v.on&&v.channel<5&&p.audioEnabled&&!document.hidden?v.volume*(1-Math.min(.62,Math.hypot(s.x-center[0],s.z-center[2])*.10)):0,t=audioContext.currentTime;
  ambientBus.gain.setTargetAtTime(level,t,.18);
  if(!level||audioContext.state!=="running"){nextCue=t+1;return;}if(t<nextCue)return;
  const f=[108,280,72,180,340][v.channel]*(.82+Math.random()*.35),duration=1.7+Math.random()*1.8;nextCue=t+4+Math.random()*6;
  const o=audioContext.createOscillator(),a=audioContext.createGain();o.type="sine";o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(v.channel===0?.76:1.19),t+duration);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(.09,t+.45);a.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(a);a.connect(ambientBus);o.start(t);o.stop(t+duration+.03);o.onended=()=>{o.disconnect();a.disconnect();};
 }
 function mix(s,p,enabled,duck=1){if(owner!==s){stopVideo(owner);owner=s;active=[];last=-1;wait=24;blueHold=0;}
  quietCue(s,p,enabled);const v=state(s),local=enabled&&s.room==="upstairs"&&s.nulloMoved&&v.on&&v.channel===5;
  if(!local){if(video)stopVideo(s);return;}
  const a=ensureVideo(s);a.muted=!p.audioEnabled||!p.volume||!v.volume;a.volume=clamp((p.volume||0)*v.volume*.9*(1-Math.min(.55,Math.hypot(s.x-center[0],s.z-center[2])*.065))*duck,0,1);
  if(a.paused&&!document.hidden)a.play().catch(()=>{});if(!a.paused&&pendingSeek===null&&Number.isFinite(a.currentTime))v.position=a.currentTime;
 }
 function radial(g,x,y,r,c){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,"transparent");g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}
 function jelly(g,x,y,r,t,i){g.save();g.translate(x,y);g.scale(r,r);const p=1+.08*Math.sin(t*2+i);const colors=["#f6bedf","#aef3e5","#c8c5ff","#ffdfc5"];const c=colors[i%4];radial(g,0,0,1.7,c+"45");g.beginPath();g.moveTo(-p,0);g.bezierCurveTo(-1.1,-1.15,1.1,-1.15,p,0);g.bezierCurveTo(.58,.35,-.58,.35,-p,0);const q=g.createLinearGradient(-1,-1,.8,.2);q.addColorStop(0,"#ffffffcf");q.addColorStop(.3,c+"b8");q.addColorStop(.7,"#758db760");q.addColorStop(1,c+"99");g.fillStyle=q;g.fill();g.strokeStyle=c;g.lineWidth=.035;g.stroke();
  for(let k=0;k<10;k++){let x0=(k-4.5)*.15;g.beginPath();g.moveTo(x0,.05);for(let j=1;j<28;j++)g.lineTo(x0+Math.sin(j*.24+t*1.6+k)*j*.009,j*.067);g.strokeStyle=colors[(i+k)%4]+"b0";g.lineWidth=.019;g.stroke();}
  for(let k=0;k<9;k++){const a=k*tau/9;g.fillStyle=c;g.beginPath();g.arc(Math.cos(a)*.4,Math.sin(a)*.12-.35,.045,0,tau);g.fill();}g.restore();
 }
 function paint(g,w,h,t,still,s,override){s=screenState||s;const v=state(s),a=v.channel,tt=still?v.phase:v.phase;g.fillStyle="#080f1c";g.fillRect(0,0,w,h);if(!v.on&&!override)return;
  const gradient=g.createLinearGradient(0,0,w,h);gradient.addColorStop(0,["#193b68","#22203f","#393d76","#092739","#20243b","#121d31"][a]);gradient.addColorStop(1,["#102a42","#4b2b51","#688da1","#102137","#4e3848","#122032"][a]);g.fillStyle=gradient;g.fillRect(0,0,w,h);
  if(override?.readyState>=2)recordingFrame(g,w,h,v,override);
  else if(a===0){for(let i=0;i<8;i++){let x=((i*83+tt*(5+i%3*2))%(w+80))-40,y=h*(.18+.55*((i*.381)%1)) + Math.sin(tt*.55+i)*13;jelly(g,x,y,12+i%3*5,tt,i);}g.globalCompositeOperation="screen";for(let i=0;i<5;i++){g.strokeStyle="#adf4eb25";g.lineWidth=1.3;g.beginPath();for(let x=0;x<w;x+=4){let y=h*.83+Math.sin(x*.079+tt*.55+i)*8+i*6;x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}g.globalCompositeOperation="source-over";}
  else if(a===1){const phase=tt*.63;const blueProgress=blueHold>0?((7-blueHold)%3.5)/3.5:-1;for(let i=0;i<8;i++){const k=phase+i*.46,x=w*.5+Math.sin(k*.7+i)*w*.24,y=h*.48+Math.cos(k*.83+i)*h*.22,H=blueProgress>=0?275-65*Math.min(1,blueProgress*1.7)+i*3:185+Math.sin(k)*87;g.globalCompositeOperation="screen";radial(g,x,y,w*.24,"hsla("+H+",85%,76%,.63)");g.strokeStyle="hsla("+H+",90%,88%,.7)";g.lineWidth=.8;g.beginPath();g.ellipse(x,y,28+i*4,7+i*2,k,0,tau);g.stroke();}g.globalCompositeOperation="source-over";}
  else if(a===2){const horizon=h*.59;for(let i=0;i<2;i++){let x=w*(.28+i*.39)+Math.sin(tt*.02+i)*18,y=h*(.23+i*.08);radial(g,x,y,34,i?"#e8d8ff66":"#adfff855");g.fillStyle=i?"#ead5f5":"#beeede";g.beginPath();g.arc(x,y,i?8:18,0,tau);g.fill();}g.fillStyle="#111f42";g.beginPath();g.moveTo(0,horizon);for(let x=0;x<=w;x+=8)g.lineTo(x,horizon-17*Math.pow(Math.abs(Math.sin(x*.021+tt*.012)),3));g.lineTo(w,h);g.lineTo(0,h);g.fill();for(let i=0;i<12;i++){let x=w*.64+i*5,y=horizon-12-Math.sin(i*1.8)*12;g.fillStyle="#b9d3df";g.fillRect(x,y,3,horizon-y);g.fillStyle="#d2a9eb";g.fillRect(x+1,y-4,1,4);}for(let i=0;i<22;i++){g.strokeStyle="hsla("+(185+i*4)+",65%,75%,.3)";g.beginPath();const y=horizon+i*i*.18;g.moveTo(0,y);g.lineTo(w,y+Math.sin(tt*.4+i)*2);g.stroke();}}
  else if(a===3){g.globalCompositeOperation="screen";for(let j=0;j<6;j++){g.strokeStyle="hsla("+(150+j*34)+",90%,80%,.65)";g.lineWidth=1.2;g.beginPath();for(let i=0;i<=240;i++){let q=i/240*tau,x=w/2+Math.sin(q*3+tt*.23+j*.3)*w*.32,y=h/2+Math.cos(q*2+j*.15+tt*.33)*h*.35;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}g.globalCompositeOperation="source-over";}
  else if(a===4){for(let i=0;i<22;i++){let x=(i*67+Math.sin(tt*.16+i)*38)%w,y=((i*31+tt*(4+i%3))%h);radial(g,x,y,9+i%4*7,["#ffcadc77","#bdddf088","#c3f9df77"][i%3]);g.fillStyle="#efffff9c";g.beginPath();g.ellipse(x,y,1.6,3.8,.3,0,tau);g.fill();}g.strokeStyle="#c9d4e9a0";g.beginPath();g.moveTo(w*.28,h);g.lineTo(w*.31,h*.19);g.lineTo(w*.73,h*.25);g.lineTo(w*.71,h);g.stroke();}
  else recordingFrame(g,w,h,v);
  // Small station ID only inside the screen, never a game popup.
  g.fillStyle="#050b1a40";for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1);g.fillStyle="#dff9f1";g.font="11px monospace";g.fillText("0"+(a+1)+" / "+(a===5?"00"+(v.record+1):titles[a].toUpperCase()),9,h-8);
  // Sample actual screen pixels to make real light follow video color, not a fixed preset.
  try{const p=g.getImageData(0,0,w,h).data;let rgb=[0,0,0],n=0;for(let i=0;i<p.length;i+=4*79){const l=(p[i]+p[i+1]+p[i+2])/765;if(l>.12){rgb[0]+=p[i];rgb[1]+=p[i+1];rgb[2]+=p[i+2];n++;}}if(n){const mx=Math.max(...rgb,1);hue=rgb.map((x,i)=>.42*palettes[a][i]+.58*x/mx);brightness=clamp(mx/n/255,.22,1);}}catch{hue=palettes[a];brightness=.65;}
 }
 let frameImages=[];
 function recordingFrame(g,w,h,v,override=null){
  const external=override?.readyState>=2?override:null;
  const requested=external?Number(/rec-00([1-3])/.exec(external.currentSrc||external.src||"")?.[1]||v.record+1)-1:v.record;
  const k=clamp(requested,0,2),frames=window.TuesdayRecordingFrames?.[k],img=frameImages[k];
  const media=external||(loadedRecord===k?video:null);
  if(location.protocol!=="file:"&&media?.readyState>=2){try{g.drawImage(media,0,0,w,h);return;}catch{}}
  if(frames&&img?.complete&&img.naturalWidth){const time=media&&!media.paused&&Number.isFinite(media.currentTime)?media.currentTime:(flickerStill?v.position:v.position+Math.max(0,clock-startedAt));
   const frame=Math.min(frames.n-1,Math.floor(((time%frames.duration+frames.duration)%frames.duration)*frames.fps));
   g.drawImage(img,(frame%frames.cols)*frames.w,Math.floor(frame/frames.cols)*frames.h,frames.w,frames.h,0,0,w,h);return;
  }
  g.fillStyle="#c9e8ed";g.font="15px monospace";g.fillText("REC / "+String(k+1).padStart(3,'0'),12,h*.45);g.font="10px monospace";g.fillText("RECEIVING SIGNAL…",12,h*.58);
 }
 // Bounded analog luminance flutter: low-amplitude smooth movement, no rapid hard flashes.
 function phosphor(t,still=false,cut=0){if(still)return 1;const f=.98+.075*Math.sin(t*3.1)+.045*Math.sin(t*7.3+.9)+.035*Math.sin(t*1.31+Math.sin(t*.74));return clamp(f*(1-.21*clamp(cut/.48,0,1)),.72,1.16);}
 function build(G,root,s){screenState=s;group=G.group(root);active=[];last=-1;wait=16+Math.random()*28;blueHold=0;wasRoom=true;
  if(typeof Image==="function"&&!frameImages.length)frameImages=(window.TuesdayRecordingFrames||[]).map(f=>{const p=new Image();p.src=f.src;return p;});startedAt=clock;
  const light=()=>({color:hue,power:state(s).on?(.55+brightness*1.9)*phosphor(clock,flickerStill,transition):0});
  G.light(root,center[0],center[1],center[2]+.35,"#b6eaff",5.7,2,{priority:9,day:.18,sample:light});
  G.light(root,center[0],.65,center[2]+1.1,"#c1d6f6",3.1,.7,{priority:5,day:.08,sample:()=>({color:hue,power:state(s).on?brightness*.8*phosphor(clock,flickerStill,transition):0})});
  // Six preallocated 3D specimens; no spawning allocations or colliders during gameplay.
  const cols=["#e8c2f3","#c9f4ed","#bacaff","#ffe4c7","#ffaedc","#97e5ed"];
  for(let i=0;i<2;i++){const q=G.group(group,...center);q.dynamic=true;q.visible=true;q.s=[.001,.001,.001];const shapes=[];
   for(let ch=0;ch<6;ch++){const r=G.group(q);r.dynamic=true;r.visible=false;shapes.push(r);
    if(ch===0){for(let k=0;k<4;k++){const bell=G.ball(r,0,.08+k*.036,0,.19-k*.027,.055,.19-k*.027,cols[k],16,7,{texture:"jellyMembrane",glow:.9});bell.opacity=.7;bell.tint=[1,.75+.08*k,1];}for(let k=0;k<8;k++){const a=k*tau/8;for(let j=0;j<8;j++){const v=G.ball(r,Math.cos(a)*(.13+j*.006)+Math.sin(j*.6+k)*.025,-.025-j*.057,Math.sin(a)*(.13+j*.006),.015,.034,.015,cols[k%6],6,4,{glow:.95});v.opacity=.78;}}for(let k=0;k<6;k++){const a=k*tau/6;G.ball(r,Math.cos(a)*.055,.065,Math.sin(a)*.055,.036,.027,.036,cols[k],8,5,{glow:1});}}
    else if(ch===1){for(let k=0;k<6;k++){const a=k*tau/6,b=(k+1)*tau/6;G.tri(r,[[0,.32,0],[.19*Math.cos(a),0,.19*Math.sin(a)],[.19*Math.cos(b),0,.19*Math.sin(b)]],cols[k],{glow:.92});G.tri(r,[[0,-.32,0],[.19*Math.cos(b),0,.19*Math.sin(b)],[.19*Math.cos(a),0,.19*Math.sin(a)]],cols[(k+2)%6],{glow:.8});}}
    else if(ch===2){for(let k=0;k<7;k++)G.ball(r,(k-3)*.07,Math.sin(k)*.035,0,.15,.10,.10,cols[k%6],10,6,{glow:.72});for(let k=0;k<3;k++)G.box(r,(k-1)*.10,.10+k*.037,0,.042,.20+k*.074,.042,"#f4efff",{glow:.85});}
    else if(ch===3){for(let k=0;k<28;k++){const a=k*tau/28;G.ball(r,Math.sin(a*3)*.23,Math.cos(a*2)*.20,Math.sin(a)*.09,.025,.025,.025,cols[k%6],6,4,{glow:1});}}
    else if(ch===4){G.ball(r,0,0,0,.14,.20,.14,"#c1eff4",12,8,{texture:"jellyMembrane",glow:.9});for(let k=0;k<3;k++)G.ball(r,.21*Math.cos(k*tau/3),.08,.21*Math.sin(k*tau/3),.045,.045,.045,cols[k],8,5,{glow:1});}
    else {for(let j=0;j<16;j++){let a=j*.16;G.ball(r,.24*Math.sin(a),.035*Math.sin(a*2),.24*(Math.cos(a)-.4),.075*(1-j/18),.052*(1-j/18),.075*(1-j/18),cols[j%6],8,5,{glow:.95});}}
   }q.shapes=shapes;q.dust=Array.from({length:7},(_,j)=>{const d=G.ball(q,0,0,0,.018,.018,.018,cols[j%6],6,3,{glow:1});d.dynamic=true;d.visible=false;return d;});q.light=G.light(q,0,0,0,cols[i],1.6,.3,{follow:true,day:.12,priority:2,sample:()=>({power:q.visible?q.intensity||0:0,color:palettes[q.channel||0]})});q.visible=true;group.slots??=[];group.slots.push(q);
  }
 }
 function tick(s,t,still){const v=state(s);clock=t;const dt=last<0?0:clamp(t-last,0,.1);last=t;flickerStill=still;transition=Math.max(0,transition-dt);if(!group)return;
  if(!v.on){active=[];group.slots.forEach(q=>q.visible=false);return;}if(!still)v.phase=(v.phase+dt)%3600;blueHold=Math.max(0,blueHold-dt);
  if(!still){wait-=dt;if(wait<=0&&active.length<2){const slot=group.slots.find(q=>!active.some(a=>a.q===q));if(slot){active.push({q:slot,ch:v.channel,age:0,span:14+Math.random()*7,side:Math.random()<.5?-1:1});wait=36+Math.random()*65;}}}
  for(const q of group.slots)q.visible=false;
  for(const a of active){a.age+=still?0:dt;const k=a.age/a.span,p=clamp(k,0,1),q=a.q,scale=Math.min(1,p*10)*Math.min(1,(1-p)*6);q.visible=scale>.001;q.channel=a.ch;q.intensity=scale*.45;q.shapes.forEach((r,i)=>r.visible=i===a.ch);
   q.p=[center[0]-p*(2.6+a.side*.5)+Math.sin(p*5)*.16,center[1]+Math.sin(p*Math.PI)*.64+p*.22,center[2]+p*2.4];q.s=[scale*(.66+.1*Math.sin(t*2)),scale,scale];q.r=[Math.sin(p*5)*.15,p*2,Math.sin(p*8)*.23];
   q.dust.forEach((d,j)=>{const spread=clamp((p-.72)/.28,0,1),angle=j*tau/7+t*.24;d.visible=spread>0;d.p=[Math.cos(angle)*spread*.48,spread*(.2+j*.05),Math.sin(angle)*spread*.48];d.s=[.025*(1-spread*.8),.025*(1-spread*.8),.025*(1-spread*.8)];});
  }active=active.filter(a=>a.age<a.span);
 }
 function blue(s){if(state(s).on&&state(s).channel===1)return true;return false;}
 function manifest(s){return state(s).on&&active.some(a=>a.ch===0&&a.age>2&&a.age<a.span-3);}
 function fragmentNear(s){return Math.hypot(s.x+.61,s.z+3.25)<1.8;}
 function snapshot(s){if(owner===s&&video&&pendingSeek===null&&Number.isFinite(video.currentTime))state(s).position=video.currentTime;}
 function label(s){const v=state(s);return v.on?"CH "+String(v.channel+1).padStart(2,"0")+" · "+titles[v.channel]:"Television off";}
 return {titles,center,clean,state,act,mix,attach,snapshot,build,tick,paint,phosphor,blue,manifest,fragmentNear,label,blueCue:()=>blueHold=7,visible:()=>active.length,ready:()=>sourceReady};
})();
