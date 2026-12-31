/* ARC04A — One external world, original park coordinates as a rigid local frame.
   +Z is south; local park x maps to -world z, local park z maps to +world x. */
window.AngelUnified=(()=>{
 const B=AngelBridge,PR=TuesdayPromenade,S=.42,pi=Math.PI;
 const anchor=PR.roomOf(62.5,36.74),tx=B.end[0]-anchor[1],tz=B.end[1]+anchor[0];
 const toWorld=(x,z)=>[tx+z,tz-x],toLocal=(x,z)=>[tz-z,x-tx];
 const point=v=>{const [x,z]=toWorld(v[0],v[2]);return [x,v[1],z];},localPoint=v=>{const [x,z]=toLocal(v[0],v[2]);return [x,v[1],z];};
 const yawToWorld=a=>a+pi/2,yawToLocal=a=>a-pi/2;
 const fromPlan=(X,Y)=>toWorld(...PR.roomOf(X,Y));
 const inCity=(x,z)=>z>=B.end[1]-.02&&z<950&&x>-65&&x<470;
 const atEntry=(x,z)=>Math.abs(x-B.end[0])<5.52&&z>=B.end[1]-.4&&z<=B.end[1]+1.2;
 function walk(s,x,z){if(atEntry(x,z))return true;if(!inCity(x,z))return false;return !!window.TuesdayMobility?.freerideWalk(s,...toLocal(x,z));}
 function height(x,z){if(atEntry(x,z))return 0;if(!inCity(x,z))return null;const [a,b]=toLocal(x,z);return RooftopCourse.terrain(a/S,b/S).height*S;}
 function parkTerrain(x,z){const [a,b]=toWorld(x*S,z*S);return !inCity(a,b)||B.contains(a,b)||atEntry(a,b);}
 function coastTerrain(x,z){const [a,b]=toWorld(x*S,z*S),e=.18,L=AngelLivingShore,h=(x,z)=>atEntry(x,z)?0:L.floor(x,z);
 const y=h(a,b);return {...HoverboardPhysics.flat(),height:y/S,slopeX:(h(a,b-e)-h(a,b+e))/(2*e),slopeZ:(h(a+e,b)-h(a-e,b))/(2*e),name:B.contains(a,b)?"Nacre Bridge":"Living shore"};}
 function group(G,root){const g=G.group(root,tx,0,tz);g.r[1]=pi/2;g.dynamic=true;return g;}
 function build(G,root){const g=group(G,root);return TuesdayMobility.buildCourse(G,g,{unified:true});}
 // Freeride Pier bowl plaza footprint in quay coordinates. The bowls go deeper than
 // the distant ocean plane, so that plane leaves this rectangle dry.
 function pierHole(){const b=RooftopCourse.bounds;return [tx+b.z0*S,tx+RooftopCourse.coreZ0*S,tz-b.x*S,tz+b.x*S];}
 function migrate(s){if(s.room==='freeride'){[s.x,s.z]=toWorld(s.x,s.z);s.face=yawToWorld(s.face);s.yaw=yawToWorld(s.yaw);s.room='quay';if(!s.rooms.includes('freeride'))s.rooms.push('freeride');}
 const p=s.mobility?.parked;if(p?.room==='freeride'){[p.x,p.z]=toWorld(p.x,p.z);p.yaw=yawToWorld(p.yaw);p.room='quay';}return s;}
 function listener(s){if(s.room==='quay'&&inCity(s.x,s.z)){const [x,z]=toLocal(s.x,s.z);return {...s,room:'freeride',x,z};}return s;}
 function createRide(G,root,state){
 const g=group(G,root),[x,z]=toLocal(state.x,state.z);
 const proxy={...state,x,z,yaw:yawToLocal(state.yaw),face:yawToLocal(state.face)};
 const ride=TuesdayMobility.create(G,g,proxy,{unified:true,position:{x:x/S,z:z/S,yaw:proxy.face+pi}});
 let actor=null;
 function sync(){[state.x,state.z]=toWorld(proxy.x,proxy.z);state.yaw=yawToWorld(proxy.yaw);state.face=yawToWorld(proxy.face);}
 const detach=()=>{if(actor){g.children=g.children.filter(n=>n!==actor.root);root.children.push(actor.root);actor.root.p=[state.x,height(state.x,state.z)??AngelLivingShore.floor(state.x,state.z),state.z];actor.root.r=[0,state.face,0];}};
 return {...ride,quay:false,attach(a){actor=a;root.children=root.children.filter(n=>n!==a.root);ride.attach(a);},step(dt,keys,allowed,still,audio){ride.step(dt,keys,(x,z)=>allowed(...toWorld(x,z)),still,audio);sync();},
 reset(route){ride.reset(route);sync();},camera(){const [e,a,r]=ride.camera();return [point(e),point(a),r];},paint(ctx,v){ride.paint(ctx,{...v,eye:localPoint(v.eye),aim:localPoint(v.aim)});},
 dispose(){ride.dispose();detach();root.children=root.children.filter(n=>n!==g);}};
 }
 return {tx,tz,toWorld,toLocal,point,localPoint,yawToWorld,yawToLocal,fromPlan,inCity,atEntry,walk,height,parkTerrain,coastTerrain,group,build,pierHole,migrate,listener,createRide};
})();
