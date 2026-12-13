import {registerHooks} from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
const hooks=registerHooks({load(url,context,next){return url.endsWith('.webp')?{shortCircuit:true,format:'module',source:'export default "";'}:next(url,context);}});
// Sprites "cargados": Image falso que completa al instante, como en el navegador.
globalThis.Image=class{
 constructor(){this.complete=true;this.naturalWidth=1680;this.naturalHeight=1344;}
 set src(v){queueMicrotask(()=>this.onload?.());}
};
const {create,createRelay,createObjective,start,step,GUNNER,ALLIED_TANK}=await import('../src/engine.mjs');
const {RECOVERY_MAP}=await import('../src/special-missions.mjs');
const {ground,draw,archiveArt,badgeArt}=await import('../src/art.mjs');
const {preloadSprites,spriteDiag}=await import('../src/roster-sprites.mjs');
hooks.deregister();
function canvas(){
 let draws=0;
 const gradient={addColorStop(){}};
 const context=new Proxy({setLineDash(){},createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:25}),drawImage(){draws++;}},{get(obj,key){return key in obj?obj[key]:()=>{};}});
 return {context,draws:()=>draws};
}
const placed={lvl:1,branch:-1,order:0,cool:0,spend:0,builtInPrep:null,aim:-Math.PI/2,kills:0,damage:0};
test('los sprites esperan a que se soliciten y reutilizan una sola carga',async()=>{
 assert.deepEqual(spriteDiag.loaded,[]);
 await Promise.all([preloadSprites(['guard']),preloadSprites(['guard'])]);
 assert.deepEqual(spriteDiag.loaded,['guard']);
 await preloadSprites();
 assert.equal(spriteDiag.failed.length,0);
 assert.ok(spriteDiag.loaded.length>=22,`cargados ${spriteDiag.loaded.length}`);
});
test('la campaña dibuja defensas y enemigos con los modelos nuevos',async()=>{
 await preloadSprites();
 const s=create(0);
 s.towers[2]={kind:0,...placed};
 s.towers[4]={kind:GUNNER,...placed};
 s.towers[5]={kind:ALLIED_TANK,...placed};
 assert.ok(start(s));
 for(let i=0;i<60*8;i++)step(s,1/60);
 assert.ok(s.enemies.length>0);
 const {context:c,draws}=canvas();ground(c,s);draw(c,{},s,null,null,1);
 assert.ok(draws()>=s.enemies.length,`drawImage ${draws()} con ${s.enemies.length} enemigos`);
});
test('una especial clásica y el relevo también dibujan con los modelos nuevos',async()=>{
 await preloadSprites();
 const rec=createObjective(RECOVERY_MAP);
 assert.ok(rec.towers.some(Boolean),'torres precolocadas');
 const a=canvas();ground(a.context,rec);draw(a.context,{},rec,null,null,1);
 assert.ok(a.draws()>0,'sprites en la especial de recuperación');
 const rel=createRelay();assert.ok(start(rel));
 for(let i=0;i<60*8;i++)step(rel,1/60);
 const b=canvas();ground(b.context,rel);draw(b.context,{},rel,null,null,1);
 assert.ok(b.draws()>0,'sprites en el relevo');
});
test('la enciclopedia y el selector usan los modelos nuevos en cada ficha',async()=>{
 await preloadSprites();
 for(let i=0;i<7;i++){
  const p=canvas();archiveArt(p.context,'field',i);
  assert.ok(p.draws()>0,`ficha de defensa ${i}`);
  const b=canvas();badgeArt(b.context,i);
  assert.ok(b.draws()>0,`insignia de defensa ${i}`);
 }
 for(let i=0;i<8;i++){
  const p=canvas();archiveArt(p.context,'enemy',i);
  assert.ok(p.draws()>0,`ficha de enemigo ${i}`);
 }
 for(const h of ['aguja','remache','brujula']){
  const p=canvas();archiveArt(p.context,'hero',h);
  assert.equal(p.draws(),0,'los héroes siguen con su retrato clásico');
 }
});
