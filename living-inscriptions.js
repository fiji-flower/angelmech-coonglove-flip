/* TX–005C. Authoritative content shared by game and Atlas, no audio or external dependencies. */
window.LivingInscriptions=(()=>{
 const entries=[
 ["unnecessary","The Beauty of the Unnecessary","無用の美","PW002","curious","Nullo keeps little objects that serve no apparent purpose. He seems particularly interested in the way they interact with light.","Not everything worthy of our attention needs to become useful. There are things we may observe without measuring, preserve without interpreting, and love without incorporating into some greater purpose.","I thought everything on his shelf was waiting to become part of something else. Maybe some things are already exactly what he wants them to be."],
 ["sovereignty","The Sovereignty of Presence","存在の自由","reunion","recognition","Nullo sometimes leaves the listening lounge. His belongings remain, but his whereabouts are not always apparent.","There is a particular tenderness in knowing that someone has somewhere else they could be. Their presence is not an entitlement, their absence is not a rejection, and their affection is not measured by their availability.","I never really know where I'm going to find him. I think that's part of why I'm so happy when I do."],
 ["instrument","Without an Instrument","静かな観察","roof","shared","Occasionally, Nullo observes the ocean without his receiver or any apparent intention of collecting information.","Understanding is one way of honoring existence. Enjoyment is another. Perhaps the deepest form of curiosity is the freedom to remain fascinated even after we have stopped asking for an explanation.","I like that he comes up here just to look at things, too."],
 ["color","The Color in Between","色彩の間","PW004","curious","Nullo draws attention to transitional colors rather than stable hues. His attention seems particularly sensitive to fleeting optical relationships.","Beauty does not always belong to an object. Sometimes it exists in the brief relationship between two things, disappearing the moment either becomes something else.","He noticed a color I didn't even know I had missed."],
 ["archive","The Archive of Ordinary Phenomena","日常の記録","PW005","listening","His personal recordings explore environmental and electrical sounds that are not necessarily connected to his research.","An archive can preserve more than information. It can preserve the experience of finding something beautiful before we knew why.","I wonder how many little things he's recorded just because he liked them."],
 ["harmonic","The Sound Behind the Sound","音の奥","PW006","listening","Nullo pays particular attention to harmonics and resonances that emerge after an initial sound.","Attention can reveal entire worlds within experiences we thought we already understood. Sometimes another person's curiosity teaches us a new way of perceiving.","Now I keep listening for that little sound, too."],
 ["unknown","The Pleasure of Not Knowing","未知の喜び","CF001","repair","Nullo appears comfortable observing phenomena that he cannot yet identify.","Uncertainty does not have to be an inconvenience awaiting resolution. It can be a place where curiosity and companionship coexist.","Sometimes not knowing what we're looking at makes watching it together even better."],
 ["orbit","A Little Further Around","小さな軌道","PW003","shared","He follows the moons without recording their positions or measuring their movement.","Wonder does not owe us a discovery. Time spent appreciating existence need not justify itself through accomplishment.","Apparently we can both lose track of time up here."],
 ["silence","The Intimacy of Silence","沈黙の親密さ","quiet","relaxation","His spectral movements settle during comfortable shared silence.","Familiarity gradually reduces the need to explain our presence. Silence becomes something we can share rather than something we must overcome.","We don't always have to find something to talk about. It's nice."],
 ["interpretation","The Art of Interpretation","解釈の美","PW007B","listening","Nullo has arranged electrical frequencies inspired by the movement and optical behavior of an unidentified organism.","Understanding something and being inspired by it are different forms of attention. We do not always need to understand a phenomenon completely before allowing it to change the things we create.","I think this might be his way of making art."]
 ,["elsewhere","The Freedom of Elsewhere","別の場所の自由","PIER001","shared","Nullo occasionally leaves his established surroundings to spend time at the far end of the pier. These visits do not always appear to have a specific research purpose.","Familiarity does not require permanence. We may love a place deeply and still feel drawn toward somewhere else. Leaving need not diminish our affection for the places to which we return.","I like knowing he’s out here finding his own little favorite places."]
 ].map(([id,title,jp,gate,expression,observed,retained,reflection])=>({id,title,jp,gate,expression,observed,retained,reflection}));
 const get=id=>entries.find(e=>e.id===id);
 function unlocked(s){if(!s?.sharedTuesday||!s.nulloNameRevealed)return [];const e=s.nulloEcology||{};return entries.filter(x=>x.gate==="roof"?e.roofDay>=0:x.gate==="reunion"?e.reunion===true:x.gate==="quiet"?e.quiet===true:(e.heard?.[x.gate]?.count??0)>0).map(x=>x.id);}
 function unread(s){return unlocked(s).filter(id=>!s.nulloEcology?.read?.includes(id));}
 function read(s,id){if(!unlocked(s).includes(id))return false;const e=s.nulloEcology;e.read??=[];if(!e.read.includes(id))e.read.push(id);return true;}
 // Ten independent visual metaphors, fixed-size and motion preference aware.
 function draw(canvas,id,t,still=false){const g=canvas.getContext("2d"),w=canvas.width,h=canvas.height; if(!g)return; t=still?.75:t;g.clearRect(0,0,w,h);g.save();g.scale(w/400,h/156);g.translate(200,78);
 const C=["#a5f5dc","#f5cce6","#c0d5ff","#fff7dc","#d2b5f8"];
 const line=(pts,col,width=1.3)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=width;g.stroke()};
 const orb=(x,y,r,c)=>{const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,"#fff");a.addColorStop(.17,c+"eb");a.addColorStop(.48,c+"77");a.addColorStop(1,c+"00");g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2)};
 const ellipse=(x,y,rx,ry,c)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=1;g.stroke()};
 const wave=(y,amp,phase,col,cycles=2)=>line(Array.from({length:161},(_,i)=>{let u=i/160;return [(u-.5)*340,y+Math.sin(u*6.283*cycles+phase)*amp*Math.sin(Math.PI*u)**2]}),col,1.8);
 g.globalCompositeOperation="screen";
 switch(id){
 case "unnecessary":{const a=t*.55;for(let i=0;i<8;i++){let k=i*Math.PI/4+a;let pts=[[0,-56],[Math.cos(k)*57,Math.sin(k)*26],[0,55],[Math.cos(k+.785)*57,Math.sin(k+.785)*26]];g.beginPath();pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=C[i%5]+"55";g.fill();g.strokeStyle=C[i%5];g.stroke();}orb(-15,-16,54,C[2]);break;}
 case "sovereignty":orb(-63+28*Math.sin(t*.46),-5+16*Math.cos(t*.63),48,C[0]);orb(63+31*Math.cos(t*.39),9+14*Math.sin(t*.51),48,C[1]);break;
 case "instrument":for(let k=0;k<11;k++){let y=-24+k*7;wave(y,3+k*.5,t*.55+k*.5,C[k%5]+"a0",3+k*.24);}orb(0,-37,24,C[3]);break;
 case "color":orb(-45+37*Math.sin(t*.65),0,76,C[0]);orb(45-37*Math.sin(t*.65),0,76,C[1]);orb(0,8*Math.cos(t),31,C[2]);break;
 case "archive":g.strokeStyle=C[0];g.lineWidth=2;g.strokeRect(-104,-50,208,100);g.fillStyle="#a9ead033";g.fillRect(-104,-50,208,100);for(const x of [-55,55]){ellipse(x,0,28,28,C[2]);ellipse(x,0,12,12,C[1]);for(let j=0;j<6;j++){const a=t*.85+j*Math.PI/3;line([[x+12*Math.cos(a),12*Math.sin(a)],[x+26*Math.cos(a),26*Math.sin(a)]],C[3]);}}line([[-55,28],[0,35],[55,28]],C[0]);break;
 case "harmonic":wave(-9,30*(.45+.45*Math.cos(t*.62)),t*1.1,C[2]);wave(19,9+5*Math.sin(t*.62),t*1.9,C[0],5);break;
 case "unknown":g.strokeStyle=C[2];g.strokeRect(-115,-52,230,104);for(let k=0;k<16;k++)line([[-111,-49+k*6],[111,-49+k*6]],"#cee9fa22");orb(56*Math.sin(t*.8),24*Math.cos(t*.5),33,C[1]);wave(18,12,t*.7,C[0],3);break;
 case "orbit":orb(0,0,44,C[2]);for(let k=0;k<3;k++){const a=t*(.43+k*.13)+k*2.1,r=53+k*25;ellipse(0,0,r,18+k*8,C[k]+"80");orb(Math.cos(a)*r,Math.sin(a)*(18+k*8),10,C[k]);}break;
 case "interpretation":{
  // Twelve vesicles follow a flexing comma; light lingers along its route.
  const a=t*.65,sway=18*Math.sin(a),rot=.14*Math.sin(a*.7);
  g.translate(sway,3*Math.cos(a));g.rotate(rot);
  const point=(u,k=0)=>{const theta=-1.0+u*4.45+.07*Math.sin(a+u*5);const r=62*(1-u*.68)+k*(.35+.6*Math.sin(Math.PI*u));return [r*Math.cos(theta)-9,r*Math.sin(theta)*.84];};
  for(let k=-12;k<=12;k+=3){const pts=Array.from({length:115},(_,i)=>point(i/114,k));line(pts,C[((k+12)/3)%5]+(k?"68":"de"),k?1.1:2.4);}
  for(let i=0;i<12;i++){const u=(i+.5)/12,[x,y]=point(u);const pulse=.55+.45*Math.sin(a*2.3-i*.65);orb(x,y,6+8*pulse,C[i%5]);ellipse(x,y,2.5+2*pulse,2.5+2*pulse,C[i%5]);}
  g.rotate(-rot);g.translate(-sway,-3*Math.cos(a));
  for(let j=0;j<3;j++){const p=(t*.19+j/3)%1;ellipse(-38-p*40,2,78+p*62,26+p*17,C[j]+Math.round((1-p)*75).toString(16).padStart(2,"0"));}
  break;}
 case "elsewhere":{for(let i=0;i<6;i++)wave(17+i*5,7,t*.5+i*.2,C[i%5]+"85",2);const q=(Math.sin(t*.38)+1)/2;orb(-93,0,25,C[1]);orb(-90+q*185,-22-16*Math.sin(q*Math.PI),36,C[0]);ellipse(95,-22,44,21,C[2]+"80");break;}
 case "silence":wave(-13,9+3*Math.sin(t*.38),t*.7,C[0]);wave(13,8+3*Math.cos(t*.41),t*.62,C[1],2.3);break;
 }g.restore();}
 return {entries,get,unlocked,unread,read,draw};
})();
