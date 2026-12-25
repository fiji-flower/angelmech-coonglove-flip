/* Nacre Freeride Pier terrain screen looks (23 Dec 2026).
   Visual-only floor paints for the giant CRT floor. Each look is a seamless
   1024 x 1024 Canvas 2D tile that slowly cycles colour and glitch waves over
   60-110 s. The deck's physics, pools, ramps, pads and rails are untouched.
   The engine maps the canvas onto the deck with world UVs (floor|terrain). */
window.TerrainScreen=(()=>{
'use strict';
const TAU=Math.PI*2,W=1024,H=1024;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const frac=n=>n-Math.floor(n);
function rng(seed){let s=(seed>>>0)||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function rgb(r,g,b,a=1){return 'rgba('+Math.round(clamp(r,0,255))+','+Math.round(clamp(g,0,255))+','+Math.round(clamp(b,0,255))+','+a.toFixed(3)+')';}
function mix(c1,c2,t){return [lerp(c1[0],c2[0],t),lerp(c1[1],c2[1],t),lerp(c1[2],c2[2],t)];}
function css(c,a=1){return rgb(c[0],c[1],c[2],a);}
// Smooth periodic pulse: centre and width are fractions of the period.
function bump(t,period,centre,width,phase=0){const u=frac((t+phase)/period),d=Math.abs(frac(u-centre+.5)-.5);if(d>=width)return 0;return .5+.5*Math.cos(Math.PI*d/width);}
const cache=new Map();
function canvasOf(w,h){const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;}
// --- cached CRT helper patterns -------------------------------------------
function noiseTile(seed,r,g,b,density,minA=.2,maxA=1){
  const key='nt'+seed+','+r+','+g+','+b+','+density+','+minA+','+maxA;
  if(cache.has(key))return cache.get(key);
  const size=256,cv=canvasOf(size,size),x=cv.getContext('2d'),img=x.createImageData(size,size),d=img.data,rr=rng(seed);
  for(let i=0;i<size*size;i++)if(rr()<density){const a=Math.round(255*(minA+(maxA-minA)*rr()));d[i*4]=r;d[i*4+1]=g;d[i*4+2]=b;d[i*4+3]=a;}
  x.putImageData(img,0,0);cache.set(key,cv);return cv;
}
function noiseFill(c,seed,r,g,b,alpha,density=.5){
  if(!c.createPattern)return;
  const tile=noiseTile(seed,r,g,b,density,alpha*.3,alpha),pat=c.createPattern(tile,'repeat');
  if(!pat)return;c.save();c.fillStyle=pat;c.fillRect(0,0,W,H);c.restore();
}
function scanlines(c,alpha,step=4,color='#000',offset=0){
  c.save();c.fillStyle=color;c.globalAlpha=alpha;
  for(let y=offset;y<H;y+=step)c.fillRect(0,y,W,1);
  c.restore();
}
function phosphor(c,strength=.6){
  if(!cache.has('phos')){const cv=canvasOf(4,4),g=cv.getContext('2d');g.fillStyle='rgba(255,52,96,.17)';g.fillRect(0,0,1,4);g.fillStyle='rgba(70,255,150,.14)';g.fillRect(1,0,1,4);g.fillStyle='rgba(84,132,255,.19)';g.fillRect(2,0,1,4);cache.set('phos',cv);}
  if(!c.createPattern)return;const pat=c.createPattern(cache.get('phos'),'repeat');if(!pat)return;
  c.save();c.globalAlpha=strength;c.fillStyle=pat;c.fillRect(0,0,W,H);c.restore();
}
function wrapBand(c,y,h,fill){
  for(const dy of [-H,0,H]){const yy=y+dy;if(yy+h<0||yy>H)continue;fill(yy);}
}
function wrapOffsets(y,amp){const out=[0];if(y-amp<0)out.push(H);if(y+amp>H)out.push(-H);return out;}
function tearSlices(c,tt,amp,count,seed,period=1.6,tint=null){
  if(amp<=0||count<=0)return;const cv=c.canvas;if(!cv)return;
  const r=rng((seed*7919+Math.floor(tt/period)*104729)>>>0);
  for(let i=0;i<count;i++){
    const y=Math.floor(r()*H),h=5+Math.floor(r()*64),dx=Math.round((r()-.5)*2*amp);
    if(!dx)continue;
    c.save();c.drawImage(cv,0,y,W,h,dx,y,W,h);c.drawImage(cv,0,y,W,h,dx+(dx>0?-W:W),y,W,h);
    if(tint){c.globalCompositeOperation='screen';c.globalAlpha=.14;c.fillStyle=tint;c.fillRect(dx,y,W,h);c.fillRect(dx+(dx>0?-W:W),y,W,h);}
    c.restore();
  }
}
function rgbSplit(c,dx,alpha){
  if(!dx||alpha<=0)return;const cv=c.canvas;if(!cv)return;
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=alpha;c.drawImage(cv,dx,0);c.globalAlpha=alpha*.6;c.drawImage(cv,-dx,0);c.restore();
}
function rollBar(c,tt,period,height,color,alpha,phase=0){
  const y=frac(tt/period+phase)*(H+height)-height;
  for(const oy of [-H,0,H]){
    const yy=y+oy;if(yy+height<0||yy>H)continue;
    const g=c.createLinearGradient(0,yy,0,yy+height);g.addColorStop(0,'rgba('+color+',0)');g.addColorStop(.5,'rgba('+color+','+alpha.toFixed(3)+')');g.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=g;c.fillRect(0,yy,W,height);
  }
}
function chevronFill(c,tt,alpha){
  if(!cache.has('chev')){const cv=canvasOf(16,8),g=cv.getContext('2d');g.strokeStyle='rgba(0,0,0,.9)';g.lineWidth=1.5;g.beginPath();g.moveTo(-1,8);g.lineTo(8,0);g.lineTo(17,8);g.stroke();g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=.8;g.beginPath();g.moveTo(-1,7);g.lineTo(8,-.5);g.lineTo(17,7);g.stroke();cache.set('chev',cv);}
  if(!c.createPattern)return;const pat=c.createPattern(cache.get('chev'),'repeat');if(!pat)return;
  c.save();c.globalAlpha=alpha;c.translate(0,Math.round(frac(tt*.03)*8));c.fillStyle=pat;c.fillRect(0,-8,W,H+16);c.restore();
}
function weaveFill(c,tt,alpha){
  if(!cache.has('weave')){const cv=canvasOf(16,8),g=cv.getContext('2d');g.fillStyle='rgba(0,0,0,.7)';g.fillRect(0,0,2,8);g.fillStyle='rgba(0,0,0,.32)';g.fillRect(8,0,1,8);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(3,0,1,8);cache.set('weave',cv);}
  if(!c.createPattern)return;const pat=c.createPattern(cache.get('weave'),'repeat');if(!pat)return;
  c.save();c.globalAlpha=alpha;c.translate(Math.round(8*Math.sin(tt*.15)),0);c.fillStyle=pat;c.fillRect(-8,0,W+16,H);c.restore();
}
function silkFill(c,tt,alpha,color='0,0,0'){
  if(!cache.has('silk'+color)){const cv=canvasOf(16,16),g=cv.getContext('2d');g.strokeStyle='rgba('+color+',.7)';g.lineWidth=1;for(let o=-16;o<32;o+=4){g.beginPath();g.moveTo(o,16);g.lineTo(o+16,0);g.stroke();}cache.set('silk'+color,cv);}
  if(!c.createPattern)return;const pat=c.createPattern(cache.get('silk'+color),'repeat');if(!pat)return;
  c.save();c.globalAlpha=alpha;c.fillStyle=pat;c.fillRect(0,0,W,H);c.restore();
}
// --- chunky pixel CRT font (5 x 7) ----------------------------------------
const FONT={
 A:['01110','10001','10001','11111','10001','10001','10001'],
 B:['11110','10001','10001','11110','10001','10001','11110'],
 C:['01111','10000','10000','10000','10000','10000','01111'],
 D:['11110','10001','10001','10001','10001','10001','11110'],
 E:['11111','10000','10000','11110','10000','10000','11111'],
 F:['11111','10000','10000','11110','10000','10000','10000'],
 G:['01111','10000','10000','10011','10001','10001','01111'],
 H:['10001','10001','10001','11111','10001','10001','10001'],
 I:['11111','00100','00100','00100','00100','00100','11111'],
 J:['00111','00010','00010','00010','00010','10010','01100'],
 K:['10001','10010','10100','11000','10100','10010','10001'],
 L:['10000','10000','10000','10000','10000','10000','11111'],
 M:['10001','11011','10101','10101','10001','10001','10001'],
 N:['10001','11001','10101','10011','10001','10001','10001'],
 O:['01110','10001','10001','10001','10001','10001','01110'],
 P:['11110','10001','10001','11110','10000','10000','10000'],
 Q:['01110','10001','10001','10001','10101','10010','01101'],
 R:['11110','10001','10001','11110','10100','10010','10001'],
 S:['01111','10000','10000','01110','00001','00001','11110'],
 T:['11111','00100','00100','00100','00100','00100','00100'],
 U:['10001','10001','10001','10001','10001','10001','01110'],
 V:['10001','10001','10001','10001','10001','01010','00100'],
 W:['10001','10001','10001','10101','10101','11011','10001'],
 X:['10001','10001','01010','00100','01010','10001','10001'],
 Y:['10001','10001','01010','00100','00100','00100','00100'],
 Z:['11111','00001','00010','00100','01000','10000','11111'],
 '0':['01110','10001','10011','10101','11001','10001','01110'],
 '1':['00100','01100','00100','00100','00100','00100','01110'],
 '2':['01110','10001','00001','00010','00100','01000','11111'],
 '3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'],
 '5':['11111','10000','11110','00001','00001','10001','01110'],
 '6':['00110','01000','10000','11110','10001','10001','01110'],
 '7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'],
 '9':['01110','10001','10001','01111','00001','00010','01100'],
 '.':['00000','00000','00000','00000','00000','00110','00110'],
 ':':['00000','00110','00110','00000','00110','00110','00000'],
 '-':['00000','00000','00000','11111','00000','00000','00000'],
 '/':['00001','00010','00010','00100','01000','01000','10000'],
 '+':['00000','00100','00100','11111','00100','00100','00000'],
 '?':['01110','10001','00001','00010','00100','00000','00100'],
 '!':['00100','00100','00100','00100','00100','00000','00100'],
 '<':['00010','00100','01000','10000','01000','00100','00010'],
 '>':['01000','00100','00010','00001','00010','00100','01000'],
 '|':['00100','00100','00100','00100','00100','00100','00100'],
 ' ':['00000','00000','00000','00000','00000','00000','00000']
};
function pixelWidth(text,px,track=1){let cols=0;for(const ch of String(text)){const g=FONT[ch]||FONT[' '];cols+=g[0].length+track;}return Math.max(0,cols-track)*px;}
function pixelText(c,text,cx,top,px,color,opt={}){
  const track=opt.track??1,gap=Math.max(1,Math.round(px*.14)),str=String(text),mw=pixelWidth(str,px,track);
  let x=opt.left!=null?opt.left:cx-mw/2;const jitter=opt.jitter|0;
  c.save();c.fillStyle=color;
  for(let ci=0;ci<str.length;ci++){
    const g=FONT[str[ci]]||FONT[' '];
    for(let ry=0;ry<g.length;ry++){const row=g[ry];for(let rx=0;rx<row.length;rx++)if(row[rx]==='1'){
      if(jitter&&((rx*7+ry*11+ci*13+jitter)%23===0))continue;
      c.fillRect(Math.round(x+rx*px+gap*.5),Math.round(top+ry*px+gap*.5),Math.ceil(px-gap),Math.ceil(px-gap));
    }}
    x+=(g[0].length+track)*px;
  }
  c.restore();return mw;
}
// Wingdings-like pixel glyphs (9 x 9 masks).
const ICONS={
 halo:['001111100','010000010','100000001','100000001','100010001','100000001','100000001','010000010','001111100'],
 wing:['100000001','110000011','111000111','011101110','001111100','000111000','000111000','001010100','010000010'],
 heart:['000000000','011000110','111101111','111111111','111111111','011111110','001111100','000111000','000010000'],
 star:['000000000','000010000','000010000','001010100','111111111','001010100','000010000','000010000','000000000'],
 moon:['001110000','011000000','110000000','100000000','100000000','100000000','110000000','011000000','001110000'],
 eye:['000000000','001111100','010000010','100111001','101111101','100111001','010000010','001111100','000000000'],
 letter:['000000000','111111111','110000011','101000101','100101001','100010001','100101001','101000101','111111111'],
 disc:['111111111','100000001','101111101','101111101','100000001','101111101','101111101','100000001','111111111']
};
function drawIcon(c,name,cx,cy,px,color,gapPx){
  const m=ICONS[name]||ICONS.star,h=m.length*px,w=m[0].length*px,ox=Math.round(cx-w/2),oy=Math.round(cy-h/2),gap=gapPx??Math.max(1,Math.round(px*.14));
  c.save();c.fillStyle=color;
  for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(m[y][x]==='1')c.fillRect(ox+x*px+gap*.5,oy+y*px+gap*.5,Math.ceil(px-gap),Math.ceil(px-gap));
  c.restore();return [w,h];
}

// =========================================================================
// 1. BLACK WATER — deep navy black with luminous blue currents, violet and
//    green traces, drifting dark pools and slow wave tears (ref: dark ripple).
// =========================================================================
function blackWater(c,tt,still){
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#02040b');g.addColorStop(.27,'#040a1c');g.addColorStop(.5,'#030712');g.addColorStop(.73,'#050b1e');g.addColorStop(1,'#02040b');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  // deep blue haze bands that drift slowly
  for(let i=0;i<4;i++){
    const cy=frac(i/4+tt*.006*(i%2?1:-1))*H,rad=190+60*Math.sin(i*2.1+tt*.04);
    for(const oy of wrapOffsets(cy,rad)){const y=cy+oy,rg=c.createRadialGradient(512,y,0,512,y,rad);rg.addColorStop(0,'rgba(20,64,164,.22)');rg.addColorStop(.55,'rgba(10,30,92,.11)');rg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=rg;c.fillRect(0,y-rad,W,rad*2);}
  }
  const hueP=.5+.5*Math.sin(tt*TAU/96),greenP=.5+.5*Math.sin(tt*TAU/72+1.3);
  const surge=Math.pow(bump(tt,74,.35,.085),1.5),swell=.5+.5*Math.sin(tt*TAU/38);
  const N=26;
  for(let i=0;i<N;i++){
    const r=rng(1000+i*37);
    const y0=frac(i/N+.03*Math.sin(tt*.05+i*1.7))*H;
    const amp1=14+16*r(),amp2=6+9*r(),amp3=2+4*r();
    const k1=1+(r()<.5?0:1),k2=2+(r()<.5?0:1),k3=3;
    const w1=(r()<.5?1:-1)*(.10+.07*r()),w2=(r()<.5?1:-1)*(.15+.09*r()),w3=(r()<.5?1:-1)*(.2+.12*r());
    const p1=r()*TAU,p2=r()*TAU,p3=r()*TAU;
    const ampMul=1+surge*.9+swell*.25,maxAmp=(amp1+amp2+amp3)*ampMul;
    const kind=r(),sel=frac(i*.381+hueP*.25+tt/210);
    let base,mid,hot;
    if(kind<.58){const v=sel<.5?mix([40,110,255],[70,215,255],sel*2):mix([70,215,255],[70,120,255],(sel-.5)*2);base=v;mid=mix(v,[200,245,255],.55);hot=mix(v,[235,250,255],.85);}
    else if(kind<.82){const v=mix([110,80,255],[190,110,255],sel);base=v;mid=mix(v,[225,205,255],.5);hot=mix(v,[245,238,255],.85);}
    else{const v=mix([70,255,180],[150,255,210],sel);base=v;mid=mix(v,[220,255,240],.5);hot=[235,255,245];}
    const yAt=x=>y0+amp1*ampMul*Math.sin(TAU*k1*x/W+tt*w1+p1)+amp2*ampMul*Math.sin(TAU*k2*x/W+tt*w2+p2)+amp3*ampMul*Math.sin(TAU*k3*x/W+tt*w3+p3);
    const segs=5+Math.floor(r()*4),offs=wrapOffsets(y0,maxAmp);
    for(let sg=0;sg<segs;sg++){
      const sx=segs===1?0:(sg/segs)*W+r()*46,len=W*(.12+.24*r()),strength=.35+.65*r(),fadeV=.55+.45*Math.sin(Math.PI*(sg+.5)/segs);
      for(const dy of offs){
        c.lineCap='round';c.lineJoin='round';
        c.beginPath();for(let u=0;u<=14;u++){const x=sx+len*u/14,y=yAt(x)+dy;if(u===0)c.moveTo(x,y);else c.lineTo(x,y);}
        c.strokeStyle=css(base,(.055*strength+surge*.04)*fadeV);c.lineWidth=15+8*strength;c.stroke();
        c.strokeStyle=css(base,.16*strength*fadeV);c.lineWidth=5+2.4*strength;c.stroke();
        c.strokeStyle=css(mid,.5*strength*fadeV);c.lineWidth=1.6;c.stroke();
        c.strokeStyle=css(hot,.74*strength*fadeV);c.lineWidth=.7;c.stroke();
      }
      const drops=1+Math.floor(r()*3);
      for(let d=0;d<drops;d++){
        const u=.15+.7*r(),x=frac((sx+len*u)/W)*W,y=frac((yAt(sx+len*u)+(r()-.5)*16)/H)*H,tw=.55+.45*Math.sin(tt*(1.1+.8*r())+d*2.1+i);
        c.save();
        if(r()<.5){c.fillStyle=css(hot,(.4+.45*tw)*strength);c.beginPath();c.ellipse(x,y,1.3+2.4*r(),.8+1.2*r(),0,0,TAU);c.fill();}
        else{c.strokeStyle=css(mid,.3+.34*tw);c.lineWidth=1;c.beginPath();c.arc(x,y,2+3*r(),0,TAU);c.stroke();}
        c.restore();
      }
    }
  }
  // black voids drift across and keep large areas deep black
  for(let i=0;i<4;i++){
    const rx=190+90*Math.sin(i*1.9+tt*.03),ry=74+35*Math.sin(i*2.3+tt*.04);
    const x=frac(i*.29+tt*.004*(i%2?1:-1))*W,y=frac(i*.31+.1*Math.sin(tt*.05+i))*H;
    for(const oy of wrapOffsets(y,ry)){
      c.save();c.translate(x,y+oy);c.scale(rx,ry);const rg=c.createRadialGradient(0,0,0,0,0,1);
      rg.addColorStop(0,'rgba(1,2,6,.92)');rg.addColorStop(.62,'rgba(2,4,10,.58)');rg.addColorStop(1,'rgba(2,4,10,0)');
      c.fillStyle=rg;c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.restore();
    }
  }
  if(surge>.02){
    const y=frac(tt*.07)*H;
    for(const oy of wrapOffsets(y,42)){const yy=y+oy,rg=c.createLinearGradient(0,yy-42,0,yy+42);rg.addColorStop(0,'rgba(130,195,255,0)');rg.addColorStop(.5,'rgba(150,215,255,'+(.24*surge).toFixed(3)+')');rg.addColorStop(1,'rgba(130,195,255,0)');c.fillStyle=rg;c.fillRect(0,yy-42,W,84);}
  }
  scanlines(c,.13,4,'#000');phosphor(c,.5);
  tearSlices(c,tt,4+36*surge,surge>.15?7:1,41,1.5,'#8ec8ff');
  rgbSplit(c,Math.round(1+2.6*surge),.09+.15*surge);
  if(surge>.05){const r=rng(77+Math.floor(tt*3));for(let i=0;i<4;i++){const y=Math.floor(r()*H),h=1+Math.floor(r()*3);c.fillStyle='rgba(190,230,255,'+(.34*surge).toFixed(3)+')';c.fillRect(0,y,W,h);}}
}

// =========================================================================
// 2. STATIC CHOIR — a blue-grey CRT screen with huge black pixel lettering,
//    wingding-like glyph rows and poetic captions that glitch every ~20 s.
// =========================================================================
function staticChoir(c,tt,still){
  const tone=.5+.5*Math.sin(tt*TAU/84+.4);
  const top=mix([150,168,190],[142,162,198],tone),mid=mix([104,124,150],[114,118,168],tone),bot=mix([86,104,132],[96,104,148],tone);
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,css(top));g.addColorStop(.42,css(mid));g.addColorStop(.74,css(mix(mid,bot,.5)));g.addColorStop(1,css(top));
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<6;i++){
    const y=frac(i/6+tt*.008*(i%2?1:-1))*H,h=76+40*Math.sin(i*1.8),light=i%2===0;
    wrapBand(c,y-h,h*2,yy=>{const gb=c.createLinearGradient(0,yy-h,0,yy+h);gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(.5,light?'rgba(214,230,246,.17)':'rgba(36,52,82,.20)');gb.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gb;c.fillRect(0,yy-h,W,h*2);});
  }
  const caps=[
    ['ANGEL',['halo','wing','eye','star','moon'],'MEMORY'],
    ['LOST',['heart','letter','moon','star','halo'],'ARCHIVE'],
    ['DREAM',['eye','moon','star','halo','wing'],'BUFFER'],
    ['STILL',['disc','heart','halo','star','letter'],'HERE'],
    ['MACHINE',['disc','eye','star','wing','halo'],'PRAYER']
  ];
  const raw=frac(tt/100)*caps.length,slot=100/caps.length,idx=Math.floor(raw),local=frac(raw),cap=caps[idx],next=caps[(idx+1)%caps.length];
  const trans=local>.92,surge=bump(tt,68,.62,.06),jitter=Math.floor(tt*6),ink='#0a0d14';
  const drawCap=(cp,alpha,dx=0,dy=0)=>{
    c.save();c.globalAlpha=alpha;
    const pxT=Math.min(26,Math.floor(470/(cp[0].length*6))),pxB=Math.min(26,Math.floor(470/(cp[2].length*6)));
    c.globalAlpha=alpha*.6;pixelText(c,cp[0],512+dx-4,248+dy+3,pxT,'rgba(156,255,226,.8)');pixelText(c,cp[0],512+dx+4,248+dy-2,pxT,'rgba(255,124,192,.6)');
    c.globalAlpha=alpha;pixelText(c,cp[0],512+dx,248+dy,pxT,ink,{jitter:jitter+(dx?3:0)});
    const n=cp[1].length,spacing=108;
    for(let i=0;i<n;i++){
      const ix=512+(i-(n-1)/2)*spacing+dx,iy=430+dy+Math.round(6*Math.sin(tt*.8+i*.9));
      c.globalAlpha=alpha*.6;drawIcon(c,cp[1][i],ix-5,iy+4,11,'rgba(150,255,226,.75)');
      c.globalAlpha=alpha;drawIcon(c,cp[1][i],ix,iy,11,ink);
    }
    c.globalAlpha=alpha*.6;pixelText(c,cp[2],512+dx-4,640+dy+3,pxB,'rgba(156,255,226,.75)');pixelText(c,cp[2],512+dx+4,640+dy-2,pxB,'rgba(255,124,192,.55)');
    c.globalAlpha=alpha;pixelText(c,cp[2],512+dx,640+dy,pxB,ink,{jitter:jitter+7});
    c.restore();
  };
  if(trans){
    const k=(local-.92)/.08;
    drawCap(cap,1-k,Math.round(-k*90),0);
    if(k>.4)drawCap(next,Math.min(1,(k-.4)/.6),Math.round((1-k)*120+Math.sin(k*40)*16),0);
    const r=rng(55+idx);for(let i=0;i<11;i++){const y=240+Math.floor(r()*480),h=8+Math.floor(r()*46);c.fillStyle='rgba(92,110,134,.9)';c.fillRect(Math.floor(r()*W),y,120+r()*500,h);}
  } else drawCap(cap,1);
  // CRT static: two alternating noise seeds, denser during surges
  const seedA=11+(jitter%3)*7,seedB=29+((jitter+1)%3)*5;
  noiseFill(c,seedA,12,16,24,.46,.32+surge*.2);
  noiseFill(c,seedB,236,246,255,.28,.34+surge*.2);
  if(surge>.02){
    const r=rng(901+Math.floor(tt*4));
    for(let i=0;i<30;i++){const y=Math.floor(r()*H),h=2+Math.floor(r()*10),x=Math.floor(r()*W),w=80+Math.floor(r()*620);c.fillStyle=r()<.5?'rgba(16,22,30,'+(.6*surge).toFixed(2)+')':'rgba(232,242,252,'+(.55*surge).toFixed(2)+')';c.fillRect(x,y,w,h);}
    const y=frac(tt*.11)*H;wrapBand(c,y-28,56,yy=>{c.fillStyle='rgba(16,20,28,'+(.4*surge).toFixed(2)+')';c.fillRect(0,yy,W,56);});
  }
  // slow rolling hum bar
  rollBar(c,tt,27,130,'235,244,255',.16,.2);
  rollBar(c,tt,41,60,'10,16,26',.14,.6);
  scanlines(c,.2,3,'#000');scanlines(c,.07,6,'#fff',3);phosphor(c,.38);
  tearSlices(c,tt,5+26*surge,surge>.2?6:1,17,1.4,'#d8e8ff');
}

