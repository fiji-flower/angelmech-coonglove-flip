const fs=require('fs'),assert=require('node:assert/strict');
global.window=global;require('../data/disc.js');require('../coast-geometry.js');
const src=fs.readFileSync(__dirname+'/../interface.js','utf8');
const all=[],state={room:'coonglove',cgSurface:'residence'},inGame=true,panel={open:false},speech=null,transition=null;
const page=()=>{},closePanel=()=>{},toast=()=>{},updateMap=()=>{},save=()=>true,explorer={setRoom(){}};
function el(tag,text,cls){let b={tag,text,cls,style:{},setAttribute(){},append(){},add(){},setPointerCapture(){},getBoundingClientRect(){return {width:700,height:500}}};all.push(b);return b}
const btn=(name,click,cls)=>Object.assign(el('button',name,cls),{click}),body=el('div');
function Option(){}
eval(src.slice(src.indexOf('  function roomEditor('),src.indexOf('  $("arrange-room")?.addEventListener'))+';roomEditor()');
const button=t=>all.find(b=>b.text===t);
const table=button('Table');table.click();button('↻ 90°').click();button('→').click();
assert(!button('Save layout').disabled);button('Undo').click();
table.onpointerdown({pointerId:1,clientX:0,clientY:0});table.onpointermove({pointerId:1,clientX:-250,clientY:-50});table.onlostpointercapture();
assert(button('Save layout').disabled);button('Undo').click();assert(!button('Save layout').disabled);
button('Photo layout').click();button('Save layout').click();assert.deepEqual(state.bedroomLayout,TuesdayCoast.domestic.defaultLayout());
console.log('PASS editor handler simulation: drag, rotation, conflict, undo, reset and save');
