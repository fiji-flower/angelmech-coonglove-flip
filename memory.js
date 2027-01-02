window.TuesdayMemory = (() => {
  "use strict";
  const D=window.TuesdayDisc, query=typeof location!=="undefined"?new URLSearchParams(location.search):new URLSearchParams(), preview=query.get("cgPreview")==="1", plushPreview=preview&&query.get("plushies")==="1", card=preview&&query.get("domPreview")==="1"?"angelmech.cg-dom02.preview.card":preview&&query.get("skyPreview")==="1"?"angelmech.cel01.sky.card":preview?(query.get("evening")==="1"?"angelmech.cg-mem04.evening.card":query.get("beforePark")==="1"?"angelmech.cg-mem01d.before-park.card":"angelmech.cg-bot01.preview.card"):"angelmech.fiji.disc01.card", options=preview?"angelmech.cg-exp01.preview.preferences":"angelmech.fiji.disc01.preferences";
  const oldCard="angelmech.ordinary-tuesday.v1", oldOptions="angelmech.ordinary-tuesday.settings.v1";
  const cleanEvening=v=>window.OrdinaryEvening?.clean(v)||{moments:[],closed:false};
  const chalkMoments=["sit","cloth","tank","bowl","garden","litter","bed","door","floor","play","clean"];
  // Chalk stores only which optional moments happened: no needs, no timers.
  const cleanChalk=v=>window.AngelChalk?.clean?.(v)||{moments:Array.isArray(v?.moments)?[...new Set(v.moments.filter(id=>chalkMoments.includes(id)))]:[]};
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const finite=(n,d)=>typeof n==="number" && Number.isFinite(n)?n:d;
  const unique=(v,allowed)=>Array.isArray(v)?[...new Set(v.filter(k=>typeof k==="string" && Object.hasOwn(allowed,k)))]:[];
  function get(key){try{const value=window.localStorage.getItem(key);return value?JSON.parse(value):null;}catch{return null;}}
  function put(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}}
  // RS–001B: story-state gating is independent of the Atlas and of old "resonance" keepsake entries.
  function resonanceStage(s){return s?.firstSignalEncounterComplete===true?(s.swimmingCommaObserved===true?2:1):0;}
  function resonanceOptics(raw){return {bloom:clamp(finite(raw?.bloom,105),20,180),speed:clamp(finite(raw?.speed,100),0,200),prism:clamp(finite(raw?.prism,85),0,150),motion:raw?.motion===true};}
  function fresh(){const base={...Object.fromEntries(window.TuesdayExpansion.flags.map(k=>[k,false])),friendshipStage:"",puddleDryStartedAt:0,signalBranchesHeard:[],keeperTopicsHeard:[],receiverFrequency:136.8,receiverGain:32,format:2,room:"quay",cgSurface:"ground",x:.18,z:7.55,yaw:0,face:0,credits:127,items:["keepsake"],entries:["arrival"],rooms:["quay"],cup:"",reading:"",note:"",atlasNotes:{},resonanceNotes:{},resonanceOptics:resonanceOptics(),swimmingCommaObserved:false,tx004bSeen:[],nulloResidence:"alley",best:0,clawReturned:false,firstPlushId:"",plushies:{},rosewaterRecognition:false,evening:cleanEvening(),chalk:cleanChalk(),inhabiting:{held:"",charmEquipped:false,box:[]},bedsideLamp:window.AngelLamp?.defaults()};const s=window.Jelly?Jelly.init(base):base;return window.TuesdayMobility?TuesdayMobility.init(s):s;}
  function restore(raw){
    if(!raw||raw.format!==2||!Object.hasOwn(D.rooms,raw.room))return null;
    const s=fresh(),room=D.rooms[raw.room],b=room.bounds;
    if(Number.isFinite(raw.skyHours)&&raw.skyHours>=0)s.skyHours=raw.skyHours;
    if(Number.isFinite(raw.rainbowStartHour)&&raw.rainbowStartHour>=0&&Number.isFinite(s.skyHours)&&raw.rainbowStartHour<=s.skyHours)s.rainbowStartHour=raw.rainbowStartHour;s.room=raw.room;s.x=clamp(finite(raw.x,room.start[0]),b[0],b[1]);s.z=clamp(finite(raw.z,room.start[1]),b[2],b[3]);
    window.TuesdayCoast?.domestic?.arrange(raw.bedroomLayout);s.bedroomLayout=window.TuesdayCoast?.domestic?.current();
    if(raw.stereo&&typeof raw.stereo==="object")s.stereo=raw.stereo;
    if(window.AngelLamp)s.bedsideLamp=AngelLamp.clean(raw.bedsideLamp);
    s.garden=window.TuesdayCoast?.garden?.read(raw.garden);
    s.poolTone=[0,1,2].includes(raw.poolTone)?raw.poolTone:0;
    s.cgSurface=typeof raw.cgSurface==="string"?raw.cgSurface:"ground";window.TuesdayCoast?.restoreSurface(s);
    s.yaw=finite(raw.yaw,0)%(2*Math.PI);s.face=finite(raw.face,s.yaw)%(2*Math.PI);
    s.entries=[...new Set(["arrival",...unique(raw.entries,D.entries)])];s.rosewaterRecognition=raw.rosewaterRecognition===true&&s.entries.includes("rosewater");s.evening=cleanEvening(raw.evening);if(!s.entries.includes("rosewater"))s.evening=cleanEvening();s.chalk=cleanChalk(raw.chalk);
    const seenItems=new Set(["keepsake"]);s.items=["keepsake"];if(Array.isArray(raw.items))for(const id of raw.items){if(typeof id!=="string"||!Object.hasOwn(D.items,id)||(seenItems.has(id)&&!D.plushies?.[id]))continue;if(!D.plushies?.[id])seenItems.add(id);s.items.push(id);}s.plushies=window.TuesdayCoast?.plushies?.read?.(raw.plushies,s)||{};s.rooms=[...new Set(["quay",s.room,...unique(raw.rooms,D.rooms)])];
    // AM–INV01: keep acquisition dates and explicit plushie recipes when a save has them.
    // Older cards simply have no acquired map and fall back to where each relic came from.
    if(raw.acquired&&typeof raw.acquired==="object"){s.acquired={};for(const id of s.items){const rec=raw.acquired[id];if(rec&&typeof rec==="object"&&typeof rec.at==="number"&&Number.isFinite(rec.at))s.acquired[id]={at:Math.min(Date.now(),Math.max(0,rec.at)),source:typeof rec.source==="string"?rec.source.slice(0,120):""};}}
    if(raw.plushieCustom&&typeof raw.plushieCustom==="object"&&!Array.isArray(raw.plushieCustom)){s.plushieCustom={};for(const id of Object.keys(D.plushies||{})){const v=raw.plushieCustom[id];if(v&&typeof v==="object"&&!Array.isArray(v)){try{const copy=JSON.parse(JSON.stringify(v));if(JSON.stringify(copy).length<=8000)s.plushieCustom[id]=copy;}catch(e){}}}}
    s.credits=clamp(Math.round(finite(raw.credits,127)),0,99999);s.best=clamp(Math.round(finite(raw.best,0)),0,3);
    s.cup=Object.hasOwn(D.ritual,raw.cup)?raw.cup:"";s.reading=Object.hasOwn(D.readings,raw.reading)?raw.reading:"";
    s.note=typeof raw.note==="string"?raw.note.slice(0,1600):"";s.atlasNotes={};for(const id of ["jelly","argent","signal"])if(typeof raw.atlasNotes?.[id]==="string")s.atlasNotes[id]=raw.atlasNotes[id].slice(0,1600);
    s.resonanceNotes={};for(const id of ["SIG","XEN"])if(typeof raw.resonanceNotes?.[id]==="string")s.resonanceNotes[id]=raw.resonanceNotes[id].slice(0,1600);
    s.resonanceOptics=resonanceOptics(raw.resonanceOptics);s.swimmingCommaObserved=raw.swimmingCommaObserved===true;SwimmingComma.clean(s,raw);
    if(["photo","gesture","cabinet"].every(k=>s.entries.includes(k))&&!s.entries.includes("resonance"))s.entries.push("resonance");
    if(window.Jelly)Jelly.init(s,raw);const restored=window.NulloHome.restore(window.TuesdayExpansion.restore(s,raw),raw);restored.loungeObjects=LoungeObjects.clean(raw.loungeObjects);if(window.Inhabiting)restored.inhabiting=Inhabiting.clean(restored,raw.inhabiting);const out=window.TuesdayMobility?TuesdayMobility.init(restored,raw):restored;return window.AngelUnified?AngelUnified.migrate(out):out;
  }
  function readCard(){
    // Preview helper: ?cgPreview=1&evening=1&plushies=1 starts in the bedroom with every
    // claw-machine plushie already owned and placed on the bed, next to the plushie row.
    if(plushPreview){
      const ids=Object.keys(D.plushies||{});
      const saved=restore(get(card));
      if(saved&&ids.every(id=>(saved.items||[]).includes(id)&&saved.plushies?.[id]))return saved;
      // Preview-only saved recipes: custom halo + bow + antennae on Dizzi, plus
      // every pattern, finish, ear style, sigil, fang, claw and chain option.
      const demo={
        plushMallowbite:{name:"Preview · Ribbon Bloom",settings:{pattern:"leopard",fabricFinish:"vinyl",halo:true,haloColor:"pink",bow:true,earStyle:"fin",earWide:1.35,earTip:1.3,fangs:true,chain:true,sigil:true,sigilStyle:"thorn",sigilRegion:"chest",sigilScale:.9}},
        plushDizzi:{name:"Preview · Custom Halo",settings:{pattern:"stars",fabricFinish:"nacre",overlayFinish:"holo",overlayPower:.38,materialPower:.9,halo:true,haloColor:"custom",haloCustom:"#8ff0ff",haloScale:1.15,haloBlend:.85,bow:true,earStyle:"antenna",earWide:1.35,earTip:1.2,fangs:true,claws:true,chain:true,sigil:true,sigilStyle:"butterfly",sigilRegion:"wrap",sigilScale:1.15,sigilBranch:.4,threadFinish:"living"}},
        plushTrashAngel:{name:"Preview · Signal Lace",settings:{pattern:"stickers",fabricFinish:"original",bow:true,earStyle:"ribbon",earWide:1.25,flop:.85,asym:.2,fangs:true,claws:true,chain:true,sigil:true,sigilStyle:"signal",sigilRegion:"wrap",sigilScale:1.1,threadFinish:"spectral"}},
        plushHaloFang:{name:"Preview · Chrome Seraph",settings:{pattern:"leopard",fabricFinish:"holo",materialPower:.85,bow:true,earStyle:"horn",earWide:1.1,fangs:true,chain:true,metalFinish:"chrome",sigil:true,sigilStyle:"seraphic",sigilRegion:"forehead",sigilScale:.9,threadFinish:"metallic"}},
        plushDuck:{name:"Preview · CRT Mycelium",settings:{pattern:"spots",fabricFinish:"crt",halo:true,haloColor:"gold",haloScale:1.1,bow:true,earStyle:"antenna",earWide:1.2,fangs:true,claws:true,chain:true,sigil:true,sigilStyle:"mycelium",sigilRegion:"chest",sigilScale:.95}}
      };
      const plushieCustom=Object.fromEntries(ids.filter(id=>demo[id]).map(id=>[id,demo[id]]));
      return restore({...fresh(),room:"coonglove",cgSurface:"residence",x:73.10,z:19.69,yaw:Math.PI,face:Math.PI,cg001:{stage:"complete"},rooms:["quay","coonglove","freeride"],entries:["arrival","rosewater"],items:["keepsake",...ids],plushies:Object.fromEntries(ids.map(id=>[id,{spot:"bed"}])),plushieCustom,evening:{moments:["bed"],closed:false}});
    }
    const current=restore(get(card));if(current)return current;
    if(preview)return null;const old=get(oldCard);if(!old||old.started!==true)return null;
    const s=fresh(),inside=old.scene==="shop",at=clamp(finite(old.position,0),0,1);
    s.room=inside?"shop":"quay";s.z=inside?3.87-at*4.0:7.55-at*11.4;
    s.x=inside?0:at*1.1;s.rooms=inside?["quay","shop"]:["quay"];
    s.entries.push(...unique(old.entries,D.entries));if(old.token==="kept")s.items.push("token");
    return restore({...s,cup:old.cup,reading:old.reading,note:old.note});
  }
  // New games start at 720 render lines; a saved preference still wins.
  const defaults={resolution:720,sensitivity:1,crt:true,frame:"wide",motion:"system",volume:.65,music:.45,environment:.62,botanicalVolume:.90,resonanceVolume:.70,resonanceWorld:.15,nulloTapeVolume:1,livingResonance:.8,notifications:true,dialogueSounds:true,dialogueVolume:.85,signalVoice:true,audioEnabled:true,characterVoices:true,dialogueStyle:"chatter",dialogueFont:"serif",dialogueTypographyVersion:2,cursor:"cursorus",cursorSize:100,cursorTransparency:0,panelOpacity:75,rideTutorial:true,cueRows:2,invertX:false,invertY:false};
  function readingView(raw){const scroll={};for(const [k,v] of Object.entries(raw?.scroll||{}).slice(0,100))if(/^[a-zA-Z0-9:_-]{1,45}$/.test(k)&&Number.isFinite(v))scroll[k]=clamp(v,0,40000);return {scale:clamp(finite(raw?.scale,100),80,150),width:clamp(finite(raw?.width,38),30,46),scroll};}
  function readPrefs(){
    const v=get(options)||{},p={...defaults};
    p.reading={atlas:readingView(v.reading?.atlas),resonance:readingView(v.reading?.resonance)};
    if([320,480,720].includes(v.resolution))p.resolution=v.resolution;
    p.sensitivity=clamp(finite(v.sensitivity,1),.35,2);
    for(const k of ["volume","music","environment","botanicalVolume","dialogueVolume","resonanceVolume","resonanceWorld","nulloTapeVolume","livingResonance"])p[k]=clamp(finite(v[k],defaults[k]),0,1);
    for(const k of ["crt","notifications","dialogueSounds","signalVoice","audioEnabled","characterVoices","rideTutorial","invertX","invertY"])p[k]=typeof v[k]==="boolean"?v[k]:defaults[k];
    if(["glitch","petal","chatter","signal","bubble","glass"].includes(v.dialogueStyle))p.dialogueStyle=v.dialogueStyle;
    if(v.dialogueTypographyVersion===2&&["serif","cyber","terminal","original"].includes(v.dialogueFont))p.dialogueFont=v.dialogueFont;
    if(v.cursor==="chromatic")p.cursor="chromatic";
    p.cursorSize=clamp(Math.round(finite(v.cursorSize,100)/5)*5,50,150);
    p.cursorTransparency=clamp(Math.round(finite(v.cursorTransparency,0)/5)*5,0,50);
    p.panelOpacity=clamp(Math.round(finite(v.panelOpacity,75)/5)*5,25,100);
    p.cueRows=clamp(Math.round(finite(v.cueRows,2)),1,6);
    if(v.frame==="classic")p.frame="classic";
    const m=v.motion||(!preview?get(oldOptions)?.motion:undefined);if(["system","still","full"].includes(m))p.motion=m;
    return p;
  }
  return {fresh,readCard,save:s=>put(card,s),readPrefs,savePrefs:p=>put(options,p),resonanceStage,resonanceOptics,readingView};
})();
