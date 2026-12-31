window.Jelly=(()=>{
 const D=TuesdayDisc,route=[[52.05,21.2],[52.6,20.65],[52.6,17.4],[53.4,17.35],[54.8,17.35],[56.35,17.55]];
 const stages=['approach','sighted','topics','light','observed','escort','unlocked','complete'];
 D.entries.jellyVisit=['The Color of Coming Home','she kept the glass. i went inside. i told her i’d come back out.'];
 D.items.meridianCrystal={name:'Unidentified Meridian Crystal',kind:'Gift · Unknown Jelly Ghost',detail:'“this came out of the meridian one day... keep it...”'};
 const fragment={name:'Creamy pink glass',kind:'On loan · Unknown Jelly Ghost',detail:'A tiny fold in the edge catches the light. She keeps the glass.'};
 D.items.pinkGlass={...fragment,kind:'Keepsake · Unknown Jelly Ghost'};
 D.items.atlasShell={name:'Atlas of Presence',kind:'Keepsake · Nacre shell',detail:'A remarkably large living-looking shell, gifted by Jelly in the Infinity Moonpool. Its pearl remembers the presences Fiji has discovered.'};
 D.entries.atlasGift=['A Pearl of Presence','i thought a giant clam was swimming towards me. it was jelly. she brought me a way to remember the presences i meet.'];
 const anchors=[['jg','Greet the Jelly Ghost',52.05,21.2,3.05],['meridian','Inspect Meridian display',54.875,24.02,2.45],['jgHome','Visit the Jelly Ghost',56.35,17.55,2.85]];
 for(const [id,name,x,z,reach] of anchors)D.rooms.quay.objects.push({id,name,x,z,reach,y:.12});
 function init(s,raw={}){
 const c=raw.cg001||{},d=c.dance||{},gift=s.items.includes('meridianCrystal')||d.crystalGranted===true;
 if(gift&&!s.items.includes('meridianCrystal'))s.items.push('meridianCrystal');
 const stage=stages.includes(c.stage)?c.stage:'approach';
 if(['escort','unlocked','complete'].includes(stage)&&!s.items.includes('pinkGlass'))s.items.push('pinkGlass');
 s.cg001={stage,jellyEncountered:stage==="complete",approachSeen:!!c.approachSeen,firstSpeechSeen:!!c.firstSpeechSeen,meridianFadeAt:Number.isFinite(c.meridianFadeAt)?c.meridianFadeAt:0,topicsSeen:[...'ABC'].filter(k=>Array.isArray(c.topicsSeen)&&c.topicsSeen.includes(k)),dance:{successfulRounds:gift?2:d.successfulRounds===1?1:0,crystalGranted:gift,receiptAcknowledged:gift&&!!d.receiptAcknowledged}};
 s.coonglove={accessUnlocked:['unlocked','complete'].includes(stage),firstVisitComplete:stage==='complete',discovered:stage==='complete'};
 return s;}
 function available(s,id){const i=stages.indexOf(s.cg001?.stage);return id==='jg'?i<=3:id==='jgHome'?i>=5:id==='meridian'?i===3||i===4:true}
 function beats(reverse){return [2,6,10,14].flatMap(t=>[t,t+(reverse?.9:.45),t+1.35]);}
 function score(d,hits,stray){if(hits<9||stray>3)return 'retry';if(d.crystalGranted)return 'again';if(++d.successfulRounds===2){d.crystalGranted=true;return 'gift'}return 'one'}
 const hues=['#88fff0','#9dd9ff','#d2a7ff','#ffaedc','#ffe6a6','#fff4ed'];
 function shard(G,p,pink){
 const q=G.group(p);q.dynamic=true;if(!pink)q.opacity=.84;
 const ring=Array.from({length:7},(_,i)=>{let a=i*6.283/7;return [.17*Math.cos(a),.055*Math.sin(a*2),.12*Math.sin(a)]});
 for(let i=0;i<7;i++){const a=ring[i],b=ring[(i+1)%7];G.tri(q,[a,b,[.065,pink?.17:.316,.021],b,a,[-.08,-.235,0]],pink?['#ffd5cf','#ffc4db','#ffe2de'][i%3]:hues[i%6],{glow:.6});G.tri(q,[a,b,[a[0]*.91,a[1]+.043,a[2]*.91]],hues[i%6],{glow:1});}
 G.ball(q,.02,0,0,.093,.16,.077,pink?'#ff93be':'#95fff2',7,4,{glow:.85});return q}
 // JG-001: source-authorized 3D translation of the saved Chromatic Echo preset.
 // The original uses a deforming 2D polar membrane; its frontal silhouette is
 // preserved here on a closed 3D membrane. Camera zoom is not anatomy.
 const specimen=Object.freeze({id:'JG-001',name:'J-01 Nacre Droplet',width:127,height:100,asym:95,thick:91,clear:37,iris:94,light:73,speed:146,turb:94,bubbles:67,intensity:99,response:178,recovery:4,inner:95});
 const TAU=Math.PI*2, sin=Math.sin,cos=Math.cos;
 const curveHues=Object.freeze(['#f0c2d2','#fae3d7','#b5ddd6','#aed4e5','#b7c0eb','#d3bde5','#f5edf4']);
 const mix=(a,b,f)=>a+(b-a)*f, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const unit=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const polarPhase=1.2*specimen.response/100;
 function dropletPoint(lat,lon){
   const y=sin(lat),x=cos(lat)*cos(lon),z=cos(lat)*sin(lon),plane=Math.hypot(x,y),a=Math.atan2(-y,x);
   // Exactly the polar perturbation used in the recovered flat study at this
   // reference phase; attenuate only at the depth axis to close the volume.
   const wave=1+plane*(.045*sin(4*a+polarPhase*1.8)+.09*specimen.asym/100*sin(3*a+.4+polarPhase));
   const r=wave*(1-.16*y);
   return [r*x,r*y,r*z];
 }
 function membrane(G,p){
   const shell=G.group(p);shell.dynamic=true;shell.opacity=1-specimen.clear/100;
   const v=[],n=[],c=[];
   const cols=[[.16,.42,.64],[.27,.33,.56],[.52,.37,.70],[.80,.57,.81]];
   function add(lat,lon){
     const q=dropletPoint(lat,lon),u=clamp((q[1]+1.12)/2.16)*3,i=Math.min(2,Math.floor(u)),f=u-i,shade=cols[i].map((x,j)=>mix(x,cols[i+1][j],f));
     const e=.001;
     let normal=unit(cross(sub(dropletPoint(lat+e,lon),dropletPoint(lat-e,lon)),sub(dropletPoint(lat,lon+e),dropletPoint(lat,lon-e))));
     if(Math.hypot(...normal)<.05)normal=unit(q);
     v.push(q);n.push(normal);c.push(shade);
   }
   for(let j=0;j<24;j++)for(let k=0;k<40;k++){
     const a=-Math.PI/2+Math.PI*j/24,b=-Math.PI/2+Math.PI*(j+1)/24,l=k*TAU/40,m=(k+1)*TAU/40;
     add(a,l);add(b,l);add(b,m);add(a,l);add(b,m);add(a,m);
   }
   G.tri(shell,v,'#ffffff',{texture:'jellyMembrane',glow:specimen.light/100,vertexNormals:n,vertexColors:c});
   return shell;
 }
 function tube(G,p,pts,r,color,glow){
   const v=[];const sides=5;
   const rings=pts.map((q,i)=>{
     const d=unit(sub(pts[(i+1)%pts.length],pts[(i+pts.length-1)%pts.length]));
     const u=unit(cross(d,Math.abs(d[1])>.90?[1,0,0]:[0,1,0])),w=unit(cross(d,u));
     return Array.from({length:sides},(_,j)=>q.map((x,k)=>x+r*(u[k]*cos(j*TAU/sides)+w[k]*sin(j*TAU/sides))));
   });
   for(let i=0;i<rings.length;i++)for(let j=0;j<sides;j++){let a=rings[i][j],b=rings[i][(j+1)%sides],c=rings[(i+1)%rings.length][j],d=rings[(i+1)%rings.length][(j+1)%sides];v.push(a,b,c,b,d,c)}
   return G.tri(p,v,color,{glow});
 }
 function current(G,p,k){
   const ring=G.group(p);ring.dynamic=true;
   const points=Array.from({length:64},(_,j)=>{
     const a=j*TAU/64+k*.9,r=.51+.115*sin(3*a+k+polarPhase*specimen.turb/100),h=.39*sin(2*a+k)+.15*r*sin(a+.4);
     return [r*cos(a+.4)*1.06,-h,r*sin(a+.4)*.90].map(v=>v*specimen.inner/100);
   });
   // Each tube is a real closed loop, with translucent broad light around a
   // fine chromatic core. Seven pigments sampled directly from Sugarbyte’s AP-003 collage.
   const aura=G.group(ring);aura.dynamic=true;aura.opacity=.20;
   tube(G,aura,points,.042,curveHues[k],.82);
   tube(G,ring,points,.013,curveHues[k],.98);
   return ring;
 }
 const shelf=Object.freeze({x:70.39,y:4.6+1.25+.0475+.112,z:22.05,scale:.84,yaw:Math.PI/2});
 function pearlReady(s){return s.room==='coonglove'&&s.cgSurface==='pool'&&s.cg001?.stage==='complete'&&s.coonglove?.accessUnlocked&&!s.items.includes('atlasShell')}
 function grantPearl(s){if(s.items.includes('atlasShell'))return false;s.items.push('atlasShell');return true}
 // Two sculpted, fluted valves with a genuine hinged upper half. Pigments are
 // sampled from the supplied collage, not a generic rainbow approximation.
 function pearlShell(G,p,open=false){
   const root=G.group(p);root.dynamic=true;
   const lower=G.group(root,0,0,-.25),upper=G.group(root,0,.015,-.25);upper.dynamic=true;
   const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
   const palette=curveHues.map(rgb);
   function valve(parent,sign){
     const v=[],c=[],A=1.37,N=56,M=14;
     function add(a,u){
       const scallop=1+.032*cos(a*14)*u**5;
       const x=.37*u*sin(a)*scallop,z=.56*u*(.24+.76*cos(a))*scallop;
       const y=sign*(.009+.12*sin(Math.PI*u)*(.74+.26*cos(a))+.012*cos(a*14)*sin(Math.PI*u)) ;
       const f=clamp((a+A)/(2*A)*5.999+.22*sin(u*7+a*2),0,5.999),i=Math.floor(f),t=f-i;
       let col=palette[i].map((x,k)=>mix(x,palette[i+1][k],t));
       col=col.map((x,k)=>mix(x,palette[6][k],.22+.16*cos(a*14)+.22*u**8));
       v.push([x,y,z]);c.push(col);
     }
     for(let j=0;j<M;j++)for(let k=0;k<N;k++){
       const a=-A+2*A*k/N,b=-A+2*A*(k+1)/N,u=j/M,w=(j+1)/M;
       if(sign>0){add(a,u);add(a,w);add(b,w);add(a,u);add(b,w);add(b,u);}
       else{add(a,u);add(b,w);add(a,w);add(a,u);add(b,u);add(b,w);}
     }
     G.tri(parent,v,'#ffffff',{vertexColors:c,glow:.35,texture:'shoreEnamel'});
   }
   valve(lower,-1);valve(upper,1);
   G.ball(root,0,0,-.24,.105,.043,.045,'#f0c2d2',12,6,{glow:.30});
   const pearl=G.ball(root,0,.065,.045,.104,.104,.104,'#f5edf4',20,12,{glow:.8,texture:'shoreGem'});pearl.dynamic=true;
   function pose(f,t=0){upper.r[0]=-f*1.27;pearl.visible=f>.25;pearl.p[1]=.065+f*.046+.012*sin(t*2);}
   pose(open?1:0);return {root,upper,pearl,pose};
 }
 function buildPearl(G,p){
   const shell=pearlShell(G,p);shell.root.visible=false;let last;
   return(s,t,still)=>{
     const dt=clamp(t-(last??t),0,.1);last=t;
     const m=Jelly.poolMoment;shell.root.visible=!!m&&s.room==='coonglove';if(!shell.root.visible)return;
     m.age=(m.age||0)+dt;const f=still?1:clamp(m.age/2.8),ease=f*f*(3-2*f);
     m.x=mix(89.2,84.85,ease);m.z=29.71+(still?0:.09*sin(t*1.9));
     const open=m.cue!=='approach';m.reveal=still?Number(open):clamp((m.reveal||0)+(open?1:-1)*dt*1.35);
     shell.root.p=[m.x,.045+(still?0:.035*sin(t*2.1)),m.z];shell.root.r[1]=-Math.PI/2;
     if(m.cue==='receive'){
       m.handAge=(m.handAge||0)+dt;const u=still?1:clamp(m.handAge/.80),k=u*u*(3-2*u);
       const dx=-sin(s.face||0),dz=-cos(s.face||0);
       shell.root.p=[mix(m.x,s.x+dx*.58,k),mix(.045,.10,k)+.22*sin(Math.PI*k),mix(m.z,s.z+dz*.58,k)];
       shell.root.r[1]=mix(-Math.PI/2,(s.face||0)+Math.PI,k);
       shell.pose(mix(m.reveal,.40,k),still?0:t);shell.root.visible=u<1;m.handed=u>=1;
     }else shell.pose(m.reveal,still?0:t);
   };
 }
 function build(G,p){
 const root=G.group(p);root.dynamic=true;const body=G.group(root);body.dynamic=true;
 const ball=(p,x,y,z,r,c)=>G.ball(p,x,y,z,r,r,r,c,7,4,{glow:.78});
 const shell=membrane(G,body);
 const currents=G.group(body);currents.dynamic=true;
 const streams=curveHues.map((_,i)=>current(G,currents,i));
 const bubbles=G.group(body);bubbles.dynamic=true;bubbles.s=[.93,.93,.93];
 const pearls=Array.from({length:Math.round(specimen.bubbles*.65)},(_,i)=>{
   const r=(.011+i%4*.005)*specimen.inner/100,n=G.ball(bubbles,0,0,0,r,r*1.15,r,'#f5edf4',6,4,{glow:.95});n.dynamic=true;return n;
 });
 // A translucent wash, rather than the previous opaque colored center sphere.
 // Cues shift membrane coloration and pulse the threads; the glass is present
 // only at the established gift/fragment moment.
 const seed=G.group(body);seed.dynamic=true;shard(G,seed,true);seed.s=[1.5,1.5,1.5];
 const drops=Array.from({length:8},(_,i)=>{let n=ball(root,0,0,0,.011+i*.002,hues[i%6]);n.dynamic=true;return n});
 const ripple=G.group(root);ripple.dynamic=true;for(let i=0;i<32;i++){let a=i*Math.PI/16;ball(ripple,.47*Math.cos(a),0,.47*Math.sin(a),.014,hues[i%6])}
 let seg=0,u=0,last,was,age=0,first=true,hes=0;
 return (s,t,still,actor)=>{
 const stage=s.cg001?.stage||'approach',i=stages.indexOf(stage),m=Jelly.cue,dt=Math.max(0,Math.min(.1,t-(last??t)));last=t;
 if(was!==m){age=0;was=m}age+=dt;
 root.visible=s.x>42||s.room==='coonglove';if(!root.visible)return;
 if(s.room==='coonglove'&&!still&&Jelly.arrival){
 const u=(performance.now()-Jelly.arrival)/1500;
 if(u>=0&&u<1)actor.arms[1].r[0]=1.18*Math.sin(Math.PI*u);
 }
 if(Jelly.dancing&&!still){actor.arms[0].r[0]=-.32+.28*wobble(t);actor.arms[1].r[0]=-.44-.34*wobble(t);actor.head.r[2]=.14*wobble(t)}
 function wobble(t){return Math.sin(t*6.981)}
 const goal=i>=6||s.room==='coonglove'?5:i===5?(s.x>56?5:s.x>54.6?4:s.x>53.3?2:1):i>=3?1:0;
 if(first){seg=i>=6||s.room==="coonglove"?5:i>=3?1:0;first=false}
 if(seg<goal){let a=route[seg],b=route[seg+1];u+=dt*1.68/Math.hypot(a[0]-b[0],a[1]-b[1]);if(u>=1){seg++;u=0}}
 const a=route[seg],b=route[seg+1]||a,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
 const T=still?0:t,feel=m==='laugh'||m==='peach',w=still?0:Math.sin(T*3),pulse=still?0:Math.max(0,1-(performance.now()-Jelly.pulse)/400);
 root.p=[x,(i||m?.08:-.86)+(m==='rise'&&!still?-.68*Math.max(0,1-age*1.6):0)+.055*w-(m==='dive'?.39:0),z];const moment=s.room==="coonglove"?Jelly.poolMoment:null;
 if(moment){root.visible=moment.reveal>.08;root.p=[moment.x+.34,.22+.38*moment.reveal+.045*w,moment.z+.11];}
 ripple.visible=!moment;Jelly.pos=root.p;
 // Preview Hesitation is an expression, not a permanent character state.
 const hesitant=m==='rise'||m==='tilt'||m==='watch'&&stage==='sighted';
 const goalH=hesitant?specimen.intensity/100:0;
 hes=still?goalH:mix(hes,goalH,1-Math.exp(-dt*(hesitant?specimen.response/100*3:4/specimen.recovery)));
 const time=T*specimen.response/100,flow=T*specimen.speed/100;
 const size=.30*(1+.04*sin(2*time)-.12*hes+.13*pulse);
 body.s=[size*.91*specimen.width/100,size*1.02*specimen.height/100*(1+(feel?.08:0)),size*.91];
 shell.s=[1+.025*sin(time*1.8),1-.04*sin(time*1.8),1+.024*cos(time*1.6)];
 shell.r[2]=.045*sin(time*1.3);
 shell.tint=feel?[1.22,.93,.98]:m==='shelter'?[.86,1.12,1.16]:m==='echo'?[1+.13*sin(flow),1+.12*sin(flow+2.1),1+.12*cos(flow)]:[1,1,1];
 body.r[1]=m==="watch"?Math.sin(T)*.55:0;body.r[2]=m==='tilt'?.32:m==='mirror'?-.61:.08*w;body.r[0]=m==='nod'&&!still?.54*Math.sin(Math.min(age*6,Math.PI*2)):0;
 if(m==='tilt'||m==='mirror')actor.head.r[2]=m==='tilt'?-.24:.29;
 currents.r[1]=flow*.65;const aroundGlass=m==="glass"?.80:.94;currents.s=[aroundGlass*(1+.025*sin(time)),aroundGlass*(1-.035*sin(time)),aroundGlass];
 streams.forEach((n,k)=>{n.r=[.14*sin(flow*.72+k),flow*(.23+(k%3)*.075),.18*sin(flow*.65+k*.9)];n.s=[1+.055*sin(time+k),1+.06*cos(time+k),1]});
 pearls.forEach((n,k)=>{const y=((k*.137+flow*.055)%1)*1.35-.675,r=.48*Math.sqrt(1-y*y),a=k*2.399+flow*.5+.4;n.p=[r*cos(a),-y,r*sin(a)*.75].map(v=>v*specimen.inner/100)});
 seed.visible=m==='glass';seed.r[1]=T;
 drops.forEach((n,j)=>{let v=(T*.76+j/8)%1;n.visible=feel||m==='mirror'||m==='nod';n.p=[.19*Math.sin(j*12),.18+v*.52,.13*Math.cos(j)];n.opacity=1-v});
 const r=.76+(T*.5%1)*.8+pulse*.36;ripple.p[1]=-1.035-root.p[1];ripple.s=[r,1,r];ripple.opacity=.55;
 }}
 return {init,available,beats,score,build,shard,fragment,specimen,curveHues,shelf,pearlReady,grantPearl,pearlShell,buildPearl,poolMoment:null,cue:'',pulse:-Infinity,pos:[52.05,-.2,21.2]};
})();
