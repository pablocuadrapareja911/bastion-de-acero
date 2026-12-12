import test from 'node:test';
import assert from 'node:assert/strict';
import {crateEnemyMarkers,crateMarkerLabels} from '../src/crate-enemy-markers.mjs';
import {createObjective,start,step} from '../src/engine.mjs';
import {CRATE_MAP} from '../src/five-crates.mjs';
const actor=(id,type,x,y)=>({x,y,e:{id,type,hp:20,a:0}});
const clear=(a,b)=>a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom;
const place=(actors,keepout=[])=>crateEnemyMarkers(actors,0,480,708,keepout);
test('isolated enemies and off-board enemies get no callout',()=>assert.deepEqual(place([actor(1,2,86,70),actor(2,4,393,110),actor(3,5,393,1)]),[]));
test('a stack near the right edge keeps its callouts separate and in bounds',()=>{
 const input=[actor(1,2,471,164),actor(2,4,471,164),actor(3,5,471,174)];const snapshot=structuredClone(input);
 const keepout=[{left:420,right:480,top:105,bottom:124}];const marks=place(input,keepout);
 assert.deepEqual(input,snapshot);assert.deepEqual(marks,place([...input].reverse(),keepout));assert.equal(new Set(crateMarkerLabels).size,8);
 assert.deepEqual(marks.map(o=>o.type),[2,4,5]);
 for(const [i,m] of marks.entries()){
  assert.ok(m.bounds.left>=0&&m.bounds.right<=480&&m.bounds.top>=0&&m.bounds.bottom<=708);
  assert.ok([...marks.slice(i+1).map(o=>o.bounds),...keepout].every(b=>clear(m.bounds,b)));
 }
});
test('the real right-ramp stack at 27 seconds has separate Élite and Avispa marks',()=>{
 const s=createObjective(CRATE_MAP);assert.ok(start(s));for(let i=0;i<27*60;i++)step(s,1/60);
 const marks=place(s.enemies.map(e=>({e,x:e.x,y:e.y})));for(const type of [4,5])assert.ok(marks.some(m=>m.type===type&&m.ax>330));
 assert.ok(marks.every((m,i)=>marks.slice(i+1).every(o=>clear(m.bounds,o.bounds))));
});
