// AM-CEL01R • angular celestial bodies; legacy sky palette in the evening.
window.AngelSky=(()=>{
 const preset={"pal": [["#0c1029", "#0b1225", "#696f9c", "#1d3a50"], ["#8d91c6", "#e8b7d4", "#ffe1b7", "#b7e4d9"], ["#80c9e8", "#bfe7ef", "#fff0c9", "#8dddd1"], ["#469ccf", "#a5e0f0", "#fff9e8", "#5fc9cf"], ["#9bb9e7", "#e493ca", "#ffdea4", "#8ac9c9"], ["#221f4f", "#6b529e", "#e687a6", "#293366"], ["#17182f", "#453566", "#927ab6", "#354c75"]], "stars": 97, "clouds": 49, "mist": 80, "glow": 150, "reflection": 83, "ripple": 48, "glitter": 67, "wave": 55, "day": 6, "hour": 12.916666666666666, "moons": [{"period": 28, "offset": 0, "size": 100, "tilt": 40, "tint": "#f2bef9"}, {"period": 13, "offset": 82, "size": 100, "tilt": 40, "tint": "#affff1"}]};
 const tau=2*Math.PI, rad=tau/360,{sin,cos}=Math;
 const times=[0,5.7,8.5,12.5,16,18.6,21.25,24];
 const palettes=preset.pal.map(row=>row.map(hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255)));
 const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
 const mix=(a,b,f)=>a.map((v,j)=>v+(b[j]-v)*f);
 const query=new URLSearchParams(location.search),preview=query.get('cgPreview')==='1'&&query.get('skyPreview')==='1';
 // Canonical angular radii are measured from the original residence balcony:
 // atan/spherical radius of 3.8 and 1.2 world units at the original distances.
 // Identical apparent size from every location; the park's existing ride mood
 // still supplies its intentional temporary scale/tint.
 const angularDegrees=[2.1603150082640483*1.12,.6601532330812575];
 // A restrained artistic moon illusion: 8% at the horizon, base scale by 25 degrees.
 const horizonPresence=y=>1-smooth(Math.abs(y)/Math.sin(25*rad));
 const horizonScale=y=>1+.08*horizonPresence(y);
 const daySeconds=7200,previewSeconds=30;
 const hourOf=hours=>((hours%24)+24)%24;
 // Retro neon local-time clock: 12-hour seven-segment digits, a chamfered
 // cyan colon, and two small stacked AM/PM lights.
 function clockMinutes(hours){return Math.floor((hourOf(Number.isFinite(hours)?hours:start)*60)+.000001)%1440;}
 function timeText(hours){const m=clockMinutes(hours),h=Math.floor(m/60);return String(h%12||12).padStart(2,"0")+":"+String(m%60).padStart(2,"0");}
 function clock24(hours){const m=clockMinutes(hours);return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");}
 function clockPeriod(hours){return clockMinutes(hours)>=720?"PM":"AM";}
 function clockLabel(hours){return timeText(hours)+" "+clockPeriod(hours);}
 const clockSegments={0:"abcdef",1:"bc",2:"abdeg",3:"abcdg",4:"bcfg",5:"acdfg",6:"acdefg",7:"abc",8:"abcdefg",9:"abcdfg"};
 function clockMarkup(hours){
   const h=Number.isFinite(hours)?hours:start,text=timeText(h),period=clockPeriod(h);
   let html="";
   for(const ch of text){
     if(ch===":"){html+='<span class="digi-colon" aria-hidden="true"><i></i><i></i></span>';continue}
     const lit=clockSegments[ch]||"";
     html+='<span class="digi-digit" aria-hidden="true">'+"abcdefg".split("").map(s=>'<i class="seg-'+s+(lit.includes(s)?' on':'')+'"></i>').join("")+"</span>";
   }
   html+='<span class="digi-meridiem" aria-hidden="true"><i class="digi-period am'+(period==="AM"?' on':'')+'">AM</i><i class="digi-period pm'+(period==="PM"?' on':'')+'">PM</i></span>';
   return html;
 }
 function beginRainbow(state){if(!state.weatherCleared&& !Number.isFinite(state.rainbowStartHour))state.rainbowStartHour=Number.isFinite(state.skyHours)?state.skyHours:start;}
 // Three in-game hours at most, never across the next midnight. Completed legacy visits remain completed.
 function rainbowAmount(state,still=false){if(!state.weatherCleared||!Number.isFinite(state.rainbowStartHour)||!Number.isFinite(state.skyHours))return 0;const a=state.rainbowStartHour,d=Math.min(3,24-hourOf(a)),t=state.skyHours-a;if(t<0||t>=d||d<=0)return 0;const rise=still?1:smooth(t/.014);const fade=1-smooth((t-Math.max(0,d-1.35))/Math.min(d,1.35));return rise*fade;}
 const start=(preset.day-1)*24+19.8;
 function deepNight(hours){const h=hourOf(hours);return Math.min(1,1-smooth((h-3.8)/1.6)+smooth((h-20.5)/2.4));}
 function sample(hours){
   const h=((hours%24)+24)%24;let k=0;while(h>=times[k+1])k++;
   const u=smooth((h-times[k])/(times[k+1]-times[k]));
   const colors=palettes[k].map((v,i)=>mix(v,palettes[(k+1)%7][i],u));
   const dark=deepNight(h);
   // Keep the horizon perceptible, but put the zenith and sea into true night.
   for(let i=0;i<4;i++)colors[i]=colors[i].map((v,j)=>v*(1-dark*[.42,.34,.24,.36][i]));
   const evening=smooth((h-16)/1.8)*(1-smooth((h-19.9)/1.35));
   const night=1-smooth((h-4.9)/2.5)+smooth((h-17.9)/2.7);
   const midnightHour=h>20?h-24:h;
   const midnight=smooth((midnightHour+1.0)/2.0)*(1-smooth((midnightHour-1.5)/2.7));
   const dawn=smooth((h-2.4)/2.9)*(1-smooth((h-5.9)/2.6));
   const mist=preset.mist/100+(1-preset.mist/100)*Math.max(.9*midnight,dawn);
   const sun=(h-6.4)*tau/24;
   return {colors,h,evening,night,dark,mist,sun:[-cos(sun),.88*sin(sun),-.475*sin(sun)],hours};
 }
 function build(G,root,env){
   if(!env.skyMoons)return;
   env.heavens=true;
   // Legacy spheres are still present in the room definitions as size and
   // ride-mood references. Never draw a second set of celestial geometry.
   env.skyMoons.forEach(m=>{m.node.visible=false;});
 }
 const normalize=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
 const satelliteTints=['#ffe5ac','#affff1','#ffc9ec'].map(hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255));
 const moonTints=preset.moons.map(m=>m.tint.slice(1).match(/../g).map(v=>parseInt(v,16)/255));
 function bodiesAt(hours,legacy=[]){
   const t=(hours-18.66)/24,bodies=[];
   preset.moons.forEach((m,i)=>{
     const original=legacy[i];
     const drift=t*tau/m.period,arc=t*tau-drift+m.offset*rad+(i?.96:1.09);
     const az=arc-(i?.82:1.18),el=Math.asin(sin(arc)*sin(m.tilt*rad));
     const dir=[sin(az)*cos(el),sin(el),-cos(az)*cos(el)],dist=i?302:242;
     const center=dir.map(v=>v*dist);
     const r=dist*Math.sin(angularDegrees[i]*rad*horizonScale(dir[1]))*(original?.scale||1);
     const tint=mix(moonTints[i].map((v,j)=>Math.min(1,v*(original?.node.tint?.[j]||1))),[.98,.99,1],deepNight(hours)*.96);
     const phase=drift+m.offset*rad+(i?1.35:.65);
     bodies.push({id:i,center,radius:r,tint,phase,angularRadius:Math.asin(r/dist)});
     if(i!==0)return;
     const right=[cos(az),0,sin(az)],up=[-sin(az)*sin(el),cos(el),cos(az)*sin(el)];
     for(let j=0;j<3;j++){
       const a=(hours-start)*tau/[4.4,6.3,8.6][j]+[-.54,2.95,5.18][j];
       const d=r*[1.27,1.59,1.93][j],x=cos(a),y=sin(a)*.29,z=sin(a)*Math.sqrt(1-.29*.29),b=.31;
       const pos=center.map((v,l)=>v+d*(right[l]*(x*cos(b)-y*sin(b))+up[l]*(x*sin(b)+y*cos(b))-dir[l]*z));
       const sr=r*[.115,.096,.083][j];
       bodies.push({id:j+2,center:pos,radius:sr,tint:mix(satelliteTints[j],[.98,.99,1],deepNight(hours)*.97),phase:phase+.18*(j-1),angularRadius:Math.asin(sr/Math.hypot(...pos))});
     }
   });
   return bodies.sort((a,b)=>a.id-b.id);
 }
 function update(env,state,eye,dt,still){
   if(!Number.isFinite(state.skyHours)||state.skyHours<0)state.skyHours=start;
   if(!preview||!window.AngelSky.paused)state.skyHours+=Math.max(0,Number.isFinite(dt)?dt:0)*24/(preview?window.AngelSky.previewDaySeconds:daySeconds);
   if(!env.heavens)return null;
   const sky=sample(state.skyHours);
   env.skyMoons.forEach(m=>{m.node.visible=false;});
   sky.bodies=bodiesAt(state.skyHours,env.skyMoons);
   // Preserve world-coordinate interface for the existing ride halo and
   // water shader. The visible discs use only camera-independent rays.
   sky.moons=sky.bodies.slice(0,2).map(b=>[...b.center.map((x,j)=>x+eye[j]),b.center[1]+b.radius>0?b.radius:0]);
   sky.phases=sky.bodies.slice(0,2).map(b=>b.phase);
   return sky;
 }
 return {build,update,sample,bodiesAt,deepNight,start,preview,preset,daySeconds,previewSeconds,angularDegrees,horizonPresence,horizonScale,previewDaySeconds:previewSeconds,paused:preview,beginRainbow,rainbowAmount,timeText,clock24,clockPeriod,clockLabel,clockMarkup};
})();
