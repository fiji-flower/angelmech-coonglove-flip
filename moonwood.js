/* AM-BOT04 — The Moonlit Petroleum Canopy.
   Original, deterministic woodland; no external meshes, textures or state. */
window.AngelMoonwood=(()=>{
 "use strict";
 const L=AngelLivingShore,N=AngelNacrewood,TAU=Math.PI*2;
 const rand=n=>{const a=Math.sin(n*127.1+38.1)*43758.5453;return a-Math.floor(a);};
 const mix=(a,b,t)=>a+(b-a)*t,blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const old=N.palms.concat(N.trailPalms),trees=[],species=["Vesper crown","Oilglass magnolia","Moonveil willow"];
 const palettes=[
  {base:[.035,.10,.14],mid:[.115,.28,.32],tip:[.37,.82,.75],edge:[.63,.63,.91]},
  {base:[.09,.055,.14],mid:[.24,.15,.29],tip:[.83,.43,.66],edge:[.96,.79,.49]},
  {base:[.035,.09,.17],mid:[.16,.20,.37],tip:[.51,.60,.90],edge:[.61,.91,.79]}
 ];
 function valid(x,z){const y=L.surface(x,z);return z>=124&&z<=214&&y!==null&&y>.30&&L.channelDistance(x,z)>1.20&&Math.abs(x-L.pathCenter(z))>3.35&&!old.some(p=>Math.hypot(x-p.x,z-p.z)<2.35)&&!trees.some(p=>Math.hypot(x-p.x,z-p.z)<3.6)&&!L.blocked(x,z);}
 let seed=4000;
 // Interlocking canopies, natural height variations; leave the coast alone.
 for(let z=128;z<213;z+=5.3)for(const side of [-1,1])for(let k=0;k<2;k++){
   const i=seed++,x=L.pathCenter(z)+side*(4.7+k*8.7+rand(i)*4.1),Z=z+(rand(i+1)-.5)*3.4;
   if(!valid(x,Z))continue;
   const kind=i%3,s=rand(i+2),h=(kind===0?4.5:kind===1?3.5:4.9)+s*(kind===0?5.1:kind===1?4.1:4.2);
   trees.push({x,z:Z,y:L.surface(x,Z),kind,h,w:(kind===1?2.35:1.85)+rand(i+3)*1.55,seed:i});
 }
 // Spaced secondary saplings in the middle, not a continuous wall.
 for(let i=0;i<90&&trees.length<53;i++){const j=seed++,z=130+rand(j)*79,x=L.pathCenter(z)+(rand(j+1)<.5?-1:1)*(4.2+rand(j+2)*15);
  if(valid(x,z))trees.push({x,z,y:L.surface(x,z),kind:j%3,h:3.1+rand(j+3)*3.8,w:1.65+rand(j+4)*1.4,seed:j});
 }
 function blocked(x,z){return z>=123&&z<=215&&trees.some(p=>Math.hypot(x-p.x,z-p.z)<.24+p.h*.033);}
 function build(G,parent){
  const root=G.group(parent);root.dynamic=true;root.moonwood=true;root.coastGround=3.1;
  const tiles=new Map(),spores=new Map();let sporeCount=0;
  function bin(x,z){const k=Math.floor(x/12)+","+Math.floor(z/12);if(!tiles.has(k))tiles.set(k,{});return tiles.get(k);}
  function tr(t,k,a,b,c,ca,cb=ca,cc=ca){if(!t[k])t[k]={p:[],c:[]};t[k].p.push(a,b,c);t[k].c.push(ca,cb,cc);}
  const bark=[.085,.075,.115],barkLit=[.23,.19,.28];
  const pt=(o,a,r,y=0)=>[o[0]+Math.cos(a)*r,o[1]+y,o[2]+Math.sin(a)*r];
  const interp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  function tube(t,a,b,r1,r2,seed,sides=5){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)||1,dir=[dx/len,dy/len,dz/len],ref=Math.abs(dir[1])>.9?[1,0,0]:[0,1,0];
    let U=[dir[1]*ref[2]-dir[2]*ref[1],dir[2]*ref[0]-dir[0]*ref[2],dir[0]*ref[1]-dir[1]*ref[0]],n=Math.hypot(...U);U=U.map(v=>v/n);
    const V=[dir[1]*U[2]-dir[2]*U[1],dir[2]*U[0]-dir[0]*U[2],dir[0]*U[1]-dir[1]*U[0]];
    const ring=(p,r,i)=>p.map((v,k)=>v+r*(U[k]*Math.cos(i*TAU/sides)+V[k]*Math.sin(i*TAU/sides)));
    for(let i=0;i<sides;i++){const A=ring(a,r1,i),B=ring(a,r1,i+1),C=ring(b,r2,i+1),D=ring(b,r2,i),col=blend(bark,barkLit,.16+rand(seed+i)*.64);
      tr(t,"moonwoodBark",A,B,C,col,col,blend(col,barkLit,.25));tr(t,"moonwoodBark",A,C,D,col,blend(col,barkLit,.25),col);}
  }
  // Folded leaves: dark center, iridescent edge, translucent-looking tip.
  function blade(t,o,a,len,lift,drop,width,pal,variant,seed){
    const nx=-Math.sin(a),nz=Math.cos(a),curve=u=>pt(o,a,len*u,lift*Math.sin(u*Math.PI*.93)-drop*u*u),n=4;
    for(let j=0;j<n;j++){const u=j/n,v=(j+1)/n,A=curve(u),B=curve(v),m=curve((u+v)/2);
      const w=width*Math.pow(Math.sin(Math.PI*(u+.10)/1.15),.75)*(1-.18*u),core=blend(pal.base,pal.mid,.42+.38*u),edge=blend(pal.mid,variant?pal.edge:pal.tip,.27+.68*u),crest=blend(pal.mid,pal.tip,.2+.47*u);
      for(const sign of [-1,1]){const Q=[m[0]+nx*w*sign,m[1]-.12*w,m[2]+nz*w*sign],M=[m[0]+nx*w*.38*sign,m[1]+.11*w,m[2]+nz*w*.38*sign];
       tr(t,"moonwoodLeaf",A,Q,M,core,edge,crest);tr(t,"moonwoodLeaf",M,Q,B,crest,edge,j===n-1?pal.tip:core);}
    }
  }
  function orb(x,y,z,rad,col){
    const k=Math.floor(x/12)+","+Math.floor(z/12);if(!spores.has(k))spores.set(k,{});const t=spores.get(k);
    const A=[x,y+rad,z],B=[x,y-rad,z],U=[x+rad,y,z],V=[x,y,z+rad],W=[x-rad,y,z],Q=[x,y,z-rad];
    for(const q of [[A,U,V],[A,V,W],[A,W,Q],[A,Q,U],[B,V,U],[B,W,V],[B,Q,W],[B,U,Q]])tr(t,"moonwoodSpore",...q,col);
    sporeCount++;
  }
  for(const p of trees){
    const {x,z,y,h,w,kind,seed:i}=p,t=bin(x,z),pal=palettes[kind],a=rand(i)*TAU,rad=.15+.022*h,base=[x,y-.04,z];
    const trunk=q=>pt(base,a,.63*q*q,h*q);
    for(let k=0;k<5;k++)tube(t,trunk(k/5),trunk((k+1)/5),rad*(1-.65*k/5),rad*(1-.65*(k+1)/5),i+k,6);
    for(let j=0;j<4;j++){const A=pt(base,a+j*TAU/4,.62+rand(i+j)*.38,.04),e=L.surface(A[0],A[2]);A[1]=(e??y)+.017;tube(t,A,trunk(.17),.035,rad*.63,i+j,4);}
    if(kind===0){
      // Vesper crowns: a dark, branching spire of crystalline frond fans.
      for(let layer=0;layer<3;layer++){
        const O=trunk(.58+layer*.19),n=layer===2?4:5;
        for(let j=0;j<n;j++){const d=a+j*TAU/n+layer*.72,span=w*(1.02-layer*.23),B=pt(O,d,span*.52,.22+layer*.15);tube(t,O,B,rad*.44,.024,i+j+layer,4);blade(t,B,d,span*.64,.45,.28,span*.31,pal,j%3===0,i+j);blade(t,B,d+.58,span*.46,.42,.15,span*.18,pal,j%2,i+j+1);blade(t,B,d-.58,span*.46,.32,.32,span*.18,pal,j%2,i+j+2);}
      }
    }else if(kind===1){
      // Magnolias: broad irregular layered scalloped leaves on a spreading crown.
      for(let j=0;j<7;j++){
        const d=a+j*TAU/7+.19*rand(i+j),O=trunk(.64+.16*rand(i+j+5)),B=pt(O,d,w*.67,h*.13+rand(i+j)*.48);tube(t,O,B,rad*.53,.035,i+j,5);
        for(let k=0;k<4;k++){const ph=d+(k-1.5)*.58,origin=pt(B,ph,.12+.12*k,.03*k),l=w*(.58+.19*rand(i+j*7+k));blade(t,origin,ph,l,.36,.34+.24*rand(i+k),l*.40,pal,(j+k)%3===0,i+j+k);}
      }
      for(let j=0;j<4;j++)blade(t,trunk(1),a+j*TAU/4,w*.56,.42,.45,w*.23,pal,j%2,i+j);
    }else{
      // Moonveil willows: arching limbs with suspended ribbed ribbons.
      for(let j=0;j<6;j++){const d=a+j*TAU/6,O=trunk(.70+.12*rand(i+j)),B=pt(O,d,w*.52,h*.12),C=pt(B,d,w*.44,-.12);tube(t,O,B,rad*.5,.07,i+j,5);tube(t,B,C,.07,.02,i+j,4);
        for(let k=0;k<4;k++){let P=interp(B,C,k/4),ph=d+(k%2?-.36:.36);blade(t,P,ph,w*(.43+.17*rand(i+j+k)),.16,h*(.19+.11*rand(i+j+k+5)),w*.14,pal,k%2,i+j+k);}
        blade(t,B,d,w*.59,.38,.65,w*.27,pal,j%2,i+j);
      }
    }
    // Orb colonies nest around the individual crowns and lower branches;
    // spiral micro-orbits use the same GPU technique as the Nocturnal Botanica.
    if(i%3!==0)for(let k=0;k<5;k++){const q=i*29+k,ang=rand(q)*TAU,r=w*(.35+rand(q+1)*.70),Y=y+h*(.31+.59*rand(q+2));orb(Math.round((x+Math.cos(ang)*r)*2)/2,Math.round(Y*2)/2,Math.round((z+Math.sin(ang)*r)*2)/2,.022+.026*rand(q+3),blend(pal.tip,pal.edge,rand(q+4)));}
    // A few low, softly feathered patches of colored mist at rooted colonies.
    if(i%11===0){const Gp=G.group(root);Gp.dynamic=true;Gp.coastGround=3.2;Gp.opacity=.999;const t2={},O=[x,y+.44,z],r=w*1.65;
       for(let j=0;j<20;j++){const a=j*TAU/20,b=(j+1)*TAU/20,A=pt(O,a,r*.51,-.10),B=pt(O,b,r*.51,-.10),C=pt(O,a,r,-.21),D=pt(O,b,r,-.21),c=blend(pal.mid,pal.tip,.62),low=c.map(v=>v*.54),zero=[0,0,0];tr(t2,"botanicaDrift",O,A,B,c,low,low);tr(t2,"botanicaDrift",A,C,D,low,zero,zero);tr(t2,"botanicaDrift",A,D,B,low,zero,low);}
       const d=t2.botanicaDrift;G.tri(Gp,d.p,"#ffffff",{texture:"botanicaDrift",vertexColors:d.c});
    }
  }
  for(const t of tiles.values()){const g=G.group(root);g.dynamic=true;g.coastGround=3.1;for(const [k,v] of Object.entries(t))G.tri(g,v.p,"#ffffff",{texture:k,vertexColors:v.c,worldUV:{s:.7}});}
  for(const t of spores.values()){const g=G.group(root);g.dynamic=true;g.coastGround=3.3;g.opacity=.999;const v=t.moonwoodSpore;G.tri(g,v.p,"#ffffff",{texture:"moonwoodSpore",vertexColors:v.c,glow:.7});}
  root.treeCount=trees.length;root.sporeCount=sporeCount;return root;
 }
 return {trees,species,blocked,build};
})();
