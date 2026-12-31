/* Atlas gating, card persistence and actual model software-render smoke. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict'),{createCanvas,Image}=require('@napi-rs/canvas');
global.window=global;global.Image=Image;global.location={search:''};
let saved={};global.localStorage={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
global.document={createElement:n=>{const c=createCanvas(320,320);const get=c.getContext.bind(c);c.getContext=(key,...a)=>key==='2d'?get(key,...a):null;return c;}};
const root=path.join(__dirname,'..');
for(const f of ['data/disc.js','data/claw-plushies.js','expansion.js','engine.js','models.js','jelly.js','memory.js','keeper.js','atlas-portraits.js'])vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'),{filename:f});
const source=fs.readFileSync(path.join(root,'interface.js'),'utf8');
const fn=vm.runInThisContext('('+source.match(/function atlasProgress\(s\)\{[^\n]*\n[^\n]*\n\s*\}/)[0]+')');
let s=TuesdayMemory.fresh();assert.deepEqual(fn(s),{jelly:false,argent:false,win:false,signal:false,signalName:false});
s.cg001.stage='sighted';s.keeperHintHeard=true;s.signalIntroduced=true;s.items.push('plushDizzi');s.firstPlushId='plushDizzi';
assert.deepEqual(fn(s),{jelly:true,argent:true,win:false,signal:true,signalName:false});
s.argentNameRevealed=true;s.atlasNotes={argent:'Remember this win.',unknown:'drop',signal:'x'.repeat(2000)};TuesdayMemory.save(s);s=TuesdayMemory.readCard();
assert.equal(fn(s).win,true);assert.equal(fn(s).signalName,false);assert.equal(s.atlasNotes.argent,'Remember this win.');assert.equal(s.atlasNotes.signal.length,1600);assert(!('unknown'in s.atlasNotes));
s.nulloNameRevealed=true;assert.equal(fn(s).signalName,true);
const cc=createCanvas(900,300),cx=cc.getContext('2d');
for(const [i,id] of ['jelly','argent','signal'].entries()){
 assert(AtlasPortraits.draw(cx,id,150+300*i,150,1,1,false,true),'actual mesh '+id);
 assert(AtlasPortraits.draw(cx,id,150+300*i,150,1,1.2,true,true),'animated mesh '+id);
 const p=cx.getImageData(i*300,0,300,300).data;let n=0;for(let j=3;j<p.length;j+=4)if(p[j]>30)n++;
 assert(n>600,'nonblank '+id+' '+n);
}
if(process.argv[2])fs.writeFileSync(process.argv[2],cc.toBuffer('image/png'));
const html=fs.readFileSync(path.join(root,'atlas.html'),'utf8');assert(!html.includes('Prototype discovery controls'));assert(html.includes("send('angel-atlas-ready')"));assert(html.includes('spread=size*(.62+1.12*pulse)'));
const script=html.match(/<script>\n'use strict';([\s\S]*?)<\/script>/)[1];new vm.Script(script);
console.log('PASS discovery/name independence, notes migration, all three actual game meshes, archive script and bloom');
