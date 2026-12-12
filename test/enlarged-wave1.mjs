import assert from 'node:assert/strict';import test from 'node:test';
import * as E from '../src/engine.mjs';import {transmissionFor,chooseTransmission} from '../src/story.mjs';
const cfg=[{id:0,h:920,tail:[[304,688],[304,737],[183,790],[183,831],[239,864],[239,947]],pads:[[378,716],[228,717],[104,797],[306,859]],plans:[[[4,0],[9,1]],[[14,1],[6,0],[4,0]]],c:'bateria-cero'}, {id:3,h:900,tail:[[184,690],[184,757],[239,832],[239,927]],pads:[[190,38],[84,723],[286,711],[315,820]],plans:[[[3,0],[4,0],[12,1],[15,0]],[[13,0],[7,0],[12,1],[15,1]]],c:'sin-remiendos'}];
for(const m of cfg){for(const [mode,hard,c] of [['Normal',false,null],['Veterano',true,null],[m.c,false,m.c]])for(const [k,plan] of m.plans.entries())test(`${E.MAPS[m.id].name} ${mode}: legal win, plan ${k+1}`,()=>{
const s=E.create(m.id,hard,false,c,false,null,{hero:'aguja'});const history=[]; const res=[]; const hero=m.id===0?(k===0?[175,407]:[235,680]):k===0?[259,412]:[231,644];E.moveHero(s,...hero);for(let i=0;i<260;i++)E.step(s,1/60);
while(s.phase==='prep'){
const actions=[];if(s.reward&&E.chooseReward(s,0))actions.push('suministros');const ev=transmissionFor(s);if(ev&&chooseTransmission(s,0))actions.push(`radio ${ev.id} 0`);
if(s.wave===1){for(const [p,t] of plan){if(E.build(s,p-1,t))actions.push(['B',p,t]);else assert.ok(p===15 && m.id===3 && k===1 && (hard||c));}}
else{const f=E.forecast(s).map(x=>x.reduce((n,v)=>n+v,0));const sc=(i,r)=>E.firingSpans(s,i,r).reduce((n,l,j)=>n+l.reduce((z,[a,b])=>z+b-a,0)*Math.sqrt(f[j]),0);const intents=[...s.towers.map((t,i)=>t&&t.lvl===1&&[i,t,sc(i,E.TOWERS[t.kind].range)])].filter(Boolean).sort((a,b)=>b[2]-a[2]);if(intents.length){let [i,t]=intents[0];let b=t.kind===0&&(s.wave!==3)?1:0;if(E.upgrade(s,i,b))actions.push(['U',i+1,b]);}
for(let b=0;b<2;b++){const ts=s.towers.flatMap((t,i)=>t?[]:[[i,sc(i,112)]]).sort((a,b)=>b[1]-a[1]);if(!ts.length)break;if(E.build(s,ts[0][0],(s.wave+b)%3))actions.push(['B',ts[0][0]+1,(s.wave+b)%3]);}}
history.push(actions);if(!E.start(s))throw Error('cannot start');let dev=0;while(s.phase==='wave'){if(!dev&&E.deviceTargets(s,0)>=3)dev=E.activateDevice(s,0);E.step(s,1/60);}res.push([s.hp,s.leaks,s.gateLeaks,dev]);
}
assert.equal(s.phase,'won');if(c==='sin-remiendos')assert.equal(s.gateLeaks,0);if(c==='bateria-cero'&&k===0)assert.equal(s.cleanWaves,3);
});}

test('expanded boards retain lane identities, hazard locations and original gate schedules',()=>{
 assert.equal(E.boardHeight(0),820);assert.equal(E.boardWidth(0),720);assert.equal(E.boardHeight(3),900);assert.equal(E.boardHeight(E.createRelay()),708);
 for(const [id,posts,lengths] of [[0,[6,17,12,5],[2163]],[3,null,[1041,1090,950]]]){
  const m=E.MAPS[id],s=E.create(id);assert.equal(m.pads.length,id===0?16:18);assert.deepEqual(s.paths.map(r=>Math.round(r.length)),lengths);
  if(posts)assert.deepEqual(m.pads.slice(12).map((_,i)=>E.laneCoverage(s,i+12,112)[0]),posts);
  else {assert.deepEqual([1,2,3,E.limit(s)].map(w=>{s.wave=w;return E.gateOpen(s);}),[false,true,false,true]);s.wave=1;assert.deepEqual(E.laneCoverage(s,12,112),[0,0,17]);assert.deepEqual(E.laneCoverage(s,12,130),[0,0,19]);}
  assert.deepEqual(m.device.map(({x,y,kind})=>[x,y,kind]),id===0?[[601,211,'hold']]:[[314,535,'hold']]);
 }
});

test('wide Puente Verde preserves tactical controls in both newly usable flanks',()=>{
 const s=E.create(0,false,false,null,false,null,{hero:'aguja'}),m=E.boardFor(s);
 assert.deepEqual([E.boardWidth(s),E.boardHeight(s),m.baseX],[720,820,360]);
 const outer=m.pads.flatMap(([x,y],i)=>x<100||x>620?[i]:[]);
 assert(outer.some(i=>m.pads[i][0]<100)&&outer.some(i=>m.pads[i][0]>620));
 for(const i of outer)assert(E.firingSpans(s,i,E.baseRange(s,0))[0].length);
 for(const [width,hit] of [[298,29],[368,35.1],[460,44]]){
  const scale=width/m.width;
  for(const [i,a] of m.pads.entries())for(const b of m.pads.slice(i+1)){
   assert(Math.hypot(a[0]-b[0],a[1]-b[1])*scale>=hit);
  }
 }
 for(const i of [0,2])assert(E.build(s,i,0));
 assert(E.moveHero(s,672,415));for(let f=0;f<400;f++)E.step(s,1/60);
 assert.deepEqual(E.heroPosition(s.hero),[672,415]);
 s.materials.steel=1;assert(E.fitSteel(s));assert.equal(s.fx.find(f=>f.type==='shield').x,m.baseX);
 assert(E.start(s));let at=0;for(;at<7500&&!E.deviceTargets(s,0)&&s.phase==='wave';at++)E.step(s,1/60);
 assert(E.deviceReady(s,0));assert(E.activateDevice(s,0)>0);assert.equal(E.activateDevice(s,0),0);
});
