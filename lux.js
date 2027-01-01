/* AM-LUX01 — approved game preset. No alteration of AngelSky time, orbits or approved geography. */
window.AngelLux=(()=>{
 const defaults=Object.freeze({radiance:1.45,moonbow:1.8,atmosphere:1.7,reflection:1.8,outerBow:.8,prismRays:.45});
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 function sample(cs,p=defaults){
  if(!cs)return [0,0,0,0];
  const h=cs.h, n=smooth((h-20.0)/2.9)*(h>=20?1:0)+ (h<7?1-smooth((h-2.5)/3.2):0);
  const delta=Math.min(h,24-h), midnight=1-smooth(delta/4.2);
  const b=cs.bodies?.find(v=>v.id===0), y=b?b.center[1]/Math.hypot(...b.center):0;
  const altitude=smooth((y-.03)/.60);
  const moon=n*(.22+.78*midnight)*(.23+.77*altitude);
  return [p.radiance*moon,p.moonbow*moon,p.atmosphere*n*(.53+.47*midnight),p.reflection*n*(.25+.75*midnight)*(.3+.7*altitude)];
 }
 return {defaults,sample};
})();

/* AM-LUX03: bedside control and softly timed architectural fixtures. */
window.AngelLamp=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=v=>((v%1)+1)%1;
 const palette={warm:[1,.76,.46],cool:[.69,.87,1],rose:[1,.51,.78],mint:[.43,1,.83],orchid:[.73,.56,1]};
 const rainbow=[palette.rose,[1,.76,.50],palette.mint,palette.cool,palette.orchid,palette.rose];
 const defaults=()=>({on:true,mode:'warm',brightness:.82,speed:1,phase:0,anchor:0,held:false});
 function clean(raw){const d=defaults();if(!raw||typeof raw!=='object')return d;
  return {on:typeof raw.on==='boolean'?raw.on:d.on,mode:Object.hasOwn(palette,raw.mode)||raw.mode==='cycle'?raw.mode:d.mode,
   brightness:Number.isFinite(raw.brightness)?clamp(raw.brightness,.10,1.5):d.brightness,speed:Number.isFinite(raw.speed)?clamp(raw.speed,.25,2):1,
   phase:Number.isFinite(raw.phase)?mod(raw.phase):0,anchor:Number.isFinite(raw.anchor)?Math.max(0,raw.anchor):0,held:raw.held===true};
 }
 function phase(s,now=Date.now()){return mod(s.phase+(s.mode==='cycle'&&!s.held&&s.on&&s.anchor>0?Math.max(0,now-s.anchor)*s.speed/24000:0))}
 function color(s,now=Date.now(),still=false){if(s.mode!=='cycle')return palette[s.mode]||palette.warm;const t=phase(s,still&&!s.held?s.anchor:now)*5,i=Math.floor(t),f=t-i,k=f*f*(3-2*f);return rainbow[i].map((v,j)=>v+(rainbow[i+1][j]-v)*k)}
 function change(raw,patch,now=Date.now()){const s=clean(raw);return clean({...s,phase:phase(s,now),anchor:now,...patch})}
 function sample(raw,now=Date.now(),still=false){const s=clean(raw),c=color(s,now,still);return {color:c,power:s.on?s.brightness:0,tint:s.on?c.map(v=>v*(.60+.40*Math.min(1,s.brightness))):[.34,.31,.37]}}
 return {defaults,clean,phase,color,change,sample,palette};
})();

/* AM-LUX04: independent bounded radiance field. No changes to the local lamp. */
window.AngelRadiance=(()=>{
 const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 // The gulf gate is roughly 25 m from the residence; the near field remains intact.
 const distanceWeight=(eye)=>smooth(34,64,Math.hypot(eye[0]-74,eye[2]-22));
 function lampColors(raw,now=Date.now(),still=false){
  const L=AngelLamp,s=L.clean(raw),a=L.sample(s,now,still);
  if(!s.on)return {colors:[a.color,a.color],power:0};
  const other=s.mode==='cycle'&&!s.held?L.color({...s,phase:(s.phase+.24)%1},now,still):a.color;
  return {colors:[a.color,other.map((v,i)=>v*.73+a.color[i]*.27)],power:a.power};
 }
 return {smooth,distanceWeight,lampColors};
})();