// =========================================================================
// 3. PRISM TEAR — rainbow CRT bands, warped horizontal rows and weave
//    (ref: rainbow CRT glitch screen). Colour rolls between vivid spectrum
//    and deep blue-green with black gaps every ~100 s.
// =========================================================================
function prismTear(c,tt,still){
  const mood=.5+.5*Math.sin(tt*TAU/100+.9),vivid=.52+.48*mood;
  const pal=[[70,238,96],[164,244,82],[252,220,64],[255,148,52],[255,92,134],[255,86,214],[186,112,255],[92,136,255],[70,226,232]];
  const ramp=u=>{const f=frac(u)*(pal.length-1),i=Math.floor(f),k=f-i,col=mix(pal[i],pal[(i+1)%pal.length],k),deep=mix([18,66,152],[26,142,128],.5+.5*Math.sin(u*TAU*2+tt*.05));return mix(deep,col,vivid*.94+.06);};
  c.fillStyle='#02040a';c.fillRect(0,0,W,H);
  const surge=bump(tt,63,.4,.07),bands=80,bh=H/bands,segs=8,sw=W/segs,r=rng((131+Math.floor(tt/3.5)*53)>>>0);
  for(let j=0;j<bands;j++){
    const u=j/bands+tt*.014,y0=j*bh,gap=darkGap(j/bands,tt,vivid);
    for(let k=0;k<segs;k++){
      const seg=k/segs;
      const wave=40*Math.sin(TAU*u*2+tt*.08+2.2*Math.sin(TAU*seg+tt*.05))+17*Math.sin(TAU*u*5-tt*.12+seg*TAU)+12*Math.sin(TAU*seg*2+j*.21+tt*.16);
      const tear=surge>.2?Math.sin(j*7.1+tt*3)*surge*26:0;
      const dx=Math.round(wave+tear),x=Math.round(k*sw+dx);
      if(gap>.5)c.fillStyle='rgba(2,5,12,.9)';
      else{
        let col=ramp(u+.045*Math.sin(TAU*seg+j*.09+tt*.06)+.02*Math.sin(j*.4+tt*.1));
        col=mix(col,[255,255,240],.10+.16*Math.max(0,Math.sin(TAU*seg*2+j*.13+tt*.07)));
        c.fillStyle=css(mix([10,20,48],col,1-gap*.75),.94);
      }
      c.fillRect(x,y0,sw+6,bh+.6);
      if(x<0)c.fillRect(x+W,y0,sw+6,bh+.6);
      if(x+sw>W)c.fillRect(x-W,y0,sw+6,bh+.6);
      // bright leading edge and dark row gap give each band a crunched scanline feel
      if(gap<=.5){
        if((j+k)%4===0){c.fillStyle='rgba(255,255,255,'+(.22+.2*vivid).toFixed(2)+')';c.fillRect(x,y0,sw+6,2);}
        if(j%2===0){c.fillStyle='rgba(4,8,24,.34)';c.fillRect(x,y0+bh-2,sw+6,2);}
      }
    }
    // sliding black sync gap rows
    if(r()<.07){c.fillStyle='rgba(2,4,10,.72)';c.fillRect(0,Math.floor(j*bh),W,bh);}
  }
  // drifting vertical phosphor curtains tint the weave brighter and darker
  for(let i=0;i<9;i++){
    const x=frac(i/9+tt*.018*(i%2?1:-1))*W,wd=30+16*Math.sin(i*1.9+tt*.05),light=i%2===0;
    for(const ox of [-W,0,W]){
      const xx=x+ox;if(xx+wd*2<0||xx-wd*2>W)continue;
      const gb=c.createLinearGradient(xx-wd*2,0,xx+wd*2,0);
      gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(.5,light?'rgba(255,252,226,.20)':'rgba(3,8,30,.34)');gb.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=gb;c.fillRect(xx-wd*2,0,wd*4,H);
    }
  }
  // wavy interference bands (soft light/dark sweeps)
  for(let i=0;i<5;i++){
    const y=frac(i/5+tt*.012*(i%2?1:-1))*H,h=60+30*Math.sin(i*1.7);
    wrapBand(c,y-h,h*2,yy=>{const gb=c.createLinearGradient(0,yy-h,0,yy+h);gb.addColorStop(0,'rgba(0,0,0,0)');gb.addColorStop(.5,i%2?'rgba(255,250,220,.15)':'rgba(4,10,40,.28)');gb.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gb;c.fillRect(0,yy-h,W,h*2);});
  }
  weaveFill(c,tt,.46);
  chevronFill(c,tt,.20+.10*vivid);
  noiseFill(c,101,255,255,255,.18,.34);noiseFill(c,103,0,8,20,.32,.34+vivid*.08);
  rollBar(c,tt,19,90,'255,255,255',.12,.15);
  scanlines(c,.2,3,'#000');phosphor(c,.38);
  if(surge>.03){
    const y=frac(tt*.09)*H;
    wrapBand(c,y-46,92,yy=>{const gb=c.createLinearGradient(0,yy-46,0,yy+46);gb.addColorStop(0,'rgba(255,255,255,0)');gb.addColorStop(.5,'rgba(255,255,255,'+(.3*surge).toFixed(3)+')');gb.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gb;c.fillRect(0,yy-46,W,92);});
  }
  tearSlices(c,tt,10+56*surge,surge>.2?10:1,29,1.3,'#ffe6a8');
  rgbSplit(c,Math.round(1+3.4*surge),.09+.14*surge);
}
function darkGap(u,tt,vivid){
  const v=Math.sin(TAU*u*2+tt*.06+1.9*Math.sin(tt*.043+u*TAU))+ .6*Math.sin(TAU*u*3-tt*.05);
  const thr=.95+.25*(1-vivid);
  return v>thr?clamp((v-thr)/.3,0,1):0;
}

