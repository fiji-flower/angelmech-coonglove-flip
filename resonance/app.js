'use strict';
const $=s=>document.getElementById(s);
const data=[
 {name:'Signal Theory',jp:'信号理論',short:'Signal',sig:'SIG',color:'#a5ffdb',rgb:[165,255,219],style:'Spectral interference',mode:'Interference',title:'An anomalous frequency',id:'SIG–001',state:'OBSERVED / UNRESOLVED',detail:'143.7 MHz · RECEIVER RECORD',glyph:'<path d="M2 16h5l3-8 5 17 5-20 5 11h5"/><circle cx="16" cy="16" r="13" stroke-dasharray="3 4"/>',body:['The receiver near Sticky Ghosts Arcade registered an unusual transmission. A stable response formed around <strong>143.7 MHz</strong>. An incomplete optical frame showed two apparent moons and a house-like silhouette. The source is unidentified.','The signal may be carrying more than ordinary environmental interference. There is not enough evidence to identify a sender, a location, or a purpose.','I keep thinking about the way the signal came back. I wanted to write it down before the memory got quieter.','Does the signal recur under the same conditions? Does it change with weather, location, or the observer?'],locked:'Study the persistence of signal. Distinguish recordings from interpretation.'},
 {name:'Xenobiology',jp:'異星生物学',short:'Xeno',sig:'XEN',color:'#ffafd6',rgb:[255,175,214],style:'Living opalescence',mode:'Bioelectric',title:'The Swimming Comma',id:'XEN–001',state:'DIRECT OBSERVATION',detail:'LUMINOUS MEMBRANE · FIELD SPECIMEN',glyph:'<path d="M16 28C6 23 6 8 16 6s12 9 5 13c-3 2-6-2-4-4M9 20l-5 7M23 20l5 7"/><circle cx="16" cy="16" r="13" stroke-dasharray="1 5"/>',body:['Translucent, comma-shaped forms were observed in the shallow water of Nacrewood Forest. Their surfaces reflected shifting pastel light.','The shape resembles a form glimpsed in an anomalous transmission. A relationship is possible, but not established.','They look like little pieces of punctuation that escaped from a sentence. I wonder what the rest of the sentence looks like. I wonder if these are even their final shapes.','What are the twelve luminous structures? Are they responding to light, electricity or one another? Why did interference remain after the recorded organism disappeared? <strong>Ontogenetic uncertainty:</strong> Are these mature organisms or an intermediate developmental stage? Further observation may reveal changes in shape, internal luminosity and collective behavior.'],locked:'Study unfamiliar life without assuming its form, origin, or purpose.'},
 {name:'Astronomy',jp:'天文学',short:'Astra',sig:'AST',color:'#cbb7ff',rgb:[203,183,255],style:'Celestial halation',mode:'Orbital field',glyph:'<circle cx="16" cy="16" r="5"/><ellipse cx="16" cy="16" rx="14" ry="7" transform="rotate(-40 16 16)"/><ellipse cx="16" cy="16" rx="14" ry="6" transform="rotate(40 16 16)"/><circle cx="26" cy="5" r="2"/>',locked:'Observe lunar cycles, alignments, moonlight and the architecture of time.'},
 {name:'Engineering',jp:'工学',short:'Mechanica',sig:'ENG',color:'#92e5ff',rgb:[146,229,255],style:'Seraphic mechanics',mode:'Induction',glyph:'<path d="M16 3v26M16 17L3 5l4 13 9 9 9-9 4-13-13 12M7 18l-3 7M25 18l3 7"/><circle cx="16" cy="14" r="3"/>',locked:'Study the intelligence of materials, machines, and the intentions of their makers.'},
 {name:'Archaeology',jp:'考古学',short:'Patina',sig:'ARC',color:'#ffe2a2',rgb:[255,226,162],style:'Semantic patina',mode:'Material trace',glyph:'<path d="M16 2 29 15 16 30 3 15ZM16 7 23 15 16 24 9 15ZM3 15h26M16 2v28"/><circle cx="16" cy="15" r="3"/>',locked:'Observe traces preserved in objects, inscriptions and unfamiliar ruins.'},
 {name:'Consciousness',jp:'意識研究',short:'Presence',sig:'CON',color:'#e3c4ff',rgb:[227,196,255],style:'Fifth-dimensional photography',mode:'Recognition',glyph:'<path d="M2 16c6-10 22-10 28 0-6 10-22 10-28 0Z"/><circle cx="16" cy="16" r="5"/><path d="M16 2v6M16 24v6M3 4l6 6M29 4l-6 6M3 28l6-6M29 28l-6-6"/>',locked:'Study the continuity of being, perception, recognition and identity.'}
];
const reading=ReadingLayout.install({kind:"resonance",send:(...a)=>send(...a),root:document.querySelector(".instrument"),header:document.querySelector(".mast-end"),panels:{rail:document.querySelector(".rail"),center:document.querySelector(".chamber"),record:document.querySelector(".record")},labels:{rail:"Disciplines",center:"Harmonic field",record:"Field record"},scrollers:{rail:$("disciplineList"),center:document.querySelector(".chamber"),record:document.querySelector(".record")},key:()=>({rail:"rail",center:"center:"+selected,record:"record:"+selected+":"+tab})});
for(const el of [$("disciplineList"),document.querySelector(".chamber"),document.querySelector(".record")])el.classList.add("reading-scroll");
const tabs=[['Observation','観察'],['Hypothesis','仮説'],['Reflection','内省'],['Questions','問い']];
const prefers=matchMedia('(prefers-reduced-motion: reduce)').matches;
let stage=0, selected=0,tab=0,charge=0,last=performance.now(),clock=0,ready=false,forcedStill=prefers;
let settings={bloom:105,speed:100,prism:85,motion:prefers};let notes={};
const embedded=window.parent!==window, target=location.protocol==='file:'?'*':location.origin;
function send(type,payload={}){if(embedded)window.parent.postMessage({type,...payload},target)}
function cue(kind,index=selected){if(ready)send('angel-resonance-cue',{kind,index})}
function persist(){if(ready)send('angel-resonance-optics',{optics:settings})}
function saveNote(){if(ready&&open(selected))send('angel-resonance-note',{id:key(),note:(notes[key()]||'').slice(0,1600)})}
window.addEventListener('message',e=>{
 if(e.source!==window.parent||e.origin!==(location.protocol==='file:'?'null':location.origin)||e.data?.type!=='angel-resonance-state')return;
 const d=e.data;stage=[0,1,2].includes(d.stage)?d.stage:0;ready=true;notes={...d.notes};
 forcedStill=!!d.still||prefers;settings={bloom:105,speed:100,prism:85,motion:forcedStill,...d.optics};
 if(forcedStill)settings.motion=true;
 $('motion').disabled=forcedStill;const volume=Number.isFinite(d.journalVolume)?d.journalVolume:.70;$('journalVolume').value=Math.round(volume*100);$('journalVolumeOut').value=$('journalVolume').value+'%';$('journalWorld').value=Math.round((Number.isFinite(d.journalWorld)?d.journalWorld:.15)*100);$('journalWorldOut').value=$('journalWorld').value+'%';render();reading.load(d.reading);optics();
});
$('returnGame').onclick=()=>{reading.flush();saveNote();send('angel-resonance-close')};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();reading.flush();saveNote();send('angel-resonance-close')}});

