import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';
import {encodeSave} from '../src/save-transfer.mjs';

let destination,browser,destinationUrl;
const screenshotDir=process.env.BASTION_SCREENSHOTS;
const surge=new URL('./fixtures/surge-synthetic-v1.json',import.meta.url);
const mark=(medals,hp,kills)=>({medals,hp,kills});
const seed=(page,values)=>page.evaluate(values=>{
 for(const [key,value] of Object.entries(values))localStorage.setItem(`bastion.${key}.v1`,JSON.stringify(value));
},values);
const read=(page)=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('bastion.')).map(([key,raw])=>[key,JSON.parse(raw)])));
const openTransfer=(page)=>page.getByText('Trasladar progreso',{exact:true}).click();
const review=(page)=>page.getByRole('button',{name:'Revisar copia'}).click();
const paste=async(page,text)=>{await page.getByRole('button',{name:'Pegar código'}).click();await page.getByRole('textbox',{name:'Pega aquí el código'}).fill(text);await review(page);};
const apply=(page)=>page.getByRole('button',{name:'Importar progreso'}).click();
const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true};

before(async()=>{
 destination=await preview({preview:{host:'127.0.0.1',port:0}});
 destinationUrl=`http://127.0.0.1:${destination.httpServer.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 if(screenshotDir)await mkdir(screenshotDir,{recursive:true});
});
after(async()=>{await browser?.close();await destination?.close();});
async function browserPage(t,options=mobile){
 const context=await browser.newContext(options);
 t.after(()=>context.close());
 await context.route('**/*',route=>{
  if(new URL(route.request().url()).origin===new URL(destinationUrl).origin)return route.continue();
  return route.abort();
 });
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('requestfailed',request=>errors.push(request.url()));
 t.after(()=>assert.deepEqual(errors,[]));
 return {page};
}
async function capture(page,name,anchor){
 if(!screenshotDir)return;
 await page.locator(anchor).evaluate(el=>el.scrollIntoView({block:'center'}));
 await page.screenshot({path:resolve(screenshotDir,name),animations:'disabled'});
}

test('mobile: importing the same code twice adds nothing and leaves storage byte-identical, even with preferences',{timeout:30_000},async t=>{
 const {page}=await browserPage(t);
 const incoming=encodeSave({hero:'brujula',sound:false,records:{'0:Normal':mark(1,5,10),'1:Normal':mark(2,16,50)},relay:{leaks:1,hp:4},awards:['first','hero'],upgrades:['s1','s2']});
 await page.goto(destinationUrl);
 await seed(page,{hero:'aguja',audio:true,medals:{'0:Normal':mark(2,14,30)},relevo:{leaks:2,hp:6},achievements:['first'],upgrades:['s1']});
 await page.reload();
 await openTransfer(page);
 await paste(page,incoming);
 await apply(page);
 await page.getByText('Progreso importado y guardado en este navegador.',{exact:true}).waitFor();
 const afterFirst=await read(page);
 assert.deepEqual(afterFirst['bastion.medals.v1'],{'0:Normal':mark(2,14,30),'1:Normal':mark(2,16,50)});
 assert.deepEqual(afterFirst['bastion.achievements.v1'],['first','hero']);
 assert.deepEqual(afterFirst['bastion.upgrades.v1'],['s1','s2']);
 assert.deepEqual(afterFirst['bastion.relevo.v1'],{leaks:1,hp:4});
 assert.equal(afterFirst['bastion.hero.v1'],'aguja');
 assert.equal(afterFirst['bastion.audio.v1'],true);

 // Second review of the same copy: nothing left to add, so the import stays disabled.
 await paste(page,incoming);
 await page.getByText('La copia no añade progreso con estas opciones.',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Importar progreso'}).isDisabled(),true);
 assert.deepEqual(await read(page),afterFirst,'second review makes no writes');

 // Opting into preferences once applies hero and sound, and no field is duplicated.
 const preferences=page.getByRole('checkbox',{name:/Usar también el héroe/});
 await preferences.check();
 await apply(page);
 await page.getByText('Progreso importado y guardado en este navegador.',{exact:true}).waitFor();
 const afterSecond=await read(page);
 assert.equal(afterSecond['bastion.hero.v1'],'brujula');
 assert.equal(afterSecond['bastion.audio.v1'],false);
 assert.deepEqual(afterSecond['bastion.achievements.v1'],['first','hero']);
 assert.deepEqual(afterSecond['bastion.upgrades.v1'],['s1','s2']);

 // Third review with the same preferences: the copy has converged and offers nothing.
 await paste(page,incoming);
 await page.getByRole('checkbox',{name:/Usar también el héroe/}).check();
 await page.getByText('La copia no añade progreso con estas opciones.',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Importar progreso'}).isDisabled(),true);
 await capture(page,'bastion-repetir-sin-cambios.png','.ba-transfer-review');
 assert.deepEqual(await read(page),afterSecond,'third review makes no writes');
 await page.reload();
 assert.deepEqual(await read(page),afterSecond,'progress is unchanged after reload');
});

test('mobile: merging two used saves without points for combined upgrades keeps existing upgrades, and repeating that copy adds nothing',{timeout:30_000},async t=>{
 const {page}=await browserPage(t);
 const incoming=encodeSave({hero:'aguja',sound:true,records:{'0:Normal':mark(3,18,60)},relay:{leaks:2,hp:6},awards:[],upgrades:['t1','t2','b1']});
 await page.goto(destinationUrl);
 await seed(page,{medals:{'0:Normal':mark(2,16,42)},relevo:{leaks:1,hp:6},achievements:[],upgrades:['s1','s2','p1']});
 await page.reload();
 await openTransfer(page);
 await paste(page,incoming);
 await page.getByText('No hay puntos para combinar las mejoras. Se conservarán las de este navegador y no se añadirán las de la copia.',{exact:true}).waitFor();
 await capture(page,'bastion-fusion-sin-puntos.png','.ba-transfer-review');
 await apply(page);
 await page.getByText('Progreso importado. Tus mejoras anteriores siguen intactas; no se añadieron las mejoras de la copia que faltaban.',{exact:true}).waitFor();
 const afterFirst=await read(page);
 assert.deepEqual(afterFirst['bastion.medals.v1'],{'0:Normal':mark(3,18,60)});
 assert.deepEqual(afterFirst['bastion.upgrades.v1'],['s1','s2','p1']);
 assert.deepEqual(afterFirst['bastion.relevo.v1'],{leaks:1,hp:6});
 await page.reload();
 assert.deepEqual(await read(page),afterFirst);

 // Repeating the same copy: the merge has converged and offers nothing.
 await openTransfer(page);
 await paste(page,incoming);
 await page.getByText('La copia no añade progreso con estas opciones.',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Importar progreso'}).isDisabled(),true);
 assert.deepEqual(await read(page),afterFirst);
});

test('desktop: choosing the same file twice changes nothing the second time',{timeout:22_000},async t=>{
 const {page}=await browserPage(t,{viewport:{width:1100,height:900}});
 const buffer=await readFile(surge);
 await page.goto(destinationUrl);
 await openTransfer(page);
 const choose=async()=>{
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.getByRole('button',{name:'Elegir copia'}).click()]);
  await chooser.setFiles({name:'bastion-progreso.json',mimeType:'application/json',buffer});
 };
 await choose();
 await apply(page);
 await page.getByText('Progreso importado y guardado en este navegador.',{exact:true}).waitFor();
 const afterFirst=await read(page);
 assert.ok(afterFirst['bastion.medals.v1']);
 await choose();
 await page.getByText('La copia no añade progreso con estas opciones.',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Importar progreso'}).isDisabled(),true);
 assert.deepEqual(await read(page),afterFirst,'second file import makes no writes');
 await page.reload();
 assert.deepEqual(await read(page),afterFirst);
});
