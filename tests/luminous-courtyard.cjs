require("./last-shore.cjs");
const assert=require("node:assert/strict"),Q=AngelLastShore,L=AngelLivingShore,s=TuesdayMemory.fresh();s.room="quay";
const t=Q.shops.find(p=>p.id==="tooth");
assert(Math.abs((t.yaw-.33)*180/Math.PI-95)<1e-8);
assert(Math.sin(t.yaw)>.8&&Math.cos(t.yaw)<0);
assert.equal(Q.lounges.length,2);
assert(Q.lounges.every(q=>L.contains(q.x,q.z)&&Q.blocked(q.x-.6*Math.sin(q.yaw),q.z-.6*Math.cos(q.yaw))));
for(const f of Q.feeders)for(let k=0;k<f.length-1;k++){const a=f[k],b=f[k+1];for(let u=0;u<=1;u+=.1){let x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;assert(TuesdayExpansion.walkable(x,z,s),"feeder route "+[x,z]);}}
assert(TuesdayExpansion.walkable(104,259,s));assert(AngelSky.daySeconds===7200);
console.log("PASS AM–SET02: 95° rotation, two lounge collisions, five accessible feeders, plaza access, original clock");
