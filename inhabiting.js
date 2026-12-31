/* CG-DOM02: owned things have one location; display slots live in furniture space. */
window.Inhabiting=(()=>{
  const boxItems=['token','pinkGlass','meridianCrystal'],boxSpot={index:6,lx:1.14,ly:.58,lz:0},owned=(s,id)=>(s.items||[]).includes(id);
  const plush=id=>!!window.TuesdayDisc?.plushies?.[id];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const plushSize=id=>window.TuesdayModels?.plushScale?.(id)||1;
  const clean=(s,raw={})=>{
    raw=raw&&typeof raw==='object'?raw:{};
    return {held:plush(raw.held)&&owned(s,raw.held)&&!s.plushies?.[raw.held]?raw.held:'',charmEquipped:raw.charmEquipped===true&&owned(s,'charm'),box:boxItems.filter(id=>owned(s,id)&&Array.isArray(raw.box)&&raw.box.includes(id))};
  };
  function state(s){return s.inhabiting||(s.inhabiting=clean(s));}
  // The keepsake box sits on the low shared shelf by the vanity and follows it when the room is arranged.
  function boxAt(rows=window.TuesdayCoast?.domestic?.current()){
    const f=window.TuesdayCoast?.A.floor??4.6,row=rows?.[boxSpot.index]||[.62,2.26,270],[x,z,r]=row,a=r*Math.PI/180;
    return {x:70+x+boxSpot.lx*Math.cos(a)+boxSpot.lz*Math.sin(a),z:15.71+z-boxSpot.lx*Math.sin(a)+boxSpot.lz*Math.cos(a),y:f+.012+boxSpot.ly+.004,yaw:a+Math.PI/2};
  }
  const placedNames={bed:'On the bed',vanity:'On the vanity',cabinet:'On the quiet cabinet',sofa:'On the sofa',table:'On the pearl table',crt:'On the CRT stereo',shelf:'On the shared shelf',nightstand:'On the bedside table',floor:'Bedroom floor',workshop:'Workshop floor'};
  const spotNames={bed:'the bed',vanity:'the vanity',cabinet:'the quiet cabinet',sofa:'the sofa',table:'the pearl table',crt:'the CRT stereo',shelf:'the shared shelf',nightstand:'the bedside table'};
  function location(s,id){
    const a=state(s);return a.held===id?'Held':id==='charm'&&a.charmEquipped?'Worn on hip':a.box.includes(id)?'Keepsake box':s.plushies?.[id]?(placedNames[s.plushies[id].spot]||'Displayed'):'In pocket';
  }
  const slots={bed:[[-1.23,-.34],[-.42,-.34],[.39,-.34],[1.20,-.34],[-.89,.86],[-.02,.86]]};
  // Display slots on movable bedroom furniture: [local x, top y, local z, yaw offset, scale].
  // Every slot scale is raised by 1.35 so the plushies sit larger in the bedroom.
  // Every piece is allowed except the built-in shelf with the pink glass flower and the window garden (plants).
  const furniture={
    vanity:{index:1,slots:[[-.27,.76,-.44,0,.55],[.27,.76,-.44,0,.55]]},
    cabinet:{index:2,slots:[[-.45,2.14,0,0,.66],[.45,2.14,0,0,.66]]},
    sofa:{index:3,slots:[[-.89,.615,-.30,0,.66],[0,.615,-.30,0,.66],[.89,.615,-.30,0,.66]]},
    table:{index:4,slots:[[-.46,.54,-.34,0,.58],[.46,.54,-.34,0,.58]]},
    crt:{index:5,slots:[[-.26,1.50,0,0,.58],[.26,1.50,0,0,.58]]},
    shelf:{index:6,slots:[[-.5,.58,0,0,.58],[0,.58,0,0,.58],[.5,.58,0,0,.58]]},
    nightstand:{index:8,slots:[[-.265,.54,-.255,0,.46],[.265,.54,-.255,0,.46]]}
  };
  const slotSpots=['bed',...Object.keys(furniture)];
  function slotCount(spot){return spot==='bed'?slots.bed.length:(furniture[spot]?.slots.length||0);}
  function readPlaces(raw,s){
    const out={},used={};
    if(!raw||typeof raw!=='object')return out;
    const freeSlot=spot=>{const set=used[spot]||(used[spot]=new Set());for(let i=0,n=slotCount(spot);i<n;i++)if(!set.has(i))return i;return undefined;};
    for(const id of Object.keys(window.TuesdayDisc?.plushies||{})){
      const v=raw[id];if(!owned(s,id)||!v)continue;
      if(v.spot==='floor'||v.spot==='workshop'){
        if(!Number.isFinite(v.x)||!Number.isFinite(v.z))continue;
        const min=v.spot==='floor'?70.18:74,max=v.spot==='floor'?83.82:86.05;
        if(v.x<min||v.x>max||v.z<13.71||v.z>25.6)continue;
        out[id]={spot:v.spot,x:v.x,z:v.z,yaw:Number.isFinite(v.yaw)?v.yaw:0};continue;
      }
      if(!slotSpots.includes(v.spot))continue;
      let spot=v.spot,slot;
      if(Number.isInteger(v.slot)&&v.slot>=0&&v.slot<slotCount(spot)){
        const set=used[spot]||(used[spot]=new Set());if(!set.has(v.slot))slot=v.slot;
      }
      if(slot===undefined)slot=freeSlot(spot);
      if(slot===undefined){
        // Full spots (including old flower-shelf saves) move to any other furniture with room.
        for(const alt of slotSpots){if(alt===spot||used[alt]?.size>=slotCount(alt))continue;const i=freeSlot(alt);if(i!==undefined){spot=alt;slot=i;break;}}
      }
      if(slot===undefined)continue;
      used[spot].add(slot);out[id]={spot,slot,yaw:Number.isFinite(v.yaw)?v.yaw:0};
    }
    return out;
  }
  function position(id,p,s,rows=window.TuesdayCoast?.domestic.current()){
    if(!p||!plush(id))return null;
    const f=window.TuesdayCoast?.A.floor??4.6,base={room:'coonglove',surface:'residence'};rows=rows||window.TuesdayCoast?.domestic.current();
    if(p.spot==='bed'&&rows){const [x,z,r]=rows[0],a=r*Math.PI/180,[lx,lz]=slots.bed[p.slot]||slots.bed[0];return {...base,x:70+x+lx*Math.cos(a)+lz*Math.sin(a),z:15.71+z-lx*Math.sin(a)+lz*Math.cos(a),y:f+.012+(lz>.1?.826:.72),yaw:a+(p.yaw||0),scale:.80*1.30*plushSize(id)};}
    if(furniture[p.spot]&&rows){const piece=furniture[p.spot],row=rows[piece.index];if(!row)return null;const [x,z,r]=row,a=r*Math.PI/180,slot=piece.slots[p.slot]||piece.slots[0],[lx,ly,lz,yawOff,scale]=slot;return {...base,x:70+x+lx*Math.cos(a)+lz*Math.sin(a),z:15.71+z-lx*Math.sin(a)+lz*Math.cos(a),y:f+.012+ly+.004,yaw:a+(yawOff||0)+(p.yaw||0),scale:(scale||.62)*1.35*plushSize(id)};}
    if(p.spot==='floor'||p.spot==='workshop')return {...base,surface:p.spot==='floor'?'residence':'ground',x:p.x,z:p.z,y:p.spot==='floor'?f:0,yaw:p.yaw||0,scale:.88*1.34*plushSize(id)};
    return null;
  }
  function layoutIssue(rows,s){
    for(const [id,p] of Object.entries(s.plushies||{}))if(p.spot==='floor'){
      if(rows.some((row,i)=>{const [l,r,t,b]=TuesdayCoast.domestic.footprint(row,i);return p.x>l-.27&&p.x<r+.27&&p.z>t-.27&&p.z<b+.27;}))return 'Move '+TuesdayDisc.plushies[id].name+' off the floor first.';
    }return '';
  }
  function validFloor(s,x,z,surface){
    const C=window.TuesdayCoast;
    if(surface==='ground'&&(x<74||x>86.05||z>=25.71))return false;
    if(![[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]].every(([dx,dz])=>C.support(surface,x+dx,z+dz)!==null))return false;
    return !Object.entries(s.plushies||{}).some(([id,p])=>p.spot===(surface==='ground'?'workshop':'floor')&&Math.hypot(x-p.x,z-p.z)<.62);
  }
  function targets(s){
    if(s.room!=='coonglove'||!['residence','ground'].includes(s.cgSurface)||!state(s).held)return [];
    const id=state(s).held, surface=s.cgSurface,out=[];
    if(surface==='residence'){
      const rows=window.TuesdayCoast?.domestic.current();
      for(const spot of slotSpots){
        const used=new Set(Object.values(s.plushies||{}).filter(p=>p.spot===spot).map(p=>p.slot));
        const near=Array.from({length:slotCount(spot)},(_,i)=>i).filter(i=>!used.has(i)).map(slot=>({spot,slot,yaw:0})).map(p=>({p,at:position(id,p,s,rows)})).filter(v=>v.at&&Math.hypot(s.x-v.at.x,s.z-v.at.z)<=1.72);
        near.sort((a,b)=>Math.hypot(s.x-a.at.x,s.z-a.at.z)-Math.hypot(s.x-b.at.x,s.z-b.at.z));out.push(...near);
      }
    }
    for(const d of [1.0,.78,1.25]){
      const face=s.face||0,x=s.x-Math.sin(face)*d,z=s.z-Math.cos(face)*d;
      if(validFloor(s,x,z,surface)){const p={spot:surface==='ground'?'workshop':'floor',x,z,yaw:face+Math.PI};out.push({p,at:position(id,p,s)});break;}
    }
    return out;
  }
  function nearby(s){
    if(s.room!=='coonglove')return [];
    const a=state(s),out=[],surface=s.cgSurface;
    if(surface==='residence'){const at=boxAt();if(Math.hypot(s.x-at.x,s.z-at.z)<1.9)out.push({id:'treasureBox',name:'Open the keepsake box',x:at.x,y:at.y,z:at.z,cgSurface:surface});}
    for(const [id,p] of Object.entries(s.plushies||{})){
      if(!owned(s,id))continue;const at=position(id,p,s);
      if(at?.surface===surface&&Math.hypot(s.x-at.x,s.z-at.z)<1.72){
        out.push({id:'treasurePick:'+id,name:'Pick up '+TuesdayDisc.plushies[id].name,...at,cgSurface:surface});
        out.push({id:'treasureRotate:'+id,name:'Rotate '+TuesdayDisc.plushies[id].name,...at,cgSurface:surface});
      }
    }
    for(const [i,t] of targets(s).entries())out.push({id:'treasurePlace:'+t.p.spot+(t.p.slot===undefined?'':':'+t.p.slot),name:'Set '+TuesdayDisc.plushies[a.held].name+' '+(t.p.slot===undefined?'on the floor':'on '+spotNames[t.p.spot]+' · '+(t.p.slot+1)),...t.at,cgSurface:surface});
    return out.sort((a,b)=>Math.hypot(s.x-a.x,s.z-a.z)-Math.hypot(s.x-b.x,s.z-b.z));
  }
  function hold(s,id,fromDisplay=false){
    if(!plush(id)||!owned(s,id))return false;
    if(s.plushies?.[id]){
      if(!fromDisplay||!nearby(s).some(o=>o.id==='treasurePick:'+id))return false;
      delete s.plushies[id];
    }
    state(s).held=id;return true;
  }
  function putAway(s){state(s).held='';}
  function rotate(s,id,delta=Math.PI/4){
    const p=s.plushies?.[id];if(!plush(id)||!owned(s,id)||!p)return false;
    const TAU=Math.PI*2,y=(Number.isFinite(p.yaw)?p.yaw:0)+delta;p.yaw=((y%TAU)+TAU)%TAU;return true;
  }
  function place(s,spot,slot){
    const a=state(s),id=a.held,target=targets(s).find(v=>v.p.spot===spot&&(slot===undefined||v.p.slot===slot));
    if(!id||!target||!owned(s,id))return false;
    (s.plushies||(s.plushies={}))[id]=target.p;a.held='';return target.at;
  }
  function equip(s,value){if(!owned(s,'charm'))return false;state(s).charmEquipped=!!value;return true;}
  function store(s,id,value){
    const at=boxAt();if(s.room!=='coonglove'||s.cgSurface!=='residence'||Math.hypot(s.x-at.x,s.z-at.z)>=1.9||!boxItems.includes(id)||!owned(s,id))return false;
    const a=state(s);a.box=a.box.filter(k=>k!==id);if(value)a.box.push(id);return true;
  }
  // Baked pixel bitmap of the katakana 「ネコ」 so the box lettering needs no installed font.
  const NEKO_GLYPH="AAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAD+AAAAAAAAAP+AAAAAAAAA/8AAAAAAAAAfwAAAAAAAAAeAAAwAAIAAAQAAD///wD//+AAP///AP//8AA///8A///wAD///wD///AAAAAfAGAP4AAAAB8AAB/AAAAAHwAAP4AAAAAfAAB+AAAAAB8AAfzAAAAAHwAD+PAAAAAfAA/5/AAAAB8AH/n/AAAAHwB/+P+AAAAfAf94P4B///8H/HgPgH///w/4eAcAP///B+B4AAA///8DgHgAAD///wAAeAAAAAAfAAB4AAAAAAYAAHgAAAAAAAAAeAAAAAAAAAB4AAAAAAAA==";
  function makeBox(G,p,x,y,z){
    const n=G.group(p,x,y,z);n.dynamic=true;n.s=[1,.66,1];
    const box=(g,x,y,z,w,h,d,c,o)=>G.box(g,x,y,z,w,h,d,c,o);
    const shell='#121016',rim='#f3b5d5',lining='#b5e9da',ink='#b9abdc',lidShell='#1b1721',lidPanel='#e5c6ec',gold='#f5ce87';
    box(n,0,.045,0,.57,.09,.60,shell);
    for(const a of [-1,1]){box(n,a*.265,.127,0,.045,.18,.60,shell);box(n,0,.127,a*.278,.53,.18,.044,shell);}
    box(n,0,.092,0,.47,.026,.51,lining);
    for(const a of [-1,1]){box(n,a*.264,.218,0,.052,.033,.60,rim);box(n,0,.218,a*.278,.53,.033,.05,rim);}
    for(const a of [-1,1]){G.ball(n,.294,.141,a*.115,.009,.024,.022,lining,7,4);G.ball(n,.294,.10,a*.169,.010,.014,.039,ink,6,4);}
    G.ball(n,.302,.128,0,.010,.013,.023,gold,6,4);
    if(G.art){
      const lettering=G.art(n,.291,.076,0,.152,.076,"neko-cat-box",(g,w,h)=>{
        const pastel=['#f3b5d5','#f9dbac','#b5e9da','#afd9ef','#c9b4ee'];
        g.fillStyle=shell;g.fillRect(0,0,w,h);
        const raw=atob(NEKO_GLYPH),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
        for(let row=0;row<32&&row<h;row++){g.fillStyle=pastel[Math.min(4,Math.floor(row/h*5))];for(let x=0;x<64&&x<w;x++)if(bytes[row*8+(x>>3)]&(128>>(x&7)))g.fillRect(x,row,1,1);}
      },{width:64,height:32});
      lettering.r[1]=Math.PI/2;
    }
    const lid=G.group(n,-.28,.237,0);lid.dynamic=true;
    box(lid,.28,.025,0,.57,.055,.60,lidShell);
    box(lid,.28,.058,0,.49,.015,.52,lidPanel);
    for(const side of [-1,1]){
      G.tri(lid,[[.49,.05,side*.13],[.49,.18,side*.235],[.49,.05,side*.285],[.53,.05,side*.13],[.53,.05,side*.285],[.49,.18,side*.235]],rim);
      G.tri(lid,[[.535,.055,side*.165],[.50,.145,side*.235],[.535,.055,side*.263]],lining);
    }
    G.ball(lid,.52,.013,0,.050,.039,.048,gold,8,4);
    const contents=G.group(n);contents.dynamic=true;
    // Same models as inventory. Stored keepsakes remain owned but are shown in box.
    const models={};boxItems.forEach((id,i)=>{const m=TuesdayModels.object(G,contents,id);m.p=[-.035,.157,(i-1)*.165];m.s=[.29,.29,.29];if(id==='token')m.r[0]=Math.PI/2;m.visible=false;models[id]=m;});
    let mix=0;return {root:n,lid,models,update(s,open,dt,still){mix=still?+open:mix+(+open-mix)*(1-Math.exp(-Math.max(0,dt)*13));lid.r[2]=mix*.94;contents.visible=mix>.08;for(const id of boxItems)models[id].visible=state(s).box.includes(id);}};
  }
  // Critically damped response with limited angular excursions; independent of frame rate.
  function charmMotion(m,dt,{speed=0,riding=false,turn=0,vertical=0,still=false,clock=0}={}){
    if(still)return {x:0,z:0,vx:0,vz:0};
    const targetX=riding?clamp(.14+speed*.026-vertical*.041,-.48,1.15):.09*speed*Math.sin(clock*9);
    const targetZ=clamp(turn*.5+(riding?.09*Math.sin(clock*6):.15*speed*Math.sin(clock*8.4)),-.85,.85);
    let x=m.x||0,z=m.z||0,vx=m.vx||0,vz=m.vz||0;
    for(let remain=Math.min(.12,Math.max(0,dt));remain>1e-6;){const h=Math.min(.012,remain);remain-=h;vx+=(42*(targetX-x)-9*vx)*h;vz+=(42*(targetZ-z)-9*vz)*h;x=clamp(x+vx*h,-.8,1.35);z=clamp(z+vz*h,-.95,.95);}
    return {x,z,vx,vz};
  }
  return {state,clean,location,boxItems,boxAt,readPlaces,position,layoutIssue,targets,nearby,hold,putAway,rotate,place,equip,store,makeBox,charmMotion,spots:slotSpots};
})();
