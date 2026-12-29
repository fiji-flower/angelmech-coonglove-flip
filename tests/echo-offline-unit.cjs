/* Native file:// radio transport, using an HTMLAudioElement-shaped test double.
   All files probed independently with ffprobe in the delivery QA. */
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const dir=path.resolve(__dirname,"..");
let hidden=false,timer,now=0,deny=false,media=[],events={};
const param=(value=0)=>({value,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},cancelScheduledValues(){}});
const node=()=>({gain:param(1),frequency:param(440),Q:param(),connect(){},disconnect(){},start(){},stop(){}});
const ctx={state:"running",sampleRate:8000,get currentTime(){return now},createGain:node,createBiquadFilter:node,createOscillator:node,createBufferSource:node,createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)}},decodeAudioData(a,ok){ok({duration:12})}};
global.window=global;global.location={protocol:"file:"};
global.document={get hidden(){return hidden},addEventListener(n,fn){events[n]=fn}};
global.addEventListener=(n,fn)=>events[n]=fn;global.setInterval=fn=>{timer=fn;return 1};
const read=[];
global.TuesdayLocalAudio={isFile:()=>true,read:async p=>{read.push(p);return new ArrayBuffer(64)}};
class TestAudio {
 constructor(){this.paused=true;this.readyState=4;this.volume=1;this.currentTime=0;this.src="";media.push(this)}
 play(){if(deny){const e=new Error("User gesture required");e.name="NotAllowedError";return Promise.reject(e)}
  assert(fs.existsSync(path.join(dir,this.src)),this.src+" is bundled");this.paused=false;this.onplaying?.();return Promise.resolve()}
 pause(){this.paused=true;this.onpause?.()}
 removeAttribute(n){if(n==="src")this.src=""}load(){}
}
global.Audio=TestAudio;
vm.runInThisContext(fs.readFileSync(path.join(dir,"coastal-symphony.js"),"utf8"));
const C=TuesdayCoastal,flush=()=>new Promise(r=>setImmediate(r)),frame=()=>{now+=.12;timer()};
const state={room:"freeride",mobility:{station:"echoddt"}};
(async()=>{
 C.attach(ctx,node());C.setLevels(.8,.6,.30);C.setEnabled(true);
 C.setListener(state);await flush();frame();assert(C.debug().echoNative);assert(C.debug().echoPlaying);
 const before=new Set();for(let q=0;q<10;q++){
   const d=C.debug();assert(d.echoMediaPath.endsWith(".mp3")&&d.echoPlaying&&d.echoMediaVolume>0);
   assert(!before.has(d.echoMediaPath),"shuffle duplicated a track");before.add(d.echoMediaPath);
   const a=media.at(-1);a.onended();await flush();
 }
 assert.equal(before.size,10);assert.equal(media.filter(a=>!a.paused).length,1);
 assert(!read.some(p=>p.includes("/echo-ddt/")),"no missing JS archive read");
 const cur=media.at(-1);C.setLevels(.4,.6,.30);assert(Math.abs(cur.volume-C.ECHO_TRACKS[C.debug().echoIndex].gain*.4*5.7*.3)<.001);
 C.setListener({...state,room:"coonglove",cgSurface:"residence"});assert(cur.paused);
 for(let i=0;i<65;i++)frame();let home=C.debug();assert(home.musicGains[3]>.70&&home.surfGains[3]>.85,"offshore harp/surf restore indoors");assert(home.skateGain===0);assert(home.musicBus>0&&home.envBus>0);
 C.setListener({...state,room:"coonglove",cgSurface:"balcony"});for(let i=0;i<30;i++)frame();let bal=C.debug();assert(bal.surfGains[3]>home.surfGains[3]+.4&&bal.surfCutoff>2000);
 C.setListener(state);await flush();assert(!cur.paused);
 for(let i=0;i<65;i++)frame();assert(C.debug().homeMix<.01&&C.debug().skateGain>0);
 C.setListener({...state,room:"coonglove",cgSurface:"ground",mobility:{station:"aquarium"}});for(let i=0;i<65;i++)frame();assert(C.debug().musicGains[3]>.70&&C.debug().surfGains[3]>.85);assert(media.every(a=>a.paused));
 C.setListener(state);await flush();assert(C.debug().echoPlaying);
 const nextMedia=media.at(-1);

 hidden=true;events.visibilitychange();assert(nextMedia.paused);hidden=false;events.visibilitychange();await flush();assert(!nextMedia.paused);
 C.setEnabled(false);assert(nextMedia.paused);C.setEnabled(true);await flush();assert(!nextMedia.paused);
 const bad=C.debug().echoIndex;nextMedia.error={message:"bad file"};nextMedia.onerror();frame();await flush();assert(C.debug().echoBad.includes(bad));assert(C.debug().echoPlaying);
 C.setListener({...state,mobility:{station:"aquarium"}});assert(media.every(a=>a.paused));
 deny=true;C.setListener(state);await flush();assert(!C.debug().echoPlaying&&C.debug().echoBad.length===0);assert(C.debug().echoError.includes("Tap"));
 deny=false;events.pointerdown();await flush();assert(C.debug().echoPlaying);
 C.setListener({...state,room:"title"});assert(media.every(a=>a.paused));
 console.log("PASS: direct local MP3 transport, all 10 shuffle, no archive, gain, park-only output, mute, hidden, bad-file skip, station switch, blocked autoplay retry.");
})().catch(e=>{console.error(e);process.exit(1)});
