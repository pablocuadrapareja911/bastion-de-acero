import test from 'node:test';
import assert from 'node:assert/strict';
import {createObjective,build,start,step,power} from '../src/engine.mjs';
import {HUNT_MAP,RESERVE_MAP,BLOCKADE_MAP,COMBO_MAP,BEACONS_MAP} from '../src/special-maps.mjs';
const plans={hunt:[[3,2],[4,2],[1,5],[0,0]],reserve:[[3,1],[8,2],[2,0]],blockade:[[7,2],[9,1],[8,0],[6,2],[5,1],[2,0]],beacons:[[9,2],[3,2]]};
function simulate(map,plan=[],combo=false){
 const s=createObjective(map);
 for(const [i,k] of plan)assert.ok(build(s,i,k),`legal build ${i}/${k}`);
 assert.ok(start(s));
 while(s.phase==='wave'&&s.last<85){
  if(combo&&s.energy>=77){
   const all=s.enemies.filter(e=>e.y>20&&e.hp>0);
   const cluster=all.map(e=>({e,n:all.filter(x=>Math.hypot(x.x-e.x,x.y-e.y)<76).length})).sort((a,b)=>b.n-a.n)[0];
   if(cluster?.n>=4){assert.ok(power(s,1,cluster.e.x,cluster.e.y));assert.ok(power(s,0,cluster.e.x,cluster.e.y));}
  }
  step(s,1/60);
 }
 return s;
}
test('hunter wins on intercept before clearing escorts, loses at the marked checkpoint',()=>{
 const win=simulate(HUNT_MAP,plans.hunt),loss=simulate(HUNT_MAP);
 assert.equal(win.objective.result,'won');assert.ok(win.cue<win.queue.length||win.enemies.length>0);
 assert.equal(loss.objective.result,'passed');assert.ok(loss.hp>0);
});
test('fundry victory requires surviving and retaining the balance',()=>{
 const win=simulate(RESERVE_MAP,plans.reserve),loss=simulate(RESERVE_MAP,[[8,2],[7,2],[5,2],[9,2]]);
 assert.equal(win.objective.result,'won');assert.ok(win.cash>=285);
 assert.equal(loss.objective.result,'spent');assert.ok(loss.hp>0&&loss.cash<285);
});
test('blockade ends exactly on first leaked enemy even with healthy base',()=>{
 const win=simulate(BLOCKADE_MAP,plans.blockade),loss=simulate(BLOCKADE_MAP);
 assert.equal(win.objective.result,'won'); assert.equal(win.leaks,0);
 assert.equal(loss.objective.result,'leak');assert.equal(loss.leaks,1);assert.ok(loss.hp>0);
});
test('the crystal mission scores combo kills, not ordinary kills or merely landing Cometa',()=>{
 const win=simulate(COMBO_MAP,[],true),loss=simulate(COMBO_MAP);
 assert.equal(win.objective.result,'won');assert.ok(win.objective.secured>=8);
 assert.equal(loss.phase,'lost');assert.equal(loss.objective.secured,0);assert.ok(loss.kills>0);
 const s=createObjective(COMBO_MAP);start(s);for(let i=0;i<160;i++)step(s,1/60);
 const e=s.enemies.find(x=>x.y>=5);assert.ok(e); assert.ok(power(s,0,e.x,e.y)); assert.ok(s.kills>0);assert.equal(s.objective.secured,0);
});
test('two beacon quotas are counted independently, normal kills outside both do not count',()=>{
 const win=simulate(BEACONS_MAP,plans.beacons),loss=simulate(BEACONS_MAP,[[9,1]]);
 assert.equal(win.objective.result,'won');assert.deepEqual(win.objective.counts,[4,4]);
 assert.equal(loss.phase,'lost');assert.ok(loss.kills>loss.objective.counts.reduce((a,b)=>a+b,0));
});
