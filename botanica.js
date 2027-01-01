/* AM-BOT03 — The Nocturnal Botanica. Original low-poly vegetation communities,
   restricted to the sheltered Nacrewood interior. No saved simulation state. */
window.AngelBotanica=(()=>{
 "use strict";
 const L=window.AngelLivingShore,TAU=Math.PI*2;
 const rand=n=>{let x=Math.sin(n*78.233+13.19)*43758.5453;return x-Math.floor(x);};
 const mix=(a,b,t)=>a+(b-a)*t,blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
 const leaf=[.065,.22,.24],jade=[.14,.40,.41],mint=[.39,.82,.68],butter=[.94,.84,.48],rose=[.92,.48,.66],orchid=[.65,.47,.88],ice=[.56,.83,.91],peach=[.95,.65,.50],indigo=[.18,.23,.40];
 const palettes=[{root:[.41,.16,.31],mid:rose,tip:[1,.76,.78],heart:butter},{root:[.22,.18,.42],mid:orchid,tip:[.80,.75,.98],heart:mint},{root:[.12,.36,.38],mid:mint,tip:[.83,.97,.78],heart:peach},{root:[.44,.26,.18],mid:peach,tip:[1,.90,.65],heart:rose},{root:[.15,.31,.48],mid:ice,tip:[.88,.94,.99],heart:butter}];
 const specimens=[];
 const trees=window.AngelNacrewood.palms.concat(window.AngelNacrewood.trailPalms);
 function valid(x,z,r=.35){const y=L.surface(x,z);return z>=123&&z<=214&&y!==null&&y>.12&&L.channelDistance(x,z)>r&&Math.abs(x-L.pathCenter(z))>1.68&&!trees.some(p=>Math.hypot(x-p.x,z-p.z)<.55);}
 function add(type,x,z,s,seed,y=null){
   const wet=type==="moonlily"||type==="reed"&&y!==null;
   if(!wet&&!valid(x,z,type==="lacefern"?.5:.18))return false;
   if(specimens.some(p=>Math.hypot(x-p.x,z-p.z)<(p.type==="lacefern"||type==="lacefern"?.54:.25)))return false;
   specimens.push({type,x,z,s,seed,y:y??L.surface(x,z),palette:Math.floor(rand(seed+10)*palettes.length),wet});return true;
 }
 // Deliberate groves, densest in the protected central valley.
 const groves=[
   [79,130,4,2,8],[89,133,4,3,8],[80,137,4,2,10],[88,147,3.5,4,13],[77,151,3,4,14],
   [85,156,4.5,5,16],[75,158,3,4,13],[89,165,4,3,14],[75,169,3,4,10],
   [80,174,4,6,12],[86,177,3,3,13],[79,184,3,3,10],[83,193,3,4,12],[88,202,3,4,10]
 ];
 let seed=100;
 for(const [x,z,rx,rz,n] of groves)for(let i=0;i<n;i++){
   const j=seed++,a=rand(j)*TAU,r=Math.sqrt(rand(j+1)),X=x+rx*r*Math.cos(a),Z=z+rz*r*Math.sin(a);
   const type=rand(j+2)<.25?"lacefern":rand(j+3)<.44?"bell":rand(j+4)<.66?"orchid":"fungus";
   add(type,X,Z,.62+rand(j+5)*.52,j);
 }
 // Close trail-edge pockets: broad foreground forms with a continuous walking lane.
 for(let z=129;z<204;z+=2.8)for(const sign of [-1,1]){
   const j=seed++,x=L.pathCenter(z)+sign*(2.0+rand(j)*1.6),Z=z+(rand(j+2)-.5)*1.1;
   add(j%3===0?"lacefern":j%2===0?"orchid":"bell",x,Z,.70+rand(j+3)*.43,j);
 }
 // Moisture-loving flora traces *inland* branches and pool edges. No addition
 // to the beach, and no floating pads within Fiji's crossing lane.
 for(const b of L.branches)for(let i=0;i<b.points.length-1;i++){
   const a=b.points[i],c=b.points[i+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
   for(let q=.16;q<.95;q+=Math.min(.85,1.75/len))for(const sign of [-1,1]){
     const j=seed++,X=mix(a[0],c[0],q)+nx*sign*(b.w+.35+rand(j)*.68),Z=mix(a[1],c[1],q)+nz*sign*(b.w+.35+rand(j)*.68);
     if(X<53||X>111||Math.abs(X-L.pathCenter(Z))<1.8||rand(j+9)<.35)continue;
     add(j%3===0?"orchid":j%3===1?"reed":"lacefern",X,Z,.62+rand(j+1)*.47,j);
   }
 }
 for(const p of L.pools){
   if(p.name==="Tidal pocket")continue;
   const n=p.name.includes("rain")?7:15;
   for(let i=0;i<n;i++){const j=seed++,a=i*TAU/n+.25*rand(j),x=p.x+p.rx*1.15*Math.cos(a),z=p.z+p.rz*1.12*Math.sin(a);add(j%2?"reed":"orchid",x,z,.60+rand(j+3)*.48,j);}
   if(!p.name.includes("rain"))for(let i=0;i<8;i++){const j=seed++,a=i*TAU/8+.22*rand(j),r=.49+.30*rand(j+1),x=p.x+p.rx*r*Math.cos(a),z=p.z+p.rz*r*Math.sin(a),h=L.surface(x,z);if(h!==null&&h<p.y-.07&&Math.abs(x-L.pathCenter(z))>1.8)add("moonlily",x,z,.72+rand(j+2)*.48,j,p.y+.055);}
 }
 // Small floaters clustered at the edges of the slow middle reaches.
 for(const c of L.channels)for(let z=130;z<Math.min(169,c.end-5);z+=3.2){
   const j=seed++,q=L.creekAt(c,z),side=j%2?1:-1,x=q.x+side*q.w*.52,h=L.surface(x,z);
   if(h!==null&&q.y-h>.08&&Math.abs(x-L.pathCenter(z))>2.2&&rand(j+3)>.30)add("moonlily",x,z,.53+rand(j+6)*.45,j,q.y+.048);
 }
 // Waterfall moisture community: fern crowns, flowers and filaments in seams.
 for(const b of L.branches.filter(b=>b.fall!==undefined)){
   const a=b.points[b.fall],c=b.points[b.fall+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
   for(let i=0;i<14;i++){const j=seed++,side=i%2?1:-1,q=(i>>1)-2,x=a[0]+nx*side*(b.w+.9+rand(j)*.9)+dx/len*q*.65,z=a[1]+nz*side*(b.w+.9+rand(j)*.9)+dz/len*q*.65;add(i%3===0?"lacefern":i%3===1?"reed":"bell",x,z,.8+rand(j+4)*.4,j);}
 }
 const mists=[
  {x:82,z:149,rx:6.8,rz:5.4,kind:"botanicaMist",color:[.44,.60,.65],height:.20},
  {x:79,z:165,rx:6.6,rz:5.2,kind:"botanicaMist",color:[.50,.47,.69],height:.18},
  {x:88,z:177,rx:5.4,rz:4.1,kind:"botanicaDrift",color:[.60,.51,.66],height:.38},
  {x:78,z:191,rx:3.6,rz:4.3,kind:"botanicaMist",color:[.52,.66,.65],height:.19},
  {x:60,z:142,rx:3.1,rz:2.4,kind:"botanicaSpray",color:[.65,.83,.80],height:.32},
  {x:107.5,z:141.2,rx:3.1,rz:2.3,kind:"botanicaSpray",color:[.72,.73,.88],height:.28},
  {x:103.5,z:153,rx:4.0,rz:3.3,kind:"botanicaDrift",color:[.65,.51,.67],height:.35}
 ];
 function build(G,parent){
   const root=G.group(parent);root.dynamic=true;root.botanica=true;root.coastGround=3.1;
   const tiles=new Map();
   function tile(x,z){let k=Math.floor(x/10)+","+Math.floor(z/10);if(!tiles.has(k))tiles.set(k,{});return tiles.get(k);}
   function tri(t,key,a,b,c,ca,cb=ca,cc=ca){if(!t[key])t[key]={p:[],c:[]};t[key].p.push(a,b,c);t[key].c.push(ca,cb,cc);}
   function quad(t,key,a,b,c,d,ca,cb=ca,cc=ca,cd=ca){tri(t,key,a,d,c,ca,cd,cc);tri(t,key,a,c,b,ca,cc,cb);}
   const leafK="botanicaLeaf",petalK="botanicaPetal";
   function stem(t,A,B,r,col){const n=5;for(let j=0;j<n;j++){const a=j*TAU/n,b=(j+1)*TAU/n,pt=(v,k,ang)=>[v[0]+r*k*Math.cos(ang),v[1],v[2]+r*k*Math.sin(ang)];quad(t,leafK,pt(A,1,a),pt(A,1,b),pt(B,.48,b),pt(B,.48,a),col,col,jade,jade);}}
   function blade(t,A,a,length,height,width,c0,c1){
     const dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx;
     const B=[A[0]+dx*length*.48,A[1]+height*.78,A[2]+dz*length*.48],C=[A[0]+dx*length,A[1]+height,A[2]+dz*length],P=[B[0]+nx*width,B[1]-.06*height,B[2]+nz*width],Q=[B[0]-nx*width,B[1]-.06*height,B[2]-nz*width],ridge=[B[0],B[1]+.04,B[2]];
     tri(t,leafK,A,P,ridge,c0,c1,c1);tri(t,leafK,A,ridge,Q,c0,c1,c1);tri(t,leafK,ridge,P,C,c1,c0,c1);tri(t,leafK,ridge,C,Q,c1,c1,c0);
   }
   function bloom(t,O,r,pal,seed,bell=false){
     const n=bell?6:5,a0=rand(seed)*TAU;
     for(let i=0;i<n;i++){
       const a=a0+i*TAU/n,dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx;
       const center=[O[0]+dx*r*.42,O[1]+r*(bell?.13:.24),O[2]+dz*r*.42],
         left=[O[0]+dx*r*.65+nx*r*.36,O[1]+r*(bell?-.14:.04),O[2]+dz*r*.65+nz*r*.36],
         right=[O[0]+dx*r*.65-nx*r*.36,O[1]+r*(bell?-.14:.04),O[2]+dz*r*.65-nz*r*.36],
         tip=[O[0]+dx*r*(bell?.93:1.11),O[1]+r*(bell?-.66:.11),O[2]+dz*r*(bell?.93:1.11)];
       tri(t,petalK,O,left,center,pal.root,pal.mid,pal.mid);tri(t,petalK,O,center,right,pal.root,pal.mid,pal.mid);tri(t,petalK,center,left,tip,pal.mid,pal.mid,pal.tip);tri(t,petalK,center,tip,right,pal.mid,pal.tip,pal.mid);
     }
     // Contrasting golden or mint eye, not a uniformly white flower.
     const y=O[1]+r*.10,H=[O[0],y+r*.16,O[2]],r0=r*.19;
     for(let i=0;i<6;i++){const a=i*TAU/6,b=(i+1)*TAU/6;tri(t,petalK,H,[O[0]+Math.cos(b)*r0,y,O[2]+Math.sin(b)*r0],[O[0]+Math.cos(a)*r0,y,O[2]+Math.sin(a)*r0],pal.heart,pal.root,pal.mid);}
   }
   function lacefern(t,p,A){
     const {s,seed}=p;
     for(let j=0;j<6;j++){
       const a=j*TAU/6+rand(seed)*TAU,dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx,len=s*(.66+.29*rand(seed+j)),h=s*(.45+.21*rand(seed+j+5)),curve=q=>[A[0]+dx*len*q,A[1]+h*Math.sin(q*2.35),A[2]+dz*len*q];
       for(let i=0;i<5;i++){
         const u=i/5,v=(i+1)/5,P=curve(u),Q=curve(v),M=curve((u+v)/2),w=s*.27*Math.sin(Math.PI*(u+.11))*(1-.37*u);
         tri(t,leafK,P,[P[0]+nx*.019,P[1],P[2]+nz*.019],Q,jade,jade,mint);
         for(const k of [-1,1]){const tip=[M[0]+nx*k*w+dx*len*.095,M[1]-.06*s,M[2]+nz*k*w+dz*len*.095],mid=[mix(P[0],tip[0],.53),mix(P[1],tip[1],.53)+.075*s,mix(P[2],tip[2],.53)];const hue=p.palette===1?blend(mint,orchid,.45):p.palette===3?blend(mint,butter,.36):mint;
           tri(t,leafK,P,tip,mid,leaf,hue,jade);tri(t,leafK,mid,tip,Q,jade,hue,jade);}
       }
       const tip=curve(1),P=curve(.88);tri(t,leafK,P,[tip[0]+nx*.055,tip[1]+.04,tip[2]+nz*.055],tip,jade,mint,p.palette===1?orchid:mint);
     }
   }
   for(const p of specimens){const {x,z,s,seed,type,y}=p,t=tile(x,z),A=[x,y+.017,z],pal=palettes[p.palette];
     if(type!=="lacefern"&&rand(seed+91)>.46)G.light?.(root,x,y+s*.55,z,pal.tip,Math.max(1.6,s*2.0),.48);
     if(type==="lacefern"){lacefern(t,p,A);continue;}
     if(type==="moonlily"){
       const r=s*.29,n=10,a0=rand(seed)*TAU,B=[x,y+.025,z],edge=blend(jade,pal.mid,.57);
       for(let j=0;j<n-1;j++){const a=a0+j*TAU/n,b=a0+(j+1)*TAU/n,pt=(ang)=>[x+Math.cos(ang)*r*(1+.10*Math.sin(ang*3)),y+.036,z+Math.sin(ang)*r];tri(t,leafK,B,pt(b),pt(a),leaf,edge,edge);}
       if(rand(seed+8)>.32){const O=[x,y+s*.14,z];stem(t,B,O,.014,pal.root);bloom(t,O,s*.20,pal,seed,false);}continue;
     }
     if(type==="fungus"){
       for(let i=0;i<3;i++){const a=rand(seed+i)*TAU,r=.14+rand(seed+i+4)*.19,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,y0=L.surface(X,Z)??y,H=s*(.23+rand(seed+i+7)*.37),R=s*(.14+rand(seed+i+1)*.13),O=[X,y0+H,Z];stem(t,[X,y0,Z],O,s*.032,pal.root);
         const tip=[X,y0+H+R*.44,Z],n=7;
         for(let j=0;j<n;j++){const a=j*TAU/n,b=(j+1)*TAU/n,pt=(ang,rad,k)=>[X+Math.cos(ang)*rad,y0+H+k,Z+Math.sin(ang)*rad];const P=pt(a,R,0),Q=pt(b,R,0);tri(t,petalK,tip,Q,P,pal.tip,pal.mid,pal.mid);tri(t,petalK,O,P,Q,pal.root,pal.heart,pal.heart);}
       }continue;
     }
     // Fern-like ribbon leaves with different silhouettes for reeds and blooms.
     const n=type==="reed"?7:4;
     for(let i=0;i<n;i++){const a=i*TAU/n+rand(seed)*TAU;blade(t,A,a,s*(type==="reed"?.25+.16*rand(seed+i):.35+.19*rand(seed+i)),s*(type==="reed"?.72+.42*rand(seed+i+2):.25+.21*rand(seed+i+1)),s*(type==="reed"?.067:.115),leaf,blend(mint,pal.mid,type==="reed"?.53:.32));}
     if(type==="reed"){
       for(let i=0;i<2;i++){const a=seed+i*4.2,tip=[x+Math.cos(a)*s*.23,y+s*(1.02+.1*i),z+Math.sin(a)*s*.23];stem(t,A,tip,.014,pal.root);
         const r=.043*s;for(let k=0;k<4;k++){let a=k*TAU/4,b=(k+1)*TAU/4;tri(t,petalK,[tip[0],tip[1]+r*2.4,tip[2]],[tip[0]+Math.cos(b)*r,tip[1],tip[2]+Math.sin(b)*r],[tip[0]+Math.cos(a)*r,tip[1],tip[2]+Math.sin(a)*r],pal.tip,pal.mid,pal.heart);}
       }continue;
     }
     // Two independent asymmetric stems: prismbells dip; orchids reach upward.
     for(let i=0;i<2;i++){const a=rand(seed+i+9)*TAU,d=s*(.16+i*.12),O=[x+Math.cos(a)*d,y+s*(.48+i*.22),z+Math.sin(a)*d],B=[mix(x,O[0],.36),mix(y,O[1],.61),mix(z,O[2],.36)],R=s*(type==="bell"?.20:.24);stem(t,A,B,.016*s,pal.root);stem(t,B,O,.012*s,jade);bloom(t,O,R,pal,seed+i,type==="bell");}
   }
   for(const [key,t] of tiles){const g=G.group(root);g.dynamic=true;g.coastGround=3.1;for(const [k,v] of Object.entries(t))G.tri(g,v.p,"#98a9a6",{texture:k,vertexColors:v.c,worldUV:{s:.7}});}
   // Low-overdraw mist: tapered, locally positioned sheets suspended above
   // the actual bed, each with a smoothly interpolated zero-density perimeter.
   for(const [i,m] of mists.entries()){
     const y=(L.waterAt(m.x,m.z)??L.surface(m.x,m.z)??0),g=G.group(root,m.x,y,m.z);g.dynamic=true;g.opacity=.999;g.coastGround=3.2;
     const pts=[],colors=[],n=24,edge=[0,0,0],core=m.color;
     function fan(layer,tilt){
       const center=[0,m.height+layer*.17,0];for(let j=0;j<n;j++){const a=j*TAU/n,b=(j+1)*TAU/n,point=(ang,r)=>{const X=Math.cos(ang)*m.rx*r,Z=Math.sin(ang)*m.rz*r,h=(L.surface(m.x+X,m.z+Z)??y)-y;return [X,Math.max(.06,h*.55)+m.height+layer*.16+tilt*Math.sin(ang)*r,Z];};const A=point(a,.54),B=point(b,.54),C=point(a,1),D=point(b,1);pts.push(center,B,A,A,B,D,A,D,C);colors.push(core,core.map(v=>v*.61),core.map(v=>v*.61),core.map(v=>v*.61),core.map(v=>v*.61),edge,core.map(v=>v*.61),edge,edge);}
     }
     fan(0,.065);if(m.kind!=="botanicaDrift")fan(1,-.08);
     G.tri(g,pts,"#ffffff",{texture:m.kind,vertexColors:colors});
   }
   // Small polygon spores in spatial groups, with coherent GPU drift. No
   // particle textures, no per-frame allocations, no emissions near the shore.
   const sporeTiles=new Map();let spores=0;
   for(const m of mists){const n=m.kind==="botanicaSpray"?15:26;for(let i=0;i<n;i++){const j=seed+i*97+Math.round(m.x*97),a=rand(j)*TAU,r=Math.sqrt(rand(j+1)),x=Math.round((m.x+m.rx*.87*r*Math.cos(a))*2)/2,z=Math.round((m.z+m.rz*.87*r*Math.sin(a))*2)/2,h=L.surface(x,z);if(h===null)continue;const y=Math.round((h+.38+rand(j+5)*1.55)*2)/2,key=Math.floor(x/8)+","+Math.floor(z/8);if(!sporeTiles.has(key))sporeTiles.set(key,{p:[],c:[]});const t=sporeTiles.get(key),rad=.018+rand(j+7)*.025,pal=palettes[Math.floor(rand(j+8)*5)],color=pal.tip,A=[x,y+rad,z],B=[x,y-rad,z],U=[x+rad,y,z],V=[x,y,z+rad],W=[x-rad,y,z],Q=[x,y,z-rad];for(const tri of [[A,U,V],[A,V,W],[A,W,Q],[A,Q,U],[B,V,U],[B,W,V],[B,Q,W],[B,U,Q]]){t.p.push(...tri);t.c.push(color,color,color);}spores++;}}
   for(const t of sporeTiles.values()){const g=G.group(root);g.dynamic=true;g.opacity=.999;g.coastGround=3.3;G.tri(g,t.p,"#ffffff",{texture:"botanicaSpore",vertexColors:t.c,glow:.7});}
   root.specimenCount=specimens.length;root.sporeCount=spores;return root;
 }
 return {specimens,mists,build};
})();
