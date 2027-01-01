/* AM-BOT01. Southern-only vegetation and climbable seam rocks.
   Static spatial batches, deterministic distribution, no external assets. */
window.AngelNacrewood=(()=>{
 "use strict";
 const L=window.AngelLivingShore,TAU=Math.PI*2;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 const rand=n=>{let v=Math.sin(n*127.1+19.9)*43758.5453;return v-Math.floor(v);};
 const blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
 const baseHeight=(x,z)=>window.AngelGulf?.contains(x,z)?0:L.surface(x,z)??-1.45;
 // The central isthmus remains open. Both seam flanks become stepped, overlapping
 // rock gardens, with offshore specimens sharing the same mineral language.
 const specs=[
  [57.2,100.7,3.8,2.7,.94,0],[61.6,104.2,4.0,3.1,1.65,1],[65.3,107.7,3.9,3.0,2.13,2],
  [57.6,106.6,3.8,3.0,.80,3],[53.5,104.7,3.5,2.5,.28,4],[50.3,101.9,2.1,2.0,-.12,5],
  [99.7,100.9,3.6,2.7,.88,6],[101.2,105.1,3.9,3.0,1.69,7],[97.6,109.1,3.4,3.0,2.0,8],
  [106.3,105.0,3.4,2.6,.36,9],[109.5,102.3,2.4,1.9,-.25,10]
 ];
 const rocks=specs.map(([x,z,rx,rz,high,seed])=>{
  const N=8,dy=Array.from({length:N},(_,i)=>.11*(rand(i+seed*19)-.5));
  const rings=[1,.70,.32].map((rad,j)=>Array.from({length:N},(_,i)=>{
    const a=i*TAU/N+.19*seed,f=1+.13*(rand(seed*43+i)-.5),xx=x+Math.cos(a)*rx*rad*f,zz=z+Math.sin(a)*rz*rad*f,b=baseHeight(xx,zz);
    let y=j===0?b-.045:j===1?mix(b,high,.60)+dy[i]:high+dy[i];
    return [xx,y,zz];
  }));
  const pts=[],cols=[],triangles=[],rockDark=[.17,.19,.24],rockMid=[.31,.30,.39],opal=[.51,.55,.62];
  function face(a,b,c,j,i){triangles.push([a,b,c]);pts.push(a,b,c);const q=rand(seed*83+j*11+i),base=blend(rockDark,rockMid,.57+q*.36),lift=j===2?.38:j===1?.18:0;for(let k=0;k<3;k++)cols.push(blend(base,opal,lift*(.25+.75*rand(i*7+k+seed))));}
  for(let j=0;j<2;j++)for(let i=0;i<N;i++){let k=(i+1)%N;const a=rings[j][i],b=rings[j][k],c=rings[j+1][k],d=rings[j+1][i];face(a,d,c,j,i);face(a,c,b,j,i+N);}
  const top=[x,high+.045,z];for(let i=0;i<N;i++)face(top,rings[2][(i+1)%N],rings[2][i],2,i);
  return {x,z,rx,rz,high,rings,pts,cols,triangles};
 });
 function triangleY(x,z,a,b,c){const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-8)return null;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,w=1-u-v;return Math.min(u,v,w)>=-1e-6?u*a[1]+v*b[1]+w*c[1]:null;}
 function rockHeight(x,z){if(z<97||z>114||x<47||x>114)return null;let h=null;for(const r of rocks){if(Math.abs(x-r.x)>r.rx*1.15||Math.abs(z-r.z)>r.rz*1.15)continue;for(const q of r.triangles){const y=triangleY(x,z,...q);if(y!==null)h=h===null?y:Math.max(h,y);}}return h;}
 // Deterministic, carefully spaced woodland canopy. Leave the full intertidal
 // beach, the grassy valley/path (including older save coordinates), and
 // a quiet clearing in the lower woodland open.
 const palms=[],understory=[],fernPatches=[];
 function valid(x,z,margin=5){return z>=118&&z<=228&&(L.surface(x,z)??-2)>.33&&Math.abs(x-L.pathCenter(z))>margin&&Math.abs(x-80)>3.5&&!(Math.hypot(x-92,z-194)<8)&&L.channelDistance(x,z)>.9;}
 let seed=0;
 for(let z=123;z<229;z+=7.9)for(let x=42;x<132;x+=7.8){
   const i=seed++,X=x+(rand(i*7+1)-.5)*4.2,Z=z+(rand(i*7+2)-.5)*4;
   if(!valid(X,Z,6.2)||rand(i*7+3)<.12)continue;
   if(palms.some(p=>Math.hypot(X-p.x,Z-p.z)<4.2))continue;
   palms.push({x:X,z:Z,h:4.5+rand(i*7+4)*4.5,w:2.5+rand(i*7+5)*1.6,seed:i,kind:i%3===0?"orchid":"tidal"});
 }
 for(let z=120;z<232;z+=5.4)for(let x=39;x<135;x+=5.9){
   const i=seed++,X=x+(rand(i*3)-.5)*3.7,Z=z+(rand(i*3+1)-.5)*3.0;
   if(!valid(X,Z,2.9)||palms.some(p=>Math.hypot(X-p.x,Z-p.z)<1.7))continue;
   if(rand(i*3+2)<.38)understory.push({x:X,z:Z,seed:i,h:1.3+rand(i+5)*1.9});
   else if(rand(i+9)<.60)fernPatches.push({x:X,z:Z,seed:i,h:.55+rand(i+17)*.65});
 }
 for(let z=130;z<222;z+=9.2)for(const sign of [-1,1]){const i=seed++,x=L.pathCenter(z)+sign*(4.0+rand(i)*1.9),Z=z+rand(i+1)*2;if(valid(x,Z,2.9)&&!fernPatches.some(p=>Math.hypot(x-p.x,Z-p.z)<1.4))fernPatches.push({x,z:Z,seed:i,h:.72+rand(i+2)*.48});}
 // Fill the sheltered middle with a second canopy without sealing the path.
 for(let z=134;z<=169;z+=6.5)for(const sign of [-1,1]){
   const i=seed++,x=L.pathCenter(z)+sign*(13.8+rand(i)*5.5),Z=z+(rand(i+2)-.5)*3;
   if(valid(x,Z,7)&&!palms.some(p=>Math.hypot(x-p.x,Z-p.z)<3.9))palms.push({x,z:Z,h:5.0+rand(i+6)*3.2,w:3.1+rand(i+4)*.8,seed:i,kind:i%2?"orchid":"tidal"});
 }
 let added=0;
 for(let z=131;z<=198&&added<13;z+=4.5)for(const sign of [-1,1]){
   const i=seed++,X=L.pathCenter(z)+sign*(6.8+rand(i)*15.0),Z=z+(rand(i+40)-.5)*2.2;
   if(added<13&&valid(X,Z,6.2)&&!palms.some(p=>Math.hypot(X-p.x,Z-p.z)<3.5)){palms.push({x:X,z:Z,h:4.8+rand(i+6)*2.8,w:3.0+rand(i+4)*1.2,seed:i,kind:i%2?"orchid":"tidal"});added++;}
 }
 for(let z=132;z<195;z+=4.3){const i=seed++,x=L.pathCenter(z)+(i%2===0?1:-1)*(3.4+rand(i)*1.8);if(valid(x,z,2.9)&&!fernPatches.some(p=>Math.hypot(x-p.x,z-p.z)<1.3))fernPatches.push({x,z,seed:i,h:.8+rand(i+17)*.50});}
 const trailPalms=[],trailFerns=[];
 for(let z=122;z<224;z+=4.4)for(const sign of [-1,1]){
   const i=seed++,x=L.pathCenter(z)+sign*(2.75+rand(i)*1.7),Z=z+(rand(i+3)-.5)*1.75,h=L.surface(x,Z);
   if(h!==null&&h>.10&&L.channelDistance(x,Z)>.7&&!palms.some(p=>Math.hypot(x-p.x,Z-p.z)<2.4)&&!trailPalms.some(p=>Math.hypot(x-p.x,Z-p.z)<3.05))trailPalms.push({x,z:Z,h:3.5+rand(i+8)*2.8,w:2.25+rand(i+16)*1.0,seed:i,kind:i%3?"tidal":"orchid"});
 }
 for(let z=120;z<228;z+=2.05)for(const sign of [-1,1]){
   const i=seed++,x=L.pathCenter(z)+sign*(1.75+rand(i)*1.1),Z=z+(rand(i+1)-.5)*1.15,h=L.surface(x,Z);
   if(h!==null&&h>-.5&&L.channelDistance(x,Z)>.23&&!trailPalms.some(p=>Math.hypot(x-p.x,Z-p.z)<.55))trailFerns.push({x,z:Z,h:.45+rand(i+6)*.67,seed:i});
 }
 const allPalms=palms.concat(trailPalms);const blocked=(x,z)=>z>115&&allPalms.some(p=>Math.hypot(x-p.x,z-p.z)<.26+.045*p.h);
 function build(G,parent){
   const root=G.group(parent);root.dynamic=true;root.nacrewood=true;
   const rock=G.group(root);rock.dynamic=true;rock.coastGround=3;
   const rp=[],rc=[];for(const r of rocks){rp.push(...r.pts);rc.push(...r.cols);}
   G.tri(rock,rp,"#777685",{texture:"nacreStone",vertexColors:rc,worldUV:{s:.7}});
   const tiles=new Map();
   function T(x,z){const k=Math.floor(x/18)+","+Math.floor(z/18);if(!tiles.has(k))tiles.set(k,{p:[],c:[],b:[],bc:[]});return tiles.get(k);}
   const teal=[.15,.35,.33],orchid=[.30,.24,.40],mint=[.43,.81,.70],lilac=[.78,.57,.86],berry=[.56,.37,.53],bark=[.25,.19,.27],rib=[.36,.29,.39];
   const tri=(t,a,b,c,ca,cb=ca,cc=ca,wood=false)=>{(wood?t.b:t.p).push(a,b,c);(wood?t.bc:t.c).push(ca,cb,cc);};
   function stem(t,curve,rad,seed,sides=6,n=5){for(let j=0;j<n;j++){const a=curve(j/n),b=curve((j+1)/n),r=rad*(1-.50*j/n),q=rad*(1-.50*(j+1)/n);for(let i=0;i<sides;i++){const ang=i*TAU/sides,v=(i+1)*TAU/sides,pt=(c,s,a)=>[c[0]+s*Math.cos(a),c[1],c[2]+s*Math.sin(a)],A=pt(a,r,ang),B=pt(a,r,v),C=pt(b,q,v),D=pt(b,q,ang),col=blend(bark,rib,.25+.65*rand(i+seed));tri(t,A,B,C,col,col,col,true);tri(t,A,C,D,col,col,col,true);}}}
   function frond(t,origin,a,length,lift,drop,width,seed,dark,tip,pairs=6){
     const dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx;
     const curve=q=>[origin[0]+dx*length*q,origin[1]+lift*Math.sin(Math.PI*q*.89)-drop*q*q,origin[2]+dz*length*q];
     // Tapering central rib, individual folded leaflets. Broad silhouette from
     // afar, visible leaf structure when Fiji walks underneath.
     for(let j=0;j<pairs;j++){
       const u=j/pairs,v=(j+1)/pairs,A=curve(u),B=curve(v),w=width*Math.pow(Math.sin(Math.PI*(u+.10)/1.12),.75)*(1-.28*u),mid=curve((u+v)/2),bright=smooth(.25,1,u);
       const shade=blend(dark,tip,.14+.52*bright),edge=blend(dark,tip,.26+.62*bright);
       tri(t,A,[A[0]+nx*.036,A[1],A[2]+nz*.036],B,shade,shade,edge);
       for(const sign of [-1,1]){
         const P=[mid[0]+nx*w*sign+dx*length*.073,mid[1]-.12*w,mid[2]+nz*w*sign+dz*length*.073];
         const Q=[mid[0]+nx*w*.46*sign-dx*length*.099,mid[1]-.035*w,mid[2]+nz*w*.46*sign-dz*length*.099];
         const M=[mix(mid[0],P[0],.53),mix(mid[1],P[1],.53)+.12*w,mix(mid[2],P[2],.53)];
         // Color is carried by the geometry; only leaf ends become luminous.
         tri(t,A,Q,M,dark,shade,shade);tri(t,Q,P,M,shade,edge,shade);tri(t,M,P,B,shade,edge,dark);
       }
     }
     const A=curve(.90),B=curve(1),M=curve(.96);tri(t,A,[M[0]+nx*width*.10,M[1],M[2]+nz*width*.10],B,dark,tip,tip);
   }
   for(const p of [...palms,...trailPalms,...(window.AngelLastShore?.palms??[])]){const {x,z,h,w,seed:i,kind}=p,y=baseHeight(x,z),t=T(x,z),a=rand(i+50)*TAU,bend=.38+.48*rand(i+51),curve=q=>[x+Math.cos(a)*bend*q*q,y+h*q,z+Math.sin(a)*bend*q*q];stem(t,curve,.18+.019*h,i,6,6);const top=curve(1);
     const dark=kind==="orchid"?orchid:teal,tip=kind==="orchid"?lilac:mint;
     if(trailPalms.includes(p))G.light?.(root,top[0],top[1]-.45,top[2],tip,Math.max(4,h*.92),.52);
     let leaves=trailPalms.includes(p)?5:7;for(let j=0;j<leaves;j++){let dir=j*TAU/leaves+a+.12*rand(i*11+j),len=w*(.78+.35*rand(i*17+j));frond(t,top,dir,len,.48+.28*rand(i+j),1.25+.54*rand(i*8+j),.50+.22*rand(i+j+5),i+j,dark,tip,p.h<6.0?4:5);}
     // The young leaves in a raised inner crown.
     for(let j=0;j<(trailPalms.includes(p)?1:2);j++)frond(t,top,a+j*TAU/2,w*.62,1.12,.24,.32,i+j,blend(dark,berry,.24),tip,4);
   }
   for(const p of understory){const {x,z,h,seed:i}=p,t=T(x,z),y=baseHeight(x,z),a=rand(i)*TAU,curve=q=>[x+.17*q*q,y+q*h,z-.12*q*q];if(i%3===0)G.light?.(root,x,y+h*.75,z,i%2?lilac:mint,2.8,.45);stem(t,curve,.055+.026*h,i,5,3);const top=curve(1);for(let j=0;j<6;j++)frond(t,top,a+j*TAU/6,h*.64,.35,.45,.38,i+j,j%2?orchid:teal,j%2?lilac:mint,4);}
   for(const p of [...fernPatches,...trailFerns,...(window.AngelLastShore?.ferns??[])]){const {x,z,h,seed:i}=p,t=T(x,z),y=baseHeight(x,z),a=rand(i)*TAU;for(let j=0;j<5;j++)frond(t,[x,y+.055,z],a+j*TAU/5,h*1.10,h*.48,h*.13,h*.25,i+j,teal,j%3?mint:lilac,4);}
   for(const [key,t] of tiles){const n=G.group(root);n.dynamic=true;n.coastGround=3.1;if(t.b.length)G.tri(n,t.b,"#68566a",{vertexColors:t.bc});if(t.p.length)G.tri(n,t.p,"#80a59b",{texture:"nacreBotanic",vertexColors:t.c,worldUV:{s:.5}});}
   return root;
 }
 // Static spatial batches: streamed water strip geometry, cut terrain,
 // nacre shingle, and three styles of stream-edge plants.
 function tributaries(G,parent){
   const root=G.group(parent);root.dynamic=true;root.tributaries=true;root.coastGround=3.1;
   const waterColor=[.21,.53,.58],rim=[.30,.73,.67],deep=[.14,.32,.41],rose=[.48,.37,.55];
   const groups=new Map();
   function tile(z){const k=Math.floor(z/10);if(!groups.has(k))groups.set(k,{w:[],wc:[],m:[],mc:[],s:[],sc:[],p:[],pc:[]});return groups.get(k);}
   const emit=(q,key,a,b,c,ca,cb=ca,cc=ca)=>{q[key].push(a,b,c);q[key+"c"].push(ca,cb,cc);};
   function width(c,q,z,side){
     let lo=0,hi=q.w*1.7;for(let i=0;i<9;i++){const m=(lo+hi)/2;if((L.surface(q.x+side*m,z)??-2)<q.y+.014)lo=m;else hi=m;}
     return Math.max(.04,lo+.02);
   }
   function section(c,z){
     const q=L.creekAt(c,z);if(!q)return null;
     const y=q.y+.018,w1=width(c,q,z,-1),w2=width(c,q,z,1);
     return {q,verts:[[-w1,0],[0,0],[w2,0]].map(([x])=>[q.x+x,y,z])};
   }
   for(const c of L.channels){
     for(let z=c.start;z<c.end-.4;z+=.5){
       const a=section(c,z),b=section(c,z+.5),t=tile(z);if(!a||!b)continue;
       if((L.surface(a.q.x,z)??-1)<a.q.y+.02&&(L.surface(b.q.x,z+.5)??-1)<b.q.y+.02){
         const col=[rim,deep,rim],key=Math.min(a.q.y,b.q.y)<-.52?"m":"w";
         for(let j=0;j<2;j++){emit(t,key,a.verts[j],b.verts[j],b.verts[j+1],col[j],col[j],col[j+1]);emit(t,key,a.verts[j],b.verts[j+1],a.verts[j+1],col[j],col[j+1],col[j+1]);}
       }
     }
     for(let z=c.start+3;z<c.end-2;z+=1.5)for(const sign of [-1,1]){
       const q=L.creekAt(c,z),i=Math.round(z*31)+sign*9+(c.name==="East"?1109:0),t=tile(z);
       if(rand(i+37)<.19)continue;const x=q.x+sign*(q.w+.12+rand(i)*1.12),Z=z+(rand(i+3)-.5)*1.39,y=L.surface(x,Z);
       if(y===null||y<-1.02)continue;
       // Five-to-seven sided, flattened polished stones; no solid collision for
       // small gravel that won't obstruct a wading player.
       const r=.08+Math.pow(rand(i+2),1.4)*.40,h=.06+rand(i+4)*.24,center=[x,y+h,Z],N=6,a=rand(i+11)*TAU,col=blend([.21,.24,.29],sign>0?rose:[.39,.57,.57],.4+.6*rand(i+8));
       for(let k=0;k<N;k++){let u=a+k*TAU/N,v=a+(k+1)*TAU/N;const P=[x+Math.cos(u)*r,(L.surface(x+Math.cos(u)*r,Z+Math.sin(u)*r*.8)??y)+.01,Z+Math.sin(u)*r*.8],Q=[x+Math.cos(v)*r,(L.surface(x+Math.cos(v)*r,Z+Math.sin(v)*r*.8)??y)+.01,Z+Math.sin(v)*r*.8];emit(t,"s",center,Q,P,blend(col,[.62,.68,.72],.37),col,col);}
       if(rand(i+1)>.53)continue;
       const px=x+sign*.55,py=L.surface(px,Z);if(py===null||py<-.9)continue;
       const tall=.30+rand(i+6)*.55;
       // Folded ribbon reeds, miniature opaline lance leaves, luminous tips.
       for(let j=0;j<5;j++){const d=j*TAU/5+rand(i)*TAU,dx=Math.cos(d),dz=Math.sin(d),w=.05+.035*rand(i+j),h=tall*(.72+.26*rand(i+j*9)),r=.16+.20*rand(i+j+71);
         const A=[px,py+.015,Z],B=[px+dx*r*.44,py+h*.65,Z+dz*r*.44],C=[px+dx*r,py+h,Z+dz*r],P=[B[0]-dz*w,B[1]-.045,B[2]+dx*w],Q=[B[0]+dz*w,B[1]+.025,B[2]-dx*w],base=[.14,.32,.31],tip=j%3===0?[.76,.51,.83]:[.42,.82,.72];
         emit(t,"p",A,P,B,base,base,tip);emit(t,"p",A,B,Q,base,tip,base);emit(t,"p",B,P,C,tip,base,tip);emit(t,"p",B,C,Q,tip,tip,base);
       }
     }
   }
   for(const [c,zz] of [[L.channels[0],114.5],[L.channels[0],118],[L.channels[1],115],[L.channels[1],120.5]]){
      const q=L.creekAt(c,zz),t=tile(zz);
      for(const sign of [-1,1])for(let k=0;k<3;k++){
        const i=zz*81+sign*7+k*17,x=q.x+sign*(q.w+.32+k*.29),z=zz+(k-1)*.79,y=L.surface(x,z)??q.y;
        const r=.36+rand(i)*.42,h=.19+rand(i+1)*.27,cen=[x,y+h,z],base=[.20,.22,.29],tip=blend([.34,.48,.51],[.50,.36,.55],rand(i+3));
        for(let j=0;j<6;j++){const a=j*TAU/6,b=(j+1)*TAU/6,pt=v=>[x+Math.cos(v)*r,(L.surface(x+Math.cos(v)*r,z+Math.sin(v)*r)??y)+.006,z+Math.sin(v)*r];emit(t,"s",cen,pt(b),pt(a),tip,base,base);}
      }
   }
   // Tidal fans: little scalloped deposits + short salt reeds mark a genuine outlet,
   // instead of leaving a bare geometric seam. All footprints follow the real bed.
   for(const c of L.channels)for(let z=c.start+1.5;z<c.start+7;z+=.9){
     const q=L.creekAt(c,z),t=tile(z);
     for(const sign of [-1,1])for(let j=0;j<3;j++){
       const id=z*137+sign*21+j*59,x=q.x+sign*(q.w*.71+j*.47+.28*rand(id)),Z=z+(rand(id+1)-.5)*.69,y=L.surface(x,Z);
       if(y===null||y<q.y+.02||y>q.y+.6||Math.abs(x-L.pathCenter(Z))<3.4)continue;
       const radius=.18+.38*rand(id+3),top=[x,y+.08+.22*rand(id+4),Z],col=blend([.14,.17,.23],[.38,.44,.48],rand(id+9)*.7);
       for(let k=0;k<7;k++){const a=k*TAU/7,b=(k+1)*TAU/7,pt=d=>{const X=x+Math.cos(d)*radius,Y=Z+Math.sin(d)*radius*.68;return [X,(L.surface(X,Y)??y)+.008,Y];};emit(t,"s",top,pt(b),pt(a),blend(col,[.48,.61,.58],.21),col,col);}
       if(j!==1||rand(id+5)<.33)continue;
       for(let k=0;k<4;k++){const d=k*TAU/4+rand(id)*TAU,h=.26+.32*rand(id+k),A=[x,y,Z],B=[x+Math.cos(d)*.1,y+h*.5,Z+Math.sin(d)*.1],C=[x+Math.cos(d)*.24,y+h,Z+Math.sin(d)*.24],w=.055,P=[B[0]-Math.sin(d)*w,B[1],B[2]+Math.cos(d)*w],Q=[B[0]+Math.sin(d)*w,B[1],B[2]-Math.cos(d)*w],base=[.08,.20,.24],tip=k%2?[.56,.73,.74]:[.62,.50,.74];emit(t,"p",A,P,B,base,base,tip);emit(t,"p",B,P,C,tip,base,tip);emit(t,"p",A,B,Q,base,tip,base);emit(t,"p",B,C,Q,tip,tip,base);}
     }
   }
   // Nacre fragments along the footpath, away from the middle of the trail.
   for(let z=120;z<229;z+=1.7){const i=Math.round(z*19),t=tile(z),x=L.pathCenter(z)+(i%2?1:-1)*(1.5+rand(i)*.65),y=L.surface(x,z);if(y===null||y<-.8)continue;const r=.07+rand(i+2)*.11,col=blend([.25,.25,.33],[.46,.61,.61],rand(i+3));emit(t,"s",[x,y+.08,z],[x-r,y+.02,z-r],[x+r,y+.015,z-r],col);emit(t,"s",[x,y+.08,z],[x+r,y+.015,z-r],[x+r*.4,y+.02,z+r],col);emit(t,"s",[x,y+.08,z],[x+r*.4,y+.02,z+r],[x-r,y+.02,z-r],col);}
   for(const t of groups.values()){const g=G.group(root);g.dynamic=true;g.coastGround=3.1;if(t.w.length)G.tri(g,t.w,"#439f9b",{texture:"creekWater",vertexColors:t.wc,worldUV:{s:.5}});if(t.m.length){const n=G.group(g);n.dynamic=true;n.opacity=.999;n.coastGround=3.1;G.tri(n,t.m,"#439f9b",{texture:"creekMouth",vertexColors:t.mc,worldUV:{s:.5}});}if(t.s.length)G.tri(g,t.s,"#797986",{texture:"creekStone",vertexColors:t.sc,worldUV:{s:.7}});if(t.p.length)G.tri(g,t.p,"#7bafac",{texture:"nacreBotanic",vertexColors:t.pc});}
   return root;
 }
 // GEO04: hand-placed irregular, bevelled stepping stones. Their real
 // triangular tops are queried by the player and board support height.
 const steps=[];
 for(const [x,z,rx,rz] of [[84.65,140.6,.56,.57],[84.25,141.75,.68,.62],[84.1,142.85,.58,.56],[83.85,144,.48,.55],[79.65,162.1,.59,.63],[79.55,163.25,.66,.66],[78.95,164.45,.66,.65],[78.65,165.55,.55,.54],[75.0,180.1,.48,.49],[75.25,181.2,.49,.52],[75.6,182.55,.52,.53],[77.7,189.7,.58,.62],[78.0,191.0,.63,.58],[78.65,192.3,.56,.58]]){
   const y=L.surface(x,z)??0,water=L.waterAt(x,z),top=Math.max(y+.14,(water??y)+.09),seed=x*17+z*31,n=7,a=rand(seed)*TAU;
   const ring=(factor,h)=>Array.from({length:n},(_,i)=>{const ang=i*TAU/n+a,r=1+.14*(rand(seed+i)-.5),xx=x+rx*Math.cos(ang)*r*factor,zz=z+rz*Math.sin(ang)*r*factor;return [xx,h===null?(L.surface(xx,zz)??y)-.015:h+.045*(rand(seed+i+5)-.5),zz];});
   const outer=ring(1,null),inner=ring(.65,top),center=[x,top+.014,z],tris=[];
   for(let i=0;i<n;i++){const k=(i+1)%n;tris.push([outer[i],inner[i],inner[k]],[outer[i],inner[k],outer[k]],[center,inner[k],inner[i]]);}
   steps.push({x,z,rx,rz,top,tris});
 }
 function stepHeight(x,z){let h=null;for(const s of steps)if(Math.abs(s.x-x)<s.rx*1.25&&Math.abs(s.z-z)<s.rz*1.25)for(const ts of s.tris){const y=triangleY(x,z,...ts);if(y!==null)h=Math.max(h??-1e6,y);}return h;}
 function watershed(G,parent){
   const root=G.group(parent);root.dynamic=true;root.coastGround=3.1;root.watershed=true;
   const tiles=new Map();
   const shore=[.31,.62,.64],mid=[.14,.36,.43],lilac=[.44,.35,.54],black=[.16,.19,.25],pearl=[.49,.56,.62];
   function T(x,z){const k=Math.floor(x/12)+","+Math.floor(z/12);if(!tiles.has(k))tiles.set(k,{});return tiles.get(k);}
   function tri(t,key,a,b,c,ca,cb=ca,cc=ca){if(!t[key])t[key]={p:[],c:[]};t[key].p.push(a,b,c);t[key].c.push(ca,cb,cc);}
   function quad(t,key,a,b,c,d,ca,cb=ca,cc=ca,cd=ca){tri(t,key,a,d,c,ca,cd,cc);tri(t,key,a,c,b,ca,cc,cb);}
   function waterSection(x,z,y,nx,nz,w){
     function side(sign){let lo=0,hi=w*1.3;for(let i=0;i<8;i++){const m=(lo+hi)/2;const ground=L.surface(x+sign*m*nx,z+sign*m*nz);
       if(ground===null||ground<y+.02)lo=m;else hi=m;}
       return lo+.036;
     }const l=side(-1),r=side(1);return [[x-nx*l,y+.022,z-nz*l],[x,y+.022,z],[x+nx*r,y+.022,z+nz*r]];
   }
   // Custom fluted, layered mineral shapes. Steep slate fragments frame
   // cascades; rounded opaline rock faces catch colored light.
   function stone(x,z,rx,rz,h,y=null,seed=1,strata=false){
     y=y??L.surface(x,z);if(y===null)return;const t=T(x,z),n=7,ang=rand(seed)*TAU;
     const rings=[1,.83,.48].map((r,j)=>Array.from({length:n},(_,i)=>{const a=i*TAU/n+ang,rr=r*(1+.18*(rand(seed+i*7)-.5)),xx=x+rx*rr*Math.cos(a),zz=z+rz*rr*Math.sin(a);return [xx,j===0?(L.surface(xx,zz)??y)-.02:y+h*(j===1?.48:.95)+.10*h*(rand(seed+i)-.5),zz];}));
     for(let j=0;j<2;j++)for(let i=0;i<n;i++){const k=(i+1)%n,A=rings[j][i],B=rings[j][k],C=rings[j+1][k],D=rings[j+1][i],c=blend(black,pearl,.22+.40*rand(seed+i+j*7));quad(t,"creekStone",A,B,C,D,c);
       if(strata&&j===1&&i%2===0){const a=A.map((v,k)=>mix(v,D[k],.54)),b=B.map((v,k)=>mix(v,C[k],.54)),d=A.map((v,k)=>mix(v,D[k],.63)),e=B.map((v,k)=>mix(v,C[k],.63));a[1]+=.007;b[1]+=.007;d[1]+=.007;e[1]+=.007;quad(t,"mineralVein",a,b,e,d,blend(lilac,shore,.4+rand(seed+i)*.6));}}
     const top=[x,y+h,z];for(let i=0;i<n;i++)tri(t,"creekStone",top,rings[2][(i+1)%n],rings[2][i],blend(lilac,pearl,.47),pearl,black);
   }
   function poolDisk(p){const t=T(p.x,p.z),n=40,radii=[0,.46,.82,1.12],rings=radii.map(r=>Array.from({length:n},(_,i)=>{const a=i*TAU/n,shape=1+.09*Math.sin(a*5+.6)+.06*Math.cos(a*3);return [p.x+p.rx*r*shape*Math.cos(a),p.y+.018,p.z+p.rz*r*shape*Math.sin(a)];}));for(let i=0;i<n;i++){const k=(i+1)%n;tri(t,"pondWater",rings[0][i],rings[1][k],rings[1][i],mid);for(let j=1;j<3;j++)quad(t,"pondWater",rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],j===1?mid:shore,j===1?mid:shore,shore,shore);}
     for(let i=0;i<13;i++){const a=i*TAU/13+.21*rand(i+p.x),x=p.x+p.rx*1.18*Math.cos(a),z=p.z+p.rz*1.15*Math.sin(a);if(Math.abs(x-L.pathCenter(z))>1.1)stone(x,z,.17+rand(i+p.x)*.47,.16+rand(i+p.z)*.33,.13+rand(i*7+p.x)*.35,null,p.x+i,true);}
   }
   for(const b of L.branches){
     const pp=b.points;for(let i=0;i<pp.length-1;i++){
       const a=pp[i],c=pp[i+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,fall=i===b.fall;
       const count=Math.max(1,Math.ceil(len/.38));
       for(let j=0;j<count;j++){const u=j/count,v=(j+1)/count,point=q=>[mix(a[0],c[0],q),mix(a[1],c[1],q),mix(a[2],c[2],q)],A=point(u),B=point(v),w=b.w*(.97+.10*Math.sin(A[0]*.71+A[1]*.42)),s1=waterSection(A[0],A[1],A[2],nx,nz,w),s2=waterSection(B[0],B[1],B[2],nx,nz,w),t=T(A[0],A[1]),key=fall?"fallWater":Math.min(A[2],B[2])<-.52?"riverMouth":"branchWater";
         // The curtain continues across the entire ledge rather than stopping
         // at individual terrain triangles.
         for(let k=0;k<2;k++)quad(t,key,s1[k],s1[k+1],s2[k+1],s2[k],k===0?shore:mid,k===0?mid:shore,k===0?mid:shore,k===0?shore:mid);
       }
       // Organic shingle: uneven clusters, not evenly spaced runway lights.
       for(let q=.15;q<.96;q+=Math.min(.9,2.1/len)){const seed=a[0]*31+a[1]*13+q*92,sign=rand(seed)>.5?1:-1,xx=mix(a[0],c[0],q)+sign*nx*(b.w+.35+rand(seed+1)*.5),zz=mix(a[1],c[1],q)+sign*nz*(b.w+.35+rand(seed+1)*.5);if(rand(seed+8)>.20&&Math.abs(xx-L.pathCenter(zz))>1.0)stone(xx,zz,.18+rand(seed+3)*.29,.15+rand(seed+4)*.30,.10+rand(seed+5)*.25,null,seed,true);}
       if(fall){
         // A slate shelf flanks the spill, with dark sides and nacre seams,
         // and a broad, bright toe of foam beneath its falling sheet.
         for(const sign of [-1,1])for(let k=0;k<3;k++){const xx=a[0]+sign*nx*(b.w*.84+.42*k)-dx/len*.22*k,zz=a[1]+sign*nz*(b.w*.84+.42*k)-dz/len*.22*k;stone(xx,zz,.65+.22*k,.49+.18*k,.63+.12*k,Math.min(L.surface(xx,zz)??a[2],a[2]-.32),xx*31+zz*18,true);}
         const tx=c[0]+dx/len*.58,tz=c[1]+dz/len*.58,t=T(tx,tz),y=c[2]+.035;
         // irregular polygon foam apron, broken edge and turbulent pale core
         for(let j=0;j<14;j++){const A=j*TAU/14,B=(j+1)*TAU/14,pt=ang=>[tx+nx*Math.cos(ang)*b.w*(.72+.09*Math.sin(ang*5))+dx/len*Math.sin(ang)*(.65+.09*Math.cos(ang*3)),y,tz+nz*Math.cos(ang)*b.w*(.72+.09*Math.sin(ang*5))+dz/len*Math.sin(ang)*(.65+.09*Math.cos(ang*3))];tri(t,"foamWater",[tx,y+.007,tz],pt(B),pt(A),[.78,.94,.91],shore,shore);}
       }
     }
   }
   for(const p of L.pools)poolDisk(p);
   for(const s of steps){const t=T(s.x,s.z);for(let i=0;i<s.tris.length;i++)tri(t,"creekStone",...s.tris[i],i%3===2?pearl:lilac,i%3===2?pearl:black,i%3===2?shore:black);}
   // Hand-placed groups of weathered outcrops flank the trail, not its center.
   for(const [x,z,rx,rz,h] of [[88,133,1.15,.7,.83],[80,138,.9,.68,.60],[87.2,147,1.1,.8,.88],[77,153,.9,.68,.82],[84,157,.95,.62,.69],[82,168,1.1,.75,.95],[73,175,.85,.7,.68],[79,183,1.05,.7,.85],[82.7,194,1.1,.8,1.05],[89.5,199,1.3,.8,1.2],[94,215,.85,.64,.73]]){if(L.channelDistance(x,z)>.2){stone(x,z,rx,rz,h,null,x*71+z,true);stone(x+.45,z-.6,rx*.54,rz*.68,h*.55,null,z*19,true);}}
   // Sparse crystalline glints embedded in the stones, not floating particles.
   for(let z=121;z<225;z+=1.15){const i=z*113,x=L.pathCenter(z)+(rand(i)>.5?1:-1)*(1.02+rand(i+1)*1.15),y=L.surface(x,z);if(y===null||L.channelDistance(x,z)<.10)continue;const r=.045+rand(i+5)*.12,t=T(x,z);tri(t,"mineralVein",[x-r,y+.025,z-r*.8],[x+r,y+.025,z-r*.3],[x,y+.065,z+r],blend(lilac,shore,rand(i+9)));}
   for(const tile of tiles.values()){const g=G.group(root);g.dynamic=true;g.coastGround=3.1;for(const [k,v] of Object.entries(tile))if(v.p.length){let dst=g;if(k==="riverMouth"){dst=G.group(g);dst.dynamic=true;dst.opacity=.999;dst.coastGround=3.1;}G.tri(dst,v.p,"#8db8b9",{texture:k,vertexColors:v.c,worldUV:{s:.6}});}}
   return root;
 }
 return {rocks,palms,understory,fernPatches,rockHeight,stepHeight,steps,trailPalms,trailFerns,blocked,build,tributaries,watershed};
})();