// =========================================================================
// 4. CHROMA RIPPLE — black field with glowing green/magenta/lavender bands
//    that frame black rivers, thin contour ripples and chevron scan moire
//    (ref: the two side panels of the three-panel CRT image).
// =========================================================================
function chromaRipple(c,tt,still){
  c.fillStyle='#030208';c.fillRect(0,0,W,H);
  // faint deep glow
  for(let i=0;i<3;i++){
    const y=frac(i/3+tt*.01)*H;
    for(const oy of wrapOffsets(y,260)){const yy=y+oy,rg=c.createRadialGradient(512,yy,0,512,yy,290);rg.addColorStop(0,'rgba(48,24,110,.28)');rg.addColorStop(.6,'rgba(18,8,52,.15)');rg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=rg;c.fillRect(0,yy-290,W,580);}
  }
  const surge=bump(tt,79,.55,.07),cyc=.5+.5*Math.sin(tt*TAU/92);
  const G=[118,255,138],M=[255,72,222],V=[160,128,255],Hot=[255,255,226];
  const c1=mix(G,V,cyc*.55),c2=mix(M,V,.22+.34*cyc),c3=V;
  const bands=7;
  for(let i=0;i<bands;i++){
    const y0=frac(i/bands+.04*Math.sin(tt*.04+i*1.3))*H,amp=72+40*Math.sin(i*1.7)+surge*30,f1=1+(i%2),f2=2+(i%2);
    const p1=i*1.1+tt*(.05+.01*(i%3)),p2=i*2.3-tt*(.04+.012*(i%2)),bw=(i%3===0)?1.25:.85;
    const yAt=x=>y0+amp*Math.sin(TAU*f1*x/W+p1)+amp*.35*Math.sin(TAU*f2*x/W+p2);
    for(const dy of wrapOffsets(y0,amp*1.4+260)){
      const path=(yy)=>{c.beginPath();for(let u=0;u<=44;u++){const x=u/44*W,y=yy(x)+dy;if(u===0)c.moveTo(x,y);else c.lineTo(x,y);}};
      c.lineCap='butt';c.lineJoin='round';
      for(const [lw,col,al] of [[150*bw,css(c3,.05),1],[96*bw,css(c1,.13),1],[64*bw,css(c1,.40),1],[49*bw,css(Hot,.62),1],[36*bw,css(c2,.66),1],[23*bw,css(c2,.56),1]]){
        path(yAt);c.strokeStyle=col;c.globalAlpha=al;c.lineWidth=lw;c.stroke();
      }
      c.globalAlpha=1;path(yAt);c.strokeStyle='rgba(3,2,8,.9)';c.lineWidth=22*bw;c.stroke();
      // thin contour ripples around each glowing border
      for(let r02=0;r02<5;r02++){
        const off=(46+r02*13)*bw*Math.sin(1+r02*.3+i);
        const yy=x=>yAt(x)+off+8*Math.sin(TAU*3*x/W+tt*.2+r02);
        c.beginPath();for(let u=0;u<=36;u++){const x=u/36*W,y=yy(x)+dy;if(u===0)c.moveTo(x,y);else c.lineTo(x,y);}
        c.globalAlpha=.2+.24*(1-r02/5)*(.5+.5*cyc);c.strokeStyle=css(r02%2?c1:c2,1);c.lineWidth=1.2+r02*.35;c.stroke();
      }
    }
  }
  c.globalAlpha=1;
  chevronFill(c,tt,.34);silkFill(c,tt,.12);
  noiseFill(c,211,255,255,255,.16,.3);noiseFill(c,213,0,0,0,.3,.34);
  rollBar(c,tt,21,100,'210,200,255',.12,.3);
  if(surge>.03){
    const y=frac(tt*.08)*H;
    wrapBand(c,y-40,80,yy=>{const gb=c.createLinearGradient(0,yy-40,0,yy+40);gb.addColorStop(0,'rgba(250,255,220,0)');gb.addColorStop(.5,'rgba(250,255,230,'+(.34*surge).toFixed(3)+')');gb.addColorStop(1,'rgba(250,255,220,0)');c.fillStyle=gb;c.fillRect(0,yy-40,W,80);});
  }
  scanlines(c,.2,4,'#000');phosphor(c,.42);
  tearSlices(c,tt,6+34*surge,surge>.2?7:1,53,1.5,'#ff8ce0');
  rgbSplit(c,Math.round(1+3.4*surge),.12+.14*surge);
}

