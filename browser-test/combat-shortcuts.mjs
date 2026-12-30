import assert from 'node:assert/strict';
import {test,before,after} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';
import {resolve} from 'node:path';
import {create,build,upgrade} from '../src/engine.mjs';
import {CHECKPOINT_KEY,encodeCheckpoint} from '../src/checkpoint.mjs';
let server,browser,url;
before(async()=>{server=await preview({preview:{host:'127.0.0.1',port:0}});url=`http://127.0.0.1:${server.httpServer.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});});
after(async()=>{await browser?.close();await server?.close();});
const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const shot=async(p,name)=>{if(process.env.BASTION_SCREENSHOTS)await p.screenshot({path:resolve(process.env.BASTION_SCREENSHOTS,name)});};
async function open(t,width=360,height=740,raw=null){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});t.after(()=>ctx.close());
 await ctx.addInitScript(({key,raw})=>{localStorage.setItem('bastion.audio.v1','false');if(raw)localStorage.setItem(key,raw);},{key:CHECKPOINT_KEY,raw});
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));t.after(()=>assert.deepEqual(errors,[]));await p.goto(url);return p;
}
const tap=(p,n)=>button(p,n).tap();
test('touch and keyboard reach battle actions without changing the map or spending until a target is picked',{timeout:45000},async t=>{
 const s=create(0,false,false,null,false,['t1','b1','b2','b3'],{hero:'aguja'});
 assert(build(s,3,0));assert(upgrade(s,3,0));s.wave=2;s.materials.steel=1;s.hero.x=136;s.hero.y=146;s.hero.xp=60;s.hero.level=2;
 const raw=encodeCheckpoint(s,{free:false,speed:1.5});assert(raw);
 const p=await open(t,320,568,raw);await tap(p,'Continuar partida');
 const board=p.locator('.ba-sector-view');const before=await board.boundingBox();
 await tap(p,'Mandos');await tap(p,'Instalar blindaje · 1 Acero');
 await p.getByText(/absorberá los próximos 3 puntos de daño/).first().waitFor({state:'attached'});await tap(p,'Cerrar panel');
 assert.equal(await p.locator('.ba-hud-armor').innerText(),'3');
 await tap(p,'Radio');await tap(p,/Mantener la guardia/);await tap(p,'Empezar oleada');
 const strip=p.getByRole('group',{name:'Acciones rápidas de combate'});await strip.waitFor();const after=await board.boundingBox();assert.equal(after.height,before.height);assert.equal(after.width,before.width);
 for(const control of await strip.getByRole('button').all()){const size=await control.boundingBox();assert(size.width>=44&&size.height>=44);}
 const beacon=strip.getByRole('button',{name:/Baliza/});await beacon.focus();await p.keyboard.press('Enter');
 const target=button(p,'Puesto 4: Guardia');await target.waitFor();assert.equal(await target.evaluate(e=>e===document.activeElement),true);
 await p.keyboard.press('Escape');await beacon.waitFor();assert.equal(await beacon.evaluate(e=>e===document.activeElement),true);
 await beacon.tap();await target.tap();await strip.getByRole('button',{name:/Baliza · Gastada/}).waitFor();
 const hero=strip.getByRole('button',{name:/Habilidad de Aguja · Lista/});await hero.waitFor({timeout:18000});await shot(p,'bastion-combate-320.png');
 await hero.tap();await strip.getByRole('button',{name:/Habilidad de Aguja · \d+ s/}).waitFor();
 const maneuver=strip.getByRole('button',{name:/Puesto 4 · \d+ a tiro/});await maneuver.waitFor({timeout:20000});await maneuver.tap();
 await strip.getByRole('button',{name:/Maniobra · Gastada/}).waitFor();
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
});

test('keyboard Escape, Hecho and the close button restore the upgrades opener; help and pause also restore focus',async t=>{
 const p=await open(t);const opener=button(p,/^Mejoras/);const close=button(p,'Cerrar la sala de mejoras');
 for(const method of ['escape','done','close']){
  await opener.focus();await p.keyboard.press('Enter');await close.waitFor();await p.waitForFunction(()=>document.activeElement?.classList.contains('ba-upgrades-close'));
  if(method==='escape')await p.keyboard.press('Escape');else await button(p,method==='done'?'HECHO':'Cerrar la sala de mejoras').click();
  await p.waitForFunction(()=>document.activeElement?.classList.contains('ba-upgrades-tab'));
 }
 const help=button(p,'Cómo jugar');await help.focus();await p.keyboard.press('Enter');await button(p,'Cerrar ayuda').waitFor();await p.keyboard.press('Escape');
 await p.waitForFunction(()=>document.activeElement?.classList.contains('ba-help-pause'));
 await tap(p,/01 Puente Verde/);await p.locator('#ba-variant-Normal button').tap();await tap(p,'Saltar la historia');
 await button(p,'Pausar').focus();await p.keyboard.press('Enter');await p.getByRole('heading',{name:'En pausa'}).waitFor();await p.keyboard.press('Escape');
 await p.waitForFunction(()=>document.activeElement?.classList.contains('ba-help-pause'));
});
