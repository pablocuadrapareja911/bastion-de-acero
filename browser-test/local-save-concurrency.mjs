import assert from 'node:assert/strict';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';
import {create,build,upgrade,limit} from '../src/engine.mjs';
import {CHECKPOINT_KEY,encodeCheckpoint} from '../src/checkpoint.mjs';
import {encodeSave} from '../src/save-transfer.mjs';
let server,browser,url;
before(async()=>{server=await preview({preview:{host:'127.0.0.1',port:0}});url=`http://127.0.0.1:${server.httpServer.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});});
after(async()=>{await browser?.close();await server?.close();});
const medals='bastion.medals.v1',achievements='bastion.achievements.v1',upgrades='bastion.upgrades.v1';
async function tabs(t,stale=false){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});t.after(()=>ctx.close());
 const errors=[];const first=await ctx.newPage();if(stale)await first.addInitScript(()=>window.addEventListener('storage',e=>e.stopImmediatePropagation(),true));const second=await ctx.newPage();for(const p of [first,second]){p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push(e.message));await p.goto(url);}t.after(()=>assert.deepEqual(errors,[]));return [first,second];
}
const write=(p,k,v)=>p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[k,v]);
const read=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const named=(p,text)=>p.getByText(text,{exact:typeof text==='string'});

test('a stale tab wins a real final wave without deleting another tab’s medals or achievements',{timeout:50000},async t=>{
 const [p,other]=await tabs(t,true);await p.bringToFront();const s=create(0,false,false,null,false,[],{hero:'aguja',casual:true});s.wave=limit(s);s.cash=9999;
 for(let i=0;i<s.towers.length;i++)if(build(s,i,i%3))upgrade(s,i,0);
 const raw=encodeCheckpoint(s,{free:false,speed:2});assert(raw);
 await p.evaluate(([k,raw])=>localStorage.setItem(k,raw),[CHECKPOINT_KEY,raw]);await write(p,'bastion.audio.v1',false);await p.reload();
 await button(p,'Continuar partida').click();await button(p,'Empezar oleada').click();
 const boss=button(p,'Iniciar oleada');if(await boss.isVisible())await boss.click();
 await named(p,/EN COMBATE · 5\/5/).waitFor();
 const otherMark={medals:3,hp:24,kills:62};await write(other,medals,{'1:Casual':otherMark});await write(other,achievements,['air']);await p.bringToFront();if(await button(p,'Reanudar').isVisible())await button(p,'Reanudar').click();
 await p.getByRole('heading',{name:'¡Bastión a salvo!'}).waitFor({timeout:35000});
 await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'{}')['0:Casual']?.medals>0,medals);
 assert.deepEqual((await read(p,medals))['1:Casual'],otherMark);assert((await read(p,achievements)).includes('air'));
 await button(p,'Volver a la ficha').click();await p.reload();assert.deepEqual((await read(p,medals))['1:Casual'],otherMark);
});

test('an import reviewed before an unseen other-tab update does not overwrite that update',{timeout:20000},async t=>{
 const [p,other]=await tabs(t,true);
 await p.bringToFront();await named(p,'Trasladar progreso').click();await button(p,'Pegar código').click();
 const code=encodeSave({hero:'aguja',sound:true,records:{'0:Normal':{medals:3,hp:18,kills:42}},relay:null,awards:[],upgrades:[]});
 await p.getByRole('textbox',{name:'Pega aquí el código'}).fill(code);await button(p,'Revisar copia').click();
 const mark={medals:3,hp:19,kills:74};await write(other,medals,{'1:Normal':mark});await button(p,'Importar progreso').click();
 await p.getByRole('alert').filter({hasText:'cambió en otra pestaña'}).waitFor();assert.deepEqual(await read(p,medals),{'1:Normal':mark});
});

test('an armed upgrade reset cancels when another tab changes its target; reset does not union removed upgrades',{timeout:20000},async t=>{
 const [p,other]=await tabs(t);await write(p,medals,{'0:Normal':{medals:3,hp:18,kills:42}});await write(p,upgrades,['t1']);await p.reload();
 await button(p,/^Mejoras/).click();await button(p,'REINICIAR').click();await button(p,'¿SEGURO?').waitFor();
 await write(other,upgrades,['b1']);await button(p,'REINICIAR').waitFor();assert.deepEqual(await read(p,upgrades),['b1']);
 await button(p,'REINICIAR').click();await button(p,'¿SEGURO?').click();await p.waitForFunction(k=>localStorage.getItem(k)==='[]',upgrades);
 await p.reload();assert.deepEqual(await read(p,upgrades),[]);assert.equal((await read(p,medals))['0:Normal'].medals,3);
});

test('blocked preference writes keep requested mute and hero in the session only',{timeout:20000},async t=>{
 const [p]=await tabs(t);await p.bringToFront();
 await p.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(['bastion.audio.v1','bastion.hero.v1'].includes(k))throw new DOMException('denied','QuotaExceededError');return set.call(this,k,v);};});
 await button(p,'Silenciar').click();await button(p,'Activar sonido').waitFor();
 await named(p,'El ajuste de sonido solo se aplica a esta sesión.').waitFor();assert.equal(await read(p,'bastion.audio.v1'),null);
 await button(p,/Héroes Aguja/).click();await button(p,/Brújula/).click();
 await named(p,'Héroe elegido solo para esta sesión.').waitFor();assert.equal(await read(p,'bastion.hero.v1'),null);
 await button(p,'Volver').click();await button(p,/Héroes Brújula/).waitFor();
 await p.reload();await button(p,'Silenciar').waitFor();await button(p,/Héroes Aguja/).waitFor();
});
