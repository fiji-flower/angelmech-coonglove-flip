/* CG–AUD01. A deck shared by the residence and the portable listening edition. */
window.LanceDeck=(()=>{
 const tapes=[
 ["Window Seat","#a6e5d4","I left the window open on the second side. You can hear the whole cove from your pillow.",
  ["The Coastal Symphony","bedroom/stereo/music",.78],["Black Sand Cove · Surf","bedroom/surf",1]],
 ["After Closing","#f6b4d1","Reverb played this twice while I was looking for my keys. The second time I knew they were in my pocket.",
  ["Unfamiliar Nostalgia","bedroom/stereo/unfamiliar-nostalgia",.95],["The Aquarium After Dark","skatepark/the-aquarium-after-dark",.72]],
 ["The Long Way Home","#bcb5fa","You said one more lap. I put the longest one on the back.",
  ["Thorn Theory · Intercept","skatepark/thorn-theory-sugarbyte-intercept",.42],["Illegal Frequencies","skatepark/illegal-frequencies-sugarbyte-arrangement",.4]]
 ];
 const fmt=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
 const clamp=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
 // Default stereo loudness: slightly above the old .75 so the deck holds its
 // own against the residence sound effects.
 const DEFAULT_VOLUME=.9;
 function create({audio=new Audio(),save=()=>{},duck=()=>{},src=k=>"assets/"+k+".mp3"}={}){
  let id=0,side=0,loaded=false,phase="",pos=Array(6).fill(0),vol=DEFAULT_VOLUME,level=1,focus=1,focusTarget=1,focusFrame=0,playing=false,error="",root,timer,tick,token=0,session=0;
  const track=()=>tapes[id][3+side],slot=()=>id*2+side;
  function volume(){audio.volume=clamp(level*vol*track()[2],1)*focus}
  function record(){if(loaded&&audio.readyState>0&&!audio.ended)pos[slot()]=audio.currentTime}
  function snapshot(){record();return {id,side,loaded,vol,pos:pos.slice()}}
  function show(){if(root?.isConnected)draw()}
  function running(v){playing=v;duck(v);show()}
  function pause(){token++;audio.pause();record();running(false)}
  function load(){
    const key=++session;error="";const start=pos[slot()];
    audio.onloadedmetadata=()=>{if(key!==session)return;audio.currentTime=Math.min(start,Math.max(0,audio.duration-.05));show()};
    audio.onerror=()=>{if(key!==session)return;error="Tape unavailable. Eject and check the audio files.";running(false)};
    audio.onended=()=>{if(key!==session)return;pos[slot()]=0;error="End of side · Flip or play again";running(false);save()};
    audio.src=src(track()[1]);volume();audio.load();
  }
  function clear(){session++;audio.onerror=audio.onloadedmetadata=audio.onended=null;audio.removeAttribute("src");audio.load()}
  function restore(v={}){
    clearTimeout(timer);pause();clear();phase="";error="";id=[0,1,2].includes(v.id)?v.id:0;side=v.side===1?1:0;
    pos=Array.from({length:6},(_,i)=>clamp(v.pos?.[i],3600));vol=Number.isFinite(v.vol)?clamp(v.vol,1):DEFAULT_VOLUME;
    loaded=v.loaded===true;if(loaded)load();show()
  }
  function transition(name,done){
    phase=name;show();timer=setTimeout(()=>{done();phase="";show();save()},globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches?1:700)
  }
  function act(k,arg){
    if(phase)return;
    error="";
    if(k==="pick"&&!loaded&&[0,1,2].includes(arg)){id=arg;side=0}
    else if(k==="insert"&&!loaded){transition("insert",()=>{loaded=true;load()});return}
    else if(k==="eject"&&loaded){pause();transition("eject",()=>{loaded=false;clear()});return}
    else if(k==="flip"){pause();transition("flip",()=>{side=1-side;if(loaded)load()});return}
    else if(!loaded)return;
    else if(k==="play"){
      if(playing){pause()}else{
        if(!level||!vol){error="Raise the volume and enable game sound to listen.";show();return}
        if(audio.ended)audio.currentTime=0;
        const n=++token;
        audio.play().then(()=>{if(n===token){running(true);save()}}).catch(()=>{if(n===token){error="Playback stopped. Try Play again.";running(false)}});
      }
    }else if(k==="stop"){pause();audio.currentTime=0;pos[slot()]=0}
    else if(k==="seek"&&audio.readyState>0){audio.currentTime=clamp(arg,audio.duration);pos[slot()]=audio.currentTime}
    show();save()
  }
  function mount(host){
    unmount();root=document.createElement("section");root.className="aud01";host.append(root);
    root.innerHTML=`<div class="aud-machine"><div class="aud-line"><span>COONGLOVE & GLASS</span><strong>STEREO  /  01</strong></div>
    <div class="aud-face"><div class="aud-speaker"></div><div class="aud-bay"><div class="aud-mouth">EMPTY</div>
    <button class="aud-tape" aria-label="Insert selected cassette"><span></span><b></b><i></i><i></i></button></div><div class="aud-speaker"></div></div>
    <div class="aud-lcd"><div><strong></strong><small role="status"></small></div><time></time></div>
    <input class="aud-position" type="range" min="0" max="1" step=".1" value="0" aria-label="Tape position">
    <div class="aud-keys">${[["insert","↓ Insert"],["play","▶ Play"],["stop","■ Stop"],["flip","↻ Flip"],["eject","⏏ Eject"]].map(([k,label])=>'<button data-key="'+k+'">'+label+'</button>').join("")}</div>
    <label>Volume <input class="aud-vol" aria-label="Stereo volume" type="range" min="0" max="100"></label></div>
    <div class="aud-library"><h3>Lance’s cassettes</h3>${tapes.map(([name,c,n,a,b],i)=>`<button data-id="${i}" style="--shell:${c}"><b>${name}</b><small>A　${a[0]}<br>B　${b[0]}</small></button>`).join("")}<p></p></div>`;
    const q=s=>root.querySelector(s);
    root.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.id!=null)act("pick",+b.dataset.id);else act(b.dataset.key||"insert")};
    q(".aud-vol").value=Math.round(vol*100);q(".aud-vol").oninput=e=>{vol=+e.target.value/100;volume();save()};
    q(".aud-position").oninput=e=>act("seek",+e.target.value);
    draw();tick=setInterval(show,250)
  }
  function draw(){
    const q=s=>root.querySelector(s),t=tapes[id],busy=!!phase;
    root.style.setProperty("--tape",t[1]);root.dataset.state=phase||(loaded?"loaded":"ready");root.dataset.playing=playing;
    q(".aud-tape span").textContent=t[0];q(".aud-tape b").textContent=side?"B":"A";q(".aud-tape").disabled=busy||loaded;
    q(".aud-library p").textContent="“"+t[2]+"”  — Lance";
    q(".aud-lcd strong").textContent=(side?"B":"A")+"   "+track()[0];
    q(".aud-lcd small").textContent=error||({insert:"Loading cassette…",flip:"Turning tape…",eject:"Ejecting…"}[phase])||(playing?"Playing":loaded?"Tape in deck · Play or eject":"Choose a tape and insert it");
    const duration=loaded&&Number.isFinite(audio.duration)?audio.duration:0,now=loaded&&duration?audio.currentTime:pos[slot()];
    q("time").textContent=fmt(now)+" / "+(duration?fmt(duration):"–:––");
    const seek=q(".aud-position");seek.disabled=busy||!duration;seek.max=duration||1;seek.value=now;
    root.querySelectorAll("[data-id]").forEach((b,i)=>{b.disabled=busy||loaded;b.setAttribute("aria-pressed",i===id)});
    root.querySelectorAll("[data-key]").forEach(b=>{const k=b.dataset.key;b.disabled=busy||(k==="insert"?loaded:k!=="flip"&&!loaded);if(k==="play")b.textContent=playing?"Ⅱ Pause":"▶ Play"})
  }
  function unmount(){clearInterval(tick);root?.remove();root=null}
  // Preserve the master/music/proximity product before the per-tape trim.
  // Native media volume is capped at 1 only after applying the deck boost.
  function mix(g){level=clamp(g*1.35,2.3);volume();if(!level&&(!audio.paused||playing))pause()}
  function setFocus(value,seconds=.3){
    focusTarget=clamp(value,1);if(focusFrame)cancelAnimationFrame(focusFrame);focusFrame=0;
    if(Math.abs(focusTarget-focus)<.001||typeof requestAnimationFrame!=="function"||seconds<=0){focus=focusTarget;volume();return;}
    const start=performance.now(),from=focus,ms=seconds*1000;
    const step=now=>{const t=Math.min(1,Math.max(0,(now-start)/ms)),u=t*t*(3-2*t);focus=from+(focusTarget-from)*u;volume();focusFrame=t<1?requestAnimationFrame(step):0;};
    focusFrame=requestAnimationFrame(step);
  }
  return {mount,unmount,act,mix,setFocus,restore,pause,snapshot,get playing(){return playing},get loaded(){return loaded},get phase(){return phase},get id(){return id}};
 }
 return {create,tapes}
})();