const open=i=>i===0&&stage>=1||i===1&&stage>=2;
const key=()=>data[selected].sig;
const safeText=(id,text)=>$(id).textContent=text;
const hNotes=[['C3',130.81,'#f0c2d2'],['G3',196.00,'#83cdbb'],['D4',293.66,'#aed4e5'],['E4',329.63,'#b7c0eb'],['B4',493.88,'#d3bde5']];
let hMask=[true,true,true,true,true],hProximity=65,hPlaying=false,hTimer=0;
function harmonicStop(){clearTimeout(hTimer);hPlaying=false;$('harmPlay').textContent='Listen to field';$('harmPlay').setAttribute('aria-pressed','false');send('angel-xeno-stop');}
function harmonicPlay(){clearTimeout(hTimer);if(!hMask.some(Boolean)){harmonicStop();return;}hPlaying=true;$('harmPlay').textContent='Stop listening';$('harmPlay').setAttribute('aria-pressed','true');send('angel-xeno-harmonic',{mask:hMask,proximity:hProximity/100});hTimer=setTimeout(()=>harmonicStop(),4000);}
function harmonicVisibility(){const live=selected===1&&stage>=2;$('harmonicAtlas').hidden=!live;if(!live&&hPlaying)harmonicStop();}
function harmonicButtons(){
 $('harmNotes').replaceChildren();hNotes.forEach(([n,h,c],i)=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--tone',c);b.setAttribute('aria-pressed',String(hMask[i]));b.innerHTML='<strong>'+n+'</strong><span>'+h.toFixed(2)+' Hz</span>';b.onclick=()=>{hMask[i]=!hMask[i];harmonicButtons();harmonicPlay();drawHarmonic(clock);};$('harmNotes').append(b);});
 $('harmStatus').textContent=hMask.filter(Boolean).length+' / 5 · '+(hMask.every(Boolean)?'Cmaj9':hMask.some(Boolean)?'Partial field':'Silent field');
}
$('harmPlay').onclick=()=>hPlaying?harmonicStop():harmonicPlay();
$('harmAll').onclick=()=>{hMask.fill(true);harmonicButtons();if(hPlaying)harmonicPlay();drawHarmonic(clock);};
$('harmNone').onclick=()=>{hMask.fill(false);harmonicButtons();harmonicStop();drawHarmonic(clock);};
$('harmProximity').oninput=()=>{hProximity=+$('harmProximity').value;$('harmProximityOut').value=hProximity+'%';drawHarmonic(clock)};
$('harmProximity').onchange=()=>{if(hPlaying)harmonicPlay();};
window.addEventListener('pagehide',harmonicStop);document.addEventListener('visibilitychange',()=>{if(document.hidden)harmonicStop()});harmonicButtons();
function drawHarmonic(t){if($('harmonicAtlas').hidden)return;const [g,w,h]=canvasSize($('harmonicField'));g.clearRect(0,0,w,h);const p=hProximity/100,phase=settings.motion?0:t,r=w*(.07+.25*(1-p));
 for(let i=0;i<5;i++){if(!hMask[i])continue;const [name,hz,col]=hNotes[i],a=phase*.36+i*2*Math.PI/5,x=w/2+Math.cos(a)*r,y=h*.28+Math.sin(a)*Math.min(r*.48,h*.13);
 const fade=g.createRadialGradient(x,y,0,x,y,40);fade.addColorStop(0,col+'ad');fade.addColorStop(1,col+'00');g.fillStyle=fade;g.fillRect(x-40,y-40,80,80);
 g.save();g.translate(x,y);g.rotate(a+1.5);g.beginPath();g.moveTo(-6,-6);g.bezierCurveTo(-16,-24,22,-25,15,-4);g.bezierCurveTo(12,9,0,17,-14+Math.sin(phase*3+i)*4,23);g.bezierCurveTo(-3,7,-10,2,-6,-6);g.fillStyle=col+'99';g.strokeStyle='#f5edf4';g.fill();g.stroke();for(let j=0;j<12;j++){g.fillStyle=j%2?'#eec2e5':'#d5fef0';g.beginPath();g.arc(Math.sin(j*.7+phase)*3,-14+j*2.5,1.3,0,Math.PI*2);g.fill();}g.restore();
 g.font='11px monospace';g.fillStyle=col;g.fillText(name,x+19,y-10);
 g.beginPath();for(let j=0;j<=160;j++){const u=j/160,yy=h*.60+i*h*.055+Math.sin(u*TAU*hz/65+phase*2+i)*Math.sin(Math.PI*u)*(4+6*p);j?g.lineTo(u*w,yy):g.moveTo(0,yy);}g.strokeStyle=col;g.stroke();}
 g.beginPath();for(let j=0;j<=200;j++){const u=j/200,yy=h*.93+hNotes.reduce((sum,n,i)=>sum+(hMask[i]?Math.sin(u*TAU*n[1]/65+phase*2+i):0),0)*Math.sin(Math.PI*u)*2.5;j?g.lineTo(u*w,yy):g.moveTo(0,yy);}g.strokeStyle='#f5edf4';g.shadowColor='#a8f4da';g.shadowBlur=6;g.stroke();g.shadowBlur=0;
}
function render(){
 reading.before();harmonicVisibility();
 const d=data[selected],unlocked=open(selected);
 document.querySelector('.instrument').style.setProperty('--accent',d.color);
 document.querySelector('.instrument').style.setProperty('--accent-rgb',d.rgb.join(','));
 document.documentElement.style.setProperty('--field-color',d.color);document.documentElement.style.setProperty('--field-rgb',d.rgb.join(','));
 safeText('backName',d.short);safeText('backEcho',d.short);safeText('backJapanese',d.jp);safeText('archiveIndicator',ready?'Memory card connected':'Awaiting journal');
 $('disciplineList').innerHTML=data.map((x,i)=>`<button class="discipline" style="--d:${x.color}" data-index="${i}" data-open="${open(i)}" aria-selected="${i===selected}" aria-label="${x.name}, ${open(i)?'unlocked':'locked preview'}"><span class="token"><svg viewBox="0 0 32 32" aria-hidden="true">${x.glyph}</svg></span><span><span class="dname">${x.name}</span><span class="djp" lang="ja">${x.jp}</span></span><span class="dstate">${open(i)?'ACTIVE':'LOCKED'}</span></button>`).join('');
 document.querySelectorAll('.discipline').forEach(b=>b.onclick=()=>{selected=+b.dataset.index;tab=0;charge=.65;cue('switch');render();reading.show('center')});
 
 safeText('stageStatus',['Archive sealed','Signal Theory unlocked','Signal + Xenobiology unlocked'][stage]);
 let count=stage;$('chargeFill').style.width=(count/6*100)+'%';safeText('count',String(count).padStart(2,'0')+' / 06 active');
 safeText('signature',d.sig+' / '+d.style.toUpperCase());safeText('viewName',d.name);
 safeText('viewState',unlocked?selected===0?'RECORD / 143.7 MHz':'FIELD OBSERVATION':'LOCKED / PREVIEW');
 safeText('scopeState',unlocked?(selected===0?'SIGNAL ACQUIRED':'SPECIMEN DOCUMENTED'):'DISCIPLINE PREVIEW');
 safeText('scopeName',d.short);safeText('scopeDetail',unlocked?d.detail:'VISUAL SIGNATURE · NO FIELD DATA');
 safeText('modeValue',d.mode);safeText('entryId',unlocked?d.id:d.sig+' / SEALED');safeText('recordTitle',unlocked?d.title:d.name);
 safeText('recordStatus',unlocked?d.state:'AWAITING DISCOVERY');
 $('recordTabs').innerHTML=tabs.map((r,i)=>`<button role="tab" aria-selected="${tab===i}" data-tab="${i}">${r[0]}<span lang="ja">${r[1]}</span></button>`).join('');
 $('recordTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{reading.before();tab=+b.dataset.tab;cue('tab');renderRecord();reading.after()});
 renderRecord();
 $('notes').disabled=!unlocked;$('notes').value=notes[key()]||'';$('saveNote').disabled=!unlocked;$('noteFeedback').textContent='';
 $('crosslink').innerHTML=stage>=2&&selected<2?selected===0?'Related observation · <button data-link="1">XEN–001 / Swimming Comma</button>':'Related recording · <button data-link="0">SIG–001 / An anomalous frequency</button>':unlocked?'Research record open · Source not yet established.':'Locked disciplines reveal their signature, not their discoveries.';
 $('crosslink').querySelector('button')?.addEventListener('click',e=>{selected=+e.target.dataset.link;tab=0;cue('switch');render();reading.show('center')});
 reading.after();
}
function renderRecord(){
 const d=data[selected],unlocked=open(selected);
 $('recordTabs').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-selected',i===tab));
 $('recordContent').innerHTML=unlocked?`<p>${d.body[tab]}</p><p class="note-line">${['Recorded observation · not a conclusion','Working interpretation · subject to revision','Fiji’s personal perspective','Unanswered · continue observing'][tab]}</p>`:`<p>${d.locked}</p><p class="note-line">No research record yet. This page will awaken when Fiji makes a meaningful discovery in the world.</p>`;
}

$('notes').oninput=()=>{if(!open(selected))return;notes[key()]=$('notes').value.slice(0,1600);saveNote();$('noteFeedback').textContent='Draft recorded'};
$('saveNote').onclick=()=>{cue('save');saveNote();$('noteFeedback').textContent='Saved to memory card'};
$('pulse').onclick=()=>{cue('pulse');charge=1.5; if(settings.motion)drawField(clock)};
$('settingsBtn').onclick=()=>{cue('settings');const visible=$('settings').hidden;$('settings').hidden=!visible;$('settingsBtn').setAttribute('aria-expanded',visible)};
$('closeSettings').onclick=()=>{$('settings').hidden=true;$('settingsBtn').setAttribute('aria-expanded','false');$('settingsBtn').focus()};
$('journalVolume').oninput=()=>{const v=+$('journalVolume').value;$('journalVolumeOut').value=v+'%';if(ready)send('angel-resonance-volume',{volume:v/100})};
$('journalVolume').onchange=()=>cue('settings');
$('journalWorld').oninput=()=>{const v=+$('journalWorld').value;$('journalWorldOut').value=v+'%';if(ready)send('angel-resonance-world',{volume:v/100})};
$('journalWorld').onchange=()=>cue('settings');
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=e.target.closest('button:not(:disabled)');if(!b||b.contains(e.relatedTarget))return;cue('hover',b.matches('.discipline')?+b.dataset.index:selected);});
function optics(){for(const k of ['bloom','speed','prism']){$(k).value=settings[k];$(k+'Out').value=settings[k]+'%';}$('motion').checked=settings.motion;document.documentElement.classList.toggle('motion-still',settings.motion)}
for(const k of ['bloom','speed','prism'])$(k).oninput=()=>{settings[k]=+$(k).value;optics();persist();drawField(clock)};
$('motion').onchange=()=>{settings.motion=$('motion').checked;optics();persist();drawField(clock)};
$('reset').onclick=()=>{settings={bloom:105,speed:100,prism:85,motion:forcedStill};optics();persist();drawField(clock)};

