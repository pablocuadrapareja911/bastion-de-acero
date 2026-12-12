import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.mjs';

const routeDistance=(path,x,y)=>Math.min(...path.seg.map(({x:a,y:b,u,v,d})=>{
 const t=E.clamp(((x-a)*(u-a)+(y-b)*(v-b))/(d*d),0,1);
 return Math.hypot(a+t*(u-a)-x,b+t*(v-b)-y);
}));

test('Oasis: both entrances lead to one gate, and only the long route crosses the valve',()=>{
 const s=E.create(2), m=E.boardFor(s), [west,east]=m.routes, [valve]=m.device;
 assert.equal(m.pads.length,18);assert.equal(E.towerCap(s),16);
 assert.deepEqual(west.filter(([x,y])=>east.some(([a,b])=>x===a&&y===b)),[[239,880],[239,962]]);
 assert.ok(routeDistance(s.paths[0],valve.x,valve.y)<40);
 assert.ok(routeDistance(s.paths[1],valve.x,valve.y)>valve.r+60);
 assert.ok(s.paths[1].length < s.paths[0].length*.85);
 // East ridge is a dedicated intercept. The gate is lower-coverage but can target both.
 assert.equal(E.laneCoverage(s,12,114)[0],0);
 assert.ok(E.laneCoverage(s,12,114)[1]>=18);
 assert.ok(E.laneCoverage(s,15,114).every(Boolean));
});

test('Oasis: real wave 2 scouts spawn later but reach the last bend before the long road vanguard',()=>{
 const s=E.create(2);s.wave=2;
 assert(E.start(s));
 const first=s.queue.filter((o,i,q)=>q.findIndex(p=>p.lane===o.lane)===i);
 assert.deepEqual(first.map(o=>[o.lane,o.type]),[[0,0],[1,1]]);
 assert.ok(first[1].at>first[0].at);
 const arrivals=[null,null];let blocked=0;
 for(let i=0;i<6000&&s.phase==='wave'&&arrivals.some(x=>x===null);i++){
  E.step(s,1/60);
  for(const e of s.enemies)if(e.d>=s.paths[e.lane].length-120&&arrivals[e.lane]===null)arrivals[e.lane]=s.last;
  if(!blocked&&E.deviceTargets(s,0)>=3){blocked=E.activateDevice(s,0);assert(s.enemies.some(e=>e.lane===0&&e.mapHold>0));assert(s.enemies.every(e=>e.lane===0||!(e.mapHold>0)));}
 }
 assert.ok(blocked>=3);
 assert.ok(arrivals.every(x=>typeof x==='number'));
 assert.ok(arrivals[1] + 4 < arrivals[0],`arrival: ${arrivals}`);
});
