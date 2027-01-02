// RS–AUD01B · One-shot PCM effects routed through the game's existing master bus.
// No timers, loops, network fetches, independent AudioContext, or ambient changes.
window.AngelResonanceAudio = (() => {
  let ctx, master, bus, active=false, level=.70, lastHover=-Infinity, lastSwitch=-Infinity, lastPulse=-Infinity;
  const voices = new Set(), buffers = new Map();
  const signatures=['signal','xeno','astronomy','engineering','archaeology','consciousness'];
  function attach(context, destination) {
    ctx=context; master=destination;
  }
  function gain() {
    if(!ctx||!master)return null;
    if(!bus){bus=ctx.createGain();bus.gain.value=level;bus.connect(master);}
    return bus;
  }
  function setLevel(value) {
    level=Math.max(0,Math.min(1,Number.isFinite(value)?value:.70));
    if(bus)bus.gain.setTargetAtTime(level,ctx.currentTime,.025);
    if(!level)clear();
  }
  function buffer(name) {
    if(buffers.has(name))return buffers.get(name);
    const clip=window.AngelResonanceSamples?.[name];
    if(!clip)return null;
    const raw=atob(clip.pcm), channels=clip.channels, n=raw.length/(2*channels), b=ctx.createBuffer(channels,n,clip.rate);
    for(let ch=0;ch<channels;ch++){const c=b.getChannelData(ch);for(let i=0;i<n;i++){const k=(i*channels+ch)*2;let v=raw.charCodeAt(k)|(raw.charCodeAt(k+1)<<8);c[i]=(v>=32768?v-65536:v)/32768;}}
    buffers.set(name,b);return b;
  }
  function stop(v) {
    if(!voices.has(v))return;
    voices.delete(v);
    const t=ctx.currentTime;
    try{v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.009);v.s.stop(t+.045);}catch{}
  }
  function clear(){for(const v of [...voices])stop(v);}
  function play(name,amount,delay=0,rate=1,pan=0) {
    if(!ctx||ctx.state!=='running'||!level||document.hidden)return;
    const b=buffer(name),dest=gain();if(!b||!dest)return;
    while(voices.size>=4)stop(voices.values().next().value);
    const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner?.();
    s.buffer=b;s.playbackRate.value=rate;g.gain.value=amount;
    s.connect(g);if(p){p.pan.value=pan;g.connect(p);p.connect(dest);}else g.connect(dest);
    const v={s,g};voices.add(v);
    s.onended=()=>{voices.delete(v);s.disconnect();g.disconnect();p?.disconnect();if(!active&&!voices.size&&bus){bus.disconnect();bus=null;}};
    s.start(ctx.currentTime+delay);
  }
  function open(audible=true){clear();active=true;lastHover=lastSwitch=lastPulse=-Infinity;if(audible){play('open',.61);play('signal',.17,.24,1.19,-.42);}}
  function close(audible=true){if(!active)return;active=false;clear();if(audible)play('close',.52);buffers.clear();if(!voices.size&&bus){bus.disconnect();bus=null;}}
  function cue(kind,index=0,locked=false){
    if(!active||!ctx||!Number.isInteger(index)||index<0||index>5)return;
    const t=ctx.currentTime, sig=signatures[index], rate=[1,1.04,.91,.97,.86,1.08][index];
    if(kind==='hover'){if(t-lastHover<.15||t-lastSwitch<.30||t-lastPulse<.30)return;lastHover=t;play('hover',.19,0,rate,index%2?.13:-.13);}
    if(kind==='switch'){
      if(t-lastSwitch<.12)return;lastSwitch=t;clear();
      play('switch',.36,0,rate,-.15);play(sig,locked?.34:.52,.09,1,.16);
      if(locked)play('locked',.30,.25);
    }
    if(kind==='tab')play('hover',.33,0,rate*.89);
    if(kind==='pulse'){
      if(t-lastPulse<.36)return;lastPulse=t;clear();
      play('pulse',.59,0,rate);play(sig,.32,.15,1,.16);
      play(sig,.19,.43,1.26,-.65);play(sig,.13,.78,.79,.65);
    }
    if(kind==='save'){play('save',.51);play('hover',.13,.25,1.45,.36);}
    if(kind==='settings')play('hover',.29,0,.85);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  return {attach,setLevel,open,close,cue,clear,debug:()=>({active,voices:voices.size,cached:buffers.size,level,bus:!!bus})};
})();
