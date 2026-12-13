import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

test('móvil: el modo lento da más tiempo para reaccionar y no cambia la oleada', {timeout:300000},async t=>{
 const local=process.env.BASTION_PACE_URL?null:await preview({preview:{host:'127.0.0.1',port:0}});
 if(local)t.after(()=>local.close());
 const url=process.env.BASTION_PACE_URL??`http://127.0.0.1:${local.httpServer.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 t.after(()=>browser.close());
 const context=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 t.after(()=>context.close());
 const page=await context.newPage();page.setDefaultTimeout(6500);
 const errors=[]; page.on('pageerror',error=>errors.push(error.message));
 await context.addInitScript(()=>localStorage.setItem('bastion.audio.v1','false'));
 const pace=page.getByRole('button',{name:/Cambiar velocidad de combate/});
 const launch=page.getByRole('button',{name:'Empezar oleada'});
 const cue=()=>Number(document.querySelector('canvas.ba-world')?.dataset.cue??0)>0;
 async function begin(){
  await page.goto(url);await page.getByRole('button',{name:/01 Puente Verde/}).tap();
  await page.locator('#ba-variant-Normal button').tap();await page.getByRole('button',{name:'Saltar la historia'}).tap();
  await page.getByRole('button',{name:/^Cuartel ·/}).tap();await page.getByRole('button',{name:'Puesto 4, vacío',exact:true}).tap();
  await page.getByRole('button',{name:/^Construir ·/}).tap();
  await page.getByRole('button',{name:'Puesto 4: Cuartel',exact:true}).waitFor();
  assert.equal(await pace.innerText(),'×1');
 }
 await begin();await pace.tap();assert.equal(await pace.innerText(),'×1,5');await pace.tap();assert.equal(await pace.innerText(),'×2');await pace.tap();
 assert.match(await pace.innerText(),/×0,5\s+Lento/);
 const box=await pace.boundingBox();assert.ok(box.width>=44&&box.height>=44);assert.ok(box.x>=0&&box.x+box.width<=390&&box.y+box.height<=844);
 await launch.tap();const slowStart=Date.now();await page.waitForFunction(cue,null,{timeout:57000});const slow=Date.now()-slowStart;
 if(process.env.BASTION_PACE_SCREENSHOT)await page.screenshot({path:process.env.BASTION_PACE_SCREENSHOT});
 // HUD and deployment regressions: the normal control remains one tap away and
 // neither the slow setting nor the in-progress run is written to storage.
 assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/pace|speed/i.test(k)).length),0);
 await pace.tap();assert.equal(await pace.innerText(),'×1');
 await begin();await launch.tap();const normalStart=Date.now();await page.waitForFunction(cue,null,{timeout:30000});const normal=Date.now()-normalStart;
 assert.ok(slow>normal*1.65&&slow<normal*2.45,`first contact: ×0.5 ${slow}ms, ×1 ${normal}ms`);
 t.diagnostic(`first contact: ×0.5 ${slow}ms, ×1 ${normal}ms`);
 await pace.tap();await pace.tap();await page.getByText(/PREPARACIÓN · 2\//).waitFor({timeout:30000});
 assert.deepEqual(errors,[]);
});
