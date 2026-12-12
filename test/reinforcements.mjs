import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../src/engine.mjs';import {transmissionFor,chooseTransmission} from '../src/story.mjs';
const {GUNNER,ROCKET,ALLIED_TANK}=E;
const mission=()=>E.create(0,false,false,null,false,null,{hero:'aguja'});
const round=(kind,branch=null,types=[0,1,2,3,4,5],spacing=5)=>{
 const s=E.create();s.cash=999;const path=s.paths[0],pad=2;assert(E.build(s,pad,kind));if(branch!==null)assert(E.upgrade(s,pad,branch));assert(E.start(s));s.hero=null;s.queue=[{type:0,at:999,lane:0}];const d=E.firingSpans(s,pad,E.baseRange(s,kind))[0].find(([a,b])=>b-a>spacing*types.length+8)?.[0]+5;assert(Number.isFinite(d));
 s.enemies=types.map((type,i)=>({type,lane:0,d:d+i*spacing, x:0,y:0, id:i+1,hp:500,max:500,speed:0,slow:1,slowTime:0,freeze:0,flash:0}));E.step(s,1/60);
 return s.enemies.map(e=>[e.type,500-e.hp]);
};
test('three new distinct placeables available in ordinary variants, never Relevo or established challenges',()=>{
 for(const s of [E.createRelay(),E.create(0,false,true),E.create(0,false,false,'bateria-cero'),E.create(0,false,false,null,true)])for(const k of [GUNNER,ROCKET,ALLIED_TANK]){assert(!E.towerAllowed(s,k));const cash=s.cash;assert(!E.build(s,2,k));assert.equal(s.cash,cash);}
 for(const s of [mission(),E.create(0,true),E.create(9)])for(const k of [GUNNER,ROCKET,ALLIED_TANK])assert(E.towerAllowed(s,k));
 assert.deepEqual([GUNNER,ROCKET,ALLIED_TANK].map(k=>E.towerPrice(mission(),k)),[75,110,125]);
 assert([GUNNER,ROCKET,ALLIED_TANK].every(k=>!E.canHitType(k,5)));assert([0,2].every(k=>E.canHitType(k,5)));
});
test('Ametrallador spreads short-range fire across 3 then 5, Mortero stays area, Bazuca hits only armor first',()=>{
 const light=[0,1,0,1,4,5,0];
 for(const [branch,n] of [[null,3],[0,5],[1,3]]){const d=round(GUNNER,branch,light);assert.equal(d.filter(([,d])=>d>0).length,n);assert.equal(d[5][1],0);}
 const armored=round(ROCKET,0);assert(armored[3][1]>100);assert.equal(armored.filter(([,d])=>d>0).length,1);
 assert(round(1,0).filter(([,d])=>d>0).length>1);
 assert(round(GUNNER,0,[2])[0][1]<5);
 assert(E.stats({kind:ROCKET,lvl:2,branch:1}).interval<E.stats({kind:ROCKET,lvl:2,branch:0}).interval);
 assert(E.stats({kind:GUNNER,lvl:2,branch:1}).range>E.stats({kind:GUNNER,lvl:2,branch:0}).range);
});
test('Tanque cannot move to an occupied post or fire-stage move; retains upgrades, materials and count',()=>{
 const s=mission();s.cash=999;assert(E.build(s,4,ALLIED_TANK));assert(E.build(s,2,0));assert(E.upgrade(s,4,0));s.materials.copper++;assert(E.fitCopper(s,4));assert(!E.moveTank(s,4,2));assert(!E.moveTank(s,4,99));assert(!E.moveTank(s,4,4));assert.equal(E.tankMovesLeft(s,4),2);
 const old=s.towers[4],cash=s.cash;const dest=E.tankDestinations(s,4)[0];assert(E.moveTank(s,4,dest));assert.equal(s.towers[4],null);assert.equal(s.towers[dest],old);assert(old.copper);assert.equal(old.lvl,2);assert.equal(s.cash,cash);assert.equal(E.tankMovesLeft(s,dest),1);
 assert(E.moveTank(s,dest,4));assert.equal(E.tankMovesLeft(s,4),0);assert(E.start(s));assert(!E.moveTank(s,4,dest));while(s.phase==='wave')E.step(s,1/60);assert.equal(E.tankMovesLeft(s,4),2);
});
test('original and mixed-roster strategies win real Puente Verde under the same escalated queues and without changing starting HP',()=>{
 for(const mixed of [false,true]){const s=mission();const place=(pad,k)=>assert(E.build(s,pad-1,k)),up=(pad,b)=>assert(E.upgrade(s,pad-1,b));place(3,mixed?GUNNER:0);place(5,mixed?ALLIED_TANK:1);const r=[];
 while(s.phase==='prep'){if(s.reward)assert(E.chooseReward(s,0));if(transmissionFor(s))assert(chooseTransmission(s,1));
  if(s.wave===2){if(mixed){assert(E.moveTank(s,4,6));place(5,ROCKET);}else{place(7,2);up(5,0);}}
  if(s.wave===3){place(6,0);up(3,0);}
  if(s.wave===4){place(9,1);place(14,2);}
  if(s.wave===5){up(7,1);up(14,1);}
  assert(E.start(s));r.push(s.queue.length);while(s.phase==='wave'){
   if(E.deviceTargets(s,0)>=3)E.activateDevice(s,0);
   for(const [i,t] of s.towers.entries())if(t?.lvl===2&&E.tacticTargets(s,i)>=2&&E.activateTactic(s,i))break;
   const group=s.enemies.find(e=>e.y>25&&E.targets(s,0,e.x,e.y)>=5);
   if(group)E.power(s,0,group.x,group.y);
   E.step(s,1/60);
  }
 }
 assert.deepEqual(r,[11,14,26,29,16,17,40,54,54,54,67,40]);assert.equal(s.phase,'won');assert(s.hp>=16);assert(s.leaks<=1);assert(s.towers[2].damage>0);if(mixed)assert([2,4,6].every(i=>s.towers[i].damage>0));
 }
});
