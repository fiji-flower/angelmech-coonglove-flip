/* RS–002R — Independent reading surfaces with per-journal, per-record bookmarks. */
window.ReadingLayout=(()=>{
 const clamp=(v,a,b,f)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):f;
 function clean(raw){const scroll={};for(const [k,v] of Object.entries(raw?.scroll||{}).slice(0,100)){if(/^[a-zA-Z0-9:_-]{1,45}$/.test(k)&&Number.isFinite(v))scroll[k]=clamp(v,0,40000,0);}
  return {scale:clamp(raw?.scale,80,150,100),width:clamp(raw?.width,30,46,38),scroll};}
 function install({kind,send,root,header,panels,labels,scrollers,key}){
  const doc=document,html=doc.documentElement;html.classList.add("reading-fixed",kind+"-reading");
  let prefs=clean(),keys={},timer=0,restoring=false,enabled=false,currentPanel="rail";
  const small=()=>matchMedia("(max-width:820px)").matches;
  for(const [name,el] of Object.entries(panels)){el.dataset.readPane=name;}
  const button=doc.createElement("button");button.type="button";button.className=kind==="atlas"?"chrome-btn reading-toggle":"capsule reading-toggle";button.textContent="Reading view";button.setAttribute("aria-expanded","false");header.append(button);
  const settings=doc.createElement("section");settings.className="reading-settings";settings.hidden=true;settings.setAttribute("aria-label","Reading view settings");
  settings.innerHTML='<div class="reading-settings-head"><strong>Reading view · 閲覧</strong><button type="button" aria-label="Close reading settings">×</button></div><label>Text size <output></output><input type="range" min="80" max="150" step="5"></label><label>Record width <output></output><input type="range" min="30" max="46" step="2"></label><button type="button" class="reading-reset">Reset reading view</button>';
  root.append(settings);const [scale,width]=settings.querySelectorAll("input"),[scaleOut,widthOut]=settings.querySelectorAll("output");
  const switcher=doc.createElement("nav");switcher.className="reading-switch";switcher.setAttribute("aria-label","Journal panels");for(const [id,label] of Object.entries(labels)){const b=doc.createElement("button");b.type="button";b.textContent=label;b.dataset.pane=id;b.onclick=()=>show(id);switcher.append(b);}
  const grid=panels.rail.parentElement;grid.before(switcher);
  function show(id){if(!panels[id])return;currentPanel=id;html.dataset.readPane=id;switcher.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.pane===id)));if(small())requestAnimationFrame(()=>restore());}
  function apply(){html.style.setProperty("--read-scale",prefs.scale/100);html.style.setProperty("--read-width",prefs.width+"%");scale.value=prefs.scale;width.value=prefs.width;scaleOut.value=prefs.scale+"%";widthOut.value=prefs.width+"%";}
  function capture(){if(restoring)return;for(const [n,el] of Object.entries(scrollers)){if(keys[n]&&el.clientHeight>0)prefs.scroll[keys[n]]=Math.round(el.scrollTop);}}
  function restore(){restoring=true;for(const [n,el] of Object.entries(scrollers)){if(keys[n]&&el.clientHeight>0)el.scrollTop=prefs.scroll[keys[n]]||0;}restoring=false;}
  function before(){capture();}
  function after(){keys=key();restore();}
  function flush(){clearTimeout(timer);capture();if(enabled)send("angel-"+kind+"-reading",{view:prefs});}
  function schedule(){clearTimeout(timer);timer=setTimeout(flush,140);}
  for(const el of Object.values(scrollers)){el.tabIndex=0;el.addEventListener("scroll",()=>{if(!restoring)schedule();},{passive:true});}
  function load(raw){prefs=clean(raw);enabled=true;apply();keys=key();restore();}
  function change(){capture();prefs.scale=+scale.value;prefs.width=+width.value;apply();schedule();}
  scale.oninput=width.oninput=change;
  settings.querySelector(".reading-reset").onclick=()=>{prefs.scale=100;prefs.width=38;apply();schedule();};
  function toggle(open){settings.hidden=!open;button.setAttribute("aria-expanded",String(open));if(!open)button.focus();}
  button.onclick=()=>toggle(settings.hidden);settings.querySelector(".reading-settings-head button").onclick=()=>toggle(false);
  // Scroll positions are persisted while browsing, and flushed before explicit return.
  window.addEventListener("pagehide",flush);apply();show(currentPanel);
  return {before,after,load,flush,show,small};
 }
 return {install,clean};
})();
