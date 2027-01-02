/* Rigid articulated meshes. Fiji faces local -Z, merchandise faces +Z. */
window.TuesdayModels = (() => {
  "use strict";
  const tau=Math.PI*2,smooth01=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const ink="#271c3c", plum="#553261", lilac="#b39ad9", mint="#94e4e5", pink="#f080c2", gold="#ffd492";
  const light={glow:.55}, cloth={texture:"fabric"}, shell={texture:"glass",glow:.16};
  let raccoonStarCv=null;
  function raccoonStarTexture(){
    if(raccoonStarCv)return raccoonStarCv;
    const cv=document.createElement("canvas");cv.width=cv.height=96;const g=cv.getContext("2d");if(!g)return null;
    const hues=["#ff83b9","#ffb77b","#fff3a0","#8bf5bd","#7cdbff","#a6a0ff","#e4a1ff"],r=37;
    g.translate(48,48);
    const trace=()=>{g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.16,-r*.16,r,0);g.quadraticCurveTo(r*.16,r*.16,0,r);g.quadraticCurveTo(-r*.16,r*.16,-r,0);g.quadraticCurveTo(-r*.16,-r*.16,0,-r);g.closePath();};
    trace();g.shadowColor="rgba(124,219,255,.95)";g.shadowBlur=11;g.fillStyle="#7cdbff";g.fill();g.fill();g.shadowBlur=0;
    g.save();g.clip();
    const grad=g.createLinearGradient(0,-r,0,r*2);if(!grad)return null;for(let i=0;i<=hues.length*2;i++)grad.addColorStop(i/(hues.length*2),hues[i%hues.length]);
    g.fillStyle=grad;g.fillRect(-r,-r,r*2,r*2);
    g.fillStyle="rgba(25,34,64,.24)";for(let y=-r+3;y<r;y+=5)g.fillRect(-r,y,r*2,1.2);
    g.fillStyle="rgba(235,255,255,.22)";for(let y=-r+5;y<r;y+=5)g.fillRect(-r,y,r*2,.8);
    const sweep=g.createLinearGradient(-r*.35,-r*.45,r*.25,r*.25);if(!sweep)return null;sweep.addColorStop(0,"#ffffff00");sweep.addColorStop(.48,"#efffff99");sweep.addColorStop(1,"#ffffff00");g.fillStyle=sweep;g.fillRect(-r,-r,r*2,r*2);
    g.restore();trace();g.strokeStyle="rgba(241,255,255,.72)";g.lineWidth=1.4;g.stroke();
    raccoonStarCv=cv;return cv;
  }
  function joint(G,p,x,y,z){const n=G.group(p,x,y,z);n.dynamic=true;return n;}
  function loop(G,p,x,y,z,a,b,thick,color,flat=false) {
    const points=[], count=14;
    const at=(i,outer)=>{const angle=tau*i/count;return flat?[x+(a+outer)*Math.cos(angle),y,z+(b+outer)*Math.sin(angle)]:[x+(a+outer)*Math.cos(angle),y+(b+outer)*Math.sin(angle),z];};
    for(let i=0;i<count;i++){const u=at(i,0),v=at(i+1,0),w=at(i+1,-thick),q=at(i,-thick);points.push(u,v,w,u,w,q);
      if(flat){const lower=pt=>[pt[0],pt[1]-thick*.62,pt[2]];points.push(u,lower(u),lower(v),u,lower(v),v,q,w,lower(w),q,lower(w),lower(q));}}
    G.tri(p,points,color,light);
  }
  // Shared low-poly chromatic ring, independently animated in the explorer.
  function cueRing(G,p,r,thick,offset=0){
    const hues=["#ff83b9","#ffb77b","#fff3a0","#8bf5bd","#7cdbff","#a6a0ff","#e4a1ff"],n=28;
    const ring=joint(G,p,0,0,0);ring.visible=false;
    for(let j=0;j<7;j++){const pts=[];for(let i=j*4;i<j*4+4;i++){
      const a=i*tau/n,b=(i+1)*tau/n,s=r-thick;
      pts.push([r*Math.cos(a),0,r*Math.sin(a)],[r*Math.cos(b),0,r*Math.sin(b)],[s*Math.cos(b),0,s*Math.sin(b)],[r*Math.cos(a),0,r*Math.sin(a)],[s*Math.cos(b),0,s*Math.sin(b)],[s*Math.cos(a),0,s*Math.sin(a)]);
    }G.tri(ring,pts,hues[(j+offset)%7],{glow:.85});}return ring;
  }
  function star(G,p,x,y,z,r,color) {
    const pts=[];let last=[x,y+r,z];
    for(let i=1;i<=10;i++){const t=i*Math.PI/5,d=i%2?r*.45:r;const next=[x+Math.sin(t)*d,y+Math.cos(t)*d,z];pts.push([x,y,z],last,next);last=next;}
    G.tri(p,pts,color,light);
  }
  function wings(G,p,x,y,z,s,c) {
    for(const side of [-1,1]){const q=G.group(p,x,y,z);q.s=[s*side,s,s];
      G.tri(q,[[.01,0,0],[.55,.28,0],[.37,.02,0],[.01,0,0],[.36,-.03,0],[.12,-.14,0],[.01,-.025,0],[.22,-.14,0],[.04,-.24,0]],c,light);}
    star(G,p,x,y-.04*s,z+.001,s*.16,c);
  }
  function hibiscus(G,p,x,y,z,r) {
    const bloom=G.group(p,x,y,z);
    for(let i=0;i<5;i++){
      const a=tau*i/5+.34,at=(angle,d,h)=>[Math.cos(angle)*d,Math.sin(angle)*d,h];
      const base=[0,0,0], l=at(a-.55,r*.80,.009), tip=at(a+.03,r,.018), rr=at(a+.60,r*.65,.020),fold=at(a,r*.56,.03);
      G.tri(bloom,[base,l,fold,l,tip,fold,fold,tip,rr,base,fold,rr],i%2?"#ffb5a3":"#ffe0aa",{glow:.22});
      G.tri(bloom,[base,at(a-.22,r*.50,.034),fold],"#ec7494");
    }
    G.ball(bloom,.008,.012,.033,r*.16,r*.16,r*.15,gold,6,3,light);
  }
  function lock(G,p,base,tip,width,color,shade) {
    const [x,y,z]=base,l=[x-width,y,z-.018],r=[x+width,y-.017,z],ridge=[x,y+.023,z+.052];
    G.tri(p,[l,ridge,tip],color);G.tri(p,[ridge,r,tip],shade);G.tri(p,[r,l,tip],shade);
  }
  // Broad locks break along their ridge before tapering. The rear layers
  // sweep diagonally across one another, keeping Fiji's silhouette in profile.
  function hairBlade(G,p,base,tip,w,c,shade) {
    const [x,y,z]=base,[tx,ty,tz]=tip,mid=[x+(tx-x)*.54,y+(ty-y)*.46,z+(tz-z)*.58+.028];
    const l=[x-w,y,z],r=[x+w,y-.012,z],ml=[mid[0]-w*.89,mid[1],mid[2]],mr=[mid[0]+w*.57,mid[1]-.014,mid[2]];
    const ridge=[mid[0],mid[1]+.025,mid[2]+.039];
    G.tri(p,[l,r,ridge,l,ridge,ml,ml,ridge,tip],c);G.tri(p,[r,mr,ridge,ridge,mr,tip],shade);
    G.tri(p,[l,ml,tip,l,tip,r,r,tip,mr],shade);
  }
  function fiji(G,parent) {
    const root=joint(G,parent,0,0,0), torso=joint(G,root,0,.92,0), head=joint(G,torso,0,.66,0);
    const skin="#bd806f",sun="#d39980",violet="#67446f",rose="#dc6d9f";
    const legs=[],knees=[],arms=[],faceEyes=[],brows=[];
    for(const k of [-1,1]){
      const leg=joint(G,root,k*.105,.80,0);legs.push(leg);
      G.ball(leg,0,-.15,0,.104,.225,.095,skin,7,4);
      const knee=joint(G,leg,0,-.33,0);knees.push(knee);
      G.cylinder(knee,0,-.10,.003,.084,.064,.29,7,"#70506c",cloth);
      for(const v of [-.32,-.38,-.45])G.cylinder(knee,0,v+.33,.003,.085,.081,.018,7,"#9a7497");
      G.box(knee,0,-.293,-.018,.168,.207,.19,ink,cloth);
      G.box(knee,0,-.398,-.047,.181,.095,.28,"#453649");
      G.box(knee,0,-.448,-.046,.194,.044,.29,"#a58cac");
      G.box(knee,0,-.28,-.124,.106,.026,.016,"#c6b1c1");
      const arm=joint(G,torso,k*.222,.435,0);arms.push(arm);
      G.ball(arm,0,-.077,0,.084,.11,.082,sun,7,4);
      const sleeve=G.cylinder(arm,k*.025,-.223,.013,.11,.136,.25,7,lilac,cloth);sleeve.r[2]=k*.09;
      G.cylinder(arm,k*.035,-.353,.023,.129,.084,.045,7,"#745e9b");
      G.cylinder(arm,k*.025,-.132,.012,.112,.115,.026,7,"#dbb5d8",cloth);
      G.tri(arm,[[k*.02,-.185,.124],[k*.061,-.242,.15],[k*.021,-.257,.146],[k*.021,-.257,.146],[-k*.011,-.232,.14],[k*.02,-.185,.124]],"#9a7caa");
      G.ball(arm,k*.034,-.408,.009,.063,.075,.06,skin,6,4);
      G.cylinder(arm,k*.035,-.368,.022,.075,.076,.027,7,ink);
    }
    G.ball(torso,0,.23,0,.226,.285,.138,ink,8,5,cloth);
    G.cylinder(torso,0,-.035,0,.17,.235,.20,10,"#57395b",cloth);
    G.cylinder(torso,0,-.008,0,.184,.197,.057,10,"#2e203e");G.box(torso,0,.008,-.194,.071,.04,.018,"#c7b5c5");
    G.ball(torso,0,.442,-.007,.195,.116,.115,sun,8,4);
    G.cylinder(torso,0,.525,0,.073,.076,.13,8,skin);
    G.cylinder(torso,0,.512,0,.079,.081,.038,8,ink);
    for(const k of [-1,1]){
      const strap=G.box(torso,k*.139,.384,-.087,.037,.17,.036,"#332438");strap.r[2]=k*.12;
      G.box(torso,k*.14,.373,-.109,.041,.025,.009,"#c8b7c1");
      const back=G.box(torso,k*.151,.26,.103,.035,.33,.036,"#46334f");back.r[2]=k*.19;
    }
    G.box(torso,0,.175,.133,.287,.275,.109,"#4f365e",cloth);
    G.box(torso,0,.22,.201,.266,.125,.033,"#79577e");wings(G,torso,0,.210,.221,.175,"#ffbae8");
    G.ball(head,0,.007,-.008,.16,.192,.143,sun,9,6);
    for(const k of [-1,1]){
      G.ball(head,k*.148,-.002,0,.038,.061,.028,skin,6,4);
      const eye=joint(G,head,k*.066,.022,-.130);eye.r[1]=k*.28;const lid=joint(G,eye,0,0,0);faceEyes.push(lid);
      G.ball(lid,0,0,0,.043,.021,.009,"#ffe2d6",7,4);
      G.ball(lid,k*.002,.003,-.006,.022,.021,.007,"#684b74",6,4);G.box(lid,k*.001,.004,-.012,.014,.029,.009,ink);
      G.box(lid,-.007,.013,-.017,.009,.008,.003,"#ffffff",light);
      const liner=G.box(lid,0,.020,-.009,.09,.011,.012,ink);liner.r[2]=k*.12;
      G.tri(lid,[[k*.036,.017,-.014],[k*.059,.034,-.012],[k*.043,.011,-.012]],ink);
      const brow=G.box(eye,0,.05,.001,.065,.01,.011,violet);brow.r[2]=k*.13;brow.dynamic=true;brows.push(brow);
      loop(G,head,k*.161,-.066,-.007,.026,.043,.006,gold);
    }
    G.ball(head,0,-.018,-.144,.020,.029,.025,skin,5,3);
    const mouth=joint(G,head,0,0,0),smile=joint(G,head,0,0,0);
    G.tri(mouth,[[-.034,-.064,-.131],[.037,-.057,-.132],[.012,-.075,-.130]],"#854963");
    G.tri(smile,[[-.036,-.059,-.135],[0,-.071,-.142],[.036,-.059,-.135],[-.036,-.059,-.135],[0,-.082,-.141],[0,-.071,-.142],[0,-.071,-.142],[0,-.082,-.141],[.036,-.059,-.135]],"#854963");smile.visible=false;
    const plaster=G.box(head,-.093,-.034,-.107,.047,.017,.01,"#c8b4d0");plaster.r[2]=-.21;
    G.ball(head,0,.08,.014,.178,.143,.153,"#c26799",9,5);
    const dyes=["#f58bbd","#da71a5","#c35f9a","#ef83b3"];
    for(let layer=0;layer<3;layer++)for(let i=0;i<7;i++){
      const a=-1.50+i*.50,k=Math.sin(a),b=Math.cos(a),sweep=-.064+.011*layer;
      const start=[k*.125+layer*.006,.14-layer*.053,b*.089+.009];
      const end=[k*(.261+layer*.016)+sweep,-.063-layer*.097-b*.052+(i%2)*.023,b*(.18+layer*.054)+.031];
      hairBlade(G,head,start,end,.065+layer*.007,layer===2?["#9869a6","#af6aa6","#b763a8"][i%3]:dyes[(i+layer)%4],layer===2?violet:"#aa508a");
    }
    hairBlade(G,head,[.016,.134,.108],[-.285,-.106,.244],.074,"#f489b5","#c96096");
    hairBlade(G,head,[.054,.083,.127],[-.190,-.222,.297],.068,"#df76ac","#ba5b98");
    for(const k of [-1,1]){
      lock(G,head,[k*.136,.123,-.027],[k*.209,-.23,-.088],.045,dyes[0],rose);
      lock(G,head,[k*.12,.156,-.068],[k*.183,-.111,-.159],.054,dyes[1],"#aa508c");
    }
    for(const [x,tip] of [[-.093,-.099],[-.037,-.061],[.047,.026],[.111,.094]])lock(G,head,[x,.155,-.075],[tip,.057+(x<0?.014:0),-.149],.046,dyes[2],rose);
    const flower=G.group(head,.162,.112,.066);flower.r[1]=.68;hibiscus(G,flower,0,0,0,.133);
    let cycle=0,previous=0,rideTime=0,driveCrouch=0,ballMix=0,backMix=0,luxBackMix=0,flexMix=0,fallMix=0,carryMix=0;
    const heldCache={};let heldId=null;
    // Held plushies reuse the exact claw-machine meshes, parented to the torso so
    // they follow every breath, hug squeeze and nuzzle sway.
    function setHeldPlush(id){
      heldId=id||null;let created=false;
      for(const [key,node] of Object.entries(heldCache))node.visible=false;
      if(!heldId)return {held:null,created};
      if(!heldCache[heldId]){
        const g=G.group(torso);g.dynamic=true;plushie(G,g,heldId);g.visible=false;const hs=1.1*plushScale(heldId);g.s=[hs,hs,hs];g.r=[0,0,0];heldCache[heldId]=g;created=true;
      }
      heldCache[heldId].visible=true;return {held:heldCache[heldId],created};
    }
    // One seated-pose source for eveningPose and the hug entry so start/end never pop.
    function seated(kind,plan){
      const sit=kind!=="pool",interior=kind==="bed"&&plan?.edge==="top";
      return {sit,interior,torso:sit?(interior?-.15:-.035):-.075,head:kind==="pool"?-.16:kind==="ocean"?.055:interior?-.11:-.025,leg:sit?(interior?1.30:1.44):0,knee:sit?(interior?.25:-1.44):0,arm:sit?(interior?.34:.42):.12,armSpread:sit?(interior?.16:.09):.05};
    }
    return {root,head,torso,arms,legs,knees,smile,mouth,plushPose(t,speed,still){
      arms[0].r[0]=1.02+(still?0:.035*Math.sin(t*6)*speed);arms[0].r[1]=.08;arms[0].r[2]=.27;
    },firstWinPose(cue,t,still){
      // The prize stays attached to the real hand; her free hand comes up to
      // support it as she admires the toy, rather than spawning a second copy.
      const admire=cue==="admire",laugh=cue==="laugh",lift=still?.08:.09*Math.sin(Math.PI*Math.min(1,t/.55));
      arms[0].r[0]=1.12+(admire?.16:0)+lift;arms[0].r[2]=.25;
      arms[1].r[0]=admire?1.03:laugh?.54:.58;arms[1].r[2]=admire?-.30:-.15;
      head.r[0]=admire?-.18:laugh?.05:0;head.r[2]=admire?.09:0;
      smile.visible=true;mouth.visible=false;faceEyes.forEach(e=>e.s[1]=laugh?.64:1);
    },clearFirstWinPose(){head.r[0]=0;head.r[2]=0;smile.visible=false;mouth.visible=true;faceEyes.forEach(e=>e.s[1]=1);},
    treasurePose(t,kind,still){if(still)return;const k=Math.sin(Math.PI*Math.max(0,Math.min(1,t/.53)));torso.r[0]-=.16*k;arms[0].r[0]+=(kind==="pick"?1.06:1.32)*k;arms[0].r[2]+=.13*k;head.r[0]-=.10*k;},eveningPose(kind,amount,t,still,plan){
      const P=seated(kind,plan),breath=still?0:Math.sin(t*1.35)*.012;
      torso.r[0]=amount*P.torso;head.r[0]=amount*P.head;head.r[1]=0;head.r[2]=amount*(.025+breath);
      torso.p[1]=.92+breath*.15;
      if(P.sit){legs.forEach(leg=>{leg.r[0]=P.leg*amount;leg.r[2]=0;});knees.forEach(k=>{k.r[0]=P.knee*amount;k.r[2]=0;});}
      arms.forEach((arm,i)=>{arm.r[0]=P.arm*amount;arm.r[1]=0;arm.r[2]=(i?1:-1)*P.armSpread*amount;});
      const phase=t%5.2,blink=still?0:Math.max(0,1-Math.abs(phase-2.4)/.11);
      faceEyes.forEach(e=>e.s[1]=1-amount*(.04+.88*blink));brows.forEach((b,i)=>{b.r[2]=(i?1:-1)*.13*(1-amount*.92);b.p[1]=.05+(kind==="ocean"?.004:0)*amount;});mouth.visible=true;smile.visible=false;
    },loungePose(t,still){
      this.eveningPose("ocean",1,t,still,{});legs.forEach(l=>{l.r[0]=1.08;l.r[2]=0;});knees.forEach(k=>{k.r[0]=-1.08;k.s[1]=1.30;});torso.r[0]=-.035;head.r[0]=0;
    },snugglePose(kind,amount,age,still,rock=0,rub=0,flow=null,ctx=null){
      const hug=kind==="hug";
      if(hug){
        // Set the whole hug pose here so the lie-down entry can be staged cleanly:
        // lean forward first, swing the inner leg then the other, fall back through
        // a 45-degree V, and settle into the lying hug with the plush.
        amount=Math.max(0,Math.min(1,amount));
        const plan=ctx?.plan,P=seated("bed",plan),f=flow||{lean:0,lead:0,follow:0,grip:amount,v:0};
        const leadLeg=ctx?.leadLeg??0,blend=Math.max(0,Math.min(1,ctx?.k??1));
        const liftThigh=Math.PI-P.leg-.46,liftKnee=-1.02-P.knee;
        torso.r[0]=(P.torso*(1-amount)+amount*(-.09-rock*.018)-f.lean*.44+f.v*(.09-P.torso)*.5)*blend;
        torso.r[1]=0;torso.r[2]=amount*rock*.04*blend;
        torso.p[1]=.92+(amount*(-.02+rock*.006)-f.lean*.02)*blend;
        head.r[0]=(P.head*(1-amount)+amount*(-.16-rock*.025)-f.lean*.10)*blend;
        head.r[1]=amount*(.05+(still?0:Math.sin(age*1.3)*.02))*blend;
        head.r[2]=(.025*(1-amount)+amount*(.055+rock*.035+(still?0:Math.sin(age*1.1)*.035)))*blend;
        legs.forEach((leg,i)=>{
          const sign=i?1:-1,prog=i===leadLeg?f.lead:f.follow,lift=(1-amount)*prog;
          leg.r[0]=(P.leg*(1-amount)+.46*amount+lift*liftThigh)*blend;
          leg.r[1]=0;leg.r[2]=sign*(.36*amount+f.v*prog*.14)*blend;
          knees[i].r[0]=(P.knee*(1-amount)-.86*amount+lift*liftKnee)*blend;
          knees[i].r[1]=0;knees[i].r[2]=-sign*.08*amount*blend;
        });
        const armMix=Math.max(amount,f.grip);
        arms.forEach((arm,i)=>{
          const sign=i?1:-1;
          arm.r[0]=(P.arm*(1-armMix)+(1.05+rock*.045)*armMix)*blend;
          arm.r[1]=sign*.06*armMix*blend;
          arm.r[2]=(sign*P.armSpread*(1-armMix)-sign*.52*armMix)*blend;
        });
        const g=heldId&&heldCache[heldId];
        if(g){
          const hold=flow?Math.max(0,Math.min(1,f.grip)):1;
          g.p=[.014*hold+.016*(1-hold)+rock*.014,-.055*(1-hold)+(.086-rock*.004)*hold,-.195*(1-hold)-.152*hold];
          g.r=[.11*(1-hold)+(.045+rock*.03)*hold,Math.PI+hold*(still?0:.03*Math.sin(age*2)),hold*(.025+rock*.045)];
          const size=(1.04+.04*hold)*plushScale(heldId);g.s=[size,size,size];
        }
        const close=.86;
        faceEyes.forEach(e=>e.s[1]*=1-amount*close);brows.forEach(b=>{b.r[2]*=1-amount*.93;b.p[1]+=amount*.003;});smile.visible=amount>.38;mouth.visible=!smile.visible;
        return;
      }
      if(amount<=0)return;
      // Seated nuzzle: both arms lift the plush to her cheek and she rocks it gently.
      torso.r[0]+=amount*(-.03+rub*.009);torso.p[1]+=amount*(still?0:Math.abs(rub)*.004);
      head.r[0]+=amount*(-.20+rub*.018);head.r[1]+=amount*(.13+rub*.045);head.r[2]+=amount*(.12+rub*.14);
      arms.forEach((arm,i)=>{const sign=i?1:-1;arm.r[0]+=amount*(1.04-.42+rub*.035);arm.r[1]+=amount*sign*.12;arm.r[2]+=amount*(-sign*.52);});
      const g=heldId&&heldCache[heldId];if(g){g.p=[.014+rub*.012,.208+Math.abs(rub)*.007,-.19-Math.abs(rub)*.006];g.r=[-.11+rub*.028,.07*(still?0:Math.sin(age*2.1)),.075*rub];const ns=1.0*plushScale(heldId);g.s=[ns,ns,ns];}
      const close=.55+.22*Math.max(0,rub);
      faceEyes.forEach(e=>e.s[1]*=1-amount*close);brows.forEach((b,i)=>{b.r[2]*=1-amount*.93;b.p[1]+=amount*.003;});smile.visible=amount>.38;mouth.visible=!smile.visible;
    },chalkCuddle(c,t=0,still=false,k=1){
      // "Sit with Chalk": Fiji pets him, nuzzles back, opens her arms for his hop, then hugs him like a plushie.
      if(!c?.active)return;
      const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),w=cl(k,0,1),anim=still?0:1;
      const hold=cl(c.hold||0),pet=cl(c.pet||0),nuz=cl(c.nuzzle||0),open=cl(c.open||0),idle=cl(1-pet-nuz-open-hold),mix=(a,b)=>a+(b-a)*w;
      // She leans toward Chalk, turns to him, and rests her cheek down toward his head (face stays visible).
      head.r[0]+=w*(.10*pet+.15*nuz+.16*hold+(anim?.02*Math.sin(t*.9)*hold:0));
      head.r[1]+=w*(-.34*pet-.30*nuz-.16*hold+(anim?.03*Math.sin(t*.9)*hold:0));
      head.r[2]+=w*(-.14*pet-.24*nuz-.22*hold+(anim?.035*Math.cos(t*.7)*hold:0));
      torso.r[0]+=w*(.02*pet+.05*nuz+.055*hold);
      torso.r[2]=w*(-.02*pet+(anim?.035*Math.sin(t*.85)*hold:0)+(anim?.02*Math.sin(t*2.2)*nuz:0));
      torso.p[1]+=w*(anim?.004*Math.sin(t*1.6):0);
      const happy=Math.max(pet*.6,nuz,hold,open*.5);
      if(happy>.25){smile.visible=true;mouth.visible=false;}else{smile.visible=false;mouth.visible=true;}
      const close=cl((c.eyeClose||0)+.18*open,0,.95);
      faceEyes.forEach(e=>{e.s[1]*=(1-close*w);});
      brows.forEach((b,i)=>{const s=i?1:-1;b.r[2]=(s*.13)*(1-.8*w*cl(Math.max(pet,nuz,hold,open)));b.p[1]=.05+.012*w*(pet+open);});
      const strokeP=anim?Math.sin(t*4.3):0,strokeN=anim?Math.sin(t*3.1):0,squeeze=anim?Math.sin(t*1.7):0;
      arms.forEach((arm,i)=>{
        const s=i?1:-1;let rx,ry,rz;
        if(i===1){
          // Her right arm pets him: her hand comes down to meet his raised paw and stroke his head, opens wide, then wraps around his back.
          rx=.42*idle+(.90+.05*strokeP)*pet+(1.28+.07*strokeN)*nuz+.55*open+(1.34+.05*squeeze)*hold;
          ry=.10*nuz+.12*hold+.04*open;
          rz=.09*idle+.69*pet+.58*nuz+1.02*open-.48*hold;
        }else{
          // Her left arm rests, strokes his shoulder, opens wide, then hugs from the other side.
          rx=.42*idle+(.40+.05*strokeP)*pet+(.80+.10*strokeN)*nuz+.55*open+(1.28-.04*squeeze)*hold;
          ry=-.08*nuz-.12*hold-.04*open;
          rz=-.09*idle-.12*pet+.34*nuz-1.02*open+.48*hold;
        }
        arm.r[0]=mix(arm.r[0],rx);arm.r[1]=mix(arm.r[1],ry);arm.r[2]=mix(arm.r[2],rz);
      });
      if(open>.02)legs.forEach((leg,i)=>{leg.r[2]+=w*(i?1:-1)*.03*open;});
    },setHeldPlush,clearEvening(){
      knees.forEach(k=>{k.r[0]=0;k.r[2]=0;k.s[1]=1;});legs.forEach(l=>{l.r[0]=0;l.r[2]=0});arms.forEach(a=>{a.r[0]=0;a.r[1]=0;a.r[2]=0});head.r=[0,0,0];torso.r[0]=0;torso.p[1]=.92;faceEyes.forEach(e=>e.s[1]=1);brows.forEach((b,i)=>{b.r[2]=(i?1:-1)*.13;b.p[1]=.05;});mouth.visible=true;smile.visible=false;
      if(heldId)setHeldPlush(null);
    },recognitionPose(p,carry=false){
      head.r[0]=p.pitch;head.r[2]=p.tilt;torso.r[0]=p.lean;torso.p[1]+=.004*p.breath;
      faceEyes.forEach(e=>e.s[1]=Math.max(.075,p.eye));brows.forEach(b=>b.p[1]=.05+p.brow);
      mouth.visible=p.smile<.65;smile.visible=!mouth.visible;
      // Left hand remains free even if Fiji has brought her board home.
      arms[0].r[0]+=p.hand*.83;arms[0].r[2]=-.15*p.hand;
    },clearRecognition(){
      head.r[0]=0;torso.r[0]=0;faceEyes.forEach(e=>e.s[1]=1);brows.forEach(b=>b.p[1]=.05);
      mouth.visible=true;smile.visible=false;arms[0].r[2]=0;
    },ridePose(s,id,still){
      const st=s.time||0,dt=Math.min(.1,Math.max(0,st-rideTime));rideTime=st;
      const drive=!still&&(s.telemetry?.thrust||0)>0&&!s.reverse&&!s.airborne&&!s.wall&&!s.rail;
      driveCrouch=still?0:driveCrouch+((drive?1:0)-driveCrouch)*(1-Math.exp(-(drive?7:5)*dt));
      // Ball tuck for Moonball carve and the Moonloop backflip; swept-back arms for Seraph Sling.
      // Moonloop mixes the powerslide ball tuck with the cartwheel orbit (in integration pose).
      const moonFlip=!still&&!!s.flip&&s.flip.kind==='moonloop'&&!s.flip.flipGrab;
      const moonP=moonFlip?Math.max(0,Math.min(1,s.flip.progress||0)):0;
      const moonTuck=moonFlip?smooth01(Math.min(1,moonP/.16))*smooth01(Math.min(1,(1-moonP)/.16)):0;
      const ballWant=still?0:((s.ballPose??((s.carveActive||s.telemetry?.carveActive)?1:0))>.35||moonFlip?1:0);
      const backWant=still?0:((s.grabBack??s.flipGrabMix??(s.flipGrab?1:0))>.3?1:0);
      const luxWant=still?0:((s.luxuryCombo??s.telemetry?.luxuryCombo)?1:0);
      ballMix+=(ballWant-ballMix)*(1-Math.exp(-14*dt));backMix+=(backWant-backMix)*(1-Math.exp(-14*dt));
      luxBackMix+=(luxWant-luxBackMix)*(1-Math.exp(-5.5*dt));
      // Vanity Split hold (splits, hands behind her back) and the slip after a fall.
      const flexWant=still?0:(s.flex?1:0),fallWant=still?0:(s.fallen?1:0);
      flexMix+=(flexWant-flexMix)*(1-Math.exp(-18*dt));fallMix+=(fallWant-fallMix)*(1-Math.exp(-10*dt));
      const flex=flexMix,fall=fallMix;
      const ball=Math.max(ballMix,moonTuck),ballArm=ball>.06?ball:0,back=backMix>.06?backMix:0,lux=luxBackMix;
      const air=s.airborne?1:0,grab=s.grabPose||0,slide=s.driftBlend||0,baseCrouch=.045+(id==="thornscript"?.045:0)+.07*air+.10*grab+.11*slide+.13*driveCrouch,halo=s.overheadLift>0.4;
      const code=(s.maneuver&&s.maneuver.code)||'';
      const cart=!!s.rimCartwheel,cw=cart?(s.rimCartwheel.progress||0):0,cwSin=cart?Math.sin(cw*tau):0;
      const wing=!!s.maneuver&&(code.startsWith('1')||code.includes('6')),tuck=!!s.retro||!!s.latchSpin||(!!s.maneuver&&/^[24]/.test(code));
      const crouch=baseCrouch+(.42-baseCrouch)*ball+.13*(tuck&&!ball?1:0);
      torso.p[1]=.92-crouch;torso.r[0]=-.10-slide*.14-.06*driveCrouch-.62*ball+.16*back-.12*(cart?1:0);head.r[2]=-(s.lean||0)*.22;head.r[0]=.42*ball-.10*(cart?1:0);
      legs.forEach((leg,i)=>{const sign=i?1:-1;leg.r=[.12+crouch*1.5+ball*.92+back*.18+cart*.24*cwSin*sign,sign*.14,sign*(.24+ball*.34+(cart?.20+.24*Math.abs(cwSin):0))];leg.p[0]=sign*(.14-.032*ball);leg.p[1]=.80-crouch*.65+ball*.04;});
      arms.forEach((arm,i)=>{const sign=i?1:-1;let r=[halo?2.35:-.20-grab*.48,0,sign*(halo?.53:id==="moonmilk"?.78:.52)],override=halo;
        if(cart&&!halo&&!back&&!ballArm){r=[.08+.22*cwSin,0,sign*1.48];override=true;}
        else if(back){r=[-1.55,0,sign*.30];override=true;}
        else if(ballArm){r=[.88,0,-sign*.36];override=true;}
        else if(wing&&!halo){r=[-.08,0,sign*1.15];override=true;}
        else if(tuck&&!halo){r=[.55,0,-sign*.28];override=true;}
        else if(s.grab&&!halo){r=[1.02,0,sign*.26];if(s.grab.dir==="a"?i===0:i===1)r=[1.14,0,sign*.28];override=true;}
        // Luxury Combo: relaxed arms rest behind her back like the lucky G-grab
        // quirk, then release smoothly. Active grabs and tricks override it.
        if(!override&&lux>.001){const tx=-1.55,tz=sign*.30;r=[r[0]+(tx-r[0])*lux,0,r[2]+(tz-r[2])*lux];}
        arm.r=r;});
      // Vanity Split: straight side splits, chest open, both hands behind her back
      // holding the board. A bail slumps her back on the deck until she gets up.
      if(flex>.001){
        torso.p[1]+=(.90-torso.p[1])*flex;torso.r[0]+=(.14-torso.r[0])*flex;head.r[0]+=(-.06-head.r[0])*flex;
        legs.forEach((leg,i)=>{const sign=i?1:-1;leg.r[0]+=(.04-leg.r[0])*flex;leg.r[1]*=1-flex;leg.r[2]+=(sign*1.42-leg.r[2])*flex;leg.p[0]+=(sign*.05-leg.p[0])*flex;leg.p[1]+=(.80-leg.p[1])*flex;});
        arms.forEach((arm,i)=>{const sign=i?1:-1;arm.r[0]+=(-1.46-arm.r[0])*flex;arm.r[1]*=1-flex;arm.r[2]+=(sign*.14-arm.r[2])*flex;});
      }
      if(fall>.001){
        torso.p[1]+=(.55-torso.p[1])*fall;torso.r[0]+=(.42-torso.r[0])*fall;head.r[0]+=(.25-head.r[0])*fall;
        legs.forEach((leg,i)=>{const sign=i?1:-1;leg.r[0]+=(.42-leg.r[0])*fall;leg.r[2]+=(sign*.62-leg.r[2])*fall;leg.p[0]+=(sign*.16-leg.p[0])*fall;leg.p[1]+=(.80-leg.p[1])*fall;});
        arms.forEach((arm,i)=>{const sign=i?1:-1;arm.r[0]+=(-2.35-arm.r[0])*fall;arm.r[2]+=(sign*.60-arm.r[2])*fall;});
      }
    },swim(t,m,still,k){
      root.swimming=k>.91;const beat=still?0:Math.sin(t*(2.2+2*m));
      torso.r[0]=-k*(.16+.57*m);head.r[0]=-torso.r[0]*.87;
      torso.p[1]+=k*(.055+.032*beat);
      arms.forEach((arm,i)=>{const side=i?1:-1;arm.r[2]=side*k*(1.04+.35*beat);arm.r[0]+=k*(.45+.75*beat);arm.r[1]=-side*.23*k});
      legs.forEach((leg,i)=>leg.r[0]+=k*(-.67+(i?1:-1)*beat*.25));
    },resetRidePose(){driveCrouch=0;rideTime=0;ballMix=0;backMix=0;luxBackMix=0;flexMix=0;fallMix=0;carryMix=0;torso.r[0]=0;torso.r[2]=0;torso.p[1]=.92;head.r[2]=0;head.r[0]=0;legs.forEach((leg,i)=>{leg.r=[0,0,0];leg.p[0]=(i?1:-1)*.105;leg.p[1]=.80;});arms.forEach(arm=>arm.r=[0,0,0]);},animate(t,speed,still,carry){
      const dt=Math.min(.1,Math.max(0,t-previous));previous=t;cycle+=dt*speed*10;
      const wave=Math.sin(cycle)*speed;
      // Carrying the hoverboard: the right arm holds it against her side while the
      // left arm, torso, head and legs keep the normal walk cycle.
      carryMix+=((carry?1:0)-carryMix)*(1-Math.exp(-12*dt));
      torso.p[1]=.92+(still?0:Math.sin(t*2.1)*.006+Math.abs(wave)*.022)-.02*carryMix;
      torso.r[2]=-.055*carryMix;
      head.r[2]=(still?0:Math.sin(t*1.35)*.022)+.03*carryMix;
      legs.forEach((leg,i)=>leg.r[0]=(i?1:-1)*wave*.55);
      arms.forEach((arm,i)=>{
        if(i){const hold=Math.sin(cycle)*speed*.07;arm.r[0]=(-wave*.31)*(1-carryMix)+(-.06+hold)*carryMix;arm.r[2]=.56*carryMix;}
        else {arm.r[0]=wave*.31;arm.r[1]=0;arm.r[2]=0;}
      });
    }};
  }
  function spirit(G,p,c,expressive=false) {
    const body=expressive?joint(G,p,0,0,0):p;if(expressive)p.body=body;
    G.ball(body,0,.10,0,.29,.31,.24,c,9,5,{glow:.22});
    G.cylinder(body,0,-.045,0,.271,.30,.19,9,c,{glow:.19});
    for(let i=0;i<7;i++){const a=i*tau/7;G.cylinder(body,Math.sin(a)*.215,-.143+Math.cos(a)*.012,Math.cos(a)*.17,.097,.022,.16,5,i%2?c:"#bb9bd9");}
    const hands=[],eyes=[];
    for(const k of [-1,1]){const arm=G.ball(body,k*.31,.04,0,.12,.061,.062,c,6,4);arm.r[2]=k*.57;arm.dynamic=expressive;hands.push(arm);
      const eye=G.box(body,k*.092,.124,.218,.044,.083,.024,ink);eye.dynamic=expressive;eyes.push(eye);}
    const mouth=G.box(body,0,.064,.241,.034,.014,.008,plum);mouth.dynamic=expressive;
    const halo=expressive?joint(G,p,0,.477,0):p;loop(G,halo,0,expressive?0:.477,0,.195,.13,.028,gold,true);
    if(expressive){p.hands=hands;p.eyes=eyes;p.mouth=mouth;p.halo=halo;const marks=joint(G,body,0,0,0);p.fearMarks=marks;marks.visible=false;for(const k of [-1,1]){G.ball(marks,k*.245,.245,.16,.025,.048,.022,"#c5b2f1",6,4,light);}}
  }
  // Ghost Claw / Little Relics plushies: the exact triangle meshes from the claw
  // machine page (data/claw-plushies.js), normalised to a 0.5 m tall toy.
  const plushIndex={plushMallowbite:0,plushDizzi:1,plushTrashAngel:2,plushHaloFang:3,plushDuck:4};
  // In-world plushie sizes (31 Dec 2026): each prize is a little larger and its
  // own size, so the toys are easier to hug and take more room on the bed.
  const plushSizes={plushMallowbite:1.08,plushDizzi:.98,plushTrashAngel:1.06,plushHaloFang:1.16,plushDuck:.90};
  const plushScale=id=>plushSizes[id]||1;
  const plushMeshCache={};
  function plushie(G,p,id){
    const source=window.TuesdayClawPlushies?.[plushIndex[id]];if(!source)return;
    let cached=plushMeshCache[id];
    if(!cached){
      const buckets=new Map();let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
      for(const t of source.triangles){
        const key=t[9]+","+t[10]+","+t[11];let b=buckets.get(key);
        if(!b){b={color:[t[9]/255,t[10]/255,t[11]/255],v:[]};buckets.set(key,b);}
        for(let k=0;k<9;k+=3){
          const x=t[k],y=t[k+1],z=t[k+2];b.v.push(x,y,z);
          minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
        }
      }
      const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2,s=.5/Math.max(.001,maxY-minY);
      const list=[...buckets.values()];
      for(const b of list)for(let i=0;i<b.v.length;i+=3){b.v[i]=(b.v[i]-cx)*s;b.v[i+1]=(b.v[i+1]-minY)*s;b.v[i+2]=(b.v[i+2]-cz)*s;}
      cached=plushMeshCache[id]={list};
    }
    for(const b of cached.list)G.tri(p,b.v,b.color);
  }
  function object(G,parent,id) {
    if(id==="atlasShell")return Jelly.pearlShell(G,parent,true).root;
    if(id==="pinkGlass"||id==="meridianCrystal")return Jelly.shard(G,parent,id==="pinkGlass");
    const p=G.group(parent);p.dynamic=true;
    if(String(id).startsWith("plush")){plushie(G,p,id);return p;}
    if(id==="signalGhost"){
      const body=joint(G,p,0,0,0);p.body=body;
      G.ball(body,0,.08,0,.38,.43,.30,"#d9c8e8",10,6,shell);
      for(let i=0;i<8;i++){const a=i*tau/8;G.tri(body,[[.34*Math.cos(a),-.05,.26*Math.sin(a)],[.34*Math.cos(a+.78),-.05,.26*Math.sin(a+.78)],[.33*Math.cos(a+.39),-.43,.25*Math.sin(a+.39)]],i%2?"#c0abd9":"#e5d9ed",shell);}
      G.box(body,0,.12,.265,.53,.34,.08,"#473952");G.box(body,0,.12,.312,.47,.28,.025,"#132c35");
      const eyes=joint(G,body,0,0,0),waves=joint(G,body,0,0,0);p.eyes=eyes;p.waves=waves;
      for(const x of [-.12,.12]){const e=G.box(eyes,x,.14,.335,.065,.105,.016,"#bdfbe7",light);e.dynamic=true;}
      for(let j=0;j<3;j++)for(let i=0;i<12;i++){const n=G.box(waves,-.205+i*.037,.21-j*.085+Math.sin(i*1.3+j)*.02,.336,.039,.014,.013,["#8bf5bd","#edb2d5","#f1dfb9"][j],light);n.dynamic=true;n.base=n.p[1];n.waveRow=j;n.waveIndex=i;}
      const halo=joint(G,p,0,.64,0);p.halo=halo;
      const hues=["#ff83b9","#ffb77b","#fff3a0","#8bf5bd","#7cdbff","#a6a0ff","#e4a1ff"];
      for(let i=0;i<35;i++){const a=i*tau/35,b=(i+1)*tau/35,r=.48,s=.4345;G.tri(halo,[[r*Math.cos(a),0,r*Math.sin(a)],[r*Math.cos(b),0,r*Math.sin(b)],[s*Math.cos(b),0,s*Math.sin(b)],[r*Math.cos(a),0,r*Math.sin(a)],[s*Math.cos(b),0,s*Math.sin(b)],[s*Math.cos(a),0,s*Math.sin(a)]],hues[Math.floor(i/5)],light);}
      const hands=joint(G,body,0,0,0);p.hands=hands;for(const side of [-1,1]){const hand=joint(G,hands,side*.34,-.07,.17);G.ball(hand,0,0,0,.085,.105,.07,"#e3cfea",8,5,shell);}
      const fragments=joint(G,p,0,0,0);p.fragments=fragments;for(let i=0;i<5;i++){const a=i*tau/5;G.box(fragments,.48*Math.cos(a),-.15+i*.09,.35*Math.sin(a),.06,.035,.055,hues[i],light);}
      p.pulse=joint(G,p,0,0,0);loop(G,p.pulse,0,.12,0,.53,.53,.018,"#e4a1ff",true);p.pulse.visible=false;p.pulse2=joint(G,p,0,0,0);loop(G,p.pulse2,0,.12,0,.53,.53,.014,"#fff3a0",true);p.pulse2.visible=false;
      p.invitationRings=Array.from({length:2},(_,i)=>cueRing(G,p,.57,.035,i*2));
    }else if(id==="serviceKey"){
      loop(G,p,0,.14,0,.12,.12,.035,gold);G.box(p,0,-.10,0,.065,.37,.045,gold);G.box(p,.085,-.22,0,.16,.065,.045,gold);G.box(p,.06,-.12,0,.11,.055,.045,gold);
    }else if(id==="receiver"){
      G.box(p,0,0,0,.65,.28,.39,"#695b80",shell);const monitor=joint(G,p,0,0,0);p.monitor=monitor;G.box(monitor,0,.08,.205,.44,.14,.025,"#122c35");for(let i=0;i<12;i++)G.box(monitor,-.19+i*.034,.08+Math.sin(i)*.035,.223,.031,.014,.008,mint,light);for(const x of [-.23,.23])G.cylinder(p,x,.17,0,.048,.048,.08,8,gold);G.cylinder(p,.27,.40,-.12,.015,.025,.55,6,lilac);G.sign(p,0,-.025,-.201,.54,.09,"PROPERTY OF: ME","#e7d6bb","#514456",light);G.sign(p,0,-.105,-.202,.60,.06,"IF FOUND: I WAS PROBABLY USING IT.","#e7d6bb","#514456",light);const optical=joint(G,p,0,0,0);optical.visible=false;p.optical=optical;G.opticalPlane(optical,0,.08,.275,.45,.145);const key=joint(G,p,.13,.154,.07);p.activation=key;G.cylinder(key,0,0,0,.058,.063,.041,10,"#8bf5bd",light);G.cylinder(p,.13,.143,.07,.073,.073,.018,10,"#273a43");const pulse=joint(G,p,.13,.168,.07);p.buttonPulse=pulse;pulse.visible=false;loop(G,pulse,0,0,0,.085,.085,.009,"#8bf5bd",true);const arcs=joint(G,p,0,0,0);arcs.visible=false;p.arcs=arcs;for(let i=0;i<4;i++){const side=i%2?1:-1,z=i<2?.13:-.13;G.tri(arcs,[[side*.27,.13,z],[side*.37,.23,z],[side*.31,.17,z],[side*.37,.23,z],[side*.44,.20,z],[side*.40,.31,z]],i%2?"#ff36ef":"#00ffe5",light);}
      p.captureRings=Array.from({length:3},(_,i)=>cueRing(G,p,.16,.025,i*2));
    }else if(id==="ghost"||id==="charm"){
      spirit(G,p,id==="ghost"?"#a1d9d0":"#d4acee",id==="ghost");
      if(id==="charm"){
        for(let i=0;i<6;i++)loop(G,p,.14+i*.035,.47+Math.sin(i*.59)*.12,-i*.022,.028,.037,.009,i%2?gold:"#c9b9d6");
        star(G,p,.327,.357,-.112,.075,gold);wings(G,p,0,.025,-.236,.17,"#795983");
      }
    }else if(id==="tape"){
      G.box(p,0,.044,0,.77,.49,.27,"#aa85ce",shell);
      G.box(p,0,.045,.145,.68,.39,.026,"#d8a6de",shell);G.box(p,0,.02,.164,.58,.22,.018,"#6a577d",{texture:"crt"});
      for(const k of [-1,1]){loop(G,p,k*.137,.029,.18,.068,.067,.019,"#ddc5de");G.box(p,k*.137,.029,.183,.022,.043,.013,ink);}
      wings(G,p,0,.195,.165,.17,gold);
      for(let i=0;i<4;i++)G.box(p,-.23+i*.117,.305,-.009,.084,.052,.13,i===3?pink:lilac);
      G.box(p,0,.06,-.149,.43,.18,.017,"#70567d");wings(G,p,0,.068,-.16,.25,"#efc5d9");
      for(let i=0;i<4;i++)G.box(p,-.17+.06*i,-.115,-.145,.039,.022,.018,plum);
      for(let i=0;i<14;i++){
        const a=-.04+i*Math.PI/13,x=.507*Math.cos(a),y=.028+.48*Math.sin(a);
        const pad=G.box(p,x,y,-.10,.097,.11,.085,i%3?ink:"#805f92");pad.r[2]=a;
      }
      for(const k of [-1,1]){G.ball(p,k*.472,.017,-.063,.102,.139,.114,lilac,8,5);
        star(G,p,k*.466,.016,.043,.078,gold);}
    }else if(id==="token"){
      const disk=G.cylinder(p,0,0,0,.235,.235,.068,12,"#89d5d9",shell);disk.r[0]=Math.PI/2;
      loop(G,p,0,0,.036,.193,.193,.016,gold);star(G,p,0,0,.043,.113,"#edafdf");wings(G,p,0,0,-.037,.23,plum);
    }else if(id==="cup"){
      G.cylinder(p,0,.082,0,.106,.076,.16,6,"#f4c79d");G.cylinder(p,0,.161,0,.092,.092,.004,6,"#7d545d");
      loop(G,p,.107,.10,0,.057,.041,.017,"#f4ccab");G.cylinder(p,0,.008,0,.157,.144,.017,9,"#d7a7ab");
    }else if(id==="raccoon"){
      G.ball(p,0,.285,0,.33,.255,.41,"#9d91ad",8,5);G.ball(p,0,.447,.283,.255,.226,.222,"#c7b4c3",8,5);
      // Two eyes: the normal round highlight and the ^ . ^ happy face used when petted.
      const eyes=joint(G,p,0,0,0),eyesHappy=joint(G,p,0,0,0);eyesHappy.visible=false;
      for(const k of [-1,1]){
        G.tri(p,[[k*.085,.572,.29],[k*.254,.748,.21],[k*.247,.51,.275]],"#beadbd");
        G.tri(p,[[k*.137,.57,.301],[k*.233,.697,.22],[k*.211,.56,.29]],ink);
        const mask=G.ball(p,k*.102,.46,.464,.101,.068,.036,ink,7,4);mask.r[2]=k*.19;
        G.ball(eyes,k*.10,.478,.495,.014,.016,.011,"#fff2ed",5,3,light);
        for(const side of [-1,1]){
          const lash=G.box(eyesHappy,k*.10+side*.0115,.482,.506,.033,.0075,.011,"#fff2ed",{glow:.7});lash.r[2]=-side*.73;
        }
        G.ball(p,k*.17,.096,.105,.085,.099,.14,plum,6,4);
      }
      p.eyes=eyes;p.eyesHappy=eyesHappy;
      G.ball(p,0,.38,.478,.108,.08,.073,"#ddcbd2",7,4);G.ball(p,0,.399,.544,.046,.031,.025,ink,6,3);
      const hues=["#ae76b8","#94ced1","#df9dc4","#e6bc90","#ae8dc2","#88bdc6"];
      hues.forEach((c,i)=>G.ball(p,.09+i*.08,.25+i*.033,-.24-i*.034,.118,.136-i*.006,.146-i*.006,c,7,4));
      star(G,p,0,.553,.458,.036,gold);
      // Rainbow CRT sparkles for the pet reaction: four-point stars with scrolling
      // rainbow fill, fine scanlines and a white sweep, like the old cursor trail.
      p.sparkles=[];
      if(typeof document!=="undefined"&&G.neonPlane){
        const tex=raccoonStarTexture();
        if(tex)for(const [x,y,z,size,phase,period] of [[-.44,.58,.18,.130,0,1.10],[.43,.61,.18,.150,.37,1.35],[-.34,.74,.10,.110,.71,1.25],[.31,.76,.10,.120,.19,.95],[-.49,.42,.08,.100,.53,1.50],[.49,.44,.08,.115,.86,1.15],[-.13,.80,.06,.095,.28,1.05],[.12,.82,.06,.085,.62,1.40],[.36,.33,.22,.105,.44,1.25]]){
          const sp=G.neonPlane(p,x,y,z,size,size,"raccoon-crt-star",tex);sp.dynamic=true;sp.visible=false;sp.opacity=0;
          sp.home=[x,y,z];sp.phase=phase;sp.period=period;p.sparkles.push(sp);
        }
      }
    }
    return p;
  }
  return {fiji,object,wings,plushScale};
})();
