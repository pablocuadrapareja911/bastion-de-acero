import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/engine.mjs';
import {chooseTransmission} from '../src/story.mjs';

const totals=queue=>[0,1,2,3,4,5,6,7].map(type=>queue.filter(q=>q.type===type).length);
const queueFor=(map,args,wave=2)=>{
 const s=E.create(map,...args);s.wave=wave;const count=E.forecast(s);
 assert(E.start(s));
 assert.deepEqual(count,s.paths.map((_,lane)=>totals(s.queue.filter(q=>q.lane===lane))));
 return s;
};
for(const [map,first,second,advance,main,count,base,firstType,secondType,brief] of [
 [3,0,2,6,18,[6,11,0,0,2,0,0,0],[6,10,0,0,2,0,0,0],0,1,/Oeste primero, compuerta después/],
 [4,1,0,4,10,[2,11,4,0,0,0,0,0],[0,6,4,0,0,0,0,0],2,1,/Blindados al este primero, exploradores al oeste después/],
]){
 test(`${E.MAPS[map].name}: campaign wave 2 preserves the roster but staggers the routes`,()=>{
  for(const [hard,casual] of [[false,false],[true,false],[false,true]]){
   const s=E.create(map,hard,false,null,false,null,{casual});s.wave=2;
   assert.match(E.flankBrief(s),brief);assert.equal(E.waveFor(s)[1],E.flankBrief(s));
   const launched=queueFor(map,[hard,false,null,false,null,{casual}]);
   assert.deepEqual(totals(launched.queue),count);
   assert(launched.queue.slice(0,advance).every(q=>q.lane===first&&q.type===firstType));
   assert(launched.queue.slice(advance,main).every(q=>q.lane===second));
   assert.equal(launched.queue[advance].type,secondType);
   assert(launched.queue[advance].at-launched.queue[advance-1].at>=4);
   if(map===3)assert(E.gateOpen(launched));
  }
 });
 test(`${E.MAPS[map].name}: extra radio troops still match the forecast, and other modes keep old compositions`,()=>{
  const s=E.create(map);s.wave=2;assert(chooseTransmission(s,0));
  const expected=E.forecast(s);assert(E.start(s));assert.equal(s.queue.length,count.reduce((sum,n)=>sum+n,0)+4);
  assert(s.queue.slice(-4).every(q=>q.type===0&&q.lane===(map===3?2:1)));
  assert.deepEqual(expected,s.paths.map((_,lane)=>totals(s.queue.filter(q=>q.lane===lane))));
  const resistance=queueFor(map,[false,false,null,true]);assert.equal(E.flankBrief(resistance),null);
  assert.deepEqual(totals(resistance.queue),base);assert(resistance.queue.every(q=>q.lane===(map===3?2:1)));
  const operation=queueFor(map,[false,true],1);assert.equal(E.flankBrief(operation),null);
  assert.deepEqual(totals(operation.queue),base);assert(operation.queue.every(q=>q.lane===(map===3?2:1)));
  const other=queueFor(map,[],1);assert.equal(E.flankBrief(other),null);assert(other.queue.every(q=>q.lane===0));
  if(map===3)assert.equal(E.flankBrief(queueFor(map,[false,false,'sin-remiendos'])),null);
 });
}
