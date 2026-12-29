(function(root){
"use strict";
const M=root.GlassMesh,{add,sub,mul,dot,cross,norm}=M;
const lights=[
 {name:"Moonlight",ambient:[.50,.57,.89],key:[.83,.90,1],fill:[.98,.60,.85],sky:[.15,.22,.38]},
 {name:"Bedside",ambient:[.88,.52,.49],key:[1,.88,.59],fill:[1,.43,.74],sky:[.29,.14,.23]},
 {name:"Moonpool",ambient:[.38,.70,.69],key:[.63,1,.91],fill:[.97,.57,.87],sky:[.075,.29,.31]}];
const VS=`attribute vec3 aP,aN,aC;attribute float aE;
uniform mat4 uVP;varying vec3 vP,vN,vC;varying float vE;
void main(){vP=aP;vN=aN;vC=aC;vE=aE;gl_Position=uVP*vec4(aP,1.);}`;
const FS=`precision highp float;
varying vec3 vP,vN,vC;varying float vE;
uniform vec3 uEye,uAmbient,uKey,uFill,uSky;
uniform float uClear,uIrid,uMat;
vec3 environment(vec3 r){
 float h=smoothstep(-.5,.9,r.y);
 vec3 e=mix(uSky*.48,uAmbient*.76,h);
 float pane=exp(-pow((r.x+.46)/.114,2.))*smoothstep(-.75,-.3,r.y)*(1.-smoothstep(.5,.83,r.y));
 float edge=exp(-pow((r.x+.64)/.024,2.))*.58;
 float strip=exp(-pow((r.x-.78)/.055,2.))*smoothstep(-.72,.13,r.z);
 float roof=exp(-pow((r.y-.78)/.105,2.))*.62;
 float highlight=exp(-pow((r.x+.36)/.020,2.))*smoothstep(-.35,-.12,r.y)*(1.-smoothstep(.54,.75,r.y));
 float sparkle=pow(max(0.,dot(r,normalize(vec3(-.38,.72,.62)))),56.);
 return e+uKey*(pane*1.8+edge+roof+sparkle*2.+highlight*1.9)+uFill*strip*1.55;
}
void main(){
 vec3 V=normalize(uEye-vP);vec3 N=normalize(vN);
 if(dot(N,V)<0.)N=-N;
 float facing=max(.0,dot(N,V)),fre=pow(1.-facing,2.2),rim=pow(1.-facing,4.);
 vec3 reflection=environment(reflect(-V,N)), refraction=environment(refract(-V,N,.69));
 float l=max(0.,dot(N,normalize(vec3(-.45,.85,.58))));
 vec3 film=.52+.48*cos(6.283*(vec3(.0,.33,.67)+fre*.78+vP.x*.10+vP.y*.08));
 vec3 tint=vC;
 vec3 glass=mix(tint*(.65+.25*l)+uAmbient*.16,refraction*tint*.75+tint*.25,uClear*.68);
 glass+=uIrid*film*(.15+.38*fre+.15*vE);
 glass=mix(glass,reflection+uIrid*.27*film, .17+.53*fre);
 glass+=uKey*(.17*vE+.14*rim)+.05*tint;
 float alpha=clamp(.78-uClear*.55+.40*fre+.18*vE,.13,.97);
 if(uMat>2.5){glass=tint*(.66+.34*l)+reflection*.45+vec3(.15,.06,.02);alpha=.94;}
 else if(uMat>1.5){glass=mix(tint*.44,reflection, .58+.25*fre)+film*.13;alpha=.40+.44*fre;}
 if(uMat>.5&&uMat<1.5){glass=tint*(.38+.62*l)+reflection*.11;alpha=1.;}
 gl_FragColor=vec4(pow(clamp(glass,0.,1.35),vec3(.88)),alpha);
}`;
function perspective(fov,aspect,near,far){let q=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([q/aspect,0,0,0,0,q,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0])}
function view(eye,target){const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function mult(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
function camera(yaw,pitch,zoom,w,h){
 const r=4.75/zoom,target=[0,.03,0],eye=add(target,[Math.sin(yaw)*Math.cos(pitch)*r,Math.sin(pitch)*r,Math.cos(yaw)*Math.cos(pitch)*r]);
 return {eye,target,dir:norm(sub(eye,target)),vp:mult(perspective(.71,w/h,.05,40),view(eye,target))}
}
function modelData(m){
 let n=m.p.length/3,data=new Float32Array(n*10);
 for(let j=0;j<n;j++){data.set(m.p.slice(j*3,j*3+3),j*10);data.set(m.n.slice(j*3,j*3+3),j*10+3);data.set(m.c.slice(j*3,j*3+3),j*10+6);data[j*10+9]=m.edge[j]}
 return data
}
function webgl(canvas){
 const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl)return null;
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,VS));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 const attrs=["aP","aN","aC","aE"].map(n=>gl.getAttribLocation(p,n)),uniform={};for(const n of ["uVP","uEye","uAmbient","uKey","uFill","uSky","uClear","uIrid","uMat"])uniform[n]=gl.getUniformLocation(p,n);
 for(const i of attrs)gl.enableVertexAttribArray(i);
 let models=[];
 function update(ms){models.forEach(m=>gl.deleteBuffer(m.buffer));models=ms.map(m=>{let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,modelData(m),gl.STATIC_DRAW);return {buffer,n:m.p.length/3,center:m.center,material:m.material}})}
 function draw(c,s,light){
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(p);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
  gl.uniformMatrix4fv(uniform.uVP,false,c.vp);
  for(const [n,v] of [["uEye",c.eye],["uAmbient",light.ambient],["uKey",light.key],["uFill",light.fill],["uSky",light.sky]])gl.uniform3fv(uniform[n],v);
  gl.uniform1f(uniform.uClear,s.clear);gl.uniform1f(uniform.uIrid,s.irid);
  function paint(m){gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);attrs.forEach((a,i)=>gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,[0,12,24,36][i]));gl.uniform1f(uniform.uMat,m.material);gl.drawArrays(gl.TRIANGLES,0,m.n)}
  models.filter(m=>m.material===1).forEach(paint);
  gl.depthMask(false);
  const trans=models.filter(m=>m.material!==1).sort((a,b)=>dot(a.center,c.dir)-dot(b.center,c.dir));
  // Thin glass surfaces are stored as paired front/back triangles. Draw in
  // approximate back-to-front object order, allowing overlap to remain visible.
  trans.forEach(paint);gl.depthMask(true);
 }
 return {update,draw,kind:"WebGL"};
}
function software(canvas){
 const ctx=canvas.getContext("2d");let models=[];
 return {kind:"Canvas",update(m){models=m},draw(c,s,L){
  const w=canvas.width,h=canvas.height,VP=c.vp,items=[];
  const P=p=>{const x=p[0],y=p[1],z=p[2],u=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];return [(VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/u*w/2+w/2,h/2-(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/u*h/2]};
  for(const m of models)for(let i=0,j=0;i<m.p.length;i+=9,j+=3){
   let a=m.p.slice(i,i+3),b=m.p.slice(i+3,i+6),d=m.p.slice(i+6,i+9),pos=mul(add(add(a,b),d),1/3);
   let N=norm(m.n.slice(i,i+3)),V=norm(sub(c.eye,pos));if(dot(N,V)<0)N=mul(N,-1);const f=Math.pow(1-dot(N,V),2.2),e=m.edge[j],l=Math.max(0,dot(N,norm([-.45,.85,.58]))),r=sub(mul(N,2*dot(N,V)),V),highlight=Math.exp(-Math.pow((r[0]+.46)/.18,2))*.78+.15*l;
   const color=m.c.slice(i,i+3).map((x,k)=>Math.min(255,Math.round(255*(x*(.47+.22*l)+L.ambient[k]*.16+highlight*L.key[k]+s.irid*(.08+.26*f)*(.5+.5*Math.cos(6.28*(k/3+f*.8+pos[0]*.1)))+.16*e))));
   items.push({depth:dot(pos,c.dir),pts:[P(a),P(b),P(d)],color,alpha:m.material===1?1:Math.min(1,.58-s.clear*.38+.33*f+.1*e)});
  }
  items.sort((a,b)=>a.depth-b.depth);ctx.clearRect(0,0,w,h);for(const it of items){ctx.beginPath();ctx.moveTo(...it.pts[0]);ctx.lineTo(...it.pts[1]);ctx.lineTo(...it.pts[2]);ctx.closePath();ctx.fillStyle="rgba("+it.color.join(",")+","+it.alpha+")";ctx.fill()}
 }};
}
function create(canvas){try{return webgl(canvas)||software(canvas)}catch(e){console.error(e);const next=canvas.cloneNode();canvas.replaceWith(next);return Object.assign(software(next),{canvas:next})}}
root.GlassRender={create,software,camera,lights,VS,FS,modelData};
})(typeof globalThis!=="undefined"?globalThis:this);
