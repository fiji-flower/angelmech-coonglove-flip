/* CG–ORN01B • The Apparition Wall. Existing north workshop glazing and east stair door untouched. */
window.OrnWall=(()=>{
 const slots=[
  {id:'mercury',x:16.17,top:3.42,h:2.20,hook:'spine'},
  {id:'seraph',x:17.44,top:2.85,h:.69,hook:'branch'},
  {id:'petal',x:18.63,top:3.42,h:.68,hook:'halo'},
  {id:'twin',x:20.22,top:3.43,h:.86,hook:'double'},
  {id:'talon',x:21.85,top:3.52,h:.79,hook:'double'},
  {id:'silk',x:23.00,top:3.33,h:.85,hook:'branch'},
  {id:'velvet',x:24.16,top:3.44,h:.67,hook:'halo'},
  {id:'tether',x:25.32,top:3.49,h:2.19,hook:'spine'}
 ];
 const Z=.39, silver=[.88,.81,.96], pearl=[.78,.93,.94];
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),norm=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function tube(G,R,controls,r0,r1,color=silver,kind='shoreChrome'){
  let pts=[]; for(let i=0;i<controls.length-1;i++){let a=controls[Math.max(0,i-1)],b=controls[i],c=controls[i+1],d=controls[Math.min(controls.length-1,i+2)];for(let j=0;j<7;j++){let t=j/7;pts.push(b.map((_,k)=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)));}}pts.push(controls.at(-1));
  let rings=[],ns=[];for(let i=0;i<pts.length;i++){let d=norm(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)])),a=norm(cross(d,Math.abs(d[2])>.9?[1,0,0]:[0,0,1])),b=cross(d,a),t=i/(pts.length-1),r=r0+(r1-r0)*t;let rr=[],nn=[];for(let j=0;j<10;j++){let q=j*Math.PI/5,n=add(mul(a,Math.cos(q)),mul(b,Math.sin(q)));rr.push(add(pts[i],mul(n,r)));nn.push(n);}rings.push(rr);ns.push(nn);}
  const v=[],n=[];for(let i=0;i<rings.length-1;i++)for(let j=0;j<10;j++){let k=(j+1)%10;for(let [a,b] of [[i,j],[i+1,j],[i+1,k],[i,j],[i+1,k],[i,k]]){v.push(rings[a][b]);n.push(ns[a][b]);}}
  G.tri(R,v,color,{texture:kind,vertexNormals:n});
 }
 function bounds(s){let a=OrnWallMeshes[s.id].bounds,k=s.h/(a[1][1]-a[1][0]),cx=(a[0][0]+a[0][1])/2;return {k,cx,left:s.x+(a[0][0]-cx)*k,right:s.x+(a[0][1]-cx)*k,low:s.top-s.h,high:s.top,z0:Z+a[2][0]*k,z1:Z+a[2][1]*k};}
 function make(G,R){
  if(!window.OrnWallMeshes)return;
  // A suspended, open metal ribbon fixed to actual glazing mullions, no opaque wall or floor obstruction.
  let railY=3.83; const railPts=[];for(let i=0;i<=12;i++){let x=15.65+i*.84;railPts.push([x,railY+.055*Math.sin(i*1.3),.17]);}
  tube(G,R,railPts,.032,.026);
  for(let x of [15.2,16.8,18.4,20,21.6,23.2,24.8,26]){if(x<15.6||x>25.8)continue;G.box(R,x,railY,.09,.10,.14,.14,'#b2a6c6',{texture:'shoreChrome'});}
  for(const s of slots){
   const m=OrnWallMeshes[s.id],b=bounds(s),k=b.k;
   let model=G.group(R,s.x-b.cx*k,s.top-m.bounds[1][1]*k,Z);model.s=[k,k,k];
   for(let p of m.parts){let h=p.alpha<1?G.group(model):model;if(p.alpha<1){h.opacity=p.alpha;h.dynamic=true;}G.tri(h,p.v,p.c,{texture:p.kind,vertexNormals:p.n,glow:0});}
   // Distinct sculpted arms: vary heights, asymmetric curl, lengths, branch tips and cradle depth.
   const dx=(s.hook==='spine'?.11:s.hook==='halo'?-.11:.07),x=s.x, y=s.top;
   const w=b.right-b.left, fork=s.hook==='double'||s.hook==='branch';
   // Pick real metal vertices near clasp or paired upper edges. Hooks actually reach the mesh.
   const metal=m.parts.filter(p=>['chrome','dark'].includes(p.mat)).flatMap(p=>p.v);
   function contact(f){
    let target=b.cx+f*w/k, best=metal[0], score=-Infinity;
    for(let q of metal){let v=q[1]-Math.abs(q[0]-target)*2.7;if(v>score){score=v;best=q;}}
    return [s.x+(best[0]-b.cx)*k,y+(best[1]-m.bounds[1][1])*k,Z+best[2]*k];
   }
   const contacts=fork?[contact(-.31),contact(.31)]:[contact(0)];
   const mid=[x,y+.13,.31];
   const anchor=[x+dx,railY,.17];
   if(fork){
     tube(G,R,[anchor,[x+dx*.8,(railY+y)/2+.05,.23],mid,[x-.015,y+.05,.37],[x+.05,y+.10,.40]],.042,.012);
     for(const c of contacts){
       const sign=Math.sign(c[0]-x)||1;
       tube(G,R,[mid,[x+(c[0]-x)*.5,y+.11,.29],[c[0]-sign*.045,c[1]+.075,c[2]-.04],c,[c[0]+sign*.034,c[1]+.038,c[2]+.024]],.031,.013);
     }
   }else{
     const c=contacts[0];
     tube(G,R,[anchor,[x+dx*.9,(railY+c[1])/2,.22],[c[0]-.065,c[1]+.11,c[2]-.06],c,[c[0]+.055,c[1]+.035,c[2]+.035]],.041,.013);
     if(s.hook==='halo')tube(G,R,[[x-.04,y+.22,.23],[x-.19,y+.16,.24],[x-.21,y+.005,.27],[x-.11,y-.08,.29],[x+.04,y-.015,.36]],.023,.009,pearl);
     else tube(G,R,[[x+dx,railY-.06,.19],[x+.20,railY-.17,.28],[x+.16,y+.24,.36],[x+.045,y+.12,.42]],.031,.009);
   }
   // Rose and mint reflected pools, softly localized; not emissive metal.
   G.light?.(R,x,y+.07,.92,s.id==='talon'||s.id==='mercury'?'#b4eaff':'#f7a6d4',2.25,1.12);
  }
 }
 return {slots,bounds,make};
})();
