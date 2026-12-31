/* AP–002: actual game geometry, rebuilt in an isolated portrait scene.
   A single transparent renderer is reused; no live actor or world is mutated. */
window.AtlasPortraits=(()=>{
 let canvas,renderer,current='',asset,failed=false;const thumbs=new Map(),models=new Map();
 const G=window.Tuesday3D,M=window.TuesdayModels;
 function construct(id){
   const root=G.group();let model,update,center,dist;
   if(id==='jelly'){
     update=Jelly.build(G,root);model=root.children[0];
     center=[0,0,0];dist=1.25;
   }else {
     model=M.object(G,root,id==='argent'?'ghost':'signalGhost');
     if(id==='argent'&&window.TuesdayKeeper){TuesdayKeeper(G,M,root,model,[]);model.archiveHalo=model.children.at(-1);}
     center=[0,id==='argent'?.10:.12,0];dist=id==='argent'?1.58:2.10;
   }
   return {root,model,update,center,dist};
 }
 function frame(id,t,express,motion){
   if(!renderer){canvas=document.createElement('canvas');canvas.width=canvas.height=320;renderer=G.renderer(canvas);}
   if(!models.has(id))models.set(id,construct(id));
   if(current!==id){asset=models.get(id);renderer.setRoot(asset.root);current=id;}
   const {model,update,center,dist}=asset,T=motion?t:0;
   if(update){
     Jelly.cue=express?'laugh':'watch';
     update({room:'coonglove',x:55,cg001:{stage:'complete'}},T,!motion,{arms:[{r:[0,0,0]},{r:[0,0,0]}],head:{r:[0,0,0]}});
     model.p=[0,0,0];model.children[model.children.length-1].visible=false;
   }else{
     model.r[1]=.12+Math.sin(T*.68)*.34;
     model.p[1]=Math.sin(T*1.8)*.035;
     if(id==='argent'){
       model.hands.forEach((h,i)=>h.r[2]=(i?1:-1)*(.57+(express?.5+.24*Math.sin(T*5):.1*Math.sin(T*2))));
       (model.archiveHalo||model.halo).r[2]=.08*Math.sin(T);model.mouth.s[1]=.014*(express?2.4:1);
     }else{
       model.waves.visible=express;model.eyes.visible=!express;
       model.halo.r[2]=.11*Math.sin(T*.9);model.fragments.r[1]=T*.65;
       model.invitationRings?.forEach(n=>n.visible=false);
     }
   }
   renderer.draw([0,center[1]+dist*.11,dist],center,{fov:.80,density:0,time:T});
   return canvas;
 }
 const images=new Map();
 function draw(ctx,id,x,y,s,t,express,motion){
   if(failed||!G||!M)return false;
   try{
     const mini=ctx.canvas.width===100&&t===0;
     let img=mini?thumbs.get(id):images.get(id)?.canvas;
     if(!img||(!mini&&(images.get(id).expr!==express||images.get(id).motion!==motion||Math.abs(t-images.get(id).t)>.085))){
       const src=frame(id,t,express,motion);
       const copy=img||document.createElement('canvas');copy.width=copy.height=320;
       copy.getContext('2d').drawImage(src,0,0);
       if(mini)thumbs.set(id,copy);else images.set(id,{canvas:copy,t,expr:express,motion});img=copy;
     }
     const size=235*s;ctx.drawImage(img,x-size/2,y-size/2,size,size);return true;
   }catch(e){console.warn('Atlas portrait renderer unavailable',e);failed=true;return false;}
 }
 return {draw};
})();
