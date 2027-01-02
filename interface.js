/* The DOM owns menus, dialogue and input. The explorer owns walk geometry,
   cameras and collision. Only plain story data goes into the memory card. */
(() => {
  "use strict";
  const E=window.TuesdayExpansion,D=window.TuesdayDisc,Memory=window.TuesdayMemory,S=window.TuesdaySound,Chart=window.TuesdayChart,Mob=window.TuesdayMobility,Reliquary=window.TuesdayReliquary;
  const $=id=>document.getElementById(id),frame=$("frame"),world=$("world"),panel=$("panel"),body=$("panel-body");
  let state=Memory.fresh(),card=Memory.readCard(),prefs=Memory.readPrefs(),inGame=false,explorer=null,soundOn=false,storeFailed=false;
  let transmissionMedia=null;let deckPending=false,deckFocus=false,deckTimer=0,lineFrame=0,quietHold=0;
  let eveningRest=null;let nearby=[],nearIndex=0,speech=null,section="",back=null,closingFocus=null,layer="visible",transition=null;
  let gateHintTimer=0,noteTimer=0,saveTimer=0,mapTimer=0,loadingTimer=0,loaderFrame=0,gameFrame=0,inspection=null,gameAction=null,clawHolo=null,clawDismissed=false,echoHolo=null,echoDismissed=false;
  let clawOpen=false,clawWatch=0,clawPrizes=0,clawWinSeen=false,clawRevealSeen=false,clawWinAt=0,clawSoundWasOn=false,clawAwardSeq=0,clawRevealOpen=false,clawAwarded=false;
  let inventoryTab="carried";
  // The Ghost Claw page ships in this repo under heaven-with-a-coin-slot/. Every host,
  // GitHub Pages included, loads that bundled copy so the arcade overlay matches the game.
  const CLAW_URL="heaven-with-a-coin-slot/index.html";
  // The claw machine sits at the dragon wall; Fiji stands right in front of it.
  const CLAW_AT={x:4.15,z:1.25};
  const CLAW_FRONT={x:2.81,z:2.09,face:Math.atan2(2.81-4.15,2.09-1.25)};
  // Wait this long after the prize reveal closes before the first-win return.
  // A double win (two prizes in one grab) can show a second reveal in that time.
  const CLAW_RETURN_QUIET=1500;
  function clawUrl(){
    return CLAW_URL;
  }
  let clawBridgeState=null;
  window.addEventListener("message",e=>{
    const game=$("claw-game"),d=e.data;
    if(!clawOpen||!game||e.source!==game.contentWindow||!d)return;
    if(d.type==="ghost-claw-exit"){closeClaw(!!clawAwarded);return;}
    if(d.type!=="ghost-claw-state")return;
    clawBridgeState={prizesText:String(d.prizesText||""),reveal:d.reveal===true,name:String(d.name||""),seq:Number(d.revealSeq)||0};
  });
  const reduced=()=>prefs.motion==="still"||(prefs.motion==="system"&&matchMedia("(prefers-reduced-motion: reduce)").matches);
  function el(tag,text,cls){const n=document.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
  function btn(label,fn,cls="option-button"){const b=el("button",label,cls);b.type="button";b.addEventListener("click",fn);return b;}
  function p(text,cls){const n=el("p",text,cls);body.append(n);return n;}
  function actionRow(container=body){const n=el("div",null,"actions");container.append(n);return n;}
  function owns(id){return state.items.includes(id);}
  function has(id){return state.entries.includes(id);}
  const PLUSH_NAMES={mallowbite:"plushMallowbite",dizzi:"plushDizzi",trashangel:"plushTrashAngel",halofang:"plushHaloFang",duck:"plushDuck"};
  function awardPlush(name){
    const key=String(name||"").toLowerCase().replace(/[^a-z]/g,""),id=PLUSH_NAMES[key];
    if(!id||!D.plushies?.[id])return false;
    const copies=state.items.filter(k=>k===id).length+1;
    const first=E.firstPlush(state);
    state.items.push(id);state.firstPlushId=state.firstPlushId||first||id;clawAwarded=true;Reliquary?.recordAcquired(state,id,"Won from the Ghost Claw machine · Sticky Ghosts Arcade");save();S.chime?.();
    toast(copies>1?("Plushie won · "+D.plushies[id].name+" · "+copies+" in Fiji’s pocket"):("New plushie · "+D.plushies[id].name+" is in Fiji’s pocket"));
    return true;
  }
  function toast(text,kind,sub){
    const n=$("toast");n.classList.remove("friendship-toast","friendship-burst","crt-blue");if(kind)n.classList.add(kind);n.textContent=text;
    if(sub){const s=document.createElement("small");s.className="toast-sub";s.textContent=sub;n.append(s);}
    n.hidden=false;clearTimeout(noteTimer);noteTimer=setTimeout(()=>n.hidden=true,3500);
  }
  const stereo=window.bedroomStereo=window.LanceDeck?.create({save:saveSoon,duck:v=>S.tape?.(v)});
  function openBedsideLamp(){
    const L=window.AngelLamp;if(!L)return;state.bedsideLamp=L.clean(state.bedsideLamp);
    page("bedsideLamp","CG–LUX01 · 夜光","Fiji’s bedside lamp");
    const wrap=el("div",null,"bedside-lamp-controls"),sw=el("div",null,"bedside-lamp-swatch"),status=el("p","","bedside-lamp-status");
    sw.append(el("span","光"));wrap.append(sw,status);
    const set=patch=>{state.bedsideLamp=L.change(state.bedsideLamp,patch);saveSoon();paint();};
    const power=btn("",()=>set({on:!state.bedsideLamp.on}));
    const modes=el("div",null,"bedside-lamp-modes"),buttons={};
    for(const [id,name] of [["warm","Amber Sanctuary"],["cool","Moonmilk"],["rose","Rosewater"],["mint","Tide Mint"],["orchid","Orchid Violet"],["cycle","Chromatic Resonance"]]){
      const b=buttons[id]=btn(name,()=>set({mode:id,held:false,phase:0}));b.dataset.tone=id;modes.append(b);
    }
    const hold=btn("Hold this color",()=>{const s=state.bedsideLamp;set({held:!s.held,...(!s.held&&reduced()?{phase:L.phase(s,s.anchor)}:{})});});
    function slider(label,min,max,step,key){const row=el("label",null,"bedside-lamp-slider"),v=el("span",label),i=el("input");i.type="range";i.min=min;i.max=max;i.step=step;i.value=state.bedsideLamp[key];i.addEventListener("input",()=>set({[key]:+i.value}));row.append(v,i);return row}
    wrap.append(power,modes,slider("Brightness",.1,1.5,.05,"brightness"),slider("Cycle speed",.25,2,.05,"speed"),hold);
    body.append(wrap);
    function paint(){const s=state.bedsideLamp,c=L.color(s,Date.now(),reduced()),rgb=c.map(v=>Math.round(v*255));sw.style.setProperty("--lamp-color","rgb("+rgb.join(",")+")");sw.dataset.on=String(s.on);status.textContent=s.on?(s.mode==="cycle"?(s.held?"Color held · 色":"Color cycling · 色彩"):"Illuminated · 点灯"):"Lamp off · 消灯";power.textContent=s.on?"Turn lamp off":"Turn lamp on";for(const [id,b] of Object.entries(buttons))b.setAttribute("aria-pressed",String(id===s.mode));hold.hidden=s.mode!=="cycle";hold.disabled=!s.on;hold.textContent=s.held?"Resume color cycle":"Hold this color";}
    function loop(){if(section!=="bedsideLamp")return;paint();gameFrame=requestAnimationFrame(loop)}loop();
  }
  setInterval(()=>{NulloHome.mixTape(state,prefs,inGame);LoungeTV.mix(state,prefs,inGame,panel.open&&section==="resonance"?prefs.resonanceWorld:1);LoungeObjects.mix(state,prefs,inGame,panel.open&&section==="resonance"?prefs.resonanceWorld:1);SwimmingComma.tick(state,prefs,inGame,panel.open&&section==="resonance");},150);
  function bedroomMix(){
    NulloHome.mixTape(state,prefs,inGame);
    if(!stereo)return;
    const f=state.cgSurface,inside=state.room==="coonglove"&&inGame;
    const amount=!inside?0:f==="residence"?1:f==="balcony"?.48:f==="stair"?.32:.17;
    stereo.mix(prefs.audioEnabled?amount*prefs.volume*prefs.music*1.7:0);
    S.tape?.(inside&&stereo.playing);
  }
  function openStereo(){
    page("stereo","CG–AUD01 · Fiji & Lance","The bedroom stereo");
    bedroomMix();stereo.mount(body);
    const row=actionRow();row.append(btn("Back to the room",()=>closePanel()));
  }
  window.addEventListener("pagehide",()=>{if(inGame){stereo?.pause();save()}});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&inGame&&stereo?.playing){stereo.pause();save()}});
  function save(){
    clearTimeout(saveTimer);if(!inGame)return true;
    if(stereo)state.stereo=stereo.snapshot();NulloHome.snapshotTape(state);LoungeTV.snapshot(state);
    card=structuredClone(state);const ok=Memory.save(state);
    if(!ok&&!storeFailed){storeFailed=true;toast("This browser is keeping Fiji’s memory for this session.");}
    return ok;
  }
  function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(save,320);}
  function record(id){
    if(!id||has(id))return false;state.entries.push(id);
    if(!has("resonance")&&["gesture","photo","cabinet"].every(has)){
      state.entries.push("resonance");S.chime();toast("Resonance · The second cup. The empty stool is worth another look.");
    }
    save();updateMap();explorer?.refresh();return true;
  }
  function updateMap(){if(inGame){Chart.draw($("radar"),state,"visible",true);
      if(state.room==="quay"&&window.AngelUnified?.inCity(state.x,state.z)){const [x,z]=AngelUnified.toLocal(state.x,state.z),p=TuesdayPromenade.planOfRoom(x,z),q=TuesdayPromenade.zone(x/Mob.PARK_SCALE,z/Mob.PARK_SCALE);$("place").textContent=p.Y<510?"Nacre Promenade":"Nacre Freeride Pier";$("zone").textContent=q?TuesdayPromenade.promName(p.X,p.Y):"Angel City · Coastal mobility court";}
      else if(state.room==="quay"&&window.TuesdayCoast){const [name,sub]=TuesdayCoast.area(state.x,state.z);$("place").textContent=name;$("zone").textContent=sub;}
      else if(state.room==="coonglove"){const [name,sub]=TuesdayCoast.levelLabel(state);$("place").textContent=name;$("zone").textContent=sub;}
    }}
  function hideGateHint(){clearTimeout(gateHintTimer);$("gate-control-hint").hidden=true;}
  function foundry(tray=0,selected=[],result=null){
    const g=TuesdayCoast.garden,a=g.data(state),light=state.poolTone||0;
    const name=k=>g.kinds[k][0],hue=k=>g.kinds[k][2];
    const r=g.pairs.findIndex(pair=>selected.length===2&&pair.every(k=>selected.includes(k)));
    page("foundry","CG–BOT04A   /   COONGLOVE & GLASS","Chromatic Pollination",()=>openGarden(tray));
    const view=el("div",null,"pollen-foundry");view.style.setProperty("--bath",TuesdayCoast.poolHex[light]);body.append(view);
    const seeds=el("div",null,"pollen-seeds");view.append(seeds);
    function jewel(k,cls="pollen-jewel"){
      const n=el("span",null,cls);n.setAttribute("aria-hidden","true");n.style.setProperty("--seed",k==null?"#d9e2df":hue(k));return n;
    }
    for(let k=0;k<3;k++){
      const loaded=selected.includes(k),b=btn("",()=>{
        const next=loaded?selected.filter(v=>v!==k):selected.length===2?[selected[1],k]:[...selected,k];
        foundry(tray,next);body.querySelectorAll(".pollen-seed")[k]?.focus({preventScroll:true});
      },"pollen-seed");
      b.style.setProperty("--seed",hue(k));b.disabled=!a.bag[k]&&!loaded;b.setAttribute("aria-pressed",String(loaded));b.setAttribute("aria-label",(loaded?"Remove ":"Insert ")+name(k)+", "+a.bag[k]+" seeds");
      b.append(jewel(k),el("strong",name(k)),el("small",(loaded?"INSERTED · ":"")+a.bag[k]+" available"));seeds.append(b);
    }
    const chamber=el("div",null,"pollen-chamber");view.append(chamber);
    const side=k=>{const n=el("div",null,"pollen-socket");n.style.setProperty("--seed",k==null?"#c5d6d5":hue(k));n.append(jewel(k),el("small",k==null?"Empty socket":name(k)));return n;};
    const center=el("div",null,"pollen-reactor");center.style.setProperty("--seed",result?hue(result.seed):r>=0?hue(3+r):TuesdayCoast.poolHex[light]);
    const ring=el("span",null,"pollen-orbit");ring.setAttribute("aria-hidden","true");center.append(ring,el("span",null,"pollen-orbit second"));
    const flower=el("div",null,"pollen-flower");
    for(let j=0;j<9;j++){const petal=el("i");petal.style.setProperty("--angle",j*40+"deg");petal.style.setProperty("--delay",j*45+"ms");flower.append(petal);}
    flower.append(el("b"));flower.setAttribute("aria-hidden","true");center.append(flower);
    chamber.append(side(selected[0]),center,side(selected[1]));
    if(result)chamber.classList.add("bloomed");else if(r>=0)chamber.classList.add("charged");
    const caption=el("div",null,"pollen-caption");view.append(caption);
    if(result){
      const title=el("strong",(result.first?"New hybrid · ":"Collected · ")+name(result.seed));title.style.color="#294938";caption.append(title);
      if(result.rare!=null){const bonus=el("span",null,"pollen-bonus");bonus.append(jewel(result.rare),el("span",(result.firstRare?"New mutation · ":"Bonus · ")+name(result.rare)));caption.append(bonus);}
      caption.setAttribute("role","status");
    }else if(r>=0){
      const rate=g.chance(a,r,light);caption.append(el("strong",name(3+r)),el("small",Math.round(rate*100)+"% bonus mutation · "+(rate===1?"Guaranteed":light===g.tone[3+r]?"Preferred light":"Prefers "+TuesdayCoast.poolNames[g.tone[3+r]])));
    }else caption.append(el("strong",a.bag.slice(0,3).filter(Boolean).length<2?"Collect two parent seeds from the ROOT trays":"Choose two different parent seeds"),el("small","One of each is used for a cross."));
    const lights=el("div",null,"pollen-lights");
    TuesdayCoast.poolNames.forEach((n,i)=>{const b=btn(n,()=>{state.poolTone=i;roomButton();save();foundry(tray,selected,result);},"pollen-light");b.style.setProperty("--tone",TuesdayCoast.poolHex[i]);b.setAttribute("aria-pressed",String(i===light));lights.append(b);});view.append(lights);
    const controls=el("div",null,"pollen-controls");
    const cross=btn("Hybridize",()=>{
      if(cross.disabled||r<0)return;cross.disabled=true;
      const out=g.cross(a,selected[0],selected[1],light);
      if(out){g.flash(out.seed);save();S.chime();foundry(tray,[],out);}else foundry(tray,selected);
    },"pollen-cross");
    cross.disabled=r<0||selected.some(k=>!a.bag[k])||a.bag[3+r]>=999||a.bag[6+r]>=999;
    controls.append(cross,btn("Trays",()=>openGarden(tray),"pollen-secondary"));view.append(controls);
    if(r>=0&&!selected.some(k=>!a.bag[k])&&(a.bag[3+r]>=999||a.bag[6+r]>=999))caption.append(el("small","Seed bank full."));
    if(result){const vacant=a.beds.findIndex((v,i)=>!v&&g.parent(i)<0);if(vacant>=0)view.append(btn("Plant in "+g.label(vacant),()=>openGarden(vacant),"pollen-plant"));}
    const book=el("details",null,"pollen-guide"),summary=el("summary","Field guide · "+a.known.filter(Boolean).length+" / 6 discoveries");
    book.append(summary);
    for(let j=0;j<6;j++){const [l,m]=g.pairs[j%3],k=j+3,entry=el("div",null,"pollen-entry"),known=a.known[j];
      entry.append(jewel(known?k:null));const words=el("div");words.append(el("strong",known?name(k):"Undiscovered"),el("small",(j<3?"Hybrid":"Mutation")+" · "+name(l)+" × "+name(m)));if(known)words.append(el("small",g.kinds[k][1]));entry.append(words);book.append(entry);}
    view.append(book);
  }
  function openGarden(i,moving=-1,message=""){
    const g=TuesdayCoast.garden,a=g.data(state),label=g.label;
    const plant=a.beds[i],fixed=g.parent(i),id=fixed>=0?fixed:plant?.kind;
    page("garden","CG–BOT03   /   COONGLOVE & GLASS","The Living Conservatory");
    const perform=(op,k,reply)=>{
      if(!g.act(a,i,op,k))return openGarden(i,-1,"Check the tray and seed count.");
      save();openGarden(op==="move"?k:i,-1,reply);
    };
    if(moving<0)body.append(btn("✦  Cross seeds  /  Field guide  ·  "+a.known.filter(Boolean).length+" of 6",()=>foundry(i),"cross-open"));
    const grid=el("div",null,"bot-grid"),slots=[];
    for(let j=0;j<g.count;j++){
      if(j===16)grid.append(el("div","C   ·   HANGING GARDEN","bot-channel"));
      if(j===8)grid.append(el("div",TuesdayCoast.poolNames[state.poolTone||0]+"   ·   MOONPOOL","bot-channel"));
      const mother=g.parent(j),kind=mother>=0?mother:a.beds[j]?.kind;
      const b=btn("",()=>moving<0?openGarden(j):perform("move",j,"Roots and growth carried over."),"bot-slot");
      b.disabled=moving>=0&&(mother>=0||j===moving);
      b.setAttribute("aria-pressed",String(j===i));
      b.setAttribute("aria-label",label(j)+" "+(kind==null?"empty":g.kinds[kind][0])+(mother>=0?" seed source":""));
      b.style.setProperty("--petal",g.kinds[kind]?.[2]||"#ac96b5");
      b.append(el("small",label(j)),el("b",kind==null?"+":g.kinds[kind][3]),el("small",mother>=0?"ROOT":kind==null?"·":""));
      grid.append(b);slots.push(b);
    }
    body.append(grid);
    const bank=el("div",null,"bot-bank");body.append(bank);
    g.kinds.forEach(([name,desc,c,icon],k)=>{
      if(k>=3&&!a.known[k-3]&&!a.bag[k])return;
      const b=btn(icon+" "+name+" × "+a.bag[k],()=>perform("sow",k,name+" planted in "+label(i)+"."),"bot-seed");
      b.disabled=moving>=0||id!=null||!a.bag[k];b.style.setProperty("--petal",c);bank.append(b);
    });
    if(message)p(message,"accent").setAttribute("role","status");
    if(moving>=0){
      p("Select another tray to move or swap plants. The six root plants stay with Lance’s benches.");
      body.append(btn("Cancel move",()=>openGarden(i)));return;
    }
    const head=p(label(i)+"   /   "+(id==null?"Empty tray":g.kinds[id][0]),"section-title");
    if(id==null){
      p(a.bag.some(Boolean)?"Choose a seed above to plant it.":"Select a colored ROOT tray and collect a seed. Then pick an empty + tray.");
    }else{
      head.style.color=g.kinds[id][2];
      p(g.kinds[id][1],"muted");
    }
    const friend=g.bond(a,i);
    if(friend){
      const stage=g.phase(friend),box=el("div",null,"care-note");
      box.style.setProperty("--glint",friend.light<0?g.kinds[id][2]:TuesdayCoast.poolHex[friend.light]);
      box.append(el("small","FIJI’S NOTES   /   "+g.phases[stage]+(stage?"   ·   "+TuesdayCoast.poolNames[friend.light]:"")));
      const voice=[
        "I wonder how long I’d have to stand still for it to notice me.",
        "I changed the light. It kept the color we met in.",
        ["Little beads of light gather on my side of the tray.","The little sparks go around twice before they settle.","It’s raining upward. Only on my side of the glass."][friend.style],
        ["One drop made it all the way to my sleeve today.","I held my hand out. The little spiral wound around my wrist.","I stepped back and the stars followed me to the edge of the bench."][friend.style]
      ];
      box.append(el("p",voice[stage]));
      const rowName=el("div",null,"bot-row"),input=el("input");
      input.value=friend.name;input.maxLength=22;input.placeholder="Nickname";input.setAttribute("aria-label","Plant nickname");
      const rename=()=>{friend.name=g.nickname(input.value);save();openGarden(i,-1,friend.name?"Fiji calls this one "+friend.name+".":"Nickname cleared.")};
      input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();rename()}};
      if(friend.name){rowName.append(el("strong",friend.name),btn("Rename",()=>{rowName.replaceChildren(input,btn("Save name",rename));input.focus();input.select();}));}
      else rowName.append(input,btn("Save name",rename));
      box.append(rowName,el("small",stage===3?"At home · "+g.styles[friend.style]+" greeting":"Choose View garden and stand beside this tray. Time together adds up across visits."));
      body.append(box);
      if(friend.name)head.textContent=label(i)+"   /   "+friend.name+" · "+g.kinds[id][0];
    }else if(a.resting.length){
      const rest=el("div",null,"care-note");
      rest.append(el("small","RESTING SEEDS   /   Replant with memories intact"));
      a.resting.forEach(({kind,care},j)=>rest.append(btn((care.name||g.kinds[kind][0])+" · "+g.phases[g.phase(care)],()=>perform("wake",j,"Back in the light."))));
      body.append(rest);
    }
    const status=p("","small"),row=el("div",null,"bot-row");body.append(row);
    const take=btn("Collect seed",()=>perform("take",null,"Seed tucked away. Select a + tray to plant it."),"primary");
    const mist=btn("Mist · 30s boost",()=>perform("mist",null,"A little Moonpool water. Growth advanced by 30 seconds."));
    if(id!=null)row.append(take);
    if(plant){
      row.append(mist,btn("Move / swap",()=>openGarden(i,i)),btn("Return to seed",()=>{
        if(friend.name||friend.seconds){
          row.replaceChildren(btn("Rest as seed · keep memories",()=>perform("rest",null,"Select a + tray to replant your resting seed.")),btn("Cancel",()=>openGarden(i)));return;
        }
        row.replaceChildren(btn("Reset growth and recover seed",()=>perform("return",null,"Seed returned.")),btn("Cancel",()=>openGarden(i)));
      }));
    }
    row.append(btn("View garden",()=>closePanel()));
    let due=0;
    function refresh(t){
      if(section!=="garden"||!panel.open)return;
      if(t>=due){
        due=t+300;
        const now=Date.now(),wait=g.remaining(a,i,now),v=plant?g.progress(plant,now):1;
        slots.forEach((b,j)=>{
          const q=a.beds[j];
          if(q)b.lastChild.textContent=Math.floor(g.progress(q,now)*100)+"%";
          b.classList.toggle("ripe",!!(q||g.parent(j)>=0)&&!g.remaining(a,j,now));
        });
        take.disabled=wait>0;take.hidden=v<1;mist.hidden=v>=1||plant?.mist;
        status.textContent=id==null?"A · atelier     B · ocean     C · upper nursery":(v<1?(v<.52?"Sprout":"Budding")+" · "+wait+"s to bloom":(fixed>=0?"Root plant":"In bloom")+" · "+(wait?"Next seed in "+wait+"s":"Seed ready"));
      }
      gameFrame=requestAnimationFrame(refresh);
    }
    refresh(0);
  }
  function cyclePool(){
    if(!inGame||panel.open||speech||transition||state.room!=="coonglove")return;
    state.poolTone=((state.poolTone||0)+1)%3;roomButton();save();world.focus({preventScroll:true});
  }
  $("pool-switch")?.addEventListener("click",cyclePool);
  function roomButton(){
    const q=$("pool-switch");
    if(q){
      q.hidden=!(state.room==="coonglove"&&(state.cgSurface==="pool"||state.cgSurface==="ground"&&state.z>=25.8));
      if(!q.hidden){
        const i=state.poolTone||0;
        if(q.dataset.tone!==String(i)){
          q.dataset.tone=i;q.style.setProperty("--pool-hue",TuesdayCoast.poolHex[i]);
          q.querySelector("span").textContent=TuesdayCoast.poolNames[i];
          q.title="Pool light · Switch to "+TuesdayCoast.poolNames[(i+1)%3];
          q.setAttribute("aria-label",TuesdayCoast.poolNames[i]+". "+q.title);
        }
      }
    }
    const b=$("arrange-room");if(b)b.hidden=state.room!=="coonglove"||state.cgSurface!=="residence";
  }
  function roomEditor(){
    if(!inGame||state.room!=="coonglove"||state.cgSurface!=="residence"||panel.open||speech||transition)return;
    const D=TuesdayCoast.domestic;
    let draft=D.current(),active=0,drag=null,history=[];
    page("domestic","Coonglove & Glass","Arrange the bedroom");
    const root=el("div",null,"domestic dom-live"),plan=el("div",null,"dom-plan"),side=el("div",null,"dom-side"),visual=el("div",null,"dom-visual");
    const viewCanvas=el("canvas",null,"dom-room-canvas");viewCanvas.setAttribute("aria-label","Live 3D view of Fiji’s bedroom");
    const viewControls=el("div",null,"dom-view-controls");let viewMode="overview";
    const overview=btn("Roof cutaway",()=>{viewMode="overview";paint()}),interior=btn("Inside room",()=>{viewMode="interior";paint()});
    viewControls.append(overview,interior);
    const planDetails=el("details",null,"dom-plan-details");const summary=el("summary","Floor plan · drag furniture");planDetails.append(summary,plan);
    visual.append(viewCanvas,viewControls,planDetails);body.append(root);root.append(visual,side);
    plan.append(el("span","OCEAN  ·  BALCONY","dom-ocean"),el("span","GREENHOUSE","dom-south"),el("span","","dom-path"),el("span","","dom-built"));
    const choose=el("select");choose.setAttribute("aria-label","Select furnishing");
    const read=el("output"),warn=el("div");warn.role="status";
    const labels=["Bed","Vanity","Books","Sofa","Table","Stereo","Shelf","Garden","Lamp"];
    const chips=D.furniture.map((f,i)=>{
      choose.add(new Option(f[0],i));
      const b=btn(labels[i],()=>{active=i;paint()},"dom-item");b.title=f[0];b.style.background=f[6];plan.append(b);
      b.onpointerdown=e=>{active=i;drag={id:e.pointerId,x:e.clientX,y:e.clientY,row:draft[i].slice(),old:structuredClone(draft)};b.setPointerCapture(e.pointerId);paint()};
      b.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const rect=plan.getBoundingClientRect();
        draft[i][0]=snap(drag.row[0]+(e.clientX-drag.x)*14/rect.width,14);
        draft[i][1]=snap(drag.row[1]+(e.clientY-drag.y)*10/rect.height,10);paint()};
      b.onlostpointercapture=()=>{if(drag&&JSON.stringify(draft)!==JSON.stringify(drag.old))history.push(drag.old);drag=null;paint()};
      return b;
    });
    function snap(x,end){return Math.max(0,Math.min(end,Math.round(x*20)/20))}
    function edit(fn){history.push(structuredClone(draft));fn(draft[active]);paint()}
    const sliders=Array.from({length:2},(_,i)=>{
      const wrap=el("label",null,"dom-slider"),title=el("span",i===0?"East / west":"North / south"),input=el("input");
      input.type="range";input.min=0;input.max=i===0?14:10;input.step=.05;input.setAttribute("aria-label",title.textContent);
      let old=null;input.onpointerdown=()=>{old=structuredClone(draft);};input.onkeydown=()=>{if(!old)old=structuredClone(draft);};
      input.oninput=()=>{if(!old)old=structuredClone(draft);draft[active][i]=+input.value;paint();};
      input.onchange=()=>{if(old){history.push(old);old=null;paint();}};
      input.onpointercancel=()=>{if(old){history.push(old);old=null;paint();}};
      wrap.append(title,input);return {wrap,input};
    });
    choose.onchange=()=>{active=+choose.value;paint()};
    const pad=el("div",null,"dom-pad");
    for(const [label,dx,dz,pos] of [["↑",0,-1,2],["←",-1,0,4],["→",1,0,6],["↓",0,1,8]]){
      const b=btn(label,()=>edit(row=>{row[0]=snap(row[0]+dx*.1,14);row[1]=snap(row[1]+dz*.1,10)}));b.style.gridArea=(Math.ceil(pos/3))+" / "+((pos-1)%3+1);pad.append(b)
    }
    const rotate=btn("↻ 90°",()=>edit(row=>row[2]=(row[2]+90)%360));rotate.style.gridArea="2 / 2";pad.append(rotate);
    const undo=btn("Undo",()=>{if(history.length)draft=history.pop();paint()});
    const reset=btn("Photo layout",()=>edit(()=>draft=D.defaultLayout()));
    const apply=btn("Save layout",()=>{
      if(D.issue(draft)||window.Inhabiting?.layoutIssue(draft,state))return;
      D.arrange(draft);state.bedroomLayout=D.current();
      explorer.bedroomPreviewEnd?.();explorer.setRoom(state);updateMap();const ok=save();closePanel();
      toast(ok?"Bedroom layout saved":"Layout applied for this session");
    },"option-button primary");
    const actions=el("div",null,"dom-actions");actions.append(undo,reset);
    const transfer=el("div",null,"dom-actions"),file=el("input");file.type="file";file.accept=".json";file.hidden=true;
    const download=btn("Export",()=>{
      if(D.issue(draft)||window.Inhabiting?.layoutIssue(draft,state))return;
      const link=el("a");link.href=URL.createObjectURL(new Blob([JSON.stringify({schema:"CG-DOM01",layout:draft},null,2)],{type:"application/json"}));
      link.download="Fiji-bedroom.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
    });
    file.onchange=async()=>{
      const f=file.files[0];if(!f)return;file.value="";
      try{if(f.size>10000)throw Error();const obj=JSON.parse(await f.text());if(obj.schema!=="CG-DOM01"||D.issue(obj.layout))throw Error();edit(()=>draft=obj.layout)}
      catch{warn.className="dom-error";warn.textContent="Choose a valid CG-DOM01 room file."}
    };
    transfer.append(download,btn("Import",()=>file.click()),file);
    side.append(choose,read,...sliders.map(v=>v.wrap),pad,actions,transfer,warn,apply,btn("Cancel",()=>closePanel()));
    function paint(){
      choose.value=active;const [x,z,r]=draft[active];read.textContent=x.toFixed(2)+" m east · "+z.toFixed(2)+" m south · "+r+"°";
      chips.forEach((b,i)=>{let [a,c,d,e]=D.footprint(draft[i],i);
        Object.assign(b.style,{left:(a-70)/14*100+"%",top:(d-15.71)*10+"%",width:(c-a)/14*100+"%",height:(e-d)*10+"%",writingMode:e-d>(c-a)*1.5?"vertical-rl":"horizontal-tb"});
        b.setAttribute("aria-pressed",i===active)});
      sliders[0].input.value=x;sliders[1].input.value=z;
      overview.setAttribute("aria-pressed",viewMode==="overview");interior.setAttribute("aria-pressed",viewMode==="interior");
      const msg=D.issue(draft)||window.Inhabiting?.layoutIssue(draft,state);warn.textContent=msg||"Move a furnishing with the sliders. The center path stays open.";warn.className=msg?"dom-error":"";download.disabled=apply.disabled=!!msg;undo.disabled=!history.length;
      explorer.bedroomPreview?.(draft,viewMode);
    }
    explorer.bedroomPreviewStart?.(viewCanvas);paint();
  }
  $("arrange-room")?.addEventListener("click",roomEditor);
  function moved(dryingStarted=false,oldX,oldZ){
    roomButton();bedroomMix();syncWalkHint();syncAtlasButton();
    if(state.room==="quay"&&window.AngelUnified){const l=AngelUnified.listener(state);$("place").textContent=l.room==="freeride"?"Nacre Promenade · Freeride Pier":D.rooms.quay.name;S.setListener(state);}
    if(!state.gateControlHintSeen&&state.room==="quay"&&state.serviceGateUnlocked&&oldX<=2.83&&state.x>2.83&&oldZ>=-10.46&&oldZ<=-9.72){
      state.gateControlHintSeen=true;save();
      $("gate-control-hint").hidden=false;clearTimeout(gateHintTimer);gateHintTimer=setTimeout(hideGateHint,8000);
    }
    if(dryingStarted===true)save();
    if(state.firstSignalEncounterComplete&&!state.hasLeftSignalEncounterArea&&state.room==="quay"&&state.x<=2.83){state.hasLeftSignalEncounterArea=true;save();}
    commaApproach();shoreStep();saveSoon();if(!mapTimer)mapTimer=setTimeout(()=>{mapTimer=0;updateMap();},55);
  }
  function commaApproach(){if(!inGame||speech||panel.open||transition||dance||!SwimmingComma.approach(state,!!explorer?.rideStatus()?.sim?.airborne))return;state.commaNoticed=true;save();toast(explorer?.isRiding?.()?"Wait… what was that? · Something moved in the stream.":"Wait… something's moving in the stream.");SwimmingComma.recognition(state,prefs);}
  function observeComma(o){
    if(explorer.isRiding()||!SwimmingComma.observe(state))return;
    o={...o,x:SwimmingComma.site.x,z:SwimmingComma.site.z};
    if(state.swimmingCommaObserved){say([["Fiji","They're still here. Hi, little guys.",{commaBeat:"wide"}],["Fiji","Look at those little lights.",{commaBeat:"macro"}],["Fiji","I wonder if these are even their final shapes.",{commaBeat:"collective"}],["Fiji","See you later, little guys.",{commaBeat:"return"}]],{object:o});return;}
    say([["Fiji","Wait.",{commaBeat:"wide"}],["Fiji","NO WAY.",{commaBeat:"macro"}],["Fiji","IT'S THE LITTLE COMMA THINGS!",{commaBeat:"macro"}],["Fiji","They're doing that little swimming thing!",{commaBeat:"collective"}],["Fiji","Nullo needs to see this.",{commaBeat:"return"}],["Fiji","I should write down what I actually saw.",{commaBeat:"return"}]],{object:o,end:()=>{state.swimmingCommaObserved=true;state.commaNoticed=true;record("swimmingComma");save();syncAtlasButton();toast("XEN–001 · Living Opalescence · Xenobiology awakened");S.journalCue?.("save",1,false);}});
  }
  function updatePrompt(){
    const r=$("interact-row");r.classList.toggle("deck-prompt",nearby[nearIndex]?.id==="receiver");r.hidden=quietCompanion||!!eveningRest||!!dance||!inGame||!!speech||panel.open||!!transition||!nearby.length||(!!explorer?.isRiding?.()&&!nearby.some(o=>o.id==="quayGate"));
    $("interact").querySelector("span").textContent=nearby[nearIndex]?.id==="receiver"?(state.transmissionCaptured?"Check the recorded transmission":"SPACE · Activate illuminated control"): nearby[nearIndex]?.name||"Interact";$("cycle").hidden=nearby.length<2;
    $("cycle").title=nearby.length>1?"Next nearby interaction ("+(nearIndex+1)+"/"+nearby.length+") · Q":"";
  }
  function setNearby(list){
    nearby=list;nearIndex=0;updatePrompt();
  }
  function cycle(){if(!nearby.length)return;nearIndex=(nearIndex+1)%nearby.length;updatePrompt();}
  let atlasTransition=false,atlasTimer=0,atlasMemory="",quietCompanion=false,quietSince=0,absenceSince=0,cueId="",cueSnapshot=[],cueOwner=null;
  function companionPresent(){const k={upstairs:"nulloLounge",roof:"nulloRoof",shop:"nulloArcade",quay:state.nulloResidence==="pier"?"nulloPier":"signalGhost"}[state.room];return state.sharedTuesday&&k&&NulloHome.available(state,k);}
  function memoryGestureTick(){
    if(!inGame||!state.sharedTuesday||!state.nulloMoved||panel.open||speech||transition||document.hidden){quietSince=absenceSince=0;return;}
    const e=NulloHome.ensure(state),now=performance.now(),home=state.room==="upstairs"?NulloHome.ghost:NulloHome.location(state.room,state);
    if(state.room==="upstairs"&&state.nulloResidence!=="lounge"&&Math.hypot(state.x-2.56,state.z-1.35)<2.2){if(!absenceSince)absenceSince=now;if(now-absenceSince>1800&&!e.absentSeen){e.absentSeen=true;save();}}else absenceSince=0;
    const near=companionPresent()&&Math.hypot(state.x-home.x,state.z-home.z)<2.4;
    const ls=explorer?.loungeStatus?.(),closeCompany=state.room!=="upstairs"||!!(ls?.seat&&ls.ghost&&Math.hypot(ls.seat.x-ls.ghost.x,ls.seat.z-ls.ghost.z)<2.8);
    if(quietCompanion&&companionPresent()&&closeCompany){if(!quietSince)quietSince=now;if(now-quietSince>12000&&!e.quiet){e.quiet=true;if(e.absentSeen)e.reunion=true;save();syncAtlasButton();}}else quietSince=0;
    if(near&&e.absentSeen&&!e.reunion&&quietCompanion&&quietSince&&now-quietSince>12000){e.reunion=true;save();syncAtlasButton();}
    if(quietCompanion&&state.room==="upstairs")$("tv-watch").textContent=explorer?.tvWatching?.()?"Return to couch":"Watch television";
    if($("quiet-talk"))$("quiet-talk").hidden=!(quietCompanion&&state.room==="upstairs"&&companionPresent()&&closeCompany&&LoungeLife.conversation(state,ls,true));
  }
  setInterval(memoryGestureTick,300);
  // A quiet, nonblocking thought in the familiar lounge. Never interrupts music or dialogue.
  let lanceListenSince=0,lanceThoughtAt=0,lanceThoughtOwner=null;
  function lanceListeningTick(){
    const node=$("lance-listening-thought"),now=performance.now();if(!state||!inGame){node.hidden=true;lanceListenSince=lanceThoughtAt=0;lanceThoughtOwner=null;return;}const v=LoungeObjects.state(state);
    const eligible=inGame&&state.room==="upstairs"&&quietCompanion&&!!explorer?.loungeStatus?.()?.seat&&!speech&&!panel.open&&!transition&&!document.hidden&&LoungeObjects.audible();
    if(!eligible||lanceThoughtOwner&&lanceThoughtOwner!==state){node.hidden=true;lanceListenSince=lanceThoughtAt=0;lanceThoughtOwner=null;return;}
    if(lanceThoughtAt){
      const age=now-lanceThoughtAt,changed=state.nulloMoved;
      if(age>=(changed?10500:6400)){node.hidden=true;lanceThoughtAt=0;lanceThoughtOwner=null;return;}
      node.hidden=false;const text=!changed?"Lance would have made me listen to the whole side for that. Fair.":age<5200?"I wish I could show Lance how different this room is now...":"I think he'd really like it up here.";
      if(changed&&age>=5200&&!v.lanceThought){v.lanceThought=true;save();}
      if(node.textContent!==text)node.textContent=text;return;
    }
    if(state.nulloMoved?v.lanceThought:v.lanceOldThought)return;
    if(!lanceListenSince)lanceListenSince=now;
    if(now-lanceListenSince>=11000){lanceThoughtAt=now;lanceThoughtOwner=state;node.textContent=state.nulloMoved?"I wish I could show Lance how different this room is now...":"Lance would have made me listen to the whole side for that. Fair.";node.hidden=false;if(!state.nulloMoved){v.lanceOldThought=true;save();}}
  }
  setInterval(lanceListeningTick,250);
  function startQuietCompany(couch=null){
    if(!(["upstairs","roof"].includes(state.room)||state.room==="quay"&&state.nulloResidence==="pier")||state.room!=="upstairs"&&!state.nulloMoved||explorer.isRiding())return;
    if(!explorer.nulloSeat(true,true,couch))return;
    quietCompanion=true;quietSince=0;syncLock();world.focus();
    if(state.room==="upstairs"){
      const at=explorer.loungeStatus(),p=at?.seat,g=at?.ghost;
      if(p){const lines=LoungeLife.seatedEvent(state,p.couch,performance.now(),!!g,g?.shared||g?.seat?.couch===p.couch);if(lines){save();say(lines,{object:NulloHome.ghost});explorer.expression("recognition");}}
    }
  }
  function endQuietCompany(){if(!quietCompanion)return;quietCompanion=false;quietSince=0;explorer?.nulloSeat(false);syncLock();world.focus();}

  function syncAtlasButton(){
    const b=$("atlas-shortcut");if(!b)return;
    const unavailable=!inGame||!!explorer?.isRiding?.()||panel.open||!!eveningRest||!!dance||!!speech||!!transition||!!clawOpen||atlasTransition;
    b.hidden=unavailable||!state?.items?.includes("atlasShell");
    const cue=$("living-cue"),unread=LivingInscriptions.unread(state);
    if(cueOwner!==state){cueOwner=state;cueSnapshot=[];cueId="";}
    const newly=unread.filter(id=>!cueSnapshot.includes(id)),id=newly.at(-1)||(unread.includes(cueId)?cueId:unread.at(-1))||"";
    cueSnapshot=unread;
    if(cue){cue.hidden=b.hidden||!id;cue.classList.toggle("motion-off",reduced());if(id!==cueId){cueId=id;cue.classList.remove("arriving");if(id){void cue.offsetWidth;cue.classList.add("arriving");}}cue.title=id?LivingInscriptions.get(id).title:"";cue.setAttribute("aria-label",id?"Read memory: "+LivingInscriptions.get(id).title:"Read new retained memory");}
    $("quiet-stand").hidden=!quietCompanion||!!speech;
    const screenSeat=quietCompanion&&!speech&&!panel.open&&state.room==="upstairs"&&!!explorer?.loungeStatus()?.seat&&state.nulloMoved;
    $("tv-seat-controls").hidden=!screenSeat;
    $("tv-watch").textContent=explorer?.tvWatching?.()?"Return to couch":"Watch television";
    $("tv-record").hidden=!(screenSeat&&LoungeTV.state(state).channel===5);

    if($("quiet-talk")){const l=explorer?.loungeStatus?.();$("quiet-talk").hidden=!(quietCompanion&&!speech&&!panel.open&&!transition&&l?.seat&&l.ghost&&Math.hypot(l.seat.x-l.ghost.x,l.seat.z-l.ghost.z)<2.8&&LoungeLife.conversation(state,l,true));}

    const journalButton=$("resonance-shortcut");if(journalButton)journalButton.hidden=unavailable||Memory.resonanceStage(state)===0;
  }
  function syncLock(){
    const locked=quietCompanion||atlasTransition||!!eveningRest||!!dance||!!speech||panel.open||!!transition||deckPending||clawOpen;explorer?.setBlocked(locked);$("hud").hidden=!!eveningRest||!!dance||!!speech||!!transition||section==="frequency404"||atlasTransition;syncAtlasButton();updatePrompt();
  }
  function ensureExplorer(){
    if(explorer)return;
    explorer=window.TuesdayExplorer.create(world,{near:setNearby,moved,pearl:startPearlEncounter,portal(id,doorWalk=null){
      if(!inGame||panel.open||speech||transition||eveningRest||!state.coonglove.accessUnlocked)return;
      const p=TuesdayCoast.portals[id];if(p)visit(p.room,false,p.spawn,doorWalk);
    },care(e){
      save();
      if(e.changed)toast(e.name+[""," remembers the light."," is reaching toward Fiji."," feels at home."][e.stage]);
    },chalk(){saveSoon();},ride:rideHUD,covered:()=>panel.open&&section!=="bedsideLamp",snuggle(info){eveningSnuggle=info;updateEveningUI();},film(points){const film=$("receiver-film");if(!film)return;const active=speech?.lines[0]?.[1]==="WAIT WAIT WAIT."&&speech.i<6;if(!active||!points){film.hidden=true;return;}const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;if(w<80||h<25){film.hidden=true;return;}film.style.left=x+"px";film.style.top=y+"px";film.style.width=w+"px";film.style.height=h+"px";film.style.clipPath="polygon("+points.map(([a,b])=>`${(a-x)/w*100}% ${(b-y)/h*100}%`).join(",")+")";film.hidden=false;},deck(point){const b=$("deck-target");const allowed=inGame&&state.room==="quay"&&state.receiverInteractionUnlocked&&!state.transmissionCaptured&&!panel.open&&!deckPending&&!transition&&state.x>12.9&&Math.hypot(state.x-15.15,state.z+5.75)<2.6&&(!speech||(speech.choices&&speech.i===speech.lines.length-1));b.hidden=!allowed||!point;if(!b.hidden){b.style.left=point.x+"px";b.style.top=point.y+"px";}},signal(){
      if(record("signal")){S.chime();toast("Warm-up signal · Sticky Ghosts Arcade");}
    },holo(info){clawAuto();clawHolo?.frame(info);},echoHolo(cam){echoAuto(cam);}});
    world.addEventListener("pointerdown",e=>{if(!clawHolo||!clawHolo.invite())return;if(clawHolo.hit(e)){e.preventDefault();e.stopImmediatePropagation();}},true);
    // EchoDDT TV stack hologram (24 Dec 2026): the two answer buttons are
    // clicked straight on the world canvas, like the claw hologram.
    world.addEventListener("pointerdown",e=>{if(!echoHolo||!echoHolo.invite())return;if(echoHolo.hit(e)){e.preventDefault();e.stopImmediatePropagation();}},true);
    world.addEventListener("pointermove",e=>{if(echoHolo&&echoHolo.invite())echoHolo.hover(e);});
    explorer.preferences(prefs);
  }
  function applyPrefs(){
    frame.classList.toggle("with-crt",prefs.crt);frame.classList.toggle("classic",prefs.frame==="classic");frame.classList.toggle("still",reduced());
    frame.dataset.dialogueFont=prefs.dialogueFont;frame.dataset.cursor=prefs.cursor||"cursorus";frame.dataset.cursorSize=String(prefs.cursorSize??100);frame.dataset.cursorTransparency=String(prefs.cursorTransparency??0);frame.style.setProperty("--panel-alpha",String((prefs.panelOpacity??75)/100));S.setLevels(prefs);bedroomMix();explorer?.preferences(prefs);
  }
  function setting(k,v){prefs[k]=v;if(k==="rideTutorial"&&!v)finishTutOffer();applyPrefs();Memory.savePrefs(prefs);}
  async function toggleSound(b){
    if(b)b.disabled=true;
    try{soundOn=await S.toggle();setting("audioEnabled",soundOn);if(b){b.textContent=soundOn?"Sound on":"Sound off";b.setAttribute("aria-pressed",String(soundOn));}}
    catch{toast("Audio output is unavailable in this browser.");}finally{if(b)b.disabled=false;}
  }
  function changeRoom(id,previous,loading=false,portalSpawn=null,doorWalk=null){
    if(quietCompanion)endQuietCompany();
    if(eveningRest)endEveningRest(false);
    if(clawOpen)closeClaw(false);
    hideGateHint();
    if(!loading){
      const target=D.rooms[id],pos=portalSpawn||target.spawn?.[previous]||target.start;
      state.room=id;state.cgSurface="ground";[state.x,state.z,state.yaw]=pos;state.face=state.yaw;
      if(doorWalk){state.yaw=doorWalk.yaw;state.face=doorWalk.face;}
    }
    if(window.AngelUnified&&id==="freeride"){AngelUnified.migrate(state);id="quay";if(!loading||!state.mobility.selected){if(!Mob.valid(state.mobility.board))Mob.select(state,"moonmilk");state.mobility.riding=true;state.mobility.parked=null;state.mobility.carrying=false;}}
    if(id!=="quay"&&state.firstSignalEncounterComplete)state.hasLeftSignalEncounterArea=true;
    NulloHome.arrival(state,previous,id,loading);
    if(!state.rooms.includes(id))state.rooms.push(id);
    // Board home (28 Dec 2026): when Fiji comes back to Coonglove & Glass, a carried,
    // ridden or parked board goes back on its wall mount, so the atelier never shows
    // an empty mount with no board in reach.
    const homed=id==="coonglove"&&Mob?.homeBoard?.(state)===true;
    syncWalkHint();
    frame.dataset.place=id;$("place").textContent=D.rooms[id].name;$("zone").textContent=D.rooms[id].sub;
    const stormOn=E.stormActive(state);S.enterScene(state,stormOn);frame.classList.toggle("signal-storm",(id==="quay"||id==="roof"||id==="freeride")&&stormOn);
    explorer.setRoom(state,doorWalk);if(id==="upstairs"&&state.nulloMoved&&!has("nulloLounge"))record("nulloLounge");roomButton();bedroomMix();explorer.setActive(true);
    // Build and paint the initial scene before starting audio decoding. On later
    // home crossings leave the running transport alone.
    if(prefs.audioEnabled&&!soundOn)S.enable(true).then(v=>{soundOn=v}).catch(()=>{});updateMap();
    const entry={quay:"arrival",shop:"threshold",upstairs:"upstairs",merch:"merch",roof:"roof"}[id];
    if(!loading&&record(entry))toast(id==="shop"?"Sticky Ghosts Arcade · The kettle is just coming to a boil.":D.rooms[id].name);
    save();syncLock();if(id==="coonglove")homecoming();
    if(doorWalk)explorer.resumeDoorWalk(doorWalk);
    if(homed&&!loading)toast("Back at Coonglove & Glass · "+boardName()+" back on its wall mount");
  }
  function start(s,fresh){
    atlasMemory="";quietCompanion=false;quietSince=absenceSince=0;
    if(panel.open)closePanel(false);
    const previewQuery=new URLSearchParams(location.search),plushPreview=previewQuery.get("cgPreview")==="1"&&previewQuery.get("plushies")==="1";
    state=s;stereo?.restore(s.stereo);window.TuesdayCoast?.domestic?.arrange(s.bedroomLayout);inGame=true;$("cover").hidden=true;$("play").hidden=false;ensureExplorer();
    changeRoom(s.room,null,true);world.focus({preventScroll:true});
    if(previewQuery.get("cgPreview")==="1"&&!plushPreview)setupCGPreview();

    if(storeFailed)toast("Session memory only · This browser can hold Fiji’s Tuesday while this tab stays open.");
    else if(fresh&&new URLSearchParams(location.search).get("cgPreview")==="1")toast(state.rooms.includes("freeride")?"Back from the skatepark. The bedroom is upstairs.":"Before the skatepark. The bedroom is upstairs.");
    else if(fresh)toast("Fiji steps over the loose tile by habit. The arcade’s warm-up chime is flat again.");
    else toast("Memory loaded · "+D.rooms[s.room].name);
  }
  function setupCGPreview(){
    if($("cg-preview-tools"))return;
    const row=el("div",null,"cg-preview-tools");row.id="cg-preview-tools";
    const label=el("span","CG–MEM04 · AN ORDINARY EVENING");row.append(label);
    if(window.AngelSky?.preview){
      label.textContent="CELESTIAL PREVIEW";
      row.classList.add("sky-preview");
      AngelSky.paused=true;
      const views=[
        ["Balcony","coonglove","balcony",77,13.4,[77,7.05,12.85]],
        ["Bedroom","coonglove","residence",77,20.3,[77,7.15,17.0]],
        ["Arcade pier","quay","ground",-2.72,13.8,[-2.8,2.3,13.8]],
        ["Moonpool","coonglove","pool",87,29.71,[88.8,1.45,29.71]],
        ["Nacre Gulf","quay","ground",69,96,[69,2.55,96]],
        ["Living Shore","quay","ground",42,145,[42,2.55,145]],
        ["Nacrewood","quay","ground",80,141,[80,5.2,141]],
        ["Tidal Rocks","quay","ground",69,106,[69,3.4,106]],
        ["Tributaries","quay","ground",88,137,[88,3.75,136]],
        ["Cascade","quay","ground",89,117,[88.3,2.6,117]],
        ["Pearl Ford","quay","ground",84.4,139.5,[84.4,4.1,138.6]],
        ["Fern Ford","quay","ground",79.65,161,[79.5,3.9,159.7]],
        ["West Falls","quay","ground",56,142,[55,2.4,140.8]],
        ["Valley Pools","quay","ground",77,187,[76.7,2.6,187]],
        ["Opal Grove","quay","ground",83.2,151,[83.2,3.65,151]],
        ["Moonlily Basin","quay","ground",100,151,[100,3.4,151]],
        ["River Mouth","quay","ground",42,151,[33,3.1,152]],
        ["Tidal Estuaries","quay","ground",80,108,[80,12.5,102]],
        ["Moonveil Grove","quay","ground",83,132,[83,4.5,131]],
        ["Forest from Bedroom","coonglove","residence",77,23.8,[77,7.15,24.0]],
        ["Cathedral Canopy","quay","ground",83,147,[83,4.5,146]],
        ["Imperial Parasol","quay","ground",81,157,[81,5,157]],
        ["Mineral Trail","quay","ground",79,168,[79,3.2,169]],
        ["Last Shore","quay","ground",104,258,[104,30,227]],
        ["Tooth Fairy","quay","ground",99,246,[103.7,3.4,244.2]],
        ["Mineral Memory","quay","ground",113,258,[112,2.8,259]],
        ["Second Sky","quay","ground",104,262,[104,3.3,259]],
        ["Pearl courtyard","quay","ground",104,259,[104,6.0,247.3]],
        ["Lounge alcove","quay","ground",96.8,263,[100,3.2,261]],
        ["Bridge approach","quay","ground",113,294,[119,7.8,285]],
        ["Nacre Bridge","quay","ground",AngelBridge.at(.44)[0],AngelBridge.at(.44)[2],[164,59,277]],
        ["Seraph span","quay","ground",AngelBridge.at(.44)[0],AngelBridge.at(.44)[2],AngelBridge.at(.33,0,3.6)],
        ["Bridge from Bedroom","coonglove","residence",77,23.8,[77,7.15,24.0]],
        ["Bridge to Promenade","quay","ground",AngelBridge.at(1.94)[0],AngelBridge.at(1.94)[2],AngelBridge.at(1.88,0,3.7)],
        ["Unified coastline","quay","ground",AngelBridge.at(1.65)[0],AngelBridge.at(1.65)[2],[263,100,275]],
        ["Fourth seraph","quay","ground",AngelBridge.at(1.43)[0],AngelBridge.at(1.43)[2],AngelBridge.at(1.43,0,3.4)],
        ["Promenade arrival","quay","ground",AngelBridge.end[0],AngelBridge.end[1]+8,[AngelBridge.end[0],3.5,AngelBridge.end[1]+8]]
      ];
      const times=[["Daylight",12,-.98,.09],["Evening",18.6,-.98,.09],["Moonrise",20.25,-.63,.12],["Midnight",1,.86,.31],["Dawn",5.7,1.92,.02]];
      let view=views[0],period=times[2],castleFocus=false;
      const control=el("div",null,"sky-time-controls");
      const speed=el("select");speed.setAttribute("aria-label","Preview day length");
      for(const [v,t] of [[30,"30 sec / day (240×)"],[120,"2 min / day (60×)"],[600,"10 min / day (12×)"],[7200,"120 min / day (1×)"]]){const o=el("option",t);o.value=v;speed.append(o);}
      speed.onchange=()=>{AngelSky.previewDaySeconds=+speed.value;};
      const toggleSky=btn("▶ Accelerate time",()=>{
        AngelSky.paused=!AngelSky.paused;syncPlay();
      },"sky-play");
      function syncPlay(){toggleSky.textContent=AngelSky.paused?"▶ Accelerate time":"Ⅱ Pause time";toggleSky.setAttribute("aria-pressed",String(!AngelSky.paused));}
      const scrub=el("input");scrub.type="range";scrub.min=0;scrub.max=1439;scrub.step=1;scrub.value=Math.floor(((state.skyHours??AngelSky.start)%24)*60);scrub.setAttribute("aria-label","Set preview game time");
      scrub.addEventListener("input",()=>{AngelSky.paused=true;syncPlay();const hour=+scrub.value/60;state.skyHours=Math.floor((state.skyHours??AngelSky.start)/24)*24+hour;});
      const clock=el("output",AngelSky.clockLabel?AngelSky.clockLabel(state.skyHours):AngelSky.timeText(state.skyHours));clock.className="sky-time-readout";
      let raf;const sync=()=>{if(!row.isConnected)return;const hour=state?.skyHours??AngelSky.start;if(!scrub.matches(":active"))scrub.value=Math.floor(((hour%24+24)%24)*60);clock.textContent=AngelSky.clockLabel?AngelSky.clockLabel(hour):AngelSky.timeText(hour);raf=requestAnimationFrame(sync);};
      function showSky(resetTime){
        if(!inGame||panel.open||speech||transition||eveningRest)return;
        const [name,room,surface,x,z,baseEye]=view,[label,h,az,el]=period;
        const eye=castleFocus&&name==="Moonpool"?[91.18,1.05,27.24]:castleFocus&&name==="Bedroom"?[73.6,7.05,17.45]:name==="Moonpool"&&(h===18.6||h===20.25)?[91.6,1.7,29.71]:baseEye;
        if(resetTime){state.skyHours=120+h;AngelSky.paused=true;syncPlay();}
        state.room=room;state.cgSurface=surface;state.x=x;state.z=z;
        changeRoom(room,null,true);
        const castle=window.AngelGeography?.position();
        const look=castleFocus&&castle?[castle[0],castle[1]+33,castle[2]]:name==="Nacre Gulf"?[76,4,23]:name==="Living Shore"?[31,-.4,150]:name==="Nacrewood"?[78,5.5,158]:name==="Tidal Rocks"?[61,1.2,104]:name==="Tributaries"?[94,1.3,146]:name==="Cascade"?[93,1.02,124]:name==="Pearl Ford"?[84.0,1.45,145]:name==="Fern Ford"?[78.5,1.05,166]:name==="West Falls"?[60.0,1.05,142.1]:name==="Valley Pools"?[78.4,.25,193]:name==="Opal Grove"?[85.5,2,157]:name==="Moonlily Basin"?[104,1.3,154]:name==="River Mouth"?[40,-.52,147]:name==="Tidal Estuaries"?[80,0.2,118]:name==="Moonveil Grove"?[73,4.5,132]:name==="Forest from Bedroom"?[80,7,150]:name==="Cathedral Canopy"?[71,14,154]:name==="Imperial Parasol"?[70.7,12.2,154.5]:name==="Mineral Trail"?[80,1.5,176]:name==="Last Shore"?[104,2.8,263]:name==="Tooth Fairy"?[91,3.1,249]:name==="Mineral Memory"?[117,2.9,249]:name==="Second Sky"?[104,4.3,274]:name==="Pearl courtyard"?[104,1.8,264]:name==="Lounge alcove"?[93.8,1.15,262.3]:name==="Bridge approach"?AngelBridge.at(.22,0,14):name==="Nacre Bridge"?AngelBridge.at(.52,0,10):name==="Seraph span"?AngelBridge.at(.52,0,12):name==="Bridge from Bedroom"?[160,25,327]:name==="Unified coastline"?[285,3,372]:name==="Fourth seraph"?AngelBridge.at(1.68,0,19):name==="Promenade arrival"?[AngelBridge.end[0],2,AngelBridge.end[1]+70]:name==="Bridge to Promenade"?AngelBridge.at(2.012,0,2):[eye[0]+Math.sin(az),eye[1]+Math.tan(el),eye[2]-Math.cos(az)];
        explorer.cinematic({eye:room==="freeride"&&window.AngelUnified?AngelUnified.point(eye):eye,look:room==="freeride"&&window.AngelUnified?AngelUnified.point(look):look,fov:1.05,hideActor:true});
      }
      const viewRow=el("div",null,"sky-preview-row"),timeRow=el("div",null,"sky-preview-row");
      for(const pos of views)viewRow.append(btn(pos[0],()=>{view=pos;showSky(false);}));
      viewRow.append(btn("Ride Nacre Bridge",()=>{
        if(!inGame||panel.open||speech||transition||eveningRest)return;
        const p=AngelBridge.at(.035),n=AngelBridge.at(.045);
        if(!Mob.valid(state.mobility?.board))Mob.select(state,"moonmilk");
        state.mobility.selected=true;state.mobility.riding=true;state.mobility.carrying=false;state.mobility.parked=null;
        state.room="quay";state.cgSurface="ground";state.x=p[0];state.z=p[2];state.yaw=state.face=Math.atan2(n[0]-p[0],n[2]-p[2])-Math.PI;
        changeRoom("quay",null,true);explorer.cinematic(null);world.focus({preventScroll:true});
      }));
      viewRow.append(btn("Ride into Promenade",()=>{
        if(!inGame||panel.open||speech||transition||eveningRest)return;const p=AngelBridge.at(1.88),n=AngelBridge.at(1.89);
        if(!Mob.valid(state.mobility?.board))Mob.select(state,"moonmilk");state.mobility.selected=true;state.mobility.riding=true;state.mobility.carrying=false;state.mobility.parked=null;
        state.room="quay";state.cgSurface="ground";state.x=p[0];state.z=p[2];state.yaw=state.face=Math.atan2(n[0]-p[0],n[2]-p[2])-Math.PI;changeRoom("quay",null,true);explorer.cinematic(null);world.focus({preventScroll:true});
      }));
      for(const entry of times)timeRow.append(btn(entry[0],()=>{period=entry;showSky(true);}));
      const focus=btn("Aim at castle",()=>{castleFocus=!castleFocus;focus.textContent=castleFocus?"Aim at moons":"Aim at castle";focus.setAttribute("aria-pressed",String(castleFocus));showSky(false);});timeRow.append(focus);
      timeRow.append(btn("Find parent moon",()=>{if(!inGame||panel.open||speech||transition||eveningRest)return;const eye=view[5],moon=AngelSky.bodiesAt(state.skyHours??AngelSky.start)[0];if(moon.center[1]<0){toast("The parent moon is below the horizon.");return;}explorer.cinematic({eye,look:eye.map((v,i)=>v+moon.center[i]),fov:1.05,hideActor:true});}));
      timeRow.append(btn("Walk / orbit",()=>{explorer.cinematic(null);world.focus({preventScroll:true});}));
      control.append(toggleSky,speed,scrub,clock);row.append(viewRow,timeRow,control);
      $("play").append(row);sync();return;
    }
    const poses=[
      ["Cove overview","quay","ground",57.5,12.5,-2.05,{eye:[98,22,2],look:[72,4.2,22],fov:.94,hideActor:true}],
      ["Nacre Gulf","quay","ground",69,96,0,{eye:[69,2.55,96],look:[76,4,23],fov:1.05,hideActor:true}],
      ["Living Shore","quay","ground",42,145,Math.PI/2],
      ["Nacrewood","quay","ground",80,141,Math.PI],
      ["Tidal Rocks","quay","ground",69,106,Math.PI/2],
      ["Tributaries","quay","ground",88,137,Math.PI],
      ["Cascade","quay","ground",89,117,Math.PI],
      ["Pearl Ford","quay","ground",84.4,139.5,Math.PI],
      ["Fern Ford","quay","ground",79.65,161,Math.PI],
      ["West Falls","quay","ground",56,142,Math.PI/2],
      ["Valley Pools","quay","ground",77,187,Math.PI],
      ["Opal Grove","quay","ground",83.2,151,Math.PI],
      ["Moonlily Basin","quay","ground",100,151,Math.PI],
      ["River Mouth","quay","ground",42,151,Math.PI/2],
      ["Atelier","coonglove","ground",59.4,19.21,-Math.PI/2],
      ["Stair foot","coonglove","ground",81.9,23.5,-Math.PI/2],
      ["Bedroom","coonglove","residence",77,20.3,Math.PI/2],
      ["Flower shelf","coonglove","residence",71.55,22.05,Math.PI/2],
      ["Skatepark","freeride","ground",...D.rooms.freeride.start],
      ["Balcony","coonglove","balcony",77,13.4,0],
      ["Moon Pool","coonglove","ground",64.85,29.71,-Math.PI/2],
      ["Glass doors","coonglove","pool",80.5,29.71,-Math.PI/2],
      ["Infinity edge","coonglove","pool",88.8,29.71,-Math.PI/2],
      ["Ocean view","coonglove","pool",87,29.71,-Math.PI/2,{eye:[96,5.6,36.9],look:[85,.65,29.7],fov:.95,hideActor:true}],
      ["Growing bay","coonglove","ground",76.55,28.03,0],
    ];
    for(const [name,room,surface,x,z,yaw,shot] of poses){
      const b=btn(name,()=>{if(!inGame||panel.open||speech||transition)return;let px=x,pz=z,facing=yaw;
      if(name==="Skatepark"&&Mob){const pad=Mob.pad(state.mobility?.board||"moonmilk","freestyle");[px,pz]=pad;facing=pad[2];}
      if(name==="Flower shelf"){const spot=Rosewater.approach((a,b)=>TuesdayCoast.support("residence",a,b)!==null);if(!spot){toast("Move furniture away from the flower shelf to make space.");return;}[px,pz]=spot;}
      state.room=room;state.cgSurface=surface;state.x=px;state.z=pz;state.yaw=state.face=name==="Flower shelf"?Math.atan2(px-Rosewater.location.x,pz-Rosewater.location.z):facing;changeRoom(room,null,true);explorer.cinematic(shot||null);world.focus({preventScroll:true});});
      row.append(b);
    }
    for(const [id,label] of [["listen","Listening corner"],["ocean","Ocean bench"],["pool","Moonpool pause"],["bed","Bedside"]]){
      row.append(btn(label,()=>{if(!inGame||panel.open||speech||transition||eveningRest)return;
        const p=OrdinaryEvening.plans(TuesdayCoast).find(v=>v.id===id);if(!p){toast("Make some space near this furniture first.");return;}
        state.room="coonglove";state.cgSurface=p.level;[state.x,state.z]=p.approaches[0];state.yaw=state.face=p.yaw;changeRoom("coonglove",null,true);const i=nearby.findIndex(o=>o.id==="evening:"+id);if(i>=0){nearIndex=i;updatePrompt();}world.focus({preventScroll:true});
      }));
    }
    row.append(btn("Stereo",()=>{if(inGame&&state.room==="coonglove"&&state.cgSurface==="residence"&&!panel.open&&!speech)openStereo();else toast("Visit the bedroom first.")}));
    const walk=btn("Walk / orbit",()=>{explorer.cinematic(null);world.focus({preventScroll:true});});row.append(walk);
    $("play").append(row);
  }
  function title(){
    if(quietCompanion)endQuietCompany();atlasMemory="";
    if(eveningRest)endEveningRest(false);
    if(clawOpen)closeClaw(false);
    hideGateHint();
    clearTimeout(deckTimer);deckPending=false;stopSpeech(false);finishActivity();save();if(panel.open)closePanel(false);
    stereo?.pause();S.setListener({room:"title",mobility:state.mobility});inGame=false;Mob?.silence();explorer?.setActive(false);rideHUD(null);$("toast").hidden=true;$("play").hidden=true;$("cover").hidden=false;
    $("load-game").disabled=!card;$("new-game").focus();
  }
  function newGame(){
    const test=cgArchitectStart()||arcadeTestStart()||skateTestStart();if(test){start(test,true);return;}
    if(!card){start(Memory.fresh(),true);return;}
    page("new","Memory card","Begin a new Tuesday",null);
    p("Starting again replaces Fiji’s saved position, inventory and journal on this card.");
    const row=actionRow();row.append(btn("Keep existing memory",()=>closePanel()),btn("Start new memory",()=>start(Memory.fresh(),true),"primary"));
  }
  const inspectDirections={a:[-1,0],d:[1,0],w:[0,1],s:[0,-1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,1],arrowdown:[0,-1]};
  const inspectHeld=new Set();let inspectFrame=0,inspectLast=0;
  function stopInspectRotation(){inspectHeld.clear();if(inspectFrame)cancelAnimationFrame(inspectFrame);inspectFrame=0;inspectLast=0;}
  function rotateHeld(now){inspectFrame=0;if(!inspection||!panel.open||section!=="inspect"||!inspectHeld.size){stopInspectRotation();return;}const dt=Math.min(.15,Math.max(0,(now-inspectLast)/1000));inspectLast=now;let x=0,y=0;for(const k of inspectHeld){const v=inspectDirections[k];x+=v[0];y+=v[1];}if(x||y)inspection.change(Math.sign(x)*3.6*dt,0,Math.sign(y)*3.6*dt);inspectFrame=requestAnimationFrame(rotateHeld);}
  function beginInspectRotation(k){if(inspectHeld.has(k))return;inspectHeld.add(k);const [x,y]=inspectDirections[k];inspection.change(x*.17,0,y*.09);if(!inspectFrame){inspectLast=performance.now();inspectFrame=requestAnimationFrame(rotateHeld);}}
  function finishActivity(){stopInspectRotation();S.carrier?.(0);explorer?.receiverReady?.(false);
    if(gameFrame){cancelAnimationFrame(gameFrame);gameFrame=0;}gameAction=null;inspection=null;
  }
  function page(id,tag,titleText,onBack=null){
    if(quietCompanion)endQuietCompany();
    if(section==="transmissions")releaseTransmissions();
    if(section==="atlas"){atlasMemory="";$("atlas-frame")?.remove();explorer?.shellReadEnd?.();save();}
    if(section==="resonance"){SwimmingComma.stopJournal();S.journalClose?.();stereo?.setFocus?.(1,.75);$("resonance-frame")?.remove();save();}
    if(!panel.open){closingFocus=document.activeElement;if(id==="frequency404")panel.show();else panel.showModal();}
    finishActivity();section=id;back=onBack;panel.dataset.view=id;body.replaceChildren();
    $("section-tag").textContent=tag;$("panel-heading").textContent=titleText;
    $("panel-back").setAttribute("aria-label",back?"Back":"Close panel");panel.scrollTop=0;body.scrollTop=0;syncLock();$("panel-back").focus({preventScroll:true});
  }
  function closePanel(restore=true){
    if(section==="transmissions")releaseTransmissions();
    if(section==="stereo")stereo?.unmount();
    if(section==="domestic")explorer?.bedroomPreviewEnd?.();
    if(section==="keepsakeBox")explorer?.keepsakeBox?.(false);
    if(section==="atlas"){atlasMemory="";$("atlas-frame")?.remove();explorer?.shellReadEnd?.();save();}
    if(section==="resonance"){SwimmingComma.stopJournal();S.journalClose?.();stereo?.setFocus?.(1,.75);$("resonance-frame")?.remove();save();}
    const wasFrequency=section==="frequency404",wasTuner=section==="tuner";finishActivity();panel.close();section="";back=null;if(wasFrequency){S.stopDeckBeep?.();explorer?.cinematic(null);explorer?.expression("social");frame.classList.remove("signal-strike","signal-buildup","signal-cinematic");explorer?.receiverPressure?.(false);}syncLock();
    if(wasTuner&&inGame&&state.room==="shop"&&state.best===3&&!state.tideVictorySeen)showTideVictory();
    if(restore){if(inGame)world.focus({preventScroll:true});else if(closingFocus?.isConnected)closingFocus.focus({preventScroll:true});}
  }
  function goBack(){if(section==="frequency404"){closePanel(false);signalBranches();return;}if(back){const fn=back;fn();}else closePanel();}
  panel.addEventListener("cancel",e=>{e.preventDefault();goBack();});
  $("panel-back").onclick=goBack;
  function typeLine(text,quiet=false){
    cancelAnimationFrame(lineFrame);lineFrame=0;const line=$("line");line.replaceChildren();line.setAttribute("aria-label",text);
    if(reduced()||text.length<3){line.textContent=text;return;}
    const reserve=el("span",text,"line-reserve"),visible=el("span","","line-typing");reserve.setAttribute("aria-hidden","true");visible.setAttribute("aria-hidden","true");line.append(reserve,visible);
    const chars=Array.from(text),duration=quiet?Math.max(550,chars.length*32):Math.min(540,Math.max(100,chars.length*8)),start=performance.now();
    function tick(now){const n=Math.min(chars.length,Math.max(1,Math.ceil((now-start)/duration*chars.length)));visible.textContent=chars.slice(0,n).join("");if(n<chars.length)lineFrame=requestAnimationFrame(tick);else{lineFrame=0;line.textContent=text;}}
    lineFrame=requestAnimationFrame(tick);
  }
  function stopSpeech(focusWorld=true,preserveEvening=false){if(speech?.nulloCarrier)S.carrier?.(0);if(speech?.object?.id==="pearlArrival")Jelly.poolMoment=null;if(speech?.object?.argentWin)explorer?.argentWinEnd?.();if(speech?.eveningPlan&&!preserveEvening)explorer?.clearEveningMoment?.();Jelly.cue="";clearTimeout(quietHold);quietHold=0;explorer?.keeperCue(false);cancelAnimationFrame(lineFrame);lineFrame=0;
    S.stopVoice?.();S.stopDeckBeep?.();$("receiver-film").hidden=true;explorer?.optical?.(false);speech=null;if(clawHolo&&clawHolo.invite()){clawHolo.close();clawDismissed=true;}frame.classList.remove("signal-cinematic");$("speech").hidden=true;if($("signal-optical"))$("signal-optical").hidden=true;explorer?.focus(null);syncLock();
    if(inGame&&focusWorld&&!panel.open&&!transition)world.focus({preventScroll:true});
  }
  function say(lines,{end=null,choices=null,object=null,quiet=false,repeat=false}={}){
    speech={lines,i:0,end,choices,object,quiet,repeat,held:false};if(!$("toast").classList.contains("friendship-toast"))$("toast").hidden=true;$("speech").hidden=false;
    explorer?.focus(object);syncLock();drawLine();
  }
  function startPearlEncounter(){
    if(!inGame||speech||panel.open||transition||eveningRest||dance||clawOpen||!Jelly.pearlReady(state))return false;
    Jelly.poolMoment={age:0,cue:"approach",x:89.2,z:29.71,reveal:0};
    say([
      ["Fiji","Wait... is that a clam?",{pearlCue:"approach"}],
      ["Fiji","Why is it swimming towards me?!",{pearlCue:"approach"}],
      ["Fiji","JELLY?! I thought that clam was coming for me!",{pearlCue:"reveal"}],
      ["Little Jelly","For you, my lady.",{pearlCue:"give"}],
      ["Fiji","Wait... it has whole little worlds inside it. A ghost guide?!",{pearlCue:"give"}],
      ["Fiji","Thank you, little Jelly. I'm keeping this.",{pearlCue:"receive",pearlGift:true}]
    ],{object:{id:"pearlArrival",x:84.85,z:29.71},end:()=>{if(owns("atlasShell")){S.chime();toast("Received · Atlas of Presence");}}});
    return true;
  }
  const SPEECH_HOLD=1000;
  // Character dialogue: these object ids hold their speech boxes for 1 s, and these speakers are drawn as speech, not thought.
  const CONVERSATION_OBJECTS=["swimmingComma","ghost","signalGhost","nulloPier","nulloRoof","nulloArcade","nulloLounge","raccoon","roofRaccoon","jelly","pearlArrival"];
  const CONVERSATION_SPEAKERS=["Fiji","Little ghost","???","Nullo","Little Jelly"];
  function speechHold(q){return q&&CONVERSATION_OBJECTS.includes(q.object?.id)?SPEECH_HOLD:0;}
  function speechLocked(){return !!speech&&performance.now()-(speech.shownAt??0)<speechHold(speech);}
  function drawLine(){
    const q=speech;if(!q)return;
    q.shownAt=performance.now();
    const [speaker,text,meta={}]=q.lines[q.i];
    if(meta.pearlCue&&Jelly.poolMoment){Jelly.poolMoment.cue=meta.pearlCue;Jelly.cue=meta.pearlCue==="approach"?"watch":meta.pearlCue==="reveal"?"nod":"peach";if(meta.pearlGift&&Jelly.grantPearl(state)){explorer?.shellCarry?.(true);record("atlasGift");save();}}
    if(meta.keeperStage)explorer?.keeperStage?.(meta.keeperStage);
    if(meta.commaBeat)explorer?.commaBeat?.(meta.commaBeat);
    if(meta.tvBlue)LoungeTV.blueCue();
    if(meta.nulloExpression)explorer?.expression(meta.nulloExpression);
    if(meta.argentCue)explorer?.argentWinCue?.(meta.argentCue,q.object);
    if(meta.argentReveal&&!state.argentNameRevealed&&E.argentReady(state)){
      state.argentNameRevealed=true;record("argentName");save();milestone("A R G E N T","Arcade shopkeeper","NAME DISCOVERED");
    }
    $("speech").dataset.rosewater=meta.rosewater||"";
    if(meta.rosewater){
      explorer.recognition(meta.rosewater,meta.rosewater==="notice"?()=>{if(speech===q&&q.i===0)advance()}:null);
    }if(q.object?.id==="jelly"){Jelly.cue=meta.cue||"watch";if(meta.cue==="nod"&&!cg().firstSpeechSeen){cg().firstSpeechSeen=true;save()}}$("speech").dataset.quiet=String(q.quiet);$("speech").dataset.stillpoint=String(!!meta.hold);if(q.quiet){explorer.keeperCue(q.repeat||!!meta.hold);if(meta.hint&&!state.keeperTuesdayHint){state.keeperTuesdayHint=true;save();}}$("speech").dataset.speaker=speaker==="Fiji"?"fiji":(q.object?.id==="jelly"||q.object?.id==="pearlArrival")?"jelly":speaker==="???"||speaker==="Nullo"?"signal":"other";$("speech").dataset.choices=String(!!q.choices&&q.i===q.lines.length-1);$("dialogue-hint").textContent=q.choices&&q.i===q.lines.length-1?(state.receiverInteractionUnlocked&&q.object?.id==="signalGhost"&&!state.transmissionCaptured?"W / S · A / D · ↑ ↓ SELECT · ENTER · MINT BUTTON: CLICK / FOCUS + E":"W / S · A / D · ↑ ↓ SELECT · ENTER CONFIRM"):"SPACE / ENTER · CONTINUE";if(q.object?.id==="signalGhost"&&q.lines[0]?.[1]==="...hello??"){if(q.i===0)explorer.expression("focus");if(q.i===1)explorer.expression("social");if(q.i===9)explorer.expression("curious");if(q.i===13)explorer.expression("social");}if(speaker==="???"&&text==="Nullo."&&state.familiarAcknowledged&&!state.nulloNameRevealed){state.nulloNameRevealed=true;state.friendshipStage="Trusting";record("nulloName");save();milestone("N U L L O","Signal Ghost","TRUSTING");}$("speaker").textContent=speaker==="Little ghost"&&state.argentNameRevealed?"Argent":speaker;typeLine(text,q.quiet&&!meta.stage);
    if(q.lines[0]?.[1]==="WAIT WAIT WAIT."){if(q.i===0){explorer.optical?.(true);sceneShot("optical");}if(q.i===6){$("receiver-film").hidden=true;sceneShot("wide");explorer.optical?.(false);}if(q.i===7)explorer.expression("excited");if(q.i===11)explorer.expression("social");}
    const optical=$("signal-optical");if(optical){optical.hidden=true;}
    const conversational=CONVERSATION_OBJECTS.includes(q.object?.id)&&CONVERSATION_SPEAKERS.includes(speaker);$("speech").dataset.thought=String(!conversational);
    
    if(q.quiet){if(meta.stage){S.stopVoice();if(/teacup.*chim|teacup chorus/i.test(text))S.porcelainChime?.(.6);}else if(text)S.quietVoice({...meta,speaker},text,Math.max(550,Array.from(text).length*32),explorer.keeperAge());}else if(meta.rosewater||meta.evening)S.stopVoice?.();else S.dialogue?.(speaker,text,{thought:!conversational,object:q.object?.id,stress:speaker==="Little ghost"&&E.stormActive(state),wonder:q.lines[0]?.[1]==="WAIT WAIT WAIT."&&q.i>=7&&q.i<=10});
    if(q.lines[0]?.[1]==="Here. Listen.")S.deckBeep?.(q.i); // continue the existing boot session, never restart per line
    const row=$("responses");row.replaceChildren();
    if(q.i===q.lines.length-1&&q.choices){
      for(const [label,fn,completed] of q.choices){const button=btn(label+(completed?" ✓":""),()=>{if(performance.now()-(q.shownAt??0)<speechHold(q))return;stopSpeech(false);fn();});if(completed){button.classList.add("dialogue-completed");button.setAttribute("aria-label",label+" — explored");}row.append(button);}
    }else row.append(btn(q.i===q.lines.length-1?"Continue":"Next  ›",advance,"primary"));
    if(meta.tapeHold){q.held=true;const b=row.firstElementChild;b.disabled=true;$("dialogue-hint").textContent="Listen…";quietHold=setTimeout(()=>{if(speech===q){q.held=false;advance();}},Math.max(1100,NulloHome.harmonicDelay()*1000));}
    else if(q.quiet&&meta.hold){q.held=true;const b=row.firstElementChild;b.disabled=true;$("dialogue-hint").textContent="";quietHold=setTimeout(()=>{if(speech===q){q.held=false;b.disabled=false;b.focus({preventScroll:true});}},meta.hold*1000);}
    else row.firstElementChild?.focus({preventScroll:true});
  }
  function advance(){
    const q=speech;if(!q||q.held||performance.now()-(q.shownAt??0)<speechHold(q))return;
    if(q.quiet&&lineFrame){cancelAnimationFrame(lineFrame);lineFrame=0;$("line").textContent=q.lines[q.i][1];S.stopVoice();return;}
    if(q.i<q.lines.length-1){q.i++;drawLine();return;}
    if(q.choices){$("responses").querySelector("button")?.click();return;}
    stopSpeech(true,!!q.eveningPlan);q.end?.();
  }
  $("end-speech").onclick=()=>{if(speechLocked())return;stopSpeech();};
  function visit(id,door=false,portalSpawn=null,doorWalk=null){
    if(clawOpen)closeClaw(false);
    stopSpeech(false);const previous=state.room;
    const complete=()=>{
      if(!transition)return;clearTimeout(loadingTimer);cancelAnimationFrame(loaderFrame);transition=null;$("crossing").hidden=true;
      changeRoom(id,previous,false,portalSpawn,doorWalk);world.focus({preventScroll:true});if(id==="shop"&&quietReady()&&!state.keeperQuietOpened&&!state.keeperQuietTalked)quietConversation(D.rooms.shop.objects.find(o=>o.id==="ghost"));
    };
    transition=complete;syncLock();
    // The unlocked front/garden portals share the already resident coast.
    // Defer until the current movement frame ends; leave arcade loading untouched.
    if(!door&&portalSpawn&&state.coonglove.accessUnlocked&&explorer.hasResidentCoast()&&
      ((previous==="quay"&&id==="coonglove")||(previous==="coonglove"&&id==="quay"))){
      queueMicrotask(complete);return;
    }
    doorWalk=null;
    const loading=()=>{
      if(!transition)return;$("crossing-name").textContent=D.rooms[id].name;$("crossing").hidden=false;
      if(!reduced()){
        previewSurface();const G=window.Tuesday3D,root=G.group(),figure=window.TuesdayModels.object(G,root,"ghost");
        const slot=$("crossing").querySelector(".loading-ghost");slot.classList.add("model-loader");slot.replaceChildren(modelCanvas);
        modelCanvas.tabIndex=-1;modelCanvas.width=128;modelCanvas.height=115;modelRenderer.setRoot(root);
        const since=performance.now();function spin(t){if(!transition)return;figure.r[1]=.3+(t-since)*.0048;
          modelRenderer.draw([0,.38,1.7],[0,.11,0],{fov:.7,density:0});loaderFrame=requestAnimationFrame(spin);}spin(since);
      }
      loadingTimer=setTimeout(complete,reduced()?70:720);
    };
    if(door&&!reduced()){explorer.openDoor();loadingTimer=setTimeout(loading,810);}else loading();
  }
  $("skip").onclick=()=>transition?.();
  function ritual(o){
    if(!has("resonance")){
      const missing=[["gesture","The little ghost is still arranging the tea."],["photo","A photograph is clipped to the memory cabinet."],["cabinet","The memory cabinet still has a little warmth in it."]].find(([id])=>!has(id));
      say([...D.things.cup.lines,["Fiji",missing?.[1]||"Give it a moment."]],{object:o});return;
    }
    if(state.cup){say([["Fiji’s journal",D.ritual[state.cup].note]],{object:o,choices:[["Read my reflection",()=>journal(true)],["Stand up",()=>world.focus()]]});return;}
    say([["Sticky Ghosts Arcade","The ghost has set a second cup beside the first. This time it waits to see what Fiji will do."]],{object:o,
      choices:Object.entries(D.ritual).map(([id,v])=>[v.label,()=>{
        state.cup=id;save();say([["Sticky Ghosts Arcade",v.text]],{object:o,
          choices:[["Write in Fiji’s journal",()=>journal(true)],["Sit a moment longer",()=>world.focus()]]});
      }])});
  }
  let dance=null,losses=0;
  const cg=()=>state.cg001;
  function stageCG(stage){cg().stage=stage;if(['escort','unlocked','complete'].includes(stage)&&!owns('pinkGlass')){state.items.push('pinkGlass');Reliquary?.recordAcquired(state,'pinkGlass',"Entrusted by the Jelly Ghost · Coonglove & Glass");}save();explorer.refresh()}
  function jellySay(lines,end,choices){
    say(lines.map(l=>typeof l==='string'?['Fiji',l]:l),{object:{id:'jelly',x:Jelly.pos[0],z:Jelly.pos[2],y:0},end,choices});
  }
  const fj=(t,cue)=>['Fiji',t,{cue}];
  function shoreStep(){
    if(!inGame||state.room!=='quay'||speech||panel.open||transition||dance)return;
    if(state.x>=43&&!cg().approachSeen){cg().approachSeen=true;save();toast('Oh.   That looks so bizarre...')}
    if(cg().stage==='approach'&&Math.hypot(state.x-51.7,state.z-22.55)<1.5)sight();
  }
  function sight(){stageCG('sighted');jellySay([fj('Hi?','rise'),fj("Oh my god. You're cute.",'peach'),fj('Was that a good thing?','laugh'),fj("Okay. I'm taking that as a good thing.",'peach')],()=>toast('E · Greet the Jelly Ghost'))}
  function contact(){
    if(cg().dance.crystalGranted&&!cg().dance.receiptAcknowledged)return receipt();
    switch(cg().stage){
    case 'approach':return sight();
    case 'sighted':return jellySay(['Are you a ghost?','That was a stupid question. Sorry.',fj("I don't think I've met one like you before.",'tilt'),fj('Wait.','still'),fj("Okay. You're doing that on purpose.",'mirror')],()=>{stageCG('topics');topics()});
    case 'topics':return topics();
    case 'light':return toast('Meridian · Inspect the mint display beside the landing.');
    default:return invite()}
  }
  function topics(){
    const list=[
      [fj('What are you doing down here?','dive'),fj("Oh. You're collecting things?",'glass'),fj('Honestly, same.','peach')],
      [fj('Do you live around here?','shelter'),fj("That's a pretty good spot, actually.",'shelter'),"You've got an ocean view and everything."],
      [fj("Can you understand what I'm saying?",'still'),fj("...Probably should've started with that.",'mirror'),fj("Okay. You're definitely fucking with me.",'laugh')]];
    const opts=list.map((lines,i)=>[lines[0][1],()=>jellySay(lines,()=>{const set=cg().topicsSeen;if(!set.includes('ABC'[i]))set.push('ABC'[i]);save();topics()}),cg().topicsSeen.includes('ABC'[i])]);
    opts.push(['Watch the traveling light',()=>jellySay([fj('Wait. What was that?','echo'),fj('You saw that too?','echo'),fj('Ohhh.','echo'),fj('Do it again.','echo')],()=>{stageCG('light');toast('Inspect the mint Meridian display beside the landing.')})],['Leave',()=>world.focus()]);
    jellySay([['Black Sand Cove','Unknown Jelly Ghost']],null,opts)
  }
  function observe(){
    if(cg().stage==='observed')return contact();
    jellySay([['Meridian','ELECTRICAL ROUTE   /   Coastal branch\nTIMING REFERENCE   /   0.45 s · 0.90 s\nLOCAL REPORT   /   Pulse detected · Read only',{cue:'echo'}],fj("I love the Meridian... it syncs with the harmonies produced from the Tidal Harps to distribute energy production through out our city... It seems like I'm all alone now though..",'echo'),fj('Okay, wait. Are you trying to light up with the meridian? You are so cute.','echo'),fj("That's not quite the same... Yours is prettier, though.",'peach'),fj('Yeah, I said it.','laugh'),"I don't know if you're copying it or if something else is happening.","But that's really cool."],()=>{stageCG('observed');invite()})
  }
  function invite(){
    losses=0;const lines=cg().firstSpeechSeen?[]:['Do you wanna dance with me?'];
    lines.push(['???','the pleasure is mine, my lady. would you like to dance tho?',{cue:'nod'}]);
    jellySay(lines,null,[['Yes',round],['Maybe another time',resumeCG]])
  }
  function resumeCG(){
    if(cg().stage!=='observed'){world.focus();return}
    jellySay([fj('Wait a second.','glass')],()=>inspect('pinkGlass',false,()=>{
      closePanel(false);jellySay([fj('I know this glass.','glass'),fj('We used to make this color. My love, Lance, was a glass sculptor here at his shop...I used to stay here with him all the time. I haven\'t had the heart to come back since the plague hit. Happened so fast... Took everyone away from me...','glass'),fj("I can't bear this pain, lil jelly. I was out of town and I haven't heard back from anyone since last Tuesday...",'glass'),fj('So many memories. I have to take care of Chalk, the cat.','glass'),fj('It looks completely different when you do that.','glass'),fj("That's actually gorgeous.",'glass'),"Oh, you're going that way?","Okay. I'm coming."],()=>{stageCG('escort');toast('She waits beside the inlet.')})
    }))
  }
  function receipt(){inspect('meridianCrystal',false,()=>{cg().dance.receiptAcknowledged=true;save();closePanel(false);resumeCG()},true)}
  function latch(id){
    if(state.coonglove.accessUnlocked)return false;
    if(cg().stage==='sighted'||cg().stage==='topics'){toast('E · Greet the Jelly Ghost','', 'and watch the traveling light with it:)');return true}
    if(cg().stage!=='escort'||id!=='coastWest'){toast(cg().stage==='escort'?'The familiar latch is on the west side.':cg().stage==='light'||cg().stage==='observed'?'The mint display is beside the landing.':'Something is moving in the water beside the landing.');return true}
    jellySay(['Huh.','Have you been hanging out here this whole time?',fj("You've got good taste.",'peach'),"Let's see if this still works."],null,[['Open the latch',()=>jellySay(["I'm gonna go inside for a little bit.","I'll come back out, though.","Don't go too far."],()=>{state.coonglove.accessUnlocked=true;stageCG('unlocked');visit('coonglove',false,TuesdayCoast.portals.coastWest.spawn)})],['Stay outside',()=>world.focus()]]);
    return true
  }
  function homecoming(){
    if(cg().stage!=='unlocked')return;
    state.x=70.13;state.z=15.78;state.yaw=state.face=0;explorer.refresh();Jelly.arrival=performance.now();
    state.coonglove.discovered=state.coonglove.firstVisitComplete=cg().jellyEncountered=true;stageCG('complete');record('jellyVisit');
    say([['Fiji','...Okay.']],{end:()=>{milestone('ENCOUNTERED','Unknown Jelly Ghost','JELLY');const owner=state;setTimeout(()=>{if(state===owner&&inGame&&!speech&&!panel.open)toast('LOCATION DISCOVERED · Coonglove & Glass')},5600)}});
    explorer.cinematic({eye:[66.7,3.38,16.7],look:[71.2,1,18.4],fov:1.35});
  }
  function stopRound(){
    const d=dance;if(!d)return;dance=null;Jelly.dancing=false;cancelAnimationFrame(d.frame);d.audio.stop();d.box.remove();Jelly.cue='';explorer.focus(null);syncLock()
  }
  function leaveDance(){if(!dance)return;stopRound();jellySay([['Chromatic Echo','Dance paused · Your wins are safe.']],null,[['Try again',round],['Move on',resumeCG]])}
  function tapDance(){
    const d=dance;if(!d)return;const t=d.audio.time();if(t-d.last<.09||t<0||t>=16.5)return;d.last=t;
    let i=d.times.findIndex((b,i)=>!d.hit.has(i)&&Math.abs(b-t)<=.18);
    if(i<0){d.stray++;d.mark.textContent='○'}else{d.hit.add(i);d.mark.textContent='✓';Jelly.pulse=performance.now();S.select()}
  }
  function round(){
    if(dance)return;
    const stats=cg().dance,times=Jelly.beats(stats.successfulRounds===1);
    const box=el('div',null,'cg-dance'),title=el('div'),rail=el('div',null,'cg-rail'),mark=btn('◇',()=>{},'cg-tap'),info=el('div'),exit=btn('Leave · E',leaveDance);
    box.append(title,rail,mark,info,exit);frame.append(box);mark.setAttribute('aria-label','Tap on the beat');mark.onpointerdown=e=>{e.preventDefault();tapDance()};mark.onclick=e=>{if(e.detail===0)tapDance()};
    const dots=times.map(()=>{const v=el('i');rail.append(v);return v});
    const audio=S.echoTrack(times),d=dance={box,mark,audio,times,hit:new Set(),stray:0,last:-10};
    explorer.focus({id:'jelly',x:Jelly.pos[0],z:Jelly.pos[2]});Jelly.dancing=true;Jelly.cue='echo';syncLock();world.focus();
    function tick(){
      if(dance!==d)return;if(document.hidden||panel.open||audio.lost())return leaveDance();
      const t=audio.time();title.textContent='CHROMATIC ECHO   /   '+(t<1.7?'9 OF 12 · UP TO 3 STRAYS':stats.successfulRounds+' OF 2 WINS');
      info.textContent='Space or tap on ◇   ·   '+d.hit.size+'/12 hits   ·   '+d.stray+' stray';
      dots.forEach((v,i)=>{let delta=times[i]-t;v.hidden=delta<-.18||delta>1.65;v.style.left=(reduced()?10+i*7:50+delta*29)+'%';v.textContent=d.hit.has(i)?'✓':Math.abs(delta)<=.18?'◆':'○'});
      const delta=Math.min(...times.map(b=>Math.abs(t-b)));mark.style.setProperty('--r',reduced()?1:1+Math.max(0,.32-delta));mark.dataset.ready=delta<=.18;
      if(t-d.last>.22)mark.textContent=delta<=.18?'◆':'◇';
      if(t<16.5){d.frame=requestAnimationFrame(tick);return}
      stopRound();const result=Jelly.score(stats,d.hit.size,d.stray);
      if(result==='gift'){state.items.push('meridianCrystal');Reliquary?.recordAcquired(state,'meridianCrystal',"Gift from the Jelly Ghost · two dance rounds");save();return jellySay([['???','this came out of the meridian one day... keep it...',{cue:'peach'}]],receipt)}
      save();if(result==='retry')losses++;
      const again=()=>{if(losses>=3)losses=0;round()};
      jellySay([['Chromatic Echo',(result==='retry'?'Try another phrase?':result==='one'?'One more win for a gift.':'Beautifully danced.')+'   '+d.hit.size+'/12 hits · '+d.stray+' stray']],null,[[losses>=3?'Keep dancing':'Dance again',again],['Move on',resumeCG]])
    }tick()
  }
  window.addEventListener('blur',leaveDance);document.addEventListener('visibilitychange',()=>{if(document.hidden)leaveDance()});
  window.addEventListener('keydown',e=>{if(!dance)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(e.key===' ')tapDance();else if(['escape','e'].includes(e.key.toLowerCase()))leaveDance()}},true);

  // CG–MEM01B. The exact foundry specimen remains on the built-in shelf.
  let rosewaterView=null,rosewaterLight=1;
  function openRosewater(){
    if(!window.Rosewater?.near(state))return;
    const first=!Rosewater.discovered(state);
    if(!state.rosewaterRecognition){
      say([["Fiji","…",{rosewater:"notice"}],["Fiji",first?"Wait... was that there earlier?":"Oh… there it is.",{rosewater:"wonder"}],["Fiji",first?"How did I just walk past this?":"Why does it feel so familiar?",{rosewater:"recognition"}]],{end:()=>{if(inGame&&Rosewater.ready(state))inspectRosewater(first,true)}});
      return;
    }
    inspectRosewater(false);
  }
  function inspectRosewater(first,recognizing=false){
    const flower=Rosewater,rendererAPI=window.GlassRender;
    if(!rendererAPI)return;
    if(first)record("rosewater");
    page("rosewater","COONGLOVE & GLASS   /   CG–MEM01C","The Pink Glass Flower");
    const stage=el("div",null,"rosewater-stage");
    if(!rosewaterView){
      let canvas=el("canvas");const render=rendererAPI.create(canvas);canvas=render.canvas||canvas;
      canvas.tabIndex=0;canvas.setAttribute("aria-label","Rosewater glass flower. Drag or press arrows to inspect, scroll or plus and minus to zoom.");
      render.update(window.GlassMesh.flower(flower.params));rosewaterView={canvas,render};
    }
    const {canvas,render}=rosewaterView;stage.append(canvas);
    const controls=el("div",null,"rosewater-lights");
    const buttons=rendererAPI.lights.map((v,i)=>{
      const b=btn(v.name,()=>{rosewaterLight=i;paint();},"");controls.append(b);return b
    });
    stage.append(controls);body.append(stage);
    let yaw=-.21,pitch=.25,zoom=1,drag=null;
    function paint(){
      if(!stage.isConnected)return;
      const rect=stage.getBoundingClientRect(),w=Math.max(1,Math.floor(rect.width*(render.kind==="WebGL"?1.3:1))),h=Math.max(1,Math.floor(rect.height*(render.kind==="WebGL"?1.3:1)));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      render.draw(rendererAPI.camera(yaw,pitch,zoom,w,h),flower.params,rendererAPI.lights[rosewaterLight]);
      stage.dataset.light=rosewaterLight;buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===rosewaterLight)));
    }
    const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
    function scale(n){zoom=limit(zoom*n,.60,2.4);paint()}
    canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId]};
    canvas.onpointermove=e=>{if(!drag||e.pointerId!==drag[2])return;yaw-=(e.clientX-drag[0])*.009;pitch=limit(pitch+(e.clientY-drag[1])*.009,-1.36,1.36);drag=[e.clientX,e.clientY,e.pointerId];paint()};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
    canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0017))};
    canvas.onkeydown=e=>{
      switch(e.key){case"ArrowLeft":case"a":yaw+=.13;break;case"ArrowRight":case"d":yaw-=.13;break;case"ArrowUp":case"w":pitch=limit(pitch+.12,-1.36,1.36);break;case"ArrowDown":case"s":pitch=limit(pitch-.12,-1.36,1.36);break;case"+":case"=":scale(1.1);break;case"-":scale(1/1.1);break;default:return}
      e.preventDefault();paint();
    };
    const row=el("div",null,"rosewater-controls");
    row.append(btn("−",()=>scale(1/1.12)),btn("+",()=>scale(1.12)),btn("Reset view",()=>{yaw=-.21;pitch=.25;zoom=1;paint()}));body.append(row);
    p("Drag to turn · Scroll to inspect closer · Change the light","small");
    p(recognizing?"“Oh… look at the little bubbles in it.”":"A hand-formed sculpture in creamy pink glass. Tiny bubbles and ripples catch the light.");
    body.append(btn("Leave it on the shelf",()=>{
      closePanel();
      if(recognizing){
        say([["Fiji","It's so pretty.",{rosewater:"tender"}],["Fiji","I think I'll leave it right here.",{rosewater:"tender"}]],{end:()=>{state.rosewaterRecognition=true;save();explorer.refresh()}});
      }
    },"primary"));
    if(!recognizing&&state.rosewaterRecognition){
      body.append(btn("Remember this moment",()=>{closePanel();say([["Fiji","…",{rosewater:"notice"}],["Fiji","Oh… there it is.",{rosewater:"wonder"}],["Fiji","It's so pretty.",{rosewater:"tender"}]],{end:()=>inspectRosewater(false)})}));
    }
    let size="";
    function frameView(){
      if(section!=="rosewater"||!panel.open)return;
      const next=stage.clientWidth+"/"+stage.clientHeight;
      if(size!==next){size=next;paint()}
      gameFrame=requestAnimationFrame(frameView);
    }
    frameView();
  }
  // CG–MEM04 — optional, reusable domestic pauses.
  function openEvening(id){
    const p=OrdinaryEvening.near(state,TuesdayCoast).find(v=>v.id===id);
    if(!p)return;
    if(state.evening?.moments.includes(id)){beginEveningRest(p);return;}
    // The first line accompanies the seated / observant pose. Thereafter the
    // same spot is available as a purely wordless experience.
    const text=id==="listen"&&stereo?.playing?p.playing:p.thought;
    say([["Fiji",text,{evening:true}]],{end:()=>beginEveningRest(p)});
    speech.eveningPlan=p;
    explorer.eveningMoment(p);
  }
  // Chalk's accident in the greenhouse: Fiji mops up the puddle once; it stays gone.
  function cleanChalkPuddle(){
    if(!window.AngelChalk?.cleanPuddle?.(state))return;
    explorer.refresh();save();S.chime?.();
    toast("Puddle cleaned up.");
    say([["Fiji","Eww. Okay, Chalk. This is exactly why you have a litter box now."]]);
  }
  // Chalk's optional pause: the same seat and camera style as An Ordinary Evening.
  function openChalkSit(){
    const p=window.AngelChalk?.sitNear?.(state,TuesdayCoast);
    if(!p)return;
    if(AngelChalk.happened(state,"sit")){beginEveningRest(p);return;}
    say([["Fiji",p.thought,{evening:true}]],{end:()=>beginEveningRest(p)});
    speech.eveningPlan=p;
    explorer.eveningMoment(p);
  }
  let eveningSnuggle=null;
  function eveningPlan(){return explorer?.eveningPlan?.()||eveningRest||null}
  function eveningAreaLabel(plan){
    if(!plan||plan.id!=="bed")return plan?.title||"";
    if(plan.edge==="top")return "On the bed";
    if(plan.edge==="foot")return "The bedside · foot of the bed";
    return "The bedside · "+(plan.edge==="left"?"left":"right")+" side of the bed";
  }
  function updateEveningUI(){
    if(!eveningRest)return;
    const plan=eveningPlan(),bed=eveningRest.id==="bed",snap=bed?eveningSnuggle:null,rest=$("evening-rest");
    rest.dataset.snuggle=snap?snap.kind:"";
    $("evening-finish").hidden=!bed||!!state.evening?.closed;
    $("evening-exit").textContent=eveningRest.exit;
    if(!bed){rest.dataset.snuggle="";$("evening-bedmap").hidden=true;$("evening-nuzzle").hidden=true;$("evening-hug").hidden=true;$("evening-place").textContent=eveningRest.title;return;}
    $("evening-bedmap").hidden=!!snap;
    const op=!snap&&plan?OrdinaryEvening.snuggle(state,plan,TuesdayCoast):null;
    $("evening-nuzzle").hidden=$("evening-hug").hidden=!op;
    if(op){$("evening-nuzzle").textContent="Nuzzle "+op.name+" · 3s";$("evening-hug").textContent="Lie down & hug "+op.name+" · 5s";}
    $("evening-place").textContent=snap?(snap.kind==="hug"?"Lying down with ":"Snuggling ")+snap.name+"… · E to get up":eveningAreaLabel(plan);
  }
  function beginEveningRest(p){
    if(!inGame||!explorer.eveningMoment(p))return;
    if(OrdinaryEvening.IDS.includes(p.id))OrdinaryEvening.remember(state,p.id);
    else if(p.id==="chalk")window.AngelChalk?.remember?.(state,"sit");
    save();eveningRest=p;eveningSnuggle=null;
    $("evening-rest").hidden=false;frame.classList.add("evening-resting");updateEveningUI();syncLock();
    $("evening-exit").focus({preventScroll:true});
  }
  function endEveningRest(refocus=true){
    if(!eveningRest)return;
    eveningRest=null;eveningSnuggle=null;$("evening-rest").dataset.snuggle="";explorer?.clearEveningMoment?.();
    $("evening-rest").hidden=true;frame.classList.remove("evening-resting");syncLock();explorer?.refresh();
    if(refocus&&inGame&&!panel.open&&!transition)world.focus({preventScroll:true});
  }
  function startSnuggle(kind){
    if(!eveningRest||eveningRest.id!=="bed"||eveningSnuggle||panel.open)return;
    if(!explorer?.snuggle?.(null,kind))toast("Sit next to a plushie on the bed first.");
  }
  function chooseEveningSeat(lx,lz){
    if(!eveningRest||eveningRest.id!=="bed")return;
    if(!explorer?.seatBed?.(lx,lz))return;
    closePanel(false);updateEveningUI();explorer.refresh();world.focus({preventScroll:true});
  }
  function openEveningBedMap(){
    if(!eveningRest||eveningRest.id!=="bed"||!eveningPlan())return;
    const plan=eveningPlan(),cur=plan.local||{x:0,z:1.57},frame=OrdinaryEvening.bedFrame(TuesdayCoast);
    let cursor={x:cur.x,z:cur.z};
    page("bedmap","CG–MEM04 · The bedside","Move on bed");
    p("Tap the bed or a plushie. Arrow keys move the marker; Enter sits.","small");
    const board=el("div",null,"bed-board");board.tabIndex=0;board.setAttribute("role","application");
    board.setAttribute("aria-label","Bed seat picker. Use arrow keys to move the seat marker and Enter to sit. Tap the bed to sit there.");
    board.append(el("span","HEADBOARD","bed-head"),el("span","","bed-pillow bed-pillow-a"),el("span","","bed-pillow bed-pillow-b"));
    const cursorEl=el("span","","bed-cursor");board.append(cursorEl);
    const bedNames=[];
    for(const [id,place] of Object.entries(state.plushies||{})){
      if(place?.spot!=="bed"||!owns(id))continue;
      const at=TuesdayCoast.plushies?.position?.(id,place,state);if(!at||at.surface!=="residence")continue;
      const [lx,lz]=OrdinaryEvening.bedLocal(frame,at.x,at.z),name=D.plushies?.[id]?.name||id;bedNames.push(name);
      const marker=btn("",e=>{e.stopPropagation();chooseEveningSeat(lx,lz+0.42);},"bed-plush");
      marker.style.left=((Math.max(-1.82,Math.min(1.82,lx))+1.9)/3.8*100)+"%";marker.style.top=((lz+1.675)/3.35*100)+"%";marker.title="Sit near "+name;marker.setAttribute("aria-label","Sit near "+name);
      marker.append(iconImg(id));board.append(marker);
    }
    const wrap=el("div",null,"bed-map");wrap.append(board);body.append(wrap);
    const legend=el("div",null,"bed-map-legend"),label=el("span","","bed-seat-label");label.id="bed-seat-label";legend.append(label);
    const key=el("span",bedNames.length?"Plushies on the bed: "+bedNames.join(" · "):"No plushies are on the bed yet.","bed-plush-key");legend.append(key);body.append(legend);
    function snapCursor(){const s=OrdinaryEvening.bedSeatLocal(cursor.x,cursor.z);cursor={x:s.x,z:s.z};cursorEl.style.left=(6+(s.x+1.9)/3.8*88)+"%";cursorEl.style.top=(6+(s.z+1.675)/3.35*88)+"%";label.textContent=s.area==="top"?"On the duvet · legs rest on the bed":s.area==="foot"?"Foot edge · legs hang over":(s.x<0?"Left":"Right")+" side · legs hang over";}
    snapCursor();
    const quick=el("div",null,"actions bed-quick");
    [[0,1.57,"Foot edge"],[-1.72,-.45,"Left side"],[1.72,-.45,"Right side"],[0,.2,"Middle of bed"]].forEach(([x,z,text])=>quick.append(btn(text,()=>chooseEveningSeat(x,z))));
    body.append(quick);
    board.addEventListener("click",e=>{
      if(e.target.closest?.(".bed-plush"))return;
      const r=board.getBoundingClientRect();if(!r.width||!r.height)return;
      chooseEveningSeat(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*3.8-1.9,Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*3.35-1.675);
    });
    board.addEventListener("keydown",e=>{
      if(e.target!==board)return;
      const step=.25;let dx=0,dz=0;
      if(e.key==="ArrowLeft")dx=-step;else if(e.key==="ArrowRight")dx=step;else if(e.key==="ArrowUp")dz=-step;else if(e.key==="ArrowDown")dz=step;
      if(dx||dz){e.preventDefault();cursor.x=Math.max(-1.9,Math.min(1.9,cursor.x+dx));cursor.z=Math.max(-1.675,Math.min(1.675,cursor.z+dz));snapCursor();return;}
      if(e.key==="Enter"){e.preventDefault();chooseEveningSeat(cursor.x,cursor.z);}
    });
  }
  $("evening-bedmap").onclick=openEveningBedMap;
  $("evening-nuzzle").onclick=()=>startSnuggle("nuzzle");
  $("evening-hug").onclick=()=>startSnuggle("hug");
  $("evening-face").onclick=()=>explorer.eveningFace();
  $("evening-exit").onclick=()=>endEveningRest();
  $("evening-menu").onclick=()=>pause();
  $("evening-finish").onclick=()=>{
    if(eveningRest?.id!=="bed"||state.evening?.closed)return;
    OrdinaryEvening.close(state);record("ordinaryEvening");save();endEveningRest(false);
    say([["Fiji","I think that's enough for tonight.",{evening:true}]]);
  };
  function interact(){
    if(quietCompanion&&!speech){endQuietCompany();return;}
    if(eveningRest||panel.open||speech||transition||deckPending||!inGame||clawOpen)return;
    if(clawHolo&&clawHolo.invite()){playClaw();return;}
    const o=nearby[nearIndex];if(!o)return;
    if(o.id==="treasureBox")return keepsakeBoxPage();
    if(o.id.startsWith("treasurePick:")){const id=o.id.slice(13),at=Inhabiting.position(id,state.plushies?.[id],state);if(Inhabiting.hold(state,id,true)){explorer.refreshPlushies();explorer.treasureGesture("pick",id,at);save();S.chime?.();toast("Holding "+D.plushies[id].name);}return;}
    if(o.id.startsWith("treasurePlace:")){const [,spot,slot]=o.id.split(":");const id=Inhabiting.state(state).held;const at=Inhabiting.place(state,spot,slot===undefined?undefined:+slot);if(at){explorer.refreshPlushies();explorer.treasureGesture("place",id,at);save();S.chime?.();toast(D.plushies[id].name+" · Settled in");}return;}
    if(o.id.startsWith("treasureRotate:")){const id=o.id.slice(15);if(Inhabiting.rotate(state,id,Math.PI/4)){explorer.refreshPlushies();save();S.chime?.();toast(D.plushies[id].name+" · Rotated 45°");}return;}
    if(o.id==="atlasShelf")return openAtlas();
    if(o.id==="atlasShelfCarry")return toggleShell();
    if(o.id==="rosewater")return openRosewater();
    if(o.id.startsWith("evening:"))return openEvening(o.id.slice(8));
    if(o.id==="chalk:sit")return openChalkSit();
    if(o.id==="chalk:clean")return cleanChalkPuddle();
    if(o.id==="botFoundry")return foundry(0);
    if(o.id.startsWith("botTray"))return openGarden(Number(o.id.slice(7)));
    if(o.id==="poolSwitch")return cyclePool();
    if(o.id==="lanceStereo")return openStereo();
    if(o.id==="bedsideLamp")return openBedsideLamp();
    if(o.id==="plushies")return plushiesPage();
    if(Mob){
      const mount=Mob.mounts.find(m=>m.anchor===o.id);if(mount)return boardPanel(mount.id);
    }
    if(o.id==="jg"||o.id==="jgHome")return contact();
    if(o.id==="meridian")return observe();
    if((o.id==="coastWest"||o.id==="coastNorth")&&latch(o.id))return;
    const id=o.id,portal=window.TuesdayCoast?.portals[id];if(portal){
      // Nacre Promenade build 1 (28 Dec 2026): a ridden board comes through the cove mouth
      // and promenade gates and parks beside her on the far side.
      if((id==="coveGate"||id==="promenadeGate")&&portal.spawn){
        if(explorer.isRiding&&explorer.isRiding()){if(explorer.parkRide)explorer.parkRide();if(Mob.parkBeside)Mob.parkBeside(state,portal.room,portal.spawn);if(explorer.syncBoard)explorer.syncBoard();}
      }
      visit(portal.room,false,portal.spawn);return;}const passages={stairs:"upstairs",merchDoor:"merch",exit:"quay",downstairs:"shop",roofDoor:"roof",roofExit:"upstairs",merchExit:"shop"};
    if(passages[id]){visit(passages[id]);return;}
    if(id==="door"){
      say([["Fiji",E.stormActive(state)?"Okay, back inside. It’s getting wild out here.":"There it is."]],{object:o,
        choices:[["Turn right & enter",()=>visit("shop",true)],["Keep walking",()=>world.focus()]]});return;
    }
    if(id==="ghost"){keeperConversation(o);return;}
    if(id==="keeperMemory"){const event=D.things.ghost;say(event.lines,{object:{...o,id:"ghost"},end:()=>record(event.entry)});return;}
    if(id==="quayGate"){if(!state.coonglove?.accessUnlocked)return;if(window.TuesdayCoast?.openQuayGate?.(state.z)){S.chime?.();toast("Gulf gate · open");}return;}
    if(id==="serviceGate"){serviceGate(o);return;}
    if(id==="signalGhost"){signalGhost(o);return;}
    if(id==="nulloLounge"){loungeNullo(o);return;}
    if(id==="nulloRoof"||id==="nulloArcade"){nulloCompanion(o,id==="nulloRoof"?"roof":"arcade");return;}
    if(id==="swimmingComma"){observeComma(o);return;}
    if(id==="nulloPier"){nulloCompanion(o,"pier");return;}
    if(id==="nulloPierQuiet"){startQuietCompany();return;}
    if(id==="nulloQuiet"){startQuietCompany();return;}
    if(id.startsWith("loungeSit:")){startQuietCompany(id.slice(10));return;}
    if(id==="nulloCassette"||id==="nulloDeck"){nulloCassette(o);return;}
    if(id==="tvPower"||id==="tvChannel"||id==="tvVolume"){tvAction({tvPower:"power",tvChannel:"channel",tvVolume:"volume"}[id]);return;}
    if(id==="radio"){const playing=LoungeObjects.toggle(state,prefs,inGame);if(playing)record("radio");save();explorer.refresh();toast(playing?"The Distance Between Notes · play":"Chamber music · paused");return;}
    if(["nulloPhone","nulloClock","nulloHourglass"].includes(id)){const v=explorer.loungeObject(id);save();if(id==="nulloClock"){toast("Clock · "+LoungeObjects.names[v.clockColor]);return;}if(id==="nulloPhone"&&v.phoneOpen&&!v.phoneTalk&&companionPresent()){const ls=explorer.loungeStatus();if(ls?.ghost&&Math.hypot(ls.ghost.x-state.x,ls.ghost.z-state.z)<3.2){say([["Fiji","Does this still work?"],["Nullo","In several respects."],["Fiji","Can you call anyone?"],["Nullo","Not in that respect."]],{object:NulloHome.ghost,end:()=>{v.phoneTalk=true;save();}});}}return;}
    if(id==="tvFragment"){inspectTvFragment(o);return;}
    if(id==="receiver"){activateDeck();return;}
    if(id==="game"){tuner();return;}
    if(id==="cup"){ritual(o);return;}
    if(id==="tape"||id==="charm"){inspect(id,true);return;}
    const event=D.things[id];if(!event)return;
    if(id==="raccoon"){
      if(owns("token")){say([["Coastal Alley","Now it’s polishing a bottle cap. The receipt is still under one paw."]],{object:o});return;}
      say(event.lines,{object:o,choices:[["Pocket the tideglass token",()=>{
        record("raccoon");if(!owns("token")){state.items.push("token");Reliquary?.recordAcquired(state,"token","Gift from the alley raccoon · Coastal Alley");}record("token");save();S.chime();inspect("token",false,null,true);
      }],["Leave it here",()=>{record("raccoon");world.focus();}]]});return;
    }
    say(event.lines,{object:o,end:()=>{
      const before=has("resonance"),added=record(event.entry);
      if(added&&(before||!has("resonance")))toast("Journal · "+D.entries[event.entry][0]);
    }});
  }
  // Personal boards are scene objects, not purchasable inventory items.
  const rideKeys=new Set(["w","a","s","d","arrowup","arrowleft","arrowdown","arrowright","q","f","g","e","shift"," ","c","x","r","v","1","2","3","4","5","6"]);
  let mobPanel=null,mobInfo=null;
  function renderMobPanels(info){
    const n=$("mobility-hud"),hudToggle=$("mob-hud-toggle"),tip=$("move-tip"),tipToggle=$("mob-tip-toggle"),camToggle=$("mob-cam-toggle"),camLabel=$("mob-cam-label");
    const far=state.mobility?.camera==="far",camTitle=far?"Camera · far view (click for the close chase view)":"Camera · close view (click for the zoomed-out view)";
    if(camToggle){camToggle.hidden=!info;camToggle.setAttribute("aria-pressed",String(far));camToggle.setAttribute("aria-label",camTitle);camToggle.title=camTitle;}
    if(camLabel)camLabel.textContent=far?"Camera · Far":"Camera";
    if(n)n.hidden=!info||mobPanel!=="hud";
    if(tip)tip.hidden=!!info&&mobPanel!=="tip";
    if(hudToggle){const open=!!info&&mobPanel==="hud",label=open?"Hide hoverboard panel":"Show hoverboard panel";hudToggle.hidden=!info;hudToggle.setAttribute("aria-expanded",String(open));hudToggle.setAttribute("aria-label",label);hudToggle.title=label;}
    if(tipToggle){const open=!!info&&mobPanel==="tip",label=open?"Hide ride controls guide":"Show ride controls guide";tipToggle.hidden=!info;tipToggle.setAttribute("aria-expanded",String(open));tipToggle.setAttribute("aria-label",label);tipToggle.title=label;}
    frame.classList.toggle("mob-hud-open",!!info&&mobPanel==="hud");
  }
  // Highest Vanity Split hold (22 Dec 2026): only a clean split on normal air time
  // counts. A split on the Lido Sunwheel launch has no timer and never counts here.
  // The best time is kept in local storage and shown in the High scores section.
  const FLEX_BEST_KEY="angelmech.mobility.flexBest";let flexBestMs=0,flexRecordMs=0;
  try{const raw=typeof localStorage!=="undefined"?localStorage.getItem(FLEX_BEST_KEY):null,got=raw?JSON.parse(raw):null;if(got&&Number.isFinite(got.ms))flexBestMs=Math.max(0,Math.round(got.ms));}catch(e){}
  function noteFlexBest(t){
    const fl=t&&t.flexLast;if(!fl||!fl.clean||fl.wheel||!Number.isFinite(fl.ms))return;
    if(fl.ms>flexBestMs){flexBestMs=Math.round(fl.ms);flexRecordMs=flexBestMs;try{if(typeof localStorage!=="undefined")localStorage.setItem(FLEX_BEST_KEY,JSON.stringify({ms:flexBestMs}));}catch(e){}}
  }
  // Ride cue panels (24 Dec 2026). Level 1 (learn): beginner commands that appear
  // only at the moment they help, then "End tutorial?" after ten minutes of riding.
  // Level 2 (judge): the judge feed that stays while riding, with a small ×. It shows the newest trick lines up to the saved line limit (2 by default; the live line takes one slot when it runs).
  // Cue panel layout (24 Dec 2026): the Level 1 and Level 2 panels can be dragged by
  // their body or title bar and resized from the corner grip. The place and size are
  // kept per panel in local storage, so they survive a reload; "Reset panel positions
  // and sizes" in Settings clears them. Placed panels use position:fixed, so #ride-cues
  // has no transform (margin auto centring) and the first drag pins every visible panel
  // at its current screen place: a dropped panel lands exactly under the pointer.
  const CUE_LAYOUT_KEY="angelmech.cueLayout",CUE_PANEL_IDS=["cue-tutorial","cue-judge"];
  let cueLayout={};
  try{const raw=typeof localStorage!=="undefined"?localStorage.getItem(CUE_LAYOUT_KEY):null,got=raw?JSON.parse(raw):null;if(got&&typeof got==="object")for(const id of CUE_PANEL_IDS){const l=got[id];if(l&&[l.x,l.y,l.w,l.h].every(Number.isFinite))cueLayout[id]={x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.w),h:Math.round(l.h)};}}catch(e){}
  function saveCueLayout(){try{if(typeof localStorage!=="undefined")localStorage.setItem(CUE_LAYOUT_KEY,JSON.stringify(cueLayout));}catch(e){}}
  function cueClamp(l){
    const vw=typeof innerWidth==="number"?innerWidth:1280,vh=typeof innerHeight==="number"?innerHeight:800,minW=220,minH=56;
    const w=Math.min(Math.max(Math.round(l.w||380),minW),Math.max(minW,vw-8)),h=Math.min(Math.max(Math.round(l.h||96),minH),Math.max(minH,vh-8));
    return {x:Math.min(Math.max(Math.round(l.x||0),4),Math.max(4,vw-w-4)),y:Math.min(Math.max(Math.round(l.y||0),4),Math.max(4,vh-h-4)),w,h};
  }
  function applyCueLayout(panel,id){
    if(!panel||!panel.style)return;
    const l=cueLayout[id];
    if(l){const c=cueClamp(l);panel.style.position="fixed";panel.style.left=c.x+"px";panel.style.top=c.y+"px";panel.style.width=c.w+"px";panel.style.height=c.h+"px";panel.style.right="auto";panel.style.bottom="auto";panel.style.maxHeight="none";panel.style.transform="none";panel.style.margin="0";panel.classList.add("cue-placed");}
    else{for(const k of ["position","left","top","width","height","right","bottom","maxHeight","transform","margin"])panel.style[k]="";if(panel.classList.contains("cue-placed"))panel.classList.remove("cue-placed");if(panel.classList.contains("cue-dragging"))panel.classList.remove("cue-dragging");}
  }
  function resetCueLayout(){cueLayout={};saveCueLayout();for(const id of CUE_PANEL_IDS)applyCueLayout($(id),id);}
  function initCuePanel(panel,id){
    if(!panel||typeof panel.addEventListener!=="function"||panel.dataset.cueDrag==="1")return;
    panel.dataset.cueDrag="1";panel.classList.add("cue-can-move");
    if(!panel.title)panel.title="Drag to move · pull the corner grip to resize";
    const grip=el("button",null,"cue-grip");grip.type="button";grip.tabIndex=-1;grip.setAttribute("aria-label","Resize panel");grip.title="Drag the corner to resize";panel.append(grip);
    let drag=null;
    const begin=(ev,resize)=>{
      if(ev.button!==undefined&&ev.button>0)return;
      if(!cueLayout[id]){
        for(const pid of CUE_PANEL_IDS){const pn=$(pid);if(pn&&!cueLayout[pid]){const rc=pn.getBoundingClientRect();if(rc.width>0&&rc.height>0)cueLayout[pid]=cueClamp({x:rc.left,y:rc.top,w:rc.width,h:rc.height});}}
      }
      if(!cueLayout[id]){const r=panel.getBoundingClientRect();cueLayout[id]=cueClamp({x:r.left,y:r.top,w:r.width,h:r.height});}
      for(const pid of CUE_PANEL_IDS)applyCueLayout($(pid),pid);
      const l=cueLayout[id];drag={resize,px:ev.clientX,py:ev.clientY,x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.w),h:Math.round(l.h)};
      panel.classList.add("cue-dragging");try{panel.setPointerCapture(ev.pointerId);}catch(e){}
      if(ev.preventDefault)ev.preventDefault();if(ev.stopPropagation)ev.stopPropagation();
    };
    panel.addEventListener("pointerdown",ev=>{
      const t=ev.target;
      if(t&&typeof t.closest==="function"){
        if(t.closest(".cue-grip")){begin(ev,true);return;}
        if(t.closest("button,a,input,select,textarea,label"))return;
        const sc=t.closest(".cue-feed,.cue-end");
        if(sc&&sc.scrollHeight>sc.clientHeight+1&&ev.offsetX>=sc.clientWidth)return;
      }
      begin(ev,false);
    });
    panel.addEventListener("pointermove",ev=>{
      if(!drag)return;
      if(ev.buttons===0&&ev.pointerType!=="touch"){end(ev);return;}
      const dx=ev.clientX-drag.px,dy=ev.clientY-drag.py,raw=drag.resize?{x:drag.x,y:drag.y,w:drag.w+dx,h:drag.h+dy}:{x:drag.x+dx,y:drag.y+dy,w:drag.w,h:drag.h},c=cueClamp(raw);
      // A move keeps the saved size even in a smaller window; a resize saves the clamped size.
      cueLayout[id]=drag.resize?c:{x:c.x,y:c.y,w:Math.max(220,Math.round(raw.w)),h:Math.max(56,Math.round(raw.h))};
      applyCueLayout(panel,id);
    });
    const end=ev=>{if(!drag)return;drag=null;panel.classList.remove("cue-dragging");saveCueLayout();try{panel.releasePointerCapture(ev.pointerId);}catch(e){}};
    panel.addEventListener("pointerup",end);panel.addEventListener("pointercancel",end);panel.addEventListener("lostpointercapture",end);
  }
  if(typeof window!=="undefined"&&typeof window.addEventListener==="function")window.addEventListener("resize",()=>{for(const id of CUE_PANEL_IDS)applyCueLayout($(id),id);});
  let judgeHidden=false,tutHidden=false,cueRows=[];
  function finishTutOffer(){if(state.mobility&&state.mobility.tutOffer!==2){state.mobility.tutOffer=2;if(typeof save==="function")save();}}
  function setRideTutorialPreference(on){
    prefs.rideTutorial=on;
    if(typeof setting==="function")setting("rideTutorial",on);else if(!on)finishTutOffer();
  }
  function clearCueNode(n){if(!n)return;if(typeof n.replaceChildren==="function")n.replaceChildren();else n.children=[];}
  function setCueRow(row,e,i){
    if(!row)return;clearCueNode(row);row.hidden=!e;
    row.className="cue-feed-row"+(e&&e.tone?" cue-"+e.tone:"");
    row.style.opacity=String(Math.max(.42,1-i*.16));
    if(!e)return;
    if(e.tag)row.append(el("span",e.tag,"cue-mini-tag"));
    row.append(el("b",e.text,"cue-text"));
    if(e.detail)row.append(el("small",e.detail,"cue-detail"));
    if(e.record)row.append(el("span","NEW RECORD","cue-record"));
  }
  function renderRideCues(info){
    const wrap=$("ride-cues"),tut=$("cue-tutorial"),judge=$("cue-judge"),endBox=$("cue-tut-end"),feedEl=$("cue-feed"),liveEl=$("cue-live"),idle=$("cue-idle"),tag=$("cue-tut-tag"),main=$("cue-tut-main"),sub=$("cue-tut-sub");
    if(!wrap||!tut||!judge)return;
    // Judge rows follow the Customize setting (1 to 6 lines, default 2); the live line shares the cap.
    const rows=Math.min(6,Math.max(1,Math.round(prefs.cueRows||2)));
    if(feedEl&&(feedEl.children.length!==rows||cueRows.length!==rows)){clearCueNode(feedEl);for(let i=0;i<rows;i++)feedEl.append(el("div",null,"cue-feed-row"));cueRows=Array.from(feedEl.children);}
    applyCueLayout(tut,"cue-tutorial");applyCueLayout(judge,"cue-judge");
    const on=!!info&&prefs.rideTutorial!==false,cue=info&&info.cue?info.cue:null,rt=(info&&info.rideTime)||0;
    // End tutorial offer (24 Dec 2026): it happens once, after the first ten minutes of riding, and is saved as state.mobility.tutOffer in the memory card. It then stays in the tutorial panel, ride after ride and after reloads, until the player removes it: End tutorial (or the Settings toggle) ends the tutorial, Keep tutorial keeps it, and either way the offer is done and never returns.
    let offer=(state.mobility&&state.mobility.tutOffer)||0;if(on&&rt>=600&&offer===0){offer=1;if(state.mobility){state.mobility.tutOffer=1;if(typeof save==="function")save();}}
    // Tutorial panel stays up (28 Dec 2026): while riding with the tutorial on, the panel stays on screen even with no cue. With no message it is a small strip that says TUTORIAL with its own × (hides the panel for this ride, like the judge ×).
    const prompt=on&&offer===1,showTut=on&&!tutHidden;
    tut.hidden=!showTut;if(endBox)endBox.hidden=!showTut||!prompt;if(tut.classList)tut.classList.toggle("cue-mini",showTut&&!cue);
    if(showTut){
      if(cue&&tag&&main){tag.textContent="LEVEL 1 · "+(cue.tag||"LEARN");main.textContent=cue.text||"";main.hidden=false;if(sub){sub.textContent=cue.sub||"";sub.hidden=!cue.sub;}}
      else{tag.textContent="TUTORIAL";main.hidden=true;sub.hidden=true;}
      endBox.hidden=!prompt;
    }
    const judgeOn=!!info&&!judgeHidden;judge.hidden=!judgeOn;
    if(judgeOn){
      const feed=(info.feed||[]).slice(-rows).reverse(),live=info.live||null,slots=live?Math.max(0,rows-1):rows;
      for(let i=0;i<rows;i++){
        const e=i<slots?feed[i]||null:null,rec=!!(e&&e.ms&&!e.wheel&&e.ms===flexRecordMs&&e.ms===flexBestMs);
        setCueRow(cueRows[i],e?{...e,record:rec}:null,i);
      }
      if(liveEl){liveEl.hidden=!live;clearCueNode(liveEl);if(live){if(live.tag)liveEl.append(el("span",live.tag,"cue-mini-tag"));liveEl.append(el("b",live.text||"","cue-text"));if(live.detail)liveEl.append(el("small",live.detail,"cue-detail"));}}
      if(idle)idle.hidden=!!(feed.length||live);
    }
    wrap.hidden=!showTut&&!judgeOn;
  }
  function rideHUD(info){
    syncAtlasButton();    if(!Mob||!$("mobility-hud"))return;
    const n=$("mobility-hud"),touch=$("mob-touch"),quay=state.room==="quay";
    // Ride panel open by default (28 Dec 2026): every new ride starts with the side
    // panel open; the three-line toggle closes it and it stays closed until the next ride.
    const newRide=!!info&&!mobInfo;mobInfo=info||null;if(!info)mobPanel=null;else if(newRide)mobPanel="hud";
    renderMobPanels(mobInfo);touch.hidden=!info;frame.classList.toggle("mob-riding",!!info);syncWalkHint();
    if(info)$("move-tip").textContent="W/S drive · air: release W, tap W for a hover burst, then F: Moonloop backflip (F works for 0.65s after the burst) · S: hold to brake at any speed; S tap under 18 km/h: reverse; S double-tap: fast reverse up to 100 km/h; S + A or S + D at 18 km/h and over: Moonball carve; S held at stop: reverse · W+S polarity lock (emergency brake at any speed) · A/D steer · Q air, hold in air to lift · F/G flip/grab · F+G: Seraph Sling · 1–6 air tricks, pair digits to fuse · Shift+F halo · E latch, E+C/X rail/magnet spin · E+R at a bowl rim: Moonwheel (press early or in the air; faster at high speed, magnetized to the rim, dives back in) · C/X spin, Space+C/X perfect landing sync · R Ophanim Retrospin · V Vanity Split: only in the air just after an R spin (Ophanim Retrospin), a Halo spin or a Moonloop — hold V for the splits with the board behind her back; let go before she gets too close to the ground to score the held seconds, hold too long and she falls and gets back up · Space hop/brace · Luxury Combo: land a Halo spin, Moonloop or Moonwheel perfectly, complete a Moonball carve and lock a C/X landing spin with Space at LOCK NOW while the flow is live (arms behind back, extra chromatic trails and sparks) · J reset route · follow the glowing dive arrows into the bowls · Lido Sunwheel (the spinning wheel on the checkered dance floor): it launches her up in a fast spin, W flies forward in the air, and a Vanity Split there has no timer and no high score · Hold K + L for 0.6 seconds: step off at a full stop with polarity lock (W + S) and park the board in the world";
    else if((state.room==="quay"||state.room==="freeride")&&state.mobility?.selected)$("move-tip").textContent="W A S D / scroll to walk · hold K + L for 0.6 seconds to mount · hold K for 2 seconds to carry or set down"+(explorer?.isCarrying?.()?" · board carried at her side":"");
    else if(explorer?.isCarrying?.()||(state.mobility?.parked&&state.mobility.parked.room===state.room))$("move-tip").textContent="W A S D / scroll to walk · hold K for 2 seconds to "+(explorer?.isCarrying?.()?"set down":"pick up")+" the board"+(state.room==="quay"||state.room==="freeride"?" · hold K + L to mount":"");
    else $("move-tip").innerHTML='W A S D / scroll to walk <span>·</span> drag to look';
    if(!info){judgeHidden=tutHidden=false;renderRideCues(null);updatePrompt();return;}
    const {profile,sim:t,notice,route}=info,tele=t.telemetry,gs=t.groundSpin,airLiftBoard=(Mob.params(profile.id)?.airLiftTime||0)>0;
    $("mob-owner").textContent=profile.owner.toUpperCase()+" / NMF";$("mob-board").textContent=profile.name;$("mob-style").textContent=profile.style;
    $("mob-speed").textContent=Math.round(t.speed*3.6);$("mob-mode").textContent=tele.luxuryCombo?"LUXURY COMBO":t.reverse?"REVERSE":(tele.mode||"Hover").toUpperCase();
    const loopReady=!!tele.moonloopReady,wHeld=!!(t.previous&&t.previous.w);
    const loopHint=wHeld?"RELEASE W, TAP W, THEN F · MOONLOOP":"TAP W THEN F · MOONLOOP";
    const airCue=t.airborne?(loopReady?"F · MOONLOOP READY · "+(tele.airBursts??0)+" BURSTS LEFT":tele.overheadReady?loopHint+" · SHIFT+F HALO READY":loopHint+" · F/G TRICK · "+(tele.airBursts??0)+" W BURSTS"):tele.overheadReady?"SHIFT + F · HALO READY":"F / G · FLIP / GRAB";
    const cart=t.rimCartwheel,cartReady=!!tele.rimCartwheelReady,cartNear=!!(tele.rimCartwheelNear||tele.rimCartwheelArmed);
    const cartRate=cart?Math.round((cart.spinRate||0)*180/Math.PI):Math.round(tele.rimCartwheelRate||0);
    const cartCue=cart?"E + R · MOONWHEEL · "+Math.round((cart.progress||0)*100)+"% · "+cartRate+"°/s":cartReady?"E + R · MOONWHEEL READY":cartNear?"E + R · MOONWHEEL · "+(tele.rimCartwheelArmed?"ARMED · ":"")+(tele.rimCartwheelReason||"GET READY"):"";
    const latchCue=(cart?cartCue:t.latchSpin?((t.latchSpin.kind==="rail"?"RAIL":"MAGNET")+" SPIN · "+String(t.latchSpin.entry.name).toUpperCase()+" · "+Math.round((t.latchSpin.progress||0)*100)+"%"):t.wall?"E · WALL LATCHED · C WHIP / X ROTOR":t.rail?"E · RAIL GRIND · C WHIP / X ROTOR":cartReady?cartCue:tele.wallReady||tele.railReady?"E NOW · MAGNETIC LATCH":cartNear?cartCue:"HOLD E · MAGNETIC LATCH");
    const luxDone=Array.isArray(tele.luxuryParts)?tele.luxuryParts:[false,false,false],luxCue=["AIR","CARVE","C/X LOCK"].map((l,i)=>luxDone[i]?"["+l+"]":l).join(" · ");
    const cues=[
      [t.wall||t.rail||tele.cornerReady?"Q · VAULT":airLiftBoard&&t.airborne?(t.telemetry.boost>20?"Q · AIR LIFT":"HOLD Q · AIR LIFT"):"Q · AIR",!!(t.wall||t.rail||tele.cornerReady||airLiftBoard&&t.airborne&&t.telemetry.boost>20)],
      [tele.mode==="Polarity lock"?"W + S · POLARITY LOCK AT ANY SPEED":"W + S · POLARITY LOCK · EMERGENCY STOP",tele.mode==="Polarity lock"],
      [airCue,!!(loopReady||tele.overheadReady||t.airborne)],
      [latchCue,!!(t.rimCartwheel||cartReady||cartNear||t.latchSpin||t.wall||t.rail||tele.wallReady||tele.railReady)],
      [t.maneuver?("AIR TRICK · "+(t.maneuver.fused?"FUSION · ":"")+String(t.maneuver.name).toUpperCase()+" · "+Math.round((t.maneuver.progress||0)*100)+"%"):(tele.airTricks&&tele.airTricks.length?"1–6 READY · "+tele.airTricks.join(" ")+" · PAIR TO FUSE":"1–6 · AIR TRICKS · "+(t.airborne?"NEED CLEARANCE / SPEED / AIR":"HOP FIRST")),!!(t.maneuver||tele.airTricks&&tele.airTricks.length)],
      [tele.retroActive?("OPHANIM RETROSPIN · "+Math.round(((t.retro&&t.retro.progress)||0)*100)+"% · "+((t.retro&&t.retro.air)?"COUNTERPROPULSION":"GROUND SPIN")):tele.retroReady?"R · OPHANIM RETROSPIN READY":"R · RETROSPIN · "+(tele.retroReason||"AIR OR GROUND"),!!(tele.retroActive||tele.retroReady)],
      [gs?(tele.spinLockReady?"SPACE · LOCK NOW":t.spinName+" · "+Math.round(gs.progress*100)+"% · "+(gs.sign>0?"← LEFT":"RIGHT →")):t.airSpin?("C/X "+t.airSpin.degrees+"° · SPACE PERFECT LANDING"):t.airborne&&tele.landingReady?"SPACE + C/X · SPIN ON LANDING":"C/X "+(tele.spinReady?"READY":"GAIN SPEED")+" · "+(t.spinDirection>0?"← LEFT":"RIGHT →"),!!(gs||tele.spinReady||t.airSpin||t.spinDirection>0||t.airborne&&tele.landingReady)],
      [tele.landingReady?"SPACE · LAND NOW":"SPACE · HOP / LANDING BRACE",!!tele.landingReady],
      [t.reverse?("S · REVERSE"+(t.reverseDouble?" · DOUBLE SPEED":" ENGAGED")):t.reverseLatch?("S · REVERSE "+(t.reverseDouble?"FAST · ":"")+"BRAKING"):tele.carveActive?"S + A/D · MOONBALL CARVE · "+((tele.carveRemaining||0).toFixed(1))+"s":t.sBrake?"S HELD · MAGNETIC BRAKE":tele.reverseReady?("S · HOLD TO REVERSE "+(t.reverseDouble?"FAST ":"")+Math.round((tele.reverseProgress||0)*100)+"%"):"S · HOLD BRAKE · S+A/D CARVE · TAP REVERSE < 18 KM/H · DOUBLE-TAP 100 KM/H",!!(t.reverse||t.reverseLatch||t.sBrake||tele.carveActive||tele.reverseReady)],
      [(t.driftBlend||0)>.13?(tele.counterReady?"COUNTERSTEER · OPPOSITE A/D":(tele.slidePhase||"Slide")+" · "+Math.round(Math.abs(t.slip||0)*180/Math.PI)+"°"):"S + A/D · CARVE / BRAKE SLIDE",!!(tele.counterReady||(t.driftBlend||0)>.13)],
      [t.buffUntil>t.time?"CLEAN TRICK · DRIVE +"+Math.round(t.buffPower*100)+"% · "+(t.buffUntil-t.time).toFixed(1)+"s":t.airborne?"W · HOVER BURST ×"+(tele.airBursts??0)+(t.airBurst>0?" · BURNING":""):"W · PROPULSION"+(t.reverse?" · R":t.forwardSpeed<-.1?" · R COAST":"")+((tele.coastHold||0)>.05?" · GLIDE "+(tele.coastHold||0).toFixed(1)+"s":""),!!(t.buffUntil>t.time||t.previous&&t.previous.w||t.airBurst>0)],[tele.bowlGuide&&tele.bowlGuide.active?(tele.bowlGuide.ready?"W · DIVE LINE ALIGNED · A/D TRIM":"A/D · FOLLOW THE DIVE ARROWS"):"W · BOWL DIVE LINE · A/D ALIGN",!!(tele.bowlGuide&&tele.bowlGuide.active&&tele.bowlGuide.ready)],
      [tele.luxuryCombo?"LUXURY COMBO · ARMS BEHIND BACK · "+(tele.luxuryChain||0)+" CLEAN CHAIN":"LUXURY COMBO · "+(tele.luxuryChain||0)+"/"+(tele.luxuryNeed||3)+" · "+luxCue,!!(tele.luxuryCombo||tele.luxuryChain>0)],
      [t.flex?(t.wheel?"VANITY SPLIT · WHEEL SPLIT · NO TIMER":"VANITY SPLIT · "+(t.flex.t||0).toFixed(3)+" s · LET GO BEFORE THE GROUND"):t.fallen?"FELL · GETTING BACK UP":tele.flexReady?"V · VANITY SPLIT READY · "+(tele.flexWindow||0).toFixed(1)+"s":"V · VANITY SPLIT · AFTER R SPIN, HALO OR MOONLOOP",!!(t.flex||t.fallen||tele.flexReady)],
      [t.wheel?"SUNWHEEL SPIN · W · FLY FORWARD · V · WHEEL SPLIT (NO TIMER)":"",!!t.wheel]
    ];
    const container=$("mob-cues");if(!container.children.length)cues.forEach(()=>container.append(el("div")));
    cues.forEach(([txt,ready],i)=>{container.children[i].textContent=txt;container.children[i].classList.toggle("mob-ready",ready);});
    $("mob-reward").textContent=(notice?notice+" · ":"")+"TRICK POINTS "+t.score;
    const flowBase=t.flowTags.length?t.flowTags.length+" STAGE FLOW · "+t.flowTags.map(v=>v.label).join(" → "):"",luxLine=tele.luxuryCombo?"LUXURY COMBO · "+(tele.luxuryChain||0)+" CLEAN CHAIN":(tele.luxuryChain>0?"LUXURY COMBO "+(tele.luxuryChain||0)+"/"+(tele.luxuryNeed||3)+" · "+luxCue:"");
    $("mob-flow").textContent=[luxLine,flowBase].filter(Boolean).join(" · ");
    noteFlexBest(t);const bestEl=$("mob-flex-best");if(bestEl)bestEl.textContent=(flexBestMs/1000).toFixed(3)+" s";
    renderRideCues(info);
    $("mob-route-label").hidden=quay;$("mob-floor-label").hidden=quay;$("mob-reset").hidden=quay;$("mob-exit").textContent=quay?"Dismount":"Return to atelier";
    if(!quay&&document.activeElement!==$("mob-route"))$("mob-route").value=route;
    if(!quay&&document.activeElement!==$("mob-floor"))$("mob-floor").value=state.mobility?.terrainLook||Mob.terrainLook?.()||"black-water";
    updatePrompt();
  }
  // Freeride Pier floor screen look: saved in the memory card, applied live to the
  // ride floor canvas, and cycled with T while riding. Visual only.
  function setFloorLook(id){
    if(!Mob||!Mob.valid)return false;
    const list=Mob.terrainLooks||[],hit=list.find(([v])=>v===id);
    if(!hit)return false;
    if(!state.mobility)state.mobility={};
    state.mobility.terrainLook=id;Mob.setTerrainLook?.(id);
    const sel=$("mob-floor");if(sel)sel.value=id;
    toast("Floor screen · "+hit[1],"crt-blue");return true;
  }
  function cycleFloorLook(){
    const list=Mob?.terrainLooks||[],cur=state?.mobility?.terrainLook||Mob?.terrainLook?.(),i=list.findIndex(([v])=>v===cur),next=list[(i+1)%list.length];
    if(next&&setFloorLook(next[0]))save();
  }
  function launchPier(id=state.mobility?.board){
    if(!Mob||!Mob.valid(id))return;
    if(state.mobility.board!==id){Mob.select(state,id);state.mobility.parked=null;state.mobility.carrying=false;}
    const spawn=Mob.pad(id,state.mobility?.route);
    if(!(state.mobility.parked&&state.mobility.parked.room==="freeride")){
      const yaw=spawn[2]||0,spots=[[spawn[0]+Math.cos(yaw)*.85,spawn[1]-Math.sin(yaw)*.85],[spawn[0]-Math.cos(yaw)*.85,spawn[1]+Math.sin(yaw)*.85],[spawn[0]-Math.sin(yaw)*.9,spawn[1]-Math.cos(yaw)*.9]],spot=spots.find(([x,z])=>Mob.freerideWalk?.(state,x,z))||[spawn[0],spawn[1]];
      state.mobility.parked={room:"freeride",x:spot[0],z:spot[1],yaw};
    }
    state.mobility.carrying=false;state.mobility.riding=false;
    save();if(panel.open)closePanel(false);
    Mob.unlock?.(prefs);
    visit("freeride",false,spawn);
  }
  function nearParked(){const p=state.mobility?.parked;return !!((state.room!=="coonglove"||!state.cgSurface||state.cgSurface==="ground")&&p&&p.room===state.room&&Math.hypot(state.x-p.x,state.z-p.z)<=1.8);}
  function boardName(){return Mob?.profiles?.[state.mobility?.board]?.name||"Board";}
  function carryToggle(){
    if(!Mob||!inGame||transition||speech||panel.open||dance||explorer?.isRiding?.())return;
    if(explorer.isCarrying?.()){
      if(explorer.parkCarried?.()){save();world.focus({preventScroll:true});rideHUD(null);toast("Board set down · hold K + L beside it to mount");}
      else if(state.room==="coonglove"&&state.cgSurface!=="ground")toast("Set boards down in the workshop, not on the stairs or upstairs.");
      return;
    }
    if(explorer.pickUpWallBoard?.()){save();world.focus({preventScroll:true});rideHUD(null);toast(boardName()+" · under her arm at her side");return;}
    if(explorer.pickUpParked?.()){save();world.focus({preventScroll:true});rideHUD(null);toast(boardName()+" · under her arm at her side");return;}
    if(state.room==="coonglove")toast(state.cgSurface&&state.cgSurface!=="ground"?"Board storage is downstairs in the workshop.":"Stand by a board on its wall mount and hold K to take it off.");
    else toast("Walk up to the board and hold K to carry it under her arm.");
  }
  function mountToggle(){
    if(!Mob||!inGame||transition||speech||panel.open||dance)return;
    if(explorer.isRiding?.()){
      if(explorer.stepOffBoard?.()){save();world.focus({preventScroll:true});toast("Stepped off · "+boardName()+" parked here · hold K + L beside it to mount");}
      else toast("Full stop with polarity lock (W + S) to step off.");
      return;
    }
    if(state.room==="quay"||state.room==="freeride"){
      if(state.mobility?.selected&&explorer.mountBoard?.()){Mob.unlock?.(prefs);world.focus({preventScroll:true});save();toast(boardName()+" · "+Mob.profiles[state.mobility.board].style);return;}
      if(!state.mobility?.selected)toast("Take a board off the wall in Coonglove & Glass first.");
      else if(!explorer.isCarrying?.()&&!nearParked())toast("Stand beside the parked board or carry it, then hold K + L to mount.");
      else toast("She cannot mount here.");
      return;
    }
    if(explorer.isCarrying?.())toast("Fiji carries the board indoors. Hold K to set it down, or go outside to ride.");
    else if(nearParked())toast("Hold K to pick up the board. Riding is for outside.");
    else toast("Take the board off its wall mount in Coonglove & Glass, or carry it outside and hold K + L to mount.");
  }
  function rideToggle(){
    if(!Mob||!inGame||transition||speech||panel.open||dance)return;
    if(state.room==="freeride"){
      const m=Mob.mounts.find(m=>m.id===state.mobility.board)||Mob.mounts[0],wasRiding=!!explorer.isRiding?.();
      if(wasRiding)explorer.parkRide?.();
      Mob.silence();visit("coonglove",false,m.approach);return;
    }
    mountToggle();
  }
  // Hold K + L together for 0.6 seconds to park the board or mount it again; hold
  // K alone for two seconds to take the board off its wall mount or a parked spot
  // and carry it under her arm at her side, or to set it down. Indoors she always
  // walks with the board under her arm. K and L have no other binding. Releasing a
  // key cancels the hold and starts a new hold for the remaining key.
  const stepOff={ms:600,carryMs:2000,keys:new Set(),mode:"",start:0,fired:false,frame:0};
  function stepOffReady(){return !!(Mob&&inGame&&!panel.open&&!speech&&!transition&&!dance&&!(typeof clawOpen!=="undefined"&&clawOpen)&&state);}
  function stepOffMode(){const k=stepOff.keys.has("k"),l=stepOff.keys.has("l");return k&&l?"both":k?"carry":"";}
  function stepOffHide(){const n=$("step-off");if(n){n.hidden=true;n.style.removeProperty("--p");}}
  function stepOffClear(){stepOff.keys.clear();stepOff.mode="";stepOff.start=0;stepOff.fired=false;if(stepOff.frame){cancelAnimationFrame(stepOff.frame);stepOff.frame=0;}stepOffHide();}
  function stepOffPaint(now){
    const n=$("step-off");if(!n)return;const mode=stepOffMode();
    if(!stepOffReady()||!mode){n.hidden=true;return;}
    const ms=mode==="both"?stepOff.ms:stepOff.carryMs;
    const p=stepOff.start?Math.max(0,Math.min(1,(now-stepOff.start)/ms)):0,riding=!!explorer?.isRiding?.(),carrying=!!explorer?.isCarrying?.(),outside=state.room==="quay"||state.room==="freeride";
    const act=mode==="both"?(riding?"Step off":"Mount"):(carrying?"Set down":state.room==="coonglove"||explorer?.nearParked?.()?"Pick up":"Carry");
    n.hidden=false;n.style.setProperty("--p",p.toFixed(3));
    n.textContent=act+" · hold "+(mode==="both"?"K + L":"K")+" · "+(p*ms/1000).toFixed(1)+" / "+(ms/1000).toFixed(1)+" s";
  }
  function stepOffLoop(){
    stepOff.frame=0;const now=performance.now(),mode=stepOffMode();
    if(!stepOffReady()||!mode||mode!==stepOff.mode){stepOff.start=0;stepOff.fired=false;stepOffHide();return;}
    if(!stepOff.start)stepOff.start=now;
    if(now-stepOff.start>=(stepOff.mode==="both"?stepOff.ms:stepOff.carryMs)){const fire=stepOff.mode;stepOff.start=0;stepOff.fired=true;stepOffHide();if(fire==="both")mountToggle();else carryToggle();return;}
    stepOffPaint(now);stepOff.frame=requestAnimationFrame(stepOffLoop);
  }
  function stepOffKey(k,down){
    if(k!=="k"&&k!=="l")return false;
    if(!down){
      if(stepOff.keys.delete(k)){
        const mode=stepOffMode();
        if(mode){stepOff.mode=mode;stepOff.start=0;stepOff.fired=false;stepOffPaint(performance.now());if(!stepOff.frame)stepOff.frame=requestAnimationFrame(stepOffLoop);}
        else{stepOff.mode="";stepOff.start=0;stepOff.fired=false;if(stepOff.frame){cancelAnimationFrame(stepOff.frame);stepOff.frame=0;}stepOffHide();}
      }
      return true;
    }
    if(!stepOffReady()){stepOffClear();return false;}
    if(stepOff.keys.has(k))return true;
    stepOff.keys.add(k);
    const mode=stepOffMode();
    if(mode&&!stepOff.fired){stepOff.mode=mode;stepOff.start=performance.now();stepOffPaint(stepOff.start);if(!stepOff.frame)stepOff.frame=requestAnimationFrame(stepOffLoop);}
    return true;
  }
  function boardPanel(id){
    if(!Mob||!Mob.valid(id))return;
    const spec=Mob.profiles[id];page("inspect",spec.owner+"’s workstation / "+spec.style,spec.name);
    const stage=el("div",null,"item-stage mob-board-stage");previewSurface();modelCanvas.tabIndex=0;modelCanvas.setAttribute("aria-label","Inspect "+spec.name+"; drag or use arrows to turn");stage.append(modelCanvas);body.append(stage);
    const G=window.Tuesday3D,root=G.group(),pivot=G.group(root);pivot.dynamic=true;const obj=Mob.board(G,pivot,id,"high");obj.s=[.82,.82,.82];modelRenderer.setRoot(root);
    let yaw=.38,pitch=.64,zoom=1,drag=null;
    const draw=()=>{if(!stage.isConnected)return;const h=Math.round(Math.min(420,stage.clientHeight*1.35)),w=Math.max(1,Math.round(h*stage.clientWidth/Math.max(1,stage.clientHeight)));modelCanvas.height=Math.max(1,h);modelCanvas.width=w;
      pivot.r[1]=yaw;pivot.r[0]=pitch-.64;const d=4.3/zoom;modelRenderer.draw([0,d*.72,d*.78],[0,0,0],{fov:.76,density:0});};
    const change=(dy=0,dz=0,dp=0)=>{yaw+=dy;zoom=Math.max(.65,Math.min(1.6,zoom+dz));pitch+=dp;draw();};
    const reset=()=>{yaw=.38;pitch=.64;zoom=1;draw();};inspection={change,reset};
    const controls=el("div",null,"turntable-controls");body.append(controls);for(const [t,fn] of [["↶",()=>change(-.35)],["↷",()=>change(.35)],["−",()=>change(0,-.1)],["+",()=>change(0,.1)],["Reset view",reset]])controls.append(btn(t,fn));
    modelCanvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];modelCanvas.setPointerCapture(e.pointerId);};
    modelCanvas.onpointermove=e=>{if(drag){change((e.clientX-drag[0])*.012,0,(e.clientY-drag[1])*.010);drag=[e.clientX,e.clientY];}};
    modelCanvas.onpointerup=modelCanvas.onlostpointercapture=()=>{drag=null;};modelCanvas.onwheel=e=>{e.preventDefault();change(0,-Math.sign(e.deltaY)*.08);};
    p(spec.description);p(spec.mount+" · Magnetic suspension / "+spec.owner,"small");
    // Board off its mount (28 Dec 2026): while Fiji carries, rides or has parked this
    // board, the panel offers Put board back instead of taking it off the wall again
    // and dropping the do-nothing Leave on mount button.
    const offMob=Mob.offMount?.(state,id)===true,row=actionRow();
    if(offMob)row.append(btn("Put board back",()=>{Mob.homeBoard?.(state);save();explorer?.syncBoard?.();closePanel();rideHUD(null);toast(spec.name+" · back on her wall mount");},"primary"),btn("Ride at Freeride Pier",()=>launchPier(id)));
    else row.append(btn("Take "+spec.name+" off the mount",()=>{Mob.select(state,id);state.mobility.parked=null;state.mobility.carrying=true;save();explorer?.syncBoard?.();closePanel();rideHUD(null);toast(spec.name+" · under her arm at her side");},"primary"),btn("Ride at Freeride Pier",()=>launchPier(id)),btn("Leave on mount",()=>closePanel()));
    // Menu keys (30 Dec 2026): the first option is highlighted when the panel opens;
    // A and D (or left and right arrows) move the highlight and E chooses it.
    const opts=Array.from(row.children||[]);let pick=0;
    const paintPick=()=>opts.forEach((b,i)=>{b.setAttribute("aria-pressed",i===pick?"true":"false");b.classList?.toggle?.("menu-picked",i===pick);});
    const menu={move(d){if(!opts.length)return;pick=(pick+(d<0?-1:1)+opts.length)%opts.length;paintPick();},choose(){const b=opts[pick];if(b&&!b.disabled)b.click();},selected(){return opts[pick]?.textContent||"";}};
    paintPick();inspection={change,reset,menu};
    p("A / D or ← / → · Move highlight  ·  E · Choose","small");
    requestAnimationFrame(draw);
  }
  if(Mob&&$("mob-route")){
    for(const [id,name] of Mob.routes){const op=el("option",name);op.value=id;$("mob-route").append(op);}
    $("mob-route").onchange=()=>{explorer?.resetRide?.($("mob-route").value);save();world.focus({preventScroll:true});};
    $("mob-reset").onclick=()=>{explorer?.resetRide?.($("mob-route").value);save();world.focus({preventScroll:true});};
    if($("mob-floor")){
      for(const [id,name] of Mob.terrainLooks||[]){const op=el("option",name);op.value=id;$("mob-floor").append(op);}
      $("mob-floor").value=Mob.terrainLook?.()||"black-water";
      $("mob-floor").onchange=()=>{setFloorLook($("mob-floor").value);save();world.focus({preventScroll:true});};
    }
    $("mob-exit").onclick=rideToggle;
    for(const b of document.querySelectorAll("[data-ride]")){
      b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);explorer?.key(b.dataset.ride,true);});
      const release=()=>explorer?.key(b.dataset.ride,false);b.onpointerup=b.onpointercancel=b.onlostpointercapture=release;
    }
  }
  // Walk hint (30 Dec 2026): replaces the old Back to Coonglove button under the
  // field map. It appears only while Fiji is riding at the Freeride Pier and names
  // the step-off hold. It is not a teleport; the old one is gone.
  function syncWalkHint(){const b=$("walk-hint");if(b)b.hidden=!(inGame&&state&&explorer?.isRiding?.()&&(window.AngelUnified?.listener(state)||state).room==="freeride");}
  const toggleMobPanel=(name,ev)=>{mobPanel=mobPanel===name?null:name;renderMobPanels(mobInfo);if(ev?.detail>0)world.focus?.({preventScroll:true});};
  if($("mob-hud-toggle")&&$("mobility-hud"))$("mob-hud-toggle").onclick=ev=>toggleMobPanel("hud",ev);
  if($("mob-tip-toggle")&&$("move-tip"))$("mob-tip-toggle").onclick=ev=>toggleMobPanel("tip",ev);
  const toggleRideCamera=ev=>{if(!state.mobility)state.mobility={};state.mobility.camera=state.mobility.camera==="far"?"near":"far";save();renderMobPanels(mobInfo);if(mobInfo)renderRideCues(mobInfo);if(ev?.detail>0)world.focus?.({preventScroll:true});};
  if($("mob-cam-toggle"))$("mob-cam-toggle").onclick=toggleRideCamera;
  function endRideTutorial(){setRideTutorialPreference(false);toast("Tutorial ended · turn the beginner cues back on in the menu at any time");renderMobPanels(mobInfo);if(mobInfo)renderRideCues(mobInfo);}
  function keepRideTutorial(){finishTutOffer();if(mobInfo)renderRideCues(mobInfo);}
  if($("cue-end-yes"))$("cue-end-yes").onclick=endRideTutorial;
  if($("cue-end-no"))$("cue-end-no").onclick=keepRideTutorial;
  if($("cue-judge-close"))$("cue-judge-close").onclick=()=>{judgeHidden=true;renderRideCues(mobInfo);};
  if($("cue-tut-close"))$("cue-tut-close").onclick=()=>{tutHidden=true;renderRideCues(mobInfo);};
  initCuePanel($("cue-tutorial"),"cue-tutorial");initCuePanel($("cue-judge"),"cue-judge");

  function ensureClawHolo(){
    if(!clawHolo&&window.ClawHolo){clawHolo=window.ClawHolo;clawHolo.setup({onPlay:playClaw,onDismiss:dismissClaw});}
    return clawHolo;
  }
  function clawNear(){return Math.hypot(state.x-4.15,state.z-1.25);}
  function clawAuto(){
    if(clawOpen)return;
    if(!inGame||state.room!=="shop"){clawDismissed=false;if(clawHolo&&clawHolo.invite())clawHolo.close();return;}
    const d=clawNear();
    if(d>1.75){clawDismissed=false;if(clawHolo&&clawHolo.invite())clawHolo.close();}
    if(d<1.4&&!clawDismissed&&!speech&&!transition&&!panel.open){
      const h=ensureClawHolo();if(h&&!h.invite())h.open();
    }
  }
  function playClaw(){
    if(clawOpen||!inGame||state.room!=="shop")return;
    clawDismissed=true;
    clawHolo?.close();
    const overlay=$("claw-overlay"),game=$("claw-game");
    if(!overlay||!game){
      window.open(CLAW_URL,"_blank","noopener");
      toast("Heaven with a Coin Slot · Ghost Claw opens in a new tab");
      if(inGame&&!panel.open&&!transition)world.focus({preventScroll:true});
      return;
    }
    clearTimeout(noteTimer);$("toast").hidden=true;clawBridgeState=null;
    clawPrizes=0;clawWinSeen=false;clawRevealSeen=false;clawWinAt=0;clawAwardSeq=0;clawRevealOpen=false;clawAwarded=false;
    // The claw game has its own sound; quiet the arcade score while it plays.
    clawSoundWasOn=soundOn;if(soundOn)S.enable(false)?.catch?.(()=>{});
    overlay.hidden=false;clawOpen=true;
    const url=clawUrl();
    game.src=url+(url.includes("?")?"&":"?")+"arcade=1&t="+Date.now();
    clearInterval(clawWatch);clawWatch=setInterval(checkClaw,300);
    syncLock();
    requestAnimationFrame(()=>{try{game.contentWindow?.focus();}catch{}game.focus?.();});
  }
  function clawDoc(){try{return $("claw-game")?.contentDocument||null;}catch{return null;}}
  function clawProgress(){
    const doc=clawDoc();let text="",reveal=false,name="",seq=0;
    if(doc){
      const counter=doc.getElementById("counter");text=counter?.textContent||"";
      const box=doc.getElementById("prizeReveal");reveal=!!(box&&!box.hidden);
      if(reveal){name=doc.getElementById("prizeName")?.textContent||"";seq=Number(box?.dataset?.revealSeq)||0;}
    }else if(clawOpen&&clawBridgeState){text=clawBridgeState.prizesText;reveal=clawBridgeState.reveal;name=clawBridgeState.name||"";seq=reveal?(clawBridgeState.seq||0):0;}
    else return null;
    const m=/PRIZES\s+(\d+)/i.exec(text);if(!m)return null;
    return {prizes:+m[1],reveal,name,seq};
  }
  function checkClaw(){
    if(!clawOpen)return;
    const info=clawProgress(),now=performance.now();if(!info)return;
    if(info.prizes>clawPrizes){clawPrizes=info.prizes;clawWinAt=now;if(!clawWinSeen){clawWinSeen=true;clawRevealSeen=false;}}
    if(info.reveal){
      clawRevealSeen=true;clawWinAt=now;
      if(info.name){
        // One copy per prize reveal: the page numbers each reveal, so repeated
        // 300 ms checks during one open reveal (or a back-to-back second reveal
        // of the same plushie) never award the same reveal twice.
        const fresh=info.seq?info.seq!==clawAwardSeq:!clawRevealOpen;
        if(fresh){if(info.seq)clawAwardSeq=info.seq;clawRevealOpen=true;awardPlush(info.name);}
      }
    }else clawRevealOpen=false;
    // Return after the last prize reveal closes and the prize count stays quiet
    // for CLAW_RETURN_QUIET: every win brings Fiji back to the arcade floor in
    // front of the claw machine, even when she already holds a plushie. Two
    // prizes caught together show both reveals first; a late prize restarts the
    // quiet wait.
    const quiet=now-clawWinAt;
    if(clawWinSeen&&((clawRevealSeen&&!info.reveal&&quiet>=CLAW_RETURN_QUIET)||(!clawRevealSeen&&quiet>6000))){
      clawWinSeen=false;state.clawReturned=true;save();closeClaw(true);
    }
  }
  function closeClaw(prize=false){
    if(!clawOpen)return;
    clearInterval(clawWatch);clawWatch=0;clawWinSeen=false;
    clawOpen=false;clawBridgeState=null;
    const overlay=$("claw-overlay"),game=$("claw-game");
    if(overlay)overlay.hidden=true;
    if(game)game.src="about:blank";
    if(clawSoundWasOn){clawSoundWasOn=false;S.enable(true).then(v=>{soundOn=v;}).catch(()=>{soundOn=false;});}
    if(prize&&inGame){
      state.room="shop";state.x=CLAW_FRONT.x;state.z=CLAW_FRONT.z;state.yaw=state.face=CLAW_FRONT.face;
      const intro=clawAwarded&&E.argentReady(state);
      if(intro){state.clawReturned=true;const id=state.firstPlushId||E.firstPlush(state);if(!state.plushies?.[id])Inhabiting.hold(state,id);}
      clawDismissed=!!intro;save();
      explorer.setRoom(state);
      if(intro)argentFirstWin();
      else {ensureClawHolo()?.open?.();S.chime();toast("Prize recovered · Sticky Ghosts Arcade");}
    }
    syncLock();
    if(inGame&&!panel.open&&!transition)world.focus({preventScroll:true});
  }
  function dismissClaw(){
    clawDismissed=true;
    clawHolo?.close();
    if(inGame&&!panel.open&&!transition)world.focus({preventScroll:true});
  }
  // EchoDDT TV stack hologram (24 Dec 2026): the big claw-style phosphor
  // notification that opens at the Signalwave CRT TV stack. The Skate Plex
  // cover shows on the three light-blue screens while Fiji stands under the
  // billboards; the question folds out early, as soon as she enters the EARLY
  // approach zone (the Moon Basin exit and forecourt, the north end of the Moon
  // Basin wall and the Moon Basin lip rail), so riders on the wall or the rail
  // see it open ahead of them. YES saves the EchoDDT station
  // (state.mobility.station = "echoddt") so the park radio plays the ten EchoDDT
  // tracks in shuffled order instead of Asphalt Aquarium FM; NO closes the
  // question until Fiji leaves the approach zone and comes back.
  // Two-way prompt (25 Dec 2026): on EchoDDT the same prompt opens with the
  // reverse question ("Back to Asphalt Aquarium FM?"); YES stores
  // state.mobility.station = "aquarium" again, so the Aquarium list resumes.
  // Audio bleed hint (25 Dec 2026): while the prompt is open, echoAuto sends
  // EchoHolo.hint(x, z) to the ride audio engine (Mob.echoHint), which mixes the
  // EchoDDT riff under the wind; YES, NO and leaving Freeride clear it at once.
  function ensureEchoHolo(){
    if(!echoHolo&&window.EchoHolo){echoHolo=window.EchoHolo;echoHolo.setup({onYes:echoYes,onNo:echoNo});}
    return echoHolo;
  }
  function echoIn(zone){const s=window.AngelUnified?.listener(state)||state;return !!zone&&s.x>=zone.x0&&s.x<=zone.x1&&s.z>=zone.z0&&s.z<=zone.z1;}
  function echoAuto(cam){
    const h=ensureEchoHolo();if(!h)return;
    if(!cam||(window.AngelUnified?.listener(state)||state).room!=="freeride"){echoDismissed=false;h.zone(false);if(h.invite())h.close();Mob?.echoHint?.(0);return;}
    const l=window.AngelUnified?.listener(state)||state;h.zone(echoIn(h.ZONE),l.x,l.z);
    const approach=echoIn(h.EARLY),on=state.mobility?.station==="echoddt";
    // The same TV stack prompt works both ways (25 Dec 2026): "Play EchoDDT?"
    // on Asphalt Aquarium FM, "Back to Asphalt Aquarium FM?" on EchoDDT.
    h.ask?.(on?"back":"play");
    if(!approach)echoDismissed=false;
    if(approach&&!echoDismissed){if(!h.invite())h.open();}
    else if(h.invite())h.close();
    // Audio bleed hint (25 Dec 2026): a quiet EchoDDT riff under the wind while
    // the prompt is open, from the lip over the Moon Basin wall (z 99) into the
    // forecourt; 0 as soon as the prompt is closed, dismissed or off the approach.
    Mob?.echoHint?.(approach&&h.invite()?(h.hint?.(l.x,l.z)||0):0);
    h.frame(cam);
  }
  function echoYes(){
    const back=state.mobility?.station==="echoddt";
    if(state.mobility)state.mobility.station=back?"aquarium":"echoddt";
    Mob?.setStation?.(state.mobility?.station);S.setListener(state);
    echoDismissed=true;echoHolo?.close();Mob?.echoHint?.(0);save();
    toast(back?"Park radio switched back to Asphalt Aquarium FM":"Park radio switched to EchoDDT · Ultra Zone Skate Plex");
    if(inGame&&!panel.open&&!transition)world.focus({preventScroll:true});
  }
  function echoNo(){
    echoDismissed=true;echoHolo?.close();Mob?.echoHint?.(0);
    if(inGame&&!panel.open&&!transition)world.focus({preventScroll:true});
  }
  // Dedicated architectural playtest card: never overwrites a normal story memory.
  function cgArchitectStart(){
    if(new URLSearchParams(location.search).get("cgPreview")!=="1")return null;
    const s=Memory.fresh();s.room="coonglove";s.cgSurface="ground";s.x=81.9;s.z=23.5;s.yaw=s.face=-Math.PI/2;
    s.cg001.stage="complete";s.coonglove.accessUnlocked=true;s.coonglove.firstVisitComplete=true;s.coonglove.discovered=true;s.weatherCleared=true;s.rooms=new URLSearchParams(location.search).get("beforePark")==="1"?["quay","coonglove"]:["quay","coonglove","freeride"];
    if(new URLSearchParams(location.search).get("domPreview")==="1"){s.cgSurface="residence";s.x=77;s.z=20.3;s.yaw=s.face=Math.PI/2;s.items.push(...Object.keys(D.plushies),"charm","token","pinkGlass","meridianCrystal");s.cg001.dance.crystalGranted=true;s.inhabiting=Inhabiting.clean(s);}
    if(new URLSearchParams(location.search).get("evening")==="1"){s.cgSurface="residence";s.x=77;s.z=20.3;s.yaw=s.face=Math.PI/2;s.entries.push("rosewater");s.rosewaterRecognition=true;}
    return s;
  }
  // Local test shortcut only (127.0.0.1 / localhost): ?arcade=1 starts in the arcade
  // in front of the claw machine with the storm active so the roof rain plays.
  function arcadeTestStart(){
    if(!/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname))return null;
    if(new URLSearchParams(location.search).get("arcade")!=="1")return null;
    const s=Memory.fresh();s.room="shop";s.x=CLAW_FRONT.x;s.z=CLAW_FRONT.z;s.yaw=s.face=CLAW_FRONT.face;s.rooms=["quay","shop"];s.items.push("serviceKey");s.entries.push("threshold");s.clawReturned=false;return s;
  }
  // Local test shortcut only (127.0.0.1 / localhost): ?skate=1 starts New Game in
  // the Freeride Pier (skatepark) on Moonmilk so the riding controls can be tried
  // with no story unlocks. Inactive on the public host.
  function skateTestStart(){
    if(!/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname))return null;
    if(new URLSearchParams(location.search).get("skate")!=="1")return null;
    if(!Mob)return null;
    const s=Memory.fresh();Mob.select(s,"moonmilk");s.cg001.stage="complete";s.coonglove.accessUnlocked=true;s.room="freeride";s.mobility.route="freestyle";
    const [x,z,yaw]=Mob.pad("moonmilk","freestyle");s.x=x;s.z=z;s.yaw=s.face=yaw;s.rooms=["quay","coonglove","freeride"];return s;
  }
  $("deck-target").onclick=activateDeck;$("deck-target").onfocus=()=>deckFocus=true;$("deck-target").onblur=()=>deckFocus=false;$("interact").onclick=interact;$("cycle").onclick=cycle;$("claw-return").onclick=()=>closeClaw(!!clawAwarded);$("claw-game")?.addEventListener("load",()=>{if(clawOpen){try{$("claw-game").contentWindow?.focus();}catch{}}});
  // Build 0.002 narrative. The first ghost and original Tide Tuner are untouched.
  const signalAnchor=()=>D.rooms.quay.objects.find(o=>o.id==="signalGhost");
  function storm(on){frame.classList.toggle("signal-storm",on);S.setStorm?.(on);}
  function milestone(title,name,stage){const n=$("toast");clearTimeout(noteTimer);n.classList.remove("friendship-toast","friendship-burst");void n.offsetWidth;n.classList.add("friendship-toast","friendship-burst");n.replaceChildren(el("small","NEW CONNECTION ESTABLISHED"),el("strong",title),el("span",name),el("small",stage));n.hidden=false;S.chime();noteTimer=setTimeout(()=>{n.hidden=true;n.classList.remove("friendship-toast","friendship-burst");},5500);}
  function showTideVictory(){
    if(state.tideVictorySeen)return;state.tideVictorySeen=true;save();S.setStorm?.(E.stormActive(state));explorer.tideVictory();S.chime();
    toast("Tide Tuner · 3/3 · Ascending resonance");
  }
  const Q=window.TuesdayQuietAfter;
  function quietReady(){return state.weatherCleared&&state.firstSignalEncounterComplete;}
  function quietConversation(o){
    if(state.keeperQuietTalked){say(Q.repeat,{object:o,quiet:true,repeat:true});return;}
    if(state.keeperQuietOpened){quietHub(o);return;}
    explorer.keeperStart();say(Q.opening,{object:o,quiet:true,end:()=>{state.keeperQuietOpened=true;save();quietHub(o);}});
  }
  function quietHub(o){
    const labels=["Were you worried about me?","Have you ever met the ghost back there?","Do you think he'd like it in here?"];
    say([["Fiji","",{stage:true}]],{object:o,quiet:true,choices:[...labels.map((label,i)=>[label,()=>{const key=String(i+1);say(Q[key].filter(r=>!r[2].hint||!state.keeperTuesdayHint),{object:o,quiet:true,end:()=>{if(!state.keeperTopicsHeard.includes(i))state.keeperTopicsHeard.push(i);if(key==="2")state.keeperAcousticsHeard=true;save();quietHub(o);}});},state.keeperTopicsHeard.includes(i)]),["Leave",()=>say(state.nulloNameRevealed?Q.known:Q.closing,{object:o,quiet:true,end:()=>{state.keeperQuietTalked=true;state.keeperQuietOpened=true;record("quietAfter");if(state.keeperAcousticsHeard)record("ghostAcoustics");save();explorer.refresh();}})]]});
  }
  function argentFirstWin(){
    if(!inGame||state.room!=="shop"||!E.argentReady(state)||speech)return false;
    const id=state.firstPlushId||E.firstPlush(state),plush=D.plushies[id];
    if(!plush)return false;
    // Migration / interrupted dialogue: don't remove a displayed relic to replay the scene.
    if(!state.plushies?.[id]){Inhabiting.hold(state,id);explorer.refreshPlushies();save();}
    const anchor=D.rooms.shop.objects.find(o=>o.id==="ghost");
    const atClaw=Math.hypot(state.x-CLAW_FRONT.x,state.z-CLAW_FRONT.z)<.6;
    const o={...anchor,argentWin:true,argentClaw:atClaw,x:atClaw?state.x-1.15:anchor.x,z:atClaw?state.z-.65:anchor.z};
    clawDismissed=true;clawHolo?.close();
    say([
      ["Little ghost","You did it!!",{argentCue:"celebrate"}],
      ["Fiji","LOOK!! I actually got "+plush.name+"! ♡",{argentCue:"admire"}],
      ["Little ghost","I'm not sure if I have introduced myself lately... ha.",{argentCue:"hesitate"}],
      ["Little ghost","I am Argent.",{argentCue:"introduce",argentReveal:true}],
      ["Little ghost","That was quite the win. Haven't seen anything like it in... who knows how long.",{argentCue:"warm"}],
      ["Little ghost","This place is a ghost town!",{argentCue:"laugh"}],
      ["Fiji","Pahahahaha!! Argent!!",{argentCue:"laugh"}]
    ],{object:o,end:()=>{explorer.refresh();save();}});
    return true;
  }
  function keeperConversation(o){
    if(argentFirstWin())return;
    if(quietReady()){quietConversation(o);return;}
    if(!E.keeperIntroduced(state)&&!owns("serviceKey")&&!state.serviceGateUnlocked){
      const event=D.things.ghost,stormIntro=E.stormActive(state);
      const introduction=stormIntro?[
        ["Little ghost","Something paranormal is happening out there."],
        ["Fiji","...Aren't YOU paranormal?"],
        ["Little ghost","Well, yes. But this is different. I don't understand it either."],
        ["Fiji","Pahaha. Okay, what happened?"]
      ]:event.lines;
      say([...introduction,["Little ghost","There’s someone outside again."],["Fiji","Someone?"],["Little ghost","They make the lights flicker. Usually around this time."],["Fiji","Oh god. What are they doing back there?"],["Little ghost","I have a spare key for the service gate."]],{object:o,end:()=>{
        state.keeperHintHeard=true;if(stormIntro)state.keeperStormIntro=true;else record(event.entry);save();explorer.refresh();
        if(E.keyReady(state))explorer.refresh();
      }});return;
    }
    if(E.keyReady(state)&&!owns("serviceKey")&&!state.serviceGateUnlocked){keeperKey(o);return;}
    if(!owns("serviceKey")&&!state.serviceGateUnlocked){say([["Little ghost","I am keeping the spare key safe."],["Fiji","Okay. I'll be back."]],{object:o});return;}
    if(!state.weatherCleared){say([["Little ghost","Is the key working okay? Did you figure out what the noise back there is? I'm scared out of my pants."]],{object:o});return;}
    const event=D.things.ghost;say(event.lines,{object:o,end:()=>record(event.entry)});
  }
  function keeperKey(o){say([["Little ghost","The lights are flickering again. I do not like that sound."],["Fiji","Oh my god. Is that what's happening outside?"],["Little ghost","Here. The spare key for the service gate."],["Fiji","Thank you!! I'll go see what's going on."]],{object:o,end:()=>{if(owns("serviceKey"))return;state.items.push("serviceKey");Reliquary?.recordAcquired(state,"serviceKey","Entrusted by the little ghost · Sticky Ghosts Arcade");record("serviceKey");save();S.setStorm?.(E.stormActive(state));explorer.refresh();S.chime();inspect("serviceKey",false,null,true);}});}
  function serviceGate(o){if(state.serviceGateUnlocked){toast("Service gate · Open");return;}if(!owns("serviceKey")){say([["Fiji","I swear there used to be a shortcut through here..."]],{object:o});return;}say([["Fiji","Oh! This must be the gate. The latch sticks unless you lift it a little."]],{object:o,choices:[["Unlock the gate",()=>{state.serviceGateUnlocked=true;record("gate");save();explorer.refresh();storm(E.stormActive(state));toast("Service gate unlocked");}],["Not now",()=>world.focus()]]});}
  function sceneShot(kind){
    const fx=state.x,fz=state.z,midX=(fx+14.45+13.94+15.15)/4,midZ=(fz-5.10-8.10-5.75)/4;
    const shots={talk:{eye:[19.8,3.25,-6.75],look:[midX,.55,midZ],fov:1.02},deck:{eye:[17.0,2.15,-7.05],look:[15.15,.94,-5.75],fov:.83},invite:{eye:[15.15,1.57,-6.71],look:[15.15,.81,-5.78],fov:.76,hideActor:true},wide:{eye:[20.1,3.45,-6.75],look:[midX,.40,midZ],fov:1.04},optical:{eye:[15.15,1.025,-6.69],look:[15.15,.91,-6.025],fov:.55},name:{eye:[17.0,2.1,-7.7],look:[14.45,1.35,-5.10],fov:.83}};const shot=shots[kind];if(shot&&kind!=="deck"&&world.clientWidth/world.clientHeight<1.25)shot.fov=Math.min(1.35,shot.fov+.23);explorer.cinematic(shot||null);frame.classList.add("signal-cinematic");
  }
  function signalSay(lines,opts={},expression="social",shot="talk"){say(lines,{...opts,object:signalAnchor()});explorer.expression(expression);sceneShot(lines[0]?.[1]==="WAIT WAIT WAIT."?"optical":shot);}
  function signalGhost(o){if(state.nulloNameRevealed){if(state.sharedTuesday){nulloCompanion(o,"alley");return;}if(!state.sharedTuesday&&state.hasLeftSignalEncounterArea){sharedTuesdayIntro();return;}signalSay([["Nullo","Oh. Hello."]],{choices:[...(state.sharedTuesday?[["Watch the saved recordings",()=>openTransmissions(false,false)]]:[]),...branchChoices(true)]});return;}
    if(state.firstSignalEncounterComplete){if(!state.hasLeftSignalEncounterArea){signalSay([["???","I will save anything unusual that I find."]],{choices:branchChoices(false)});return;}if(!state.familiarAcknowledged){signalSay([["???","Oh. You have returned."],["Fiji","Helloooo. It's so nice back here now."],["???","Yes. I can hear the receiver again."],["Fiji","Pahaha. Yeah, I bet."]],{end:()=>{state.familiarAcknowledged=true;state.friendshipStage="Familiar";record("familiar");save();milestone("FAMILIAR","Unknown Signal Ghost","RELATIONSHIP UPDATED");nameReveal();}},"recognition");}else nameReveal();return;}
    storm(E.stormActive(state));
    if(state.transmissionCaptured){discovery();return;}
    if(state.signalIntroduced){if(state.receiverExamined)signalBranches();else receiverIntro();return;}
    signalSay([["Fiji", "...hello??"], ["???", "...tch... [beep]..."], ["Fiji", "Oh my god. Look at you."], ["???", "One moment. I almost have it."], ["Fiji", "Have what?"], ["???", "I don't know yet."], ["Fiji", "LMAO. Okay, fair enough."], ["Fiji", "Wait, did you make that yourself?"], ["???", "Most of it. The other parts were abandoned."], ["Fiji", "That's so sick. I've literally been wanting to make one of these."], ["???", "It is not sick. I fixed that yesterday."], ["Fiji", "Pahaha. No, I mean it's beautiful."], ["???", "...oh."], ["???", "Would you like to see what I found?"]],{end:()=>{state.signalIntroduced=true;save();receiverIntro();}},"focus");
  }
  function receiverIntro(){signalSay([["Fiji", "Oooooh, wait. Can I look at it?"], ["???", "Carefully. The bottom is held together with tape."], ["Fiji", "That's okay. So is half the stuff I own."]],{end:()=>inspect("receiver",false,receiverAfter)},"social","deck");}
  function receiverAfter(){if(panel.open)closePanel(false);signalSay([["Fiji", "Wait, what are you actually trying to pick up? Radio stations? Other people's conversations? Alien television?"], ["???", "The third one."], ["Fiji", "...shut up."], ["???", "Would you prefer that I communicate through the terminal?"], ["Fiji", "NO, no, no. Sorry. I mean that's amazing. Do you actually think there's something out there?"], ["???", "There is something everywhere. The difficult part is listening."], ["Fiji", "...okay. I really like that."]],{end:()=>{state.receiverExamined=true;save();signalBranches();}});}
  const branchText=[[["???", "You want to learn?"], ["Fiji", "Yeah! I don't want to just press buttons and pretend I understand what I'm doing."], ["???", "Good. Most people stop asking questions when something starts working."], ["Fiji", "That's usually when I start asking MORE questions."]], [["???", "When the background interference becomes quieter."], ["Fiji", "Aw. Do you like being out here by yourself?"], ["???", "Usually. Although sometimes I find something beautiful and there is nobody to show."], ["Fiji", "Well... you can show me."]], [["???", "A transmission containing seventeen minutes of liquid moving through a container."], ["Fiji", "...what?"], ["???", "Followed by applause."], ["Fiji", "Okay, now I NEED to know what was happening."]], [["???", "I haven't decided."], ["Fiji", "Wait, you get to choose your own name?"], ["???", "Who else would choose it?"], ["Fiji", "I love that, actually. Let me know when you find one you like."]]];
  const branchLabels=["Can you teach me how it works?","Do you come out here every night?","Have you ever heard anything really weird?","What should I call you?"];
  function branchChoices(named=false){return [...branchLabels.map((label,i)=>[label+(state.signalBranchesHeard.includes(i)?" ✓":""),()=>{const lines=[["Fiji",label],...branchText[i].map(([who,text])=>[named&&who==="???"?"Nullo":who,text])];signalSay(lines,{end:()=>{if(!state.signalBranchesHeard.includes(i))state.signalBranchesHeard.push(i);const newlyLit=i===0&&!state.receiverInteractionUnlocked;if(i===0)state.receiverInteractionUnlocked=true;save();explorer.refresh();signalBranches(named,newlyLit);if(newlyLit)S.chime();}},i===0?"curious":"social");}]).filter((_,i)=>!named||i!==3),["See you in a bit",()=>world.focus()]];}
  function signalBranches(named=state.nulloNameRevealed,deckReveal=false){const ready=state.receiverInteractionUnlocked&&!state.transmissionCaptured;signalSay([["Fiji","What should I ask?"]],{choices:branchChoices(named)},ready?"focus":"social",ready?"invite":"talk");}
  function activateDeck(){if(!inGame||deckPending||panel.open||transition||!state.receiverInteractionUnlocked||!state.serviceGateUnlocked||state.room!=="quay"||state.x<12.9)return;if(speech&&!(speech.choices&&speech.i===speech.lines.length-1))return;if(state.transmissionCaptured){if(!state.firstSignalEncounterComplete)discovery();else toast("Recording preserved · The Other Side of Ordinary");return;}stopSpeech(false);deckPending=true;explorer.setBlocked(true);sceneShot("invite");explorer.pressReceiver?.();S.deckBeep?.();deckTimer=setTimeout(()=>{deckPending=false;if(!inGame||state.room!=="quay"){syncLock();return;}if(state.receiverIntroPlayed)frequency404();else signalSay([["???", "Here. Listen."], ["Fiji", "It sounds almost like music."], ["???", "The intervals repeat."], ["Fiji", "Can I try tuning it?"], ["???", "Yes. Move slowly."], ["???", "If you increase the gain too much, we may become part of the experiment."]],{end:()=>{state.receiverIntroPlayed=true;save();frequency404();}},"focus","deck");},reduced()?100:550);}
  function frequency404(){if(state.firstSignalEncounterComplete){toast("Recording preserved · The Other Side of Ordinary");return;}if(state.transmissionCaptured){discovery();return;}if(!state.receiverInteractionUnlocked)return;
    explorer.expression("focus");sceneShot("wide");page("frequency404","SALVAGE DECK 002 / SIGNAL RESEARCH","Frequency 404");
    const display=el("div",null,"f404-display"),wave=el("div",null,"f404-wave"),readout=el("strong","136.8 MHz"),status=el("p","Ordinary interference","accent");const field=el("div",null,"f404-field");field.append(el("i"),el("i"),el("i"),el("i"),el("i"),wave);display.append(readout,field,status);body.append(display);
    const controls=el("div",null,"f404-controls"),freq=el("input"),gain=el("input");body.append(controls);for(const [control,label,min,max,step,value] of [[freq,"Frequency (MHz)",130,155,.1,state.receiverFrequency],[gain,"Gain (%)",0,100,1,state.receiverGain]]){control.type="range";control.min=min;control.max=max;control.step=step;control.value=value;control.setAttribute("aria-label",label);const row=el("label",label,"f404-control");row.append(control);controls.append(row);}
    const reaction=el("p","","f404-reaction");reaction.setAttribute("aria-live","polite");body.append(reaction);const actions=actionRow();
    const lock=btn("Record transmission",()=>{if(lock.disabled||stable<3)return;state.transmissionCaptured=true;window.AngelSky?.beginRainbow(state);state.weatherCleared=true;state.weatherClearedAt=Date.now();storm(false);save();closePanel(false);discovery();},"primary");lock.classList.add("capture-action");lock.disabled=true;actions.append(lock,btn("Reset tuning",()=>{freq.value=136.8;gain.value=32;stable=over=0;lock.disabled=true;explorer.receiverReady(false);state.receiverFrequency=136.8;state.receiverGain=32;save();}),btn("Return to conversation",goBack));let stable=0,over=0,last=performance.now(),eventUntil=0,previousBand="",lastReaction=-Infinity,priorFreq=+freq.value,rapid=0,priorGood=false;
    function react(text,now,urgent=false){if(now-lastReaction<(urgent?1700:5500))return;reaction.textContent="???  ·  "+text;lastReaction=now;}
    function tick(now){if(section!=="frequency404"||!panel.open)return;const dt=Math.min(.12,(now-last)/1000);last=now;const f=+freq.value,g=+gain.value,d=Math.abs(f-143.7),good=d<=.300001&&g>=35&&g<=70;stable=good&&now>=eventUntil?Math.min(3,stable+dt):0;over=d<=4.2&&g>72&&!state.lightningEventPlayed?over+dt:0;
      const band=d<=.3?"close":d<=1?"pattern":d<=2.8?"detected":"noise";S.carrier?.(d<=2.8?Math.max(0,1-d/3)*Math.min(1,g/45):0,f);if(band!==previousBand){if(now>=eventUntil&&band!=="noise"&&previousBand==="noise")explorer.expression("curious");if(band==="noise"&&previousBand&&previousBand!=="noise")react("It is alright. We know more about where to look now.",now);else if(band==="detected"&&previousBand==="pattern")react("Interesting. We may have been listening to a reflection.",now);previousBand=band;}
      if(f!==priorFreq){rapid+=Math.abs(f-priorFreq);priorFreq=f;}rapid=Math.max(0,rapid-dt*1.8);if(rapid>9){react("You have just visited twelve frequencies. Did you intend to listen to any of them?",now);rapid=0;}
      explorer.receiverPressure?.(over>0);if(over>0){frame.classList.add("signal-buildup");react("...you are amplifying the problem.",now,true);}else frame.classList.remove("signal-buildup");
      if(over>=.8&&!state.lightningEventPlayed){state.lightningEventPlayed=true;save();eventUntil=now+3300;stable=0;explorer.expression("startle");explorer.discharge?.();explorer.receiverPressure?.(false);S.chime();frame.classList.remove("signal-buildup");frame.classList.add("signal-strike");setTimeout(()=>frame.classList.remove("signal-strike"),2800);}
      if(now>=eventUntil&&eventUntil){eventUntil=0;explorer.expression("focus");}
      if(good&&!priorGood)react("...!",now,true);else if(!good&&band==="noise"&&now-lastReaction>10000&&f<140)react("A little higher...",now);priorGood=good;
      const quality=Math.round(Math.max(0,Math.min(100,100-d*10-Math.abs(g-53)*.81-(g>72?35:0))));readout.textContent=f.toFixed(1)+" MHz · GAIN "+g+"% · QUALITY "+quality+"%";wave.style.setProperty("--quality",String(Math.max(.12,quality/100)));display.dataset.band=band;status.textContent=now<eventUntil?"Direct discharge · recoverable":good?"Stable carrier · "+stable.toFixed(1)+" / 3 s":g>72&&d<=4.2&&!state.lightningEventPlayed?"Contact pressure · reduce gain":d<=1?"Repeating pattern · refine tuning":d<=2.8?"Anomalous carrier detected":"Ordinary interference";lock.disabled=stable<3||now<eventUntil;explorer.receiverReady(!lock.disabled);gameFrame=requestAnimationFrame(tick);}
    for(const c of [freq,gain])c.addEventListener("input",()=>{state.receiverFrequency=+freq.value;state.receiverGain=+gain.value;saveSoon();});gameFrame=requestAnimationFrame(tick);
  }
  function discovery(){window.AngelSky?.beginRainbow(state);state.weatherCleared=true;storm(false);save();signalSay([["Fiji", "WAIT WAIT WAIT."], ["???", "I see it."], ["Fiji", "Are those moons??"], ["???", "Possibly."], ["Fiji", "Oh my god. Is that someone's HOUSE?"], ["???", "Possibly."], ["Fiji", "...you're being really calm about this."], ["???", "I am experiencing a significant amount of excitement."], ["Fiji", "Aaaaaaaw. Look at your little halo."], ["Fiji", "Okay, but imagine if that's actually somebody's house somewhere. And they're just having a completely normal day. They have no idea we're sitting here looking at it."], ["???", "They might be looking at us."], ["Fiji", "...I don't know why, but that makes me really happy."], ["???", "Oh."], ["Fiji", "NOOOOO. Come back!"], ["???", "I recorded it."], ["Fiji", "You beautiful little genius."]],{end:()=>{signalSay([["Fiji", "Hey, you're always welcome to come hang out inside, you know. You don't have to sit next to a dumpster all night."], ["???", "The dumpster provides excellent wind protection."], ["Fiji", "Pahaha. I mean, fair enough."], ["???", "And the equipment is difficult to move."], ["Fiji", "Well, maybe we can figure something out eventually. We could make you a little setup in there."], ["???", "With access to the antenna?"], ["Fiji", "We'll figure it out."], ["???", "...I would like that."], ["Fiji", "Cool. I'll come visit you again."], ["???", "I will save anything unusual that I find."]],{end:()=>{state.firstSignalEncounterComplete=true;state.weatherCleared=true;state.friendshipStage="Encountered";storm(false);record("signalDiscovery");save();milestone("FRIENDSHIP UNLOCKED","Unknown Signal Ghost","ENCOUNTERED · RESONANCE JOURNALS AVAILABLE");syncAtlasButton();}});}},"social","wide");}
  function nameReveal(){signalSay([["???","I have decided."],["Fiji","On what??"],["???","My name."],["Fiji","OH. Oh my god okay. What is it?"],["???","Nullo."],["Fiji","Nullo. Aww. I love it."],["Nullo","Good. I have already labeled my equipment."],["Fiji","LMAOOO. Okay, so it's official then."],["Fiji","Wait. Does it still say ‘property of: me’ on the back?"],["Nullo","Yes. That is still accurate."],["Fiji","Pahahahaha. I love you."]],{end:()=>{explorer.refresh();if(state.nulloNameRevealed&&!state.sharedTuesday)sharedTuesdayIntro();}},"social","name");}
  // TX–004C. Recordings are actual local video files, not simulated radio titles.
  function sharedTuesdayIntro(){
    if(state.sharedTuesday)return;
    signalSay([["Nullo","Your frequency is becoming rather easy to recognize."],
      ["Fiji","Aww. Wait, did you find anything else?"],
      ["Nullo","NEW RECORDINGS SAVED FOR FIJI: 003"],
      ["Nullo","I thought you would want to see them for the first time, too."],
      ["Fiji","Oh my god, yes. Scoot over."],
      ["Fiji","...there's a screw digging into my ass."],
      ["Nullo","I was wondering where that went."]],
      {choices:[["Watch the recordings together",()=>openTransmissions(true,false)],["Save them for later",()=>world.focus()]]},"recognition","wide");
  }
  function releaseTransmissions(){
    NulloHome.setMedia(null);if(transmissionMedia){transmissionMedia.pause();transmissionMedia.removeAttribute("src");transmissionMedia.load();transmissionMedia=null;}
    S.transmissionFocus?.(false);stereo?.setFocus?.(1,.75);explorer?.nulloSeat?.(false);
  }
  function openTransmissions(story=false,upstairs=false){
    if(!state.nulloNameRevealed)return;
    story=story&&!state.sharedTuesday;
    page("transmissions","SALVAGE VISION / 143.7 MHz · 受信","The Recorded Unknown");
    S.transmissionFocus?.(true);stereo?.setFocus?.(prefs.resonanceWorld,.30);
    if(upstairs)explorer?.nulloSeat?.(true);
    const layout=el("div",null,"tx-receiver"),left=el("div"),shell=el("div",null,"tx-screen"),head=el("div",null,"tx-head"),video=el("video"),note=el("p",null,"tx-note"),count=el("div",null,"tx-meter"),channels=el("div",null,"tx-channels");
    video.controls=true;video.playsInline=true;video.preload="metadata";video.volume=prefs.audioEnabled?prefs.volume:0;video.muted=!prefs.audioEnabled;video.setAttribute("aria-label","Nullo’s saved transmission");transmissionMedia=video;if(upstairs)NulloHome.setMedia(video);
    shell.append(head,video);left.append(shell,note,count);layout.append(left,channels);body.append(layout);
    let selected=0;const buttons=NulloHome.recordings.map((r,i)=>{const b=btn("",()=>select(i),"tx-channel"),img=el("img");img.src="transmissions/"+r.id+".jpg";img.alt="";b.append(img,el("span",String(i+1).padStart(3,"0")+" · "+r.name));channels.append(b);return b;});
    const actions=actionRow(),finish=btn("Talk about the recordings",()=>{closePanel(false);sharedTuesdayAfter();},"primary");
    const skip=btn("Mark this recording reviewed",()=>mark());
    if(story)actions.append(skip,finish);actions.append(btn(upstairs?"Stand up":"Leave receiver",()=>closePanel()));
    function paint(){count.textContent=state.tx004bSeen.length+" / 3 recordings reviewed";buttons.forEach((b,i)=>{b.setAttribute("aria-pressed",String(i===selected));b.querySelector("span").textContent=String(i+1).padStart(3,"0")+" · "+NulloHome.recordings[i].name+(state.tx004bSeen.includes(i)?" ✓":"");});finish.disabled=state.tx004bSeen.length<3;}
    function mark(){if(!state.tx004bSeen.includes(selected)){state.tx004bSeen.push(selected);save();}paint();}
    function select(i){selected=i;const r=NulloHome.recordings[i];video.pause();video.poster="transmissions/"+r.id+".jpg";video.src="transmissions/"+r.id+".mp4";video.load();head.textContent=r.id.toUpperCase()+" / 00:12  ·  UNKNOWN SOURCE";note.textContent=r.note;paint();}
    video.addEventListener("ended",mark);video.addEventListener("error",()=>{if(transmissionMedia===video)note.textContent="This browser could not decode the recording. You can still review the observation and continue.";});
    select(story?([0,1,2].find(i=>!state.tx004bSeen.includes(i))??0):0);
  }
  function sharedTuesdayAfter(revisit=false,upstairs=false){
    if(state.sharedTuesday||revisit)return;
    const object=upstairs?NulloHome.ghost:signalAnchor();
    const speak=(lines,opts={})=>upstairs?say(lines,{...opts,object}):signalSay(lines,opts,"curious","wide");
    const finish=()=>speak([
      ["Nullo","...Interesting."],["Fiji","He's cute, right?"],
      ["Nullo","The interference continues after he leaves."],["Fiji","HE?"],["Nullo","...It."],["Fiji","Too late."],
      ["Fiji","Did you see what happened AFTER it left? Like it was still there, but not there?"],
      ["Nullo","I can't tell if the light belongs to it, or to whatever we are receiving through."],
      ["Fiji","So we have three recordings and about a thousand more questions."],
      ["Nullo","A productive afternoon."],
      ...(revisit?[]:[
      ["Fiji","You know, there's a whole listening lounge upstairs. We could get a TV up there and watch these on a bigger screen."],
      ["Nullo","Does it have a window?"],
      ["Fiji","A really big one."],
      ["Nullo","Electrical outlets?"],
      ["Fiji","I think so. And you wouldn't have to sit next to a dumpster anymore."],
      ["Nullo","It does have excellent reception."],
      ["Fiji","You can keep your receiver out here too. Come and go whenever you like."],
      ["Nullo","...I would like that."]])],
      {end:()=>{if(revisit)return;state.sharedTuesday=true;state.friendshipStage="Companion";state.nulloResidence="lounge";record("sharedTuesday");save();milestone("COMPANION","Nullo","A SHARED TUESDAY");explorer.refresh();}});
    speak([["Fiji","Do you think he's from some little planet somewhere?"],
      ["Nullo","We haven't established that he's on a planet."],
      ["Fiji","Awww. Look at him. He's like a swimming comma."],
      ["Nullo","That's not a recognized unit of measurement."],
      ["Fiji","Wait, go back. I wanna see him again."]],
      {end:()=>commaReplay(finish,upstairs)});
  }
  function commaReplay(finish,upstairs){
    const resume=()=>{closePanel(false);finish();};
    page("transmissions","SALVAGE VISION / 002 · 再生","Something Passed Through",resume);
    S.transmissionFocus?.(true);stereo?.setFocus?.(prefs.resonanceWorld,.30);
    if(upstairs)explorer?.nulloSeat?.(true);
    const shell=el("div",null,"tx-screen"),v=el("video");v.controls=true;v.playsInline=true;v.poster="transmissions/rec-002.jpg";v.src="transmissions/rec-002.mp4";v.volume=prefs.audioEnabled?prefs.volume:0;v.muted=!prefs.audioEnabled;
    transmissionMedia=v;if(upstairs)NulloHome.setMedia(v);shell.append(v);body.append(shell);
    const a=actionRow();a.append(btn("Continue talking",resume,"primary"));v.play().catch(()=>{});
  }
  function tvAction(action){
    if(!state.nulloMoved||state.room!=="upstairs"||!LoungeTV.act(state,action))return;
    LoungeTV.mix(state,prefs,inGame);save();syncAtlasButton();explorer.refresh();S.chime?.();
    if(action==="volume")toast("TV volume · "+Math.round(LoungeTV.state(state).volume*100)+"%");
  }
  function tvWatch(){if(!quietCompanion||!explorer.loungeStatus()?.seat||!state.nulloMoved)return;
    if(!LoungeTV.state(state).on)tvAction("power");explorer.tvWatch(!explorer.tvWatching());syncAtlasButton();world.focus();
  }
  function inspectTvFragment(o){
    const ghost=explorer.loungeStatus()?.ghost;
    if(ghost&&Math.hypot(o.x-ghost.x,o.z-ghost.z)<3.8&&!NulloHome.ensure(state).heard.PW002?.count){
      const moment=NulloHome.encounter(state,"lounge",Math.random,{fragment:true});
      if(moment?.id==="PW002"){say(moment.lines,{object:o,end:()=>{moment.commit();save();syncAtlasButton();}});explorer.expression("curious");return;}
    }
    say([["Fiji","It looks different every time the light moves."]],{object:o});
  }
  function nulloCompanion(o,place){
    const ls=explorer?.loungeStatus?.(),e=NulloHome.ensure(state);
    if(place==="lounge"&&LoungeObjects.state(state).playing&&!LoungeObjects.state(state).musicTalk){say([["Fiji","I didn't know you listened to stuff like this."],["Nullo","It was already here."],["Fiji","Do you like it?"],["Nullo","I've grown rather accustomed to it."]],{object:o,end:()=>{LoungeObjects.state(state).musicTalk=true;save();syncAtlasButton();}});return;}
    if(place==="lounge"&&quietCompanion&&ls?.seat&&ls.ghost?.seat&&ls.seat.couch!==ls.ghost.seat.couch){
      e.lounge??={};if(!e.lounge.couchComparison){e.lounge.couchComparison=true;save();say([["Fiji","I like this couch."],["Nullo","I've been conducting extensive comparative research."],["Fiji","LOL. Which one's better?"],["Nullo","Further investigation is required."]],{object:o});explorer.expression("social");return;}
    }
    const screen=place==="lounge"&&ls?.seat?.couch==="screen"&&quietCompanion;
    if(screen&&LoungeTV.manifest(state)&&!LoungeTV.state(state).noticed){
      say([["Fiji","UM."],["Nullo","Mm?"],["Fiji","Your jellyfish got out."],["Nullo","Oh. They do that occasionally."],["Fiji","WHAT DO YOU MEAN OCCASIONALLY."]],{object:o,end:()=>{LoungeTV.state(state).noticed=true;save();}});return;}
    const moment=NulloHome.encounter(state,place,Math.random,{screen});
    if(!moment&&screen&&LoungeTV.state(state).on&&LoungeTV.state(state).channel===0&&!LoungeTV.state(state).commented){
      say([["Fiji","Awww. You like this one?"],["Nullo","They appear to have very few responsibilities."],["Fiji","LOL."]],{object:o,end:()=>{LoungeTV.state(state).commented=true;save();}});return;
    }
    if(!moment){explorer.expression("social");world.focus();return;}
    if(moment.id==="PW004")LoungeTV.blueCue();
    // Mark an exchange only when completed, including the choices shown at its end.
    const end=()=>{moment.commit();const e=NulloHome.ensure(state);if(e.absentSeen)e.reunion=true;save();syncAtlasButton();};
    say(moment.lines,{object:o,end});explorer.expression(({CF001:"shared",CF002:"repair",CF003:"shared",PW002:"curious",PW003:"shared",PW004:"curious",PW005:"listening",PW006:"listening",PW007B:"listening",PIER001:"shared",PIER002:"shared"})[moment.id]||"social");
    if(moment.carrier){speech.nulloCarrier=true;S.carrier?.(.22,143.7);}
  }
  function loungeNullo(o){
    if(state.nulloLoungeGreeted){nulloCompanion(o,"lounge");return;}
    const greeted=()=>{state.nulloLoungeGreeted=true;const e=NulloHome.ensure(state);if(e.absentSeen)e.reunion=true;save();syncAtlasButton();};
    say([["Nullo","Oh. Hello."],["Fiji","You actually got a TV up here!"],["Nullo","It only needed three repairs. Four, counting the screw."]],
      {object:o,end:greeted});explorer.expression("recognition");
  }
  function nulloCassette(o){
    const tape=state.nulloTape??"shelf",player=o.id==="nulloDeck",side=NulloHome.sideOf(state);
    page("nulloCassette","BETWEEN STATIONS / ELECTRICAL RECORDINGS · VOL. 001",player?"Nullo’s cassette player":"Between Stations");
    const art=el("div",null,"tx-tape-art");art.dataset.tapeSide=side;art.append(el("small","NULLO / 143.7 MHz · SIDE "+side),el("strong",side==="B"?"T H E   S H A P E   O F   A   S I G N A L":"B E T W E E N   S T A T I O N S"),el("div","◉ ━━━ ◉","tx-reels"),el("small",side==="B"?"信号の形  /  5:40":"電気の記録  /  5:20"));body.append(art);
    p(tape==="held"?"Fiji is holding the cassette.":tape==="inserted"?"Cassette seated in the player.":"A mint-and-periwinkle cassette beside the television.");
    const grid=el("div",null,"tx-tape-list");
    NulloHome.tracklist.forEach((side,i)=>{const c=el("div");c.dataset.active=String(side===(i?"B":"A"));c.append(el("h3","SIDE "+(i?"B · 5:40":"A · 5:20")));side.forEach((name,j)=>c.append(el("p",String(j+1).padStart(2,"0")+"  /  "+name)));grid.append(c);});body.append(grid);
    p(tape==="inserted"?"Side "+side+" · continuous loop · audible from the rooftop":"Side "+side+" · ready to play","muted");
    const level=el("label","Cassette volume "),slider=el("input");slider.type="range";slider.min=0;slider.max=1;slider.step=.01;slider.value=prefs.nulloTapeVolume??1;slider.addEventListener("input",()=>{prefs.nulloTapeVolume=+slider.value;NulloHome.mixTape(state,prefs,inGame);Memory.savePrefs(prefs);});level.append(slider);body.append(level);
    const a=actionRow(),act=(action,message)=>{if(NulloHome.tapeAction(state,action)){NulloHome.syncTape(state);NulloHome.mixTape(state,prefs,inGame);save();explorer.refresh();S.chime?.();closePanel();toast(message);}};
    if(tape==="shelf")a.append(btn("Pick up cassette",()=>act("pickup","Holding · Between Stations"),"primary"));
    if(tape==="held")a.append(btn("Insert cassette",()=>act("insert","Between Stations · inserted"),"primary"));
    if(tape==="held"&&!player)a.append(btn("Return cassette to shelf",()=>act("return","Between Stations · returned"),"primary"));
    if(tape==="held"||tape==="inserted")a.append(btn("Flip cassette to Side "+(side==="A"?"B":"A"),()=>act("flip","Cassette flipped · Side "+(side==="A"?"B":"A"))));
    if(tape==="inserted"&&player)a.append(btn("Eject cassette",()=>act("eject","Holding · Between Stations"),"primary"));
    a.append(btn("Back",()=>closePanel()));
  }
  function manual(from=null){
    page("manual","Disc booklet","Instruction Manual",from);
    p("Fiji is on her way along the coast. Walk at her pace, drop in at the arcade, or spend the evening by the water.");
    const controls=[
      ["W / S · ↑ / ↓ · scroll","Walk forward or backward"],["A / D · ← / →","Step sideways"],["Drag the scene","Orbit the camera around Fiji"],
      ["While seated · drag / wheel · F / R","Look around including ceiling / zoom · view Fiji / TV-facing room view"],
      ["[ / ] · R","Orbit by keyboard · recenter behind Fiji"],["E / Enter · Q","Interact · cycle through nearby objects"],
      ["I · J · M","Inventory · journal · four-layer field map"],["W / S · A / D · ↑ / ↓","Select dialogue choices; Enter confirms"],["Esc","Leave dialogue, go back or pause"],
      ["Inspect an item","Drag or use WASD / arrow keys to rotate. Use + / −, wheel or zoom buttons. Press R to reset."]
    ];
    controls.forEach(([key,label])=>{const row=el("div",null,"row");row.append(el("span",key),el("span",label));body.append(row);});
    p("On touchscreens, hold the directional buttons to walk and drag the world to look around. Touch the nearby action to use it.","muted");
    p("The memory card records your position, items and journal in this browser. You can also save from the pause menu.","small");
    p("If Fiji gets stuck, open the pause menu and choose Travel to Arcade. It puts her at a safe checkpoint on the arcade floor.","small");
    if(Mob){p("Hoverboards · Take Moonmilk or Thornscript off the wall mount at the two Coonglove & Glass workstations, and Fiji walks with the board under her arm at her side. Hold K for two seconds near a board on its mount or parked on the ground to pick it up and carry it under her arm; hold K for two seconds again to set it down. Hold K + L together for 0.6 seconds to mount a parked or carried board outside (the coast and the Freeride Pier), and hold K + L for 0.6 seconds at a full stop with polarity lock (W + S) to step off: the board stays in the world at that spot and she walks normally. Indoors she walks with the board under her arm; she does not ride there. K and L have no other binding. In the Freeride Pier, the corner hint under the field map shows the TO WALK hold. Access the pier from the wall-mount menu (Ride at Freeride Pier) or by riding south from the promenade, and pick a practice route or press J to restart it in the corner panel. At a Coonglove & Glass board mount, A and D move the menu highlight and E chooses. The table-end prompt and the prompt right beside the board open the same menu. W propels; release W to coast. Tap S while going under 18 km/h to reverse; she brakes to a stop, then reverses at normal speed without holding S. Tap S twice to reverse faster, up to 100 km/h. At or above 18 km/h, tap S for a Moonball carve: a powerslide and quick body spin in place, not a 180, with no brake and no speed loss; she crouches into a ball as a placeholder. Holding S at a stop still reverses, and holding S after a double-tap brakes until she stops, then reverses. W+S locks polarity without reverse. A/D carve. F flips and G grabs, and both arms reach for the board; on G the board tilts forward. Hold a direction for W front / nose, S back / tail, A heel / left rail, D 360 shuvit / right rail, or no direction for Kickflip / Indy. Press F and G together in the air for the Seraph Sling flip grab: she holds the board behind her in a backflip. Shift+F spins the halo overhead when clearance and air time allow; the spin fits the air she has left. For the Moonloop backflip, release W, tap W in the air for a hover burst, then press F within the Moonloop window (0.65 seconds after the burst); she pitches backward through a full inversion and balls up in a tuck. Moonloop and Halo spin show a large chrome gothic trick title with Y2K sparkles and the key combination below it. Q gives a hop, vertical thrust, timed corner boost or a wall/rail vault; hold Q for a stronger jump. In the air, hold Q to turn your momentum upward: the board rises and slows its outward speed, so you get a lot of air without flying far. E is the magnetic latch: hold E for a wall ride or rail grind, and release E to leave. At the top rim of any bowl, press E + R for a Moonwheel: the hover field pins the board magnetically to the rim edge, cancels outward flight, and sweeps her feet up and over her head and back down onto the board; higher entry speed makes the spin much faster, and the clean trick scores 260 points plus a speed bonus. Press E + R a little early or while airborne: Moonwheel arms for half a second or catches from farther away and higher up, then dives nose-down back into the bowl faster than she entered. Shift+A/D powerslides; steer opposite when the countersteer cue lights. Tap or hold A for left and D for right before C (180°) or X (360°); the last press wins, a new ride starts RIGHT, and Space at LOCK NOW earns a perfect spin. Press C/X in the air with Space at LAND NOW to sync the spin onto a perfect landing; the queued spin also works after an air R retrospin or any other trick. While latched on a rail or magnet wall with E, C is a super tight 180 (Seraph Rail Whip or Ophanim Magnet Whip) and X is a tight 360 (Mecha Rail Rotor or Roswell Magnet Rotor); these latch combos only work while latched. R is the Ophanim Retrospin: on the ground she spins twice without losing speed; in the air she fires counterpropulsion thrust against her horizontal speed, lifts a little, and spins so she does not fly out of a bowl. It needs speed, clearance and enough air time. V is the Vanity Split: only in the air just after an air R spin (Ophanim Retrospin), a Halo spin or a Moonloop (a short 0.55-second window). Hold V for the splits with the board held flat behind her back while a timer runs; let go before she gets too close to the ground and the held seconds and milliseconds appear on screen in big chrome Y2K numerals (like the 2000 poster). If she still holds V when she is too close to the ground, she falls and has to get back up before she can ride again. Press 1–6 in the air for themed tricks when the clearance, air time and speed gates pass: 1 Seraph Wingover, 2 Mecha Corkscrew, 3 Vapor Moon Drift, 4 Saucer Tractor Spin, 5 Chrome Sunset Double, 6 Nephilim Skyhook. Press a second number within a fifth of a second to fuse the pair; there are 15 combinations, such as 12 Archangel Overdrive or 56 Chrome Nephilim. Space also hops high and short and braces a landing at LAND NOW. On touch screens use the arrow pad to move and the 21-button ride pad for A, W, S, D, F, G, Hop, Q, Halo, Slide, E, C, X, R, V Splits and 1–6.","small");}
  }
  function archives(from=null){
    page("archive","Disc booklet","World Archive",from);const grid=el("div",null,"cards");body.append(grid);
    for(const [status,t,b] of D.archive){const c=el("article",null,"tile");c.append(el("small",status),el("h3",t),el("p",b));grid.append(c);}
  }
  // Emergency checkpoint: leave every room, rest, ride or overlay cleanly and put
  // Fiji back at the safe arcade floor start. A ridden board is parked where she was.
  function travelToArcade(){
    if(!inGame||transition)return;
    if(panel.open)closePanel(false);
    if(eveningRest)endEveningRest(false);
    if(clawOpen)closeClaw(false);
    stopSpeech(false);
    clearTimeout(deckTimer);deckPending=false;
    if(explorer?.isRiding?.())explorer.parkRide?.();
    visit("shop",false,D.rooms.shop.start);
  }
  function pause(){
    if(!inGame)return;page("pause","Memory card / Disc 01","Tuesday, paused");
    p("Fiji · "+D.rooms[state.room].name+" · "+state.credits+" credits","muted");
    if(storeFailed)p("This browser can keep the memory card for the current tab session.","small");
    const list=el("div",null,"stack");body.append(list);
    const resume=btn("Resume",()=>closePanel()),travel=btn("Travel to Arcade",travelToArcade);
    travel.title="Emergency checkpoint · put Fiji back at Sticky Ghosts Arcade";
    list.append(resume,travel,el("p","Emergency checkpoint · use this if Fiji gets stuck.","small"));
    const actions=[["Save Memory",()=>{const ok=save();toast(ok?"Memory written · "+D.rooms[state.room].name:"Memory held for this session.");closePanel();}],
      ["Instruction Manual",()=>manual(pause)],["Settings",()=>settings(pause)],["World Archive",()=>archives(pause)],["Return to title",title]];
    for(const [label,fn] of actions)list.append(btn(label,fn));
  }
  function settings(from=null){
    page("settings","Disc preferences","Settings",from);
    let target=body;
    function folder(title,open=true){const d=el("details",null,"settings-section settings-folder");if(open)d.open=true;d.append(el("summary",title,"section-title"));target=el("div",null,"settings-folder-body");d.append(target);body.append(d);return target;}
    function note(text){target.append(el("p",text,"small"));}
    function line(text,input){const row=el("div",null,"row"),label=el("label",text);label.htmlFor=input.id;row.append(label,input);target.append(row);}
    function select(k,label,choices){const control=el("select");control.id="opt-"+k;for(const [v,t] of choices){const op=el("option",t);op.value=v;control.append(op);}
      control.value=String(prefs[k]);control.onchange=()=>setting(k,k==="resolution"?Number(control.value):control.value);line(label,control);}
    function range(k,label,min,max,step){const input=el("input");input.type="range";input.id="opt-"+k;input.min=min;input.max=max;input.step=step;input.value=prefs[k];input.oninput=()=>setting(k,Number(input.value));line(label,input);}
    function toggle(k,label){const b=btn(prefs[k]?"On":"Off",()=>{setting(k,!prefs[k]);b.textContent=prefs[k]?"On":"Off";b.setAttribute("aria-pressed",String(prefs[k]));});b.id="opt-"+k;b.setAttribute("aria-pressed",String(prefs[k]));line(label,b);}
    const audio=btn(soundOn?"Sound on":"Sound off",()=>toggleSound(audio));audio.id="opt-sound";audio.setAttribute("aria-pressed",String(soundOn));line("Audio output",audio);
    range("volume","Master volume",0,1,.05);range("music","Music / tape",0,1,.05);range("environment","Ambient sound",0,1,.05);range("botanicalVolume","Botanical acoustics",0,1,.05);range("livingResonance","Living Resonance",0,1,.05);range("resonanceVolume","Resonance Journal effects",0,1,.05);range("resonanceWorld","World sound inside Resonance Journal",0,1,.05);toggle("notifications","Notification chime");
    folder("Voices");
    select("dialogueFont","Dialogue typography",[["serif","Rosewater / literary serif"],["cyber","Cybercore / geometric"],["terminal","Terminal / monospace"],["original","Original / humanist"]]);
    toggle("dialogueSounds","Dialogue sounds");range("dialogueVolume","Dialogue volume",0,1,.05);toggle("signalVoice","Signal ghost voice (device speech)");
    toggle("characterVoices","Individual character & emotion voices");
    select("dialogueStyle","Dialogue sound texture / audition",[["glitch","01 · Soft computer glitch"],["petal","02 · Petal chimes"],["chatter","03 · Tiny creature chatter"],["signal","04 · Signal syllables"],["bubble","05 · Bubble clicks"],["glass","06 · Glass echoes"]]);
    note("Individual voices use character and mood. Turn that option off to use the selected texture for every line.");
    const audioStatus=el("p","Preview plays the selected texture through your device.","small");audioStatus.setAttribute("role","status");audioStatus.id="audio-preview-status";
    const preview=btn("Preview dialogue sound",async()=>{preview.disabled=true;try{
      if(!prefs.dialogueSounds){audioStatus.textContent="Dialogue sounds are off. Switch them on above.";return;}
      if(!prefs.volume||!prefs.dialogueVolume){audioStatus.textContent="Master or dialogue volume is zero. Raise both sliders.";return;}
      soundOn=await S.enable(true);setting("audioEnabled",true);audio.textContent="Sound on";audio.setAttribute("aria-pressed","true");
      const played=S.preview(prefs.dialogueStyle);audioStatus.textContent=played?"Preview sent to audio output. Check browser tab mute and device volume if silent.":"No preview generated. Check audio settings.";
    }catch{audioStatus.textContent="Audio could not start. Check browser sound permissions and try again.";}finally{preview.disabled=false;}});target.append(preview,audioStatus);
    folder("Camera");
    range("sensitivity","Camera sensitivity",.35,2,.05);toggle("invertX","Reverse X axis");toggle("invertY","Reverse Y axis");
    note("Reverse X axis and Reverse Y axis mirror the drag camera while Fiji walks on that axis. Turn them on to flip the camera direction.");
    folder("Hoverboard tutorial");
    toggle("rideTutorial","Ride tutorial · Level 1 beginner cues");
    folder("Cursor and panels",false);
    const cursorRow=el("div",null,"row"),cursorLabel=el("label","Cursor");cursorLabel.htmlFor="opt-cursor";
    const cursorPick=el("div",null,"cursor-pick"),cursorPic=el("img");cursorPic.alt="";cursorPic.src=prefs.cursor==="chromatic"?"assets/ui/chromatic-cursor.svg":"assets/ui/cursorus-interneticus.png";
    const cursorPreview=()=>{cursorPic.style.height=Math.round(34*prefs.cursorSize/100)+"px";cursorPic.style.opacity=String(1-prefs.cursorTransparency/100);};
    const cursorControl=el("select");cursorControl.id="opt-cursor";for(const [v,t] of [["cursorus","Cursorus Internetics · bubble trail"],["chromatic","Chromatic microterminal · old"]]){const op=el("option",t);op.value=v;cursorControl.append(op);}
    cursorControl.value=prefs.cursor;cursorControl.onchange=()=>{setting("cursor",cursorControl.value);cursorPic.src=cursorControl.value==="chromatic"?"assets/ui/chromatic-cursor.svg":"assets/ui/cursorus-interneticus.png";cursorPreview();};
    cursorPick.append(cursorPic,cursorControl);cursorRow.append(cursorLabel,cursorPick);target.append(cursorRow);
    function cursorRange(k,label,min,max,step,suffix){
      const row=el("div",null,"row"),lab=el("label",label);lab.htmlFor="opt-"+k;
      const wrap=el("div",null,"range-pick"),input=el("input");input.type="range";input.id="opt-"+k;input.min=min;input.max=max;input.step=step;input.value=prefs[k];
      const val=el("span",prefs[k]+suffix);
      input.oninput=()=>{setting(k,Number(input.value));val.textContent=input.value+suffix;cursorPreview();};
      wrap.append(input,val);row.append(lab,wrap);target.append(row);
    }
    cursorRange("cursorSize","Cursor size",50,150,5,"%");cursorRange("cursorTransparency","Cursor transparency",0,50,5,"%");cursorRange("panelOpacity","Panel opacity",25,100,5,"%");cursorPreview();
    note("Cursorus Internetics is the new default at the original 20 px size. Size runs from 50% to 150%. Transparency stops at 50% so the cursor stays easy to see. The old chromatic arrow keeps its CRT fill and star trail. Reduced motion always uses the still pointer.");
    note("Panel opacity fades the pink, orange and yellow CRT panels, side menus and the Level 1 and Level 2 ride cue panels. The default is 75%: the scene shows through one quarter. 100% is solid. The blue floor screen notice stays solid.");
    const rowsRow=el("div",null,"row"),rowsLabel=el("label","Tricks in the Level 2 judge panel");rowsLabel.htmlFor="opt-cueRows";
    const rowsPick=el("select");rowsPick.id="opt-cueRows";for(const [v,t] of [["1","1 line"],["2","2 lines · default"],["3","3 lines"],["4","4 lines"],["5","5 lines"],["6","6 lines"]]){const op=el("option",t);op.value=v;rowsPick.append(op);}
    rowsPick.value=String(prefs.cueRows??2);rowsPick.onchange=()=>{setting("cueRows",Number(rowsPick.value));if(mobInfo)renderRideCues(mobInfo);};
    rowsRow.append(rowsLabel,rowsPick);target.append(rowsRow);
    const cueReset=btn("Reset panel positions and sizes",()=>{resetCueLayout();cueReset.textContent="Panels back in their default place";});target.append(cueReset);
    note("The Level 1 and Level 2 panels float over the ride. Drag a panel by its body or title bar to move it. Pull the small corner grip to make it bigger or smaller. The game remembers the place and size in this browser. The judge panel shows the newest trick lines: more lines show more tricks at once, and the live line takes one of the lines while it runs.");
    target=body;
    select("resolution","Render resolution",[[320,"320 lines"],[480,"480 lines"],[720,"720 lines"]]);select("frame","Display frame",[["wide","Fit window"],["classic","Classic 4:3"]]);
    toggle("crt","CRT scanlines");select("motion","Motion",[["system","Follow device"],["still","Reduced"],["full","Full"]]);
    if(explorer)note("Renderer · "+explorer.renderer);
  }
  function atlasProgress(s){
    const entries=s.entries||[],items=s.items||[],j=s.cg001||{};
    const jelly=!!s.cg001&&j.stage!=="approach",argent=!!(s.keeperHintHeard||entries.includes("gesture")||s.argentNameRevealed||s.keeperQuietOpened||s.keeperQuietTalked),signal=!!(s.signalIntroduced||s.firstSignalEncounterComplete||s.nulloNameRevealed);
    const connections={jelly:{level:0,events:[]},argent:{level:0,events:[]},signal:{level:0,events:[]}};
    const mark=(id,level,title,detail)=>{const c=connections[id];c.level=Math.max(c.level,level);c.events.push([title,detail]);};
    if(jelly)mark("jelly",1,"First contact","A quiet presence at Coonglove & Glass.");
    if(jelly&&(j.dance?.crystalGranted||items.includes("meridianCrystal")))mark("jelly",2,"Shared rhythm","A dance, and a meridian crystal to remember it by.");
    else if(jelly&&j.stage==="complete")mark("jelly",2,"A familiar presence","An encounter at the glass shop completed.");
    if(items.includes("atlasShell")||entries.includes("atlasGift"))mark("jelly",3,"A pearl of presence","Jelly brought Fiji the Listening Shell in the Moonpool.");
    if(argent)mark("argent",1,"First encounter","Met the keeper inside the arcade.");
    if(argent&&s.serviceGateUnlocked)mark("argent",1,"The way onward","The coast opened beyond the arcade gate.");
    if(s.argentNameRevealed)mark("argent",2,"First plushie victory","Fiji held her prize as Argent introduced himself.");
    if(s.keeperQuietTalked)mark("argent",s.argentNameRevealed?3:2,"A quiet conversation","Fiji and the keeper shared a moment away from the arcade bustle.");
    if(signal)mark("signal",1,"First contact","An unfamiliar signal near the arcade.");
    if(signal&&s.transmissionCaptured)mark("signal",1,"A transmission retained","Fiji captured an unusual transmission.");
    if(s.familiarAcknowledged)mark("signal",2,"Recognition","The presence acknowledged Fiji's return.");
    if(s.nulloNameRevealed)mark("signal",3,"Name discovery","Nullo shared his name with Fiji.");
    if(s.sharedTuesday)mark("signal",4,"A Shared Tuesday","Three mysterious recordings and an invitation to the listening lounge.");
    return {jelly,argent,win:!!s.argentNameRevealed,signal,signalName:!!s.nulloNameRevealed,connections,memories:LivingInscriptions.unlocked(s)};
  }
  function atlasAccess(s){return s.items.includes("atlasShell")||Object.values(s.atlasNotes||{}).some(v=>typeof v==="string"&&v.trim());}
  function showAtlas(){
    page("atlas","Fiji’s field notes","Atlas of Presence");
    const atlas=el("iframe");atlas.id="atlas-frame";atlas.title="Atlas of Presence";atlas.src="atlas.html";body.append(atlas);
  }
  function toggleShell(){
    if(!owns("atlasShell")||atlasTransition||speech||transition||clawOpen||eveningRest||dance)return;
    if(panel.open)closePanel(false);
    const v=!explorer.shellHeld();if(!explorer.shellCarry(v)){toast("Put your board or plushie away first.");return;}
    toast(v?"Holding the Listening Shell":"Shell returned to its home");syncAtlasButton();world.focus({preventScroll:true});
  }
  function openAtlas(){
    if(quietCompanion)endQuietCompany();
    if(!atlasAccess(state)||atlasTransition)return;
    if(!inGame||speech||transition||clawOpen||eveningRest||dance||panel.open&&section!=="journal")return;
    if(explorer?.isRiding?.()){toast("Step off your hoverboard to read the Atlas.");return;}
    if(panel.open)closePanel(false);
    if(!owns("atlasShell")||!explorer?.shellReadStart?.()){showAtlas();return;}
    atlasTransition=true;syncLock();const flash=$("atlas-optical");flash.hidden=false;flash.classList.remove("listening");void flash.offsetWidth;flash.classList.add("listening");
    const finish=()=>{atlasTimer=0;atlasTransition=false;flash.hidden=true;flash.classList.remove("listening");showAtlas();};
    atlasTimer=setTimeout(finish,reduced()?20:1250);
  }
  function cancelAtlasTransition(){
    if(!atlasTransition)return;clearTimeout(atlasTimer);atlasTimer=0;atlasTransition=false;$("atlas-optical").hidden=true;$("atlas-optical").classList.remove("listening");explorer?.shellReadEnd?.();syncLock();world.focus({preventScroll:true});
  }
  window.addEventListener("message",e=>{
    const atlas=$("atlas-frame"),d=e.data;
    if(!panel.open||section!=="atlas"||!atlas||e.source!==atlas.contentWindow||e.origin!==(location.protocol==="file:"?"null":location.origin)||!d)return;
    if(d.type==="angel-atlas-ready")atlas.contentWindow.postMessage({type:"angel-atlas-state",progress:atlasProgress(state),notes:state.atlasNotes||{},still:reduced(),memory:atlasMemory,reading:prefs.reading?.atlas},location.protocol==="file:"?"*":location.origin);
    if(d.type==="angel-atlas-reading"){(prefs.reading||={}).atlas=Memory.readingView(d.view);Memory.savePrefs(prefs);}
    if(d.type==="angel-atlas-close"){atlasMemory="";save();goBack();}
    if(d.type==="angel-atlas-memory-read"&&LivingInscriptions.read(state,d.id)){atlasMemory="";saveSoon();}
    if(d.type==="angel-atlas-note"&&["jelly","argent","signal"].includes(d.id)&&atlasProgress(state)[d.id]&&typeof d.note==="string"){
      (state.atlasNotes||={})[d.id]=d.note.slice(0,1600);saveSoon();
    }
  });
  // RS–001B: open only after the entire first encounter; no preview stage controls in game.
  function openResonance(){
    if(!inGame||!Memory.resonanceStage(state)||speech||transition||clawOpen||eveningRest||dance||atlasTransition||deckPending||panel.open&&section!=="journal")return;
    if(explorer?.isRiding?.()){toast("Step off your hoverboard to read the Resonance Journals.");return;}
    page("resonance","Fiji’s research archive","Resonance Journals");S.journalOpen?.();stereo?.setFocus?.(prefs.resonanceWorld,.30);
    const journalFrame=el("iframe");journalFrame.id="resonance-frame";journalFrame.title="Resonance Journals";journalFrame.src="resonance/index.html";body.append(journalFrame);
  }
  window.addEventListener("message",e=>{
    const f=$("resonance-frame"),d=e.data;
    if(!panel.open||section!=="resonance"||!f||e.source!==f.contentWindow||e.origin!==(location.protocol==="file:"?"null":location.origin)||!d)return;
    const stage=Memory.resonanceStage(state);
    if(d.type==="angel-resonance-ready"){
      f.contentWindow.postMessage({type:"angel-resonance-state",stage,notes:state.resonanceNotes||{},optics:Memory.resonanceOptics(state.resonanceOptics),journalVolume:prefs.resonanceVolume,journalWorld:prefs.resonanceWorld,still:reduced(),reading:prefs.reading?.resonance},location.protocol==="file:"?"*":location.origin);
      f.focus({preventScroll:true});
    }
    if(d.type==="angel-resonance-reading"){(prefs.reading||={}).resonance=Memory.readingView(d.view);Memory.savePrefs(prefs);}
    if(d.type==="angel-xeno-harmonic"&&stage>=2&&Array.isArray(d.mask)&&d.mask.length===5&&d.mask.every(v=>typeof v==="boolean")){if(prefs.audioEnabled)SwimmingComma.journal(d.mask,prefs.resonanceVolume,Number.isFinite(d.proximity)?Math.max(0,Math.min(1,d.proximity)):.65);else SwimmingComma.stopJournal();}
    if(d.type==="angel-xeno-stop")SwimmingComma.stopJournal();
    if(d.type==="angel-resonance-close"){save();closePanel();}
    if(d.type==="angel-resonance-cue"&&stage>=1&&["hover","switch","tab","pulse","save","settings"].includes(d.kind)&&Number.isInteger(d.index)&&d.index>=0&&d.index<6){
      const unlocked=d.index===0&&stage>=1||d.index===1&&stage>=2;
      if(d.kind!=="save"||unlocked)S.journalCue?.(d.kind,d.index,!unlocked);
    }
    if(d.type==="angel-resonance-volume"&&stage>=1&&typeof d.volume==="number"&&Number.isFinite(d.volume)){
      prefs.resonanceVolume=Math.max(0,Math.min(1,d.volume));S.setJournalVolume?.(prefs.resonanceVolume);Memory.savePrefs(prefs);
    }
    if(d.type==="angel-resonance-world"&&stage>=1&&typeof d.volume==="number"&&Number.isFinite(d.volume)){
      prefs.resonanceWorld=Math.max(0,Math.min(1,d.volume));S.setJournalFocusLevel?.(prefs.resonanceWorld);stereo?.setFocus?.(prefs.resonanceWorld,.18);Memory.savePrefs(prefs);
    }
    if(d.type==="angel-resonance-note"&&((d.id==="SIG"&&stage>=1)||(d.id==="XEN"&&stage>=2))&&typeof d.note==="string"){
      (state.resonanceNotes||={})[d.id]=d.note.slice(0,1600);saveSoon();
    }
    if(d.type==="angel-resonance-optics"&&stage>=1){state.resonanceOptics=Memory.resonanceOptics(d.optics);saveSoon();}
  });
  function journal(reflect=false){
    page("journal","Fiji’s field notes","Tuesday journal");
    if(atlasAccess(state))body.append(btn("Open Atlas of Presence",openAtlas,"primary"));else p("The Atlas has not yet been received.","muted");
    if(Memory.resonanceStage(state)>0)body.append(btn("Open Resonance Journals",openResonance,"primary"));
    if(has("resonance")){
      const question=el("h3","If something inherits your memories, does a part of you continue to exist within it?","section-title");body.append(question);
      if(state.cup)p(D.ritual[state.cup].note,"muted");
      const list=el("div",null,"stack");body.append(list);
      for(const [id,label] of Object.entries(D.readings)){
        const item=btn(label,()=>{state.reading=id;save();for(const n of list.children)n.setAttribute("aria-pressed",String(n===item));});
        item.setAttribute("aria-pressed",String(state.reading===id));list.append(item);
      }
    }
    const lab=el("label","Fiji’s own words","block");lab.htmlFor="reflection";const input=el("textarea");input.id="reflection";input.maxLength=1600;input.placeholder="Something worth remembering…";input.value=state.note;
    input.oninput=()=>{state.note=input.value;saveSoon();};input.onchange=save;body.append(lab,input);
    body.append(el("h3","Observations · "+state.entries.length,"section-title"));
    const list=el("div",null,"cards");body.append(list);
    for(const id of [...state.entries].reverse()){const entry=D.entries[id];if(!entry)continue;const tile=el("article",null,"tile");tile.append(el("h3",entry[0]),el("p",entry[1]));if(id==="signalDiscovery"){const note=tile.querySelector("p");note.before(el("small","FIJI’S PERSONAL NOTE"));tile.insertBefore(el("p","A repeating signal was detected. An incomplete visual frame was recovered. Its origin is unknown."),note.previousSibling);tile.insertBefore(el("small","CONFIRMED OBSERVATIONS"),tile.children[1]);const img=el("img",null,"full-photo");img.src="assets/ui/signal-discovery.svg";img.alt="Unverified optical reconstruction";tile.append(img);}list.append(tile);}
    if(reflect){panel.scrollTop=0;body.scrollTop=0;}
  }
  function map(){
    page("map","Fiji’s field notes","Field map");
    const tabs=el("div",null,"map-tabs");body.append(tabs);
    for(const [id,[name]] of Object.entries(Chart.layers)){
      const b=btn(name,()=>{layer=id;map();});b.setAttribute("aria-pressed",String(layer===id));tabs.append(b);
    }
    p(Chart.layers[layer][1],"muted");const top=el("div",null,"map-top");top.append(el("span",D.rooms[state.room].name),el("span","N ↑"));body.append(top);
    const cv=el("canvas",null,"map-canvas");cv.width=580;cv.height=235;cv.setAttribute("aria-label",D.rooms[state.room].name+" floor plan. The amber arrow marks Fiji and her viewing direction.");body.append(cv);Chart.draw(cv,state,layer);
    const list=el("ul",null,"map-key");const pins=Chart.known(state,layer),local=pins.filter(i=>i[1]===state.room);
    list.append(el("li","Fiji · "+D.rooms[state.room].name));local.forEach((pin,i)=>list.append(el("li",(i+1)+". "+pin[4])));body.append(list);
    const other=pins.filter(i=>i[1]!==state.room);if(other.length)p("Recorded elsewhere · "+other.map(i=>i[4]).join(" / "),"small");
    if(!local.length&&layer!=="visible")p("No trace recorded on this layer here yet.","small");
    p("Visited this Tuesday · "+state.rooms.map(id=>D.rooms[id].name).join(" / "),"small");
  }
  const icons={token:"assets/ui/token.webp",keepsake:"assets/ui/counter.webp",tape:"assets/ui/tape.webp",charm:"assets/ui/charm.webp",plushMallowbite:"assets/ui/plush-mallowbite.svg",plushDizzi:"assets/ui/plush-dizzi.svg",plushTrashAngel:"assets/ui/plush-trash-angel.svg",plushHaloFang:"assets/ui/plush-halo-fang.svg",plushDuck:"assets/ui/plush-duck.svg"};
  const iconsExtra={atlasShell:"assets/ui/atlas-shell.png",pinkGlass:"assets/ui/pink-glass.svg"};
  // Custom plushie portraits render off the inventory-open path; finished images swap in place.
  window.addEventListener("reliquary-portrait",e=>{
    const d=e.detail||{};if(!d.id||!d.url)return;
    document.querySelectorAll('img[data-reliquary-id="'+d.id+'"]').forEach(img=>{img.src=d.url;if(d.fallback)img.dataset.portraitFallback="true";});
  });
  // Only plushies get the 3D studio portrait icons; other collectibles keep their original icons.
  function itemIcon(id,s=state){return Reliquary?.isPlush?.(id)?Reliquary.portrait(id,s||state):(id==="meridianCrystal"?"assets/ui/meridian-crystal.svg":iconsExtra[id]||icons[id]||"assets/ui/service-key.svg");}
  function iconImg(id){const img=el("img");img.src=itemIcon(id,state);img.alt="";if(Reliquary?.isPlush?.(id))img.dataset.reliquaryId=id;return img;}
  function plushOwned(){return Object.keys(D.plushies||{}).filter(owns);}
  function takePlush(id){
    if(!Inhabiting.hold(state,id,false)){toast("Walk up to that plushie to pick it up.");return;}
    explorer.refreshPlushies();save();closePanel();toast("Holding "+D.plushies[id].name+" · Walk to a surface and press E");
  }
  function packPlush(){Inhabiting.putAway(state);explorer.refreshPlushies();save();closePanel();toast("Plushie tucked into Fiji’s pocket");}
  function equipMote(yes,backPage=null){
    if(!Inhabiting.equip(state,yes))return;explorer.refreshPlushies();save();toast(yes?"Moté is riding with Fiji":"Moté tucked into Fiji’s pocket");
    if(backPage)backPage();else closePanel();
  }
  function plushiesPage(back=null){
    page("plushies","Claw machine prizes","Fiji’s plushies",back);
    const owned=plushOwned();
    if(!owned.length){p("Win a plushie in the Ghost Claw machine at Sticky Ghosts Arcade. It will come home in Fiji’s pocket.","muted");actionRow().append(btn("Close",()=>closePanel()));return;}
    p("Hold a plushie, walk up to furniture, and press E to place it. Q cycles nearby spots. Walk up to a displayed plushie to pick it up again, or choose Rotate to turn it 45°.","muted");
    for(const id of owned){
      const item=D.plushies[id],card=el("div",null,"treasure-row"),img=iconImg(id),copies=state.items.filter(k=>k===id).length;
      const info=el("div");info.append(el("strong",item.name+(copies>1?" ×"+copies:"")),el("span",Inhabiting.location(state,id),"small"));
      card.append(img,info);const row=actionRow(card);
      if(Inhabiting.state(state).held===id)row.append(btn("Put in pocket",packPlush));
      else if(state.plushies?.[id]){
        row.append(btn("Rotate ↻",()=>{if(Inhabiting.rotate(state,id,Math.PI/4)){explorer.refreshPlushies();save();S.chime?.();plushiesPage(back);}},"option-button"));
        row.append(el("span","Pick up in room","small"));
      }
      else row.append(btn("Hold",()=>takePlush(id),"option-button primary"));
      body.append(card);
    }
    actionRow().append(btn(back?"Back to the pocket":"Close",()=>back?back():closePanel()));
  }
  function keepsakeBoxPage(){
    if(!Inhabiting.nearby({...state,inhabiting:{...Inhabiting.state(state),held:""}}).some(o=>o.id==="treasureBox"))return;
    if(section!=="keepsakeBox")page("keepsakeBox","Coonglove & Glass","The keepsake box");
    else body.replaceChildren();
    const stage=el("canvas",null,"keepsake-view");stage.setAttribute("aria-label","Open black cat keepsake box in the room");body.append(stage);
    explorer.keepsakeBox?.(true,stage);
    p("A little place for the things that don’t need to become anything yet.","muted");
    for(const id of Inhabiting.boxItems){
      const card=el("div",null,"treasure-row"),img=iconImg(id);
      const info=el("div");info.append(el("strong",D.items[id]?.name||id),el("span",owns(id)?Inhabiting.location(state,id):"Not collected","small"));card.append(img,info);
      const row=actionRow(card),stored=Inhabiting.state(state).box.includes(id);
      if(owns(id))row.append(btn(stored?"Take out":"Store",()=>{if(Inhabiting.store(state,id,!stored)){save();S.chime?.();keepsakeBoxPage();}},stored?"option-button":"option-button primary"));
      body.append(card);
    }
    actionRow().append(btn("Close the box",()=>closePanel(),"option-button primary"));
  }
  function inventory(){
    if(section==="inventory")body.replaceChildren();
    else {if(section!=="inspect"&&section!=="plushies")inventoryTab="carried";page("inventory","Fiji’s pocket","Inventory");}
    const a=Inhabiting.state(state);
    const rows=[],placed={},heldShown={};
    for(const id of state.items){
      if(!D.items[id])continue;
      const isPlush=!!D.plushies?.[id],isBox=Inhabiting.boxItems.includes(id);
      let stored=false,label="";
      if(isPlush){
        if(state.plushies?.[id]&&!placed[id]){placed[id]=true;stored=true;label=Inhabiting.location(state,id);}
        else if(a.held===id&&!heldShown[id]){heldShown[id]=true;label="Held";}
        else label="In pocket";
      }else if(isBox){
        if(a.box.includes(id)){stored=true;label="Keepsake box";}
        else label="In pocket";
      }else if(id==="charm"){label=a.charmEquipped?"Worn on hip":"In pocket";}
      rows.push({id,stored,label});
    }
    const carriedCount=rows.filter(r=>!r.stored).length,storedCount=rows.length-carriedCount;
    const tabs=el("div",null,"tabs");tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label","Inventory view");
    for(const [key,label,count] of [["carried","With Fiji",carriedCount],["stored","Stored",storedCount]]){
      const b=btn(label+" · "+count,()=>{inventoryTab=key;inventory();});
      b.setAttribute("role","tab");b.setAttribute("aria-pressed",String(inventoryTab===key));tabs.append(b);
    }
    body.append(tabs);
    p(state.items.length+" collected items   /   "+state.credits+" credits","accent");
    const current=rows.filter(r=>inventoryTab==="stored"?r.stored:!r.stored);
    if(!current.length)p(inventoryTab==="stored"?"Nothing is stored yet. Place a plushie on furniture or keep something in the keepsake box.":"Fiji’s pocket is empty. Everything she owns is stored in the room or the keepsake box.","muted");
    else{
      const grid=el("div",null,"gallery treasure-gallery");body.append(grid);
      const groups=new Map();
      for(const r of current){const g=groups.get(r.id)||{id:r.id,count:0,labels:new Set(),label:""};g.count++;if(r.label)g.labels.add(r.label);if(!g.label)g.label=r.label;groups.set(r.id,g);}
      for(const g of groups.values()){
        const id=g.id,b=btn("",()=>inspect(id,false,inventory));
        b.append(iconImg(id));b.append(el("strong",D.items[id].name+(g.count>1?" ×"+g.count:"")));
        if(D.plushies?.[id]||id==="charm"||Inhabiting.boxItems.includes(id)){
          let status="";
          if(g.labels.has("Held"))status="Held"+(g.count>1?" · +"+(g.count-1)+" in pocket":"");
          else if(g.labels.has("Worn on hip"))status="Worn on hip";
          else if(g.count>1&&g.labels.has("In pocket"))status="In pocket · ×"+g.count;
          else status=g.label||Array.from(g.labels)[0]||"In pocket";
          if(status)b.append(el("small",status,"treasure-status"));
        }
        grid.append(b);
      }
    }
    const row=actionRow();
    if(plushOwned().length)row.append(btn("Plushies",()=>plushiesPage(inventory)));
    if(owns("charm"))row.append(btn(a.charmEquipped?"Remove Moté":"Wear Moté on hip",()=>equipMote(!a.charmEquipped,inventory)));
    if(a.held)row.append(btn("Put held plushie away",packPlush));
    p("Stored and displayed items remain collected. Visit them in the room to retrieve them.","small");
  }
  let modelCanvas=null,modelRenderer=null;
  function previewSurface(){
    if(!modelCanvas){modelCanvas=el("canvas");modelRenderer=window.Tuesday3D.renderer(modelCanvas);}
  }
  function inspect(id,forSale=false,returnTo=null,received=false){
    const item=id==="pinkGlass"&&!owns(id)?Jelly.fragment:D.items[id];page("inspect",item.kind,item.name,returnTo);
    if(id==="keepsake"){
      const img=el("img",null,"full-photo");img.src="assets/ui/counter.webp";img.alt="Fiji, Lance and the rainbow raccoon at the counter of Coonglove & Glass.";
      body.append(img);p(item.detail);return;
    }
    if(received){
      const notice=el("div",null,"item-received");notice.setAttribute("role","status");notice.append(el("small",id==="serviceKey"?"KEY ITEM / ADDED TO INVENTORY":"FOUND OBJECT / ADDED TO INVENTORY"),el("strong","ITEM RECEIVED"),el("span",item.name));body.append(notice);
    }
    const stage=el("div",null,"item-stage");
    previewSurface();modelCanvas.tabIndex=0;
    modelCanvas.setAttribute("aria-label","3D "+item.name+". Drag to turn, or use WASD / arrow keys.");
    stage.append(modelCanvas);body.append(stage);
    const isPlush=!!D.plushies?.[id];
    const G=window.Tuesday3D,root=G.group(),cy=isPlush?.27:id==="charm"?.16:id==="tape"?.13:0;
    const pivot=G.group(root,0,cy,0);pivot.dynamic=true;const obj=window.TuesdayModels.object(G,pivot,id);obj.p[1]=-cy;
    Reliquary?.customizeRoot(root,id,state,obj);
    const props={yaw:.26,pitch:.22,zoom:1};modelRenderer.setRoot(root);
    const controls=el("div",null,"turntable-controls");body.append(controls);
    const meter=el("span",null,"small");meter.setAttribute("aria-live","off");
    const draw=()=>{
      if(!stage.isConnected)return;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
      const height=Math.round(Math.min(420,h*1.3)),width=Math.round(height*w/h);if(modelCanvas.height!==height)modelCanvas.height=height;if(modelCanvas.width!==width)modelCanvas.width=width;
      const distance=(isPlush?1.3:id==="atlasShell"?1.75:id==="receiver"?1.85:id==="tape"?1.68:id==="charm"?1.37:1.05)/props.zoom;
      obj.r[1]=props.yaw;pivot.r[0]=props.pitch-.22;
      modelRenderer.draw([0,cy+Math.sin(.22)*distance,Math.cos(.22)*distance],[0,cy,0],{fov:.82,density:0});
      const degrees=((Math.round(props.yaw*180/Math.PI)%360)+360)%360;
      meter.textContent=String(degrees).padStart(3,"0")+"°  /  "+Math.round(props.zoom*100)+"%";
      modelCanvas.dataset.angle=String(degrees);modelCanvas.dataset.pitch=String(props.pitch);
    };
    const change=(yaw=0,zoom=0,pitch=0)=>{
      props.yaw+=yaw;props.zoom=Math.min(1.8,Math.max(.65,props.zoom+zoom));props.pitch+=pitch;draw();
    };
    const reset=()=>{props.yaw=.26;props.pitch=.22;props.zoom=1;draw();};
    for(const [text,fn,aria] of [["⟲",()=>change(-Math.PI/8),"Rotate left"],["⟳",()=>change(Math.PI/8),"Rotate right"],["−",()=>change(0,-.1),"Zoom out"],["+",()=>change(0,.1),"Zoom in"],["Reset",reset,"Reset preview"]]){
      const b=btn(text,fn);b.setAttribute("aria-label",aria);controls.append(b);
    }
    let pointer=null;modelCanvas.onpointerdown=e=>{pointer=[e.pointerId,e.clientX,e.clientY];modelCanvas.setPointerCapture(e.pointerId);};
    modelCanvas.onpointermove=e=>{if(!pointer||pointer[0]!==e.pointerId)return;
      change((e.clientX-pointer[1])*.013,0,(e.clientY-pointer[2])*.009);pointer[1]=e.clientX;pointer[2]=e.clientY;};
    modelCanvas.onlostpointercapture=()=>{pointer=null;};modelCanvas.onpointerup=()=>{pointer=null;};
    modelCanvas.onwheel=e=>{e.preventDefault();change(0,-Math.sign(e.deltaY)*.08);};
    p("Hold WASD / arrows · Full rotation  ·  Drag · Turn  ·  + / − · Zoom  ·  R · Reset","small");
    const info=el("div",null,"item-info");info.append(meter,el("p",item.detail));body.append(info);
    if(id==="atlasShell"&&owns(id)){body.append(btn("Open Atlas of Presence",()=>{closePanel(false);openAtlas();},"primary"),btn(explorer?.shellHeld?.()?"Return shell to shelf":"Carry the Listening Shell",toggleShell));}
    if(isPlush){const row=actionRow();if(Inhabiting.state(state).held===id)row.append(btn("Put in pocket",packPlush));else if(owns(id)&&!state.plushies?.[id])row.append(btn("Hold plushie",()=>takePlush(id),"option-button primary"));else if(state.plushies?.[id]){row.append(btn("Rotate ↻",()=>{if(Inhabiting.rotate(state,id,Math.PI/4)){explorer.refreshPlushies();save();S.chime?.();inspect(id,false,returnTo);}},"option-button"));p("Rotate turns it 45° in place. Walk up to it in the room to pick it up.","small");}row.append(btn("Plushies",()=>plushiesPage(returnTo||inventory)));}
    if(id==="charm"&&owns(id)&&!forSale){const row=actionRow();row.append(btn(Inhabiting.state(state).charmEquipped?"Remove from hip":"Wear on hip",()=>equipMote(!Inhabiting.state(state).charmEquipped)));}

    if(forSale){
      p(item.cost+" credits  /  Fiji has "+state.credits+" credits","accent");
      const b=btn(owns(id)?"In Fiji’s inventory":"Acquire for "+item.cost+" credits",()=>{
        if(owns(id)||state.credits<item.cost)return;
        state.credits-=item.cost;state.items.push(id);Reliquary?.recordAcquired(state,id,Reliquary.sourceFor(id));save();S.chime();
        inspect(id,true,returnTo);const status=el("p","Item acquired · "+item.name,"accent");status.setAttribute("role","status");body.append(status);
      });
      b.disabled=owns(id)||state.credits<item.cost;
      const actions=actionRow();actions.append(b,btn("Open inventory",inventory));
      if(id==="charm")p("Physical edition in concept development. This exchange uses game credits.","small");
    }
    if(id==="receiver"&&returnTo){actionRow().append(btn("Continue conversation",returnTo,"primary"));p("E / Space · Continue conversation","small");}
    if(returnTo&&(id==="pinkGlass"&&returnTo!==inventory||received&&id==="meridianCrystal")){actionRow().append(btn("Continue conversation",returnTo,"primary"));inspection={change,reset,draw,continueConversation:returnTo};draw();return}
    if(received){actionRow().append(btn("Continue exploring",()=>closePanel(),"primary"));p("E / Space · Continue exploring","small");}
    inspection={change,reset,draw,continueConversation:received?()=>closePanel():id==="receiver"?returnTo:null};draw();
  }
  function tuner(){
    page("tuner","Cabinet 02 / Sticky Ghosts Arcade","Tide Tuner");
    p("Catch three tones as the needle crosses the lit band. Each press locks one tone.");
    const meter=el("div",null,"meter"),target=el("i",null,"target"),needle=el("i",null,"needle");meter.append(target,needle);body.append(meter);
    const label=el("p","","accent");label.setAttribute("aria-live","polite");body.append(label);
    const row=actionRow(),dial=el("input");dial.type="range";dial.min=0;dial.max=100;dial.step=1;dial.value=12;dial.id="tuning-dial";dial.setAttribute("aria-label","Tuning dial from 0 to 100");body.append(dial);
    let manualMode=reduced(),attempts=0,hits=0,value=12,start=performance.now(),low=40,high=60;
    const lock=btn("Lock tone",check,"primary"),mode=btn("",()=>{manualMode=!manualMode;reset();}),again=btn("Play again",reset);
    row.append(lock,mode,again);
    function paint(){needle.style.left="calc("+value+"% - 2px)";target.style.left=low+"%";target.style.width=(high-low)+"%";}
    function reset(){body.querySelectorAll(".tide-win,.tide-watch").forEach(n=>n.remove());attempts=0;hits=0;low=40;high=60;start=performance.now();value=12;dial.value=12;dial.hidden=!manualMode;
      lock.disabled=false;again.hidden=true;mode.textContent=manualMode?"Use sweeping needle":"Use tuning dial";label.textContent=(manualMode?"Turn dial to ":"Watch for ")+low+"–"+high+" · best "+state.best+"/3";paint();}
    function check(){
      if(attempts>=3){closePanel();return;}const caught=value>=low&&value<=high;attempts++;if(caught){hits++;S.chime();}
      if(attempts===3){
        const firstWin=hits===3&&state.best<3;state.best=Math.max(state.best,hits);record("game");save();explorer.refresh();label.textContent=hits+"/3 tones locked · best "+state.best+"/3";
        if(firstWin&&!state.tideVictorySeen){
          const resonance=el("div",null,"tide-win");resonance.append(el("i"),el("i"),el("i"),el("strong","CARRIER ACQUIRED"),el("small","ASCENDING RESONANCE"));body.append(resonance);
          const watch=btn("Watch the cabinet",()=>closePanel(),"primary tide-watch");body.append(watch);watch.focus();
        }
        lock.disabled=true;again.hidden=false;label.textContent+=" · E to continue exploring";return;
      }
      low=attempts===1?21:62;high=low+20;
      label.textContent=(caught?"Locked. ":"Slipped. ")+"Next band "+low+"–"+high+" · "+hits+"/"+attempts;paint();
    }
    function tick(t){if(section!=="tuner"||!panel.open)return;
      if(!manualMode&&attempts<3){value=(Math.sin((t-start)*.0028)+1)*50;paint();}gameFrame=requestAnimationFrame(tick);}
    dial.oninput=()=>{value=Number(dial.value);paint();};reset();gameAction=check;gameFrame=requestAnimationFrame(tick);
  }
  const movement=new Set(["w","a","s","d","arrowup","arrowleft","arrowdown","arrowright"]);
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();
    if(quietCompanion&&!panel.open&&!speech){if(k==="f"||k==="r"){e.preventDefault();explorer?.seatView(k==="f"?"face":"reset");syncAtlasButton();return;}if(k==="escape"&&explorer?.tvWatching?.()){e.preventDefault();explorer.tvWatch(false);syncAtlasButton();return;}if(["e","escape","w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){e.preventDefault();endQuietCompany();}else if(k==="u"&&!e.repeat){e.preventDefault();openAtlas();}return;}
    if(atlasTransition){e.preventDefault();if(k==="escape"&&!e.repeat)cancelAtlasTransition();return;}
    if(eveningRest){
      if(panel.open){if(k==="escape"&&!e.repeat){e.preventDefault();closePanel();}return;}
      if((k==="1"||k==="2")&&!e.repeat){e.preventDefault();startSnuggle(k==="1"?"nuzzle":"hug");}
      else if((k==="escape"||k==="e")&&!e.repeat){e.preventDefault();endEveningRest();}
      else if(["[","]","r","f"].includes(k)){e.preventDefault();if(k==="r")explorer.recenter();else if(k==="f")explorer.eveningFace();else explorer.orbit(k==="["?.13:-.13);}
      return;
    }
    if(clawOpen){if(k==="escape"&&!e.repeat){e.preventDefault();closeClaw(!!clawAwarded);}return;}
    if(e.target.matches?.("textarea,input,select")&&!(section==="frequency404"&&k==="escape")&&!(section==="tuner"&&k==="e"))return;
    if(transition){if(["enter","escape","e"," "].includes(k)){e.preventDefault();transition();}return;}
    if(panel.open){
      if(section==="frequency404"&&k==="escape"){e.preventDefault();goBack();return;}
      if(section==="inspect"&&inspection){
        if(inspection.menu){
          if(["a","d","arrowleft","arrowright"].includes(k)){if(!e.repeat){e.preventDefault();inspection.menu.move(k==="a"||k==="arrowleft"?-1:1);}return;}
          if(k==="e"&&!e.repeat){e.preventDefault();inspection.menu.choose();return;}
        }
        if(["e"," "].includes(k)&&!e.repeat&&inspection.continueConversation){e.preventDefault();inspection.continueConversation();return;}
        if(inspectDirections[k]){e.preventDefault();if(!e.repeat)beginInspectRotation(k);return;}
        const act={"+":()=>inspection.change(0,.1),"=":()=>inspection.change(0,.1),"-":()=>inspection.change(0,-.1),r:inspection.reset}[k];
        if(act){e.preventDefault();act();return;}
      }
      if(section==="tuner"&&k==="e"&&!e.repeat){e.preventDefault();gameAction?.();return;}
      if(inGame&&!e.repeat&&({inventory:"i",journal:"j",map:"m"})[section]===k){e.preventDefault();closePanel();}return;
    }
    if(!inGame){
      if(["arrowup","arrowdown"].includes(k)){e.preventDefault();const options=[...document.querySelectorAll(".title-choice:not(:disabled)")],at=options.indexOf(document.activeElement);
        options[(at+(k==="arrowup"?-1:1)+options.length)%options.length].focus();}
      if(k==="enter"&&!document.activeElement.matches("button")){e.preventDefault();newGame();}return;
    }
    if(speech){
      if(speech.object?.id==="swimmingComma"&&movement.has(k)){e.preventDefault();stopSpeech();explorer.key(k,true);return;}
      if(["arrowup","arrowdown","arrowleft","arrowright","a","d","w","s"].includes(k)&&speech.choices&&speech.i===speech.lines.length-1){e.preventDefault();const bs=[...$("responses").querySelectorAll("button")],i=bs.indexOf(document.activeElement),backward=["arrowup","arrowleft","a","w"].includes(k);bs[(i<0?(backward?bs.length-1:0):(i+(backward?-1:1)+bs.length)%bs.length)]?.focus();S.select?.();return;}
      if([" ","enter","e"].includes(k)&&deckFocus&&!e.repeat){e.preventDefault();activateDeck();return;}
      if([" ","enter"].includes(k)&&!e.repeat){e.preventDefault();if(speech.choices&&speech.i===speech.lines.length-1){if($("responses").contains(document.activeElement))document.activeElement.click();else $("responses").firstElementChild?.click();}else advance();return;}
      if(k==="escape"){e.preventDefault();stopSpeech();}else if(k==="e"&&!e.repeat){e.preventDefault();if(speech.choices&&speech.i===speech.lines.length-1&&$("responses").contains(document.activeElement))document.activeElement.click();else advance();}
      else if(k==="enter"&&e.target.tagName!=="BUTTON"){e.preventDefault();advance();}return;
    }
    if((k==="k"||k==="l")&&stepOffReady()){if(!e.repeat){e.preventDefault();stepOffKey(k,true);}return;}
    if(Mob&&explorer?.isRiding?.()){
      if((k==="e"||k==="enter")&&nearby[nearIndex]?.id==="quayGate"){if(e.repeat)return;e.preventDefault();interact();return;}
      if(k==="t"&&!e.repeat&&(window.AngelUnified?.listener(state)||state).room==="freeride"){e.preventDefault();cycleFloorLook();return;}
      if(k==="j"&&!e.repeat&&(window.AngelUnified?.listener(state)||state).room==="freeride"){e.preventDefault();explorer.resetRide($("mob-route").value);save();return;}
      if(rideKeys.has(k)){if(k===" "&&e.target.closest?.("button"))return;e.preventDefault();explorer.key(k,true);return;}
    }
    if(k===" "&&state.room==="quay"&&state.z>115&&!e.target.closest?.("button")&&!e.repeat){e.preventDefault();explorer.key(k,true);return;}
    if(movement.has(k)){e.preventDefault();explorer.key(k,true);return;}
    if(e.repeat&&!["[","]"].includes(k))return;
    const fn={e:interact," ":()=>{if(deckFocus||nearby[nearIndex]?.id==="receiver")activateDeck();},q:cycle,r:()=>explorer.recenter(),"[":()=>explorer.orbit(.13),"]":()=>explorer.orbit(-.13),i:inventory,j:()=>journal(),u:openAtlas,n:openResonance,m:map,escape:pause}[k];
    if(fn){e.preventDefault();fn();}
    else if(k==="enter"&&(e.target===world||e.target===document.body)){e.preventDefault();interact();}
  });
  window.addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(k==="k"||k==="l")stepOffKey(k,false);if(inspectHeld.delete(k)&&!inspectHeld.size)stopInspectRotation();if(movement.has(k)||k===" "||Mob&&rideKeys.has(k))explorer?.key(k,false);});
  window.addEventListener("blur",()=>{stopInspectRotation();stepOffClear();});
  for(const b of document.querySelectorAll("[data-dir]")){
    b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);explorer?.key(b.dataset.dir,true);});
    const release=()=>explorer?.key(b.dataset.dir,false);b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;
  }
  // A tap after a captured orbit can omit the compatibility click on mobile.
  // Activate the actual button on tap release, retaining native keyboard and
  // mouse activation and leaving scroll gestures and held movement alone.
  let tap=null,recentTap=null;
  document.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="touch"||e.target.closest?.(".cg-tap,[data-ride]"))return;const b=e.target.closest?.("button:not([data-dir]):enabled");
    tap=b?{b,id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  },true);
  document.addEventListener("pointercancel",()=>{tap=null;},true);
  document.addEventListener("pointerup",e=>{
    if(e.pointerType!=="touch"||!tap||tap.id!==e.pointerId)return;const candidate=tap;tap=null;
    if(Math.hypot(candidate.x-e.clientX,candidate.y-e.clientY)>9||document.elementFromPoint(e.clientX,e.clientY)?.closest("button")!==candidate.b)return;
    recentTap={b:candidate.b,t:performance.now()};e.preventDefault();candidate.b.click();
  },true);
  document.addEventListener("click",e=>{
    if(e.isTrusted&&e.detail>0&&recentTap&&performance.now()-recentTap.t<650&&recentTap.b.contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  $("new-game").onclick=newGame;$("load-game").disabled=!card;$("load-game").onclick=()=>{if(card)start(structuredClone(card),false);};
  $("manual-title").onclick=()=>manual();$("archive-title").onclick=()=>archives();$("settings-title").onclick=()=>settings();
  $("tv-watch").onclick=tvWatch;$("tv-next").onclick=()=>tvAction("channel");$("tv-record").onclick=()=>tvAction("record");
  let tvPress=null;
  world.addEventListener("pointerdown",e=>{tvPress=quietCompanion&&!speech&&!panel.open&&explorer?.tvHit?.(e)?[e.clientX,e.clientY,e.pointerId]:null;},true);
  world.addEventListener("pointerup",e=>{if(tvPress&&e.pointerId===tvPress[2]&&Math.hypot(e.clientX-tvPress[0],e.clientY-tvPress[1])<5&&quietCompanion&&!speech&&!panel.open&&explorer?.tvHit?.(e))tvWatch();tvPress=null;},true);
  world.addEventListener("pointercancel",()=>{tvPress=null;},true);
  $("quiet-stand").onclick=endQuietCompany; $("quiet-talk").onclick=()=>{if(quietCompanion&&!speech&&state.room==="upstairs"&&companionPresent()&&LoungeLife.conversation(state,explorer.loungeStatus(),true))loungeNullo(NulloHome.ghost);};
  $("living-cue").onclick=()=>{const id=cueId;if(!LivingInscriptions.unread(state).includes(id))return;atlasMemory=id;explorer?.expression(LivingInscriptions.get(id).expression);openAtlas();};
  $("atlas-shortcut").onclick=()=>{atlasMemory="";openAtlas();};$("resonance-shortcut").onclick=openResonance;$("inventory-btn").onclick=inventory;$("journal-btn").onclick=()=>journal();$("minimap").onclick=map;$("pause-btn").onclick=pause;
  window.addEventListener("resize",()=>inspection?.draw());
  window.addEventListener("pagehide",save);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopInspectRotation();save();}});
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",applyPrefs);
  applyPrefs();frame.classList.add("intro");
  // Preview helper: this link opens directly in the bedroom with plushies on the bed.
  const startQuery=new URLSearchParams(location.search);
  if(card&&startQuery.get("cgPreview")==="1"&&startQuery.get("plushies")==="1")start(structuredClone(card),false);
})();