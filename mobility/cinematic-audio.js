/* HBL-007 — Vesper Drive, RC24 edition. The board drive uses the owner-supplied
   UFO sample (assets/audio/olenchic-ufo-fx-154829.mp3) as a looping hum whose
   pitch and level follow speed, thrust and Q boost. Wind, magnetic, rail and
   event layers stay procedural. The old motor-like procedural drone is removed,
   so the car-motor fallback can never play; a failed sample load retries on the
   next unlock. EchoDDT bleed hint (25 Dec 2026): a quiet synth riff that mixes
   under the wind while the TV stack prompt is open, set with setEchoHint(0..1). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HoverboardAudio=api;})(globalThis,function(){
 'use strict';
 const UFO_SRC='assets/audio/olenchic-ufo-fx-154829.mp3';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 // The supplied UFO clip carries about four seconds of digital silence at its
 // end (audible 0-6.8 s of 11 s). Looping the whole buffer made the drive cut
 // out for four seconds every cycle, so end the loop at the last audible sample.
 function loopEndFor(buf){
  if(!buf)return 0;
  const dur=buf.duration||0;
  if(typeof buf.getChannelData!=='function'||!buf.sampleRate)return dur;
  const sr=buf.sampleRate,threshold=.002,floor=.5;
  let last=0;
  for(let ch=0;ch<(buf.numberOfChannels||1);ch++){
   const d=buf.getChannelData(ch);if(!d)continue;
   const start=Math.max(0,Math.floor(floor*sr));
   for(let i=d.length-1;i>=start;i--){if(Math.abs(d[i])>threshold){if(i>last)last=i;break;}}
  }
  if(!last)return dur;
  return Math.min(dur,(last+1)/sr+.03);
 }
 // EchoDDT bleed hint (25 Dec 2026): one 3.6 s loop of a plucked A-minor arpeggio
 // (A4 E5 D5 C5 A4 G4 A4 C5) with a dotted echo repeat on every note. Each entry
 // is [Hz, seconds from loop start, gate seconds, peak gain]; ECHO_LEVEL is the
 // full-strength bus gain, under the wind at riding speed. The caller passes 0..1.
 const ECHO_LOOP=3.6,ECHO_LEVEL=.09;
 const ECHO_NOTES=[[440,0],[659.25,.4],[587.33,.8],[523.25,1.2],[440,1.6],[392,2],[440,2.4],[523.25,2.8]];
 const ECHO_RIFF=[];
 for(const [hz,at] of ECHO_NOTES){ECHO_RIFF.push([hz,at,.42,.5]);ECHO_RIFF.push([hz,at+.3,.5,.17]);}
 ECHO_RIFF.sort((a,b)=>a[1]-b[1]);
 function mixFor(state,params){
  const t=state.telemetry||{},speed=clamp((state.speed||0)/42),load=clamp((t.thrust||0)/(params.thrust||720)),boost=clamp((t.boost||0)/1800),
  brake=clamp((t.brake||0)/(params.brakeForce||1150)),rail=state.rail?1:0,wall=state.wall?1:0,slide=clamp(state.driftBlend||0),buff=state.buffUntil>state.time?state.buffPower:0;
  return {wind:.006+.21*speed**1.7+.09*boost,windHz:350+speed*1580+boost*650,
   ufo:.075+.15*load+.12*speed+.10*boost+buff*.05,ufoRate:.80+.32*speed+.22*load+.16*boost+buff*.06,
   magnetic:(rail*.13+wall*.10+brake*.075+slide*.08)*(.35+.65*speed),magHz:750+speed*1170+rail*480,railHz:240+speed*270,railTone:(rail*.055+wall*.026+slide*.018)*(.35+.65*speed),pan:clamp((state.lean||0)*1.3,-.6,.6)};
 }
 class Engine{
  constructor(Context,options={}){this.Context=Context;this.ctx=null;this.enabled=true;this.volume=.75;this.active=true;this.failed=false;this.resumePromise=null;this.loadUFO=null;this.nodes=[];this.ufoSource=options.ufoSource||UFO_SRC;this.ufo={ready:false,failed:false,requested:false,src:null};this.ufoGainLevel=.075;this.echo={level:0,at:0,i:0};}
  async unlock(){
   if(!this.enabled||!this.Context)return false;
   try{
    if(!this.ctx)this.build();
    if(this.ctx.state!=='running'&&this.ctx.state!=='closed'){
     if(!this.resumePromise)this.resumePromise=Promise.resolve(this.ctx.resume()).catch(()=>{}).finally(()=>{this.resumePromise=null;});
     await this.resumePromise;
    }
    const running=this.ctx.state==='running';
    if(running){this.failed=false;if(this.loadUFO&&!this.ufo.ready&&this.ufo.failed)this.loadUFO();}
    return running;
   }catch(e){this.failed=true;return false;}
  }
  build(){
   const c=this.ctx=new this.Context(),master=this.master=c.createGain(),comp=this.comp=c.createDynamicsCompressor();
   master.gain.value=0;comp.threshold.value=-14;comp.knee.value=12;comp.ratio.value=4;comp.attack.value=.006;comp.release.value=.19;master.connect(comp);const limit=c.createDynamicsCompressor();limit.threshold.value=-3;limit.knee.value=0;limit.ratio.value=12;limit.attack.value=.002;limit.release.value=.12;comp.connect(limit);limit.connect(c.destination);
   this.bus=c.createGain();this.bus.gain.value=1.35;this.bus.connect(master);
   // A short diffuse, stereo glass chamber: deterministic noise impulse, no downloaded media.
   if(c.createConvolver){const rev=c.createConvolver(),wet=c.createGain(),len=Math.floor(c.sampleRate*1.8),ir=c.createBuffer(2,len,c.sampleRate);let rng=14073;
    for(let ch=0;ch<2;ch++){const a=ir.getChannelData(ch);for(let j=0;j<len;j++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;a[j]=(rng/2147483648-1)*Math.pow(1-j/len,3.5)*.7;}}
    rev.buffer=ir;wet.gain.value=.25;this.bus.connect(rev);rev.connect(wet);wet.connect(master);
   }
   this.pan=c.createStereoPanner?c.createStereoPanner():null;if(this.pan){this.pan.connect(this.bus);}
   const out=this.pan||this.bus;
   // Rail contact tone. The old motor-like sub/glass/shimmer drone is removed.
   const railOsc=c.createOscillator(),railGain=c.createGain();railOsc.type='sine';railOsc.frequency.value=330;railGain.gain.value=0;railOsc.connect(railGain);railGain.connect(out);railOsc.start();this.nodes.push(railOsc);this.railTone={o:railOsc,g:railGain};
   // UFO drive sample: looping source, pitch and level follow speed, thrust and boost.
   this.ufoGain=c.createGain();this.ufoGain.gain.value=0;this.ufoGain.connect(out);
   const loadUFO=()=>{
    if(this.ufo.requested&&!this.ufo.failed)return;
    const local=typeof window!=='undefined'&&window.TuesdayLocalAudio;
    const localFile=!!(local&&local.isFile&&local.isFile());
    if(!localFile&&typeof fetch!=='function'){this.ufo.failed=true;return;}
    this.ufo.requested=true;this.ufo.failed=false;
    (localFile?local.read(this.ufoSource):fetch(this.ufoSource).then(r=>{if(!r.ok)throw new Error('UFO sample '+r.status);return r.arrayBuffer();})).then(ab=>new Promise((ok,bad)=>{
      if(typeof c.decodeAudioData!=='function')throw new Error('No audio decode');
      if(c.decodeAudioData.length>=3)c.decodeAudioData(ab,ok,bad);else Promise.resolve(c.decodeAudioData(ab)).then(ok,bad);
    })).then(buf=>{
      if(this.ctx!==c||!buf||this.ufo.ready)return;
      const src=c.createBufferSource();src.buffer=buf;src.loop=true;const end=loopEndFor(buf);if(end>0)src.loopEnd=end;src.connect(this.ufoGain);src.start();this.ufo.src=src;this.ufo.ready=true;
      this.set(this.ufoGain.gain,this.ufoGainLevel,.2);
    }).catch(()=>{if(this.ctx===c)this.ufo.failed=true;});
   };
   this.loadUFO=loadUFO;
   loadUFO();
   const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate);let arr=buffer.getChannelData(0),seed=18371,last=0;
   for(let i=0;i<arr.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let white=seed/2147483648-1;last=.68*last+.32*white;arr[i]=last;}
   const noise=(type,freq,q)=>{let o=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();o.buffer=buffer;o.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=0;o.connect(f);f.connect(g);g.connect(out);o.start();this.nodes.push(o);return {o,f,g};};
   this.wind=noise('bandpass',550,.55);this.magnetic=noise('bandpass',1200,1.8);
   // EchoDDT bleed hint bus: rides the same `out` bus as the wind, so the audio
   // toggle, Master volume, pan, reverb and compressor all apply to the riff.
   this.echoGain=c.createGain();this.echoGain.gain.value=0;this.echoGain.connect(out);
   this.echoFilter=c.createBiquadFilter?c.createBiquadFilter():null;
   if(this.echoFilter){this.echoFilter.type='lowpass';this.echoFilter.frequency.value=2400;this.echoFilter.Q.value=.6;this.echoFilter.connect(this.echoGain);}
   if(this.echo.level>0)this.setEchoHint(this.echo.level);
  }
  setEnabled(x){this.enabled=!!x;if(this.ctx)this.set(this.master.gain,this.enabled&&this.active?this.volume:0,.07);}
  setVolume(x){this.volume=clamp(x);if(this.ctx)this.set(this.master.gain,this.enabled&&this.active?this.volume:0,.045);}
  setActive(x){this.active=!!x;if(this.ctx)this.set(this.master.gain,this.enabled&&this.active?this.volume:0,.08);}
  set(param,val,tc=.045){if(this.ctx)param.setTargetAtTime(val,this.ctx.currentTime,tc);}
  // EchoDDT bleed hint (25 Dec 2026): 0 fades the riff out and stops scheduling
  // notes; 0..1 sets its target level (ECHO_LEVEL at 1). Safe before unlock.
  setEchoHint(level){
   const v=clamp(Number(level)||0);
   if(v>0&&!(this.echo.level>0)&&this.ctx){this.echo.at=this.ctx.currentTime+.06;this.echo.i=0;}
   this.echo.level=v;
   if(this.ctx&&this.echoGain)this.set(this.echoGain.gain,v*ECHO_LEVEL,v>0?.18:.10);
  }
  // Schedules the next riff notes within a 0.22 s look-ahead; called from update()
  // so it only runs while the engine is enabled, active and the context is running.
  echoStep(){
   const e=this.echo,c=this.ctx;if(!this.echoGain||!(e.level>0))return;
   const now=c.currentTime,horizon=now+.22;
   if(!(e.at>0)||e.at<now-ECHO_LOOP-.5){e.at=now+.06;e.i=0;}
   while(e.i<ECHO_RIFF.length){
    const n=ECHO_RIFF[e.i],when=e.at+n[1];
    if(when>horizon)break;
    e.i++;
    if(when>=now-.03)this.echoNote(n[0],when,n[2],n[3]);
   }
   if(e.i>=ECHO_RIFF.length){e.at+=ECHO_LOOP;e.i=0;}
  }
  echoNote(hz,when,dur,amp){
   const c=this.ctx,o=c.createOscillator(),g=c.createGain();
   o.type='triangle';o.frequency.setValueAtTime(hz,when);
   g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),when+.014);g.gain.exponentialRampToValueAtTime(.0001,when+dur);
   o.connect(g);g.connect(this.echoFilter||this.echoGain);o.start(when);o.stop(when+dur+.03);
   o.onended=()=>{try{o.disconnect();}catch(_e){}try{g.disconnect();}catch(_e){}};
  }
  update(state,params){
   if(!this.ctx||this.failed||!this.enabled||!this.active||this.ctx.state!=='running')return;
   const v=mixFor(state,params);this.set(this.master.gain,this.volume,.10);this.ufoGainLevel=v.ufo;
   const ufo=this.ufo.ready;
   if(this.ufo.src)this.set(this.ufo.src.playbackRate,v.ufoRate,.12);
   this.set(this.ufoGain.gain,ufo?v.ufo:0,.10);
   this.set(this.wind.f.frequency,v.windHz,.12);this.set(this.wind.g.gain,v.wind,.07);
   this.set(this.magnetic.f.frequency,v.magHz,.06);this.set(this.magnetic.g.gain,v.magnetic,.04);
   this.set(this.railTone.o.frequency,v.railHz,.07);this.set(this.railTone.g.gain,v.railTone,.055);
   if(this.pan)this.set(this.pan.pan,v.pan,.13);
   this.echoStep();
  }
  tone(from,to,amp,duration,type='sine',delay=0){
   if(!this.ctx||!this.enabled||!this.active||this.ctx.state!=='running')return;
   amp=Math.min(.27,amp*2.35);duration*=1.32;
   const c=this.ctx,n=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
   o.type=type;o.frequency.setValueAtTime(from,n);o.frequency.exponentialRampToValueAtTime(Math.max(15,to),n+duration);
   g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),n+.016);g.gain.exponentialRampToValueAtTime(.0001,n+duration);
   o.connect(g);g.connect(this.bus);o.start(n);o.stop(n+duration+.025);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  event(e,state){
   if(!this.enabled||!this.active)return;
   switch(e.type){
    case 'boost':this.tone(54,145,.11,.31,'triangle');this.tone(255,e.corner?700:530,.045,.38,'sine',.025);break;
    case 'rail-enter':this.tone(420,590,.042,.18);this.tone(630,760,.026,.22,'sine',.07);break;
    case 'wall-enter':this.tone(140,280,.05,.23,'triangle');this.tone(450,625,.026,.25);break;
    case 'rail-exit':case 'wall-exit':if(e.pop){this.tone(115,310,.09,.27,'triangle');this.tone(480,720,.026,.29);}else this.tone(220,116,.036,.18);break;
    case 'flip':this.tone(220,350,.022,.15);break;
    case 'air-burst':this.tone(260,620,.05,.22,'triangle');this.tone(720,960,.024,.26,'sine',.03);break;
    case 'moonloop':this.tone(300,760,.06,.42,'triangle');this.tone(520,1080,.03,.5,'sine',.08);break;
    case 'grab':this.tone(390,300,.018,.12);break;
    case 'overhead':this.tone(320,680,.037,.32);this.tone(480,960,.018,.40,'sine',.14);break;
    case 'trick-buff':this.tone(392,392,.068,.53);this.tone(588,588,.044,.65,'sine',.065);this.tone(784,784,.034,.76,'sine',.13);this.tone(1176,1176,.015,.75,'sine',.19);break;
    case 'spin-enter':this.tone(180,420,.047,.48,'triangle');this.tone(475,890,.026,.5);break;
    case 'spin-lock':this.tone(660,660,.042,.31);this.tone(990,990,.028,.46,'sine',.06);break;
    case 'spin-exit':if(e.clean)this.tone(e.degrees===180?330:440,660,.034,.32);break;
    case 'spin-buffer':this.tone(520,700,.025,.14,'sine');break;
    case 'latch-spin':this.tone(300,760,.048,.20,'triangle');this.tone(640,1040,.026,.24,'sine',.035);break;
    case 'latch-spin-exit':if(e.clean)this.tone(e.degrees===180?420:540,840,.03,.22);break;
    case 'flow-link':this.tone(440+Math.min(5,e.count)*55,660+Math.min(5,e.count)*55,.032,.42);break;
    case 'luxury-enter':this.tone(330,660,.055,.46,'triangle');this.tone(495,990,.032,.55,'sine',.07);this.tone(660,1320,.02,.65,'sine',.14);break;
    case 'luxury-exit':this.tone(330,220,.04,.22,'sine');break;
    case 'slide-enter':this.tone(165,285,.05,.25,'triangle');this.tone(355,510,.032,.38);break;
    case 'countersteer':this.tone(510,330,.035,.28);break;
    case 'slide-exit':this.tone(330,495,.025,.22);break;
    case 'reverse-engage':this.tone(135,90,.045,.18,'triangle');break;
    case 'reverse-double':this.tone(210,110,.055,.20,'triangle');this.tone(105,210,.04,.24,'sawtooth',.04);break;
    case 'carve-enter':this.tone(420,250,.045,.22,'triangle');this.tone(180,300,.03,.26,'sine');break;
    case 'brake-engage':this.tone(170,90,.055,.16,'triangle');break;
    case 'flip-grab':this.tone(250,520,.035,.22,'triangle');this.tone(540,880,.022,.26,'sine',.04);break;
    case 'maneuver':if(e.codes&&(e.codes.includes('1')||e.codes.includes('6')))this.tone(310,760,.04,.3);else this.tone(360,620,.036,.22,'triangle');break;
    case 'fusion':this.tone(392,784,.05,.32);this.tone(587,1175,.03,.36,'sine',.05);this.tone(784,1568,.018,.4,'sine',.1);break;
    case 'retro-enter':this.tone(520,220,.05,.28,'triangle');this.tone(760,360,.028,.32,'sine',.03);break;
    case 'flex-enter':this.tone(620,420,.05,.3,'sine');break;
    case 'flex-exit':if(e.clean){this.tone(660,1320,.05,.36,'sine');this.tone(990,1980,.024,.4,'sine',.07);}break;
    case 'flex-fall':this.tone(180,60,.16,.4,'sawtooth');this.tone(90,44,.12,.34,'triangle',.05);break;
    case 'get-up':this.tone(330,520,.04,.16,'triangle');break;
    case 'rim-cartwheel-enter':this.tone(170,560,.055,.34,'triangle');this.tone(700,1320,.026,.42,'sine',.05);break;
    case 'rim-cartwheel-exit':if(e.clean){this.tone(620,880,.04,.3);this.tone(930,1240,.022,.34,'sine',.06);}break;
    case 'trick-denied':this.tone(200,140,.03,.12,'square');break;
    case 'landing':
      this.tone(e.clean?85:128,39,Math.min(.13,.035+(e.impact||0)*.006),.20,'triangle');
      if(e.grade==='PERFECT'||e.grade==='PRECISION'){this.tone(440,440,.033,.38);this.tone(660,660,.025,.43,'sine',.075);this.tone(880,880,.015,.48,'sine',.14);}
      break;
    case 'shortcut':this.tone(440,660,.028,.30);this.tone(660,880,.018,.35,'sine',.12);break;
   }
  }
 }
 return {Engine,mixFor,UFO_SRC,loopEndFor,ECHO_RIFF,ECHO_LOOP,ECHO_LEVEL};
});
