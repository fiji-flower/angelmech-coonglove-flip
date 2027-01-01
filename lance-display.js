/* CG–DIS02 — Gallery of Glass. Actual west atelier architecture, metres local
   to the existing Coonglove & Glass root (58,0,13.71). Neither sliding door moves. */
window.LanceDisplay=(()=>{
  "use strict";
  const art=["GL04","GL01","GL03","GL07","GL05","GL02","GL06","GL08","GL09"];
  const supports=["DIS01","DIS02","DIS03","DIS04","DIS05"];
  const approved={height:1.12,spacing:.75,width:.81,intensity:1.75,
    rotation:[0,-180,0,-178,180,0,0,-180,179],
    rise:[.06,.14,.08,.015,.035,.09,.155,.05,.16],
    support:[3,1,2,0,0,4,1,3,1]};
  // The west sliding doorway spans z=4.6–6.4; its existing cabinet
  // collision footprints are z=.5–4.2 and 6.8–11.2, x=.35–.90.
  // Roseweb is fifth in the narrative order, in the first slot of the larger bay.
  const bays=[{from:.5,to:4.2,ids:[0,1,2,3]},{from:6.8,to:11.2,ids:[8,4,5,6,7]}];
  const spacing=.75, x=.625, base=.565, artScale=1.65;
  const slots=bays.flatMap(b=>b.ids.map((id,j)=>({
    id,art:art[id],support:supports[approved.support[id]],x,z:(b.from+b.to)/2+(j-(b.ids.length-1)/2)*spacing,
    height:approved.height+approved.rise[id],rotation:-Math.PI/2+approved.rotation[id]*Math.PI/180,
    scale:id===8?1.85:artScale,bay:[b.from,b.to]
  })));
  function model(G,parent,key,x,y,z,scale,rotation){
    const asset=window.LanceDisplayMeshes[key],root=G.group(parent,x,y,z);
    root.s=scale;root.r[1]=rotation;
    const mats=new Map();
    for(const p of asset.parts){
      const k=p.mat;let b=mats.get(k);
      if(!b){b={...p,v:[],n:[]};mats.set(k,b);}
      for(const v of p.v)b.v.push(v);
      for(const n of p.n)b.n.push(n);
    }
    for(const p of mats.values()){
      // Use the existing Nacre storefront family's live sky chrome and glass.
      // Glass uses separate transparent passes; metal remains static/batched.
      const holder=p.alpha<1?G.group(root):root;
      if(p.alpha<1){holder.dynamic=true;holder.opacity=p.alpha;}
      G.tri(holder,p.v,p.c,{texture:p.kind,vertexNormals:p.n,glow:p.kind==="shoreEmission"?.45:0});
    }
    return root;
  }
  function make(G,R){
    if(!window.LanceDisplayMeshes)return false;
    for(const b of bays){
      const m=(b.from+b.to)/2,d=b.to-b.from;
      // Same footprint, raised open vitrine: votive glass can occupy the lower tier.
      G.box(R,x,.09,m,.55,.18,d,"#624c55",{texture:"wood"});
      G.box(R,x,base-.025,m,.55,.05,d,"#706474",{texture:"plain"});
      G.box(R,x,.185,m,.51,.025,d-.04,"#786778",{texture:"plain"});
      for(const z of [b.from+.035,b.to-.035])for(const xx of [.375,.875])
        G.box(R,xx,.37,z,.035,.40,.035,"#cbd6e6",{texture:"shoreChrome"});
      for(let j=1;j<b.ids.length;j++){
        const z=m+(j-b.ids.length/2)*spacing;
        G.box(R,.375,.37,z,.035,.39,.035,"#cbd6e6",{texture:"shoreChrome"});
        G.box(R,.875,.37,z,.035,.39,.035,"#cbd6e6",{texture:"shoreChrome"});
      }
      // Illuminated vitrine: low opal strip and small overhead wash aimed at the
      // sculptures. No extra fixtures protrude into the storefront or door.
      for(let z=b.from+.55;z<b.to;z+=1.5){
        G.light?.(R,.63,.52,z,"#f7c4e3",2.2,.75);
        G.light?.(R,.18,2.27,z,"#e5f1ff",2.55,.82);
        G.box(R,.10,2.28,z,.08,.028,.36,"#e7f1ff",{texture:"shoreEmission",glow:.75});
      }
      // Fine luminous concealed rail; no lamps or obstructions in the doorways.
      G.box(R,.375,base-.044,m,.012,.014,d-.06,"#f4d2e9",{glow:.34*approved.intensity,texture:"shoreEmission"});
      G.box(R,.875,base-.044,m,.012,.014,d-.06,"#b5e5e5",{glow:.24*approved.intensity,texture:"shoreEmission"});
    }
    for(const s of slots){
      const a=window.LanceDisplayMeshes[s.art],b=window.LanceDisplayMeshes[s.support];
      model(G,R,s.support,s.x,base,s.z,[approved.width,(s.height-base)/(b.bounds[1][1]-b.bounds[1][0]),approved.width],-Math.PI/2);
      model(G,R,s.art,s.x,s.height-a.bounds[1][0]*s.scale,s.z,[s.scale,s.scale,s.scale],s.rotation);
    }
    return true;
  }
  return {make,slots,bays,spacing,approved};
})();