// =========================================================================
// 5. BITROT TIDE — steel-blue CRT mosaic of chunky blocks, pale data bays
//    and pure black corruption holes that wash in and out (ref: blue blocks).
// =========================================================================
function bitrotTide(c,tt,still){
  const tide=.5+.5*Math.sin(tt*TAU/96-1.2),surge=bump(tt,71,.58,.07),greenShift=.5+.5*Math.sin(tt*TAU/110+.7);
  const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#7091a6');bg.addColorStop(.5,'#587a91');bg.addColorStop(1,'#7091a6');
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  noiseFill(c,3,200,226,228,.55,.55);noiseFill(c,7,16,32,46,.45,.5);
  const cells=32,cs=W/cells,field=(gx,gy)=>Math.sin(gx*.42+tt*.09+Math.sin(gy*.23+tt*.04)*1.7)+Math.sin(gy*.51-tt*.07+Math.sin(gx*.17+tt*.03)*1.3)+.6*Math.sin((gx+gy)*.33+tt*.05);
  const r=rng(431),thr=1.05-1.18*tide-surge*.55,corrupt=rng(909+Math.floor(tt/2.2)*17);
  for(let gy=0;gy<cells;gy++)for(let gx=0;gx<cells;gx++){
    const v=field(gx,gy)+(r()-.5)*.85,cor=corrupt();
    let col=null;
    if(v>thr)col=cor<.06?'#0a1220':'#02070c';
    else if(v>thr-.36)col=cor<.4?'#0d1b28':'#152a3c';
    else if(v<thr-.95-.62*(1-tide))col=cor<.5?'#c6dcd9':'#abc9c5';
    else if(v<thr-.45)col=cor<.4?'#9fc4c8':'#7fa6b4';
    if(col){c.fillStyle=col;c.globalAlpha=.92;c.fillRect(gx*cs,gy*cs,cs,cs);c.globalAlpha=1;}
  }
  // 8px pixel notches break the grid edges into chunky CRT pixels
  const sr=rng(77+Math.floor(tt*1.5)*13);
  for(let i=0;i<760;i++){
    const x=Math.floor(sr()*cells)*cs+Math.floor(sr()*4)*8,y=Math.floor(sr()*cells)*cs+Math.floor(sr()*4)*8;
    c.fillStyle=sr()<.52?'rgba(2,8,12,.86)':'rgba(184,216,214,.72)';c.fillRect(x,y,8,8);
  }
  // rare corrupted cells pick up violet or green phosphor stains
  const cr=rng(1201+Math.floor(tt/3)*29);
  for(let i=0;i<26;i++){
    const gx=Math.floor(cr()*cells),gy=Math.floor(cr()*cells),hue=cr()<greenShift?'rgba(123,232,168,':'rgba(140,124,255,';
    c.fillStyle=hue+(.35+.35*cr()).toFixed(2)+')';c.fillRect(gx*cs,gy*cs,cs,Math.max(cs*.5,8*Math.floor(1+cr()*4)));
  }
  // broken data rows: tiny pale marks inside the dark corruption fields
  const dr=rng(311+Math.floor(tt*1.1)*7);
  for(let i=0;i<90;i++){
    const x=Math.floor(dr()*W),y=Math.floor(dr()*H),n=2+Math.floor(dr()*7),unit=4+4*Math.floor(dr()*2);
    c.fillStyle='rgba(176,214,214,'+(.4+.35*dr()).toFixed(2)+')';
    for(let k=0;k<n;k++)if(dr()<.72)c.fillRect(x+k*unit*1.6,y,unit,8);
  }
  // slow bright tide line
  if(surge>.02)rollBar(c,tt,9,120,'210,236,236',.16*surge,.2);
  rollBar(c,tt,27,150,'0,8,16',.34,.55);
  // horizontal corruption bands
  const br=rng(88+Math.floor(tt*1.9)*31);
  for(let i=0;i<4;i++){
    const y=Math.floor(br()*H),h=10+Math.floor(br()*34),dx=Math.round((br()-.5)*2*(10+40*surge));
    if(!dx)continue;c.save();c.drawImage(c.canvas,0,y,W,h,dx,y,W,h);c.drawImage(c.canvas,0,y,W,h,dx+(dx>0?-W:W),y,W,h);c.restore();
  }
  noiseFill(c,17+Math.floor(tt*7)%3,230,242,242,.4,.45+surge*.2);
  scanlines(c,.2,4,'#000');phosphor(c,.34);
  tearSlices(c,tt,5+26*surge,surge>.2?5:1,71,1.4,'#b8e0dc');
  rgbSplit(c,Math.round(1+2.2*surge),.07+.12*surge);
}

