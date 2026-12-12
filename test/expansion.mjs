import {SPECIAL_MISSIONS} from '../src/special-missions.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {CONTRACTS,MAPS,create,start,step,limit,forecast,waveFor,build,power,powersAllowed,chooseReward,canFitSteel,fitSteel,medals,activateDevice,deviceTargets} from '../src/engine.mjs';
import {Radio} from '../src/radio.mjs';

test('two whole maps and four distinct three-wave field challenges',()=>{
 assert.equal(MAPS.length,16+SPECIAL_MISSIONS.length);assert.equal(CONTRACTS.length,4);
 const unique=new Set();
 for(const c of CONTRACTS){
  const s=create(c.map,true,true,c.id);assert.equal(s.hard,false);assert.equal(s.special,false);assert.equal(s.contract,c.id);assert.equal(limit(s),3);
  for(let wave=1;wave<=3;wave++){
   s.wave=wave;const f=forecast(s);assert(f.flat().some(Boolean));const data=JSON.stringify(waveFor(s)[2]);assert(!unique.has(data));unique.add(data);
   assert.ok(start(s));const expected=f.map(row=>row.map(()=>0));s.queue.forEach(e=>expected[e.lane][e.type]++);assert.deepEqual(expected,f);
   // Lifecycle test only: dedicated tactical runs are tested separately.
   s.hp=s.maxHP=999;for(let t=0;t<60*120&&s.phase==='wave';t++)step(s,1/60);
   assert.equal(s.phase,wave===3?'won':'prep');if(s.reward)assert(chooseReward(s,0));
  }
 }
 assert.equal(create(5,false,false,'bateria-cero').contract,null,'rule cannot leak to unrelated levels');
 assert.equal(unique.size,12);
});
test('challenge restrictions and medals are enforced in the engine',()=>{
 const g=create(0,false,false,'bateria-cero');g.cash=999;
 assert(!powersAllowed(g));for(const j of [3,5,7,8])assert(build(g,j,0));assert(!build(g,11,0));g.phase='wave';g.energy=100;assert(!power(g,1,75,100));
 g.phase='won';g.cleanWaves=3;assert.equal(medals(g),3);g.cleanWaves=2;assert.equal(medals(g),2);
 const h=create(1,false,false,'campo-cerrado');assert(!build(h,3,1));assert.ok(build(h,3,0));h.phase='won';h.comboBest=4;assert.equal(medals(h),3);
 const d=create(3,false,false,'sin-remiendos');d.hp-=3;d.reward={wave:1};d.materials.steel=1;assert(!canFitSteel(d));assert(!fitSteel(d));assert(!chooseReward(d,2));assert(chooseReward(d,3));
 assert(canFitSteel(Object.assign(create(3),{materials:{steel:1,copper:0}})),'ordinary campaign can still fit steel');
});
test('new animation events use bounded lifetimes and do not take extra shared charges',()=>{
 const g=create(7);assert(build(g,2,0));assert(g.fx.some(f=>f.type==='assemble'&&f.life>0));
 assert(start(g));assert.equal(g.fx.filter(f=>f.type==='arrival').length,2);
 for(let t=0;t<60*35&&!deviceTargets(g,0)&&g.phase==='wave';t++)step(g,1/60);
 // First wave covers the hangars, so the central barricade can remain empty.
 assert(g.fx.every(f=>f.life>0&&f.life<=f.max));
 const d=create(5);assert(start(d));for(let t=0;t<60*35&&!deviceTargets(d,0);t++)step(d,1/60);
 assert(activateDevice(d,0)>0);assert(d.fx.some(f=>f.type==='gateDrop'));assert(notReady(d));
 function notReady(s){return activateDevice(s,0)===0&&activateDevice(s,1)===0;}
});
test('distinct audio cue recipes; mute and shot deduplication',()=>{
 const gain={gain:{},connect(){}};
 const notes=[];const r=new Radio();r.on=true;r.bank={};
 r.ctx={state:'running',currentTime:0,createGain:()=>gain,createBufferSource:()=>({playbackRate:{},connect(){},start:(...args)=>notes.push(args)})};
 const names=['supplies','battery','repair','training','scrap','steel','shield','copper','brass','phase','crush','upgrade','beacon','hero','tacticGuard','tacticMortar','tacticTesla','barrier','demolition','colossus','rifle','rapid','teslaChain'];
 const recipes=names.map(name=>{notes.length=0;r.active.clear();r.say(name);assert.ok(notes.length,`missing ${name}`);return JSON.stringify(notes);});
 assert.equal(new Set(recipes).size,names.length);r.on=false;notes.length=0;r.say('upgrade');assert.equal(notes.length,0);
 r.on=true;r.startBed=()=>{};const heard=[];r.say=name=>heard.push(name);const s=create(7);s.phase='wave';s.fx=[{type:'shot',sound:'rifle',life:.12,max:.12}];r.frame(s,1000);r.frame(s,1250);assert.deepEqual(heard,['rifle']);
 s.hp-=2;r.frame(s,1310);assert.deepEqual(heard,['rifle','leak']);r.frame(create(0,false),1320);assert.deepEqual(heard,['rifle','leak']);
});
