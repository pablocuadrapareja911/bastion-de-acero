import assert from 'node:assert/strict';import test from 'node:test';
import * as E from '../src/engine.mjs';import {transmissionFor,chooseTransmission} from '../src/story.mjs';
import {ESCUDERO,CENTELLA} from '../src/assault.mjs';
const targets=[[11,14,26,29,40],[11,13,24,27,33,48],[12,18,25,32,39,46,54],[11,19,30,38],[14,17,29,37,46],[13,17,28,38],[16,21,29,36],[15,19,29,36,48],[16,18,28,36,46]];
const authored=[[[4,0,ESCUDERO]],[[3,1,CENTELLA],[4,1,ESCUDERO]],[[3,1,ESCUDERO],[4,0,CENTELLA]],[[3,0,ESCUDERO],[3,1,CENTELLA],[4,2,ESCUDERO]],[[3,0,ESCUDERO],[4,0,CENTELLA],[4,1,ESCUDERO]],[[3,0,ESCUDERO],[4,0,CENTELLA],[4,1,ESCUDERO]],[[3,0,ESCUDERO],[4,2,CENTELLA]],[[3,0,ESCUDERO],[3,2,CENTELLA],[4,1,CENTELLA]],[[3,1,CENTELLA],[4,0,ESCUDERO]]];
const count=forecast=>forecast.flat().reduce((a,b)=>a+b,0);
for(let map=0;map<9;map++)test(`${E.MAPS[map].name}: all campaign lanes, new roles, and optional radio counts stay honest`,()=>{
 for(const options of [[false,false],[true,false],[false,true]]){
  let previousMaximum=0;
  for(let w=1;w<=targets[map].length;w++){
   const counts=[];for(const pick of [0,1]){
    const [hard,casual]=options;const s=E.create(map,hard,false,null,false,null,{casual});s.wave=w===targets[map].length?E.limit(s):w;
    if(transmissionFor(s))assert(chooseTransmission(s,pick));
    const f=E.forecast(s);assert(E.start(s));assert.deepEqual(f,s.paths.map((_,lane)=>E.EN.map((_,type)=>s.queue.filter(e=>e.lane===lane&&e.type===type).length)));counts.push(count(f));
    for(const [intro,lane,type] of authored[map])if(intro===w)assert(f[lane][type]>0);
    assert(s.queue.every((e,i,q)=>e.at>0&&(!i||e.at>q[i-1].at)));
    if(map===3&&pick===1)assert.equal(!!f[2].some(Boolean),w%2===0);
   }
   assert.equal(counts[1],targets[map][w-1]);assert(counts[1]>previousMaximum,'any next wave is bigger than the maximum previous wave');previousMaximum=counts[0];
  }
 }
 for(const s of [E.create(map,false,true),E.create(map,false,false,null,true)])for(let w=1;w<=E.limit(s);w++){
  s.wave=w;assert(E.forecast(s).every(r=>!r[ESCUDERO]&&!r[CENTELLA]));
 }
});