// =========================================================================
// 6. BLUE HOUR — saturated cobalt CRT with soft dark cloud distortion,
//    VCR-style pixel OSD text that rewinds through the archive, and
//    tracking fuzz (bonus look from the blue middle panel).
// =========================================================================
function blueHour(c,tt,still){
  const mood=.5+.5*Math.sin(tt*TAU/108-.6);
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,css(mix([4,10,46],[16,44,190],mood)));
  g.addColorStop(.34,css(mix([8,28,130],[36,96,255],mood)));
  g.addColorStop(.55,css(mix([5,16,84],[20,62,208],mood)));
  g.addColorStop(.82,css(mix([8,30,140],[34,88,244],mood)));
  g.addColorStop(1,css(mix([4,10,46],[16,44,190],mood)));
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<7;i++){
    const bx=frac(i*.37+tt*.007*(i%2?1:-1))*W,by=frac(i*.29+tt*.005)*H,rx=220+80*Math.sin(i*1.7),ry=130+50*Math.cos(i*2.1);
    for(const oy of wrapOffsets(by,ry)){
      c.save();c.translate(bx,by+oy);c.scale(rx,ry);const rg=c.createRadialGradient(0,0,0,0,0,1);
      rg.addColorStop(0,'rgba(2,6,40,.44)');rg.addColorStop(.55,'rgba(6,18,90,.24)');rg.addColorStop(.86,'rgba(110,170,255,.17)');rg.addColorStop(1,'rgba(110,170,255,0)');
      c.fillStyle=rg;c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.restore();
    }
  }
  // rolling blue sky bands
  for(let i=0;i<4;i++){
    const y=frac(i/4+tt*.014*(i%2?1:-1))*H,h=90;
    wrapBand(c,y-h,h*2,yy=>{const gb=c.createLinearGradient(0,yy-h,0,yy+h);gb.addColorStop(0,'rgba(90,150,255,0)');gb.addColorStop(.5,i%2?'rgba(120,180,255,.14)':'rgba(2,8,60,.22)');gb.addColorStop(1,'rgba(90,150,255,0)');c.fillStyle=gb;c.fillRect(0,yy-h,W,h*2);});
  }
  const surge=bump(tt,73,.66,.06),sets=[['REWIND <<','SP','ANGEL.MEM','00:17'],['PLAY >','SP','DREAM 07','SHE WAS'],['PAUSE ||','LP','STILL HERE','HOLD'],['REWIND <<','SP','LOST+FOUN','03:33'],['MEMORY','SP','NO END','00:00']];
  const raw=frac(tt/110)*sets.length,idx=Math.floor(raw),local=frac(raw),set=sets[idx],jump=local>.9,px=12,pad=64;
  const osd='rgba(238,246,255,.9)',dim='rgba(190,214,255,.6)',jitter=Math.floor(tt*5)%3===0?Math.round(Math.sin(tt*40)*2):0;
  pixelText(c,set[0],0,0,px,osd,{left:pad+jitter,top:pad});
  pixelText(c,set[1],0,0,px,osd,{left:W-pad-pixelWidth(set[1],px),top:pad});
  pixelText(c,set[2],0,0,px,osd,{left:pad,top:H-pad-px*7});
  pixelText(c,set[3],0,0,px,dim,{left:W-pad-pixelWidth(set[3],px),top:H-pad-px*7});
  // big ghost word in the centre, very slow drift and pixel wear
  const words=['REWIND','DREAM','ANGEL','MEMORY','STILL','LOSS','SIGNAL'],wIdx=Math.floor(frac(tt/110)*sets.length)%words.length;
  c.save();c.globalAlpha=.26+.08*Math.sin(tt*.8);pixelText(c,words[wIdx],512,430,24,'rgba(180,214,255,.9)',{jitter:Math.floor(tt*2)%29});c.restore();
  // tracking fuzz band sweeps slowly
  const fy=frac(tt*.021)*H,fh=30;
  wrapBand(c,fy,fh,yy=>{const r=rng(71+Math.floor(tt*5));for(let k=0;k<16;k++){const lx=r()*W,lw=40+r()*300;c.fillStyle=r()<.55?'rgba(226,240,255,.5)':'rgba(2,10,50,.6)';c.fillRect(lx,yy+r()*fh,lw,1+r()*3);}});
  if(jump){const r=rng(600+idx);for(let i=0;i<6;i++){const y=60+Math.floor(r()*(H-120)),h=6+Math.floor(r()*40);c.save();c.drawImage(c.canvas,0,y,W,h,Math.round((r()-.5)*90),y,W,h);c.restore();}}
  noiseFill(c,37+Math.floor(tt*8)%3,220,236,255,.2,.36);noiseFill(c,41+Math.floor(tt*6)%3,2,8,40,.3,.4);
  rollBar(c,tt,23,110,'200,226,255',.14,.4);rollBar(c,tt,37,80,'2,8,44',.22,.1);
  scanlines(c,.2,4,'#000');phosphor(c,.42);
  tearSlices(c,tt,5+34*surge,surge>.2?7:1,97,1.5,'#cfe4ff');
  rgbSplit(c,Math.round(1+2.6*surge),.08+.14*surge);
}

