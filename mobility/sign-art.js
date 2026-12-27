/* Nacre sign art: painted canvas billboards for the Riviera, Nacre Heights and
   Dream District. Every board is drawn locally with Canvas 2D (no remote
   assets; the Slush House billboard cycles pool water, then warps into an
   astral face image from assets/slushwave, and the Nightcall billboard slides in
   the photo at assets/nightcall/dreamline.jpg), in the vaporwave, slushwave,
   signalwave, chrome goth and
   Nightcall styles. Opaque canvases only; engine.js uploads them as art textures.
   On file:// pages the sign photos come from assets/local-images.js as data URLs
   (local-image-loader.js), so the canvases stay clean for WebGL. */
window.NacreSignArt=(()=>{
'use strict';
const TAU=Math.PI*2;
const SANS='"Bahnschrift","Aptos Display","Century Gothic","Trebuchet MS",system-ui,sans-serif';
const ROUND='"Trebuchet MS","Aptos","Segoe UI",system-ui,sans-serif';
const MONO='"Consolas","Cascadia Mono","Courier New",monospace';
const SERIF='Georgia,"Times New Roman",serif';
const GOTH='"Angel Gothic","UnifrakturCook","Old English Text MT","Blackletter",serif';
const BRUSH='"Brush Script MT","Segoe Script","Lucida Handwriting","Brush Script Std",cursive';
if(typeof document!=='undefined'&&document.fonts?.load){for(const f of ['700 96px "Angel Gothic"','700 96px "UnifrakturCook"']){try{document.fonts.load(f).catch(()=>{});}catch(e){}}}
const registry=new Map();
// file:// pages: local-image-loader.js loads assets/local-images.js (the sign
// photos as data URLs), so no canvas that WebGL uploads is tainted.
const imgSrc=src=>{const m=typeof window!=='undefined'&&window.__COONGLOVE_LOCAL_IMAGES__;return m&&m[src]||src;};
function def(id,w,h,fn){registry.set(id,{w,h,fn});}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function rng(seed){let s=(seed>>>0)||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function lin(ctx,x0,y0,x1,y1,stops){const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const [o,c] of stops)g.addColorStop(o,c);return g;}
function bg(ctx,W,H,stops){ctx.fillStyle=lin(ctx,0,0,0,H,stops);ctx.fillRect(0,0,W,H);}
function rr(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function bloom(ctx,x,y,r,color,alpha=1){ctx.save();ctx.globalAlpha=alpha;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();}
function star4(ctx,x,y,r,color='#fff'){ctx.save();ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=r*1.5;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.16,y-r*.16,x+r,y);ctx.quadraticCurveTo(x+r*.16,y+r*.16,x,y+r);ctx.quadraticCurveTo(x-r*.16,y+r*.16,x-r,y);ctx.quadraticCurveTo(x-r*.16,y-r*.16,x,y-r);ctx.closePath();ctx.fill();ctx.restore();}
function stars(ctx,W,H,n,seed,color='#ffffff'){const r=rng(seed);ctx.save();for(let i=0;i<n;i++){const x=r()*W,y=r()*H*.8,s=r();ctx.globalAlpha=.25+.6*r();ctx.fillStyle=r()<.25?'#ffd6f2':color;const z=s<.88?1.4:2.4;ctx.fillRect(x,y,z,z);if(s>.94){ctx.globalAlpha=.7;ctx.fillRect(x-5,y+.4,11,1.2);ctx.fillRect(x+.4,y-5,1.2,11);}}ctx.restore();}
function scan(ctx,W,H,step=4,alpha=.14,color='#000'){ctx.save();ctx.fillStyle=color;ctx.globalAlpha=alpha;for(let y=0;y<H;y+=step)ctx.fillRect(0,y,W,1);ctx.restore();}
function frameBorder(ctx,W,H,color,r=14,lw=4){ctx.save();ctx.lineJoin='round';ctx.strokeStyle=color;ctx.shadowColor=color;for(const [a,b,k] of [[.35,18,lw*2.5],[.9,10,lw*1.4],[1,2,lw*.6]]){ctx.globalAlpha=a;ctx.shadowBlur=b;ctx.lineWidth=k;rr(ctx,lw*2,lw*2,W-lw*4,H-lw*4,r);ctx.stroke();}ctx.restore();}
function neonBar(ctx,cx,y,w,h,color){ctx.save();ctx.strokeStyle=color;ctx.shadowColor=color;ctx.lineCap='round';for(const [a,b,k] of [[.35,18,h*3],[.95,10,h*1.7],[1,0,h*.8]]){ctx.globalAlpha=a;ctx.shadowBlur=b;ctx.lineWidth=k;ctx.beginPath();ctx.moveTo(cx-w/2,y);ctx.lineTo(cx+w/2,y);ctx.stroke();}ctx.restore();}
function tracked(ctx,text,cx,y,px,font,fill,spacing=px*.18,glow=null,blur=0,weight=700){ctx.save();ctx.font=`${weight} ${px}px ${font}`;ctx.textBaseline='middle';ctx.textAlign='left';const chars=[...text],ws=chars.map(c=>ctx.measureText(c).width);const total=ws.reduce((a,b)=>a+b,0)+spacing*Math.max(0,chars.length-1);let x=cx-total/2;if(glow){ctx.shadowColor=glow;ctx.shadowBlur=blur||px*.45;}ctx.fillStyle=fill;chars.forEach((c,i)=>{ctx.fillText(c,x,y);x+=ws[i]+spacing;});ctx.restore();return total;}
function fitPx(ctx,text,fontFn,maxW,start,min=24,weight=900){let px=start;ctx.save();while(px>min){ctx.font=fontFn(px);if(ctx.measureText(text).width<=maxW)break;px-=2;}ctx.restore();return px;}
function fitTracked(ctx,text,font,weight,maxW,start,spacing=.16,min=16){let px=start;ctx.save();while(px>min){ctx.font=`${weight} ${px}px ${font}`;const w=[...text].reduce((a,ch)=>a+ctx.measureText(ch).width,0)+px*spacing*Math.max(0,[...text].length-1);if(w<=maxW)break;px-=2;}ctx.restore();return px;}
function fitChrome(ctx,text,font,weight,maxW,start,min=40,track=.02){let px=start;ctx.save();while(px>min){ctx.font=`${weight} ${px}px ${font}`;const w=[...text].reduce((a,ch)=>a+ctx.measureText(ch).width+px*track,0);if(w<=maxW)break;px-=2;}ctx.restore();return px;}
function fitText(ctx,text,fontFn,maxW,start,min=16,extra=0){let px=start;ctx.save();while(px>min){ctx.font=fontFn(px);if(ctx.measureText(text).width+px*extra<=maxW)break;px-=2;}ctx.restore();return px;}
function fitBrush(ctx,text,maxW,start,min=18,opt={}){const st=opt.stretch??1.06,sk=Math.abs(opt.skew??.12);let px=start;ctx.save();while(px>min){ctx.font=`italic 700 ${px}px ${BRUSH}`;const w=ctx.measureText(text).width*st+px*sk*.6;if(w<=maxW)break;px-=2;}ctx.restore();return px;}
function neon(ctx,text,cx,cy,px,font,color,opt={}){
  const {skew=0,core='#fff8ef',fill=false,glow=px*.42,weight=800,stroke=0,stretch=1,rot=0,fontExtra='',power=1}=opt;
  ctx.save();ctx.translate(cx,cy);if(rot)ctx.rotate(rot);ctx.transform(stretch,0,skew,1,0,0);
  ctx.font=`${fontExtra}${weight} ${px}px ${font}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineCap='round';
  if(fill){
    ctx.shadowColor=color;ctx.shadowBlur=glow*(.3+.7*power);ctx.globalAlpha=power;ctx.fillStyle=color;ctx.fillText(text,0,0);ctx.fillText(text,0,0);
    ctx.shadowBlur=glow*.35*(.3+.7*power);ctx.fillText(text,0,0);
    ctx.shadowBlur=0;ctx.globalAlpha=.8*power;ctx.fillStyle=core;ctx.font=`${fontExtra}${weight} ${px*.965}px ${font}`;ctx.fillText(text,0,0);
  }else{
    const lw=stroke||px*.055;
    for(const [w,a,b] of [[lw*3.4,.32,glow*1.7],[lw*1.8,.9,glow],[lw,.8,glow*.3]]){ctx.globalAlpha=a*power;ctx.shadowColor=color;ctx.shadowBlur=b*(.25+.75*power);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.strokeText(text,0,0);}
    ctx.globalAlpha=Math.min(1,power*1.05);ctx.shadowBlur=glow*.3*(.25+.75*power);ctx.lineWidth=lw*.5;ctx.strokeStyle=core;ctx.strokeText(text,0,0);
  }
  ctx.restore();
}
function chrome(ctx,text,cx,cy,px,font,stops,opt={}){
  const {weight=900,outline='#160d33',extrude='#241452',depth=Math.max(3,px*.06),track=px*.01,glow=null,glowBlur=px*.35,skew=0,slash=true}=opt;
  ctx.save();ctx.translate(cx,cy);if(skew)ctx.transform(1,0,skew,1,0,0);
  ctx.font=`${weight} ${px}px ${font}`;
  const chars=[...text],ws=chars.map(c=>ctx.measureText(c).width+track),total=ws.reduce((a,b)=>a+b,0)-track;
  let x=-total/2;const baseY=px*.36,step=Math.max(2,px*.028);
  for(let d=depth;d>=step;d-=step){let lx=x;ctx.fillStyle=extrude;ctx.globalAlpha=1;chars.forEach((ch,i)=>{ctx.fillText(ch,lx+d*.3,baseY+d*.62);lx+=ws[i];});}
  chars.forEach((ch,i)=>{
    const w=ws[i],pad=Math.ceil(px*.24),cw=Math.max(8,Math.ceil(w+pad*2)),chh=Math.ceil(px*1.6);
    const c=canvas(cw,chh),g=c.getContext('2d'),bx=pad,by=Math.round(px*1.14);
    g.font=`${weight} ${px}px ${font}`;g.textBaseline='alphabetic';g.textAlign='left';g.lineJoin='round';
    g.lineWidth=Math.max(2,px*.05);g.strokeStyle=outline;g.strokeText(ch,bx,by);
    const gr=g.createLinearGradient(0,by-px*.82,0,by+px*.22);for(const [o,col] of stops)gr.addColorStop(o,col);
    g.fillStyle=gr;g.fillText(ch,bx,by);
    g.globalCompositeOperation='source-atop';
    const hb=g.createLinearGradient(0,by-px*.7,0,by+px*.12);
    hb.addColorStop(0,'rgba(255,255,255,0)');hb.addColorStop(.26,'rgba(255,255,255,.85)');hb.addColorStop(.38,'rgba(255,255,255,0)');hb.addColorStop(.6,'rgba(10,8,40,.30)');hb.addColorStop(.74,'rgba(255,255,255,.28)');hb.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=hb;g.fillRect(0,0,cw,chh);
    if(slash){g.fillStyle='rgba(255,255,255,.34)';g.beginPath();g.moveTo(bx+w*.40,by-px*.92);g.lineTo(bx+w*.60,by-px*.92);g.lineTo(bx+w*.16,by+px*.26);g.lineTo(bx-w*.04,by+px*.26);g.closePath();g.fill();}
    ctx.save();if(glow){ctx.shadowColor=glow;ctx.shadowBlur=glowBlur;}
    ctx.drawImage(c,Math.round(x-pad),Math.round(baseY-by));
    if(glow){ctx.shadowBlur=glowBlur*.4;ctx.globalAlpha=.5;ctx.drawImage(c,Math.round(x-pad),Math.round(baseY-by));}
    ctx.restore();x+=w;
  });
  ctx.restore();return total;
}
function brush(ctx,text,cx,cy,px,color,opt={}){
  const {glow='#ff2f9d',rot=-.07,skew=-.12,stretch=1.06,seed=7,weight=700}=opt;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.transform(stretch,0,skew,1,0,0);
  ctx.font=`italic ${weight} ${px}px ${BRUSH}`;const tw=ctx.measureText(text).width,pad=Math.ceil(px*.4),cw=Math.ceil(tw+pad*2),chh=Math.ceil(px*1.7);
  const c=canvas(cw,chh),g=c.getContext('2d');
  g.font=`italic ${weight} ${px}px ${BRUSH}`;g.textBaseline='alphabetic';g.textAlign='left';g.fillStyle='#fff';g.fillText(text,pad,Math.round(px*1.18));
  const r=rng(seed);g.globalCompositeOperation='destination-out';
  for(let i=0;i<40;i++){const ex=r()*cw;g.globalAlpha=.45+.4*r();g.fillRect(ex,0,1+r()*5,3+r()*9);g.fillRect(r()*cw,chh-(3+r()*10),1+r()*5,3+r()*8);}
  for(let i=0;i<10;i++){g.globalAlpha=.10+.12*r();g.fillRect(r()*cw,0,1+r()*2,chh);}
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  const tint=canvas(cw,chh),tg=tint.getContext('2d');tg.drawImage(c,0,0);tg.globalCompositeOperation='source-in';tg.fillStyle=color;tg.fillRect(0,0,cw,chh);
  const dx=-(pad+tw/2),dy=-Math.round(px*1.18);
  ctx.shadowColor=glow;ctx.shadowBlur=px*.32;ctx.drawImage(tint,dx,dy);ctx.drawImage(tint,dx,dy);
  ctx.shadowBlur=px*.12;ctx.globalAlpha=.9;ctx.drawImage(tint,dx,dy);
  ctx.shadowBlur=0;ctx.globalAlpha=.55;const hi=canvas(cw,chh),hg=hi.getContext('2d');hg.drawImage(tint,0,0);hg.globalCompositeOperation='source-in';hg.fillStyle='#fff';hg.fillRect(0,0,cw,chh);ctx.drawImage(hi,dx,dy-Math.max(1,px*.018));
  ctx.restore();return tw;
}
function interlaced(ctx,text,cx,cy,px,font,fill,opt={}){
  const {glow='#bfd4ff',stripe=8,weight=900,track=px*.02,alpha=.9}=opt;
  ctx.save();ctx.font=`${weight} ${px}px ${font}`;
  const chars=[...text],ws=chars.map(c=>ctx.measureText(c).width+track),total=ws.reduce((a,b)=>a+b,0)-track;
  const pad=px*.2,cw=Math.ceil(total+pad*2),chh=Math.ceil(px*1.5);
  const c=canvas(cw,chh),g=c.getContext('2d');
  g.font=`${weight} ${px}px ${font}`;g.textBaseline='middle';g.textAlign='left';g.fillStyle=fill;
  let x=pad;chars.forEach((ch,i)=>{g.fillText(ch,x,chh*.52);x+=ws[i];});
  g.globalCompositeOperation='destination-out';
  for(let sx=2;sx<cw;sx+=stripe)g.fillRect(sx,0,Math.max(1,Math.round(stripe*.42)),chh);
  g.globalAlpha=.28;for(let y=0;y<chh;y+=16)g.fillRect(0,y,cw,1.2);
  ctx.shadowColor=glow;ctx.shadowBlur=px*.22;ctx.globalAlpha=alpha;ctx.drawImage(c,cx-total/2-pad,cy-chh*.52);
  ctx.shadowBlur=px*.08;ctx.globalAlpha=.6;ctx.drawImage(c,cx-total/2-pad,cy-chh*.52);
  ctx.restore();return total;
}
function serifItalic(ctx,text,cx,cy,px,stops,opt={}){
  const {glow='#bff4ff',outline='#0c2f6e',skew=-.16,rot=-.03,weight=700}=opt;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.transform(1,0,skew,1,0,0);ctx.font=`italic ${weight} ${px}px ${SERIF}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.fillStyle='rgba(4,26,78,.35)';ctx.fillText(text,px*.035,px*.08);
  ctx.shadowColor=glow;ctx.shadowBlur=px*.22;ctx.lineWidth=Math.max(3,px*.05);ctx.strokeStyle=outline;ctx.strokeText(text,0,0);
  ctx.shadowBlur=0;const g=ctx.createLinearGradient(0,-px*.6,0,px*.5);for(const [o,c] of stops)g.addColorStop(o,c);ctx.fillStyle=g;ctx.fillText(text,0,0);
  ctx.globalAlpha=.35;ctx.fillStyle='#ffffff';ctx.save();ctx.beginPath();ctx.rect(-px*3,-px*.62,px*6,px*.24);ctx.clip();ctx.fillText(text,0,0);ctx.restore();
  ctx.restore();
}
function waveText(ctx,text,cx,cy,px,fill,outline,glow){
  ctx.save();ctx.font=`900 ${px}px ${ROUND}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const chars=[...text],ws=chars.map(ch=>ctx.measureText(ch).width+px*.02),total=ws.reduce((a,b)=>a+b,0)-px*.02;
  let x=cx-total/2;
  chars.forEach((ch,i)=>{const w=ws[i],cxx=x+w/2,dy=Math.sin(i*1.25+.4)*px*.11,rot=Math.sin(i*.9)*.07;ctx.save();ctx.translate(cxx,cy+dy);ctx.rotate(rot);
    ctx.strokeStyle=outline;ctx.lineWidth=px*.2;ctx.strokeText(ch,0,0);ctx.strokeStyle='#c9efff';ctx.lineWidth=px*.075;ctx.strokeText(ch,0,0);
    const g=ctx.createLinearGradient(0,-px*.55,0,px*.55);g.addColorStop(0,'#9fe6ff');g.addColorStop(.45,fill);g.addColorStop(1,'#1a35d0');ctx.fillStyle=g;ctx.fillText(ch,0,0);
    ctx.globalAlpha=.28;ctx.shadowColor=glow;ctx.shadowBlur=px*.3;ctx.fillText(ch,0,0);ctx.restore();x+=w;});
  ctx.restore();
}
function sunSprite(r,top,mid,bottom,stripes=true){
  const d=Math.ceil(r*2.4),c=canvas(d,d),g=c.getContext('2d'),cx=d/2,cy=d/2;
  const gr=g.createRadialGradient(cx,cy-r*.15,r*.08,cx,cy,r);gr.addColorStop(0,top);gr.addColorStop(.55,mid);gr.addColorStop(1,bottom);
  g.fillStyle=gr;g.beginPath();g.arc(cx,cy,r,0,TAU);g.fill();
  if(stripes){g.globalCompositeOperation='destination-out';const start=cy+r*.1;for(let i=0;i<7;i++){g.fillRect(0,start+i*r*.13,d,r*(.02+i*.01));}}
  return c;
}
function drawSun(ctx,cx,cy,r,colors,stripes=true,glow=null){
  if(glow)bloom(ctx,cx,cy,r*1.6,glow,.6);
  const s=sunSprite(r,colors[0],colors[1],colors[2],stripes);ctx.drawImage(s,cx-r*1.2,cy-r*1.2);
}
function crescent(ctx,x,y,r,color,glow){ctx.save();ctx.fillStyle=color;ctx.shadowColor=glow||color;ctx.shadowBlur=r*.5;ctx.beginPath();ctx.arc(x,y,r,Math.PI*.25,Math.PI*1.75,false);ctx.arc(x+r*.42,y-r*.12,r*.92,Math.PI*1.62,Math.PI*.38,true);ctx.closePath();ctx.fill();ctx.restore();}
function mountains(ctx,W,H,baseY,color,seed,amp){const r=rng(seed);ctx.save();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,baseY+amp);let x=0;while(x<W){const step=W*(.06+.07*r()),peak=baseY-amp*(.35+.65*r());ctx.lineTo(x+step*.5,peak);ctx.lineTo(x+step,baseY-amp*.12*r());x+=step;}ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();ctx.restore();}
function palm(ctx,x,y,h,lean,color){ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineCap='round';ctx.lineWidth=h*.045;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+lean*h*.15,y-h*.55,x+lean*h*.5,y-h);ctx.stroke();const tx=x+lean*h*.5,ty=y-h;for(let i=0;i<7;i++){const a=-Math.PI*.95+i*(Math.PI*.9/6)+lean*.1,ex=tx+Math.cos(a)*h*.42,ey=ty+Math.sin(a)*h*.3+h*.12;ctx.lineWidth=h*.034;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+Math.cos(a)*h*.2,ty+Math.sin(a)*h*.2-h*.08,ex,ey);ctx.stroke();}ctx.restore();}
function retroGrid(ctx,W,H,y1,horizon,c1,c2){ctx.save();ctx.lineWidth=1.6;for(let i=0;i<=20;i++){const xb=(i/20)*W*1.6-W*.3,g=ctx.createLinearGradient(0,horizon,0,H);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.strokeStyle=g;ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(W*.5+(xb-W*.5)*.05,horizon);ctx.lineTo(xb,H);ctx.stroke();}for(let i=1;i<=9;i++){const t=i/9,y=horizon+Math.min(H,y1)-horizon;const yy=horizon+(y-horizon)*t*t;ctx.strokeStyle=c2;ctx.globalAlpha=.35+.4*t;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(W,yy);ctx.stroke();}ctx.restore();}
function triFrame(ctx,cx,cy,rx,ry,c1,c2){ctx.save();ctx.lineJoin='round';const pts=[[cx-rx*.55,cy-ry*.55],[cx+rx*.95,cy-ry*.72],[cx+rx*.2,cy+ry*.78]];for(const [col,off,lw,blur] of [[c1,0,7,22],[c2,16,6,20]]){ctx.strokeStyle=col;ctx.shadowColor=col;ctx.shadowBlur=blur;ctx.globalAlpha=.95;ctx.lineWidth=lw;ctx.beginPath();pts.forEach(([x,y],i)=>{const xx=x+off,yy=y+off*.6;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);});ctx.closePath();ctx.stroke();}ctx.restore();}
function orb(ctx,x,y,r,c1='#ffffff',c2='#9fe6ff',c3='#3f58c8'){
  ctx.save();bloom(ctx,x,y,r*3.4,'rgba(170,230,255,.45)',.9);
  const g=ctx.createRadialGradient(x-r*.32,y-r*.34,r*.08,x,y,r);g.addColorStop(0,c1);g.addColorStop(.42,c2);g.addColorStop(.82,c3);g.addColorStop(1,'#1a2270');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,255,255,.8)';ctx.beginPath();ctx.arc(x-r*.3,y-r*.34,r*.16,0,TAU);ctx.fill();ctx.restore();
}
function poolWater(ctx,W,H,seed){
  bg(ctx,W,H,[[0,'#2a63c8'],[.45,'#4f92e8'],[1,'#8ad8f6']]);
  const r=rng(seed);ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<24;i++){ctx.strokeStyle=`rgba(220,248,255,${.10+.16*r()})`;ctx.lineWidth=3+r()*7;ctx.beginPath();const y=r()*H;for(let x=-20;x<=W+20;x+=40){const yy=y+Math.sin(x*.017+i*1.7)*H*.05+Math.cos(x*.008+i)*H*.024;x===-20?ctx.moveTo(x,yy):ctx.lineTo(x,yy);}ctx.stroke();}
  for(let i=0;i<36;i++){const x=r()*W,y=r()*H,rr=8+r()*36;ctx.strokeStyle=`rgba(235,252,255,${.12+.2*r()})`;ctx.lineWidth=2+r()*3;ctx.beginPath();ctx.ellipse(x,y,rr*1.8,rr*.5,r()*3,0,TAU);ctx.stroke();}
  ctx.restore();
  for(let i=0;i<24;i++){star4(ctx,r()*W,r()*H,2+r()*5,'rgba(255,255,255,.85)');}
}
function angelfig(ctx,cx,cy,s){
  ctx.save();ctx.translate(cx,cy);bloom(ctx,0,-s*.15,s*1.25,'rgba(120,180,255,.5)',.6);
  for(const side of [-1,1]){ctx.save();ctx.scale(side,1);
    const g=ctx.createLinearGradient(0,-s*.9,s*.8,s*.1);g.addColorStop(0,'rgba(226,244,255,.95)');g.addColorStop(.5,'rgba(136,182,246,.88)');g.addColorStop(1,'rgba(58,94,184,.6)');
    ctx.fillStyle=g;ctx.shadowColor='#9fd2ff';ctx.shadowBlur=s*.16;
    ctx.beginPath();ctx.moveTo(s*.08,-s*.5);ctx.bezierCurveTo(s*.28,-s*.86,s*.56,-s*1.12,s*.78,-s*1.18);ctx.bezierCurveTo(s*.88,-s*.95,s*.74,-s*.78,s*.80,-s*.62);ctx.bezierCurveTo(s*.66,-s*.68,s*.62,-s*.52,s*.68,-s*.40);ctx.bezierCurveTo(s*.54,-s*.46,s*.50,-s*.30,s*.55,-s*.18);ctx.bezierCurveTo(s*.40,-s*.24,s*.34,-s*.10,s*.34,.02);ctx.bezierCurveTo(s*.24,-s*.12,s*.16,-s*.26,s*.08,-s*.5);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;ctx.strokeStyle='rgba(235,248,255,.55)';ctx.lineWidth=Math.max(1,s*.012);for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(s*(.15+k*.03),-s*(.55+k*.02));ctx.quadraticCurveTo(s*(.45+k*.04),-s*(.82-k*.16),s*(.62+k*.04),-s*(.84-k*.17));ctx.stroke();}
    ctx.restore();}
  ctx.save();ctx.strokeStyle='#d8f2ff';ctx.shadowColor='#9ed8ff';ctx.shadowBlur=s*.14;ctx.lineWidth=s*.028;ctx.beginPath();ctx.ellipse(0,-s*.86,s*.19,s*.055,0,0,TAU);ctx.stroke();ctx.restore();
  const bgr=ctx.createLinearGradient(0,-s*.8,0,s*.62);bgr.addColorStop(0,'#eef9ff');bgr.addColorStop(.35,'#b6d7fb');bgr.addColorStop(.75,'#6f9be8');bgr.addColorStop(1,'#3457ad');
  ctx.fillStyle=bgr;ctx.shadowColor='rgba(140,200,255,.8)';ctx.shadowBlur=s*.10;
  ctx.beginPath();ctx.moveTo(-s*.11,-s*.66);ctx.quadraticCurveTo(-s*.22,-s*.56,-s*.20,-s*.30);ctx.quadraticCurveTo(-s*.30,0,-s*.30,s*.48);ctx.quadraticCurveTo(-s*.16,s*.62,-s*.02,s*.50);ctx.quadraticCurveTo(s*.10,s*.64,s*.26,s*.50);ctx.quadraticCurveTo(s*.26,s*.10,s*.19,-s*.28);ctx.quadraticCurveTo(s*.24,-s*.56,s*.11,-s*.66);ctx.closePath();ctx.fill();
  ctx.shadowBlur=s*.06;ctx.fillStyle='#e9f5ff';ctx.beginPath();ctx.arc(0,-s*.74,s*.082,0,TAU);ctx.fill();
  ctx.shadowBlur=0;ctx.strokeStyle='rgba(28,62,136,.45)';ctx.lineWidth=Math.max(1,s*.014);for(const dx of [-.12,0,.12]){ctx.beginPath();ctx.moveTo(dx*s*.7,-s*.48);ctx.quadraticCurveTo(dx*s*1.25,-s*.05,dx*s*1.05,s*.44);ctx.stroke();}
  ctx.strokeStyle='#cfe6ff';ctx.lineWidth=s*.05;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-s*.13,-s*.52);ctx.quadraticCurveTo(-s*.34,-s*.40,-s*.30,-s*.18);ctx.stroke();ctx.beginPath();ctx.moveTo(s*.13,-s*.52);ctx.quadraticCurveTo(s*.30,-s*.34,s*.26,-s*.10);ctx.stroke();
  bloom(ctx,-s*.30,-s*.14,s*.14,'rgba(220,245,255,.95)',.9);star4(ctx,-s*.30,-s*.14,s*.075,'#f4fcff');
  ctx.restore();
}
function petal(ctx,len,wid,ca,cb,alpha){ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-wid,-len*.35,-wid*.75,-len*.82,0,-len);ctx.bezierCurveTo(wid*.75,-len*.82,wid,-len*.35,0,0);ctx.closePath();const g=ctx.createLinearGradient(0,0,0,-len);g.addColorStop(0,ca);g.addColorStop(.55,cb);g.addColorStop(1,'#fff7ff');ctx.fillStyle=g;ctx.globalAlpha=alpha;ctx.shadowColor='#ff9be0';ctx.shadowBlur=len*.14;ctx.fill();}
function lotus(ctx,cx,cy,s,pal){
  ctx.save();ctx.translate(cx,cy);
  const rings=pal==='white'?[[9,s*1.05,-.16,'#c9ecff','#f2fbff',.62],[7,s*.82,0,'#e2f5ff','#ffffff',.76],[5,s*.58,.05,'#f4fdff','#ffffff',.9]]:[[9,s*1.05,-.16,'#b79bff','#f6c6e8',.62],[7,s*.82,0,'#e7b4ff','#ffd0e4',.76],[5,s*.58,.05,'#ffd0e6','#fff4ff',.9]];
  for(const [n,len,rot,ca,cb,al] of rings)for(let i=0;i<n;i++){const a=rot+(i-(n-1)/2)*(Math.PI*1.18/(n-1));ctx.save();ctx.rotate(a);petal(ctx,len,s*.22,ca,cb,al);ctx.restore();}
  ctx.restore();
}
function dolphin(ctx,x,y,s,color,flip=1,glow=null){
  ctx.save();ctx.translate(x,y);ctx.scale(flip*s,s);ctx.fillStyle=color;if(glow){ctx.shadowColor=glow;ctx.shadowBlur=.35;}
  ctx.beginPath();ctx.moveTo(-1.0,.05);ctx.quadraticCurveTo(-.75,-.28,-.15,-.34);ctx.quadraticCurveTo(.18,-.36,.34,-.52);ctx.quadraticCurveTo(.42,-.94,.58,-.52);ctx.quadraticCurveTo(.72,-.34,.88,-.18);ctx.quadraticCurveTo(1.05,-.40,1.26,-.48);ctx.quadraticCurveTo(1.10,-.14,1.22,.04);ctx.quadraticCurveTo(1.00,.06,.84,.14);ctx.quadraticCurveTo(.52,.32,.05,.28);ctx.quadraticCurveTo(-.32,.24,-.52,.16);ctx.quadraticCurveTo(-.58,.34,-.36,.50);ctx.quadraticCurveTo(-.72,.40,-.86,.18);ctx.quadraticCurveTo(-.95,.12,-1.0,.05);ctx.closePath();ctx.fill();ctx.restore();
}
function slushCup(ctx,cx,cy,s,opt={}){
  const {straw='#ff5bbd',rim='#eaf7ff',body1='#c9f4ff',body2='#5b5de2',body3='#7f3fd6',dome1='#bff8ff',dome2='#8d6bf0'}=opt;
  ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);
  ctx.save();ctx.rotate(.22);ctx.fillStyle=straw;ctx.shadowColor=straw;ctx.shadowBlur=.25;rr(ctx,-.06,-1.72,.13,1.3,.05);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='rgba(255,255,255,.55)';rr(ctx,-.03,-1.7,.03,1.22,.02);ctx.fill();ctx.restore();
  const dg=ctx.createLinearGradient(0,-1.08,0,-.25);dg.addColorStop(0,dome1);dg.addColorStop(1,dome2);ctx.fillStyle=dg;ctx.shadowColor='#9ae8ff';ctx.shadowBlur=.22;
  ctx.beginPath();ctx.moveTo(-.82,-.42);ctx.bezierCurveTo(-.95,-1.12,-.45,-1.38,-.12,-1.30);ctx.bezierCurveTo(.12,-1.5,.62,-1.36,.68,-1.02);ctx.bezierCurveTo(.92,-.92,.95,-.6,.82,-.42);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
  [[-.5,-.75,.16,'rgba(255,255,255,.5)'],[.18,-.95,.2,'rgba(255,255,255,.45)'],[.45,-.63,.13,'rgba(255,255,255,.35)'],[-.18,-.56,.1,'#fff'],[.05,-.5,.08,'#fff']].forEach(([x,y,r,c])=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();});
  ctx.fillStyle=rim;ctx.beginPath();ctx.ellipse(0,-.42,.86,.14,0,0,TAU);ctx.fill();
  const bgr=ctx.createLinearGradient(-.8,0,.8,0);bgr.addColorStop(0,'rgba(255,255,255,.85)');bgr.addColorStop(.18,body1);bgr.addColorStop(.55,body2);bgr.addColorStop(1,body3);
  ctx.fillStyle=bgr;ctx.beginPath();ctx.moveTo(-.86,-.42);ctx.lineTo(.86,-.42);ctx.lineTo(.64,1.06);ctx.quadraticCurveTo(0,1.2,-.64,1.06);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=.06;ctx.beginPath();ctx.ellipse(0,-.42,.86,.14,0,Math.PI*.05,Math.PI*.95,true);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.38)';rr(ctx,-.66,-.18,.14,.86,.07);ctx.fill();ctx.fillStyle='rgba(255,255,255,.22)';rr(ctx,-.42,.02,.06,.7,.03);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.55)';[[.32,.1,.035],[.5,.38,.028],[.2,.55,.03],[.42,.78,.025]].forEach(([x,y,r])=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();});
  ctx.restore();
}
// Hand-drawn katakana for "スラッシュウェイブ" (slushwave). No CJK font needed.
const KANA={
  'ス':[['M',.14,.24,'L',.86,.20],['M',.62,.22,'Q',.58,.62,.22,.84],['M',.36,.50,'Q',.60,.70,.86,.82]],
  'ラ':[['M',.20,.18,'L',.80,.18],['M',.16,.42,'L',.84,.40],['M',.80,.42,'Q',.80,.72,.28,.88]],
  'ッ':[['M',.24,.34,'L',.32,.52],['M',.44,.30,'L',.52,.48],['M',.74,.28,'Q',.68,.66,.24,.86]],
  'シ':[['M',.22,.22,'L',.32,.36],['M',.20,.46,'L',.30,.60],['M',.82,.20,'Q',.70,.62,.24,.84]],
  'ュ':[['M',.24,.46,'L',.80,.46],['M',.66,.48,'L',.66,.82],['M',.22,.84,'L',.84,.84]],
  'ウ':[['M',.50,.10,'L',.50,.26],['M',.18,.28,'L',.84,.28],['M',.82,.30,'Q',.74,.60,.30,.62],['M',.30,.62,'Q',.22,.76,.18,.88]],
  'ェ':[['M',.24,.50,'L',.76,.50],['M',.50,.50,'L',.50,.84],['M',.16,.84,'L',.84,.84]],
  'イ':[['M',.76,.12,'Q',.50,.38,.22,.52],['M',.52,.34,'L',.52,.90]],
  'ブ':[['M',.18,.24,'L',.80,.24],['M',.80,.24,'Q',.72,.62,.26,.84],['M',.64,.08,'L',.70,.18],['M',.82,.10,'L',.88,.20]]
};
function kana(ctx,text,cx,cy,size,color,spacing=.08,opt={}){
  // opt: sx (horizontal squash), weight, glow, alpha, outline/outlineW (dark
  // halo for bright backgrounds). Returns the row width.
  const {sx=1,weight=.09,glow=.3,alpha=.95,outline=null,outlineW=.05}=opt;
  const chars=[...text],adv=size*.9*sx,sp=size*spacing*sx,total=chars.length*adv+(chars.length-1)*sp;
  const drawGlyph=(gl)=>{for(const s of gl){ctx.beginPath();ctx.moveTo(s[1],s[2]);if(s[3]==='L')ctx.lineTo(s[4],s[5]);else ctx.quadraticCurveTo(s[4],s[5],s[6],s[7]);ctx.stroke();}};
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=alpha;
  let x=cx-total/2+adv/2;
  for(const ch of chars){
    const gl=KANA[ch];
    if(gl){ctx.save();ctx.translate(x-adv/2,cy-size/2);ctx.scale(size*sx,size);
      if(outline){ctx.strokeStyle=outline;ctx.lineWidth=weight+outlineW;ctx.shadowBlur=0;ctx.shadowColor='rgba(0,0,0,0)';drawGlyph(gl);}
      ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=size*glow;ctx.lineWidth=weight;drawGlyph(gl);ctx.restore();}
    x+=adv+sp;
  }
  ctx.restore();return total;
}
function kanaFit(ctx,text,cx,cy,maxW,size,color,spacing=.2,opt={}){
  // big katakana row that fills maxW with equal spacing and equal margins
  const n=[...text].length,coef=n*.9+(n-1)*spacing,sx=Math.max(.35,Math.min(1.25,maxW/(size*coef)));
  return kana(ctx,text,cx,cy,size,color,spacing,Object.assign({sx},opt));
}
function tuner(ctx,x,y,w,h,opt={}){
  const {panel='#0d1030',line='#ffe6c8',accent='#ff4fb4',needle=88.8,min=87.5,max=108,numbers=[88,92,96,100,104,108]}=opt;
  ctx.save();rr(ctx,x,y,w,h,10);ctx.fillStyle=panel;ctx.fill();ctx.strokeStyle='rgba(255,230,200,.6)';ctx.lineWidth=2;ctx.stroke();
  const tx=x+w*.06,tw=w*.88,ty=y+h*.5;
  ctx.strokeStyle=line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(tx,ty+10);ctx.lineTo(tx+tw,ty+10);ctx.stroke();
  for(let f=min;f<=max+.001;f+=.5){const t=(f-min)/(max-min),xx=tx+tw*t,major=Math.abs(f-Math.round(f))<.01;ctx.globalAlpha=major?.95:.55;ctx.beginPath();ctx.moveTo(xx,ty+10);ctx.lineTo(xx,ty+10+(major?9:5));ctx.stroke();}
  ctx.globalAlpha=1;ctx.font=`700 ${Math.round(h*.2)}px ${MONO}`;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle=line;
  for(const n of numbers){const t=(n-min)/(max-min);ctx.fillText(String(n),tx+tw*t,ty+24);}
  const nt=(needle-min)/(max-min),nx=tx+tw*nt;
  ctx.fillStyle=accent;ctx.shadowColor=accent;ctx.shadowBlur=14;ctx.fillRect(nx-2.5,ty-2,5,h*.72);ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(nx,ty+24,4,0,TAU);ctx.fill();
  ctx.restore();
}
// ---------- Riviera ----------
// The roof board's yellow "Motel" neon sputters for about a second every so
// often, then comes back fully lit. Times are in seconds; still holds it on.
const MOTEL_STEPS=[[.09,.4],[.09,1],[.08,.16],[.1,.9],[.08,.25],[.14,.1],[.09,.85],[.08,.3],[.11,.95],[.08,.18],[.16,1]];
const MOTEL_FLICKER=(()=>{
  const lengths=[5.6,6.9,6.1,7.8,6.4,8.3,5.9,7.2],burst=MOTEL_STEPS.reduce((a,[d])=>a+d,0),cycles=[];
  let start=0;
  lengths.forEach((len,i)=>{const at=start+len-burst-(.7+((i*.61)%1.5));cycles.push({start,end:start+len,b0:at,b1:at+burst});start+=len;});
  return {total:start,cycles};
})();
function motelPower(t,still){
  if(still)return 1;
  const x=((t%MOTEL_FLICKER.total)+MOTEL_FLICKER.total)%MOTEL_FLICKER.total;
  for(const c of MOTEL_FLICKER.cycles){
    if(x<c.b0||x>=c.b1)continue;
    let u=x-c.b0;
    for(const [d,p] of MOTEL_STEPS){if(u<d)return p;u-=d;}
    return 1;
  }
  return 1;
}
def('motel-nacre-retrowave',1024,512,(c,W,H,t,still)=>{
  bg(c,W,H,[[0,'#0b0322'],[.45,'#2a0a52'],[.72,'#7b1a7e'],[.86,'#c3306f'],[1,'#1c0736']]);
  stars(c,W,H,90,5);
  bloom(c,W*.5,H*.52,H*.52,'rgba(255,80,190,.32)',.8);
  triFrame(c,W*.5,H*.27,W*.4,H*.36,'#ff5bd0','#ffb347');
  drawSun(c,W*.5,H*.44,H*.26,['#fff28a','#ff9b54','#ff3f8e'],true,'rgba(255,120,190,.5)');
  mountains(c,W,H,H*.77,'#1c0838',12,H*.12);
  retroGrid(c,W,H,H*.98,H*.67,'#ff4fd8','#7a3dff');
  palm(c,W*.055,H*.95,H*.44,.42,'#150630');palm(c,W*.945,H*.95,H*.44,-.42,'#150630');
  tracked(c,'HIGHWAY 88  ·  VACANCY  ·  OPEN ALL NIGHT',W*.5,H*.075,24,SANS,'#ffe6f6',7,'#ff4fd8',10);
  neon(c,'Motel',W*.33,H*.44,132,BRUSH,'#ffb52e',{skew:-.12,rot:-.06,glow:38,core:'#fff6c8',fontExtra:'italic ',power:motelPower(t||0,!!still)});
  chrome(c,'NACRE',W*.50,H*.665,188,SANS,[[0,'#fff0f6'],[.18,'#ff9ad6'],[.36,'#c42bd1'],[.5,'#ffd1ee'],[.56,'#5a168f'],[.70,'#ff66c4'],[.86,'#ffd08a'],[1,'#fff3fb']],{extrude:'#3b0c6e',outline:'#180633',glow:'#ff4fd8',glowBlur:34,track:6});
  neonBar(c,W*.5,H*.835,W*.52,6,'#62f4ff');
  tracked(c,'MOTEL NACRE  ·  LIDO BEACH ROAD',W*.5,H*.895,23,SERIF,'#d9faff',5,'#37dfff',8);
  frameBorder(c,W,H,'#ff6ad5',10);
});
// Shared Motel Nacre VACANCY pylon painter: the forecourt board, and (ahead) the
// Signalwave corner board with "1 MILE AHEAD" in the empty sky at the top.
function nacrePylonArt(c,W,H,ahead){
  bg(c,W,H,[[0,'#0b0322'],[.45,'#2a0a52'],[.75,'#7b1a7e'],[1,'#1c0736']]);
  stars(c,W,H,60,6);
  bloom(c,W*.5,H*.42,W*.6,'rgba(255,100,200,.35)',.8);
  drawSun(c,W*.5,H*.38,W*.32,['#fff28a','#ff9b54','#ff3f8e'],true,'rgba(255,120,190,.5)');
  mountains(c,W,H,H*.7,'#1c0838',13,H*.08);
  c.save();rr(c,22,22,W-44,H-44,22);c.strokeStyle='#ff5bd0';c.shadowColor='#ff5bd0';c.shadowBlur=22;c.lineWidth=8;c.stroke();c.strokeStyle='#ffe2f8';c.shadowBlur=0;c.lineWidth=2;c.stroke();c.restore();
  if(ahead){
    rr(c,W*.09,H*.06,W*.82,H*.084,20);c.fillStyle='#12082c';c.fill();c.save();c.strokeStyle='#ffb347';c.shadowColor='#ffb347';c.shadowBlur=14;c.lineWidth=4;c.stroke();c.restore();
    neon(c,'1 MILE AHEAD',W*.5,H*.102,44,SANS,'#ffe14f',{fill:true,glow:22,core:'#fffbe0',weight:900});
  }
  neon(c,'Motel',W*.5,H*.52,108,BRUSH,'#ffb52e',{skew:-.1,rot:-.05,glow:30,core:'#fff6c8',fontExtra:'italic '});
  chrome(c,'NACRE',W*.5,H*.64,118,SANS,[[0,'#fff0f6'],[.2,'#ff9ad6'],[.42,'#c42bd1'],[.52,'#fff'],[.6,'#5a168f'],[.74,'#ff66c4'],[.9,'#ffd08a'],[1,'#fff']],{extrude:'#3b0c6e',outline:'#180633',glow:'#ff4fd8',glowBlur:24,track:4});
  neonBar(c,W*.5,H*.72,W*.62,5,'#62f4ff');
  rr(c,W*.2,H*.78,W*.6,H*.085,18);c.fillStyle='#12082c';c.fill();neon(c,'VACANCY',W*.5,H*.822,48,SANS,'#ff4f9e',{fill:true,glow:20,core:'#fff0fa',weight:900});
  tracked(c,'HIGHWAY 88  ·  LIDO BEACH',W*.5,H*.92,21,SANS,'#d9faff',4,'#37dfff',8);
}
def('motel-nacre-pylon',512,1024,(c,W,H)=>nacrePylonArt(c,W,H,false));
def('motel-nacre-pylon-ahead',512,1024,(c,W,H)=>nacrePylonArt(c,W,H,true));

// Motel Nacre roadside amenity boards (24 Dec 2026): red LED dot-matrix
// lettering on a dark navy enamel panel inside a pink LED tube rim, after the
// Lincoln Motel roadside signs. Each board is a wide strip (128 px tall) that
// hangs under the VACANCY board on the Rooftop deck pylon.
function ledDots(c,W,H,text,opt={}){
  const px=opt.px||70,color=opt.color||'#ff2638',core=opt.core||'#ffe0d2',pitch=opt.pitch||6,track=opt.track??.12;
  const m=canvas(W,H),g=m.getContext('2d');
  g.fillStyle='#000';g.fillRect(0,0,W,H);
  g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='left';
  g.font=`900 ${px}px ${SANS}`;
  const chars=[...text],sp=px*track;
  let tw=-sp;for(const ch of chars)tw+=g.measureText(ch).width+sp;
  let x=(W-tw)/2;const ty=H*.52;
  for(const ch of chars){g.fillText(ch,x,ty);x+=g.measureText(ch).width+sp;}
  const data=g.getImageData(0,0,W,H).data,step=pitch,ox=(W%step)/2+step/2,oy=(H%step)/2+step/2;
  const cols=Math.floor(W/step),rows=Math.floor(H/step),lit=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const cx=Math.round(ox+i*step),cy=Math.round(oy+j*step);
    if(data[(cy*W+cx)*4]>127)lit.push([ox+i*step,oy+j*step]);
  }
  // Dim unlit LED dots across the whole panel (clipped to the panel shape).
  c.save();rr(c,12,12,W-24,H-24,13);c.clip();c.fillStyle='rgba(116,22,42,.42)';
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=ox+i*step,y=oy+j*step;c.beginPath();c.arc(x,y,step*.30,0,TAU);c.fill();}
  c.restore();
  // Lit dots: a wide red halo pass, a bright red pass and a hot core pass.
  c.save();c.fillStyle=color;c.shadowColor=color;
  for(const [blur,rad,alpha] of [[step*2.6,step*.50,.55],[step*1.1,step*.46,.95]]){
    c.globalAlpha=alpha;c.shadowBlur=blur;c.beginPath();
    for(const [x,y] of lit){c.moveTo(x+rad,y);c.arc(x,y,rad,0,TAU);}
    c.fill();
  }
  c.shadowBlur=step*.5;c.globalAlpha=.95;c.fillStyle=core;c.beginPath();
  for(const [x,y] of lit){const rad=step*.22;c.moveTo(x+rad,y);c.arc(x,y,rad,0,TAU);}
  c.fill();c.restore();
  return lit.length;
}
function ledBoard(c,W,H,text){
  bg(c,W,H,[[0,'#050817'],[.5,'#0b1130'],[1,'#040612']]);
  c.save();rr(c,9,9,W-18,H-18,15);c.fillStyle=lin(c,0,9,0,H-9,[[0,'#0a1030'],[.5,'#0d153c']]);c.fill();c.restore();
  // faint unlit row lines of the LED panel
  c.save();c.globalAlpha=.2;c.fillStyle='#000';for(let y=15;y<H-9;y+=6)c.fillRect(12,y,W-24,1);c.restore();
  // fit the lettering to the panel
  let px=Math.round(H*.62);const padX=34;
  c.save();for(;;){c.font=`900 ${px}px ${SANS}`;let tw=0;for(const ch of [...text])tw+=c.measureText(ch).width+px*.12;tw-=px*.12;if(tw<=W-padX*2||px<=30)break;px-=2;}c.restore();
  ledDots(c,W,H,text,{px});
  // pink LED tube rim (soft pink halo, pink tube, pale core)
  c.save();c.lineJoin='round';
  for(const [a,b,k,col] of [[.30,18,11,'#ff4fb8'],[.9,9,5.5,'#ff5fc8'],[1,0,2.4,'#ffe4f8']]){c.globalAlpha=a;c.shadowColor='#ff4fb8';c.shadowBlur=b;c.strokeStyle=col;c.lineWidth=k;rr(c,12,12,W-24,H-24,14);c.stroke();}
  c.restore();
  // small corner bolts
  c.save();for(const [bx,by] of [[22,22],[W-22,22],[22,H-22],[W-22,H-22]]){c.fillStyle='#1c0e38';c.beginPath();c.arc(bx,by,3.6,0,TAU);c.fill();c.fillStyle='#ffb3e2';c.beginPath();c.arc(bx,by,1.6,0,TAU);c.fill();}c.restore();
}
def('motel-nacre-mini-kitchenette',640,128,(c,W,H)=>ledBoard(c,W,H,'KITCHENETTE'));
def('motel-nacre-mini-tv',512,128,(c,W,H)=>ledBoard(c,W,H,'FREE TV'));
def('motel-nacre-mini-ac',768,128,(c,W,H)=>ledBoard(c,W,H,'AIR CONDITIONING'));
def('motel-nacre-side',512,256,(c,W,H)=>{
  bg(c,W,H,[[0,'#160636'],[.6,'#4a1478'],[1,'#a12b82']]);
  stars(c,W,H,40,7);
  drawSun(c,W*.82,H*.42,H*.26,['#fff28a','#ff9b54','#ff3f8e'],true,'rgba(255,120,190,.45)');
  neon(c,'Motel',W*.34,H*.44,70,BRUSH,'#ffb52e',{skew:-.12,rot:-.05,glow:22,core:'#fff6c8',fontExtra:'italic '});
  chrome(c,'NACRE',W*.42,H*.74,72,SANS,[[0,'#fff0f6'],[.25,'#ff9ad6'],[.5,'#fff'],[.58,'#6f2bc0'],[.78,'#ffd08a'],[1,'#fff']],{extrude:'#3b0c6e',outline:'#180633',glow:'#ff4fd8',glowBlur:18,track:2});
  frameBorder(c,W,H,'#ff6ad5',8);
});
// Nacre Riviera gateway board: the same calm live sun cycle, pastel palette,
// reflective chrome marquee (at the same speed) and ground mirror as the Nacre
// Heights gate and the Moon Basin Apartments billboard, with its own title.
def('nacre-riviera-gate',1024,256,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||256,t||0,!!still,'NACRE RIVIERA');});
def('opal-pavilion',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0f0b3e'],[.42,'#39227e'],[.74,'#8a4cb8'],[1,'#2a1560']]);
  stars(c,W,H,100,15);
  bloom(c,W*.3,H*.4,H*.5,'rgba(160,230,255,.35)',.8);bloom(c,W*.7,H*.44,H*.44,'rgba(255,150,230,.32)',.8);
  // opal dome: the pavilion roof. It is a dome on purpose, not an orb cut off: a
  // wide half-ellipse with a flat base at dy + .18 dr, a bright base rim ring, a
  // lighter inner lens and five pastel columns that carry it down to the horizon.
  // Above the crown floats the full gold finial orb of the real pavilion roof.
  const dx=W*.76,dy=H*.46,dr=H*.24,rx=dr*1.15,by=dy+dr*.18;
  const dc=['rgba(255,214,242,.85)','rgba(200,240,255,.85)','rgba(222,204,255,.85)','rgba(255,236,200,.85)'];
  c.save();for(let i=0;i<5;i++){c.shadowColor='#ffb3ea';c.shadowBlur=10;c.fillStyle=dc[i%4];c.fillRect(dx+(i-2)*W*.046-W*.006,by-2,W*.012,H*.62-by+10);}c.restore();
  c.save();c.shadowColor='#ffb3ea';c.shadowBlur=34;
  const dg=c.createRadialGradient(dx-dr*.3,dy-dr*.35,dr*.1,dx,dy,dr);dg.addColorStop(0,'#ffffff');dg.addColorStop(.3,'#ffd0f0');dg.addColorStop(.55,'#a9ecff');dg.addColorStop(.8,'#b09cff');dg.addColorStop(1,'#4a3aa8');
  c.fillStyle=dg;c.beginPath();c.ellipse(dx,dy,rx,dr,0,Math.PI,TAU);c.lineTo(dx+rx,by);c.lineTo(dx-rx,by);c.closePath();c.fill();
  c.shadowBlur=10;c.strokeStyle='rgba(255,246,255,.5)';c.lineWidth=3;c.beginPath();c.ellipse(dx,dy+dr*.04,rx*.6,dr*.6,0,Math.PI,TAU);c.stroke();
  c.shadowColor='#ffd0f0';c.shadowBlur=16;c.strokeStyle='rgba(255,238,250,.94)';c.lineWidth=5;c.beginPath();c.ellipse(dx,by,rx,dr*.14,0,0,TAU);c.stroke();
  c.shadowColor='#ffe9a8';c.shadowBlur=20;const og=c.createRadialGradient(dx-5,dy-dr-24,1,dx,dy-dr-18,14);og.addColorStop(0,'#fffdf0');og.addColorStop(.45,'#ffe9a8');og.addColorStop(1,'#f0a35c');c.fillStyle=og;c.beginPath();c.arc(dx,dy-dr-18,14,0,TAU);c.fill();c.restore();
  // sea
  c.fillStyle=lin(c,0,H*.62,0,H,[[0,'rgba(255,160,220,.3)'],[.2,'#2a2f96'],[1,'#0d1150']]);c.fillRect(0,H*.62,W,H*.38);
  for(let i=0;i<10;i++){c.fillStyle='rgba(230,240,255,.25)';c.fillRect(W*(.05+.09*i),H*(.68+(i%3)*.03),W*(.07+.03*(i%4)),3);}
  mountains(c,W,H,H*.66,'#1c0d4a',16,H*.1);
  const px=fitChrome(c,'OPAL PAVILION',SANS,900,W*.64,150);
  chrome(c,'OPAL PAVILION',W*.36,H*.42,px,SANS,[[0,'#ffffff'],[.2,'#ffe2f6'],[.4,'#ff9bdc'],[.5,'#ffffff'],[.58,'#5a3fc8'],[.72,'#a9f1ff'],[.88,'#ffe6a8'],[1,'#ffffff']],{extrude:'#2a1160',outline:'#140633',glow:'#ff7ad9',glowBlur:26});
  neonBar(c,W*.32,H*.69,W*.5,5,'#6ff2ff');
  tracked(c,'PAVILION  ·  SUNSET DECK  ·  OPAL DOME',W*.32,H*.80,21,SANS,'#ffe6f8',5,'#ff7ad9',7);
  frameBorder(c,W,H,'#8fe6ff',10);
});
// ---------- Lido Nacre live marquee: header at the bottom, 3 attractions, marquee and 3 glitch images ----------
// The LIDO NACRE board (lido-nacre, 1024 x 512) is now a live screen on the west
// (left) side of the checkered Lido terrace, facing east across the sunburst
// medallion (decorateRiviera in mobility/integration.js). One 34 s loop:
//   0.0-5.6 s     the Lido sign: sunset, palms and sea, three attraction cards
//                 (01 LIDO BEACH, 02 SUNSET TERRACE, 03 OPAL PAVILION), a
//                 scrolling marquee ticker and chasing frame bulbs, and the
//                 header "Lido NACRE" at the bottom.
//   5.6-5.95 s    CRT glitch from the sign to image 1.
//   5.95-8.65 s   image 1: assets/lido/angel-dark.jpg (white "angel!" on dark),
//                 stretched edge to edge over the whole 1024 x 512 screen with
//                 no letterbox (stretched on purpose). Each image runs a
//                 distorted-signal pass: tracking skew, rolling bar, chroma
//                 ghosts, tear bursts and static strips. The sign stands on
//                 both faces (double-sided board).
//   8.65-9.0 s    glitch to image 2.
//   9.0-11.7 s    image 2: assets/lido/angel-light.jpg (dark "angel!" on white).
//   11.7-12.05 s  glitch to image 3.
//   12.05-14.05 s image 3 (last): assets/lido/still-here.jpg ("still here?").
//   14.05-15.25 s "still here?" glitches and melts away: its rows slide, smear
//                 and drip down and fade, revealing the Lido sign underneath.
//   15.25-34.0 s  the Lido sign stays for 18.75 s, far longer than the images
//                 (2.7 s each, 3.2 s for "still here?" with its melt); the next
//                 loop starts with the sign again (5.6 s), so the sign holds
//                 24.35 s across the loop point.
// Reduced motion holds the Lido sign frame (t = 0) and never shows the images.
// The three attached JPEGs are copied unchanged to assets/lido; they load as
// local Image objects and bump imgRev(). Layers are cached per board size and
// image load count.
const LD_SRCS=['assets/lido/angel-dark.jpg','assets/lido/angel-light.jpg','assets/lido/still-here.jpg'];
const LD_IMGS=[];let LD_LOADED=0;
if(typeof Image!=='undefined')for(const src of LD_SRCS){const im=new Image();im.onload=()=>{LD_LOADED++;};im.src=imgSrc(src);LD_IMGS.push(im);}
const LD_EDGE=['#0b0b0e','#fdfcf9','#fffefc'];
const LD_PERIOD=34,LD_G=.35,LD_MELT=1.2,LD_TICK_SPEED=72;
const LD_T={g1:5.6,i1:5.95,g2:8.65,i2:9.0,g3:11.7,i3:12.05,melt:14.05,sign:15.25};
const LD_ATTR=[['01','LIDO BEACH','SURF & SHORE','#ffb0de','#ff6ad5'],['02','SUNSET TERRACE','SUNBURST DECK','#ffe08a','#ffb347'],['03','OPAL PAVILION','OPAL DOME','#9ff2ff','#63e9ff']];
const LD_TICK='LIDO BEACH  ★  SUNSET TERRACE  ★  OPAL PAVILION  ★  LIDO NACRE  ★  OPEN DAILY  ★  ';
function ldIcon(c,kind,cx,cy,s,tint,glowCol){
  c.save();c.translate(cx,cy);c.scale(s/100,s/100);c.lineJoin='round';c.lineCap='round';
  c.strokeStyle=tint;c.fillStyle=tint;c.shadowColor=glowCol;c.shadowBlur=16;c.lineWidth=6;
  if(kind===0){
    // Lido beach: a low sun over three rolling waves.
    c.beginPath();c.arc(0,-12,25,Math.PI,0);c.stroke();
    for(let i=0;i<3;i++){const y=14+i*14;c.beginPath();for(let x=-46;x<=46;x+=4){const yy=y+Math.sin((x+46)*.14+i*1.7)*4.5;if(x===-46)c.moveTo(x,yy);else c.lineTo(x,yy);}c.stroke();}
  }else if(kind===1){
    // Sunset terrace: rising sun rays over a checkerboard floor.
    c.beginPath();c.arc(0,-24,14,Math.PI,0);c.stroke();
    for(let i=0;i<7;i++){const a=Math.PI+(i+1)*Math.PI/8;c.beginPath();c.moveTo(Math.cos(a)*21,-24+Math.sin(a)*21);c.lineTo(Math.cos(a)*34,-24+Math.sin(a)*34);c.stroke();}
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){if((i+j)%2===0)c.fillRect(-46+i*19,10+j*15,19,15);else{c.lineWidth=3;c.shadowBlur=4;c.strokeRect(-46+i*19+.5,10+j*15+.5,18,14);}}
  }else{
    // Opal pavilion: a glowing dome on columns.
    c.beginPath();c.arc(0,-2,34,Math.PI,0);c.closePath();c.stroke();
    for(const x of [-25,-9,9,25]){c.beginPath();c.moveTo(x,4);c.lineTo(x,36);c.stroke();}
    c.beginPath();c.moveTo(-42,40);c.lineTo(42,40);c.stroke();
    c.beginPath();c.arc(0,-42,6,0,TAU);c.fill();
  }
  c.restore();
}
function lidoSignBg(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  bg(c,W,H,[[0,'#0c0734'],[.4,'#3c1468'],[.68,'#b23a84'],[.82,'#ff8f7a'],[1,'#2a0f4e']]);
  stars(c,W,H,80,17);
  drawSun(c,W*.5,H*.36,H*.30,['#fff2a8','#ff9b66','#ff4f8e'],true,'rgba(255,130,170,.5)');
  c.fillStyle=lin(c,0,H*.62,0,H,[[0,'rgba(255,170,150,.35)'],[.15,'#3a2a96'],[1,'#0d1152']]);c.fillRect(0,H*.62,W,H*.38);
  for(let i=0;i<12;i++){c.fillStyle='rgba(255,235,220,.3)';c.fillRect(W*(.04+.08*i),H*(.68+(i%3)*.032),W*(.07+.03*(i%4)),3);}
  mountains(c,W,H,H*.66,'#1c0a44',18,H*.09);
  palm(c,W*.05,H*.99,H*.52,.42,'#13052e');palm(c,W*.95,H*.99,H*.52,-.42,'#13052e');
  // The three attractions: a row of glowing cards over the sunset.
  const cy=H*.37,ch=H*.40;
  for(let i=0;i<3;i++){
    const [num,name,sub,line,glc]=LD_ATTR[i],cw=W*.262,cx=W*.5+(i-1)*W*.292;
    c.save();rr(c,cx-cw/2,cy-ch/2,cw,ch,22);
    c.fillStyle=lin(c,0,cy-ch/2,0,cy+ch/2,[[0,'rgba(24,12,72,.84)'],[1,'rgba(9,5,34,.92)']]);
    c.shadowColor='rgba(3,2,18,.65)';c.shadowBlur=16;c.fill();
    c.shadowColor=glc;c.shadowBlur=14;c.lineWidth=3;c.strokeStyle=line;c.stroke();c.restore();
    c.save();c.font=`800 21px ${SANS}`;c.textAlign='left';c.textBaseline='middle';c.fillStyle=line;c.shadowColor=glc;c.shadowBlur=8;c.fillText(num,cx-cw/2+18,cy-ch/2+25);c.restore();
    ldIcon(c,i,cx,cy-H*.03,H*.14,line,glc);
    const px=fitTracked(c,name,SANS,800,cw*.88,31,.07,14);
    tracked(c,name,cx,cy+ch*.28,px,SANS,'#fff7ff',px*.07,glc,8,800);
    tracked(c,sub,cx,cy+ch*.39,14,SANS,line,4,glc,5,700);
  }
  // Scrolling marquee ticker band (the text scrolls live in lidoDrawSign).
  const bx=44,by=H*.615,bw=W-88,bh=Math.round(H*.078);
  c.save();rr(c,bx,by,bw,bh,bh*.46);c.fillStyle='rgba(8,5,30,.8)';c.fill();c.lineWidth=2.5;c.strokeStyle='#ff9ad4';c.shadowColor='#ff6ad5';c.shadowBlur=12;c.stroke();c.restore();
  // Bottom plate and the header at the bottom: "Lido NACRE".
  c.fillStyle=lin(c,0,H*.70,0,H,[[0,'rgba(8,4,30,0)'],[.3,'rgba(8,4,30,.76)'],[1,'rgba(5,2,22,.95)']]);c.fillRect(0,H*.70,W,H*.30);
  neon(c,'Lido',W*.20,H*.842,106,BRUSH,'#ffb52e',{skew:-.12,rot:-.06,glow:30,core:'#fff6c8',fontExtra:'italic '});
  chrome(c,'NACRE',W*.59,H*.836,136,SANS,[[0,'#fff0f6'],[.2,'#ffb0de'],[.4,'#ff5fa8'],[.5,'#ffffff'],[.58,'#7a2aa8'],[.72,'#ffe08a'],[.88,'#9ff2ff'],[1,'#ffffff']],{extrude:'#320e66',outline:'#160633',glow:'#ff6ad5',glowBlur:26,track:5});
  frameBorder(c,W,H,'#ff8ce0',10);
  return cv;
}
function lidoDrawSign(c,W,H,t,still,L){
  c.drawImage(L.signBg,0,0);
  // Marquee ticker scrolling through the band above the header.
  const bx=44,by=Math.round(H*.615),bw=W-88,bh=Math.round(H*.078);
  c.save();rr(c,bx,by,bw,bh,bh*.46);c.clip();
  const off=still?0:((t*LD_TICK_SPEED)%L.tickW);
  for(let k=0;k<4;k++)c.drawImage(L.tickCv,Math.round(bx-off+k*L.tickW),by);
  c.restore();
  // Chasing marquee bulbs around the frame.
  const phase=still?0:Math.floor(t*6);
  let idx=0;
  const bulb=(x,y)=>{const on=(idx+phase)%3!==1;c.save();c.beginPath();c.arc(x,y,4.4,0,TAU);c.fillStyle=on?'#fff4b8':'#5a3a52';if(on){c.shadowColor='#ffb347';c.shadowBlur=10;}c.fill();c.restore();idx++;};
  for(let x=44;x<=W-44;x+=40)bulb(x,17);
  for(let x=44;x<=W-44;x+=40)bulb(x,H-17);
  for(let y=44;y<=H-44;y+=40){bulb(17,y);bulb(W-17,y);}
}
function lidoImgLayer(W,H,im,edge){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=edge;c.fillRect(0,0,W,H);
  // Stretched edge to edge (22 Dec 2026): the three images are square (736 x 736)
  // and the screen is 2:1. They now fill the whole 1024 x 512 screen with no
  // letterbox and no side smear; the stretch is on purpose for the distorted
  // signal look. lidoDrawImage adds the tape damage on top.
  if(im&&im.complete&&im.naturalWidth>0)c.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,0,0,W,H);
  // CRT scanlines and a soft vignette.
  c.save();c.fillStyle='rgba(0,0,0,.055)';for(let y=0;y<H;y+=4)c.fillRect(0,y,W,1);c.restore();
  const g=c.createRadialGradient(W/2,H/2,H*.34,W/2,H/2,W*.64);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.8,'rgba(0,0,0,.10)');g.addColorStop(1,'rgba(0,0,0,.32)');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  return cv;
}
function lidoDrawImage(c,W,H,i,t,still,L){
  const im=L.imgs[i];c.drawImage(im,0,0);
  if(still)return;
  // Distorted-signal pass (22 Dec 2026) at the same 12 Hz step and the same
  // loop speed: two bands of the stretched frame skew sideways (tracking
  // skew), a bright tracking bar rolls down the frame, red and cyan chroma
  // ghosts split off the edges, and tear bursts plus static strips tear rows.
  const step=Math.floor(t*12),r=rng(step*13+i*7+1);
  const skew=W*.012,sxA=Math.round((r()-.5)*2*skew),sxB=Math.round((r()-.5)*2*skew);
  c.drawImage(im,0,0,W,H*.62,sxA,0,W,H*.62);
  c.drawImage(im,0,H*.62,W,H*.38,sxB,H*.62,W,H*.38);
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.03+.022*Math.sin(t*2.1+i*1.3);c.drawImage(im,0,0);c.restore();
  // Chroma ghosts: red and cyan tinted edges with shifted bright copies.
  const cx=Math.round(W*(.008+.006*Math.sin(t*1.4+i)));
  c.save();c.globalCompositeOperation='lighter';
  c.globalAlpha=.15;c.drawImage(im,0,0,W,H,-cx,0,W,H);
  c.globalAlpha=.13;c.drawImage(im,0,0,W,H,cx,0,W,H);
  const rg=c.createLinearGradient(0,0,W*.14,0);rg.addColorStop(0,'rgba(255,50,90,.22)');rg.addColorStop(1,'rgba(255,50,90,0)');
  c.fillStyle=rg;c.fillRect(0,0,W*.14,H);
  const cg=c.createLinearGradient(W,0,W*.86,0);cg.addColorStop(0,'rgba(40,200,255,.22)');cg.addColorStop(1,'rgba(40,200,255,0)');
  c.fillStyle=cg;c.fillRect(W*.86,0,W*.14,H);
  c.restore();
  // Rolling tracking bar: a band of the frame slides sideways with bright edges.
  const ry=((t*.23+i*.37)%1)*H,rh=H*.085,by=Math.max(0,Math.min(H-rh,ry-rh/2));
  c.save();c.drawImage(im,0,by,W,rh,W*.03,by,W,rh);
  c.globalCompositeOperation='lighter';c.fillStyle='rgba(240,250,255,.09)';c.fillRect(0,by,W,rh);
  c.fillStyle='rgba(255,255,255,.22)';c.fillRect(0,by,W,2);c.fillRect(0,by+rh-2,W,2);
  c.restore();
  for(let k=0;k<6;k++){const q=rng(step*37+k*11+i*5+3);if(q()<.55)continue;const y=q()*H,h=2+q()*22,dx=(q()-.5)*W*(.10+.08*Math.sin(t*3.1+i+k));c.drawImage(im,0,y,W,h,dx,y,W,h);}
  if(r()<.35){const q=rng(step*41+i*7+9),y=q()*H*.9,h=3+q()*10;c.save();c.fillStyle='rgba(8,8,20,.55)';c.fillRect(0,y,W,h);for(let n=0;n<26;n++){c.fillStyle='rgba(240,245,255,'+(.15+.5*q()).toFixed(2)+')';c.fillRect(q()*W,y,q()*W*.05+2,1.2);}c.restore();}
  if(r()<.22){c.save();c.globalCompositeOperation='lighter';tvMicro(c,W,H,im,.85,step*19+i+2);c.restore();}
}
function lidoMelt(c,W,H,src,u,t,L){
  // The Lido sign waits underneath; the last image glitches and melts away over
  // it: rows slide down, smear and fade, drips stretch downward, glitch bars and
  // a white wash close the melt as u reaches 1.
  lidoDrawSign(c,W,H,t,false,L);
  const n=48,bh=H/n,step=Math.floor(t*30);
  c.save();
  for(let i=0;i<n;i++){
    const r=rng(i*97+13),delay=.22*r(),ub=Math.min(1,Math.max(0,(u-delay)/(1-delay)));
    if(ub>=1)continue;
    const y=i*bh,fall=.35+1.05*r(),dy=ub*ub*H*fall,tear=.02*r(),shift=ub*(r()-.5)*W*.16*(step%2?1:.6);
    const dx=Math.sin(ub*9+i)*W*tear+shift,al=1-ub*ub*.92,stretch=1+ub*(.25+.5*r());
    c.globalAlpha=Math.max(0,al);
    c.drawImage(src,0,y,W,Math.min(bh+1,H-y),dx,y+dy,W,bh*stretch+1);
  }
  c.globalAlpha=1;
  for(let k=0;k<14;k++){const r=rng(k*53+7+Math.floor(u*4)),x=r()*W,w=2+r()*10,y0=r()*H*.5,h0=H*(.25+.5*r()),len=u*H*(.5+r()*.9);
    c.globalAlpha=Math.min(.6,Math.max(.12,(1-u)*.6));c.drawImage(src,x,Math.min(y0,H-h0),w,h0,x+(r()-.5)*30*u,y0+len,w,h0*1.5);}
  c.globalAlpha=1;
  for(let k=0;k<14;k++){const r=rng(step*29+k*17+5),y=r()*H,h=2+r()*16,dx=(r()-.5)*W*.2*u;c.fillStyle=k%2?'rgba(245,250,255,'+(.32*u+.08).toFixed(3)+')':'rgba(12,10,40,'+(.35*u+.1).toFixed(3)+')';c.fillRect(dx,y,W,h);}
  if(u>.72){c.fillStyle='rgba(250,250,255,'+Math.min(.85,(u-.72)*2.2).toFixed(3)+')';c.fillRect(0,0,W,H*(.2+.7*u));}
  c.restore();
}
function lidoSignLayers(W,H){
  const L={signBg:lidoSignBg(W,H)};
  const bh=Math.round(H*.078),tpx=28,pr=canvas(8,8).getContext('2d');
  pr.font=`800 ${tpx}px ${SANS}`;
  const tw=Math.ceil(pr.measureText(LD_TICK).width+tpx*2)+30;
  const tc=canvas(tw,bh),tg=tc.getContext('2d');
  tg.font=`800 ${tpx}px ${SANS}`;tg.textAlign='left';tg.textBaseline='middle';
  tg.shadowColor='#ff6ad5';tg.shadowBlur=10;tg.fillStyle='#fff2ff';tg.fillText(LD_TICK,tpx*.5,bh*.53);
  tg.shadowBlur=0;tg.fillStyle='rgba(255,255,255,.75)';tg.fillText(LD_TICK,tpx*.5,bh*.53);
  L.tickCv=tc;L.tickW=tw;L.tickH=bh;
  L.signFull=canvas(W,H);lidoDrawSign(L.signFull.getContext('2d'),W,H,0,true,L);
  L.imgs=[0,1,2].map(i=>lidoImgLayer(W,H,LD_IMGS[i],LD_EDGE[i]));
  return L;
}
const LD_CACHE={key:'',L:null};
function lidoLayers(W,H){
  const key=W+'x'+H+'|'+LD_LOADED;
  if(LD_CACHE.key!==key||!LD_CACHE.L){LD_CACHE.key=key;LD_CACHE.L=lidoSignLayers(W,H);}
  return LD_CACHE.L;
}
function lidoCompose(c,W,H,t,still){
  const L=lidoLayers(W,H),P=LD_PERIOD,tt=still?0:((t%P)+P)%P;
  c.save();c.clearRect(0,0,W,H);
  c.save();rr(c,14,14,W-28,H-28,26);c.clip();
  if(still||tt<LD_T.g1||tt>=LD_T.sign)lidoDrawSign(c,W,H,still?0:t,still,L);
  else if(tt<LD_T.i1)tvGlitch(c,W,H,L.signFull,L.imgs[0],tt-LD_T.g1,LD_G,t);
  else if(tt<LD_T.g2)lidoDrawImage(c,W,H,0,t,still,L);
  else if(tt<LD_T.i2)tvGlitch(c,W,H,L.imgs[0],L.imgs[1],tt-LD_T.g2,LD_G,t);
  else if(tt<LD_T.g3)lidoDrawImage(c,W,H,1,t,still,L);
  else if(tt<LD_T.i3)tvGlitch(c,W,H,L.imgs[1],L.imgs[2],tt-LD_T.g3,LD_G,t);
  else if(tt<LD_T.melt)lidoDrawImage(c,W,H,2,t,still,L);
  else lidoMelt(c,W,H,L.imgs[2],Math.min(1,(tt-LD_T.melt)/LD_MELT),t,L);
  if(!still){
    c.save();c.fillStyle='#050418';c.globalAlpha=.09;for(let y=14;y<H-14;y+=3)c.fillRect(14,y,W-28,1);c.restore();
    const sy=14+((t*54)%(H-28)),sg=c.createLinearGradient(0,sy-24,0,sy+24);sg.addColorStop(0,'rgba(220,230,255,0)');sg.addColorStop(.5,'rgba(225,235,255,.08)');sg.addColorStop(1,'rgba(220,230,255,0)');c.fillStyle=sg;c.fillRect(14,sy-24,W-28,48);
  }
  c.restore();
  c.save();c.lineJoin='round';
  rr(c,10,10,W-20,H-20,30);c.strokeStyle='#08061f';c.lineWidth=14;c.stroke();
  rr(c,18,18,W-36,H-36,24);c.strokeStyle='rgba(255,180,235,.55)';c.lineWidth=2;c.stroke();
  c.restore();c.restore();
}
def('lido-nacre',1024,512,(c,W,H,t,still)=>{lidoCompose(c,W||1024,H||512,t||0,!!still);});
// ---------- Nacre Heights billboard design ----------
// One calm pastel billboard design (54 s sun fade, reflective chrome marquee,
// palms, grid and glow) shared by the Nacre Heights gate and the Moon Basin
// Apartments rooftop billboard. Each board passes its own title to hgCompose;
// the gate is 1024 x 256, the apartments board is 1024 x 512.
def('nacre-heights-gate',1024,256,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||256,t||0,!!still,'NACRE HEIGHTS');});
def('moon-basin-apartments',1024,512,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||512,t||0,!!still,'MOON BASIN APARTMENTS');});
// ANGEL CITY (27 Dec 2026): the arch marquee over the Nacre Heights avenue uses
// the same calm 54 s sun cycle and reflective chrome marquee with the title ANGEL CITY.
def('angel-city-arch',1024,256,(c,W,H,t,still)=>{hgCompose(c,W||1024,H||256,t||0,!!still,'ANGEL CITY');});
def('moon-basin-tv',768,1536,(c,W,H,t,still)=>{mbTvCompose(c,W||768,H||1536,t||0,!!still);});
def('tower-opal-arms',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0b0628'],[.4,'#241552'],[.75,'#5a2a8e'],[1,'#b24aa8']]);
  stars(c,W,H,90,21);
  bloom(c,W*.2,H*.4,H*.5,'rgba(120,240,255,.28)',.8);
  const gx=W*.84,gy=H*.42;bloom(c,gx,gy,H*.36,'rgba(255,150,230,.45)',.9);
  c.save();c.translate(gx,gy);c.scale(1,.82);const gg=c.createRadialGradient(-H*.05,-H*.06,H*.02,0,0,H*.2);gg.addColorStop(0,'#fff');gg.addColorStop(.3,'#bff6ff');gg.addColorStop(.6,'#ffb7ea');gg.addColorStop(.85,'#b39aff');gg.addColorStop(1,'#4a3296');c.fillStyle=gg;c.shadowColor='#bff6ff';c.shadowBlur=26;c.beginPath();c.arc(0,0,H*.2,0,TAU);c.fill();c.shadowBlur=0;c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=4;c.beginPath();c.arc(0,0,H*.2,0,TAU);c.stroke();c.restore();
  mountains(c,W,H,H*.72,'#1a0d44',22,H*.09);
  const px=fitChrome(c,'OPAL ARMS',SANS,900,W*.62,158);
  tracked(c,'NACRE HEIGHTS  ·  OPAL RESIDENCES',W*.37,H*.2,21,SANS,'#ffd9f4',6,'#ff6ad5',7);
  chrome(c,'OPAL ARMS',W*.37,H*.46,px,SANS,[[0,'#ffffff'],[.22,'#ffe0f5'],[.4,'#ff9bdc'],[.5,'#ffffff'],[.58,'#9fd8ff'],[.74,'#6f7fe8'],[.9,'#ffe7a8'],[1,'#ffffff']],{extrude:'#3a1a6e',outline:'#190b3a',glow:'#ff6ad5',glowBlur:26});
  neon(c,'APARTMENTS',W*.37,H*.64,64,SANS,'#8fe9ff',{fill:true,glow:22,core:'#f4ffff',weight:800});
  neonBar(c,W*.37,H*.74,W*.46,4,'#ff7ad9');
  tracked(c,'OPAL LIGHT  ·  EVERY WINDOW LIT',W*.37,H*.825,20,SERIF,'#e6fbff',5,'#63d9ff',7);
  frameBorder(c,W,H,'#ff7ad9',10);
});
def('tower-angelwing',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#040a26'],[.42,'#0a1b55'],[.75,'#16388e'],[1,'#0a1a48']]);
  const r=rng(31);
  for(let i=0;i<15;i++){const bw=W*(.035+.045*r()),bh=H*(.18+.42*r()),x=r()*(W-bw),y=H*.86-bh;c.fillStyle='rgba(8,22,70,.9)';c.fillRect(x,y,bw,bh);c.fillStyle='rgba(120,180,255,.5)';for(let wy=y+8;wy<y+bh-8;wy+=14)for(let wx=x+5;wx<x+bw-5;wx+=11)if(r()<.5)c.fillRect(wx,wy,4,6);}
  c.fillStyle=lin(c,0,H*.5,0,H,[[0,'rgba(30,70,160,0)'],[1,'rgba(12,32,96,.9)']]);c.fillRect(0,H*.5,W,H*.5);
  stars(c,W,H,70,9,'#cfe6ff');
  angelfig(c,W*.70,H*.48,H*.38);
  tracked(c,'N A C R E   H E I G H T S',W*.35,H*.13,20,SANS,'#a9d6ff',6,'#5aa8ff',8);
  const px=fitTracked(c,'ANGELWING',SANS,300,W*.60,118,.16);
  tracked(c,'ANGELWING',W*.35,H*.52,px,SANS,'#eef8ff',px*.16,'#8fd0ff',px*.32,300);
  neonBar(c,W*.35,H*.645,W*.5,3,'#7fc4ff');
  // Thin spaced lowercase "days of blue" line from the GLOBAL PATTERN moodboard.
  const pb=fitTracked(c,'days of blue',SANS,300,W*.56,58,.42);
  tracked(c,'days of blue',W*.35,H*.745,pb,SANS,'#d6ecff',pb*.42,'#7fc8ff',pb*.22,300);
  tracked(c,'APARTMENTS  ·  A CALM BLUE LIGHT',W*.35,H*.845,20,SANS,'#9cc6ff',6,'#5aa8ff',7);
  tracked(c,'HIGH IN THE NACRE HEIGHTS',W*.35,H*.91,17,SERIF,'#7fb0ee',6,null,0);
  frameBorder(c,W,H,'#6fa8ff',10);
});
def('tower-nacre-tower',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0a0424'],[.45,'#2c0d5c'],[.75,'#6b1f8a'],[1,'#31105c']]);
  stars(c,W,H,110,33);
  drawSun(c,W*.5,H*.36,H*.26,['#ffe38a','#ff7c6b','#ff3f9e'],true,'rgba(255,100,200,.45)');
  mountains(c,W,H,H*.62,'#160837',41,H*.16);mountains(c,W,H,H*.66,'#0d0426',42,H*.1);
  const px=fitChrome(c,'NACRE TOWER',SANS,900,W*.82,168);
  chrome(c,'NACRE TOWER',W*.5,H*.56,px,SANS,[[0,'#ffffff'],[.16,'#e8d4ff'],[.32,'#9a5bff'],[.48,'#ffffff'],[.54,'#3a1478'],[.68,'#ff7bdd'],[.82,'#c9a6ff'],[1,'#fff5ff']],{extrude:'#1b073f',outline:'#12042c',glow:'#ff4fd0',glowBlur:30});
  neonBar(c,W*.5,H*.72,W*.62,5,'#ff5bd0');
  tracked(c,'NACRE HEIGHTS  ·  SKYLINE RESIDENCES',W*.5,H*.80,22,SANS,'#ffe0f6',6,'#ff5bd0',8);
  frameBorder(c,W,H,'#ff6ad5',10);
});
def('tower-moon-row',1024,512,(c,W,H)=>{
  poolWater(c,W,H,177);
  crescent(c,W*.12,H*.18,H*.08,'#f4fdff','#bfefff');
  serifItalic(c,'Moon Row',W*.5,H*.47,150,[[0,'#f4fdff'],[.34,'#7fd4ff'],[.72,'#1844b8'],[1,'#0c2c86']],{glow:'#d9f8ff',outline:'#082058'});
  tracked(c,'NACRE HEIGHTS',W*.5,H*.16,22,SANS,'#ffffff',8,'#63d9ff',8);
  tracked(c,'MOONLIT APARTMENTS',W*.5,H*.72,26,SERIF,'#ffffff',7,'#bff4ff',8);
  neonBar(c,W*.5,H*.81,W*.5,4,'#7fe6ff');
  tracked(c,'REST EASY  ·  THE TIDE KEEPS TIME',W*.5,H*.88,19,SANS,'#ffffff',5,'#7fd8ff',6);
  frameBorder(c,W,H,'#a9e8ff',10);
});
def('tower-tide-court',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#04102e'],[.45,'#0b2b5c'],[.8,'#0f4d7e'],[1,'#08305e']]);
  stars(c,W,H,70,53,'#d6f7ff');
  bloom(c,W*.5,H*.5,W*.5,'rgba(90,230,255,.25)',.8);
  drawSun(c,W*.5,H*.41,H*.2,['#fff4b0','#ffb366','#ff6fa8'],true,'rgba(255,200,120,.4)');
  const cols=['#47f0ff','#7ff7e7','#ff86d8','#ffe7a0','#8fb3ff'];
  for(let i=0;i<10;i++){const y=H*(.58+i*.042);c.strokeStyle=cols[i%5];c.shadowColor=cols[i%5];c.shadowBlur=18;c.lineWidth=6+i*.4;c.globalAlpha=.85;c.beginPath();for(let x=-20;x<=W+20;x+=16){const yy=y+Math.sin(x*.014+i*1.3)*H*.04+Math.sin(x*.035+i*.7)*H*.012-H*.22*Math.exp(-Math.pow((x-W*.5)/(W*.22),2))*(1-i*.07);x===-20?c.moveTo(x,yy):c.lineTo(x,yy);}c.stroke();}
  c.shadowBlur=0;c.globalAlpha=1;
  const px=fitChrome(c,'TIDE COURT',SANS,900,W*.82,176);
  chrome(c,'TIDE COURT',W*.5,H*.45,px,SANS,[[0,'#ffffff'],[.2,'#d4fbff'],[.42,'#5fd6ff'],[.5,'#ffffff'],[.58,'#1c5fb8'],[.72,'#a9f7ea'],[.88,'#ffe9a8'],[1,'#ffffff']],{extrude:'#062a55',outline:'#03142e',glow:'#4fe8ff',glowBlur:28});
  tracked(c,'NACRE HEIGHTS  ·  TIDAL RESIDENCES',W*.5,H*.70,22,SANS,'#dffaff',6,'#4fe8ff',8);
  neonBar(c,W*.5,H*.79,W*.56,4,'#ff86d8');
  frameBorder(c,W,H,'#58e6ff',10);
});
def('tower-pearl-spire',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0a1664'],[.42,'#2238a8'],[.66,'#3d57c9'],[.8,'#6d7be0'],[1,'#141c66']]);
  stars(c,W,H,60,61,'#dfe7ff');
  c.fillStyle=lin(c,0,H*.64,0,H,[[0,'rgba(120,140,255,.5)'],[.2,'#26318f'],[1,'#0a1050']]);c.fillRect(0,H*.64,W,H*.36);
  for(let i=0;i<9;i++){c.fillStyle='rgba(210,222,255,.25)';c.fillRect(W*(.08+.09*i),H*(.68+(i%3)*.03),W*(.08+.04*(i%4)),3);}
  c.save();c.fillStyle='#0b1250';for(const [fx,fw,fh] of [[.16,.05,.28],[.30,.04,.23],[.68,.045,.30],[.84,.055,.25]]){const x=W*fx;c.fillRect(x,H*(.80-fh),W*fw,H*.18+fh*H);}c.beginPath();c.arc(W*.22,H*.67,H*.045,0,TAU);c.fill();c.fillRect(W*.22-H*.035,H*.70,H*.07,H*.15);c.restore();
  orb(c,W*.88,H*.17,H*.075);
  const px=fitPx(c,'PEARL SPIRE',s=>`900 ${s}px ${SANS}`,W*.78,150);
  interlaced(c,'PEARL SPIRE',W*.5,H*.35,px,SANS,'#fff6e4',{glow:'#c9d6ff',stripe:8});
  kana(c,'スラッシュウェイブ',W*.5,H*.50,34,'#fff0d2',.08);
  tracked(c,'PEARL SPIRE  ·  NACRE HEIGHTS',W*.5,H*.80,22,SANS,'#eef2ff',6,'#aab8ff',8);
  neonBar(c,W*.5,H*.89,W*.6,4,'#ff9be0');
  frameBorder(c,W,H,'#a9c4ff',10);
});
// ---------- Signalwave radio boards ----------
// Live 88.8 FM screens in the Cyberworld / Planet Kosmos outline style and the
// blue -> violet -> pink palette. Both giant boards share one 18 s loop
// (the live section sits with sigCompose below); the monolith tag is a static cut.
def('signalwave-tag',512,256,(c,W,H)=>{
  bg(c,W,H,[[0,'#04052a'],[.5,'#0c1874'],[1,'#1b3af0']]);
  scan(c,W,H,4,.14,'#000');
  c.save();c.strokeStyle='rgba(169,188,255,.2)';c.lineWidth=1;for(let x=0;x<W;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}for(let y=0;y<H;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}c.restore();
  const r=rng(888);for(let i=0;i<70;i++){c.fillStyle=`rgba(169,188,255,${.05+.22*r()})`;c.fillRect(r()*W,r()*H,3+r()*28,1+r()*3);}
  const p1=sigFit('SIGNALWAVE',W*.86,H*.3,20,.22);
  sigOutlineText(c,'SIGNALWAVE',W*.5,H*.36,p1,{gap:.22});
  sigThin(c,'88.8 FM',W*.5,H*.62,H*.19,{color:SIGC.pale,spacing:.6,glow:SIGC.blue,blur:10});
  neonBar(c,W*.5,H*.76,W*.6,3,SIGC.magenta);
  sigThin(c,'ALL NIGHT BROADCAST',W*.5,H*.86,H*.085,{color:SIGC.ice,spacing:.55});
  frameBorder(c,W,H,SIGC.sky,8);
});
def('signalwave-monolith-billboard',1024,512,(c,W,H,t,still)=>{sigCompose(c,W||1024,H||512,t||0,!!still,'monolith');});
def('signalwave-spire-billboard',1024,512,(c,W,H,t,still)=>{sigCompose(c,W||1024,H||512,t||0,!!still,'spire');});
// ---------- Pirate TV: a signalwave screen that comes alive ----------
// One restrained palette (many blues with white and black) and one refined
// typeface: liquid chrome blackletter, cut from the "princess" lettering
// reference, with hanging chrome drips. The billboard runs a 16 s loop: the
// PIRATE TV PRINCESS ad holds, the picture tears, and blue-screen CRT
// butterflies and a digital angel mending old computers glitch in and out.
const TVC={ink:'#01030b',black:'#02050f',navy:'#030b26',deep:'#051642',blue:'#0a2f86',royal:'#124fd6',sky:'#2f86ff',ice:'#9fd6ff',pale:'#d9f1ff',white:'#f6fcff'};
const TV_PERIOD=16;
function tvFontReady(){try{return !(typeof document!=='undefined'&&document.fonts&&document.fonts.check)||document.fonts.check('700 40px "Angel Gothic"')||document.fonts.check('700 40px "UnifrakturCook"');}catch(e){return true;}}
function tvFit(c,text,maxW,start=190,min=36){
  let px=start;c.save();
  while(px>min){c.font=`700 ${px}px ${GOTH}`;const w=[...text].reduce((a,ch)=>a+c.measureText(ch).width+px*.04,0);if(w<=maxW)break;px-=2;}
  c.restore();return px;
}
// Liquid chrome blackletter with black outline, glossy blue metal bands,
// specular slashes and ink-black drips. Drawn per glyph so each letter can
// carry its own drips.
function tvPrincess(c,text,cx,cy,px,opt={}){
  const track=opt.track??px*.03,stretch=opt.stretch??1.12,glow=opt.glow??'#2f86ff';
  c.save();c.translate(cx,cy);c.transform(1,0,0,stretch,0,0);
  c.font=`700 ${px}px ${GOTH}`;c.textBaseline='alphabetic';c.textAlign='left';
  const chars=[...text],ws=chars.map(ch=>c.measureText(ch).width+track),total=ws.reduce((a,b)=>a+b,0)-track;
  let x=-total/2;
  chars.forEach((ch,i)=>{
    const w=ws[i];
    if(ch!==' '){
      const pad=Math.ceil(px*.3),cw=Math.max(8,Math.ceil(w+pad*2)),chh=Math.ceil(px*2.0),base=Math.round(px*1.12);
      const t=canvas(cw,chh),g=t.getContext('2d');
      g.font=`700 ${px}px ${GOTH}`;g.textBaseline='alphabetic';g.textAlign='left';g.lineJoin='round';g.lineCap='round';
      g.lineWidth=Math.max(3,px*.10);g.strokeStyle=TVC.ink;g.strokeText(ch,pad,base);
      g.lineWidth=Math.max(1.5,px*.045);g.strokeStyle='#071d5e';g.strokeText(ch,pad,base);
      const gr=g.createLinearGradient(0,base-px*.86,0,base+px*.2);
      [[0,'#ffffff'],[.12,'#e6f6ff'],[.26,'#7fc0ff'],[.40,'#1b5fe4'],[.52,'#071c72'],[.60,'#2a7cf2'],[.72,'#a9dcff'],[.84,'#0b2f96'],[1,'#020a2c']].forEach(([o,col])=>gr.addColorStop(o,col));
      g.fillStyle=gr;g.fillText(ch,pad,base);
      g.globalCompositeOperation='source-atop';
      const hg=g.createLinearGradient(0,base-px*.84,0,base+px*.16);
      [[0,'rgba(255,255,255,0)'],[.18,'rgba(255,255,255,.85)'],[.27,'rgba(255,255,255,0)'],[.46,'rgba(0,5,30,.42)'],[.58,'rgba(160,220,255,.38)'],[.72,'rgba(0,6,40,.25)'],[.86,'rgba(255,255,255,.25)'],[1,'rgba(0,0,0,0)']].forEach(([o,col])=>hg.addColorStop(o,col));
      g.fillStyle=hg;g.fillRect(0,0,cw,chh);
      g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.moveTo(pad+w*.22,base-px*.92);g.lineTo(pad+w*.36,base-px*.92);g.lineTo(pad+w*.04,base+px*.2);g.lineTo(pad-w*.06,base+px*.2);g.closePath();g.fill();
      g.fillStyle='rgba(190,235,255,.45)';g.beginPath();g.moveTo(pad+w*.56,base-px*.92);g.lineTo(pad+w*.62,base-px*.92);g.lineTo(pad+w*.3,base+px*.2);g.lineTo(pad+w*.22,base+px*.2);g.closePath();g.fill();
      g.globalCompositeOperation='source-over';g.lineWidth=Math.max(1,px*.018);g.strokeStyle='rgba(180,232,255,.35)';g.strokeText(ch,pad,base);
      const r=rng((i+1)*977+ch.charCodeAt(0)*131),nd=1+(r()<.45?1:0);
      for(let k=0;k<nd;k++){
        const dx=pad+w*(.16+.68*r()),dw=Math.max(2.2,px*(.028+.036*r())),dl=px*(.12+.30*r());
        const dg=g.createLinearGradient(0,base-px*.04,0,base+dl);
        dg.addColorStop(0,'#63b1ff');dg.addColorStop(.35,'#1d62e6');dg.addColorStop(.75,'#082a88');dg.addColorStop(1,'#03113c');
        g.strokeStyle=TVC.ink;g.lineWidth=Math.max(1.2,dw*.5);
        rr(g,dx-dw,base-px*.08,dw*2,dl,dw);g.stroke();g.fillStyle=dg;g.fill();
        g.fillStyle='rgba(230,248,255,.8)';rr(g,dx-dw*.45,base-px*.02,dw*.5,dl*.34,dw*.24);g.fill();
      }
      c.save();c.shadowColor=glow;c.shadowBlur=px*.18;c.drawImage(t,Math.round(x-pad),Math.round(-base));
      c.shadowBlur=px*.06;c.globalAlpha=.55;c.drawImage(t,Math.round(x-pad),Math.round(-base));c.restore();
    }
    x+=w;
  });
  c.restore();return total;
}
function tvBezel(c,W,H){
  c.save();c.lineJoin='round';
  rr(c,15,15,W-30,H-30,30);c.strokeStyle='#01030b';c.lineWidth=16;c.stroke();
  rr(c,22,22,W-44,H-44,24);c.strokeStyle='rgba(160,220,255,.55)';c.lineWidth=2;c.stroke();
  rr(c,26,26,W-52,H-52,21);c.strokeStyle='rgba(10,35,110,.95)';c.lineWidth=5;c.stroke();
  const g=c.createLinearGradient(0,0,W*.5,H*.5);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(.5,'rgba(255,255,255,0)');
  c.fillStyle=g;c.beginPath();c.moveTo(24,24);c.lineTo(W*.44,24);c.lineTo(W*.2,H-24);c.lineTo(24,H-24);c.closePath();c.fill();
  c.restore();
}
function tvScan(c,W,H,alpha=.16){c.save();c.fillStyle='#01040f';c.globalAlpha=alpha;for(let y=20;y<H-20;y+=3)c.fillRect(20,y,W-40,1);c.restore();}
function tvVignette(c,W,H){c.save();const g=c.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.75,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,.72)');rr(c,20,20,W-40,H-40,24);c.fillStyle=g;c.fill();c.restore();}
function tvAdLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=TVC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  bg(c,W,H,[[0,'#01030c'],[.35,'#03102e'],[.62,'#06205e'],[.82,'#031236'],[1,'#01030c']]);
  bloom(c,W*.5,H*.5,H*.62,'rgba(30,100,235,.42)',.95);
  bloom(c,W*.5,H*.62,H*.36,'rgba(150,215,255,.22)',.9);
  c.save();c.strokeStyle='rgba(120,190,255,.14)';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.ellipse(W*.5,H*.5,W*(.26+i*.08),H*(.3+i*.09),0,0,TAU);c.stroke();}c.restore();
  const r=rng(408);for(let i=0;i<70;i++){c.fillStyle=`rgba(220,242,255,${.12+.5*r()})`;const s=r()<.85?1.3:2.2;c.fillRect(r()*W,r()*H*.9,s,s);}
  c.save();const hz=H*.785,gg=c.createLinearGradient(0,hz,0,H);gg.addColorStop(0,'rgba(70,150,255,0)');gg.addColorStop(.3,'rgba(70,150,255,.28)');gg.addColorStop(1,'rgba(10,40,130,.5)');
  c.strokeStyle=gg;c.lineWidth=1.4;
  for(let i=-9;i<=9;i++){c.beginPath();c.moveTo(W*.5+i*10,hz);c.lineTo(W*.5+i*W*.14,H);c.stroke();}
  for(let i=1;i<=5;i++){const y=hz+(H-hz)*Math.pow(i/5,1.8);c.globalAlpha=.25+.15*i;c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  c.restore();
  // corner frame ticks, like a monitor HUD waking up
  c.save();c.strokeStyle='rgba(190,232,255,.75)';c.lineWidth=2.5;for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const x=sx>0?52:W-52,y=sy>0?48:H-48;c.beginPath();c.moveTo(x-14*sx,y);c.lineTo(x,y);c.lineTo(x,y+14*sy);c.stroke();}c.restore();
  // Readable copy only (22 Dec 2026): the board is 24 x 12 in the park, so the
  // ad keeps three big text items (PIRATE TV, PRINCESS and NO SIGNAL AFTER 3AM,
  // fitted to nearly the full board width) and a big 24H badge. The old tiny
  // 18-21 px broadcast and katakana lines are removed.
  {const bw=Math.round(W*.15),bh=Math.round(H*.125);c.save();rr(c,W*.825,H*.062,bw,bh,14);c.fillStyle='rgba(2,8,30,.85)';c.fill();c.strokeStyle=TVC.pale;c.lineWidth=3;c.shadowColor='#49a2ff';c.shadowBlur=14;c.stroke();c.shadowBlur=0;c.fillStyle=TVC.white;c.font=`800 ${Math.round(H*.086)}px ${MONO}`;c.textAlign='center';c.textBaseline='middle';c.fillText('24H',W*.825+bw/2,H*.062+bh*.54);c.restore();}
  // liquid-chrome blackletter headline
  const p1=tvFit(c,'PIRATE TV',W*.60,150),p2=tvFit(c,'PRINCESS',W*.82,224);
  tvPrincess(c,'PIRATE TV',W*.5,H*.325,p1,{track:p1*.05,glow:'#2f86ff'});
  tvPrincess(c,'PRINCESS',W*.5,H*.60,p2,{track:p2*.04,glow:'#49a2ff'});
  neonBar(c,W*.5,H*.755,W*.62,3,'#9fd6ff');
  const ns=fitTracked(c,'NO SIGNAL AFTER 3AM',SANS,700,W*.90,70,.10,44);
  tracked(c,'NO SIGNAL AFTER 3AM',W*.5,H*.83,ns,SANS,TVC.white,ns*.11,'#3f9bff',16,700);
  c.restore();
  return cv;
}
function tvBlueLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=TVC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  bg(c,W,H,[[0,'#0b3fe0'],[.45,'#0a35c8'],[.8,'#06208a'],[1,'#03104e']]);
  bloom(c,W*.42,H*.34,W*.4,'rgba(90,170,255,.25)',.9);
  const lines=['PIRATE TV','0x3F2A9C4E 88.8 0x0A1B6E90','NO SIGNAL AFTER 3AM','24H // 01010000 10110110','PIRATE TV // BROADCAST FROM','THE BREAKWATER // 88.8 FM','0x7E2D10F3 0x9C4B6A21','0x5C8F0A12 break 0x00E71B','10110110 01001001 01010000','0x2B7E1516 0x28AED2A6','0x0A4D3C1B 0x7C2D10F3','0x6A09E667 0xBB67AE85','01001100 01001001 01001000','0x510E527F 0x9B05688C','0x1F83D9AB 0x5BE0CD19'];
  c.save();c.font=`700 17px ${MONO}`;c.textBaseline='top';
  lines.forEach((s,i)=>{const col=i%2,row=Math.floor(i/2),x=W*.075+col*W*.46,y=H*.11+row*H*.078;c.fillStyle=col?'rgba(232,246,255,.82)':'rgba(246,252,255,.95)';c.fillText(s,x,y);});
  c.fillStyle='rgba(246,252,255,.85)';c.fillRect(W*.075+lines[3].length*10.2,H*.11+3*H*.078+1,11,19);
  c.restore();
  const r=rng(512);for(let i=0;i<90;i++){c.fillStyle=`rgba(230,245,255,${.10+.5*r()})`;c.fillRect(r()*W,r()*H,4+r()*80,2+r()*3);}
  for(let i=0;i<5;i++){const bx=W*(.64+.06*i),by=H*(.52+.07*i),bw=40+r()*70,bh=14+r()*26;c.fillStyle='rgba(246,252,255,.12)';c.fillRect(bx,by,bw,bh);c.strokeStyle='rgba(190,232,255,.35)';c.lineWidth=1;c.strokeRect(bx+.5,by+.5,bw,bh);}
  c.restore();
  return cv;
}
const TV_SPR={};
function tvButterfly(seed,opt={}){
  const light=opt.light||'#dff4ff',midc=opt.mid||'#3b8cff',deepc=opt.deep||'#0a2a8e',edge=opt.edge||'#f6fcff';
  const S=256,cv=canvas(S,S),c=cv.getContext('2d');
  c.save();c.translate(S/2,S*.52);
  bloom(c,0,0,S*.44,'rgba(80,160,255,.42)',.8);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const wg=c.createLinearGradient(0,0,S*.42,0);wg.addColorStop(0,deepc);wg.addColorStop(.45,midc);wg.addColorStop(.85,'rgba(120,200,255,.85)');wg.addColorStop(1,light);
    c.fillStyle=wg;c.strokeStyle=edge;c.lineWidth=3.2;c.shadowColor='#4fa8ff';c.shadowBlur=14;
    c.beginPath();c.moveTo(4,-6);c.bezierCurveTo(S*.16,-S*.42,S*.46,-S*.46,S*.44,-S*.2);c.bezierCurveTo(S*.43,-S*.05,S*.38,S*.02,S*.28,S*.04);c.bezierCurveTo(S*.16,S*.06,S*.08,-S*.01,4,-6);c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(4,4);c.bezierCurveTo(S*.2,S*.02,S*.36,S*.08,S*.32,S*.22);c.bezierCurveTo(S*.28,S*.36,S*.14,S*.36,4,10);c.closePath();c.fill();c.stroke();
    c.shadowBlur=0;
    c.strokeStyle='rgba(235,250,255,.62)';c.lineWidth=1.6;
    const veins=[[.10,-.12],[.16,-.26],[.25,-.34],[.34,-.33],[.38,-.22],[.27,-.08],[.14,.12],[.23,.2],[.29,.24]];
    for(const [vx,vy] of veins){c.beginPath();c.moveTo(5,0);c.quadraticCurveTo(vx*S*.5,vy*S*.3,vx*S,vy*S);c.stroke();}
    c.save();c.globalCompositeOperation='source-atop';c.fillStyle='rgba(235,250,255,.32)';
    for(let y=-S*.42;y<S*.34;y+=7)for(let x=6;x<S*.44;x+=7){if((Math.round(x/7)+Math.round(y/7))%2<1)c.fillRect(x,y,1.6,1.6);}
    c.restore();
    c.fillStyle='rgba(245,252,255,.9)';
    [[.39,-.3,.022],[.32,-.38,.016],[.29,.26,.018],[.2,.3,.014],[.42,-.12,.014]].forEach(([u,v,rd])=>{c.beginPath();c.arc(u*S,v*S,rd*S,0,TAU);c.fill();});
    c.restore();
  }
  const bgc=c.createLinearGradient(0,-S*.18,0,S*.18);bgc.addColorStop(0,'#dff4ff');bgc.addColorStop(.4,'#3b8cff');bgc.addColorStop(1,'#04123e');
  c.fillStyle=bgc;c.strokeStyle=edge;c.lineWidth=2;c.shadowColor='#7fc4ff';c.shadowBlur=10;
  c.beginPath();c.ellipse(0,0,S*.036,S*.19,0,0,TAU);c.fill();c.stroke();
  c.beginPath();c.arc(0,-S*.21,S*.045,0,TAU);c.fill();c.stroke();
  c.shadowBlur=0;
  c.strokeStyle=edge;c.lineWidth=2.4;
  for(const side of [-1,1]){c.beginPath();c.moveTo(side*3,-S*.24);c.quadraticCurveTo(side*S*.12,-S*.4,side*S*.2,-S*.36);c.stroke();c.fillStyle=edge;c.beginPath();c.arc(side*S*.2,-S*.36,3.2,0,TAU);c.fill();}
  c.restore();
  // CRT scan gaps across the sprite
  c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=.35;for(let y=0;y<S;y+=4)c.fillRect(0,y,S,1);c.restore();
  return cv;
}
function tvSprites(){
  if(!TV_SPR.list)TV_SPR.list=[tvButterfly(11,{light:'#f6fcff',mid:'#4fa0ff',deep:'#0a2a8e'}),tvButterfly(23,{light:'#eaf7ff',mid:'#7fc4ff',deep:'#1450c8'}),tvButterfly(37,{light:'#d9f1ff',mid:'#2f86ff',deep:'#06205e'})];
  return TV_SPR.list;
}
function tvButterflyBg(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  bg(c,W,H,[[0,'#0c48e8'],[.42,'#2f7dff'],[.75,'#7fb8ff'],[1,'#0a2f9e']]);
  const r=rng(611);for(let i=0;i<16;i++)bloom(c,r()*W,r()*H*.85,50+r()*130,'rgba(235,248,255,.38)',.55);
  c.save();c.fillStyle='rgba(255,255,255,.18)';for(let y=6;y<H;y+=7){for(let x=(y%14?0:7);x<W;x+=7){c.beginPath();c.arc(x,y,1.25,0,TAU);c.fill();}}c.restore();
  const sp=tvSprites()[0];c.save();c.globalAlpha=.30;c.drawImage(sp,W*.5-190,H*.5-180,380,380);c.restore();
  return cv;
}
function tvAngelFig(c,cx,cy,s){
  // An angel made of light: wings, halo, head and dress are soft glowing
  // silhouettes with no face, hands, hair or body detail. She reads as light
  // taking form and the code text is drawn in front of her in tvAngelLayer.
  c.save();c.translate(cx,cy);
  bloom(c,0,-s*.12,s*1.55,'rgba(110,185,255,.5)',.9);
  bloom(c,0,-s*.5,s*.55,'rgba(210,240,255,.55)',.85);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const wg=c.createLinearGradient(s*.05,-s*.65,s*.92,s*.12);
    wg.addColorStop(0,'rgba(246,252,255,.95)');wg.addColorStop(.4,'rgba(170,220,255,.82)');wg.addColorStop(.8,'rgba(70,140,245,.5)');wg.addColorStop(1,'rgba(20,70,200,.12)');
    c.fillStyle=wg;c.shadowColor='#7fc4ff';c.shadowBlur=s*.22;
    c.beginPath();c.moveTo(s*.07,-s*.42);c.bezierCurveTo(s*.24,-s*.86,s*.56,-s*1.16,s*.9,-s*1.06);
    c.bezierCurveTo(s*.95,-s*.86,s*.8,-s*.74,s*.88,-s*.58);c.bezierCurveTo(s*.72,-s*.62,s*.68,-s*.46,s*.74,-s*.32);
    c.bezierCurveTo(s*.58,-s*.38,s*.54,-s*.22,s*.6,-s*.08);c.bezierCurveTo(s*.44,-s*.16,s*.36,-s*.02,s*.38,s*.12);
    c.bezierCurveTo(s*.26,-s*.06,s*.16,-s*.24,s*.07,-s*.42);c.closePath();c.fill();
    c.shadowBlur=0;
    c.strokeStyle='rgba(235,248,255,.22)';c.lineWidth=Math.max(1,s*.01);
    for(let k=0;k<4;k++){c.beginPath();c.moveTo(s*(.16+k*.03),-s*(.46+k*.04));c.quadraticCurveTo(s*(.44+k*.06),-s*(.82-k*.12),s*(.72+k*.04),-s*(.9-k*.15));c.stroke();}
    c.restore();
  }
  c.save();c.translate(0,-s*1.04);c.rotate(-.1);
  c.strokeStyle='rgba(240,251,255,.95)';c.shadowColor='#49a2ff';c.shadowBlur=s*.24;c.lineWidth=s*.045;c.beginPath();c.ellipse(0,0,s*.2,s*.058,0,0,TAU);c.stroke();c.restore();
  const hg=c.createRadialGradient(-s*.03,-s*.72,s*.02,0,-s*.68,s*.22);hg.addColorStop(0,'rgba(255,255,255,.98)');hg.addColorStop(.55,'rgba(205,235,255,.9)');hg.addColorStop(1,'rgba(80,150,250,.45)');
  c.fillStyle=hg;c.shadowColor='#7fc4ff';c.shadowBlur=s*.15;
  c.beginPath();c.ellipse(0,-s*.68,s*.15,s*.18,0,0,TAU);c.fill();
  c.beginPath();c.moveTo(-s*.16,-s*.72);c.bezierCurveTo(-s*.26,-s*.62,-s*.24,-s*.42,-s*.2,-s*.32);c.bezierCurveTo(-s*.12,-s*.38,-s*.1,-s*.5,-s*.08,-s*.62);c.closePath();c.fill();
  c.beginPath();c.moveTo(s*.16,-s*.72);c.bezierCurveTo(s*.26,-s*.62,s*.24,-s*.42,s*.2,-s*.32);c.bezierCurveTo(s*.12,-s*.38,s*.1,-s*.5,s*.08,-s*.62);c.closePath();c.fill();
  c.shadowBlur=0;
  const bgd=c.createLinearGradient(0,-s*.5,0,s*.56);
  bgd.addColorStop(0,'rgba(246,252,255,.97)');bgd.addColorStop(.35,'rgba(200,235,255,.9)');bgd.addColorStop(.7,'rgba(110,180,250,.65)');bgd.addColorStop(1,'rgba(40,100,220,.16)');
  c.fillStyle=bgd;c.shadowColor='#6fb8ff';c.shadowBlur=s*.14;
  c.beginPath();c.moveTo(-s*.11,-s*.52);c.quadraticCurveTo(-s*.22,-s*.38,-s*.2,-s*.14);
  c.quadraticCurveTo(-s*.33,s*.1,-s*.36,s*.44);c.quadraticCurveTo(-s*.24,s*.5,-s*.14,s*.42);
  c.quadraticCurveTo(0,s*.54,s*.14,s*.42);c.quadraticCurveTo(s*.26,s*.52,s*.36,s*.42);
  c.quadraticCurveTo(s*.31,s*.08,s*.2,-s*.14);c.quadraticCurveTo(s*.24,-s*.38,s*.11,-s*.52);c.closePath();c.fill();
  c.shadowBlur=0;
  const pr=rng(811);
  for(let i=0;i<46;i++){
    const a=-.55+pr()*1.5,rad=s*(.5+pr()*.66),px=Math.cos(a)*rad,py=Math.sin(a)*rad*.7+s*.08,sz=s*(.014+.05*pr());
    c.fillStyle=pr()<.5?`rgba(246,252,255,${.35+.55*pr()})`:`rgba(110,185,255,${.22+.5*pr()})`;
    if(pr()<.5&&Math.abs(px)<s*.06&&py>-s*.1&&py<s*.3)continue;
    c.fillRect(px,py,sz,sz);
    if(pr()<.2){c.fillStyle='rgba(6,28,92,.55)';c.fillRect(px+sz*.2,py-sz*.35,sz*.55,sz*.55);}
  }
  bloom(c,-s*.27,-s*.08,s*.16,'rgba(200,240,255,.95)',.95);star4(c,-s*.27,-s*.08,s*.075,'#f6fcff');
  c.restore();
}
function tvAngelCode(c,W,H,t){
  const r=rng(904),hex='0123456789ABCDEF';
  c.save();c.font=`700 15px ${MONO}`;c.textBaseline='top';c.shadowColor='#49a2ff';c.shadowBlur=8;
  for(let b=0;b<14;b++){
    const x=W*(.2+b*.043)+r()*8,speed=16+r()*26,ph=r();
    const head=((t*speed+ph*(H+80))%(H+80))-20;
    for(let k=0;k<7;k++){
      const y=head-k*16;if(y<-16||y>H-20)continue;
      const seed=Math.floor(t*6)*(b+3)+b*97+k*13;
      const ch=hex[Math.floor(rng(seed)()*16)];
      c.fillStyle=k===0?'rgba(246,252,255,.9)':`rgba(160,220,255,${Math.max(.08,.55-k*.07)})`;
      c.fillText(ch,x,y);
    }
  }
  c.restore();
}
function tvAngelLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=TVC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  bg(c,W,H,[[0,'#01040e'],[.35,'#031233'],[.62,'#07235e'],[.85,'#03123a'],[1,'#01040e']]);
  const r=rng(733),hex='0123456789ABCDEF';
  c.save();c.strokeStyle='rgba(90,170,255,.22)';c.lineWidth=1.4;const hz=H*.8;
  for(let i=-8;i<=8;i++){c.beginPath();c.moveTo(W*.5+i*14,hz);c.lineTo(W*.5+i*W*.13,H);c.stroke();}
  for(let i=1;i<=4;i++){const y=hz+(H-hz)*i/4;c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  c.restore();
  const monitor=(mx,my,mw,mh,tilt,kind)=>{
    c.save();c.translate(mx,my);c.rotate(tilt);
    c.fillStyle='#020714';c.strokeStyle='#6fb8ff';c.lineWidth=3;c.shadowColor='#2f86ff';c.shadowBlur=14;
    rr(c,-mw/2,-mh/2,mw,mh,mh*.10);c.fill();c.stroke();c.shadowBlur=0;
    c.strokeStyle='rgba(150,215,255,.35)';c.lineWidth=1.5;rr(c,-mw/2+7,-mh/2+7,mw-14,mh-14,mh*.08);c.stroke();
    const sx=-mw/2+mw*.11,sy=-mh/2+mh*.10,sw=mw*.78,sh=mh*.62;
    c.save();rr(c,sx,sy,sw,sh,8);c.clip();
    c.fillStyle=lin(c,0,sy,0,sy+sh,kind%2?[[0,'#2f86ff'],[1,'#06205e']]:[[0,'#1557e0'],[1,'#041a68']]);c.fillRect(sx,sy,sw,sh);
    c.fillStyle='rgba(0,5,20,.35)';for(let y=sy;y<sy+sh;y+=3)c.fillRect(sx,y,sw,1);
    const sp=tvSprites()[kind%3];c.globalAlpha=.92;c.drawImage(sp,sx+sw*.28,sy+sh*.14,sw*.5,sw*.5);
    c.globalAlpha=1;c.fillStyle='rgba(255,255,255,.12)';c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+sw*.5,sy);c.lineTo(sx+sw*.2,sy+sh);c.lineTo(sx,sy+sh);c.closePath();c.fill();
    c.restore();
    c.fillStyle='#04102c';rr(c,-mw*.22,mh/2,mw*.44,mh*.09,6);c.fill();c.strokeStyle='rgba(120,190,255,.5)';c.lineWidth=2;c.stroke();
    c.fillStyle='#04102c';rr(c,-mw*.34,mh/2+mh*.08,mw*.68,mh*.06,4);c.fill();
    c.restore();
  };
  monitor(W*.165,H*.665,W*.22,H*.33,-.07,0);
  monitor(W*.845,H*.63,W*.24,H*.36,.06,1);
  monitor(W*.70,H*.86,W*.17,H*.25,.03,2);
  c.save();c.lineCap='round';
  const wire=(pts,col,w)=>{c.strokeStyle=col;if(w>3){c.shadowColor=col;c.shadowBlur=12;}c.lineWidth=w;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i+=3)c.bezierCurveTo(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],pts[i+2][0],pts[i+2][1]);c.stroke();};
  wire([[W*.26,H*.72],[W*.34,H*.84],[W*.42,H*.9],[W*.52,H*.82]],'#2f86ff',4);
  wire([[W*.73,H*.7],[W*.66,H*.82],[W*.58,H*.86],[W*.52,H*.82]],'#7fc4ff',3);
  wire([[W*.1,H*.8],[W*.2,H*.92],[W*.36,H*.94],[W*.5,H*.9]],'#0a2f86',6);
  wire([[W*.9,H*.78],[W*.82,H*.93],[W*.68,H*.95],[W*.56,H*.9]],'#124fd6',5);
  wire([[W*.5,H*.82],[W*.46,H*.9],[W*.52,H*.96],[W*.6,H*.99]],'#bfe6ff',2.5);
  c.restore();
  tvAngelFig(c,W*.47,H*.52,H*.43);
  const sp=tvSprites();
  [[.33,.64,42,.9],[.78,.55,50,-.7],[.646,.79,34,.5],[.40,.44,30,-.4]].forEach(([u,v,sz,rot],i)=>{c.save();c.translate(W*u,H*v);c.rotate(rot);c.globalAlpha=.9;c.drawImage(sp[i%3],-sz/2,-sz/2,sz,sz);c.restore();});
  // Light takes form behind the code: hex text overlay in front of the silhouette.
  c.save();c.font=`600 13px ${MONO}`;c.textBaseline='top';
  for(let col=0;col<46;col++){
    const x=24+col*22+r()*6,len=6+Math.floor(r()*12),top=r()*H*.6;
    for(let k=0;k<len;k++){
      const y=top+k*15;if(y>H-26)break;
      c.fillStyle=`rgba(${90+Math.floor(r()*110)},${170+Math.floor(r()*70)},255,${.10+.34*r()})`;
      c.fillText(hex[Math.floor(r()*16)]+(r()<.35?hex[Math.floor(r()*16)]:''),x,y);
    }
  }
  c.font=`700 14px ${MONO}`;
  for(let col=0;col<24;col++){
    const x=W*.2+col*24+r()*8,len=4+Math.floor(r()*7),top=r()*H*.72;
    for(let k=0;k<len;k++){
      const y=top+k*17;if(y>H-26)break;
      c.fillStyle=`rgba(${170+Math.floor(r()*80)},${225+Math.floor(r()*30)},255,${.22+.46*r()})`;
      c.fillText(hex[Math.floor(r()*16)]+(r()<.4?hex[Math.floor(r()*16)]:''),x,y);
    }
  }
  c.restore();
  c.restore();
  return cv;
}
const TV_CACHE={key:'',at:0};
function tvLayers(W,H){
  const now=Date.now(),ready=tvFontReady(),key=W+'x'+H+'|'+ready;
  if(TV_CACHE.key!==key&&(ready||now-TV_CACHE.at>700)){
    TV_CACHE.key=key;TV_CACHE.at=now;
    TV_CACHE.ad=tvAdLayer(W,H);TV_CACHE.blue=tvBlueLayer(W,H);TV_CACHE.bfly=tvButterflyBg(W,H);TV_CACHE.angel=tvAngelLayer(W,H);
  }
  return TV_CACHE;
}
const TV_FLY_BLUE=[{x:.2,y:.3,s:.28,sp:2.6,ph:.4,vx:.03,vy:.02},{x:.5,y:.24,s:.36,sp:3.2,ph:1.7,vx:-.025,vy:.018},{x:.78,y:.34,s:.3,sp:2.9,ph:2.8,vx:-.02,vy:.025},{x:.34,y:.66,s:.24,sp:3.5,ph:4.1,vx:.022,vy:-.02},{x:.62,y:.7,s:.32,sp:3.0,ph:5.2,vx:-.018,vy:-.018},{x:.86,y:.68,s:.22,sp:3.8,ph:3.3,vx:.015,vy:-.022}];
function tvDrawFlies(c,W,H,t,list,alphaMul=1){
  const sp=tvSprites();
  list.forEach((b,i)=>{
    const spd=b.sp||3,ph=b.ph||i;
    const x=(b.x+(b.vx||0)*Math.sin(t*.34+ph)+Math.sin(t*.23*spd+ph)*.045)*W;
    const y=(b.y+(b.vy||0)*Math.sin(t*.29+ph*1.3)+Math.cos(t*.19*spd+ph)*.035)*H;
    const size=(b.s||.3)*H*(.94+.08*Math.sin(t*.8+ph)),flap=.62+.38*Math.abs(Math.sin(t*spd+ph));
    c.save();c.translate(x,y);c.rotate(Math.sin(t*.7+ph)*.16+Math.cos(t*.33+ph)*.08);c.scale(flap,1);c.globalAlpha=.94*alphaMul;c.drawImage(sp[i%sp.length],-size/2,-size/2,size,size);c.restore();
  });
}
function tvMicro(c,W,H,src,strength,seed){
  const r=rng(seed);
  for(let i=0;i<4;i++){const y=r()*H,h=3+r()*14,dx=(r()-.5)*W*.12*strength;c.drawImage(src,0,y,W,h,dx,y,W,h);c.fillStyle=r()<.5?'rgba(200,235,255,.5)':'rgba(1,4,12,.7)';c.fillRect(0,y,W,1+r()*2);}
}
function tvGlitch(c,W,H,A,B,u,dur,t){
  const p=Math.min(1,Math.max(0,u/dur)),step=Math.floor((t||0)*30)+Math.floor(u*50);
  c.drawImage(A,0,0);
  for(let i=0;i<16;i++){
    const r=rng(step*97+i*13+5),y=r()*H,h=4+r()*36,dx=(r()-.5)*W*(.08+.26*Math.sin(Math.PI*p)),src=r()<.28+p*.5?B:A;
    c.drawImage(src,0,y,W,h,dx,y,W,h);
  }
  const r2=rng(step*31+7);
  for(let i=0;i<12;i++){const y=r2()*H;c.fillStyle=r2()<.5?'rgba(170,225,255,.5)':'rgba(1,4,12,.75)';c.fillRect(0,y,W,1+r2()*4);}
  for(let i=0;i<22;i++){const r3=rng(step*57+i*11);const x=r3()*W,y=r3()*H,w=10+r3()*130,h=2+r3()*5;c.fillStyle=r3()<.5?'rgba(240,252,255,.55)':'rgba(2,8,26,.8)';c.fillRect(x,y,w,h);}
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.22*Math.sin(Math.PI*p);c.drawImage(B,5,0);c.restore();
  if(p>.45){c.save();c.globalAlpha=Math.min(.9,(p-.45)*1.5);for(let i=0;i<10;i++){const r=rng(step*71+i*17),y=r()*H,h=6+r()*44;c.drawImage(B,0,y,W,h,(r()-.5)*W*.14,y,W,h);}c.restore();}
}
function tvDrawAd(c,W,H,L,t,pt,still){
  c.drawImage(L.ad,0,0);
  if(still)return;
  const wake=pt<.5?(.10+.08*Math.sin(pt*90))*(1-pt*2):0;
  if(wake>0){c.fillStyle=`rgba(190,230,255,${Math.max(0,wake)})`;c.fillRect(0,0,W,H);}
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.03+.018*Math.sin(t*2.2);c.drawImage(L.ad,0,0);c.restore();
  if(pt>2.85&&pt<2.97){c.save();tvMicro(c,W,H,L.ad,1,Math.floor(pt*90)*7+3);c.fillStyle='rgba(190,232,255,.22)';c.fillRect(0,H*.52,W,2);c.restore();}
  if(pt>5.05&&pt<5.16){c.save();tvMicro(c,W,H,L.ad,.8,Math.floor(pt*90)*11+5);c.fillStyle='rgba(1,4,12,.4)';c.fillRect(0,H*.36,W,3);c.restore();}
}
function tvDrawButterflies(c,W,H,L,t){
  c.drawImage(L.bfly,0,0);
  tvDrawFlies(c,W,H,t,TV_FLY_BLUE,1);
  c.save();const r=rng(Math.floor(t*8)*37+19);for(let i=0;i<16;i++){c.fillStyle=`rgba(246,252,255,${.08+.42*r()})`;c.fillRect(r()*W,r()*H,6+r()*70,1.5+r()*2.5);}c.restore();
}
function tvDrawAngel(c,W,H,L,t){
  c.drawImage(L.angel,0,0);
  const sp=tvSprites();
  [[.332,.64,.14,2.4,.3],[.775,.56,.13,2.8,1.9],[.648,.8,.1,3.1,3.4],[.57,.42,.11,2.6,4.7]].forEach(([u,v,s,spd,ph])=>{const x=(u+Math.sin(t*.4+ph)*.02)*W,y=(v+Math.cos(t*.33+ph*1.4)*.025)*H,size=s*H,flap=.6+.4*Math.abs(Math.sin(t*spd+ph));c.save();c.translate(x,y);c.rotate(Math.sin(t*.6+ph)*.2);c.scale(flap,1);c.globalAlpha=.93;c.drawImage(sp[Math.floor(ph)%3],-size/2,-size/2,size,size);c.restore();});
  c.save();const r=rng(Math.floor(t*5)*29+7);for(let i=0;i<10;i++){c.fillStyle=`rgba(190,232,255,${.06+.22*r()})`;c.fillRect(r()*W,r()*H,8+r()*50,1+r()*2);}c.restore();
  tvAngelCode(c,W,H,t);
}
function tvDrawBlue(c,W,H,L,t){
  c.drawImage(L.blue,0,0);
  const step=Math.floor(t*4);
  for(let i=0;i<9;i++){
    const r=rng(step*53+i*19+2),src=r()<.6?L.ad:L.angel,bx=r()*W*.82,by=r()*H*.8,bw=30+r()*130,bh=8+r()*30;
    c.save();c.globalAlpha=.24+.3*r();c.drawImage(src,bx,by,bw,bh,bx+(r()-.5)*22,by,bw,bh);c.restore();
    c.strokeStyle='rgba(220,245,255,.3)';c.lineWidth=1;c.strokeRect(bx+.5,by+.5,bw,bh);
  }
  const r2=rng(step*23+9);for(let i=0;i<14;i++){c.fillStyle=r2()<.5?'rgba(240,252,255,.5)':'rgba(1,4,12,.6)';c.fillRect(r2()*W,r2()*H,10+r2()*90,1+r2()*3);}
}
function tvCompose(c,W,H,t,still){
  const L=tvLayers(W,H),P=TV_PERIOD,tt=still?0:((t%P)+P)%P;
  c.save();c.clearRect(0,0,W,H);c.fillStyle=TVC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  if(tt<7.4||tt>=14.9)tvDrawAd(c,W,H,L,t,tt>=14.9?tt-14.9:tt,still);
  else if(tt<8.0)tvGlitch(c,W,H,L.ad,L.bfly,tt-7.4,.6,t);
  else if(tt<9.8)tvDrawButterflies(c,W,H,L,t);
  else if(tt<10.3)tvGlitch(c,W,H,L.bfly,L.angel,tt-9.8,.5,t);
  else if(tt<12.8)tvDrawAngel(c,W,H,L,t);
  else if(tt<13.3)tvGlitch(c,W,H,L.angel,L.blue,tt-12.8,.5,t);
  else if(tt<14.3)tvDrawBlue(c,W,H,L,t);
  else tvGlitch(c,W,H,L.blue,L.ad,tt-14.3,.6,t);
  if(!still){const sy=20+((t*46)%(H-40));const sg=c.createLinearGradient(0,sy-24,0,sy+24);sg.addColorStop(0,'rgba(200,235,255,0)');sg.addColorStop(.5,'rgba(200,235,255,.10)');sg.addColorStop(1,'rgba(200,235,255,0)');c.fillStyle=sg;c.fillRect(20,sy-24,W-40,48);}
  tvScan(c,W,H,.16);tvVignette(c,W,H);
  c.restore();tvBezel(c,W,H);
  c.restore();
}
def('pirate-tv-billboard',1024,512,(c,W,H,t,still)=>{tvCompose(c,W||1024,H||512,t||0,!!still);});
// ---------- Pirate TV side sign: live "NO SIGNAL AFTER 3AM" screen ----------
// The narrow north-wall sign under the billboard runs its own 12 s loop:
// blue error screens, the halftone wing, CRT butterflies, and falling letters
// and code with NO SIGNAL AFTER 3AM set in a geometric sci-fi stroke face.
const SIDE_PERIOD=12;
const SIDE_RAIN='01<>[]{}#$%&*+=ABCDEF0123456789NOSIGNALAFTER3M';
const SCIFI={
  N:[[[0,1],[0,0],[1,1],[1,0]]],
  O:[[[.28,0],[.72,0],[1,.26],[1,.74],[.72,1],[.28,1],[0,.74],[0,.26],[.28,0]]],
  S:[[[.94,.14],[.76,0],[.24,0],[.06,.18],[.06,.36],[.24,.5],[.76,.5],[.94,.64],[.94,.82],[.76,1],[.24,1],[.06,.86]]],
  I:[[[.18,0],[.82,0]],[[.5,0],[.5,1]],[[.18,1],[.82,1]]],
  G:[[[.94,.2],[.76,0],[.24,0],[0,.24],[0,.76],[.24,1],[.76,1],[.94,.8],[.94,.54],[.56,.54]]],
  A:[[[0,1],[0,.3],[.3,0],[.7,0],[1,.3],[1,1]],[[0,.62],[1,.62]]],
  L:[[[.12,0],[.12,1],[.9,1]]],
  F:[[[.12,1],[.12,0],[.9,0]],[[.12,.52],[.76,.52]]],
  T:[[[0,0],[1,0]],[[.5,0],[.5,1]]],
  E:[[[.9,1],[.12,1],[.12,0],[.9,0]],[[.12,.5],[.72,.5]]],
  R:[[[.12,1],[.12,0],[.72,0],[.94,.2],[.94,.38],[.72,.54],[.12,.54]],[[.54,.54],[.94,1]]],
  '3':[[[.06,.12],[.26,0],[.74,0],[.94,.18],[.94,.38],[.72,.5],[.38,.5]],[[.72,.5],[.94,.62],[.94,.82],[.74,1],[.26,1],[.06,.88]]],
  M:[[[0,1],[0,0],[.5,.56],[1,0],[1,1]]]
};
function scifiMeasure(text,px,gap=.28){
  const ws=[...text].map(ch=>ch===' '?px*.36:px*.62);
  return ws.reduce((a,b)=>a+b,0)+gap*px*Math.max(0,ws.length-1);
}
function scifiFit(text,maxW,start=62,min=24){
  let px=start;while(px>min&&scifiMeasure(text,px)>maxW)px-=2;return px;
}
function scifiText(c,text,cx,cy,px,opt={}){
  const gap=(opt.gap??.28)*px,cw=px*.62,sp=px*.36,chars=[...text];
  const ws=chars.map(ch=>ch===' '?sp:cw),total=ws.reduce((a,b)=>a+b,0)+gap*Math.max(0,chars.length-1);
  c.save();c.translate(cx,cy);c.transform(1,0,-.1,1,0,0);c.lineJoin='miter';c.lineCap='square';
  const pass=(w,col,blur,alpha,glow)=>{
    c.globalAlpha=alpha;c.lineWidth=w;c.strokeStyle=col;c.shadowColor=glow||'transparent';c.shadowBlur=blur||0;
    let x=-total/2;
    chars.forEach((ch,i)=>{const g=SCIFI[ch];if(g)g.forEach(pl=>{c.beginPath();pl.forEach(([u,v],k)=>{const X=x+u*cw,Y=-px*.5+v*px;if(k)c.lineTo(X,Y);else c.moveTo(X,Y);});c.stroke();});x+=ws[i]+gap;});
  };
  pass(px*.26,'#1b63e8',px*.6,.9,'#3f9bff');
  pass(px*.11,'#9fd6ff',px*.24,1,'#9fd6ff');
  pass(px*.05,'#f6fcff',0,1,null);
  c.restore();return total;
}
function sideClip(c,W,H){rr(c,16,16,W-32,H-32,16);c.clip();}
function sideBezel(c,W,H){
  c.save();c.lineJoin='round';
  rr(c,10,10,W-20,H-20,22);c.strokeStyle='#01030b';c.lineWidth=12;c.stroke();
  rr(c,16,16,W-32,H-32,17);c.strokeStyle='rgba(160,220,255,.55)';c.lineWidth=2;c.stroke();
  rr(c,20,20,W-40,H-40,14);c.strokeStyle='rgba(10,35,110,.95)';c.lineWidth=4;c.stroke();
  const g=c.createLinearGradient(0,0,W*.5,H*.5);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(.5,'rgba(255,255,255,0)');
  c.fillStyle=g;c.beginPath();c.moveTo(20,20);c.lineTo(W*.4,20);c.lineTo(W*.16,H-20);c.lineTo(20,H-20);c.closePath();c.fill();
  c.restore();
}
function sideScan(c,W,H,alpha=.14){
  c.save();c.fillStyle='#01040f';c.globalAlpha=alpha;for(let y=20;y<H-20;y+=3)c.fillRect(18,y,W-36,1);c.restore();
}
function sideVignette(c,W,H){
  c.save();const g=c.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,W*.6);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.75,'rgba(0,0,0,.24)');g.addColorStop(1,'rgba(0,0,0,.68)');
  rr(c,16,16,W-32,H-32,16);c.fillStyle=g;c.fill();c.restore();
}
function sideBlock(c,lines,x,cy,maxW,size=12){
  c.save();c.textAlign='left';c.textBaseline='top';
  const out=[];let hgt=0;
  for(const item of lines){
    const txt=typeof item==='string'?item:item[0],sz=typeof item==='string'?size:item[1],wt=typeof item==='string'?500:(item[2]||600),col=typeof item==='string'?'rgba(236,246,255,.94)':(item[3]||'rgba(236,246,255,.94)');
    c.font=`${wt} ${sz}px ${SANS}`;
    const words=txt.split(' ');let line='',linesOut=[];
    for(const w of words){
      const test=line?line+' '+w:w;
      if(c.measureText(test).width>maxW&&line){linesOut.push(line);line=w;}
      else line=test;
    }
    if(line)linesOut.push(line);
    linesOut.forEach((ln,k)=>{const gap=k===linesOut.length-1?4:0;out.push([ln,sz,wt,col,gap]);hgt+=Math.round(sz*1.32)+gap;});
  }
  let y=cy-hgt/2;
  for(const [ln,sz,wt,col,gap] of out){c.font=`${wt} ${sz}px ${SANS}`;c.fillStyle=col;c.fillText(ln,x,y);y+=Math.round(sz*1.32)+gap;}
  c.restore();
  return y;
}
function sideBsodLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle='#01040e';c.fillRect(0,0,W,H);
  c.save();sideClip(c,W,H);
  bg(c,W,H,[[0,'#01040e'],[.5,'#020a22'],[1,'#01040e']]);
  const panels=[
    {x:W*.19,y:H*.5,w:W*.35,h:H*1.5,rot:-.10,lines:[
      ["Your PC ran into a problem and needs to restart. We're just collecting some error info, and then we'll restart for you.",13,500],
      ["0% complete",17,700],["For more information about this issue and possible fixes, visit https://www.windows.com/stopcode",12,500],
      ["If you call a support person, give them this info:",12,500],["Stop code: MEMORY MANAGEMENT",14,700]]},
    {x:W*.51,y:H*.48,w:W*.34,h:H*1.5,rot:.05,lines:[
      [":(",30,700],["Your device ran into a problem and needs to restart.",14,600],
      ["We're just collecting some error info, and then we'll restart for you.",12,500],
      ["For more information about this issue and possible fixes, visit https://www.windows.com/stopcode",12,500],
      ["If you call a support person, give them this info:",12,500],["Stop code: CRITICAL_PROCESS_DIED",14,700]]},
    {x:W*.82,y:H*.5,w:W*.35,h:H*1.5,rot:-.07,lines:[
      ["Windows has been shut down to prevent damage to your computer.",15,700],["BAD_POOL_HEADER",14,700],
      ["If this is the first time you've seen this Stop error screen, restart your computer.",12,500],
      ["Technical information:",12,600],
      ["*** STOP: 0x0000000A (0x0000000E, 0x00000002, 0x00000000, 0x804E5A0C)",12,500],
      ["Beginning dump of physical memory",12,500],["Physical memory dump complete.",12,500]]}
  ];
  panels.forEach(p=>{
    c.save();c.translate(p.x,p.y);c.rotate(p.rot);
    c.fillStyle=lin(c,0,-p.h/2,0,p.h/2,[[0,'#1a5cf2'],[.45,'#0d44d6'],[1,'#05218f']]);
    c.fillRect(-p.w/2,-p.h/2,p.w,p.h);
    c.fillStyle='rgba(130,190,255,.16)';c.fillRect(-p.w/2,-p.h/2,p.w,p.h*.25);
    c.strokeStyle='rgba(2,10,40,.85)';c.lineWidth=3;c.strokeRect(-p.w/2,-p.h/2,p.w,p.h);
    sideBlock(c,p.lines,-p.w/2+12,0,p.w-24,12);
    c.restore();
  });
  // Broadcast override strip: the matching sci-fi line stamped across the error wall.
  c.save();
  c.translate(W*.5,H*.80);c.rotate(-.035);
  const bw=W*.80,bh=H*.215;
  c.fillStyle='rgba(1,6,26,.9)';c.fillRect(-bw/2,-bh/2,bw,bh);
  c.fillStyle='rgba(26,92,242,.42)';c.fillRect(-bw/2,-bh/2,bw,bh*.22);
  c.strokeStyle='rgba(130,196,255,.92)';c.lineWidth=2;c.strokeRect(-bw/2,-bh/2,bw,bh);
  c.fillStyle='rgba(246,252,255,.92)';c.fillRect(-bw/2+8,bh/2-4,bw-16,2);
  c.font='700 11px '+MONO;c.textBaseline='middle';c.fillStyle='rgba(200,232,255,.9)';
  c.textAlign='left';c.fillText('SIGNALWAVE 88.8 FM',-bw/2+16,-bh/2+10);
  c.textAlign='right';c.fillText('NO CARRIER',bw/2-16,-bh/2+10);
  const px=scifiFit('NO SIGNAL AFTER 3AM',bw*.9,48,24);
  scifiText(c,'NO SIGNAL AFTER 3AM',0,4,px);
  c.restore();
  const vg=c.createLinearGradient(0,0,0,H);vg.addColorStop(0,'rgba(1,4,14,.55)');vg.addColorStop(.16,'rgba(1,4,14,0)');vg.addColorStop(.84,'rgba(1,4,14,0)');vg.addColorStop(1,'rgba(1,4,14,.55)');
  c.fillStyle=vg;c.fillRect(0,0,W,H);
  c.restore();return cv;
}
function sideHalftoneLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle='#0a2a9e';c.fillRect(0,0,W,H);
  c.save();sideClip(c,W,H);
  bg(c,W,H,[[0,'#2a63f0'],[.35,'#3f86ff'],[.72,'#1847d6'],[1,'#0a238e']]);
  for(let y=3;y<H;y+=7){for(let x=(Math.round(y/7)%2?3:0);x<W;x+=7){c.fillStyle=`rgba(8,27,110,${.16+.12*Math.abs(Math.sin((x+y)*.03))})`;c.beginPath();c.arc(x,y,1.5,0,TAU);c.fill();}}
  bloom(c,W*.5,H*.46,W*.52,'rgba(190,230,255,.42)',.85);
  const cx=W*.5,cy=H*.52,s=H*1.18;
  const wing=side=>{
    c.save();c.translate(cx,cy);c.scale(side,1);
    const pth=()=>{c.beginPath();c.moveTo(0,-s*.05);c.bezierCurveTo(s*.10,-s*.42,s*.44,-s*.64,s*.80,-s*.60);
      c.bezierCurveTo(s*.9,-s*.38,s*.74,-s*.22,s*.66,-s*.08);c.bezierCurveTo(s*.54,-s*.12,s*.46,0,s*.42,s*.16);
      c.bezierCurveTo(s*.32,s*.06,s*.18,s*.16,s*.06,s*.28);c.bezierCurveTo(s*.03,s*.16,s*.01,s*.06,0,-s*.05);c.closePath();};
    const wg=lin(c,0,-s*.6,s*.8,0,[[0,'rgba(240,250,255,.62)'],[.45,'rgba(190,226,255,.55)'],[1,'rgba(50,120,250,.38)']]);
    pth();c.fillStyle=wg;c.fill();
    c.save();pth();c.clip();
    for(let y=-s*.7;y<s*.35;y+=s*.045){for(let x=0;x<s*.9;x+=s*.045){c.fillStyle=`rgba(16,52,170,${.14+.16*Math.abs(Math.sin(x*.7+y*.9))})`;c.beginPath();c.arc(x,y,s*.011,0,TAU);c.fill();}}
    c.restore();
    pth();c.strokeStyle='rgba(246,252,255,.94)';c.lineWidth=Math.max(2,s*.015);c.shadowColor='#bfe6ff';c.shadowBlur=s*.05;c.stroke();c.shadowBlur=0;
    c.save();pth();c.clip();
    c.strokeStyle='rgba(240,250,255,.7)';c.lineWidth=Math.max(1.4,s*.009);
    const ribs=[[[.02,-.03],[.3,-.3],[.62,-.46],[.8,-.5]],[[.04,.02],[.28,-.16],[.5,-.26],[.68,-.22]],[[.05,.08],[.24,.02],[.42,.04],[.58,.02]],[[.06,.14],[.2,.14],[.32,.22],[.36,.26]]];
    ribs.forEach(rb=>{c.beginPath();c.moveTo(s*rb[0][0],s*rb[0][1]);c.bezierCurveTo(s*rb[1][0],s*rb[1][1],s*rb[2][0],s*rb[2][1],s*rb[3][0],s*rb[3][1]);c.stroke();});
    const curl=(x,y,r)=>{c.beginPath();c.arc(s*x,s*y,s*r,0,TAU*1.35);c.stroke();};
    curl(.36,-.32,.13);curl(.56,-.36,.09);curl(.3,.08,.08);curl(.22,-.08,.07);
    c.fillStyle='rgba(246,252,255,.95)';
    [[.8,-.57,.022],[.65,-.2,.02],[.48,-.02,.016],[.36,.18,.014]].forEach(([u,v,rd])=>{c.beginPath();c.arc(s*u,s*v,s*rd,0,TAU);c.fill();});
    c.restore();
    c.restore();
  };
  wing(-1);wing(1);
  c.save();c.translate(cx,cy);
  c.fillStyle='rgba(240,250,255,.9)';c.shadowColor='#9fd6ff';c.shadowBlur=s*.06;
  c.beginPath();c.ellipse(0,s*.04,s*.035,s*.20,0,0,TAU);c.fill();
  c.beginPath();c.ellipse(0,-s*.19,s*.05,s*.055,0,0,TAU);c.fill();c.shadowBlur=0;
  c.strokeStyle='rgba(240,250,255,.8)';c.lineWidth=Math.max(1.5,s*.012);
  for(const sd of [-1,1]){c.beginPath();c.moveTo(sd*s*.015,-s*.23);c.quadraticCurveTo(sd*s*.12,-s*.42,sd*s*.24,-s*.45);c.stroke();}
  c.restore();
  [[.2,.2,11],[.8,.2,9],[.44,.8,8],[.9,.74,7]].forEach(([u,v,rd])=>star4(c,W*u,H*v,rd,'#f6fcff'));
  c.restore();return cv;
}
function sideCrtBase(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle='#01030e';c.fillRect(0,0,W,H);
  c.save();sideClip(c,W,H);
  bg(c,W,H,[[0,'#01030e'],[.4,'#041236'],[.75,'#071f56'],[1,'#01030e']]);
  bloom(c,W*.5,H*.62,W*.55,'rgba(40,110,240,.34)',.85);
  for(let x=0;x<W;x+=4){c.fillStyle='rgba(40,100,220,.10)';c.fillRect(x,0,1,H);}
  for(let y=0;y<H;y+=3){c.fillStyle='rgba(0,0,0,.24)';c.fillRect(0,y,W,1);}
  c.restore();return cv;
}
const SIDE_FLIES=[{x:.07,y:.2,s:.34,ph:.3,rot:-.2},{x:.16,y:.68,s:.3,ph:1.4,rot:.15},{x:.29,y:.4,s:.46,ph:2.2,rot:-.1},{x:.41,y:.16,s:.26,ph:3.1,rot:.2},{x:.5,y:.64,s:.4,ph:4,rot:.06},{x:.61,y:.32,s:.3,ph:5,rot:-.14},{x:.71,y:.72,s:.44,ph:.9,rot:.12},{x:.81,y:.24,s:.28,ph:2.7,rot:-.08},{x:.9,y:.56,s:.34,ph:1.9,rot:.16},{x:.96,y:.22,s:.24,ph:3.8,rot:-.15},{x:.25,y:.84,s:.22,ph:5.4,rot:.1},{x:.56,y:.86,s:.24,ph:.6,rot:-.06},{x:.38,y:.52,s:.2,ph:2.9,rot:.2},{x:.78,y:.5,s:.2,ph:4.5,rot:-.12}];
function sideDrawCrt(c,W,H,t,still,L){
  c.drawImage(L.crt,0,0);
  c.save();sideClip(c,W,H);
  const sp=tvSprites();
  SIDE_FLIES.forEach((b,i)=>{
    const x=(b.x+(still?0:Math.sin(t*.5+b.ph)*.02))*W,y=(b.y+(still?0:Math.cos(t*.4+b.ph*1.3)*.03))*H;
    const size=b.s*H,flap=still?1:(.55+.45*Math.abs(Math.sin(t*(2.8+b.ph*.2)+b.ph)));
    c.save();c.translate(x,y);c.rotate(b.rot+(still?0:Math.sin(t*.6+b.ph)*.12));c.scale(flap,1);c.globalAlpha=.9;c.shadowColor='#49a2ff';c.shadowBlur=size*.12;c.drawImage(sp[i%3],-size/2,-size/2,size,size);c.restore();
  });
  c.shadowBlur=0;
  const r=rng(Math.floor((still?0:t)*6)*37+11);
  for(let i=0;i<10;i++){c.fillStyle=`rgba(150,210,255,${.08+.3*r()})`;c.fillRect(r()*W,r()*H,10+r()*80,1.5);}
  c.restore();
}
function sideTitleLayer(W,H,text){
  const cv=canvas(W,H),c=cv.getContext('2d');
  const px=scifiFit(text,W*.84,60);
  scifiText(c,text,W*.5,H*.5,px);
  return cv;
}
function sideDrawRain(c,W,H,t,still,L){
  bg(c,W,H,[[0,'#01040e'],[.45,'#021034'],[1,'#01040e']]);
  const colW=18,rowH=15,n=Math.ceil(W/colW)+1;
  c.save();c.font=`700 14px ${MONO}`;c.textAlign='center';c.textBaseline='top';
  for(let i=0;i<n;i++){
    const r=rng(900+i*73),speed=26+r()*44,phase=r(),len=7+Math.floor(r()*11);
    const head=still?((i*53+r()*40)%H):((t*speed+phase*(H+140))%(H+150))-30;
    for(let k=0;k<len;k++){
      const y=head-k*rowH;if(y<-rowH||y>H)continue;
      const seed=i*97+k*13+Math.floor((still?0:t)*7)*(k%2?3:1);
      const ch=SIDE_RAIN[Math.floor(rng(seed+5)()*SIDE_RAIN.length)];
      const a=k===0?.96:Math.max(.06,.62-k*.055);
      c.fillStyle=k===0?'rgba(242,252,255,.97)':`rgba(${90+k*4},${168+k*6},255,${a})`;
      c.shadowColor='#49a2ff';c.shadowBlur=k===0?10:0;
      c.fillText(ch,i*colW+colW*.5,y);
    }
  }
  c.restore();
  const band=c.createLinearGradient(0,H*.22,0,H*.82);
  band.addColorStop(0,'rgba(1,4,14,0)');band.addColorStop(.26,'rgba(1,4,14,.72)');band.addColorStop(.78,'rgba(1,4,14,.72)');band.addColorStop(1,'rgba(1,4,14,0)');
  c.fillStyle=band;c.fillRect(0,H*.2,W,H*.66);
  c.drawImage(L.title,0,0);
  if(!still){const r2=rng(Math.floor(t*8)*29+3);for(let i=0;i<6;i++){c.fillStyle=`rgba(230,246,255,${.08+.26*r2()})`;c.fillRect(r2()*W,r2()*H,12+r2()*80,1.5);}}
}
const SIDE_CACHE={key:'',at:0,scratch:null};
function sideLayers(W,H){
  const key=W+'x'+H;
  if(SIDE_CACHE.key!==key){
    SIDE_CACHE.key=key;
    SIDE_CACHE.bsod=sideBsodLayer(W,H);
    SIDE_CACHE.half=sideHalftoneLayer(W,H);
    SIDE_CACHE.crt=sideCrtBase(W,H);
    SIDE_CACHE.title=sideTitleLayer(W,H,'NO SIGNAL AFTER 3AM');
    SIDE_CACHE.scratch=canvas(W,H);
  }
  return SIDE_CACHE;
}
function sideCompose(c,W,H,t,still){
  const L=sideLayers(W,H),P=SIDE_PERIOD,tt=still?0:((t%P)+P)%P;
  c.save();c.clearRect(0,0,W,H);c.fillStyle='#01030b';c.fillRect(0,0,W,H);
  c.save();sideClip(c,W,H);
  const scratch=()=>{const g=L.scratch.getContext('2d');g.save();g.clearRect(0,0,W,H);sideDrawRain(g,W,H,t,still,L);g.restore();};
  if(tt<3.1){c.drawImage(L.bsod,0,0);if(!still){const fl=.05+.05*Math.sin(t*21);c.fillStyle=`rgba(190,230,255,${Math.max(0,fl)})`;c.fillRect(0,0,W,H);}}
  else if(tt<3.5)tvGlitch(c,W,H,L.bsod,L.half,tt-3.1,.4,t);
  else if(tt<5.9){const sc=still?1:1+.018*Math.sin(t*1.6);c.save();c.translate(W/2,H/2);c.scale(sc,sc);c.drawImage(L.half,-W/2,-H/2);c.restore();}
  else if(tt<6.25)tvGlitch(c,W,H,L.half,L.crt,tt-5.9,.35,t);
  else if(tt<8.8)sideDrawCrt(c,W,H,t,still,L);
  else if(tt<9.15){scratch();tvGlitch(c,W,H,L.crt,L.scratch,tt-8.8,.35,t);}
  else if(tt<11.7)sideDrawRain(c,W,H,t,still,L);
  else{scratch();tvGlitch(c,W,H,L.scratch,L.bsod,tt-11.7,.3,t);}
  if(!still){const sy=18+((t*44)%(H-36));const sg=c.createLinearGradient(0,sy-24,0,sy+24);sg.addColorStop(0,'rgba(200,235,255,0)');sg.addColorStop(.5,'rgba(200,235,255,.10)');sg.addColorStop(1,'rgba(200,235,255,0)');c.fillStyle=sg;c.fillRect(16,sy-24,W-32,48);}
  sideScan(c,W,H,.15);sideVignette(c,W,H);
  c.restore();sideBezel(c,W,H);
  c.restore();
}
def('pirate-tv-side-sign',1152,368,(c,W,H,t,still)=>{sideCompose(c,W||1152,H||368,t||0,!!still);});
// ---------- Slush House and Melt Garden ----------
// ---------- Slush House billboard: pool water, CRT tote lettering, slushies screen and astral picture ----------
// One 40 s loop in four acts. Act one: two framings of a local pool-water
// painting (assets/slushwave/pool-1.webp, pool-2.webp) cycle behind the
// tote-bag SLUSH HOUSE lettering (wider letter gaps, equal side margins and
// dense vertical CRT lines cut into the bars), with the two slushie cups
// flanking it. The text fades out, then act two gives the slushies their own
// screen: the pink-straw cup and the orange-straw cup bob and sway on a glossy
// slushwave stage under a big striped SLUSHIES word, rising slush bubbles and
// twinkling star sparkles, and every 2.4 s they swing in and tap rims together
// at the centre like a "cheers" clink with a bright star burst and short rays
// at the contact, then swing apart. Act three is the astral picture
// (assets/slushwave/astral.webp: the space photo of a girl with a
// glowing star on her brow and hands around a blue earth, reflected
// horizontally across the y axis, upscaled to 512 x 512 and extended 256 px on
// each side with mirrored wings to fill the 1024 x 512 board), held with a
// soft pulsing glow. Act four is the held-star picture
// (assets/slushwave/held-star.webp: the photo of a glowing hand holding a bright star
// burst under a crescent moon over water, reflected horizontally across the
// y axis, scaled to 512 px high and extended with mirrored wings to fill the
// 1024 x 512 board), held with a warm pulsing glow. Light streaks rush outward from the centre through every switch and
// cruise in the holds, then the board warps back to the pool and the text fades
// in again. Reduced motion holds the first pool frame with the text on. For
// speed every static piece is baked once into a cached canvas (tote foreground,
// slushies stage, slushie cup sprites, star sprite, glow sprite, foreground
// with blue wash and text, caustic shimmer, pool fallback) and each calm frame
// only blits those layers plus a few cheap circles and streaks. The pool
// pictures blit 1:1 (no scaling) outside the warp bursts, the text phase is a
// single alpha blit, and glows use radial gradient fills over small radii,
// which measured cheaper than big scaled sprite blits.
const SL_LOOP=40; // seconds for the full pool -> slushies -> astral -> held star -> pool loop
const SL_SRCS=['assets/slushwave/pool-1.webp','assets/slushwave/pool-2.webp','assets/slushwave/astral.webp','assets/slushwave/held-star.webp'];
const SL_IMGS=[];let SL_LOADED=0;
if(typeof Image!=='undefined')for(const src of SL_SRCS){const im=new Image();im.onload=()=>{SL_LOADED++;};im.src=imgSrc(src);SL_IMGS.push(im);}
function slushImgReady(i){const im=SL_IMGS[i];return !!(im&&im.complete&&im.naturalWidth>0);}
function slushMix(t,still){
  // ast: astral picture weight, st: held-star picture weight, sli: slushies screen weight, txt: text alpha, warp: cyberspace streak strength
  if(still)return {ast:0,st:0,sli:0,txt:1,warp:0};
  const tt=((t%SL_LOOP)+SL_LOOP)%SL_LOOP,sm=u=>u*u*(3-2*u),cl=u=>Math.max(0,Math.min(1,u)),seg=(a,b)=>sm(cl((tt-a)/(b-a)));
  // slushies screen: fade in over the pool, hold, then the astral picture fades in over it
  let sli=0,ast=0,st=0;
  if(tt>=9.8&&tt<11.2)sli=seg(9.8,11.2);
  else if(tt>=11.2&&tt<18.4)sli=1;
  if(tt>=17&&tt<18.4)ast=seg(17,18.4);
  else if(tt>=18.4&&tt<28.4)ast=1;
  // held-star picture fades in over the astral picture, holds, then fades back to pool
  if(tt>=26.8&&tt<28.4)st=seg(26.8,28.4);
  else if(tt>=28.4&&tt<36.4)st=1;
  else if(tt>=36.4&&tt<38.2)st=1-seg(36.4,38.2);
  // the text fades out before the slushies screen and comes back on the pool
  let txt=1;
  if(tt>=8.4&&tt<9.8)txt=1-seg(8.4,9.8);
  else if(tt>=9.8&&tt<38.2)txt=0;
  else if(tt>=38.2&&tt<40)txt=seg(38.2,40);
  // big warp burst through each switch, steady cruise in the slushies and picture holds
  const bump=(c,w)=>Math.max(0,1-Math.abs(tt-c)/w);
  const warp=cl(Math.max(sli*.30,ast*.42,st*.42,sm(bump(10.5,2.4)),sm(bump(17.7,2.4)),sm(bump(27.6,2.4)),sm(bump(37.3,2.4))));
  return {ast,st,sli,txt,warp};
}
const SL_CHEER=2.4,SL_CHEER_AT=.9; // seconds between "cheers" cup taps and the first tap after the slushies screen settles
function slushCheers(u){
  // 0..1 together weight: 1 at the moment the two cups tap rims at the centre, 0 while they sway apart
  const ph=(((u-SL_CHEER_AT)%SL_CHEER)+SL_CHEER)%SL_CHEER,pre=SL_CHEER-ph,sm=v=>v*v*(3-2*v);
  if(ph<.42)return {k:1-sm(ph/.42),ph};
  if(pre<.55)return {k:sm(1-pre/.55),ph};
  return {k:0,ph};
}
function slushPoolB(t,still){
  // second pool framing fades in and out behind the text (a slow camera move)
  if(still)return 0;
  const tt=((t%SL_LOOP)+SL_LOOP)%SL_LOOP,sm=u=>u*u*(3-2*u),seg=(a,b)=>sm(Math.max(0,Math.min(1,(tt-a)/(b-a))));
  if(tt<3.2||tt>=8.6)return 0;
  if(tt<4.6)return seg(3.2,4.6);
  if(tt<7.2)return 1;
  return 1-seg(7.2,8.6);
}
function slushCaustic(W,H){
  // moving pool-light shimmer blitted over the pool frames
  const key='slushcaustic|'+W+'|'+H;
  if(MG_LAYERS[key])return MG_LAYERS[key];
  const pw=W+64,ph=H+64,cv=canvas(pw,ph),g=cv.getContext('2d'),r=rng(909);
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let i=0;i<16;i++){
    g.strokeStyle='rgba(195,244,255,'+(.07+.11*r()).toFixed(3)+')';g.lineWidth=2+r()*5;
    g.beginPath();const y=r()*ph;
    for(let x=-20;x<=pw+20;x+=32){const yy=y+Math.sin(x*.011+i*1.7)*ph*.045+Math.cos(x*.006+i)*ph*.02;x===-20?g.moveTo(x,yy):g.lineTo(x,yy);}
    g.stroke();
  }
  g.restore();MG_LAYERS[key]=cv;return cv;
}
let SL_PARTS=null;
function slushParts(){
  if(SL_PARTS)return SL_PARTS;
  const r=rng(4242),cols=['#ffffff','#c8f4ff','#9fd0ff','#ff9be0','#c9a6ff','#ffe6a8','#8ff0e0'];
  SL_PARTS=[];for(let i=0;i<46;i++)SL_PARTS.push({a:r()*TAU,ph:r(),sp:.22+r()*.5,len:.05+r()*.12,w:.7+r()*2.2,c:cols[Math.floor(r()*cols.length)],al:.35+.6*r()});
  return SL_PARTS;
}
function slushWarp(c,W,H,t,warp,still){
  // shooting-through-cyberspace streaks: particles rush outward from the
  // centre, growing longer and wider as they fly past the viewer
  if(still||warp<=.004)return;
  const cx=W*.5,cy=H*.5,parts=slushParts();
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(const p of parts){
    const u=(((p.ph+t*p.sp)%1)+1)%1,r0=H*(.025+u*u*1.12),r1=r0+H*p.len*(.25+u*1.9)*(.5+warp);
    const ca=Math.cos(p.a),sa=Math.sin(p.a)*.62;
    c.globalAlpha=Math.min(1,u*1.5)*(.22+.62*warp)*p.al;
    c.strokeStyle=p.c;c.lineWidth=p.w*(.35+u*1.8)*(.6+warp*.7);
    c.beginPath();c.moveTo(cx+ca*r0,cy+sa*r0);c.lineTo(cx+ca*r1,cy+sa*r1);c.stroke();
  }
  c.restore();
  // centre glow: a radial gradient fill is cheaper here than a big scaled sprite blit
  bloom(c,cx,H*.46,H*.34,'rgba(150,190,255,'+(.10+.26*warp).toFixed(3)+')',1);
}
function slushDrawPool(c,W,H,t,warp,still){
  const p1=slushImgReady(0),p2=slushImgReady(1);
  if(!p1&&!p2){
    const key='slushpoolfb|'+W+'|'+H;let fb=MG_LAYERS[key];
    if(!fb){fb=canvas(W,H);poolWater(fb.getContext('2d'),W,H,141);MG_LAYERS[key]=fb;}
    c.drawImage(fb,0,0,W,H);return;
  }
  // Calm frames blit the pool pictures 1:1 (no scaling, almost free). Only the
  // cyberspace warp zooms the water in, so scaling happens during the bursts.
  const zb=slushPoolB(t,still),z=1+.58*warp,cw=Math.round(W*z),chh=Math.round(H*z),ox=Math.round(W*.5-cw*.5),oy=Math.round(H*.5-chh*.5);
  const blit=(im,alpha)=>{if(alpha<=.001)return;c.globalAlpha=Math.max(0,Math.min(1,alpha));c.drawImage(im,ox,oy,cw,chh);};
  c.save();
  // the second pool framing fades in and out 1:1 behind the text
  if(p1)blit(SL_IMGS[0],1);
  if(p2)blit(SL_IMGS[1],p1?zb:1);
  c.restore();
  // one drifting pool-light shimmer pass over the water frames
  const caus=slushCaustic(W,H);
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.5;
  c.drawImage(caus,Math.round(-32+Math.sin(t*.41)*14),Math.round(-32+Math.cos(t*.33)*10));
  c.restore();
}
function slushDrawAstral(c,W,H,t,ast,warp,still){
  const A=Math.max(0,Math.min(1,ast));
  if(!slushImgReady(2)){
    // cached dark space fallback while the astral image loads
    const key='slushastralfb|'+W+'|'+H;let fb=MG_LAYERS[key];
    if(!fb){fb=canvas(W,H);const g=fb.getContext('2d');bg(g,W,H,[[0,'#0c1030'],[.5,'#1c2464'],[1,'#05061a']]);bloom(g,W*.5,H*.5,H*.5,'rgba(90,120,220,.35)',1);MG_LAYERS[key]=fb;}
    c.save();c.globalAlpha=A;c.drawImage(fb,0,0);c.restore();return;
  }
  const tt=((t%SL_LOOP)+SL_LOOP)%SL_LOOP,hold=still?0:Math.max(0,Math.min(1,(tt-18.4)/8.4));
  const z=1.04+.05*hold+.16*warp,cw=Math.round(W*z),chh=Math.round(H*z);
  c.save();c.globalAlpha=A;
  c.drawImage(SL_IMGS[2],Math.round(W*.5-cw*.5),Math.round(H*.5-chh*.5),cw,chh);
  // soft pulsing glow over the picture so the board feels alive
  c.globalCompositeOperation='screen';
  bloom(c,W*.5,H*.44,H*(.26+.03*Math.sin(t*.9)),'rgba(120,160,255,'+(A*(still?.08:.08+.05*Math.sin(t*.9))).toFixed(3)+')',1);
  c.restore();
}
function slushDrawStar(c,W,H,t,st,warp,still){
  const A=Math.max(0,Math.min(1,st));
  if(!slushImgReady(3)){
    // cached night-water fallback while the held-star image loads
    const key='slushstarfb|'+W+'|'+H;let fb=MG_LAYERS[key];
    if(!fb){fb=canvas(W,H);const g=fb.getContext('2d');bg(g,W,H,[[0,'#101a3a'],[.55,'#2a3a6a'],[1,'#0a1230']]);bloom(g,W*.5,H*.44,H*.46,'rgba(255,236,214,.38)',1);MG_LAYERS[key]=fb;}
    c.save();c.globalAlpha=A;c.drawImage(fb,0,0);c.restore();return;
  }
  const tt=((t%SL_LOOP)+SL_LOOP)%SL_LOOP,hold=still?0:Math.max(0,Math.min(1,(tt-28.4)/8));
  const z=1.04+.05*hold+.16*warp,cw=Math.round(W*z),chh=Math.round(H*z);
  c.save();c.globalAlpha=A;
  c.drawImage(SL_IMGS[3],Math.round(W*.5-cw*.5),Math.round(H*.5-chh*.5),cw,chh);
  // warm pulsing glow over the picture so the board feels alive
  c.globalCompositeOperation='screen';
  bloom(c,W*.5,H*.46,H*(.26+.03*Math.sin(t*.9)),'rgba(255,232,214,'+(A*(still?.08:.08+.05*Math.sin(t*.9))).toFixed(3)+')',1);
  c.restore();
}
function slushCupSprite(kind,sh){
  // cached slushie cup sprite (kind 0: pink straw, kind 1: orange straw) with room for tilting
  const key='slushcup|'+kind+'|'+Math.round(sh);
  if(MG_LAYERS[key])return MG_LAYERS[key];
  const w=Math.ceil(2.4*sh),h=Math.ceil(3.3*sh),oy=Math.round(h*.57);
  const cv=canvas(w,h),g=cv.getContext('2d');
  g.translate(Math.round(w*.5),oy);
  slushCup(g,0,0,sh,kind?{straw:'#ff8a4f',body1:'#ffe0fb',body2:'#6f7de8',body3:'#7a3fd6',dome1:'#ffd6f2',dome2:'#6a62e6'}:{straw:'#ff58b8'});
  MG_LAYERS[key]={cv,w,oy};return MG_LAYERS[key];
}
function slushStarSprite(){
  const key='slushstar';
  if(MG_LAYERS[key])return MG_LAYERS[key];
  const cv=canvas(48,48),g=cv.getContext('2d');
  bloom(g,24,24,22,'rgba(220,240,255,.55)',1);
  g.fillStyle='#f6fcff';g.beginPath();g.moveTo(24,3);g.quadraticCurveTo(27,21,45,24);g.quadraticCurveTo(27,27,24,45);g.quadraticCurveTo(21,27,3,24);g.quadraticCurveTo(21,21,24,3);g.closePath();g.fill();
  MG_LAYERS[key]=cv;return cv;
}
let SL_SPARKS=null;
function slushSliSparks(){
  if(SL_SPARKS)return SL_SPARKS;
  const r=rng(7311),cols=['#ffffff','#ffd6f4','#c8f4ff','#ffe6a8'];
  SL_SPARKS=[];
  for(let i=0;i<22;i++){const star=i<8;SL_SPARKS.push({k:star?0:1,x:star?.13+r()*.74:.16+r()*.68,y:star?.30+r()*.34:.42+r()*.46,ph:r()*TAU,spd:.10+r()*.18,r:star?.03+r()*.03:.006+r()*.010,al:.5+r()*.5,c:cols[Math.floor(r()*cols.length)]});}
  return SL_SPARKS;
}
function slushSliLayer(W,H){
  // static slushies screen: slushwave stage, glows, water band, SLUSHIES word, tagline
  const key='slushsli|'+W+'|'+H;
  if(MG_LAYERS[key])return MG_LAYERS[key];
  const cv=canvas(W,H),g=cv.getContext('2d');
  bg(g,W,H,[[0,'#151f7a'],[.34,'#2f32b4'],[.6,'#7c46dc'],[.8,'#3a2aa0'],[1,'#130b48']]);
  bloom(g,W*.5,H*.52,H*.62,'rgba(255,120,220,.22)',1);
  bloom(g,W*.14,H*.26,H*.36,'rgba(120,230,255,.22)',1);
  bloom(g,W*.86,H*.28,H*.36,'rgba(255,170,235,.20)',1);
  const r=rng(5150);g.save();for(let i=0;i<70;i++){g.fillStyle='rgba(240,248,255,'+(.15+.5*r()).toFixed(2)+')';const s=r()<.85?1.5:2.6;g.fillRect(Math.round(r()*W),Math.round(r()*H*.92),s,s);}g.restore();
  // glossy slush stage: wavy water band and soft shadows under the cups
  const hy=H*.775;g.save();
  const wg=g.createLinearGradient(0,hy-.10*H,0,H);wg.addColorStop(0,'rgba(200,230,255,0)');wg.addColorStop(.28,'rgba(150,190,255,.26)');wg.addColorStop(1,'rgba(36,18,116,.6)');g.fillStyle=wg;g.fillRect(0,hy-.10*H,W,H-hy+.10*H);
  g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let i=0;i<9;i++){g.strokeStyle='rgba(205,244,255,'+(.09+.13*r()).toFixed(2)+')';g.lineWidth=4+r()*9;g.beginPath();const y=hy+i*H*.024+r()*H*.02;for(let x=-20;x<=W+20;x+=48){const yy=y+Math.sin(x*.012+i*1.9)*H*.018+Math.cos(x*.007+i)*H*.01;x===-20?g.moveTo(x,yy):g.lineTo(x,yy);}g.stroke();}
  g.restore();
  for(const cx of [W*.33,W*.67])bloom(g,cx,H*.865,H*.14,'rgba(190,220,255,.22)',1);
  // brand overline, big striped SLUSHIES word, small katakana and tagline
  const opx=fitPx(g,'SLUSHWAVE',s=>`900 ${s}px ${SANS}`,W*.30,46,20);
  neon(g,'SLUSHWAVE',W*.5,H*.052,opx,SANS,'#ff5bd0',{fill:true,glow:18,core:'#fff8ff',weight:900});
  const px=mgFit('SLUSHIES',W*.64,220,56,.42,1.08),st=Math.round((H*.23/px)*100)/100;
  const sp=mgSprite('SLUSHIES',px,st,true),dk=mgGlowSprite('SLUSHIES',px,st,'#0a0e46',px*.38,1.08,.42);
  g.save();g.globalAlpha=.94;g.drawImage(dk.cv,Math.round(W*.5-sp.w*.5-dk.pad),Math.round(H*.19-sp.h*.5-dk.pad));g.restore();
  mgTote(g,'SLUSHIES',W*.5,H*.19,px,{stretch:st,amp:px*.11,glow:'#ffd0f6',glowBlur:px*.24,wide:1.08,gapR:.42});
  tracked(g,'MELT INTO THE NIGHT  ·  SLUSHWAVE',W*.5,H*.955,15,SANS,'#f4f8ff',5,'#ff8ce0',6);
  MG_LAYERS[key]=cv;return cv;
}
function slushDrawSli(c,W,H,t,sli,still){
  // the slushies' own moment: two big cups bob and sway, then swing in and tap rims like a "cheers" clink
  if(sli<=.002)return;
  const A=Math.max(0,Math.min(1,sli)),stage=slushSliLayer(W,H),cupA=slushCupSprite(0,H*.19),cupB=slushCupSprite(1,H*.18),star=slushStarSprite();
  const tt=still?0:(((t%SL_LOOP)+SL_LOOP)%SL_LOOP),u=still?0:tt-11.2;
  const ch=still?{k:0,ph:0}:slushCheers(u),k=ch.k;
  c.save();c.globalAlpha=A;c.drawImage(stage,0,0);
  // soft pulsing colour glows behind the cups, brighter at the clink
  c.save();c.globalCompositeOperation='screen';
  bloom(c,W*.33+k*W*.06,H*.62,H*.24,'rgba(255,140,230,'+(A*(.22+.10*(.5+.5*Math.sin(u*2.1))+.16*k)).toFixed(3)+')',1);
  bloom(c,W*.67-k*W*.06,H*.62,H*.24,'rgba(120,220,255,'+(A*(.20+.10*(.5+.5*Math.sin(u*1.7+1.7))+.16*k)).toFixed(3)+')',1);
  c.restore();
  const cup=(sp,cx,cy,rot,ph,amp)=>{c.save();c.translate(cx+(still?0:Math.sin(u*1.3+ph)*W*.006*(1-k)),cy+(still?0:Math.sin(u*2.2+ph)*amp));c.rotate(rot+(still?0:Math.sin(u*1.6+ph)*.055*(1-k*.8)));c.drawImage(sp.cv,Math.round(-sp.w*.5),Math.round(-sp.oy));c.restore();};
  cup(cupA,W*.33+k*W*.085,H*.64-k*H*.012,-.15+k*.47,0,H*.022);
  cup(cupB,W*.67-k*W*.085,H*.64-k*H*.012,.15-k*.47,1.4,H*.020);
  // clink flash: a cached star burst and short rays at the point where the rims meet
  if(!still&&k>.5){
    const ck=Math.max(0,(k-.5)/.5),mx=W*.5,my=H*.5,sz=Math.round(H*(.09+.13*ck));
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=A*ck;
    c.drawImage(star,Math.round(mx-sz*.5),Math.round(my-sz*.5),sz,sz);
    c.strokeStyle='rgba(240,250,255,'+(.8*ck).toFixed(3)+')';c.lineWidth=2.2;c.lineCap='round';
    for(let i=0;i<6;i++){const a=-Math.PI*.9+i*Math.PI*.36,r0=H*(.045+.035*ck),r1=r0+H*.05*ck;c.beginPath();c.moveTo(mx+Math.cos(a)*r0,my+Math.sin(a)*r0*.8);c.lineTo(mx+Math.cos(a)*r1,my+Math.sin(a)*r1*.8);c.stroke();}
    c.restore();
  }
  // twinkling star sparkles and rising slush bubbles
  const sp=slushSliSparks();
  c.save();
  for(const q of sp){
    if(q.k===0){const sz=Math.round(q.r*H),cx=W*q.x+Math.sin((u+q.ph)*1.3)*W*.01,cy=H*q.y+Math.cos((u+q.ph)*1.1)*H*.012;c.globalAlpha=A*(still?.7:.35+.55*Math.abs(Math.sin((u+q.ph)*2.2)))*q.al;c.drawImage(star,Math.round(cx-sz*.5),Math.round(cy-sz*.5),sz,sz);}
    else{const p=still?.45:(((q.ph+u*q.spd)%1)+1)%1,cx=W*q.x+Math.sin((u+q.ph)*1.3)*W*.012,cy=H*(q.y-p*.16);c.globalAlpha=A*(.2+.45*Math.sin(Math.PI*p))*q.al;c.fillStyle=q.c;c.beginPath();c.arc(Math.round(cx),Math.round(cy),Math.round(q.r*H*10)/10,0,TAU);c.fill();}
  }
  c.restore();
  c.restore();
}
function slushFgLayer(W,H){
  // static front layer: readable blue wash, tote lettering with CRT lines,
  // overline, big kana, tagline and the two flanking slushies. One cached
  // canvas faded as a whole, so the text phase costs one alpha blit.
  const key='slushfg|'+W+'|'+H;
  if(MG_LAYERS[key])return MG_LAYERS[key];
  const cv=canvas(W,H),g=cv.getContext('2d');
  // readable blue wash over the pool water while the text shows
  g.fillStyle=lin(g,0,0,0,H,[[0,'rgba(10,14,62,.30)'],[.26,'rgba(14,20,84,.10)'],[.5,'rgba(10,14,62,.16)'],[.78,'rgba(10,12,56,.24)'],[1,'rgba(6,6,38,.46)']]);g.fillRect(0,0,W,H);
  // small pink SLUSHWAVE overline kept for the brand
  const opx=fitPx(g,'SLUSHWAVE',s=>`900 ${s}px ${SANS}`,W*.30,46,20);
  neon(g,'SLUSHWAVE',W*.5,H*.058,opx,SANS,'#ff5bd0',{fill:true,glow:18,core:'#fff8ff',weight:900});
  // SLUSH HOUSE in the wavy striped tote-bag face, with wider letter gaps,
  // equal side margins (about the same as the letter gaps) and dense vertical
  // CRT lines. The rows span W*.80 so the slushies fit in the side margins.
  const px=Math.min(mgFit('SLUSH',W*.80,240,60,.42,1.08),mgFit('HOUSE',W*.80,240,60,.42,1.08));
  const st=Math.round((H*.26/px)*100)/100;
  // soft dark navy halo behind each word so the white striped bars stay
  // readable over the bright pool water
  for(const [txt,cy] of [['SLUSH',H*.236],['HOUSE',H*.526]]){
    const sp=mgSprite(txt,px,st,true),dk=mgGlowSprite(txt,px,st,'#0a0e46',px*.38,1.08,.42);
    g.save();g.globalAlpha=.94;g.drawImage(dk.cv,Math.round(W*.5-sp.w*.5-dk.pad),Math.round(cy-sp.h*.5-dk.pad));g.restore();
  }
  mgTote(g,'SLUSH',W*.5,H*.236,px,{stretch:st,amp:px*.11,glow:'#ffd0f6',glowBlur:px*.24,wide:1.08,gapR:.42});
  mgTote(g,'HOUSE',W*.5,H*.526,px,{stretch:st,amp:px*.11,glow:'#8fe6ff',glowBlur:px*.24,wide:1.08,gapR:.42});
  // big katakana about the same height as the English block letters, warm
  // cream with a dark halo so it reads on the pool water
  kanaFit(g,'スラッシュウェイブ',W*.5,H*.797,W*.80,H*.30,'#ffeccb',.2,{weight:.11,glow:.2,outline:'rgba(8,14,70,.82)',outlineW:.055});
  tracked(g,'MELT INTO THE NIGHT  ·  SLUSHWAVE',W*.5,H*.95,15,SANS,'#f4f8ff',5,'#ff8ce0',6);
  // slushies flank the lettering in the side margins so the letters stay clear
  slushCup(g,W*.048,H*.525,H*.11,{straw:'#ff58b8'});
  slushCup(g,W*.952,H*.53,H*.105,{straw:'#ff8a4f',body1:'#ffe0fb',body2:'#6f7de8',body3:'#7a3fd6',dome1:'#ffd6f2',dome2:'#6a62e6'});
  MG_LAYERS[key]=cv;return cv;
}
function slushHouseCompose(c,W,H,t,still){
  const tt=still?0:(((t%SL_LOOP)+SL_LOOP)%SL_LOOP),M=slushMix(t,still);
  c.save();c.clearRect(0,0,W,H);
  // 1) pool water act behind the text and under the slushies screen fade-in
  // (skipped while the slushies screen or a picture fully covers the board)
  if(M.ast<1&&M.st<1&&!(M.sli>=.999&&tt<18.4))slushDrawPool(c,W,H,tt,M.warp,still);
  // 2) slushies screen: the two cups get their own moment on the slideshow
  if(M.sli>0)slushDrawSli(c,W,H,tt,M.sli,still);
  // 3) astral picture act (fades in over the slushies screen, held under the held-star picture)
  if(M.ast>0)slushDrawAstral(c,W,H,tt,M.ast,M.warp,still);
  // 3b) held-star picture act (fades in over the astral picture, fades back to pool)
  if(M.st>0)slushDrawStar(c,W,H,tt,M.st,M.warp,still);
  // 4) cyberspace streaks rush over the scenes while switching and holding
  slushWarp(c,W,H,tt,M.warp,still);
  // 5) readable blue wash, tote lettering, kana, slushies and tagline fade out
  // before the slushies screen: one cached alpha blit
  if(M.txt>.002){c.save();c.globalAlpha=M.txt;c.drawImage(slushFgLayer(W,H),0,0);c.restore();}
  // 6) pink frame border (a plain stroked stroke with glow is cheaper than a full blit)
  frameBorder(c,W,H,'#ff8ce0',10);
  c.restore();
}
def('slush-house-billboard',1024,512,(c,W,H,t,still)=>{slushHouseCompose(c,W||1024,H||512,t||0,!!still);});
def('slush-house-facade',512,256,(c,W,H)=>{
  poolWater(c,W,H,141);
  const sp=fitText(c,'Slushwave',s=>`italic 700 ${s}px ${SERIF}`,W*.76,104,.18);
  serifItalic(c,'Slushwave',W*.5,H*.43,sp,[[0,'#eafcff'],[.35,'#7fd0ff'],[.75,'#1844b8'],[1,'#0c2c86']],{glow:'#bff4ff',outline:'#0a2a72'});
  tracked(c,'SLUSH HOUSE',W*.5,H*.86,24,SANS,'#ffffff',9,'#63d9ff',8);
  frameBorder(c,W,H,'#a9e8ff',8);
});
// ---------- Slushwave Melt Garden billboards: three layers ----------
// The three Melt Garden boards (the giant hill billboard, the two vertical
// blades and the raised pool-water sign) share one calm slushwave loop.
// Layer 1 (under the text): night-blue dream scene with a distant blue city,
// vertical light threads, a glowing horizon line, soft gesture lines and large
// meditating buddha silhouettes that softly fade.
// Layer 2 (middle): MELT in the tall white pixel-block "VIP" face, stretched to
// huge letters across the top, GARDEN underneath in the same stretched face
// (the blades and the raised sign keep SLUSH/WAVE and SLUSHWAVE), and the
// katakana signature set large. The top slices wave and glitch.
// Layer 3 (top, over the text): pink lotus in the corner, a giant blue crystal
// lotus covering about a third of the board, a white lotus, shiny spheres and
// soft perspective gesture lines. Each lotus fades at a different moment. The
// original pink lotus and two dolphins stay. Reduced motion holds t = 0.
// For speed, every static part (sky, city, horizon, foliage, threads, buddha
// silhouette, spheres, crystal lotus, gesture lines, text glow and frame) is
// baked once into a cached canvas and blitted with drawImage on each frame.
const MG_PERIOD=12;
const MGF={ // 5 x 9 pixel-block glyphs for the tall VIP-style display face
 S:['01111','11000','11000','11000','01110','00011','00011','00011','11110'],
 L:['10000','10000','10000','10000','10000','10000','10000','10000','11111'],
 U:['10001','10001','10001','10001','10001','10001','10001','10011','01110'],
 H:['10001','10001','10001','10001','11111','10001','10001','10001','10001'],
 W:['10001','10001','10001','10001','10101','10101','11011','10001','10001'],
 A:['01110','10001','10001','10001','11111','10001','10001','10001','10001'],
 V:['10001','10001','10001','10001','10001','10001','01010','01010','00100'],
 E:['11111','10000','10000','10000','11110','10000','10000','10000','11111'],
 M:['10001','11011','10101','10101','10001','10001','10001','10001','10001'],
 T:['11111','00100','00100','00100','00100','00100','00100','00100','00100'],
 G:['01110','10001','10000','10000','10111','10001','10001','10001','01110'],
 R:['11110','10001','10001','10001','11110','10100','10010','10001','10001'],
 D:['11110','10001','10001','10001','10001','10001','10001','10001','11110'],
 N:['10001','11001','11001','10101','10101','10011','10011','10001','10001'],
 O:['01110','10001','10001','10001','10001','10001','10001','10001','01110'],
 ' ':['00000','00000','00000','00000','00000','00000','00000','00000','00000']
};
function mgWidth(text,px,gap=.16,wide=1){const chars=[...text];let w=0;for(const ch of chars)w+=ch===' '?px*.32*wide:px*.45*wide;return w+px*gap*Math.max(0,chars.length-1);}
function mgFit(text,maxW,start=160,min=24,gap=.16,wide=1){let px=start;while(px>min&&mgWidth(text,px,gap,wide)>maxW)px-=2;return px;}
const MG_CACHE={},MG_GHOST={},MG_LOTUS={},MG_LAYERS={},MG_BUDDHA={},MG_ORB={},MG_CRYSTAL={};
function mgSprite(text,px,stretch=1,stripe=false,wide=1,gapR=.16){
  const key=text+'|'+px+'|'+stretch+'|'+(stripe?1:0)+'|'+wide+'|'+gapR;
  if(MG_CACHE[key])return MG_CACHE[key];
  const cellW=px*.09*wide,cellH=(px*stretch)/9,gap=px*gapR,pad=px*.04,chars=[...text];
  const w=Math.ceil(mgWidth(text,px,gapR,wide)+pad*2),h=Math.ceil(px*stretch+pad*2);
  const cv=canvas(w,h),g=cv.getContext('2d');g.fillStyle='#ffffff';
  let x=pad;
  for(const ch of chars){
    if(ch!==' '){
      const rows=MGF[ch]||MGF[' '],cw=stripe?cellW*.78:cellW+.7,off=stripe?cellW*.11:0;
      for(let r=0;r<9;r++)for(let col=0;col<5;col++)if(rows[r][col]==='1')g.fillRect(x+col*cellW+off,pad+r*cellH,cw,cellH+.7);
      x+=px*.45*wide+gap;
    }else x+=px*.32*wide+gap;
  }
  g.globalCompositeOperation='source-in';
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffffff');gr.addColorStop(.5,'#f0fbff');gr.addColorStop(1,'#cde8ff');g.fillStyle=gr;g.fillRect(0,0,w,h);
  if(stripe){
    // dense vertical CRT lines cut into the white bars (Slushwave 3 CRT
    // reference): dark-blue bars separated by thin pale scanline gaps
    g.globalCompositeOperation='source-atop';
    const per=Math.max(5,px*.058);
    for(let x=0;x<w;x+=per){
      g.fillStyle='rgba(54,86,214,.60)';g.fillRect(x,0,per*.40,h);
      g.fillStyle='rgba(160,200,255,.55)';g.fillRect(x+per*.40,0,Math.max(1,per*.10),h);
    }
  }
  MG_CACHE[key]={cv,w,h};
  return MG_CACHE[key];
}
function mgGhost(text,px,color,stretch=1,wide=1,gapR=.16){
  const key=text+'|'+px+'|'+color+'|'+stretch+'|'+wide+'|'+gapR;
  if(MG_GHOST[key])return MG_GHOST[key];
  const sp=mgSprite(text,px,stretch,false,wide,gapR),cv=canvas(sp.w,sp.h),g=cv.getContext('2d');
  g.drawImage(sp.cv,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,sp.w,sp.h);
  MG_GHOST[key]=cv;return cv;
}
function mgGlowSprite(text,px,stretch,glow,blur,wide=1,gapR=.16){
  const key=text+'|'+px+'|'+stretch+'|'+glow+'|'+Math.round(blur)+'|'+wide+'|'+gapR;
  if(MG_GHOST['g|'+key])return MG_GHOST['g|'+key];
  const sp=mgSprite(text,px,stretch,false,wide,gapR),pad=Math.ceil(blur*1.5+px*.1);
  const cv=canvas(sp.w+pad*2,sp.h+pad*2),g=cv.getContext('2d');
  g.shadowColor=glow;g.shadowBlur=blur;g.drawImage(sp.cv,pad,pad);g.drawImage(sp.cv,pad,pad);
  MG_GHOST['g|'+key]={cv,pad};return MG_GHOST['g|'+key];
}
function mgSliceDx(i,n,t,amp){
  const v=i/(n-1),top=Math.pow(1-v,1.3); // movement grows toward the top of the letters
  return (Math.sin(t*2.2-i*.62)*.62+Math.sin(t*1.15+i*.31+.7)*.38)*amp*top*2;
}
function mgGlitch(t,still){
  if(still)return 0;
  const tt=((t%MG_PERIOD)+MG_PERIOD)%MG_PERIOD;
  let g=.14; // steady faint top shimmer
  for(const b of [0,4.2,8.1]){const d=tt-b;if(d>=0&&d<.22)g=Math.max(g,Math.sin(Math.PI*d/.22));}
  return g;
}
function mgWave(c,text,cx,cy,px,t,still,opt={}){
  const {amp=px*.095,stretch=1,slices=Math.round(16*Math.max(1,stretch*.8)),alpha=1,glow='#7fe9ff',glowBlur=px*.2,glitch=0,wide=1,gapR=.16}=opt;
  const sp=mgSprite(text,px,stretch,false,wide,gapR),{cv,w,h}=sp,x0=cx-w*.5,y0=cy-h*.5,sh=h/slices;
  const gs=mgGlowSprite(text,px,stretch,glow,glowBlur,wide,gapR);
  c.save();c.globalAlpha=alpha*.55;c.drawImage(gs.cv,Math.round(x0-gs.pad),Math.round(y0-gs.pad));c.restore();
  if(!still&&glitch>0){
    const g1=mgGhost(text,px,'#ff6ad5',stretch,wide,gapR),g2=mgGhost(text,px,'#5fe6ff',stretch,wide,gapR),band=Math.ceil(h*.55),off=px*.035*glitch;
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=alpha*.5;
    for(let i=0;i<slices;i++){const sy=i*sh;if(sy>=band)break;
      const dx=mgSliceDx(i,slices,t,amp),dy=Math.min(Math.ceil(sh)+1,h-sy);
      c.drawImage(g1,0,sy,w,dy,Math.round(x0+dx-off),Math.round(y0+sy),w,dy);
      c.drawImage(g2,0,sy,w,dy,Math.round(x0+dx+off),Math.round(y0+sy),w,dy);
    }
    c.restore();
  }
  c.save();c.globalAlpha=alpha;
  for(let i=0;i<slices;i++){
    const sy=i*sh,dy=Math.min(Math.ceil(sh)+1,h-sy);
    let dx=mgSliceDx(i,slices,t,amp);
    if(!still&&glitch>0&&i<Math.ceil(slices*.6)){
      const step=Math.floor((t+.04)/.11),r=rng(step*97+i*31+5);
      if(r()<.5*glitch)dx+=(r()*2-1)*amp*2.2*glitch;
    }
    c.drawImage(cv,0,sy,w,dy,Math.round(x0+dx),Math.round(y0+sy),w,dy);
  }
  c.restore();
  return {w,h};
}
function mgTote(c,text,cx,cy,px,opt={}){
  // Wavy striped tote-bag lettering (from the SLUSHWAVE tote graphic): white
  // pixel-block glyphs cut into vertical stripes, each slice shifted sideways
  // along the height so the bars wave. Used on the Slush House billboard.
  const {stretch=1,amp=px*.14,glow='#9fe6ff',glowBlur=px*.22,t=0,slices=Math.max(12,Math.round(15*Math.max(.7,stretch))),alpha=1,wide=1,gapR=.16}=opt;
  const sp=mgSprite(text,px,stretch,true,wide,gapR),{cv,w,h}=sp,x0=cx-w*.5,y0=cy-h*.5,sh=h/slices;
  const gs=mgGlowSprite(text,px,stretch,glow,glowBlur,wide,gapR);
  c.save();c.globalAlpha=alpha*.6;c.drawImage(gs.cv,Math.round(x0-gs.pad),Math.round(y0-gs.pad));c.restore();
  c.save();c.globalAlpha=alpha;
  for(let i=0;i<slices;i++){
    const v=i/(slices-1),sy=i*sh,dy=Math.min(Math.ceil(sh)+1,h-sy);
    const dx=(Math.sin(v*5.6+t*1.3)*.7+Math.sin(v*2.4+t*.8+.9)*.3)*amp*(.6+.4*Math.sin(Math.PI*v));
    c.drawImage(cv,0,sy,w,dy,Math.round(x0+dx),Math.round(y0+sy),w,dy);
  }
  c.restore();
  return {w,h};
}
function mgBuddhaSprite(s,glow){
  const key=Math.round(s)+'|'+(glow||'');
  if(MG_BUDDHA[key])return MG_BUDDHA[key];
  const sz=Math.ceil(s*2.7),ox=Math.ceil(s*1.35),oy=Math.ceil(s*1.8);
  const cv=canvas(sz,sz),g=cv.getContext('2d');
  bloom(g,ox,oy-s*.56,s*1.15,glow||'rgba(70,150,255,.42)',.85);
  g.save();g.translate(ox,oy);g.scale(s,s);
  const body='#040b2c';g.fillStyle=body;g.strokeStyle=body;g.lineJoin='round';g.lineCap='round';
  // lotus seat and crossed legs
  g.beginPath();g.ellipse(0,-.10,.47,.115,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(0,-.165,.36,.10,0,0,TAU);g.fill();
  // torso
  g.beginPath();g.moveTo(-.185,-.43);g.quadraticCurveTo(-.13,-.48,-.055,-.46);g.lineTo(.055,-.46);g.quadraticCurveTo(.13,-.48,.185,-.43);
  g.quadraticCurveTo(.235,-.30,.235,-.16);g.quadraticCurveTo(0,-.09,-.235,-.16);g.quadraticCurveTo(-.235,-.30,-.185,-.43);g.closePath();g.fill();
  // arms resting into the lap
  g.lineWidth=.085;
  g.beginPath();g.moveTo(-.19,-.41);g.quadraticCurveTo(-.34,-.25,-.17,-.145);g.stroke();
  g.beginPath();g.moveTo(.19,-.41);g.quadraticCurveTo(.34,-.25,.17,-.145);g.stroke();
  g.beginPath();g.ellipse(0,-.15,.11,.045,0,0,TAU);g.fill();
  // head, topknot and long ears
  g.beginPath();g.ellipse(0,-.555,.095,.12,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(0,-.69,.052,.058,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(-.10,-.55,.022,.05,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(.10,-.55,.022,.05,0,0,TAU);g.fill();
  // faint cold rim light on the left edge
  g.strokeStyle='rgba(120,190,255,.28)';g.lineWidth=.012;g.shadowColor='#6fb4ff';g.shadowBlur=6;
  g.beginPath();g.moveTo(-.185,-.43);g.quadraticCurveTo(-.235,-.30,-.235,-.16);g.moveTo(-.07,-.45);g.quadraticCurveTo(-.105,-.56,-.06,-.64);g.stroke();
  g.restore();
  MG_BUDDHA[key]={cv,ox,oy};return MG_BUDDHA[key];
}
function mgBuddha(c,cx,cy,s,alpha,glow){
  if(alpha<=.01)return;
  const sp=mgBuddhaSprite(s,glow);
  c.save();c.globalAlpha=Math.max(0,Math.min(1,alpha));c.drawImage(sp.cv,Math.round(cx-sp.ox),Math.round(cy-sp.oy));c.restore();
}
function mgCrystalSprite(s,water){
  const key=Math.round(s)+'|'+(water?1:0);
  if(MG_CRYSTAL[key])return MG_CRYSTAL[key];
  const sz=Math.ceil(s*2.8),ox=Math.ceil(s*1.4),oy=Math.ceil(s*1.5);
  const cv=canvas(sz,sz),c=cv.getContext('2d');
  c.save();c.translate(ox,oy);
  if(water){
    c.save();c.globalAlpha=.6;
    bloom(c,0,s*.12,s*.9,'rgba(70,160,255,.42)',1);
    const rg=c.createLinearGradient(0,s*.04,0,s*.36);rg.addColorStop(0,'rgba(130,235,255,.55)');rg.addColorStop(1,'rgba(40,110,255,0)');
    c.fillStyle=rg;c.beginPath();c.ellipse(0,s*.13,s*.46,s*.12,0,0,TAU);c.fill();
    c.restore();
  }
  c.scale(s,s);
  bloom(c,0,-.72,.66,'rgba(178,140,255,.5)',.8);
  const rings=[
    {n:9,len:.86,wid:.40,off:.02,rot:-.06,c0:'#1f6fff',c1:'#3fc6ff',c2:'#b9f4ff',a:.95},
    {n:7,len:.66,wid:.32,off:.04,rot:.10,c0:'#2f8bff',c1:'#5fdcff',c2:'#e2fbff',a:.97},
    {n:5,len:.46,wid:.25,off:.06,rot:-.04,c0:'#67d2ff',c1:'#b8f3ff',c2:'#ffffff',a:1}
  ];
  for(const R of rings){
    for(let i=0;i<R.n;i++){
      const a=R.rot+(i-(R.n-1)/2)*(Math.PI*1.02/(R.n-1));
      c.save();c.translate(0,R.off);c.rotate(a);
      c.beginPath();c.moveTo(0,0);c.lineTo(-R.wid*.52,-R.len*.30);c.lineTo(-R.wid*.26,-R.len*.72);c.lineTo(0,-R.len);c.lineTo(R.wid*.26,-R.len*.72);c.lineTo(R.wid*.52,-R.len*.30);c.closePath();
      const g=c.createLinearGradient(0,0,0,-R.len);g.addColorStop(0,R.c0);g.addColorStop(.55,R.c1);g.addColorStop(1,R.c2);
      c.fillStyle=g;c.globalAlpha=R.a;c.shadowColor='#5fd8ff';c.shadowBlur=.16;c.fill();
      c.shadowBlur=0;c.globalAlpha=R.a*.30;c.fillStyle='#0a3fd0';
      c.beginPath();c.moveTo(0,0);c.lineTo(-R.wid*.52,-R.len*.30);c.lineTo(-R.wid*.26,-R.len*.72);c.lineTo(0,-R.len);c.closePath();c.fill();
      c.globalAlpha=R.a*.8;c.strokeStyle='rgba(235,252,255,.9)';c.lineWidth=.016;
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-R.len);c.moveTo(R.wid*.52,-R.len*.30);c.lineTo(R.wid*.26,-R.len*.72);c.lineTo(0,-R.len);c.stroke();
      c.restore();
    }
  }
  c.save();c.shadowColor='#c8f8ff';c.shadowBlur=.5;c.fillStyle='#ffffff';c.beginPath();c.arc(0,-.06,.115,0,TAU);c.fill();c.restore();
  bloom(c,0,-.10,.42,'rgba(255,255,255,.95)',.9);
  star4(c,.22,-.62,.035,'#e8fdff');star4(c,-.28,-.44,.028,'#d8f8ff');
  c.restore();
  MG_CRYSTAL[key]={cv,ox,oy};return MG_CRYSTAL[key];
}
function mgCrystalLotus(c,cx,cy,s,alpha,t,opt){
  if(alpha<=.01)return;
  const water=opt&&opt.water,sp=mgCrystalSprite(s,water);
  c.save();c.globalAlpha=Math.max(0,Math.min(1,alpha));c.drawImage(sp.cv,Math.round(cx-sp.ox),Math.round(cy-sp.oy));c.restore();
  if(water){
    // only the water ripple lines animate; the lotus itself is a cached blit
    c.save();c.globalAlpha=alpha*.5;c.strokeStyle='rgba(190,246,255,.6)';c.lineWidth=Math.max(1,s*.01);
    for(let i=0;i<2;i++){const wob=1+.05*Math.sin((t||0)*1.4+i*1.7);c.beginPath();c.ellipse(cx,cy+s*(.14+i*.07),s*(.44+i*.10)*wob,s*(.08+i*.02),0,0,TAU);c.stroke();}
    c.restore();
  }
}
function mgLotusSprite(kind,size){
  const key=kind+'|'+size;
  if(MG_LOTUS[key])return MG_LOTUS[key];
  const cv=canvas(size,size),g=cv.getContext('2d');
  bloom(g,size*.5,size*.62,size*.46,kind==='white'?'rgba(160,220,255,.35)':'rgba(255,150,230,.38)',.8);
  lotus(g,size*.5,size*.9,size*.42,kind==='white'?'white':'pink');
  MG_LOTUS[key]=cv;return cv;
}
function mgLotus(c,kind,x,y,size,alpha){
  if(alpha<=.01)return;
  const sz=Math.max(8,Math.round(size)),spr=mgLotusSprite(kind,sz);
  c.save();c.globalAlpha=Math.max(0,Math.min(1,alpha));c.drawImage(spr,Math.round(x-sz*.5),Math.round(y-sz*.9));c.restore();
}
function mgLotusAlpha(t,i){
  // periods and offsets keep the pink corner lotus and the big blue lotus fading
  // at different moments: pink peaks near 0.7 s and 9.7 s, blue near 5 s.
  const P=[9,13,8,10][i],ph=[-0.5,-2.42,-1.6,-2.0][i],base=[.08,.08,.06,.06][i],amp=[.84,.84,.7,.7][i];
  return base+amp*(.5+.5*Math.cos(t*TAU/P+ph));
}
function mgDolphin(c,x,y,s,color,flip,glow,t,ph){
  c.save();c.translate(x,y+Math.sin(t*.75+ph)*s*.16);c.rotate(Math.sin(t*.75+ph+1.1)*.06);
  dolphin(c,0,0,s,color,flip,glow);c.restore();
}
function mgOrb(c,x,y,r,alpha,c1,c2,c3){
  if(alpha<=.01)return;
  c1=c1||'#ffffff';c2=c2||'#9fe6ff';c3=c3||'#3f58c8';
  const key=Math.round(r*10)+'|'+c1+'|'+c2+'|'+c3;
  let sp=MG_ORB[key];
  if(!sp){const sz=Math.ceil(r*7+6),cv=canvas(sz,sz),g=cv.getContext('2d');g.translate(sz*.5,sz*.5);orb(g,0,0,r,c1,c2,c3);sp=MG_ORB[key]={cv,off:sz*.5};}
  c.save();c.globalAlpha=Math.max(0,Math.min(1,alpha));c.drawImage(sp.cv,Math.round(x-sp.off),Math.round(y-sp.off));c.restore();
}
function mgRays(c,W,H,t,still,seed=55,alpha=.3){
  // soft perspective gesture lines fanning out from the lotus centre to the
  // horizon, baked once into a cached layer.
  const key='rays|'+W+'|'+H+'|'+seed+'|'+alpha;
  let cv=MG_LAYERS[key];
  if(!cv){
    cv=canvas(W,H);const g=cv.getContext('2d'),r=rng(seed);
    g.save();g.lineCap='round';
    for(let i=0;i<18;i++){
      const side=i%2?-1:1,k=Math.floor(i/2)/8;
      const x0=W*(.5+side*(.06+.10*r())),y0=H*(.86-.02*r());
      const x1=W*(.5+side*(.44+.14*r())),y1=H*(.28+.46*k+.06*r());
      const xm=W*(.5+side*(.20+.16*r())),ym=H*(.54+.24*r());
      const gr=g.createLinearGradient(x0,y0,xm,ym);gr.addColorStop(0,'rgba(180,236,255,0)');gr.addColorStop(.45,'rgba(190,240,255,'+(alpha*(.5+.5*r())).toFixed(3)+')');gr.addColorStop(1,'rgba(255,200,240,0)');
      g.strokeStyle=gr;g.lineWidth=Math.max(1.2,H*.004*(.5+r()));
      g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(xm,ym,x1,y1);g.stroke();
    }
    g.restore();MG_LAYERS[key]=cv;
  }
  c.save();c.globalCompositeOperation='screen';c.drawImage(cv,0,0);c.restore();
}
function mgHorizon(c,W,H,t){
  // glowing horizon line: the planet limb from the first billboard, now a bright
  // cyan rim across the lower board with a soft haze above it.
  const cx=W*.5,cy=H*1.56,rx=W*.78,ry=H*.70;
  c.save();
  bloom(c,cx,H*.86,W*.46,'rgba(110,214,255,.34)',.85);
  c.beginPath();c.ellipse(cx,cy,rx,ry,0,Math.PI*1.04,Math.PI*1.96,false);c.lineTo(W,H);c.lineTo(0,H);c.closePath();
  const g=c.createLinearGradient(0,H*.85,0,H);g.addColorStop(0,'rgba(150,238,255,.55)');g.addColorStop(.28,'rgba(70,170,255,.44)');g.addColorStop(1,'rgba(10,34,104,.9)');
  c.fillStyle=g;c.fill();
  c.shadowColor='#9feaff';c.shadowBlur=H*.05;c.strokeStyle='rgba(228,251,255,.95)';c.lineWidth=Math.max(1.5,H*.008);
  c.beginPath();c.ellipse(cx,cy,rx,ry,0,Math.PI*1.04,Math.PI*1.96,false);c.stroke();
  c.shadowBlur=0;c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=Math.max(1,H*.003);
  c.beginPath();c.ellipse(cx,cy,rx,ry+H*.008,0,Math.PI*1.08,Math.PI*1.92,false);c.stroke();
  c.restore();
}
function mgThreads(c,W,H,t,still,seed=91){
  const r=rng(seed);
  for(let i=0;i<24;i++){
    const x=r()*W,ty=H*(.10+.46*r()),len=H*(.07+.32*r()),w=Math.max(1.4,H*.006*(.6+r())),slow=.3+.5*r(),ph=r()*TAU,al=.5+.4*r();
    const yy=ty+(still?0:Math.sin(t*slow+ph)*H*.018);
    const g=c.createLinearGradient(0,yy,0,yy+len);g.addColorStop(0,'rgba(190,236,255,0)');g.addColorStop(.22,'rgba(200,240,255,.8)');g.addColorStop(1,'rgba(130,200,255,0)');
    c.save();c.globalAlpha=al;c.fillStyle=g;c.shadowColor='#8fd4ff';c.shadowBlur=H*.02;
    rr(c,x-w*.5,yy,w,len,w*.5);c.fill();c.restore();
  }
}
function mgThreadsLayer(W,H,seed){
  const key='threads|'+W+'|'+H+'|'+seed;
  if(!MG_LAYERS[key]){const cv=canvas(W,H);mgThreads(cv.getContext('2d'),W,H,0,true,seed);MG_LAYERS[key]=cv;}
  return MG_LAYERS[key];
}
function mgCity(c,W,H,baseY,color,win,seed){
  const r=rng(seed);let x=-W*.02;
  while(x<W+W*.02){
    const bw=W*(.022+.05*r()),bh=H*(.05+.24*r()*(.45+.55*Math.sin(Math.min(1,Math.max(0,x/W))*Math.PI)));
    c.fillStyle=color;c.fillRect(x,baseY-bh,bw,bh);
    c.fillStyle=win;
    for(let wy=baseY-bh+6;wy<baseY-4;wy+=8)for(let wx=x+4;wx<x+bw-4;wx+=7){if(r()<.32){c.globalAlpha=.4+.4*r();c.fillRect(wx,wy,2,2);}}
    c.globalAlpha=1;x+=bw+W*.006;
  }
}
function mgFoliage(c,W,H,color){
  const r=rng(77);c.save();c.fillStyle=color;
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const x=side<0?W*(.0+.13*r()):W*(1-.13*r()),y=H*(.66+.32*r());
    c.globalAlpha=.5+.35*r();c.beginPath();c.ellipse(x,y,W*(.025+.045*r()),H*(.035+.07*r()),r()*1.2,0,TAU);c.fill();
  }
  c.globalAlpha=.85;c.fillRect(0,H*.97,W,H*.03);
  c.restore();
}
function mgBgLayer(W,H,kind){
  const key='bg|'+kind+'|'+W+'|'+H;
  if(MG_LAYERS[key])return MG_LAYERS[key];
  const cv=canvas(W,H),g=cv.getContext('2d');
  if(kind==='main'){
    bg(g,W,H,[[0,'#020216'],[.32,'#050b3a'],[.58,'#0b2170'],[.8,'#1b4fb4'],[1,'#071540']]);
    stars(g,W,H,70,311,'#dfe9ff');
    bloom(g,W*.48,H*.62,W*.5,'rgba(60,140,255,.52)',.9);
    bloom(g,W*.46,H*.58,W*.26,'rgba(120,196,255,.32)',.8);
    mgCity(g,W,H,H*.62,'#0a1f66','#8fd4ff',321);
    g.fillStyle=lin(g,0,H*.50,0,H*.68,[[0,'rgba(8,22,84,0)'],[.55,'rgba(12,34,110,.72)'],[1,'rgba(6,16,64,.24)']]);g.fillRect(0,H*.5,W,H*.18);
    mgFoliage(g,W,H,'#030b2a');
    mgHorizon(g,W,H,0);
    g.fillStyle=lin(g,0,H*.875,0,H,[[0,'rgba(6,18,66,0)'],[.5,'rgba(4,12,46,.55)'],[1,'#02061c']]);g.fillRect(0,H*.875,W,H*.125);
  }else if(kind==='blade'){
    bg(g,W,H,[[0,'#020216'],[.35,'#061044'],[.62,'#0e2a80'],[.82,'#1d54b8'],[1,'#061238']]);
    stars(g,W,H,44,411,'#e6efff');
    bloom(g,W*.5,H*.58,W*.66,'rgba(60,140,255,.5)',.9);
    mgHorizon(g,W,H,0);
  }else{
    poolWater(g,W,H,171);
    g.fillStyle=lin(g,0,0,0,H,[[0,'rgba(3,7,40,.74)'],[.45,'rgba(4,12,62,.56)'],[1,'rgba(4,14,76,.68)']]);g.fillRect(0,0,W,H);
    bloom(g,W*.5,H*.58,W*.46,'rgba(60,140,255,.45)',.85);
    mgHorizon(g,W,H,0);
  }
  MG_LAYERS[key]=cv;return cv;
}
function mgFrame(c,W,H,color,r){
  const key='frame|'+W+'|'+H+'|'+color+'|'+r;
  if(!MG_LAYERS[key]){const cv=canvas(W,H);frameBorder(cv.getContext('2d'),W,H,color,r);MG_LAYERS[key]=cv;}
  c.drawImage(MG_LAYERS[key],0,0);
}
function mgScene(c,W,H,t,still){
  c.drawImage(mgBgLayer(W,H,'main'),0,0);
  c.drawImage(mgThreadsLayer(W,H,331),0,still?0:Math.round(Math.sin(t*.4)*H*.005));
  // close-up meditating buddhas sitting on the glowing horizon, under the text
  const br1=still?.8:.74+.10*Math.sin(t*.7),br2=still?.55:.5+.09*Math.sin(t*.9+1.7);
  mgBuddha(c,W*.43,H*.86,H*.56,br1,'rgba(80,165,255,.52)');
  mgBuddha(c,W*.17,H*.80,H*.22,br2,'rgba(80,165,255,.42)');
  c.save();c.strokeStyle='rgba(120,190,255,.22)';c.lineWidth=2;
  for(let i=0;i<4;i++){const y=H*(.92+i*.02);c.beginPath();for(let x=0;x<=W;x+=48){const yy=y+Math.sin(x*.011+i*1.9+(still?0:t)*.5)*2.2;x?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();}
  c.restore();
}
function mgCompose(c,W,H,t,still){
  const tt=still?0:t,gl=mgGlitch(tt,still);
  c.save();c.clearRect(0,0,W,H);c.fillStyle='#02051a';c.fillRect(0,0,W,H);
  c.save();rr(c,12,12,W-24,H-24,14);c.clip();
  // layer 1: buddhas softly exist under the text
  mgScene(c,W,H,tt,still);
  // dolphins kept from the first billboard, leaping at the misty horizon
  mgDolphin(c,W*.535,H*.81,H*.08,'#bfe6ff',1,'#9fdcff',tt,0);
  mgDolphin(c,W*.60,H*.735,H*.05,'#ff9bd6',-1,'#ff8fd0',tt,1.6);
  // layer 2: MELT in huge stretched VIP block letters on top, stretched long
  // across almost the whole board with wide gaps between the letters, then a
  // much smaller GARDEN underneath and the big katakana signature
  const pxM=mgFit('MELT',W*.91,H*.5,64,.42,1.3);
  const stM=Math.round((H*.42/pxM)*100)/100;
  mgWave(c,'MELT',W*.5,H*.289,pxM,tt,still,{stretch:stM,slices:26,amp:pxM*.035,glitch:gl,glow:'#79d8ff',glowBlur:pxM*.2,wide:1.3,gapR:.42});
  // GARDEN keeps its letter height but gets wide gaps (22 Dec 2026), so the word
  // runs out under the pink lotus on the left and the crystal lotus on the right.
  const gapG=.72;
  const pxG=mgFit('GARDEN',W*.90,H*.26,48,gapG);
  const stG=Math.round((H*.20/pxG)*100)/100;
  mgWave(c,'GARDEN',W*.5,H*.70,pxG,tt,still,{stretch:stG,slices:18,amp:pxG*.065,glitch:gl,glow:'#9fdcff',glowBlur:pxG*.18,gapR:gapG});
  // big katakana signature that spans the board like MELT with even gaps
  kanaFit(c,'スラッシュウェイブ',W*.5,H*.905,W*.88,H*.16,'#e2f3ff',.22,{weight:.115,glow:.24});
  // layer 3: lotus overlays, shiny spheres and soft gesture lines over the text
  const oP=mgLotusAlpha(tt,0),oB=mgLotusAlpha(still?3.2:tt,1),oWT=mgLotusAlpha(tt,2),oWS=mgLotusAlpha(tt,3);
  mgRays(c,W,H,tt,still,55,.34);
  mgOrb(c,W*.205,H*.635,H*.042,.35+.5*oP,'#ffffff','#ffd6f0','#c448b8');
  mgOrb(c,W*.615,H*.585,H*.06,.3+.6*oB,'#ffffff','#9fe6ff','#2f6fd8');
  mgOrb(c,W*.905,H*.345,H*.036,.25+.5*oWS,'#ffffff','#d9f4ff','#5a8cf0');
  mgCrystalLotus(c,W*.85,H*.99,H*.80,oB,tt,{water:true});
  mgLotus(c,'pink',W*.085,H*.915,H*.72,oP);
  mgLotus(c,'pink',W*.065,H*.155,H*.32,oWT);
  mgLotus(c,'white',W*.95,H*.12,H*.30,oWS);
  mgFrame(c,W,H,'#9fd8ff',10);
  c.restore();c.restore();
}
function mgBladeCompose(c,W,H,t,still){
  const tt=still?0:t,gl=mgGlitch(tt,still);
  c.save();c.clearRect(0,0,W,H);c.fillStyle='#02051a';c.fillRect(0,0,W,H);
  c.save();rr(c,8,8,W-16,H-16,10);c.clip();
  c.drawImage(mgBgLayer(W,H,'blade'),0,0);
  c.drawImage(mgThreadsLayer(W,H,413),0,still?0:Math.round(Math.sin(tt*.35)*H*.005));
  // close-up buddha sitting on the horizon under the text
  mgBuddha(c,W*.5,H*.90,H*.38,still?.62:.56+.09*Math.sin(tt*.8),'rgba(70,150,255,.44)');
  // stretched VIP-style SLUSH / WAVE filling the board, MELT GARDEN at the bottom
  const p1=mgFit('SLUSH',W*.9,H*.19,28);
  const st=Math.round((H*.31/p1)*100)/100;
  mgWave(c,'SLUSH',W*.5,H*.192,p1,tt,still,{stretch:st,slices:22,amp:p1*.105,glitch:gl});
  mgWave(c,'WAVE',W*.5,H*.532,p1,tt,still,{stretch:st,slices:22,amp:p1*.105,glitch:gl});
  const cp=fitTracked(c,'MELT GARDEN',SANS,900,W*.82,H*.06,.28,10);
  tracked(c,'MELT GARDEN',W*.5,H*.775,cp,SANS,'#ffffff',cp*.28,'#ff7ad9',cp*.5,900);
  kana(c,'スラッシュウェイブ',W*.5,H*.855,H*.048,'#d9efff',.1);
  // lotus overlays: pink corner, giant blue crystal lotus, small white corner
  const oP=mgLotusAlpha(tt,0),oB=mgLotusAlpha(still?3.2:tt,1),oW=mgLotusAlpha(tt,3);
  mgRays(c,W,H,tt,still,57,.3);
  mgOrb(c,W*.18,H*.70,H*.05,.35+.5*oP,'#ffffff','#ffd6f0','#c448b8');
  mgOrb(c,W*.68,H*.435,H*.042,.3+.6*oB,'#ffffff','#9fe6ff','#2f6fd8');
  mgCrystalLotus(c,W*.85,H*.72,H*.30,oB,tt,{water:true});
  mgLotus(c,'pink',W*.14,H*.97,H*.46,oP);
  mgLotus(c,'white',W*.86,H*.085,H*.19,oW);
  mgFrame(c,W,H,'#9fd8ff',8);
  c.restore();c.restore();
}
function mgNeonCompose(c,W,H,t,still){
  const tt=still?0:t,gl=mgGlitch(tt,still);
  c.save();c.clearRect(0,0,W,H);c.fillStyle='#02051a';c.fillRect(0,0,W,H);
  c.save();rr(c,8,8,W-16,H-16,10);c.clip();
  c.drawImage(mgBgLayer(W,H,'neon'),0,0);
  c.drawImage(mgThreadsLayer(W,H,171),0,still?0:Math.round(Math.sin(tt*.35)*H*.005));
  // close-up buddha sitting on the horizon on the right, under the text
  mgBuddha(c,W*.79,H*.995,H*.42,still?.6:.54+.09*Math.sin(tt*.75+1.2),'rgba(80,170,255,.46)');
  // stretched VIP-style SLUSHWAVE and clean MELT GARDEN at the bottom
  const px=mgFit('SLUSHWAVE',W*.86,H*.4,28);
  const st=Math.round((H*.67/px)*100)/100;
  mgWave(c,'SLUSHWAVE',W*.5,H*.42,px,tt,still,{stretch:st,slices:24,amp:px*.11,glitch:gl});
  const cp=fitTracked(c,'MELT GARDEN',SANS,900,W*.62,H*.13,.28,14);
  tracked(c,'MELT GARDEN',W*.5,H*.885,cp,SANS,'#ffffff',cp*.28,'#ff7ad9',cp*.45,900);
  // lotus overlays: pink corner, giant blue crystal lotus, white corner, spheres and lines
  const oP=mgLotusAlpha(tt,0),oB=mgLotusAlpha(still?3.2:tt,1),oW=mgLotusAlpha(tt,3);
  mgRays(c,W,H,tt,still,59,.32);
  mgOrb(c,W*.19,H*.745,H*.075,.35+.5*oP,'#ffffff','#ffd6f0','#c448b8');
  mgOrb(c,W*.66,H*.33,H*.07,.3+.6*oB,'#ffffff','#9fe6ff','#2f6fd8');
  mgCrystalLotus(c,W*.90,H*.985,H*.54,oB,tt,{water:true});
  mgLotus(c,'pink',W*.065,H*.945,H*.46,oP);
  mgLotus(c,'white',W*.915,H*.09,H*.20,oW);
  mgFrame(c,W,H,'#9fd8ff',8);
  c.restore();c.restore();
}
def('melt-garden-billboard',1024,512,(c,W,H,t,still)=>{mgCompose(c,W||1024,H||512,t||0,!!still);});
def('melt-garden-blade',256,512,(c,W,H,t,still)=>{mgBladeCompose(c,W||256,H||512,t||0,!!still);});
def('melt-garden-neon',512,256,(c,W,H,t,still)=>{mgNeonCompose(c,W||512,H||256,t||0,!!still);});
// ---------- Dreampunk Relay (chrome goth + lotus dream) ----------
def('dream-relay-billboard',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#07062e'],[.35,'#181058'],[.65,'#3a1a88'],[.85,'#7a3cb4'],[1,'#1c0c50']]);
  stars(c,W,H,130,181,'#f0e9ff');
  bloom(c,W*.22,H*.28,W*.4,'rgba(120,160,255,.35)',.7);bloom(c,W*.8,H*.34,W*.4,'rgba(255,120,220,.32)',.7);
  c.save();c.beginPath();c.arc(W*.5,H*1.82,W*.68,0,TAU);const eg=c.createRadialGradient(W*.5,H*1.1,20,W*.5,H*1.6,W*.8);eg.addColorStop(0,'#9fe6ff');eg.addColorStop(.35,'#3968d8');eg.addColorStop(1,'#0c1a68');c.fillStyle=eg;c.shadowColor='#9fe6ff';c.shadowBlur=46;c.fill();c.restore();
  lotus(c,W*.5,H*.68,H*.3,183);
  orb(c,W*.27,H*.33,H*.07);orb(c,W*.74,H*.29,H*.045,'#ffffff','#ffd6f4','#c448b8');orb(c,W*.5,H*.55,H*.05);
  dolphin(c,W*.07,H*.44,H*.1,'#bfdcff',1,'#9fc8ff');dolphin(c,W*.93,H*.42,H*.1,'#cfeaff',-1,'#9fc8ff');
  const sideL='DREAMPUNK  ·  NIGHT SIGNAL',sideR='DREAM RELAY  ·  SLUSHWAVE DREAMS';
  const psl=fitTracked(c,sideL,SANS,700,H*.84,18,.35,9),psr=fitTracked(c,sideR,SANS,700,H*.84,18,.35,9);
  c.save();c.translate(W*.035,H*.5);c.rotate(-Math.PI/2);tracked(c,sideL,0,0,psl,SANS,'#cfe2ff',psl*.35,'#7fb6ff',6);c.restore();
  c.save();c.translate(W*.965,H*.5);c.rotate(Math.PI/2);tracked(c,sideR,0,0,psr,SANS,'#e8d8ff',psr*.35,'#c99bff',6);c.restore();
  const pg=fitChrome(c,'DREAM RELAY',GOTH,700,W*.6,150,50,.04);
  chrome(c,'DREAM RELAY',W*.5,H*.36,pg,GOTH,[[0,'#ffffff'],[.16,'#e3d8ff'],[.34,'#9a8cf0'],[.48,'#ffffff'],[.55,'#2a1a6e'],[.66,'#ff9be0'],[.8,'#cfe8ff'],[1,'#ffffff']],{weight:700,extrude:'#140a40',outline:'#0d062e',glow:'#ff7ad9',glowBlur:30,depth:pg*.07,slash:false,track:pg*.04});
  for(const [sx,sy,r] of [[.26,.19,9],[.72,.17,7],[.58,.47,6],[.4,.5,5],[.87,.27,6]])star4(c,W*sx,H*sy,r);
  neonBar(c,W*.5,H*.565,W*.5,3,'#ff8ce0');
  tracked(c,'DREAMPUNK TRANSMISSION  ·  NIGHT SIGNAL',W*.5,H*.64,22,SANS,'#ffe6ff',7,'#ff7ad9',8);
  frameBorder(c,W,H,'#c9a6ff',12);
});
def('dream-relay-facade',512,256,(c,W,H)=>{
  bg(c,W,H,[[0,'#08062e'],[.5,'#241266'],[1,'#5a2a9e']]);
  stars(c,W,H,40,191);
  lotus(c,W*.5,H*.74,H*.42,193);
  const pg=fitChrome(c,'DREAMPUNK',GOTH,700,W*.8,116,32,.02);
  chrome(c,'DREAMPUNK',W*.5,H*.44,pg,GOTH,[[0,'#ffffff'],[.2,'#e3d6ff'],[.4,'#9084ea'],[.5,'#ffffff'],[.58,'#2c1c74'],[.72,'#ff9be0'],[.88,'#d6efff'],[1,'#ffffff']],{weight:700,extrude:'#140a40',outline:'#0d062e',glow:'#ff7ad9',glowBlur:22,depth:pg*.06,slash:false,track:pg*.035});
  tracked(c,'NIGHT SIGNAL',W*.5,H*.86,20,SANS,'#ffe6ff',8,'#ff7ad9',8);
  frameBorder(c,W,H,'#c9a6ff',8);
});
// ---------- Nightcall (Dream Line kiosk) ----------
function nightTunnel(c,W,H,vpx,vpy,seed,t,still){
  const st=still!==false;
  c.fillStyle='#03051c';c.fillRect(0,0,W,H);
  bloom(c,vpx,vpy,H*.62,'rgba(70,160,255,.6)',.9);
  const r=rng(seed);
  const cols=['rgba(80,210,255,.85)','rgba(70,120,255,.8)','rgba(80,255,170,.7)','rgba(235,245,255,.9)','rgba(255,215,100,.75)','rgba(255,90,180,.5)'];
  // Live screens spin the tunnel rays around the focal point and stretch them
  // in a breathing pulse; still boards and reduced motion hold them at rest.
  const tt=st?0:t,spin=tt*.55;
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<110;i++){
    const ra=r(),rl=r(),rw=r(),rc=r(),ral=r();
    const a=ra*TAU+spin*(.72+.28*Math.sin(ra*TAU*3+tt*.7));
    const len=H*(.25+.75*rl)*(st?1:1+.34*Math.sin(tt*1.9+ra*TAU*2)+.10*Math.cos(tt*2.7+rl*TAU));
    const w=H*(.004+.02*rw)*(st?1:1+.24*Math.sin(tt*2.6+rc*TAU));
    const col=cols[Math.floor(rc*cols.length)],alpha=.25+.6*ral;
    const ca=Math.cos(a),sa=Math.sin(a),nx=-sa,ny=ca,x0=vpx+ca*H*.035,y0=vpy+sa*H*.035,x1=vpx+ca*len,y1=vpy+sa*len;
    c.fillStyle=col;c.globalAlpha=alpha;c.beginPath();c.moveTo(x0+nx*w*.15,y0+ny*w*.15);c.lineTo(x1+nx*w,y1+ny*w);c.lineTo(x1-nx*w,y1-ny*w);c.lineTo(x0-nx*w*.15,y0-ny*w*.15);c.closePath();c.fill();
  }
  c.restore();
  // road horizon and lane dashes
  c.save();c.globalAlpha=.5;c.fillStyle='rgba(255,225,120,.65)';for(let i=0;i<5;i++){const t2=i/5,y=vpy+H*(.14+t2*t2*.42);c.fillRect(vpx-W*.02-t2*W*.03,y,W*(.03+t2*.07),H*.012+t2*H*.014);}c.restore();
  bloom(c,vpx,vpy,H*.16,'rgba(255,255,255,.95)',.9);
}
function redSmear(c,x,y,w,h,seed){
  const r=rng(seed);c.save();c.translate(x,y);c.fillStyle='#ff2f3f';c.shadowColor='#ff2f3f';c.shadowBlur=12;
  for(let i=0;i<10;i++){const px=(i/10-.5)*w,ph=h*(.45+.55*r());c.globalAlpha=.65+.3*r();c.beginPath();c.moveTo(px-w*.025,0);c.lineTo(px+w*.025,-ph*.18);c.lineTo(px+w*.03,ph);c.lineTo(px-w*.02,ph*.82);c.closePath();c.fill();}
  c.restore();
}
// Dream Line slide: the attached photo (assets/nightcall/dreamline.jpg, 516 x 387)
// fades in over the live Nightcall tunnel as a slideshow, holds, then fades back
// out. The photo is drawn exact: scaled by board height only (no crop, no
// stretch, no filter) and centred on the 24 x 12 board, with the tunnel rays
// and red smears still alive in the side margins. Over the photo, "Dream" and
// "Line" wear the pink brush script of the Hot Line reference (slanted, glowing,
// with long underline swooshes and a pink kiss lips mark beside the text), and
// they flash on a fast pulse while the picture is up. One 16 s loop:
// 0-1.6 tunnel, 1.6-3.0 photo fades in, 3.0-9.8 photo holds, 9.8-11.2 fades
// out, 11.2-16 tunnel. Reduced motion holds the plain tunnel frame (t = 0).
const NN_LOOP=16;
const NN_SRCS=['assets/nightcall/dreamline.jpg'];
const NN_IMGS=[];let NN_LOADED=0;
if(typeof Image!=='undefined')for(const src of NN_SRCS){const im=new Image();im.onload=()=>{NN_LOADED++;};im.src=imgSrc(src);NN_IMGS.push(im);}
function nightImgReady(i){const im=NN_IMGS[i];return !!(im&&im.complete&&im.naturalWidth>0);}
function nightMix(t,still){
  // ph: slideshow photo fade weight, fl: Dream Line flash weight
  if(still)return {ph:0,fl:0};
  const tt=((t%NN_LOOP)+NN_LOOP)%NN_LOOP,sm=u=>u*u*(3-2*u),cl=u=>Math.max(0,Math.min(1,u)),seg=(a,b)=>sm(cl((tt-a)/(b-a)));
  let ph=0;
  if(tt>=1.6&&tt<3.0)ph=seg(1.6,3.0);
  else if(tt>=3.0&&tt<9.8)ph=1;
  else if(tt>=9.8&&tt<11.2)ph=1-seg(9.8,11.2);
  const fl=ph>0?cl(.30+.70*Math.pow(Math.abs(Math.sin(tt*4.6)),.65)):0;
  return {ph,fl};
}
function kissLips(c,x,y,w,alpha){
  const h=w*.66;
  c.save();c.translate(x,y);c.globalAlpha=alpha;
  // lower lip
  c.save();c.shadowColor='#ff4fb0';c.shadowBlur=w*.24;
  c.fillStyle=lin(c,0,h*.02,0,h*.62,[[0,'#ff93d4'],[.5,'#ff4fae'],[1,'#d41f84']]);
  c.beginPath();c.moveTo(-w*.5,0);c.quadraticCurveTo(-w*.24,h*.6,0,h*.6);c.quadraticCurveTo(w*.24,h*.6,w*.5,0);c.closePath();c.fill();
  // upper lip with cupid's bow
  c.fillStyle=lin(c,0,-h*.52,0,h*.02,[[0,'#ffaadc'],[.6,'#ff5cb6'],[1,'#e02a90']]);
  c.beginPath();c.moveTo(-w*.5,0);c.quadraticCurveTo(-w*.32,-h*.34,-w*.12,-h*.44);c.quadraticCurveTo(-w*.03,-h*.46,0,-h*.31);c.quadraticCurveTo(w*.03,-h*.46,w*.12,-h*.44);c.quadraticCurveTo(w*.32,-h*.34,w*.5,0);c.quadraticCurveTo(w*.24,h*.09,0,h*.07);c.quadraticCurveTo(-w*.24,h*.09,-w*.5,0);c.closePath();c.fill();
  c.restore();
  // dark mouth line and glossy highlights
  c.save();c.strokeStyle='#8f0f52';c.globalAlpha=alpha*.85;c.lineWidth=Math.max(1.5,w*.036);c.lineCap='round';c.beginPath();c.moveTo(-w*.44,0);c.quadraticCurveTo(0,h*.10,w*.44,0);c.stroke();c.restore();
  c.save();c.fillStyle='rgba(255,255,255,.58)';c.beginPath();c.ellipse(-w*.08,h*.27,w*.17,h*.075,-.12,0,TAU);c.fill();c.beginPath();c.ellipse(-w*.2,-h*.16,w*.09,h*.036,-.35,0,TAU);c.fill();c.restore();
  star4(c,w*.56,-h*.34,w*.085,'#ffd6ee');
  c.restore();
}
function nightDrawSlide(c,W,H,t,M){
  const A=M.ph,fl=M.fl;
  c.save();c.globalAlpha=A;
  // soft dark wash so the board settles behind the photo card
  c.fillStyle='rgba(4,4,26,.5)';c.fillRect(0,0,W,H);
  const pw0=Math.round(H*516/387),x0=Math.round(W*.5-pw0*.5);
  if(!nightImgReady(0)){
    c.fillStyle='#2a0f4a';c.fillRect(x0,0,pw0,H);bloom(c,W*.5,H*.5,H*.5,'rgba(255,90,190,.25)',1);
    c.restore();return;
  }
  const im=NN_IMGS[0],px=im.naturalWidth,py=im.naturalHeight||387,ph=H,pw=Math.round(ph*px/py),x=Math.round(W*.5-pw*.5);
  c.save();c.shadowColor='#ff2f9d';c.shadowBlur=28;c.drawImage(im,x,0,pw,ph);c.restore();
  neonBar(c,W*.5,H*.016,pw,3,'#ff5cb6');neonBar(c,W*.5,H*.984,pw,3,'#ff5cb6');
  // Dream Line (Hot Line style) and the kiss lips, flashing over the photo
  const fa=Math.min(1,A*fl),pu=1+.035*Math.sin(t*7.5);
  c.save();c.globalAlpha=fa;
  bloom(c,W*.52,H*.66,H*.36,'rgba(16,4,34,'+(.42*fa).toFixed(3)+')',1);
  c.translate(W*.52,H*.66);c.scale(pu,pu);c.translate(-W*.52,-H*.66);
  const pg=fitBrush(c,'Dream',W*.46,166,48,{stretch:1.08,skew:-.16});
  brush(c,'Dream',W*.445,H*.575,pg,'#ff5cb6',{glow:'#ff3fa8',rot:-.11,skew:-.16,stretch:1.08,seed:241});
  const pl=fitBrush(c,'Line',W*.38,146,44,{stretch:1.08,skew:-.16});
  brush(c,'Line',W*.53,H*.745,pl,'#ff5cb6',{glow:'#ff3fa8',rot:-.11,skew:-.16,stretch:1.08,seed:242});
  c.save();c.strokeStyle='#ff86ca';c.shadowColor='#ff3fa8';c.shadowBlur=14;c.lineCap='round';
  c.lineWidth=Math.max(3,W*.0052);c.beginPath();c.moveTo(W*.285,H*.668);c.quadraticCurveTo(W*.45,H*.71,W*.665,H*.6);c.stroke();
  c.lineWidth=Math.max(2,W*.004);c.beginPath();c.moveTo(W*.43,H*.835);c.quadraticCurveTo(W*.56,H*.866,W*.72,H*.735);c.stroke();
  c.restore();
  kissLips(c,W*.793,H*.55,W*.096,fa);
  c.restore();
  c.restore();
}
// The Nightcall lettering and frame never change, so they are baked once per board
// size into two transparent layers and blitted each live frame; the tunnel rays,
// red smears and the Dream Line photo slide stay live.
const NC_CACHE={key:'',text:null,frame:null};
function ncLayers(W,H){
  const key=W+'x'+H;
  if(NC_CACHE.key!==key||!NC_CACHE.text){
    NC_CACHE.key=key;
    const tc=canvas(W,H),g=tc.getContext('2d');
    neon(g,'LATE NIGHT DRIVE',W*.42,H*.115,30,SANS,'#e9f2ff',{fill:true,glow:16,core:'#ffffff',weight:800});
    const pn=fitBrush(g,'NIGHTCALL',W*.86,210,60,{stretch:1.08,skew:-.14});
    brush(g,'NIGHTCALL',W*.5,H*.60,pn,'#ff2f9d',{glow:'#ff2f9d',rot:-.06,skew:-.14,stretch:1.08,seed:214});
    neonBar(g,W*.5,H*.845,W*.42,4,'#ff3fa8');
    tracked(g,'DREAM LINE  ·  LATE NIGHT DRIVE',W*.5,H*.905,28,SANS,'#ffffff',7,'#8fe6ff',8);
    const fc=canvas(W,H),fg=fc.getContext('2d');
    frameBorder(fg,W,H,'#ff4fb4',12);
    NC_CACHE.text=tc;NC_CACHE.frame=fc;
  }
  return NC_CACHE;
}
function nightcallCompose(c,W,H,t,still){
  const M=nightMix(t,still),L=ncLayers(W,H);
  c.save();c.clearRect(0,0,W,H);
  nightTunnel(c,W,H,W*.42,H*.43,211,t,still);
  redSmear(c,W*.82,H*.17,W*.26,H*.2,212);
  redSmear(c,W*.24,H*.94,W*.3,H*.15,213);
  c.drawImage(L.text,0,0);
  if(M.ph>0)nightDrawSlide(c,W,H,t,M);
  c.drawImage(L.frame,0,0);
  c.restore();
}
def('nightcall-billboard',1024,512,(c,W,H,t,still)=>{nightcallCompose(c,W||1024,H||512,t||0,!!still);});
def('nightcall-blade',256,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#05071e'],[.5,'#141a54'],[1,'#2a1450']]);
  nightTunnel(c,W,H,W*.5,H*.28,231,0,true);
  redSmear(c,W*.78,H*.1,W*.3,H*.08,232);
  // phone handset icon
  c.save();c.translate(W*.5,H*.14);c.strokeStyle='#63e9ff';c.shadowColor='#63e9ff';c.shadowBlur=14;c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(-22,-8);c.quadraticCurveTo(0,22,22,-8);c.stroke();c.fillStyle='#63e9ff';c.beginPath();c.arc(-24,-8,12,0,TAU);c.fill();c.beginPath();c.arc(24,-8,12,0,TAU);c.fill();c.restore();
  const pn1=fitBrush(c,'Night',W*.84,96,30,{stretch:1.02,skew:-.1});
  brush(c,'Night',W*.5,H*.4,pn1,'#ff2f9d',{glow:'#ff2f9d',rot:-.07,skew:-.1,stretch:1.02,seed:233});
  const pn2=fitBrush(c,'call',W*.84,96,30,{stretch:1.02,skew:-.1});
  brush(c,'call',W*.5,H*.56,pn2,'#ff2f9d',{glow:'#ff2f9d',rot:-.07,skew:-.1,stretch:1.02,seed:234});
  neonBar(c,W*.5,H*.68,W*.5,3,'#ff3fa8');
  tracked(c,'DREAM LINE',W*.5,H*.76,W*.11,SANS,'#ffffff',4,'#63e9ff',6,800);
  tracked(c,'NIGHT CALL',W*.5,H*.85,W*.095,SANS,'#ffd6f2',4,'#ff7ad9',6,800);
  frameBorder(c,W,H,'#ff4fb4',10);
});
// ---------- Signal Spire side screen: NO SIGNAL AFTER 3AM cycle with the Pirate TV Princess ad ----------
// The static PIRATE FM 88.8 plate on the Signal Spire south wall (the side
// that faces the beach) is replaced by a live screen that mostly follows the
// Pirate TV NO SIGNAL AFTER 3AM side screen. One 18 s loop: 0-12 s the same
// side-sign cycle (blue error screens, halftone wing, CRT butterflies and
// falling letters and code with NO SIGNAL AFTER 3AM), then 12-18 s the single
// Pirate TV Princess ad screen from the billboard (the liquid-chrome
// blackletter ad frame only, no butterfly, light-silhouette angel or blue
// code screen). The 1152 x 368 NO SIGNAL screen is painted on a scratch
// canvas at its native size (so the side-sign layer cache never thrashes
// between board sizes) and letterboxed into the board; the ad is painted at
// the 1024 x 512 board size and shares the Pirate TV layer cache. Reduced
// motion holds the same blue error-screen frame as the side sign (t = 0).
const CH_SIDE_END=SIDE_PERIOD,CH_AD_HOLD=6,CH_PERIOD=SIDE_PERIOD+CH_AD_HOLD;
const CH_SIDE_CV={cv:null,g:null};
function tvAdOnly(c,W,H,t,still){
  const L=tvLayers(W,H);
  c.save();c.clearRect(0,0,W,H);c.fillStyle=TVC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  tvDrawAd(c,W,H,L,t,t,still);
  if(!still){const sy=20+((t*46)%(H-40));const sg=c.createLinearGradient(0,sy-24,0,sy+24);sg.addColorStop(0,'rgba(200,235,255,0)');sg.addColorStop(.5,'rgba(200,235,255,.10)');sg.addColorStop(1,'rgba(200,235,255,0)');c.fillStyle=sg;c.fillRect(20,sy-24,W-40,48);}
  tvScan(c,W,H,.16);tvVignette(c,W,H);
  c.restore();tvBezel(c,W,H);
  c.restore();
}
function channelCompose(c,W,H,t,still){
  const tt=still?0:(((t%CH_PERIOD)+CH_PERIOD)%CH_PERIOD);
  c.save();
  if(tt<CH_SIDE_END){
    c.fillStyle='#01030b';c.fillRect(0,0,W,H);
    const sw=1152,sh=368;
    if(!CH_SIDE_CV.cv){CH_SIDE_CV.cv=canvas(sw,sh);CH_SIDE_CV.g=CH_SIDE_CV.cv.getContext('2d');}
    sideCompose(CH_SIDE_CV.g,sw,sh,tt,still);
    const sc=Math.min(W/sw,H/sh),dw=Math.round(sw*sc),dh=Math.round(sh*sc);
    c.drawImage(CH_SIDE_CV.cv,Math.round((W-dw)/2),Math.round((H-dh)/2),dw,dh);
  }else tvAdOnly(c,W,H,tt-CH_SIDE_END,still);
  c.restore();
}
def('spire-channel-screen',1024,512,(c,W,H,t,still)=>{channelCompose(c,W||1024,H||512,t||0,!!still);});
// ---------- Signalwave 88.8 FM: live radio screens ----------
// One 24 s loop shared by the Signal Spire and monolith boards: an outlined
// techno SIGNALWAVE / 88.8 FM title in the Cyberworld blueprint palette,
// then a black anime girl with a thin purple outline tearing through pixel
// glitch, then a metallic rush through cyberspace, then the Asphalt Aquarium
// Radio ad (the dolphin photo with the lowercase "asphalt aquarium radio"
// copy in the heavy condensed "depression" face). Reduced motion holds the
// title frame at t = 0.
const SIGC={ink:'#03041c',navy:'#070a3a',deep:'#101a8c',royal:'#1b3af0',blue:'#2f56ff',sky:'#6f8cff',ice:'#a9bcff',pale:'#dbe4ff',white:'#f6f9ff',violet:'#5a34ff',purple:'#a24bff',magenta:'#d95bff',pink:'#ff6be0'};
const SIG_PERIOD=24,SIG_AD_START=16.9,SIG_AD_END=22.4;
const SIGF={
  S:[[[.85,.12],[.5,.02],[.15,.12],[.15,.42],[.85,.58],[.85,.88],[.5,.98],[.15,.88]]],
  I:[[[.24,.02],[.76,.02]],[[.5,.02],[.5,.98]],[[.24,.98],[.76,.98]]],
  G:[[[.85,.12],[.5,.02],[.15,.12],[.15,.88],[.5,.98],[.85,.88],[.85,.55],[.55,.55]]],
  N:[[[.15,.98],[.15,.02],[.85,.98],[.85,.02]]],
  A:[[[.08,.98],[.5,.02],[.92,.98]],[[.26,.62],[.74,.62]]],
  L:[[[.2,.02],[.2,.98],[.88,.98]]],
  W:[[[.04,.02],[.22,.98],[.5,.4],[.78,.98],[.96,.02]]],
  V:[[[.08,.02],[.5,.98],[.92,.02]]],
  E:[[[.85,.02],[.15,.02],[.15,.98],[.85,.98]],[[.15,.5],[.72,.5]]],
  F:[[[.85,.02],[.15,.02],[.15,.98]],[[.15,.5],[.72,.5]]],
  M:[[[.06,.98],[.06,.02],[.5,.62],[.94,.02],[.94,.98]]],
  H:[[[.15,.02],[.15,.98]],[[.85,.02],[.85,.98]],[[.15,.5],[.85,.5]]],
  '0':[[[.2,.12],[.5,.02],[.8,.12],[.8,.88],[.5,.98],[.2,.88],[.2,.12]]],
  '1':[[[.28,.16],[.5,.02],[.5,.98]],[[.24,.98],[.76,.98]]],
  '2':[[[.15,.14],[.5,.02],[.85,.14],[.85,.46],[.15,.98],[.85,.98]]],
  '3':[[[.15,.1],[.5,.02],[.85,.12],[.85,.4],[.56,.5],[.85,.6],[.85,.88],[.5,.98],[.15,.9]]],
  '4':[[[.74,.98],[.74,.02],[.12,.68],[.9,.68]]],
  '5':[[[.85,.02],[.15,.02],[.15,.46],[.5,.4],[.85,.52],[.85,.86],[.5,.98],[.15,.9]]],
  '6':[[[.85,.1],[.5,.02],[.15,.15],[.15,.85],[.5,.98],[.85,.86],[.85,.58],[.5,.48],[.15,.56]]],
  '7':[[[.12,.02],[.88,.02],[.38,.98]]],
  '8':[[[.5,.5],[.2,.42],[.2,.14],[.5,.02],[.8,.14],[.8,.42],[.5,.5],[.18,.6],[.18,.88],[.5,.98],[.82,.88],[.82,.6],[.5,.5]]],
  '9':[[[.85,.44],[.5,.52],[.15,.42],[.15,.14],[.5,.02],[.85,.14],[.85,.86],[.5,.98],[.15,.9]]],
  '.':[[[.5,.86],[.5,.98]]]
};
const SIG_GW=.72;
function sigWidth(text,px,gap=.24){let w=0;for(const ch of text)w+=(ch===' '?px*.4:px*SIG_GW)+px*gap;return w-px*gap;}
function sigFit(text,maxW,start=150,min=40,gap=.24){let px=start;while(px>min&&sigWidth(text,px,gap)>maxW)px-=2;return px;}
function sigOutlineText(c,text,cx,cy,px,opt={}){
  const {gap=.24,skew=-.07,glow='#2f56ff',align='center'}=opt;
  const total=sigWidth(text,px,gap),x=align==='left'?0:-total/2;
  c.save();c.translate(cx,cy);c.transform(1,0,skew,1,0,0);c.lineJoin='round';c.lineCap='round';
  const draw=(dx,dy,lw,col,blur,gcol,alpha)=>{
    c.save();c.globalAlpha=alpha??1;c.lineWidth=lw;c.strokeStyle=col;if(blur){c.shadowColor=gcol;c.shadowBlur=blur;}else{c.shadowBlur=0;}
    let gx=x;
    for(const ch of text){
      const gl=SIGF[ch];
      if(gl)for(const pl of gl){c.beginPath();pl.forEach(([u,v],k)=>{const X=gx+u*px+dx,Y=-px*.5+v*px+dy;if(k)c.lineTo(X,Y);else c.moveTo(X,Y);});c.stroke();}
      gx+=(ch===' '?px*.4:px*SIG_GW)+px*gap;
    }
    c.restore();
  };
  draw(px*.05,px*.08,px*.34,'#081060',0,null,.95);
  draw(0,0,px*.38,SIGC.royal,px*.42,glow,1);
  draw(0,0,px*.38,SIGC.blue,px*.16,glow,.8);
  draw(0,0,px*.21,SIGC.ice,0,null,1);
  draw(0,0,px*.115,SIGC.white,0,null,1);
  c.restore();return total;
}
function sigThin(c,text,cx,cy,px,opt={}){
  const {color=SIGC.pale,spacing=.5,glow=null,blur=0,weight=300,rot=0,skew=0}=opt;
  c.save();c.translate(cx,cy);if(rot)c.rotate(rot);if(skew)c.transform(1,0,skew,1,0,0);
  c.font=`${weight} ${px}px ${SANS}`;c.textBaseline='middle';c.textAlign='left';
  const chars=[...text],ws=chars.map(ch=>c.measureText(ch).width),sp=px*spacing;
  const total=ws.reduce((a,b)=>a+b,0)+sp*Math.max(0,chars.length-1);
  let x=-total/2;
  if(glow){c.shadowColor=glow;c.shadowBlur=blur||px*.35;}
  c.fillStyle=color;
  chars.forEach((ch,i)=>{c.fillText(ch,x,0);x+=ws[i]+sp;});
  c.restore();return total;
}
function sigThinFit(c,text,maxW,start=24,spacing=.5,weight=300){
  let px=start;c.save();
  while(px>12){c.font=`${weight} ${px}px ${SANS}`;const ws=[...text].map(ch=>c.measureText(ch).width),w=ws.reduce((a,b)=>a+b,0)+spacing*px*Math.max(0,ws.length-1);if(w<=maxW)break;px-=1;}
  c.restore();return px;
}
function sigGlobe(c,x,y,r,color,glow){
  c.save();c.translate(x,y);c.strokeStyle=color;c.shadowColor=glow||color;c.shadowBlur=r*.35;c.lineWidth=Math.max(1.2,r*.04);c.globalAlpha=.92;
  c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  for(const k of [.34,.68]){c.beginPath();c.ellipse(0,0,r*k,r,0,0,TAU);c.stroke();c.beginPath();c.ellipse(0,0,r,r*k,0,0,TAU);c.stroke();}
  c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.stroke();
  c.restore();
}
function sigTuner(c,x,y,w,h,opt={}){
  const {needle=88.8,min=87.5,max=108}=opt;
  c.save();
  c.fillStyle='rgba(4,6,40,.55)';c.fillRect(x,y,w,h);
  c.strokeStyle='rgba(219,228,255,.45)';c.lineWidth=1.5;c.strokeRect(x,y,w,h);
  const tx=x+w*.05,tw=w*.9,ty=y+h*.58;
  c.strokeStyle=SIGC.ice;c.lineWidth=1.5;c.beginPath();c.moveTo(tx,ty);c.lineTo(tx+tw,ty);c.stroke();
  for(let f=min;f<=max+.001;f+=.5){const t=(f-min)/(max-min),xx=tx+tw*t,major=Math.abs(f-Math.round(f))<.01;c.globalAlpha=major?.9:.42;c.beginPath();c.moveTo(xx,ty);c.lineTo(xx,ty+(major?h*.18:h*.09));c.stroke();}
  c.globalAlpha=1;c.font=`300 ${Math.round(h*.26)}px ${SANS}`;c.textAlign='center';c.textBaseline='top';c.fillStyle=SIGC.pale;
  for(const n of [88,92,96,100,104,108]){const t=(n-min)/(max-min);c.fillText(String(n),tx+tw*t,ty+h*.2);}
  const nx=tx+tw*(needle-min)/(max-min);
  c.fillStyle=SIGC.pink;c.shadowColor=SIGC.pink;c.shadowBlur=14;c.fillRect(nx-2,ty-h*.4,4,h*.72);c.shadowBlur=0;
  c.fillStyle=SIGC.white;c.beginPath();c.arc(nx,ty-h*.42,4,0,TAU);c.fill();
  c.restore();
}
// The 88.8 FM title screen is Japanese-only: no English copy lines. 24時間放送
// (24 hour broadcast) sits large above the SIGNALWAVE 88.8 FM header, 放送中
// (now on air) fills the pink badge and オールナイト放送 (all-night broadcast)
// fills the bottom band. Each line is spread across W x 0.76 with even gaps.
const SIG_JPFONT='"Yu Gothic","Meiryo","Hiragino Kaku Gothic ProN","Yu Gothic UI","Noto Sans JP","Noto Sans CJK JP",sans-serif';
const SIG_JP={
  top:'24時間放送',
  bot:'オールナイト放送',
  onair:'放送中'
};
function sigJpWidth(c,text,px,spacing){c.font=`400 ${px}px ${SIG_JPFONT}`;const ws=[...text].map(ch=>c.measureText(ch).width);return {total:ws.reduce((a,b)=>a+b,0)+px*spacing*Math.max(0,ws.length-1)};}
function sigJpFit(c,text,maxW,start,min,spacing){let px=start;c.save();while(px>min&&sigJpWidth(c,text,px,spacing).total>maxW)px-=1;c.restore();return px;}
function sigJpLine(c,text,cx,cy,px,opt={}){
  const {color=SIGC.ice,spacing=.5,glow=null,blur=0,width=0}=opt;
  c.save();c.font=`400 ${px}px ${SIG_JPFONT}`;c.textBaseline='middle';c.textAlign='left';
  const chars=[...text],ws=chars.map(ch=>c.measureText(ch).width),sum=ws.reduce((a,b)=>a+b,0);
  // width > 0 justifies the line: the gaps between the glyphs are all equal and
  // the line spans exactly width, so it fills the open band evenly.
  const sp=width>0&&chars.length>1?(width-sum)/(chars.length-1):px*spacing,total=sum+sp*Math.max(0,chars.length-1);
  let x=cx-total/2;
  if(glow){c.shadowColor=glow;c.shadowBlur=blur||px*.35;}
  c.fillStyle=color;
  chars.forEach((ch,i)=>{c.fillText(ch,x,cy);x+=ws[i]+sp;});
  c.restore();return total;
}
function sigTitleLayer(W,H,variant){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  bg(c,W,H,[[0,'#04052a'],[.34,'#0a136e'],[.66,'#1630c8'],[.86,'#2450e6'],[1,'#070a3c']]);
  c.save();c.strokeStyle='rgba(169,188,255,.16)';c.lineWidth=1;
  for(let x=0;x<W;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}
  for(let y=0;y<H;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  c.restore();
  bloom(c,W*.72,H*.38,H*.62,'rgba(80,120,255,.5)',.9);
  bloom(c,W*.2,H*.7,H*.4,'rgba(217,91,255,.22)',.8);
  const r=rng(8801);
  for(let i=0;i<110;i++){const x=r()*W,y=r()*H,w=3+r()*46,h=1+r()*4;c.fillStyle=r()<.5?`rgba(169,188,255,${.06+.22*r()})`:`rgba(47,86,255,${.08+.24*r()})`;c.fillRect(x,y,w,h);}
  c.save();c.strokeStyle='rgba(219,228,255,.2)';c.lineWidth=3;
  for(let i=0;i<5;i++){c.beginPath();c.arc(W*.82,H*.42,H*.16+i*28,-Math.PI*.95,-Math.PI*.25);c.stroke();}
  c.restore();
  // sideways thin 88.8 along the right edge, from the 2000 reference
  sigThin(c,'88.8',W*.925,H*.52,H*.17,{color:SIGC.ice,spacing:.16,rot:Math.PI/2,glow:SIGC.blue,blur:12});
  // On-air badge, Japanese only: 放送中 (now on air).
  c.save();rr(c,W*.81,H*.072,W*.134,H*.094,10);c.fillStyle=SIGC.magenta;c.shadowColor=SIGC.pink;c.shadowBlur=18;c.fill();c.shadowBlur=0;c.fillStyle=SIGC.white;c.font=`700 ${Math.round(H*.058)}px ${SIG_JPFONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(SIG_JP.onair,W*.81+W*.134*.5,H*.072+H*.094*.5+1);c.restore();
  // 24時間放送 (24 hour broadcast), large, at the top above the SIGNALWAVE 88.8 FM header.
  const jt=sigJpFit(c,SIG_JP.top,W*.76,H*.25,48,.1);
  sigJpLine(c,SIG_JP.top,W*.42,H*.195,jt,{color:SIGC.ice,glow:SIGC.blue,blur:10,width:W*.76,spacing:.1});
  // The header stays: outlined SIGNALWAVE over 88.8 FM with the tuner.
  const p1=sigFit('SIGNALWAVE',W*.76,H*.32,60,.24);
  sigOutlineText(c,'SIGNALWAVE',W*.44,H*.453,p1,{gap:.24});
  const p2=sigFit('88.8 FM',W*.42,H*.2,36,.24);
  sigOutlineText(c,'88.8 FM',W*.275,H*.678,p2,{gap:.24});
  sigTuner(c,W*.575,H*.59,W*.265,H*.155,{needle:88.8});
  // オールナイト放送 (all-night broadcast), large, in the bottom band.
  const jb=sigJpFit(c,SIG_JP.bot,W*.76,H*.14,36,.1);
  sigJpLine(c,SIG_JP.bot,W*.42,H*.855,jb,{color:SIGC.pale,glow:SIGC.blue,blur:8,width:W*.76,spacing:.1});
  neonBar(c,W*.42,H*.935,W*.76,4,SIGC.magenta);
  sigGlobe(c,W*.89,H*.845,H*.05,SIGC.ice,SIGC.blue);
  sigGlobe(c,W*.825,H*.905,H*.032,SIGC.magenta,SIGC.pink);
  frameBorder(c,W,H,SIGC.sky,10);
  c.restore();return cv;
}
function sigDrawTitle(c,W,H,t,still,L){
  c.drawImage(L.title,0,0);
  if(still)return;
  c.save();
  const r=rng(Math.floor(t*6)*53+17);
  for(let i=0;i<4;i++){const y=r()*H,h=1+r()*3;c.fillStyle=r()<.5?'rgba(219,228,255,.18)':'rgba(8,10,70,.35)';c.fillRect(0,y,W,h);}
  if(Math.sin(t*2.3+1)>.93){const y=H*(.24+.12*Math.sin(t*.7)),h=6+8*Math.abs(Math.sin(t*5));c.drawImage(L.title,0,y,W,h,10+8*Math.sin(t*31),y,W,h);c.fillStyle='rgba(255,107,224,.35)';c.fillRect(0,y+h,W,2);}
  c.restore();
}
// Black anime girl bust with long hair, bangs and one raised arm, outlined
// only by a thin violet / purple line.
function sigGirlFigure(c,cx,cy,s){
  c.save();c.translate(cx,cy);c.scale(s,s);
  const ink='#020207',p1='#9a3cff',p2='#f09bff';
  const shape=build=>{c.beginPath();build();c.fillStyle=ink;c.fill();c.strokeStyle=p1;c.lineWidth=.02;c.lineJoin='round';c.stroke();c.strokeStyle=p2;c.lineWidth=.007;c.stroke();};
  const backHair=()=>{c.moveTo(-.46,-.2);c.bezierCurveTo(-.5,-.62,-.28,-.86,.02,-.86);c.bezierCurveTo(.32,-.86,.54,-.62,.5,-.2);c.bezierCurveTo(.72,.1,.9,.62,1.02,1.34);c.lineTo(.62,1.34);c.bezierCurveTo(.5,.9,.42,.5,.34,.22);c.lineTo(-.34,.22);c.bezierCurveTo(-.42,.5,-.5,.9,-.62,1.34);c.lineTo(-1.02,1.34);c.bezierCurveTo(-.9,.62,-.72,.1,-.46,-.2);c.closePath();};
  const torso=()=>{c.moveTo(-.14,.34);c.bezierCurveTo(-.46,.42,-.78,.58,-.94,.86);c.bezierCurveTo(-1.04,1.06,-1.02,1.3,-.98,1.5);c.lineTo(.98,1.5);c.bezierCurveTo(.96,1.14,.86,.72,.58,.52);c.bezierCurveTo(.4,.42,.24,.38,.14,.34);c.closePath();};
  const face=()=>{c.moveTo(-.24,-.28);c.bezierCurveTo(-.3,0,-.26,.22,-.08,.34);c.quadraticCurveTo(0,.39,.08,.33);c.bezierCurveTo(.24,.2,.3,-.02,.24,-.28);c.closePath();};
  const hair=()=>{c.moveTo(-.46,-.18);c.bezierCurveTo(-.56,-.58,-.3,-.86,.02,-.86);c.bezierCurveTo(.36,-.86,.6,-.56,.48,-.16);c.bezierCurveTo(.52,.1,.58,.4,.64,.94);c.bezierCurveTo(.5,.7,.4,.42,.34,.12);c.bezierCurveTo(.3,.06,.26,0,.24,-.08);c.bezierCurveTo(.18,0,.12,.02,.08,-.1);c.bezierCurveTo(.02,0,-.04,.02,-.08,-.1);c.bezierCurveTo(-.14,0,-.2,.02,-.24,-.08);c.bezierCurveTo(-.3,-.02,-.34,.04,-.38,.1);c.bezierCurveTo(-.44,.42,-.52,.72,-.62,.94);c.bezierCurveTo(-.62,.5,-.56,.2,-.46,-.18);c.closePath();};
  const arm=()=>{c.moveTo(-.9,.64);c.bezierCurveTo(-1.0,.88,-1.0,1.1,-.88,1.16);c.bezierCurveTo(-.66,1.2,-.44,1.0,-.26,.86);c.bezierCurveTo(-.12,.78,0,.74,.14,.7);c.lineTo(.1,.6);c.bezierCurveTo(-.08,.6,-.24,.66,-.38,.76);c.bezierCurveTo(-.5,.84,-.62,.86,-.7,.8);c.closePath();};
  shape(backHair);shape(torso);shape(face);shape(hair);shape(arm);
  const lines=(w,col)=>{
    c.save();c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';
    // sweeping bangs strands from the crown part
    c.beginPath();c.moveTo(-.02,-.83);c.bezierCurveTo(.16,-.62,.22,-.34,.2,-.06);c.stroke();
    c.beginPath();c.moveTo(.12,-.77);c.bezierCurveTo(.3,-.5,.34,-.24,.3,.04);c.stroke();
    c.beginPath();c.moveTo(-.12,-.77);c.bezierCurveTo(-.3,-.52,-.34,-.26,-.3,.02);c.stroke();
    // long side locks flowing outward
    for(const sd of [-1,1]){
      c.beginPath();c.moveTo(sd*.42,.16);c.bezierCurveTo(sd*.48,.46,sd*.52,.78,sd*.58,.92);c.stroke();
      c.beginPath();c.moveTo(sd*.66,.42);c.bezierCurveTo(sd*.74,.72,sd*.8,1.0,sd*.86,1.3);c.stroke();
      c.beginPath();c.moveTo(sd*.84,.7);c.bezierCurveTo(sd*.9,.94,sd*.94,1.14,sd*.96,1.3);c.stroke();
    }
    // closed lashes, nose and lips
    c.beginPath();c.moveTo(-.21,.0);c.quadraticCurveTo(-.15,.045,-.08,.01);c.stroke();
    c.beginPath();c.moveTo(.08,.01);c.quadraticCurveTo(.15,.045,.21,0);c.stroke();
    c.beginPath();c.moveTo(-.03,.05);c.quadraticCurveTo(-.09,.14,-.01,.17);c.lineTo(.04,.17);c.stroke();
    c.beginPath();c.moveTo(-.03,.25);c.quadraticCurveTo(.02,.285,.09,.25);c.stroke();
    // neck and ruffled collar
    c.beginPath();c.moveTo(-.11,.32);c.lineTo(-.1,.46);c.stroke();
    c.beginPath();c.moveTo(.11,.32);c.lineTo(.1,.46);c.stroke();
    c.beginPath();c.moveTo(-.24,.5);c.quadraticCurveTo(-.11,.64,0,.54);c.quadraticCurveTo(.11,.64,.24,.5);c.stroke();
    c.beginPath();c.moveTo(-.18,.6);c.quadraticCurveTo(-.06,.72,.04,.62);c.quadraticCurveTo(.12,.72,.24,.62);c.stroke();
    // shoulders, bent arm and fingers
    c.beginPath();c.moveTo(-.5,.5);c.quadraticCurveTo(-.72,.58,-.82,.74);c.stroke();
    c.beginPath();c.moveTo(.44,.56);c.quadraticCurveTo(.64,.66,.74,.84);c.stroke();
    c.beginPath();c.moveTo(-.84,.68);c.quadraticCurveTo(-.94,.94,-.84,1.04);c.quadraticCurveTo(-.6,1.0,-.38,.86);c.stroke();
    c.beginPath();c.moveTo(-.74,.74);c.quadraticCurveTo(-.82,.9,-.76,.98);c.stroke();
    for(const k of [0,1,2]){c.beginPath();c.moveTo(-.28+k*.06,.76-k*.02);c.quadraticCurveTo(-.16+k*.07,.68-k*.02,-.02+k*.06,.68-k*.025);c.stroke();}
    c.restore();
  };
  lines(.022,p1);lines(.008,p2);
  c.restore();
}
function sigGirlLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  sigGirlFigure(c,W*.56,H*.44,H*.5);
  return cv;
}
function sigGirlBgLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  bg(c,W,H,[[0,'#1410a8'],[.35,'#2b2bff'],[.62,'#7a3cff'],[.85,'#b45bff'],[1,'#1b1870']]);
  const r=rng(9312),cols=['#2b2bff','#5a34ff','#a24bff','#d98bff','#dbe4ff','#0a0a3c','#ff6be0'];
  for(let i=0;i<70;i++){const y=r()*H,h=4+r()*26,x=r()*W*.6,w=W*(.15+.7*r());c.globalAlpha=.35+.5*r();c.fillStyle=cols[Math.floor(r()*cols.length)];c.fillRect(x,y,w,h);}
  c.globalAlpha=1;
  for(let y=0;y<H;y+=6){for(let x=0;x<W;x+=6){const n=r();if(n<.24){c.fillStyle=n<.08?'rgba(246,249,255,.8)':n<.16?'rgba(217,139,255,.65)':'rgba(43,43,255,.7)';c.fillRect(x,y,4,4);}}}
  bloom(c,W*.55,H*.45,H*.6,'rgba(255,150,255,.35)',.8);
  c.restore();return cv;
}
function sigDrawGirl(c,W,H,t,still,L){
  c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  c.drawImage(L.gbg,0,0);
  const r=rng(Math.floor((still?0:t)*8)*131+7);
  c.save();
  for(let i=0;i<10;i++){const y=r()*H,h=3+r()*20,x=r()*W*.5,w=W*(.25+.75*r());c.globalAlpha=.18+.34*r();c.fillStyle=['#2b2bff','#a24bff','#ff6be0','#dbe4ff','#0a0a3c'][Math.floor(r()*5)];c.fillRect(x,y,w,h);}
  c.globalAlpha=1;
  const g=.5+.5*Math.sin((still?0:t)*7.3),ox=still?3:4+8*g;
  c.globalCompositeOperation='lighter';
  c.globalAlpha=.5;c.drawImage(L.girl,-ox,0);
  c.globalAlpha=.42;c.drawImage(L.girl,ox,1);
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
  c.drawImage(L.girl,0,0);
  if(!still){
    for(let i=0;i<6;i++){
      const y=r()*H,h=4+r()*18,dx=(r()-.5)*W*.07;
      c.drawImage(L.girl,0,y,W,h,dx,y,W,h);
      c.fillStyle=i%2?'rgba(255,107,224,.55)':'rgba(169,188,255,.5)';c.fillRect(dx,y+h,W,2);
    }
    for(let i=0;i<5;i++){const y=r()*H;c.fillStyle='rgba(4,5,30,.8)';c.fillRect(0,y,W,1+r()*2);}
    for(let i=0;i<14;i++){const y=H*(.08+.86*r()),side=r()<.5,x=side?W*(.08+.34*r()):W*(.56+.36*r());c.fillStyle=r()<.5?'rgba(224,123,255,.8)':'rgba(255,107,224,.7)';c.fillRect(x,y,10+r()*70,1.5+r()*2.2);}
  }
  c.restore();
  c.strokeStyle='rgba(246,249,255,.75)';c.lineWidth=2.5;
  for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const x=sx>0?54:W-54,y=sy>0?50:H-50;c.beginPath();c.moveTo(x-15*sx,y);c.lineTo(x,y);c.lineTo(x,y+15*sy);c.stroke();}
  sigThin(c,'CARRIER INTERRUPTED',W*.5,H*.925,18,{color:SIGC.pink,spacing:.6,glow:SIGC.magenta,blur:10});
  sigThin(c,'88.8 FM  //  SIGNALWAVE',W*.15,H*.09,15,{color:SIGC.ice,spacing:.5});
  c.restore();
}
function sigSpaceLayer(W,H){
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  bg(c,W,H,[[0,'#040632'],[.32,'#101c94'],[.62,'#2b4cf0'],[.84,'#4a70ff'],[1,'#080c46']]);
  const vx=W*.64,vy=H*.36,r=rng(7711);
  bloom(c,vx,vy,H*.8,'rgba(170,200,255,.62)',.95);
  for(let i=0;i<26;i++){
    const a=-.2+i*.12+r()*.1,x0=vx+Math.cos(a)*W*(.12+.2*r()),y0=vy+Math.sin(a)*H*(.14+.24*r());
    c.save();c.translate(x0,y0);c.rotate(a);
    const gr=lin(c,-W*.2,0,W*.2,0,[[0,'rgba(8,14,86,.65)'],[.5,'rgba(40,70,220,.45)'],[1,'rgba(150,180,255,.18)']]);
    c.fillStyle=gr;c.beginPath();c.moveTo(-W*.22,0);c.lineTo(W*.22,-H*.03);c.lineTo(W*.25,H*.025);c.lineTo(-W*.2,H*.03);c.closePath();c.fill();c.restore();
  }
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(let i=0;i<16;i++){
    const a=-1.15+i*.055+r()*.03,len=W*(.28+.5*r()),w=10+r()*46;
    c.strokeStyle=lin(c,0,0,len,0,[[0,'rgba(230,240,255,.55)'],[.35,'rgba(130,160,255,.32)'],[1,'rgba(40,70,230,0)']]);
    c.lineWidth=w;c.beginPath();c.moveTo(W*.06+r()*W*.16,H*(.62+r()*.34));c.lineTo(W*.06+r()*W*.16+len*.75,H*(.5+r()*.12));c.stroke();
  }
  c.restore();
  c.fillStyle=lin(c,0,0,W*.07,0,[[0,'#0a104e'],[.45,'#6f8cff'],[.55,'#f6f9ff'],[1,'#101a8c']]);c.fillRect(22,22,W*.035,H-44);
  c.fillStyle='rgba(246,249,255,.75)';for(let y=H*.08;y<H-30;y+=H*.12)c.fillRect(22,y,W*.05,3);
  for(let i=0;i<90;i++){c.fillStyle=`rgba(219,228,255,${.06+.3*r()})`;c.fillRect(r()*W,r()*H,2+r()*12,1+r()*2);}
  c.restore();return cv;
}
function sigDrawSpace(c,W,H,t,still,L){
  c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  c.drawImage(L.space,0,0);
  const vx=W*.64,vy=H*.36,r=rng(5577);
  c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(let i=0;i<86;i++){
    const a=r()*TAU,sp=.5+r()*1.4,ph=r(),len=60+r()*240,w=1+r()*3.4;
    const prog=still?(.35+ph*.5):(((t*sp+ph)%1)+1)%1;
    const d0=50+prog*prog*W*1.05,d1=d0+len*(.4+.8*prog),ca=Math.cos(a),sa=Math.sin(a);
    const x0=vx+ca*d0,y0=vy+sa*d0*.62,x1=vx+ca*d1,y1=vy+sa*d1*.62;
    const gd=c.createLinearGradient(x0,y0,x1,y1),al=still?.6:(.25+.6*(1-prog));
    gd.addColorStop(0,`rgba(246,249,255,${al})`);gd.addColorStop(.5,`rgba(150,180,255,${al*.7})`);gd.addColorStop(1,'rgba(60,90,255,0)');
    c.strokeStyle=gd;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
  }
  for(let i=0;i<22;i++){
    const a=r()*TAU,sp=.18+r()*.3,ph=r(),prog=still?(.3+ph*.5):(((t*sp+ph)%1)+1)%1,d=90+prog*prog*W*.92;
    const x=vx+Math.cos(a)*d,y=vy+Math.sin(a)*d*.62,sz=(4+r()*16)*(.5+prog);
    c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=(1-prog)*.5;c.fillStyle=r()<.5?'#dbe4ff':'#6f8cff';c.fillRect(-sz*2,-sz*.5,sz*4,sz);c.restore();
  }
  const pulse=still?1:.8+.2*Math.sin(t*3);
  bloom(c,vx,vy,H*.32*pulse,'rgba(235,242,255,.65)',.9);
  c.restore();
  if(!still){
    const r2=rng(Math.floor(t*9)*41+13);
    for(let i=0;i<5;i++){const y=r2()*H;c.fillStyle=r2()<.5?'rgba(246,249,255,.28)':'rgba(6,8,50,.5)';c.fillRect(0,y,W,1+r2()*2);}
    c.save();c.globalCompositeOperation='lighter';
    const sx=((t*.6)%1)*W*1.4-W*.2,sg=c.createLinearGradient(sx,0,sx+W*.16,H);
    sg.addColorStop(0,'rgba(190,215,255,0)');sg.addColorStop(.5,'rgba(220,235,255,.18)');sg.addColorStop(1,'rgba(190,215,255,0)');
    c.fillStyle=sg;c.fillRect(0,0,W,H);c.restore();
  }
  c.strokeStyle='rgba(246,249,255,.7)';c.lineWidth=2;
  for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const x=sx>0?54:W-54,y=sy>0?50:H-50;c.beginPath();c.moveTo(x-15*sx,y);c.lineTo(x,y);c.lineTo(x,y+15*sy);c.stroke();}
  sigThin(c,'SHOOTING THROUGH CYBERSPACE',W*.46,H*.94,17,{color:SIGC.ice,spacing:.6,glow:'#2f56ff',blur:8});
  sigThin(c,'88.8 FM  //  SIGNALWAVE',W*.16,H*.09,15,{color:SIGC.ice,spacing:.5});
  c.restore();
}
// Asphalt Aquarium FM ad: the attached dolphin photo (assets/signalwave/
// asphalt-aquarium.jpg, 1024 x 743) fills the 1024 x 512 board, cropped top and
// bottom only (25 px off the top so the orb clears the frame; both dolphins
// stay in view), with a soft navy bottom gradient and the lowercase copy
// "asphalt aquarium FM" at the bottom over the photo in the heavy condensed
// sans of the "depression" reference (bold Arial/Helvetica, 0.80 horizontal
// scale, tight tracking, white with a navy shadow). The Japanese translation
// "アスファルト水族館 FM" sits at the top in the same face and style (bold
// Japanese gothic, 0.80 horizontal scale, white with a navy shadow), fitted to
// 90% of the width with the English size as the minimum, so it is the same
// size or larger, plus an extra white outline of jpx*.04 on each side
// (lineWidth 2 x outline) to make the Japanese strokes thicker and readable. The photo and both lines are baked once into a cached layer;
// live frames blit it with a soft breathing glow and one brief CRT
// micro-glitch near the end.
const SIG_AD_SRC='assets/signalwave/asphalt-aquarium.jpg';
const SIG_AD_TEXT='asphalt aquarium FM';
const SIG_AD_JP='アスファルト水族館 FM';
const SIG_AD_FONT='Arial,"Helvetica Neue",Helvetica,"Liberation Sans",sans-serif';
const SIG_AD_JPFONT='"Yu Gothic","Meiryo","Hiragino Kaku Gothic ProN","Yu Gothic UI","Noto Sans JP","Noto Sans CJK JP",sans-serif';
const SIG_AD_SX=.80;
const SIG_AD_IMG=[];let SIG_AD_LOADED=0;
if(typeof Image!=='undefined'){const im=new Image();im.onload=()=>{SIG_AD_LOADED++;};im.src=imgSrc(SIG_AD_SRC);SIG_AD_IMG.push(im);}
function sigAdImgReady(){const im=SIG_AD_IMG[0];return !!(im&&im.complete&&im.naturalWidth>0);}
function sigAdFit(c,text,maxW,start=110,min=40,font=SIG_AD_FONT){
  let px=start;c.save();
  while(px>min){c.font=`700 ${px}px ${font}`;if(c.measureText(text).width*SIG_AD_SX<=maxW)break;px-=2;}
  c.restore();return px;
}
function sigAdText(c,text,cx,baseY,px,font=SIG_AD_FONT,outline=0){
  c.save();c.translate(cx,baseY);c.transform(SIG_AD_SX,0,0,1,0,0);
  c.font=`700 ${px}px ${font}`;c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';c.miterLimit=2;
  c.shadowColor='#06103c';c.shadowBlur=px*.16;c.fillStyle='rgba(6,14,60,.92)';
  c.fillText(text,px*.03,px*.06);c.fillText(text,px*.03,px*.06);
  c.shadowBlur=0;
  // Extra white outline (lineWidth 2 x outline) fattens every stroke of the face
  // by outline px on each side; used for the Japanese line, whose bold gothic
  // strokes are too thin to read on the distant Signalwave screens.
  if(outline>0){c.strokeStyle=SIGC.white;c.lineWidth=outline*2;c.strokeText(text,0,0);}
  c.fillStyle=SIGC.white;c.fillText(text,0,0);
  c.restore();
}
const SIG_AD_CACHE={key:'',cv:null};
function sigAdLayer(W,H){
  const key=W+'x'+H,ready=sigAdImgReady();
  if(ready&&SIG_AD_CACHE.key===key&&SIG_AD_CACHE.cv)return SIG_AD_CACHE.cv;
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  if(ready){
    const im=SIG_AD_IMG[0],sw=im.naturalWidth||1024,sh=im.naturalHeight||743,sc=Math.max(W/sw,H/sh),sw2=W/sc,sh2=H/sc,sx=(sw-sw2)/2,sy=Math.min(sh-sh2,25*(sh/743));
    c.drawImage(im,sx,sy,sw2,sh2,0,0,W,H);
  }else{
    bg(c,W,H,[[0,'#0a136e'],[.45,'#2f56ff'],[1,'#070a3c']]);
  }
  const g=c.createLinearGradient(0,H*.62,0,H);
  g.addColorStop(0,'rgba(4,10,48,0)');g.addColorStop(1,'rgba(4,10,48,.62)');
  c.fillStyle=g;c.fillRect(0,H*.62,W,H*.38);
  const px=sigAdFit(c,SIG_AD_TEXT,W*.74,110,40);
  sigAdText(c,SIG_AD_TEXT,W*.5,H-52-px*.21,px);
  const jpx=sigAdFit(c,SIG_AD_JP,W*.90,150,px,SIG_AD_JPFONT);
  sigAdText(c,SIG_AD_JP,W*.5,H*.066+jpx*.84,jpx,SIG_AD_JPFONT,jpx*.04);
  if(ready){SIG_AD_CACHE.key=key;SIG_AD_CACHE.cv=cv;}
  return cv;
}
function sigAdFull(W,H,L){
  if(!L.adFull||L.adRev!==SIG_AD_LOADED){L.adFull=canvas(W,H);sigDrawAd(L.adFull.getContext('2d'),W,H,0,true,L);L.adRev=SIG_AD_LOADED;}
  return L.adFull;
}
function sigDrawAd(c,W,H,t,still,L){
  c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  const ad=sigAdLayer(W,H);
  c.drawImage(ad,0,0);
  if(!still){
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.04+.025*Math.sin(t*2.1);c.drawImage(ad,0,0);c.restore();
    const pt=((t%SIG_PERIOD)+SIG_PERIOD)%SIG_PERIOD-SIG_AD_START;
    if(pt>4.55&&pt<4.72)tvMicro(c,W,H,ad,.9,Math.floor(pt*90)*13+7);
  }
  c.restore();
}
const SIG_CACHE={key:'',L:null,more:null};
function sigLayers(W,H,variant){
  const key=W+'x'+H+'|'+variant;
  let L=(SIG_CACHE.key===key&&SIG_CACHE.L)?SIG_CACHE.L:((SIG_CACHE.more&&SIG_CACHE.more.get(key))||null);
  if(!L){
    L={};
    L.title=sigTitleLayer(W,H,variant);
    L.gbg=sigGirlBgLayer(W,H);
    L.girl=sigGirlLayer(W,H);
    L.space=sigSpaceLayer(W,H);
    L.girlFull=canvas(W,H);sigDrawGirl(L.girlFull.getContext('2d'),W,H,0,true,L);
    L.spaceFull=canvas(W,H);sigDrawSpace(L.spaceFull.getContext('2d'),W,H,0,true,L);
    if(!SIG_CACHE.more)SIG_CACHE.more=new Map();
    if(SIG_CACHE.more.size>3)SIG_CACHE.more.clear();
    SIG_CACHE.more.set(key,L);SIG_CACHE.key=key;SIG_CACHE.L=L;
  }
  return L;
}
function sigCompose(c,W,H,t,still,variant){
  const L=sigLayers(W,H,variant),P=SIG_PERIOD,tt=still?0:((t%P)+P)%P;
  c.save();c.clearRect(0,0,W,H);c.fillStyle=SIGC.ink;c.fillRect(0,0,W,H);
  c.save();rr(c,20,20,W-40,H-40,24);c.clip();
  if(tt<6.5||tt>=23.3)sigDrawTitle(c,W,H,t,still,L);
  else if(tt<7.0)tvGlitch(c,W,H,L.title,L.girlFull,tt-6.5,.5,t);
  else if(tt<11.4)sigDrawGirl(c,W,H,t,still,L);
  else if(tt<11.9)tvGlitch(c,W,H,L.girlFull,L.spaceFull,tt-11.4,.5,t);
  else if(tt<16.4)sigDrawSpace(c,W,H,t,still,L);
  else if(tt<16.9)tvGlitch(c,W,H,L.spaceFull,sigAdFull(W,H,L),tt-16.4,.5,t);
  else if(tt<22.4)sigDrawAd(c,W,H,t,still,L);
  else tvGlitch(c,W,H,sigAdFull(W,H,L),L.title,tt-22.4,.9,t);
  if(!still){const sy=20+((t*52)%(H-40));const sg=c.createLinearGradient(0,sy-26,0,sy+26);sg.addColorStop(0,'rgba(210,230,255,0)');sg.addColorStop(.5,'rgba(220,235,255,.09)');sg.addColorStop(1,'rgba(210,230,255,0)');c.fillStyle=sg;c.fillRect(20,sy-26,W-40,52);}
  c.save();c.fillStyle='#02031a';c.globalAlpha=.16;for(let y=20;y<H-20;y+=3)c.fillRect(20,y,W-40,1);c.restore();
  c.save();const g=c.createRadialGradient(W/2,H/2,H*.26,W/2,H/2,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.76,'rgba(4,4,30,.22)');g.addColorStop(1,'rgba(3,4,26,.68)');c.fillStyle=g;c.fillRect(20,20,W-40,H-40);c.restore();
  c.restore();
  c.save();c.lineJoin='round';
  rr(c,15,15,W-30,H-30,30);c.strokeStyle='#01020f';c.lineWidth=16;c.stroke();
  rr(c,22,22,W-44,H-44,24);c.strokeStyle='rgba(169,188,255,.6)';c.lineWidth=2;c.stroke();
  rr(c,26,26,W-52,H-52,21);c.strokeStyle='rgba(47,60,190,.95)';c.lineWidth=5;c.stroke();
  const gl=c.createLinearGradient(0,0,W*.5,H*.5);gl.addColorStop(0,'rgba(255,255,255,.10)');gl.addColorStop(.5,'rgba(255,255,255,0)');
  c.fillStyle=gl;c.beginPath();c.moveTo(24,24);c.lineTo(W*.44,24);c.lineTo(W*.2,H-24);c.lineTo(24,H-24);c.closePath();c.fill();
  c.restore();
  c.restore();
}
// ---------- Nacre Heights billboard: calm sun cycle and reflective marquee ----------
// One very slow 54 s fade cycle. The sun fades through the five pastel colours
// from the palette reference and keeps the original sunset part of the cycle
// at t = 0; the sky and ground fade between dark complements so the sun always
// stays in contrast. The board title ("NACRE HEIGHTS" on the gate, "MOON BASIN
// APARTMENTS" on the Moon Basin Apartments rooftop board) marquees slowly in
// reflective pastel chrome letters at the same speed. No glitch effects;
// reduced motion holds the t = 0 frame.
const HG_PERIOD=54,HG_SPEED=26;
const HG_PALETTE=['#cbffe6','#afe9ff','#bfb9ff','#ffcfea','#feffbe'];
const HG_PHASES=[
  {sun:['#ffe9a0','#ff8f68','#ff3f92'],sky:['#0b0530','#32125f','#8a2c8a'],ground:['#2a0b4e','#12052c'],mountain:'#160736',grid:['#ff55d4','#7f45ff'],palm:'#12052c',accent:'#ff7ad9'}, // original sunset
  {sun:['#f4ffe0','#cbffe6','#5fdcb0'],sky:['#041a2e','#0a3f5c','#14708a'],ground:['#0a3340','#031822'],mountain:'#062530',grid:['#cbffe6','#3fa8b8'],palm:'#03161f',accent:'#7ff2d6'}, // mint
  {sun:['#eaf9ff','#afe9ff','#4a8cff'],sky:['#0a0838','#241a78','#4f3ec4'],ground:['#1c165c','#080628'],mountain:'#120c46',grid:['#afe9ff','#5f6cff'],palm:'#0a0730',accent:'#8fd0ff'}, // sky blue
  {sun:['#f4f1ff','#bfb9ff','#6a58d8'],sky:['#240a34','#4f1260','#96328c'],ground:['#3a0f4e','#190726'],mountain:'#2a0a3a',grid:['#ffcfea','#b06ad8'],palm:'#1c0828',accent:'#c9b8ff'}, // periwinkle
  {sun:['#fff0f8','#ffcfea','#ff6fb8'],sky:['#041c30','#0a3c5e','#166a8e'],ground:['#0a2840','#04141f'],mountain:'#061f30',grid:['#ffcfea','#3fa0d8'],palm:'#03141f',accent:'#ff9ad4'}, // pink
  {sun:['#fffedb','#feffbe','#e0cc52'],sky:['#140a42','#2c1c78','#5c46c0'],ground:['#1e1360','#0c072e'],mountain:'#140c48',grid:['#feffbe','#7a6ae0'],palm:'#0a0628',accent:'#fff2a0'} // pale yellow
];
function hgRgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
function hgRgba(h,a){const v=hgRgb(h);return `rgba(${v[0]},${v[1]},${v[2]},${a})`;}
function hgMix(a,b,u){const A=hgRgb(a),B=hgRgb(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*u).toString(16).padStart(2,'0')).join('');}
function hgState(t){
  const N=HG_PHASES.length,p=(((t/HG_PERIOD)%1)+1)%1*N,i=Math.floor(p),u=p-i,v=u*u*(3-2*u);
  const A=HG_PHASES[i%N],B=HG_PHASES[(i+1)%N],arr=(a,b)=>a.map((c,k)=>hgMix(c,b[k],v));
  return {phase:p,sun:arr(A.sun,B.sun),sky:arr(A.sky,B.sky),ground:arr(A.ground,B.ground),grid:arr(A.grid,B.grid),mountain:hgMix(A.mountain,B.mountain,v),palm:hgMix(A.palm,B.palm,v),accent:hgMix(A.accent,B.accent,v)};
}
function hgFit(ctx,text,maxW,start,min,track){
  let px=start;ctx.save();
  while(px>min){ctx.font=`900 ${px}px ${SANS}`;const w=[...text].reduce((a,ch)=>a+ctx.measureText(ch).width+px*track,0)-px*track;if(w<=maxW)break;px-=2;}
  ctx.restore();return px;
}
const HG_CACHE={key:'',L:null};
function hgLayers(W,H,title){
  const T=title||'NACRE HEIGHTS',key=W+'x'+H+'|'+T;
  let L=HG_CACHE.L&&HG_CACHE.key===key?HG_CACHE.L:HG_CACHE.more&&HG_CACHE.more.get(key);
  if(!L){
    const probe=canvas(8,8).getContext('2d'),px=hgFit(probe,T,W,H*.54,48,.03);
    probe.font=`900 ${px}px ${SANS}`;
    const tw=[...T].reduce((a,ch)=>a+probe.measureText(ch).width+px*.03,0)-px*.03;
    const gap=W*.13,tileW=Math.ceil(tw+gap),tile=canvas(tileW,H),g=tile.getContext('2d');
    chrome(g,T,tileW*.5,H*.47,px,SANS,[[0,'#ffffff'],[.12,'#cbffe6'],[.28,'#afe9ff'],[.44,'#bfb9ff'],[.6,'#ffcfea'],[.76,'#feffbe'],[.9,'#ffffff'],[1,'#bfb9ff']],{track:px*.03,outline:'#140b3a',extrude:'#1a1150',depth:Math.max(4,px*.075)});
    L={tile,tileW,tw,px,scratch:canvas(W,H)};
    if(!HG_CACHE.more)HG_CACHE.more=new Map();
    if(HG_CACHE.more.size>7)HG_CACHE.more.clear();
    HG_CACHE.more.set(key,L);HG_CACHE.key=key;HG_CACHE.L=L;
  }
  return L;
}
function hgDrawMarquee(c,W,H,t,still,P,L){
  const {tile,tileW,scratch}=L,scroll=still?0:((t*HG_SPEED)%tileW),x0=W*.5-tileW*.5-scroll;
  const g=scratch.getContext('2d');g.save();g.clearRect(0,0,W,H);
  g.drawImage(tile,x0,0);g.drawImage(tile,x0+tileW,0);g.drawImage(tile,x0+tileW*2,0);
  // moving gloss band and glass highlight stay inside the letters only
  g.globalCompositeOperation='source-atop';
  const gx=(still?.12:((t*.055)%1)*1.6-.3)*W;
  const gg=g.createLinearGradient(gx,0,gx+W*.2,H*.5);
  gg.addColorStop(0,'rgba(255,255,255,0)');gg.addColorStop(.45,'rgba(255,255,255,.58)');gg.addColorStop(.55,'rgba(255,255,255,.58)');gg.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gg;g.fillRect(0,0,W,H);
  const tg=g.createLinearGradient(0,H*.14,0,H*.5);
  tg.addColorStop(0,'rgba(255,255,255,.38)');tg.addColorStop(.55,'rgba(255,255,255,.04)');tg.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=tg;g.fillRect(0,0,W,H);
  g.restore();
  c.save();c.shadowColor=P.accent;c.shadowBlur=16;c.globalAlpha=.9;c.drawImage(scratch,0,0);c.shadowBlur=7;c.drawImage(scratch,0,0);c.restore();
}
function hgCompose(c,W,H,t,still,title){
  const L=hgLayers(W,H,title),P=hgState(still?0:t),y0=H*.8;
  c.save();c.clearRect(0,0,W,H);c.fillStyle='#070420';c.fillRect(0,0,W,H);
  c.save();rr(c,12,12,W-24,H-24,14);c.clip();
  bg(c,W,H,[[0,P.sky[0]],[.5,P.sky[1]],[.86,P.sky[2]],[1,P.sky[1]]]);
  stars(c,W,H,70,81,'#fff6ff');
  bloom(c,W*.78,H*.56,H*.42,hgRgba(P.sun[1],.32),.8);
  drawSun(c,W*.78,H*.6,H*.28,P.sun,true,hgRgba(P.sun[2],.4));
  mountains(c,W,H,H*.82,P.mountain,82,H*.13);
  c.fillStyle=lin(c,0,y0,0,H,[[0,hgRgba(P.ground[0],.82)],[1,P.ground[1]]]);c.fillRect(0,y0,W,H-y0);
  // faint mirrored word on the glossy grid ground
  const scroll=still?0:((t*HG_SPEED)%L.tileW),x0=W*.5-L.tileW*.5-scroll;
  c.save();c.beginPath();c.rect(0,y0,W,H-y0);c.clip();c.globalAlpha=.17;
  c.translate(0,y0);c.scale(1,-.42);c.translate(0,-y0);
  c.drawImage(L.tile,x0,0);c.drawImage(L.tile,x0+L.tileW,0);c.drawImage(L.tile,x0+L.tileW*2,0);
  c.restore();
  retroGrid(c,W,H,H*1.02,y0,P.grid[0],P.grid[1]);
  palm(c,W*.045,H*.98,H*.44,.34,P.palm);palm(c,W*.955,H*.98,H*.44,-.34,P.palm);
  hgDrawMarquee(c,W,H,t,still,P,L);
  tracked(c,'WELCOME TO',W*.15,H*.94,15,SANS,P.accent,8,hgRgba(P.accent,.85),7);
  star4(c,W*.09,H*.28,8,'#fff6d8');star4(c,W*.91,H*.24,8,'#fff6d8');
  neonBar(c,W*.5,H*.8,W*.44,3,P.accent);
  frameBorder(c,W,H,P.accent,10);
  c.restore();c.restore();
}
// ---------- Moon Basin Apartments wall TV: NOW PLAYING (25 Dec 2026) ----------
// Very tall rectangular TV screen ad on the south side wall of the Moon Basin
// Apartments tower (park x -134..-110, z 174, facing the park and the pier): a
// 768 x 1536 portrait screen on a 17 x 34 plane that covers most of the 24 x 38
// wall. The top bezel reads NOW PLAYING over a pulsing red ON AIR badge, the
// bottom strip names the station, and the screen shows the station that is on
// the park radio (window.TuesdayMobility.station(), the same value as
// state.mobility.station): the Asphalt Aquarium FM screen (dolphin photo,
// アスファルト水族館 FM, asphalt aquarium FM) while "aquarium" plays, and the
// EchoDDT screen (Skate Plex cover, ECHODDT, ULTRA ZONE SKATE PLEX,
// ウルトラ ゾーン スケート プレックス, pastel bars) while "echoddt" plays. A live
// equalizer, rising bubbles (aquarium) or a short CRT slice glitch (EchoDDT),
// a slow roll band and the breathing glow keep the screen alive; reduced
// motion holds one frame. Static layers are cached per station and image load;
// live frames blit the cache.
const MBTV_W=768,MBTV_H=1536,MBTV_SX=36,MBTV_SY=150,MBTV_SW=696,MBTV_SH=1258;
const MBTV_ONAIR=[314,116];
const MBTV_SYS='system-ui,"Segoe UI",Arial,"Helvetica Neue",sans-serif';
const MBTV_COVER=[];let MBTV_COVER_LOADED=0;
const MBTV_CACHE={key:'',cv:null};
function mbTvStation(){
  try{const M=window.TuesdayMobility;return M&&typeof M.station==='function'&&M.station()==='echoddt'?'echoddt':'aquarium';}catch(e){return 'aquarium';}
}
function mbTvCoverReady(){const im=MBTV_COVER[0];return !!(im&&im.complete&&im.naturalWidth>0);}
function mbTvLoadCover(){
  if(MBTV_COVER.length||typeof Image==='undefined'||typeof window==='undefined'||!window.ECHO_DDT_COVER)return;
  const im=new Image();im.onload=()=>{MBTV_COVER_LOADED++;};im.src=window.ECHO_DDT_COVER;MBTV_COVER.push(im);
}
if(typeof window!=='undefined'&&window.ECHO_DDT_COVER)mbTvLoadCover();
function tvRev(){return MBTV_COVER_LOADED+SIG_AD_LOADED;}
// Thin adapters to the shared fitTracked() / tracked() helpers, so the wall TV
// fits and draws its letters with the same code as the other sign-art boards.
function mbTvFit(c,text,maxW,start,min,weight,font,track=.08){return fitTracked(c,text,font,weight,maxW,start,track,min);}
function mbTvTracked(c,text,cx,cy,px,font,weight,color,track=.08,glow=null,blur=0){return tracked(c,text,cx,cy,px,font,color,px*track,glow,blur,weight);}
function mbTvAquariumScreen(c){
  const x=MBTV_SX,y=MBTV_SY,w=MBTV_SW,h=MBTV_SH,b=y+h,ready=sigAdImgReady(),im=ready?SIG_AD_IMG[0]:null;
  c.fillStyle='#060a3a';c.fillRect(x,y,w,h);
  if(ready){
    const sw=im.naturalWidth||1024,sh=im.naturalHeight||743,k=Math.max(w/sw,h/sh),sw2=w/k,sh2=h/k,sx=(sw-sw2)/2,sy=Math.min(sh-sh2,25*(sh/743));
    c.drawImage(im,sx,sy,sw2,sh2,x,y,w,h);
    c.fillStyle='rgba(4,10,48,.50)';c.fillRect(x,y,w,h);
  }else{
    const g=c.createLinearGradient(x,y,x,b);g.addColorStop(0,'#0a136e');g.addColorStop(.45,'#2f56ff');g.addColorStop(1,'#070a3c');c.fillStyle=g;c.fillRect(x,y,w,h);
  }
  let g2=c.createLinearGradient(0,y,0,y+330);g2.addColorStop(0,'rgba(3,8,44,.94)');g2.addColorStop(1,'rgba(3,8,44,0)');c.fillStyle=g2;c.fillRect(x,y,w,330);
  g2=c.createLinearGradient(0,b-520,0,b);g2.addColorStop(0,'rgba(4,10,48,0)');g2.addColorStop(.5,'rgba(4,10,48,.78)');g2.addColorStop(1,'rgba(3,7,36,.97)');c.fillStyle=g2;c.fillRect(x,b-520,w,520);
  const jpx=sigAdFit(c,SIG_AD_JP,w*.90,180,72,SIG_AD_JPFONT);
  sigAdText(c,SIG_AD_JP,x+w*.5,y+130,jpx,SIG_AD_JPFONT,jpx*.04);
  const py=y+322,ph=Math.round(w*743/1024);
  c.save();rr(c,x+6,py,w-12,ph,18);c.clip();
  if(ready)c.drawImage(im,x,py-2,w,ph+4);
  else{const fg=c.createLinearGradient(0,py,0,py+ph);fg.addColorStop(0,'#1b2a9c');fg.addColorStop(1,'#0a136e');c.fillStyle=fg;c.fillRect(x,py,w,ph);}
  c.restore();
  rr(c,x+4,py+2,w-8,ph-4,18);c.lineWidth=4;c.strokeStyle='rgba(186,228,255,.62)';c.stroke();
  const px=sigAdFit(c,SIG_AD_TEXT,w*.90,190,72,SIG_AD_FONT);
  sigAdText(c,SIG_AD_TEXT,x+w*.5,py+ph+142,px);
  neonBar(c,x+w*.5,py+ph+206,w*.54,4,'#8fd0ff');
}
function mbTvEchoScreen(c){
  const x=MBTV_SX,y=MBTV_SY,w=MBTV_SW,h=MBTV_SH,b=y+h;
  c.fillStyle='#05060f';c.fillRect(x,y,w,h);
  const g=c.createLinearGradient(x,y,x+w,b);g.addColorStop(0,'rgba(16,52,66,.80)');g.addColorStop(1,'rgba(32,20,60,.80)');c.fillStyle=g;c.fillRect(x,y,w,h);
  bloom(c,x+w*.18,y+240,w*.75,'rgba(120,240,255,.16)',.8);bloom(c,x+w*.86,y+h*.58,w*.7,'rgba(200,140,255,.14)',.8);
  const hpx=mbTvFit(c,'✧  SIGNALWAVE 88.8  ✧',w*.86,44,22,700,MBTV_SYS,.14);
  mbTvTracked(c,'✧  SIGNALWAVE 88.8  ✧',x+w*.5,y+58,hpx,MBTV_SYS,700,'#a2fff2',.14,'#3fe6d0',10);
  const cs=566,cx=x+(w-cs)/2,cy=y+112;
  rr(c,cx-8,cy-8,cs+16,cs+16,26);c.fillStyle='#0b1226';c.fill();c.lineWidth=3;c.strokeStyle='#a2fff2';c.stroke();
  c.save();rr(c,cx,cy,cs,cs,20);c.clip();
  mbTvLoadCover();
  if(mbTvCoverReady()){const im=MBTV_COVER[0],iw=im.naturalWidth||1409,ih=im.naturalHeight||1400,side=Math.min(iw,ih),sx=(iw-side)/2,sy=(ih-side)/2;c.drawImage(im,sx,sy,side,side,cx,cy,cs,cs);}
  else{const cg=c.createLinearGradient(cx,cy,cx+cs,cy+cs);cg.addColorStop(0,'#123a52');cg.addColorStop(1,'#22143c');c.fillStyle=cg;c.fillRect(cx,cy,cs,cs);mbTvTracked(c,'ECHODDT',cx+cs/2,cy+cs/2-30,96,MBTV_SYS,800,'#eefaff',.05,'#a2fff2',18);mbTvTracked(c,'SKATE PLEX',cx+cs/2,cy+cs/2+62,44,MBTV_SYS,700,'#a2fff2',.18);}
  c.restore();
  const px=mbTvFit(c,'ECHODDT',w*.86,150,72,800,MBTV_SYS,.07);
  mbTvTracked(c,'ECHODDT',x+w*.5,cy+cs+128,px,MBTV_SYS,800,'#eefaff',.07,'#a2fff2',24);
  c.save();c.fillStyle='#a2fff2';c.shadowColor='#a2fff2';c.shadowBlur=14;const uw=Math.min(w*.52,px*4.0);c.fillRect(x+w/2-uw/2,cy+cs+128+px*.56,uw,8);c.restore();
  const spx=mbTvFit(c,'ULTRA ZONE SKATE PLEX',w*.86,58,26,600,MBTV_SYS,.16);
  mbTvTracked(c,'ULTRA ZONE SKATE PLEX',x+w*.5,cy+cs+128+px*.56+58,spx,MBTV_SYS,600,'#f0e9ff',.16,'#c9b8ff',10);
  const jpx=mbTvFit(c,'ウルトラ ゾーン スケート プレックス',w*.86,38,20,700,SIG_AD_JPFONT,.10);
  mbTvTracked(c,'ウルトラ ゾーン スケート プレックス',x+w*.5,cy+cs+128+px*.56+58+56,jpx,SIG_AD_JPFONT,700,'#eefaff',.10,'#8fe6ff',8);
}
function mbTvBody(c,station){
  const W=MBTV_W,H=MBTV_H,echo=station==='echoddt',accent=echo?'#ff8ce0':'#63e9ff';
  c.fillStyle='#090615';c.fillRect(0,0,W,H);
  rr(c,8,8,W-16,H-16,48);
  const cg=c.createLinearGradient(0,0,0,H);cg.addColorStop(0,'#2a2056');cg.addColorStop(.35,'#191234');cg.addColorStop(1,'#0c0820');c.fillStyle=cg;c.fill();
  c.lineWidth=4;c.strokeStyle='#55469e';c.stroke();
  rr(c,18,18,W-36,H-36,40);c.lineWidth=2;c.strokeStyle='rgba(170,160,255,.26)';c.stroke();
  const hg=c.createLinearGradient(0,10,0,190);hg.addColorStop(0,'rgba(160,150,255,.24)');hg.addColorStop(1,'rgba(160,150,255,0)');c.fillStyle=hg;rr(c,12,12,W-24,186,42);c.fill();
  // NOW PLAYING header
  const px=mbTvFit(c,'NOW PLAYING',W-150,110,52,900,SANS,.10);
  mbTvTracked(c,'NOW PLAYING',W*.5,58,px,SANS,900,'#f4f8ff',.10,accent,30);
  mbTvTracked(c,'NOW PLAYING',W*.5,58,px,SANS,900,'#ffffff',.10,accent,8);
  // ON AIR badge (the red dot is drawn live in mbTvCompose)
  rr(c,282,94,204,44,22);c.fillStyle='#1f0a14';c.fill();c.lineWidth=2.5;c.strokeStyle='#ff5b7f';c.stroke();
  mbTvTracked(c,'ON AIR',404,117,26,SANS,800,'#ffd0d9',.20,'#ff4d6d',8);
  // screen recess and content
  rr(c,26,140,W-52,H-140-108,38);c.fillStyle='#06050f';c.fill();c.lineWidth=3;c.strokeStyle='rgba(140,130,220,.35)';c.stroke();
  c.save();rr(c,MBTV_SX,MBTV_SY,MBTV_SW,MBTV_SH,30);c.clip();
  if(echo)mbTvEchoScreen(c);else mbTvAquariumScreen(c);
  const vg=c.createRadialGradient(W/2,MBTV_SY+MBTV_SH*.48,MBTV_SH*.28,W/2,MBTV_SY+MBTV_SH*.5,MBTV_SH*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(.78,'rgba(3,4,20,.16)');vg.addColorStop(1,'rgba(2,3,16,.62)');c.fillStyle=vg;c.fillRect(MBTV_SX,MBTV_SY,MBTV_SW,MBTV_SH);
  const ig=c.createLinearGradient(0,MBTV_SY,0,MBTV_SY+46);ig.addColorStop(0,'rgba(0,0,0,.55)');ig.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=ig;c.fillRect(MBTV_SX,MBTV_SY,MBTV_SW,46);
  c.save();c.globalAlpha=.07;c.fillStyle='#ffffff';c.beginPath();c.moveTo(MBTV_SX+40,MBTV_SY);c.lineTo(MBTV_SX+250,MBTV_SY);c.lineTo(MBTV_SX+40,MBTV_SY+MBTV_SH);c.lineTo(MBTV_SX,MBTV_SY+MBTV_SH);c.lineTo(MBTV_SX,MBTV_SY+40);c.closePath();c.fill();c.restore();
  c.restore();
  rr(c,MBTV_SX-4,MBTV_SY-4,MBTV_SW+8,MBTV_SH+8,33);c.lineWidth=2;c.strokeStyle=echo?'rgba(255,140,224,.5)':'rgba(99,233,255,.5)';c.stroke();
  // bottom strip: station name
  rr(c,70,H-96,W-140,58,16);c.fillStyle='#0a0718';c.fill();c.lineWidth=2.5;c.strokeStyle=accent;c.stroke();
  const label=echo?'ECHODDT  ·  ULTRA ZONE SKATE PLEX':'ASPHALT AQUARIUM FM  ·  88.8';
  const lpx=mbTvFit(c,label,W-190,48,22,800,SANS,.10);
  mbTvTracked(c,label,W*.5,H-67,lpx,SANS,800,echo?'#ffe6f6':'#d9f6ff',.10,accent,14);
}
function mbTvLayer(W,H,station){
  mbTvLoadCover();
  const rev=station==='echoddt'?(mbTvCoverReady()?1:0):(sigAdImgReady()?1:0);
  const key=W+'x'+H+'|'+station+'|'+rev;
  if(MBTV_CACHE.key===key&&MBTV_CACHE.cv)return MBTV_CACHE.cv;
  const cv=canvas(W,H),c=cv.getContext('2d');
  c.save();c.scale(W/MBTV_W,H/MBTV_H);mbTvBody(c,station);c.restore();
  MBTV_CACHE.key=key;MBTV_CACHE.cv=cv;return cv;
}
function mbTvBubbles(c,t){
  c.save();c.lineWidth=3;
  for(let i=0;i<12;i++){
    const sd=i*7.3+2.1,sx=MBTV_SX+34+((i*97+31)%(MBTV_SW-68)),spd=34+((i*29)%41),span=MBTV_SH+90;
    const yy=MBTV_SY+MBTV_SH+40-((t*spd+sd*53)%span),r=4+((i*13)%11),sw=Math.sin(t*2.2+sd)*7;
    c.globalAlpha=.30;c.strokeStyle='#c8f4ff';c.beginPath();c.arc(sx+sw,yy,r,0,TAU);c.stroke();
    c.globalAlpha=.5;c.fillStyle='#eafcff';c.beginPath();c.arc(sx+sw-r*.35,yy-r*.35,r*.22,0,TAU);c.fill();
  }
  c.restore();
}
function mbTvGlitch(c,L,t,k){
  const p=((t%10)+10)%10;if(p<9.58||p>9.8)return;
  const rand=rng(Math.floor(t*30)*17+5);
  for(let i=0;i<5;i++){
    const gy=MBTV_SY+rand()*MBTV_SH,gh=6+rand()*28,dx=(rand()-.5)*48;
    c.drawImage(L,MBTV_SX*k,gy*k,MBTV_SW*k,gh*k,MBTV_SX+dx,gy,MBTV_SW,gh);
    c.fillStyle=rand()<.5?'rgba(162,255,242,.4)':'rgba(4,8,18,.55)';c.fillRect(MBTV_SX,gy,MBTV_SW,2);
  }
}
function mbTvBars(c,t,still,station){
  const n=28,x0=MBTV_SX+48,base=MBTV_SY+MBTV_SH-40,w=MBTV_SW-96,gap=6,bw=(w-(n-1)*gap)/n,maxH=176;
  const echo=station==='echoddt',cols=['#a2fff2','#ffb3e6','#c9b8ff','#fff3a0','#8fe6ff','#ffd0a8'];
  const grad=c.createLinearGradient(0,base-maxH,0,base);grad.addColorStop(0,'#d6fbff');grad.addColorStop(.45,'#63c8ff');grad.addColorStop(1,'#2f56ff');
  for(let i=0;i<n;i++){
    const e=.5+.5*Math.cos((i/(n-1)-.5)*Math.PI*1.15);let a;
    if(still)a=.22+.42*Math.abs(Math.sin(i*1.7+1.2));
    else a=.16+.62*Math.abs(Math.sin(t*4.6+i*1.31))*(.55+.45*Math.abs(Math.sin(t*1.9+i*.47+2)))+.14*Math.sin(t*7.3+i*2.1);
    a=Math.max(.07,Math.min(1,a));
    const bh=Math.max(8,maxH*a*(.5+.5*e)),bx=x0+i*(bw+gap);
    c.fillStyle=echo?cols[i%cols.length]:grad;
    rr(c,bx,base-bh,bw,bh,3);c.fill();
    c.globalAlpha=still?.6:.55+.35*Math.sin(t*5+i);c.fillStyle=echo?'rgba(255,255,255,.85)':'rgba(235,252,255,.9)';c.fillRect(bx,base-bh-2,bw,3);c.globalAlpha=1;
  }
}
function mbTvCompose(c,W,H,t,still){
  const st=mbTvStation(),L=mbTvLayer(W,H,st),k=W/MBTV_W;
  c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.drawImage(L,0,0,W,H);
  c.scale(W/MBTV_W,H/MBTV_H);
  c.save();rr(c,MBTV_SX,MBTV_SY,MBTV_SW,MBTV_SH,30);c.clip();
  if(!still){
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.04+.025*Math.sin(t*2.1);c.drawImage(L,0,0,MBTV_W,MBTV_H);c.restore();
    if(st==='aquarium')mbTvBubbles(c,t);else mbTvGlitch(c,L,t,k);
    const span=MBTV_SH+260,band=MBTV_SY-130+(((t*95)%span)+span)%span;
    const bg=c.createLinearGradient(0,band,0,band+130);bg.addColorStop(0,'rgba(210,238,255,0)');bg.addColorStop(.5,'rgba(210,238,255,.08)');bg.addColorStop(1,'rgba(210,238,255,0)');
    c.fillStyle=bg;c.fillRect(MBTV_SX,band,MBTV_SW,130);
  }
  mbTvBars(c,t,still,st);
  c.fillStyle='rgba(4,8,18,.13)';for(let y=MBTV_SY+1;y<MBTV_SY+MBTV_SH;y+=5)c.fillRect(MBTV_SX,y,MBTV_SW,2);
  c.restore();
  const on=still?1:.3+.7*(.5+.5*Math.sin(t*3.4+1));
  c.save();c.fillStyle='#1f0a14';c.beginPath();c.arc(MBTV_ONAIR[0],MBTV_ONAIR[1],15,0,TAU);c.fill();
  c.globalAlpha=on;c.fillStyle='#ff4d6d';c.shadowColor='#ff4d6d';c.shadowBlur=20*on;c.beginPath();c.arc(MBTV_ONAIR[0],MBTV_ONAIR[1],9.5,0,TAU);c.fill();c.restore();
  c.restore();
}
// Venice bowls entry sign: tall weathered white metal board on two posts, green
// lettering, city seal, 269 and wave mark, stickers, spray paint and marker tags
// like the Venice Beach Skate Park sign photo. The title text stays VENICE BOWLS.
def('venice-bowls-sign',512,1024,(c,W,H)=>{
  const GREEN='#17633f',GREEN2='#2b7752',DARKGREEN='#1d3024',T=Math.PI*2,rand=rng(1182900);
  c.fillStyle=lin(c,0,0,W*.35,H,[[0,'#f3f1e7'],[.42,'#e9e6da'],[.78,'#dedbcd'],[1,'#cfccbd']]);c.fillRect(0,0,W,H);
  // weathered metal: edge shading, ghost stains, rain streaks, scratches
  c.save();c.fillStyle=lin(c,0,0,W,0,[[0,'rgba(70,68,60,.24)'],[.06,'rgba(70,68,60,0)'],[.94,'rgba(70,68,60,0)'],[1,'rgba(70,68,60,.26)']]);c.fillRect(0,0,W,H);c.restore();
  for(let i=0;i<150;i++){const x=rand()*W,y=rand()*H,w=3+rand()*28,h=6+rand()*95;c.fillStyle=`rgba(${rand()<.55?'92,86,72':'255,255,248'},${.015+rand()*.05})`;c.fillRect(x,y,w,h);}
  for(let i=0;i<26;i++){const x=32+rand()*(W-64);c.fillStyle=lin(c,0,0,0,H,[[0,'rgba(96,86,64,.14)'],[.3,'rgba(96,86,64,.055)'],[1,'rgba(96,86,64,0)']]);c.fillRect(x,14,5+rand()*17,H-28);}
  c.strokeStyle='#a7a49a';c.lineWidth=10;c.strokeRect(5,5,W-10,H-10);c.strokeStyle='rgba(255,255,255,.65)';c.lineWidth=2;c.strokeRect(12,12,W-24,H-24);
  c.strokeStyle='rgba(84,80,70,.35)';c.lineWidth=1;for(let i=0;i<38;i++){const x=26+rand()*(W-52),y=30+rand()*(H-60);c.beginPath();c.moveTo(x,y);c.lineTo(x+6+rand()*30,y+(rand()-.5)*10);c.stroke();}
  for(const [x,y] of [[27,29],[W-27,29],[27,H-29],[W-27,H-29],[W/2,22],[W/2,H-22]]){c.fillStyle='#87847a';c.beginPath();c.arc(x,y,7,0,T);c.fill();c.fillStyle='#cfccc0';c.beginPath();c.arc(x-2,y-2,3,0,T);c.fill();}
  // green park header, kept text VENICE BOWLS
  c.textAlign='center';c.textBaseline='middle';
  tracked(c,'FUNDED BY QUIMBY FUNDS',W/2,50,16,SANS,GREEN,3.3);
  c.fillStyle=GREEN;c.fillRect(46,67,W-92,3);c.fillRect(46,75,W-92,2);
  const pxV=fitPx(c,'VENICE',p=>'900 '+p+'px '+SANS,W-92,86,48,900);c.font='900 '+pxV+'px '+SANS;c.fillStyle=GREEN;c.fillText('VENICE',W/2,130);
  const pxB=fitPx(c,'BOWLS',p=>'900 '+p+'px '+SANS,W-92,92,48,900);c.font='900 '+pxB+'px '+SANS;c.fillText('BOWLS',W/2,218);
  tracked(c,'SKATE PARK',W/2,279,23,SANS,GREEN2,6);
  c.fillStyle=GREEN;c.fillRect(46,302,W-92,2);c.fillRect(46,310,W-92,4);
  // city seal on the left
  c.save();c.translate(106,390);
  c.strokeStyle='#59635b';c.lineWidth=3;c.beginPath();c.arc(0,0,51,0,T);c.stroke();c.lineWidth=1.5;c.beginPath();c.arc(0,0,44,0,T);c.stroke();
  c.fillStyle='#687168';c.font='700 7px '+SANS;c.textAlign='center';const ring='CITY OF LOS ANGELES';[...ring].forEach((ch,i)=>{const a=-Math.PI*.92+i/(ring.length-1)*Math.PI*1.84;c.save();c.rotate(a);c.fillText(ch,0,-47.5);c.restore();});
  c.fillStyle='#dad7cc';c.strokeStyle='#5a6259';c.lineWidth=2;c.beginPath();c.moveTo(-20,-21);c.lineTo(20,-21);c.lineTo(20,5);c.quadraticCurveTo(20,23,0,31);c.quadraticCurveTo(-20,23,-20,5);c.closePath();c.fill();c.stroke();
  c.fillStyle='#a34a43';c.fillRect(-17,-18,34,11);c.fillStyle='#4c6b8c';c.fillRect(-17,-7,34,11);c.fillStyle='#e7e1cf';c.fillRect(-17,4,34,4);
  c.fillStyle='#a34a43';c.fillRect(-4,-18,8,20);c.fillStyle='#d8b45e';c.fillRect(-8,-21,16,3);c.fillStyle='#3c4550';c.fillRect(-7,9,5,10);c.fillRect(2,9,5,10);c.fillRect(-8,8,7,2);c.fillRect(1,8,7,2);
  c.restore();
  // 269 center, wave mark right
  c.fillStyle=DARKGREEN;c.font='800 54px '+SANS;c.fillText('269',264,388);
  c.save();c.strokeStyle=GREEN;c.lineWidth=8;c.lineCap='round';for(let k=0;k<3;k++){c.beginPath();for(let y=0;y<=56;y+=2){const x=398+k*17+Math.sin(y*.22+k*.8)*5;if(y===0)c.moveTo(x,438-y);else c.lineTo(x,438-y);}c.stroke();}c.restore();
  c.save();c.fillStyle=GREEN;c.font='italic 700 11px '+ROUND;c.textAlign='right';c.fillText('We make',366,362);c.fillText('LA a better',366,376);c.fillText('place',366,390);c.restore();
  // green park print rows under the seal
  tracked(c,'ANTONIO R. VILLARAIGOSA',W/2,452,25,SANS,DARKGREEN,1.6);
  c.font='italic 700 21px '+SERIF;c.fillStyle=DARKGREEN;c.fillText('Mayor',W/2,489);
  tracked(c,'ROSENDAHL, Council Member',W/2,521,18,SANS,GREEN,1.8);
  c.font='italic 700 17px '+SERIF;c.fillStyle=GREEN;c.fillText('Eleventh Council District',W/2,546);
  c.fillStyle=GREEN;c.fillRect(46,562,W-92,3);
  tracked(c,'DEPARTMENT OF RECREATION AND PARKS',W/2,587,19,SANS,GREEN,1.1);
  tracked(c,'CITY OF LOS ANGELES',W/2,618,23,SANS,GREEN,2.5);
  c.fillStyle=GREEN;c.fillRect(46,638,W-92,2);
  const rows=[['Board of Recreation and Park Commissioners',660,15,'italic 700'],['LUIS SANCHEZ  ·  President',684,16,'700'],['CANDY SPEIL  ·  Vice President',707,16,'700'],['JOHNATHAN WILLIAMS  ·  Commissioner',730,16,'700'],['JON KIRK MUKRI  ·  General Manager',753,16,'700'],['MARGARET JONES  ·  Public Works',776,15,'700']];
  for(const [txt,y,px,fw] of rows)tracked(c,txt,W/2,y,px,SANS,GREEN2,1.1,null,0,fw==='700'?700:700);
  c.fillStyle=GREEN;c.fillRect(46,794,W-92,2);
  // helper strokes
  const stroke=(pts,col,w,alpha=1)=>{c.save();c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.restore();};
  const loopTag=(cx,cy,sx,sy,n,seed,col,w,alpha=1)=>{const q=rng(seed),pts=[];for(let i=0;i<n;i++){const a=i*1.55+q()*1.3,r0=.25+q()*.8;pts.push([cx+Math.cos(a)*sx*r0,cy+Math.sin(a)*sy*r0]);}stroke(pts,col,w,alpha);};
  const sticker=(x,y,w,h,rot,bg,fg,lines,border='#f6f3e8')=>{c.save();c.translate(x,y);c.rotate(rot);c.fillStyle='rgba(20,18,14,.22)';rr(c,-w/2+3,-h/2+4,w,h,4);c.fill();c.fillStyle=bg;rr(c,-w/2,-h/2,w,h,4);c.fill();c.strokeStyle=border;c.lineWidth=2;rr(c,-w/2+2,-h/2+2,w-4,h-4,3);c.stroke();c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';lines.forEach((ln,i)=>{let px=Math.min(h/(lines.length+1.1),w/(ln.length*.62));px=Math.max(7,Math.min(px,17));c.font='900 '+px+'px '+SANS;c.fillText(ln,0,(i-(lines.length-1)/2)*(px*1.08));});c.restore();};
  // blue spray-painted loop on the middle-left, with overspray and drips
  c.save();c.globalAlpha=.16;c.fillStyle='#2386c7';for(let i=0;i<130;i++){const x=52+rand()*215,y=494+rand()*290,r=3+rand()*17;c.beginPath();c.arc(x,y,r,0,T);c.fill();}c.restore();
  stroke([[64,632],[79,548],[112,492],[151,520],[159,586],[127,612],[108,558],[131,502],[182,512],[205,580],[195,651],[150,713],[107,687],[92,641]],'#1e82c4',22,.72);
  stroke([[72,642],[92,570],[125,510],[164,540]],'#176ca9',8,.8);
  stroke([[105,672],[103,760]],'#1e82c4',6,.68);stroke([[151,708],[149,792]],'#1e82c4',5,.6);stroke([[190,648],[194,724]],'#1e82c4',4,.5);
  // stickers scattered across the middle, some over the print
  sticker(128,424,48,62,-.09,'#b62a24','#fff7e5',['GULF','DOOM']);
  sticker(222,452,46,36,.12,'#f1ebd9','#232323',['DTLA','81']);
  sticker(272,512,34,46,.08,'#17191b','#f2efe4',['NO','AGE']);
  sticker(85,500,34,28,-.16,'#e3ad36','#191919',['SK8']);
  sticker(358,492,44,52,.06,'#1a1c1e','#f4f0e2',['NOPE','269']);
  sticker(402,562,54,38,-.1,'#f0eee3','#1c1c1c',['VENICE','LOCALS']);
  sticker(330,684,58,26,.07,'#ee7b33','#1a1a1a',['SEKA','SKATE']);
  sticker(428,642,40,46,-.05,'#d8d4c7','#202020',['LA','96']);
  c.save();c.fillStyle='#e6dfcb';c.beginPath();c.arc(272,578,23,0,T);c.fill();c.strokeStyle='#242424';c.lineWidth=2;c.stroke();c.fillStyle='#242424';c.beginPath();c.arc(272,571,12,Math.PI,0);c.fill();c.fillRect(258,574,28,13);c.fillStyle='#e6dfcb';c.fillRect(263,578,5,5);c.fillRect(276,578,5,5);c.fillRect(269,586,6,4);c.restore();
  c.save();c.translate(416,700);c.rotate(-.09);c.fillStyle='#17191b';rr(c,-52,-23,104,46,4);c.fill();c.strokeStyle='#f0eee3';c.lineWidth=2;rr(c,-49,-20,98,40,3);c.stroke();c.fillStyle='#f3f0e4';c.font='900 14px '+SANS;c.textAlign='center';c.fillText('DONT · BLINK',0,-6);c.font='800 11px '+SANS;c.fillText('AND DRIVE',0,10);c.restore();
  sticker(190,538,40,24,-.2,'#77b8c6','#13292f',['VNC']);
  sticker(438,756,36,34,.1,'#89c7a0','#173b26',['SK8','LA']);
  sticker(68,760,44,34,-.08,'#e4dfce','#1e1e1e',['LOCAL','ONLY']);
  // black marker tags and scribbles
  loopTag(252,632,92,62,14,31,'#17181a',9,.88);
  loopTag(160,706,72,46,12,37,'#1a1b1d',8,.84);
  loopTag(338,760,96,52,14,41,'#17181a',10,.9);
  stroke([[56,706],[84,672],[111,714],[146,664],[178,716],[214,660],[246,710]],'#17181a',7,.86);
  stroke([[278,598],[315,548],[308,616],[357,556],[344,632],[392,574]],'#1e1f21',6,.86);
  stroke([[50,812],[121,778],[176,824],[240,770],[300,826],[364,768],[448,800]],'#151719',11,.9);
  stroke([[82,866],[154,824],[210,882],[276,830],[336,884],[402,838],[454,872]],'#151719',10,.88);
  stroke([[262,568],[336,512],[422,478]],'#1d1e20',4,.82);
  stroke([[84,476],[154,462],[206,474]],'#2a2b2d',4,.74);
  // thick crossed black slashes through the lower half
  stroke([[54,900],[130,842],[218,792],[318,748],[430,704]],'#151618',12,.9);
  stroke([[62,772],[150,822],[250,882],[356,948],[452,934]],'#131416',11,.9);
  // red-orange spray block bottom right with a black tag over it
  c.save();c.globalAlpha=.22;c.fillStyle='#df3d27';for(let i=0;i<90;i++){const x=304+rand()*164,y=828+rand()*150,r=7+rand()*22;c.beginPath();c.arc(x,y,r,0,T);c.fill();}c.restore();
  stroke([[326,916],[346,862],[370,902],[392,852],[416,902],[438,864]],'#d93724',28,.72);
  stroke([[334,900],[363,864],[388,894],[414,862]],'#ed5c31',10,.7);
  loopTag(390,916,70,42,12,43,'#151618',13,.95);
  stroke([[342,982],[364,910],[389,968],[412,904],[442,958]],'#141517',12,.94);
  // black bubble tag with a pale outline near the bottom-left
  c.save();c.translate(144,936);c.rotate(-.08);c.font='900 118px '+SANS;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='#e8e4d3';c.lineWidth=16;c.strokeText('V',0,0);c.strokeStyle='#1a1c1d';c.lineWidth=6;c.strokeText('V',0,0);c.fillStyle='#17191b';c.fillText('V',0,0);c.fillStyle='rgba(238,235,220,.8)';c.font='900 15px '+SANS;c.fillText('VENICE',56,18);c.restore();
  c.save();c.translate(250,964);c.rotate(.05);c.fillStyle='#16181a';rr(c,-74,-30,148,54,5);c.fill();c.strokeStyle='#e8e4d3';c.lineWidth=2;rr(c,-71,-27,142,48,4);c.stroke();c.fillStyle='#f0ecde';c.font='900 27px '+SANS;c.textAlign='center';c.fillText('SK8 PARK',0,-3);c.restore();
  // more small black marker marks on top
  stroke([[410,596],[436,586],[452,602],[435,616]],'#191a1c',5,.86);
  stroke([[302,668],[327,654],[346,672],[326,690],[304,676]],'#191a1c',5,.82);
  stroke([[64,588],[96,574],[112,592]],'#1b1c1e',4,.8);
  stroke([[176,598],[206,584],[232,600],[214,620],[190,612]],'#1b1c1e',4,.78);
  stroke([[230,912],[270,884],[306,908],[292,940],[254,936],[246,906]],'#e9e5d5',6,.84);
  // final grime, scuffs and edge wear
  for(let i=0;i<70;i++){const x=rand()*W,y=790+rand()*(H-810),w=8+rand()*40,h=1+rand()*4;c.fillStyle=`rgba(42,38,30,${.04+rand()*.1})`;c.fillRect(x,y,w,h);}
  c.fillStyle=lin(c,0,H*.74,0,H,[[0,'rgba(55,48,35,0)'],[1,'rgba(55,48,35,.28)']]);c.fillRect(0,H*.74,W,H*.26);
  for(let i=0;i<26;i++){const x=rand()*W,y=rand()*H;c.fillStyle='rgba(245,240,224,.35)';c.fillRect(x,y,1.5+rand()*12,1);}
});
function painter(id){
  const e=registry.get(id);if(!e)return null;
  return (ctx,w,h,t,still)=>e.fn(ctx,w||e.w,h||e.h,t,still);
}
function paint(id,ctx,w,h,t,still){const p=painter(id);if(!p)return false;p(ctx,w||registry.get(id).w,h||registry.get(id).h,t,still);return true;}
function size(id){const e=registry.get(id);return e?[e.w,e.h]:[1024,512];}
function ids(){return [...registry.keys()];}
function imgRev(){return SL_LOADED+NN_LOADED+SIG_AD_LOADED+LD_LOADED;}
return {paint,painter,size,ids,registry,imgRev,tvRev};
})();
