import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

let first,second,browser,firstUrl,secondUrl;
const screenshotDir=process.env.BASTION_SCREENSHOTS;
const mark=(medals,hp,kills)=>({medals,hp,kills});
const seed=(page,values)=>page.evaluate(values=>{
 for(const [key,value] of Object.entries(values))localStorage.setItem(`bastion.${key}.v1`,JSON.stringify(value));
},values);
const read=(page)=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('bastion.')).map(([key,raw])=>[key,JSON.parse(raw)])));
const openTransfer=(page)=>page.getByText('Trasladar progreso',{exact:true}).click();
const exportCode=async(page)=>{
 await page.getByRole('button',{name:'Preparar código'}).click();
 return page.getByRole('textbox',{name:'Código de progreso'}).inputValue();
};
const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true};

before(async()=>{
 first=await preview({preview:{host:'127.0.0.1',port:0}});
 firstUrl=`http://127.0.0.1:${first.httpServer.address().port}/`;
 second=await preview({preview:{host:'127.0.0.1',port:0}});
 secondUrl=`http://127.0.0.1:${second.httpServer.address().port}/`;
 assert.notEqual(new URL(firstUrl).origin,new URL(secondUrl).origin);
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 if(screenshotDir)await mkdir(screenshotDir,{recursive:true});
});
after(async()=>{await browser?.close();await first?.close();await second?.close();});
async function browserPage(t,url,init){
 const context=await browser.newContext({...mobile,acceptDownloads:true});
 t.after(()=>context.close());
 if(init)await context.addInitScript(init);
 await context.route('**/*',route=>{
  const origin=new URL(route.request().url()).origin;
  if([firstUrl,secondUrl].some(u=>new URL(u).origin===origin))return route.continue();
  return route.abort();
 });
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('requestfailed',request=>errors.push(request.url()));
 t.after(()=>assert.deepEqual(errors,[]));
 await page.goto(url);
 return {page,context};
}

test('mobile: Guardar copia downloads a v1 file that imports on a distinct origin',{timeout:30_000},async t=>{
 const {page}=await browserPage(t,firstUrl);
 await seed(page,{hero:'brujula',audio:true,medals:{'0:Normal':mark(3,12,40),'1:Normal':mark(1,5,36)},relevo:{leaks:1,hp:5},achievements:['first','hero'],upgrades:['t1','t2']});
 await page.reload();
 await openTransfer(page);
 const code=await exportCode(page);
 const [download]=await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button',{name:'Guardar copia'}).click(),
 ]);
 assert.equal(download.suggestedFilename(),'bastion-progreso.json');
 const path=await download.path();
 const text=await readFile(path,'utf8');
 assert.equal(text,code);
 assert.equal(JSON.parse(text).version,1);
 await assert.doesNotReject(()=>page.getByText('Copia guardada. La encontrarás en las descargas de este navegador.').waitFor());

 const target=await (await browser.newContext({...mobile,acceptDownloads:true})).newPage();
 t.after(()=>target.context().close());
 const targetErrors=[];
 target.on('pageerror',error=>targetErrors.push(error.message));
 target.on('requestfailed',request=>targetErrors.push(request.url()));
 t.after(()=>assert.deepEqual(targetErrors,[]));
 await target.goto(secondUrl);
 await seed(target,{hero:'remache',audio:false,medals:{'0:Normal':mark(1,9,20)},relevo:null,achievements:['first'],upgrades:[]});
 await target.reload();
 await openTransfer(target);
 await target.getByRole('button',{name:'Elegir copia'}).click();
 await target.locator('input[type=file]').setInputFiles(path);
 await target.getByRole('button',{name:'Importar progreso'}).click();
 await target.getByText('Progreso importado y guardado en este navegador.').waitFor();
 await target.reload();
 const stored=await read(target);
 assert.equal(stored['bastion.medals.v1']['0:Normal'].medals,3);
 assert.equal(stored['bastion.medals.v1']['1:Normal'].medals,1);
 assert.deepEqual(stored['bastion.relevo.v1'],{leaks:1,hp:5});
 for(const id of ['first','hero'])assert.ok(stored['bastion.achievements.v1'].includes(id),`missing ${id}`);
 assert.equal(stored['bastion.hero.v1'],'remache');
 if(screenshotDir){
  await target.locator('.ba-transfer').evaluate(el=>el.scrollIntoView({block:'center'}));
  await target.screenshot({path:resolve(screenshotDir,'guardar-copia-importado.png'),animations:'disabled'});
 }
});

test('mobile: share-capable browsers offer Compartir copia with the v1 file',{timeout:30_000},async t=>{
 const {page}=await browserPage(t,firstUrl,()=>{
  Object.defineProperty(navigator,'canShare',{value:()=>true});
  Object.defineProperty(navigator,'share',{value:async data=>{window.__shared=data;}});
 });
 await seed(page,{hero:'brujula',audio:false,medals:{'0:Normal':mark(2,16,46)},relevo:null,achievements:['first'],upgrades:['t1']});
 await page.reload();
 await openTransfer(page);
 const code=await exportCode(page);
 await page.getByRole('button',{name:'Compartir copia'}).click();
 await page.getByText('Copia compartida.').waitFor();
 const shared=await page.evaluate(async()=>({name:window.__shared.files[0].name,text:await window.__shared.files[0].text()}));
 assert.equal(shared.name,'bastion-progreso.json');
 assert.equal(shared.text,code);
});

test('mobile: dismissing the share sheet keeps the export untouched',{timeout:30_000},async t=>{
 const {page}=await browserPage(t,firstUrl,()=>{
  Object.defineProperty(navigator,'canShare',{value:()=>true});
  Object.defineProperty(navigator,'share',{value:async()=>{throw new DOMException('cancelled','AbortError');}});
 });
 await seed(page,{hero:'brujula',audio:false,medals:{'0:Normal':mark(2,16,46)},relevo:null,achievements:['first'],upgrades:['t1']});
 await page.reload();
 await openTransfer(page);
 const code=await exportCode(page);
 await page.getByRole('button',{name:'Compartir copia'}).click();
 await page.waitForTimeout(300);
 assert.equal(await page.getByRole('textbox',{name:'Código de progreso'}).inputValue(),code);
 assert.equal(await page.locator('.ba-transfer p[role="status"]').count(),0);
 assert.equal(await page.locator('.ba-transfer p[role="alert"]').count(),0);
});
