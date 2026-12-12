import assert from 'node:assert/strict';
import test from 'node:test';
import {MAP_PLANS} from '../src/map-plans.mjs';
import {RECOVERY_MAP} from '../src/special-missions.mjs';
import {MAPS,entranceNames} from '../src/engine.mjs';
test('each primary board has one distinct playable decision and one note per actual lane',()=>{
 assert.equal(MAP_PLANS.length,RECOVERY_MAP);
 assert.equal(new Set(MAP_PLANS.map(p=>p.title)).size,RECOVERY_MAP);
 for(const [i,p] of MAP_PLANS.entries()){
  assert.equal(p.lanes.length,MAPS[i].routes.length);assert.equal(p.lanes.length,entranceNames(i).length);
  assert.ok(p.choice.length>55&&p.lanes.every(l=>l.length>10));
 }
});
