import assert from 'node:assert/strict';
import test from 'node:test';
import {build,create,enemyStats,limit,sell,start,step,upgrade} from '../src/engine.mjs';
import {reserveBonus,scoutPace,scoutSignal} from '../src/logistics.mjs';

function reachReward(s){for(let i=0;i<12000&&s.phase==='wave';i++)step(s,1/60);assert.equal(s.phase,'prep');assert(s.reward);return s.reward;}
function dique(){const s=create(3);for(const [i,k] of [[6,2],[9,4],[11,1]])assert(build(s,i,k));reachReward((start(s),s));s.reward=null;s.cash=180;return s;}

test('reserve payout and scout sprint do not affect first waves, practice economy, finale economy or alternate modes',()=>{
 for(const s of [create(3,false,false,null,true),create(3,false,true),create(3,false,false,'sin-remiendos')]){s.wave=2;assert(!enemyStats(s,1).sprint);assert(start(s));assert(!s.supplyLog);}
 for(const s of [create(3),create(4),create(2)]){assert(!enemyStats(s,1).sprint);start(s);assert(!s.supplyLog);}
 const s=dique();s.wave=limit(s);assert(start(s));assert(!s.supplyLog);assert(enemyStats(s,1).sprint);
 const p=dique();p.practice=true;assert(start(p));assert(!p.supplyLog);
});
test('sprint shows two phases, is once per scout, and prorates across time-step boundaries',()=>{
 const e={sprint:true,freeze:0,d:33};const r={length:100};assert.equal(scoutPace(e,r,.1),1);assert.equal(scoutSignal(e),null);e.d=35;
 assert.equal(scoutPace(e,r,.75),1);assert.equal(scoutSignal(e),'warning');
 const avg=scoutPace(e,r,.25);assert(Math.abs(avg-1.128)<1e-9);assert.equal(scoutSignal(e),'dash');
 e.freeze=1;assert.equal(scoutSignal(e),null);e.freeze=0;e.blocked=true;assert.equal(scoutSignal(e),null);e.blocked=false;
 assert(scoutPace(e,r,1.5)>1);assert.equal(scoutSignal(e),null);assert.equal(scoutPace(e,r,.1),1);
});
test('remaining opening funds, not new bounty, determine reward; selling does not restore the reserve',()=>{
 const s=dique();assert(start(s));assert(build(s,12,4));assert(sell(s,12));assert(upgrade(s,6,0));
 assert.equal(s.supplyLog.low,33);assert.equal(s.supplyLog.bounty,0);assert.equal(s.supplyLog.spent,147);
 const {ledger}=reachReward(s);assert.equal(ledger.retained,33);assert.equal(ledger.base,35);assert.equal(ledger.bonus,4);assert(ledger.bounty>0);
 assert.equal(s.cash,180-147+48+ledger.bounty+ledger.base+ledger.bonus);
});
test('reserve is capped and clear reward does not consume it or double count it',()=>{
 assert.equal(reserveBonus(0),0);assert.equal(reserveBonus(100000),25);assert.equal(reserveBonus(180),22);
 const s=dique();assert(start(s));const {ledger}=reachReward(s);assert.equal(ledger.bonus,22);assert.equal(s.cash,180+ledger.base+ledger.bounty+ledger.bonus);
});