// =========================================================================
// 7. ANGELWIRE — black indigo with drifting electric filament wires, hot
//    violet/cyan cores, acid green threads and slowly turning halo rings.
// =========================================================================
function angelwire(c,tt,still){
  c.fillStyle='#02030a';c.fillRect(0,0,W,H);
  for(let i=0;i<5;i++){
    const x=frac(i*.31+tt*.006*(i%2?1:-1))*W,y=frac(i*.4+tt*.004)*H,rad=210+70*Math.sin(i*2.2+tt*.03);
    for(const oy of wrapOffsets(y,rad*1.1)){const yy=y+oy,rg=c.createRadialGradient(x,yy,0,x,yy,rad);rg.addColorStop(0,'rgba(52,26,140,.34)');rg.addColorStop(.55,'rgba(24,12,74,.18)');rg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=rg;c.fillRect(x-rad,yy-rad,rad*2,rad*2);}
  }
  const surge=bump(tt,66,.6,.065),greenShift=.5+.5*Math.sin(tt*TAU/90+.3),cyc=.5+.5*Math.sin(tt*TAU/96);
  // halo rings: thin dashed concentric arcs around slow anchors
  for(let h=0;h<3;h++){
    const hx=frac(h*.33+.05+.03*Math.sin(tt*.04+h))*W,hy=frac(h*.37+.08*Math.sin(tt*.03+h*1.7))*H,rot=tt*(.08+.04*h)+h;
    for(const oy of wrapOffsets(hy,320)){
      c.save();c.translate(hx,hy+oy);c.rotate(rot);c.strokeStyle=css(mix([190,160,255],[120,230,255],cyc),.28+.12*Math.sin(tt*.5+h));c.lineWidth=1.5;
      for(const [r0,seg,gap] of [[150,10,14],[205,14,18]]){c.setLineDash([seg,gap]);c.beginPath();c.arc(0,0,r0,0,TAU);c.stroke();}
      c.setLineDash([]);c.restore();
    }
  }
  const N=16,epoch=Math.floor(tt/22);
  for(let i=0;i<N;i++){
    const r=rng(3000+i*53+epoch*997);
    const y0=frac(i/N+.07*Math.sin(tt*.06+i*1.3+epoch))*H,amp=70+60*r()+surge*30;
    const f=1+(r()<.5?0:1),w=(r()<.5?1:-1)*(.05+.06*r()),p=r()*TAU;
    const kind=r(),isGreen=kind<(0.16+.34*greenShift),isCyan=!isGreen&&kind<.52,isMag=!isGreen&&!isCyan&&kind<.78;
    const base=isGreen?[150,255,160]:isCyan?[116,224,255]:isMag?[255,112,232]:[176,132,255],mid=mix(base,[230,235,255],.55),hot=mix(base,[250,250,255],.85);
    const yAt=x=>y0+amp*Math.sin(TAU*f*x/W+w*tt+p)+amp*.26*Math.sin(TAU*3*x/W-tt*.09+i+epoch*.7);
    const pts=[];for(let j=0;j<=12;j++){const x=j/12*W;pts.push([x,yAt(x)+(r()-.5)*22*(.4+surge)]);}
    for(const dy of wrapOffsets(y0,amp*1.5+24)){
      const path=()=>{c.beginPath();c.moveTo(pts[0][0],pts[0][1]+dy);for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2+dy;c.quadraticCurveTo(a[0],a[1]+dy,mx,my);}c.lineTo(pts.at(-1)[0],pts.at(-1)[1]+dy);};
      c.lineCap='round';c.lineJoin='round';
      path();c.strokeStyle=css(base,.07+surge*.05);c.lineWidth=16;c.stroke();
      path();c.strokeStyle=css(base,.24);c.lineWidth=5.5;c.stroke();
      path();c.strokeStyle=css(mid,.66);c.lineWidth=1.9;c.stroke();
      path();c.strokeStyle=css(hot,.96);c.lineWidth=.9;c.stroke();
      for(let nd=0;nd<2;nd++){const q=pts[2+Math.floor(r()*9)],tw=.5+.5*Math.sin(tt*1.8+nd+i);c.fillStyle=css(hot,.4+.45*tw);c.beginPath();c.arc(q[0],q[1]+dy,2+3*tw,0,TAU);c.fill();c.strokeStyle=css(base,.35+.3*tw);c.lineWidth=1;c.beginPath();c.arc(q[0],q[1]+dy,6+5*tw,0,TAU);c.stroke();}
    }
  }
  noiseFill(c,401,255,255,255,.13,.26);noiseFill(c,403,0,0,0,.32,.32);
  rollBar(c,tt,25,95,'180,150,255',.12,.2);
  if(surge>.03){const y=frac(tt*.09)*H;wrapBand(c,y-36,72,yy=>{const gb=c.createLinearGradient(0,yy-36,0,yy+36);gb.addColorStop(0,'rgba(230,220,255,0)');gb.addColorStop(.5,'rgba(235,228,255,'+(.3*surge).toFixed(3)+')');gb.addColorStop(1,'rgba(230,220,255,0)');c.fillStyle=gb;c.fillRect(0,yy-36,W,72);});}
  scanlines(c,.16,4,'#000');phosphor(c,.48);
  tearSlices(c,tt,5+34*surge,surge>.2?7:1,113,1.35,'#d8c8ff');
  rgbSplit(c,Math.round(1+3.2*surge),.11+.16*surge);
}

