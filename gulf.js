/* AM-GEO03 — Nacre Gulf, first geographical pass. Coordinates are quay world metres.
   The original cove, portals and residence remain intact; the public spur begins
   on the old landing. The future bridge does not cross the private headland. */
window.AngelGulf=(()=>{
  "use strict";
  const bounds=[-2.79,127,-13.75,108];
  const bank=[[45.55,24.32],[53.11,24.32],[51.8,34],[49.0,43],[44.0,53],[42.0,65],[46.5,77],[56.0,84.5],[72,88],[89,86],[101,79],[104,70],[102,63],[110,58],[118,65],[123,77],[119,90],[109,100],[93,105],[72,106],[51,101],[36,92],[29.5,80],[28,65],[31,52],[37,41],[43,32]];
  const headland=[[54.611,36.69],[87.55,36.69],[88.8,39.7],[85,44.2],[78,48.4],[71,49.1],[63.2,46.5],[58.5,43.2],[54.8,40.0]];
  const polygons=[bank,headland];
  const inside=(x,z,poly)=>{let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,c]=poly[i],[d,e]=poly[j];if((c>z)!=(e>z)&&x<(d-a)*(z-c)/(e-c)+a)b=!b;}return b;};
  const contains=(x,z)=>polygons.some(p=>inside(x,z,p));
  // Short chunky silhouettes screen the new public shoreline, not Fiji's ocean-facing window.
  const rocks=[[58,40,1.65,2.0],[62,43.2,2.0,2.7],[66.2,45.2,2.2,3.5],[71,46.2,2.4,3.1],[76.5,45.5,2.1,2.7],[81,43.5,1.9,2.1],[85,40.6,1.4,1.5],
    [32.1,72,1.6,1.7],[37.6,85,1.8,1.6],[56,97,2.1,1.8],[96,98.5,2.0,1.6],[117,81,1.8,1.6]];
  const bridge={west:[45,48.5],east:[108,65],future:true};
  const blocked=(x,z)=>rocks.some(([a,b,r])=>Math.hypot(x-a,z-b)<r*.83+.32);
  const path=[[49,23.98],[48,32],[43,43],[37,55],[35,66],[40,79],[51,90],[69,96],[88,95],[105,87],[113,76],[109,66]];
  const rand=n=>{const v=Math.sin(n*127.1+19.9)*43758.5453;return v-Math.floor(v);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  const glow=v=>({glow:v});
  function quad(G,p,a,b,c,d,col,o){G.tri(p,[a,b,c,a,c,d],col,o);}
  function layer(G,p,k){const g=G.group(p);g.dynamic=true;g.coastGround=k;return g;}
  function build(G,p){
    const root=G.group(p);root.dynamic=true;
    const ground=layer(G,root,2),cliffs=layer(G,root,1),detail=layer(G,root,3),tidal=layer(G,root,.3);
    const tones=["#29283a","#302c3d","#302d3b","#393344","#342e40","#2e2b38"];
    let seed=0;
    function split(a,b,c,k=0){const q=[a,b,c],ls=q.map((v,i)=>Math.hypot(v[0]-q[(i+1)%3][0],v[1]-q[(i+1)%3][1])),i=ls.indexOf(Math.max(...ls));if(ls[i]<=5.5||k>=12){bins[Math.floor(rand(seed++)*tones.length)].push([a[0],-.017,a[1]],[c[0],-.017,c[1]],[b[0],-.017,b[1]]);return;}const u=q[i],v=q[(i+1)%3],w=q[(i+2)%3],m=[(u[0]+v[0])/2,(u[1]+v[1])/2];split(u,m,w,k+1);split(m,v,w,k+1);}
    const bins=tones.map(()=>[]),skirt=[],beach=[[],[],[]],ribbons=[[],[],[]];
    for(const poly of polygons){
      window.TuesdayCoast.triangles(poly).forEach(t=>split(...t));
      // The clockwise/outward normal is validated against the actual shared polygon.
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
        let nx=-dz,nz=dx;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
        if(inside(mx+nx*.15,mz+nz*.15,poly)){nx=-nx;nz=-nz;}
        const at=(t,w,y)=>[lerp(a[0],b[0],t)+nx*w,y,lerp(a[1],b[1],t)+nz*w];
        // No seam, cliffs or foam at connections to already dry ground.
        for(let j=0;j<Math.ceil(len/2);j++){
          const t=j/Math.ceil(len/2),u=(j+1)/Math.ceil(len/2),m=(t+u)/2;
          const check=at(m,.20,0);if(window.TuesdayCoast.dry(check[0],check[2]))continue;
          const shoal=1.65;
          const A=at(t,0,-.018),B=at(u,0,-.018),C=at(u,shoal,-1.12),D=at(t,shoal,-1.12);
          skirt.push(A,B,C,A,C,D);
          const w=.42+rand(i*91+j)*.25,inner=beach[(j+i)%3];
          inner.push(at(t,-w,-.011),at(u,-w,-.011),at(u,0,-.011),at(t,-w,-.011),at(u,0,-.011),at(t,0,-.011));
          if(rand(i*59+j)>.19){for(let k=0;k<3;k++){let v=shoal+.12+k*.31+.08*Math.sin(i*1.3+j*.7+k),ww=.025+.055*rand(i*13+j+k);
            const arr=ribbons[k];arr.push(at(t+.08*(u-t),v,-1.033+k*.001),at(u-.08*(u-t),v,-1.033+k*.001),at(u-.08*(u-t),v+ww,-1.033+k*.001),at(t+.08*(u-t),v,-1.033+k*.001),at(u-.08*(u-t),v+ww,-1.033+k*.001),at(t+.08*(u-t),v+ww,-1.033+k*.001));}}
        }
      }
      // Fill the angled corner of each beach shelf so low-poly joins never expose
      // an artificial slit of water. Do not fill connections to the old cove.
      for(let i=0;i<poly.length;i++){
        const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];
        const outward=(u,v)=>{let dx=v[0]-u[0],dz=v[1]-u[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;
          if(inside((u[0]+v[0])/2+nx*.15,(u[1]+v[1])/2+nz*.15,poly)){nx=-nx;nz=-nz;}return [nx,nz];};
        const n1=outward(a,b),n2=outward(b,c),p1=[b[0]+n1[0]*1.65,-1.12,b[1]+n1[1]*1.65],p2=[b[0]+n2[0]*1.65,-1.12,b[1]+n2[1]*1.65];
        if(!window.TuesdayCoast.dry((p1[0]+p2[0])/2,(p1[2]+p2[2])/2))skirt.push([b[0],-.018,b[1]],p1,p2);
      }
    }
    bins.forEach((v,i)=>v.length&&G.tri(ground,v,tones[i]));if(skirt.length)G.tri(cliffs,skirt,"#292a3a");
    beach.forEach((v,i)=>v.length&&G.tri(detail,v,["#474052","#534458","#423c50"][i]));
    const waterGlow=ribbons.map((v,i)=>{const n=G.group(tidal);n.dynamic=true;n.opacity=0;if(v.length)G.tri(n,v,["#6de5dc","#6caacb","#9380d8"][i],glow(.75));return n;});
    rocks.forEach(([x,z,r,h],i)=>{
      G.ball(detail,x,h*.39,z,r,h*.67,r*.88,["#343244","#3f374b","#393344"][i%3],7,4);
      G.ball(detail,x+r*.36,h*.21,z-r*.29,r*.7,h*.39,r*.7,"#2b2a3b",6,3);
    });
    // Low, understated paving traces the public route; deliberately no lamps near the residence.
    for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,n=Math.ceil(len/2.2);
      for(let j=0;j<n;j++){const t=j/n,u=(j+1)/n,pt=(v,w)=>[lerp(a[0],b[0],v)-dz*w,.002,lerp(a[1],b[1],v)+dx*w];
        const mid=pt((t+u)/2,0);if(!contains(mid[0],mid[2])&&i!==0)continue;
        quad(G,detail,pt(t,-.73),pt(t,.73),pt(u,.73),pt(u,-.73),j%2?"#4d4254":"#504758");
        if(j%3===0&&i>0){const a=pt(t,1.15);G.box(detail,a[0],.075,a[2],.12,.15,.12,"#9ce0d9",glow(.37));}
      }
    }
    root.gulf=true;
    return {root,update(t,still,s){const h=window.AngelSky?.sample(s?.skyHours??18.6)?.night||0;
      waterGlow.forEach((n,i)=>{n.opacity=h*(still?.34:(.26+.18*Math.sin(t*.73-i*1.7)));n.visible=n.opacity>.003;});}};
  }
  return {bounds,polygons,bank,headland,path,rocks,bridge,contains,blocked,build};
})();
