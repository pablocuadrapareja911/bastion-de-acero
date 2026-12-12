import {specialMission} from '../src/special-missions.mjs';
// Regression tests for the December 2026 code review of Bastión de Acero.
// Run: node test/regressions.mjs
import assert from 'node:assert/strict';
import {create,start,step,build,chooseReward,rewardAmount,forecast,activateDevice,deviceTargets,deviceReady,SUPPLY_MAX,SUPPLY_PAYOUTS,DRILL_MAX,MAPS,EN,limit,fitSteel,fitCopper,stats,position} from '../src/engine.mjs';
import {Radio} from '../src/radio.mjs';

// 1. Radio: a new run with lower starting HP must not emit the leak cue.
{
 const r=new Radio();
 const said=[];
 r.on=true;r.say=n=>said.push(n);r.next=Infinity; // skip the music-beat branch; cue logic only
 r.ctx={state:'running',currentTime:0};
 const a=create(3,false);a.phase='wave'; // 22 HP
 r.frame(a,1000);
 assert.deepEqual(said,[],'no cue on the first frame of a run');
 const b=create(0,true);b.phase='wave'; // 13 HP, a new run on the same Radio instance
 r.frame(b,1100);
 assert.equal(said.filter(n=>n==='leak').length,0,'new run with lower HP must not emit a leak cue');
 b.hp-=1; // real damage inside the run
 r.frame(b,1200);
 assert.equal(said.filter(n=>n==='leak').length,1,'real damage inside a run emits exactly one leak cue');
 r.frame(b,1300);
 assert.equal(said.filter(n=>n==='leak').length,1,'no repeated cue without new damage');
 console.log('ok 1 - radio leak cue resets per run');
}

// 2. Supply progression: +24 -> +32 -> +40, cap, alternates do not level supplies.
{
 const g=create(2,false,false,null,true); // Resistencia en Oasis: 14 oleadas, de sobra para llegar al tope de envíos
 const clearWave=s=>{s.maxHP=999;s.hp=999;start(s);for(let i=0;i<60*180&&s.phase==='wave';i++)step(s,1/60);assert.ok(s.phase==='prep'||s.phase==='won','wave resolves');if(s.phase==='prep')assert.ok(s.reward,'reward offered');};
 clearWave(g);
 assert.equal(g.supplyLevel,1);
 const chain=[24,32,40,52,64];
 for(let k=0;k<chain.length;k++){assert.equal(chooseReward(g,0),chain[k]);assert.equal(g.supplyLevel,k+2);clearWave(g);}
 assert.equal(chooseReward(g,0),78);assert.equal(g.supplyLevel,SUPPLY_MAX,'supply level stays at the cap');
 clearWave(g);
 g.hp=1;const lvl=g.supplyLevel,cash2=g.cash;
 assert.ok(chooseReward(g,1)>0,'battery is a valid choice');
 assert.equal(g.supplyLevel,lvl,'battery does not raise the supply level');
 assert.equal(g.cash,cash2,'battery grants no cash');
 console.log('ok 2 - supply progression '+SUPPLY_PAYOUTS.join('/')+', cap and battery tradeoff');
}

// 3. Map devices: exactly one charge per wave.
{
 const d=create(5,false); // Estación Delta
 start(d);
 for(let i=0;i<60*180&&d.phase==='wave'&&!deviceTargets(d,0);i++)step(d,1/60);
 assert.equal(deviceReady(d,0),true);
 assert.ok(deviceTargets(d,0)>0,'west barrier has targets during wave 1');
 assert.ok(activateDevice(d,0)>0,'first activation lands');
 assert.equal(deviceReady(d,0),false);
 assert.equal(deviceReady(d,1),false);
 assert.equal(activateDevice(d,0),0,'the charge is spent until the next wave');
 assert.equal(activateDevice(d,1),0,'the other barrier shares the per-wave charge');
 console.log('ok 3 - one map-device charge per wave');
}