const TAU=Math.PI*2,clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const rgba=(rgb,a)=>'rgba('+rgb.join(',')+','+clamp(a,0,1)+')';
const sin=Math.sin,cos=Math.cos;
function canvasSize(c){let r=c.getBoundingClientRect(),d=Math.min(c.id==='ambient'?0.65:1,devicePixelRatio||1,Math.sqrt(850000/Math.max(1,r.width*r.height))),w=Math.max(1,Math.floor(r.width*d)),h=Math.max(1,Math.floor(r.height*d));if(c.width!==w||c.height!==h){c.width=w;c.height=h}return[c.getContext('2d'),w,h]}
function strokeLine(ctx,pts,col,width=1,blur=0){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.shadowColor=col;ctx.shadowBlur=blur;ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]);ctx.stroke();ctx.shadowBlur=0}
function glow(ctx,x,y,r,rgb,a){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(rgb,a));g.addColorStop(.2,rgba(rgb,a*.65));g.addColorStop(.56,rgba(rgb,a*.12));g.addColorStop(1,rgba(rgb,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function flare(ctx,x,y,sz,rgb,power){glow(ctx,x,y,sz*.56,rgb,power*.2);let g=ctx.createLinearGradient(x-sz,y,x+sz,y);g.addColorStop(0,rgba(rgb,0));g.addColorStop(.46,rgba(rgb,power*.3));g.addColorStop(.5,rgba([242,255,255],power));g.addColorStop(.54,rgba(rgb,power*.3));g.addColorStop(1,rgba(rgb,0));ctx.strokeStyle=g;ctx.lineWidth=Math.max(.7,sz*.013);ctx.beginPath();ctx.moveTo(x-sz,y);ctx.lineTo(x+sz,y);ctx.stroke();let v=ctx.createLinearGradient(x,y-sz*.48,x,y+sz*.48);v.addColorStop(0,rgba(rgb,0));v.addColorStop(.5,rgba([244,255,255],power));v.addColorStop(1,rgba(rgb,0));ctx.strokeStyle=v;ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x,y-sz*.48);ctx.lineTo(x,y+sz*.48);ctx.stroke()}
function drawField(t){
 const c=$('field'),[ctx,w,h]=canvasSize(c),d=data[selected],rgb=d.rgb;
 const B=settings.bloom/105,pr=settings.prism/100,live=open(selected),energy=live?1:.56;
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w*.5,h*.5);const R=Math.min(w,h)*.38,scale=R/160;
 ctx.scale(scale,scale);ctx.globalCompositeOperation='source-over';
 // Optical cage: cross-grid, CRT marks, tiny calibrated intersections.
 for(let i=-8;i<=8;i++){const k=i*23;strokeLine(ctx,[[-185,k],[185,k]],rgba(rgb,.045),.6);strokeLine(ctx,[[k,-185],[k,185]],rgba(rgb,.045),.6)}
 ctx.globalCompositeOperation='lighter';glow(ctx,0,0,188,rgb,.11*B);glow(ctx,0,0,110,[117,147,255],.11*B);
 const pal=[rgb,[132,220,255],[255,172,230],[188,255,215],[233,224,255]];
 // Precision chrome rings: dark gaps, specular facets and separated traces.
 for(let j=0;j<6;j++){const r=78+j*14,rot=t*(j%2?-.13:.13)+j*.58;
  for(let k=0;k<8;k++){let a=k*TAU/8+rot,len=.54+.14*sin(j+k);let g=ctx.createLinearGradient(-r,-r,r,r);
   g.addColorStop(0,rgba([91,164,190],.15));g.addColorStop(.34,rgba(pal[(j+k)%5],.65*energy));g.addColorStop(.49,rgba([238,255,255],.92*energy));g.addColorStop(.53,rgba(rgb,.19));g.addColorStop(1,rgba([159,143,255],.26));ctx.strokeStyle=g;ctx.lineWidth=j===4?2.5:j%2?1.2:1.9;ctx.beginPath();ctx.arc(0,0,r,a,a+len);ctx.stroke();}}
 for(let i=0;i<96;i++){let a=i*TAU/96-t*.08,r=157;strokeLine(ctx,[[cos(a)*r,sin(a)*r],[cos(a)*(r+(i%8===0?7:2.5)),sin(a)*(r+(i%8===0?7:2.5))]],rgba(rgb,i%8===0?.6:.18),i%8===0?1.1:.65)}
 // Six electrode terminals feed the main field. A different electrical shape
 // is used for each discipline, not a mere recolour.
 for(let i=0;i<6;i++){let a=i*TAU/6-.5*TAU/2+t*.065,r=135,x=cos(a)*r,y=sin(a)*r;
  ctx.save();ctx.translate(x,y);ctx.rotate(a);const g=ctx.createLinearGradient(-10,-8,10,8);g.addColorStop(0,'#e4ffff');g.addColorStop(.25,'#23394f');g.addColorStop(.43,rgba(rgb,.9));g.addColorStop(.54,'#132439');g.addColorStop(.78,'#bedee7');g.addColorStop(1,'#344656');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(-5,-8);ctx.lineTo(7,-8);ctx.lineTo(12,0);ctx.lineTo(7,8);ctx.lineTo(-5,8);ctx.closePath();ctx.fill();ctx.restore();
  const pts=[];for(let j=0;j<=45;j++){let u=j/45,rad=r*(1-u)+26*u,aa=a+.13*sin(u*17+t*1.3+i)*sin(Math.PI*u)+.05*sin(u*49+t*2.3)*sin(Math.PI*u);pts.push([cos(aa)*rad,sin(aa)*rad])}strokeLine(ctx,pts,rgba(rgb,.32*B*energy),7+charge*4,13);strokeLine(ctx,pts,rgba(pal[(i+1)%5],.83*energy),1.4,3);flare(ctx,x,y,12+5*sin(t*.5+i)**2,rgb,.55*energy);
 }
 for(let j=0;j<12;j++){const pts=[];const phase=t*.75+j*.13;for(let i=0;i<=220;i++){const a=i/220*TAU,u=i/220;let x,y;
  if(selected===0){x=118*sin(a);y=47*sin(a*3+phase)+19*sin(a*5-t*.41);let rot=j*.042-.23;x+=3*sin(a*13+j);[x,y]=[x*cos(rot)-y*sin(rot),x*sin(rot)+y*cos(rot)]}
  else if(selected===1){let r=63+21*sin(a*2+phase);x=r*cos(a)+23*sin(2*a+phase);y=.95*r*sin(a)+15*cos(3*a+phase);let rot=j*.11+t*.09;[x,y]=[x*cos(rot)-y*sin(rot),x*sin(rot)+y*cos(rot)]}
  else if(selected===2){let ang=j*.39+t*.10;x=113*cos(a);y=25*sin(a+phase*.33);[x,y]=[x*cos(ang)-y*sin(ang),x*sin(ang)+y*cos(ang)]}
  else if(selected===3){let r=37+64*Math.abs(sin(a*3));x=cos(a+j*.055)*r;y=sin(a+j*.055)*r*.83; }
  else if(selected===4){let r=75/(Math.abs(cos(a))+.72*Math.abs(sin(a)));x=r*cos(a+j*.07);y=r*sin(a+j*.07)+8*sin(a*9+phase)}
  else{let r=57+26*sin(a*2+phase)+8*cos(a*5+phase);x=r*cos(a)+20*sin(a*3);y=r*sin(a);let rot=j*.13;[x,y]=[x*cos(rot)-y*sin(rot),x*sin(rot)+y*cos(rot)]}
  pts.push([x,y])}
  let color=pal[j%5];const a=(.22+(.15+.08*charge)*sin(j*.64+t*.6)**2)*energy;
  // Soft chromatic fringe and bright hairline in the center.
  if(pr>.05&&j%3===0){strokeLine(ctx,pts.map(([x,y])=>[x+pr*2.1,y-pr*.8]),rgba([255,132,219],a*.53),1.5,2);strokeLine(ctx,pts.map(([x,y])=>[x-pr*2.1,y+pr*.8]),rgba([99,227,255],a*.65),1.3,2)}
  strokeLine(ctx,pts,rgba(color,a*B*1.25),j%3===0?1.8:.85,6*B);
 }
 // Moving charge particles travel along the induction field. Long optical
 // streaks bloom gradually and collapse without rapid flashing.
 for(let i=0;i<36;i++){let a=t*(.14+i%3*.05)+i*2.399,r=45+(i*23%104),x=cos(a)*r,y=sin(a)*r,p=.35+.65*sin(t*.69+i*1.21)**4;glow(ctx,x,y,5+2*charge,pal[i%5],.2*B*p*energy);ctx.fillStyle=rgba([230,255,255],p*.8*energy);ctx.fillRect(x-.65,y-.65,1.3,1.3);if(i%7===0)flare(ctx,x,y,(7+30*p+charge*8)*B,pal[i%5],p*.86*energy)}
 // Pearl-like central insulator with strong, smooth electricity bloom.
 glow(ctx,0,0,48,rgb,.38*B*energy);glow(ctx,0,0,18,[223,246,255],.75*B*energy);
 let core=ctx.createRadialGradient(-4,-5,1,0,0,14);core.addColorStop(0,'#fff');core.addColorStop(.2,'#edffff');core.addColorStop(.44,rgba(rgb,.95));core.addColorStop(.75,'#456779');core.addColorStop(1,'#d4fbff');ctx.fillStyle=core;ctx.beginPath();ctx.arc(0,0,11+charge*2,0,TAU);ctx.fill();
 flare(ctx,0,0,92+sin(t*.55)*28+charge*28,rgb,.8*B*energy);
 ctx.restore();
 // Spectrum meter — no fake measurements: this is visual energy only.
 const val=live?Math.round(73+sin(t*.53)*8+charge*7):0;$('meterValue').innerHTML=live?val+'<span>%</span>':'—';
 const bars=$('bars').children;if(!bars.length){for(let i=0;i<48;i++)$('bars').append(document.createElement('i'))}
 for(let i=0;i<bars.length;i++)bars[i].style.height=(live?10+80*(.4+.6*sin(i*.34+t*1.2)**2)*Math.exp(-(((i-27)/24)**2)):8+13*sin(i*.36+t*.4)**2)+'%';
}
// Full-viewport induction storm. The electrodes are fixed; their current branches
// deform continuously. Phase offsets avoid synchronized screen-wide flashes.
function drawAmbient(t){
 const [ctx,w,h]=canvasSize($('ambient')),d=data[selected],rgb=d.rgb,B=settings.bloom/105,P=settings.prism/100;
 ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
 const pal=[rgb,[157,211,255],[255,133,214],[151,255,210],[244,216,255]];
 const cx=w*.5,cy=h*.47,R=Math.hypot(w,h)*.48;
 glow(ctx,w*.13,h*.25,R*.72,rgb,.22*B);glow(ctx,w*.83,h*.73,R*.64,pal[(selected+1)%5],.17*B);
 // Giant copper-ring silhouettes: interrupted arcs radiate outside of the panels.
 for(let j=0;j<9;j++){
   let r=R*(.35+j*.105),rot=t*(j%2?-.045:.045)+j*.69;
   for(let k=0;k<4;k++){
     let a=rot+k*TAU/4, g=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
     g.addColorStop(0,rgba(rgb,.035));g.addColorStop(.30,rgba(pal[(k+j)%5],.26*B));g.addColorStop(.5,rgba([236,255,252],.22*B));g.addColorStop(.8,rgba(rgb,.09));
     g.addColorStop(1,rgba(pal[(k+2)%5],.14));ctx.strokeStyle=g;ctx.lineWidth=j%3===0?2.6:1.1;ctx.beginPath();ctx.ellipse(cx,cy,r,r*.76,-.2,a,a+.82);ctx.stroke();
   }
 }
 // Electric dendrites enter from beyond all four edges and fork into smaller arcs.
 for(let i=0;i<12;i++){
   let a=i*TAU/12+t*.024,ra=R*1.45,rb=R*(.23+.11*sin(i*2.1)),pulse=.37+.63*(.5+.5*sin(t*.71+i*1.9))**2,pts=[];
   for(let j=0;j<=60;j++){
     let u=j/60,r=ra*(1-u)+rb*u,wig=(.028*sin(j*1.92+i)+.042*sin(j*.41+t*.82+i)+.015*sin(j*3.7-t*.35))*sin(Math.PI*u);
     let aa=a+wig;pts.push([cx+cos(aa)*r,cy+sin(aa)*r*.80]);
   }
   const col=pal[(selected+i)%5];
   strokeLine(ctx,pts,rgba(col,.12*pulse*B),12,17);
   if(P>.04)strokeLine(ctx,pts.map(([x,y])=>[x+3*P,y-2*P]),rgba([255,116,225],.22*pulse*B),2,5);
   strokeLine(ctx,pts,rgba(col,.65*pulse*B),1.9,7);
   strokeLine(ctx,pts,rgba([241,255,255],.46*pulse*B),.65,1);
   for(let k=0;k<2;k++){
     const n=15+k*17, [sx,sy]=pts[n], br=[];
     for(let j=0;j<=18;j++){let u=j/18,rr=R*.19*u,ang=a+(k?1:-1)*.88+sin(j*1.8+i)*.13;
       br.push([sx+cos(ang)*rr,sy+sin(ang)*rr+sin(j*.85+i+t*.45)*8*u]);}
     strokeLine(ctx,br,rgba(col,.24*pulse*B),2.5,8);strokeLine(ctx,br,rgba([238,252,255],.30*pulse*B),.65,2);
   }
   const [x,y]=pts[8+i%8];flare(ctx,x,y,R*(.05+.18*pulse),col,.60*pulse*B);
 }
 // Enormous diffraction streaks stretch slowly, then collapse into tiny cores.
 for(let i=0;i<9;i++){
   const p=(.5+.5*sin(t*.46+i*2.33))**3,x=w*(.04+.92*((i*.618)%1)),y=h*(.04+.92*((i*.379)%1));
   flare(ctx,x,y,R*(.025+.30*p),pal[(selected+i)%5],(.12+.68*p)*B);glow(ctx,x,y,R*.10,pal[i%5],.16*p*B);
 }
}
let previous=0,ambientPrevious=0,stillKey='',cost=0;
function animate(now){requestAnimationFrame(animate);if(document.hidden){last=now;return;}const interval=cost>35?100:50;if(now-previous<interval)return;const dt=Math.min(.15,(now-last)/1000);last=now;previous=now;const signature=[selected,stage,hMask.join(''),hProximity,settings.bloom,settings.prism,settings.motion,innerWidth,innerHeight].join(':');if(settings.motion&&signature===stillKey&&charge<=0)return;stillKey=signature;if(!settings.motion)clock+=dt*settings.speed/100;charge=Math.max(0,charge-dt*.43);const start=performance.now();drawField(clock);if(selected===1&&stage>=2)drawHarmonic(clock);if(now-ambientPrevious>125||settings.motion){drawAmbient(clock);ambientPrevious=now;}cost=cost*.8+(performance.now()-start)*.2;}

render();optics();requestAnimationFrame(animate);send('angel-resonance-ready');
