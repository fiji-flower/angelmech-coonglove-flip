/* AM–ARC03 / Nacre Bridge: additive shared world-space deck, room handoff and art.
   Metres, +Z south. No changes to celestial time, forest terrain or board physics. */
window.AngelBridge=(()=>{
"use strict";
const L=AngelLivingShore,pi=Math.PI,tau=2*pi,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const P=[[113,294],[106,342],[183,357],[248,310]],half=6.0,bounds=[-65,470,-13.75,950];
const originY=(L.surface(...P[0])??.05)+.035;
const a0=Math.atan2(-47,65),radius=40,turn=(pi/2-a0),end=[248+radius*(1-Math.sin(a0)),310+radius*Math.cos(a0)],lastT=2;
function xy(t){if(t>1){const a=a0+turn*clamp(t-1);return [248+radius*(Math.sin(a)-Math.sin(a0)),310+radius*(Math.cos(a0)-Math.cos(a))+(t>2?(t-2)*radius*turn:0)];}const u=1-t;return [0,1].map(j=>u*u*u*P[0][j]+3*u*u*t*P[1][j]+3*u*t*t*P[2][j]+t*t*t*P[3][j]);}
function tangent(t){if(t>1){const a=a0+turn*clamp(t-1);return [Math.cos(a),Math.sin(a)];}const u=1-t,d=[0,1].map(j=>3*u*u*(P[1][j]-P[0][j])+6*u*t*(P[2][j]-P[1][j])+3*t*t*(P[3][j]-P[2][j])),n=Math.hypot(...d);return d.map(v=>v/n);}
function y(t){return t>1?(originY+1.90)*(1-smooth((t-1)/.91)):originY+5.65*smooth(t/.28)-3.75*smooth((t-.82)/.18);}
function at(t,w=0,h=0){const [x,z]=xy(t),[dx,dz]=tangent(t);return [x+dz*w,y(t)+h,z-dx*w];}
const samples=Array.from({length:193},(_,i)=>({t:i/96,p:xy(i/96)}));samples.push({t:2.012,p:xy(2.012)});let length=0;for(let i=1;i<samples.length;i++)length+=Math.hypot(samples[i].p[0]-samples[i-1].p[0],samples[i].p[1]-samples[i-1].p[1]);
function nearest(x,z){if(x<102||x>319||z<286||z>355)return null;let best=null;for(let i=0;i<samples.length-1;i++){const a=samples[i],b=samples[i+1],dx=b.p[0]-a.p[0],dz=b.p[1]-a.p[1],u=clamp(((x-a.p[0])*dx+(z-a.p[1])*dz)/(dx*dx+dz*dz)),px=a.p[0]+dx*u,pz=a.p[1]+dz*u,d=Math.hypot(x-px,z-pz);if(!best||d<best.d)best={d,t:mix(a.t,b.t,u),along:((x-px)*dx+(z-pz)*dz)/Math.hypot(dx,dz)};}return best;}
function contains(x,z,margin=0){const n=nearest(x,z);return !!n&&n.d<=half-margin&&!(n.t<.0001&&n.along<-.06)&&!(n.t>2.0099&&n.along>.06);}
function heightAt(x,z){const n=nearest(x,z);if(!n||!contains(x,z))return null;return y(n.t);}
function walkable(x,z){return contains(x,z,.46);}
const gateT=.976,gate=at(gateT),returnT=.94,spawn=at(returnT),dir=tangent(returnT),returnYaw=Math.atan2(dir[0],dir[1]); // player camera points back; travel into shore
const towers=[.23,.52,.79];
const crystalClusters=[];
function chooseCrystals(){for(const [z0,side] of [[110,-1],[113,1],[220,-1],[226,1]]){let found=null;for(let k=0;k<70;k++){let z=z0+(k%7-3)*.53,x=L.pathCenter(z)+side*(4.7+Math.floor(k/7)*.58),h=L.surface(x,z);if(h===null||h<.04||L.blocked(x,z)||L.channelDistance(x,z)<1.7||crystalClusters.some(p=>Math.hypot(x-p.x,z-p.z)<3))continue;found={x,z,y:h,seed:k+z0,height:3.4+(z0>200?.7:0)};break;}if(found)crystalClusters.push(found);}}
chooseCrystals();
function crystalBlocked(x,z){return crystalClusters.some(p=>Math.hypot(x-p.x,z-p.z)<.85);}
const chrome="shoreChrome",enamel="shoreEnamel",membrane="shoreMembrane",gem="shoreGem",emit="bridgeFilament",deck="bridgeDeck",dark="shoreDark";
const colors={metal:[.70,.71,.80],pale:[.83,.86,.95],dark:[.15,.17,.25],floor:[.24,.25,.33],pink:[1,.54,.81],mint:[.36,.92,.86],violet:[.64,.56,.98],ivory:[.97,.94,.86]};
function meshKit(G,parent){const bins=new Map();function tr(mat,col,a,b,c){if(!bins.has(mat))bins.set(mat,{v:[],c:[]});const q=bins.get(mat);q.v.push(a,b,c);q.c.push(col,col,col);}
function quad(mat,col,a,b,c,d){tr(mat,col,a,b,c);tr(mat,col,a,c,d);}
function tube(mat,col,a,b,r,sides=8){const v=b.map((n,i)=>n-a[i]),l=Math.hypot(...v);if(l<1e-5)return;const d=v.map(n=>n/l),h=Math.hypot(d[0],d[2]),u=h>.001?[d[2]/h,0,-d[0]/h]:[1,0,0],w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],pt=(p,k)=>p.map((n,i)=>n+r*(u[i]*Math.cos(k*tau/sides)+w[i]*Math.sin(k*tau/sides)));for(let i=0;i<sides;i++)quad(mat,col,pt(a,i),pt(a,i+1),pt(b,i+1),pt(b,i));}
function flush(){let triangles=0;for(const [mat,b] of bins){G.tri(parent,b.v,"#ffffff",{texture:mat,vertexColors:b.c,glow:mat===emit?.7:0,worldUV:{s:1}});triangles+=b.v.length/3;}return triangles;}
return {tr,quad,tube,flush};}
function tower(G,parent,t,h,small=false){const center=at(t),tang=tangent(t),u=[tang[1],0,-tang[0]],v=[tang[0],0,tang[1]],g=G.group(parent,...center);g.r[1]=Math.atan2(-u[2],u[0]);g.dynamic=true;
 const m=meshKit(G,g),A=(x,y,z=0)=>[x,y,z],M=colors.metal,E=colors.ivory,C=colors.violet;
 // Pair of machined legs outside the ride corridor; roof arch soars into a halo.
 for(const s of [-1,1]){
   const leg=[[s*6.65,-8,0],[s*6.65,3,0],[s*6.05,h*.39,0],[s*4.25,h*.62,0],[s*1.1,h*.73,0],[0,h*.74,0]];
   for(let i=0;i<leg.length-1;i++){m.tube(chrome,M,leg[i],leg[i+1],small?.48:.74,10);m.tube(emit,i%2?colors.mint:colors.pink,leg[i].map((a,j)=>a+(j===2?.63:0)),leg[i+1].map((a,j)=>a+(j===2?.63:0)),.085,5);}
   // A fan of elongated, bevelled nacreous mechanical feathers. The ribs do not
   // intrude into driving headroom. Anchored in a visible mechanical collar.
   const root=A(s*5.85,h*.40,0);
   G.ball(g,...root,.85,.92,.7,"#bbb8ce",10,6,{texture:chrome});
   for(let j=0;j<7;j++){const f=j/6,b=A(s*(6.1+f*1.25),h*(.40+f*.13),0),tip=A(s*(12.2+f*3.1),h*(.52+.43*f),.35),mid=b.map((n,i)=>mix(n,tip[i],.48)),w=(.38+.25*f);
      const top=A(mid[0]-s*w,mid[1]+w,.45),bot=A(mid[0]+s*w,mid[1]-w,.45),ridge=A(mid[0],mid[1],.85);
      const col=[colors.pink,colors.mint,colors.violet][j%3];m.tr(gem,col,b,top,ridge);m.tr(gem,col,top,tip,ridge);m.tr(gem,col,tip,bot,ridge);m.tr(gem,col,bot,b,ridge);m.tube(chrome,M,b,tip,.13,6);m.tube(emit,col,top,tip,.052,5);
      G.ball(g,b[0],b[1],.53,.15,.15,.12,"#f1eef8",6,4,{texture:chrome});
      if(j===6||j===3){
        const at=tip.map((v,k)=>v+(k===1?.22:0)),phase=t*8+s*.22+(j===3?1.5:0);
        const pulse=clock=>.28+.72*Math.pow(.5+.5*Math.cos(clock*tau/4.8-phase),3);
        const beacon=G.group(g,...at);beacon.dynamic=true;const r=j===6?.54:.30;
        G.ball(beacon,0,0,0,r,r*1.16,r,"#ffffff",10,6,{texture:"aviationPearl",glow:1});
        beacon.lightTint=clock=>[1,.36,.76].map(v=>v*(.50+.50*pulse(clock)));
        G.cylinder(g,at[0],at[1]-.31,at[2],r*.57,r*.74,.19,10,"#cbb8d6",{texture:chrome});
        G.light?.(g,...at,[1,.34,.75],8.5,.8,{sample:clock=>({power:pulse(clock)*1.10})});
      }
   }
 }
 // Suspended double toroidal halo, flat and wide enough to read from bedroom.
 for(const [r,hy,th] of [[5.1,h*.98,.19],[5.8,h*1.02,.08]])for(let j=0;j<40;j++){const a=j*tau/40,b=(j+1)*tau/40,pt=k=>A(r*Math.cos(k),hy,r*.66*Math.sin(k));m.tube(emit,j%3?E:C,pt(a),pt(b),th,6);}
 const top=A(0,h*.85,0),bot=A(0,h*.77,0);for(let j=0;j<6;j++){const a=j*tau/6,b=(j+1)*tau/6,pt=k=>A(.76*Math.cos(k),h*.81,.76*Math.sin(k));m.tr(gem,colors.mint,top,pt(a),pt(b));m.tr(gem,colors.violet,bot,pt(b),pt(a));}
 return m.flush();
}
function build(G,parent){const root=G.group(parent);root.dynamic=true;root.nacreBridge=true;root.coastGround=3.3;let triangles=0;
 // Individual batched spans keep culling inexpensive and every deck section
 // is derived from the very centerline used by movement and board suspension.
 for(let start=0;start<193;start+=12){const g=G.group(root);g.dynamic=true;const m=meshKit(G,g);
  for(let i=start;i<Math.min(start+12,193);i++){
    if(i%4===0)for(const side of [-1,1])G.light?.(g,...at(i/96,side*5.72,1.38),side<0?colors.pink:colors.mint,6.4,.65);const a=i/96,b=i===192?2.012:(i+1)/96;
    m.quad(deck,colors.floor,at(a,-half),at(a,half),at(b,half),at(b,-half));
    for(const s of [-1,1]){const w=s*half,inner=s*4.4;
      m.quad(enamel,colors.dark,at(a,w,-.78),at(a,w),at(b,w),at(b,w,-.78));
      m.quad(dark,colors.dark,at(a,w,-.78),at(b,w,-.78),at(b,-w,-.78),at(a,-w,-.78));
      m.quad(emit,colors.mint,at(a,s*5.72,.09),at(a,s*5.85,.09),at(b,s*5.85,.09),at(b,s*5.72,.09));
      m.quad(emit,colors.violet,at(a,inner,.025),at(a,inner+s*.065,.025),at(b,inner+s*.065,.025),at(b,inner,.025));
      // continuous smooth chrome guard rails above the edge; lower safety beam.
      m.tube(chrome,colors.metal,at(a,w,.58),at(b,w,.58),.10,6);
      m.tube(chrome,colors.pale,at(a,w,1.22),at(b,w,1.22),.12,6);
      m.tube(emit,s<0?colors.pink:colors.mint,at(a,w,1.38),at(b,w,1.38),.045,5);
      if(i%3===0){m.tube(chrome,colors.metal,at(a,w,0),at(a,w,1.23),.13,6);}
      if(i%5===0){m.quad(emit,colors.ivory,at(a,s*.22,.02),at(a,s*.34,.02),at(mix(a,b,.50),s*.34,.02),at(mix(a,b,.50),s*.22,.02));}
    }
    // Small cool-white deck navigation lights are mounted on the existing rail.
    if(i%12===0)for(const side of [-1,1]){
      const pos=at(i/96,side*5.84,1.19);
      G.ball(g,...pos,.14,.10,.14,"#e6f7ff",6,3,{glow:1});
      G.light?.(g,...pos,[.78,.92,1],5.7,.46);
    }
    // Expansion joints in the road deck (flush, never physical obstacles).
    if(i%4===0)m.quad(chrome,colors.dark,at(a,-5.55,.016),at(a,5.55,.016),at(mix(a,b,.06),5.55,.016),at(mix(a,b,.06),-5.55,.016));
  }
  triangles+=m.flush();
 }
 // Piers and shallow deck ribs every 12 sample sections.
 for(let i=12;i<192;i+=9){const t=i/96,g=G.group(root);g.dynamic=true;const m=meshKit(G,g);
   for(const s of [-1,1]){const foot=at(t,s*4.65,-y(t)-6),shoulder=at(t,s*4.65,-.73);m.tube(chrome,colors.dark,foot,shoulder,.78,8);m.tube(emit,s<0?colors.pink:colors.mint,at(t,s*5.18,-y(t)+.35),at(t,s*5.18,-1.15),.075,5);m.tube(chrome,colors.metal,at(t,s*4.8,-3.4),at(t,-s*2.4,-.78),.23,7);}
   m.tube(chrome,colors.metal,at(t,-6.2,-.79),at(t,6.2,-.79),.4,8);triangles+=m.flush();
 }
 for(const [i,t] of towers.entries())triangles+=tower(G,root,t,[34,40,32][i]);
 // The actual far-end room gateway. Open clear floor through the arch.
 triangles+=tower(G,root,1.68,34);
 triangles+=tower(G,root,1.94,13,true);
 if(!window.AngelUnified){const entrance=at(1.94);const sign=G.sign(root,entrance[0],entrance[1]+4.15,entrance[2],6.1,.54,"NACRE PROMENADE","#26243d","#d6fbff",{glow:.7});sign.r[1]=Math.atan2(tangent(1.94)[0],tangent(1.94)[1])+pi;}
 // Larger, tapered mineral clusters mark arrival and departure from Nacrewood.
 const cg=G.group(root);cg.dynamic=true;const m=meshKit(G,cg);
 for(const p of crystalClusters){for(let j=0;j<5;j++){let a=j*2.4,x=p.x+(j===0?0:Math.cos(a)*.69),z=p.z+(j===0?0:Math.sin(a)*.67),Y=L.surface(x,z)??p.y,H=p.height*(j===0?1:.42+j*.10),r=j===0?.47:.22,tip=[x+.22*Math.sin(a),Y+H,z+.17*Math.cos(a)],col=[colors.mint,colors.pink,colors.violet,colors.ivory][j%4];for(let k=0;k<6;k++){let a=k*tau/6,b=(k+1)*tau/6,v=(t,h)=>[x+r*Math.cos(t),Y+h,z+r*Math.sin(t)];m.quad(gem,col,v(a,-.05),v(b,-.05),v(b,H*.72),v(a,H*.72));m.tr(gem,col,v(a,H*.72),v(b,H*.72),tip);}}}
 triangles+=m.flush();root.bridgeTriangles=triangles;return root;
}
// A paired portal joins the existing promenade north entry, which is a separate
// room/coordinate frame. It preserves the board state through the loading seam.
function register(D,PR,C){if(window.AngelUnified)return;if(!D.rooms.freeride||!PR||!C)return;const cit=PR.roomOf(62.5,48),back=PR.roomOf(62.5,54),p=at(.985);
 C.portals.nacreBridgeCity={room:"freeride",spawn:[cit[0],cit[1],pi/2]};
 C.portals.nacreBridgeHome={room:"quay",spawn:[spawn[0],spawn[2],returnYaw]};
 D.rooms.quay.objects.push({id:"nacreBridgeCity",name:"Cross into Nacre Promenade",x:p[0],z:p[2],y:p[1]+1.1,reach:3.});
 D.rooms.freeride.objects.push({id:"nacreBridgeHome",name:"Return over Nacre Bridge",x:back[0],z:back[1],y:1.1,reach:2.4});
}
function crossing(s,oldX,oldZ){if(window.AngelUnified)return null;if(s.room==="quay"){const n=nearest(s.x,s.z),o=nearest(oldX,oldZ);if(n&&o&&n.t>=.982&&o.t<.982&&n.d<half-.5)return "nacreBridgeCity";}else if(s.room==="freeride"){const PR=window.TuesdayPromenade;if(!PR)return null;const a=PR.planOfRoom(s.x,s.z),b=PR.planOfRoom(oldX,oldZ);if(a.X>60.7&&a.X<64.3&&a.Y<54&&b.Y>=54&&a.Y>50)return "nacreBridgeHome";}return null;}
return {end,lastT,length,bounds,half,samples,towers,at,nearest,heightAt,contains,walkable,gate,crystalClusters,crystalBlocked,build,register,crossing};
})();
