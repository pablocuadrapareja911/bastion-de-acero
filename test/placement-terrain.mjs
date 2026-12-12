import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.mjs';
import {placementPreview as preview} from '../src/placement.mjs';

const make=({map=2,hard=false,special=false,contract=null,siege=false,casual=false}={})=>E.create(map,hard,special,contract,siege,null,{casual});
const scout=(p,i,type=1,lane=1)=>({id:i,type,x:p.x,y:p.y,d:i*10,lane,hp:150});
test('Oasis uses one shared charge, prioritizes leaders, distinguishes armor and does not hit the air or the opposite lane',()=>{
 const r=make(),[valve,charge]=E.mapDevices(r);
 assert(E.start(r));
 r.enemies=[...Array.from({length:8},(_,i)=>scout(charge,i)),scout(charge,9,6),scout(charge,10,5),scout(charge,11,1,0),scout(valve,12,1,0)];
 assert.equal(E.deviceTargets(r,0),1);assert.equal(E.deviceTargets(r,1),5);
 assert.equal(E.activateDevice(r,1),5);assert.equal(E.activateDevice(r,0),0);assert.equal(E.activateDevice(r,1),0);
 assert.deepEqual(r.enemies.map(e=>e.hp),[150,150,150,150,122,122,122,122,134,150,150,150]);
 assert.equal(r.enemies[11].mapHold,undefined);
});
test('Both Oasis mechanisms can affect real wave 2: choosing either closes the other, neither changes spawns or starting resources',()=>{
 const cases=[];
 for (const device of [0,1]){
  const r=make();r.wave=2;
  const initial={cash:r.cash,energy:r.energy,forecast:E.forecast(r)};
  assert(E.start(r));const queue=structuredClone(r.queue);
  assert.equal(E.activateDevice(r,device),0);assert.equal(r.deviceUsed,null);
  for(let i=0;i<2700&&r.phase==='wave'&&E.deviceTargets(r,device)<2;i++)E.step(r,1/60);
  assert(E.deviceTargets(r,device)>=2);assert(E.activateDevice(r,device)>=2);assert.equal(E.activateDevice(r,1-device),0);
  cases.push({initial,queue});
 }
 assert.deepEqual(cases[0],cases[1]);
});
test('Oasis charge scope: all three campaign difficulties and practice; no changes to classic relay or alternate modes',()=>{
 for(const args of [{},{hard:true},{casual:true}]){const s=make(args);assert.equal(E.mapDevices(s).length,2);assert.equal(E.mapDevices({...s,practice:true}).length,2);}
 for(const s of [E.createRelay(),make({special:true}),make({siege:true}),make({map:7}),make({map:9})])assert.strictEqual(E.mapDevices(s),E.boardFor(s).device);
});
test('Alba: placement preview mirrors exact cost and separates anti-air from ground coverage',()=>{
 const r=make({map:7});r.wave=2;
 const f=E.forecast(r),pad=3,d=(kind)=>preview(r,pad,kind,E.baseRange(r,kind),f);
 const guard=d(0),mortar=d(1),barracks=d(3);
 const lane=(p,index)=>p.routes.find(q=>q.lane===index);
 assert.equal(lane(guard,1).count,f[1].reduce((a,b)=>a+b));assert.equal(lane(mortar,1).count,lane(mortar,1).arrivals-f[1][5]);
 const cash=r.cash;assert.equal(guard.remaining,cash-E.towerPrice(r,0));assert.equal(r.cash,cash);assert(E.build(r,pad,0));assert.equal(r.cash,guard.remaining);
 assert.equal(barracks.routes.length,1);assert.equal(barracks.routes[0].lane,E.barracksPost(r,pad).lane);assert.equal(barracks.routes[0].percent,null);
 r.cash=0;assert.equal(d(1).remaining,-E.towerPrice(r,1));
});
