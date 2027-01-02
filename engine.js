/* A small local 3D renderer. Models are ordinary JavaScript trees of rigid
   parts. Each static material is batched; animated joints keep their own
   transform, so moving Fiji never rebuilds the street's vertices. */
window.Tuesday3D = (() => {
  "use strict";
  const tau = Math.PI * 2;
  const identity = () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  function multiply(a,b) {
    const o = new Float32Array(16);
    for (let c=0;c<4;c++) for (let r=0;r<4;r++) {
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    }
    return o;
  }
  function local(n) {
    const [ax,ay,az]=n.r, [sx,sy,sz]=n.s;
    const a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az);
    return new Float32Array([c*e*sx,(a*f+b*d*e)*sx,(b*f-a*d*e)*sx,0,
      -c*f*sy,(a*e-b*d*f)*sy,(b*e+a*d*f)*sy,0,d*sz,-b*c*sz,a*c*sz,0,...n.p,1]);
  }
  const IDENT=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  // Same values as multiply(a,b) / local(n) but written into a caller buffer so the
  // WebGL draw pass builds no matrices and no garbage every frame.
  function multiplyInto(o,a,b) {
    for (let c=0;c<4;c++) for (let r=0;r<4;r++) {
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    }
    return o;
  }
  function localInto(o,n) {
    const [ax,ay,az]=n.r, [sx,sy,sz]=n.s, p=n.p;
    const a=Math.cos(ax),b=Math.sin(ax),c=Math.cos(ay),d=Math.sin(ay),e=Math.cos(az),f=Math.sin(az);
    o[0]=c*e*sx;o[1]=(a*f+b*d*e)*sx;o[2]=(b*f-a*d*e)*sx;o[3]=0;
    o[4]=-c*f*sy;o[5]=(a*e-b*d*f)*sy;o[6]=(b*e+a*d*f)*sy;o[7]=0;
    o[8]=d*sz;o[9]=-b*c*sz;o[10]=a*c*sz;o[11]=0;
    o[12]=p[0];o[13]=p[1];o[14]=p[2];o[15]=1;
    return o;
  }
  function point(m,v) {
    const [x,y,z]=v;
    return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
  }
  const norm = v => { const l=Math.hypot(...v)||1;return v.map(x=>x/l); };
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub = (a,b) => a.map((x,i)=>x-b[i]);
  const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
  function camera(eye,aim,aspect,fov,roll,farPlane=360) {
    const z=norm(sub(eye,aim));let x=norm(cross([0,1,0],z)), y=cross(z,x);
    // Optional camera bank: roll the right and up axes around the view axis.
    if(roll){const c=Math.cos(roll),s=Math.sin(roll),ox=x,oy=y;x=[ox[0]*c+oy[0]*s,ox[1]*c+oy[1]*s,ox[2]*c+oy[2]*s];y=[oy[0]*c-ox[0]*s,oy[1]*c-ox[1]*s,oy[2]*c-ox[2]*s];}
    const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
    const near=.055,far=farPlane,s=1/Math.tan(fov/2);
    return multiply(new Float32Array([s/aspect,0,0,0,0,s,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]),view);
  }
  function group(parent,x=0,y=0,z=0) {
    const n={p:[x,y,z],r:[0,0,0],s:[1,1,1],visible:true,children:[],dynamic:false};
    if(parent) parent.children.push(n);
    return n;
  }
  // AM-LUX02: compact, scene-local emissive fixture registry. No physics changes.
  const LIGHT_LIMIT=16;
  function light(parent,x,y,z,color,radius=4,power=1,options={}){
    if(!parent.nightLights)parent.nightLights=[];
    const l={p:[x,y,z],color:rgb(color),radius,power,...options};parent.nightLights.push(l);return l;
  }
  function sceneLights(root){
    const out=[];
    function visit(n,m,path){if(n.visible===false)return;const world=multiply(m,local(n));path.push(n);
      if(n.nightLights)for(const l of n.nightLights)out.push({...l,p:point(world,l.p),source:l,chain:l.follow?path.slice():null});
      for(const c of n.children)visit(c,world,path);path.pop();
    }visit(root,identity(),[]);return out;
  }
  function activeLights(sources,eye,time=0,dark=1){
    const active=[];
    for(const l of sources){
      if(l.radiance)continue;
      const fade=Math.max(dark,l.day??0);if(fade<.001)continue;
      const p=l.chain?point(l.chain.reduce((m,n)=>multiply(m,local(n)),identity()),l.source.p):l.p;
      const d=Math.hypot(p[0]-eye[0],p[1]-eye[1],p[2]-eye[2]);if(d>=27+l.radius)continue;
      const value=l.sample?.(time)||{},power=(value.power??l.power)*fade;if(power<.001)continue;
      active.push({...l,p,color:value.color??l.color,power,d,score:d-l.radius*.72-(l.priority??0)});
    }
    return active.sort((a,b)=>a.score-b.score).slice(0,LIGHT_LIMIT);
  }
  // Independent four-source radiance budget, never displaces the original sixteen lights.
  function radianceLights(sources,eye,time=0,dark=1){
    const far=window.AngelRadiance?.distanceWeight(eye)||0;
    return sources.filter(l=>l.radiance).slice(0,4).map(l=>{
      const val=l.sample?.(time)||{},weight=l.radiance==='bed'?far:.30+.70*far;
      return {...l,color:val.color??l.color,power:(val.power??l.power)*weight*dark};
    });
  }
  function radianceUniforms(sources,eye,time,dark){
    const p=new Float32Array(16),c=new Float32Array(16);
    radianceLights(sources,eye,time,dark).forEach((l,i)=>{p.set([...l.p,l.radius],i*4);c.set([...l.color,l.power],i*4)});
    return [p,c];
  }
  function lightUniforms(sources,eye,time,dark){
    const a=activeLights(sources,eye,time,dark),p=new Float32Array(LIGHT_LIMIT*4),c=new Float32Array(LIGHT_LIMIT*4);
    a.forEach((l,i)=>{p.set([...l.p,l.radius],i*4);c.set([...l.color,l.power],i*4);});return [p,c];
  }
  function mesh(parent,x,y,z,vertices,color,opts={}) {
    const n=group(parent,x,y,z);n.vertices=vertices;n.color=color;n.options=opts||{};return n;
  }
  const cuboid = [];
  function quad(out,a,b,c,d) { out.push(a,b,c,a,c,d); }
  for(const face of [
    [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],
    [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]],
    [[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]],
    [[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]],
    [[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]],
    [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]) quad(cuboid,...face);
  function box(p,x,y,z,w,h,d,c,o) {const n=mesh(p,x,y,z,cuboid,c,o);n.s=[w,h,d];return n;}
  function cylinder(p,x,y,z,top,bottom,height,sides,c,o) {
    const v=[]; sides=Math.max(3,Math.round(sides)); const h=height/2;
    for(let i=0;i<sides;i++){
      const t=i*tau/sides,u=(i+1)*tau/sides;
      const at=(angle,r,level)=>[r*Math.sin(angle),level,r*Math.cos(angle)];
      const a=at(t,bottom,-h),b=at(u,bottom,-h),d=at(t,top,h),e=at(u,top,h);
      quad(v,a,b,e,d); if(top) v.push([0,h,0],d,e); if(bottom)v.push([0,-h,0],b,a);
    }
    return mesh(p,x,y,z,v,c,o);
  }
  const sphereCache = new Map();
  function ball(p,x,y,z,rx,ry,rz,c,sides=8,rings=5,o) {
    const key=sides+"/"+rings;
    if(!sphereCache.has(key)){
      const v=[];
      const at=(i,j)=>{const a=tau*i/sides,b=Math.PI*(j/rings-.5);return [Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];};
      for(let j=0;j<rings;j++)for(let i=0;i<sides;i++)quad(v,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1));
      sphereCache.set(key,v);
    }
    const n=mesh(p,x,y,z,sphereCache.get(key),c,o);n.s=[rx,ry,rz];return n;
  }
  function tri(p,points,c,o) {
    if(Array.isArray(points[0]?.[0])) points=points.flat();
    if(typeof points[0]==="number") { const vs=[];for(let i=0;i<points.length;i+=3)vs.push(points.slice(i,i+3));points=vs; }
    return mesh(p,0,0,0,points,c,o);
  }
  const textures=new Map(), colors=new Map();
  /* Live-art and group culling (25 Dec 2026): the frustum planes come from the WebGL camera on each draw. Animated canvases and groups that are fully off screen skip their repaint, texture upload and draw until they can be seen. Bounds are padded so a culled group can never touch the view. */
  // Each WebGL renderer owns its view: preview renderers (board and item inspection, loading ghost) never hide park art.
  const liveViews=[];
  function makeView(){return {on:false,planes:new Float32Array(24),bounds:new Map()};}
  function updateFrustum(v,m){
    const rows=[[m[3]+m[0],m[7]+m[4],m[11]+m[8],m[15]+m[12]],[m[3]-m[0],m[7]-m[4],m[11]-m[8],m[15]-m[12]],[m[3]+m[1],m[7]+m[5],m[11]+m[9],m[15]+m[13]],[m[3]-m[1],m[7]-m[5],m[11]-m[9],m[15]-m[13]],[m[3]+m[2],m[7]+m[6],m[11]+m[10],m[15]+m[14]],[m[3]-m[2],m[7]-m[6],m[11]-m[10],m[15]-m[14]]],f=v.planes;
    for(let i=0;i<6;i++){const p=rows[i],l=Math.hypot(p[0],p[1],p[2])||1;f[i*4]=p[0]/l;f[i*4+1]=p[1]/l;f[i*4+2]=p[2]/l;f[i*4+3]=p[3]/l;}
    v.on=true;
  }
  function sphereCulled(v,x,y,z,r){
    if(!v.on)return false;const f=v.planes;
    for(let i=0;i<24;i+=4)if(f[i]*x+f[i+1]*y+f[i+2]*z+f[i+3]<-r)return true;
    return false;
  }
  function groupBound(data){
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=0;i<data.length;i+=12){const x=data[i],y=data[i+1],z=data[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}
    if(!(x0<=x1&&y0<=y1&&z0<=z1))return null;
    return {x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,y1-y0,z1-z0)/2};
  }
  function groupCulled(v,b,m){
    if(!v.on)return false;
    const wx=m[0]*b.x+m[4]*b.y+m[8]*b.z+m[12],wy=m[1]*b.x+m[5]*b.y+m[9]*b.z+m[13],wz=m[2]*b.x+m[6]*b.y+m[10]*b.z+m[14];
    const sx=m[0]*m[0]+m[1]*m[1]+m[2]*m[2],sy=m[4]*m[4]+m[5]*m[5]+m[6]*m[6],sz=m[8]*m[8]+m[9]*m[9]+m[10]*m[10],sc=Math.sqrt(Math.max(sx,sy,sz));
    return sphereCulled(v,wx,wy,wz,b.r*sc*1.12+.5);
  }
  function addArtBound(map,cv,bound){
    const b=map.get(cv);if(!b){map.set(cv,{x:bound.x,y:bound.y,z:bound.z,r:bound.r});return;}
    const dx=bound.x-b.x,dy=bound.y-b.y,dz=bound.z-b.z,d=Math.hypot(dx,dy,dz);
    if(d+bound.r<=b.r)return;
    if(d+b.r<=bound.r){b.x=bound.x;b.y=bound.y;b.z=bound.z;b.r=bound.r;return;}
    const nr=(d+b.r+bound.r)/2,k=d>0?(nr-b.r)/d:0;b.x+=dx*k;b.y+=dy*k;b.z+=dz*k;b.r=nr;
  }
  // A live art canvas repaints only when every WebGL view whose scene holds it has it off screen.
  function artHidden(cv){
    let known=false;
    for(const v of liveViews){const b=v.bounds.get(cv);if(!b)continue;known=true;if(!sphereCulled(v,b.x,b.y,b.z,b.r*1.3+3))return false;}
    return known;
  }
  function canvasOf(w,h) {const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;return canvas;}
  function sign(p,x,y,z,w,h,text,bg,fg,opt={}) {
    const key="sign|"+[text,bg,fg,w/h].join("|");
    if(!textures.has(key)){
      const japanese=text==="スティッキー\nゴースツ\nアーケード";
      const cv=canvasOf(japanese?128:256,japanese?128:64), g=cv.getContext("2d");
      if(japanese){
        // Baked lettering, no font download or installed Japanese font needed.
        const pixels=atob("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAA/+Af/AAAAAAAAwAAAAAAAP/gAAAAAAAAAAEEAAAAAAAAQAAAAAIAAAAB/AAAAAAAAMAAAAAHAAgAf8AAAAAAAACAAAAADAGMMHGAAAAAAAABgH//ABgAhDABgA//4AAAAwAAwABwAMQgAIEP/+AAAAcAAMAB8ABEYAC/AAAAAAAPgADADzAAQGAP+AAAAAAAHcAAgAwwAADAfsAAAAAAADjgAYAAMAABgADAAAAAAABwYAGAADAAA4AAQAAAAAABwDADAAAwAAcAAEAAAAAAA4AYDgAAMAAcAABgAAAAAAAAAAwAADAAOAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAAGgAAAAAAAAAAAAAAAAAAAAkAAAAAAAYAAAAAAAAAAAAIAAAB/8ACBgAAAAAAAAB//AAAAf/AwwYAAAAAAAAAf/wAAAAAgEMEAAAAAAAAAAAMAAAAAYBhDAAAAAAAAAAADAAAAAEAYAwAAAAAAAAAAAwf/8ADACAIAAAAAAAAAAAMH//ABgAAGAAAAAAAAAAADAAAAA4AADAAAAAAAAAAAAwAAAAfAAAwAAAAAAAAAAAMAAAAO4AAYAAAAAAAAAAADAAAAHHAAcAAAAAAAAAAAAwAAADgwAOAAAAAAAAAAH/8AAADgGAeAAAAAAAAAAB//AAABwAwCAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAADAAAAAAgIAAAAAAf/8AAAAgAAAAAIbAAAAAAEADAAAAYAAAAACCQAAAAAAAAwAAAH/4AAAAgQAAAAAAAYYAAADBCAAAAIAAAAAAAAGMAAABgQAAAADAAAAAAAABmB//wYEAf/8A+AAAAAAAAZAf/8MDAH//AJ8AAAAAAAGAAAACAwAAAACDgAAAAAABgAAAAAIAAAAAgIAAAAAAAQAAAAAGAAAAAIAAAAAAAAMAAAAABgAAAACAAAAAAAADAAAAAAwAAAAAgAAAAAAABgAAAAAYAAAAAIAAAAAAABwAAAAAcAAAAACAAAAAAAAQAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
        g.fillStyle=bg;g.fillRect(0,0,128,128);g.strokeStyle="#f38fdd";g.lineWidth=2;g.strokeRect(3,3,122,122);
        g.strokeStyle="#7cdbff";g.lineWidth=1;g.strokeRect(7,7,114,114);
        const inks=["#ffb2df","#fff3a0","#8bf5bd"];
        for(let row=0;row<128;row++){g.fillStyle=inks[row<45?0:row<78?1:2];for(let x=0;x<128;x++){if(pixels.charCodeAt(row*16+(x>>3))&(128>>(x&7)))g.fillRect(x,row,1,1);}}
        g.fillStyle="#e4a1ff";g.fillRect(14,12,100,2);g.fillStyle="#7cdbff";g.fillRect(14,115,100,2);
        textures.set(key,cv);
      }else{
      g.fillStyle=bg;g.fillRect(0,0,256,64);g.strokeStyle=fg;g.lineWidth=2;g.strokeRect(3,3,250,58);
      const lines=String(text).split(/\n/), size=lines.length>1?20:32;
      g.textAlign="center";g.textBaseline="middle";g.fillStyle=fg;g.font="bold "+size+"px Consolas, monospace";
      lines.forEach((line,i)=>g.fillText(line,128,32+(i-(lines.length-1)/2)*(size+1),242));
      textures.set(key,cv);
      }
    }
    const n=tri(p,[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]],"#ffffff",{...opt,texture:key,glow:opt.glow??.65});
    n.p=[x,y,z];return n;
  }
  // Painted billboard art: an opaque canvas drawn by a local painter function
  // and uploaded as a linear-filtered sign texture. One texture per art id.
  function art(p,x,y,z,w,h,id,draw,opt={}) {
    const key="sign|art-"+id;
    if(!textures.has(key)){
      const {width=1024,height=512}=opt;
      const cv=canvasOf(width,height),g=cv.getContext("2d");
      cv._g=g;cv._draw=draw;cv._nacreRevision=0;
      if(typeof draw==="function")draw(g,width,height,0,true);
      textures.set(key,cv);
    }
    const {width:_w,height:_h,...rest}=opt;
    const n=tri(p,[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]],"#ffffff",{...rest,texture:key,glow:rest.glow??.95});
    n.p=[x,y,z];return n;
  }
  // Redraw a painted board canvas (t in seconds, still true holds a fixed frame)
  // and mark it dirty. The WebGL renderer re-uploads the texture on next paint.
  function paintArt(id,t,still,force=false){
    const cv=textures.get("sign|art-"+id);
    if(!cv||typeof cv._draw!=="function")return false;
    // Off-screen live boards keep their last texture and repaint from the current time when they come back into view.
    if(!force&&!still&&artHidden(cv))return true;
    const g=cv._g||cv.getContext("2d");
    cv._draw(g,cv.width,cv.height,t||0,!!still);
    cv._nacreRevision=(cv._nacreRevision||0)+1;
    return true;
  }
  // Live terrain screen: one square canvas texture that covers the terrain with
  // world-mapped UVs (see worldUV on a mesh) and is redrawn by animate().
  function floorTexture(id, draw, opt={}) {
    const key="floor|"+id, size=opt.size||1024;
    if(!textures.has(key)){
      const cv=canvasOf(size,size), g=cv.getContext("2d");
      cv._g=g;cv._draw=draw;cv._nacreRevision=0;
      if(typeof draw==="function")draw(g,size,size,0,true);
      textures.set(key,cv);
    }
    return key;
  }
  function paintFloor(id,t,still){
    const cv=textures.get("floor|"+id);
    if(!cv||typeof cv._draw!=="function")return false;
    const g=cv._g||cv.getContext("2d");
    cv._draw(g,cv.width,cv.height,t||0,!!still);
    cv._nacreRevision=(cv._nacreRevision||0)+1;
    return true;
  }
  // NACRE / SIDE B: an alpha-cut phosphor plane backed by a local canvas.
  function neonPlane(p,x,y,z,w,h,id,canvas){
    const key="sign|nacre-"+id;textures.set(key,canvas);
    const n=tri(p,[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]],"#ffffff",{texture:key,glow:1});
    n.p=[x,y,z];n.dynamic=true;n.opacity=.999;return n;
  }
  function opticalPlane(p,x,y,z,w,h){
    const key="sign|optical-discovery-rc9";
    if(!textures.has(key)){
      // Embedded RGB of the existing journal SVG, letterboxed to the monitor aspect.
      // Power-of-two dimensions work in WebGL 1 as well as Software 3D.
      const cv=canvasOf(256,128),g=cv.getContext("2d"),img=g.createImageData?.(256,128);
      if(img){const raw=atob("FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvJRpGJRpGJRtGJRtHJRtHJRtHJRtHJRtHJRtHJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRpGJRtHJRtHJRtHJRtHJRtHJRtHJRtGJRpGJRpGFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvJxtIJxtIJhhGJRZFJRZFJRZFJRZFJRZFJRZFJhlHJxxIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxtIJxxIJhlHJRZFJRZFJRZFJRZFJRZFJRZFJhhGJxtIJxtIFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvKh1KKR1KLyhQMjBUMi9TMi9TMi9TMi9TMjFULSVOKRxJKh5KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh1KKh5KKRxJLSVOMjFUMi9TMi9TMi9TMi9TMjBULyhQKR1KKh1KFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvKx1NLiZSVn6AW4iFWYOCWYSDWYSDWIKCXY2IP0tlKBZJLCFPKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NKx9NLCFPKBZJP0tlXY2IWIKCWYSDWYSDWYOCW4iFVn6ALiZSKx1NFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvKxxNNjRaXY2HQ1JpQk9oQlBoQlBoQk5oRFRrNjVaLB1NLiJQLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLSBPLiJQLB1NNjVaRFRrQk5oQlBoQlBoQk9oQ1JpXY2HNjRaKxxNFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvLh1OOTddUW95KxlNLBhNLBlNLBlNLBlNKxhMLh5PMCNSLyJRMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSMCJSLyJRMCNSLh5PKxhMLBlNLBlNLBlNLBhNKxlNUW95OTddLh1OFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvMB9ROzleVnd+MyZVMyVVMyZVMyZVMyZVMyZVMiVUMiNUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiRUMiNUMiVUMyZVMyZVMyZVMyZVMyVVMyZVVnd+OzleMB9RFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvMiBTPTpgVnd/NCVWNCRWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCVWNCRWNCVWVnd/PTpgMiBTFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvNCJXPztjWHeBNidZNiZZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNydZNydZNydZNydZNydZNydZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNidZNiZZNidZWHeBPztjNCJXFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvNiRZQD1lWXmCOClbOChbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbNyhaNidZNSZZNSZYNSZYNSZZNiZZNidaOChbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOClbOChbOClbWXmCQD1lNiRZFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvOSVcQz5nWnmDOypeOyleOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOyteOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOipdOCdbOitdXEp6jXmkp5G7rJa+nYixdmKQRjRmOChcOShcOyteOypeOypeOypeOypeOypeOypeOypeOypeOyteOytfOytfOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOypeOyleOypeWnmDQz5nOSVcFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvOyZdRT9oXHqEPStfPSpfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPixgPStfOyddPClePixgPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPixgPStgOihcV0V2qJS70brdzrfbz7jcz7jczrfc0Ljcx7DUfWmWQS5iOyldPixgPStfPStfPixgPixgPixgPStfOyhcOidbOidaOidaPCldPixgPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPStfPSpfPStfXHqERT9oOyZdFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvPihgR0FrXXqFQC1iQCxiQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQS5iPythPSlgSDpqQzFkPCheQS5iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQS5iOiddcV2MzLba1b3h0Lnd0bre0bre0bre0bre0bre0Lnd2cHkpI+4SDVpPSpfQS9jQS9jQC1iPSddOyVbPyxhRTVpSTlvSjtySzpyRDJoPipdQC5iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQC1iQCxiQC1iXXqFR0FrPihgFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvQClhSURtYYOKQi9jQi1jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9kQi5kQi5kb3aMmreziZykUEVwQCthQi9kQi5jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQzBlPClecV2Nz7ndz7jczLXZzrfbzrfbzrfbzrfbzrfbzrfbzrfby7TZ1r/iqJS8RjVoPipgPiVdQCthTEFwWFaCbHahg5bGlajgnavtoKXzhX/LUD54PytfQi9kQi5jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi9jQi1jQi9jYYOKSURtQClhFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvQy1mST1tVmJ9RDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRjJoPidibXCMwfDWvOrSxPbanLi2RDFnRDBnRTFnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRjJoQS1jX0p+ybPY0rrez7jc0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lndy7fa2cHjnH6vSTdsVVd/an+bibbHo9zsn8rpkqzZi5jPiI7MiInOpaP5iH/SQS1iRTFoRDFnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnRDBnVmJ9ST1tQy1mFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvRzJpRjBoRCplRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRzJpRjJoRzNpn764vezTtuDMtuHNvOrSZWOFQiplRzNqRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRzJpRzJpRjJpSTRqr5rC1b7hzLbaz7jcz7jcz7jcz7jcz7jcz7jcz7jcz7jczrnbzrjb07TfzLrauMfSf66uk+LQm+fchrHBcoSmY2STVkt/SzlvRzNqQy9lbWGnmZHpTzx3RTBlRzNqRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRjJpRCplRjBoRzJpFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvSDNrSDRrSTZsSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSTVsRC5oVUl3rtXGuujRuOTPuOTOvOzTfoqbQSllSTVsSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDNrSTVtQSxlfmmY1b7gzLXaz7jcz7jcz7jcz7jcz7jcz7jcz7jczrjbzrnb0rTezrfcucvQnd7Ghuy+kezJeaKqYW2PU0p5QytkQihiRS9nRzNqSjZuQy1jZVeYl5LnTjp1RzJoSDRsSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSDRrSTZsSDRrSDNrFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSjVuTDZuTjlvTDduTDduTjlvSzZuSjVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuTDdvRi9qW1B9td/Mu+jRuubQueXPwPDViJejRCpnTThvSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzZuSTNrUj1zvqjO07zgzrjc0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lrc0Ljd0bbfwsrQq+HCj/W3ifO7qdTMxMfagGybPSBfSjNrTDhvTDhwTDdvSzZuSzdvSDJpjYvWi4XURi9lSzdvSjVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuSzVuFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTThwSjVuQCppUDtxTjlwQStpSjVuTThvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTThwSTJsWk17sNfHuebQt+POt+LNvOvSgo2eRixqTTlwTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTThwRjFqemWW0rvfzLXZzrfbzrfbzrfbzrfbzrfbzrfazrfazrPeyb/Ut9u/pO20lvSyq9nGwcHVzLbZ2Lnhs5zEUDxzTDhvTThwTDdvTDdvTThwRzBoZ16Zo6z3ZlaWSDFoTThwTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvTDdvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzUDp0SDFvbliDyrqy5tnB5djBxrWwaVSASDJwUDp0TzlzTzlzTzlzTzlzTzlzTzlzTzpzTzhzUTt1pMO9wPDWuubQuufRvu3UbmuPSzFvUDt0TzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzUDp0SzNvrJfA18Dj0Lnd0bre0bre0bre0bre0bre0bne0bneydTHvO6zrvaws+PAx8TX0brd1Lff0bnez7rd1L7gb1iOSTJtUTt0TzlzUDp0TTVwVkR9m6vpiYrOTTVvUDl0TzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzTzlzFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvUDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0Ujx1SjJxfWmL7N3E/e/M/vHO//LO/e/M6drBeGOISjNxUTx1UDp0UDp0UDp0UDp0UDp0UDp0UTx1SjFvfIKavOvSt+POvOvSo8K7VEB4TzlzUDt0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UTt1TTZyYUqBw6zSz7jczLXZzbbazbbazbbazbXbzbTczsLPyeOzwO+quueyxcbPzbfZz7TbzrXazLfazbbazLXZ1b3gk3yrSzRwUTt1UDp0UDl0UTp0hpTHmq3mWkeDTjdxUDt1UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0UDp0FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvVDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VT14Tzd1aVKD7t/G//bR/e/N/e/N/e/N/e/M//jR6NnDZE2AUDl2VT15VDx4VDx4VDx4VDx4VDx4VDx4Uzx3Uzt3h5Kltd7MosC8Y1WFUTd1VT15VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4Vj56TDRxfGWZ18Dj0Lnd0bre0bre0bre0Lng0brd2NfC2PSoz/Osy9nD0Lzd0rnf0rnf0bre0bre0bre0bre0Lnd1r/iuaHKUTl2VT54Uzt4Ujdzfou3osbxbmagUDVyVT15VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4VDx4FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvVT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15Vj95TTZ1uaeq//bP9ujJ+OrK+OrK+OrK+OrK9ujJ//fQsqGnTjV1Vj96VD15VT15VT15VT15VT15VT15VT15VD14Uzp3Ujl3Ujp3VDx4VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT55Tzd0lX6t1b7gy7TZzrbazLXbzLXc0r/R4eKu3/Cg0uGyzcDQzbTczbbbzbbazbbazbbazbbazbbazbbazLXZ0LncxK3TY0yFUTp2Uzl1dH+nnMvmdnqtUjhzVj56VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15VT15FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvWD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WUB8Uzp5blaG+OjK/PHN/O7N/e/N/e/N/e/N/e/N/O7N/fLO8+LHaFCDVTx6WEB8WD98WD98WD98WD98WD98WD98WD98WEB8WEB8WEB8WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98Vj16rJXA1r/i0Lncz7jg0bne4c/F9vKh7fCj29bA0Lne0bje0brd0bre0bre0bre0bre0bre0bre0bre0bre0bre0Lnddl2UUDR0doSnnNjjf5K5Vzx5WD97WEB8WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98WD98FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvWUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+W0N/UDd5nome/fLN+OrK+evK+evK+evK+evK+evK+evK+erK+/LNl4ObTzV4XEN/WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUB9WkF+u6XN0rvdzLXd0brX6NS3/fCY7OOr1cXNzLPfzrfazrfbzrfbzrfbzrfbzrfbzrfbzrfbzrfbzrfbzrfbzLbZ1b3giW6ja4CemN7bf5i3WUJ/WT99WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+WUF+FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXkWCUjh8xLKy//jQ+uzL/O7M/O7M/O7M/O7M/O7M/O7M+evL//rSuaatUzh8XkWBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBWkGAYUeEx6/Vz7ri177S8tev/+qb6ti5073Zzrbg0Lrc0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lndzrrc0bfd0bvemrjCj+DPgaO3XUSCW0GAXESCXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBXEKBFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkWCXkSDXEOC18a7//bP+evK++3L++3L++3L++3L++3L++3L+evK//bPz723XkSCXkSCXkWCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkWCXEKBalCLx7HZ3sHN99al+t2i4MrFzrfezrfdz7nbz7jcz7jcz7jcz7jcz7jcz7jcz7jcz7jcz7jcz7jczbnb0bbdy7rao9XKjevJfJ6uXUWCXUOCXkaEXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCXkSCFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYUaEXkOEZ0yH3s6+/vPO+erK+uzL+uzL+uzL+uzL+uzL+uzL+evK/fPN2cm8ZEqGX0OEYUaEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYkaEXkOCaE6P3LrD/dKk9NKq2cDOzLXfz7jbz7jbzrfcz7jcz7jcz7jcz7jcz7jcz7jcz7jcz7jczrjbzrnb0rXexr7Xmt7Di/LCjq23YEWEYEOEYEaGYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEYEWEFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHZEiHYUaGak6L4dHB/vXP++zL/O7M/O7M/O7M/O7M/O7M/O7M/O3L/vXP28y+Z0yKYkaGZEiHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHZEiHY0iIX0WHuY2e/c2l8cmz1b3Yzrfh0brc0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lrd07bgwcnTmey9hfK4vtbZnH+0XT+CZEuJY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHY0eHFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0mIY0iIZkuJ28q9/vPN9+nJ+evK+evK+evK+evK+evK+evK9+nJ/vPN08K5ZUqJY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIZEiIY0iIYUaIuomc/8Wo6sK3z7fXzLXdzrfazrfazbbazbbazbbazbbazbbazbbazbbazbbazbbazbfazrbbzrTcvM7KnO62lO+4uMbP2L7imoCzXEGDZUqJY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIY0iIFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0uNaUyOXkKJ0L65//nR++3M/e/N/e/N/e/N/e/N/e/N/e/N++3M//rRxrK1YUSKaUyOZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0uNZ0qNZUmMwYmg/8OuvY2fxKvT073h0brd0bre0bre0bre0bre0bre0bre0bre0bre0bre0bre0bre0bjgz73bu9/Bpvaxque/ycLZ0rbe2cLjlHuwX0KHaU2OZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNZ0qNFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNaU2OXkGJsZ2s//LN9+jJ+OrK+OrK+OrK+OrK+OrK+OrK9ujJ//TNqpSpXD+JaU6OZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNaEuNZ0uNZEqNvYOf/7ittoWdZEiNt6DL0brdzLXZzbbazbbazbbazbbazbbazbbazbbazbbazbbazbXbzbTbycbNuueyrfCtttjBzLjZz7TbzLba0Lncim+nYUWIaEyOZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNZ0uNFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbU+SZkiQim+e/vLO/u/N/vDN/vDN/vDN/vDN/vDN/u/N/vHO+uvLh2ydZ0iQbU+SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6RZEqRsnih/7Kyv4aiaUyRaEqPrZPC1sDi0Lnd0bre0bre0bre0bre0bre0bre0bre0bnf0Ljf0bzc0NnCxvWrvvCyx9DN0rnf0rnf0bre0rvfzrbcgGOhaEqPbU+TbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SbE6SFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+Sbk+SbU2RbU+S1sS8/vLN9+jK+evK+evK+evK+evK9ujK/vPN0b+6aUqRbk+SbU6SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU6SblCSZkuRomye/6WxvoGiaEyRblCTaEmOl3yy1L3fy7TZzbbazbbazbbazbbazrfazbbazLTdzrba0cTM1OetzvClx+C4y73VzrTczbbazbbazLXaz7ncwqvScVSVbE6RbU6SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SbU+SFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWclOXaUiTmH2l+vHN/vHN++3M/O7M/O7M++zM//HO+fHNkXaiakuTclOWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGVcFGVcVGVcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWclGWa0+UjF+b/5yz1YmpcVGWcFGWc1OWa0ySiWyn0bre0Lnd0Lne0Lre0brd0brdz7jgz7fg1cDX4dq75vag2+6r0tXE0Lnf0bne0Lrd0bre0Lnd0Lnc1b7htJvIbU2TclKWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWcVGWFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXcVKXc1SXbEyUspmv/vDM/vPM+uzL+uzL//PN/O/LrpatbEyVc1SXcVKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXcVKXclKXdFOaclKXcVKWclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXcVGXdVOY3oat542ueFWYb1GWc1OXclOXcVGXdlaawajQ0brdzbbaz7fazrfby7Xf0rvV38vD8uyh7fGe3Nu20MHRzrPfzrjazrfbzrfbzrfbzrfbzbba073flnqzbU2Uc1OYclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXclKXFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvdVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSac1Kaspqx4tTD9+nK9ujK4dPDrpavcVCZdVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadFSadVSbdFSaak6Mc1KZdlWddFSZdVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadFSadlWablGZtW6n/JO1lGOgb1GZd1WadFSadVSadlWbb06Wq5DB17/fzrfbzLfh0brb3sXK8tyu//OX8ueq283G0Lfez7fe0Lrbz7ncz7jcz7jcz7jcz7jc0brey7TZgmKkcVGYdVWbdVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSadVSaFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acdlWcd1acd1adbkyZiGmioYaroIWrhmeibkuZeFedd1acdlWcd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acdlWceFeeXEd+UUJralCDclOVeVegdlWbd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acc1ScgFme9Ia0wHSqb1KbeFecd1Wcd1acd1aceVidd1WbiGipybTe0rra3sHI7c60/+Gd+OCl49DA1L7WzLThz7nbz7nbz7jcz7jcz7jcz7jcz7jczrfb1L3fsJXGdFKad1addlWcd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acd1acFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMveFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeVeee1qfdVOdcE2bcE2bdlSde1qfeVeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeee1igX0mDRDpkTT9qZU93Z1B+b1OReliieFedeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeVeecVWdpGWm9YS0hVygd1eeelieeliee1meeliedFSdbU6dg2Cgz6m778a3/NCg/Nah5su917/QzLXezbbdz7nazrfbzrfbzrfbzrfbzrfbzrfbzrjbzrfbzrjcjm+tdVObeVieeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeeFeeFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhe1mhfFmhfVuiflyiflyifVuifFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhe1mhfVujY0uFRjtlRztnRztnYkx4alJ7Z1B6bVKLfVmjfFmhe1mhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhdFegwnCt2XixclafeViheFehd1ahclOgelmhn3GlyZGo5auq/8Sm/82p58TA2b/Tz7nezrfg0brc0brd0Lnd0Lnd0Lnd0Lnd0Lnd0Lnd0Lndz7jc1b7gs5jIeVWffFqie1mhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhfFmhFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhf1ykZEyGRjtkRjtmRztmRDpkWEVwaVJ8aFB6Zk95aVCDelmfflqjfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfVqhdligsmqq9IC1rm2pm2amomynr3SozIeq4pir8air/7us8rSqtoiisI+60rvdyrTdzbbazrfazbbazbbazbbazbbazbbazbbazbbazbbazLXaz7ncx7DWh2epeligfVqifFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhfFqhFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvgF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ng16qaE6LRztmRztmSDxnSDxnRztmUEFralJ8aVJ8alJ8aVF6aFF+eFecgl6qgF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngV2nflunjGCo8YC3/oq3+I21+5O0/Zuz/6Wy/6iw1pSso3WpiGKof1unf12qvKLQ1b/g0Lnd0bre0bre0bre0bre0bre0bre0bre0bre0bre0bre0rremnq4fFilgV6ogFyngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2nFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvgF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2nf12mf12mg16qak+NRjplRjtlRztmRjtlRjtlRTtlSDxmZE13aFF7Z1B6aFB7aFB6ZE96clWSgF6ogF6of12mgF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2nfV2njmGovnKtznuvx3ytu3mrm2uphWCngV6nfVumfFumf12nflylhmWrvqXQ0LrbzbbbzbXazbbazbbazbbazbbazbXazbbaz7jbzbfboIO8fFmkgF6ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2ngF2nFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrh2GvbVKRRztmRzxmSDxnSDxnSDxnSDxnSDxnRjtmXUl0bFN9alJ8aVJ8alJ8alJ8ZlB5blOLgl6phmGthGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrg1+rg1+rg1+rg1+rg1+rgl+rgl+rg1+rhGCrhWCrhWCrhWCrg16qimWuu5/P0bvf073g07zf0rvf0rvf07zf1L3g0rzfzLTbn4C9glyphGCrhWCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrhGCrFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGph2KtbFKPRjtkRjtlRjtlRjtlRjtlRjtlRjtlRztlRDpkUkJtaVF7aFB6aFB6aFB6aFB6aFF7Zk94aFCAflyghmKshWGrhGGphGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGCqg1+pn4G8wKbRx67WyrLYyrPZybHXxazVsZbJjWmvgl2ohGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqhGGqFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStiWSsjWWxclaURzxnRztmRzxmRzxmRzxmRzxmRzxmRzxmRzxmRztmTD9pZ1B6aVJ8aVF7aVF7aVF7aVF7aVJ8aVJ6Z097fFubimSujGWviWOsimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimSuh2Csh2GsmHW3pIPApobBoH68jmqxhV6piWOtimSuimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStimStFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvi2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2WtjGWti2Ssj2ewdFaURzxmRjtlRztnRztmRztmRztmRztmRztmRztmRztmRztmRjtlYEx2aVJ8aFF7aFF7aFF7aFF7aFF7aFF7aVF7ZE12c1aOiGOpj2ewimSri2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2WtjGWtjGatjWatimOsiGGriGGqiWKrjGWtjWeujGWti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2Wti2WtFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvjmitlGuzeVuXST1oRztmSDxnRzxmRzxmRzxmRzxmRzxmRzxmRzxmRzxmRzxmRjtlV0Zwa1J8aVF7aVF7aVF7aVF7aVF7aVF7aVF7alJ9ZU52b1SHhmOklGuzj2iuj2mukGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkWqvkWqvkGqvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvkGmvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwkmqvl220e1uZSj5pRjplSDxnRzxmRzxmRzxmRzxmRzxmRzxmRzxmRzxmRzxmRzxmRTplT0BraVF7aFF7aVF7aVF7aVF7aVF7aVF7aVF7aFF7alJ9Zk94aVF/gF+blm2zk2uvk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwk2uwFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlGyvmm+0gWCdTD9rRjplSDxnRztmRztmRztmRztmRztmRztmRztmRztmRztmRztmRztmRjtlSTxnY013aVF7aFF7aFF7aFF7aFF7aFF7aFF7aFF7aFF7aVF8Z1B5Zk96eVuSlWywlm2xlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywlWywFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmXCynHG1jGalTT9rPzZeRjtlRzxmST1nSDxnSDxnRzxmRzxmSDxnST1nSDxnRzxmRzxmRzxmSDxnRjtmXUpza1N9aVF7aVF7aVF7aVF7aVF7aVF7aVF7aVF7aVF7alJ9alJ8ZE52dVmLmm+ymnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzmnCzFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxm3Kylm6ti2ijf1+YZ0+CUEBuQTZiQzhjRTpkRjtlRjtlRjplQjZkQzhkRzxmRjtlRjtlRjtlRDpkUkNtaVJ8aFB6aFB6aFB6aFB6aFB6aFB6aFB6aFB6Z1B6ZU55Ykx2dFiJkGqmmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxmnGxFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvoXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0ona1pXi4o3i2nXGyo32yp5GshXGUYFJ6SDxoRDhlUUZrmY2BgHR4QTVkST1nSDxnSDxnRztmSz5paFF7aVJ8alJ8alJ8alJ8alJ8aVF7aFB6aFB7aVN8kHqbpoOznXGxo3e3oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0oXW0FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXWzoHWyoXezoXO0qYO2u6O6tp24uaK1w7Cp1seb7uOZ//mgnpKBPTJjRjtkQzhjRTpkRjtlRzxmX0t1alJ8ZU56Y0t5Y0t5Y0x5Z1B8bViAmoSjtp24tp+4rIi3oXSzoXayoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazoXazFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvpnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnu2pXe2rIW3u6S7uqG79umj//af//Sg/vKg//qfy7qjfWqTZFV7UENtSz9pRjllQDVhV0RvalF8cFp8emN/dmB/fGiFrJSsv6W+uqG7u6K8u6O7r4q4pXi2pnu2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2pnq2FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvp3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3u1pni1rIW2t6C4t5648+af+u+c+e2d+Oyd/fKb2MWstp68vaW9q5SxkHyccGCFWUtzWElxYkt7wbCT/fSe9eii8+al6tulwaq0tZy5tp64t5+4roq2pni1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1p3q1FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvrH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH+4q3y4sIi5uqO7uqG79+qi/fOe/fGf/PCf/vad2settJy7uaC5uqG7vaS9wajBuaC6l4Ogj3mf3Muq/PSd+++e/PGe/PCfyLO1tp27uaG7uqK7so25q3y4rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64rH64FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvrn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rX23sYi4t6G5uJ+59Oeg+/Cd+u6e+e2e/fOc2MWss5u7uKC5t565tZ24tJy2tJy3vKO8uqC+28qq/PKd+e2e+u+e+eufxrC0tZy6uJ+5t6C5so24rX23rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3rn+3FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvsoK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5sYC5s4u4uKK6uZ+69eih/PGd+++e+u6e/vWc2castJy7uaG6t5+5uaC6vKS9v6a+uaC5s5q63cyr/fOd+u6e+/Ce+u2fx7G0tp27uaC6uKG6tY66soC5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5soK5FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvtoW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toO5t4y5uKK6uaC69umh/PKd/PCe+u6f/fSd2cattZy7uaC6u6O8spm1n4aoinKapY2suKC+3Muq/fSd+++e/PGe++6fx7G0tp27uaC6uKG6t5C6toK5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5toW5FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvt4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4O5t425t6C5uKC59Oeg+++d+eye+e2d//mZ2Marspq6u6O7nYandV2MbVWGXkd8mIGkuaC+2smp/PKc+e2d+u+d+eyexbCztZy6uJ+5t6C5t5G5t4S5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5t4a5FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvvYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYm9vJC8uaK7u6K79+qi//Wd//Wd8uSk18Suv6e4uJ+6v6a+kXifX0d9Zk6CZEyBnYWnu6LA3cur/vWe/PCf/fKf/O+gyLO1t568u6K7uqK7u5S8vYm9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9vYq9FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvvYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYq7u5G6tZ+4t5+48+ef59mlybSwu6W1tZ24tJy5tZ23u6O7knqfY0t/Zk+CYkt/moOluJ+92smo/PKb+O2c+e6c+OuexK+ztJu5t5+4tp+4upO6vYq7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7vYu7FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvw4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/xI6/wJS+uaK7u6G7wam5vKS6uJ+8uJ+8uqG7uqK7uaC6v6a+lHyhZEyBaFCEZEyBnYSnvaTA0b2x7Nyn7d+l9eej+OuiybO1t568u6K7uqK7v5e9xI6/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/w4+/FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvwo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9w469v5O8tZ+4tp64tZy4tZ24tp64tp64tp64tp64tZ23u6O7kXmfYUp+ZU6BYUp+mYKlu6O7tZ23tp64tp64tp64t5+4tp64tp64tp64tp+4vZa7w469wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9wo+9FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvyZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTBypPBxZe/uaK7uqG7uqG7uqG7uqG7uqG7uqG7uqG7uaC6v6a+lHuhY0yAZ1CDY0yAnISnv6a/uaC6uqG7uqG7uaG7uaG7uqG7uqG7uqG7uaK7wpm/ypPByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTByZTBFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvyZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+ypO+xJi8tp+4tp64tp64tp64tp64tp64tp64tp64tZ23u6O7kXqfYkp/Zk6CYkp/mYKlu6O7tZ23t564t564t564t564tp64tp64tp64tp64wZm8ypS+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+yZW+FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jC0ZjCyJvAtqG5uaC6uaC6uaC6uaC6uaC6uaC6uaC6uJ+5vqW9k3uhY0uAZ0+DY0uAm4SnvqW+uJ+5uaC6uaC6uaC6uaC6uaC6uaC6uaC6uKC6xZy+0JjCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCz5jCFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMv0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0prCzZrAup66tZ+4t5+5t5+5uJ+5uJ+5uJ+5uJ+5t564vaS8knqgYkt/Zk+CYkt/moOmvaS9t564uJ+5uJ+5uJ+5uJ+5uJ+5uJ+5uJ+5t5+5xZy90prB0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrC0ZrCFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMv1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD05vC0prC0prC0ZrB0ZnBzJrAv567tqC5tp64uJ+5uJ+5uJ+5uJ+5t564vaS8knqgYkt/Zk+CYkt/moOmvaS9t564uJ+5uJ+5uJ+5uJ+5uJ+5uJ+5uJ+5t5+5yJ2/1pvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvD1JvDFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMv2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F157E1Z3D1Z3D2J/F26HG3qLI4KTJ46bL5KXLz5zAvZy5vqS9t5+5uaC6uaC6uaC6uJ+5vqW9k3ugY0uAZ0+DY0uAm4OmvqW+uJ+5uaC6uaC6uaC6uaC6uaC6uaC6uaC6uKC6y5/B2p/G2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/F2J/FFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMv15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/D3aLG5qfL4aTJz5q/vY+0q4WqnHuhiHCVeGaNcWGHaV2Ei3ubu6K8tp64t564t5+5tp23vKO7kXqfYkt/Zk+CYkt/moKlvKO8tp24t564t564t564t564t564tp64tZ64tZ64yZ+/2Z/E15/D15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/E15/EFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMv56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ5qbI66vMtYuvdGOKa16FZVqCX1Z+WFN6U093TExzSElxSkpySkpzUE11fnOUuqG8u6K8uaG7uaC6v6a+lHuhY0yAaFCEYkqAm4Onv6a/uaC6uqG7uqG7uaG7uaG7uqG7vKO9v6W+vKK8z6HB6qnN6KnL56jK56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJ56fJFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMveXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXmseXqsenuvcWybWFF5SkpySUlxS0pyTEtzTkx0T011UU52Uk52Uk52Uk92UE10TUtzbWSIsJm0uaC6tJ23u6O7kHmfYEl+Y0x/c1yLpo6tuaC6tp24t5+5uJ+5uJ+5uaC5rZayj3+dcWeKXVh+XlZ+ZVyDa2WRcm+geHmseXqteXqteXqteXmseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqseXqsFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OpaHWrXWSVTUx1T011Uk93U093U093Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk92TktzZV6DrJazvaO9vqW+l3+kg2qWqpGxu6G8vaO9vKK8uqG7uJ+6pZGthXeYZl+EVVJ5U093UE11Tkx0TUx0TUx0TU11Tk53T1B6VVmFX2eXZ3OpaHOpZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3KoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoZ3OoFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvaHKmaHKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaXKmaHKmaHKmaHKmaHKmaHKmaHGlaHKmaXOnXmKSUE11UU11UU52UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UU11UU11TUt0WlV7nYmnuqC6uaC7u6K7t5+5s5u2q5Wxk4KheG2PWVR6T0x0T0x1T0x0T0x0UE11UE11UU52UU52UU52UU11UE11UE11UE11UEx0XF+OaHKnaHKnaHGlaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHOmaHOmaHOmaHOmaHOmaHOmaHOmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmaHKmFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvaHKmZ3KmcnOneXSoeHSoeHSoeHaoeHaoeHaneHaneHaneHeneHeneHeneHeneHeneHeneHeneHeneHineHineHineHineHineHmneHmneHmneHmneHmneHqneHqneHqneHqmeHqmeHumeHumeHumeHumeHumeHumeHumeHumeHumeXymdXqmZ3KmaHKmaHKmaHKmaHKlaHOnaXOnXmORUU12Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93UE11VFB4loSjs5u2pZCti32ccGeKU094TUtzT011UU52Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93UU10XF6LaHKmaXOnaHKlaHKmaHKmaHKmaHKmaHKma32obIGpbH6pbH6pbH6pbH6pbH6pbH6pbH2pbH2pbH2pbH2qbH2qbnyqbnyqbnyqbnyqbnyqbnurbnurbnurbnurbnurbnurbnusbnusbnqsbnqsbnqsbnqsbnqsbnmubnmubnmubnmubnmubniub3iub3ivb3iwanOoaHKmaHKmaHKmaHKmFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvZXCiZHCia3Cjb3Gjb3Gjb3Gjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Kjb3Ojb3Ojb3Ojb3Ojb3Ojb3Sjb3Sjb3Sjb3Sjb3Sjb3Wjb3Wjb3Wjb3Wib3Wib3Wib3Wib3Wib3Wib3Wib3Wib3Wib3Wib3Wib3aibXWiZHCiZXCiZXCiZG+iZXCjZXCjWl6LT010UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52T011Uk52XVd9SklxS0lyTkx0UU52Uk52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UEtzWFuGZG6gZXCjZG+hZXCiZXCiZXCiZXCiZ3ejZ3mkZ3ikZ3ikZ3ikZ3ikZ3ikZ3ikZ3ekZ3ekZ3ekZ3elZ3elaHalaHalaHalaHalaHalaHWlaHWlaHWlaHWlaHWlaHWlaHWmaHWmaHWmaHWmaHWmaHWmaHWmaHSnaHSnaHSnaHSnaHSnaHOnaXOnaXOoaXOoZnCjZXCiZXCiZXCiZXCiFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvZHCiZHCiY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iY2+iZHCiZHCiZG+iZXCjZXCjW16LUU11Uk93UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52Uk93Uk93UU52U1B4U1B3Uk93UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52Uk93UEx0WFqGZG6gZXGkZG+hZHCiZHCiZHCiZG+iZG6iZG6iZG6iZG6iZG6iZG6iZG6iZG+iZG+iZG+iZG+iZG+iZG+iZG+iZG+iZG+iZG+iZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+hZG+iZHCiZHCiZHCiZHCiFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm+gYm2eWFuHUE10UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52Uk52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU93UEx0VVeBYWucY2+gYW2eYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fYm6fFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2eYWubV1qFUEx0UU53UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU53UEx0VVaAYGiYY26fYWydYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dYm2dFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYW2dWmCNUEtyUk93UU53UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52Uk93UE10VFN9XmeXYW6fYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycYGycFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqaXGeWWF6JUU52UE10UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UE10UlJ7WmORX2uaXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZXmqZFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWyaXWuaWmSRVFN8UU11Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk52UU52UU51WF6JXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZXWuZFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeVWmeWW2eXWmWUVViCUE10UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE93VViDWmSRWmaUWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWWmeWFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvWmeVWmeVWmeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWeVWWiWWWiWV1+LUlB5Uk52Uk52Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk52UU52Uk93UlF5VluGWWWTWmiVWmiWWmiWWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVWmeVFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvV2SRV2SRV2SRWGWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWWSWWaSWWaSWWaSWWaSV2WSVmKPUlR9UE11UE11UE52UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE11UE52UE11UEx0UU52UVF6VFuEV2SQV2WSV2WSV2WSV2WRV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2WSV2SRV2SRFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvVmWSVmWSVWWSXmaUaGmXZ2mXZ2qXZ2qXZ2qVZ2qVZ2qVZ2uVZ2uVZ2uVZ2uVZ2uVZ2uVZ2uVZ2uVZ2yVZ2yVZ2yVZ2yVZ2yVZ22VZ22VZ22VZ22VZ22VZ26VZ26VZ26VZ26UZ26UZ2+UZ2+UZ2+UZ2+UZ2+UZ2+UZ2+UZ2+UZ3CUZ3CUZ3CUZ3CUZ3CUZ3CUZ3KUZ3KUZ3KUZXCUVmWSVmWSV2WTU1qFUlB4UU11Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93Uk93UU52UU11Uk93UlR8VFuGVWKRVWOSVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWORVWSRVWSRVWSRVWSRVWSRVWSRVWSQVWSQVWSQVWSQVWSQVWSQVWSQVWSQVWSQVWSQVWSQVWSQVWSRVmWSVmWSFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvVGKOVGKOU2KOWGOQXmWRXmWRXmWRXmWRXmWQXmWQXmWQXmaQXmaQXmaQXmaQXmaQXmaQXmaQXmaQXmeQXmeQXmeQXmeQXmeQXmeQXmeQXmeQXmeQXmeQXmiQXmiQXmiQXmiQXmiQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmmQXmqQXmqQXmqQXGmQVGKOVGKOVGKOVGSQU16IUVJ6UU11UU12UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU52UU11UEx0UU93UVN8U1uFU2OOVmaQWW2RWWyRWWyRWWyRWWyRWGyRWGyRWGyRWGyRWGySWGySWGySWGySWGySWGuSWGuSWGuSWGuSWGuSWGuSWWuSWWuTWWqTWWqTWWqTWWqTWWqTWWqTWWqTWWqTWWmTWWmUWWmUWWmUWWmUWWmUWWmUWWmUWWiUWWiVWWiVWWiVWWiVWWiVWWiVWWeVWWeVWWeVWmeVWmeVWmeXWGWTVGKNVGKOFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvU2ONU2ONU2ONUmONUWONUWONUWONUWONUWONUWONUWONUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUWKNUmKNU2ONU2ONU2ONU2KNU2SPU2GMUVaAUU92UU51UU93UU52UU52UU52UU52UU52Uk92UU52UU52UU52UU52UU93UU93UU93UU93UU93UU93UU53Uk93Uk93UU93UU93UU93UU93UU93UU93UU93UU52UU11UVB3UlV9U1yGU2SOU2WPUmGMVmiOXXeSXHaSXHaSW3aSW3aTW3aTW3aTWnaTWnaTWnaUWnWUWnWUW3SUW3SVW3OVW3OVW3OVW3OVW3OVW3OVW3OVW3OWW3KWW3KWW3GXW3GXW3GXW3GXXHGXXHGXXHCXXHCYXHCYXG+YXG+YXG+YXG6ZXG6ZXG6ZXW6aXW2aXW2aXW2aXW2aXW2aXWyaXWybXWybXmybXmybXmydWmiXUmKMU2ONFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvUWGMUWGMUWGMUWGMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWKMUWGMUWGMUWGMUWGMUWGLUWKMUWKMUVqEUVF6UU11UU52UU52UU52UU52UU52UU11UU52UU11UU11UU11UU11UU11UU11UU11UU11UU11Uk11T0t0UEx0Uk11UUx0UUx0UUx0UUx0UUx0UUx0UVB4UVV+UVyFUWKMUWONUWGLUWGLUWKMUGGLT16LT16LT16LT16LT16LUF6LUF6LUF6LUF6LUF6KUF6KUF6KUF6KUF6KUF6KUF6KUF6KUF6KUF6KUF+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+KT1+JT1+JT1+JT1+JT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJUGGKUWKMUWGMFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2CJT2KLT12GUVR8UU52UU93UU93UVB4UVB4U1N5UFF5UVF6UFJ6UVJ6UVN7UVN7UVR8UVR8UFR8UFV8TVJ8X2GAbW+CTVR9UVZ+UFd/UFeAUFiAUFiAUFiAUFyDT2GJT2GKT2CJT2CJT2CJT2CJT2CJT2CJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGJUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGGKUGCJT2CJT2CJFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvTmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITl+HTmCJTl+HT1uDTlyETlyETlyFUF6Ed36KWWaGTFuFT12FTl6FTl6GTl6GTl+HTl+HTl+HT1+HSlyHYW+Kho+PUWKITWCITmCJTmGJTmGJTmGJTmGKTmGJTmCHTl+HTmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCITmCIFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FS1+GTF+GTF+GSl2GVGaHgoyOU2SHSl2GTF6GTF6GTF6FTF6FTF6FTF6FTF6FTF6FS16FS16EgYmMYG6IR1qETV6FTF6FTF2FTF2FTF2FTF2FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTV6FSFuEX22IgIiNSVyFTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTV+FR1qEcXyKdoGLSFuETF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FTF6FFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSVyBQ1aAZHGFdoCJRFeASVuBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSVuBRliBVWWDgouKTF2BSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBSFqBFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVyBRViAcHyJa3eHRVeASlyBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBfoeKYW+GRFeASlyBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBSVuBFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvRVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9Q1Z8eYOGW2qBQVR8Rll9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9Rll9P1N8aXWEc3+GQVV8Rll9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvRVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9Rll+foeHUmOAQ1Z9Rll9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9Rlh9Q1d9UWJ/gIqIS15/RFd9Rlh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9RVh9FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvQ1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1d7QFV7Tl9+eYOFSFp8QlZ7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1d7QVV7eIKFXGyBP1N6RFd7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7Q1Z7FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvQlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5Q1d5PVJ4Wmp+dH+EP1R5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5Q1d5PVJ4YnGAdICDPlN4Q1d5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5QlZ5FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvQFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QVZ3OlB2Y3J/bHqBOlB2QVZ3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3PlN2Sl55fIaDSlx5PlN2QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3QFV3FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvPlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1P1R1OlB1aXd/YG58OU90P1R1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1P1R1O1F0c3+BXGt7Ok90P1R1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1PlN1FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvPVN0PVN0PVN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PlN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PFJ0doGAUmR5OU9zPlN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PlR0OU9zWmp6dICBOlBzPlN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0PVN0FCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvO1FxO1FxOVBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOFBwOE9wOE9wOE9wOE9wOE9wOE9wOE9wOE9wOE9wOE9wOE9wOE9wOE9wOlBwO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxSFx0PlRxOlBxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxOE9xRFdzeYN/Rlp0OE9wPFFxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxO1FxFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvO1FxN1BwT1Z4XVp9Wll8Wlp8Wlp8Wlp8Wlt8Wlt8Wlt8Wlx8Wlx8Wl18Wl18Wl18Wl18Wl18Wl18Wl58Wl58Wl58Wl98Wl98Wl98WmB8WmB8WmB8WmB8WmF7WmF7WmJ7WmJ7WmJ7WmN7WmN7WmN7WmR7WmR7WmV7WmV7XWZ7SVp1N09wO1FxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxN09wOVBxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxO1FxN09wY3F6Sl51N09wOlFxOlFxOlFxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlBxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFxOlFwOlFwOlFwOlFwOlFwOlFwOlFwOlFwOlFxOlFxOlFxFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvN01tN01tOU5uO05vOk5uOk5uOk5uOk5uOk5uOk5uOk5uOk5uOk5uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uOk9uO09uOU5uN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tOE5tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tN01tOE5uOE5uN01tN01tNkxsPldxTGp5Smd4Smh4Smh5SWh5SWh5SGh5R2h5R2h5R2h5Rmh5Rmh6RWh6RWh6RGh6RGh6RGh7RGd7RGd7RWZ7RWZ8RWV8RWV8RWV8RWV8RWV8RWR8RmR8RmR9RmN9RmN9RmN+RmN+RmN+RmJ/R2J/R2J/R2F/R2GAR2GAR2CAR2CAR2CAR2CBR2CBR1+BSF+CSF6CSF6CSF6CSF6DSF6DSF2DSF2DSF2DSVyDSVyDSlyGQld8NUxsN01tFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvN05tN05tNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sNk1sN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tNk1sN01tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tN05tFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqNUtqFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpM0tpFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmMklmFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvMEllMEllMUtmMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMEllMUtmMEllMEllFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvL0hjLkZiK0BfLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjLkhjK0BfLkZiL0hjFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvK0RgMlFnRXJ5LUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhLUZhRXJ5MlFnK0RgFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvKUFeNlhqVI+IK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgK0ZgVI+INlhqKUFeFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvKEFcNFVnUIiDKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkVeKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKURdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkRdKkVeKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReKkReUIiDNFVnKEFcFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvJkBaMlVmT4mCKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcJ0NcNk5iO1JiOlFiOlFiOlFiOlJiOlJiOlJiOlJiOlJiOlJiOlNiOlNiOlNiOlNiOlNiOlNiOVNiOVNiOVNiOFNiOFNiOFNiOFNiN1NiN1NiN1NiN1NiNlNiNlNiNlNiNlNiNVNiNVNjNVNjNVNjNVNjNFNjNFNjNFNjNFNjM1NjM1NjM1NjM1NjMlNjMlNjMlNjMlNkMVNkMVNkMVNkMVNkMVNkMFNkMFNkMFNkMFNkMFNkMFNkMVRlLUxhJ0NbKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcKERcT4mCMlVmJkBaFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvJT1YMVNkToeBJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJkBaNktgOk9hOU5hOU5hOU5hOU9hOU9hOU9hOU9gOU9gOU9gOVBgOVBgOVBgOVBgOVBgOVBgOFBgOFBhOFBhN1BhN1BhN1BhN1BhNlBhNlBhNlBhNlBhNVBhNVBhNVBhNVBhNFBhNFBiNFBiNFBiNFBiM1BiM1BiM1BiM1BiMlBiMlBiMlBiMlBiMVBiMVBiMVBiMVBiMFBiMFBiMFBiMFBiMFBiL1BiL1BiL1BiL1BiL1BiL1BiMFFjK0lfJkBZJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaJ0FaToeBMVNkJT1YFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvIz1XL1NjTYeAJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJEBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUBYJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZJUFZTYeAL1NjIz1XFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvITtTLlFgTYZ/JD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WJD9WTYZ/LlFgITtTFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvHzpRLFBfS4Z+Ij5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5UIj5US4Z+LFBfHzpRFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvHjlQLE9eS4Z9Ij9UIj9UIj9UIj9UIj9UIj9UIT5TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT1TIT5TIj9UIj9UIj9UIj9UIj9UIj9US4Z9LE9eHjlQFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvHDhNKk5cR394GjRMGzRMGjRMGjRMGjRMGjRLHTlOHz1RHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHzxQHz1RHTlOGjRLGjRMGjRMGjRMGzRMGjRMR394Kk5cHDhNFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvGzdMJ0xZVZmGN2ZoNWRnNmRnNmRnNWRnOGdpKE1ZGzhNHjxQHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHTtPHjxQGzhNKE1ZOGdpNWRnNmRnNmRnNWRnN2ZoVZmGJ0xZGzdMFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvGzhNH0BRTY1/U5aFUJGCUZKDUZKDT5GCVZmIM2BkFzNIHTtOHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHDpNHTtOFzNIM2BkVZmIT5GCUZKDUZKDUJGCU5aFTY1/H0BRGzhNFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvGjlLGjlLIENRJElVJElVJElVJElVJElVJUpWH0BPGThKGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGjlLGThKH0BPJUpWJElVJElVJElVJElVJElVIENRGjlLGjlLFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvGDdJGDdJFjRHFTNGFjNGFjNGFjNGFjNHFTJGFzVIGThKGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGDdJGThKFzVIFTJGFjNHFjNGFjNGFjNGFTNGFjRHGDdJGDdJFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFzdIFzdIFzhIFzhIFzhIFzhIFzhIFzhIFzhIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzdIFzhIFzhIFzhIFzhIFzhIFzhIFzhIFzdIFzdIFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMvFCMv");for(let i=0,j=0;i<raw.length;i+=3,j+=4){img.data[j]=raw.charCodeAt(i);img.data[j+1]=raw.charCodeAt(i+1);img.data[j+2]=raw.charCodeAt(i+2);img.data[j+3]=255;}g.putImageData(img,0,0);}
      textures.set(key,cv);
    }
    const n=tri(p,[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]],"#ffffff",{texture:key,glow:.95});n.p=[x,y,z];return n;
  }
  // One shared translucent sky artwork, world-anchored behind the offshore
  // castle. It is sampled only by the sky shader (or the software backdrop).
  const rainbowPlane={left:-40,right:10,bottom:-2,top:25,z:-54};
  function rainbowTexture(){
    const key="nacreous-rainbow";if(textures.has(key))return textures.get(key);
    const cv=canvasOf(1024,512),g=cv.getContext("2d");
    const cx=512,cy=480,rx=412,ry=370;
    g.save();g.translate(cx,cy);g.scale(rx,ry);
    const arc=g.createRadialGradient(0,0,0,0,0,1.15);
    for(const [r,c] of [[0,"#e4a1ff00"],[.68,"#e4a1ff00"],[.735,"#e4a1ff22"],[.78,"#e4c4ffbc"],[.82,"#b8b4ffe0"],[.86,"#a3e8ffed"],[.90,"#b7f7d5ef"],[.94,"#fff4b5f5"],[.98,"#ffd2a9f0"],[1.02,"#ffb4d9e8"],[1.06,"#ffc9e76a"],[1.15,"#ffd5ed00"]])arc.addColorStop(r/1.15,c);
    g.fillStyle=arc;g.fillRect(-1.2,-1.2,2.4,1.35);g.restore();
    // Soft nacreous wisps along both shoulders and the feet, not a sky wash.
    const puffs=[[125,410,110,36],[178,440,140,32],[82,369,86,25],[230,426,120,27],[854,417,132,36],[925,448,103,30],[778,446,105,23],[887,356,92,24],[290,190,85,17],[735,180,90,19],[535,104,115,15]];
    const cols=["#fff3dc","#e6d4ff","#bceaff","#ffe1ef","#d6faeb"];
    puffs.forEach(([x,y,w,h],i)=>{g.save();g.translate(x,y);g.scale(w,h);const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,cols[i%5]+"bc");grad.addColorStop(.38,cols[(i+1)%5]+"77");grad.addColorStop(1,cols[i%5]+"00");g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();});
    // Feather the lower edge and leave the original horizon untouched.
    g.globalCompositeOperation="destination-in";const fade=g.createLinearGradient(0,0,0,512);fade.addColorStop(0,"#ffffffff");fade.addColorStop(.80,"#ffffffff");fade.addColorStop(1,"#ffffff00");g.fillStyle=fade;g.fillRect(0,0,1024,512);g.globalCompositeOperation="source-over";
    textures.set(key,cv);return cv;
  }
  let rainbowPixels=null,rainbowRaster=null,rainbowImage=null;
  function paintRainbow(ctx,vp,w,h,amount){
    if(!amount)return;const tex=rainbowTexture(),r=rainbowPlane;
    if(!rainbowPixels)rainbowPixels=tex.getContext("2d").getImageData(0,0,tex.width,tex.height).data;
    if(!rainbowRaster||rainbowRaster.width!==w||rainbowRaster.height!==h){rainbowRaster=canvasOf(w,h);rainbowImage=rainbowRaster.getContext("2d").createImageData(w,h);}
    const out=rainbowImage.data;out.fill(0);
    // Inverse project each raster pixel to the same distant plane as WebGL.
    // No triangle clipping seams, and no screen-locked rainbow when turning.
    const z=r.z,X=vp[8]*z+vp[12],Y=vp[9]*z+vp[13],W=vp[11]*z+vp[15];
    let x0=0,x1=w,y0=0,y1=h;
    const corners=[[r.left,r.bottom],[r.left,r.top],[r.right,r.bottom],[r.right,r.top]].map(([x,y])=>{const d=vp[3]*x+vp[7]*y+W;return d>.12?[(.5+.5*(vp[0]*x+vp[4]*y+X)/d)*w,(.5-.5*(vp[1]*x+vp[5]*y+Y)/d)*h]:null;});
    if(corners.every(Boolean)){x0=Math.max(0,Math.floor(Math.min(...corners.map(p=>p[0]))));x1=Math.min(w,Math.ceil(Math.max(...corners.map(p=>p[0]))));y0=Math.max(0,Math.floor(Math.min(...corners.map(p=>p[1]))));y1=Math.min(h,Math.ceil(Math.max(...corners.map(p=>p[1]))));}
    for(let py=y0;py<y1;py++){
      const sy=1-2*(py+.5)/h,D=vp[1]-sy*vp[3],E=vp[5]-sy*vp[7],F=sy*W-Y;
      for(let px=x0;px<x1;px++){
        const sx=2*(px+.5)/w-1,A=vp[0]-sx*vp[3],B=vp[4]-sx*vp[7],C=sx*W-X,det=A*E-B*D;if(Math.abs(det)<1e-9)continue;
        const x=(C*E-B*F)/det,y=(A*F-C*D)/det;if(x<r.left||x>=r.right||y<=r.bottom||y>r.top||vp[3]*x+vp[7]*y+W<=.12)continue;
        const u=Math.min(tex.width-1,Math.floor((x-r.left)/(r.right-r.left)*tex.width)),v=Math.min(tex.height-1,Math.floor((r.top-y)/(r.top-r.bottom)*tex.height)),src=(v*tex.width+u)*4,dst=(py*w+px)*4;
        out[dst]=rainbowPixels[src];out[dst+1]=rainbowPixels[src+1];out[dst+2]=rainbowPixels[src+2];out[dst+3]=rainbowPixels[src+3];
      }
    }
    rainbowRaster.getContext("2d").putImageData(rainbowImage,0,0);ctx.save();ctx.globalAlpha=amount;ctx.drawImage(rainbowRaster,0,0);ctx.restore();
  }
  function pattern(name) {
    if(name.startsWith("horizon"))name="plain";
    if(name==="alleybrick")name="brick";
    if(name==="nacre-floor")name="tile";
    if(name==="nacreous-rainbow")return rainbowTexture();
    if(textures.has(name))return textures.get(name);
    const cv=canvasOf(name==="plain"?1:32,name==="plain"?1:32),g=cv.getContext("2d");
    g.fillStyle="#ffffff";g.fillRect(0,0,cv.width,cv.height);
    if(name!=="plain"){
      let seed=47;
      const noise=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
      for(let y=0;y<32;y++)for(let x=0;x<32;x++){
        const grey=218+Math.floor(noise()*38);g.fillStyle="rgb("+[grey,grey,grey].join(",")+")";g.fillRect(x,y,1,1);
      }
      g.fillStyle="#9e9caf";
      if(name==="brick"||name==="pavers"){
        for(let y=0;y<32;y+=8){g.fillRect(0,y,32,1);for(let x=(y%16?8:0);x<32;x+=16)g.fillRect(x,y,1,8);}
      }else if(name==="tile"){g.fillRect(0,0,32,1);g.fillRect(0,0,1,32);g.fillRect(16,0,1,32);g.fillRect(0,16,32,1);}
      else if(name==="water"||name==="glass"){
        for(let i=0;i<22;i++){g.fillStyle=i%3?"#f2eeff":"#9d9ec7";g.fillRect(noise()*32,noise()*32,2+noise()*7,1);}
      }else if(name==="wood"||name==="crt"||name==="fabric"||name==="metal"){
        for(let y=0;y<32;y+=name==="crt"?3:6){g.fillStyle=name==="crt"?"#a4a2bb":"#c8bbc8";g.fillRect(0,y,32,1);}
      }
    }
    textures.set(name,cv);return cv;
  }
  function rgb(value) {
    if(Array.isArray(value)) return value;
    if(!colors.has(value)){let hex=(value||"#ffffff").replace("#","");if(hex.length===3)hex=hex.split("").map(c=>c+c).join("");
      colors.set(value,[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255));}
    return colors.get(value);
  }
  const uv=[[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]];
  function batch(root,buffer,artBounds,resident) {
    function part(node,pre,joint,artBounds) {
      const buffers=new Map(), joints=[];
      function collect(n,m) {
        if(n.vertices) {
          const o=n.options,name=o.texture||"plain";
          if(!buffers.has(name))buffers.set(name,[]);
          const dest=buffers.get(name), col=rgb(n.color), repeat=o.repeat||[1,1], wuv=o.worldUV;
          // worldUV can pick which world axes feed U and V (default X and Z) so
          // the floor screen also climbs ramps and magnet walls.
          const uAxis=wuv?(wuv.u==='y'?1:wuv.u==='z'?2:0):0, vAxis=wuv?(wuv.v==='x'?0:wuv.v==='y'?1:2):2, uS=wuv?(wuv.su??wuv.s):1, vS=wuv?(wuv.sv??wuv.s):1;
          for(let i=0;i+2<n.vertices.length;i+=3){
            const a=point(m,n.vertices[i]),b=point(m,n.vertices[i+1]),c=point(m,n.vertices[i+2]),normal=norm(cross(sub(b,a),sub(c,a)));
            for(const [j,v] of [a,b,c].entries()){
              const t=uv[(i+j)%6],on=o.vertexNormals?.[i+j],nn=on?norm(sub(point(m,on),point(m,[0,0,0]))):normal;dest.push(...v,...nn,...(o.vertexColors?.[i+j]||col),o.glow||0,wuv?(wuv.ou||0)+v[uAxis]*uS:t[0]*repeat[0],wuv?(wuv.ov||0)+v[vAxis]*vS:t[1]*repeat[1]);
            }
          }
        }
        for(const child of n.children){
          if(child.residentGeometry&&resident)joints.push(resident(child,()=>part(child,m,false,artBounds)));
          else if(child.dynamic)joints.push(part(child,m,true,artBounds));
          else if(child.visible!==false)collect(child,multiply(m,local(child)));
        }
      }
      collect(node,identity());
      const groups=[...buffers].map(([name,v])=>{const data=new Float32Array(v),bound=groupBound(data);if(!joint&&artBounds&&bound&&name.startsWith("sign|art-")){const cv=textures.get(name);if(cv)addArtBound(artBounds,cv,bound);}return buffer(name,data,bound);});
      return {node,pre,groups,joints};
    }
    return part(root,identity(),false,artBounds);
  }
  const vertex = `attribute vec3 aP,aN,aC;attribute float aE;attribute vec2 aT;
    uniform mat4 uModel,uVP;uniform vec3 uTint;uniform float uTime,uKind;varying vec4 color;varying vec2 uv;varying vec3 world;varying vec3 vNacreNormal;
    void main(){vec3 pos=aP;
    if(uKind>.286&&uKind<.299){vec3 q=floor(aP*2.+.5)*.5;float k=dot(q,vec3(.97,1.37,1.71));if(uKind>.294){float a=uTime*.39+k;float big=step(.297,uKind);pos+=vec3((.29+.22*big)*cos(a),(.23+.36*big)*sin(a*.73+k),(.29+.22*big)*sin(a));}else pos+=vec3(.16*sin(uTime*.64+k),.12*sin(uTime*.49+k*1.6),.13*cos(uTime*.53+k));}
    vec4 p=uModel*vec4(pos,1.);vec3 n=normalize(mat3(uModel)*aN);
    float l=0.75+0.27*max(0.,dot(n,normalize(vec3(-.48,.88,.55))))+0.11*max(0.,n.z);
    color=vec4(aC*uTint*mix(l,1.19,clamp(aE,0.,1.)),aE);uv=aT;world=p.xyz;vNacreNormal=n;gl_Position=uVP*p;}`;
  const fragment = `precision highp float;varying vec4 color;varying vec2 uv;varying vec3 world;varying vec3 vNacreNormal;uniform float uNacre;uniform vec4 uPool;
    uniform vec3 uEye,uHigh,uMid,uLow,uSea,uSun;
    uniform vec4 uDay;uniform vec2 uPhase;
    uniform vec4 uCelBody[5],uCelColor[5];
    uniform vec4 uHorizon,uCastle;uniform vec3 uHazeTint;
    uniform float uSkyPixel;uniform vec4 uLux;uniform vec2 uBow;
    uniform float uDeepNight;uniform vec4 uLightPos[16],uLightColor[16];
    uniform vec4 uRadiancePos[4],uRadianceColor[4];
    // Directional moonlight. Beam width follows apparent angular radius,
    // with a limited wave scatter. No change to the underlying period water.
    float sheen(vec3 ray,vec4 moon,float noise){
      if(moon.w<=0.||moon.y<=uEye.y||ray.y>0.)return 0.;
      vec3 v=moon.xyz-uEye,m=normalize(v);
      float angular=moon.w/max(length(v),.001);
      float width=.018+angular*1.65;
      float lane=length(normalize(ray.xz+vec2(.00001))-normalize(m.xz));
      float vertical=abs(-ray.y-m.y);
      return exp(-lane*lane/(width*width))*
        (.24+.76*exp(-vertical*vertical/.055))*
        (.025+.68*smoothstep(.70,.995,noise))*
        smoothstep(0.,.055,m.y)*(1.-smoothstep(.72,.99,m.y))*
        clamp(angular/.0377,.15,1.0);
    }
    uniform sampler2D uTex;uniform vec3 uFog;uniform float uDensity,uKind,uOutside,uTime,uOpacity,uStorm,uRainbow;uniform sampler2D uRainbowTex;uniform vec4 uSkyMood,uMoonA,uMoonB;
    // Bounded real world-space diffuse/specular light. Existing geometry receives
    // the cast color according to its distance and surface normal, not a decal.
    // Broad architectural bounce confined to actual bedroom/conservatory surfaces.
    vec3 homeRadiance(vec3 p){
      if(p.x<55.||p.x>94.||p.z<12.||p.z>36.||p.y<-.15||p.y>13.15)return vec3(0.);
      vec3 q=vec3(0.);
      for(int i=0;i<4;i++){
        vec4 src=uRadiancePos[i];if(src.w<.01)continue;
        float upper=smoothstep(8.65,10.3,p.y);
        float dist=length((p-src.xyz)*vec3(1.,i<2?mix(.78,.38,upper):.78,1.));
        float region=i<2?smoothstep(4.38,4.75,p.y)*(1.-smoothstep(25.2,26.1,p.z))*smoothstep(69.5,71.,p.x)*(1.-smoothstep(83.8,85.,p.x)):smoothstep(25.6,26.35,p.z)*(1.-smoothstep(33.8,35.2,p.z))*(1.-smoothstep(8.4,9.1,p.y));
        if(i<2){float roof=7.8+(25.71-p.z)*.48773;float gable=smoothstep(69.35,69.95,p.x)*(1.-smoothstep(84.1,84.7,p.x))*smoothstep(15.25,15.66,p.z)*(1.-smoothstep(25.2,26.1,p.z));region=max(region,upper*gable)*(1.-smoothstep(roof+.13,roof+.36,p.y));}
        float f=pow(1.-smoothstep(0.,src.w,dist),1.2)*region;
        if(i<2)f=max(f,upper*.64*region*(.76+.24*exp(-pow(abs(p.x-src.x)*.14,2.))));
        float ripple=i<2?1.:.85+.12*sin(p.x*.89+p.z*1.17+sin(p.y*.78+uTime*.65)*1.4-uTime*.7)+.15*pow(max(0.,1.-abs(sin(p.x*.83+p.y*.72-uTime*.61)+sin(p.z*1.32+p.y*.44+uTime*.43))*1.5),2.);
        q+=uRadianceColor[i].rgb*uRadianceColor[i].a*f*ripple;
      }
      return q;
    }
    vec3 midnightSurface(vec3 base,float emissive,float glossy){
      if(uDeepNight<.001&&uLightPos[0].w<.01)return base;
      vec3 N=normalize(vNacreNormal),V=normalize(uEye-world+vec3(.00001));
      vec3 moon=normalize(uMoonA.xyz-uEye+vec3(.00001));
      float lunar=.12*max(0.,dot(N,moon))*smoothstep(0.,.15,moon.y);
      vec3 ambient=base*vec3(.29,.35,.47)+base*lunar+vec3(.014,.019,.035);
      if(uNacre>.5)ambient=base*vec3(.105,.13,.22)+vec3(.009,.012,.026);
      vec3 diffuse=vec3(0.),specular=vec3(0.);
      for(int i=0;i<16;i++){
        vec4 source=uLightPos[i];if(source.w<.01)continue;
        vec3 d=source.xyz-world;float dist=length(d);if(dist>=source.w)continue;
        vec3 L=d/max(dist,.035);float fall=pow(1.-smoothstep(0.,source.w,dist),1.65)*uLightColor[i].a;
        float lam=.23+.77*max(dot(N,L),0.);
        vec3 tint=uLightColor[i].rgb;
        diffuse+=tint*fall*lam;
        if(glossy>.001){float shine=pow(max(0.,dot(reflect(-L,N),V)),mix(18.,8.,glossy));specular+=tint*fall*(shine*1.2+.065)*glossy;}
      }
      vec3 night=mix(base,ambient,uDeepNight)+(base*.9+vec3(.09))*min(diffuse,vec3(1.65))+specular;
      vec3 radiance=homeRadiance(world);
      night+=min(radiance,vec3(1.48))*(.24+.48*base)*(.70+.30*glossy)*(1.+.70*smoothstep(35.,130.,distance(world,uEye)));
      return mix(night,max(base,night),clamp(emissive,0.,1.));
    }
    float hash(vec2 n){return fract(sin(dot(n,vec2(12.9898,78.233)))*43758.5453);}
    float noise2(vec2 p){vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),f.x),mix(hash(cell+vec2(0.,1.)),hash(cell+1.),f.x),f.y);}
    vec3 celestialDiscs(vec3 sky,vec3 dir){
      // Bodies arrive sorted far-to-near in camera-independent sky space.
      // Analytic spheres and a one-pixel limb coverage avoid tessellation.
      for(int i=0;i<5;i++){
        vec4 b=uCelBody[i];float along=dot(dir,b.xyz);
        if(along<=0.||b.w<=0.)continue;
        vec3 perp=dir*along-b.xyz;
        float rr=length(perp)/b.w;
        float aa=clamp(uSkyPixel*along/b.w*.65,.003,.75);
        vec3 axis=normalize(b.xyz);
        vec3 tint=uCelColor[i].rgb;
        float horizon=smoothstep(-.025,.10,axis.y);
        float visible=smoothstep(-.014,.005,dir.y);
        bool major=b.w/length(b.xyz)>.008;
        float rise=1.-smoothstep(0.,.422618,abs(axis.y));
        float primary=step(.027,b.w/length(b.xyz));
        float crystalGain=uLux.x*(.25+.75*primary);
        if(rr<2.75){
          float halo=exp(-max(0.,rr-1.)*3.8)*(1.-smoothstep(1.8,2.75,rr));
          float upwash=smoothstep(-.045,.032,axis.y)*visible;
          sky+=tint*halo*(major?.032:.050)*upwash*(.30+.70*uDay.y);
          // A fine dispersed optical arc, not a bloom or an extra sphere.
          if(major){
            float variance=max(.057,aa*.75);
            float bend=(rr-1.075)/variance;
            float arc=exp(-bend*bend);
            float edgeBias=.25+.75*smoothstep(-.65,.8,perp.y/b.w);
            float darkSky=1.-smoothstep(.22,.60,dot(uHigh,vec3(.299,.587,.114)));
            vec3 crystal=mix(vec3(.67,.83,1.),tint,.40);
            sky+=crystal*arc*edgeBias*upwash*(.012+.073*uDay.y*darkSky);
            // Thin optically dispersed arc and a wider, diffuse corona. No screen blur.
            vec3 tangent=normalize(cross(vec3(0.,1.,0.),axis)+vec3(.00001,0.,0.));
            vec3 tangentUp=cross(axis,tangent);
            float azimuth=atan(dot(perp,tangentUp),dot(perp,tangent)+.000001);
            float shimmer=.80+.20*sin(azimuth*3.3+uTime*.42);
            float radius=1.10+.018*sin(azimuth*2.+uTime*.16);
            float width=max(.080,aa*.85);
            float ring=exp(-pow((rr-radius)/width,2.));
            float outer=exp(-pow((rr-radius-.09)/max(.08,aa),2.));
            vec3 nacre=mix(vec3(.60,.99,.93),vec3(.92,.66,1.),.5+.5*sin(azimuth*1.2+uTime*.11));
            float veil=exp(-max(0.,rr-1.)*2.25)*(1.-smoothstep(1.8,2.75,rr));
            sky+=upwash*(crystalGain*veil*vec3(.15,.18,.27)+uLux.y*(.26+.74*primary)*shimmer*(ring*nacre*.23+outer*vec3(.59,.71,1.)*.075));
            // A second corona, like overlapping diffraction orders. Its faint
            // dispersion is strongest on the parent moon and remains angular.
            float bowR=1.65 + .027*sin(azimuth*2.+uTime*.085);
            // Very slow, nonuniform broadening: diffuse rather than a rigid second ring.
            float diffusion=.5+.5*sin(uTime*.105+azimuth*.9+sin(azimuth*2.-uTime*.065)*.45);
            float bw=max(.078+.066*diffusion,aa*.8);
            float bIn=exp(-pow((rr-bowR+.075)/bw,2.));
            float bMid=exp(-pow((rr-bowR)/max(.087,bw*1.08),2.));
            float bOut=exp(-pow((rr-bowR-.088)/max(.112,bw*1.36),2.));
            float fringe=exp(-pow((rr-bowR-.11)/(.20+.09*diffusion),2.));
            float arcLight=.52+.48*sin(azimuth*2.+sin(azimuth*3.-uTime*.19)*.62-uTime*.24);
            vec3 opal=mix(vec3(.53,.94,1.),vec3(1.,.75,.90),.5+.5*cos(azimuth*2.-uTime*.21));
            float bowGain=uLux.y*uBow.x*(.18+.82*primary)*upwash;
            sky+=bowGain*(.48+.52*arcLight)*((bIn*vec3(.53,.71,1.)*.122+bMid*opal*.17+bOut*vec3(.96,.70,.63)*.083)*(.98-.22*diffusion)+fringe*opal*.028);
            // Moving, feathered streaks in the icy halo; slow pulses travel
            // along the ring, never over the disc or into the environment.
            float time=uTime*.23;
            float rayA=pow(max(0.,cos(azimuth*4.+time*.47+sin(time*.80)*.56)),19.);
            float rayB=pow(max(0.,cos(azimuth*7.-time*.56+.4)),26.)*.47;
            float breathe=.32+.68*pow(.5+.5*sin(time*1.16+azimuth*1.2),2.);
            float tail=smoothstep(1.08,1.30,rr)*(1.-smoothstep(1.73,2.52,rr));
            float sweep=pow(max(0.,cos(azimuth-time*1.15)),12.);
            vec3 rayColor=mix(vec3(.67,.98,.90),vec3(.98,.69,1.),.5+.5*sin(azimuth*2.+time));
            sky+=upwash*uLux.y*uBow.y*(.11+.89*primary)*rayColor*(tail*(rayA+rayB)*breathe*.12+sweep*(bMid*.11+ring*.065));
          }else if(uLux.x>.001){
            sky+=halo*upwash*tint*uLux.x*.065;
          }
        }
        if(rr>=1.+aa)continue;
        float mask=(1.-smoothstep(1.-aa,1.+aa,rr))*visible;
        if(mask<=.001)continue;
        float hit=along-b.w*sqrt(max(0.,1.-min(rr*rr,1.)));
        vec3 n=normalize(dir*hit-b.xyz);
        vec3 right=normalize(cross(vec3(0.,1.,0.),axis)+vec3(.00001,0.,0.));
        vec3 up=cross(axis,right);
        float phase=uCelColor[i].w;
        vec3 light=normalize(-axis*cos(phase)+right*sin(phase)+up*.24);
        float lambert=dot(n,light);
        float soft=smoothstep(-.50,.52,lambert);
        float limb=sqrt(clamp(-dot(dir,n),0.,1.));
        vec2 surface=vec2(dot(n,right),dot(n,up));
        float detail=0.;
        if(major){
          float mare=noise2(surface*4.2+vec2(6.7,3.1));
          detail=(mare-.5)*.085+(noise2(surface*11.0+3.4)-.5)*.027;
        }
        vec3 shaded=tint*(.82+.19*soft+.05*limb+detail);
        shaded=mix(shaded,vec3(1.,.97,1.),.11+.06*soft*limb);
        // The unlit side retains reflected atmospheric color and soft light.
        shaded=mix(shaded,uMid,.09+.11*(1.-soft)+.13*(1.-horizon));
        shaded=mix(shaded,sky,.06+.19*(1.-uDay.y)+.16*(1.-horizon));
        if(major){
          float rim=pow(1.-limb,1.65);
          float crystal=.09*rim*(.35+.65*uDay.y)*(.48+.52*smoothstep(-.5,.8,surface.y));
          shaded=mix(shaded,vec3(.88,.95,1.),crystal);
          shaded*=1.+.07*rise;
          float sweep=sin(surface.x*5.4+surface.y*3.3+uTime*.36+detail*9.);
          float facet=noise2(surface*8.+vec2(uTime*.035,5.1));
          float pearl=smoothstep(.37,.92,.54+.27*sweep+.19*facet);
          vec3 cool=mix(vec3(.66,.96,.89),vec3(.96,.77,1.),.5+.5*sin(surface.y*4.-surface.x+uTime*.13));
          shaded=mix(shaded,mix(cool,vec3(.99,.98,1.),.69),crystalGain*(.14+.12*pearl));
          shaded+=cool*crystalGain*(.030+.052*rim*pearl);

        }
        // At true night the illuminated bodies look like distant light, not painted
        // spheres. Keep subtle phase contrast and the existing optical halo.
        float white=.78+.17*soft+.04*limb+detail*.45;
        shaded=mix(shaded,vec3(white*.97,white*.985,white),uDeepNight*.90);
        sky=mix(sky,clamp(shaded,0.,1.),mask);
      }
      return clamp(sky,0.,1.);
    }
    float spill(vec2 point,vec2 lamp,vec2 stretch){vec2 d=(point-lamp)*stretch;return 1./(1.+dot(d,d));}
    vec3 opalRamp(float h){return .56+.44*cos(6.2831853*(h+vec3(0.,.333,.667)));}
    // Ride-driven psychedelic swirl around a moon: spiral arms, rainbow rings
    // and a soft halo. Only sky pixels receive it; world geometry occludes it.
    vec3 moonSwirl(vec3 dir,vec3 eye,vec4 moon,float idx,float t,float hue,float amt){
      if(moon.w<=0.)return vec3(0.);
      vec3 mv=moon.xyz-eye;float dist=max(length(mv),.001);vec3 md=mv/dist;float ang=moon.w/dist;
      float d=acos(clamp(dot(dir,md),-1.,1.));
      float reach=ang+.10+.34*min(amt,1.8);
      float env=(1.-smoothstep(reach*.35,reach,d))*smoothstep(ang*.92,ang*1.16,d);
      vec3 mr=normalize(cross(vec3(0.,1.,0.),md)+vec3(0.,0.,.0001));
      vec3 mu=cross(md,mr);
      vec3 mp=dir-md*dot(dir,md);
      float a=atan(dot(mp,mu),dot(mp,mr));
      float q=clamp((d-ang)/max(reach-ang,.02),0.,1.);
      float spiral=sin(a*3.+log(max(d,.004))*7.-t*1.7+idx*2.1+q*6.);
      float arms=smoothstep(.10,.92,spiral)*(1.-q);
      float ring=.5+.5*sin((d-ang)/max(ang,.02)*6.-t*1.35+a*2.+idx*1.7);
      float band=smoothstep(.72,.97,ring)*(1.-q*.6);
      vec3 col=opalRamp(hue+a*.13+d*.8+idx*.37);
      float halo=exp(-pow(max(d-ang,0.)/max(ang*.55,.035),2.));
      return col*(arms*env*.52+band*env*.42+halo*(.10+.22*min(amt,1.4)))*amt;
    }
    // Side B practical lights: three broad dragon emitters, paradise, Moonspire.
    vec3 nacreLamp(vec3 p,vec3 n,vec3 at,vec3 hue,float radius,float gain){
      vec3 d=at-p;float dist=max(.02,length(d));float fall=exp(-dist*dist/(radius*radius));
      return hue*gain*fall*(.28+.72*max(0.,dot(n,d/dist)));
    }
    vec3 nacreSpill(vec3 p,vec3 n){
      return nacreLamp(p,n,vec3(4.89,1.9,-3.65),vec3(1.,.255,.624),2.25,.22)
      +nacreLamp(p,n,vec3(4.89,2.1,-1.50),vec3(1.,.255,.624),2.65,.30)
      +nacreLamp(p,n,vec3(4.89,1.85,.45),vec3(1.,.678,.384),2.2,.19)
      +nacreLamp(p,n,vec3(4.89,2.30,3.10),vec3(.796,1.,.384),2.15,.43)
      +nacreLamp(p,n,vec3(4.89,2.30,3.10),vec3(.569,.455,1.),1.75,.10)
      +nacreLamp(p,n,vec3(3.78,1.40,1.49),vec3(.282,.961,1.),1.70,.35)
      +nacreLamp(p,n,vec3(3.84,.48,1.44),vec3(.282,.961,1.),1.28,.27)
      +nacreLamp(p,n,vec3(3.80,1.85,1.43),vec3(1.,.36,.67),1.5,.12);
    }
    // AM-SET02: world-space diffuse spill, bounded to the settlement.
    // Analytic elliptical footprints, no shadow maps or scene-wide lighting pass.
    // Refracted fan from the Tooth Fairy's actual frontage; slowly moving
    // chromatic stripes cross one another on the ground, with soft tapered edges.
    vec3 toothPrism(vec3 p){
      vec2 q=p.xz-vec2(95.55,247.1);
      if(length(q)>17.||q.x<-.4||p.y>2.5)return vec3(0.);
      vec3 c=vec3(0.);
      for(int i=0;i<7;i++){
        float j=float(i),angle=-.82+.245*j+.19*sin(uTime*.37+j*1.31)+.085*sin(uTime*.21-j*1.6);
        vec2 f=vec2(cos(angle),sin(angle)),n=vec2(-f.y,f.x);
        float a=dot(q,f),b=dot(q,n)-.30*sin(uTime*.61+j);
        float len=10.8+3.5*sin(uTime*.28+j*1.17);
        float envelope=smoothstep(.0,1.1,a)*(1.-smoothstep(len*.62,len,a))*exp(-max(0.,p.y-.12)*1.8);
        float w=.18+.033*max(0.,a),soft=exp(-b*b/(w*w*5.6))*.16;
        vec3 delta=vec3((b+w*.50)/(w*.62),b/(w*.74),(b-w*.50)/(w*.62));
        vec3 spec=exp(-delta*delta);
        vec3 tint=.63+.37*cos(vec3(0.,2.094,4.189)+j*1.49+uTime*.27);
        c+=(spec*.23+soft*tint)*envelope*(.75+.25*cos(uTime*.43+j*2.0));
      }
      return c*uDeepNight;
    }
    // AM-LUX05: mineral crystal facets and seraphic feather/halo refraction.
    vec3 mineralPrism(vec3 p){
      vec2 q=p.xz-vec2(115.2,253.6);
      if(length(q)>15.||q.y<-.6||p.y>2.6)return vec3(0.);
      vec3 c=vec3(0.);
      for(int i=0;i<6;i++){
        float j=float(i),a=-1.05+.42*j+.23*sin(uTime*.24+j*1.6);
        vec2 f=vec2(sin(a),cos(a)),n=vec2(f.y,-f.x);
        vec2 o=q-f*(3.3+j*.92+1.2*sin(uTime*.28+j*2.));
        float r=uTime*.17+j*1.26;vec2 b=vec2(dot(o,vec2(cos(r),sin(r))),dot(o,vec2(-sin(r),cos(r))));
        float d=max(abs(b.x)*.83+b.y*.48,-b.y)-1.0-j*.13;
        vec3 rgb=exp(-pow(abs(vec3(d+.18,d,d-.18))/.23,vec3(2.)));
        vec3 tone=.70+.30*cos(vec3(0.,2.094,4.189)+j*1.8+uTime*.22);
        c+=rgb*.26*tone+tone*.08*(1.-smoothstep(-.8,.15,d));
      }
      return c*(.12+.88*uDeepNight)*exp(-max(0.,p.y-.12)*1.8);
    }
    vec3 secondPrism(vec3 p){
      vec2 q=vec2(p.x-104.,268.8-p.z);
      if(length(q)>17.||q.y<-.5||p.y>3.)return vec3(0.);
      float dist=length(q*vec2(.82,1.));
      vec3 c=vec3(0.);
      for(int i=0;i<7;i++){
        float j=float(i),a=(j-3.)*.25+.115*sin(uTime*.32+j*.75);
        vec2 f=vec2(sin(a),cos(a)),n=vec2(f.y,-f.x);
        float d=dot(q,f),b=dot(q,n)-.026*d*d*sin(j*1.4+uTime*.25);
        float len=10.+2.4*sin(j*1.4+uTime*.3);
        float env=smoothstep(0.,1.2,d)*(1.-smoothstep(len*.63,len,d));
        float width=.12+.44*sin(3.14159*clamp(d/len,0.,1.));
        vec3 rgb=exp(-pow(abs(vec3(b+width*.55,b,b-width*.55))/max(.08,width),vec3(2.)));
        c+=rgb*env*vec3(.19,.22,.32);
      }
      for(int i=0;i<3;i++){
        float phase=fract(uTime*.095+float(i)/3.),r=1.+phase*12.;
        float w=.10+.18*phase;
        vec3 rings=exp(-pow(abs(vec3(dist-r+.19,dist-r,dist-r-.19))/w,vec3(2.)));
        c+=rings*.34*sin(phase*3.14159)*smoothstep(0.,1.,q.y)*vec3(.96,.81,1.);
      }
      return c*(.12+.88*uDeepNight)*exp(-max(0.,p.y-.12)*1.65);
    }
    vec3 courtLight(vec3 p){
      if(p.z<232.||p.z>291.||p.x<80.||p.x>133.||p.y>5.5)return vec3(0.);
      vec2 a=(p.xz-vec2(95.5,247.0))/vec2(5.0,3.6);
      vec2 b=(p.xz-vec2(115.2,253.6))/vec2(4.4,5.4);
      vec2 c=(p.xz-vec2(104.,268.8))/vec2(5.3,5.7);
      vec2 d=(p.xz-vec2(94.15,260.6))/vec2(3.2,3.7);
      vec2 e=(p.xz-vec2(119.9,265.9))/vec2(3.5,3.4);
      vec3 glow=vec3(.95,.31,.64)*exp(-dot(a,a)*1.25)+vec3(.24,.87,.72)*exp(-dot(b,b)*1.35)+vec3(.42,.46,1.)*exp(-dot(c,c)*1.25)+vec3(.85,.40,.69)*exp(-dot(d,d)*1.45)*.66+vec3(.30,.85,.74)*exp(-dot(e,e)*1.45)*.66;
      return glow*(.08+.78*uDay.y+.27*uDay.x)*exp(-max(0.,p.y-.22)*.65)+toothPrism(p)+mineralPrism(p)+secondPrism(p);
    }
    // CG-AQU03 Spectral Bloom: on the actual ocean surface, never on terrain,
    // greenhouse water, or a flat opaque decal. Metres measured from the infinity lip.
    vec3 cascadeSpectrum(float phase){
      vec3 pink=vec3(1.,.35,.68),mint=vec3(.25,1.,.76);
      vec3 lilac=vec3(.63,.43,1.),peach=vec3(1.,.76,.39);
      float t=fract(phase)*4.;
      vec3 h=t<1.?mix(pink,mint,smoothstep(0.,1.,t)):t<2.?mix(mint,lilac,smoothstep(0.,1.,t-1.)):t<3.?mix(lilac,peach,smoothstep(0.,1.,t-2.)):mix(peach,pink,smoothstep(0.,1.,t-3.));
      return mix(h,uPool.rgb,.15);
    }
    vec3 cascadeOcean(vec2 p,float cameraDist){
      vec2 q=p-vec2(91.84,29.71);
      // The conservative bounds lie wholly outside the optical envelope.
      // No rectangular edge can be visible on the ocean.
      if(q.x< -55.||q.x>55.||abs(q.y)>52.)return vec3(0.);
      float t=uTime,side=max(0.,abs(q.y)-2.25);
      // Gulfward currents bend the outer fronts gently toward the south-west.
      // The original waterfall curtain and its near-field pattern stay put.
      float bend=.15*max(0.,q.y-2.25)*smoothstep(5.,27.,side);
      float flowX=q.x+bend+.65*sin(q.y*.19-t*.27)*smoothstep(5.,22.,side);
      float r=length(vec2(flowX*.83,side*.93));
      // Let the waves wrap around the curtain's ends, with a softer landward
      // fade where the gulf opens. The shore geometry masks actual dry land.
      float westWidth=6.2+.36*side;
      float shoreFade=smoothstep(-westWidth,.35,flowX+.82*sin(q.y*.27-t*.24)*smoothstep(2.,17.,side));
      float outerFade=1.-smoothstep(22.,37.,r);
      float gate=shoreFade*outerFade;
      if(gate<.0001)return vec3(0.);
      float broken=.67+.33*sin(q.x*.73+q.y*.41+sin(q.y*.70-t*.54)*.7);
      float warp=.29*sin(q.y*.79+q.x*.23-t*.71)+.16*sin(q.y*1.42-q.x*.44+t*.39);
      float d=r+warp;
      // Four distinct spectral families with slightly different velocities and
      // crest offsets. Width adapts to distance to avoid sub-pixel loss.
      vec3 waves=vec3(0.);
      float w=.17+min(.22,cameraDist*.003);
      for(int i=0;i<4;i++){
        float j=float(i),period=5.65+j*.10,speed=1.20+j*.070;
        float phase=fract((d-t*speed+j*1.42)/period+.08*sin(q.y*.21+j));
        float delta=min(phase,1.-phase)*period;
        float core=exp(-pow(delta/(w+.055*j),2.));
        float skirt=exp(-pow(delta/(.77+.045*r),2.));
        float pearl=exp(-pow((delta-.12)/max(.095,w*.46),2.));
        vec3 hue=cascadeSpectrum(j*.25+.022*sin(q.y*.39-t*.45));
        waves+=hue*(.45*core+.145*skirt)*broken+vec3(.89,.94,1.)*pearl*.065;
      }
      // Secondary oblique waves from the two curtain ends interfere with the principal waves.
      float r2=length((q-vec2(.28,2.25))*vec2(.90,1.12));
      float r3=length((q-vec2(.21,-2.25))*vec2(.92,1.12));
      float crossA=.5+.5*cos(r2*2.10-t*2.50);
      float crossB=.5+.5*cos(r3*1.98-t*2.27+.6);
      float crossing=pow(crossA*crossB,4.);
      float crest=pow(.5+.5*sin(q.x*3.5+q.y*1.4-t*1.9),6.);
      vec3 interference=cascadeSpectrum(.39+r*.027-t*.036)*crossing*(.09+.09*crest);
      // Slow-moving, lingering light between wavefronts; not a solid turquoise disc.
      vec3 afterglow=cascadeSpectrum(.19+r*.041+q.y*.018-t*.045)*(.08+.06*broken);
      float lingering=exp(-r*.063)*(1.-smoothstep(26.,32.,r));
      float foam=exp(-pow((q.x-.35)/.77,2.))*exp(-pow(side/.8,2.));
      float fleck=pow(.5+.5*sin(q.y*19.+sin(q.x*13.-t*2.8)*2.1),5.)*(.5+.5*sin(q.x*9.+q.y*2.-t*2.));
      vec3 white=vec3(.87,.95,1.);
      // Restrict the bloom to twilight/night; keep the exact daytime sea palette.
      waves*=min(1.,.78/max(.001,max(waves.r,max(waves.g,waves.b))));
      float night=.055+.945*uDeepNight+.20*uDay.y*(1.-uDeepNight);
      // At the periphery, dissolve into the same horizontal swell direction
      // as the surrounding sea, leaving scattered nacre rather than a border.
      float dissolve=smoothstep(15.,35.,r);
      float seaWaves=.5+.5*sin(p.y*.72+.28*sin(p.x*.29-t*.41));
      float threads=.44+.56*pow(seaWaves,2.);
      vec3 plume=(waves+interference)*(.40+.60*lingering)*mix(1.,threads,dissolve);
      return (plume+afterglow*lingering+foam*(white*.29+cascadeSpectrum(q.y*.11-t*.10)*(.22+.32*fleck)))*gate*night;
    }
    void main(){vec4 texel=texture2D(uTex,uv);
    if(uKind<-.5){if(texel.a<.012)discard;gl_FragColor=vec4(texel.rgb,texel.a*uOpacity);return;}
    if(uKind>.5185&&uKind<.5205){
      vec3 n=normalize(vNacreNormal),v=normalize(uEye-world);
      float fr=pow(1.-abs(dot(n,v)),2.0);
      float night=uDay.y;
      vec3 film=.55+.45*cos(6.283*(vec3(0.,.33,.67)+fr*.6+world.x*.025+world.z*.017));
      vec3 lit=color.rgb;
      if(uKind>.5195){lit=lit*(.72+.85*night)+film*.10+vec3(.045);}
      else {float grain=pow(hash(floor(world.xz*19.)),16.);lit=color.rgb*(.48+.48*(1.-night))+mix(uLow,uHigh,.38)*(.13+.31*fr)+film*(.03+.08*fr)+grain*.085;}
      float fog=clamp((distance(world,uEye)-12.)*(uKind>.5195?.0018:.0038)*min(1.,uDensity/.006),0.,.78);
      lit=midnightSurface(lit,step(.5195,uKind),.35);
      gl_FragColor=vec4(mix(lit,uFog,fog),uOpacity);return;
    }
    if(uKind>.5235&&uKind<.5245){
      float down=clamp((-world.y-.09)/.96,0.,1.);
      float side=1.-smoothstep(2.53,2.83,abs(world.z-29.71));
      float drift=world.z*21.+sin(world.z*4.4+down*5.-uTime*1.4)*1.2;
      float strand=pow(.5+.5*sin(drift),8.);
      float threads=pow(.5+.5*sin(world.z*48.+sin(down*8.-uTime*2.)*.7),11.);
      float current=.5+.5*sin(down*22.-uTime*4.3+world.z*2.7);
      float foam=smoothstep(.75,1.,down)*(.55+.45*current);
      vec3 spectrum=.5+.5*cos(vec3(0.,2.094,4.189)+world.z*1.7+down*3.-uTime*.62);
      vec3 hue=mix(uPool.rgb,cascadeSpectrum(world.z*.19+down*.42-uTime*.095),.72);
      vec3 c=hue*(.40+.79*uDeepNight)+spectrum*(.07+.17*strand)+vec3(.78,.91,1.)*(strand*.24+threads*.15+foam*.27);
      float alpha=side*(.26+.37*strand+.18*current+.20*foam)*uOpacity;
      gl_FragColor=vec4(mix(c,uFog,clamp((distance(world,uEye)-14.)*.002,0.,.56)),alpha);return;
    }
    if(uKind>.5225&&uKind<.5235){
      vec3 N=normalize(vNacreNormal),V=normalize(uEye-world);
      float rim=pow(1.-abs(dot(N,V)),1.6);
      float flow=.5+.5*sin(world.y*1.6+world.x*.84+world.z*.63-uTime*.78);
      vec3 prism=.5+.5*cos(vec3(0.,2.094,4.189)+world.y*1.2+world.z*.66-uTime*.52);
      vec3 lit=color.rgb*(.80+uDeepNight*(.35+.32*flow))+prism*(.10+.27*uDeepNight*rim)+vec3(.18,.14,.20)*uDeepNight;
      gl_FragColor=vec4(mix(lit,uFog,clamp((distance(world,uEye)-12.)*.0018,0.,.5)),uOpacity);return;
    }
    if(uKind>.5215&&uKind<.5225){
      float f=clamp((distance(world,uEye)-22.)*.00075,0.,.24);
      gl_FragColor=vec4(mix(color.rgb*1.17,uFog,f),uOpacity);return;
    }
    if(uKind>.5165&&uKind<.5185){
      vec3 n=normalize(vNacreNormal),v=normalize(uEye-world);
      float f=pow(1.-abs(dot(n,v)),2.2);
      vec3 light=courtLight(world);
      if(uKind>.5175){vec3 l=color.rgb*(.53+.75*uDay.y+.21*uDay.x);gl_FragColor=vec4(mix(l,uFog,clamp((distance(world,uEye)-12.)*uDensity,0.,.65)),uOpacity);return;}
      // Polished dark nacre, with fine mineral flecks and soft broken light strips.
      float noise=noise2(world.xz*6.5),grain=pow(hash(floor(world.xz*26.)),13.);
      float streak=.70+.30*noise2(vec2(world.x*3.,world.z*.7));
      vec3 base=color.rgb*(.62+.40*(1.-uDay.y));
      vec3 sky=mix(uLow,uHigh,.38);
      vec3 l=base+sky*(.11+.21*f)+light*(.64+.72*f)*streak+grain*(.035+.065*uDay.y)*vec3(.8,.95,1.);
      l=midnightSurface(l,.12,.40)+uDeepNight*light*.28;
      gl_FragColor=vec4(mix(l,uFog,clamp((distance(world,uEye)-12.)*uDensity,0.,.68)),uOpacity);return;
    }
    // JG-001 only: view-dependent translucent opal membrane. The seven
    // embedded currents remain visible; the thick pearlescent edge catches light.
    if(uKind>.5255&&uKind<.5265){
      vec3 N=normalize(vNacreNormal),V=normalize(uEye-world);
      float facing=dot(N,V);
      if(facing<0.)discard;
      float fr=pow(1.-clamp(facing,0.,1.),1.65);
      float edge=smoothstep(.30,.89,fr);
      vec3 R=reflect(-V,N);
      vec3 film=.5+.5*cos(vec3(0.,2.094,4.189)+5.*fr+2.4*R.y+1.6*R.x+uTime*.48);
      vec3 rim=mix(vec3(.27,1.,.88),vec3(1.,.73,.89),smoothstep(-.62,.57,N.y));
      vec3 base=color.rgb*.67+film*.10+vec3(.035,.02,.055);
      vec3 h=normalize(V+normalize(vec3(-.52,.83,.48)));
      float sheen=pow(max(0.,dot(N,h)),24.);
      float glint=pow(max(0.,dot(N,h)),95.);
      vec3 lit=mix(base,rim+film*.15,fr*.64+edge*.34);
      lit+=vec3(1.,.96,.87)*(sheen*.35+glint*.85);
      float opacity=clamp(uOpacity*(.36+.35*fr)+edge*.56+sheen*.22,0.,.98);
      float fog=clamp((distance(world,uEye)-7.)*uDensity,0.,.75);
      gl_FragColor=vec4(mix(clamp(lit,0.,1.),uFog,fog*.65),opacity);return;
    }
    // AM-SET01: reserved material IDs only, incorporating the live sky palette.
    // Procedural reflection of broad sky bands and chrome strips; no extra textures.
    if(uKind>.5105&&uKind<.5165){
      vec3 V=normalize(uEye-world),N=normalize(vNacreNormal);if(dot(V,N)<0.)N=-N;
      float f=max(0.,dot(N,V)),fr=pow(1.-f,2.2);
      vec3 R=reflect(-V,N);
      float night=uDay.y;
      float light=max(0.,dot(N,normalize(vec3(-.55,.82,.50))));
      float band=exp(-pow((R.y-.31)/.12,2.));
      float strip=exp(-pow((R.x+.46)/.14,2.));
      float thin=exp(-pow((R.x+.21)/.028,2.));
      float horizon=exp(-pow((R.y+.08)/.028,2.));
      float dark=exp(-pow((R.y+.25)/.11,2.));
      vec3 key=mix(vec3(1.,.96,.88),vec3(.72,.83,1.),night);
      vec3 sky=mix(uLow,uHigh,smoothstep(-.45,.8,R.y));
      vec3 film=.58+.42*cos(6.283*(vec3(0.,.33,.67)+fr*.75+world.x*.075+world.y*.13));
      vec3 reflectedFilm=.53+.47*cos(6.283*(vec3(0.,.33,.67)+R.y*.4+R.x*.3));
      vec3 reflection=max(vec3(.025),mix(vec3(.055,.06,.09),sky*.75+vec3(.21),smoothstep(-.45,.80,R.y))+key*(band*.80+strip*.75+thin*.75+horizon*.60)-dark*.22+reflectedFilm*.92*(.18+.30*band));
      float shine=pow(max(dot(R,normalize(vec3(-.55,.82,.5))),0.),36.);
      // Color was vertex-shaded by the existing engine; recover consistent
      // pigmentation for these new expressly view-dependent materials.
      vec3 pigment=color.rgb/max(.75,.75+.27*light+.11*max(0.,N.z));
      vec3 lit=vec3(0.);float alpha=uOpacity;
      if(uKind<.5115){lit=pigment*(.57+.32*light)+reflection*.06;}
      else if(uKind<.5125){lit=mix(pigment*(.22+.42*light),reflection,.8175)+film*.92*(.14+.17*fr)+shine*key*.35+vec3(.07);}
      else if(uKind<.5135){lit=pigment*(.57+.36*light)+reflection*(.13+.24*fr)+film*.92*(.12+.23*fr)+shine*.42;}
      else if(uKind<.5145){lit=mix(pigment*.56,film,.368)+reflection*(.20+.55*fr)+vec3(.13)+key*shine*.45+film*(.10+.15*night);alpha*=clamp(.62+.37*fr,.62,.97);}
      else if(uKind<.5155){float pulse=.93+.07*sin(uTime*1.6+world.y*2.9+world.x*.45);lit=color.rgb*(.65+.20+night*.80)*pulse+film*.11+vec3(.10);}
      else{lit=mix(pigment*(.38+.55*light),reflection,.35+.18*fr)+film*.31+vec3(.10)+shine*.5;}
      lit+=courtLight(world)*(.09+.13*fr);
      float reflectivity=uKind<.5115?.16:uKind<.5125?.93:uKind<.5145?.60:.42;
      // Glass/chrome catch actual shelf and street fixtures; emissive strips stay luminous.
      lit=midnightSurface(lit,(uKind>.5145&&uKind<.5155)?1.:.08,reflectivity);
      // No change to the established fog or lighting outside this material family.
      float fog=clamp((distance(world,uEye)-12.)*uDensity,0.,.80);
      lit=mix(lit,uFog,fog*.72);
      gl_FragColor=vec4(pow(clamp(lit,0.,1.),vec3(.89)),alpha);return;
    }
    if(uKind>.392&&uKind<.410){
      float weight=max(color.r,max(color.g,color.b));
      float wave=noise2(world.xz*.46+vec2(uTime*.055,-uTime*.034)+world.y*.2);
      float weave=noise2(world.xz*1.6+vec2(-uTime*.08,uTime*.025)+world.y*.31);
      float density=smoothstep(.14,.81,wave)*(.59+.41*weave);
      float horizon=1.-smoothstep(22.,56.,length(world-uEye));
      float a=weight*weight*density*horizon*(.25+.53*uDay.y);
      if(uKind>.399&&uKind<.404)a*=1.22+.12*sin(uTime*1.7+world.y*3.);
      if(uKind>.404)a*=.72;
      vec3 pigment=color.rgb/max(weight,.001);
      vec3 fogColor=mix(mix(uLow,uSea,.30),pigment,.51+.11*uDay.y);
      gl_FragColor=vec4(fogColor,clamp(a,0.,.34)*uOpacity);return;
    }
    if(uKind>.286&&uKind<.299){
      float pulse=.55+.45*sin(world.x*2.9+world.z*1.7+uTime*.91);
      float a=(.16+.84*uDay.y)*(.48+.52*pulse)*(1.-smoothstep(16.,45.,length(world-uEye)));
      gl_FragColor=vec4(min(vec3(1.),color.rgb*1.4+.17),a*uOpacity);return;
    }
    vec3 c=color.rgb*texel.rgb;
    float dist=distance(world,uEye);
    if(uKind>=10.5){
      float castle=1.-step(11.5,uKind);
      float layer=max(0.,uKind-12.);
      vec3 hazeColor=mix(uLow,uHazeTint,.34)+uLux.z*vec3(.029,.036,.075);
      float depth=length(world-uEye)/100.;
      float surge=smoothstep(.8,1.,uDay.z);
      float fog=1.-exp(-uHorizon.x*pow(max(depth,.001),uHorizon.y)*(1.+.13*layer)*(1.+surge*mix(.64,.18,castle)));
      fog=clamp(fog,0.,.985);
      float sat=dot(c,vec3(.299,.587,.114));
      vec3 body=mix(c,vec3(sat),clamp(fog*.75,0.,.76));
      body=mix(body,mix(uMid,uSea,.33),(.13+.27*uDay.y)*(1.-color.a*.8));
      vec3 lit=mix(body,hazeColor,fog);
      float emissive=castle*smoothstep(.47,.73,color.a)*uHorizon.z*(.20+.80*uDay.y);
      lit+=c*emissive*(.32+.36*(1.-fog));
      // Preserve the hue of intense original rose/cyan lamps rather than clipping them to white.
      lit/=max(1.,max(lit.r,max(lit.g,lit.b)));
      gl_FragColor=vec4(clamp(lit,0.,1.),1.);return;
    }
    if(uKind>8.5){
      float farBand=step(9.5,uKind);
      vec3 rock=mix(color.rgb,uSea,.19);
      float base=.80*(.58+farBand*.23);
      float surge=smoothstep(.80,1.,uDay.z);
      float haze=base+surge*(.39-.07*farBand);
      // The distance layers retain silhouette contrast; denser toward dawn.
      vec3 ridgeFog=uLow;
      vec3 rockNight=mix(rock,uSea,.14+.26*uDay.y);
      vec3 legacy=mix(color.rgb,uFog,clamp((dist-7.)*uDensity,0.,.84)*(1.-.38*min(color.a,1.)));
      gl_FragColor=vec4(mix(mix(rockNight,ridgeFog,haze),legacy,uDay.x),1.);return;
    }
    if(uKind>5.5&&uKind<6.5){
      vec3 dir=normalize(world-uEye);float h=dir.y;
      vec3 sky=mix(vec3(.90,.53,.65),vec3(.42,.32,.62),smoothstep(-.015,.16,h));
      sky=mix(sky,vec3(.135,.12,.31),smoothstep(.11,.52,h));
      vec2 p=dir.xz/(max(h,.0)+.105)*2.1;
      float clouds=noise2(p)*.58+noise2(p*2.2+6.1)*.29+noise2(p*5.6)*.13;
      float layer=smoothstep(.46,.68,clouds)*smoothstep(-.03,.08,h)*(1.-smoothstep(.35,.72,h));
      sky=mix(sky,mix(vec3(.53,.35,.62),vec3(.94,.63,.75),smoothstep(.55,.74,clouds)),layer*.80);
      if(uDay.w>.5){
        vec3 gradient=mix(uLow,uMid,smoothstep(-.015,.22,h));
        gradient=mix(gradient,uHigh,smoothstep(.14,.67,h));
        gradient=mix(gradient,mix(uMid,uLow,.56),layer*.49);
        sky=mix(gradient,sky,uDay.x);
        float sd=length(dir-normalize(uSun));
        sky+=vec3(1.,.81,.54)*smoothstep(-.05,.09,uSun.y)*(1.-uDay.x)*(.48*exp(-sd*8.)+.87*(1.-smoothstep(.033,.036,sd)));

      }
      if(uLux.z>.001){
        vec3 md=normalize(uMoonA.xyz-uEye+vec3(.00001));
        float nearMoon=exp(-max(0.,1.-dot(dir,md))*5.0)*smoothstep(-.02,.08,md.y);
        float atHorizon=exp(-pow((h-.045)/.205,2.));
        float mistBand=exp(-pow((h-.25)/.29,2.));
        float cloudLuma=smoothstep(.4,.73,clouds);
        float spectrum=.5+.5*sin(dir.x*2.6-dir.z*1.5+h*3.);
        vec3 veil=mix(vec3(.45,.28,.88),vec3(.21,.74,.84),spectrum);
        sky+=uLux.z*(veil*(.143*atHorizon+.070*mistBand+.14*layer*cloudLuma)+vec3(.34,.38,.69)*nearMoon*.104);
      }
      // Storm-only luminous clouds; the terrain, ocean and lightning are untouched.
      if(uStorm>.5){
        float veil=noise2(dir.xz*3.8+vec2(uTime*.018,-uTime*.012))*.62+noise2(p*.9+3.4)*.38;
        float ribbon=.5+.5*sin(dir.x*5.4+dir.z*3.1+h*6.8+veil*4.2+uTime*.045);
        vec3 opal=mix(vec3(.98,.59,.78),vec3(.48,.86,1.),smoothstep(.18,.77,ribbon));
        opal=mix(opal,vec3(.55,.96,.74),smoothstep(.67,.98,veil)*.64);
        opal=mix(opal,vec3(.99,.89,.61),smoothstep(.74,.96,clouds)*.52);
        float glow=smoothstep(.24,.78,veil)*.52+layer*.26;
        vec3 base=mix(vec3(.72,.48,.77),vec3(.45,.45,.73),smoothstep(.0,.65,h));
        sky=mix(sky,base,.72);
        sky=mix(sky,opal,.25+glow);
        sky+=vec3(.08,.06,.10)*layer;
      }
      // World-plane coordinates, not a camera-locked overlay. Only sky pixels
      // are affected; castle, moons, ocean and all geometry occlude the arch.
      if(uRainbow>0. && dir.z<-.001){
        float t=(-54.-uEye.z)/dir.z;vec3 hit=uEye+dir*t;
        vec2 st=vec2((hit.x+40.)/50.,(25.-hit.y)/27.);
        if(t>0.&&st.x>=0.&&st.x<=1.&&st.y>=0.&&st.y<=1.){
          vec4 pearl=texture2D(uRainbowTex,st);sky=mix(sky,pearl.rgb,pearl.a*uRainbow);
        }
      }
      // Ride-driven sky personality: the moons swell and swirl with rainbow
      // bands, opal aurora ribbons ripple across the sky and the stars twinkle.
      float swirlAmt=clamp(uSkyMood.x*.9+uSkyMood.w,0.,2.);
      if(swirlAmt>.01){
        sky+=moonSwirl(dir,uEye,uMoonA,0.,uSkyMood.y,uSkyMood.z,swirlAmt);
        sky+=moonSwirl(dir,uEye,uMoonB,1.,uSkyMood.y,uSkyMood.z,swirlAmt);
        float wob=sin(dir.x*6.5+sin(dir.z*4.2+uSkyMood.y*.6)*2.4+dir.y*9.-uSkyMood.y);
        float aur=smoothstep(.45,1.,wob)*smoothstep(.02,.22,h)*(1.-smoothstep(.45,.9,h));
        sky+=opalRamp(uSkyMood.z*.45+dir.y*.7+dir.x*.3+uSkyMood.y*.04)*aur*min(swirlAmt,1.6)*.11;
        sky*=mix(vec3(1.),mix(vec3(1.10,.9,1.18),vec3(.9,1.12,1.06),.5+.5*sin(uSkyMood.z)),clamp(swirlAmt*.10,0.,.2));
      }
      vec2 stars=floor(vec2(atan(dir.x,dir.z)*160.,h*340.)),starCell=stars;
      float twinkle=.72+.28*sin(uSkyMood.y*1.7+hash(starCell+7.3)*6.2831);
      float dotStar=smoothstep(.997,1.,hash(stars))*smoothstep(.09,.28,h)*mix(1.,twinkle,clamp(uSkyMood.x+uSkyMood.w,0.,1.));
      sky=floor((sky+dotStar*.64*(uDay.w>.5?uDay.y*.97:1.))*58.+.5)/58.;
      // Blend the analytic discs after the world palette quantization so their
      // gradients remain smooth while the original PS1-style sky is retained.
      if(uDay.w>.5)sky=celestialDiscs(sky,dir);
      gl_FragColor=vec4(sky,1.);return;
    }
    if(uKind<6.5){
    if(uOutside>.5){
      float pink=spill(world.xz,vec2(2.9,-4.),vec2(.57,.32))+0.7*spill(world.xz,vec2(2.9,5.7),vec2(.7,.6));
      float blue=spill(world.xz,vec2(-2.6,2.1),vec2(.46,.38));
      c*=vec3(1.01,.90,1.11);
      c+=c*(pink*vec3(.30,.05,.19)+blue*vec3(.02,.13,.18));
      if(uKind>0.5&&uKind<1.5){
        vec2 cell=floor(vec2(world.x*1.9,world.z*9.5));
        float ripple=hash(cell+vec2(floor(uTime*.67)*.17,0.));
        float lane=exp(-abs(world.x+8.5+.14*world.z)*.16);
        float glint=smoothstep(.64,.995,ripple)*(.20+.80*lane);
        c=mix(vec3(.16,.20,.40),vec3(.32,.42,.64),.36+.33*sin(world.z*.72)+.24*ripple);
        c+=glint*mix(vec3(.24,.33,.52),vec3(.98,.56,.78),lane);
        if(uDay.w>.5){
          vec3 ray=normalize(world-uEye);
          vec3 sea=mix(uSea,uLow,.39*exp(-abs(ray.y)*6.));
          sea+=.06*(ripple-.45)+.065*sin(world.z*.72)+glint*.28;
          c=mix(sea,c,uDay.x);
          c+=uHorizon.w*.83*.67*(.43+.57*uDay.y)*(vec3(1.,.76,.96)*sheen(ray,uMoonA,ripple)+vec3(.62,1.,.93)*sheen(ray,uMoonB,ripple));
          if(uLux.w>.001){
            vec3 md=normalize(uMoonA.xyz-uEye+vec3(.00001));
            float l=length(normalize(ray.xz+vec2(.00001))-normalize(md.xz+vec2(.00001)));
            float w=.035+.080*abs(ray.y);
            float gleam=exp(-l*l/(w*w))*smoothstep(.0,.13,md.y);
            float streak=pow(.5+.5*sin(world.z*3.7+sin(world.x*1.2+uTime*.35)*1.8+uTime*.6),5.);
            c+=uLux.w*(vec3(.49,.72,.95)*gleam*(.025+.17*streak)*(.40+.6*ripple));
            c+=uLux.z*vec3(.025,.045,.066)*(1.-smoothstep(.0,.55,abs(ray.y)));
          }
          if(world.z>293.&&world.z<350.&&world.x>108.&&world.x<255.){
            float arc=326.+8.*sin((world.x-120.)*.031);
            float band=exp(-pow((world.z-arc)/8.5,2.));
            float pulse=pow(.5+.5*sin(world.x*1.8+world.z*2.1+uTime*.7),3.);
            vec3 tint=mix(vec3(.92,.44,.77),vec3(.42,.90,1.),.5+.5*sin(world.x*.055));
            c+=tint*band*pulse*(.025+.19*uDay.y);
          }
          if(uCastle.w>0. && ray.y<0.){
            vec2 toCastle=uCastle.xz-uEye.xz;
            float horiz=length(toCastle),angular=uCastle.w/max(horiz,1.);
            float lane=length(normalize(ray.xz+vec2(.00001))-normalize(toCastle));
            float width=.015+angular*.78;
            float band=exp(-lane*lane/(width*width))*smoothstep(.62,.99,ripple);
            float fog=exp(-uHorizon.x*pow(max(horiz/100.,.01),uHorizon.y));
            c+=vec3(.45,.87,.93)*band*uHorizon.w*uHorizon.z*fog*(.035+.18*uDay.y)*exp(-abs(ray.y)*3.6);
          }
        }
      }else if(uKind>1.5&&uKind<2.5&&world.y>-.04){
        float jitter=hash(floor(world.xz*vec2(15.,24.)));
        float strip=sin(world.x*5.2+sin(world.z*2.6))*.5+.5;
        float puddle=smoothstep(.35,.85,strip*.61+.30*sin(world.z*3.3+world.x)+.15*jitter);
        c=mix(c,c*vec3(.66,.67,.88)+vec3(.014,.022,.05),puddle*.69);
        c+=puddle*(.20+.66*jitter)*(pink*vec3(.49,.12,.39)+blue*vec3(.06,.27,.38));
      }
    }else if(uDensity>0.){
      float pink=spill(world.xz,vec2(-3.7,.3),vec2(.50,.31))+spill(world.xz,vec2(0.,-4.7),vec2(.70,.43));
      float honey=spill(world.xz,vec2(2.0,-1.65),vec2(.64,.63));
      c*=vec3(1.04,.90,1.09);
      c+=c*(vec3(.30,.06,.25)*pink+vec3(.36,.20,.09)*honey);
      if(uKind>4.5&&world.y<.08){
        float shine=pow(hash(floor(world.xz*vec2(18.,23.))),5.);
        c+=shine*(pink*vec3(.16,.045,.14)+honey*vec3(.11,.075,.05));
      }
    }
    }
    if(uPool.w>0. && world.x>63. && world.x<93. && world.z>25.76 && world.z<33.76 && world.y<3.4){
      vec2 p=world.xz-vec2(68.,29.71);
      float lip=min(length(p)-2.4,max(abs(p.y)-(p.x<16.?1.04:2.78),max(-p.x,p.x-23.6)));
      float d2=max(0.,lip);
      float t=uTime*.65;
      vec2 q=p*4.+vec2(sin(p.y*3.+t),cos(p.x*2.4-t));
      float wave=sin(q.x+t)+sin(q.y-t*.7)+.64*sin(q.x+q.y*1.4+t*.8);
      float caustic=pow(max(0.,1.-abs(wave)*1.7),3.);
      vec3 hue=uPool.rgb;
      if(abs(world.y+.08)<.002 && lip<.012){
        vec3 ray=normalize(world-uEye);
        ray.y=max(.045,-ray.y);
        vec2 roof=p+ray.xz*8.1/ray.y+.18*wave;
        vec2 bars=abs(fract(roof*.5+vec2(0.,.5))-.5);
        float frame=(1.-smoothstep(.008,.031,min(bars.x,bars.y)))*step(-10.,roof.x)*step(roof.x,16.)*step(abs(roof.y),4.);
        float sheen=pow(1.-clamp(ray.y,0.,1.),3.);
        vec3 pearl=.5+.5*cos(wave*.58+vec3(0.,2.,4.)+ray.x*2.+t);
        float edge=exp(3.*min(0.,lip));
        c=vec3(.025,.048,.14)+hue*hue*(.23+.055*wave+.38*edge)+.12*pearl+.22*caustic*hue;
        c+=uDeepNight*(.25+.30*caustic+.14*edge)*hue;
        c+=.095*caustic+frame*.29*vec3(.85,.8,1.)+sheen*vec3(.12,.09,.19);
        vec3 reflected=normalize(ray+vec3(.016*wave,.012*sin(q.x),.01*wave));
        vec3 moon=normalize(uMoonA.xyz-uEye);
        if(uMoonA.w>0.)c+=vec3(1.,.73,.84)*.30*pow(max(0.,dot(reflected,moon)),max(180.,.55/pow(max(.012,uMoonA.w/max(length(uMoonA.xyz-uEye),.001)),2.)));
      }else{
        float bounce=exp(-1.35*d2-1.18*abs(world.y))*(.16+.19*caustic+.036*wave);
        c+=hue*bounce*uPool.w;
      }
    }
    // AM-BIO01 — analytic shore wash over the actual graded beach.
    if(uKind>.20&&uKind<.30){
      float h=world.y;
      float wave=sin(world.x*.42+world.z*.19-uTime*.69)*.07+sin(world.z*.73-world.x*.13-uTime*.41)*.028;
      float crest=-.91+wave+.065*sin(uTime*.61);
      float damp=1.-smoothstep(-.64,-.14,h);
      float film=1.-smoothstep(crest+.045,crest+.20,h);
      float grain=hash(floor(world.xz*34.));
      float pin=pow(grain,19.);
      vec3 ray=normalize(world-uEye);
      vec3 moonRay=normalize(uMoonA.xyz-uEye+vec3(.00001));
      float sparkle=pow(max(0.,dot(reflect(ray,normalize(vNacreNormal)),moonRay)),18.);
      vec3 nacre=mix(vec3(.23,.47,.48),vec3(.48,.32,.59),.5+.5*sin(world.z*.29+world.x*.41));
      c=mix(c,c*.53+vec3(.012,.013,.035),damp*.84);
      c+=damp*(pin*.11*nacre+sparkle*.16*vec3(.69,.78,.92))*(.3+.7*uDay.y);
      c=mix(c,mix(uSea,uLow,.22)*.68,film*.32);
      float band=exp(-pow((h-crest)/.036,2.));
      float broad=exp(-pow((h-crest+.035)/.10,2.));
      float foam=.36+.64*noise2(world.xz*1.7+vec2(uTime*.13,0.));
      float bloom=uDay.y*foam*(band*.372+broad*.090);
      c+=bloom*mix(vec3(.18,.92,.76),vec3(.48,.57,1.),.5+.5*sin(world.x*.29+world.z*.59));
      c+=band*(1.-uDay.y)*vec3(.13,.16,.18)*.52;
      float sPath=80.+5.*sin((world.z-108.)*.06)+17.*smoothstep(181.,220.,world.z);
      float pathMask=(1.-smoothstep(.8,2.15,abs(world.x-sPath)))*smoothstep(112.,122.,world.z)*(1.-smoothstep(224.,234.,world.z));
      float sil=pow(hash(floor(world.xz*27.)),21.);
      c+=pathMask*sil*(.06+.16*uDay.y)*mix(vec3(.73,.58,.81),vec3(.50,.91,.81),.5+.5*sin(world.z*.79+world.x*1.6));
      float forestMask=smoothstep(120.,128.,world.z)*(1.-smoothstep(215.,223.,world.z))*smoothstep(.10,.42,world.y);
      float mineral=pow(hash(floor(world.xz*23.)),22.);
      float scatter=.48+.52*pow(.5+.5*sin(world.x*1.73+world.z*.91+dot(normalize(uEye-world),vec3(.57,.58,.57))*5.),3.);
      vec3 mica=.5+.5*cos(vec3(0.,2.094,4.189)+world.x*1.7+world.z*.6);
      c+=forestMask*mineral*scatter*(.035+.32*uDay.y)*mica*(.74+.26*pathMask);

    }
    // AM-GEO04: calm pond shimmer, free falling water and foam.
    if(uKind>.060&&uKind<.070){
      float p=.5+.5*cos(world.x*.82+world.z*.58+normalize(world-uEye).x*4.+vec3(0.,2.,4.).x);
      c+=mix(vec3(.24,.11,.27),vec3(.13,.35,.32),p)*(.32+.75*uDay.y);
    }
    if(uKind>.070&&uKind<.120){
      vec3 n=normalize(vNacreNormal);float t=uTime;
      float wav=sin(world.x*5.1+world.z*2.7-t*2.0+2.3*sin(world.z*1.9+t*.4)+.8*sin(world.x*2.8))+sin(world.z*6.1-world.x*2.1+t*1.6+1.3*sin(world.x*1.7-world.z*1.4));
      float line=pow(max(0.,1.-abs(wav)*1.24),2.);
      float rim=smoothstep(.30,.57,c.g);float core=smoothstep(.46,.78,c.g);
      vec3 nacre=.5+.5*cos(wav*.57+vec3(0.,2.,4.)+world.z*.19);
      float quiet=1.-step(.085,uKind);
      float shimmer=.10+line*(.16+.12*uDay.y)*(1.-quiet*.57);
      c=mix(vec3(.05,.11,.16),vec3(.12,.32,.34),rim)+nacre*.052+vec3(.21,.68,.62)*shimmer;
      c+=uDay.y*vec3(.055,.20,.19)*rim;
      if(uKind>.100&&uKind<.110){
        float u=world.z*19.+world.x*9.;float v=world.y*5.+t*4.9;
        float stream=smoothstep(.28,.95,noise2(vec2(u,v*.93))*.72+.28*sin(u*2.3+noise2(vec2(u*.3,v*.4))*1.7));
        float fil=pow(.5+.5*sin(u*2.7+.55*sin(v)),6.);
        c=mix(vec3(.17,.46,.51),vec3(.76,.92,.91),stream*.74+fil*.27);
        c+=uDay.y*vec3(.08,.12,.15);
      }
      if(uKind>.110){float a=noise2(world.xz*18.+vec2(t*1.8,-t*1.2));float bubbles=pow(noise2(world.xz*31.+vec2(t*2.5,t*.8)),3.);c=mix(c,vec3(.72,.90,.89),core*(.38+.55*a)+.20*bubbles);}
      c+=.08*nacre*pow(1.-abs(dot(normalize(world-uEye),n)),3.);
    }
    // AM-BOT02: water flows north; flow bands brighten over inclined cascades.
    if(uKind>.12&&uKind<.165){
      vec3 n=normalize(vNacreNormal);float slope=1.-abs(n.y);
      float t=uTime*.83;
      float w=sin(world.z*7.1+t*5.7+2.3*sin(world.x*3.1+t*.32)+.6*sin(world.z*2.3))+sin(world.x*5.3+world.z*2.9+t*2.7+1.2*sin(world.z*1.6));
      float lines=pow(max(0.,1.-abs(w)*1.28),2.);
      float foam=pow(.5+.5*sin(world.z*18.+t*8.2+world.x*2.0),9.);
      float rim=smoothstep(.35,.58,c.g);
      vec3 pearl=.5+.5*cos(w*.68+vec3(0.,2.,4.)+world.x*.46+t*.20);
      c=mix(vec3(.06,.13,.19),vec3(.11,.32,.35),rim)+.07*pearl+.072*lines*vec3(.49,.91,.86);
      c+=uDay.y*(vec3(.08,.20,.23)*rim+lines*vec3(.075,.27,.22));
      float fall=exp(-pow((world.z-115.0)/.42,2.))+exp(-pow((world.z-118.2)/.46,2.))+exp(-pow((world.z-121.0)/.43,2.));
      c+=foam*min(1.,slope*5.+fall*.70)*vec3(.38,.66,.72);
      // Sea outlet color is blended by alpha below, not a fixed ocean pigment.
      c+=.05*pow(max(0.,dot(normalize(world-uEye),vec3(0.,-.4,.92))),6.)*pearl;
    }
    if(uKind>.165&&uKind<.20){
      vec3 n=normalize(vNacreNormal);vec3 ray=normalize(world-uEye);
      float pearl=.5+.5*sin(7.*dot(ray,n)+world.x*.48+world.z*.27);
      c+=.10*mix(vec3(.65,.36,.69),vec3(.22,.72,.66),pearl)+pow(hash(floor(world.xz*34.)),17.)*.14;
      c+=uDay.y*vec3(.035,.065,.068);
    }
    // AM-BOT04: dark oilglass with thin luminous pastel edges.
    if(uKind>.299&&uKind<.310){
      float leaf=step(.303,uKind);
      vec3 n=normalize(vNacreNormal), ray=normalize(world-uEye);
      vec3 moon=normalize(uMoonA.xyz-uEye+vec3(.00001));
      float rim=pow(1.-abs(dot(ray,n)),2.5),litMoon=pow(abs(dot(n,moon)),2.);
      float energy=smoothstep(.16,.70,max(c.r,max(c.g,c.b)));
      float travel=.5+.5*sin(world.z*.39+world.x*.52+world.y*.87-uTime*.36);
      vec3 pearl=.5+.5*cos(vec3(0.,2.094,4.189)+dot(ray,n)*5.0+travel*2.+world.y*.27);
      float night=smoothstep(.18,.92,uDay.y);
      c=mix(c,c*vec3(.62,.77,1.05)+vec3(.012,.021,.045),night*(1.-energy)*.79);
      c+=leaf*(.031+.13*rim+.065*litMoon)*pearl*(.22+.78*night);
      c+=leaf*night*energy*(c*(.32+.63*travel)+.12*pearl*rim);
      c+=leaf*night*energy*energy*vec3(.045,.11,.105);
    }
    // AM-BOT05: the Imperial Pearl Parasol's living black-opal bark.
    // Spatial chromatic resonance travels upward, catches fluted ridges and
    // changes with view angle. Dark valleys are retained even at midnight.
    if(uKind>.4895&&uKind<.499){
      vec3 N=normalize(vNacreNormal),V=normalize(uEye-world);
      float rim=pow(1.-abs(dot(N,V)),2.2),night=smoothstep(.12,.89,uDay.y);
      float angle=atan(N.z,N.x);
      float wave=.5+.5*sin(world.y*1.19 + angle*1.9 + world.x*.13-world.z*.11-uTime*.52);
      vec3 opal=.5+.5*cos(vec3(0.,2.094,4.189)+angle*.93+world.y*.37+wave*3.2+dot(N,V)*2.6);
      vec3 prism=mix(vec3(.16,.32,.39),mix(vec3(.95,.56,.81),vec3(.39,.91,.79),opal.g),opal.b*.7+.18);
      float e=smoothstep(.11,.51,max(c.r,max(c.g,c.b)));
      if(uKind<.4925){
        float silk=pow(.5+.5*sin(world.x*2.4+world.z*1.9+world.y*.64+angle*3.1),3.);
        float ridge=smoothstep(.045,.21,max(c.r,max(c.g,c.b)));
        float seam=pow(wave,3.)*(.32+.68*ridge);
        vec3 spectral=mix(vec3(.22,.61,.66),vec3(.80,.38,.72),opal.r);
        spectral=mix(spectral,vec3(.95,.81,.52),pow(opal.b,5.)*.65);
        c=mix(c,c*.64+vec3(.023,.037,.053),night*.61);
        c+=prism*(.033+.07*rim+night*(.065+.19*silk*rim))*(.45+.55*ridge);
        c+=night*spectral*(.56*seam+.09*rim)*(.46+.54*ridge);
      }else if(uKind<.4955){
        c+=opal*(.037+.11*rim)*(.36+.64*night);
        c+=night*e*(c*.50+prism*.19*rim);
      }else{
        c+=(.035+.08*rim)*opal+night*(c*.34+.09*e*opal);
        c=mix(c,c*vec3(1.08,1.01,1.03),night);
      }
    }
    if(uKind>.486&&uKind<.4895){
      vec3 N=normalize(vNacreNormal),V=normalize(uEye-world);
      float glint=pow(1.-abs(dot(N,V)),3.);
      float seam=pow(.5+.5*sin(world.x*17.2+world.z*14.3+world.y*19.),8.);
      vec3 glimmer=.5+.5*cos(vec3(0.,2.094,4.189)+world.x*.77+world.z*.59+dot(N,V)*6.);
      c+=uDay.y*(.10*glint+seam*.17)*glimmer;
    }
    // AM-BOT01: selectively brighten leaf tips, not the entire canopy.
    if(uKind>.31&&uKind<.39){
      float tip=smoothstep(.23,.59,max(c.r,max(c.g,c.b)));
      float breath=.90+.10*sin(uTime*.46+world.x*.17+world.z*.27);
      c+=c*uDay.y*(.10+.76*tip)*breath;
      c+=uDay.y*tip*tip*vec3(.018,.070,.067)*breath;
    }
    if(uKind>.369&&uKind<.389){
      float isPetal=step(.38,uKind),tip=smoothstep(.21,.65,max(c.r,max(c.g,c.b)));
      vec3 ray=normalize(world-uEye),normal=normalize(vNacreNormal);
      float glint=pow(1.-abs(dot(ray,normal)),2.);
      vec3 pearl=.5+.5*cos(vec3(0.,2.,4.)+world.x*.28+world.z*.32+dot(ray,normal)*5.);
      c+=isPetal*(.045+.13*glint)*pearl*tip+c*uDay.y*tip*(.11+.19*isPetal);
    }
    if(uKind>.41&&uKind<.49){
      float wet=1.-smoothstep(-.92,-.15,world.y);
      float grain=pow(hash(floor(world.xz*21.)),14.);
      c*=1.-wet*.30;
      c+=wet*grain*uDay.y*vec3(.14,.29,.28);
    }
    if(uNacre>.5){vec3 castLight=nacreSpill(world,normalize(vNacreNormal));c+=(vec3(.16)+c*.68)*castLight*(1.-.55*clamp(color.a,0.,1.));}
    if(uOutside>.5 && uKind<5.5 && (uKind<.5||uKind>1.5) && uLux.z>.001){
      float upward=max(0.,normalize(vNacreNormal).y);
      float nonLamp=1.-.82*clamp(color.a,0.,1.);
      vec3 md=normalize(uMoonA.xyz-uEye+vec3(.00001));
      float catching=max(0.,dot(normalize(vNacreNormal),md))*smoothstep(0.,.12,md.y);
      c+=uLux.z*nonLamp*(vec3(.035,.045,.082)*(.33+.67*upward)+vec3(.028,.05,.065)*catching);
    }
    if(uOutside>.5&&uKind<.5){c+=courtLight(world)*(.29+.24*abs(normalize(vNacreNormal).y));}
    // Grade ordinary scenery, foliage and people only after twilight. Ocean
    // has its own darkened palette and moon reflection; keep the luminous surf.
    if(!(uKind>.5&&uKind<1.5)){
      float em=smoothstep(.18,.86,color.a);
      float pigment=max(color.r,max(color.g,color.b));
      if((uKind>.299&&uKind<.39)||(uKind>.4925&&uKind<.499))em=max(em,smoothstep(.30,.82,pigment)*.76);
      if(uKind>.20&&uKind<.30)em=max(em,smoothstep(.28,.73,max(c.r,max(c.g,c.b)))*.75);
      if(uKind>.06&&uKind<.19)em=max(em,.34);
      float gloss=(uKind>2.5&&uKind<4.5)?.64:((uKind>.41&&uKind<.49)?.30:.12);
      c=midnightSurface(c,em,gloss);
      if(uOutside>.5&&uKind<.5)c+=uDeepNight*courtLight(world)*.18;
    }
    float fog=uKind<6.5?clamp((dist-7.)*uDensity,0.,.84)*(1.-.38*min(color.a,1.)):0.;
    vec3 lit=mix(c,uFog,fog)+homeRadiance(world)*fog*.23;float d=mod(gl_FragCoord.x+2.*mod(gl_FragCoord.y,2.),4.)/4.;
    if(uOutside>.5&&uPool.w>.01&&uKind>.5&&uKind<1.5&&world.y<-.99&&world.y> -1.14){
      vec3 bloom=cascadeOcean(world.xz,dist);
      lit+=bloom*(1.-min(.62,fog*.66));
    }
    float alpha=uOpacity;
    // Translucent existing panes retain depth and mullions; only the illuminated glass gain is raised.
    if(uKind<.05&&uOpacity>.065&&uOpacity<.24&&abs(color.a-.16)<.025){
      vec3 rg=homeRadiance(world);
      float gain=clamp(max(rg.r,max(rg.g,rg.b)),0.,1.1);
      alpha=min(.46,alpha+gain*.21);
      lit+=rg*.20;
    }
    if((uKind>.082&&uKind<.088)||(uKind>.152&&uKind<.160)){
      // Alpha is evaluated before the surf. Actual ocean shading remains visible
      // underneath, including all time-scrubbed colors and lunar reflections.
      alpha*=smoothstep(-1.012,-.50,world.y);
    }
    gl_FragColor=vec4(floor(clamp(lit,0.,1.)*48.+d)/48.,alpha);}`;
  function skyCube(){
    const out=[],faces=[
      [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],
      [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],
      [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]];
    for(const [a,b,c,d] of faces)for(const p of [a,b,c,a,c,d])out.push(...p,0,1,0,1,1,1,0,0,0);
    return new Float32Array(out);
  }
  function renderer(canvas) {
    const gl=canvas.getContext("webgl",{alpha:true,antialias:false,depth:true,preserveDrawingBuffer:false})||canvas.getContext("experimental-webgl");
    if(!gl)return softwareRenderer(canvas);
    function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
    const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
    const loc={}, tex=new Map();for(const n of ["uDeepNight","uLightPos[0]","uLightColor[0]","uRadiancePos[0]","uRadianceColor[0]","uLux","uBow","uHorizon","uCastle","uHazeTint","uCelBody[0]","uCelColor[0]","uSkyPixel","uDay","uHigh","uMid","uLow","uSea","uSun","uPhase","uPool","uModel","uVP","uEye","uFog","uDensity","uTex","uOutside","uKind","uTime","uOpacity","uStorm","uRainbow","uRainbowTex","uNacre","uTint","uSkyMood","uMoonA","uMoonB"])loc[n]=gl.getUniformLocation(prog,n);
    const attrs=[["aP",3,0],["aN",3,3],["aC",3,6],["aE",1,9],["aT",2,10]].map(([n,size,offset])=>[gl.getAttribLocation(prog,n),size,offset]);
    attrs.forEach(([i])=>gl.enableVertexAttribArray(i));
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
    let scene=null,sources=[],buffers=[],residentNode=null,residentPart=null,residentBuffers=[],residentBounds=null,residentHasSky=false,hasSky=false,whiteTint=[1,1,1],skyBuf=gl.createBuffer();const view=makeView();liveViews.push(view);
    // Per-frame GL state cache: the draw pass sends a uniform, texture or buffer only when it changes.
    let lastTex=null,lastKind=NaN,lastTR=NaN,lastTG=NaN,lastTB=NaN,lastOpacity=NaN,lastBuf=null,lastModel=null,lastModelGen=-1,genSeq=0;
    const skyModel=new Float32Array([100,0,0,0, 0,100,0,0, 0,0,100,0, 0,0,0,1]);
    const matA=new Float32Array(16),matB=new Float32Array(16),matC=new Float32Array(16);
    gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);gl.bufferData(gl.ARRAY_BUFFER,skyCube(),gl.STATIC_DRAW);
    function texture(key){if(tex.has(key))return tex.get(key);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
      // A canvas tainted by a file:// image (sign photos, see local-image-loader.js)
      // cannot be uploaded as a texture: fall back to one fog-coloured pixel so the
      // rest of the room still draws.
      try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pattern(key));}catch(e){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([103,81,134,255]));}
      const linear=key.startsWith("sign|art-")||key.startsWith("floor|");gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);
      const wrap=key.startsWith("sign|")||key==="nacreous-rainbow"?gl.CLAMP_TO_EDGE:gl.REPEAT;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);tex.set(key,t);return t;}
    return {
      mode:"WebGL",
      setRoot(root){sources=sceneLights(root);
        // CG-SYS01: retain the shared coast's GPU geometry while rebuilding room actors.
        const nextResident=root.children.find(n=>n.residentGeometry)||null;
        if(nextResident!==residentNode){
          residentBuffers.forEach(b=>gl.deleteBuffer(b));residentBuffers=[];residentPart=null;
          residentNode=nextResident;residentBounds=null;residentHasSky=false;
        }
        buffers.forEach(b=>gl.deleteBuffer(b));buffers=[];hasSky=false;view.on=false;view.bounds=new Map();
        lastTex=null;lastKind=NaN;lastTR=NaN;lastTG=NaN;lastTB=NaN;lastOpacity=NaN;lastBuf=null;lastModel=null;lastModelGen=-1;
        scene=batch(root,(key,data,bound)=>{const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);if(key==="sky")hasSky=true;return {b,t:texture(key),key,bound,neon:key.startsWith("sign|nacre-"),live:key.startsWith("sign|art-")||key.startsWith("floor|"),revision:-1,kind:key.startsWith("sign|nacre-")?-1:key.startsWith("floor|")?7:(({lunar:8,ridgeNear:9,ridgeFar:10,horizonCastle:11,horizonRidge0:12,horizonRidge1:13,horizonRidge2:14,horizonRidge3:15,livingSand:.25,pondWater:.075,riverMouth:.085,branchWater:.095,fallWater:.105,foamWater:.115,mineralVein:.065,creekWater:.15,creekMouth:.155,creekStone:.18,nacreBotanic:.35,cathedralBark:.491,cathedralLeaf:.494,cathedralFlower:.497,cathedralStone:.488,cathedralSpore:.298,moonwoodLeaf:.305,moonwoodBark:.301,botanicaPetal:.385,botanicaLeaf:.375,botanicaSpore:.29,moonwoodSpore:.296,botanicaMist:.397,botanicaSpray:.402,botanicaDrift:.406,nacreStone:.45,shoreDark:.511,shoreChrome:.512,shoreEnamel:.513,shoreMembrane:.514,shoreEmission:.515,shoreGem:.516,courtPaving:.517,courtFilament:.518,bridgeDeck:.519,bridgeFilament:.520,aviationPearl:.522,toothFilament:.523,cascadeWater:.524,jellyMembrane:.526,water:1,pavers:2,glass:3,metal:4,tile:5,"nacre-floor":5,sky:6})[key]||0),count:data.length/12};},view.bounds,(node,build)=>{
          if(residentPart&&node===residentNode){
            hasSky=hasSky||residentHasSky;
            for(const [cv,bound] of residentBounds)addArtBound(view.bounds,cv,bound);
            return residentPart;
          }
          const first=buffers.length;residentPart=build();residentBuffers=buffers.splice(first);
          residentHasSky=hasSky;residentBounds=new Map([...view.bounds].map(([cv,b])=>[cv,{...b}]));
          return residentPart;
        });},
      draw(eye,aim,opt={}) {
        if(!scene||gl.isContextLost())return;
        gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        const hz=opt.horizon===undefined?scene.node.horizon:opt.horizon;
        const vp=camera(eye,aim,canvas.width/canvas.height,opt.fov||.94,opt.roll||0,hz?3600:360);gl.uniformMatrix4fv(loc.uVP,false,vp);updateFrustum(view,vp);gl.uniform3fv(loc.uEye,eye);
        const cs=opt.celestial;
        gl.uniform1f(loc.uDeepNight,cs?.dark??0);
        const [lp,lc]=lightUniforms(sources,eye,opt.time||0,cs?.dark??0);
        gl.uniform4fv(loc["uLightPos[0]"],lp);gl.uniform4fv(loc["uLightColor[0]"],lc);
        const [rp,rc]=radianceUniforms(sources,eye,opt.time||0,cs?.dark??0);gl.uniform4fv(loc["uRadiancePos[0]"],rp);gl.uniform4fv(loc["uRadianceColor[0]"],rc);
        gl.uniform4fv(loc.uLux,opt.lux||[0,0,0,0]);gl.uniform2fv(loc.uBow,opt.bow||[0,0]);
        gl.uniform4f(loc.uHorizon,hz?.density??0,hz?.falloff??1,hz?.illumination??0,hz?.reflection??1);
        gl.uniform4fv(loc.uCastle,hz?.castle??[0,0,0,0]);
        gl.uniform3fv(loc.uHazeTint,hz?rgb(hz.hazeColor):[0,0,0]);
        gl.uniform4f(loc.uDay,cs?.evening??1,cs?.night??1,cs?.mist??.8,cs?1:0);
        gl.uniform1f(loc.uSkyPixel,2*Math.tan((opt.fov||.94)*.5)/canvas.height);
        if(cs?.bodies){
          const ordered=cs.bodies.slice().sort((a,b)=>Math.hypot(...b.center)-Math.hypot(...a.center));
          gl.uniform4fv(loc["uCelBody[0]"],ordered.flatMap(b=>[...b.center,b.radius]));
          gl.uniform4fv(loc["uCelColor[0]"],ordered.flatMap(b=>[...b.tint,b.phase]));
        }
        if(cs){
          ["uHigh","uMid","uLow","uSea"].forEach((k,i)=>gl.uniform3fv(loc[k],cs.colors[i]));
          gl.uniform3fv(loc.uSun,cs.sun);gl.uniform2fv(loc.uPhase,cs.phases);
        }
        gl.uniform3fv(loc.uFog,cs?cs.colors[2].map((x,i)=>x*(1-cs.evening)+rgb(opt.fog||"#675186")[i]*cs.evening):rgb(opt.fog||"#675186"));gl.uniform1f(loc.uDensity,opt.density??.014);
        const pool=scene.node.poolRGB;gl.uniform4f(loc.uPool,pool?.[0]||0,pool?.[1]||0,pool?.[2]||0,pool?1.25:0);gl.uniform1f(loc.uNacre,scene.node.nacreSideB?1:0);gl.uniform1f(loc.uOutside,opt.exterior?1:0);gl.uniform1f(loc.uTime,opt.time||0);gl.uniform1f(loc.uStorm,opt.storm?1:0);
        gl.uniform1f(loc.uRainbow,opt.rainbow||0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture("nacreous-rainbow"));gl.uniform1i(loc.uRainbowTex,1);gl.activeTexture(gl.TEXTURE0);
        const mood=opt.mood||{},moons=opt.moons||[],ma=moons[0]||[0,1,0,0],mb=moons[1]||[0,1,0,0];
        gl.uniform4f(loc.uSkyMood,mood.energy||0,mood.swirl||0,mood.hue||0,mood.kick||0);
        gl.uniform4f(loc.uMoonA,ma[0]||0,ma[1]||0,ma[2]||0,ma[3]||0);gl.uniform4f(loc.uMoonB,mb[0]||0,mb[1]||0,mb[2]||0,mb[3]||0);
        gl.uniform3f(loc.uTint,1,1,1);lastTR=1;lastTG=1;lastTB=1;
        // Draw the procedural sky first as a full background layer, centred on
        // the camera and without depth. It can no longer be clipped by the far
        // plane or pop in and out as the camera moves around the park.
        if(hasSky&&opt.sky!==false){
          gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
          skyModel[12]=eye[0];skyModel[13]=eye[1];skyModel[14]=eye[2];
          gl.uniformMatrix4fv(loc.uModel,false,skyModel);
          gl.uniform1f(loc.uKind,6);gl.uniform1f(loc.uOpacity,1);lastKind=6;lastOpacity=1;
          const skyTex=texture("sky");gl.bindTexture(gl.TEXTURE_2D,skyTex);gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);lastTex=skyTex;lastBuf=skyBuf;lastModel=null;lastModelGen=-1;
          for(const [i,size,offset] of attrs)gl.vertexAttribPointer(i,size,gl.FLOAT,false,48,offset*4);
          gl.drawArrays(gl.TRIANGLES,0,36);
          gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
        }
        const transparent=[];
        // A joint and its pre-transform give its world matrix. The matrix is rebuilt and uploaded only
        // when the joint transform or the parent world changed, so still joints cost one compare per frame.
        function worldOf(part,parent,parentGen){
          const n=part.node,p=n.p,r=n.r,s=n.s;let t=part.wt;
          let model=part.world;
          if(model&&part.wParent===parent&&part.wPGen===parentGen&&t&&t[0]===p[0]&&t[1]===p[1]&&t[2]===p[2]&&t[3]===r[0]&&t[4]===r[1]&&t[5]===r[2]&&t[6]===s[0]&&t[7]===s[1]&&t[8]===s[2])return model;
          model=model||(part.world=new Float32Array(16));
          multiplyInto(matA,parent,part.pre);multiplyInto(model,matA,localInto(matC,n));
          part.wParent=parent;part.wPGen=parentGen;part.wGen=++genSeq;
          if(!t)part.wt=t=[0,0,0,0,0,0,0,0,0];t[0]=p[0];t[1]=p[1];t[2]=p[2];t[3]=r[0];t[4]=r[1];t[5]=r[2];t[6]=s[0];t[7]=s[1];t[8]=s[2];
          return model;
        }
        function paint(part,parent,parentGen,pass=false){
          if(!part.node.visible)return;
          if(part.node.lightScale)part.node.s=part.node.lightScale(opt.time||0);
          const ns=part.node.s;if(ns&&ns[0]===0&&ns[1]===0&&ns[2]===0)return;
          const model=worldOf(part,parent,parentGen),opacity=part.node.opacity??1;
          if(opacity<1&&!pass){transparent.push([part,parent,parentGen]);return;}
          // Empty joints only pass their world to children, so GL state is set on the first drawn group.
          let tint=null;
          for(const g of part.groups){if(g.kind===6)continue;if(g.bound&&groupCulled(view,g.bound,model))continue;
            if(opacity!==lastOpacity){gl.uniform1f(loc.uOpacity,opacity);lastOpacity=opacity;}
            if(!tint){tint=part.node.lightTint?.(opt.time||0)||part.node.tint||whiteTint;if(tint[0]!==lastTR||tint[1]!==lastTG||tint[2]!==lastTB){gl.uniform3f(loc.uTint,tint[0],tint[1],tint[2]);lastTR=tint[0];lastTG=tint[1];lastTB=tint[2];}}
            if(lastModel!==part||lastModelGen!==part.wGen){gl.uniformMatrix4fv(loc.uModel,false,model);lastModel=part;lastModelGen=part.wGen;}
            if(g.kind!==lastKind){gl.uniform1f(loc.uKind,g.kind);lastKind=g.kind;}
            if(g.t!==lastTex){gl.bindTexture(gl.TEXTURE_2D,g.t);lastTex=g.t;}
            if(g.neon||g.live){const cv=pattern(g.key),rev=cv._nacreRevision||0;if(g.revision!==rev){try{gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv);}catch(e){}g.revision=rev;}}
            if(g.b!==lastBuf){gl.bindBuffer(gl.ARRAY_BUFFER,g.b);lastBuf=g.b;for(const [i,size,offset] of attrs)gl.vertexAttribPointer(i,size,gl.FLOAT,false,48,offset*4);}
            gl.drawArrays(gl.TRIANGLES,0,g.count);}
          for(const j of part.joints)paint(j,model,part.wGen,pass);
        } paint(scene,IDENT,0);
        // The first pass already built each transparent joint's world matrix, so the depth sort reads it.
        if(opt.coast&&transparent.length>1){const dir=norm(sub(aim,eye));const depth=([part])=>{const m=part.world;return (m[12]-eye[0])*dir[0]+(m[13]-eye[1])*dir[1]+(m[14]-eye[2])*dir[2];};transparent.sort((a,b)=>depth(b)-depth(a));}
        if(transparent.length){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const t of transparent)paint(t[0],t[1],t[2],true);gl.depthMask(true);gl.disable(gl.BLEND);}
      }
    };
  }
  // Software fallback samples the same water plane in world space before props.
  function pearlPlane(ctx,w,h,eye,aim,opt,light){
    if(!ctx.getImageData||!ctx.putImageData||!light||eye[1]<.02||eye[0]<53||eye[0]>103||eye[2]<9||eye[2]>50)return;
    const f=norm(sub(aim,eye)),right=norm(cross(f,[0,1,0])),up=cross(right,f),step=2*Math.tan((opt.fov||.94)/2)/h;
    const baseRGB=[8,15,40],t=(opt.time||0)*.65,im=ctx.getImageData(0,0,w,h),buf=im.data;
    for(let j=0;j<h;j++){
      const v=(h/2-j-.5)*step,den=f[1]+v*up[1];if(den>=-.001)continue;
      const k=(-.08-eye[1])/den;if(k>55)continue;
      const dx=k*step*right[0],dz=k*step*right[2];
      let x=eye[0]-68+k*(f[0]+up[0]*v)-dx*(w-1)/2,z=eye[2]-29.71+k*(f[2]+up[2]*v)-dz*(w-1)/2;
      if(Math.min(x,x+dx*w)>23.6||Math.max(x,x+dx*w)<-2.4||Math.min(z,z+dz*w)>2.78||Math.max(z,z+dz*w)<-2.78)continue;
      for(let i=0;i<w;i++,x+=dx,z+=dz){
        if(x< -2.4||x>23.6||Math.abs(z)>2.78)continue;
        const lip=Math.min(Math.sqrt(x*x+z*z)-2.4,Math.max(Math.abs(z)-(x<16?1.04:2.78),-x,x-23.6));
        if(lip>0)continue;
        const a=x*4+Math.sin(z*3+t),b=z*4+Math.cos(x*2.4-t),wave=Math.sin(a+t)+Math.sin(b-t*.7)+.64*Math.sin(a+b*1.4+t*.8);
        const caustic=Math.max(0,1-Math.abs(wave)*1.7)**3,edge=Math.exp(3*lip);
        const u=(i+.5-w/2)*step,rx=x-8.1*(f[0]+up[0]*v+right[0]*u)/den+.18*wave,rz=z-8.1*(f[2]+up[2]*v+right[2]*u)/den+.18*wave;
        const bars=rx>-10&&rx<16&&Math.abs(rz)<4?Math.max(0,1-19*Math.min(Math.abs(rx-2*Math.round(rx/2)),Math.abs(rz-2*Math.round(rz/2)))):0;
        const at=(j*w+i)*4;
        for(let c=0;c<3;c++)buf[at+c]=baseRGB[c]+light[c]**2*(64+14*wave+98*edge)+17*(1+Math.cos(wave*.58+2*c+t+f[0]*2))+caustic*(30+55*light[c])+bars*64;
        buf[at+3]=255;
      }
    }
    ctx.putImageData(im,0,0);
  }
  // Canvas fallback projects the same triangles and camera when WebGL is unavailable.
  // It trades texture detail for playability and uses a painter's depth sort.
  // Painter sorting of very long walls can cover a nearby character even when the
  // wall lies behind them. Subdivide only the two marked rear arcade meshes for
  // the software renderer; preserve positions/materials and the WebGL geometry.
  function subdivideAlleyWall(data){
    const out=[];const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    function emit(a,b,c,depth){const lengths=[distance(a,b),distance(b,c),distance(c,a)];const n=lengths.indexOf(Math.max(...lengths));if(lengths[n]<=1.15||depth>=12){out.push(...a,...b,...c);return;}const v=[a,b,c],u=v[n],w=v[(n+1)%3],z=v[(n+2)%3],m=u.map((x,i)=>(x+w[i])*.5);emit(u,m,z,depth+1);emit(m,w,z,depth+1);}
    for(let i=0;i<data.length;i+=36)emit(Array.from(data.slice(i,i+12)),Array.from(data.slice(i+12,i+24)),Array.from(data.slice(i+24,i+36)),0);
    return new Float32Array(out);
  }
  const nacreLamps=[
    [[4.89,1.9,-3.65],[1,.255,.624],2.25,.22],[[4.89,2.1,-1.5],[1,.255,.624],2.65,.30],[[4.89,1.85,.45],[1,.678,.384],2.2,.19],[[4.89,2.3,3.1],[.796,1,.384],2.15,.43],[[4.89,2.3,3.1],[.569,.455,1],1.75,.10],[[3.78,1.4,1.49],[.282,.961,1],1.7,.35],[[3.84,.48,1.44],[.282,.961,1],1.28,.27],[[3.80,1.85,1.43],[1,.36,.67],1.5,.12]];
  function softwareNacre(color,a,i,model){
    const p=[0,1,2].map(j=>(a[i+j]+a[i+j+12]+a[i+j+24])/3),w=point(model,p);
    const n=norm(sub(point(model,[p[0]+a[i+3],p[1]+a[i+4],p[2]+a[i+5]]),w)),cast=[0,0,0];
    for(const [at,hue,r,g] of nacreLamps){const d=sub(at,w),len=Math.max(.02,Math.hypot(...d)),f=g*Math.exp(-len*len/(r*r))*(.28+.72*Math.max(0,dot(n,d.map(x=>x/len))));for(let j=0;j<3;j++)cast[j]+=hue[j]*f;}
    return color.map((c,j)=>Math.round(Math.min(255,c+(40.8+c*.68)*cast[j]*(1-.55*Math.min(1,a[i+9])))));
  }
  // Canvas fallback: a tiny cached gradient sprite per body. The projection
  // uses only direction and angular radius. Weather/art layers remain intact.
  const lunarSprites=new Map();
  function softMoons(ctx,w,h,eye,aim,opt){
    const cs=opt.celestial;if(!cs?.bodies)return;
    const f=norm(sub(aim,eye)),base=norm(cross(f,[0,1,0])),up=cross(base,f),roll=opt.roll||0;
    const right=base.map((x,i)=>x*Math.cos(roll)+up[i]*Math.sin(roll));
    const top=up.map((x,i)=>x*Math.cos(roll)-base[i]*Math.sin(roll));
    const focal=h*.5/Math.tan((opt.fov||.94)*.5),sorted=cs.bodies.slice().sort((a,b)=>Math.hypot(...b.center)-Math.hypot(...a.center));
    for(const b of sorted){
      const d=norm(b.center),depth=dot(d,f);
      if(depth<=.05||d[1]<-b.angularRadius)continue;
      const x=w*.5+dot(d,right)*focal/depth,y=h*.5-dot(d,top)*focal/depth,r=focal*Math.tan(b.angularRadius)/depth;
      if(x<-r*3||x>w+r*3||y<-r*3||y>h+r*3)continue;
      const hor=Math.max(0,Math.min(1,(d[1]+.025)/.125)),q=Math.round(b.phase*12)/12, rise=window.AngelSky?.horizonPresence(d[1])??0;
      const lux=opt.lux||[0,0,0,0],rgbv=b.tint.map(v=>Math.round(255*v)),key=[q,...rgbv,Math.round(cs.night*12),Math.round((cs.dark||0)*24),Math.round(hor*12),Math.round(rise*12),...cs.colors[1].map(v=>Math.round(v*10))].join(',');
      let cv=lunarSprites.get(b.id);
      if(!cv||cv.key!==key){
        const N=b.id<2?96:28,c=canvasOf(N,N),g=c.getContext("2d"),im=g.createImageData(N,N),data=im.data;
        const px=Math.min(1,Math.max(0,hor)),night=Math.max(0,Math.min(1,cs.night));
        for(let j=0;j<N;j++)for(let i=0;i<N;i++){
          const X=(i+.5-N/2)/(N/2),Y=(N/2-j-.5)/(N/2),rr=X*X+Y*Y;if(rr>1+3/N)continue;
          const z=Math.sqrt(Math.max(0,1-rr)),v=z*Math.cos(q)-X*Math.sin(q)+Y*.24;
          const u=Math.max(0,Math.min(1,(v+.50)/1.02)),soft=u*u*(3-2*u),k=(j*N+i)*4;
          const detail=b.id<2?.024*Math.sin(X*9.2+Math.sin(Y*5.1))+.012*Math.sin(Y*12.8-X*5.3):0;
          const air=.09+.11*(1-soft)+.13*(1-px);
          for(let l=0;l<3;l++){let c=rgbv[l]*(.82+.19*soft+.05*Math.sqrt(z)+detail);c=c*.89+255*.11;c=c*(1-air)+255*cs.colors[1][l]*air;if(b.id<2){const rim=.09*Math.pow(1-Math.sqrt(z),1.65)*(.35+.65*night);c=(c*(1-rim)+255*[.88,.95,1][l]*rim)*(1+.07*rise);}c=c+(255*(.78+.17*soft+.04*Math.sqrt(z))*[.97,.985,1][l]-c)*(cs.dark||0)*.9;data[k+l]=Math.round(Math.max(0,Math.min(255,c)));}
          data[k+3]=Math.round(255*Math.max(0,Math.min(1,(1-Math.sqrt(rr))*N/2+.5))*(.72+.28*night)*(.65+.35*px));
        }
        g.putImageData(im,0,0);cv={key,c};lunarSprites.set(b.id,cv);
      }
      const halo=ctx.createRadialGradient(x,y,r*.7,x,y,r*2.6);halo.addColorStop(0,"rgba("+rgbv.join(",")+",.04)");halo.addColorStop(1,"rgba("+rgbv.join(",")+",0)");
      ctx.fillStyle=halo;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);
      if(b.id<2&&cs.night>.05){const dark=1-Math.max(0,Math.min(1,(cs.colors[0][0]*.299+cs.colors[0][1]*.587+cs.colors[0][2]*.114-.22)/.38));const ring=ctx.createRadialGradient(x,y,r*.97,x,y,r*1.22);ring.addColorStop(0,"rgba(185,218,255,0)");ring.addColorStop(.42,"rgba(185,218,255,"+(.064*cs.night*hor*dark)+")");ring.addColorStop(1,"rgba(185,218,255,0)");ctx.fillStyle=ring;ctx.fillRect(x-r*1.3,y-r*1.3,r*2.6,r*2.6);}
      if(b.id===0 && lux[0]>.001){
        const g=ctx.createRadialGradient(x,y,r*.90,x,y,r*2.8);g.addColorStop(0,"rgba(187,204,250,"+(.20*lux[0])+")");g.addColorStop(1,"rgba(158,160,235,0)");ctx.fillStyle=g;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);
        const rg=ctx.createRadialGradient(x,y,r*.99,x,y,r*1.37);rg.addColorStop(0,"rgba(215,211,255,0)");rg.addColorStop(.42,"rgba(185,239,238,"+(.24*lux[1])+")");rg.addColorStop(.68,"rgba(216,183,255,"+(.12*lux[1])+")");rg.addColorStop(1,"rgba(215,211,255,0)");ctx.fillStyle=rg;ctx.fillRect(x-r*1.5,y-r*1.5,r*3,r*3);
        const bow=opt.bow||[0,0],t=(opt.time||0)*.23;
        if(bow[0]>.001&&lux[1]>.001){
          const diffusion=.5+.5*Math.sin((opt.time||0)*.105),ring2=ctx.createRadialGradient(x,y,r*(1.32-.055*diffusion),x,y,r*(2.02+.14*diffusion)),a=Math.min(.8,(.21-.033*diffusion)*bow[0]*lux[1]);
          ring2.addColorStop(0,"rgba(170,205,255,0)");ring2.addColorStop(.34,"rgba(149,187,255,"+a*.65+")");
          ring2.addColorStop(.52,"rgba(202,248,236,"+a+")");ring2.addColorStop(.70,"rgba(255,189,220,"+a*.65+")");ring2.addColorStop(1,"rgba(255,189,220,0)");
          ctx.fillStyle=ring2;ctx.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4);
        }
        if(bow[1]>.001&&lux[1]>.001){
          ctx.save();ctx.translate(x,y);for(let i=0;i<5;i++){
            const a=i*Math.PI*2/5+t*.20,fade=(.22+.78*Math.pow(.5+.5*Math.sin(t+i*1.7),2))*.14*bow[1]*lux[1];
            ctx.save();ctx.rotate(a);const g=ctx.createLinearGradient(r*1.08,0,r*2.35,0);
            g.addColorStop(0,"rgba(185,239,255,0)");g.addColorStop(.36,"rgba(211,242,255,"+fade+")");g.addColorStop(1,"rgba(230,191,255,0)");
            ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(r*1.08,0);ctx.lineTo(r*1.45,-r*.052);ctx.lineTo(r*2.35,0);ctx.lineTo(r*1.45,r*.052);ctx.fill();ctx.restore();
          }ctx.restore();
        }
      }
      ctx.drawImage(cv.c,x-r,y-r,2*r,2*r);
    }
  }
  function softwareRenderer(canvas) {
    const ctx=canvas.getContext("2d");let scene,sources=[],residentNode=null,residentPart=null;
    // Coarse colour grid sampled from the live floor canvas (32x32) for the
    // Canvas fallback. It refreshes only when the canvas revision changes.
    const floorGrids=new Map();
    function floorGrid(key,cv){const rev=cv._nacreRevision||0,hit=floorGrids.get(key);if(hit&&hit.rev===rev)return hit;try{const n=32,sc=canvasOf(n,n),g=sc.getContext("2d");g.drawImage(cv,0,0,n,n);const px=g.getImageData(0,0,n,n).data,grid={rev,n,px};floorGrids.set(key,grid);return grid;}catch(e){return null;}}
    return {mode:"Software 3D",setRoot(root){sources=sceneLights(root);
      const nextResident=root.children.find(n=>n.residentGeometry)||null;
      if(nextResident!==residentNode){residentNode=nextResident;residentPart=null;}
      scene=batch(root,(key,data)=>{
      const vertices=(key==="alleybrick"||key==="nacre-floor"||key.startsWith("sign|nacre-"))?subdivideAlleyWall(data):data;
      const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<vertices.length;i+=12)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],vertices[i+j]);hi[j]=Math.max(hi[j],vertices[i+j]);}
      const bounds=[];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])bounds.push([x,y,z]);
      return {key,data:vertices,bounds};
    },undefined,(node,build)=>residentPart||(residentPart=build()));},
      draw(eye,aim,opt={}) {
        if(!ctx||!scene)return;
        const hz=opt.horizon===undefined?scene.node.horizon:opt.horizon;
        const midnight=opt.celestial?.dark||0,lights=activeLights(sources,eye,opt.time||0,midnight),radiant=radianceLights(sources,eye,opt.time||0,midnight);
        const w=canvas.width,h=canvas.height, vp=camera(eye,aim,w/h,opt.fov||.94,opt.roll||0,hz?3600:360), faces=[];
        function visit(part,parent,parentGen,ground,swimming=false){
          swimming=swimming||part.node.swimming;
          if(!part.node.visible)return;
          if(part.node.lightScale)part.node.s=part.node.lightScale(opt.time||0);
          const ns=part.node.s;if(ns&&ns[0]===0&&ns[1]===0&&ns[2]===0)return;
          ground=part.node.coastGround??ground;
          // World matrix cache: rebuild only when this joint or its parent world moved.
          const n=part.node,p=n.p,r=n.r,s=n.s;let t=part.swt;
          let model=part.world;
          if(!model||part.sParent!==parent||part.sPGen!==parentGen||!t||t[0]!==p[0]||t[1]!==p[1]||t[2]!==p[2]||t[3]!==r[0]||t[4]!==r[1]||t[5]!==r[2]||t[6]!==s[0]||t[7]!==s[1]||t[8]!==s[2]){
            model=multiply(multiply(parent,part.pre),local(n));part.world=model;part.sParent=parent;part.sPGen=parentGen;part.sGen=(part.sGen||0)+1;
            if(!t)part.swt=t=[0,0,0,0,0,0,0,0,0];t[0]=p[0];t[1]=p[1];t[2]=p[2];t[3]=r[0];t[4]=r[1];t[5]=r[2];t[6]=s[0];t[7]=s[1];t[8]=s[2];
          }
          const m=multiply(vp,model);
          for(const {key,data:a,bounds} of part.groups){if(key==="sky")continue;
          const floorTex=key.startsWith("floor|")?textures.get(key):null,grid=floorTex?floorGrid(key,floorTex):null;
          const box=bounds.map(([x,y,z])=>{const q=point(m,[x,y,z]),d=m[3]*x+m[7]*y+m[11]*z+m[15];return [q[0],q[1],d];});
          if(box.every(q=>q[2]<.12)||box.every(q=>q[0]<-q[2])||box.every(q=>q[0]>q[2])||box.every(q=>q[1]<-q[2])||box.every(q=>q[1]>q[2]))continue;
          for(let i=0;i<a.length;i+=36){
            if(swimming&&[0,12,24].every(k=>model[1]*a[i+k]+model[5]*a[i+k+1]+model[9]*a[i+k+2]+model[13]<-.085))continue;
            const v=[];for(let k=0;k<3;k++){const t=i+k*12,x=a[t],y=a[t+1],z=a[t+2],d=m[3]*x+m[7]*y+m[11]*z+m[15],q=point(m,[x,y,z]);v.push([q[0],q[1],d,a[t+10],a[t+11]]);}
            const near=.12;let clipped=v;
            if(v.some(q=>q[2]<near)){
              if(!opt.coast||v.every(q=>q[2]<near))continue;
              clipped=[];for(let k=0;k<v.length;k++){const A=v[k],B=v[(k+1)%v.length],ain=A[2]>=near,bin=B[2]>=near;if(ain)clipped.push(A);if(ain!==bin){const t=(near-A[2])/(B[2]-A[2]);clipped.push(A.map((a,j)=>a+(B[j]-a)*t));}}
            }
            for(let k=1;k<clipped.length-1;k++){const tri=[clipped[0],clipped[k],clipped[k+1]],pts=tri.map(q=>[(q[0]/q[2]*.5+.5)*w,(.5-q[1]/q[2]*.5)*h]);
              if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>w)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>h))continue;
            const f=Math.min(1,.77+.2*Math.abs(a[i+4])+.22*a[i+9]);let color=[6,7,8].map(j=>Math.round(255*(a[i+j]+a[i+j+12]+a[i+j+24])/3*f));
            if(opt.celestial){
              const cs=opt.celestial;
              if(key.startsWith("ridge")){const far=key==="ridgeFar"?1:0;const a=(.80*(.58+far*.23)+Math.max(0,Math.min(1,(cs.mist-.8)/.2))*(.39-.07*far))*(1-cs.evening);color=color.map((x,j)=>Math.round(x*(1-a)+255*(cs.colors[2][j])*a))}
              if(key.startsWith("horizon")&&hz){
                const dist=(tri[0][2]+tri[1][2]+tri[2][2])/300,layer=key==="horizonCastle"?0:Math.max(0,+key.slice(-1)||0);
                const surge=Math.max(0,Math.min(1,(cs.mist-.8)/.2)),fog=Math.min(.985,1-Math.exp(-hz.density*Math.pow(Math.max(.001,dist),hz.falloff)*(1+.13*layer)*(1+surge*(key==="horizonCastle"?.18:.64))));
                const haze=rgb(hz.hazeColor).map((v,j)=>(v*.34+cs.colors[2][j]*.66)*255),sat=color[0]*.299+color[1]*.587+color[2]*.114;
                color=color.map((x,j)=>Math.round((x*(1-fog*.75)+sat*fog*.75)*(1-fog)+haze[j]*fog+(key==="horizonCastle"?x*Math.max(0,a[i+9]-.47)*hz.illumination*(.2+.8*cs.night):0)));
              }
              if(key==="water")color=color.map((x,j)=>Math.round(x*cs.evening+255*cs.colors[3][j]*(1-cs.evening)));
            }
            let faceOpacity=part.node.opacity??1;
            if(key==="jellyMembrane"){
              const P=point(model,[a[i],a[i+1],a[i+2]]),N=norm(sub(point(model,[a[i]+a[i+3],a[i+1]+a[i+4],a[i+2]+a[i+5]]),P)),V=norm(sub(eye,P));
              const facing=dot(N,V);if(facing<0)continue;
              const fr=Math.pow(1-Math.max(0,Math.min(1,facing)),1.65),x=Math.max(0,Math.min(1,(fr-.30)/.59)),edge=x*x*(3-2*x);
              const h=norm(V.map((v,j)=>v+[-.52,.83,.48][j])),shine=Math.max(0,dot(N,h)),sheen=shine**24,glint=shine**95;
              const y=Math.max(0,Math.min(1,(N[1]+.62)/1.19)),rim=[.27+.73*y,1-.27*y,.88+.01*y],weight=fr*.64+edge*.34;
              const film=[0,2.094,4.189].map(q=>.5+.5*Math.cos(q+fr*5+N[0]*2+N[1]*2.4+(opt.time||0)*.48));
              color=color.map((c,j)=>Math.min(255,Math.round((c*.67+255*(film[j]*.10+[.035,.02,.055][j]))*(1-weight)+255*(rim[j]+film[j]*.15)*weight+255*[1,.96,.87][j]*(sheen*.35+glint*.85))));
              faceOpacity=Math.min(.98,faceOpacity*(.36+.35*fr)+edge*.56+sheen*.22);
            }
            if(key.startsWith("shore")){
              const n=norm(sub(point(model,[a[i]+a[i+3],a[i+1]+a[i+4],a[i+2]+a[i+5]]),point(model,[a[i],a[i+1],a[i+2]]))),p=point(model,[a[i],a[i+1],a[i+2]]),v=norm(sub(eye,p)),f=Math.abs(dot(n,v)),r=sub(v,n.map(q=>2*dot(n,v)*q)),b=.5+.5*Math.sin(r[1]*15.0+r[0]*3.2);
              const film=[0,2.094,4.189].map(q=>.5+.5*Math.cos(q+(1-f)*4+p[1]*.49+r[0]*2.));color=color.map((c,j)=>Math.min(255,Math.round(key==="shoreChrome"?60+125*b+film[j]*65:key==="shoreDark"?c*.85:key==="shoreEmission"?c*1.3+film[j]*25:c*.82+film[j]*64+20)));
            }
            if(key==="toothFilament"){const p=point(model,[a[i],a[i+1],a[i+2]]),v=.5+.5*Math.sin(p[1]*1.6+p[0]*.84+p[2]*.63-(opt.time||0)*.78);color=color.map((c,j)=>Math.min(255,c*(1+midnight*(.3+.3*v))+midnight*35));}
            if(key==="courtPaving"||key==="courtFilament"){
              const p=point(model,[a[i],a[i+1],a[i+2]]),night=opt.celestial?.night??0;
              if(key==="courtFilament")color=color.map(v=>Math.min(255,v*(.75+.65*night)));
              else {const pools=[[95.5,247,5,3.6,[.95,.31,.64]],[115.2,253.6,4.4,5.4,[.24,.87,.72]],[104,268.8,5.3,5.7,[.42,.46,1]],[94.15,260.6,3.2,3.7,[.85,.4,.69]],[119.9,265.9,3.5,3.4,[.3,.85,.74]]];color=color.map((v,j)=>Math.min(255,v*(.69+.27*(1-night))+pools.reduce((sum,[x,z,rx,rz,c])=>sum+95*c[j]*Math.exp(-1.4*((p[0]-x)**2/rx**2+(p[2]-z)**2/rz**2)),0)*(.15+.85*night)));}
            }
            if(key==="courtPaving"&&midnight>0){const p=point(model,[a[i],a[i+1],a[i+2]]),x=p[0]-95.55,z=p[2]-247.1,t=opt.time||0;
              if(x>-.4&&Math.hypot(x,z)<17)for(let k=0;k<7;k++){let angle=-.82+.245*k+.19*Math.sin(t*.37+k*1.31),u=x*Math.cos(angle)+z*Math.sin(angle),v=-x*Math.sin(angle)+z*Math.cos(angle),len=10.8+3.5*Math.sin(t*.28+k*1.17),w=.18+.033*Math.max(0,u);
              if(u<0||u>len)continue;let f=Math.min(1,u/1.1,(len-u)/(len*.38))*Math.exp(-v*v/(w*w*4))*midnight;for(let j=0;j<3;j++)color[j]=Math.min(255,color[j]+f*(25+40*(.5+.5*Math.cos(j*2.094+k*1.49+t*.27))));}}
            if(grid){const u=(a[i+10]+a[i+22]+a[i+34])/3,v=(a[i+11]+a[i+23]+a[i+35])/3,gx=((Math.floor(u*grid.n)%grid.n)+grid.n)%grid.n,gy=((Math.floor(v*grid.n)%grid.n)+grid.n)%grid.n,si=(gy*grid.n+gx)*4;color=[0,1,2].map(j=>Math.round(grid.px[si+j]*f*(a[i+6+j]+a[i+18+j]+a[i+30+j])/3));}
            const tint=part.node.lightTint?.(opt.time||0)||part.node.tint;if(tint)color=color.map((v,j)=>Math.min(255,Math.round(v*tint[j])));if(scene.node.nacreSideB&&!key.startsWith("sign|nacre-"))color=softwareNacre(color,a,i,model);
            if(scene.node.poolRGB&&opt.coast&&ground!==6){
              const X=model[0]*a[i]+model[4]*a[i+1]+model[8]*a[i+2]+model[12]-68;
              const Z=model[2]*a[i]+model[6]*a[i+1]+model[10]*a[i+2]+model[14]-29.71;
              const Y=model[1]*a[i]+model[5]*a[i+1]+model[9]*a[i+2]+model[13];
              if(X>-5&&X<25&&Math.abs(Z)<3.96&&Y<3.4&&Y>-.99){
                const d=Math.max(0,Math.min(Math.sqrt(X*X+Z*Z)-2.4,Math.max(-X,Math.abs(Z)-(X<16?1.04:2.78),X-23.6)));
                const strength=(49+12*Math.cos((opt.time||0)+X*3+Z*5))*Math.exp(-1.26*d-1.16*Math.abs(Y));
                color=color.map((v,j)=>Math.min(255,Math.round(v+scene.node.poolRGB[j]*strength)));
              }
            }
            if((midnight>0||lights.length)&&key!=="water"&&!key.startsWith("sign|nacre-")&&!key.startsWith("ridge")&&!key.startsWith("horizon")){
              const p=point(model,[a[i],a[i+1],a[i+2]]),n=norm(sub(point(model,[a[i]+a[i+3],a[i+1]+a[i+4],a[i+2]+a[i+5]]),p)),q=[0,0,0];
              for(const l of lights){const d=sub(l.p,p),len=Math.hypot(...d);if(len>=l.radius)continue;const u=len/l.radius,f=Math.pow(1-u*u*(3-2*u),1.65)*l.power*(.23+.77*Math.max(0,dot(n,d.map(v=>v/Math.max(.035,len)))));for(let j=0;j<3;j++)q[j]+=l.color[j]*f;}
              for(const l of radiant){if(l.radiance==='bed'?(p[1]<4.38||p[1]>7.8+(25.71-p[2])*.48773+.36||p[2]>26.1||p[0]<69.5||p[0]>85):(p[2]<25.6||p[2]>35.2||p[1]>9.1||p[1]<-.15))continue;
                const d=sub(l.p,p);const upper=l.radiance==='bed'?Math.max(0,Math.min(1,(p[1]-8.65)/1.65)):0;d[1]*=.78-.40*upper;let f=Math.max(Math.max(0,1-Math.hypot(...d)/l.radius)**1.2,upper*.54)*l.power;for(let j=0;j<3;j++)q[j]+=l.color[j]*f*.75;}
              if(midnight>0&&p[1]<2.5&&p[0]>80&&p[0]<133&&p[2]>232&&p[2]<291){
                const t=opt.time||0;
                for(const [cx,cz,kind] of [[115.2,253.6,0],[104,268.8,1]]){
                  const x=p[0]-cx,z=(p[2]-cz)*(kind?-1:1),r=Math.hypot(x,z);
                  if(z<0||r>15)continue;
                  const angle=Math.atan2(x,z),f=kind?Math.exp(-Math.pow(Math.sin(angle*12+t*.25)*2.2,2))*.13+Math.exp(-Math.pow(Math.sin(r*.9-t*.7)*3,2))*.13:Math.exp(-Math.pow(Math.sin((x+z)*.9+t*.5)*2.6,2))*Math.exp(-Math.pow(Math.sin((x-z)*.68-t*.29)*1.6,2))*.25;
                  for(let j=0;j<3;j++)q[j]+=f*midnight*(1-r/15)*(.65+.35*Math.cos(j*2.094+r+t*.25));
                }
              }
              let em=Math.max(0,Math.min(1,(a[i+9]-.18)/.68));if(/Emission|Filament|Spore/.test(key))em=1;
              if(/Botanic|Leaf|Petal|Flower/.test(key))em=Math.max(em,Math.min(.76,Math.max(...color)/255*.7));
              color=color.map((v,j)=>{let dark=v+(v*(scene.node.nacreSideB?[.105,.13,.22]:[.29,.35,.47])[j]+(scene.node.nacreSideB?[2,3,7]:[4,5,9])[j]-v)*midnight+(v*.9+23)*Math.min(1.65,q[j]);dark=dark+(Math.max(v,dark)-dark)*em;return Math.min(255,Math.round(dark));});
            }
            const sign=key.startsWith("sign|")?textures.get(key):null;
              const depth=tri.reduce((n,q)=>n+q[2],0),texCoords=sign?tri.map(q=>[q[3]*sign.width,q[4]*sign.height]):null;
              faces.push({pts,depth,layer:opt.coast?(ground??10):10,opacity:faceOpacity,color:"rgb("+color.join(",")+")",sign,texCoords,optical:key==="sign|optical-discovery-rc9"||key==="sign|nacre-wall",neon:key.startsWith("sign|nacre-")});
            }
          }}
          part.joints.forEach(j=>visit(j,model,part.sGen,ground,swimming));
        }
        visit(scene,IDENT,0);faces.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);ctx.clearRect(0,0,w,h);
        if(opt.celestial){
          const cs=opt.celestial,grad=ctx.createLinearGradient(0,0,0,h);
          const original=["#30264e","#66529a","#b37fae","#efb4a6","#755d91","#514264"];
          const dynamic=[cs.colors[0],cs.colors[1],cs.colors[2],cs.colors[2],cs.colors[3],cs.colors[3]];
          original.forEach((hex,i)=>grad.addColorStop([0,.36,.52,.63,.74,1][i],"rgb("+rgb(hex).map((x,j)=>Math.round(255*(x*cs.evening+dynamic[i][j]*(1-cs.evening)))).join(",")+")"));
          ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
          if(opt.lux?.[2]>.001){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(89,82,178,0)");g.addColorStop(.52,"rgba(108,137,230,"+(.18*opt.lux[2])+")");g.addColorStop(.77,"rgba(63,157,179,"+(.10*opt.lux[2])+")");g.addColorStop(1,"rgba(70,94,140,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
        }
        paintRainbow(ctx,vp,w,h,opt.rainbow||0);
        softMoons(ctx,w,h,eye,aim,opt);
        let poolDrawn=false;
        for(const f of faces){
          if(!poolDrawn&&f.layer>6&&scene.node.poolRGB&&opt.coast){
            poolDrawn=true;pearlPlane(ctx,w,h,eye,aim,opt,scene.node.poolRGB);
          }
          ctx.globalAlpha=f.opacity;ctx.fillStyle=f.color;ctx.beginPath();ctx.moveTo(...f.pts[0]);ctx.lineTo(...f.pts[1]);ctx.lineTo(...f.pts[2]);if(!f.neon)ctx.fill();
          if(f.sign){
            const [[u,v],[u1,v1],[u2,v2]]=f.texCoords,[[x,y],[x1,y1],[x2,y2]]=f.pts;
            const du=u1-u,dv=v1-v,eu=u2-u,ev=v2-v,det=du*ev-eu*dv;if(!det)continue;
            const a=((x1-x)*ev-(x2-x)*dv)/det,b=((y1-y)*ev-(y2-y)*dv)/det;
            const c=(du*(x2-x)-eu*(x1-x))/det,d=(du*(y2-y)-eu*(y1-y))/det;
            ctx.save();
            if(f.optical){ // Overlap triangle edges by a fraction of a raster pixel to hide the software seam.
              const cx=(x+x1+x2)/3,cy=(y+y1+y2)/3;ctx.beginPath();
              f.pts.forEach(([px,py],i)=>{const l=Math.hypot(px-cx,py-cy)||1;const q=[px+(px-cx)/l*.65,py+(py-cy)/l*.65];if(i)ctx.lineTo(...q);else ctx.moveTo(...q);});ctx.closePath();
            }
            ctx.clip();ctx.transform(a,b,c,d,x-a*u-c*v,y-b*u-d*v);ctx.drawImage(f.sign,0,0);ctx.restore();
          }
        }
        ctx.globalAlpha=1;
      }};
  }
  function project(v,eye,aim,aspect,fov,roll){const m=camera(eye,aim,aspect,fov,roll),[x,y,z]=point(m,v),w=m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15];return w>0&&Math.abs(x/w)<1&&Math.abs(y/w)<1?[(x/w+1)/2,(1-y/w)/2]:null;}
  return {group,light,sceneLights,activeLights,radianceLights,box,cylinder,ball,tri,sign,art,paintArt,floorTexture,paintFloor,opticalPlane,neonPlane,renderer,project};
})();