// =========================================================================
// 8. VELVET STATIC — deep violet velvet currents with magenta/lavender
//    edges, dense ripple contours, thin green phosphor traces and slow
//    breathing brightness (quieter, gloomier companion to Chroma Ripple).
// =========================================================================
function velvetStatic(c,tt,still){
  c.fillStyle='#07020f';c.fillRect(0,0,W,H);
  const surge=bump(tt,86,.6,.075),breath=.5+.5*Math.sin(tt*TAU/104-.9),cyc=.5+.5*Math.sin(tt*TAU/88);
  for(let i=0;i<4;i++){
    const y=frac(i/4+tt*.009*(i%2?1:-1))*H;
    for(const oy of wrapOffsets(y,300)){const yy=y+oy,rg=c.createRadialGradient(512,yy,0,512,yy,330);rg.addColorStop(0,'rgba(74,26,150,.3)');rg.addColorStop(.55,'rgba(30,8,70,.18)');rg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=rg;c.fillRect(0,yy-330,W,660);}
  }
  const IN=[74,34,180],VI=[126,64,255],MA=[255,86,214],LA=[236,190,255],Hot=[255,236,255],GR=[104,255,178];
  const cA=mix(VI,MA,cyc*.4),cB=mix(MA,IN,.2+.3*cyc);
  const bands=5,bright=.55+.45*breath;
  for(let i=0;i<bands;i++){
    const y0=frac(i/bands+.05*Math.sin(tt*.035+i*1.9))*H,amp=92+40*Math.sin(i*1.4+tt*.03)+surge*26,f=1+(i%2);
    const yAt=x=>y0+amp*Math.sin(TAU*f*x/W+i*1.7+tt*(.05+.008*(i%2?1:-1)))+amp*.3*Math.sin(TAU*(f+1)*x/W-i+tt*.07);
    for(const dy of wrapOffsets(y0,amp*1.45+220)){
      const path=(yy)=>{c.beginPath();for(let u=0;u<=40;u++){const x=u/40*W,y=yy(x)+dy;if(u===0)c.moveTo(x,y);else c.lineTo(x,y);}};
      c.lineCap='butt';c.lineJoin='round';
      for(const [lw,col,al] of [[175,css(IN,.10+breath*.05),1],[112,css(VI,.22*bright+.08),1],[74,css(cA,.40*bright),1],[52,css(LA,.36*bright),1],[34,css(cB,.5*bright),1],[20,css(MA,.42*bright),1]]){
        path(yAt);c.strokeStyle=col;c.globalAlpha=al;c.lineWidth=lw;c.stroke();
      }
      c.globalAlpha=1;path(yAt);c.strokeStyle='rgba(7,2,15,.92)';c.lineWidth=17;c.stroke();
      // dense velvet contour ripples
      for(let r02=0;r02<6;r02++){
        const off=(30+r02*13)*Math.sin(1+r02*.27+i);
        const yy=x=>yAt(x)+off+7*Math.sin(TAU*3*x/W+tt*.17+r02*1.1);
        c.beginPath();for(let u=0;u<=26;u++){const x=u/26*W,y=yy(x)+dy;if(u===0)c.moveTo(x,y);else c.lineTo(x,y);}
        c.globalAlpha=(.11+.19*(1-r02/6))*bright;c.strokeStyle=css(r02%3===0?LA:r02%3===1?cA:cB,1);c.lineWidth=1+r02*.34;c.stroke();
      }
    }
  }
  c.globalAlpha=1;
  // thin green phosphor traces drifting over the velvet
  for(let i=0;i<7;i++){
    const r=rng(5100+i*29),y0=frac(i/7+.11*Math.sin(tt*.05+i))*H,amp=40+50*r(),f=1+(i%2);
    const yAt=x=>y0+amp*Math.sin(TAU*f*x/W+i*2.1+tt*(.07+.02*r()))+12*Math.sin(TAU*4*x/W-tt*.12+i);
    const al=(.2+.5*(.5+.5*Math.sin(tt*.9+i*1.9)))*.7*bright;
    for(const dy of wrapOffsets(y0,amp+16)){
      c.beginPath();for(let u=0;u<=30;u++){const x=u/30*W,y=yAt(x)+dy;if(u===0)c.moveTo(x,y);else c.lineTo(x,y);}
      c.globalAlpha=al*.35;c.strokeStyle=css(GR,1);c.lineWidth=5;c.stroke();c.globalAlpha=al;c.lineWidth=1.1;c.stroke();
      const r2=rng(5200+i*31);for(let d=0;d<3;d++){const x=frac(r2()+tt*.012*(i%2?1:-1))*W,y=frac((yAt(x)+dy+(r2()-.5)*12)/H)*H;c.globalAlpha=al*.9;c.fillStyle=css([220,255,236],1);c.fillRect(x,y,2.2,2.2);}
    }
  }
  c.globalAlpha=1;
  silkFill(c,tt,.16);chevronFill(c,tt,.14);
  noiseFill(c,501,255,240,255,.24,.32);noiseFill(c,503,0,0,0,.42,.4);
  rollBar(c,tt,29,120,'206,170,255',.11*(.6+.4*breath),.25);
  if(surge>.03){const y=frac(tt*.08)*H;wrapBand(c,y-42,84,yy=>{const gb=c.createLinearGradient(0,yy-42,0,yy+42);gb.addColorStop(0,'rgba(255,224,252,0)');gb.addColorStop(.5,'rgba(255,230,254,'+(.3*surge).toFixed(3)+')');gb.addColorStop(1,'rgba(255,224,252,0)');c.fillStyle=gb;c.fillRect(0,yy-42,W,84);});}
  scanlines(c,.22,4,'#000');phosphor(c,.4);
  tearSlices(c,tt,5+36*surge,surge>.2?7:1,131,1.5,'#ffb8f0');
  rgbSplit(c,Math.round(1+2.8*surge),.1+.13*surge);
}

