/* CG-MEM01B • A unique artifact. Design locked from Fiji's selected specimen. */
window.Rosewater=(()=>{
 "use strict";
 const M=window.GlassMesh;
 const design={
  "format": "AngelMech.CG-MEM01A",
  "version": 1,
  "specimen": 0,
  "chosen": 0,
  "light": 1,
  "parameters": {
    "name": "Rosewater",
    "note": "A tender, hand-formed bloom. Five broad petals cradle a small blush center.",
    "petals": 7,
    "length": 0.98,
    "width": 1.08,
    "curl": 0.3,
    "point": 0.1,
    "asym": 0.4,
    "ripple": 0.43,
    "tilt": 56,
    "layers": 2,
    "facets": 0.27,
    "clear": 0.66,
    "irid": 0.72,
    "flaws": 0.75,
    "hue": 337
  }
};
 const params=Object.freeze(M.sanitize(design.parameters,M.presets[0]));
 const location=Object.freeze({x:70.39,z:22.05,y:4.6+1.85+.0475,scale:.278});
 const appeared=s=>!!s&&(s.rooms||[]).includes("freeride");
 const ready=s=>appeared(s)&&s.room==="coonglove"&&s.cgSurface==="residence"&&s.coonglove?.firstVisitComplete;
 // A respectful stand-off from the shelf: never closer than MIN_STAND while
 // the flower prompt or scene is active, and never farther than MAX_STAND.
 const MIN_STAND=1.15,MAX_STAND=2.50;
 // Two small floor corners sit directly against the shelf faces; from there the
 // shelf is between Fiji and every clear camera, so keep the interaction off them.
 const inRange=(x,z)=>{
  const d=Math.hypot(x-location.x,z-location.z);if(d<MIN_STAND||d>MAX_STAND)return false;
  const northCorner=x<location.x+.31&&z>location.z-1.32&&z<location.z-1.07;
  const southCorner=x<location.x+.41&&z>location.z+1.07&&z<location.z+1.33;
  return !northCorner&&!southCorner;
 };
 const near=s=>ready(s)&&inRange(s.x,s.z);
 function approach(support){
  const preferred=[71.55,22.05],candidates=[preferred];
  for(let x=70.92;x<72.95;x+=.10)for(let z=19.65;z<=24.50;z+=.10)candidates.push([x,z]);
  const valid=candidates.filter(([x,z])=>inRange(x,z)&&support(x,z));
  valid.sort((a,b)=>Math.hypot(a[0]-preferred[0],a[1]-preferred[1])-Math.hypot(b[0]-preferred[0],b[1]-preferred[1]));
  return valid[0]||null;
 }
 const discovered=s=>(s.entries||[]).includes("rosewater");
 const D=window.TuesdayDisc;
 if(D)D.entries.rosewater=["The Pink Glass Flower","there was a pink glass flower on the shelf upstairs. why didn't i notice it before?"];
 // A lower-resolution version of the same petal surface for the PS1 world. Full
 // geometry and the foundry shader are retained for close inspection.
 function make(G,parent){
  const artifact=G.group(parent,0,0,0);artifact.dynamic=true;artifact.visible=false;
  const g=G.group(artifact,location.x-58,location.y+.278,location.z-13.71);
  g.dynamic=true;g.r[1]=Math.PI/2;g.s=[location.scale,location.scale,location.scale];
  const models=M.flower(params,.48),petals=[];
  const base=(n,j)=>{
   const x=n.p[j*3],y=n.p[j*3+1],z=n.p[j*3+2],normal=n.n.slice(j*3,j*3+3),e=n.edge[j];
   const phase=normal[0]*.65+normal[1]*.21+normal[2]*.34+x*.14+y*.16;
   return n.c.slice(j*3,j*3+3).map((t,k)=>Math.max(0,Math.min(1,t*.78+.13+(.5+.5*Math.cos(6.283*(phase+k/3)))*params.irid*(.18+.23*e))));
  };
  for(const model of models){
   const petal=model.label.startsWith("Petal "),shell=G.group(g);shell.dynamic=petal;
   if(petal){shell.opacity=.80;petals.push(shell)}
   const options={glow:petal?.42:model.label.includes("bubble")?.76:.3,vertexColors:Array.from({length:model.p.length/3},(_,j)=>base(model,j))};
   G.tri(shell,model.p,"#fbd5e9",options);
  }
  // A tiny transparent-looking holder supports the deliberately bent stem.
  G.cylinder(artifact,location.x-58,location.y+.012,location.z-13.71,.142,.153,.024,12,"#dec9dd",{glow:.15});
  return {artifact,g,petals};
 }
 function update(model,t,still,s){
  if(!model)return;
  model.artifact.visible=appeared(s);
  if(!model.artifact.visible)return;
  // No autonomous growth or movement. A restrained tint changes with view and
  // the actual Moonpool color, suggesting incident reflected light.
  const hue=window.TuesdayCoast?.poolColours?.[s.poolTone||0]||[.4,1,.92];
  const angle=Math.atan2(s.x-location.x,s.z-location.z);
  const exterior=s.room!=='coonglove'||!['residence','balcony'].includes(s.cgSurface);
  const a=window.AngelRadiance?.lampColors(s.bedsideLamp,Date.now(),still);
  const lift=exterior&&a?(window.AngelSky?.deepNight(s.skyHours??12)||0)*AngelRadiance.distanceWeight([s.x,0,s.z])*a.power:0;
  for(let i=0;i<model.petals.length;i++){
   const v=.5+.5*Math.cos(angle*1.9+i*.77);
   model.petals[i].tint=[1.02+.12*v+.11*hue[0],.97+.20*v+.10*hue[1],1.03+.13*(1-v)+.10*hue[2]].map((c,j)=>c+lift*.42*(a?.colors[i%2][j]||0));
  }
 }
 return {design,params,location,appeared,ready,near,approach,discovered,make,update,MIN_STAND,MAX_STAND}
})();
