import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

let server,serverUrl,browser;
const screenshotDir=process.env.BASTION_SCREENSHOTS;
const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true};

before(async()=>{
 server=await preview({preview:{host:'127.0.0.1',port:0}});
 serverUrl=`http://127.0.0.1:${server.httpServer.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 if(screenshotDir)await mkdir(screenshotDir,{recursive:true});
});
after(async()=>{await browser?.close();await server?.close();});

async function openPage(t,init){
 const context=await browser.newContext({...mobile});
 t.after(()=>context.close());
 if(init)await context.addInitScript(init);
 await context.route('**/*',route=>{
  if(new URL(route.request().url()).origin===new URL(serverUrl).origin)return route.continue();
  return route.abort();
 });
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('requestfailed',request=>errors.push(request.url()));
 t.after(()=>assert.deepEqual(errors,[]));
 await page.goto(serverUrl);
 return page;
}

test('mobile: la guía del traslado nombra «Guardar copia» sin compartir archivos',{timeout:30_000},async t=>{
 const page=await openPage(t);
 await page.getByText('Trasladar progreso',{exact:true}).click();
 const steps=await page.locator('.ba-transfer-steps').innerText();
 assert.ok(steps.includes('En el dispositivo que tiene tu progreso'),steps);
 assert.ok(steps.includes('«Guardar copia»'),steps);
 assert.ok(steps.includes('«Elegir copia»'),steps);
 if(screenshotDir){
  await page.locator('.ba-transfer').evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.screenshot({path:resolve(screenshotDir,'guia-traslado-guardar.png'),animations:'disabled'});
 }
});

test('mobile: la guía nombra «Compartir copia» cuando el navegador comparte archivos',{timeout:30_000},async t=>{
 const page=await openPage(t,()=>{
  Object.defineProperty(navigator,'canShare',{value:()=>true});
 });
 await page.getByText('Trasladar progreso',{exact:true}).click();
 const steps=await page.locator('.ba-transfer-steps').innerText();
 assert.ok(steps.includes('«Compartir copia»'),steps);
 if(screenshotDir){
  await page.locator('.ba-transfer').evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.screenshot({path:resolve(screenshotDir,'guia-traslado-compartir.png'),animations:'disabled'});
 }
});
