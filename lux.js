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
