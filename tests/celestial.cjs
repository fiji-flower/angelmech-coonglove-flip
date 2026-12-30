// AM-CEL01R: angular scale, orbit geometry, clock, atmosphere and save compatibility.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.location={search:''};global.Image=Image;global.localStorage={getItem:()=>null,setItem(){}};
global.document={createElement:()=>createCanvas(512,256),hidden:false,addEventListener(){}};
global.GlassMesh=require('../mesh.js');
const rootDir=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(rootDir,'celestial.js'),'utf8'),clockCss=fs.readFileSync(path.join(rootDir,'disc.css'),'utf8');
for(const f of ['data/disc.js','rosewater.js','evening.js','coast-geometry.js','expansion.js','celestial.js','engine.js','models.js','geography.js','environments.js','jelly.js','memory.js'])vm.runInThisContext(fs.readFileSync(path.join(rootDir,f),'utf8'),{filename:f});
const G=Tuesday3D,M=TuesdayMemory,s=M.fresh(),root=G.group(),env=TuesdayPlaces.build(G,root,'coonglove'),A=AngelSky;
s.room='coonglove';s.coonglove.accessUnlocked=true;s.coonglove.firstVisitComplete=true;s.weatherCleared=true;s.cg001.stage='complete';
A.build(G,root,env);
const eye=[77,7.05,12.85],other=[-2.8,2.3,13.8],tau=Math.PI*2,rad=tau/360,near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<e,`${a} vs ${b}`);
assert.equal(A.daySeconds,7200);near(A.horizonScale(0),1.08);near(A.horizonScale(.7),1);assert(A.horizonScale(.2)>1&&A.horizonScale(.2)<1.08);
assert.equal(A.preview,false);
assert.deepEqual(A.preset.moons.map(m=>[m.period,m.offset,m.tilt,m.tint]),[[28,0,40,'#f2bef9'],[13,82,40,'#affff1']]);
const expected=['#0c1029,#0b1225,#696f9c,#1d3a50','#8d91c6,#e8b7d4,#ffe1b7,#b7e4d9','#80c9e8,#bfe7ef,#fff0c9,#8dddd1','#469ccf,#a5e0f0,#fff9e8,#5fc9cf','#9bb9e7,#e493ca,#ffdea4,#8ac9c9','#17182f,#453566,#927ab6,#354c75'];
assert.deepEqual(A.preset.pal.filter((_,i)=>i!==5).map(p=>p.join(',')),expected);
for(const hour of [19.8,20.25,21.25,23.99,0,1,5.7,8.5,12.5,16,18.6]){
 s.skyHours=120+hour;
 const sky=A.update(env,s,eye,0,false),b=sky.bodies,atOther=A.update(env,s,other,0,false);
 assert.equal(b.length,5);assert.equal(sky.moons.length,2);assert.deepEqual(b,atOther.bodies);
 assert.equal(env.skyMoons.some(m=>m.node.visible),false);
 for(let i=0;i<2;i++)near(b[i].angularRadius/rad,A.angularDegrees[i]*A.horizonScale(b[i].center[1]/Math.hypot(...b[i].center)));
 for(let j=0;j<3;j++){
   const sat=b[j+2],host=b[0];
   near(Math.hypot(...sat.center.map((x,k)=>x-host.center[k]))/host.radius,[1.27,1.59,1.93][j]);
   near(sat.radius/host.radius,[.115,.096,.083][j]);
 }
 if(hour===18.6)assert.equal(sky.evening,1);
 if(hour===1||hour===5.7)assert(sky.mist>.95);
}
near(A.sample(12.5).mist,.8);near(A.sample(8.5).mist,.8);
assert(Math.abs(A.sample(143.999).mist-A.sample(144.001).mist)<.001);
for(const [i,period] of [28,13].entries()){
 const b=A.bodiesAt(123.4)[i],later=A.bodiesAt(123.4+24*period)[i];
 b.center.forEach((v,j)=>near(later.center[j],v));near(later.phase-b.phase,tau);
}
s.skyHours=143.9999;A.update(env,s,eye,1,false);assert(s.skyHours>144);
const from=s.skyHours;for(let i=0;i<720;i++)A.update(env,s,eye,10,false);
near(s.skyHours-from,24);
let saved;localStorage.setItem=(k,v)=>saved=v;localStorage.getItem=()=>saved;M.save(s);near(M.readCard().skyHours,s.skyHours);
const event=M.fresh();
event.skyHours=140;A.beginRainbow(event);event.weatherCleared=true;
assert.equal(event.rainbowStartHour,140);event.skyHours=140.2;near(A.rainbowAmount(event),1);
event.skyHours=142.5;assert(A.rainbowAmount(event)>0&&A.rainbowAmount(event)<1);
event.skyHours=143;near(A.rainbowAmount(event),0);event.skyHours=164;near(A.rainbowAmount(event),0);
M.save(event);assert.equal(M.readCard().rainbowStartHour,140);
const late=M.fresh();late.skyHours=143.25;A.beginRainbow(late);late.weatherCleared=true;late.skyHours=143.6;assert(A.rainbowAmount(late,true)>0);late.skyHours=144;near(A.rainbowAmount(late),0);late.skyHours=168;near(A.rainbowAmount(late),0);
assert.equal(A.rainbowAmount({weatherCleared:true,skyHours:141}),0);
assert.equal(A.timeText(138.6),"06:36");assert.equal(A.timeText(144),"12:00");assert.equal(A.timeText(143.999),"11:59");assert.equal(A.timeText(126.5),"06:30");assert.equal(A.timeText(132),"12:00");
assert.equal(A.clock24(138.6),"18:36");assert.equal(A.clock24(144),"00:00");
assert.equal(A.clockPeriod(138.6),"PM");assert.equal(A.clockPeriod(126.5),"AM");assert.equal(A.clockPeriod(132),"PM");assert.equal(A.clockPeriod(144),"AM");assert.equal(A.clockPeriod(143.999),"PM");
assert.equal(A.clockLabel(138.6),"06:36 PM");assert.equal(A.clockLabel(144),"12:00 AM");
const pmMarkup=A.clockMarkup(138.6),amMarkup=A.clockMarkup(126.5),noonMarkup=A.clockMarkup(132),midnightMarkup=A.clockMarkup(144);
assert.equal((pmMarkup.match(/class="digi-digit"/g)||[]).length,4);assert.equal((pmMarkup.match(/class="digi-colon"/g)||[]).length,1);
assert.match(pmMarkup,/class="digi-period am"/);assert.match(pmMarkup,/class="digi-period pm on"/);
assert.match(amMarkup,/class="digi-period am on"/);assert.match(amMarkup,/class="digi-period pm"/);
const sameMinuteAm=A.clockMarkup(126.5),sameMinutePm=A.clockMarkup(138.5);
assert.equal(A.timeText(126.5),A.timeText(138.5));assert.equal(A.clockPeriod(126.5),"AM");assert.equal(A.clockPeriod(138.5),"PM");
assert.notEqual(sameMinuteAm,sameMinutePm);assert.match(sameMinuteAm,/digi-period am on/);assert.match(sameMinutePm,/digi-period pm on/);
assert.match(noonMarkup,/class="digi-period pm on"/);assert.match(midnightMarkup,/class="digi-period am on"/);
assert.match(clockCss,/#sky-clock \.digi-colon i\{[^}]*background:#a4fff2[^}]*box-shadow:0 0 2px #fff,0 0 5px #5affea,0 0 9px #18ffd0cc[^}]*clip-path:polygon\(22% 0,78% 0,100% 50%,78% 100%,22% 100%,0 50%\)/);
assert.ok(!/#sky-clock \.digi-colon i\{[^}]*border-radius:50%/.test(clockCss));
assert.match(clockCss,/#sky-clock \.digi-meridiem\{[^}]*flex-direction:column/);
global.location.search='?cgPreview=1&skyPreview=1';vm.runInThisContext(source);
const P=AngelSky;P.paused=true;const before=s.skyHours;P.update(env,s,eye,30,false);near(s.skyHours,before);P.paused=false;P.update(env,s,eye,30,false);near(s.skyHours,before+24);P.previewDaySeconds=120;P.update(env,s,eye,120,false);near(s.skyHours,before+48);
global.AngelSky=A;
if(process.argv[2]){
 const c=createCanvas(960,640),ctx=c.getContext('2d'),render=G.renderer({width:960,height:640,getContext:n=>n==='2d'?ctx:null});render.setRoot(root);
 for(const hour of [18.6,20.25,1,5.7]){
 const ss=A.sample(120+hour);s.skyHours=120+hour;const sky=A.update(env,s,eye,0,false);
 render.draw(eye,[76.4,7.17,12.05],{coast:true,exterior:true,celestial:sky,fov:1.05});
 fs.writeFileSync(path.join(process.argv[2],hour+'.png'),c.toBuffer('image/png'));
 }
}
console.log('PASS: exact reference angular radii, no camera parallax, independent periods, three parent-relative satellites, palette/haze, 120-minute clock, preview rates, event-only rainbow, 12-hour CRT clock with AM/PM lights and save round trip');
