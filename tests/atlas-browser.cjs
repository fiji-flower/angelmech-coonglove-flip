const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const page=await b.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});page.on('console',m=>{if(m.text().includes('Atlas portrait renderer unavailable'))errors.push(m.text())});
 const url=process.env.ANGELMECH_URL||'http://127.0.0.1:8769/index.html';
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.TuesdayMemory);
 const seed=await page.evaluate(()=>TuesdayMemory.fresh());
 async function load(s){
   await page.evaluate(s=>{TuesdayMemory.save(s);TuesdayMemory.savePrefs({...TuesdayMemory.readPrefs(),motion:'still',resolution:320,audioEnabled:false})},s);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#load-game').click();
   await page.locator('#journal-btn').click();await page.getByRole('button',{name:'Open Atlas of Presence'}).click();
   const f=page.frameLocator('#atlas-frame');await f.locator('#roster').waitFor();return f;
 }
 let f=await load(seed);await f.locator('#count').waitFor();assert.equal(await f.locator('#count').innerText(),'0 / 3');assert.equal(await f.locator('#name').getAttribute('aria-label'),'Unrecorded');await f.locator('#returnGame').click();await page.locator('#panel').waitFor({state:'hidden'});
 console.log('PASS blank archive and return to journal');
 const s={...seed,room:'shop',x:2.46,z:-.25,entries:['arrival','gesture'],keeperHintHeard:true,signalIntroduced:true,cg001:{...seed.cg001,stage:'sighted'}};
 f=await load(s);await f.locator('#roster button').nth(2).waitFor();assert.equal(await f.locator('#count').innerText(),'3 / 3');assert(!(await f.locator('#roster').innerText()).includes('ARGENT'));await f.locator('[data-id=argent]').click();assert.equal(await f.locator('#name').getAttribute('aria-label'),'Little ghost');
 await f.locator('[data-tab=notes]').click();await f.locator('#memo').fill('A little note from Fiji.');await f.locator('#returnGame').click();await page.locator('#panel').waitFor({state:'hidden'});await page.waitForTimeout(400);let saved=await page.evaluate(()=>TuesdayMemory.readCard());assert.equal(saved.atlasNotes.argent,'A little note from Fiji.');
 console.log('PASS encounter gates, note persistence');
 saved.items.push('plushDizzi');saved.firstPlushId='plushDizzi';saved.argentNameRevealed=true;
 f=await load(saved);await f.locator('[data-id=argent]').click();assert.equal(await f.locator('#name').getAttribute('aria-label'),'Argent');await f.locator('[data-id=signal]').click();assert.equal(await f.locator('#name').getAttribute('aria-label'),'Signal ghost');
 await f.locator('[data-id=jelly]').click();await f.locator('#expression').click();await page.waitForTimeout(400);
 await f.locator('[data-id=argent]').click();await f.locator('[data-tab=notes]').click();assert.equal(await f.locator('#memo').inputValue(),'A little note from Fiji.');
 await f.locator('[data-tab=observed]').click();await page.screenshot({path:'/tmp/atlas-game.png'});await f.locator('#returnGame').click();
 assert.deepEqual(errors,[]);console.log('PASS independent Argent reveal, notes reload, real model rendering');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
