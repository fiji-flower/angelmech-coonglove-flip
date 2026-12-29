(function(root){
"use strict";
const PI=Math.PI, TAU=PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,q)=>a.map(v=>v*q);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mix=(a,b,t)=>a+(b-a)*t, smooth=(t)=>t*t*(3-2*t);
const rnd=(n)=>{let q=Math.sin(n*127.1+311.7)*43758.5453123;return q-Math.floor(q)};
const presets=[
 {name:"Rosewater",note:"A tender, hand-formed bloom. Five broad petals cradle a small blush center.",petals:5,length:1.00,width:1.08,curl:0.30,point:0.12,asym:0.15,ripple:0.14,tilt:44,layers:1,facets:0.27,clear:0.66,irid:0.72,flaws:0.24,hue:337},
 {name:"Opal Bell",note:"A suspended bell with long, fluted petals and a lavender-milk rim.",petals:6,length:0.90,width:0.86,curl:0.88,point:0.44,asym:0.12,ripple:0.22,tilt:59,layers:1,facets:0.30,clear:0.80,irid:0.82,flaws:0.15,hue:322},
 {name:"Guava Orchid",note:"A slightly uneven orchid crown, warm core and swept wings.",petals:5,length:1.08,width:0.70,curl:0.18,point:0.75,asym:0.62,ripple:0.34,tilt:52,layers:1,facets:0.40,clear:0.70,irid:0.92,flaws:0.32,hue:348},
 {name:"Nacre Rosette",note:"Two whorls of curled glass, like a small sea of overlapping shells.",petals:8,length:0.89,width:0.72,curl:0.56,point:0.36,asym:0.25,ripple:0.31,tilt:37,layers:2,facets:0.18,clear:0.73,irid:0.96,flaws:0.28,hue:333}
];
const ranges={petals:[3,10],length:[.65,1.22],width:[.42,1.24],curl:[-.15,1],point:[0,1],asym:[0,.82],ripple:[0,.65],tilt:[15,70],layers:[1,2],facets:[0,1],clear:[.08,.96],irid:[0,1],flaws:[0,1],hue:[295,365]};
function sanitize(raw,base=presets[0]){
 const o={name:base.name,note:base.note};
 for(const [k,r] of Object.entries(ranges)){let n=raw?.[k];if(typeof n!=="number"||!Number.isFinite(n))n=base[k];o[k]=clamp(n,...r)}
 o.petals=Math.round(o.petals);o.layers=Math.round(o.layers);return o;
}
function hsl(h,s,l){
 h=(h%360+360)%360;let c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
 return (h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x]).map(v=>v+m)
}
function mesh(label,material){return {label,material,p:[],n:[],c:[],edge:[],center:[0,0,0]}}
function triangle(m,vs,ns,cols,es){
 for(let i=0;i<3;i++){m.p.push(...vs[i]);m.n.push(...ns[i]);m.c.push(...cols[i]);m.edge.push(es[i])}
}
function finish(m){let p=m.p;for(let i=0;i<p.length;i++)m.center[i%3]+=p[i];m.center=m.center.map(x=>x/(p.length/3));return m}
function patch(m,fn,nu,nv,flat=0){
 const grid=Array.from({length:nu+1},(_,i)=>Array.from({length:nv+1},(_,j)=>{
   const u=i/nu,v=j/nv,o=fn(u,v),du=sub(fn(Math.min(1,u+.001),v).p,fn(Math.max(0,u-.001),v).p),dv=sub(fn(u,Math.min(1,v+.001)).p,fn(u,Math.max(0,v-.001)).p);
   return {...o,n:norm(cross(du,dv))}
 }));
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
  for(const ts of [[a,b,c],[a,c,d]]){
   const f=norm(cross(sub(ts[1].p,ts[0].p),sub(ts[2].p,ts[0].p)));
   triangle(m,ts.map(v=>v.p),ts.map(v=>norm(add(mul(v.n,1-flat),mul(f,flat)))),ts.map(v=>v.c),ts.map(v=>v.e||0));
  }
 }
}
function tube(label,points,r,c,material=0,sides=12,flat=.2){
 const m=mesh(label,material);
 const sample=(t)=>{let f=t*(points.length-1),a=Math.min(points.length-2,Math.floor(f));return add(mul(points[a],1-(f-a)),mul(points[a+1],f-a))};
 patch(m,(u,v)=>{
 const p=sample(u),axis=norm(sub(sample(Math.min(1,u+.003)),sample(Math.max(0,u-.003)))),a=norm(cross(axis,Math.abs(axis[2])>.96?[1,0,0]:[0,0,1])),b=norm(cross(axis,a)),theta=TAU*v,rr=typeof r==="function"?r(u):r;
 return {p:add(p,mul(add(mul(a,Math.cos(theta)),mul(b,Math.sin(theta))),rr)),c,e:.12}
 },points.length-1,sides,flat);return finish(m)
}
function ellipsoid(label,center,r,c,material=0,nu=10,nv=18){
 const m=mesh(label,material);patch(m,(u,v)=>{
 const a=PI*u,b=TAU*v;return {p:add(center,[r[0]*Math.sin(a)*Math.cos(b),r[1]*Math.cos(a),r[2]*Math.sin(a)*Math.sin(b)]),c,e:0}
 },nu,nv,.22);return finish(m)
}
function flower(s0,detail=1){
 const s=sanitize(s0,s0?.name?presets.find(p=>p.name===s0.name)||presets[0]:presets[0]);
 let models=[];const center=[.03,.52,.03],a=s.tilt*PI/180,N=[0,Math.cos(a),Math.sin(a)],X=[1,0,0],Y=norm(cross(N,X));
 const stem=Array.from({length:25},(_,i)=>{const t=i/24;return [-.12+.15*t+.1*Math.sin(t*PI*1.8),-1.00+1.52*t,.03-.13*Math.sin(t*PI*1.1)]});
 models.push(tube("Curved glass stem",stem,t=>.046-.019*t,[.41,.74,.68],0,12,.35));
 for(let l=0;l<2;l++){
 const m=mesh("Folded glass leaf "+(l+1),0),side=l?-1:1,y=l?-.59:-.26;
 patch(m,(t,u)=>{
   const w=Math.pow(Math.sin(PI*t),.88)*.23*(u*2-1),dx=side*.76*t;
   return {p:[-.02+dx+w*.18,y+.44*t+.07*Math.sin(PI*t),-.08+w+.15*t*t-.11*Math.abs(2*u-1)*Math.sin(PI*t)],c:[.45+.22*t,.76+.08*t,.71+.13*t],e:Math.pow(Math.abs(2*u-1),5)}
 },16,12,s.facets);models.push(finish(m))
 }
 models.push(ellipsoid("Blush glass calyx",add(center,mul(N,-.10)),[.20,.13,.19],hsl(s.hue+10,.54,.55),0));
 let petalFns=[];
 for(let layer=0;layer<s.layers;layer++){
  const count=layer?Math.max(3,s.petals-2):s.petals;
  for(let k=0;k<count;k++){
   const theta=(k+layer*.52)*TAU/count+.09,idx=k+layer*13;
   const R=add(mul(X,Math.cos(theta)),mul(Y,Math.sin(theta))),T=add(mul(X,-Math.sin(theta)),mul(Y,Math.cos(theta)));
   const r=1+(rnd(idx+9)-.5)*s.asym*.64, L=s.length*r*(layer?.57:1),W=s.width*(1+(rnd(idx+41)-.5)*s.asym*.5)*(layer?.60:1)*(.51-.014*(count-5));
   const fn=(t,u,thick=0)=>{
    const side=u*2-1, outline=Math.pow(Math.max(.00002,Math.sin(PI*t)),.60+s.point*.95);
    const w=W*outline*side;
    const rad=.074+L*t - s.curl*.16*t*t*t*L;
    const roll=s.curl*(.39*Math.sin(t*PI*.76)+.55*t*t)-.13*Math.sin(t*PI);
    const cup=(-.14+s.curl*.13)*side*side*Math.sin(PI*t)+s.ripple*.10*Math.sin(t*TAU*2.4+idx+side*4)*Math.pow(Math.abs(side),2)*Math.sin(PI*t);
    const skew=s.asym*.13*Math.sin(t*PI*1.3+idx)*t;
    const z=(roll+cup)*L+layer*.14+thick;
    const p=add(center,add(mul(R,rad),add(mul(T,w+skew),mul(N,z))));
    const c=hsl(s.hue+mix(-8,15,t)+5*Math.sin(idx*.9),.61-.17*t,mix(.54,.86,smooth(t)));
    return {p,c,e:Math.max(Math.pow(Math.abs(side),5),Math.pow(t,8))};
   };
   const m=mesh("Petal "+(layer+1)+"."+ (k+1),0);
   // A closed, thin shell with a softly beveled perimeter.
   const d=.010+.010*(1-s.clear);
   patch(m,(t,u)=>fn(t,u,d),detail===1?20:9,detail===1?12:7,s.facets);
   if(detail===1)patch(m,(t,u)=>fn(t,1-u,-d),20,12,s.facets);
   for(const v of [0,1])patch(m,(t,u)=>{const q=fn(v?1-t:t,v,mix(-d,d,u));q.e=1;return q},detail===1?20:9,1,.65);
   for(const t of [0,1])patch(m,(u,v)=>{const q=fn(t,u,mix(-d,d,v));q.e=1;return q},detail===1?12:7,1,.8);
   models.push(finish(m));petalFns.push(fn);
   // Embedded seed bubbles, deterministic for stable customization.
   const amount=Math.floor(s.flaws*7+.01);
   for(let b=0;b<amount;b++){
     const q=fn(.16+.68*rnd(idx*19+b*3+17),.19+.62*rnd(idx*31+b+94),.006),r0=.006+.010*rnd(idx*5+b+31);
     models.push(ellipsoid("Trapped glass bubble",q.p,[r0,r0*.86,r0], [1,.84,.85],2,6,8))
   }
   if(s.flaws>.18&&k===Math.floor(count*.6)&&layer===0){
    const points=Array.from({length:14},(_,i)=>fn(.22+i*.044,.23+.045*Math.sin(i*.8),d+.002).p);
    models.push(tube("Hand-pulled seam",points,.004+s.flaws*.004,[1,.80,.86],2,5,.75));
   }
  }
 }
 models.push(ellipsoid("Rose glass center",add(center,mul(N,.14)),[.153,.139,.153],hsl(s.hue+4,.76,.61),0,10,20));
 for(let k=0;k<7;k++){
 const theta=k*TAU/7,side=add(mul(X,Math.cos(theta)),mul(Y,Math.sin(theta))),p=add(center,add(mul(side,.11),mul(N,.22)));
 const q=add(p,add(mul(side,.023),mul(N,.065)));
 models.push(tube("Glass stamen",[p,add(p,mul(N,.035)),q],.011,[1,.76,.62],0,7));
 models.push(ellipsoid("Pollen glass bead",q,[.029,.029,.029],[1,.84,.64],3,7,10));
 }
 // Small dark base with a concave silver rim, staged separately from the flower.
 return models;
}
function obj(models){
 let out="# CG-MEM01A AngelMech glass sculpture\n# Mesh units normalized; glass shader settings exported separately.\n",n=1;
 for(const model of models){out+="o "+model.label.replace(/[^a-z0-9]+/gi,"_")+"\n";for(let i=0;i<model.p.length;i+=3)out+="v "+model.p.slice(i,i+3).map(v=>v.toFixed(5)).join(" ")+"\n";for(let i=0;i<model.p.length/3;i+=3)out+="f "+[n+i,n+i+1,n+i+2].join(" ")+"\n";n+=model.p.length/3}
 return out
}
const api={presets,ranges,sanitize,flower,obj,hsl,add,sub,mul,dot,cross,norm};
if(typeof module!=="undefined")module.exports=api;else root.GlassMesh=api;
})(typeof globalThis!=="undefined"?globalThis:this);