// =========================================================================
// ORIGINAL DECK — the pastel pavers as they looked before the floor screen.
// Painted as a still tile (no time animation) so the selector can bring the
// old pier colours back at any moment, even after riding the screen looks.
// =========================================================================
function originalDeck(c,tt,still){
  const colors=['#62566f','#6e5c79','#786080','#56747a','#70566f','#67738c','#887483'];
  const cell=W/13,n=13;
  c.fillStyle=colors[0];c.fillRect(0,0,W,H);
  for(let gy=0;gy<n;gy++)for(let gx=0;gx<n;gx++){
    const cx=gx*cell+cell/2;let k=((gx+gy)%3+3)%3;
    if(cx>=358.4&&cx<435.2)k=3;else if(cx>=588.8&&cx<665.6)k=4;else if(cx>=121.6&&cx<204.8)k=5;
    c.fillStyle=colors[k];c.fillRect(Math.floor(gx*cell),Math.floor(gy*cell),Math.ceil(cell)+1,Math.ceil(cell)+1);
  }
  if(!cache.has('orig-pavers')){
    const tile=canvasOf(16,16),g=tile.getContext('2d'),tr=rng(4242);
    g.fillStyle='rgba(206,204,226,.16)';g.fillRect(0,0,16,16);
    for(let i=0;i<26;i++){g.fillStyle=tr()<.5?'rgba(255,255,255,.16)':'rgba(36,32,62,.16)';g.fillRect(Math.floor(tr()*16),Math.floor(tr()*16),1+Math.floor(tr()*3),1+Math.floor(tr()*2));}
    g.fillStyle='rgba(36,32,58,.42)';g.fillRect(0,0,16,1);g.fillRect(0,8,16,1);g.fillRect(0,0,1,8);g.fillRect(8,8,1,8);
    cache.set('orig-pavers',tile);
  }
  if(c.createPattern){const pat=c.createPattern(cache.get('orig-pavers'),'repeat');if(pat){c.save();c.fillStyle=pat;c.fillRect(0,0,W,H);c.restore();}}
  const sh=c.createLinearGradient(0,0,0,H);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(.4,'rgba(255,240,255,.08)');sh.addColorStop(.75,'rgba(10,6,30,.10)');sh.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=sh;c.fillRect(0,0,W,H);
  noiseFill(c,601,255,245,255,.08,.3);noiseFill(c,603,0,0,0,.14,.34);
  scanlines(c,.05,4,'#000');phosphor(c,.08);
}

// =========================================================================
const looks={
 'original':{paint:originalDeck},
 'black-water':{paint:blackWater},
 'static-choir':{paint:staticChoir},
 'prism-tear':{paint:prismTear},
 'chroma-ripple':{paint:chromaRipple},
 'bitrot-tide':{paint:bitrotTide},
 'blue-hour':{paint:blueHour},
 'angelwire':{paint:angelwire},
 'velvet-static':{paint:velvetStatic}
};
const notes={
 'original':'The pastel pavers deck as it was before the screen builds.',
 'black-water':'Deep navy black with liquid electric-blue currents, violet and rare green traces. Slow swell, drifting dark pools and a wave tear every ~74 s.',
 'static-choir':'A blue-grey CRT broadcast with huge pixel lettering, wingding-like glyph rows and poetic captions that glitch to the next line every ~20 s.',
 'prism-tear':'Rainbow CRT bands warped into waves and weave. The spectrum rolls between vivid colour and deep blue-green with black gaps every ~100 s.',
 'chroma-ripple':'Black field cut by green, hot magenta and lavender glow bands with thin contour ripples and chevron scan moire.',
 'bitrot-tide':'A steel-blue CRT mosaic of chunky blocks, pale data bays and black corruption holes that wash in and out like a slow tide.',
 'blue-hour':'Bonus blue-screen look: cobalt CRT with dark cloud distortion and VCR-style pixel text that rewinds through the archive.',
 'angelwire':'Black indigo crossed by electric filament wires, hot violet and cyan cores, acid-green threads and slowly turning halo rings.',
 'velvet-static':'Deep violet velvet currents with magenta and lavender edges, dense ripple contours and thin green phosphor traces. Quieter and gloomier.'
};
// House live-canvas signature, same as NacreSignArt.paint: (id, ctx, w, h, t, still).
// The engine draw callback passes the canvas size and time; screen tiles are
// always painted at the module's fixed 1024 x 1024 size.
function paint(id,ctx,w,h,tt,still){
  const l=looks[id];if(!l||typeof l.paint!=='function')return false;
  ctx.save();try{l.paint(ctx,still?0:(tt||0),!!still);}finally{ctx.restore();}
  return true;
}
function ids(){return Object.keys(looks);}
return {paint,ids,looks,notes,SIZE:W,TILE_WORLD:160};
})();
