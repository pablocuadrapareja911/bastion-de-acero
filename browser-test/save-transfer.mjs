import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

let destination,source,browser,destinationUrl,sourceUrl;
const screenshotDir=process.env.BASTION_SCREENSHOTS;
const baseline=process.env.BASTION_BASELINE_DIST;
const surge=new URL('./fixtures/surge-synthetic-v1.json',import.meta.url);
const mark=(medals,hp,kills)=>({medals,hp,kills});
const seed=(page,values)=>page.evaluate(values=>{
 for(const [key,value] of Object.entries(values))localStorage.setItem(`bastion.${key}.v1`,JSON.stringify(value));
},values);
const read=(page)=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('bastion.')).map(([key,raw])=>[key,JSON.parse(raw)])));
const openTransfer=(page)=>page.getByText('Trasladar progreso',{exact:true}).click();
const review=(page)=>page.getByRole('button',{name:'Revisar copia'}).click();
const paste=(page,text)=>page.getByRole('textbox',{name:'Pega aquí el código'}).fill(text);
const apply=(page)=>page.getByRole('button',{name:'Importar progreso'}).click();
const exportCode=async(page)=>{
 await page.getByRole('button',{name:'Preparar código'}).click();
 return page.getByRole('textbox',{name:'Código de progreso'}).inputValue();
};
const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true};

before(async()=>{
 destination=await preview({preview:{host:'127.0.0.1',port:0}});
 destinationUrl=`http://127.0.0.1:${destination.httpServer.address().port}/`;
 if(baseline){
  source=await preview({build:{outDir:baseline},preview:{host:'127.0.0.1',port:0}});
  sourceUrl=`http://127.0.0.1:${source.httpServer.address().port}/`;
  assert.notEqual(destinationUrl,sourceUrl);
 }
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 if(screenshotDir)await mkdir(screenshotDir,{recursive:true});
});
after(async()=>{await browser?.close();await source?.close();await destination?.close();});
async function browserPage(t, options=mobile,init){
 const context=await browser.newContext(options);
 t.after(()=>context.close());
 if(init)await context.addInitScript(init);
 await context.route('**/*',route=>{
  const origin=new URL(route.request().url()).origin;
  if([destinationUrl,sourceUrl].filter(Boolean).some(url=>new URL(url).origin===origin))return route.continue();
  return route.abort();
 });
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('requestfailed',request=>errors.push(request.url()));
 t.after(()=>assert.deepEqual(errors,[]));
 return {page,context};
}
async function capture(page,name,anchor){
 if(!screenshotDir)return;
 await page.locator(anchor).evaluate(el=>el.scrollIntoView({block:'center'}));
 await page.screenshot({path:resolve(screenshotDir,name),animations:'disabled'});
}

