import assert from 'node:assert/strict';import test from 'node:test';
import * as E from '../src/engine.mjs';import {ESCUDERO,CENTELLA,ASSAULT_COUNTS,escortProtection} from '../src/assault.mjs';import {transmissionFor,chooseTransmission} from '../src/story.mjs';
const modes=[['Normal',false],['Veterano',true],['Casual',false,true]];
test('Oasis scripted escalation and radio branches share an exact forecast and queue',()=>{
 for(const [name,hard,casual] of modes)for(const branch of [0,1]){
  const counts=[];
  for(let w=1;w<=7;w++){
   const s=E.create(2,hard,false,null,false,null,{casual});s.wave=w===7?E.limit(s):w;
   if(transmissionFor(s))assert(chooseTransmission(s,branch));
   const f=E.forecast(s);assert(E.start(s));assert.equal(f.flat().reduce((a,b)=>a+b,0),s.queue.length);
   assert.deepEqual(f,s.paths.map((_,lane)=>E.EN.map((_,type)=>s.queue.filter(e=>e.lane===lane&&e.type===type).length)));
   counts.push(s.queue.length);if(w===3)assert(f[1][ESCUDERO]>0);if(w>=4)assert(f.some(r=>r[CENTELLA]>0));
  }
  assert(counts.every((n,i)=>i===0||n>counts[i-1]),`${name}: ${counts}`);
  if(branch===1)assert.deepEqual(counts,ASSAULT_COUNTS);
 }
 for(const s of [E.create(2,false,true),E.create(2,false,false,null,true),E.createRelay(),E.create(9)]){
  for(let w=1;w<=E.limit(s);w++){s.wave=w;assert(E.forecast(s).every(l=>!l[ESCUDERO]&&!l[CENTELLA]));}
 }
});
const spawn=(s,lane,type,d,id)=>{const [x,y,a]=E.position(s.paths[lane],d);const stats=E.enemyStats(s,type);return {id,type,lane,d,x,y,a,max:stats.hp,hp:stats.hp,speed:stats.speed,freeze:0,flash:0,slowTime:0};};
test('an Escudero affects only troops behind it and yields to Tesla, Bazuca or Pulso',()=>{
 const s=E.create(2);const a={type:ESCUDERO,hp:100,y:50,lane:1,d:210,freeze:0};const r={type:0,hp:40,y:48,lane:1,d:179};
 assert(escortProtection(r,[a]));assert(!escortProtection({...r,lane:0},[a]));assert(!escortProtection({...r,d:222},[a]));assert(!escortProtection(r,[{...a,freeze:1}]));
 function shot(kind,shielded){const s=E.create(2);s.cash=300;assert(E.build(s,11,kind));assert(E.start(s));s.queue=[{at:60,type:0,lane:0}];const p=s.paths[0];const [x,y]=E.boardFor(s).pads[11];const d=Array.from({length:Math.ceil(p.length)},(_,i)=>i).find(i=>i>450&&Math.hypot(E.position(p,i)[0]-x,E.position(p,i)[1]-y)<70);const t=spawn(s,0,0,d,101);const e=spawn(s,0,ESCUDERO,d+35,102);s.enemies=shielded?[t,e]:[t];E.step(s,1/60);return t.max-t.hp;}
 assert.ok(shot(1,true)>0&&shot(1,true)<shot(1,false));
 // The shield protects escorts, never the vehicle itself; electro and anti-armor can hurt it.
 for(const kind of [2,E.ROCKET]){const s=E.create(2);s.cash=300;assert(E.build(s,12,kind));assert(E.start(s));s.queue=[{at:60,type:0,lane:0}];const d=Array.from({length:1000},(_,i)=>i).find(i=>i>400&&Math.hypot(E.position(s.paths[1],i)[0]-474,E.position(s.paths[1],i)[1]-529)<70);const t=spawn(s,1,ESCUDERO,d,101);s.enemies=[t];E.step(s,1/60);assert(t.hp<t.max);s.energy=100;assert(E.power(s,1,t.x,t.y));assert(t.freeze>0);}
});
test('Centella telegraphs the burst, accelerates once, and can be stopped by Pulso',()=>{
 const s=E.create(2);assert(E.start(s));s.queue=[{at:60,type:0,lane:0}];const p=s.paths[1],t=spawn(s,1,CENTELLA,p.length*.48,1);s.enemies=[t];
 E.step(s,1/60);const a=t.burstAt;assert(typeof a==='number');const start=t.d;
 for(let i=0;i<24;i++)E.step(s,1/60);assert(Math.abs(t.d-start-t.speed*.4)<.1);
 for(let i=0;i<30;i++)E.step(s,1/60);const d=t.d;for(let i=0;i<24;i++)E.step(s,1/60);assert(t.d-d>t.speed*.55);
 s.energy=100;assert(E.power(s,1,t.x,t.y));const held=t.d;for(let i=0;i<100;i++)E.step(s,1/60);assert.equal(t.d,held);
 for(let i=0;i<65;i++)E.step(s,1/60);assert.equal(t.burstAt,a);const coast=t.d;for(let i=0;i<24;i++)E.step(s,1/60);assert(Math.abs(t.d-coast-t.speed*.4)<.1);
});

test('late assault waves resolve and the finale stays below 55 concurrent actors in a no-defenses stress run',()=>{
 const s=E.create(2);s.hp=s.maxHP=999;s.wave=E.limit(s);assert(E.start(s));let peak=0;
 for(let i=0;i<60*80&&s.phase==='wave';i++){E.step(s,1/60);peak=Math.max(peak,s.enemies.length);}
 assert.equal(s.phase,'won');assert.equal(s.queue.length,54);assert.ok(peak>=45&&peak<55);assert.ok(s.last<65);
});

test('holding at critical life is acknowledged once without giving cash, health or a fresh charge',()=>{
 const s=E.create(2);s.wave=3;s.hp=3;assert(E.start(s));const cash=s.cash;
 E.step(s,1/60);assert(s.holdBanner);assert.equal(s.hp,3);assert.equal(s.cash,cash);assert.equal(s.deviceUsed,null);
 const sig=()=>s.fx.filter(f=>f.type==='shield').length;assert.equal(sig(),1);for(let i=0;i<12;i++)E.step(s,1/60);assert.equal(sig(),1);
 s.queue=[];s.cue=0;E.step(s,1/60);assert.equal(s.phase,'prep');assert.equal(s.reward.held,true);
});
