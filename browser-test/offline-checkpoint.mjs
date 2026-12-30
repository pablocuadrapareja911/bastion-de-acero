import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {create,build} from '../src/engine.mjs';
import {CHECKPOINT_KEY,encodeCheckpoint} from '../src/checkpoint.mjs';
const pwa=process.env.BASTION_PWA_DIR;
const types={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',webmanifest:'application/manifest+json',mp3:'audio/mpeg',woff2:'font/woff2'};
test('release PWA resumes and saves between waves with the server stopped',{skip:!pwa&&'Set BASTION_PWA_DIR to the exact unpacked candidate',timeout:45000},async t=>{
 const server=createServer(async(req,res)=>{
  const f=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  try{assert.match(f,/^[\w.-]+$/);const data=await readFile(`${pwa}/${f}`);res.writeHead(200,{'Content-Type':types[f.split('.').at(-1)],'Cache-Control':'no-cache'}).end(data);}
  catch{res.writeHead(404).end();}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));t.after(()=>server.close());
 const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});t.after(()=>browser.close());
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 let p=await ctx.newPage();await p.goto(url);await p.waitForFunction(()=>navigator.serviceWorker.controller);
 const s=create(0,false,false,null,false,['t1'],{hero:'aguja'});assert(build(s,3,3));s.wave=2;
 const raw=encodeCheckpoint(s,{free:false,speed:2});assert(raw);
 const seed={'bastion.audio.v1':'false','bastion.medals.v1':JSON.stringify({'0:Normal':{medals:2,hp:11,kills:44}}),'bastion.upgrades.v1':'["t1"]'};
 await p.evaluate(([seed,k,raw])=>{for(const [key,value] of Object.entries(seed))localStorage.setItem(key,value);localStorage.setItem(k,raw);},[seed,CHECKPOINT_KEY,raw]);
 const cached=await p.evaluate(async()=>{const keys=await caches.keys();return (await (await caches.open(keys[0])).keys()).length;});assert.equal(cached,34);
 await p.close();server.closeAllConnections();await new Promise(ok=>server.close(ok));await ctx.setOffline(true);
 const tap=name=>p.getByRole('button',{name,exact:typeof name==='string'}).tap();
 p=await ctx.newPage();await p.goto(url);await tap('Continuar partida');await p.getByRole('button',{name:'Puesto 4: Cuartel',exact:true}).waitFor();
 await tap('Pausar');await tap('Guardar y salir');await p.getByRole('button',{name:'Continuar partida'}).waitFor();await p.close();
 p=await ctx.newPage();await p.goto(url);await tap('Continuar partida');await p.getByText(/PREPARACIÓN · 2\/12/).waitFor();
 await tap('Radio');await tap(/Mantener la guardia/);await tap('Empezar oleada');await p.getByText(/EN COMBATE · 2\/12/).waitFor();
 assert.deepEqual(await p.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)])),Object.keys(seed)),seed);assert.deepEqual(errors,[]);
});
