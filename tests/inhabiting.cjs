const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.Image=Image;global.location={search:''};global.innerWidth=1280;
let stored={},next,now=1000;global.localStorage={setItem:(k,v)=>stored[k]=v,getItem:k=>stored[k]||null};global.document={createElement:()=>createCanvas(256,128),addEventListener(){},getElementById:()=>null,hidden:false};global.addEventListener=()=>{};global.matchMedia=()=>({matches:false});global.ResizeObserver=class{observe(){}};global.requestAnimationFrame=f=>{next=f;return 1};global.cancelAnimationFrame=()=>{};
const load=f=>vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),{filename:f});global.GlassMesh=require('../mesh.js');
for(const f of ['data/disc.js','data/claw-plushies.js','rosewater.js','recognition.js','evening.js','coast-geometry.js','expansion.js','celestial.js','engine.js','models.js','geography.js','environments.js','jelly.js','inhabiting.js','memory.js','explorer.js'])load(f);
const A=Inhabiting,C=TuesdayCoast,G=Tuesday3D,M=TuesdayMemory, D=TuesdayDisc;
const s=M.fresh();s.room='coonglove';s.cgSurface='residence';s.coonglove.accessUnlocked=true;s.coonglove.firstVisitComplete=true;s.cg001.stage='complete';s.rooms.push('coonglove','freeride');s.weatherCleared=true;s.x=77;s.z=20.3;s.face=0;s.items.push(...Object.keys(D.plushies),'charm','token','pinkGlass','meridianCrystal');s.inhabiting=A.clean(s);
const [one,two,three,four,five]=Object.keys(D.plushies);
assert(!A.hold(s,'notOwned'));assert(A.hold(s,one));assert.equal(A.location(s,one),'Held');
const safeNear=target=>{for(let x=target.x-1.7;x<=target.x+1.7;x+=.1)for(let z=target.z-1.7;z<=target.z+1.7;z+=.1)if(Math.hypot(x-target.x,z-target.z)<1.6&&C.support('residence',x,z)!==null)return [x,z];throw Error('unreachable '+JSON.stringify(target))};
const setNear=at=>{[s.x,s.z]=safeNear(at);};const shelf=A.position(one,{spot:'shelf',slot:0},s);setNear(shelf);assert(A.targets(s).some(v=>v.p.spot==='shelf'));assert(A.place(s,'shelf',0));assert.equal(A.location(s,one),'On the shared shelf');assert(!s.inhabiting.held);assert(!A.hold(s,one,false));assert(A.hold(s,one,true));assert(!s.plushies[one]);assert(A.place(s,'shelf',0));
assert(A.hold(s,two));assert(!A.place(s,'shelf',0));setNear(A.position(two,{spot:'shelf',slot:1},s));assert(A.place(s,'shelf',1));
assert(A.hold(s,three));const bed=A.position(three,{spot:'bed',slot:0},s);setNear(bed);assert(A.place(s,'bed',0));const shifted=C.domestic.current();shifted[0][1]+=.35;assert.notDeepEqual(A.position(three,s.plushies[three],s,shifted),A.position(three,s.plushies[three],s));
const target=A.boxAt();setNear(target);for(const id of A.boxItems)assert(A.store(s,id,true));assert.equal(s.inhabiting.box.length,3);assert(A.store(s,'token',false));assert(!A.store(s,'charm',true));assert(A.equip(s,true));assert(A.hold(s,four));M.save(s);
const read=M.readCard();assert.deepEqual(read.inhabiting,s.inhabiting);assert.deepEqual(read.plushies,s.plushies);assert(read.items.includes('token')&&read.items.includes('pinkGlass'));
const migrated=A.readPlaces({[one]:{spot:'shelf'},[two]:{spot:'shelf'},[three]:{spot:'shelf',slot:0}},s);assert.equal(new Set(Object.values(migrated).map(p=>p.slot)).size,3);
assert.equal(A.clean(s,{held:one,box:['token','token','bogus'],charmEquipped:true}).held,'');
// Display placement on every movable furniture piece; the flower shelf and plants are excluded.
const s2=M.fresh();s2.room='coonglove';s2.cgSurface='residence';s2.coonglove.accessUnlocked=true;s2.coonglove.firstVisitComplete=true;s2.cg001.stage='complete';s2.rooms.push('coonglove','freeride');s2.weatherCleared=true;s2.items.push(...Object.keys(D.plushies),'charm','token','pinkGlass','meridianCrystal');s2.inhabiting=A.clean(s2);
const nearAt=(st,target)=>{for(let x=target.x-1.7;x<=target.x+1.7;x+=.1)for(let z=target.z-1.7;z<=target.z+1.7;z+=.1)if(Math.hypot(x-target.x,z-target.z)<1.6&&C.support('residence',x,z)!==null){st.x=x;st.z=z;return [x,z];}throw Error('unreachable '+JSON.stringify(target))};
const counts={bed:6,vanity:2,cabinet:2,sofa:3,table:2,crt:2,shelf:3,nightstand:2};
const placedNames={bed:'On the bed',vanity:'On the vanity',cabinet:'On the quiet cabinet',sofa:'On the sofa',table:'On the pearl table',crt:'On the CRT stereo',shelf:'On the shared shelf',nightstand:'On the bedside table'};
assert.deepEqual(A.spots.slice().sort(),Object.keys(counts).sort(),'all movable furniture spots and bed are allowed');
const rowIndex={bed:0,vanity:1,cabinet:2,sofa:3,table:4,crt:5,shelf:6,nightstand:8};
for(const [spot,n] of Object.entries(counts))for(let slot=0;slot<n;slot++){
  s2.inhabiting.held=one;delete s2.plushies[one];
  const at=A.position(one,{spot,slot},s2);assert(at&&at.surface==='residence',spot+' has a surface position');
  nearAt(s2,at);
  assert(A.targets(s2).some(v=>v.p.spot===spot&&v.p.slot===slot),'reachable target '+spot+' '+slot);
  assert(A.place(s2,spot,slot),'place on '+spot+' '+slot);assert.equal(A.location(s2,one),placedNames[spot]);
  const opts=C.domestic.current(),row=opts[rowIndex[spot]];row[0]+=.15;const moved=A.position(one,s2.plushies[one],s2,opts);assert(moved&&moved.x!==at.x,'slot follows moved furniture '+spot);row[0]-=.15;
  nearAt(s2,at);assert(A.hold(s2,one,true),'pick up from '+spot);delete s2.inhabiting.held;
}
assert.deepEqual(A.readPlaces({[one]:{spot:'flowers',slot:0},[two]:{spot:'garden',slot:0},[three]:{spot:'rosewater',slot:0}},s2),{},'flower shelf and plants reject plushies');
const spill=A.readPlaces({[one]:{spot:'shelf'},[two]:{spot:'shelf'},[three]:{spot:'shelf'},[four]:{spot:'shelf'}},s2),spillSpots=Object.values(spill).map(p=>p.spot);
assert.equal(Object.keys(spill).length,4);assert.equal(spillSpots.filter(v=>v==='shelf').length,3,'shared shelf fills first, overflow moves to another piece');assert.equal(new Set(spillSpots).size,2);
// Cat keepsake box: black shell with pastel rainbow accents plus baked cat lettering, on the low shared shelf by the vanity.
const boxPose=A.boxAt();assert(Math.abs(boxPose.x-70.62)<.01&&Math.abs(boxPose.z-19.11)<.01&&Math.abs(boxPose.y-5.196)<.01,'cat box sits on the low shared shelf by the vanity');
const movedRows=C.domestic.current();movedRows[6][0]+=.4;assert(Math.abs(A.boxAt(movedRows).x-boxPose.x-.4)<1e-9,'cat box follows the shared shelf layout');
const boxRoot=G.group(),boxModel=A.makeBox(G,boxRoot,0,0,0),boxNodes=[];(function walk(n){boxNodes.push(n);(n.children||[]).forEach(walk)})(boxModel.root);
assert(boxNodes.some(n=>n.color==='#121016'),'cat box shell is black');assert(!boxNodes.some(n=>['#ff3fa4','#ff4db8','#a8ff3e'].includes(n.color)),'cat box has no neon accents');assert(boxNodes.some(n=>n.color==='#f3b5d5'),'cat box has pastel pink accents');assert(boxNodes.some(n=>n.color==='#b5e9da'),'cat box has pastel mint accents');assert(boxNodes.some(n=>n.color==='#f5ce87'),'cat box has pastel gold accents');assert(boxNodes.some(n=>n.color==='#b9abdc'),'cat box has pastel lavender accents');assert(boxNodes.some(n=>n.color==='#e5c6ec'),'cat box lid has a pastel lilac panel');
const lettering=boxNodes.find(n=>n.options?.texture==='sign|art-neko-cat-box');assert(lettering&&lettering.r[1]===Math.PI/2,'neko lettering faces the front of the cat box');
for(let m={},i=0;i<500;i++){m=A.charmMotion(m,.032,{speed:30,riding:true,turn:.8,vertical:Math.sin(i),clock:i*.032});assert(Number.isFinite(m.x)&&m.x<=1.35&&Math.abs(m.z)<=.95);}
assert.deepEqual(A.charmMotion({x:.4,z:.3},.03,{still:true}),{x:0,z:0,vx:0,vz:0});
console.log('PASS owned-only hold, physical reach, stable exact shelf slots, independent floor/bed positions, storage round-trip, migrated glass, legacy slot migration, damped accessory');
let root,draws=0;G.renderer=()=>({mode:'WebGL',setRoot(r){root=r},draw(eye,aim){assert([...eye,...aim].every(Number.isFinite));draws++}});const canvas={clientWidth:1056,clientHeight:688,width:1056,height:688,dataset:{},getContext(){return null},addEventListener(){},setPointerCapture(){}};
let near=[];const e=TuesdayExplorer.create(canvas,{near(v){near=v;},moved(){},covered(){return false},signal(){},ride(){}});
s.x=77;s.z=20.3;e.preferences({...M.readPrefs(),audioEnabled:false,motion:'still'});e.setRoom(s);e.setActive(true);e.setBlocked(true);const preview={width:0,height:0,getContext:()=>({drawImage(){}})};const original=C.domestic.current(),draft=structuredClone(original);draft[4]=[10.5,4.5,90];e.bedroomPreviewStart(preview);e.bedroomPreview(draft);assert.deepEqual(C.domestic.current(),original);assert.equal(C.support('residence',77.65,22.89),null);e.bedroomPreviewEnd();assert.deepEqual(C.domestic.current(),original);
setNear(shelf);e.setRoom(s);assert(near.some(o=>o.id==='treasurePick:'+one));assert(draws>3);
// The flower prompt leads a nearby plushie pick-up, and no bed prompt appears under its shelf.
s.entries.push('rosewater');s.plushies[three]={spot:'bed',slot:1};
const flowerSpot=Rosewater.approach((x,z)=>C.support('residence',x,z)!==null);s.x=flowerSpot[0];s.z=flowerSpot[1];e.refresh();
assert.equal(near[0].id,'rosewater','flower prompt leads nearby plushie pick-up');
assert(near.some(o=>o.id==='treasurePick:'+three),'nearby bed plushie is still offered');
assert(!near.some(o=>o.id==='evening:bed'),'bed prompt does not overtake the flower');
M.save(s);assert(M.readCard().inhabiting.held===four);console.log('PASS actual explorer: live cutaway preview no collision/save mutation, close restores, physical plush pickup prompt, held state across room rebuild');
