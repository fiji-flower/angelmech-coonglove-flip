window.TuesdayChart = (() => {
  const D=window.TuesdayDisc;
  const layers={
    visible:["Visible","Fiji’s position, public rooms and the doors she can use."],
    hidden:["Hidden","Small routes her neighbors have been using all along."],
    buried:["Buried","Sounds and fittings that lead below the surface."],
    remembered:["Remembered","Traces of a place that linger in an object."]
  };
  const pins=[
    ["visible","quay","jgHome","jellyVisit","Unknown Jelly Ghost"],["visible","quay","door","signal","Arcade door"],["visible","quay","serviceGate","gate","Service gate"],["hidden","quay","signalGhost","signalDiscovery","Signal research nest"],["visible","quay","rail","tide","Tide rail"],
    ["visible","shop","stairs","threshold","Lounge stairs"],["visible","shop","merchDoor","threshold","Merch room door"],
    ["visible","shop","game","threshold","Tide Tuner"],["visible","shop","exit","threshold","Alley door"],
    ["visible","upstairs","roofDoor","upstairs","Roof access"],["visible","upstairs","downstairs","upstairs","Arcade stairs"],
    ["visible","merch","merchExit","merch","Arcade door"],["visible","roof","roofExit","roof","Lounge hatch"],
    ["hidden","quay","raccoon","raccoon","Rain-market raccoon"],["hidden","roof","roofRaccoon","roofRaccoon","Rainbow raccoon’s perch"],
    ["hidden","roof","butterfly","butterfly","Butterfly Gang enamel"],["buried","quay","drain","wing","A knock below the grate"],
    ["buried","roof","butterfly","butterfly","Salt inside the hinge"],["remembered","shop","cabinet","cabinet","The cabinet’s borrowed sensation"],
    ["remembered","shop","photo","photo","The uncut lip"],["remembered","shop","cup","resonance","The chair opposite"]
  ];
  // CRT phosphor pin colours: gold, mint, hot orange and pink, like the HUD glass.
  const colors={visible:"#ffd36e",hidden:"#8ff5d2",buried:"#ff9b6e",remembered:"#ff8fd0"};
  function known(state,layer){return pins.filter(([l,,,entry])=>l===layer&&state.entries.includes(entry));}
  function stillFrame(){const f=typeof document!=="undefined"&&document.getElementById&&document.getElementById("frame");return !!(f&&f.classList&&f.classList.contains("still"))||!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}
  // The field map is a CRT readout in the same pink / orange / yellow family as
  // the HUD panels: a deep plum screen, warm phosphor grid, glowing pink rooms,
  // orange walls, pastel-blue water and pools, a gold Fiji arrow, scanlines, a
  // slow rolling phosphor bar, corner brackets and a soft vignette. The small
  // radar uses the same drawing with tighter line weights; both hold still under
  // the .still class or reduced motion.
  function draw(canvas,state,layer="visible",small=false){
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const W=canvas.width,H=canvas.height,gardenUp=state.room==="coonglove"&&["gardenStair","mezzanine"].includes(state.cgSurface),upper=state.room==="coonglove"&&(state.cgSurface==="residence"||state.cgSurface==="balcony"||state.cgSurface==="stair"),b=gardenUp?[58,84,25.71,37.41]:upper?[70,86.25,12.44,25.71]:D.rooms[state.room].bounds;
    const sx=b[1]-b[0]+2,sz=b[3]-b[2]+2;
    const a=small?Math.min(W/12,H/9):Math.min((W-30)/sx,(H-22)/sz);
    const cx=small?state.x:(b[0]+b[1])/2,cz=small?state.z:(b[2]+b[3])/2;
    const x=n=>Math.round(W/2+(n-cx)*a),z=n=>Math.round(H/2+(n-cz)*a);
    const still=stillFrame(),now=still?0:(typeof performance!=="undefined"?performance.now()/1000:0);
    // Screen glass: deep plum with a warm phosphor glow in the top-left corner.
    const bg=ctx.createRadialGradient(W*.22,H*.04,0,W*.5,H*.5,Math.max(W,H)*.95);
    bg.addColorStop(0,"#4a1a3f");bg.addColorStop(.42,"#2a1130");bg.addColorStop(1,"#150a20");
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    if(state.room==="quay"){ctx.fillStyle="#1d3557";ctx.fillRect(0,0,Math.max(0,x(-3.2)),H);}
    // Warm phosphor grid: minor hairlines every world unit, pink every fourth.
    const wx0=cx-(W/2)/a,wx1=cx+(W/2)/a,wz0=cz-(H/2)/a,wz1=cz+(H/2)/a,minor=small?"rgba(255,190,118,.07)":"rgba(255,190,118,.11)",major=small?"rgba(255,122,181,.20)":"rgba(255,122,181,.26)";
    ctx.lineWidth=1;
    for(let k=Math.floor(wx0);k<=Math.ceil(wx1);k++){const px=Math.round(x(k))+.5;ctx.strokeStyle=((k%4)+4)%4===0?major:minor;ctx.beginPath();ctx.moveTo(px,0);ctx.lineTo(px,H);ctx.stroke();}
    for(let k=Math.floor(wz0);k<=Math.ceil(wz1);k++){const py=Math.round(z(k))+.5;ctx.strokeStyle=((k%4)+4)%4===0?major:minor;ctx.beginPath();ctx.moveTo(0,py);ctx.lineTo(W,py);ctx.stroke();}
    // Rooms: plum glass floor with a glowing pink outline.
    const X=x(b[0]-.22),Z=z(b[2]-.22),width=x(b[1]+.22)-X,height=z(b[3]+.22)-Z;
    ctx.save();ctx.fillStyle="#3a163c";ctx.strokeStyle="#ff7ab5";ctx.lineWidth=small?1:2;if(!small){ctx.shadowColor="#ff7ab5";ctx.shadowBlur=8;}
    if(state.room==="quay"){for(const [ra,rb,rc,rd] of D.rooms.quay.regions){ctx.fillRect(x(ra),z(rc),x(rb)-x(ra),z(rd)-z(rc));ctx.strokeRect(x(ra),z(rc),x(rb)-x(ra),z(rd)-z(rc));}}else if(state.room==="coonglove"){const C=TuesdayCoast,F=gardenUp?[C.B.deck,C.B.stair]:upper?[C.A.bed,C.A.balcony,C.A.upper,C.A.steps]:[C.shell,C.A.lower];for(const [a,b,c,d] of F){ctx.fillRect(x(a),z(c),x(b)-x(a),z(d)-z(c));ctx.strokeRect(x(a),z(c),x(b)-x(a),z(d)-z(c));}}else{ctx.fillRect(X,Z,width,height);ctx.strokeRect(X,Z,width,height);}
    ctx.restore();
    // Interior walls: warm orange blocks.
    for(const [wx,we,wz,wd] of (gardenUp?TuesdayCoast.B.fixtures:upper?TuesdayCoast.upperFixtures:D.rooms[state.room].walls)){ctx.fillStyle="#ffb27a";ctx.fillRect(x(wx),z(wz),Math.max(2,x(we)-x(wx)),Math.max(2,z(wd)-z(wz)));}
    if(window.TuesdayCoast){const C=TuesdayCoast;
      if(state.room==="quay"){
        for(const [da,db,dc,dd] of C.decks){ctx.fillStyle="#43214a";ctx.strokeStyle="#ff9e8f";ctx.lineWidth=1;ctx.fillRect(x(da),z(dc),x(db)-x(da),z(dd)-z(dc));ctx.strokeRect(x(da),z(dc),x(db)-x(da),z(dd)-z(dc));}
        ctx.fillStyle="#3a1a34";ctx.strokeStyle="#ffcf9a";ctx.lineWidth=1;ctx.beginPath();C.shore.forEach(([sa,sb],i)=>i?ctx.lineTo(x(sa),z(sb)):ctx.moveTo(x(sa),z(sb)));ctx.closePath();ctx.fill();ctx.stroke();
        if(window.AngelGulf){const G=AngelGulf;ctx.fillStyle="#302437";ctx.strokeStyle="#7ad4d0";for(const poly of G.polygons){ctx.beginPath();poly.forEach(([u,v],i)=>i?ctx.lineTo(x(u),z(v)):ctx.moveTo(x(u),z(v)));ctx.closePath();ctx.fill();ctx.stroke();}
          ctx.strokeStyle="#b5a1bd";ctx.beginPath();G.path.forEach(([u,v],i)=>i?ctx.lineTo(x(u),z(v)):ctx.moveTo(x(u),z(v)));ctx.stroke();
          if(!small){ctx.fillStyle="#9ee7dd";ctx.font="10px monospace";ctx.fillText("Nacre Gulf",x(61),z(65));}}
        if(window.AngelLivingShore){const L=AngelLivingShore;ctx.fillStyle="#403244";ctx.strokeStyle="#89ddd1";ctx.beginPath();L.outline.forEach(([u,v],i)=>i?ctx.lineTo(x(u),z(v)):ctx.moveTo(x(u),z(v)));ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#65b9bb";ctx.lineWidth=1.4;for(const c of L.channels??[]){ctx.beginPath();for(let v=c.start;v<=c.end;v+=1){const q=L.creekAt(c,v);v===c.start?ctx.moveTo(x(q.x),z(v)):ctx.lineTo(x(q.x),z(v));}ctx.stroke();}for(const b of L.branches??[]){ctx.beginPath();b.points.forEach(([u,v],i)=>i?ctx.lineTo(x(u),z(v)):ctx.moveTo(x(u),z(v)));ctx.stroke();}for(const p of L.pools??[]){ctx.fillStyle="#54a1a8";ctx.beginPath();ctx.ellipse(x(p.x),z(p.z),Math.abs(x(p.x+p.rx)-x(p.x)),Math.abs(z(p.z+p.rz)-z(p.z)),0,0,Math.PI*2);ctx.fill();}if(!small){ctx.fillStyle="#9ee7dd";ctx.font="10px monospace";ctx.fillText("Nacrewood",x(64),z(149));ctx.fillText("Living Shore",x(68),z(220));}}
        if(window.AngelLastShore){const Q=AngelLastShore;ctx.save();ctx.strokeStyle="#d4b7e8";ctx.lineWidth=1.2;ctx.beginPath();Q.path.forEach(([u,v],i)=>i?ctx.lineTo(x(u),z(v)):ctx.moveTo(x(u),z(v)));ctx.stroke();for(const [i,p] of Q.shops.entries()){ctx.save();ctx.translate(x(p.x),z(p.z));ctx.rotate(-p.yaw);ctx.fillStyle=["#c781b3","#7bbab1","#bfb8ee"][i];ctx.fillRect(-p.w*p.scale*a,-p.d*p.scale*a,2*p.w*p.scale*a,2*p.d*p.scale*a);ctx.restore();}if(!small){ctx.fillStyle="#e1c9ff";ctx.font="10px monospace";ctx.fillText("The Last Shore",x(89),z(260));ctx.fillText("Bridge approach",x(102),z(298));}ctx.restore();}
        if(window.AngelBridge){const B=AngelBridge;ctx.save();ctx.strokeStyle="#c0b8ec";ctx.lineWidth=Math.max(1.5,12*a);ctx.beginPath();B.samples.forEach(({p},i)=>i?ctx.lineTo(x(p[0]),z(p[1])):ctx.moveTo(x(p[0]),z(p[1])));ctx.stroke();ctx.strokeStyle="#9eeedc";ctx.lineWidth=Math.max(.8,.7*a);ctx.stroke();if(!small){ctx.fillStyle="#f0d5ff";ctx.font="10px monospace";ctx.fillText("Nacre Bridge",x(145),z(341));}ctx.restore();}
        const [sa,sb,sc,sd]=C.shell;ctx.fillStyle="#1f3a55";ctx.fillRect(x(sa),z(sc),x(sb)-x(sa),z(sd)-z(sc));ctx.strokeStyle="#8fd0ff";ctx.strokeRect(x(sa),z(sc),x(sb)-x(sa),z(sd)-z(sc));
        if(!small){ctx.save();ctx.font="11px monospace";ctx.shadowColor="#ffd29a";ctx.shadowBlur=6;ctx.fillStyle="#ffe9c8";ctx.fillText("Coonglove & Glass",x(58),z(13.71)-5);ctx.restore();}
      }else if(state.room==="coonglove"&&!upper&&!gardenUp){ctx.fillStyle="#49acba";for(const [u,v,w,h] of [[68,28.67,16,2.08],[84,26.91,7.6,5.6]])ctx.fillRect(x(u),z(v),x(u+w)-x(u),z(v+h)-z(v));for(const p of C.circles){ctx.fillStyle="#3b5d86";ctx.beginPath();ctx.arc(x(p.x),z(p.z),p.r*a,0,Math.PI*2);ctx.fill();}}
      for(const o of D.rooms[state.room].objects.filter(o=>!upper&&Object.hasOwn(C.portals,o.id))){ctx.fillStyle="#ffd36e";ctx.strokeStyle="#33102e";ctx.lineWidth=1;ctx.beginPath();ctx.arc(x(o.x),z(o.z),small?3:4,0,Math.PI*2);ctx.fill();ctx.stroke();}
    }
    if(window.AngelUnified&&state.room==="quay"){
      const U=AngelUnified,P=TuesdayPromenade,C=RooftopCourse,S=TuesdayMobility.PARK_SCALE;
      const rect=(X0,X1,Y0,Y1,col)=>{const a=U.fromPlan(X0,Y0),b=U.fromPlan(X1,Y1);ctx.fillStyle=col;ctx.fillRect(x(a[0]),z(a[1]),Math.max(1,x(b[0])-x(a[0])),Math.max(1,z(b[1])-z(a[1])));};
      rect(P.BOARD.x0,P.BOARD.x1,P.BOARD.y0,P.BOARD.y1,"rgba(141,241,207,.38)");
      for(const q of P.SHOPS)rect(70,102,q.y0,q.y1,q.fill);
      rect(P.FORECOURT.x0,P.FORECOURT.x1,P.FORECOURT.y0,P.FORECOURT.y1,"#729b99");
      rect(P.EXT.x0,P.EXT.x1,P.EXT.y0,P.EXT.y1,"#81729b");
      const a=U.toWorld(C.bounds.x*S,C.bounds.z0*S),b=U.toWorld(-C.bounds.x*S,C.bounds.z1*S);
      ctx.fillStyle="rgba(140,134,202,.32)";ctx.fillRect(x(a[0]),z(a[1]),x(b[0])-x(a[0]),z(b[1])-z(a[1]));
    }
    if(window.TuesdayMobility&&state.room==="freeride"){
      const C=RooftopCourse,S=TuesdayMobility.PARK_SCALE||TuesdayMobility.SCALE;
      ctx.fillStyle="#4a2050";ctx.strokeStyle="#ff9bd0";ctx.lineWidth=1;
      for(const r of C.roofs){ctx.fillRect(x(r.x0*S),z(r.z0*S),Math.max(2,x(r.x1*S)-x(r.x0*S)),Math.max(2,z(r.z1*S)-z(r.z0*S)));}
      for(const r of C.rails){ctx.strokeStyle=r.color;ctx.lineWidth=small?1:1.5;ctx.beginPath();r.points.forEach((pt,i)=>i?ctx.lineTo(x(pt[0]*S),z(pt[2]*S)):ctx.moveTo(x(pt[0]*S),z(pt[2]*S)));ctx.stroke();}
      ctx.fillStyle="rgba(96,158,255,.26)";ctx.strokeStyle="#9fd8ff";ctx.lineWidth=1;
      for(const bw of (C.bowls||[]))for(const c of bw.points){ctx.beginPath();ctx.arc(x(c[0]*S),z(c[1]*S),c[2]*S*a,0,Math.PI*2);ctx.fill();ctx.stroke();}
      // Angel City build 1 (27 Dec 2026): Nacre Heights avenue, skyline towers and Sky Circle.
      if(C.nacreHeights){const H=C.nacreHeights,AC=H.angelCity;
        ctx.fillStyle="rgba(185,150,255,.18)";ctx.fillRect(x(H.avenue.x0*S),z(H.city.z0*S),x(H.avenue.x1*S)-x(H.avenue.x0*S),z(H.play.z1*S)-z(H.city.z0*S));
        ctx.fillStyle="#3c2a66";ctx.strokeStyle="#ffd6a8";ctx.lineWidth=1;
        for(const t of H.towers){ctx.fillRect(x(t.x0*S),z(t.z0*S),Math.max(2,x(t.x1*S)-x(t.x0*S)),Math.max(2,z(t.z1*S)-z(t.z0*S)));}
        ctx.strokeStyle="#ffe2a8";ctx.beginPath();ctx.arc(x(AC.seraph.x*S),z(AC.seraph.z*S),AC.seraph.r*S*a,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle="#fff0c2";ctx.fillRect(x(AC.arch.x*S)-3,z(AC.arch.z*S)-1,6,2);
      }
      // Nacre Promenade build 1 (28 Dec 2026): boardwalk, shop plots, forecourt, Grand Stair, East Court.
      if(window.TuesdayPromenade){const P=window.TuesdayPromenade,r=(X0,X1,Y0,Y1)=>ctx.fillRect(x(P.parkX(Y1)*S),z(P.parkZ(X0)*S),Math.max(1,x(P.parkX(Y0)*S)-x(P.parkX(Y1)*S)),Math.max(1,z(P.parkZ(X1)*S)-z(P.parkZ(X0)*S))),s2=(X0,X1,Y0,Y1)=>ctx.strokeRect(x(P.parkX(Y1)*S),z(P.parkZ(X0)*S),Math.max(1,x(P.parkX(Y0)*S)-x(P.parkX(Y1)*S)),Math.max(1,z(P.parkZ(X1)*S)-z(P.parkZ(X0)*S)));
        ctx.fillStyle="rgba(141,241,207,.22)";r(P.BOARD.x0,P.BOARD.x1,P.BOARD.y0,P.BOARD.y1);r(P.FORECOURT.x0,P.FORECOURT.x1,P.FORECOURT.y0,P.FORECOURT.y1);r(P.EXT.x0,P.EXT.x1,P.EXT.y0,P.EXT.y1);
        ctx.strokeStyle="#8df1cf";ctx.lineWidth=1;s2(P.BOARD.x0,P.BOARD.x1,P.BOARD.y0,P.BOARD.y1);s2(P.FORECOURT.x0,P.FORECOURT.x1,P.FORECOURT.y0,P.FORECOURT.y1);s2(P.EXT.x0,P.EXT.x1,P.EXT.y0,P.EXT.y1);
        for(const q of P.SHOPS){ctx.fillStyle=q.fill;ctx.globalAlpha=.5;r(70,102,q.y0,q.y1);ctx.globalAlpha=.9;r(70,72,q.y0,q.y1);ctx.globalAlpha=1;}
        ctx.fillStyle="rgba(243,200,107,.85)";r(P.WELL.x0,P.WELL.x1,P.WELL.y0,P.WELL.y1);ctx.fillStyle="rgba(255,158,214,.6)";r(P.PLAZA.x0,P.PLAZA.x1,P.PLAZA.y0,P.PLAZA.y1);
      }
    }
    if(window.TuesdayMobility&&state.room==="coonglove"&&!upper){for(const m of TuesdayMobility.mounts){ctx.fillStyle=TuesdayMobility.profiles[m.id].color;ctx.beginPath();ctx.arc(x(m.x),z(m.z),small?3:5,0,Math.PI*2);ctx.fill();}}
    if(state.room==="coonglove"){
      const A=TuesdayCoast.A,[a,b,c,d]=gardenUp?TuesdayCoast.B.stair:A.steps;ctx.fillStyle="rgba(245,211,151,.35)";ctx.strokeStyle="#ffdb9e";ctx.fillRect(x(a),z(c),x(b)-x(a),z(d)-z(c));ctx.strokeRect(x(a),z(c),x(b)-x(a),z(d)-z(c));
      for(let v=c+.3;v<d;v+=.5){ctx.beginPath();ctx.moveTo(x(a),z(v));ctx.lineTo(x(b),z(v));ctx.stroke();}
      if(!small){ctx.font="10px monospace";ctx.fillStyle="#ffe4bd";ctx.fillText(gardenUp?"HANGING GARDEN":upper?"UPPER RESIDENCE":"EXTERIOR STAIR",x(a)-82,z(c)-4);}
    }
    // Markers: rotated diamonds in the layer colour with a soft glow and cream numbers.
    const markers=known(state,layer).filter(p=>p[1]===state.room);
    markers.forEach(([,room,id],i)=>{
      const point=D.rooms[room].objects.find(o=>o.id===id),px=x(point.x),py=z(point.z);
      ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI/4);ctx.fillStyle=colors[layer];if(!small){ctx.shadowColor=colors[layer];ctx.shadowBlur=8;}ctx.fillRect(-3.4,-3.4,6.8,6.8);if(!small){ctx.shadowBlur=0;ctx.strokeStyle="#33102e";ctx.lineWidth=1;ctx.strokeRect(-3.4,-3.4,6.8,6.8);}ctx.restore();
      if(!small){ctx.font="bold 11px monospace";ctx.strokeStyle="#33102e";ctx.lineWidth=3;ctx.strokeText(String(i+1),px+5,py-3);ctx.fillStyle="#fff0d6";ctx.fillText(String(i+1),px+5,py-3);}
    });
    // Fiji: gold CRT arrow with a soft pulsing ring (held still under reduced motion).
    ctx.save();ctx.translate(x(state.x),z(state.z));
    if(!still){const p=.5+.5*Math.sin(now*2.4),ring=small?7:11;ctx.strokeStyle="rgba(255,211,110,"+(0.16+0.24*(1-p)).toFixed(3)+")";ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,ring+p*3.5,0,Math.PI*2);ctx.stroke();}
    ctx.rotate(-state.yaw);ctx.fillStyle="#ffe27a";ctx.strokeStyle="#33102e";ctx.lineWidth=1.4;if(!small){ctx.shadowColor="#ffd36e";ctx.shadowBlur=9;}
    ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    // CRT overlay: scanlines, glass glare, a slow rolling phosphor bar, corner
    // brackets, an OSD label and a vignette.
    ctx.save();
    ctx.fillStyle="rgba(18,6,24,.20)";for(let yy=0;yy<H;yy+=(small?2:3))ctx.fillRect(0,yy,W,1);
    const glare=ctx.createLinearGradient(0,0,W*.62,H*.9);glare.addColorStop(0,"rgba(255,236,224,.12)");glare.addColorStop(.38,"rgba(255,236,224,.02)");glare.addColorStop(1,"rgba(255,236,224,0)");
    ctx.fillStyle=glare;ctx.fillRect(0,0,W,H);
    if(!still){const by=((now*.085)%1)*(H+28)-14,bar=ctx.createLinearGradient(0,by-12,0,by+12);bar.addColorStop(0,"rgba(255,214,205,0)");bar.addColorStop(.5,"rgba(255,214,205,.10)");bar.addColorStop(1,"rgba(255,214,205,0)");ctx.fillStyle=bar;ctx.fillRect(0,by-12,W,24);}
    const vig=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.28,W/2,H/2,Math.max(W,H)*.72);vig.addColorStop(0,"rgba(15,5,22,0)");vig.addColorStop(.72,"rgba(15,5,22,.14)");vig.addColorStop(1,"rgba(15,5,22,.58)");
    ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);
    const bl=small?6:12,inset=small?2:3;ctx.lineWidth=small?1.2:1.6;ctx.lineCap="square";
    for(const [px,py,sgnx,sgny,col] of [[inset,inset,1,1,"#ffd29a"],[W-inset,inset,-1,1,"#ff7ab5"],[inset,H-inset,1,-1,"#ff7ab5"],[W-inset,H-inset,-1,-1,"#ffd29a"]]){
      ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(px+sgnx*bl,py);ctx.lineTo(px,py);ctx.lineTo(px,py+sgny*bl);ctx.stroke();}
    if(!small){
      ctx.fillStyle="rgba(20,8,26,.72)";ctx.fillRect(10,H-24,132,15);ctx.font="9px monospace";ctx.fillStyle="#ffd29a";ctx.fillText("FIELD MAP · CRT LINK",16,H-13);
      const lp=still?.2:(.55+.45*Math.abs(Math.sin(now*2.1)));ctx.fillStyle="rgba(255,122,181,"+lp.toFixed(2)+")";ctx.beginPath();ctx.arc(W-50,H-16.5,2.4,0,Math.PI*2);ctx.fill();
      ctx.font="9px monospace";ctx.fillStyle="#fff0d6";ctx.fillText("LIVE",W-42,H-13);
    }
    ctx.restore();
  }
  return {layers,known,draw};
})();