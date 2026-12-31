/* AM-GEO02 • approved AM-GEO01 export; fixed shared coastal world coordinates.
   No save-state or camera dependencies. The arcade roof is a separate local scene. */
window.AngelGeography=(()=>{
 const rad=Math.PI/180,anchor=Object.freeze([33,12]),original=Object.freeze([-13,-.7,-33]),sea=-1.05;
 const parameters=Object.freeze({"castleDistance":8.4,"castleScale":8,"castleElevation":7.5,"castleRotation":7,"castleBearing":21,"mountainDistance":12,"mountainScale":12,"mountainElevation":2.5,"mountainSeparation":2,"hazeDensity":0.145,"hazeColor":"#391f61","hazeFalloff":0.75,"illumination":2.5,"reflection":2.25});
 function castlePosition(p){
  const a=p.castleBearing*rad,x=original[0]-anchor[0],z=original[2]-anchor[1],s=p.castleDistance;
  return [anchor[0]+s*(x*Math.cos(a)-z*Math.sin(a)),sea-.35*p.castleScale+p.castleElevation,anchor[1]+s*(x*Math.sin(a)+z*Math.cos(a))];
 }

 let seed=97;const noise=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 function position(roof=false){const p=castlePosition(parameters),o=roof?[-9.215,-2.35,4.57]:[0,0,0];return p.map((v,j)=>v+o[j]);}
 function install(g,root,castle,{roof=false,hole=null}={}){
  const p=parameters,offset=roof?[-9.215,-2.35,4.57]:[0,0,0];
  const pos=position(roof);
  castle.p=pos;castle.s=[p.castleScale,p.castleScale,p.castleScale];castle.r=[0,p.castleRotation*rad,0];
  castle.dynamic=true;
  function shade(n){if(n.vertices)n.options={...n.options,texture:"horizonCastle"};n.children.forEach(shade);}
  shade(castle);
  const layers=[]; seed=97;
  // Four low-poly depth ribbons with a broken, faceted front slope. Identical
  // mesh at every viewing location; transforms only animate on slider changes.
  const colors=["#615b87","#797499","#8c86a7","#ada1bd"];
  for(let k=0;k<4;k++){
   const layer=g.group(root);layer.dynamic=true;
   const pts=[],slope=[],front=[],back=[];
   for(let j=0;j<=88;j++){
    const x=-176+j*4.4;
    const wave=Math.pow(Math.max(0,Math.sin(j*.135+k*1.9)),1.7)*4.1+Math.sin(j*.39+k*.97)*.8+Math.sin(j*.82+k)*.39;
    const y=(2.15+wave+noise()*.85)*[.67,1.12,1.67,2.22][k];
    back.push([x,y,0]);front.push([x+Math.sin(j*.64)*.7,y*(.43+noise()*.14),6+noise()*2.4]);
   }
   for(let j=0;j<88;j++){
    const a=back[j],b=back[j+1],c=front[j],d=front[j+1],e=[c[0],-1.5,c[2]+4],f=[d[0],-1.5,d[2]+4];
    pts.push(a,b,d,a,d,c);slope.push(c,d,f,c,f,e);
   }
   g.tri(layer,pts,colors[k],{texture:"horizonRidge"+k,glow:.15});
   g.tri(layer,slope,colors[k],{texture:"horizonRidge"+k,glow:.06});
   layers.push(layer);
  }
  const water=g.group(root);water.dynamic=true;water.coastGround=-.2;
  const y=sea+offset[1]-.085;
  // Dry bowl option (30 Dec 2026): the Freeride Pier bowls go deeper than this sea
  // plane, so the unified coast passes their ground footprint as a hole. The plane
  // is still the same two triangles when no hole is given.
  let plane=[[-3700,y,-3700],[-3700,y,3700],[3700,y,3700],[-3700,y,-3700],[3700,y,3700],[3700,y,-3700]];
  if(Array.isArray(hole)&&hole.length===4&&hole.every(Number.isFinite)&&hole[0]<hole[1]&&hole[2]<hole[3]){
   const X0=-3700,X1=3700,Z0=-3700,Z1=3700,a=Math.max(X0,hole[0]),b=Math.min(X1,hole[1]),c=Math.max(Z0,hole[2]),d=Math.min(Z1,hole[3]);
   const rect=(x0,x1,z0,z1)=>x0>=x1||z0>=z1?[]:[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x0,y,z0],[x1,y,z1],[x1,y,z0]];
   plane=[...rect(X0,a,Z0,Z1),...rect(b,X1,Z0,Z1),...rect(a,b,Z0,c),...rect(a,b,d,Z1)];
  }
  g.tri(water,plane,"#343269",{texture:"water",repeat:[1,1],glow:.12});
  for(let k=0;k<4;k++){
   const n=layers[k],dist=p.mountainDistance,sep=p.mountainSeparation;
   n.p=[anchor[0]+(k%2?20:-18)*dist*.35+offset[0],sea+p.mountainElevation+offset[1],anchor[1]-69*dist-k*26*dist*sep+offset[2]];
   n.s=[p.mountainScale*(1+k*.14),p.mountainScale*(1+k*.025),p.mountainScale*.55];
  }

  root.horizon={density:p.hazeDensity,falloff:p.hazeFalloff,hazeColor:p.hazeColor,illumination:p.illumination,reflection:p.reflection,castle:[...pos,5.9*p.castleScale]};
  root.geography={castle,layers,water};
 }
 return {parameters,anchor,position,install};
})();
