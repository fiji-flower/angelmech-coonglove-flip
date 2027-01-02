/* RS–002 / RS–AUD03. Original field ecology and deliberately interpretive harmonic study. */
window.SwimmingComma=(()=>{
 const notes=[130.8128,195.9977,293.6648,329.6276,493.8833],colors=["#f0a9cd","#a8f4da","#a9dfff","#bcb5ff","#ffd7b7"],TAU=Math.PI*2;
 const SIZE=.70,site={x:73,z:126},anchor={id:"swimmingComma",name:"Observe the swimming commas",x:75.3,z:126,y:1.1,reach:2.8};
 const D=window.TuesdayDisc;D.rooms.quay.objects.push(anchor);
 const eligible=s=>!!s?.firstSignalEncounterComplete&&(!!s.sharedTuesday||s.tx004bSeen?.includes(1)||s.swimmingCommaObserved===true);
 const distance=s=>s?.room==="quay"?Math.hypot(s.x-site.x,s.z-site.z):Infinity;
 const available=s=>eligible(s)&&s.room==="quay";
 const approach=(s,airborne=false)=>eligible(s)&&!s.swimmingCommaObserved&&!s.commaNoticed&&!airborne&&distance(s)<17;
 const observe=s=>available(s)&&Math.hypot(s.x-anchor.x,s.z-anchor.z)<=anchor.reach;
 function clean(s,raw){s.commaNoticed=raw?.commaNoticed===true||s.swimmingCommaObserved===true;return s;}
 D.entries.swimmingComma=["Living Opalescence","I found the little comma things in the forest stream! They were swimming against the current. I want to show Nullo. Their resemblance to the recording is striking, but we still don't know what it means."];
 const center=(u,p)=>[.88*Math.sin(2.65*u),.13*Math.sin(TAU*u-p)*u,-.88*(1-Math.cos(2.65*u))+.22*Math.sin(TAU*u-p)*u*u+.66];
 const radius=u=>(.31*(1-u)**1.35+.025)*Math.min(1,Math.sqrt(Math.max(.0001,u)/.09))*Math.min(1,Math.sqrt(Math.max(.0001,1-u)/.045));
 function point(u,a,p,sc=1){const c=center(u,p),lo=center(Math.max(0,u-.001),p),hi=center(Math.min(1,u+.001),p);let dx=hi[0]-lo[0],dz=hi[2]-lo[2],n=Math.hypot(dx,dz)||1;const r=radius(u)*sc;return [c[0]-dz/n*r*Math.cos(a),c[1]+r*.78*Math.sin(a),c[2]+dx/n*r*Math.cos(a)];}
 function tube(p,sc){const pts=[],N=24,M=10;for(let j=0;j<N;j++)for(let k=0;k<M;k++){let a=point(j/N,k*TAU/M,p,sc),b=point(j/N,(k+1)*TAU/M,p,sc),c=point((j+1)/N,(k+1)*TAU/M,p,sc),d=point((j+1)/N,k*TAU/M,p,sc);pts.push(a,b,c,a,c,d);}return pts;}
 // Cinematic positions are world coordinates, never the interior conversation height.
 function shot(s,beat,terrain,aspect=1.6,subject=null){
  const c=AngelLivingShore.creekAt(AngelLivingShore.channels[0],site.z),cx=c.x,cy=c.y,cz=site.z;
  const wide=beat==="wide"||beat==="return",macro=beat==="macro",target=macro&&subject?subject:[cx,cy+.13,cz];
  const fx=s.x,fz=s.z,fy=terrain(fx,fz),sign=fx>=cx?1:-1,portrait=aspect<1.15?1.22:1;
  const aim=wide?[(fx+cx)/2,(fy+cy)/2+.36,(fz+cz)/2]:target;
  aim[1]=Math.max(aim[1],terrain(aim[0],aim[2])+.08);
  const eye=macro?[target[0]+sign*.79,target[1]+1.20,target[2]-1.12*portrait]:wide?[aim[0]+sign*1.05,Math.max(fy,cy)+2.25,aim[2]-4.3*portrait]:[cx+sign*3.7*portrait,cy+2.65,cz-.75];
  eye[1]=Math.max(eye[1],terrain(eye[0],eye[2])+.50,cy+.35);
  // Keep the complete sightline above terrain, including the creek lip.
  for(let i=1;i<20;i++){const t=i/20,x=aim[0]+(eye[0]-aim[0])*t,z=aim[2]+(eye[2]-aim[2])*t,ground=terrain(x,z);eye[1]=Math.max(eye[1],(ground+.045-aim[1]*(1-t))/t);}
  return {eye,look:aim,fov:macro?.46:wide?1.02:.93};
 }
 function build(G,root){const field=G.group(root,site.x,0,site.z);field.dynamic=true;const specimens=[];
  for(let i=0;i<5;i++){const body=G.group(field);body.dynamic=true;const phases=[];for(let p=0;p<8;p++){let a=p*TAU/8,skin=G.tri(body,tube(a,1),colors[i],{texture:"jellyMembrane",glow:.65});skin.dynamic=true;skin.opacity=.60;let axial=G.tri(body,tube(a,.17),"#d7fff1",{glow:.9});axial.dynamic=true;phases.push([skin,axial]);}
   const vesicles=Array.from({length:12},(_,j)=>{const v=G.ball(body,0,0,0,.047,.047,.047,j%2?"#ffb7d4":"#b8c4ff",6,4,{glow:.95});v.dynamic=true;return v;});
   const wake=Array.from({length:3},(_,j)=>{const v=G.ball(field,0,0,0,.18,.012,.055,colors[i],8,3,{glow:.6});v.dynamic=true;v.opacity=.25-j*.06;return v;});
   specimens.push({body,phases,vesicles,wake});}
  // Two preallocated water disturbances. No per-frame allocations of mesh geometry.
  const rings=[];for(let i=0;i<2;i++){const verts=[];for(let j=0;j<40;j++){const a=j*TAU/40,b=(j+1)*TAU/40,p=[Math.cos(a),0,Math.sin(a)],q=[Math.cos(b),0,Math.sin(b)],r=[.94*Math.cos(b),0,.94*Math.sin(b)],u=[.94*Math.cos(a),0,.94*Math.sin(a)];verts.push(p,q,r,p,r,u);}
   const r=G.tri(field,verts,"#ccf9ed",{glow:.8});r.dynamic=true;r.visible=false;const drops=Array.from({length:8},(_,j)=>{const v=G.ball(field,0,0,0,.018,.018,.018,colors[j%5],6,4,{glow:.86});v.dynamic=true;v.visible=false;return v;});rings.push({r,drops,age:99,x:0,z:0,y:0});}
  field.visible=false;let last=null,wait=11+Math.random()*18,breach=null,landing=null;
  const creek=z=>AngelLivingShore.creekAt(AngelLivingShore.channels[0],z);
  function splash(slot,x,z){const q=rings[slot];q.age=0;q.x=x;q.z=z;q.y=creek(z).y;}
  function swim(i,time){const a=time*(.22+i*.018)+i*1.257,z=site.z+(i-2)*1.12+.36*Math.sin(a),c=creek(z);return {a,x:c.x+.47*Math.sin(a*1.33+i),z,y:c.y+.075};}
  function update(s,t,still){field.visible=available(s)&&distance(s)<45;const dt=last===null?0:Math.max(0,Math.min(.15,t-last));last=t;if(!field.visible){breach=null;landing=null;wait=11+Math.random()*18;rings.forEach(q=>{q.age=99;q.r.visible=false;q.drops.forEach(v=>v.visible=false);});return;}const time=still?0:t;
   if(still){breach=null;landing=null;wait=Math.max(wait,11);rings.forEach(q=>q.age=99);}
   else if(distance(s)<25){
    if(!breach){wait-=dt;if(wait<=0){const i=Math.floor(Math.random()*5),p=swim(i,time);breach={i,age:0,span:1.45,x:p.x,z:p.z,offset:p.x-creek(p.z).x,dir:Math.random()<.5?-1:1};splash(0,p.x,p.z);breachChirp(s);}}
    if(breach){breach.age+=dt;if(breach.age>=breach.span){const z=breach.z+breach.dir*.70,x=creek(z).x+breach.offset;splash(1,x,z);landing={i:breach.i,x,z,age:0,dir:breach.dir};breach=null;wait=20+Math.random()*30;}}
   }else if(breach){breach=null;wait=12+Math.random()*24;}
   if(landing){landing.age+=dt;if(landing.age>=1.6)landing=null;}
   specimens.forEach(({body,phases,vesicles,wake},i)=>{const p0=swim(i,time),a=p0.a,phase=time*(2.1+i*.13)+i*.9;let {x,z,y}=p0,hop=0,tilt=0;const b=breach?.i===i?breach:null,l=landing?.i===i?landing:null;let yaw=a+Math.PI/2;
    if(b){const u=Math.min(1,b.age/b.span);z=b.z+b.dir*.70*u;const c=creek(z);x=c.x+b.offset;y=c.y+.075+.80*4*u*(1-u);hop=4*u*(1-u);tilt=.68*(1-2*u);yaw=Math.PI*(b.dir>0?0:1);}
    else if(l){const f=Math.min(1,l.age/1.6),e=f*f*(3-2*f);z=l.z+(z-l.z)*e;x=creek(z).x+(l.x-creek(l.z).x)*(1-e)+(p0.x-creek(p0.z).x)*e;y=creek(z).y+.075;const from=Math.PI*(l.dir>0?0:1);yaw=from+Math.atan2(Math.sin(yaw-from),Math.cos(yaw-from))*e;tilt=-.68*(1-e);}
    const p=Math.floor(((phase%TAU+TAU)%TAU)/TAU*8);body.p=[x-site.x,y,z-site.z];body.r=[.05*Math.sin(phase)+tilt,yaw,.07*Math.cos(phase)];const scale=(.61+i*.035)*SIZE;body.s=[scale*(1+.075*Math.sin(phase)),scale,scale*(1-.06*Math.sin(phase))];phases.forEach((nodes,j)=>nodes.forEach(n=>n.visible=j===p));vesicles.forEach((v,j)=>{v.p=point(.10+j*.059,j*2.399,p*TAU/8,.53);const k=(.80+.30*Math.sin(phase+j*.77))*(1-j*.028);v.s=[.047*k,.047*k,.047*k];});wake.forEach((v,j)=>{v.visible=hop<.15;v.p=[x-site.x-.15*(j+1)*Math.sin(a),creek(z).y+.018,z-site.z-.20*(j+1)*Math.cos(a)];v.r[1]=a;v.s=[.14*(1+j*.35),.012,.038*(1+j*.28)];});});
   rings.forEach(q=>{q.age+=still?99:dt;const f=q.age/1.25,rad=.075+f*.42,visible=f<1;q.r.visible=visible;q.r.opacity=Math.max(0,.60*(1-f));q.r.p=[q.x-site.x,q.y+.025,q.z-site.z];q.r.s=[rad,1,rad];q.drops.forEach((v,j)=>{const a=j*TAU/8,age=q.age,dist=.08+age*.30;v.visible=visible&&age<.58;v.opacity=Math.max(0,.82*(1-age/.58));v.p=[q.x-site.x+Math.cos(a)*dist,q.y+.035+Math.max(0,age*(1.05+j%3*.11)-age*age*2),q.z-site.z+Math.sin(a)*dist];v.s=[.018,.018,.018];});});
  }return {update,specimens,field,breaching:()=>breach?{...breach}:null};
 }
 let ctx,world,master,fieldBus,journalBus,next=0,voices=new Set(),journalVoices=new Set(),lastOwner=null,heard=false;
 function attach(c,w,m){ctx=c;world=w;master=m;fieldBus=c.createGain();fieldBus.gain.value=0;const compressor=c.createDynamicsCompressor();compressor.threshold.value=-16;compressor.knee.value=10;compressor.ratio.value=3;compressor.attack.value=.018;compressor.release.value=.25;fieldBus.connect(compressor);compressor.connect(w);journalBus=c.createGain();journalBus.connect(m);}
 function note(dest,set,f,d,amp,pan,kind="pearl",delay=0){
  if(!ctx||ctx.state!=="running"||!dest||document.hidden)return;const t=ctx.currentTime+delay,g=ctx.createGain(),p=ctx.createStereoPanner?.(),nodes=[];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(.65,d*.28));g.gain.exponentialRampToValueAtTime(.0001,t+d);if(p){p.pan.value=pan;g.connect(p);p.connect(dest);}else g.connect(dest);
  const harmonics=kind==="throat"?[[1,1],[2,.32],[3,.18],[5,.12],[7,.055]]:kind==="bass"?[[1,1],[2,.23],[3,.1]]:[[1,1],[2.002,.12],[3.01,.045]];
  for(const [h,v] of harmonics){let o=ctx.createOscillator(),a=ctx.createGain();o.type="sine";o.frequency.setValueAtTime(f*h*.98,t);o.frequency.linearRampToValueAtTime(f*h*(kind==="throat"?1.08:1.015),t+d*.43);o.frequency.linearRampToValueAtTime(f*h,t+d);a.gain.value=v;o.connect(a);a.connect(g);o.start(t);o.stop(t+d+.03);nodes.push([o,a]);}
  const record={g,p,nodes};set.add(record);nodes[0][0].onended=()=>{set.delete(record);for(const [o,a] of nodes){o.disconnect();a.disconnect();}g.disconnect();p?.disconnect();};
 }
 function stop(set){for(const v of set){try{v.g.gain.cancelScheduledValues(ctx.currentTime);v.g.gain.setTargetAtTime(.0001,ctx.currentTime,.035);for(const [o] of v.nodes)o.stop(ctx.currentTime+.16);}catch{}}set.clear();}
 function proximity(d){return d>=36?0:Math.pow(Math.max(0,1-Math.max(0,d-2)/34),.95);}
 function stereoPan(s){const dx=site.x-s.x,dz=site.z-s.z,yaw=Number.isFinite(s.yaw)?s.yaw:0;return Math.max(-.87,Math.min(.87,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(2,Math.hypot(dx,dz))*.87));}
 function tick(s,prefs,active,paused){if(!ctx||!fieldBus)return;const dist=distance(s),gain=active&&!document.hidden&&prefs.audioEnabled&&eligible(s)&&!paused?2.65*(prefs.livingResonance??.8)*proximity(dist):0;fieldBus.gain.setTargetAtTime(gain,ctx.currentTime,.25);
  if(lastOwner!==s){lastOwner=s;heard=false;next=0;stop(voices);}
  if(!gain||ctx.state!=="running"){next=0;if(voices.size)stop(voices);return;}
  const t=ctx.currentTime;if(t<next||voices.size>8)return;next=t+1.8+Math.random()*2.0;
  const i=Math.floor(Math.random()*5),pan=stereoPan(s);note(fieldBus,voices,notes[i],3.2,.34,pan);
  if(dist<25)note(fieldBus,voices,notes[i]/2,3.8,.27,pan*.8,"throat",.25);
  if(dist<12&&Math.random()<.55){for(let j=0;j<5;j++)if(j!==i)note(fieldBus,voices,notes[j],3.5,.095,Math.max(-.95,Math.min(.95,pan+Math.sin(j*1.25)*.23)),"pearl",.12+j*.09);}
  if(Math.random()<.8)note(fieldBus,voices,notes[i]*2,2.0,.10,pan,"pearl",1.0);
 }
 function breachChirp(s){if(!ctx||ctx.state!=="running"||!fieldBus||document.hidden||distance(s)>25||fieldBus.gain.value<.03)return;
  const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),pan=ctx.createStereoPanner?.();o.type="sine";o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(960,t+.16);o.frequency.exponentialRampToValueAtTime(730,t+.31);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.075,t+.07);g.gain.exponentialRampToValueAtTime(.0001,t+.36);o.connect(g);if(pan){pan.pan.value=stereoPan(s);g.connect(pan);pan.connect(fieldBus);}else g.connect(fieldBus);o.start(t);o.stop(t+.39);o.onended=()=>{o.disconnect();g.disconnect();pan?.disconnect();};
 }
 function recognition(s,p){if(!ctx||ctx.state!=="running"||!p.audioEnabled||!p.volume||!p.livingResonance||!fieldBus||heard)return;heard=true;next=0;const familiar=s.nulloTapePosition?.B>2||s.nulloEcology?.heard?.PW007B?.count;[54,68,47].forEach((f,i)=>note(fieldBus,voices,familiar?f:notes[i],2.2,.26,stereoPan(s),"throat",i*.43));}
 function journal(mask,level,proximity=.65){if(!journalBus||!ctx)return;stop(journalVoices);journalBus.gain.setTargetAtTime(level,ctx.currentTime,.04);if(!mask.some(Boolean))return;mask.forEach((v,i)=>{if(v)note(journalBus,journalVoices,notes[i],3.8,.21,Math.sin(i*1.25)*(.85-.72*proximity),"pearl");});}
 return {notes,colors,site,anchor,shot,SIZE,proximity,stereoPan,eligible,distance,available,approach,observe,clean,build,attach,tick,recognition,journal,stopJournal:()=>{if(ctx)stop(journalVoices);}};
})();
