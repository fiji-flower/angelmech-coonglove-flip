/* AM-BOT05 — Imperial Pearl Parasol. Original mesh ecology;
   deterministic spatial batches, no new persistence or texture assets. */
window.AngelCathedral=(()=>{
 "use strict";
 const L=AngelLivingShore,N=AngelNacrewood,W=AngelMoonwood,TAU=Math.PI*2;
 const r=n=>{const v=Math.sin(n*127.1+21.71)*43758.5453;return v-Math.floor(v);};
 const mix=(a,b,t)=>a+(b-a)*t,blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const trees=[],rocks=[],existing=N.palms.concat(N.trailPalms,W.trees);
 const pal=[
  {dark:[.055,.145,.18],mid:[.19,.38,.40],edge:[.51,.76,.71],vein:[.40,.68,.76],petal:[.94,.58,.74],heart:[.91,.82,.44]},
  {dark:[.10,.12,.23],mid:[.28,.27,.45],edge:[.68,.62,.85],vein:[.49,.64,.78],petal:[.78,.67,.93],heart:[.91,.70,.48]},
  {dark:[.075,.17,.20],mid:[.21,.43,.44],edge:[.72,.78,.60],vein:[.53,.70,.61],petal:[.97,.83,.56],heart:[.86,.47,.69]}
 ];
 function spacing(x,z,margin,treeMargin){const y=L.surface(x,z);return y!==null&&y>.27&&L.channelDistance(x,z)>margin&&Math.abs(x-L.pathCenter(z))>margin+3.2&&!L.blocked(x,z)&&!existing.some(p=>Math.hypot(x-p.x,z-p.z)<treeMargin)&&!trees.some(p=>Math.hypot(x-p.x,z-p.z)<(p.h>10?10:5));}
 // Eight giants placed in alternating clearings above the existing canopy.
 // Explicit longitudinal windows preserve forest entrance and the southern exit.
 for(const [i,z0,side,H] of [[0,133,-1,12.5],[1,143,1,16.9],[2,154,-1,17.6],[3,166,1,14.3],[4,177,-1,13.6],[5,187,1,16.0],[6,199,-1,11.8],[7,207,1,14.1]]){
   let best=null;
   for(let k=0;k<170;k++){
     const s=5100+i*191+k,z=z0+(r(s)-.5)*8.8,x=L.pathCenter(z)+side*(5.5+r(s+1)*13.0);
     if(!spacing(x,z,1.75,2.6))continue;
     const score=Math.abs(z-z0)*.64+Math.abs(x-L.pathCenter(z)-side*9.5)*.33;
     if(!best||score<best.score)best={x,z,y:L.surface(x,z),score,h:H,w:4.85+H*.155,seed:5100+i*191,kind:i%3};
   }
   if(best)trees.push(best);
 }
 // Smaller examples echo the greenhouse plant without creating a new tree wall.
 for(let i=0;i<135&&trees.length<11;i++){const j=7100+i,z=128+r(j)*79,x=L.pathCenter(z)+(r(j+1)<.5?-1:1)*(5.4+r(j+2)*10.5);if(spacing(x,z,1.3,1.85))trees.push({x,z,y:L.surface(x,z),h:6.2+r(j+3)*3.5,w:3.15+r(j+4),seed:j,kind:i%3});}
 // Rock fields: use irregular local clusters, with a cleared centre and embedded
 // gravel rather than giant obstacles along the travel lane.
 function addrock(x,z,s,seed,type){
   const y=L.surface(x,z),d=Math.abs(x-L.pathCenter(z));
   if(y===null||y<.06||L.channelDistance(x,z)<.24+s*.8||L.blocked(x,z)||trees.some(p=>Math.hypot(x-p.x,z-p.z)<1.1+s))return;
   if(type==="path"&&d>1.42||type!=="path"&&d<1.85+s*.8)return;
   if(rocks.some(p=>Math.hypot(x-p.x,z-p.z)<(p.s+s)*.69))return;
   rocks.push({x,z,y,s,seed,type,h:s*(type==="path"?.09:type==="boulder"?.55:.37+r(seed+3)*.26)});
 }
 for(let i=0;i<520;i++){
   const j=8600+i,z=123+r(j)*97,x=L.pathCenter(z)+(r(j+1)<.5?-1:1)*(2.3+r(j+2)*24),p=r(j+6),s=p>.95?.80+r(j+3)*.62:p>.76?.35+r(j+3)*.4:.075+r(j+3)*.27;
   addrock(x,z,s,j,p>.95?"boulder":"shingle");
 }
 for(let z=124;z<220;z+=1.15){const j=10000+Math.floor(z*100);for(let k=0;k<3;k++){const s=j+k*57,x=L.pathCenter(z)+(k===0?(r(s)-.5)*2.5:(k===1?-1:1)*(2.0+r(s)*1.5));addrock(x,z+(r(s+1)-.5)*.7,k===0?.06+r(s+2)*.13:.13+r(s+2)*.42,s,k===0?"path":"shingle");}}
 function blocked(x,z){if(z<122||z>222)return false;return trees.some(p=>Math.hypot(x-p.x,z-p.z)<(p.h>10?.70+.025*p.h:.48+.022*p.h))||rocks.some(p=>p.type==="boulder"&&Math.hypot(x-p.x,z-p.z)<p.s*.66);}
 function build(G,parent){
  const root=G.group(parent);root.dynamic=true;root.cathedral=true;root.coastGround=3.1;
  const tiles=new Map(),pts=(o,a,d,y=0)=>[o[0]+Math.cos(a)*d,o[1]+y,o[2]+Math.sin(a)*d],interp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  function bin(x,z){const k=Math.floor(x/14)+","+Math.floor(z/14);if(!tiles.has(k))tiles.set(k,{});return tiles.get(k);}
  function tri(t,k,a,b,c,A,B=A,C=A){if(!t[k])t[k]={p:[],c:[]};t[k].p.push(a,b,c);t[k].c.push(A,B,C);}
  function quad(t,k,a,b,c,d,A,B=A,C=A,D=A){tri(t,k,a,b,c,A,B,C);tri(t,k,a,c,d,A,C,D);}
  const bark0=[.035,.078,.105],bark1=[.19,.27,.32],bark2=[.38,.43,.49];
  // Axial, fluted, twisting continuous rings. The ridge colors drive the nacre shader.
  function tube(t,centers,radii,seed,sides=9){
   const rings=centers.map((p,j)=>{const before=centers[Math.max(0,j-1)],next=centers[Math.min(centers.length-1,j+1)],d=next.map((v,i)=>v-before[i]),len=Math.hypot(...d)||1,D=d.map(v=>v/len),ref=Math.abs(D[1])>.92?[1,0,0]:[0,1,0],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],u=cross(D,ref),l=Math.hypot(...u)||1,U=u.map(v=>v/l),V=cross(D,U);
    return Array.from({length:sides},(_,i)=>{const a=i*TAU/sides+j*.12,rad=radii[j]*(1+.13*Math.sin(i*2.56+seed)+.12*(i%2));return p.map((v,k)=>v+rad*(U[k]*Math.cos(a)+V[k]*Math.sin(a)));});});
   for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){let k=(i+1)%sides,shade=(.25+.42*r(seed+i))*(i%2?1:.57),a=blend(bark0,bark1,shade),b=blend(bark1,bark2,(i%3===0?.38:.08)*(.55+r(seed+i+8)*.45));quad(t,"cathedralBark",rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],a,b,b,a);}
  }
  let flowerCount=0,sporeCount=0;
  // A real six-petal cup, viewed beautifully from below. The pearl heart is
  // separate geometry; no flat billboard flowers.
  function flower(t,o,size,angle,p,seed){
    const n=6,heart=[o[0],o[1]-.14*size,o[2]],base=[o[0],o[1]+.10*size,o[2]];
    const dark=blend(p.petal,[.43,.24,.42],.46),light=blend(p.petal,[1,.91,.82],.33);
    for(let i=0;i<n;i++){
      const a=i*TAU/n+angle,A=pts(base,a,size*.14,-.04*size),B=pts(base,a-.42,size*.55,-.24*size),C=pts(base,a,size*.88,-.34*size),D=pts(base,a+.42,size*.55,-.24*size),M=pts(base,a,size*.46,-.40*size);
      tri(t,"cathedralFlower",A,B,M,dark,p.petal,light);tri(t,"cathedralFlower",M,B,C,light,p.petal,light);tri(t,"cathedralFlower",M,C,D,light,light,p.petal);tri(t,"cathedralFlower",A,M,D,dark,light,p.petal);
      tri(t,"cathedralFlower",heart,pts(base,a+.35,size*.14,-.34*size),pts(base,a-.35,size*.14,-.34*size),p.heart,p.heart,blend(p.heart,[1,.95,.77],.3));
    }
    flowerCount++;
  }
  function crown(t,o,R,p,seed,angle,primary){
   // Thirteen overlapping, pleated, broad leaf panels in a shallow bell canopy.
   // The scalloped perimeter is made of distinct folded leaves, not one cone.
   const n=primary?15:11,dip=R*.21;
   for(let j=0;j<n;j++){
    const a=angle+j*TAU/n,span=TAU/n*.64,variation=.9+.16*r(seed+j),rad=R*variation;
    const center=[o[0],o[1]+R*.16,o[2]],mid=pts(o,a,rad*.56,R*.13),ridge=pts(o,a,rad*.83,-dip*.34),tip=pts(o,a,rad,-dip*(.65+.43*r(seed+j+12)));
    const L1=pts(o,a-span,rad*.36,R*.055),R1=pts(o,a+span,rad*.36,R*.055),L2=pts(o,a-span,rad*.74,-dip*.20),R2=pts(o,a+span,rad*.74,-dip*.20),L3=pts(o,a-span*.51,rad*.94,-dip*.72),R3=pts(o,a+span*.51,rad*.94,-dip*.72);
    const d=p.dark,m=p.mid,edge=p.edge,V=blend(m,p.vein,.55),E=blend(m,edge,.68);
    tri(t,"cathedralLeaf",center,L1,mid,d,d,V);tri(t,"cathedralLeaf",center,mid,R1,d,V,d);
    quad(t,"cathedralLeaf",L1,L2,ridge,mid,d,m,V,V);quad(t,"cathedralLeaf",mid,ridge,R2,R1,V,V,m,d);
    quad(t,"cathedralLeaf",L2,L3,tip,ridge,m,E,edge,V);quad(t,"cathedralLeaf",ridge,tip,R3,R2,V,edge,E,m);
    // Narrow visible primary vein along the underside of each folded leaf.
    const a1=pts(o,a-.019,rad*.22,R*.12-.032),b1=pts(o,a+.019,rad*.22,R*.12-.032),a2=pts(o,a-.017,rad*.80,-dip*.34-.055),b2=pts(o,a+.017,rad*.80,-dip*.34-.055);
    quad(t,"cathedralLeaf",a1,b1,b2,a2,blend(d,m,.3),blend(d,m,.3),V,V);
    if(j%2===0||primary&&j%3===0){
      const f=pts(o,a+(r(seed+j+4)-.5)*.18,rad*(.74+.15*r(seed+j+7)),-dip*.69-.22),s=R*(primary?.076:.11)*(.72+.5*r(seed+j+3));
      tube(t,[ridge,f],[.030,.012],seed+j,3);flower(t,f,s,a+1.2,p,seed+j);
      if(primary&&j%3===0){const f2=pts(f,a+.31,s*.85,-s*.42);flower(t,f2,s*.64,a,p,seed+j+22);}
    }
   }
  }
  function orb(t,x,y,z,size,c){
    const O=[x,y+size,z],B=[x,y-size,z],U=[x+size,y,z],V=[x,y,z+size],W=[x-size,y,z],Q=[x,y,z-size];
    for(const a of [[O,U,V],[O,V,W],[O,W,Q],[O,Q,U],[B,V,U],[B,W,V],[B,Q,W],[B,U,Q]])tri(t,"cathedralSpore",...a,c);
    sporeCount++;
  }
  for(const p of trees){
    const {x,y,z,h,w,kind,seed:i}=p,t=bin(x,z),P=pal[kind],a=r(i)*TAU,rad=.33+.043*h,base=[x,y-.055,z],trunk=q=>pts(base,a+.35*q,Math.sin(q*1.85)*q*.93,h*q);
    G.light?.(root,x,y+h*.55,z,P.heart,Math.max(5,h*.88),.62);
    const centers=Array.from({length:10},(_,j)=>trunk(j/9)),radii=centers.map((_,j)=>rad*(.20+.80*Math.pow(1-j/9,.76))*(j===0?1.39:j===1?1.07:1));
    tube(t,centers,radii,i,12);
    for(let j=0;j<7;j++){
      const d=a+j*TAU/7,R=rad*(2.35+r(i+j)*.95),A=pts(base,d,R),B=pts(base,d,R*.52),C=trunk(.10+.03*r(i+j+1));
      if(L.channelDistance(A[0],A[2])<.15||Math.abs(A[0]-L.pathCenter(A[2]))<2.1)continue;
      A[1]=(L.surface(A[0],A[2])??y)-.03;B[1]=(L.surface(B[0],B[2])??y)+rad*.34;
      tube(t,[A,B,C],[.045,rad*.45,rad*.66],i+j,7);
    }
    const n=h>10?5:3;
    for(let j=0;j<n;j++){
      const d=a+j*TAU/n+.19*(r(i+j)-.5),O=trunk(.55+.13*(j%3)),span=w*(.51+.15*r(i+j+6)),B=pts(O,d,span*.44,h*.11),C=pts(B,d,span*.56,h*.09+.27*r(i+j)),R=w*(.49+.13*r(i+j+11));
      tube(t,[O,B,C],[rad*.48,rad*.26,.09],i+j,8);
      crown(t,C,R,P,i+j*73,d,false);
    }
    crown(t,trunk(1),w*.79,P,i+400,a+.19,true);
    // A few additional flowers on exposed branches and many localized slow orbs.
    for(let j=0;j<(h>10?31:17);j++){const k=i*47+j,b=r(k)*TAU,D=w*(.38+.79*r(k+1)),X=Math.round((x+Math.cos(b)*D)*2)/2,Z=Math.round((z+Math.sin(b)*D)*2)/2,Y=Math.round((y+h*(.25+.62*r(k+2)))*2)/2;orb(t,X,Y,Z,.033+.031*r(k+3),blend(P.petal,P.edge,r(k+4)));}
  }
  const stonePal=[[.15,.17,.23],[.23,.21,.31],[.20,.29,.32],[.33,.32,.4]],mineral=[.63,.71,.72];
  for(const p of rocks){
    const {x,y,z,s,h,seed:i,type}=p,t=bin(x,z),n=type==="path"?5:7,a=r(i)*TAU,O=[x,y+h,z],C=stonePal[Math.floor(r(i+5)*stonePal.length)];
    const ring=Array.from({length:n},(_,j)=>{const d=a+j*TAU/n,R=s*(.76+.24*r(i+j+9)),X=x+Math.cos(d)*R,Z=z+Math.sin(d)*R*.77;return [X,(L.surface(X,Z)??y)-.008,Z];});
    const top=ring.map((v,j)=>[mix(v[0],x,.43),y+h*(.70+.30*r(i+j+2)),mix(v[2],z,.43)]);
    for(let j=0;j<n;j++){const k=(j+1)%n,c=blend(C,stonePal[(j+1)%4],.25),highlight=blend(c,mineral,(j%3===0?.52:.12)*(.4+.6*r(i+j)));quad(t,"cathedralStone",ring[j],ring[k],top[k],top[j],C,C,highlight,c);tri(t,"cathedralStone",O,top[j],top[k],highlight,c,highlight);}
  }
  for(const t of tiles.values()){const g=G.group(root);g.dynamic=true;g.coastGround=3.1;for(const [k,v] of Object.entries(t)){
    let dst=g;if(k==="cathedralSpore"){dst=G.group(g);dst.dynamic=true;dst.opacity=.999;dst.coastGround=3.3;}
    G.tri(dst,v.p,"#ffffff",{texture:k,vertexColors:v.c,worldUV:{s:.65},glow:k==="cathedralSpore"?.7:0});
  }}
  root.treeCount=trees.length;root.flowerCount=flowerCount;root.sporeCount=sporeCount;root.rockCount=rocks.length;return root;
 }
 return {trees,rocks,blocked,build};
})();