test('mobile: export from the prior build and merge across distinct origins without overwriting better progress',{skip:!baseline&&'Set BASTION_BASELINE_DIST to a built 0a979f9 checkout',timeout:30_000},async t=>{
 const {page,context}=await browserPage(t);
 await page.goto(sourceUrl);
 await seed(page,{hero:'brujula',audio:false,medals:{'0:Normal':mark(2,16,46),'1:Normal':mark(1,5,36)},relevo:{leaks:1,hp:5},achievements:['first','hero'],upgrades:['t1','t2']});
 await page.reload();
 await openTransfer(page);
 const code=await exportCode(page);
 assert.equal(JSON.parse(code).version,1);
 const sourceBefore=await read(page);
 const target=await context.newPage();
 const targetErrors=[];
 target.on('pageerror',error=>targetErrors.push(error.message));
 target.on('requestfailed',request=>targetErrors.push(request.url()));
 t.after(()=>assert.deepEqual(targetErrors,[]));
 await target.goto(destinationUrl);
 assert.deepEqual(await read(target),{});
 await seed(target,{hero:'remache',audio:true,medals:{'0:Normal':mark(3,10,40)},relevo:{leaks:2,hp:6},achievements:['first','perfect'],upgrades:['b1']});
 await target.reload();
 const prior=await read(target);
 await openTransfer(target);
 await target.getByRole('button',{name:'Pegar código'}).click();
 await paste(target,code);
 await review(target);
 assert.deepEqual(await read(target),prior,'review makes no writes');
 await target.getByRole('button',{name:'Cancelar'}).click();
 assert.deepEqual(await read(target),prior,'cancel makes no writes');
 await review(target);
 await target.getByText('Marcas de misión nuevas o mejores: 1',{exact:true}).waitFor();
 assert.equal(await target.evaluate(()=>document.documentElement.scrollWidth),390);
 await capture(target,'bastion-importar-revision.png','.ba-transfer-review');
 await apply(target);
 await target.getByText('Progreso importado y guardado en este navegador.',{exact:true}).waitFor();
 await capture(target,'bastion-importar-guardado.png','.ba-transfer');
 await target.reload();
 await target.getByRole('button',{name:/SIGUIENTE MISIÓN.*Oasis Bronce/i}).waitFor();
 const after=await read(target);
 assert.deepEqual(after['bastion.medals.v1'],{'0:Normal':mark(3,10,40),'1:Normal':mark(1,5,36)});
 assert.deepEqual(after['bastion.relevo.v1'],{leaks:1,hp:5});
 assert.deepEqual(after['bastion.achievements.v1'],['first','perfect','hero']);
 assert.deepEqual(after['bastion.upgrades.v1'],['b1','t1','t2']);
 assert.equal(after['bastion.hero.v1'],'remache');
 assert.equal(after['bastion.audio.v1'],true);
 assert.deepEqual(await read(page),sourceBefore);
});

test('desktop: actual synthetic Surge JSON imports via file picker, with opt-in preferences; invalid input does not change storage',{timeout:22_000},async t=>{
 const {page}=await browserPage(t,{viewport:{width:1100,height:900}});
 await page.goto(destinationUrl);
 await openTransfer(page);
 await page.getByRole('button',{name:'Pegar código'}).click();
 await paste(page,'{invalid json');
 await review(page);
 await page.getByRole('alert').filter({hasText:'no contiene una copia válida'}).waitFor();
 assert.deepEqual(await read(page),{});
 await capture(page,'bastion-importar-error.png','.ba-transfer');
 const input=page.locator('input[type="file"]');
 await input.setInputFiles({name:'grande.json',mimeType:'application/json',buffer:Buffer.alloc(16385)});
 await page.getByRole('alert').filter({hasText:'demasiado grande'}).waitFor();
 assert.deepEqual(await read(page),{});
 const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.getByRole('button',{name:'Elegir copia'}).click()]);
 await chooser.setFiles(await readFile(surge).then(buffer=>({name:'bastion-progreso.json',mimeType:'application/json',buffer})));
 const preferences=page.getByRole('checkbox',{name:/Usar también el héroe/});
 assert.equal(await preferences.isChecked(),false);
 await preferences.check();
 await apply(page);
 await page.getByText('Progreso importado y guardado en este navegador.',{exact:true}).waitFor();
 await page.reload();
 await page.getByRole('button',{name:'Activar sonido',exact:true}).waitFor();
 await page.getByRole('button',{name:/Héroes Brújula/}).waitFor();
 await openTransfer(page);
 assert.deepEqual(JSON.parse(await exportCode(page)).data,JSON.parse(await readFile(surge,'utf8')).data);
});

test('a storage failure halfway through import keeps earlier keys unchanged after reload',{timeout:20_000},async t=>{
 const {page}=await browserPage(t,mobile,()=>{
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,raw){
   if(key==='bastion.relevo.v1')throw new DOMException('Test quota','QuotaExceededError');
   write.call(this,key,raw);
  };
 });
 await page.goto(destinationUrl);
 await seed(page,{medals:{'0:Normal':mark(1,3,23)}});
 await page.reload();
 const before=await read(page);
 await openTransfer(page);
 await page.getByRole('button',{name:'Pegar código'}).click();
 await paste(page,await readFile(surge,'utf8'));
 await review(page);
 await apply(page);
 await page.getByRole('alert').filter({hasText:'No se pudo guardar la copia'}).waitFor();
 assert.deepEqual(await read(page),before);
 await page.reload();
 assert.deepEqual(await read(page),before);
});
