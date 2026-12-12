import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/engine.mjs';
import {legacyReserveCount} from '../src/long-campaign.mjs';
import {campaignExtensions} from '../src/campaign-extensions.mjs';

for(let map=0;map<campaignExtensions.length;map++)test(`${E.MAPS[map].name}: Normal interludes use valid routes and preserve the scripted finale`,()=>{
 const normal=E.create(map), veteran=E.create(map,true), oldCount=E.limit(veteran), extra=campaignExtensions[map];
 assert.equal(E.limit(normal),oldCount+extra.length+4+legacyReserveCount(map));
 assert(E.limit(normal)>=12&&E.limit(normal)<=14);
 for(let i=0;i<extra.length;i++){
  const s=E.create(map);s.wave=oldCount+i;
  const [name,note,expected]=extra[i];
  assert.deepEqual(E.waveFor(s),[name,note,expected]);
  assert(s.paths.length===1||new Set(expected.map(e=>e[2])).size>=2);
  const forecasts=E.forecast(s);
  assert(E.start(s));
  assert.deepEqual(s.queue.map(({type,lane})=>[type,lane]),expected.map(([type,,lane])=>[type,lane]));
  assert(s.queue.every(({at},i,q)=>i===0||at>q[i-1].at));
  assert.deepEqual(forecasts,s.paths.map((_,i)=>E.EN.map((_,j)=>s.queue.filter(q=>q.lane===i&&q.type===j).length)));
 }
 normal.wave=E.limit(normal);veteran.wave=oldCount;
 assert.equal(E.waveFor(normal)[0],E.waveFor(veteran)[0]);
 assert.deepEqual(E.bossArrival(normal),E.bossArrival(veteran));
});

test('pressure starts at zero, climbs by chapter, caps Colosos and leaves the fallback modes alone',()=>{
 const get=(map,opts=[],wave=1,type=0)=>E.campaignEnemyPressure({...E.create(map,...opts),wave},type);
 assert.equal(get(0),0);assert.equal(get(0,[],5),.04);assert.equal(get(8),.06);assert.equal(get(8,[],7),.14);
 assert.equal(get(8,[],7,3),.08);assert.equal(get(8,[false,false,null,true],10),.18);
 for(const s of [E.create(8,true),E.create(8,false,true),E.create(8,false,false,null,false,null,{casual:true}),E.create(9),E.createRelay()])assert.equal(E.campaignEnemyPressure({...s,wave:4}),0);
});
