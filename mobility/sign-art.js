/* Nacre sign art: painted canvas billboards for the Riviera, Nacre Heights and
   Dream District. Every board is drawn locally with Canvas 2D (no remote
   assets), in the vaporwave, slushwave, signalwave, chrome goth and Nightcall
   styles. Opaque canvases only; engine.js uploads them as art textures. */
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
  const {skew=0,core='#fff8ef',fill=false,glow=px*.42,weight=800,stroke=0,stretch=1,rot=0,fontExtra=''}=opt;
  ctx.save();ctx.translate(cx,cy);if(rot)ctx.rotate(rot);ctx.transform(stretch,0,skew,1,0,0);
  ctx.font=`${fontExtra}${weight} ${px}px ${font}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineCap='round';
  if(fill){
    ctx.shadowColor=color;ctx.shadowBlur=glow;ctx.fillStyle=color;ctx.fillText(text,0,0);ctx.fillText(text,0,0);
    ctx.shadowBlur=glow*.35;ctx.fillText(text,0,0);
    ctx.shadowBlur=0;ctx.globalAlpha=.8;ctx.fillStyle=core;ctx.font=`${fontExtra}${weight} ${px*.965}px ${font}`;ctx.fillText(text,0,0);
  }else{
    const lw=stroke||px*.055;
    for(const [w,a,b] of [[lw*3.4,.32,glow*1.7],[lw*1.8,.9,glow],[lw,.8,glow*.3]]){ctx.globalAlpha=a;ctx.shadowColor=color;ctx.shadowBlur=b;ctx.strokeStyle=color;ctx.lineWidth=w;ctx.strokeText(text,0,0);}
    ctx.globalAlpha=1;ctx.shadowBlur=glow*.3;ctx.lineWidth=lw*.5;ctx.strokeStyle=core;ctx.strokeText(text,0,0);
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
function lotus(ctx,cx,cy,s){
  ctx.save();ctx.translate(cx,cy);
  const rings=[[9,s*1.05,-.16,'#b79bff','#f6c6e8',.62],[7,s*.82,0,'#e7b4ff','#ffd0e4',.76],[5,s*.58,.05,'#ffd0e6','#fff4ff',.9]];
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
function kana(ctx,text,cx,cy,size,color,spacing=.08){
  ctx.save();ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=size*.3;ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=.95;
  const chars=[...text],adv=size*.9,sp=size*spacing,total=chars.length*adv+(chars.length-1)*sp;let x=cx-total/2+adv/2;
  for(const ch of chars){const gl=KANA[ch];if(gl){ctx.save();ctx.translate(x-adv/2,cy-size/2);ctx.scale(size,size);ctx.lineWidth=.09;for(const s of gl){ctx.beginPath();ctx.moveTo(s[1],s[2]);if(s[3]==='L')ctx.lineTo(s[4],s[5]);else ctx.quadraticCurveTo(s[4],s[5],s[6],s[7]);ctx.stroke();}ctx.restore();}x+=adv+sp;}
  ctx.restore();return total;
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
def('motel-nacre-retrowave',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0b0322'],[.45,'#2a0a52'],[.72,'#7b1a7e'],[.86,'#c3306f'],[1,'#1c0736']]);
  stars(c,W,H,90,5);
  bloom(c,W*.5,H*.52,H*.52,'rgba(255,80,190,.32)',.8);
  triFrame(c,W*.5,H*.27,W*.4,H*.36,'#ff5bd0','#ffb347');
  drawSun(c,W*.5,H*.44,H*.26,['#fff28a','#ff9b54','#ff3f8e'],true,'rgba(255,120,190,.5)');
  mountains(c,W,H,H*.77,'#1c0838',12,H*.12);
  retroGrid(c,W,H,H*.98,H*.67,'#ff4fd8','#7a3dff');
  palm(c,W*.055,H*.95,H*.44,.42,'#150630');palm(c,W*.945,H*.95,H*.44,-.42,'#150630');
  tracked(c,'HIGHWAY 88  ·  VACANCY  ·  OPEN ALL NIGHT',W*.5,H*.075,24,SANS,'#ffe6f6',7,'#ff4fd8',10);
  neon(c,'Motel',W*.33,H*.44,132,BRUSH,'#ffb52e',{skew:-.12,rot:-.06,glow:38,core:'#fff6c8',fontExtra:'italic '});
  chrome(c,'NACRE',W*.50,H*.665,188,SANS,[[0,'#fff0f6'],[.18,'#ff9ad6'],[.36,'#c42bd1'],[.5,'#ffd1ee'],[.56,'#5a168f'],[.70,'#ff66c4'],[.86,'#ffd08a'],[1,'#fff3fb']],{extrude:'#3b0c6e',outline:'#180633',glow:'#ff4fd8',glowBlur:34,track:6});
  neonBar(c,W*.5,H*.835,W*.52,6,'#62f4ff');
  tracked(c,'MOTEL NACRE  ·  LIDO BEACH ROAD',W*.5,H*.895,23,SERIF,'#d9faff',5,'#37dfff',8);
  frameBorder(c,W,H,'#ff6ad5',10);
});
def('motel-nacre-pylon',512,1024,(c,W,H)=>{
  bg(c,W,H,[[0,'#0b0322'],[.45,'#2a0a52'],[.75,'#7b1a7e'],[1,'#1c0736']]);
  stars(c,W,H,60,6);
  bloom(c,W*.5,H*.42,W*.6,'rgba(255,100,200,.35)',.8);
  drawSun(c,W*.5,H*.38,W*.32,['#fff28a','#ff9b54','#ff3f8e'],true,'rgba(255,120,190,.5)');
  mountains(c,W,H,H*.7,'#1c0838',13,H*.08);
  c.save();rr(c,22,22,W-44,H-44,22);c.strokeStyle='#ff5bd0';c.shadowColor='#ff5bd0';c.shadowBlur=22;c.lineWidth=8;c.stroke();c.strokeStyle='#ffe2f8';c.shadowBlur=0;c.lineWidth=2;c.stroke();c.restore();
  neon(c,'Motel',W*.5,H*.52,108,BRUSH,'#ffb52e',{skew:-.1,rot:-.05,glow:30,core:'#fff6c8',fontExtra:'italic '});
  chrome(c,'NACRE',W*.5,H*.64,118,SANS,[[0,'#fff0f6'],[.2,'#ff9ad6'],[.42,'#c42bd1'],[.52,'#fff'],[.6,'#5a168f'],[.74,'#ff66c4'],[.9,'#ffd08a'],[1,'#fff']],{extrude:'#3b0c6e',outline:'#180633',glow:'#ff4fd8',glowBlur:24,track:4});
  neonBar(c,W*.5,H*.72,W*.62,5,'#62f4ff');
  rr(c,W*.2,H*.78,W*.6,H*.085,18);c.fillStyle='#12082c';c.fill();neon(c,'VACANCY',W*.5,H*.822,48,SANS,'#ff4f9e',{fill:true,glow:20,core:'#fff0fa',weight:900});
  tracked(c,'HIGHWAY 88  ·  LIDO BEACH',W*.5,H*.92,21,SANS,'#d9faff',4,'#37dfff',8);
});
def('motel-nacre-side',512,256,(c,W,H)=>{
  bg(c,W,H,[[0,'#160636'],[.6,'#4a1478'],[1,'#a12b82']]);
  stars(c,W,H,40,7);
  drawSun(c,W*.82,H*.42,H*.26,['#fff28a','#ff9b54','#ff3f8e'],true,'rgba(255,120,190,.45)');
  neon(c,'Motel',W*.34,H*.44,70,BRUSH,'#ffb52e',{skew:-.12,rot:-.05,glow:22,core:'#fff6c8',fontExtra:'italic '});
  chrome(c,'NACRE',W*.42,H*.74,72,SANS,[[0,'#fff0f6'],[.25,'#ff9ad6'],[.5,'#fff'],[.58,'#6f2bc0'],[.78,'#ffd08a'],[1,'#fff']],{extrude:'#3b0c6e',outline:'#180633',glow:'#ff4fd8',glowBlur:18,track:2});
  frameBorder(c,W,H,'#ff6ad5',8);
});
def('nacre-riviera-gate',1024,256,(c,W,H)=>{
  bg(c,W,H,[[0,'#120736'],[.5,'#4a156e'],[.82,'#c34a8e'],[1,'#2a0f4e']]);
  stars(c,W,H,70,8);
  drawSun(c,W*.5,H*.6,H*.56,['#fff0a8','#ff9b7a','#ff4f9e'],true,'rgba(255,130,190,.45)');
  mountains(c,W,H,H*.84,'#1c0a40',14,H*.15);
  retroGrid(c,W,H,H*1.02,H*.8,'#ff55d4','#7f45ff');
  palm(c,W*.06,H*.98,H*.55,.36,'#12052c');palm(c,W*.94,H*.98,H*.55,-.36,'#12052c');
  const px=fitChrome(c,'NACRE RIVIERA',SANS,900,W*.8,156);
  chrome(c,'NACRE RIVIERA',W*.5,H*.5,px,SANS,[[0,'#ffffff'],[.2,'#ffe2f4'],[.4,'#ff9bdc'],[.5,'#ffffff'],[.58,'#6a3bd0'],[.72,'#ffd59a'],[.88,'#9fefff'],[1,'#ffffff']],{extrude:'#220a54',outline:'#12042c',glow:'#ff58cf',glowBlur:24});
  tracked(c,'SOUTH BEACH  ·  OPAL COAST  ·  LIDO NACRE',W*.5,H*.82,22,SANS,'#e6fff9',5,'#63e9ff',7);
  frameBorder(c,W,H,'#ff8ce0',10);
});
def('opal-pavilion',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0f0b3e'],[.42,'#39227e'],[.74,'#8a4cb8'],[1,'#2a1560']]);
  stars(c,W,H,100,15);
  bloom(c,W*.3,H*.4,H*.5,'rgba(160,230,255,.35)',.8);bloom(c,W*.7,H*.44,H*.44,'rgba(255,150,230,.32)',.8);
  // opal dome
  c.save();const dx=W*.76,dy=H*.46,dr=H*.24;c.shadowColor='#ffb3ea';c.shadowBlur=34;
  const dg=c.createRadialGradient(dx-dr*.3,dy-dr*.35,dr*.1,dx,dy,dr);dg.addColorStop(0,'#ffffff');dg.addColorStop(.3,'#ffd0f0');dg.addColorStop(.55,'#a9ecff');dg.addColorStop(.8,'#b09cff');dg.addColorStop(1,'#4a3aa8');
  c.fillStyle=dg;c.beginPath();c.ellipse(dx,dy,dr*1.15,dr,0,Math.PI,TAU);c.lineTo(dx-dr*1.15,dy+dr*.18);c.lineTo(dx+dr*1.15,dy+dr*.18);c.closePath();c.fill();c.restore();
  // sea
  c.fillStyle=lin(c,0,H*.62,0,H,[[0,'rgba(255,160,220,.3)'],[.2,'#2a2f96'],[1,'#0d1150']]);c.fillRect(0,H*.62,W,H*.38);
  for(let i=0;i<10;i++){c.fillStyle='rgba(230,240,255,.25)';c.fillRect(W*(.05+.09*i),H*(.68+(i%3)*.03),W*(.07+.03*(i%4)),3);}
  mountains(c,W,H,H*.66,'#1c0d4a',16,H*.1);
  // tiny pavilion columns
  c.fillStyle='rgba(230,200,245,.45)';for(let i=0;i<7;i++)c.fillRect(W*(.08+i*.028),H*.56,W*.012,H*.16);
  const px=fitChrome(c,'OPAL PAVILION',SANS,900,W*.64,150);
  chrome(c,'OPAL PAVILION',W*.36,H*.42,px,SANS,[[0,'#ffffff'],[.2,'#ffe2f6'],[.4,'#ff9bdc'],[.5,'#ffffff'],[.58,'#5a3fc8'],[.72,'#a9f1ff'],[.88,'#ffe6a8'],[1,'#ffffff']],{extrude:'#2a1160',outline:'#140633',glow:'#ff7ad9',glowBlur:26});
  neonBar(c,W*.32,H*.69,W*.5,5,'#6ff2ff');
  tracked(c,'PAVILION  ·  SUNSET DECK  ·  OPAL DOME',W*.32,H*.80,21,SANS,'#ffe6f8',5,'#ff7ad9',7);
  frameBorder(c,W,H,'#8fe6ff',10);
});
def('lido-nacre',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0c0734'],[.4,'#3c1468'],[.68,'#b23a84'],[.82,'#ff8f7a'],[1,'#2a0f4e']]);
  stars(c,W,H,80,17);
  drawSun(c,W*.72,H*.44,H*.3,['#fff2a8','#ff9b66','#ff4f8e'],true,'rgba(255,130,170,.5)');
  c.fillStyle=lin(c,0,H*.62,0,H,[[0,'rgba(255,170,150,.35)'],[.15,'#3a2a96'],[1,'#0d1152']]);c.fillRect(0,H*.62,W,H*.38);
  for(let i=0;i<12;i++){c.fillStyle='rgba(255,235,220,.3)';c.fillRect(W*(.04+.08*i),H*(.68+(i%3)*.032),W*(.07+.03*(i%4)),3);}
  mountains(c,W,H,H*.65,'#1c0a44',18,H*.09);
  palm(c,W*.06,H*.96,H*.46,.42,'#13052e');palm(c,W*.94,H*.96,H*.46,-.42,'#13052e');
  neon(c,'Lido',W*.34,H*.38,122,BRUSH,'#ffb52e',{skew:-.12,rot:-.06,glow:34,core:'#fff6c8',fontExtra:'italic '});
  chrome(c,'NACRE',W*.5,H*.6,172,SANS,[[0,'#fff0f6'],[.2,'#ffb0de'],[.4,'#ff5fa8'],[.5,'#ffffff'],[.58,'#7a2aa8'],[.72,'#ffe08a'],[.88,'#9ff2ff'],[1,'#ffffff']],{extrude:'#320e66',outline:'#160633',glow:'#ff6ad5',glowBlur:30,track:6});
  neonBar(c,W*.5,H*.77,W*.5,5,'#6ff2ff');
  tracked(c,'LIDO BEACH  ·  TERRACE  ·  SUNSET',W*.5,H*.85,24,SANS,'#eafcff',6,'#5fe6ff',7);
  frameBorder(c,W,H,'#ff8ce0',10);
});
// ---------- Nacre Heights ----------
def('nacre-heights-gate',1024,256,(c,W,H)=>{
  bg(c,W,H,[[0,'#0b0530'],[.5,'#32125f'],[.85,'#8a2c8a'],[1,'#240b4e']]);
  stars(c,W,H,80,81);
  drawSun(c,W*.5,H*.62,H*.6,['#ffe9a0','#ff8f68','#ff3f92'],true,'rgba(255,110,190,.45)');
  mountains(c,W,H,H*.85,'#160736',82,H*.15);
  retroGrid(c,W,H,H*1.02,H*.79,'#ff55d4','#7f45ff');
  palm(c,W*.055,H*.98,H*.56,.34,'#12052c');palm(c,W*.945,H*.98,H*.56,-.34,'#12052c');
  tracked(c,'WELCOME TO',W*.5,H*.17,20,SANS,'#ffe6fb',10,'#ff7ad9',8);
  const px=fitChrome(c,'NACRE HEIGHTS',SANS,900,W*.86,158);
  chrome(c,'NACRE HEIGHTS',W*.5,H*.5,px,SANS,[[0,'#ffffff'],[.18,'#ffe9fb'],[.36,'#ffa1dd'],[.5,'#fff7ff'],[.58,'#6f3bd6'],[.72,'#ffd08a'],[.86,'#8fe9ff'],[1,'#ffffff']],{extrude:'#240a58',outline:'#12042c',glow:'#ff58cf',glowBlur:24});
  star4(c,W*.1,H*.3,9,'#fff6d8');star4(c,W*.9,H*.28,9,'#fff6d8');
  neonBar(c,W*.5,H*.77,W*.58,4,'#6bf2ff');
  frameBorder(c,W,H,'#ff8ce0',10);
});
def('moon-basin-apartments',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#100a34'],[.42,'#3a176e'],[.7,'#8a338f'],[.86,'#e06a9f'],[1,'#231048']]);
  stars(c,W,H,90,71);
  crescent(c,W*.13,H*.22,H*.1,'#fff2d6','#ffd9f0');
  drawSun(c,W*.8,H*.37,H*.22,['#fff0a8','#ff9d6a','#ff4f9e'],true,'rgba(255,130,190,.45)');
  mountains(c,W,H,H*.65,'#1c0b42',72,H*.1);
  palm(c,W*.055,H*.94,H*.4,.32,'#150733');palm(c,W*.95,H*.94,H*.4,-.32,'#150733');
  const px=fitChrome(c,'MOON BASIN',SANS,900,W*.66,160);
  chrome(c,'MOON BASIN',W*.5,H*.46,px,SANS,[[0,'#ffffff'],[.2,'#d9fbff'],[.38,'#8fe6ff'],[.5,'#fff6ff'],[.57,'#3a8fbf'],[.7,'#ffe7a8'],[.86,'#ffb7e6'],[1,'#ffffff']],{extrude:'#1d0a47',outline:'#12062f',glow:'#7fe0ff',glowBlur:26});
  neon(c,'APARTMENTS',W*.5,H*.66,86,SANS,'#ff7ad9',{fill:true,glow:26,core:'#fff0fa',weight:800});
  neonBar(c,W*.5,H*.77,W*.5,4,'#ff7ad9');
  tracked(c,'NACRE HEIGHTS  ·  MOON BASIN FORECOURT',W*.5,H*.855,21,SANS,'#ffe6f8',6,'#ff7ad9',7);
  frameBorder(c,W,H,'#ff8ce0',10);
});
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
def('signalwave-tag',512,256,(c,W,H)=>{
  bg(c,W,H,[[0,'#050824'],[.55,'#101a4c'],[1,'#24164e']]);
  scan(c,W,H,4,.14,'#000');
  const r=rng(102);for(let i=0;i<160;i++){c.fillStyle=`rgba(180,210,255,${.04+.1*r()})`;c.fillRect(r()*W,r()*H,2+r()*18,1);}
  c.save();c.strokeStyle='rgba(140,220,255,.5)';c.lineWidth=3;for(let i=0;i<4;i++){c.beginPath();c.arc(W*.1,H*.44,H*.08+i*H*.07,-Math.PI*.42,-Math.PI*.08);c.stroke();}c.fillStyle='#0a1038';c.beginPath();c.moveTo(W*.065,H*.86);c.lineTo(W*.1,H*.2);c.lineTo(W*.135,H*.86);c.closePath();c.fill();c.fillStyle='#ff5bd0';c.beginPath();c.arc(W*.1,H*.19,7,0,TAU);c.fill();c.restore();
  neon(c,'SIGNALWAVE',W*.56,H*.3,62,SANS,'#ff7ad9',{fill:true,glow:20,core:'#fff2fb',weight:900});
  neon(c,'88.8 FM',W*.56,H*.58,52,SANS,'#ffd45e',{fill:true,glow:20,core:'#fffbe6',weight:900});
  tracked(c,'ALL NIGHT BROADCAST',W*.56,H*.82,17,SANS,'#c9f4ff',5,'#59dfff',6);
  frameBorder(c,W,H,'#6fe8ff',8);
});
def('signalwave-monolith-billboard',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#050824'],[.45,'#0d1440'],[.8,'#1b2468'],[1,'#0b0f34']]);
  scan(c,W,H,4,.13,'#000');
  const r=rng(101);for(let i=0;i<240;i++){c.fillStyle=`rgba(180,210,255,${.04+.1*r()})`;c.fillRect(r()*W,r()*H,2+r()*22,1);}
  c.save();c.strokeStyle='rgba(140,220,255,.45)';c.lineWidth=3;for(let i=0;i<4;i++){c.beginPath();c.arc(W*.105,H*.52,H*.1+i*H*.07,-Math.PI*.42,-Math.PI*.08);c.stroke();}
  c.fillStyle='#0a1038';c.beginPath();c.moveTo(W*.075,H*.82);c.lineTo(W*.105,H*.28);c.lineTo(W*.135,H*.82);c.closePath();c.fill();c.fillRect(W*.095,H*.30,W*.02,H*.52);c.fillStyle='#ff5bd0';c.shadowColor='#ff5bd0';c.shadowBlur=16;c.beginPath();c.arc(W*.105,H*.27,8,0,TAU);c.fill();c.restore();
  rr(c,W*.82,H*.085,158,44,22);c.fillStyle='#ff2f6f';c.shadowColor='#ff2f6f';c.shadowBlur=18;c.fill();c.shadowBlur=0;c.fillStyle='#fff';c.font=`800 24px ${SANS}`;c.textAlign='center';c.textBaseline='middle';c.fillText('ON AIR',W*.82+79,H*.085+23);
  const px=fitChrome(c,'SIGNALWAVE',SANS,900,W*.64,160);
  c.save();c.font=`900 ${px}px ${SANS}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(255,70,180,.75)';c.fillText('SIGNALWAVE',W*.5-px*.035,H*.245);c.fillStyle='rgba(70,225,255,.7)';c.fillText('SIGNALWAVE',W*.5+px*.035,H*.245+4);c.restore();
  chrome(c,'SIGNALWAVE',W*.5,H*.245,px,SANS,[[0,'#ffffff'],[.2,'#ffe7f8'],[.38,'#ffb0de'],[.5,'#ffffff'],[.58,'#6f7de0'],[.74,'#a6f2ff'],[.88,'#ffe6a8'],[1,'#ffffff']],{extrude:'#131a4c',outline:'#070a24',glow:'#ff5bd0',glowBlur:26});
  const p2=fitChrome(c,'88.8 FM',SANS,900,W*.34,110);
  neon(c,'88.8 FM',W*.27,H*.57,p2,SANS,'#ffd45e',{fill:true,glow:24,core:'#fffbe6',weight:900});
  tracked(c,'88.8 ON YOUR DIAL',W*.27,H*.67,20,SANS,'#ffd9f4',6,'#ff5bd0',7);
  tuner(c,W*.50,H*.43,W*.44,H*.25,{needle:88.8});
  tracked(c,'ALL NIGHT BROADCAST  ·  NACRE HEIGHTS  ·  88.8 FM',W*.5,H*.83,22,SANS,'#d9f4ff',7,'#59dfff',9);
  neonBar(c,W*.5,H*.915,W*.78,4,'#59dfff');
  frameBorder(c,W,H,'#ff6ad5',10);
});
def('signalwave-spire-billboard',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#070a26'],[.5,'#161d52'],[1,'#2a1a5a']]);
  scan(c,W,H,4,.12,'#000');
  stars(c,W,H,50,111,'#d8e4ff');
  bloom(c,W*.72,H*.45,H*.55,'rgba(255,90,200,.25)',.7);
  c.save();c.translate(W*.73,H*.46);
  for(let rad=H*.34;rad>H*.05;rad-=H*.045){c.strokeStyle=rad>H*.30?'#ff7ad9':(rad>H*.2?'#ffd76a':'#6fe8ff');c.globalAlpha=.75;c.lineWidth=6;c.shadowColor=c.strokeStyle;c.shadowBlur=14;c.beginPath();c.arc(0,0,rad,0,TAU);c.stroke();}
  c.shadowBlur=0;c.globalAlpha=1;c.fillStyle='rgba(8,12,44,.8)';c.beginPath();c.arc(0,0,H*.19,0,TAU);c.fill();
  for(let i=0;i<36;i++){const a=i/36*TAU,r1=H*.30,r2=H*.275;c.strokeStyle='#ffe6c8';c.lineWidth=i%3===0?4:2;c.beginPath();c.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);c.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);c.stroke();}
  c.fillStyle='#fff';c.font=`900 ${Math.round(H*.15)}px ${SANS}`;c.textAlign='center';c.textBaseline='middle';c.fillText('88.8',0,4);
  c.fillStyle='#6fe8ff';c.font=`800 ${Math.round(H*.055)}px ${SANS}`;c.fillText('FM',0,H*.12);
  c.rotate(-.6);c.strokeStyle='#ff4fa8';c.lineWidth=8;c.shadowColor='#ff4fa8';c.shadowBlur=22;c.beginPath();c.moveTo(0,0);c.lineTo(0,-H*.31);c.stroke();c.shadowBlur=0;c.fillStyle='#fff';c.beginPath();c.arc(0,0,12,0,TAU);c.fill();
  c.restore();
  tracked(c,'NACRE HEIGHTS  ·  PIRATE RADIO',W*.31,H*.17,20,SANS,'#ffd9f4',5,'#ff5bd0',7);
  const px=fitChrome(c,'SIGNAL',SANS,900,W*.5,136);
  chrome(c,'SIGNAL',W*.29,H*.37,px,SANS,[[0,'#ffffff'],[.25,'#ffb7ea'],[.5,'#ffffff'],[.56,'#5b47c9'],[.74,'#ffd76a'],[1,'#ffffff']],{extrude:'#131a4c',outline:'#070a24',glow:'#ff5bd0',glowBlur:24});
  chrome(c,'WAVE',W*.29,H*.56,px,SANS,[[0,'#ffffff'],[.25,'#8fefff'],[.5,'#ffffff'],[.56,'#3b48c9'],[.74,'#ff8fd6'],[1,'#ffffff']],{extrude:'#131a4c',outline:'#070a24',glow:'#5be0ff',glowBlur:24});
  neon(c,'88.8 FM',W*.29,H*.73,68,SANS,'#ffd45e',{fill:true,glow:24,core:'#fffbe6',weight:800});
  tracked(c,'SOUND FROM THE OTHER SIDE',W*.29,H*.84,18,SANS,'#d9f4ff',5,'#5be0ff',6);
  frameBorder(c,W,H,'#6fe8ff',10);
});
// ---------- Pirate TV ----------
def('pirate-tv-billboard',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#081252'],[.45,'#1c2d8e'],[.7,'#3d54c4'],[.82,'#7c86e0'],[1,'#0c155e']]);
  stars(c,W,H,70,121,'#e6ecff');
  c.fillStyle=lin(c,0,H*.66,0,H,[[0,'rgba(255,150,220,.35)'],[.15,'#2a328f'],[1,'#070b42']]);c.fillRect(0,H*.66,W,H*.34);
  for(let i=0;i<12;i++){c.fillStyle='rgba(225,235,255,.22)';c.fillRect(W*(.04+.08*i),H*(.70+(i%3)*.035),W*(.07+.03*(i%4)),3);}
  c.save();c.fillStyle='#070c3e';[[.06,.05,.34],[.15,.035,.24],[.78,.05,.32],[.9,.04,.22]].forEach(([fx,fw,fh])=>{c.fillRect(W*fx,H*(.84-fh),W*fw,H*.16+fh*H);});c.beginPath();c.arc(W*.12,H*.60,H*.055,0,TAU);c.fill();c.fillRect(W*.12-H*.05,H*.64,H*.10,H*.2);c.restore();
  const bx0=W*.74,by0=H*.08,bw=W*.2,bh=H*.2;c.fillStyle='#0a0e2c';c.fillRect(bx0-8,by0-8,bw+16,bh+16);
  ['#f4f0e6','#f2e34d','#3fe0e8','#4be06a','#f04fd2','#f24b4b','#4b6bf2'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(bx0+i*bw/7,by0,bw/7+1,bh);});
  c.fillStyle='rgba(6,10,30,.35)';for(let y=by0;y<by0+bh;y+=5)c.fillRect(bx0,y,bw,2);
  const px=fitPx(c,'PIRATE TV',s=>`900 ${s}px ${SANS}`,W*.7,170);
  interlaced(c,'PIRATE TV',W*.44,H*.36,px,SANS,'#fff8e8',{glow:'#c9d6ff',stripe:9});
  rr(c,W*.81,H*.43,158,62,12);c.fillStyle='#ffe9c2';c.fillRect(W*.81,H*.43,158,62);c.fillStyle='#0c1450';c.font=`900 46px ${SANS}`;c.textAlign='center';c.textBaseline='middle';c.fillText('24H',W*.81+79,H*.43+33);
  neon(c,'NO SIGNAL AFTER 3AM',W*.44,H*.58,62,SANS,'#ff5bd0',{fill:true,glow:24,core:'#fff0fb',weight:800});
  tracked(c,'PIRATE TV  ·  BROADCAST FROM THE BREAKWATER',W*.44,H*.72,21,SANS,'#e6eeff',5,'#9fb7ff',8);
  kana(c,'スラッシュウェイブ',W*.44,H*.83,30,'#ffe9cf',.08);
  frameBorder(c,W,H,'#ff7ad9',10);
});
// ---------- Slush House and Melt Garden ----------
def('slush-house-billboard',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#b9d6ff'],[.35,'#8f9cf2'],[.7,'#b48cf0'],[1,'#4b3cc0']]);
  const r=rng(131);for(let i=0;i<24;i++)bloom(c,r()*W,r()*H*.7,30+r()*70,i%2?'rgba(255,170,240,.35)':'rgba(160,240,255,.4)',.5);
  bloom(c,W*.5,H*.36,W*.5,'rgba(255,120,220,.42)',.8);
  slushCup(c,W*.27,H*.56,H*.22,{straw:'#ff58b8'});
  slushCup(c,W*.73,H*.56,H*.185,{straw:'#ff8a4f',body1:'#ffe0fb',body2:'#6f7de8',body3:'#7a3fd6',dome1:'#ffd6f2',dome2:'#6a62e6'});
  const px=fitPx(c,'SLUSHWAVE',s=>`900 ${s}px ${SANS}`,W*.68,140,40);
  neon(c,'SLUSHWAVE',W*.5,H*.15,px,SANS,'#ff5bd0',{fill:true,glow:32,core:'#fff8ff',weight:900});
  const sw=fitPx(c,'SLUSH HOUSE',s=>`900 ${s}px ${ROUND}`,W*.82,104,34);
  waveText(c,'SLUSH HOUSE',W*.5,H*.835,sw,'#2f7bff','#0b2b9c','#7fe9ff');
  tracked(c,'MELT INTO THE NIGHT  ·  SLUSHWAVE',W*.5,H*.95,19,SANS,'#f4f8ff',5,'#ff8ce0',6);
  frameBorder(c,W,H,'#ff8ce0',10);
});
def('slush-house-facade',512,256,(c,W,H)=>{
  poolWater(c,W,H,141);
  const sp=fitText(c,'Slushwave',s=>`italic 700 ${s}px ${SERIF}`,W*.76,104,.18);
  serifItalic(c,'Slushwave',W*.5,H*.43,sp,[[0,'#eafcff'],[.35,'#7fd0ff'],[.75,'#1844b8'],[1,'#0c2c86']],{glow:'#bff4ff',outline:'#0a2a72'});
  tracked(c,'SLUSH HOUSE',W*.5,H*.86,24,SANS,'#ffffff',9,'#63d9ff',8);
  frameBorder(c,W,H,'#a9e8ff',8);
});
def('melt-garden-billboard',1024,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#080a42'],[.35,'#141c78'],[.62,'#3b2c96'],[.8,'#8a52c4'],[1,'#2a1668']]);
  stars(c,W,H,110,151,'#e6e9ff');
  bloom(c,W*.5,H*.52,W*.55,'rgba(255,150,230,.3)',.8);
  // Earth limb
  c.save();c.beginPath();c.arc(W*.5,H*1.75,W*.65,0,TAU);const eg=c.createRadialGradient(W*.5,H*1.05,20,W*.5,H*1.5,W*.8);eg.addColorStop(0,'#9fe6ff');eg.addColorStop(.38,'#2f6fd8');eg.addColorStop(1,'#0d1e6e');c.fillStyle=eg;c.shadowColor='#8fe6ff';c.shadowBlur=42;c.fill();c.restore();
  for(let i=0;i<6;i++){c.strokeStyle='rgba(220,246,255,.3)';c.lineWidth=5;c.beginPath();c.ellipse(W*.5,H*(1.06+i*.03),W*(.2+.1*i),18,i*.3,0,Math.PI);c.stroke();}
  // lotus, orbs, dolphins
  lotus(c,W*.77,H*.72,H*.26,153);
  orb(c,W*.71,H*.42,H*.055);orb(c,W*.85,H*.60,H*.04,'#ffffff','#ffd6f0','#c448b8');
  dolphin(c,W*.58,H*.58,H*.14,'#bfe6ff',1,'#9fdcff');
  dolphin(c,W*.93,H*.55,H*.1,'#ff9bd6',-1,'#ff8fd0');
  const px=fitPx(c,'SLUSHWAVE',s=>`900 ${s}px ${SANS}`,W*.8,150);
  interlaced(c,'SLUSHWAVE',W*.45,H*.20,px,SANS,'#fff7e8',{glow:'#d8dcff',stripe:8});
  kana(c,'スラッシュウェイブ',W*.45,H*.32,32,'#fff0d2',.09);
  neon(c,'MELT GARDEN',W*.38,H*.76,94,SANS,'#ff6ad5',{fill:true,glow:30,core:'#fff6ff',weight:900});
  neonBar(c,W*.38,H*.885,W*.46,4,'#6ff2ff');
  tracked(c,'SLUSHWAVE MELT GARDEN  ·  WEST EDGE  ·  DREAM IN MELT',W*.45,H*.95,19,SANS,'#f0f2ff',5,'#ff8ce0',8);
  frameBorder(c,W,H,'#ff9be0',12);
});
def('melt-garden-blade',256,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#0a0f4e'],[.4,'#2533a8'],[.75,'#8a5fe0'],[1,'#2a1668']]);
  stars(c,W,H,40,161,'#eef');
  bloom(c,W*.5,H*.5,W*.6,'rgba(255,150,230,.3)',.7);
  slushCup(c,W*.5,H*.155,H*.075,{straw:'#ff58b8'});
  const p1=fitPx(c,'SLUSH',s=>`900 ${s}px ${ROUND}`,W*.82,84,26);
  waveText(c,'SLUSH',W*.5,H*.42,p1,'#5b9bff','#0d2fa8','#8fe6ff');
  const p2=fitPx(c,'WAVE',s=>`900 ${s}px ${ROUND}`,W*.82,84,26);
  waveText(c,'WAVE',W*.5,H*.575,p2,'#ff8fe0','#6a1ea8','#ff8fe0');
  neonBar(c,W*.5,H*.685,W*.56,4,'#ff7ad9');
  tracked(c,'MELT',W*.5,H*.765,38,SANS,'#fff4ff',6,'#ff7ad9',8,800);
  tracked(c,'GARDEN',W*.5,H*.845,36,SANS,'#fff4ff',5,'#63e6ff',8,800);
  frameBorder(c,W,H,'#ff9be0',10);
});
def('melt-garden-neon',512,256,(c,W,H)=>{
  poolWater(c,W,H,171);
  const sp=fitText(c,'Slushwave',s=>`italic 700 ${s}px ${SERIF}`,W*.76,104,.18);
  serifItalic(c,'Slushwave',W*.5,H*.42,sp,[[0,'#eafcff'],[.35,'#7fd0ff'],[.75,'#1844b8'],[1,'#0c2c86']],{glow:'#bff4ff',outline:'#0a2a72'});
  tracked(c,'MELT GARDEN',W*.5,H*.83,27,SANS,'#fff6ff',9,'#ff7ad9',8);
  frameBorder(c,W,H,'#8fe6ff',8);
});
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
function nightTunnel(c,W,H,vpx,vpy,seed){
  c.fillStyle='#03051c';c.fillRect(0,0,W,H);
  bloom(c,vpx,vpy,H*.62,'rgba(70,160,255,.6)',.9);
  const r=rng(seed);
  const cols=['rgba(80,210,255,.85)','rgba(70,120,255,.8)','rgba(80,255,170,.7)','rgba(235,245,255,.9)','rgba(255,215,100,.75)','rgba(255,90,180,.5)'];
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<110;i++){
    const a=r()*TAU,len=H*(.25+.75*r()),w=H*(.004+.02*r()),col=cols[Math.floor(r()*cols.length)],alpha=.25+.6*r();
    const ca=Math.cos(a),sa=Math.sin(a),nx=-sa,ny=ca,x0=vpx+ca*H*.035,y0=vpy+sa*H*.035,x1=vpx+ca*len,y1=vpy+sa*len;
    c.fillStyle=col;c.globalAlpha=alpha;c.beginPath();c.moveTo(x0+nx*w*.15,y0+ny*w*.15);c.lineTo(x1+nx*w,y1+ny*w);c.lineTo(x1-nx*w,y1-ny*w);c.lineTo(x0-nx*w*.15,y0-ny*w*.15);c.closePath();c.fill();
  }
  c.restore();
  // road horizon and lane dashes
  c.save();c.globalAlpha=.5;c.fillStyle='rgba(255,225,120,.65)';for(let i=0;i<5;i++){const t=i/5,y=vpy+H*(.14+t*t*.42);c.fillRect(vpx-W*.02-t*W*.03,y,W*(.03+t*.07),H*.012+t*H*.014);}c.restore();
  bloom(c,vpx,vpy,H*.16,'rgba(255,255,255,.95)',.9);
}
function redSmear(c,x,y,w,h,seed){
  const r=rng(seed);c.save();c.translate(x,y);c.fillStyle='#ff2f3f';c.shadowColor='#ff2f3f';c.shadowBlur=12;
  for(let i=0;i<10;i++){const px=(i/10-.5)*w,ph=h*(.45+.55*r());c.globalAlpha=.65+.3*r();c.beginPath();c.moveTo(px-w*.025,0);c.lineTo(px+w*.025,-ph*.18);c.lineTo(px+w*.03,ph);c.lineTo(px-w*.02,ph*.82);c.closePath();c.fill();}
  c.restore();
}
def('nightcall-billboard',1024,512,(c,W,H)=>{
  nightTunnel(c,W,H,W*.42,H*.43,211);
  redSmear(c,W*.82,H*.17,W*.26,H*.2,212);
  redSmear(c,W*.24,H*.94,W*.3,H*.15,213);
  neon(c,'LATE NIGHT DRIVE',W*.42,H*.115,30,SANS,'#e9f2ff',{fill:true,glow:16,core:'#ffffff',weight:800});
  const pn=fitBrush(c,'NIGHTCALL',W*.86,210,60,{stretch:1.08,skew:-.14});
  brush(c,'NIGHTCALL',W*.5,H*.60,pn,'#ff2f9d',{glow:'#ff2f9d',rot:-.06,skew:-.14,stretch:1.08,seed:214});
  neonBar(c,W*.5,H*.845,W*.42,4,'#ff3fa8');
  tracked(c,'DREAM LINE  ·  LATE NIGHT DRIVE',W*.5,H*.905,28,SANS,'#ffffff',7,'#8fe6ff',8);
  frameBorder(c,W,H,'#ff4fb4',12);
});
def('nightcall-marquee',512,256,(c,W,H)=>{
  nightTunnel(c,W,H,W*.5,H*.44,221);
  redSmear(c,W*.82,H*.2,W*.24,H*.18,222);
  const pn=fitBrush(c,'Nightcall',W*.84,124,34,{stretch:1.04,skew:-.12});
  brush(c,'Nightcall',W*.5,H*.46,pn,'#ff2f9d',{glow:'#ff2f9d',rot:-.05,skew:-.12,stretch:1.04,seed:223});
  neonBar(c,W*.5,H*.76,W*.56,3,'#ff3fa8');
  tracked(c,'DREAM LINE  ·  NIGHT CALL',W*.5,H*.865,18,SANS,'#ffffff',5,'#8fe6ff',6);
  frameBorder(c,W,H,'#ff4fb4',8);
});
def('nightcall-blade',256,512,(c,W,H)=>{
  bg(c,W,H,[[0,'#05071e'],[.5,'#141a54'],[1,'#2a1450']]);
  nightTunnel(c,W,H,W*.5,H*.28,231);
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
function painter(id){
  const e=registry.get(id);if(!e)return null;
  return (ctx,w,h)=>e.fn(ctx,w||e.w,h||e.h);
}
function paint(id,ctx,w,h){const p=painter(id);if(!p)return false;p(ctx,w||registry.get(id).w,h||registry.get(id).h);return true;}
function size(id){const e=registry.get(id);return e?[e.w,e.h]:[1024,512];}
function ids(){return [...registry.keys()];}
return {paint,painter,size,ids,registry};
})();
