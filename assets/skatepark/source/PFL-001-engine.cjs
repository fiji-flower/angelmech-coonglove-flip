/** Pirate Frequency Laboratory 001 · original sample-free music synthesis. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PirateFrequency=api;})(globalThis,function(){
'use strict';
const SR=32000,TAU=2*Math.PI,BARS=8,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hz=n=>440*2**((n-69)/12),db=g=>g<=0?-Infinity:20*Math.log10(g);
const CHANNELS=[
 {id:'drums',name:'Break machinery',detail:'Kick · snare · metal hats',color:'#f3a1ca',level:84,tone:95},
 {id:'bass',name:'Rubber bass',detail:'Submerged analog funk',color:'#d5db8c',level:77,tone:83},
 {id:'keys',name:'Neon Rhodes',detail:'Jazz electric piano',color:'#8af0d3',level:69,tone:92},
 {id:'chops',name:'Chrome skank',detail:'Clipped string strums',color:'#f7c08f',level:60,tone:91},
 {id:'glass',name:'Aquarium glass',detail:'Shimmering melodic droplets',color:'#bfa8f7',level:57,tone:100},
 {id:'radio',name:'Pirate signal',detail:'Synthetic scratch & vox',color:'#8cc1fb',level:46,tone:90}
];
const GROOVES={
 aquarium:{name:'Aquarium break',bpm:116,swing:57,pattern:{kick:[1,0,0,1,0,0,0,1,1,0,1,0,0,0,1,0],snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],hat:[1,0,1,1,1,0,1,0,1,0,1,1,1,0,1,1]}},
 roller:{name:'Glass roller',bpm:120,swing:54,pattern:{kick:[1,0,0,0,1,0,0,1,1,0,0,0,1,0,1,0],snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],hat:[0,0,1,0,0,0,1,1,0,0,1,0,0,0,1,1]}},
 backwater:{name:'Backwater pocket',bpm:104,swing:62,pattern:{kick:[1,0,0,0,0,0,1,0,1,0,0,1,0,0,0,1],snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],hat:[1,0,1,0,0,1,1,0,1,1,1,0,0,0,1,0]}}
};
const copy=o=>JSON.parse(JSON.stringify(o));
function defaults(){return {schema:'PFL-001',groove:'aquarium',bpm:GROOVES.aquarium.bpm,swing:GROOVES.aquarium.swing,pattern:copy(GROOVES.aquarium.pattern),master:88,channels:Object.fromEntries(CHANNELS.map(c=>[c.id,{level:c.level,tone:c.tone,mute:false,solo:false}]))};}
function normalize(raw){
 const d=defaults(),n=Number;raw=raw||{};
 const number=(v,f,a,b)=>Number.isFinite(n(v))&&v!==null&&v!==''?clamp(Math.round(n(v)),a,b):f;
 d.groove=Object.hasOwn(GROOVES,raw.groove)?raw.groove:d.groove;
 d.bpm=number(raw.bpm,d.bpm,92,138);d.swing=number(raw.swing,d.swing,50,68);d.master=number(raw.master,d.master,0,100);
 for(const k of ['kick','snare','hat'])if(Array.isArray(raw.pattern?.[k])&&raw.pattern[k].length===16)d.pattern[k]=raw.pattern[k].map(v=>v===1||v===true?1:0);
 for(const c of CHANNELS){let v=raw.channels?.[c.id]||{};d.channels[c.id]={level:number(v.level,c.level,0,100),tone:number(v.tone,c.tone,0,100),mute:v.mute===true,solo:v.solo===true};}
 return d;
}
function rng(seed){let s=seed>>>0;return ()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296*2-1;};}
function stereo(len){return [new Float32Array(len),new Float32Array(len)];}
function plate(dst,src,at,gain=1,pan=0){
 const len=dst[0].length,L=Math.cos((pan+1)*Math.PI/4)*gain,R=Math.sin((pan+1)*Math.PI/4)*gain;
 let base=Math.round(at*SR);for(let j=0;j<src.length;j++){let i=(base+j)%len;dst[0][i]+=src[j]*L;dst[1][i]+=src[j]*R;}
}
function sample(duration,fn){const a=new Float32Array(Math.round(SR*duration));for(let i=0;i<a.length;i++){let t=i/SR;a[i]=fn(t,i)*Math.min(1,(a.length-i)/64);}return a;}
const noteCache=new Map();function cached(k,fn){if(!noteCache.has(k))noteCache.set(k,fn());return noteCache.get(k);}
function kick(){return cached('kick',()=>{let phase=0,r=rng(104);return sample(.29,t=>{phase+=TAU*(48+111*Math.exp(-t*43))/SR;return (.81*Math.sin(phase)*Math.exp(-t*12)+.12*r()*Math.exp(-t*105))*Math.min(1,t/.0015);});});}
function snare(){return cached('snare',()=>{let r=rng(1212),low=0,mid=0;return sample(.30,t=>{let v=r();low+=.11*(v-low);mid+=.45*(v-mid);let clap=Math.exp(-Math.max(0,t-.012)*43)*(t>.012?1:0)+.48*Math.exp(-Math.max(0,t-.029)*48)*(t>.029?1:0);return (.51*(mid-low)*Math.exp(-t*15)+.27*(v-low)*clap+.26*Math.sin(TAU*(184*t+2*(1-Math.exp(-t*34))/34))*Math.exp(-t*25))*Math.min(1,t/.001);});});}
function hat(open=false){return cached('hat'+open,()=>{let r=rng(771),lo=0,prev=0;return sample(open?.23:.085,t=>{let w=r();lo+=.18*(w-lo);let diff=(w-lo)*.75+(w-prev)*.25;prev=w;let metal=[4093,5691,7013,8197].reduce((a,f)=>a+Math.sin(TAU*f*t+Math.sin(TAU*311*t)),0)*.09;return (diff*.51+metal)*Math.exp(-t*(open?17:53))*Math.min(1,t/.001);});});}
function bass(midi,duration,accent){
 const f=hz(midi),key='b'+midi+'/'+Math.round(duration*1000)+'/'+accent;
 return cached(key,()=>{let phase=0;return sample(duration+.09,t=>{let bend=1+.018*Math.exp(-t*45);phase+=TAU*f*bend/SR;let bright=(.5+.5*accent)*Math.exp(-t*10);let wave=.68*Math.sin(phase)+.26*Math.sin(phase*2)+bright*(.23*Math.sin(phase*3)+.145*Math.sin(phase*4)+.07*Math.sin(phase*5));let env=Math.min(1,t/.005)*Math.exp(-t*1.3)*Math.exp(-Math.max(0,t-duration)*36);return Math.tanh(1.25*wave)*env*.76;});});
}
function ep(midi,duration){
 const f=hz(midi),key='ep'+midi+'/'+Math.round(duration*1000);
 return cached(key,()=>sample(duration+.25,t=>{let env=Math.min(1,t/.005)*Math.exp(-t*2.4)*Math.exp(-Math.max(0,t-duration)*18);let phase=TAU*f*t;return (.73*Math.sin(phase+(.85*Math.exp(-t*5)+.15)*Math.sin(phase*2.002))+.23*Math.sin(phase*2.999)*Math.exp(-t*6)+.09*Math.sin(phase*7.02)*Math.exp(-t*31))*env*.35;}));
}
function pluck(midi,duration){
 const f=hz(midi),key='ch'+midi+'/'+Math.round(duration*1000);
 return cached(key,()=>sample(duration+.08,t=>{let p=TAU*f*t,env=Math.min(1,t/.002)*Math.exp(-t*13)*Math.exp(-Math.max(0,t-duration)*48);return (.55*Math.sin(p+1.05*Math.exp(-t*30)*Math.sin(p*2))+.26*Math.sin(p*2)+.12*Math.sin(p*3.01))*env*.3;}));
}
function glass(midi){const f=hz(midi);return cached('gl'+midi,()=>sample(1.15,t=>{let p=TAU*f*t;return (.67*Math.sin(p)+.23*Math.sin(p*2.005)*Math.exp(-t*1.6)+.10*Math.sin(p*3.01)*Math.exp(-t*4)+.035*Math.sin(p*6.98)*Math.exp(-t*10))*Math.min(1,t/.012)*Math.exp(-t*3.1)*.42;}));}
function radio(mode){return cached('radio'+mode,()=>{let r=rng(329+mode),phase=0,mid=0,high=0;return sample(.32,t=>{let f=mode===0?110+590*Math.sin(Math.PI*Math.min(1,t/.27))**2:325+280*Math.sin(t*TAU*4)-120*t;phase+=TAU*f/SR;let white=r();mid+=.18*(white-mid);high+=.48*(white-high);let env=Math.sin(Math.PI*Math.min(1,t/.32))**1.5;let form=.47*Math.sin(phase+2.4*Math.sin(phase*2.8))+.23*Math.sin(phase*3.04)+(high-mid)*.3;let gate=mode===0?(.45+.55*Math.abs(Math.sin(TAU*t*9))):1;return form*env*gate*.46;});});}
const CHORDS=[
 {name:'Dm9',bass:[38,45,48,50,41,45,48,37],keys:[53,57,60,64],chop:[65,69,72],mel:[74,77,81,79]},
 {name:'G13',bass:[43,50,53,55,47,52,53,47],keys:[53,57,59,64],chop:[65,69,71],mel:[71,74,76,81]},
 {name:'Cmaj9',bass:[36,43,47,48,40,43,47,47],keys:[52,55,59,62],chop:[64,67,71],mel:[76,74,71,79]},
 {name:'A7♯5',bass:[33,40,43,45,37,41,43,37],keys:[53,55,61,67],chop:[65,67,73],mel:[73,77,79,81]}
];
function chordFor(bar){return CHORDS[Math.floor(bar/2)%4];}
function render(raw){
 const s=normalize(raw),beat=60/s.bpm,barTime=beat*4,L=Math.round(SR*barTime*BARS),stems=Object.fromEntries(CHANNELS.map(c=>[c.id,stereo(L)]));
 // Keep drum and note sample cache scoped to a render: speed without memory growth.
 noteCache.clear();
 const stepTime=(bar,step)=>bar*barTime+beat*(Math.floor(step/2)*.5+(step%2?s.swing/100*.5:0));
 const patterns=[[[0,0,2.5],[3,1,1.05],[6,2,1.5],[8,0,2.2],[11,4,1.05],[13,5,.9],[15,7,.8]],[[0,0,2.3],[3,1,.95],[5,3,1.3],[8,4,1.8],[10,1,.75],[12,2,1.45],[15,7,.75]]];
 for(let b=0;b<BARS;b++){
  const chord=chordFor(b),odd=b%2,dr=stems.drums,pk=stems.keys,cp=stems.chops;
  for(let k=0;k<16;k++){
   const t=stepTime(b,k);
   if(s.pattern.kick[k])plate(dr,kick(),t,k===0?.86:.65,0);
   if(s.pattern.snare[k])plate(dr,snare(),t,k===4?1.14:1.18,.035);
   if(s.pattern.hat[k])plate(dr,hat(k===6||k===14),t,k%4===2?.43:k%2?.24:.36,k%4===2?.24:-.26);
  }
  if(s.pattern.snare.some(Boolean)&&odd){if(!s.pattern.snare[10])plate(dr,snare(),stepTime(b,10),.19,-.08);if(b%4===3&&!s.pattern.snare[15])plate(dr,snare(),stepTime(b,15),.25,.12);}
  for(const [k,n,d] of patterns[odd]){const t=stepTime(b,k),duration=d*beat/4;plate(stems.bass,bass(chord.bass[n],duration,k===0?1:.55),t,k===0?.82:.67,0);}
  // Rhodes voice-leading and chord stabs, with little offbeat delays.
  const stabs=odd?[[1,1.8],[6,1.8],[10,3.2],[14,1.2]]:[[0,3.5],[5,1.55],[9,2.2],[13,1.5]];
  for(const [k,d] of stabs)chord.keys.forEach((m,j)=>{const a=ep(m,d*beat/4),t=stepTime(b,k)+j*.004,pan=(j-1.5)*.24,gain=k===0?.50:.42;plate(pk,a,t,gain,pan);plate(pk,a,t+beat*.75,gain*.11,-pan);});
  for(const k of (odd?[2,6,9,14]:[2,4,7,10,14]))chord.chop.forEach((m,j)=>{const a=pluck(m,beat*.17);plate(cp,a,stepTime(b,k)+j*.007,k===2?.68:.55,(j-1)*.20-.2);});
  if(odd){for(const [k,n] of [[2,0],[5,1],[11,2],[14,3]]){const a=glass(chord.mel[n]),t=stepTime(b,k),pan=n%2?.46:-.37;plate(stems.glass,a,t,.68,pan);plate(stems.glass,a,t+beat*.75,.21,-pan);plate(stems.glass,a,t+beat*1.5,.10,pan);}}
  else{const a=glass(chord.mel[2]+12);plate(stems.glass,a,stepTime(b,11),.37,.3);}
  if(odd){const a=radio(b%4===3?1:0);plate(stems.radio,a,stepTime(b,7),.86,-.15);plate(stems.radio,a,stepTime(b,15),.40,.35);}if(b===0||b===4)plate(stems.radio,radio(0),stepTime(b,14),.72,.42);
 }
 // One fixed soft peak ceiling per stem keeps mix presets musical without flattening
 // relative accents. Cyclic tails are wrapped into the loop, avoiding truncation.
 noteCache.clear();
 for(const c of CHANNELS){let peak=0;for(const a of stems[c.id])for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]));const lim=c.id==='drums'?.94: .88;const gain=peak>lim?lim/peak:1;if(gain<1)for(const a of stems[c.id])for(let i=0;i<a.length;i++)a[i]*=gain;}
 return {sampleRate:SR,length:L,duration:L/SR,stems,settings:s,chords:CHORDS.map(c=>c.name)};
}
function limit(x){const sign=Math.sign(x),v=Math.abs(x);return sign*(v<=.8?v:.8+.19*(1-Math.exp(-(v-.8)/.19)));}
function effective(s,id){let c=s.channels[id],solo=Object.values(s.channels).some(v=>v.solo);return c.mute||solo&&!c.solo?0:c.level/100;}
function toneHz(v){return 280*2**(v/100*5.8);}
function mix(data,raw,only=null){
 const s=normalize(raw),out=stereo(data.length),sr=data.sampleRate;
 for(const c of CHANNELS){if(only&&c.id!==only)continue;let gain=only?s.channels[c.id].level/100:effective(s,c.id),freq=Math.min(sr*.45,toneHz(s.channels[c.id].tone)),w=TAU*freq/sr,alpha=Math.sin(w)/(2*Math.SQRT1_2),cos=Math.cos(w),a0=1+alpha,b0=(1-cos)/2/a0,b1=(1-cos)/a0,b2=b0,a1=-2*cos/a0,a2=(1-alpha)/a0; if(!gain)continue;
  for(let j=0;j<2;j++){const src=data.stems[c.id][j],dst=out[j];let x1=0,x2=0,y1=0,y2=0; // Warm up on loop tail to preserve the seam.
   for(let i=-512;i<src.length;i++){const x=src[(i+src.length)%src.length],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;if(i>=0)dst[i]+=y*gain;}
  }
 }
 // Common safety headroom in studio/playback/export; never alter relative track mix.
 const master=s.master/100*1.13;for(const a of out)for(let i=0;i<a.length;i++)a[i]=limit(a[i]*master);
 return out;
}
function wav(stereo,sr=SR){
 const n=stereo[0].length,ab=new ArrayBuffer(44+n*4),v=new DataView(ab);
 function str(i,s){for(let j=0;j<s.length;j++)v.setUint8(i+j,s.charCodeAt(j));}
 str(0,'RIFF');v.setUint32(4,36+n*4,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*4,true);
 for(let i=0;i<n;i++)for(let j=0;j<2;j++)v.setInt16(44+i*4+j*2,Math.round(clamp(stereo[j][i],-1,1)*32767),true);
 return ab;
}
return {CHANNELS,GROOVES,CHORDS,BARS,SR,defaults,normalize,render,mix,wav,effective,toneHz,limit,clamp};
});
