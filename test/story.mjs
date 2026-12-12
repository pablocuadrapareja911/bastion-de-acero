// Tests de las transmisiones de campaña. Run: node test/story.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {MAPS,CONTRACTS,create,start,step,forecast,waveFor,limit,build,chooseReward} from '../src/engine.mjs';
import {TRANSMISSIONS,transmissionFor,chooseTransmission,compositionWithStory} from '../src/story.mjs';

test('transmissions only appear in campaign prep and resolve once',()=>{
 // Faro de Sal, oleada 2: convoy event.
 const s=create(8,false);
 assert.equal(transmissionFor(s),null,'no transmission on wave 1');
 // Special modes never see transmissions.
 const op=create(8,false,true);op.wave=2;assert.equal(transmissionFor(op),null);
 const ret=create(8,false,false,'dos-colosos');ret.wave=2;assert.equal(transmissionFor(ret),null);
 const hard=create(8,true);hard.wave=2;assert.ok(transmissionFor(hard),'veterano also gets transmissions');
 const sg=create(8,false,false,null,true);sg.wave=2;assert.equal(transmissionFor(sg),null,'resistencia keeps its own rules');
 // Fire and resolve.
 s.wave=2;
 const ev=transmissionFor(s);
 assert.ok(ev&&ev.id==='faro-convoy');
 assert.equal(transmissionFor(s).id,'faro-convoy','stays pending until answered');
 assert.equal(chooseTransmission(s,5),null,'invalid index rejected');
 const cash=s.cash;
 const opt=chooseTransmission(s,0);
 assert.ok(opt&&s.cash===cash+90,'convoy pays 90');
 assert.equal(transmissionFor(s),null,'resolved');
});

test('accepted spawns appear in forecast and in the actual wave queue',()=>{
 for(const ev of TRANSMISSIONS){
  for(const pick of [0,1]){
   const s=create(ev.map,ev.map===0&&false);
   s.wave=ev.wave;
   const before=JSON.parse(JSON.stringify(forecast(s)));
   const base=waveFor(s)[2].length;
   chooseTransmission(s,pick);
   const after=forecast(s);
   const merged=compositionWithStory(s,waveFor(s)[2]);
   const added=merged.length-base;
   if(pick===1){assert.equal(added,0,`${ev.id}: decline adds nobody`);assert.deepEqual(after,before,`${ev.id}: decline keeps forecast`);}
   else{
    assert.ok(added>0,`${ev.id}: accept adds visible enemies`);
    const sum=m=>m.flat().reduce((a,b)=>a+b,0);
    assert.equal(sum(after),sum(before)+added,`${ev.id}: forecast counts the extra spawns`);
   }
   // The queue built at launch matches the forecast exactly.
   assert.ok(start(s),`${ev.id}: wave starts`);
   const expected=after.map(row=>row.map(()=>0));
   s.queue.forEach(e=>expected[e.lane][e.type]++);
   assert.deepEqual(expected,after,`${ev.id} pick ${pick}: queue matches forecast`);
  }
 }
});

test('every transmission wave stays beatable with a maxed defense',()=>{
 for(const ev of TRANSMISSIONS){
  const s=create(ev.map,false);
  s.wave=ev.wave;
  chooseTransmission(s,0); // accept the harder branch
  // Overpowered but legal-looking board: fill every pad with lvl-2 towers.
  s.cash=99999;
  MAPS[ev.map].pads.forEach((_,i)=>{if(build(s,i,ev.map%3)){const t=s.towers[i];t.lvl=2;t.branch=0;t.spend=0;}});
  s.maxHP=9999;s.hp=9999;
  assert.ok(start(s));
  for(let t=0;t<60*240&&s.phase==='wave';t++)step(s,1/60);
  assert.notEqual(s.phase,'wave',`${ev.id}: wave resolves`);
  assert.ok(s.phase==='prep'||s.phase==='won');
 }
});

test('one transmission per wave, ids unique, waves inside the campaign',()=>{
 const ids=new Set(TRANSMISSIONS.map(e=>e.id));
 assert.equal(ids.size,TRANSMISSIONS.length);
 for(const ev of TRANSMISSIONS){
  assert.ok(ev.map>=0&&ev.map<MAPS.length,`${ev.id}: map exists`);
  const s=create(ev.map,false);
  assert.ok(ev.wave>=2&&ev.wave<=limit(s),`${ev.id}: wave inside the mission`);
  assert.equal(ev.options.length,2,`${ev.id}: two options`);
  assert.ok(ev.speaker&&ev.text&&ev.options.every(o=>o.label&&o.note),`${ev.id}: copy complete`);
 }
 // No two events on the same map+wave.
 const slots=new Set(TRANSMISSIONS.map(e=>`${e.map}:${e.wave}`));
 assert.equal(slots.size,TRANSMISSIONS.length);
});

test('rewards and normal flow still work after answering a transmission',()=>{
 const s=create(0,false);
 // Answer wave-2 transmission mid-run: clear wave 1 first.
 s.maxHP=999;s.hp=999;
 MAPS[0].pads.slice(0,6).forEach((_,i)=>{s.cash=999;build(s,i,1);});
 assert.ok(start(s));
 for(let t=0;t<60*240&&s.phase==='wave';t++)step(s,1/60);
 assert.equal(s.phase,'prep');
 assert.ok(s.reward);chooseReward(s,0);
 const ev=transmissionFor(s);
 assert.ok(ev&&ev.map===0&&ev.wave===2);
 chooseTransmission(s,1);
 assert.equal(s.story.log.length,1);
 assert.ok(start(s),'wave 2 starts after declining');
});
