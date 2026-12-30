import {chromium} from 'playwright-core';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {create,build,upgrade,limit} from '../src/engine.mjs';
import {CHECKPOINT_KEY,encodeCheckpoint} from '../src/checkpoint.mjs';
const root=process.argv[2]??'/downloads/bastion-audit-evidence';await mkdir(root,{recursive:true});
const servers=[];const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/opt/google/chrome/chrome'});
const metrics={};
const prep=(map,last=false)=>{const s=create(map,false,false,null,false,[],{hero:'aguja'});s.cash=420;s.wave=last?limit(s):2;build(s,3,last?1:0);upgrade(s,3,0);s.hero.x=136;s.hero.y=146;s.hero.xp=60;s.hero.level=2;return encodeCheckpoint(s,{free:false,speed:1.5});};
try{for(const [label,base] of [['despues',process.cwd()],['antes',process.env.BASTION_BASELINE]]){
 if(!base)continue;
 const server=await preview({root:base,configFile:`${process.cwd()}/vite.config.mjs`,preview:{host:'127.0.0.1',port:0}});servers.push(server);const url=`http://127.0.0.1:${server.httpServer.address().port}/`;
 const m=metrics[label]={};
 async function open(w,h,raw=null){const mobile=w<600;const ctx=await b.newContext({viewport:{width:w,height:h},screen:{width:w,height:h},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});await ctx.addInitScript(({key,raw})=>{localStorage.setItem('bastion.audio.v1','false');if(raw)localStorage.setItem(key,raw);},{key:CHECKPOINT_KEY,raw});const p=await ctx.newPage();p.on('pageerror',e=>console.error(label,e.message));p.setDefaultTimeout(4800);await p.goto(url);return [p,ctx];}
 const role=(p,n)=>p.getByRole('button',{name:n,exact:typeof n==='string'});
 const shot=async(p,n,scroll=true)=>{if(scroll)await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:`${root}/${n}-${label}.png`});};
 const geometry=(p,selectors)=>p.evaluate(sel=>Object.fromEntries(sel.map(s=>[s,Array.from(document.querySelectorAll(s)).map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,r.bottom].map(Math.round);})])),selectors);
 {
 const [p,c]=await open(320,568);await role(p,'Misiones especiales').tap();await role(p,'Jugar Cinco Cajas').tap();await shot(p,'01-cajas-preparacion');m.cratePrep=await geometry(p,['.ba-board','.ba-crate-sites button']);
 await role(p,'Empezar misión').tap();await shot(p,'02-cajas-colosos');m.boss=await geometry(p,['.ba-boss-body','.ba-boss-start']);if(label==='despues'){assert(m.boss['.ba-boss-start'][0][4]<=568);assert(m.boss['.ba-boss-start'][0][3]>=44);}
 await role(p,'Iniciar oleada').tap();await role(p,/Suministros: Recoger/).tap();await p.getByLabel('1 de 5 refuerzos').waitFor();await shot(p,'03-cajas-combate');m.crateCombat=await geometry(p,['.ba-board','.ba-crate-sites button','.ba-battle-strip button']);if(label==='despues'){for(const box of [...m.crateCombat['.ba-crate-sites button'],...m.crateCombat['.ba-battle-strip button']])assert(box[2]>=44&&box[3]>=44&&box[4]<=568);assert.deepEqual(m.crateCombat['.ba-board'][0].slice(2,4),m.cratePrep['.ba-board'][0].slice(2,4));}await c.close();
 }
 for(const [w,h] of [[320,568],[390,844]]){
 const raw=prep(0,true);assert(raw);const [p,c]=await open(w,h,raw);await p.clock.install();await role(p,'Continuar partida').click();if(await role(p,'Radio').isVisible()){await role(p,'Radio').click();await p.locator('.ba-radio button').first().click();}await role(p,/^Empezar (oleada|misión)$/).click();if(await role(p,'Iniciar oleada').isVisible())await role(p,'Iniciar oleada').click();
 const maneuver=role(p,/Fuego de barrera.*a tiro/i);
 await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+100));
 for(let i=0;i<160;i++){
  const a=await maneuver.count();const count=await p.locator('.ba-mobile-wave small').first().innerText();
  if(a&&count.includes('30 RESTANTES'))break;
  await p.clock.runFor(110);
 }
 const count=await p.locator('.ba-mobile-wave small').first().innerText();assert.match(count,/30 RESTANTES/);assert(await maneuver.count());
 await shot(p,`04-puente-${w}`);m[`bridge${w}`]={count,button:await geometry(p,['.ba-battle-maneuver','.ba-battle-maneuver small'])};
 await p.clock.resume();
 if(label==='despues'){const a=m[`bridge${w}`].button;if(w===320)assert(a['.ba-battle-maneuver'][0][4]<=h);assert(a['.ba-battle-maneuver small'][0][4]<=a['.ba-battle-maneuver'][0][4]);await maneuver.tap();await role(p,/Maniobra · Gastada/).waitFor();}
 await c.close();
 }
 {
 const [p,c]=await open(1321,870,prep(2));await role(p,'Continuar partida').click();await shot(p,'05-oasis-escritorio');m.desktop=await geometry(p,['.ba-board','.ba-side-rail','.ba-mobile-dock','.ba-desktop-forecast']);
 await role(p,'Puesto 4: Guardia').click();if(label==='despues'){const orders=p.getByRole('region',{name:'Órdenes de tiro'});await orders.getByRole('button',{name:'Coraza'}).click();assert.equal(await orders.getByRole('button',{name:'Coraza'}).getAttribute('aria-pressed'),'true');}
 if(await role(p,'Cerrar panel').isVisible())await role(p,'Cerrar panel').click();
 await role(p,'Pausar').click();await shot(p,'06-pausa');await c.close();
 }
 {
 const [p,c]=await open(390,844);if(label==='despues')await p.locator('.ba-next-card canvas').evaluate(el=>new Promise(resolve=>{const check=()=>el.getContext('2d').getImageData(80,55,1,1).data[3]?resolve():requestAnimationFrame(check);check();}));await shot(p,'07-campana');await role(p,/SIGUIENTE MISIÓN.*Puente Verde/i).click();await shot(p,'08-ficha');
 await role(p,'Cómo jugar').click();await shot(p,'09-ayuda');if(label==='despues'){const rules=p.getByText('Reglas detalladas',{exact:true});await rules.focus();await p.keyboard.press('Enter');assert(await rules.locator('..').getAttribute('open')!==null);}await p.keyboard.press('Escape');
 await role(p,'Enciclopedia').click();await role(p,'Enemigos').click();for(let i=0;i<3;i++)await role(p,'Página siguiente').click();await shot(p,'10-enciclopedia-coloso');await role(p,'Volver').click();
 await role(p,/^Héroes/).click();await shot(p,'11-heroes');await role(p,'Volver').click();
 await role(p,/^Mejoras/).click();await shot(p,'12-mejoras',false);await c.close();
 }
}}finally{await writeFile(`${root}/mediciones.json`,JSON.stringify(metrics,null,2));await b.close();for(const s of servers)await s.close();}