// 4. Geometry: actual slot centers are 7 view units above the pad art.
{
 for(const [boardCss,pinHalf] of [[290,11],[327,11],[362,11],[428,22]]){
  const scale=boardCss/480;
  for(const m of MAPS)for(const dev of m.device)for(const [px,py] of m.pads){
   const dx=Math.abs(dev.x-px)*scale,dy=Math.abs(dev.y-(py-7))*scale;
   assert.ok(dx>=pinHalf+22||dy>=pinHalf+22,`${m.name}: ${dev.name} overlaps a post at board width ${boardCss}px`);
  }
 }
 console.log('ok 4 - no device/post touch overlap at phone and desktop board widths');
}

// 5. Entrenamiento: permanent fire-rate level, capped, never raises supplies or cash.
{
 const g=create(5,false);
 start(g);for(let i=0;i<60*180&&g.phase==='wave';i++)step(g,1/60);
 assert.ok(g.reward,'reward offered after wave 1');
 const cash=g.cash,lvl=g.supplyLevel;
 assert.equal(chooseReward(g,3),1,'drill is a valid choice');
 assert.equal(g.drill,1);assert.equal(g.cash,cash,'drill grants no cash');assert.equal(g.supplyLevel,lvl,'drill does not raise the supply level');
 g.drill=DRILL_MAX;
 g.reward={wave:g.wave,clean:true};
 assert.equal(rewardAmount(g,3),0,'drill is disabled at the cap');
 assert.equal(chooseReward(g,3),0,'choosing a capped drill does nothing');
 console.log('ok 5 - entrenamiento stacks, caps and trades against supplies');
}

// 6. Élite variety: mid/late waves include the new type in the forecast, and it resists slow only.
{
 assert.equal(EN.length,8);assert.equal(EN[4].name,'Élite');assert.ok(EN[4].resist>0,'elite resists slows');
 const g=create(0,false);g.wave=3;
 assert.ok(forecast(g).some(l=>l[4]>0),'map 1 wave 3 forecast includes Élites');
 const d=create(5,false);d.wave=2;
 assert.ok(forecast(d).some(l=>l[4]>0),'Delta wave 2 forecast includes Élites');
 console.log('ok 6 - élite waves are visible in the forecast');
}

// 7. Every wave in every campaign mode, including Fundición Roja.
{
 for(const [i,m] of MAPS.entries())for(const [hard,special] of [[false,false],[true,false],[false,true]]){
  if(i>=10&&special)continue;
  if(specialMission(i))continue; // los objetivos tienen suites de victoria y derrota propias
  const s=create(i,hard,special);let eliteTotal=0,waves=0;
  for(let w=1;w<=limit(s);w++){
   const steel=s.materials.steel,copper=s.materials.copper;
   s.hp=s.maxHP=999; // coverage, not playability or balance
   const expected=forecast(s),totals=expected.map(row=>Array(EN.length).fill(0));
   assert.ok(start(s),`${m.name}: starts wave ${w}`);
   s.queue.forEach(({type,lane})=>totals[lane][type]++);
   assert.deepEqual(totals,expected,`${m.name}: forecast matches wave ${w}`);
   eliteTotal+=s.queue.filter(e=>e.type===4).length;
   for(let f=0;f<60*180&&s.phase==='wave';f++)step(s,1/60);
   assert.ok(s.phase==='prep'||s.phase==='won',`${m.name}: wave ${w} resolves`);
   if(s.phase==='prep'){
    assert.equal(s.reward.material,w%2?'steel':'copper');
    assert.equal(s.materials.steel,steel+Number(w%2===1));
    assert.equal(s.materials.copper,copper+Number(w%2===0));
    assert.ok(chooseReward(s,w%2||s.drill>=5?0:3)>0);
   }else assert.deepEqual(s.materials,{steel,copper,brass:0},'no unusable post-victory material');
   waves++;
  }
  assert.equal(s.phase,'won');assert.ok(eliteTotal>0,`${m.name}: contains at least one Élite`);
  console.log(m.name,hard?'Veterano':special?'Operación':'Normal',waves,'waves');
 }
 console.log('ok 7 - all campaign maps across three modes: wave lifecycle, rewards and forecasts');
}

