import assert from 'node:assert/strict';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';
import {resolve} from 'node:path';
import {create,towerCap} from '../src/engine.mjs';
import {CHECKPOINT_KEY,encodeCheckpoint} from '../src/checkpoint.mjs';
let server,browser,url;
before(async()=>{
 server=await preview({preview:{host:'127.0.0.1',port:0}});
 url=`http://127.0.0.1:${server.httpServer.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
});
after(async()=>{await browser?.close();await server?.close();});
const medals=JSON.stringify({'0:Normal':{medals:3,hp:20,kills:60}});
// Jardines de Cristal: twenty posts, nine defences. The published build let a
// player with supplies to spare tap a free post and get "no supplies".
const seeded=()=>{const s=create(10,false,false,null,false,null,{hero:'aguja'});s.wave=2;s.cash=3000;return encodeCheckpoint(s,{free:false,speed:1});};
const tap=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).tap();
async function open(t){
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});t.after(()=>ctx.close());
 await ctx.addInitScript(({raw,medals,key})=>{
  localStorage.setItem('bastion.audio.v1','false');localStorage.setItem('bastion.medals.v1',medals);localStorage.setItem(key,raw);
 },{raw:seeded(),medals,key:CHECKPOINT_KEY});
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));
 await p.goto(url);return p;
}
const limit=towerCap(create(10));
test('a free post at the defence limit explains the limit instead of asking for supplies',{timeout:110000},async t=>{
 const p=await open(t);
 await tap(p,'Continuar partida');
 await p.getByText(/PREPARACIÓN · 2\//).waitFor({timeout:20000});
 const cash=async()=>Number((await p.locator('.ba-money').innerText()).match(/(\d+)/)[1]);
 const startCash=await cash();
 for(let i=1;i<=limit;i++){
  await tap(p,/^Guardia ·/);await tap(p,`Puesto ${i}, vacío`);await tap(p,/^Construir ·/);
 }
 assert.equal(await p.getByRole('button',{name:/^Puesto \d+: Guardia$/}).count(),limit,'the board is at its limit');
 assert.match(await p.getByText(/DEFENSAS \d+\/\d+/i).innerText(),new RegExp(`defensas ${limit}/${limit}`,'i'));
 assert.ok(await cash()<startCash);
 const before=await cash();
 const cappedPost=p.getByRole('button',{name:new RegExp(`^Puesto ${limit+1} vacío · límite de defensas alcanzado$`)});
 await cappedPost.tap();
 await p.waitForFunction(re=>new RegExp(re).test(document.querySelector('#ba-hero-instruction')?.textContent||''),`Límite de defensas alcanzado \\(${limit}/${limit}\\)`);
 await tap(p,/^Guardia ·/);
 const build=p.getByRole('button',{name:`Límite · ${limit}/${limit}`,exact:true});
 await build.waitFor();
 assert.equal(await build.isDisabled(),true,'the button names the limit instead of the price');
 assert.equal(await p.getByRole('button',{name:/^Construir ·/}).count(),0,'it no longer offers a price it will refuse');
 await p.screenshot({path:resolve('/downloads/placement-cap-fixed.png')});
 assert.equal(await cash(),before,'no supplies were taken');
 assert.equal(await p.getByRole('button',{name:/^Puesto \d+: Guardia$/}).count(),limit,'no defence was placed');
 await tap(p,/^Tesla ·/);
 assert.equal(await p.getByRole('button',{name:`Límite · ${limit}/${limit}`,exact:true}).isDisabled(),true);
});
