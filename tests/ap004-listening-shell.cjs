const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(25000);const errors=[];p.on('pageerror',e=>{console.error('PAGE ERROR',e.message);errors.push(e.message)});
 const url=process.env.ANGELMECH_URL||'http://127.0.0.1:8769/index.html';
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.TuesdayMemory);
 const seed=await p.evaluate(()=>TuesdayMemory.fresh());
 async function load(extra,still=true){
   await p.evaluate(({seed,extra,still})=>{TuesdayMemory.save({...seed,...extra});TuesdayMemory.savePrefs({...TuesdayMemory.readPrefs(),motion:still?'still':'full',resolution:320,audioEnabled:false})},{seed,extra,still});
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('#load-game').click();await p.waitForFunction(()=>document.getElementById('world').dataset.room==='coonglove');
 }
 const base={room:'coonglove',rooms:['quay','coonglove'],cg001:{...seed.cg001,stage:'complete'},entries:['arrival','rosewater'],cgSurface:'residence',x:71.65,z:22.05,yaw:Math.PI/2,face:Math.PI/2};
 await load({...base,items:['keepsake','pinkGlass','meridianCrystal']});assert(await p.locator('#atlas-shortcut').isHidden());
 await load({...base,items:['keepsake','pinkGlass','meridianCrystal','atlasShell']},false);
 await p.waitForFunction(()=>document.getElementById('world').dataset.atlasShelf==='true');
 assert(await p.locator('#atlas-shortcut').isVisible());
 await p.screenshot({path:'/tmp/ap004-shelf.png'});
 await p.locator('#atlas-shortcut').click();
 await p.waitForFunction(()=>document.getElementById('world').dataset.atlasRead==='opening');
 await p.screenshot({path:'/tmp/ap004-hold.png'});
 const f=p.frameLocator('#atlas-frame');await f.locator('#roster').waitFor();await f.locator('#returnGame').click();await p.locator('#panel').waitFor({state:'hidden'});
 await p.waitForFunction(()=>document.getElementById('world').dataset.atlasShelf==='true');
 await p.keyboard.press('u');await f.locator('#roster').waitFor();await f.locator('#returnGame').click();await p.locator('#panel').waitFor({state:'hidden'});
 await p.locator('#inventory-btn').click();await p.getByRole('button',{name:/Atlas of Presence/}).first().click();
 await p.getByRole('button',{name:'Carry the Listening Shell'}).click();await p.locator('#panel').waitFor({state:'hidden'});await p.waitForFunction(()=>document.getElementById('world').dataset.atlasHeld==='true');
 await p.screenshot({path:'/tmp/ap004-carry.png'});
 assert.equal(await p.locator('#world').getAttribute('data-atlas-shelf'),'false');
 await p.locator('#atlas-shortcut').click();await f.locator('#roster').waitFor();await f.locator('#returnGame').click();await p.locator('#panel').waitFor({state:'hidden'});await p.waitForFunction(()=>document.getElementById('world').dataset.atlasHeld==='true');
 await p.locator('#inventory-btn').click();await p.getByRole('button',{name:/Atlas of Presence/}).first().click();await p.getByRole('button',{name:'Return shell to shelf'}).click();await p.waitForFunction(()=>document.getElementById('world').dataset.atlasShelf==='true');
 console.log('PASS locked before receipt, shelf, shortcut, opening, keyboard, portable carry, return to shelf');
 // Same initial encounter from a card at the wet threshold.
 await load({...base,cgSurface:'pool',x:81.5,z:29.71,face:-Math.PI/2,yaw:-Math.PI/2,items:['keepsake','pinkGlass','meridianCrystal']},true);
 await p.locator('#speech').waitFor({state:'visible'});
 for(let i=0;i<5;i++){await p.waitForTimeout(1600);await p.keyboard.press('Enter');}
 await p.waitForFunction(()=>document.getElementById('world').dataset.atlasHeld==='true');
 await p.screenshot({path:'/tmp/ap004-gift.png'});
 await p.waitForTimeout(1650);await p.keyboard.press('Enter');await p.locator('#speech').waitFor({state:'hidden'});assert(await p.locator('#atlas-shortcut').isVisible());assert(await p.evaluate(()=>TuesdayMemory.readCard().items.includes('atlasShell')));
 assert.deepEqual(errors,[]);console.log('PASS Moonpool receiving animation, real carried shell and saved reward');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