// 8. Materials change outcomes, not just their UI counters.
{
 const s=create(0,false,true); // no powers, shield works before taking damage
 assert.equal(fitSteel(s),false);assert.equal(fitCopper(s,0),false);
 s.materials.steel=2;const cash=s.cash,hp=s.hp;
 assert.equal(fitSteel(s),true);assert.equal(fitSteel(s),false);assert.equal(s.cash,cash);
 assert.equal(s.shield,2);assert.equal(s.materials.steel,1);
 assert.ok(start(s));s.cue=s.queue.length; // isolate one valid leak at a time
 for(let i=0;i<3;i++){
  s.phase='wave';s.enemies=[{type:0,lane:0,d:s.paths[0].length-48,hp:43,freeze:0,flash:0,slowTime:0,speed:52}];
  step(s,1/60);
  assert.equal(s.hp,hp-Math.max(0,i-1));
  assert.equal(s.shield,Math.max(0,1-i));
  assert.equal(s.lastShieldUse,Number(i<2));
 }
 assert.equal(s.leaks,3,'shield protects life but does not erase leaks');
 const scenario=useCopper=>{
  const r=create(0,false);r.materials.copper=2;assert.ok(build(r,3,0));
  const t=r.towers[3],plain=stats(t).range,cash=r.cash;
  if(useCopper){assert.ok(fitCopper(r,3));assert.equal(fitCopper(r,3),false);assert.equal(stats(t).range,plain+14);assert.equal(r.materials.copper,1);}
  assert.equal(r.cash,cash);assert.ok(start(r));assert.equal(fitCopper(r,3),false);
  const path=r.paths[0],[x,y]=MAPS[0].pads[3];let d=35;
  for(;d<path.length-60;d++){const [u,v]=position(path,d),range=Math.hypot(x-u,y-v);if(v>6&&range>plain+2&&range<plain+12)break;}
  assert.ok(d<path.length-60,'found real route point in the additional range ring');
  const [u,v,a]=position(path,d);const e={id:1,type:0,lane:0,d,x:u,y:v,a,hp:43,max:43,freeze:0,flash:0,slowTime:0,speed:52};r.enemies=[e];step(r,1/60);
  return e.hp;
 };
 assert.equal(scenario(false),43);assert.equal(scenario(true),33,'coiled Guardia hits a target outside its former range');
 assert.deepEqual(create().materials,{steel:0,copper:0,brass:0});assert.equal(create().shield,0);
 console.log('ok 8 - steel absorbs real leaks and copper adds real firing coverage without spending supplies');
}
// 9. Level layout: 44 px round hit areas stay separate on a 290 px game board.
{
 const scale=290/480;
 for(const m of MAPS)for(const [i,a] of m.pads.entries())for(const b of m.pads.slice(i+1)){
  assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])*scale>=44,`${m.name}: adjacent post hit areas overlap`);
 }
 console.log('ok 9 - post hit areas stay separate at minimum phone board width');
}

// 10. Oasis teaches the shortcut in the campaign instead of reusing generic lane alternation.
{
 const s=create(2,false);
 s.wave=3;
 assert.ok(forecast(s)[0][0]>=9);assert.equal(forecast(s)[1][4],1);assert.equal(forecast(s)[1][6],1);
 s.wave=4;
 assert.equal(forecast(s)[0][2],0);assert.equal(forecast(s)[1][2],5,'all five armored units take the shortcut');
 start(s);
 assert.deepEqual([s.queue[0].type,s.queue[0].lane],[2,1],'armored column leads from the right');
 console.log('ok 10 - Oasis campaign waves place enemy types on purposeful routes');
}

// 11. Delta presents two worthwhile barriers at once, then spends only one charge.
{
 for(const [hard,special] of [[false,false],[true,false],[false,true]]){
  const s=create(5,hard,special);
  s.wave=limit(s);
  start(s);
  for(let i=0;i<60*20&&[0,1].some(j=>deviceTargets(s,j)<3);i++)step(s,1/60);
  assert.ok(deviceTargets(s,0)>=3&&deviceTargets(s,1)>=3,'both barriers can threaten a group at the same time');
  assert.ok(activateDevice(s,1)>=3,'the east barrier actually affects a group');
  assert.equal(activateDevice(s,0),0,'using the east barrier spends the west barrier charge');
 }
 console.log('ok 11 - Delta finale has a real two-barrier choice in all three modes');
}

console.log('all regressions pass');
