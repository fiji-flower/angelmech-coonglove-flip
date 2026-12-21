/** AngelMech / Pirate Frequency FM — The Aquarium After Dark (AD01)
 * Original sample-free nocturnal arrangement. Run: node render-after-dark.cjs OUTPUT_DIRECTORY
 * The approved Glass Roller patch and original lab engine are unmodified.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=path.resolve(process.argv[2]||__dirname);fs.mkdirSync(output,{recursive:true});
const source=fs.readFileSync(path.join(__dirname,'PFL-001-engine.cjs'),'utf8');
const patch=JSON.parse(fs.readFileSync(path.join(__dirname,'PFL-001-asphalt-aquarium.patch.json'),'utf8'));
const A=require('./PFL-001-engine.cjs');assert.deepEqual(A.normalize(patch),patch);
const expose='return {CHANNELS,GROOVES,CHORDS,BARS,SR,defaults,normalize,render,mix,wav,effective,toneHz,limit,clamp};';
assert(source.includes(expose));
const m={exports:{}};new Function('module','exports',source.replace(expose,'return {CHANNELS,GROOVES,CHORDS,BARS,SR,defaults,normalize,render,mix,wav,effective,toneHz,limit,clamp,stereo,plate,kick,snare,hat,bass,ep,pluck,glass,radio,rng,sample};'))(m,m.exports);const X=m.exports;
const SR=A.SR,TAU=Math.PI*2,beat=60/patch.bpm,bar=4*beat,B=8*bar,barFrames=Math.round(bar*SR),blockFrames=Math.round(B*SR),clamp=A.clamp,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},hz=n=>440*2**((n-69)/12);
const dark=[
 {name:'Dm11',root:38,bass:[38,45,48,50,41,43,48,33],keys:[53,57,60,64],pad:[50,53,57,60,67],chop:[65,69,72],mel:[74,81,79,77,76]},
 {name:'B♭maj9♯11',root:34,bass:[34,41,45,46,38,41,45,35],keys:[53,57,60,64],pad:[46,53,57,62,64],chop:[65,69,74],mel:[76,77,74,69,72]},
 {name:'Gm9',root:43,bass:[43,50,53,55,46,50,53,44],keys:[53,57,58,62],pad:[43,53,58,62,69],chop:[65,70,74],mel:[74,77,81,70,69]},
 {name:'A7♭9',root:33,bass:[33,40,43,45,37,40,46,37],keys:[55,58,61,64],pad:[45,55,58,61,64],chop:[67,70,73],mel:[73,76,70,69,74]}
];
const core=A.CHORDS.map((c,i)=>({...c,root:c.bass[0],pad:[[50,53,57,60,64],[43,53,57,59,64],[48,52,55,59,62],[45,53,55,61,67]][i],mel:[...c.mel,c.mel[0]-5]}));
// Each scene lasts eight bars at the same 120 BPM / 54% swing as the Glass Roller patch.
// New half-time rhythms and altered harmonies are specific to this separate track.
const scenes=[
 {name:'Bioluminescent entrance',progression:'dark',mode:'intro',drums:[0,0,0,0,.18,.28,.35,.42],bass:[0,0,0,.15,.30,.38,.42,.55],keys:1.02,chops:.18,glass:.82,radio:.18,pad:1.12,bubble:.85,water:.94,sub:.38},
 {name:'Low-tide pulse',progression:'dark',mode:'half',drums:[.52,.62,.68,.76,.80,.84,.88,.86],bass:[.68,.76,.82,.88,.94,.94,.98,.92],keys:1.2,chops:.55,glass:.97,radio:.52,pad:.86,bubble:.65,water:.68,sub:.46},
 {name:'Glass Roller, submerged',progression:'core',mode:'reference',drums:.78,bass:.86,keys:.95,chops:.72,glass:1.04,radio:.70,pad:.70,bubble:.42,water:.48,sub:.23},
 {name:'The drowned arcade',progression:'bridge',mode:'break',drums:[0,0,0,0,0,.12,.22,.30],bass:[.12,.12,.18,.20,.24,.28,.32,.35],keys:1.57,chops:.10,glass:1.04,radio:.16,pad:1.18,bubble:1.02,water:.92,sub:.36},
 {name:'Pressure chamber',progression:'dark',mode:'pressure',drums:[.50,.70,.82,.86,.9,.95,.96,.94],bass:[.72,.85,.94,1,1,.98,1,.96],keys:.9,chops:.62,glass:.85,radio:.63,pad:.76,bubble:.52,water:.70,sub:.61},
 {name:'Luminous shoal',progression:'core',mode:'flow',drums:.91,bass:.94,keys:1.03,chops:1.0,glass:1.12,radio:.80,pad:.79,bubble:.70,water:.33,sub:.29},
 {name:'Descent into blue',progression:'bridge',mode:'break',drums:[.25,.12,0,0,0,0,.18,.36],bass:[.28,.20,.16,.15,.20,.26,.32,.55],keys:1.40,chops:.12,glass:1.05,radio:.20,pad:1.23,bubble:1.12,water:1,sub:.31},
 {name:'Midnight coast',progression:'dark',mode:'half2',drums:[.62,.72,.85,.91,.91,.95,.95,.90],bass:[.78,.86,.92,.96,.98,.98,.95,.89],keys:1.05,chops:.67,glass:1.13,radio:.54,pad:.87,bubble:.60,water:.61,sub:.40},
 {name:'Last light beneath the pier',progression:'dark',mode:'outro',drums:[.60,.45,.30,.20,.12,0,0,0],bass:[.66,.50,.35,.23,.14,.08,0,0],keys:[1.1,1.08,1.02,.95,.88,.70,.5,.38],chops:[.35,.34,.25,.18,.1,0,0,0],glass:[1.02,1.04,1,.95,.82,.74,.52,.3],radio:.18,pad:[.97,1,1.03,.98,.88,.76,.60,.36],bubble:[.81,.84,.8,.9,.72,.63,.45,.2],water:1,sub:.32}
];
const bridge=[
 {name:'Fmaj9',root:41,bass:[41,48,52,53,45,48,52,40],keys:[57,60,64,67],pad:[41,53,57,60,64],chop:[69,72,76],mel:[72,76,79,81,77]},
 {name:'Eø7',root:40,bass:[40,46,50,52,43,46,50,44],keys:[52,55,58,62],pad:[40,52,55,58,62],chop:[67,70,74],mel:[74,70,67,76,70]},
 {name:'Am9',root:45,bass:[45,52,55,57,48,52,55,42],keys:[55,59,60,64],pad:[45,52,55,60,64],chop:[67,71,72],mel:[69,72,76,71,79]},
 {name:'G13',root:43,bass:[43,50,53,55,47,52,53,37],keys:[53,57,59,64],pad:[43,53,57,59,64],chop:[65,69,71],mel:[71,74,76,81,69]}
];
const progressions={dark,core,bridge},len=blockFrames*scenes.length,stereo=()=>[new Float32Array(len),new Float32Array(len)];
const dry=stereo(),send=stereo(),pads=stereo(),pearls=stereo(),hydro=stereo(),sub=stereo();
const ref=A.render(patch),refTracks=Object.fromEntries(A.CHANNELS.map(c=>[c.id,A.mix(ref,patch,c.id)]));
const at=(b,k)=>b*bar+beat*(Math.floor(k/2)*.5+(k%2?patch.swing/100*.5:0));
const get=(scene,c,b)=>Array.isArray(scene[c])?scene[c][b]:(scene[c]??1);
function panStamp(dst,src,t,gain,pan){
 const base=Math.round(t*SR),L=Math.cos((pan+1)*Math.PI/4)*gain,R=Math.sin((pan+1)*Math.PI/4)*gain,n=dst[0].length;
 for(let i=0;i<src.length&&base+i<n;i++){if(base+i<0)continue;dst[0][base+i]+=src[i]*L;dst[1][base+i]+=src[i]*R;}
}
// New note sequences using the exact lab voice generators. Each block has cyclic
// tails as in PFL-001; the longer atmospheric layers are scheduled globally.
function musicBlock(scene){
 if(scene.mode==='reference')return refTracks;
 const stems=Object.fromEntries(A.CHANNELS.map(c=>[c.id,X.stereo(blockFrames)])),put=(c,s,t,g,p=0)=>X.plate(stems[c],s,t,g,p),seq=progressions[scene.progression];
 for(let b=0;b<8;b++){
  const c=seq[Math.floor(b/2)],odd=b%2,half=scene.mode==='half'||scene.mode==='half2'||scene.mode==='pressure'||scene.mode==='outro',flow=scene.mode==='flow',quiet=scene.mode==='intro'||scene.mode==='break';
  if(flow){
   for(let k=0;k<16;k++){if(patch.pattern.kick[k])put('drums',X.kick(),at(b,k),k===0?.86:.65);if(patch.pattern.snare[k])put('drums',X.snare(),at(b,k),k===4?1.14:1.18,.03);if(patch.pattern.hat[k])put('drums',X.hat(k===6||k===14),at(b,k),k%4===2?.43:.28,k%4===2?.21:-.23);}
  }else{
   const kicks=quiet?(b>3?[0,10]:[0]):odd?[0,6,10,14]:[0,7,10];
   for(const k of kicks)put('drums',X.kick(),at(b,k),k===0?.87:.58);
   put('drums',X.snare(),at(b,8),quiet?.8:1.02,.04);
   for(const k of (quiet?[6,14]:odd?[2,6,10,13,15]:[2,6,10,14]))put('drums',X.hat(k===14),at(b,k),k===14?.35:.29,k%4===2?.30:-.22);
   if(odd&&!quiet)put('drums',X.snare(),at(b,15),.19,-.10);
   if(scene.mode==='pressure'&&b%4===3){put('drums',X.snare(),at(b,12),.21,.10);put('drums',X.kick(),at(b,15),.4);}
  }
  let pattern=quiet?[[0,0,5.8],[10,4,2.5],[15,7,.55]]:
     flow?odd?[[0,0,2.3],[3,1,.95],[5,3,1.3],[8,4,1.8],[10,1,.75],[12,2,1.45],[15,7,.75]]:[[0,0,2.5],[3,1,1.05],[6,2,1.5],[8,0,2.2],[11,4,1.05],[13,5,.9],[15,7,.8]]:
     odd?[[0,0,3.8],[6,4,1.4],[9,1,2.1],[13,2,1.0],[15,7,.65]]:[[0,0,4.3],[7,1,1.5],[10,3,1.8],[14,4,.9]];
  if(scene.mode==='pressure'&&odd)pattern=[[0,0,3.5],[6,2,1.1],[9,0,2.5],[13,5,1.0],[15,7,.6]];
  for(const [k,n,d] of pattern)put('bass',X.bass(c.bass[n],d*beat/4,k===0?1:.5),at(b,k),k===0?.80:.63);
  const chords=quiet?[[0,6],[9,3.8]]:flow?[[0,3.5],[5,1.55],[9,2.2],[13,1.5]]:odd?[[2,2.5],[7,2.0],[12,2.8]]:[[0,4],[6,1.6],[11,2.5]];
  for(const [k,d] of chords)c.keys.forEach((n,j)=>{put('keys',X.ep(n,d*beat/4),at(b,k)+j*.011,k===0?.52:.41,(j-1.5)*.20);});
  for(const k of (quiet?[6,14]:flow?[2,6,10,13,15]:odd?[4,10,14]:[2,7,12]))c.chop.forEach((n,j)=>put('chops',X.pluck(n,beat*.18),at(b,k)+j*.008,k===2?.57:.45,(j-1)*.23));
  let melody;
  if(scene.mode==='intro')melody=odd?[[3,1],[8,3],[13,2]]:[[2,0],[10,2]];
  else if(scene.mode==='break')melody=odd?[[1,2],[5,1],[10,0],[14,4]]:[[3,0],[8,2],[12,1]];
  else if(scene.mode==='flow')melody=odd?[[1,0],[4,2],[7,1],[11,3],[14,1]]:[[2,0],[7,2],[10,3],[14,4]];
  else if(scene.mode==='half2')melody=odd?[[2,3],[5,1],[9,0],[13,2]]:[[0,0],[6,1],[11,4]];
  else melody=odd?[[3,1],[8,2],[12,3],[15,4]]:[[2,0],[7,2],[13,4]];
  for(const [k,n] of melody){const note=c.mel[n],g=quiet?.62:(flow?.51:.55),p=n%2?.40:-.35;put('glass',X.glass(note),at(b,k),g,p);put('glass',X.glass(note),at(b,k)+beat*.75,g*.16,-p);}
  if(!quiet&&odd){put('radio',X.radio(b%4===3?1:0),at(b,7),.65,-.2);put('radio',X.radio(0),at(b,15),.24,.35);}
 }
 return Object.fromEntries(A.CHANNELS.map(c=>[c.id,A.mix({stems,sampleRate:SR,length:blockFrames},patch,c.id)]));
}
const padCache=new Map(),subCache=new Map(),bubbleCache=new Map();
function padVoice(n){
 if(padCache.has(n))return padCache.get(n);
 const f=hz(n),duration=6.15,a=new Float32Array(Math.round(duration*SR));
 for(let i=0;i<a.length;i++){
  const t=i/SR,attack=smooth(t/.86),release=t<3.75?1:Math.exp(-(t-3.75)/.74),fade=1-smooth((t-5.65)/.5),p=TAU*f*t;
  const drift=.35*Math.sin(TAU*.12*t+n*.7),detune=TAU*f*.0017*t;
  const fundamental=(Math.sin(p+drift)+Math.sin(p+detune*.62-drift)*.83)/1.83;
  const harmonics=.19*Math.sin(p*2.001+.18*Math.sin(TAU*.19*t))+.083*Math.sin(p*3.006+.4*drift)+.036*Math.sin(p*4.001);
  a[i]=(.76*fundamental+harmonics)*attack*release*fade*(.88+.12*Math.sin(TAU*.09*t+n*.11));
 }
 padCache.set(n,a);return a;
}
function subVoice(n){
 if(subCache.has(n))return subCache.get(n);
 const f=hz(n-12),a=new Float32Array(Math.round(2.7*SR));for(let i=0;i<a.length;i++){const t=i/SR,p=TAU*f*t;a[i]=(.87*Math.sin(p)+.13*Math.sin(p*2.003))*smooth(t/.3)*Math.exp(-Math.max(0,t-.78)/.58)*(1-smooth((t-2.35)/.35));}
 subCache.set(n,a);return a;
}
function bubbleVoice(n){
 if(bubbleCache.has(n))return bubbleCache.get(n);
 const f=hz(n),a=new Float32Array(Math.round(.69*SR));let phase=0;
 for(let i=0;i<a.length;i++){const t=i/SR,breath=.82+.18*Math.sin(TAU*5.3*t),pitch=1+.38*Math.exp(-t*15)-.11*t;phase+=TAU*f*pitch/SR;let e=smooth(t/.013)*Math.exp(-t*7.1);a[i]=(.69*Math.sin(phase+1.1*Math.exp(-t*7)*Math.sin(phase*2.779))+.20*Math.sin(phase*1.501)+.085*Math.sin(phase*4.11))*e*breath*(1-smooth((t-.60)/.09));}
 bubbleCache.set(n,a);return a;
}
const sceneReport=[],previous={};
for(let u=0;u<scenes.length;u++){
 const s=scenes[u],tracks=musicBlock(s),index=u*blockFrames,seq=progressions[s.progression],prev=u?scenes[u-1]:null;
 const sends={drums:.055,bass:.035,keys:.48,chops:.28,glass:.76,radio:.23};
 // Crossfade each fader at bar boundaries and filter movement between scenes.
 for(const c of A.CHANNELS.map(c=>c.id)){
  for(let j=0;j<2;j++){
   let low=0,last=0,fix=0;const a=tracks[c][j],target=dry[j],wet=send[j];
   const alpha=1-Math.exp(-TAU*(c==='drums'?390:c==='bass'?230:c==='chops'?740:c==='radio'?1050:1800)/SR);
   for(let i=-800;i<blockFrames;i++){
    const v=a[(i+blockFrames)%blockFrames];low+=alpha*(v-low);if(i<0)continue;
    const b=Math.floor(i/barFrames),pos=i%barFrames,t=smooth(pos/(SR*.080)),g1=get(s,c,b),g0=b?get(s,c,b-1):(prev?get(prev,c,7):0),
      w1=s.water,w0=b?s.water:prev?prev.water:s.water,w=w0+(w1-w0)*t;
    // Preserve the selected crystalline voice; submerge rhythm and lower-register voices.
    const blend=(c==='glass'?.14:c==='keys'?.48:c==='radio'?.42:.77)*w;
    let signal=(v*(1-blend)+low*blend)*(g0+(g1-g0)*t);
    if(i===0)fix=(previous[c]?.[j]||0)-signal;
    if(i<SR*.007)signal+=fix*(1-i/(SR*.007))**2;
    target[index+i]+=signal;wet[index+i]+=signal*sends[c]*(.82+.38*s.water);last=signal;
   }
   if(!previous[c])previous[c]=[0,0];previous[c][j]=last;
  }
 }
 // The new choir, pressure bed, and micro-bubbles are placed on the same 120 BPM grid,
 // with uninterrupted releases between blocks. Pads follow the actual chord voicing.
 for(let b=0;b<8;b+=2){
  const c=seq[b/2],t=u*B+b*bar,pg=get(s,'pad',b),sg=get(s,'sub',b);
  c.pad.forEach((n,j)=>{const amp=pg*(j===0?.105:.077);panStamp(pads,padVoice(n),t+j*.047,amp,[-.17,-.58,.53,-.32,.32][j]);});
  // Lower pressure harmonics are quiet beneath the locked bass and rise in the breaks.
  panStamp(sub,subVoice(c.root),t+.12,.079*sg,0);panStamp(sub,subVoice(c.root),t+bar+.24,.047*sg,0);
 }
 for(let b=0;b<8;b++){
  const c=seq[Math.floor(b/2)],t=u*B+b*bar,g=get(s,'bubble',b),quiet=s.mode==='break'||s.mode==='intro'||s.mode==='outro';
  if(b%2===0||quiet){const n=c.mel[(b+2)%c.mel.length]+12,when=t+beat*(b%2?1.57:2.28);panStamp(pearls,bubbleVoice(n),when,.096*g,b%2?.62:-.62);panStamp(pearls,bubbleVoice(n-12),when+beat*.75,.038*g,b%2?-.47:.47);}
  if(b%4===3||quiet){let n=c.mel[(b+1)%c.mel.length];panStamp(pearls,bubbleVoice(n),t+beat*.68,.064*g,.43);panStamp(pearls,bubbleVoice(n+12),t+beat*3.05,.055*g,-.44);}
 }
 sceneReport.push({name:s.name,startSeconds:u*B,endSeconds:(u+1)*B,startBar:u*8+1,endBar:(u+1)*8,harmony:seq.map(c=>c.name),mode:s.mode,automation:s});
 console.log('Arranged',String(u*B).padStart(3),'s',s.name);
}
// Hydrophone wash: shaped synthetic noise, no imported ocean, harp, or arcade recording.
let r1=X.rng(77521),r2=X.rng(97013),slow=0,mid=0,l=0,rr=0;
for(let i=0;i<len;i++){
 const t=i/SR,u=Math.min(scenes.length-1,Math.floor(i/blockFrames)),s=scenes[u],sc=.55+.45*s.water,white=r1(),other=r2();
 slow+=.005*(white-slow);mid+=.046*(white-mid);l+=.096*(other-l);rr+=.032*((other+white)*.5-rr);
 const swell=(.42+.38*(.5+.5*Math.sin(TAU*t/8.3))+.20*Math.sin(TAU*t/17.7+.4)**2),wash=(slow*.68+(mid-slow)*.26)*swell*sc*.15;
 hydro[0][i]=wash+l*.012*swell*sc;hydro[1][i]=wash+rr*.019*swell*sc;
 for(let j=0;j<2;j++){
  const p=pads[j][i],q=pearls[j][i];
  dry[j][i]+=p+q+hydro[j][i]+sub[j][i];
  send[j][i]+=p*.58+q*.90+hydro[j][i]*.16;
 }
}
// Stereo cathedral reverb: complementary delay times with damped feedback and
// diffusion (separate left/right delay banks), mixed underneath the dry rhythm.
function space(input,j){
 const other=send[1-j],pre=Math.round((j?.041:.031)*SR),delays=(j?[.0317,.0389,.0443,.0521]:[.0293,.0347,.0411,.0479]).map(v=>Math.round(v*SR));
 const combs=delays.map((d,k)=>({buf:new Float32Array(d),i:0,z:0,fb:Math.pow(10,-3*(d/SR)/3.5),damp:.085+k*.012}));
 const all=[.0051,.0113,.0197].map((d,k)=>({buf:new Float32Array(Math.round((d+j*.0007)*SR)),i:0,g:.48-k*.05}));
 const out=new Float32Array(len),echoes=[.375,.75,1.125,1.875].map(t=>Math.round(t*SR));
 for(let i=0;i<len;i++){
  const read=i-pre,src=read>=0?input[read]*.82+other[read]*.18:0;let v=0;
  for(const c of combs){let x=c.buf[c.i];c.z+=c.damp*(x-c.z);c.buf[c.i]=src+c.z*c.fb;if(++c.i>=c.buf.length)c.i=0;v+=x;}
  v*=.25;
  for(const a of all){const d=a.buf[a.i],z=d-a.g*v;a.buf[a.i]=v+a.g*z;if(++a.i>=a.buf.length)a.i=0;v=z;}
  let echo=0;for(let k=0;k<echoes.length;k++){const past=i-echoes[k];if(past>=0)echo+=(k%2?input[past]:other[past])*[.11,.080,.045,.025][k];}
  out[i]=v*.29+echo*.65;
 }
 return out;
}
console.log('Rendering uninterrupted cathedral tail and stereo reflections…');
const wetL=space(send[0],0),wetR=space(send[1],1),mix=stereo();
let peak=0,sum=0,nearClip=0;
for(let j=0;j<2;j++)for(let i=0;i<len;i++){
 const t=i/SR,wet=(j?wetR:wetL)[i],fadeIn=smooth(t/.45),fadeOut=1-smooth((t-(len/SR-4.5))/4.5);
 const value=(dry[j][i]+wet)*fadeIn*fadeOut;
 if(Math.abs(value)>.8)nearClip++;
 const v=A.limit(value);mix[j][i]=v;assert(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v;
}
assert(peak<.99&&peak>.38);assert(Math.sqrt(sum/(len*2))>.055);
const filename='The-Aquarium-After-Dark-AD01.wav';fs.writeFileSync(path.join(output,filename),Buffer.from(A.wav(mix,SR)));
for(let u=0;u<scenes.length;u++){
 let a=0,p=0;const start=u*blockFrames,end=start+blockFrames;for(let j=0;j<2;j++)for(let i=start;i<end;i++){a+=mix[j][i]**2;p=Math.max(p,Math.abs(mix[j][i]));}
 sceneReport[u].rms=Math.sqrt(a/(2*blockFrames));sceneReport[u].peak=p;
 console.log(sceneReport[u].name, 'RMS',sceneReport[u].rms.toFixed(3),'peak',p.toFixed(3));
}
const energy=a=>{let q=0;for(const c of a)for(const x of c)q+=x*x;return Math.sqrt(q/(2*len));};
const report={title:'The Aquarium After Dark',id:'PFL-001-AD01',durationSeconds:len/SR,tempo:patch.bpm,perceivedHalfTime:patch.bpm/2,swing:patch.swing,bars:scenes.length*8,sampleRate:SR,channels:2,bitDepth:16,originalPatch:patch,peak,rms:Math.sqrt(sum/(2*len)),limiterEngagedSamples:nearClip,newTextures:{abyssalChoirRms:energy(pads),nacreBubblesRms:energy(pearls),hydrophoneRms:energy(hydro),pressureBedRms:energy(sub)},reverb:{decaySeconds:3.5,preDelayLeftMs:31,preDelayRightMs:41,echoSeconds:[.375,.75,1.125,1.875]},scenes:sceneReport};
fs.writeFileSync(path.join(output,'After-Dark-Arrangement-Parameters.json'),JSON.stringify(report,null,2)+'\n');
console.log('PASS duration',len/SR,'peak',peak,'RMS',report.rms,'limiter samples',nearClip,'texture RMS',report.newTextures);
