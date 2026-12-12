import assert from 'node:assert/strict';
import test from 'node:test';
import {MAPS,TOWERS,create,build,upgrade,sell,refund,canUndoTower,fitCopper,firingSpans,laneCoverage,hasRange,combatStats,start,step,forecast,chooseReward,position} from '../src/engine.mjs';

test('highlighted route spans match firing circles across every map and tower',()=>{
 let pairs=0;
 MAPS.forEach((m,map)=>{const s=create(map);m.pads.forEach(([x,y],i)=>TOWERS.forEach((tower,kind)=>{
  const spans=firingSpans(s,i,tower.range),percent=laneCoverage(s,i,tower.range),cast=forecast(s);
  assert.equal(hasRange(s,i,kind),percent.some(Boolean));
  assert.equal(hasRange(s,i,kind,cast),percent.some((n,k)=>n>0&&cast[k].some(Boolean)));
  spans.forEach((parts,lane)=>{
   assert(percent[lane]>=0&&percent[lane]<=100);
   for(const [from,to] of parts){
    assert(from>=30-1e-9&&to<=s.paths[lane].length-49+1e-9&&from<to);
    for(const d of [from,(from+to)/2,to]){const [px,py]=position(s.paths[lane],d);assert(Math.hypot(x-px,y-py)<=tower.range+1e-8);}
   }
  }); pairs++;
 }));});
 assert.equal(pairs,MAPS.reduce((n,m)=>n+m.pads.length*TOWERS.length,0));
});
test('prep buildings and upgrades can be undone in full, including the same tower’s coil',()=>{
 const s=create(0);const original=s.cash;s.materials.copper=1;
 assert(build(s,3,0));assert(upgrade(s,3,0));assert(fitCopper(s,3));assert.equal(s.materials.copper,0);
 assert(canUndoTower(s,s.towers[3]));assert.equal(refund(s.towers[3],s),123);
 assert(sell(s,3));assert.equal(s.cash,original);assert.equal(s.materials.copper,1);assert.equal(s.towers[3],null);
 assert(!sell(s,3));assert.equal(s.cash,original);
});
test('combat and subsequent prep keep 65% retirement, without returning copper',()=>{
 const s=create(0);s.materials.copper=1;assert(build(s,3,0));assert(fitCopper(s,3));assert(build(s,5,1));assert(start(s));
 assert(!canUndoTower(s,s.towers[3]));assert.equal(refund(s.towers[3],s),42);
 assert(build(s,7,0));const funds=s.cash;assert(sell(s,7));assert.equal(s.cash,funds+42);
 while(s.phase==='wave'&&s.last<120)step(s,1/60);
 assert.equal(s.phase,'prep');assert.equal(s.wave,2);assert(!start(s));assert.equal(chooseReward(s,3),1);
 const before=s.cash;assert(sell(s,3));assert.equal(s.cash,before+42);assert.equal(s.materials.copper,0);
});
test('branch preview and live inspector use the same stats, including copper and drill',()=>{
 const s=create(0);assert(build(s,3,0));s.materials.copper=1;assert(fitCopper(s,3));s.drill=2;
 const before=combatStats(s,s.towers[3]);const projected=combatStats(s,{...s.towers[3],lvl:2,branch:0});
 assert.equal(before.range,126);assert.equal(projected.range,154);assert(projected.armoredDamage>before.armoredDamage);
 assert(upgrade(s,3,0));assert.deepEqual(combatStats(s,s.towers[3]),projected);
});
