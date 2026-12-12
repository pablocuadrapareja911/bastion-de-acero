import test from 'node:test';
import assert from 'node:assert/strict';
import {activateDevice,betterRelay,build,chooseReward,create,createRelay,deviceTargets,forecast,limit,moveHero,practiceFrom,relayMark,start,step} from '../src/engine.mjs';
import {chooseTransmission,transmissionFor} from '../src/story.mjs';
import {campaignProgress,campaignPoints,maxCampaignPoints} from '../src/campaign.mjs';

const tick=1/60;
function finishWave(s,during=()=>{}){
 for(let i=0;i<5400&&s.phase==='wave';i++){during(s);step(s,tick);}
 assert.notEqual(s.phase,'wave');
}
function settle(s){for(let i=0;i<150;i++)step(s,tick);}

test('a loss restores the beginning of prep and the exact radio-adjusted queue',()=>{
 const s=create(0,false,false,null,false,['economia-1'],{hero:'aguja'});
 assert.ok(build(s,3,1));assert.ok(build(s,5,0));
 assert.ok(start(s));finishWave(s);
 assert.equal(s.wave,2);assert.equal(s.phase,'prep');
 const prep=structuredClone(s);
 assert.ok(chooseReward(s,1));assert.ok(chooseTransmission(s,0));
 s.towers.fill(null);s.hero.x=464;s.hero.y=40;s.hp=1;
 const shown=forecast(s);assert.ok(start(s));const queue=structuredClone(s.queue);finishWave(s);
 assert.equal(s.phase,'lost');assert.equal(s.lastLeakLane,0);
 const practice=practiceFrom(prep,s);
 assert.equal(practice.cash,prep.cash+60);
 assert.deepEqual(practice.towers,prep.towers);assert.deepEqual(practice.hero,prep.hero);
 assert.equal(practice.hp,prep.hp);assert.equal(practice.energy,prep.energy);assert.deepEqual(practice.reward,prep.reward);
 assert.equal(transmissionFor(practice),null);assert.deepEqual(forecast(practice),shown);
 assert.ok(chooseReward(practice,0));assert.ok(build(practice,8,0));assert.equal(prep.towers[8],null);
 assert.ok(start(practice));assert.deepEqual(practice.queue,queue);
 finishWave(practice);assert.equal(practice.phase,'won');assert.equal(practice.wave,2);assert.equal(practice.reward,null);assert.deepEqual(practice.awards,[]);
 assert.equal(relayMark(practice),null);
});

test('Relevo is a fixed two-wave puzzle with no campaign rewards or unlocks',()=>{
 const one=createRelay(),two=createRelay();
 assert.deepEqual(one,two);assert.equal(one.hero.id,'aguja');assert.equal(one.cash,150);assert.equal(one.hp,6);assert.equal(one.meta,null);assert.equal(limit(one),2);
 assert.equal(transmissionFor(one),null);assert.deepEqual(forecast(one),[[8,0,0,0,0,0,0,0],[0,5,0,0,0,0,0,0]]);
 one.wave=2;assert.deepEqual(forecast(one),[[0,6,0,0,0,0,0,0],[10,0,0,0,0,0,0,0]]);assert.equal(transmissionFor(one),null);
 assert.equal(campaignProgress({}).count,0);assert.equal(campaignPoints({}),0);assert.equal(maxCampaignPoints,92);
 assert.ok(betterRelay({hp:5,leaks:1},{hp:3,leaks:3}));assert.equal(betterRelay({hp:3,leaks:3},{hp:3,leaks:3}),false);
});

function relayPlan({mobile,barrier,control=false}){
 const s=createRelay();
 const initial=mobile?[[2,2],[3,0]]:[[10,1]];
 for(const [slot,kind] of initial)assert.ok(build(s,slot,kind));
 for(let w=0;w<2;w++){
  if(w){assert.ok(chooseReward(s,0));assert.ok(mobile?build(s,0,3):build(s,1,2));}
  if(mobile)moveHero(s,...(w&&!control?[336,298]:[182,390]));
  settle(s);assert.ok(start(s));
  finishWave(s,k=>{if(barrier&&deviceTargets(k,w)>=(w?3:4))assert.ok(activateDevice(k,w)>=(w?3:4));});
  if(s.phase==='lost')break;
 }
 return s;
}

test('hero crosses the andenes to win without using barreras or powers',()=>{
 const s=relayPlan({mobile:true});assert.equal(s.phase,'won');assert.equal(s.hero.kills,9);assert.equal(s.leaks,4);assert.equal(s.hp,2);assert.equal(s.deviceUsed,null);assert.deepEqual(s.used,[0,0]);
 assert.deepEqual(s.awards,[]);assert.deepEqual(relayMark(s),{hp:2,leaks:4});
 assert.equal(relayPlan({mobile:true,control:true}).phase,'lost');
});

test('static hero, Mortero and alternating barriers win where omitting barriers loses',()=>{
 const s=relayPlan({barrier:true});assert.equal(s.phase,'won');assert.equal(s.deviceUsed,1);assert.equal(s.towers[10].kills,20);assert.equal(s.leaks,2);assert.equal(s.hp,4);assert.deepEqual(s.used,[0,0]);
 assert.equal(relayPlan({}).phase,'lost');
});
