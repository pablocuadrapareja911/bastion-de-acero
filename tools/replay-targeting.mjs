// Run this same harness with the base and candidate engine. Both hashes must match.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {serialize} from 'node:v8';

const E=await import(process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : new URL('../src/engine.mjs',import.meta.url).href);
const hash=createHash('sha256');
const cases=[];
for(const [map,mode] of [[0,'normal'],[1,'normal'],[2,'resistencia'],[5,'resistencia'],[7,'normal']]){
 const s=E.create(map,false,false,null,mode==='resistencia');
 for(let wave=1;wave<=3&&s.phase==='prep';wave++){
  s.cash=5_000;
  if(wave===1)for(const [pad] of s.towers.entries()){
   const styles=[0,2,E.GUNNER,1,E.ROCKET,E.ALLIED_TANK,3];
   const kind=styles[pad%styles.length];
   if(E.build(s,pad,kind)||E.build(s,pad,0)){
    assert(E.upgrade(s,pad,pad%2));
    E.order(s,pad,pad%3);
   }
  }
  if(s.reward)assert(E.chooseReward(s,wave===3?3:0)>0);
  assert(E.start(s));
  let count=0,maxEnemies=0;
  for(;count<12_000&&s.phase==='wave';count++){
   if(count===400)E.activateRadio(s,s.towers.findIndex(Boolean));
   for(const [i] of E.mapDevices(s).entries())if(E.deviceTargets(s,i)>=3)E.activateDevice(s,i);
   E.step(s,1/60);
   // v8.serialize keeps undefined, signed zero and non-finite values unlike JSON.
   hash.update(serialize(s));
   maxEnemies=Math.max(maxEnemies,s.enemies.length);
  }
  assert.notEqual(s.phase,'wave');
  cases.push({map,mode,wave,count,maxEnemies,phase:s.phase});
 }
}
console.log(JSON.stringify({sha256:hash.digest('hex'),cases}));
