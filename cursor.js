/* Cursorus Internetics pointer with bubble trail, or the old chromatic microterminal arrow with sparkle trail. Native fallback. */
(()=>{
  const frame=document.getElementById('frame'),play=document.getElementById('play'),panel=document.getElementById('panel');
  const canvas=document.createElement('canvas');canvas.id='chromatic-trail';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const media=matchMedia('(prefers-reduced-motion: reduce)'),reduced=()=>frame.classList.contains('still')||media.matches;
  const palette=['#ff83b9','#ffb77b','#fff3a0','#8bf5bd','#7cdbff','#a6a0ff','#e4a1ff'];
  const arrow=new Path2D('M3 2 L3 19 L8 14.8 L12.3 22 L15.4 20.1 L11.2 13.5 L19.2 13.5 Z');
  // Cursorus Internetics: exact poster cutout, drawn at the original 20 px size with crisp pixels.
  const sprite=new Image();sprite.src='assets/ui/cursorus-interneticus.png';
  let spriteReady=false,spriteFailed=false;sprite.onload=()=>{spriteReady=true;};sprite.onerror=()=>{spriteFailed=true;};
  const SW=63,SH=89,SHOTX=6.5,SHOTY=1,BASE_H=20;
  const cursorus=()=>frame.dataset.cursor!=='chromatic'&&!spriteFailed;
  // Size is 50-150% of the original 20 px pointer; transparency is capped at 50%.
  const cursorScale=()=>{const v=parseFloat(frame.dataset.cursorSize);return Math.min(150,Math.max(50,Number.isFinite(v)?v:100))/100;};
  const cursorOpacity=()=>{const v=parseFloat(frame.dataset.cursorTransparency);return 1-Math.min(50,Math.max(0,Number.isFinite(v)?v:0))/100;};
  let points=[],bubbles=[],raf=0,last=null,sequence=0,scale=1,active=false,nextSpark=0,nextBubble=0,seed=7;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  // Modal dialogs occupy the browser top layer, above every ordinary z-index.
  // Put the same transparent, non-interactive canvas in that layer while a
  // modal is open, without changing the dialog's focus or input semantics.
  const modalOpen=()=>panel.open&&(panel.dataset.view!=="frequency404");
  const hasPopover=typeof canvas.showPopover==='function';
  function syncLayer(){
    const modal=modalOpen()&&hasPopover;
    const parent=modal?panel:document.body;
    if(canvas.parentNode===parent)return;
    if(hasPopover&&canvas.matches(':popover-open'))canvas.hidePopover();
    canvas.removeAttribute('popover');parent.append(canvas);
    if(modal){
      canvas.setAttribute('popover','manual');
      try{canvas.showPopover();}catch{canvas.removeAttribute('popover');}
    }
  }
  new MutationObserver(()=>{syncLayer();if(last&&eligible(document.elementFromPoint(last.x,last.y))){active=true;frame.classList.add('chromatic-pointer-active');if(!raf)raf=requestAnimationFrame(tick);}else clear();}).observe(panel,{attributes:true,attributeFilter:['open']});
  new MutationObserver(clear).observe(frame,{attributes:true,attributeFilter:['data-cursor']});
  function eligible(el){return (!modalOpen()||(hasPopover&&canvas.matches(':popover-open')))&&!!el&&frame.contains(el)&&!el.closest('input,textarea,select,[contenteditable],button:disabled,[disabled]')&&!play.hidden&&!reduced();}
  function clear(){points=[];bubbles=[];last=null;active=false;nextSpark=0;nextBubble=0;frame.classList.remove('chromatic-pointer-active');if(raf)cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,innerWidth,innerHeight);}
  function resize(){clear();scale=Math.min(2,devicePixelRatio||1);canvas.width=Math.ceil(innerWidth*scale);canvas.height=Math.ceil(innerHeight*scale);ctx.setTransform(scale,0,0,scale,0,0);}
  // Both the arrow and each tiny star are clipped microterminals: animated
  // carrier and sweep beneath fixed raster, with the glow outside the shell.
  function terminalFill(left,top,w,h,now,spacing){
    const period=h,phase=(now*.008)%period,start=top+phase-period;
    const g=ctx.createLinearGradient(0,start,0,start+period*2);
    for(let i=0;i<=palette.length*2;i++)g.addColorStop(i/(palette.length*2),palette[i%palette.length]);
    ctx.fillStyle=g;ctx.fillRect(left,top,w,h);
    const scan=top+(now*.016)%(h+10)-5,band=Math.max(.8,h*.125),shine=ctx.createLinearGradient(0,scan-band,0,scan+band);
    shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#efffff99');shine.addColorStop(1,'#ffffff00');
    ctx.fillStyle=shine;ctx.fillRect(left,scan-band,w,band*2);
    ctx.fillStyle='rgba(25,34,64,.24)';
    for(let y=top+spacing;y<top+h;y+=spacing)ctx.fillRect(left,y,w,spacing*.24);
    ctx.fillStyle='rgba(235,255,255,.20)';
    for(let y=top+spacing*1.33;y<top+h;y+=spacing)ctx.fillRect(left,y,w,spacing*.18);
  }
  function star(x,y,r,color,alpha,now){
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);
    const shape=new Path2D();shape.moveTo(0,-r);shape.quadraticCurveTo(r*.18,-r*.18,r,0);shape.quadraticCurveTo(r*.18,r*.18,0,r);shape.quadraticCurveTo(-r*.18,r*.18,-r,0);shape.quadraticCurveTo(-r*.18,-r*.18,0,-r);
    shape.closePath();ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=3;ctx.fill(shape);ctx.shadowBlur=0;
    ctx.save();ctx.clip(shape);terminalFill(-r,-r,r*2,r*2,now,1.5);ctx.restore();
    ctx.strokeStyle='#f1ffffa0';ctx.lineWidth=.35;ctx.stroke(shape);ctx.restore();
  }
  function drawArrow(x,y,now){
    const s=cursorScale();ctx.save();ctx.translate(x,y);ctx.scale(20/24*s,20/24*s);ctx.translate(-3,-2);ctx.lineJoin='round';
    ctx.save();ctx.clip(arrow);terminalFill(0,0,24,24,now,3);ctx.restore();
    // No dark outline; only the thin existing pearl edge.
    ctx.strokeStyle='#f1ffff';ctx.lineWidth=.75;ctx.stroke(arrow);ctx.restore();
  }
  function addBubble(x,y,big,now){
    const r=big?4.4+rand()*3.2:2.6+rand()*2.6;
    bubbles.push({x,y,t:now,life:620+rand()*620,r,vx:(rand()-.5)*14,vy:12+rand()*22,sway:2.5+rand()*5.5,phase:rand()*6.283,hue:rand()<.24,pop:rand()});
    if(bubbles.length>64)bubbles.splice(0,bubbles.length-64);
  }
  function drawBubble(b,now){
    const age=Math.min(1,Math.max(0,(now-b.t)/b.life));
    const alpha=Math.min(1,age*10)*Math.pow(1-age,.8)*cursorOpacity();
    if(alpha<=.01)return;
    const x=b.x+b.vx*age+Math.sin(b.phase+age*5.5)*b.sway*age;
    const y=b.y-b.vy*age-b.r*.8*age*age;
    const r=b.r*(.62+.5*Math.min(1,age*4))*(1-.22*age);
    ctx.save();ctx.globalAlpha=alpha;
    ctx.shadowColor=b.hue?'rgba(228,161,255,.78)':'rgba(124,219,255,.9)';ctx.shadowBlur=Math.max(3,r*2);
    const g=ctx.createRadialGradient(x-r*.32,y-r*.36,r*.06,x,y,r);
    if(b.hue){
      g.addColorStop(0,'rgba(255,255,255,.98)');g.addColorStop(.32,'rgba(255,226,250,.72)');g.addColorStop(.68,'rgba(205,170,255,.46)');g.addColorStop(.9,'rgba(124,219,255,.62)');g.addColorStop(1,'rgba(255,255,255,.86)');
    }else{
      g.addColorStop(0,'rgba(255,255,255,.98)');g.addColorStop(.3,'rgba(222,249,255,.7)');g.addColorStop(.66,'rgba(142,218,255,.42)');g.addColorStop(.9,'rgba(82,163,255,.62)');g.addColorStop(1,'rgba(224,250,255,.88)');
    }
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    ctx.lineWidth=Math.max(.7,r*.2);ctx.strokeStyle='rgba(26,78,200,.42)';ctx.beginPath();ctx.arc(x,y,r*.98,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=Math.max(.6,r*.15);ctx.strokeStyle=b.hue?'rgba(255,232,252,.92)':'rgba(220,249,255,.94)';ctx.beginPath();ctx.arc(x,y,r*.86,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=Math.max(.5,r*.12);ctx.strokeStyle='rgba(42,94,224,.5)';ctx.beginPath();ctx.arc(x,y,r*.72,.35,1.75);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.98)';ctx.beginPath();ctx.arc(x-r*.33,y-r*.36,r*.22,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.65)';ctx.beginPath();ctx.arc(x+r*.28,y+r*.34,r*.1,0,Math.PI*2);ctx.fill();
    // A slow rising pop at the end of life.
    if(age>.82){ctx.globalAlpha=alpha*(1-(age-.82)/.18)*.75;ctx.strokeStyle='rgba(214,248,255,.8)';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(x,y,r*(1+(age-.82)*5),0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  }
  function drawSprite(x,y){
    const h=BASE_H*cursorScale(),ss=h/SH,w=SW*ss;ctx.imageSmoothingEnabled=false;ctx.globalAlpha=cursorOpacity();
    ctx.drawImage(sprite,x-SHOTX*ss,y-SHOTY*ss,w,h);ctx.globalAlpha=1;
  }
  function tick(now){raf=0;ctx.clearRect(0,0,innerWidth,innerHeight);if(!active||!last||!eligible(document.elementFromPoint(last.x,last.y))){clear();return;}
    if(cursorus()){
      if(spriteReady&&now>=nextBubble){nextBubble=now+200+rand()*160;addBubble(last.x+15+rand()*12,last.y+8+rand()*16,false,now);}
      bubbles=bubbles.filter(b=>now-b.t<b.life);
      for(const b of bubbles)drawBubble(b,now);
      ctx.globalAlpha=1;
      if(spriteReady)drawSprite(last.x,last.y);else{ctx.save();ctx.globalAlpha=cursorOpacity();drawArrow(last.x,last.y,now);ctx.restore();}
    }else{
      const cs=cursorScale(),op=cursorOpacity();
      points=points.filter(p=>now-p.t<p.life);
      if(now>=nextSpark){const n=sequence++,ang=n*2.39996,rad=(10+n%3*4)*cs;points.push({x:last.x+Math.cos(ang)*rad+4,y:last.y+Math.sin(ang)*rad+6,t:now,i:n,life:520+n%3*85,spark:true});nextSpark=now+180;}
      for(const p of points){const age=(now-p.t)/p.life,u=Math.max(0,1-age);if(p.spark){const alpha=Math.sin(Math.PI*Math.min(1,age*1.15))*.82;star(p.x,p.y,(1.1+3.1*Math.sin(Math.PI*age))*cs,palette[p.i%7],Math.max(0,alpha)*op,now+p.i*137);}else{ctx.globalAlpha=.22*u*u*op;ctx.fillStyle=palette[p.i%7];ctx.beginPath();ctx.arc(p.x,p.y,1+2.5*u,0,Math.PI*2);ctx.fill();}}
      ctx.globalAlpha=1;ctx.save();ctx.globalAlpha=op;drawArrow(last.x,last.y,now);ctx.restore();star(last.x+13*cs,last.y+3*cs,(2.1+Math.sin(now*.007)*.55)*cs,'#d5ffff',(.72+.22*Math.sin(now*.006))*op,now);
    }
    raf=requestAnimationFrame(tick);
  }
  document.addEventListener('pointermove',e=>{syncLayer();if(e.pointerType!=='mouse'||!eligible(e.target)){clear();return;}const x=e.clientX,y=e.clientY,t=performance.now(),newMode=cursorus();if(last){const d=Math.hypot(x-last.x,y-last.y);if(newMode){if(d>=3){const n=Math.min(10,Math.max(1,Math.round(d/9)));for(let i=1;i<=n;i++){if(i===n||rand()<.8)addBubble(last.x+(x-last.x)*i/n+(rand()-.5)*9,last.y+(y-last.y)*i/n+(rand()-.5)*9,rand()<.45,t);}}}else if(d>=4){const n=Math.min(12,Math.ceil(d/8));for(let i=1;i<=n;i++)points.push({x:last.x+(x-last.x)*i/n,y:last.y+(y-last.y)*i/n,t,i:sequence++,life:280});if(d>12&&sequence%3===0)points.push({x:last.x+5,y:last.y+6,t,i:sequence++,life:490,spark:true});}}last={x,y};if(!newMode&&points.length>48)points.splice(0,points.length-48);if(newMode&&!nextBubble)nextBubble=t+120;active=true;frame.classList.add('chromatic-pointer-active');if(!raf)raf=requestAnimationFrame(tick);},{passive:true});
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget||!frame.contains(e.relatedTarget))clear();});window.addEventListener('blur',clear);window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});media.addEventListener?.('change',clear);resize();
})();
