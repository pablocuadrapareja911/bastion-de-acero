import assert from 'node:assert/strict';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';
import {resolve} from 'node:path';
import {create} from '../src/engine.mjs';
import {CHECKPOINT_KEY,encodeCheckpoint} from '../src/checkpoint.mjs';
let server,browser,url;
before(async()=>{
 server=await preview({preview:{host:'127.0.0.1',port:0}});
 url=`http://127.0.0.1:${server.httpServer.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
});
after(async()=>{await browser?.close();await server?.close();});
const medals=JSON.stringify({'0:Normal':{medals:2,hp:11,kills:44}});
const upgrades=JSON.stringify(['t1']);
const seeded=()=>{const s=create(0,false,false,null,false,['t1'],{hero:'aguja'});s.wave=2;return encodeCheckpoint(s,{free:false,speed:1});};
async function open(t,{raw=null,short=false}={}){
 const ctx=await browser.newContext({viewport:short?{width:640,height:360}:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});t.after(()=>ctx.close());
 await ctx.addInitScript(({raw,medals,upgrades,key})=>{
  localStorage.setItem('bastion.audio.v1','false');localStorage.setItem('bastion.medals.v1',medals);localStorage.setItem('bastion.upgrades.v1',upgrades);
  if(raw!==null&&!sessionStorage.initialized)localStorage.setItem(key,raw);
  sessionStorage.initialized='1';
 },{raw,medals,upgrades,key:CHECKPOINT_KEY});
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));await p.goto(url);return p;
}
const tap=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).tap();
const checkpoint=p=>p.evaluate(key=>localStorage.getItem(key),CHECKPOINT_KEY);
const permanent=p=>p.evaluate(()=>[localStorage.getItem('bastion.medals.v1'),localStorage.getItem('bastion.upgrades.v1')]);
const shot=async(p,name)=>{if(process.env.BASTION_SCREENSHOTS)await p.screenshot({path:resolve(process.env.BASTION_SCREENSHOTS,name)});};
async function start(p){
 await tap(p,/01 Puente Verde/);await p.locator('#ba-variant-Normal button').tap();await tap(p,'Saltar la historia');
 await tap(p,/^Cuartel ·/);await tap(p,'Puesto 4, vacío');await tap(p,/^Construir ·/);
 await tap(p,/^Guardia ·/);await tap(p,'Puesto 5, vacío');await tap(p,/^Construir ·/);
 await tap(p,/Cambiar velocidad de combate/);await tap(p,/Cambiar velocidad de combate/);
 await tap(p,'Empezar oleada');
}

test('mobile touch: save after a real wave, reload, continue with a pending reward, keep medals and upgrades separate',{timeout:65000},async t=>{
 const p=await open(t);await start(p);
 await tap(p,'Pausar');assert.equal(await p.getByRole('button',{name:'Guardar y salir'}).count(),0);await p.getByText(/No se puede guardar durante el combate/).waitFor();await p.getByText(/No se puede guardar durante el combate/).waitFor();await tap(p,'Reanudar');
 await p.getByText(/PREPARACIÓN · 2\/12/).waitFor({timeout:47000});await tap(p,'Pausar');await tap(p,'Guardar y salir');
 await p.getByRole('button',{name:'Continuar partida'}).waitFor();const raw=await checkpoint(p);assert(raw);assert.deepEqual(await permanent(p),[medals,upgrades]);await shot(p,'checkpoint-cover.png');
 await p.reload();await tap(p,'Continuar partida');await p.getByText(/PREPARACIÓN · 2\/12/).waitFor();
 assert.equal(await p.getByRole('button',{name:'Puesto 4: Cuartel',exact:true}).count(),1);
 assert.equal(await p.getByRole('button',{name:'Puesto 5: Guardia',exact:true}).count(),1);
 assert.equal(await p.getByRole('button',{name:/actual ×2/}).count(),1);await p.getByRole('button',{name:'Refuerzo',exact:true}).waitFor();await shot(p,'checkpoint-resumed.png');
 await tap(p,'Pausar');await tap(p,'Volver a la ficha');assert.match(await p.getByRole('dialog',{name:'¿Salir de la misión?'}).innerText(),/último guardado/);
 await tap(p,'Salir sin guardar cambios');await p.getByRole('button',{name:'Continuar partida'}).waitFor();assert.equal(await checkpoint(p),raw);assert.deepEqual(await permanent(p),[medals,upgrades]);
});

test('invalid data gives a safely focused delete confirmation and cannot affect permanent progress',{timeout:20000},async t=>{
 const p=await open(t,{raw:'{bad',short:true});await p.getByText(/No se puede leer la partida/).waitFor();
 assert.equal(await p.getByRole('button',{name:'Continuar partida'}).count(),0);await tap(p,'Borrar guardado');
 const safe=p.getByRole('button',{name:'Conservar guardado'});await safe.waitFor();assert.equal(await safe.evaluate(e=>document.activeElement===e),true);
 const box=await p.getByRole('dialog').locator('.ba-modal').boundingBox();assert(box.y>=0&&box.y+box.height<=360);
 await p.keyboard.press('Escape');assert.equal(await checkpoint(p),'{bad');
 assert.equal(await p.getByRole('button',{name:'Borrar guardado'}).evaluate(e=>document.activeElement===e),true);
 await tap(p,'Borrar guardado');await tap(p,'Borrar la partida guardada');assert.equal(await checkpoint(p),null);assert.deepEqual(await permanent(p),[medals,upgrades]);
});

test('storage denied: safe resume is still available and original checkpoint survives',{timeout:25000},async t=>{
 const raw=seeded();assert(raw);const p=await open(t,{raw});await tap(p,'Continuar partida');
 await p.evaluate(key=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('full','QuotaExceededError');return set.call(this,k,v);};},CHECKPOINT_KEY);
 await tap(p,'Pausar');await tap(p,'Guardar y salir');await p.getByText(/No se pudo guardar. La partida sigue en pausa/).waitFor();
 assert.equal(await checkpoint(p),raw);await tap(p,'Reanudar');await p.getByText(/PREPARACIÓN · 2\/12/).waitFor();
});


test('replacement requires confirmation, and rejects a slot changed in the meantime',{timeout:25000},async t=>{
 const original=seeded();const p=await open(t,{raw:original});await tap(p,'Continuar partida');
 const replaceRaw=wave=>{const x=JSON.parse(original);x.run.wave=wave;return JSON.stringify(x);};
 const modify=raw=>p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[CHECKPOINT_KEY,raw]);
 await modify(replaceRaw(3));await tap(p,'Pausar');await tap(p,'Guardar y salir');
 let dialog=p.getByRole('dialog',{name:'¿Reemplazar el guardado?'});await dialog.waitFor();assert.match(await dialog.innerText(),/oleada 3 de 12/);
 await shot(p,'checkpoint-replace.png');await p.keyboard.press('Escape');assert.equal(await checkpoint(p),replaceRaw(3));
 await tap(p,'Guardar y salir');await dialog.waitFor();await modify(replaceRaw(4));await tap(p,'Reemplazar, guardar y salir');
 await p.getByText(/El guardado cambió en otra pestaña/).waitFor();assert.equal(await checkpoint(p),replaceRaw(4));
 await tap(p,'Guardar y salir');await dialog.waitFor();assert.match(await dialog.innerText(),/oleada 4 de 12/);
 await tap(p,'Reemplazar, guardar y salir');await p.getByRole('button',{name:'Continuar partida'}).waitFor();
 assert.equal(JSON.parse(await checkpoint(p)).run.wave,2);assert.deepEqual(await permanent(p),[medals,upgrades]);
});


test('a real storage event closes the stale confirmation before another tab can change the target',{timeout:20000},async t=>{
 const raw=seeded();const p=await open(t,{raw});await tap(p,'Continuar partida');const other=await p.context().newPage();await other.goto(url);
 const update=async wave=>{const x=JSON.parse(raw);x.run.wave=wave;const value=JSON.stringify(x);await other.evaluate(([key,value])=>localStorage.setItem(key,value),[CHECKPOINT_KEY,value]);return value;};
 await update(3);await tap(p,'Pausar');await tap(p,'Guardar y salir');await p.getByRole('dialog',{name:'¿Reemplazar el guardado?'}).waitFor();
 const newRaw=await update(4);await p.getByText(/No se ha reemplazado ni borrado/).waitFor();
 assert.equal(await p.getByRole('dialog',{name:'¿Reemplazar el guardado?'}).count(),0);assert.equal(await checkpoint(p),newRaw);
 const save=p.getByRole('button',{name:'Guardar y salir'});assert.equal(await save.evaluate(e=>document.activeElement===e),true);
});

test('help, pause and transfer explain checkpoint scope',async t=>{
 const p=await open(t);await p.getByText('Trasladar progreso',{exact:true}).tap();await p.getByText(/La copia no incluye la partida que guardas/).waitFor();
 await tap(p,'Cómo jugar');await p.getByText(/no hay guardado automático/i).waitFor();await tap(p,'Cerrar ayuda');
 await tap(p,/01 Puente Verde/);await p.locator('#ba-variant-Normal button').tap();await tap(p,'Saltar la historia');await tap(p,'Pausar');
 await p.getByText(/Podrás guardar al terminar la primera oleada/).waitFor();
});


test('failed finish cleanup survives reload and retry only deletes the finished slot',{timeout:60000},async t=>{
 const s=create(0,false,false,null,false,['t1'],{hero:'aguja'});s.wave=2;s.hp=1;
 const raw=encodeCheckpoint(s,{free:false,speed:2});assert(raw);const p=await open(t,{raw});await tap(p,'Continuar partida');
 await p.evaluate(key=>{const remove=Storage.prototype.removeItem;Storage.prototype.removeItem=function(k){if(k===key)throw Error('denied');return remove.call(this,k);};},CHECKPOINT_KEY);
 await tap(p,'Radio');await tap(p,/Mantener la guardia/);await tap(p,'Empezar oleada');
 await p.getByRole('heading',{name:'Cayó el bastión'}).waitFor({timeout:36000});await p.getByText(/ya terminó, pero no se pudo borrar/).waitFor();
 await tap(p,'Volver a la ficha');await p.getByRole('button',{name:'Reintentar borrado'}).waitFor();assert.equal(await p.getByRole('button',{name:'Continuar partida'}).count(),0);
 assert.equal(JSON.parse(await checkpoint(p)).finished,true);
 await shot(p,'checkpoint-cleanup.png');await p.reload();await p.getByRole('button',{name:'Reintentar borrado'}).waitFor();
 const next=JSON.parse(raw);next.run.wave=3;const replacement=JSON.stringify(next);
 await p.evaluate(([key,value])=>localStorage.setItem(key,value),[CHECKPOINT_KEY,replacement]);
 await tap(p,'Reintentar borrado');await p.getByText(/No se ha reemplazado ni borrado/).waitFor();assert.equal(await checkpoint(p),replacement);
 assert.equal(await p.getByRole('button',{name:'Continuar partida'}).count(),1);assert.deepEqual(await permanent(p),[medals,upgrades]);
 await p.evaluate(([key,value])=>localStorage.setItem(key,value),[CHECKPOINT_KEY,JSON.stringify({...JSON.parse(raw),finished:true})]);await p.reload();
 await tap(p,'Reintentar borrado');await p.getByText('Guardado borrado.',{exact:true}).waitFor();assert.equal(await checkpoint(p),null);assert.deepEqual(await permanent(p),[medals,upgrades]);
});
